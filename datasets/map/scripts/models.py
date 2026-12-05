"""Hand-built models for landmarks outside Cotabato City, from research/*.json `model` notes, on their mapped footprints.
Appends to landmarks.json (written by ../export_landmarks.py); rerunning replaces its own parts. Heights in true metres.
Places known only to the barangay (Kawayan Torogan, Masjid Taviran, Masjid Alqudra) are left out: a model there would stand in the wrong spot."""
import json, math
import duckdb, shapely
from shapely.geometry import Polygon, Point
from shapely.geometry.polygon import orient
from common import utm as _utm, TR
utm = lambda lo, la: TR.transform(lo, la)

duckdb.sql("INSTALL spatial; LOAD spatial")
R = {x["slug"]: x for f in ("mainland", "islands", "cotabato") for x in json.load(open(f"research/{f}.json"))}

def foot(slug, near=45):
    """The mapped footprint under a researched point (or the nearest one), in UTM."""
    lo, la = R[slug]["lon"], R[slug]["lat"]; d = near / 111000
    rows = duckdb.sql(f"SELECT ST_AsText(ST_GeomFromWKB(wkb)) FROM 'src/building.parquet' WHERE ST_Intersects(ST_GeomFromWKB(wkb), ST_MakeEnvelope({lo-d},{la-d},{lo+d},{la+d}))").fetchall()
    p = Point(*utm(lo, la)); gs = [_utm(shapely.from_wkt(w)) for (w,) in rows]
    gs = [g if g.geom_type == "Polygon" else max(g.geoms, key=lambda q: q.area) for g in gs]
    g = min(gs, key=lambda g: (not g.contains(p), g.distance(p)))
    print(f"{slug:36s} footprint {g.area:7.0f} m2, {g.distance(p):4.1f} m off")
    return g

class M:
    """One model. u runs along the footprint's long side, v across; offsets in metres."""
    def __init__(s, g=None, at=None, deg=0, rad=None):
        if g is not None:
            r = list(g.minimum_rotated_rectangle.exterior.coords)[:4]
            e = max(((r[i], r[i + 1]) for i in range(2)), key=lambda q: math.dist(*q))
            deg = math.degrees(math.atan2(e[1][1] - e[0][1], e[1][0] - e[0][0]))
            s.lu, s.lv = max(math.dist(r[0], r[1]), math.dist(r[1], r[2])), min(math.dist(r[0], r[1]), math.dist(r[1], r[2]))
            at = (g.centroid.x, g.centroid.y)
        s.g, s.at, s.a, s.P, s.gone = g, at, math.radians(deg), [], []
        s.rad = rad or (max(s.lu, s.lv) if g is not None else 20)
        if g is not None: s.gone.append(g.buffer(1))
    def w(s, u, v): c, d = math.cos(s.a), math.sin(s.a); return [round(s.at[0] + u * c - v * d, 2), round(s.at[1] + u * d + v * c, 2)]
    def toward(s, bearing, k=1):
        """Local (u,v) of the point k half-lengths out from the centre toward a compass bearing (snapped to a face or corner)."""
        b = math.radians(90 - bearing) - s.a; return (round(math.cos(b)) * s.lu / 2 * k, round(math.sin(b)) * s.lv / 2 * k)
    def poly(s, pts, z0, z1, **o):
        r = orient(Polygon(pts), 1); s.P.append({"t": "prism", "ring": [[round(a, 2), round(b, 2)] for a, b in r.exterior.coords[:-1]], "z0": z0, "z1": z1, **o}); return s
    def fp(s, z0, z1, grow=0, **o): g = s.g.buffer(grow, join_style=2) if grow else s.g; return s.poly(list(g.simplify(.6).exterior.coords)[:-1], z0, z1, **o)
    def box(s, u, v, lu, lv, z0, z1, **o): return s.poly([s.w(u + a * lu / 2, v + b * lv / 2) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], z0, z1, **o)
    def cyl(s, u, v, r, z0, z1, c="#ffffff", **o): s.P.append({"t": "cyl", "at": s.w(u, v), "r": r, "z0": z0, "z1": z1, "c": c, **o}); return s
    def dome(s, u, v, r, z0, hz, c, fin=1.5): s.P.append({"t": "dome", "at": s.w(u, v), "r": r, "z0": z0, "hz": hz, "c": c, "fin": fin}); return s
    def cross(s, u, v, z, r=.8): s.P.append({"t": "cross", "at": s.w(u, v), "z0": z, "r": r}); return s
    def out(s, slug):
        return {"at": [round(v, 1) for v in s.at], "rad": round(s.rad), "bias": 0, "ink": "#34373c", "sub": s.P, "src": "models", "slug": slug,
                "gone": [{"ring": [[round(x, 2), round(y, 2)] for x, y in g.exterior.coords[:-1]]} if hasattr(g, "exterior") else g for g in s.gone]}

out = []

# Marawi Grand Mosque: 13 m block, gold onion dome a little west of centre, 2 minarets of about 45 m at opposite corners
m = M(foot("marawi-grand-mosque")); G, W = "#d4af37", "#f2f0ea"
m.fp(0, 13, wall=W, win=G, arch=1, floors=3, bay=4, roofc="#b9b8b2")
eu, ev = m.toward(135, .85); m.box(eu, ev, 9, 9, 0, 11, wall="#6b6872", win="#e0b23a", arch=1, floors=1, bay=3)
wu, wv = m.toward(270, .2); m.cyl(wu, wv, 6, 13, 18, c="#2f7d4f").dome(wu, wv, 7, 18, 13, G, 2)
ou, ov = m.toward(90, .35); m.cyl(ou, ov, 3, 13, 15.5, c="#2f7d4f").dome(ou, ov, 3.5, 15.5, 5, G)
for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)): m.dome(a * m.lu * .4, b * m.lv * .4, 1.4, 13, 2.2, G, .8)
for bear in (45, 225):
    u, v = m.toward(bear, .92)
    m.cyl(u, v, 2.2, 0, 24, c=W).cyl(u, v, 3, 24, 25, c=G).cyl(u, v, 2, 25, 35, c=W).cyl(u, v, 2.8, 35, 36, c=G).cyl(u, v, 1.6, 36, 41, c=W).dome(u, v, 1.9, 41, 3.5, G, 1)
out.append(m.out("marawi-grand-mosque"))

# Lanao del Sur Provincial Capitol: 2 storeys of grey cladding, green tiled roof, 2 gabled canopies on the south front
m = M(foot("lanao-del-sur-provincial-capitol"))
m.fp(0, 9, wall="#c9cbc8", win="#2b2f33", floors=2, bay=4, roofc="#7cc5a0").box(0, 0, m.lu * .92, m.lv * .7, 9, 9, roof="hip", rise=3, roofc="#7cc5a0", wall="#c9cbc8")
su, sv = m.toward(180, 1.15)
for k in (-.18, .18): m.box(su + k * m.lu, sv, 7, 5, 0, 5, wall="#c9cbc8", win="#7a2a22", floors=1, bay=3, roof="gable", rise=2, roofc="#b9bbb8")
out.append(m.out("lanao-del-sur-provincial-capitol"))

# King Faisal Mosque: turquoise block, 4 corner towers with domes, central petalled dome, a lattice minaret at the rear-left corner
m = M(foot("king-faisal-mosque")); T = "#3fbfa0"
m.fp(0, 10, wall=T, win="#f4f4f0", arch=1, floors=2, bay=3, roofc="#e8e8e2")
for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)): m.box(a * m.lu * .45, b * m.lv * .45, 4, 4, 0, 12, wall=T, win="#f4f4f0", arch=1, floors=2, bay=2, roofc="#2e8b6e").dome(a * m.lu * .45, b * m.lv * .45, 2, 12, 3, "#2f6b4f", 3)
m.cyl(0, 0, 5.5, 10, 12, c="#e8d44d").dome(0, 0, 6, 12, 8, "#2fa66a", 6)
u, v = m.toward(225, 1.25); m.box(u, v, 3, 3, 0, 27, wall="#f4f4f0", win=T, floors=6, bay=1.5, roofc=T).dome(u, v, 1.5, 27, 2.5, "#2fa66a", 2)
u, v = m.toward(90, 1); m.box(u + 10, v, 20, 6, 0, 4, wall="#f4f4f0", win=T, arch=1, floors=1, bay=3, roof="gable", rise=1.2, roofc="#f4f4f0")
out.append(m.out("king-faisal-mosque"))

# Maguindanao del Sur Provincial Capitol, Buluan: long white block, one white-silver dome on a short drum
m = M(foot("mds-provincial-capitol"))
m.fp(0, 10, wall="#f3f1ea", win="#6d7b88", floors=2, bay=4, roofc="#4d5156").cyl(0, 0, 5.5, 10, 12.5, c="#f3f1ea").dome(0, 0, 6, 12.5, 7, "#dcdcd6", 1)
out.append(m.out("mds-provincial-capitol"))

# Masjid Dimaukom, the Pink Mosque: all pink, a big onion dome, roof turrets, a 30 m square minaret
m = M(foot("masjid-dimaukom")); P, Au = "#e8357f", "#c8a96a"
m.fp(0, .8, grow=2, wall="#f2c4d4", roofc="#f2d6e0", para=0).fp(.8, 11, wall=P, win=Au, arch=1, floors=2, bay=3.5, roofc="#d77aa1")
m.cyl(0, 0, 4.5, 11, 13, c=P).dome(0, 0, 5, 13, 9, P, 1.5)
for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1), (0, -1), (0, 1)): m.cyl(a * m.lu * .42, b * m.lv * .42, 1, 11, 14, c=P).dome(a * m.lu * .42, b * m.lv * .42, 1.2, 14, 1.8, P, 1)
u, v = m.lu * .5 + 1.5, m.lv * .5 + 1.5      # ponytail: corner picked without a known front; move when the entrance bearing is found
m.box(u, v, 3.5, 3.5, 0, 24, wall=P, win=Au, arch=1, floors=4, bay=3, roofc=P).cyl(u, v, 1.5, 24, 27, c=Au).dome(u, v, 1.8, 27, 3, P, 1)
for b in (-1, 1): m.cyl(-u, b * v, 1.2, 0, 16, c=P).dome(-u, b * v, 1.4, 16, 2, P, .8)
out.append(m.out("masjid-dimaukom"))

# Old Maguindanao Provincial Capitol, Simuay: pink cross-shaped block, red hipped roofs, white porch to the north-east
m = M(foot("old-maguindanao-provincial-capitol")); RR = "#c8424a"
m.fp(0, 13, wall="#ead7d7", win="#d98a96", floors=3, bay=3.5, roofc=RR)
m.box(0, 0, m.lu * .96, 14, 13, 13, roof="hip", rise=4, roofc=RR, wall="#ead7d7").box(0, 0, 15, m.lv * .96, 13, 13.3, roof="hip", rise=4.8, roofc=RR, wall="#ead7d7")
u, v = m.toward(45, 1.08); m.box(u, v, 12, 7, 0, 4.5, wall="#f2f0ec", win="#8d8f92", floors=1, bay=3, roofc="#f2f0ec")
out.append(m.out("old-maguindanao-provincial-capitol"))

# Fort Pikit (1893): a stone square set diamond-wise, sides about 38 m, corner bastions, a later building inside
inner = foot("fort-pikit"); c = inner.centroid; m = M(at=(c.x, c.y), deg=45, rad=34); S, Rd = "#9a958a", "#b5b0a5"
for a, b, lu, lv in ((0, -19, 38, 1.2), (0, 19, 38, 1.2), (-19, 0, 1.2, 38), (19, 0, 1.2, 38)): m.box(a, b, lu, lv, 0, 3.5, wall=S, roofc=Rd, para=0)
for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)): m.box(a * 19, b * 19, 6, 6, 0, 4, wall=S, roofc=Rd, para=0)
m.box(19, 19, 4, 4, 4, 7, wall=Rd, win="#5d5850", arch=1, floors=1, bay=1.6, roof="hip", rise=1.2, roofc="#5a5550")
r = inner.minimum_rotated_rectangle; m.poly(list(r.exterior.coords)[:-1], 0, 4.5, wall="#e9e4d8", win="#8d8f92", floors=1, bay=3, roof="hip", rise=2.5, roofc="#b5562e")
m.gone += [inner.buffer(1), {"c": [round(c.x, 1), round(c.y, 1)], "r": 26}]
out.append(m.out("fort-pikit"))

# Sheik Karimol Makhdum Mosque, Simunul: white arcaded hall, 3 green-and-gold domes set back from the north-east front
m = M(foot("sheik-makhdum-mosque"))
m.fp(0, 6.5, wall="#f2f2ee", win="#7dbf95", arch=1, floors=1, bay=5.5, roofc="#e8e8e4")
bu, bv = m.toward(209, .25)
m.dome(bu, bv, 4.3, 6.5, 6, "#2e8b57", 1.5)
for k in (-8, 8): m.dome(bu + k, bv, 2, 6.5, 3.5, "#2e8b57", 1)
out.append(m.out("sheik-makhdum-mosque"))

# Datu Kalun Shrine, Lamitan: platform, stone plinth, black pedestal, bronze statue
x, y = utm(R["datu-kalun-shrine"]["lon"], R["datu-kalun-shrine"]["lat"]); m = M(at=(x, y), rad=12)
m.box(0, 0, 10, 10, 0, .9, wall="#e8dfcc", roofc="#cdbea4", para=0).cyl(0, 0, 2.5, .9, 3.6, c="#e8dfcc").box(0, 0, 1.2, 1.2, 3.6, 4.6, wall="#222222", roofc="#222222", para=0).cyl(0, 0, .45, 4.6, 7.1, c="#5a4632", r2=.3)
m.gone.append({"c": [round(x, 1), round(y, 1)], "r": 8}); out.append(m.out("datu-kalun-shrine"))

# Tawi-Tawi Provincial Capitol, Bongao: V of white wings, white onion dome near the north tip, 2 small towers
g = foot("tawi-tawi-provincial-capitol"); m = M(g); pts = list(g.exterior.coords)
m.fp(0, 9, wall="#f4f4f0", win="#4a4f55", floors=2, bay=3.5, roofc="#bdbdb5")
tip = max(pts, key=lambda p: p[1]); se = max(pts, key=lambda p: p[0] - p[1]); C_ = (g.centroid.x, g.centroid.y)
def loc(p, k):                                # a point moved k of the way toward the centre, in local u,v
    x_, y_ = p[0] + (C_[0] - p[0]) * k - m.at[0], p[1] + (C_[1] - p[1]) * k - m.at[1]; c_, d_ = math.cos(m.a), math.sin(m.a); return (x_ * c_ + y_ * d_, -x_ * d_ + y_ * c_)
u, v = loc(tip, .3); m.cyl(u, v, 4, 9, 11, c="#f4f4f0").dome(u, v, 4.5, 11, 7, "#e9e9e6", 1)
for p in (tip, se): u, v = loc(p, .08); m.cyl(u, v, 1.2, 9, 12, c="#f4f4f0").dome(u, v, 1.3, 12, 2, "#e9e9e6", .8)
out.append(m.out("tawi-tawi-provincial-capitol"))

# Basilan Provincial Capitol, Isabela: 2 storeys of pointed-arch windows under a dark hip roof with a raised crest
g = foot("basilan-provincial-capitol"); m = M(g); r = g.minimum_rotated_rectangle
m.poly(list(r.exterior.coords)[:-1], 0, 10, wall="#f5f3ee", win="#9fb3c8", arch=1, floors=2, bay=2.6, roof="hip", rise=3.5, roofc="#3b2f2f")
m.box(0, 0, 9, 4, 13.5, 13.5, roof="gable", rise=2.2, roofc="#3b2f2f", wall="#3b2f2f")
out.append(m.out("basilan-provincial-capitol"))

# Tamontaka Church (1872), Cotabato City: grey nave with red gable, lower aisles, 3-stage white bell tower at the front-left
g = foot("tamontaka-church"); m = M(g); r = g.minimum_rotated_rectangle
m.poly(list(r.exterior.coords)[:-1], 0, 4, wall="#9a968e", win="#9cc4e0", arch=1, floors=1, bay=4, roofc="#9b2d22")
m.box(0, 0, m.lu, 9, 0, 6, wall="#9a968e", win="#9cc4e0", arch=1, floors=1, bay=4, roof="gable", rise=3, roofc="#9b2d22")
fu, fv = m.toward(132, 1); m.cross(fu * .98, 0, 9)
tu, tv = m.toward(132, 1)[0], m.toward(222, 1)[1]; tu, tv = tu * .9, tv * .85
for z0, z1, w in ((0, 5, 4.2), (5, 8.6, 3.6), (8.6, 11.8, 3.1)): m.box(tu, tv, w, w, z0, z1, wall="#f0eee8", win="#8f8676", arch=1, floors=1, bay=1.8, roof="hip", rise=.9, roofc="#9b2d22")
m.cross(tu, tv, 12.7, .6); out.append(m.out("tamontaka-church"))

L = json.load(open("landmarks.json"))
L["parts"] = [p for p in L["parts"] if p.get("src") != "models"] + out
json.dump(L, open("landmarks.json", "w"), separators=(",", ":"), ensure_ascii=False)
print(len(out), "models;", len(L["parts"]), "parts in all")
