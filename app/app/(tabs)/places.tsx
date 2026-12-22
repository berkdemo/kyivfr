import { useRouter } from "expo-router";
import { Pressable, ScrollView } from "react-native";
import { PlaceSummary } from "../../src/PlaceStatus";
import { flag } from "../../src/places";
import { placeName, useStore } from "../../src/store";
import { Button, Card, Text } from "../../src/ui";

export default function Places() {
  const { t, lang, places } = useStore();
  const router = useRouter();
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
      {!places.length && (
        <>
          <Text size="title">{t("noPlaces")}</Text>
          <Text>{t("followText")}</Text>
        </>
      )}
      {places.map((p) => (
        <Pressable
          key={p.id}
          accessibilityRole="button"
          onPress={() => router.push({ pathname: "/place/[id]", params: { id: String(p.id) } })}
        >
          <Card>
            <Text size="title">
              {flag(p.country)} {placeName(p, lang)}
            </Text>
            <PlaceSummary place={p} />
          </Card>
        </Pressable>
      ))}
      <Button label={t("addPlace")} onPress={() => router.push("/add-place")} />
    </ScrollView>
  );
}
