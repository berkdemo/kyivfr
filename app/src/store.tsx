import AsyncStorage from "@react-native-async-storage/async-storage";
import { getLocales } from "expo-localization";
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";
import { COUNTRIES, SITE, WORLD_NEWS } from "./countries";
import { loadWorld } from "./hazards";
import { getJson } from "./http";
import { type Key, translate } from "./i18n";
import { replaceReminders } from "./notify";
import { syncPush } from "./push";
import { reminders } from "./schedule";
import type { AirRaidFeed, FollowedPlace, Hazard, Lang, OutageFeed, Place, Story, Threat, WorldNews } from "./types";

type Settings = { lang: Lang; places: FollowedPlace[]; saved: Story[]; welcomed: boolean };

/** `data` is the last good answer. `failed` says that the newest request did not work. */
export type Feed<T> = { data: T | null; failed: boolean };
const empty = { data: null, failed: false };

type Store = Settings & {
  now: number;
  t: (key: Key) => string;
  stories: Feed<Story[]>;
  worldNews: Feed<WorldNews>;
  world: Feed<Hazard[]>;
  outages: Record<string, Feed<OutageFeed>>;
  airRaids: Record<string, Feed<AirRaidFeed>>;
  threats: Record<string, Feed<Threat[]>>;
  warnings: Record<number, Feed<Hazard[]>>;
  /** The push server sends the reminders, not this phone. */
  pushed: boolean;
  refresh: () => Promise<void>;
  setLang: (lang: Lang) => void;
  dismissWelcome: () => void;
  follow: (place: Place) => void;
  unfollow: (id: number) => void;
  editPlace: (id: number, change: Partial<Pick<FollowedPlace, "group" | "remind" | "changes">>) => void;
  toggleSaved: (story: Story) => void;
};

const Context = createContext<Store | null>(null);
export function useStore(): Store {
  const store = useContext(Context);
  if (!store) throw new Error("StoreProvider is missing");
  return store;
}

const SETTINGS = "settings-v1";
const STORIES = "stories-v1";
const WORLD = "world-news-v1";
const outageKey = (country: string) => "outages-v1-" + country;

function deviceLang(): Lang {
  const code = getLocales()[0]?.languageCode;
  return code === "uk" || code === "tr" ? code : "en";
}

async function readJson<T>(key: string): Promise<T | null> {
  try {
    const text = await AsyncStorage.getItem(key);
    return text ? (JSON.parse(text) as T) : null;
  } catch {
    return null;
  }
}
const writeJson = (key: string, value: unknown) =>
  AsyncStorage.setItem(key, JSON.stringify(value)).catch((e) => console.warn("Could not save " + key, e));

export function StoreProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [now, setNow] = useState(Date.now());
  const [stories, setStories] = useState<Feed<Story[]>>(empty);
  const [worldNews, setWorldNews] = useState<Feed<WorldNews>>(empty);
  const [world, setWorld] = useState<Feed<Hazard[]>>(empty);
  const [outages, setOutages] = useState<Store["outages"]>({});
  const [airRaids, setAirRaids] = useState<Store["airRaids"]>({});
  const [threats, setThreats] = useState<Store["threats"]>({});
  const [warnings, setWarnings] = useState<Store["warnings"]>({});
  const [pushed, setPushed] = useState(false);
  const jobs = useRef<Promise<unknown>>(Promise.resolve());
  const places = useRef<FollowedPlace[]>([]);
  places.current = settings?.places ?? [];

  useEffect(() => {
    (async () => {
      const defaults = { lang: deviceLang(), places: [], saved: [], welcomed: false };
      const [kept, oldStories, oldWorld, ...oldOutages] = await Promise.all([
        readJson<Partial<Settings>>(SETTINGS),
        readJson<Story[]>(STORIES),
        readJson<WorldNews>(WORLD),
        ...Object.keys(COUNTRIES).map(async (c) => [c, await readJson<OutageFeed>(outageKey(c))] as const),
      ]);
      if (oldStories) setStories((s) => (s.data ? s : { data: oldStories, failed: false }));
      if (oldWorld) setWorldNews((w) => (w.data ? w : { data: oldWorld, failed: false }));
      for (const [c, data] of oldOutages)
        if (data) setOutages((all) => (all[c]?.data ? all : { ...all, [c]: { data, failed: false } }));
      setSettings({ ...defaults, ...kept });
    })();
  }, []);

  useEffect(() => {
    if (settings) writeJson(SETTINGS, settings);
  }, [settings]);

  const refreshFast = useCallback(async () => {
    setNow(Date.now());
    await Promise.all(
      Object.entries(COUNTRIES).map(async ([c, country]) => {
        if (country.airRaids)
          await country.airRaids
            .load()
            .then((data) => setAirRaids((all) => ({ ...all, [c]: { data, failed: false } })))
            .catch(() => setAirRaids((all) => ({ ...all, [c]: { data: all[c]?.data ?? null, failed: true } })));
        if (country.threats)
          await country
            .threats()
            .then((data) => setThreats((all) => ({ ...all, [c]: { data, failed: false } })))
            .catch(() => setThreats((all) => ({ ...all, [c]: { data: null, failed: true } })));
      }),
    );
    setNow(Date.now());
  }, []);

  const refreshSlow = useCallback(async () => {
    const followed = places.current;
    const jobs: Promise<unknown>[] = [
      getJson<Story[]>(SITE + "/data/stories.json")
        .then((data) => {
          if (!Array.isArray(data)) throw new Error("Unexpected news feed");
          const list = data
            .filter((s) => s?.id && s.translations?.en?.title)
            .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
          setStories({ data: list, failed: false });
          return writeJson(STORIES, list);
        })
        .catch(() => setStories((s) => ({ ...s, failed: true }))),
      getJson<WorldNews>(WORLD_NEWS)
        .then((data) => {
          if (!Array.isArray(data?.events) || !Array.isArray(data.articles)) throw new Error("Unexpected world news");
          setWorldNews({ data, failed: false });
          return writeJson(WORLD, data);
        })
        .catch(() => setWorldNews((w) => ({ ...w, failed: true }))),
      loadWorld()
        .then((data) => setWorld({ data, failed: false }))
        .catch(() => setWorld({ data: null, failed: true })),
    ];
    for (const c of new Set(followed.map((p) => p.country))) {
      const source = COUNTRIES[c]?.outages;
      if (!source) continue;
      jobs.push(
        source
          .load()
          .then((data) => {
            setOutages((all) => ({ ...all, [c]: { data, failed: false } }));
            return writeJson(outageKey(c), data);
          })
          .catch(() => setOutages((all) => ({ ...all, [c]: { data: all[c]?.data ?? null, failed: true } }))),
      );
    }
    for (const p of followed) {
      const load = COUNTRIES[p.country]?.warnings;
      if (!load) continue;
      jobs.push(
        load(p)
          .then((data) => setWarnings((all) => ({ ...all, [p.id]: { data, failed: false } })))
          .catch(() => setWarnings((all) => ({ ...all, [p.id]: { data: null, failed: true } }))),
      );
    }
    await Promise.all(jobs);
  }, []);

  const refresh = useCallback(async () => {
    await Promise.all([refreshFast(), refreshSlow()]);
  }, [refreshFast, refreshSlow]);

  const ready = settings !== null;
  const followedIds = settings?.places.map((p) => p.id).join() ?? "";

  // Feeds are only polled while the app is on screen.
  useEffect(() => {
    if (!ready) return;
    let timers: ReturnType<typeof setInterval>[] = [];
    const stop = () => {
      timers.forEach(clearInterval);
      timers = [];
    };
    const start = () => {
      stop();
      refresh();
      timers = [setInterval(refreshFast, 30000), setInterval(refreshSlow, 300000)];
    };
    if (AppState.currentState !== "background") start();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") start();
      else if (state === "background") stop();
    });
    return () => {
      stop();
      sub.remove();
    };
  }, [ready, followedIds, refresh, refreshFast, refreshSlow]);

  useEffect(() => {
    if (!settings) return;
    const timeZoneOf = (p: Place) => COUNTRIES[p.country]?.timeZone;
    const list = reminders(
      settings.places,
      (p) => {
        const region = COUNTRIES[p.country]?.outages?.region(p);
        const row = region ? outages[p.country]?.data?.regions[region] : undefined;
        const timeZone = timeZoneOf(p);
        return row && timeZone ? { row, timeZone } : null;
      },
      Date.now(),
    );
    const run = async () => {
      const byServer = await syncPush(settings.places, settings.lang, (p) => placeName(p, settings.lang));
      setPushed(byServer);
      await replaceReminders(byServer ? [] : list, settings.lang, (id) => {
        const p = settings.places.find((x) => x.id === id);
        return p && { name: placeName(p, settings.lang), timeZone: timeZoneOf(p) };
      });
    };
    // One at a time, so that an older list cannot overwrite a newer one.
    jobs.current = jobs.current.then(run).catch((e) => console.warn("Reminders were not updated", e));
  }, [settings, outages]);

  const store = useMemo<Store | null>(() => {
    if (!settings) return null;
    const edit = (change: (s: Settings) => Partial<Settings>) =>
      setSettings((s) => (s ? { ...s, ...change(s) } : s));
    return {
      ...settings,
      now,
      stories,
      worldNews,
      world,
      outages,
      airRaids,
      threats,
      warnings,
      pushed,
      refresh,
      t: (key) => translate(settings.lang, key),
      setLang: (lang) => edit(() => ({ lang })),
      dismissWelcome: () => edit(() => ({ welcomed: true })),
      follow: (place) =>
        edit((s) =>
          s.places.some((p) => p.id === place.id)
            ? {}
            : { welcomed: true, places: [...s.places, { ...place, remind: null }] },
        ),
      unfollow: (id) => edit((s) => ({ places: s.places.filter((p) => p.id !== id) })),
      editPlace: (id, change) =>
        edit((s) => ({ places: s.places.map((p) => (p.id === id ? { ...p, ...change } : p)) })),
      toggleSaved: (story) =>
        edit((s) => ({
          saved: s.saved.some((x) => x.id === story.id)
            ? s.saved.filter((x) => x.id !== story.id)
            : [story, ...s.saved],
        })),
    };
  }, [settings, now, stories, worldNews, world, outages, airRaids, threats, warnings, pushed, refresh]);

  return store && <Context.Provider value={store}>{children}</Context.Provider>;
}

export const placeName = (p: Place, lang: Lang) => (lang === "uk" && p.nameUk ? p.nameUk : p.name);
