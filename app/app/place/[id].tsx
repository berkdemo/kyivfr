import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Linking, ScrollView, View } from "react-native";
import { COUNTRIES } from "../../src/countries";
import { dateTime } from "../../src/i18n";
import { askPermission } from "../../src/notify";
import { AirRaidLine, HazardRow, PowerNow, Timeline, useOutageRow, usePlaceHazards } from "../../src/PlaceStatus";
import { pushAvailable } from "../../src/push";
import { StoryRow } from "../../src/StoryRow";
import { placeName, useStore } from "../../src/store";
import { clock } from "../../src/time";
import type { FollowedPlace } from "../../src/types";
import { Button, Chip, Section, Text, useColors } from "../../src/ui";

const LEADS = [15, 30, 60];
const byNumber = (a: string, b: string) => a.localeCompare(b, "en", { numeric: true });

function Power({ place }: { place: FollowedPlace }) {
  const { t, lang, now, editPlace, pushed } = useStore();
  const c = useColors();
  const [picking, setPicking] = useState(false);
  const [denied, setDenied] = useState(false);
  const found = useOutageRow(place);
  if (!found) return <Text color={c.grey}>{t("noPower")}</Text>;
  const { row, feed, timeZone, status } = found;
  const groups = Object.keys(row?.queues ?? {}).sort(byNumber);
  const known = !!place.group && groups.includes(place.group);
  const choose = picking || !known;

  const edit = async (change: { remind?: number | null; changes?: boolean }) => {
    const turnsOn = change.remind != null || change.changes;
    if (turnsOn && !(await askPermission())) return setDenied(true);
    setDenied(false);
    editPlace(place.id, change);
  };

  return (
    <View style={{ gap: 16 }}>
      {(known || status !== "ok") && <PowerNow place={place} />}
      {feed.failed && feed.data && (
        <Text size="small" color={c.orange}>
          {t("powerOld")}
        </Text>
      )}
      {status === "ok" && row && known && <Timeline row={row} group={place.group!} timeZone={timeZone} />}
      {groups.length > 0 &&
        (choose ? (
          <View style={{ gap: 8 }}>
            <Text size="head">{t("chooseGroup")}</Text>
            <Text size="small" color={c.grey}>
              {t("chooseGroupHint")}
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {groups.map((g) => (
                <Chip
                  key={g}
                  label={g}
                  selected={g === place.group}
                  onPress={() => {
                    editPlace(place.id, { group: g });
                    setPicking(false);
                  }}
                />
              ))}
            </View>
          </View>
        ) : (
          <Button quiet label={`${t("group")} ${place.group}: ${t("change")}`} onPress={() => setPicking(true)} />
        ))}
      {known && (
        <View style={{ gap: 8 }}>
          <Text size="head">{t("remind")}</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            <Chip label={t("never")} selected={place.remind == null} onPress={() => edit({ remind: null })} />
            {LEADS.map((n) => (
              <Chip key={n} label={`${n} ${t("minutes")}`} selected={place.remind === n} onPress={() => edit({ remind: n })} />
            ))}
          </View>
          <Text size="small" color={c.grey}>
            {t(pushed ? "pushHint" : "remindHint")}
          </Text>
          {pushAvailable && (
            <>
              <Text size="head">{t("tellChanges")}</Text>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Chip label={t("never")} selected={!place.changes} onPress={() => edit({ changes: false })} />
                <Chip label={t("yes")} selected={!!place.changes} onPress={() => edit({ changes: true })} />
              </View>
            </>
          )}
          {denied && (
            <>
              <Text size="small" color={c.red}>
                {t("denied")}
              </Text>
              <Button quiet label={t("openSettings")} onPress={() => Linking.openSettings()} />
            </>
          )}
        </View>
      )}
      <Text size="small" color={c.grey}>
        {t("localTime")}: {clock(now, timeZone)}
        {row && `\n${t("source")}: ${row.operator}\n${t("updated")}: ${dateTime(lang, row.updated_at)}`}
      </Text>
    </View>
  );
}

export default function PlaceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { places } = useStore();
  const place = places.find((p) => String(p.id) === id);
  return place ? <Details place={place} /> : null;
}

function Details({ place }: { place: FollowedPlace }) {
  const { t, lang, stories, unfollow, world, warnings } = useStore();
  const c = useColors();
  const router = useRouter();
  const hazards = usePlaceHazards(place);
  const failed = world.failed || warnings[place.id]?.failed;
  const word = new RegExp(`\\b${place.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`);
  const news = (stories.data ?? [])
    .filter((s) => word.test(`${s.translations.en.title} ${s.translations.en.deck ?? ""}`))
    .slice(0, 5);
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 28, paddingBottom: 40 }}>
      <Stack.Screen options={{ title: placeName(place, lang) }} />
      {COUNTRIES[place.country]?.airRaids && (
        <View style={{ gap: 8 }}>
          <AirRaidLine place={place} />
          <Text size="small" color={c.grey}>
            {t("sirens")}
          </Text>
        </View>
      )}
      <Section title={t("power")}>
        <Power place={place} />
      </Section>
      <Section title={t("hazardsNear")}>
        {hazards?.length ? (
          <View>
            {hazards.map((h) => (
              <HazardRow key={h.id} hazard={h} />
            ))}
          </View>
        ) : (
          <Text color={c.grey}>{t(hazards ? "noneNear" : failed ? "hazardsFail" : "loading")}</Text>
        )}
      </Section>
      {news.length > 0 && (
        <Section title={t("newsAbout")}>
          {news.map((s) => (
            <StoryRow key={s.id} story={s} />
          ))}
        </Section>
      )}
      <Button
        quiet
        label={t("remove")}
        onPress={() => {
          router.back();
          unfollow(place.id);
        }}
      />
    </ScrollView>
  );
}
