import { View } from "react-native";
import { airRaid, COUNTRIES } from "./countries";
import { near } from "./hazards";
import { duration, kindName, levelName } from "./i18n";
import { current, runs, usable } from "./schedule";
import { useStore } from "./store";
import { clock } from "./time";
import type { FollowedPlace, Hazard, OutageRow, SlotState } from "./types";
import { Card, dots, levelColor, Text, useColors } from "./ui";

/** Air raid state of a place. Shows nothing in countries without such alerts. */
export function AirRaidLine({ place }: { place: FollowedPlace }) {
  const { airRaids, now, t } = useStore();
  const c = useColors();
  const source = COUNTRIES[place.country]?.airRaids;
  if (!source) return null;
  const state = airRaid(airRaids[place.country]?.data ?? null, source.region(place), now);
  if (state === "active")
    return (
      <View style={{ backgroundColor: c.red, borderRadius: 8, padding: 12 }} accessibilityRole="alert">
        <Text size="head" color={c.onFill}>
          {t("airRaid")}
        </Text>
      </View>
    );
  return (
    <Text size="head" color={state === "clear" ? c.green : c.grey}>
      {t(state === "clear" ? "airClear" : "airUnknown")}
    </Text>
  );
}

/** Every hazard for a place, or null when a source did not answer. */
export function usePlaceHazards(place: FollowedPlace): Hazard[] | null {
  const { world, warnings } = useStore();
  const official = COUNTRIES[place.country]?.warnings ? warnings[place.id] : { data: [] };
  if (!world.data || !official?.data) return null;
  return [...official.data, ...near(world.data, place)];
}

export function HazardRow({ hazard }: { hazard: Hazard }) {
  const { lang } = useStore();
  const c = useColors();
  return (
    <View style={{ flexDirection: "row", gap: 10, paddingVertical: 8 }}>
      <View
        style={{ width: 10, height: 10, borderRadius: 5, marginTop: 7, backgroundColor: levelColor(c, hazard.level) }}
      />
      <View style={{ flex: 1, gap: 2 }}>
        <Text size="head">{hazard.title}</Text>
        {hazard.detail && <Text size="small">{hazard.detail}</Text>}
        <Text size="small" color={c.grey}>
          {dots(kindName(lang, hazard.kind), levelName(lang, hazard.level), hazard.source)}
        </Text>
      </View>
    </View>
  );
}

export function useOutageRow(place: FollowedPlace) {
  const { outages, now } = useStore();
  const country = COUNTRIES[place.country];
  if (!country?.outages || !country.timeZone) return null;
  const feed = outages[place.country] ?? { data: null, failed: false };
  const region = country.outages.region(place);
  const row = region ? feed.data?.regions[region] : undefined;
  return { row, feed, timeZone: country.timeZone, status: usable(row, country.timeZone, now) };
}

/** What the plan says for the chosen group right now. */
export function PowerNow({ place }: { place: FollowedPlace }) {
  const { now, t, lang } = useStore();
  const c = useColors();
  const found = useOutageRow(place);
  if (!found) return null;
  const { row, feed, timeZone, status } = found;
  if (!feed.data) return <Text color={c.grey}>{t(feed.failed ? "powerFail" : "loading")}</Text>;
  if (status !== "ok" || !row)
    return (
      <Text size="small" color={status === "emergency" ? c.red : c.grey}>
        {t(status === "ok" ? "missing" : status)}
      </Text>
    );
  if (!place.group || !row.queues?.[place.group]) return <Text color={c.grey}>{t("chooseGroup")}</Text>;
  const plan = current(row, place.group, timeZone, now);
  if (!plan.state) return <Text color={c.grey}>{t("missing")}</Text>;
  const color = stateColor(c, plan.state);
  return (
    <View style={{ gap: 2 }}>
      <Text size="title" color={color}>
        {t(plan.state)}
        {plan.until && ` · ${t("until")} ${clock(plan.until, timeZone)}`}
      </Text>
      <Text size="small">
        {plan.nextOff
          ? `${t("nextOutage")}: ${clock(plan.nextOff, timeZone)} (${duration(lang, plan.nextOff - now)})`
          : t(plan.state === "off" && !plan.until ? "untilMidnight" : "noMore")}
      </Text>
      <Text size="small" color={c.grey}>
        {dots(t("planned"), `${t("group")} ${place.group}`)}
      </Text>
    </View>
  );
}

export const stateColor = (c: ReturnType<typeof useColors>, state: SlotState) =>
  state === "off" ? c.red : state === "on" ? c.green : c.orange;

/** The day as one bar, with the times of each outage below it. */
export function Timeline({ row, group, timeZone }: { row: OutageRow; group: string; timeZone: string }) {
  const { now, t } = useStore();
  const c = useColors();
  const list = runs(row, group);
  const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  const [h, m] = clock(now, timeZone).split(":").map(Number);
  return (
    <View style={{ gap: 8 }}>
      <View style={{ paddingVertical: 4 }}>
        <View style={{ flexDirection: "row", height: 28, borderRadius: 6, overflow: "hidden" }} accessible={false}>
          {list.map((r) => (
            <View key={r.from} style={{ flex: r.to - r.from, backgroundColor: stateColor(c, r.state) }} />
          ))}
        </View>
        <View
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            width: 3,
            left: `${((h * 60 + m) / 1440) * 100}%`,
            backgroundColor: c.ink,
          }}
        />
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }} accessible={false}>
        {["00", "06", "12", "18", "24"].map((x) => (
          <Text key={x} size="small" color={c.grey}>
            {x}
          </Text>
        ))}
      </View>
      {list
        .filter((r) => r.state !== "on")
        .map((r) => (
          <View key={r.from} style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={{ fontVariant: ["tabular-nums"] }}>
              {hhmm(r.from)}–{hhmm(r.to)}
            </Text>
            <Text color={stateColor(c, r.state)}>{t(r.state)}</Text>
          </View>
        ))}
    </View>
  );
}

export function PlaceSummary({ place }: { place: FollowedPlace }) {
  const { t, world, warnings } = useStore();
  const c = useColors();
  const hazards = usePlaceHazards(place);
  const failed = world.failed || warnings[place.id]?.failed;
  return (
    <Card style={{ backgroundColor: "transparent", padding: 0 }}>
      <AirRaidLine place={place} />
      <PowerNow place={place} />
      {hazards?.length ? (
        <HazardRow hazard={hazards[0]} />
      ) : (
        <Text size="small" color={c.grey}>
          {t(hazards ? "noneNear" : failed ? "hazardsFail" : "loading")}
        </Text>
      )}
    </Card>
  );
}
