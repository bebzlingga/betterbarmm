"""The seat of each local government (municipal or city hall) -> research/halls.json, for places.py.
Position: the Overture place named as that municipality's hall, inside its boundary; failing that, OpenStreetMap's
amenity=townhall inside it (src/osm_townhall.json, fetched once). Halls already on the map (research/*.json) are skipped.
usage: halls.py   then places.py"""
import json, re, glob, os
import duckdb, shapely
from shapely import wkb
from common import lgus, TR, utm

HALL = re.compile(r"municipal hall|town hall|city hall|munisipyo|municipio", re.I)
NOT = re.compile(r"barangay|blgu|plgu|provincial|parking|bank|gym|school|church|store|atm|rooftop|office", re.I)
inv = lambda x, y: TR.transform(x, y, direction="INVERSE")
norm = lambda s: re.sub(r"[^a-z]", "", s.lower().replace("city of", ""))

pts = [(n, c, conf, utm(wkb.loads(g)), "overture:" + i) for i, n, c, conf, g in duckdb.sql("select id, name, category, confidence, wkb from 'src/place.parquet' where name is not null").fetchall()]
osm = []
if os.path.exists("src/osm_townhall.json"):
    for e in json.load(open("src/osm_townhall.json"))["elements"]:
        lat, lon = (e.get("lat"), e.get("lon")) if "lat" in e else (e["center"]["lat"], e["center"]["lon"])
        osm.append((e.get("tags", {}).get("name", ""), "townhall", 1.0, shapely.Point(TR.transform(lon, lat)), f"https://www.openstreetmap.org/{e['type']}/{e['id']}"))

have = []
for f in glob.glob("research/*.json"):
    if f.endswith("halls.json"): continue
    for r in json.load(open(f)):
        if r.get("lat") is not None and re.search(r"hall|capitol|government center", r.get("name", ""), re.I): have.append((r["slug"], shapely.Point(TR.transform(r["lon"], r["lat"]))))

def pick(m, keys):
    """The hall named for this municipality inside its boundary; an unnamed "Municipal Hall" only if it names no other municipality."""
    area = m["geom"].buffer(100); key = norm(m["name"])
    cands = [p for p in pts + osm if HALL.search(p[0]) and not NOT.search(p[0]) and area.contains(p[3])]
    cands = [p for p in cands if key in norm(p[0]) or not any(k in norm(p[0]) for k in keys if k != key)]
    return max(cands, key=lambda p: ((key in norm(p[0])) * 4 + (p[1] in ("town_hall", "townhall")) + p[2])) if cands else None

out, miss = [], []
all_ = lgus(); keys = [norm(m['name']) for m in all_]
for m in all_:
    city = m["name"].lower().endswith("city") or m["slug"] in ("cotabato-city", "marawi", "lamitan")
    p = pick(m, keys)
    if not p: miss.append(m["name"]); continue
    if any(p[3].distance(g) < 250 for _, g in have): continue  # already on the map
    lon, lat = inv(p[3].x, p[3].y)
    hall = f"{m['name'].removesuffix(' City')} City Hall" if city else f"{m['name']} Municipal Hall"
    out.append({"slug": f"{m['slug']}-{'city' if city else 'municipal'}-hall", "name": hall, "area": m["prov"], "municipality": m["name"],
        "lat": round(lat, 6), "lon": round(lon, 6), "precision": "near", "coordSource": p[4], "listed_as": p[0], "kind": "hall",
        "line": f"The seat of the {'city' if city else 'municipal'} government of {m['name']}, {m['provName']}.", "history": []})
json.dump(out, open("research/halls.json", "w"), ensure_ascii=False, indent=1)
print(len(out), "halls;", len(miss), "with none found:", miss)
