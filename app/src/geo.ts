type Point = { lat: number; lon: number };

export function km(a: Point, b: Point): number {
  const r = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * r) / 2) ** 2 +
    Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}

// The same projections as scripts/build-geo.py, which draws the outlines.
export const WORLD = {
  width: 720,
  height: 288,
  project: (p: Point) => ({ x: (p.lon + 180) * 2, y: (84 - p.lat) * 2 }),
};
export const UKRAINE = {
  width: 736,
  height: 512,
  project: (p: Point) => ({ x: (p.lon - 22) * 40, y: (52.6 - p.lat) * 61 }),
};
