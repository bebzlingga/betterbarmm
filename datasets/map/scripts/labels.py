"""Place names for the map -> labels.json: provinces, cities and municipalities, barangays, peaks, islands, lakes and bays.
Each: [name, x, y, kind, rank, extra]. rank 0 shows first; kind decides the type style."""
import json, pickle, duckdb, numpy as np, shapely, os
from common import *
L, U = pickle.load(open("src/lgu.pkl", "rb"))
near = U.buffer(12000); shapely.prepare(near)
SITE = os.path.expanduser("~/Documents/GitHub/betterbarmm.ph/datasets/lgu/barmm-lgu.json")
pop = {m["slug"]: m.get("population") for p in json.load(open(SITE))["provinces"] for m in p["municipalities"]}
cap = {m["slug"]: m.get("isCapital") for p in json.load(open(SITE))["provinces"] for m in p["municipalities"]}
out, lgu = [], []
P = {}
for l in L: P.setdefault((l["prov"], l["provName"]), []).append(l["geom"])
pt = lambda g: [round(v) for v in shapely.get_coordinates(g.representative_point() if not g.is_empty else g)[0]]
for (s, n), gs in P.items():
    g = shapely.unary_union(gs); big = max(shapely.get_parts(g), key=lambda q: q.area)
    out.append([n, *pt(big), "prov", 0, s])
for l in L:
    g = l["geom"]; big = max(shapely.get_parts(g), key=lambda q: q.area); c = pt(big)
    city = l["slug"] in ("cotabato-city", "marawi", "lamitan")
    out.append([l["name"] + (" City" if city and not l["name"].endswith("City") else ""), *c, "lgu", 1 if city or cap.get(l["slug"]) else 2, l["slug"]])
    a = [round(v) for v in g.bounds]
    lgu.append({"slug": l["slug"], "name": l["name"], "prov": l["prov"], "provName": l["provName"], "at": c, "box": a, "pop": pop.get(l["slug"]), "area": round(g.area / 1e6, 1)})
    for n, b in l["bs"]:
        if not b.is_empty: out.append([n, *pt(max(shapely.get_parts(b), key=lambda q: q.area)), "brgy", 4, l["slug"]])
def tab(f, w):
    d = duckdb.sql(f"SELECT wkb, name, class FROM 'src/{f}.parquet' WHERE name IS NOT NULL AND {w}").fetchall()
    return [(utm(shapely.from_wkb(bytes(r[0]))), r[1], r[2]) for r in d]
for g, n, c in tab("land", "class IN ('peak','volcano','island','mountain_range','archipelago')"):
    q = g.representative_point() if g.geom_type != "Point" else g
    if not near.contains(q): continue
    if c in ("island",) and g.area < 4e5: continue
    out.append([n, *pt(q), "peak" if c in ("peak", "volcano") else "island", 2 if c in ("volcano", "archipelago", "mountain_range") or g.area > 5e7 else 3, c])
for g, n, c in tab("water", "class IN ('lake','bay','strait','reservoir','lagoon')"):
    q = g.representative_point() if g.geom_type != "Point" else g
    if not near.contains(q): continue
    if g.geom_type.endswith("Polygon") and g.area < 3e5: continue
    out.append([n, *pt(q), "water", 1 if g.area > 1e8 or c in ("bay", "strait") else 3, c])
json.dump({"labels": out, "lgus": lgu}, open("labels.json", "w"), separators=(",", ":"), ensure_ascii=False)
print(len(out), "labels", {k: sum(1 for o in out if o[3] == k) for k in ("prov", "lgu", "brgy", "peak", "island", "water")})
