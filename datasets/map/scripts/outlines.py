"""Each city's and municipality's outline -> outlines.json, for the map to light the one whose card is open.
{slug: [ring, ...]}, a ring being [x0, y0, x1, y1, ...] in whole metres (UTM 51N), simplified to 20 m.
Run where src/lgu.pkl is (bounds.py makes it), then copy outlines.json beside labels.json in /map/v1."""
import json, pickle, shapely
L, _ = pickle.load(open("src/lgu.pkl", "rb"))
out = {}
for l in L:
    g = shapely.simplify(l["geom"], 20)
    rings = [r for p in shapely.get_parts(g) for r in [p.exterior, *p.interiors] if p.area > 2e4]
    out[l["slug"]] = [[round(v) for xy in shapely.get_coordinates(r) for v in xy] for r in rings]
assert len(out) == len(L) and all(out.values()), "an LGU has no outline"
json.dump(out, open("outlines.json", "w"), separators=(",", ":"))
print(len(out), "outlines,", sum(len(v) for v in out.values()), "rings")
