"""Merge the landmark research (research/*.json) with the travel places -> places.json for the map: position in map metres, a line, a dated history."""
import json, glob, os
from common import TR
SITE = os.path.expanduser("~/Documents/GitHub/betterbarmm.ph")
travel = {p["slug"]: p for p in json.load(open(f"{SITE}/datasets/places/places.json"))["items"]}
out = {}
for f in sorted(glob.glob("research/*.json")):
    try: rows = json.load(open(f))
    except Exception as e: print("skip", f, e); continue
    for r in rows:
        if r.get("lat") is None or r.get("lon") is None: continue
        x, y = TR.transform(r["lon"], r["lat"])
        t = travel.get(r["slug"])
        out[r["slug"]] = {"slug": r["slug"], "name": r.get("map_name") or (t or r)["name"], "area": r.get("area") or (t or {}).get("area"), "municipality": r.get("municipality") or (t or {}).get("municipality"),
            "at": [round(x, 1), round(y, 1)], "precision": r.get("precision", "near"), "line": r.get("line") or (t or {}).get("summary", ""),
            "history": [h for h in r.get("history", []) if h.get("text") and h.get("source")], "travel": bool(t), "kind": (t or {}).get("kind")}
json.dump(sorted(out.values(), key=lambda p: (p["area"] or "", p["name"])), open("places.json", "w"), ensure_ascii=False, separators=(",", ":"))
print(len(out), "places;", sum(1 for p in out.values() if p["history"]), "with history; travel places without a position:", [s for s in travel if s not in out][:80])
