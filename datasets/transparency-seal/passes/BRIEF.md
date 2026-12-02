# Transparency Seal extraction: brief

You are extracting, for a set of Bangsamoro (BARMM) government offices, **every document each office publishes under its Transparency Seal** (DBM National Budget Circular 542). Accuracy over speed: a document you list must really be on the office's site, under the item you put it in, with the label the office gives it.

## What the Transparency Seal asks for (map each office's sections onto these keys)

| key | item |
|---|---|
| I | Mandate, vision, mission, functions and list of officials |
| II | Annual financial reports (BFARs, FAR No. 1/1-A/1-B/1-C/3/4/5/6, BAR No. 1, financial statements, accomplishment/financial reports) |
| III | Approved budgets and corresponding targets (GAAB, the office's approved budget, performance targets) |
| IV | Major programs and projects (by key result areas) |
| V | Annual procurement plan (APP), contracts awarded, bids and awards |
| VI | Programs, projects and activities, beneficiaries and status of implementation |
| VII | System of ranking delivery units / PBB |
| VIII | Review and compliance procedure of statements of assets, liabilities and net worth (SALN) |
| IX | Freedom of Information (FOI manual, reports) |
| X | Management accountability report card / QMS certification |
| XI | Anti-Red Tape Act compliance / Citizen's Charter |
| XII | Agency action plan and status of implementation (AAPSI) |
| other | anything else the seal page lists (say what in `title`) |

Offices number and word these differently; map by meaning, and keep the office's own heading in `title`.

## How to read a page

- Pages are mostly WordPress/Elementor and often build their content with JavaScript, hide it in tabs/accordions, or link onward to one sub-page per year or per item. **Follow those**: if the seal page links to a sub-page that lists the documents (e.g. "Budget and Financial Accountability Reports 2025" → its own page), open it and list its documents under the item. Go at most 2 levels deep, and stay on the office's own site (plus Google Drive/Docs links it gives).
- Render pages in headless Chrome with Playwright:
  `import { chromium } from 'playwright-core'`
  `chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true })`
  Run node from `/opt/homebrew/bin` (put it on PATH). Click open every tab/accordion/toggle before collecting links; links inside hidden panels count.
- Some sites refuse headless Chrome (HTTP 403). Then fetch the HTML with curl/python using a normal desktop browser User-Agent.
- **Use a generic browser User-Agent. Never send the user's email or name in any request.** Don't spawn sub-agents. Don't try to get around a block or a safety check; report it instead.
- A Google Drive *folder* link: list the files inside it if the folder is public (open `https://drive.google.com/embeddedfolderview?id=<FOLDER_ID>#list` and read the file names and ids); give each file as `https://drive.google.com/file/d/<ID>/view`. If it can't be listed, keep the folder link itself as one document with `"folder": true`.
- For every document link on the office's own site (not Drive), check it answers: HTTP status of a GET (follow redirects). Mark `"dead": true` for 404/410 or a page saying not found.
- "To be updated", "Coming soon", an empty heading: record the section with `"pending": true` (said "to be updated"/"coming soon") or with no documents (an empty heading).

## Output

Write one JSON file per office to the folder you are told, named `<ACRONYM>.json` (Parliament: `PARLIAMENT.json`, the Wali's office: `WALI.json`):

```json
{
  "acronym": "MOH",
  "page": "https://…/transparency-seal/",
  "reachable": true,
  "checked": "2026-12-02",
  "note": "anything a reader should know: blocked, a site that is down, a broken link, documents behind a login…",
  "sections": [
    {
      "key": "II",
      "title": "II. Annual Financial Reports — A. FOR NGA/SUCs",
      "pending": false,
      "documents": [
        { "label": "FAR No. 1: SAAODB — as of September 30, 2026", "url": "https://…", "fy": 2026, "asOf": "2026-09-30", "kind": "far1", "dead": false }
      ]
    }
  ]
}
```

- `label`: the office's own words for the document, with the heading it sits under folded in when the link text alone says only "Download"/"View"/a year.
- `fy`: the fiscal/budget year the document is about, when its label or heading says one; else null.
- `asOf`: the date the report runs to (ISO `YYYY-MM-DD`, quarter ends 03-31/06-30/09-30/12-31) when stated; else null.
- `kind`: one of `bfar` (a BFAR bundle), `far1`, `far1a`, `far1b`, `far1c`, `far3`, `far4`, `far5`, `far6`, `bar1`, `fs` (financial statements), `gaab`, `budget` (the office's approved budget), `targets`, `ppa`, `app`, `procurement` (bids, awards, contracts), `pbb`, `saln`, `foi`, `charter` (citizen's charter/ARTA), `qms`, `aapsi`, `mandate`, `officials`, `report` (annual/accomplishment report), `other`.
- A section may appear once per key; put several of the office's sub-headings under one key by listing all their documents there (keep each document's own label).
- Same URL listed twice under different labels: keep one entry, add `"alsoAs": ["other label", …]`.

At the end, reply with a short table per office: sections found, documents per section, dead links, anything you could not read and why.
