"""Rebuild assets/data/places.json, ukraine.json and world.json.

Usage: python3 scripts/build-geo.py <dir>
<dir> holds cities15000.txt from GeoNames and land-110m.json from the npm package world-atlas.
The world map is land only on purpose: Natural Earth's country borders draw Crimea as Russian.
"""
import json, os, re, sys

src = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
geo = os.path.join(here, "../../data/geo")
out = os.path.join(here, "../assets/data")

# GeoNames admin1 code -> region slug used by the site's feeds. Crimea and Sevastopol have no feed.
UA = {"01": "cherkasy", "02": "chernihiv", "03": "chernivtsi", "04": "dnipropetrovsk", "05": "donetsk",
      "06": "ivano-frankivsk", "07": "kharkiv", "08": "kherson", "09": "khmelnytskyi", "10": "kirovohrad",
      "13": "kyiv", "14": "luhansk", "15": "lviv", "16": "mykolaiv", "17": "odesa", "18": "poltava",
      "19": "rivne", "21": "sumy", "22": "ternopil", "23": "vinnytsia", "24": "volyn", "25": "zakarpattia",
      "26": "zaporizhzhia", "27": "zhytomyr"}

def write(name, data):
    with open(os.path.join(out, name), "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))

uk_names = json.load(open(os.path.join(geo, "ua-places.json"), encoding="utf-8"))

def ukrainian(lat, lon):
    """Ukrainian spelling of the town the site's own gazetteer has at this spot, if any."""
    near = min(uk_names, key=lambda t: abs(t["coordinates"][0] - lon) + abs(t["coordinates"][1] - lat))
    x, y = near["coordinates"]
    return near["uk"] if abs(x - lon) + abs(y - lat) < 0.06 else None

def cyrillic(alternates):
    """Every Cyrillic spelling, so a town can be searched for even when its Ukrainian name is unknown."""
    return " ".join(sorted({n for n in alternates.split(",") if re.fullmatch(r"[А-Яа-яІіЇїЄєҐґ'’ -]+", n)}))

places = []
for line in open(os.path.join(src, "cities15000.txt"), encoding="utf-8"):
    c = line.rstrip("\n").split("\t")
    pop, cc, code = int(c[14]), c[8], c[7]
    if code in ("PPLX", "PPLH", "PPLQ", "PPLW") or (pop < 100000 and cc != "UA" and code != "PPLC"):
        continue
    lat, lon = round(float(c[4]), 3), round(float(c[5]), 3)
    row = [int(c[0]), c[1], cc, lat, lon, pop]
    if cc == "UA":
        slug = {"703448": "kyiv", "709930": "dnipro"}.get(c[0]) or (UA[c[10]] + "-oblast" if c[10] in UA else "")
        row += [slug, ukrainian(lat, lon) or c[1], cyrillic(c[3])]
    elif c[2] != c[1]:
        row += ["", c[2]]
    places.append(row)
places.sort(key=lambda r: -r[5])
write("places.json", [r[:5] + r[6:] for r in places])

def path(rings, project):
    d = ""
    for ring in rings:
        pts = []
        for lon, lat in ring:
            x, y = project(lon, lat)
            p = f"{x:.1f} {y:.1f}"
            if not pts or pts[-1] != p:
                pts.append(p)
        if len(pts) > 3:
            d += "M" + "L".join(pts) + "Z"
    return d

# Equirectangular projections. src/geo.ts repeats these two formulas.
world = lambda lon, lat: ((lon + 180) * 2, (84 - lat) * 2)
ukraine = lambda lon, lat: ((lon - 22) * 40, (52.6 - lat) * 61)

shapes = []
for f in json.load(open(os.path.join(geo, "ukraine-oblasts.geojson"), encoding="utf-8"))["features"]:
    p, g = f["properties"], f["geometry"]
    polys = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
    shapes.append({"uid": p["uid"], "en": p["name_en"], "uk": p["name_uk"], "tr": p["name_tr"],
                   "d": "".join(path(poly, ukraine) for poly in polys)})
write("ukraine.json", shapes)

topo = json.load(open(os.path.join(src, "land-110m.json")))
sx, sy = topo["transform"]["scale"]; tx, ty = topo["transform"]["translate"]
arcs = []
for arc in topo["arcs"]:
    x = y = 0; pts = []
    for dx, dy in arc:
        x += dx; y += dy
        pts.append((x * sx + tx, y * sy + ty))
    arcs.append(pts)
def ring(ids):
    pts = []
    for i in ids:
        a = arcs[i] if i >= 0 else arcs[~i][::-1]
        pts += a if not pts else a[1:]
    return pts
polys = []
for g in topo["objects"]["land"]["geometries"]:
    polys += g["arcs"] if g["type"] == "MultiPolygon" else [g["arcs"]]

def unwrap(pts):
    """Keep a ring in one piece across the 180th meridian, with a copy for the other edge of the map."""
    out, shift = [pts[0]], 0
    for (a, _), (b, lat) in zip(pts, pts[1:]):
        shift += 360 if b - a < -180 else -360 if b - a > 180 else 0
        out.append((b + shift, lat))
    copies = [out]
    if max(x for x, _ in out) > 180:
        copies.append([(x - 360, y) for x, y in out])
    if min(x for x, _ in out) < -180:
        copies.append([(x + 360, y) for x, y in out])
    return copies

rings = [r for poly in polys for ids in poly for r in unwrap(ring(ids))]
write("world.json", {"d": path([r for r in rings if max(p[1] for p in r) > -60], world)})

ua = [r for r in places if r[2] == "UA"]
print(len(places), "places,", len(ua), "in Ukraine,", sum(bool(re.search("[а-яіїє]", r[7])) for r in ua), "with a Ukrainian name;",
      [(r[1], r[6], r[7]) for r in ua[:6]], [s["uid"] + s["en"] for s in shapes])
