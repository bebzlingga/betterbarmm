// node datasets/transparency-seal/scripts/render_menus.mjs datasets/transparency-seal/passes/about-rendered.json <site> …
// Every link on each office's home page as a browser shows it, menus included, to passes/about-rendered.json.
// PLAYWRIGHT: the path to playwright-core's index.mjs (an npx copy will do).
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright-core')
import fs from 'node:fs'
const [out, ...sites] = process.argv.slice(2)
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true })
const ctx = await b.newContext({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36' })
const res = {}
await Promise.all(sites.map(async (s) => {
  const p = await ctx.newPage()
  for (const wait of ['networkidle', 'domcontentloaded']) {
    try {
      await p.goto(s, { waitUntil: wait, timeout: 45000 })
      await p.waitForTimeout(2500)
      res[s] = await p.$$eval('a[href]', (as) => as.map((a) => [a.href, (a.textContent || '').replace(/\s+/g, ' ').trim()]))
      break
    } catch (e) { res[s] = [] }
  }
  await p.close()
}))
fs.writeFileSync(out, JSON.stringify(res, null, 1))
for (const s of sites) console.log(s, res[s].length)
await b.close()
