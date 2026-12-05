"""Zoom the running map out and back in with the wheel, one screenshot per step, and report how much of each frame is blank ground.
A frame much blanker than its neighbours is a blink. usage: blink.py URL OUTDIR"""
import io, sys, time
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

url, out = sys.argv[1], sys.argv[2]
with sync_playwright() as pw:
    b = pw.chromium.launch(channel="chrome"); pg = b.new_page(viewport={"width": 1200, "height": 800})
    pg.route("**/api/hit**", lambda r: r.abort())
    pg.goto(url, wait_until="networkidle", timeout=120000); time.sleep(6)
    pg.add_style_tag(content="body *{visibility:hidden!important} canvas{visibility:visible!important}")
    c = pg.locator("canvas").first.bounding_box(); pg.mouse.move(c["x"] + c["width"] / 2, c["y"] + c["height"] / 2)
    rows = []
    for k, d in enumerate([120] * 30 + [-120] * 30):
        pg.mouse.wheel(0, d); time.sleep(0.05)
        a = np.asarray(Image.open(io.BytesIO(pg.screenshot(clip=c))).convert("RGB")).astype(int)
        blank = (np.abs(a - [249, 249, 246]).sum(2) < 6).mean()
        rows.append(blank); Image.fromarray(a.astype(np.uint8)).save(f"{out}/f{k:02d}.png")
    for k, v in enumerate(rows):
        jump = v - (rows[k - 1] if k else v)
        print(f"{k:02d} {'out' if k < 30 else 'in '} blank {v:.3f}{'  <-- blink' if jump > 0.03 else ''}")
    b.close()
