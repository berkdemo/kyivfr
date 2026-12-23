import { Link } from "expo-router";
import { Image, Pressable, View } from "react-native";
import { SITE } from "./countries";
import { dateTime, deskName } from "./i18n";
import { useStore } from "./store";
import type { Lang, Story } from "./types";
import { dots, Text, useColors } from "./ui";

export const storyText = (story: Story, lang: Lang) => story.translations[lang] ?? story.translations.en;
export const storyImage = (story: Story) =>
  !story.image ? null : /^https:/.test(story.image) ? story.image : `${SITE}/${story.image.replace(/^\//, "")}`;

export function StoryRow({ story, lead }: { story: Story; lead?: boolean }) {
  const { lang } = useStore();
  const c = useColors();
  const text = storyText(story, lang);
  const image = storyImage(story);
  return (
    <Link href={{ pathname: "/article/[id]", params: { id: story.id } }} asChild>
      <Pressable accessibilityRole="link">
        <View
          style={{
            flexDirection: lead ? "column" : "row",
            gap: 12,
            paddingBottom: 16,
            borderBottomWidth: 1,
            borderBottomColor: c.rule,
          }}
        >
          {lead && image && (
            <Image source={{ uri: image }} style={{ width: "100%", aspectRatio: 16 / 9, backgroundColor: c.card }} />
          )}
          <View style={{ flex: lead ? undefined : 1, gap: 6 }}>
            <Text size={lead ? "hero" : "head"}>{text.title}</Text>
            {lead && text.deck && <Text color={c.grey}>{text.deck}</Text>}
            <Text size="small" color={c.grey}>
              {dots(dateTime(lang, story.publishedAt), deskName(lang, story.desk))}
            </Text>
          </View>
          {!lead && image && (
            <Image source={{ uri: image }} style={{ width: 112, height: 72, backgroundColor: c.card }} />
          )}
        </View>
      </Pressable>
    </Link>
  );
}
