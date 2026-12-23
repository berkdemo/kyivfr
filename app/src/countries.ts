/**
 * What the app can do in each country. News and natural hazards work everywhere.
 * To add a country, write an entry here. A place in a country without an entry
 * still gets worldwide hazards.
 */
import { getJson } from "./http";
import type { AirRaid, AirRaidFeed, Hazard, OutageFeed, Place, Threat } from "./types";

export const SITE = "https://thekyivfrontline.com";
export const WORLD_NEWS = "https://kyiv-frontline-world.berkecankelleci.workers.dev/";
const BRIDGE = "https://kyivfr-public-bridge.berkecankelleci.workers.dev";

export type Country = {
  timeZone?: string;
  outages?: { load: () => Promise<OutageFeed>; region: (place: Place) => string | undefined };
  airRaids?: { load: () => Promise<AirRaidFeed>; region: (place: Place) => string | undefined };
  threats?: () => Promise<Threat[]>;
  /** Official warnings for one place. */
  warnings?: (place: Place) => Promise<Hazard[]>;
};

type NwsAlerts = { features: { properties: Record<string, any> }[] };

export function fromNws(data: NwsAlerts): Hazard[] {
  return data.features
    .map((f) => f.properties)
    .filter((p) => p.status === "Actual" && p.messageType !== "Cancel" && p.severity !== "Minor")
    .map((p) => ({
      id: "nws-" + p.id,
      kind: "weather",
      level: p.severity === "Extreme" ? "red" : p.severity === "Severe" ? "orange" : "yellow",
      title: p.event,
      detail: p.headline ?? undefined,
      source: p.senderName || "NWS",
      at: Date.parse(p.sent),
    }));
}

export const COUNTRIES: Record<string, Country> = {
  UA: {
    timeZone: "Europe/Kyiv",
    outages: {
      load: () => getJson<OutageFeed>(SITE + "/data/power.json"),
      region: (p) => p.region,
    },
    airRaids: {
      load: () => getJson<AirRaidFeed>(BRIDGE + "/data/threats.json"),
      // Alerts are declared by oblast. Only Kyiv has its own.
      region: (p) => (p.region === "dnipro" ? "dnipropetrovsk-oblast" : p.region),
    },
    threats: async () =>
      (await getJson<{ threats: Threat[] }>(BRIDGE + "/api/threats")).threats,
  },
  US: {
    warnings: async (p) =>
      fromNws(await getJson<NwsAlerts>(`https://api.weather.gov/alerts/active?point=${p.lat},${p.lon}`)),
  },
};

/** An alert reading older than this says nothing about now. */
const FRESH = 150000;

export const isFresh = (feed: AirRaidFeed | null, now: number): feed is AirRaidFeed =>
  !!feed && Math.abs(now - Date.parse(feed.updated_at)) < FRESH;

export function airRaid(feed: AirRaidFeed | null, region: string | undefined, now: number): AirRaid {
  if (!isFresh(feed, now) || !region) return "unknown";
  const active = feed.regions[region]?.alert_active;
  return active === true ? "active" : active === false ? "clear" : "unknown";
}
