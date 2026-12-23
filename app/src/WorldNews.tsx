import * as WebBrowser from "expo-web-browser";
import { Pressable, View } from "react-native";
import { dateTime, dayName, deskName } from "./i18n";
import { useStore } from "./store";
import type { WorldArticle, WorldEvent, WorldNews } from "./types";
import { dots, Text, useColors } from "./ui";

/** Older than this and the reader is told. */
const STALE = 3 * 3600000;

export type Row = { key: string } & (
  | { kind: "day"; date: string }
  | { kind: "event"; event: WorldEvent }
  | { kind: "reads" }
  | { kind: "article"; article: WorldArticle }
);

export function worldRows(news: WorldNews | null): Row[] {
  if (!news) return [];
  const days = [...new Set(news.events.map((e) => e.date))];
  return [
    ...days.flatMap((date): Row[] => [
      { kind: "day", key: date, date },
      ...news.events
        .filter((e) => e.date === date)
        .map((event): Row => ({ kind: "event", key: date + event.text, event })),
    ]),
    ...(news.articles.length ? [{ kind: "reads", key: "reads" } as const] : []),
    ...news.articles.map((article): Row => ({ kind: "article", key: article.url, article })),
  ];
}

const open = (url: string) => WebBrowser.openBrowserAsync(url).catch(() => {});

function LinkText({ label, url }: { label: string; url: string }) {
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => open(url)}
      style={{ minHeight: 44, justifyContent: "center" }}
    >
      <Text size="small" style={{ fontWeight: "600", textDecorationLine: "underline" }}>
        {label}
      </Text>
    </Pressable>
  );
}

export function WorldRow({ row }: { row: Row }) {
  const { t, lang } = useStore();
  const c = useColors();
  if (row.kind === "day" || row.kind === "reads")
    return (
      <Text size="title" accessibilityRole="header">
        {row.kind === "day" ? dayName(lang, row.date) : t("longReads")}
      </Text>
    );
  const line = { borderBottomWidth: 1, borderBottomColor: c.rule } as const;
  if (row.kind === "article") {
    const { title, deck, author, url, at } = row.article;
    return (
      <Pressable accessibilityRole="link" onPress={() => open(url)}>
        <View style={{ gap: 6, paddingBottom: 16, ...line }}>
          <Text size="head">{title}</Text>
          {!!deck && <Text color={c.grey}>{deck}</Text>}
          <Text size="small" color={c.grey}>
            {dots(author, "Global Voices", dateTime(lang, at))}
          </Text>
        </View>
      </Pressable>
    );
  }
  const { desk, topic, text, links } = row.event;
  return (
    <View style={{ gap: 6, paddingBottom: 4, ...line }}>
      <Text size="small" color={c.grey}>
        {dots(deskName(lang, desk), topic)}
      </Text>
      <Text>{text}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 18 }}>
        {links.map((l) => (
          <LinkText key={l.url} label={l.name} url={l.url} />
        ))}
      </View>
    </View>
  );
}

export function WorldNotice() {
  const { t, lang, worldNews, now } = useStore();
  const c = useColors();
  const at = worldNews.data?.eventsAt;
  return (
    <>
      {lang !== "en" && (
        <Text size="small" color={c.grey}>
          {t("worldEnglish")}
        </Text>
      )}
      {!!at && now - at > STALE && (
        <Text size="small" color={c.orange}>
          {t("worldOld")} {dateTime(lang, at)}
        </Text>
      )}
    </>
  );
}

export function WorldFooter() {
  const { t } = useStore();
  const c = useColors();
  return (
    <View>
      <Text size="small" color={c.grey}>
        {t("worldCredit")}
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 18 }}>
        <LinkText label="Wikipedia" url="https://en.wikipedia.org/wiki/Portal:Current_events" />
        <LinkText label="CC BY-SA 4.0" url="https://creativecommons.org/licenses/by-sa/4.0/" />
        <LinkText label="Global Voices" url="https://globalvoices.org/" />
        <LinkText label="CC BY 3.0" url="https://creativecommons.org/licenses/by/3.0/" />
      </View>
    </View>
  );
}
