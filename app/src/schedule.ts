import { dayIn, instant } from "./time";
import type { FollowedPlace, OutageRow, SlotState } from "./types";

const DAY = 1440;
export type Run = { from: number; to: number; state: SlotState };
export type Usable = "ok" | "emergency" | "normal" | "missing" | "outdated";

const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

/** Whether a published row can be shown as the plan for today. */
export function usable(row: OutageRow | undefined, timeZone: string, now: number): Usable {
  if (!row) return "missing";
  if (row.mode === "emergency") return "emergency";
  if (row.date < dayIn(timeZone, now)) return "outdated";
  if (row.mode === "normal") return "normal";
  return row.mode === "scheduled" && row.queues ? "ok" : "missing";
}

/** Joins neighbouring slots with the same state. Minutes count from midnight. */
export function runs(row: OutageRow, group: string): Run[] {
  const out: Run[] = [];
  for (const slot of row.queues?.[group] ?? []) {
    const from = minutes(slot.start);
    const to = minutes(slot.end) || DAY;
    const last = out.at(-1);
    if (last && last.state === slot.state && last.to === from) last.to = to;
    else out.push({ from, to, state: slot.state });
  }
  return out;
}

export type Now = {
  state: SlotState | null;
  /** When the current state ends. Null when the plan stops at midnight before it does. */
  until: number | null;
  nextOff: number | null;
};

export function current(row: OutageRow, group: string, timeZone: string, now: number): Now {
  const list = runs(row, group);
  const at = (m: number) => instant(row.date, m, timeZone);
  const live = list.find((r) => at(r.from) <= now && now < at(r.to));
  const next = list.find((r) => r.state === "off" && at(r.from) > now);
  return {
    state: live?.state ?? null,
    until: live && live.to < DAY ? at(live.to) : null,
    nextOff: next ? at(next.from) : null,
  };
}

/** The changes worth a reminder, in minutes from midnight. */
export function changes(list: Run[]): { change: "off" | "on"; minute: number }[] {
  return list.flatMap((run, i) => {
    if (run.state !== "off") return [];
    // Only promise power when the plan says "on" next, not "possible" or nothing at all.
    const back = list[i + 1]?.state === "on" ? [{ change: "on" as const, minute: run.to }] : [];
    return [{ change: "off" as const, minute: run.from }, ...back];
  });
}

export type Reminder = {
  placeId: number;
  at: number;
  change: "off" | "on";
  /** When the power is due to change. */
  when: number;
  lead: number;
};

/** iOS keeps at most 64 pending local notifications for an app. */
const LIMIT = 60;

export function reminders(
  places: FollowedPlace[],
  rowFor: (place: FollowedPlace) => { row: OutageRow; timeZone: string } | null,
  now: number,
): Reminder[] {
  const out: Reminder[] = [];
  for (const place of places) {
    if (!place.group || place.remind == null) continue;
    const found = rowFor(place);
    if (!found || usable(found.row, found.timeZone, now) !== "ok") continue;
    const { row, timeZone } = found;
    const lead = place.remind;
    for (const { change, minute } of changes(runs(row, place.group))) {
      const when = instant(row.date, minute, timeZone);
      const at = when - lead * 60000;
      if (at > now) out.push({ placeId: place.id, at, change, when, lead });
    }
  }
  return out.sort((a, b) => a.at - b.at).slice(0, LIMIT);
}
