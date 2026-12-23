export type Lang = "en" | "uk" | "tr";

export type Place = {
  id: number;
  name: string;
  /** Ukrainian name, only for places in Ukraine. */
  nameUk?: string;
  country: string;
  lat: number;
  lon: number;
  /** Region key in the country's own feeds. */
  region?: string;
};

export type FollowedPlace = Place & {
  /** Outage group picked by the user. */
  group?: string;
  /** Minutes before a change to send a reminder, or null for none. */
  remind: number | null;
  /** Whether to be told about schedule changes and emergency outages. */
  changes?: boolean;
};

export type HazardKind =
  | "earthquake"
  | "cyclone"
  | "flood"
  | "volcano"
  | "wildfire"
  | "drought"
  | "weather";
export type Level = "red" | "orange" | "yellow";

export type Hazard = {
  id: string;
  kind: HazardKind;
  level: Level;
  title: string;
  detail?: string;
  source: string;
  url?: string;
  lat?: number;
  lon?: number;
  magnitude?: number;
  /** Milliseconds since the epoch. */
  at: number;
};

export type SlotState = "on" | "off" | "possible";
export type Slot = { start: string; end: string; state: SlotState };
export type OutageRow = {
  operator: string;
  mode: string;
  date: string;
  source_url?: string;
  updated_at: string;
  queues: Record<string, Slot[]> | null;
};
export type OutageFeed = { updated_at: string; regions: Record<string, OutageRow> };

export type AirRaidFeed = {
  updated_at: string;
  regions: Record<string, { alert_active: boolean }>;
};
export type AirRaid = "active" | "clear" | "unknown";

export type Threat = {
  id: string;
  type: string;
  lon: number;
  lat: number;
  location: string;
  source: string;
  reportedAt: string;
  expiresAt: string;
};

type Translation = { title: string; deck?: string; body?: string[]; alt?: string };
export type Story = {
  id: string;
  publishedAt: string;
  desk: string;
  slot?: string;
  image?: string;
  imageCredit?: { name: string; url?: string };
  source?: { name: string; url: string };
  translations: { en: Translation } & Partial<Record<Lang, Translation>>;
};

/** What worker/world.js serves. */
export type WorldEvent = {
  /** Day in UTC. */
  date: string;
  desk: string;
  topic: string;
  text: string;
  links: { name: string; url: string }[];
};
export type WorldArticle = { title: string; deck: string; author: string; url: string; at: number };
export type WorldNews = { events: WorldEvent[]; articles: WorldArticle[]; eventsAt: number; articlesAt: number };
