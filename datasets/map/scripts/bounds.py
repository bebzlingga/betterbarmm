"""LGU and barangay outlines (PSA PSGC, via faeldon/philippines-json-maps, medium resolution) -> src/brgy.json, keyed to the site's LGU slugs."""
import json, re, unicodedata, concurrent.futures as cf, urllib.request, os, difflib
SITE = os.path.expanduser("~/Documents/GitHub/betterbarmm.ph")
RAW = "https://raw.githubusercontent.com/faeldon/philippines-json-maps/master/latest/geojson/"
def get(p):
    f = "src/geo_" + p.replace("/", "_")
    if not os.path.exists(f): open(f, "wb").write(urllib.request.urlopen(RAW + p, timeout=120).read())
    return json.load(open(f))
def norm(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"\(.*?\)", "", s); s = re.sub(r"\bpob(lacion)?\b\.?", "poblacion", s)
    return re.sub(r"[^a-z0-9]", "", s)
if __name__ == "__main__":
    d = json.load(open(SITE + "/datasets/lgu/barmm-lgu.json")); out = []; todo = []
    for p in d["provinces"]:
        for m in p["municipalities"]: todo.append((p, m))
    COT = {"Aleosan": 0, "Carmen": 0, "Kabacan": 0, "Midsayap": 0, "Pigcawayan": 0, "Pikit": 0}
    prov = get("provdists/lowres/municities-provdist-1204700000.0.001.json")["features"]
    for f in prov:
        n = f["properties"]["adm3_en"].replace("Pigkawayan", "Pigcawayan")
        if n in COT: COT[n] = f["properties"]["adm3_psgc"]
    print(COT)
    def muni(code): return get(f"municities/medres/bgysubmuns-municity-{code}.0.01.json")["features"]
    cot = {n: muni(c) for n, c in COT.items() if c}
    codes = [m.get("psgcCurrent") for p, m in todo if m.get("psgcCurrent")]
    with cf.ThreadPoolExecutor(12) as ex: got = dict(zip(codes, ex.map(muni, codes)))
    miss = []
    for p, m in todo:
        if m.get("psgcCurrent"): feats = [(f["properties"]["adm4_en"], f["geometry"]) for f in got[m["psgcCurrent"]] if f["geometry"]]
        else:
            src = [f for n in re.split(r",|&|and ", m["formedFrom"]) for f in cot.get(n.strip().replace("Pigkawayan", "Pigcawayan"), [])]; pool = {norm(f["properties"]["adm4_en"]): f for f in src}; feats = []
            for b in m["barangays"]:
                k = norm(b["name"]); hit = pool.get(k) or next((pool[c] for c in difflib.get_close_matches(k, pool, 1, .82)), None)
                if hit: feats.append((b["name"], hit["geometry"]))
                else: miss.append((m["name"], m["formedFrom"], b["name"]))
        out.append({"prov": p["slug"], "provName": p["name"], "slug": m["slug"], "name": m["name"], "n": len(m["barangays"]), "feats": feats})
        if len(feats) != len(m["barangays"]): print(p["slug"], m["name"], len(feats), "of", len(m["barangays"]))
    print("missing", miss); json.dump(out, open("src/brgy.json", "w")); print(len(out), sum(len(o["feats"]) for o in out))
