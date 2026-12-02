# Reports elsewhere on an office's website: brief

Offices often post their reports somewhere on their website other than their Transparency Seal page (a
"Reports" menu, a "Transparency" or "Publications" or "Downloads" page, a BFAR page, a procurement page).
Your job: for each office you are given, **find every such page on its own website and list the
documents on it**. Accuracy over speed: a document you list must really be on that page.

Read the general rules first: passes/BRIEF.md
(how to render pages with Playwright, User-Agent and privacy rules, Google Drive folders, the item keys
I–XII, the `kind` values, the JSON shape). Everything there applies here, except what this brief changes.

## Where to look

- The site's main menu, sub-menus and footer: any item named like Reports, Transparency, Publications,
  Downloads, Resources, Issuances, Financial, BFAR, FAR, BAR, Accomplishment, Annual Report, Audit,
  Budget, Procurement, Bids and Awards, Citizen's Charter, FOI.
- `sitemap.xml` / `wp-sitemap.xml` / `sitemap_index.xml`, looking for page addresses with those words.
- The site's own search (WordPress: `/?s=BFAR`, `/?s=financial+report`, `/?s=accomplishment`, `/?s=annual+procurement+plan`).
- The Transparency Seal page itself does not need listing again (it was read separately), but list a report
  page even if the seal page also links to it.

## What to list

- **Report documents**: BFARs and FARs/BARs, financial statements, annual/accomplishment/physical reports,
  COA audit reports, approved budgets and targets, the annual procurement plan (APP), procurement monitoring
  reports (PMR), citizen's charter, FOI manual, SALN-related, PBB/ranking, QMS.
- **Procurement notices** (invitations to bid, RFQs, notices of award, contracts): do NOT list them one by
  one. Give the page that lists them, with a count, in `note` (e.g. "Procurement → Invitation to Bid: 147 notices, Jan 2024–May 2025").
- News articles, photos and press releases are not documents for this purpose.

## Output

One JSON file per office, `<ACRONYM>.json`, in the folder you are told, in the BRIEF.md shape, with these changes:
- `page`: the office's site home page.
- Each section is one page you found on the site, not one seal item: `"title"` is the page's own name and menu path
  (e.g. "Reports › Budget and Financial Accountability Reports"), and add `"url"` (the page's address).
  Put the item key that fits the page's documents best in `"key"` (II for financial/accomplishment reports, V for procurement plans, XI for citizen's charter, etc.).
- `sections: []` with a `note` saying what you checked, when the site has no such page (or is down/blocked).

At the end, reply with a short table per office: pages found, documents per page, anything you could not read and why.
