import data from "../assets/data/places.json";
import type { Place } from "./types";

type Row = [number, string, string, number, number, string?, string?, string?];

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/ı/g, "i")
    .replace(/['’ʼ`]/g, "");

let index: { place: Place; words: string }[] | null = null;

// The rows are sorted by population, so the first matches are the largest cities.
const all = () =>
  (index ??= (data as unknown as Row[]).map(([id, name, country, lat, lon, region, local, more]) => ({
    place: {
      id,
      name,
      country,
      lat,
      lon,
      region: region || undefined,
      nameUk: country === "UA" ? local : undefined,
    },
    words: " " + fold([name, local, more].filter(Boolean).join(" ")),
  })));

export function searchPlaces(query: string, limit = 30): Place[] {
  const q = fold(query.trim());
  if (!q) return [];
  const out: Place[] = [];
  for (const { place, words } of all()) {
    if (words.includes(" " + q)) out.push(place);
    if (out.length === limit) break;
  }
  return out;
}

export const flag = (country: string) =>
  String.fromCodePoint(...[...country].map((c) => 0x1f1a5 + c.charCodeAt(0)));
