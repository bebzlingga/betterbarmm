"""Cotabato City's hand-built landmarks, from the city map's own frame to UTM 51N, for the region map -> region/landmarks.json"""
import json, numpy as np, rasterio, duckdb, shapely
from pyproj import Transformer
from shapely import from_wkt
import landmarks
bh = rasterio.open("data/bheight.tif"); X0, Y0 = bh.transform.c, bh.transform.f
tr = Transformer.from_crs(4326, 32651, always_xy=True)
def local(g): return shapely.transform(g, lambda c: np.c_[np.array(tr.transform(c[:, 0], c[:, 1])).T - (X0, 0)] * [1, -1] + [0, Y0] if False else np.c_[tr.transform(c[:, 0], c[:, 1])[0] - X0, Y0 - tr.transform(c[:, 0], c[:, 1])[1]])
def ll(lon, lat): return np.array(tr.transform(lon, lat)) * [1, -1] + [-X0, Y0]
bl = [(r[0], local(from_wkt(r[1]))) for r in duckdb.sql("SELECT name, wkt FROM 'data/building.parquet'").fetchall()]
G = [g for _, g in bl]
LM = landmarks.make(ll, local, {n: g for n, g in bl if n}, G)
U = lambda p: [round(X0 + p[0], 2), round(Y0 - p[1], 2)]
for m in LM["parts"]:
    m["at"] = U(m["at"])
    for s in m["sub"]:
        if "ring" in s: s["ring"] = [U(p) for p in s["ring"]]
        if "at" in s: s["at"] = U(s["at"])
gone = []
for g in LM["replaces"]:
    for p in getattr(g, "geoms", [g]): gone.append({"ring": [U(q) for q in shapely.get_coordinates(p.exterior)[:-1].tolist()]})
for m in LM["parts"]:                          # each removal goes with the landmark nearest it
    m["gone"] = []
for g in gone:
    c = np.mean(g["ring"], 0); min(LM["parts"], key=lambda m: np.hypot(*(np.array(m["at"]) - c)))["gone"].append(g)
for p in LM["places"]: p["at"] = U(p["at"])
for l in LM["labels"]: l["at"] = U(ll(*l.pop("ll")))
TR = [{"n": "Quirino Bridge", "at": [round(v, 1) for v in tr.transform(124.2551, 7.2274)], "h": 7, "c": "#8fa0ad"}, {"n": "Delta Bridge", "at": [round(v, 1) for v in tr.transform(124.2590, 7.2265)], "h": 3, "c": "#7f858d"}]   # Quirino: through-truss; Delta: low modular truss
json.dump({"parts": LM["parts"], "places": LM["places"], "labels": LM["labels"], "trusses": TR}, open("region/landmarks.json", "w"), separators=(",", ":"), ensure_ascii=False)
print(len(LM["parts"]), "parts", len(gone), "removals")
