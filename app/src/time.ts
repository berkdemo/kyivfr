/** Wall clock in a time zone, written as if it were UTC. */
function wallClock(at: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(at);
  const n = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return Date.UTC(n("year"), n("month") - 1, n("day"), n("hour") % 24, n("minute"), n("second"));
}

/** The instant at which clocks in `timeZone` show `minutes` past midnight on `date`. */
export function instant(date: string, minutes: number, timeZone: string): number {
  const wanted = Date.parse(date + "T00:00:00Z") + minutes * 60000;
  let at = wanted;
  // The second pass settles days on which the clocks change.
  for (let i = 0; i < 2; i++) at += wanted - wallClock(at, timeZone);
  return at;
}

export const dayIn = (timeZone: string, now: number): string =>
  new Date(wallClock(now, timeZone)).toISOString().slice(0, 10);

export const clock = (at: number, timeZone?: string): string =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(at);
