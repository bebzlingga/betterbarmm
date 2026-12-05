"""Cut the region into a quadtree of small binary tiles for the web map.

Level k covers 4096*2^k metres. Every tile has the same shape: heights, land cover, vector lines and areas; level 0 also has buildings.
Coordinates inside a tile are 0..16384 from its south-west corner (x east, y north), so 0.25 m at level 0.
File = gzip( u32 header length | JSON header | arrays ), header: {"a": {name: [type, offset, count]}, ...}
"""
import duckdb, glob, gzip, json, os, pickle, shutil, sys, numpy as np, rasterio, shapely, shapely.ops
import multiprocessing; Pool = multiprocessing.get_context("fork").Pool
from rasterio.enums import Resampling as R
from rasterio.transform import from_origin
from rasterio.vrt import WarpedVRT
from scipy import ndimage as nd
from shapely import STRtree
from common import *
S0, Q, NH, NC, PAD = 4096, 16384, 65, 256, 2
OUT = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1][0] != "-" else "out"
WC = sorted(glob.glob("src/wc_*.tif")); DEM = sorted(glob.glob("src/dem_*.tif"))
MAJOR = ("motorway", "trunk", "primary")

def load():
    """geometry tables in UTM, once, shared with the workers by fork"""
    G = {}
    L, U = pickle.load(open("src/lgu.pkl", "rb")); G["L"], G["U"] = L, U
    def tab(f, cols, where="true"):
        d = duckdb.sql(f"SELECT wkb, {cols} FROM 'src/{f}.parquet' WHERE {where}").fetchnumpy()
        return utm(shapely.from_wkb(np.array([bytes(w) for w in d["wkb"]], dtype=object))), {k: np.ma.filled(v, None) if np.ma.isMA(v) else v for k, v in d.items() if k != "wkb"}
    g, a = tab("water", "name, subtype, class"); t = shapely.get_type_id(g); area = np.isin(t, (3, 6))
    G["ocean"] = [x for x in g[area & (a["subtype"] == "ocean")]]; inl = area & (a["subtype"] != "ocean")
    G["wpoly"] = shapely.make_valid(g[inl]); G["wname"] = a["name"][inl]; ln = np.isin(t, (1, 5)); r = np.isin(a["class"], ("river", "canal"))
    G["river"], G["rname"], G["stream"] = g[ln & r], a["name"][ln & r], g[ln & ~r & np.isin(a["class"], ("stream", "tidal_channel", "ditch", "drain"))]
    # OpenStreetMap also calls Cotabato City's 18 km inner creek "Tamontaka River"; it is the Esteros River (DPWH's
    # Esteros Bridge B00296MN, GeoNames 1978321, McKenna 1998 and the city's own profile all name it so)
    G["rname"] = np.array([("Esteros River" if n == "Tamontaka River" and 18000 < q.length < 19500 else n) for n, q in zip(G["rname"], G["river"])], object)
    g, a = tab("segment", "name, class, flags"); G["seg"], G["scls"], G["sname"], G["sflag"] = g, a["class"], a["name"], a["flags"]
    g, a = tab("roads", "class"); G["big"], G["bcls"] = g, a["class"]
    g, a = tab("land_use", "name, subtype, class"); pl = np.isin(shapely.get_type_id(g), (3, 6)) & (shapely.area(g) < 4e6); g = shapely.make_valid(g)
    pick = lambda *k: g[pl & np.isin(a["class"], k)]
    G["park"] = pick("park", "garden", "playground", "grass", "cemetery"); G["campus"] = pick("school", "college", "university", "hospital", "religious")
    G["court"] = np.r_[pick("pitch"), np.array([q.difference(q.buffer(-9)) for q in pick("track")], object)]
    G["fair"] = pick("golf_course", "fairway", "green", "orchard", "plantation") 
    g, a = tab("infra", "name, subtype, class"); tt = shapely.get_type_id(g)
    G["runway"] = np.r_[g[np.isin(a["class"], ("runway", "apron", "taxiway", "helipad")) & np.isin(tt, (3, 6))], shapely.buffer(g[(a["class"] == "runway") & np.isin(tt, (1, 5))], 15, cap_style="flat")]
    G["pier"] = np.r_[g[(a["class"] == "pier") & np.isin(tt, (3, 6))], shapely.buffer(g[(a["class"] == "pier") & np.isin(tt, (1, 5))], 2.5, cap_style="flat")]
    # borders: province, municipality, barangay lines, each only where it is not already a stronger one
    P = {}
    for l in L: P.setdefault(l["prov"], []).append(l["geom"])
    pb = shapely.unary_union([shapely.unary_union(v).boundary for v in P.values()]); near = pb.buffer(30)
    mb = shapely.unary_union([l["geom"].boundary for l in L]).difference(near); near2 = shapely.unary_union([near, mb.buffer(30)])
    # PSA's coastline is coarser than the mapped one, so a border is drawn only away from the sea and the big lakes
    wet = shapely.unary_union([shapely.simplify(o, 50) for o in G["ocean"]] + [shapely.simplify(w, 50) for w in G["wpoly"] if w.area > 2e7]).buffer(450); shapely.prepare(wet)
    dry = lambda g: [x for x in shapely.get_parts(g.difference(wet)) if x.length > 60]
    G["prov"], G["muni"] = np.array(dry(pb), object), np.array(dry(mb), object)
    G["brgy"] = np.array([x for l in L for x in dry(shapely.unary_union([b.boundary for _, b in l["bs"]]).difference(near2))], object)
    G["T"] = {k: STRtree(v) for k, v in G.items() if isinstance(v, np.ndarray) and len(v) and isinstance(v[0], shapely.Geometry)}
    G["land"] = U.buffer(60)
    return G

def warp(files, how, x, y, px, n, dtype, nodata=None):
    """n*n pixels of size px, north row first, top-left at (x, y)"""
    out = np.zeros((n, n), dtype); b = shapely.box(x, y - n * px, x + n * px, y)
    for f in files:
        with rasterio.open(f) as s:
            q = s.bounds; e = shapely.transform(b.segmentize(n * px / 8), lambda c: np.c_[TR.transform(c[:, 0], c[:, 1], direction="INVERSE")]).bounds
            if e[0] > q.right or e[2] < q.left or e[1] > q.top or e[3] < q.bottom: continue
            with WarpedVRT(s, crs="EPSG:32651", transform=from_origin(x, y, px, px), width=n, height=n, resampling=how, nodata=nodata) as v: out = np.maximum(out, v.read(1).astype(dtype))
    return out

class File:
    def __init__(s): s.h, s.b, s.n = {"a": {}}, [], 0
    def add(s, name, arr, t):
        a = np.ascontiguousarray(arr).astype(t); r = a.tobytes(); s.h["a"][name] = [t[-2:], s.n, int(a.size)]; r += b"\0" * (-len(r) % 4); s.b.append(r); s.n += len(r)
    def save(s, path):
        j = json.dumps(s.h, separators=(",", ":"), ensure_ascii=False).encode(); j += b" " * (-len(j) % 4)
        z = gzip.compress(np.uint32(len(j)).tobytes() + j + b"".join(s.b), 9, mtime=0); os.makedirs(os.path.dirname(path), exist_ok=True); open(path, "wb").write(z); return len(z)

def work(t):
    k, i, j = t; S = S0 << k; x0, y0 = i * S, j * S; f = File(); u = Q / S; m = S * .012; tol = S / (6000 if k == 0 else 1600); ocean = []
    clip = lambda g, mm=m: shapely.clip_by_rect(g, x0 - mm, y0 - mm, x0 + S + mm, y0 + S + mm)
    near = shapely.box(x0 - m, y0 - m, x0 + S + m, y0 + S + m)
    def sel(key, mask=None):
        if key not in G["T"]: return np.array([], int)
        q = np.sort(G["T"][key].query(near)); return q if mask is None else q[mask[q]]
    def pack(name, gs, area=False, minsize=0):
        n, c = [], []
        for g in gs:
            if g is None or g.is_empty: continue
            for p in shapely.get_parts(shapely.simplify(g, tol)):
                rs = ([p.exterior, *p.interiors] if p.geom_type == "Polygon" else []) if area else ([p] if p.geom_type == "LineString" else [])
                if area and rs and p.area < minsize: continue
                for r in rs:
                    q = np.round((shapely.get_coordinates(r) - (x0, y0)) * u).astype(int); q = q[np.r_[True, (np.diff(q, axis=0) != 0).any(1)]]
                    if area: q = q[:-1]
                    if len(q) < (3 if area else 2): continue
                    n.append(len(q)); c.append(np.diff(q, axis=0, prepend=0))     # first point, then steps
        if n: f.add(name + "n", n, "<u2"); f.add(name + "c", np.concatenate(c), "<i2")
    # sea first: it decides whether the tile is worth keeping
    for o in G["ocean"]:
        if shapely.box(*o.bounds).intersects(near):
            q = clip(o)
            if not q.is_empty: ocean.append(shapely.make_valid(q))
    sea = shapely.unary_union(ocean) if ocean else shapely.Polygon()
    full = near.area - sea.area < 400 * 4 ** k
    if full and k < 5 and not shapely.box(x0, y0, x0 + S, y0 + S).intersects(G["U"].buffer(0) if k == 0 else shapely.Polygon()): return t, 0, 0
    big = (2 * m) ** 2 * .3
    pack("sea", [sea], True, big if k else 0)
    wi = sel("wpoly"); wp = [clip(shapely.make_valid(g)) for g in G["wpoly"][wi]]; pack("lake", wp, True, 0 if k == 0 else (S / 300) ** 2)
    out = near.difference(G["U"]).difference(sea.buffer(1)) if not G["near"].contains(near) else shapely.Polygon()
    pack("out", [out], True)
    pack("prov", [clip(g) for g in G["prov"][sel("prov")]])
    if k < 5: pack("muni", [clip(g) for g in G["muni"][sel("muni")]])
    if k == 0: pack("brgy", [clip(g) for g in G["brgy"][sel("brgy")]])
    L = shapely.length(G["river"]); pack("river", [clip(g) for g in G["river"][sel("river", L > (0 if k < 2 else 1500 * k))]])
    if k < 2: pack("stream", [clip(g) for g in G["stream"][sel("stream")]])
    if k == 0:
        c = G["scls"]; grp = {"main": MAJOR, "second": ("secondary",), "third": ("tertiary",), "minor": ("residential", "unclassified", "living_street", "unknown"), "lane": ("service", "track"), "path": ("path", "footway", "steps", "pedestrian")}
        for n, cs in grp.items(): pack(n, [clip(g) for g in G["seg"][sel("seg", np.isin(c, cs))]])
        for n in ("park", "campus", "court", "fair", "runway", "pier"): pack(n, [clip(g) for g in G[n][sel(n)]], True)
        # bridges with a deck: [half-width dm, x,y,z dm ...]
        br = []
        for q in sel("seg", np.array([bool(v) and "is_bridge" in v for v in G["sflag"]])):
            g, cc = G["seg"][q], c[q]
            if cc in ("path", "footway", "steps"): continue
            for fl in json.loads(G["sflag"][q]):
                if "is_bridge" not in fl["values"]: continue
                a, b = fl.get("between") or (0, 1); d = shapely.ops.substring(g, a, b, normalized=True); mid = d.interpolate(.5, normalized=True)
                if d.length < 14 or not (x0 <= mid.x < x0 + S and y0 <= mid.y < y0 + S): continue
                pt = shapely.get_coordinates(d.segmentize(10)); s = np.r_[0, np.cumsum(np.hypot(*np.diff(pt, axis=0).T))] / d.length; hh = 9 if d.length > 150 else 5 if d.length > 45 else 2.5
                br.append({"n": G["sname"][q], "w": {"trunk": 13, "primary": 13, "secondary": 11, "tertiary": 9}.get(cc, 7), "p": [[round(float(a), 1), round(float(b), 1), round(float(z), 1)] for (a, b), z in zip(pt - (x0, y0), hh * np.clip(np.minimum(s, 1 - s) * 5, .12, 1))]})
        if br: f.h["br"] = br
        # names along streets and rivers: [text, x, y, angle, rank]
        nm, seen = [], {}
        def along(names, key, rank, need, every, idx):
            by = {}
            for q in idx:
                if names[q]: by.setdefault(names[q], []).append(G[key][q])
            for n, gs in by.items():
                l = shapely.line_merge(shapely.unary_union(gs)); last = []
                for p in sorted(shapely.get_parts(l), key=lambda p: -p.length):
                    if p.length < need: continue
                    for e in range(max(1, round(p.length / every))):
                        d = p.length * (e + .5) / max(1, round(p.length / every)); m_ = p.interpolate(d)
                        if not (x0 <= m_.x < x0 + S and y0 <= m_.y < y0 + S) or any(m_.distance(o) < every * .6 for o in last): continue
                        a, b = p.interpolate(d - need / 4), p.interpolate(d + need / 4); last.append(m_); ang = np.arctan2(b.y - a.y, b.x - a.x); ang = ang - np.pi * np.sign(ang) if abs(ang) > np.pi / 2 else ang
                        nm.append([n, round(m_.x - x0, 1), round(m_.y - y0, 1), round(float(ang), 3), rank])
        along(G["rname"], "river", 0, 300, 2500, sel("river"))
        for rk, cs, need, ev in ((1, MAJOR, 180, 1100), (2, ("secondary", "tertiary"), 140, 800), (3, ("residential", "unclassified", "living_street"), 90, 500)): along(G["sname"], "seg", rk, need, ev, sel("seg", np.isin(c, cs)))
        if nm: f.h["nm"] = nm
    else:
        pack("main", [clip(g) for g in G["big"][sel("big", np.isin(G["bcls"], MAJOR))]])
        if k < 4: pack("second", [clip(g) for g in G["big"][sel("big", G["bcls"] == "secondary")]])

    # terrain, stored west to east then south to north. A surface model reads roofs and treetops, so open and smooth it a little
    nh = 2 * NH - 1 if k == 0 else NH; px = S / (nh - 1); e = 4
    z = warp(DEM, R.bilinear if k < 1 else R.average, x0 - (e + .5) * px, y0 + S + (e + .5) * px, px, nh + 2 * e, "f4")
    if k == 0: z = nd.gaussian_filter(nd.grey_opening(z, 3), 1.0)
    z = np.maximum(z - 6 * np.exp(-(z / 25) ** 2), 0)[e:-e, e:-e][::-1]
    if not sea.is_empty:                                  # the sea is flat
        xs = x0 + np.arange(nh) * px; ys = y0 + np.arange(nh) * px; X, Y = np.meshgrid(xs, ys); sh = sea.buffer(-px * .3)
        if not sh.is_empty: shapely.prepare(sh); z[shapely.contains_xy(sh, X, Y)] = 0
    zi = np.round(z * 10).astype(int); f.h["nh"] = nh; f.h["zmax"] = float(round(z.max(), 1)); d = zi.copy(); d[:, 1:] -= zi[:, :-1]; d[1:, 0] -= zi[:-1, 0]; f.add("h", d, "<i2")

    # land cover at S/256, with a 2 px border so the shader can blend across tile edges
    n = NC + 2 * PAD; px = S / NC; wc = warp(WC, R.nearest if k == 0 else R.mode, x0 - PAD * px, y0 + S + PAD * px, px, n, "u1")
    code = np.zeros(256, "u1"); code[[10, 20, 30, 40, 50, 60, 70, 80, 90, 95, 100]] = [1, 2, 2, 3, 4, 5, 5, 6, 7, 8, 2]; lc = code[wc][::-1]
    bl = None
    if k == 0 and (i, j) in G["cells"]: bl = G["cells"][(i, j)]
    if k > 0:                                              # settled ground: where buildings cover a fair share of the cell
        dens = G["dens"]; r = 1 << max(0, k - 1); gi = int((x0 - PAD * px - G["dx"]) // 32); gj = int((y0 - PAD * px - G["dy"]) // 32); st = r if k > 0 else 1
        a = np.zeros((n * st, n * st), "f4"); H, W = dens.shape; a0, a1, b0, b1 = max(0, gj), min(H, gj + n * st), max(0, gi), min(W, gi + n * st)
        if a1 > a0 and b1 > b0: a[a0 - gj:a1 - gj, b0 - gi:b1 - gi] = dens[a0:a1, b0:b1]
        a = a.reshape(n, st, n, st).mean((1, 3)); lc[(a > (.055 if k < 3 else .035))] = 4
    f.add("c", lc, "<u1")

    if bl is not None:
        B = G["B"]; q = []; pn, pc, ph, pk = [], [], [], []
        for b in bl:
            g = B["g"][b]
            if B["cls"][b] == "storage_tank": pass
            g = max(shapely.get_parts(g), key=lambda p: p.area) if g.geom_type == "MultiPolygon" else g
            if g.geom_type != "Polygon" or g.area < 9: continue
            h = max(float(B["h"][b]), 2.8); a = g.area; r = shapely.get_coordinates(shapely.minimum_rotated_rectangle(g)); kind = (1 if B["in"][b] else 0) | (2 if B["cls"][b] in ("mosque",) else 0) | (4 if B["cls"][b] in ("church", "cathedral", "chapel") else 0)
            if len(r) == 5:
                e1, e2 = r[1] - r[0], r[2] - r[1]; l1, l2 = np.hypot(*e1), np.hypot(*e2)
                if l1 < l2: e1, l1, l2 = e2, l2, l1
                if a / (l1 * l2) > .86 or a < 70:
                    if a < 70: s = np.sqrt(a / (l1 * l2)); l1, l2 = l1 * s, l2 * s
                    c = r[:4].mean(0); q.append((c[0] - x0, c[1] - y0, l1, l2, np.arctan2(e1[1], e1[0]) % np.pi, h, kind)); continue
            s = shapely.orient_polygons(shapely.simplify(g, .6)); rr = np.round((shapely.get_coordinates(s.exterior)[:-1] - (x0, y0)) * 4).astype(int)
            if len(rr) < 3: continue
            pn.append(len(rr)); pc.append(np.diff(rr, axis=0, prepend=0)); ph.append(h); pk.append(kind)
        if q:
            q = np.array(q); o = np.lexsort((q[:, 0] // 128, q[:, 1] // 128)); q = q[o]
            f.add("bx", np.clip(q[:, 0] * 16, 0, 65535), "<u2"); f.add("by", np.clip(q[:, 1] * 16, 0, 65535), "<u2"); f.add("bl", np.clip(q[:, 2] * 10, 20, 65535), "<u2"); f.add("bw", np.clip(q[:, 3] * 10, 15, 65535), "<u2")
            f.add("ba", np.floor(q[:, 4] / np.pi * 256) % 256, "<u1"); f.add("bh", np.clip(q[:, 5] * 4, 8, 255), "<u1"); f.add("bk", q[:, 6], "<u1")
        if pn: f.add("pn", pn, "<u2"); f.add("pc", np.concatenate(pc), "<i2"); f.add("ph", np.clip(np.array(ph) * 4, 8, 255), "<u1"); f.add("pk", pk, "<u1")
        f.h["nb"] = len(q) + len(pn)
    return t, f.save(f"{OUT}/{k}/{i}_{j}.bin"), f.h.get("nb", 0)

if __name__ == "__main__":
    G = load(); B = pickle.load(open("src/bld.pkl", "rb")); G["B"] = B; U = G["U"]; G["near"] = U.buffer(-200); shapely.prepare(G["near"])
    o = np.lexsort((B["ij"][:, 1], B["ij"][:, 0])); ij = B["ij"][o]; cut = np.nonzero((np.diff(ij, axis=0) != 0).any(1))[0] + 1; G["cells"] = {tuple(int(v) for v in ij[s[0]]): o[s] for s in np.split(np.arange(len(o)), cut)}
    # building density at 32 m
    G["dx"], G["dy"] = int(B["c"][:, 0].min() // 4096 * 4096), int(B["c"][:, 1].min() // 4096 * 4096); W, H = int((B["c"][:, 0].max() - G["dx"]) // 32 + 2), int((B["c"][:, 1].max() - G["dy"]) // 32 + 2)
    G["dens"] = np.bincount(((B["c"][:, 1] - G["dy"]) // 32).astype(int) * W + ((B["c"][:, 0] - G["dx"]) // 32).astype(int), np.minimum(shapely.area(B["g"]), 1500), W * H).reshape(H, W).astype("f4") / 1024
    fx0, fy0 = TR.transform(117.85, 4.35); fx1, fy1 = TR.transform(125.55, 8.55); frame = shapely.box(fx0, fy0, fx1, fy1); jobs = []
    for k, buf in enumerate((0, 9e3, 3e4, 1e5, None, None, None)):
        S = S0 << k; reach = U.buffer(60) if k == 0 else U.simplify(500).buffer(buf) if buf else frame; shapely.prepare(reach)
        for i in range(int(fx0 // S), int(fx1 // S) + 1):
            for j in range(int(fy0 // S), int(fy1 // S) + 1):
                b = shapely.box(i * S, j * S, (i + 1) * S, (j + 1) * S)
                if reach.intersects(b) and frame.intersects(b): jobs.append((k, i, j))
    if "-t" in sys.argv: jobs = [j for j in jobs if j[0] > 2 or (j[0] == 0 and 150 <= j[1] <= 158 and 190 <= j[2] <= 198)]
    print("jobs", len(jobs), flush=True); shutil.rmtree(OUT, ignore_errors=True); idx, tot, nb = {}, {}, 0
    with Pool(9) as P:
        for (k, i, j), n, b in P.imap_unordered(work, jobs, 4):
            if n: idx.setdefault(k, []).append([i, j]); tot[k] = tot.get(k, 0) + n; nb += b
    json.dump({"levels": {k: sorted(v) for k, v in idx.items()}}, open(f"{OUT}/index.json", "w"), separators=(",", ":"))
    print({k: (len(v), round(tot[k] / 1e6, 1)) for k, v in sorted(idx.items())}, "MB total", round(sum(tot.values()) / 1e6, 1), "buildings", nb)
