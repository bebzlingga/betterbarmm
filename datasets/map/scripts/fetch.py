"""Every Overture layer the region needs -> src/*.parquet. Detail layers for the boxes around BARMM, main roads and water for the whole frame."""
import duckdb, sys, re, time, urllib.request
REL = "2026-11-18.0"
FRAME = [(117.8, 4.3, 125.6, 8.6)]
BOXES = [(123.5, 6.15, 125.35, 8.3), (121.2, 6.15, 122.65, 7.0), (118.8, 4.35, 120.95, 5.75), (117.8, 5.85, 118.75, 7.25)]
A = "id, names.primary AS name, subtype, class"
LAYERS = {
 "building": ("buildings/type=building", "id, names.primary AS name, subtype, class, height, num_floors", BOXES, ""),
 "segment":  ("transportation/type=segment", A + ", to_json(road_flags) AS flags", BOXES, "AND subtype='road'"),
 "roads":    ("transportation/type=segment", A, FRAME, "AND subtype='road' AND class IN ('trunk','primary','motorway','secondary')"),
 "water":    ("base/type=water", A, FRAME, ""),
 "land_use": ("base/type=land_use", A, BOXES, ""),
 "land":     ("base/type=land", A, FRAME, "AND (names.primary IS NOT NULL OR subtype='physical')"),
 "infra":    ("base/type=infrastructure", A, BOXES, "AND class NOT IN ('crossing','bench','waste_basket','street_lamp','stop_position','power_pole','power_tower')"),
 "place":    ("places/type=place", "id, names.primary AS name, taxonomy.primary AS category, confidence", BOXES, ""),
}
HOST = "https://overturemapswestus2.blob.core.windows.net/release"
def files(path):
    s = urllib.request.urlopen(f"{HOST}?restype=container&comp=list&maxresults=5000&prefix={REL}/theme={path}/", timeout=60).read().decode()
    return [u for u in re.findall(r"<Url>([^<]+\.parquet)</Url>", s)]
if __name__ == "__main__":
    c = duckdb.connect(); c.execute("INSTALL spatial; LOAD spatial; INSTALL httpfs; LOAD httpfs; SET threads=24; SET http_timeout=120000; SET http_retries=8")
    for k in (sys.argv[1:] or LAYERS):
        path, cols, boxes, extra = LAYERS[k]; t = time.time(); fs = files(path)
        sel = lambda B: f"SELECT {cols}, ST_AsWKB(geometry) AS wkb FROM read_parquet({fs}, hive_partitioning=0) WHERE bbox.xmin<{B[2]} AND bbox.xmax>{B[0]} AND bbox.ymin<{B[3]} AND bbox.ymax>{B[1]} {extra}"
        c.execute(f"COPY ({' UNION ALL '.join(sel(B) for B in boxes)}) TO 'src/{k}.parquet' (COMPRESSION zstd)")      # one plain AND filter per box, or the row groups are not pruned
        print(k, len(fs), "files", c.execute(f"SELECT count(*) FROM 'src/{k}.parquet'").fetchone()[0], round(time.time() - t), "s", flush=True)
