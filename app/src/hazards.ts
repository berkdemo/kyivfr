import { km } from "./geo";
import { getJson } from "./http";
import type { Hazard, HazardKind, Level, Place } from "./types";

const USGS = "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson";
const GDACS = "https://www.gdacs.org/gdacsapi/api/events/geteventlist/EVENTS4APP";

type Feature = {
  id?: string;
  geometry: { type: string; coordinates: number[] } | null;
  properties: Record<string, any>;
};
type Collection = { features: Feature[] };

const KINDS: Record<string, HazardKind> = {
  TC: "cyclone",
  FL: "flood",
  VO: "volcano",
  WF: "wildfire",
  DR: "drought",
};
/** How far from its reported centre an event counts as near a place. */
const RADIUS: Partial<Record<HazardKind, number>> = {
  cyclone: 500,
  flood: 200,
  volcano: 100,
  wildfire: 50,
};

const point = (f: Feature) =>
  f.geometry?.type === "Point"
    ? { lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] }
    : {};

export function fromUsgs(data: Collection): Hazard[] {
  return data.features.map((f) => {
    const p = f.properties;
    const level: Level =
      p.alert === "red" || p.mag >= 7 ? "red" : p.alert === "orange" || p.mag >= 6 ? "orange" : "yellow";
    return {
      id: "usgs-" + (f.id ?? p.code),
      kind: "earthquake",
      level,
      title: p.title,
      source: "USGS",
      url: p.url,
      magnitude: p.mag,
      at: p.time,
      ...point(f),
    };
  });
}

/** Earthquakes are left out because USGS reports them with more detail. */
export function fromGdacs(data: Collection): Hazard[] {
  return data.features
    .filter((f) => KINDS[f.properties.eventtype] && String(f.properties.iscurrent) === "true")
    .map((f) => {
      const p = f.properties;
      const level = String(p.alertlevel).toLowerCase();
      return {
        id: `gdacs-${p.eventtype}-${p.eventid}`,
        kind: KINDS[p.eventtype],
        level: level === "red" || level === "orange" ? level : "yellow",
        title: p.name,
        detail: p.severitydata?.severitytext || undefined,
        source: "GDACS",
        url: p.url?.report,
        at: Date.parse(p.fromdate + "Z"),
        ...point(f),
      };
    });
}

/** Throws unless both sources answer, so that a gap is never shown as "nothing happening". */
export async function loadWorld(): Promise<Hazard[]> {
  const [quakes, events] = await Promise.all([getJson<Collection>(USGS), getJson<Collection>(GDACS)]);
  return [...fromUsgs(quakes), ...fromGdacs(events)].sort((a, b) => b.at - a.at);
}

export function near(hazards: Hazard[], place: Place): Hazard[] {
  return hazards.filter((h) => {
    if (h.lat == null || h.lon == null) return false;
    // 100 km at magnitude 4.5, doubling with each step.
    const reach = h.magnitude ? 100 * 2 ** (h.magnitude - 4.5) : RADIUS[h.kind];
    return reach != null && km(place, { lat: h.lat, lon: h.lon }) <= reach;
  });
}
