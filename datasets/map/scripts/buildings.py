"""Footprints + measured heights -> src/bld.pkl. Height = 80th percentile of Google's 2023 height raster inside the footprint."""
import duckdb, json, numpy as np, rasterio, shapely, pickle, os
import multiprocessing; Pool = multiprocessing.get_context("fork").Pool
from rasterio.features import rasterize
from rasterio.enums import Resampling
from scipy import ndimage as nd
from common import *
T50 = Transformer.from_crs(32651, 32650, always_xy=True)

def heights(job):
    path, zone, tx, ty, geoms, idx = job
    with rasterio.open(path) as s:
        n = 5000; w, h = s.width * s.transform.a, -s.height * s.transform.e
        a = np.nan_to_num(s.read(2, out_shape=(n, n), resampling=Resampling.average)).astype("f4"); px = w / n
        left, top = s.transform.c, s.transform.f
    if zone == "32650": geoms = shapely.transform(geoms, lambda c: np.c_[T50.transform(c[:, 0], c[:, 1])])
    g = shapely.transform(geoms, lambda c: np.c_[(c[:, 0] - left) / px, (top - c[:, 1]) / px])
    lab = rasterize(((q, i + 1) for i, q in enumerate(g)), out_shape=(n, n), dtype="int32", all_touched=False)
    r = nd.labeled_comprehension(a, lab, np.arange(1, len(g) + 1), lambda v: np.percentile(v, 80), "f4", -1)
    miss = np.nonzero(r < 0)[0]                       # smaller than a pixel: read the centre
    if len(miss):
        c = shapely.get_coordinates(shapely.centroid(g[miss])).astype(int); ok = ((c >= 0) & (c < n)).all(1); r[miss[ok]] = a[c[ok, 1], c[ok, 0]]
    return idx, r

if __name__ == "__main__":
    L = lgus(); U = shapely.unary_union([l["geom"] for l in L]); pickle.dump((L, U), open("src/lgu.pkl", "wb"))
    b = duckdb.sql("SELECT wkb, name, class, height, num_floors FROM 'src/building.parquet'").fetchnumpy()
    g = utm(shapely.from_wkb(np.array([bytes(w) for w in b["wkb"]], dtype=object))); print("read", len(g), flush=True)
    c = shapely.get_coordinates(shapely.centroid(g)); ij = np.floor(c / 4096).astype(int)
    near = U.buffer(50); shapely.prepare(near)
    cells = {t for t in map(tuple, np.unique(ij, axis=0)) if near.intersects(shapely.box(t[0] * 4096, t[1] * 4096, t[0] * 4096 + 4096, t[1] * 4096 + 4096))}
    keep = np.array([tuple(t) in cells for t in ij]); g, c, ij = g[keep], c[keep], ij[keep]
    name, cls = np.ma.filled(b["name"], None)[keep], np.ma.filled(b["class"], None)[keep]
    inside = shapely.contains_xy(U, c[:, 0], c[:, 1]); print("in tiles", len(g), "in BARMM", inside.sum(), flush=True)
    h = np.full(len(g), -1, "f4"); jobs = []; c50 = np.c_[T50.transform(c[:, 0], c[:, 1])]
    for u, zone, tx, ty, *_ in json.load(open("src/bh_tiles.json")):
        p = "src/bh/" + u.split("/")[-1]
        if not os.path.exists(p): print("no", p); continue
        q = c if zone == "32651" else c50
        i = np.nonzero((q[:, 0] >= tx) & (q[:, 0] < tx + 12500) & (q[:, 1] <= ty) & (q[:, 1] > ty - 12500))[0]
        if len(i): jobs.append((p, zone, tx, ty, g[i], i))
    with Pool(8) as P:
        for i, r in P.imap_unordered(heights, jobs): h[i] = np.maximum(h[i], r)
    print("no height", (h < 0).sum(), "pct", np.percentile(h[inside], [5, 25, 50, 75, 95, 99, 99.9]), "max", h.max(), flush=True)
    pickle.dump({"g": g, "c": c, "ij": ij, "h": h, "in": inside, "name": name, "cls": cls}, open("src/bld.pkl", "wb")); print("ok")
