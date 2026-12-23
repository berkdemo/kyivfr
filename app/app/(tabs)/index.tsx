import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, RefreshControl, ScrollView, View } from "react-native";
import { airRaid, COUNTRIES } from "../../src/countries";
import { deskName } from "../../src/i18n";
import { AirRaidLine } from "../../src/PlaceStatus";
import { StoryRow } from "../../src/StoryRow";
import { placeName, useStore } from "../../src/store";
import type { Story } from "../../src/types";
import { Button, Card, Chip, Text, useColors } from "../../src/ui";
import { type Row, WorldFooter, WorldNotice, WorldRow, worldRows } from "../../src/WorldNews";

export default function Today() {
  const { t, lang, stories, worldNews, refresh, welcomed, dismissWelcome, places, airRaids, now } = useStore();
  const c = useColors();
  const router = useRouter();
  const [desk, setDesk] = useState<string | null>(null);
  const [showWorld, setShowWorld] = useState(false);
  const [pulling, setPulling] = useState(false);

  const desks = useMemo(() => [...new Set((stories.data ?? []).map((s) => s.desk))], [stories.data]);
  const list = useMemo(() => {
    const all = (stories.data ?? []).filter((s) => !desk || s.desk === desk);
    const hero = desk ? undefined : all.find((s) => s.slot === "hero");
    return hero ? [hero, ...all.filter((s) => s !== hero)] : all;
  }, [stories.data, desk]);

  const events = useMemo(() => worldRows(worldNews.data), [worldNews.data]);
  const feed = showWorld ? worldNews : stories;
  const pick = (next: string | null, world = false) => {
    setDesk(next);
    setShowWorld(world);
  };

  const underAlert = places.filter((p) => {
    const source = COUNTRIES[p.country]?.airRaids;
    return source && airRaid(airRaids[p.country]?.data ?? null, source.region(p), now) === "active";
  });

  return (
    <FlatList<Story | Row>
      data={showWorld ? events : list}
      keyExtractor={(item) => ("translations" in item ? item.id : item.key)}
      renderItem={({ item, index }) =>
        "translations" in item ? <StoryRow story={item} lead={index === 0} /> : <WorldRow row={item} />
      }
      contentContainerStyle={{ padding: 16, gap: 16 }}
      refreshControl={
        <RefreshControl
          refreshing={pulling}
          onRefresh={async () => {
            setPulling(true);
            await refresh();
            setPulling(false);
          }}
        />
      }
      ListHeaderComponent={
        <View style={{ gap: 16 }}>
          {underAlert.map((p) => (
            <View key={p.id} style={{ gap: 6 }}>
              <Text size="head">{placeName(p, lang)}</Text>
              <AirRaidLine place={p} />
            </View>
          ))}
          {!welcomed && (
            <Card>
              <Text size="title">{t("followTitle")}</Text>
              <Text>{t("followText")}</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, paddingTop: 6 }}>
                <Button label={t("addPlace")} onPress={() => router.push("/add-place")} />
                <Button quiet label={t("justNews")} onPress={dismissWelcome} />
              </View>
            </Card>
          )}
          {feed.failed && feed.data && (
            <Text size="small" color={c.orange}>
              {t("offline")}
            </Text>
          )}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginHorizontal: -16 }}
            contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}
          >
            <Chip label={t("all")} selected={!desk && !showWorld} onPress={() => pick(null)} />
            <Chip label={t("world")} selected={showWorld} onPress={() => pick(null, true)} />
            {desks.map((d) => (
              <Chip key={d} label={deskName(lang, d)} selected={d === desk} onPress={() => pick(d)} />
            ))}
          </ScrollView>
          {showWorld && <WorldNotice />}
        </View>
      }
      ListFooterComponent={showWorld && events.length ? <WorldFooter /> : undefined}
      ListEmptyComponent={
        <View style={{ gap: 12, paddingVertical: 24 }}>
          <Text>{t(feed.failed ? "newsFail" : "loading")}</Text>
          {feed.failed && <Button label={t("retry")} onPress={refresh} />}
        </View>
      }
    />
  );
}
