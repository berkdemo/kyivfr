import { useState } from "react";
import { ScrollView, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import ukraineShapes from "../../assets/data/ukraine.json";
import worldShape from "../../assets/data/world.json";
import { airRaid, isFresh } from "../../src/countries";
import { UKRAINE, WORLD } from "../../src/geo";
import { dateTime } from "../../src/i18n";
import { HazardRow } from "../../src/PlaceStatus";
import { useStore } from "../../src/store";
import { Chip, dots, levelColor, Section, Text, useColors } from "../../src/ui";

/** "Lviv Oblast" -> "lviv-oblast", the key used by the alert feed. */
const regionOf = (name: string) =>
  name === "Kyiv City" ? "kyiv" : name.toLowerCase().replace(/ /g, "-");

const RANK = { red: 0, orange: 1, yellow: 2 };

function Legend({ color, border, label }: { color: string; border: string; label: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <View style={{ width: 14, height: 14, borderRadius: 3, borderWidth: 1, borderColor: border, backgroundColor: color }} />
      <Text size="small">{label}</Text>
    </View>
  );
}

function World() {
  const { world, places, t } = useStore();
  const c = useColors();
  const shown = [...(world.data ?? [])]
    .sort((a, b) => RANK[a.level] - RANK[b.level] || b.at - a.at)
    .slice(0, 25);
  return (
    <>
      <Svg
        viewBox={`0 0 ${WORLD.width} ${WORLD.height}`}
        style={{ width: "100%", aspectRatio: WORLD.width / WORLD.height }}
        accessibilityLabel={t("hazards")}
      >
        <Path d={worldShape.d} fill={c.land} />
        {(world.data ?? []).map((h) => {
          if (h.lat == null || h.lon == null) return null;
          const { x, y } = WORLD.project({ lat: h.lat, lon: h.lon });
          return (
            <Circle
              key={h.id}
              cx={x}
              cy={y}
              r={h.level === "yellow" ? 3 : 6}
              fill={levelColor(c, h.level)}
              stroke={c.bg}
              strokeWidth={1}
            />
          );
        })}
        {places.map((p) => {
          const { x, y } = WORLD.project(p);
          return <Circle key={p.id} cx={x} cy={y} r={5} fill="none" stroke={c.ink} strokeWidth={2} />;
        })}
      </Svg>
      <Section title={t("hazards")}>
        {!world.data ? (
          <Text color={c.grey}>{t(world.failed ? "hazardsFail" : "loading")}</Text>
        ) : shown.length ? (
          <View>
            {shown.map((h) => (
              <HazardRow key={h.id} hazard={h} />
            ))}
          </View>
        ) : (
          <Text color={c.grey}>{t("noReports")}</Text>
        )}
      </Section>
    </>
  );
}

function Ukraine() {
  const { airRaids, threats, places, now, t, lang } = useStore();
  const c = useColors();
  const feed = airRaids.UA?.data ?? null;
  const reports = threats.UA?.data?.filter((x) => Date.parse(x.expiresAt) > now);
  const state = (name: string) => airRaid(feed, regionOf(name), now);
  const active = ukraineShapes.filter((s) => state(s.en) === "active");
  return (
    <>
      <Text size="small">{t("sirens")}</Text>
      <Svg
        viewBox={`0 0 ${UKRAINE.width} ${UKRAINE.height}`}
        style={{ width: "100%", aspectRatio: UKRAINE.width / UKRAINE.height }}
        accessibilityLabel={t("ukraine")}
      >
        {ukraineShapes.map((s) => (
          <Path
            key={s.uid}
            d={s.d}
            fill={state(s.en) === "active" ? c.red : state(s.en) === "clear" ? c.land : c.bg}
            stroke={state(s.en) === "unknown" ? c.grey : c.bg}
            strokeWidth={1.5}
          />
        ))}
        {reports?.map((x) => {
          const { x: cx, y: cy } = UKRAINE.project(x);
          return <Circle key={x.id} cx={cx} cy={cy} r={9} fill={c.ink} stroke={c.bg} strokeWidth={3} />;
        })}
        {places
          .filter((p) => p.country === "UA")
          .map((p) => {
            const { x, y } = UKRAINE.project(p);
            return <Circle key={p.id} cx={x} cy={y} r={8} fill="none" stroke={c.ink} strokeWidth={3} />;
          })}
      </Svg>
      <View style={{ gap: 4 }}>
        <Legend color={c.red} border={c.red} label={t("airRaid")} />
        <Legend color={c.land} border={c.land} label={t("airClear")} />
        <Legend color={c.bg} border={c.grey} label={t("airUnknown")} />
      </View>
      <Section title={t("activeIn")}>
        {isFresh(feed, now) ? (
          <>
            <Text color={active.length ? c.red : c.ink}>
              {active.length ? active.map((s) => s[lang]).join(", ") : t("noAlerts")}
            </Text>
            <Text size="small" color={c.grey}>
              {t("updated")} {dateTime(lang, feed.updated_at)}
            </Text>
          </>
        ) : (
          <Text color={c.grey}>{t(feed || airRaids.UA?.failed ? "airUnknown" : "loading")}</Text>
        )}
      </Section>
      <Section title={t("reports")}>
        {!reports ? (
          <Text color={c.grey}>{t(threats.UA?.failed ? "reportsFail" : "loading")}</Text>
        ) : reports.length ? (
          reports.map((x) => (
            <View key={x.id}>
              <Text size="head">{x.location}</Text>
              <Text size="small" color={c.grey}>
                {dots(x.type.replaceAll("_", " "), dateTime(lang, x.reportedAt), x.source)}
              </Text>
            </View>
          ))
        ) : (
          <Text color={c.grey}>{t("noReports")}</Text>
        )}
      </Section>
    </>
  );
}

export default function Live() {
  const { t, places } = useStore();
  const [view, setView] = useState<"world" | "ukraine">(
    places.some((p) => p.country === "UA") ? "ukraine" : "world",
  );
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 20 }}>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Chip label={t("world")} selected={view === "world"} onPress={() => setView("world")} />
        <Chip label={t("ukraine")} selected={view === "ukraine"} onPress={() => setView("ukraine")} />
      </View>
      {view === "world" ? <World /> : <Ukraine />}
    </ScrollView>
  );
}
