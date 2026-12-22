import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, RefreshControl, ScrollView, View } from "react-native";
import { airRaid, COUNTRIES } from "../../src/countries";
import { deskName } from "../../src/i18n";
import { AirRaidLine } from "../../src/PlaceStatus";
import { StoryRow } from "../../src/StoryRow";
import { placeName, useStore } from "../../src/store";
import { Button, Card, Chip, Text, useColors } from "../../src/ui";

export default function Today() {
  const { t, lang, stories, refresh, welcomed, dismissWelcome, places, airRaids, now } = useStore();
  const c = useColors();
  const router = useRouter();
  const [desk, setDesk] = useState<string | null>(null);
  const [pulling, setPulling] = useState(false);

  const desks = useMemo(() => [...new Set((stories.data ?? []).map((s) => s.desk))], [stories.data]);
  const list = useMemo(() => {
    const all = (stories.data ?? []).filter((s) => !desk || s.desk === desk);
    const hero = desk ? undefined : all.find((s) => s.slot === "hero");
    return hero ? [hero, ...all.filter((s) => s !== hero)] : all;
  }, [stories.data, desk]);

  const underAlert = places.filter((p) => {
    const source = COUNTRIES[p.country]?.airRaids;
    return source && airRaid(airRaids[p.country]?.data ?? null, source.region(p), now) === "active";
  });

  return (
    <FlatList
      data={list}
      keyExtractor={(s) => s.id}
      renderItem={({ item, index }) => <StoryRow story={item} lead={index === 0} />}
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
          {stories.failed && stories.data && (
            <Text size="small" color={c.orange}>
              {t("offline")}
            </Text>
          )}
          {desks.length > 1 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginHorizontal: -16 }}
              contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}
            >
              <Chip label={t("all")} selected={!desk} onPress={() => setDesk(null)} />
              {desks.map((d) => (
                <Chip key={d} label={deskName(lang, d)} selected={d === desk} onPress={() => setDesk(d)} />
              ))}
            </ScrollView>
          )}
        </View>
      }
      ListEmptyComponent={
        <View style={{ gap: 12, paddingVertical: 24 }}>
          <Text>{t(stories.failed ? "newsFail" : "loading")}</Text>
          {stories.failed && <Button label={t("retry")} onPress={refresh} />}
        </View>
      }
    />
  );
}
