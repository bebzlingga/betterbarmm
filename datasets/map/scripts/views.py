"""Round-view thumbnails: each place shot from the running map with the page hidden, cropped square -> <out>/<slug>.webp
usage: views.py http://localhost:3006 places.json OUTDIR [slug ...]"""
import io, json, sys, time
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from playwright.sync_api import sync_playwright

base, src, out = sys.argv[1:4]; only = set(sys.argv[4:])
places = [p for p in json.load(open(src)) if p.get("at") and (not only or p["slug"] in only)]
NEAR = {"mountain": 0.03, "lake": 0.05, "island": 0.15, "city": 0.08, "nature": 0.25, "coast": 0.25, "beach": 0.3, "falls": 0.4}   # as zoomFor in map-view.tsx
WIDE = {"mountain": 0.02, "lake": 0.006, "island": 0.04}
zoom = lambda p: WIDE.get(p.get("kind"), 0.06) if p.get("precision") == "area" else NEAR.get(p.get("kind"), 2.2)
HIDE = "body *{visibility:hidden!important} canvas{visibility:visible!important}"

def crop(pg):
    c = pg.locator("canvas").first.bounding_box(); k = min(360, c["width"], c["height"])
    return {"x": c["x"] + (c["width"] - k) / 2, "y": c["y"] + (c["height"] - k) / 2, "width": k, "height": k}

def run(chunk):
    with sync_playwright() as pw:
        b = pw.chromium.launch(channel="chrome"); pg = b.new_page(viewport={"width": 560, "height": 760}, device_scale_factor=1)
        pg.route("**/api/hit**", lambda r: r.abort())
        for p in chunk:
            pg.goto(f"{base}/?v={p['slug']}#{zoom(p)}/{p['at'][0]}/{p['at'][1]}", wait_until="networkidle", timeout=120000)
            pg.add_style_tag(content=HIDE); time.sleep(9)
            im = Image.open(io.BytesIO(pg.screenshot(clip=crop(pg)))).resize((240, 240), Image.LANCZOS)
            im.save(f"{out}/{p['slug']}.webp", quality=78); print(p["slug"], flush=True)
        b.close()

with ThreadPoolExecutor(3) as ex: list(ex.map(run, [places[i::3] for i in range(3)]))
