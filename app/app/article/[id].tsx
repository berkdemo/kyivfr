import { Stack, useLocalSearchParams } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { Image, ScrollView, Share, View } from "react-native";
import { SITE } from "../../src/countries";
import { dateTime, deskName } from "../../src/i18n";
import { storyImage, storyText } from "../../src/StoryRow";
import { useStore } from "../../src/store";
import { Button, dots, Text, useColors } from "../../src/ui";

export default function Article() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, lang, stories, saved, toggleSaved } = useStore();
  const c = useColors();
  const story = stories.data?.find((s) => s.id === id) ?? saved.find((s) => s.id === id);
  if (!story)
    return (
      <View style={{ padding: 16 }}>
        <Text>{t(stories.data || stories.failed ? "notFound" : "loading")}</Text>
      </View>
    );
  const text = storyText(story, lang);
  const image = storyImage(story);
  // The feed repeats the date and the summary at the top of the body.
  const body = (text.body ?? []).filter((p) => p !== text.deck && !/^\d{1,2} \S+ \d{4}, \d{2}:\d{2}/.test(p));
  const isSaved = saved.some((s) => s.id === story.id);
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
      <Stack.Screen options={{ title: deskName(lang, story.desk) }} />
      {image && (
        <Image
          source={{ uri: image }}
          accessibilityLabel={text.alt}
          style={{ width: "100%", aspectRatio: 16 / 9, backgroundColor: c.card }}
        />
      )}
      <View style={{ padding: 16, gap: 14 }}>
        {story.imageCredit?.name && (
          <Text size="small" color={c.grey}>
            {story.imageCredit.name}
          </Text>
        )}
        <Text size="hero" accessibilityRole="header">
          {text.title}
        </Text>
        <Text size="small" color={c.grey}>
          {dots(dateTime(lang, story.publishedAt), story.source?.name)}
        </Text>
        {!story.translations[lang] && (
          <Text size="small" color={c.orange}>
            {t("englishOnly")}
          </Text>
        )}
        {text.deck && <Text>{text.deck}</Text>}
        {body.map((p) => (
          <Text key={p}>{p}</Text>
        ))}
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, paddingTop: 8 }}>
          {story.source?.url && (
            <Button label={t("readSource")} onPress={() => WebBrowser.openBrowserAsync(story.source!.url)} />
          )}
          <Button quiet label={t(isSaved ? "saved" : "save")} onPress={() => toggleSaved(story)} />
          <Button
            quiet
            label={t("share")}
            onPress={() => Share.share({ message: `${text.title}\n${SITE}/article/${story.id}` }).catch(() => {})}
          />
        </View>
      </View>
    </ScrollView>
  );
}
