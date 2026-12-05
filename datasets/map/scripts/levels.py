"""Wheel-zoom out step by step and log which detail levels are drawn, and how stretched each piece is on screen."""
import sys, time, json
from playwright.sync_api import sync_playwright
url = sys.argv[1]
JS = """() => { const m = window.__map; const out = {}; for (const n of m.drawn) { const L = Math.log2(n.size / 4096); const w = m.onScreen(n.x, n.y, n.size, n.zmax); (out[L] ??= []).push(Math.round(w)) }
 return { s: m.view.s.toFixed(4), lv: Object.fromEntries(Object.entries(out).map(([k, v]) => [k, [v.length, Math.max(...v)]])), dying: m.dying?.size ?? 0 } }"""
with sync_playwright() as pw:
    b = pw.chromium.launch(channel="chrome"); pg = b.new_page(viewport={"width": 1200, "height": 800})
    pg.route("**/api/hit**", lambda r: r.abort())
    pg.goto(url, wait_until="networkidle", timeout=120000); time.sleep(6)
    c = pg.locator("canvas").first.bounding_box(); pg.mouse.move(c["x"] + c["width"] / 2, c["y"] + c["height"] / 2)
    for k in range(16):
        pg.mouse.wheel(0, 120); time.sleep(0.05); print(k, json.dumps(pg.evaluate(JS)))
    b.close()
