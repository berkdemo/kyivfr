import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, Pressable, TextInput, View } from "react-native";
import { flag, searchPlaces } from "../src/places";
import { placeName, useStore } from "../src/store";
import { Text, useColors } from "../src/ui";

export default function AddPlace() {
  const { t, lang, follow } = useStore();
  const c = useColors();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const found = useMemo(() => searchPlaces(query), [query]);
  return (
    <View style={{ flex: 1, padding: 16, gap: 12 }}>
      <TextInput
        autoFocus
        value={query}
        onChangeText={setQuery}
        placeholder={t("searchCity")}
        accessibilityLabel={t("searchCity")}
        placeholderTextColor={c.grey}
        autoCorrect={false}
        style={{
          fontSize: 17,
          color: c.ink,
          backgroundColor: c.card,
          borderRadius: 10,
          paddingHorizontal: 14,
          minHeight: 48,
        }}
      />
      <FlatList
        data={found}
        keyboardShouldPersistTaps="handled"
        keyExtractor={(p) => String(p.id)}
        ListEmptyComponent={query.trim() ? <Text color={c.grey}>{t("noMatch")}</Text> : undefined}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              follow(item);
              router.back();
              router.push({ pathname: "/place/[id]", params: { id: String(item.id) } });
            }}
            style={{ minHeight: 48, justifyContent: "center", borderBottomWidth: 1, borderBottomColor: c.rule }}
          >
            <Text>
              {flag(item.country)} {placeName(item, lang)}{" "}
              <Text size="small" color={c.grey}>
                {item.country}
              </Text>
            </Text>
          </Pressable>
        )}
      />
    </View>
  );
}
