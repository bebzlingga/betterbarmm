"""Shared frame: UTM 51N metres for the whole region (Tawi-Tawi is 4.5 degrees off the central meridian: scale error under 0.4%)."""
import json, numpy as np, shapely
from pyproj import Transformer
from shapely.geometry import shape
TR = Transformer.from_crs(4326, 32651, always_xy=True)
def utm(g):
    return shapely.transform(g, lambda c: np.c_[TR.transform(c[:, 0], c[:, 1])])
def lgus():
    out = []
    for m in json.load(open("src/brgy.json")):
        bs = [(n, shapely.make_valid(utm(shapely.force_2d(shape(g))))) for n, g in m["feats"]]
        out.append({**{k: m[k] for k in ("prov", "provName", "slug", "name")}, "bs": bs, "geom": shapely.unary_union([b.buffer(8) for _, b in bs]).buffer(-8)})
    return out
