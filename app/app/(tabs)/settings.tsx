import Constants from "expo-constants";
import * as WebBrowser from "expo-web-browser";
import { Linking, ScrollView, View } from "react-native";
import { SITE } from "../../src/countries";
import { LANGS } from "../../src/i18n";
import { StoryRow } from "../../src/StoryRow";
import { useStore } from "../../src/store";
import { Button, Chip, Section, Text, useColors } from "../../src/ui";

export default function Settings() {
  const { t, lang, setLang, saved } = useStore();
  const c = useColors();
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 28 }}>
      <Section title={t("language")}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {LANGS.map(([code, name]) => (
            <Chip key={code} label={name} selected={code === lang} onPress={() => setLang(code)} />
          ))}
        </View>
      </Section>
      <Section title={t("savedStories")}>
        {saved.length ? (
          saved.map((s) => <StoryRow key={s.id} story={s} />)
        ) : (
          <Text color={c.grey}>{t("noSaved")}</Text>
        )}
      </Section>
      <Section title={t("about")}>
        <Text size="small">{t("sirens")}</Text>
        <Text size="small" color={c.grey}>
          {t("sources")}
        </Text>
        <Button quiet label={t("privacy")} onPress={() => WebBrowser.openBrowserAsync(`${SITE}/privacy/?lang=${lang}`)} />
        <Button quiet label={t("contact")} onPress={() => Linking.openURL("mailto:info@thekyivfrontline.com")} />
        <Text size="small" color={c.grey}>
          {Constants.expoConfig?.version}
        </Text>
      </Section>
    </ScrollView>
  );
}
