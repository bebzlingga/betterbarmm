#!/usr/bin/env python3
"""Write datasets/lgu/nta-shares.json — DBM's National Tax Allotment share for
each BARMM province, city and municipality, and the total for its barangays.

Source: DBM's COMPASS portal (compass.dbm.gov.ph/nta), whose export is the
per-LGU table DBM never published before: one sheet each for regions,
provinces, cities, municipalities and barangays. It holds the allocation
DBM set for the year, not what a treasurer reported receiving (that is the
BLGF figure in finances.json). The FY 2027 export carries FY 2022 to 2027,
all kept on the units; `years` names the last two, the year in force and the
next, which are the ones the pages headline.

Barangays are placed by the 10-digit PSGC code the export prints beside each
one, matched to the directory's `psgcCurrent`, not by the town name beside
it: by name, Alonganan (1908807001, Datu Piang) was once counted to Datu Paglas.

    python3 datasets/lgu/scripts/fetch_nta_shares.py [saved-export.xlsx]
"""
import json, re, sys, tempfile, urllib.request, zipfile
import xml.etree.ElementTree as ET
from datetime import date

LOCAL = sys.argv[1] if len(sys.argv) > 1 else None  # a saved export, instead of downloading it
sys.argv = sys.argv[:1]
from sre import ROOT, directory, norm, provinces, towns

# Directory key by the first 7 digits of the unit's current PSGC code.
BY_CODE = {m['psgcCurrent'][:7]: f"{p['slug']}/{m['slug']}" for p in directory['provinces'] for m in p['municipalities']}

OUT = ROOT / 'datasets/lgu/nta-shares.json'
# The old compass-api.dbm.gov.ph host now redirects, and fy=2026 has no export of its own any more.
URL = 'https://api.compass.gov.ph/api/v1/public/nta/export?fy=2027'
# Where each year's shares stand: 'proposed' under a budget not yet passed, 'final' once a DBM memo says so,
# 'enacted' once the budget Act is law. LBM No. 94A (23 December 2026) made the FY 2027 shares final, unchanged
# from the indicative ones of LBM No. 94 (10 June 2026).
BUDGET_STATUS = {'2026': 'enacted', '2027': 'final'}
NS = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'


def sheets(path):
    """Every sheet's rows. The export writes its strings inline."""
    z = zipfile.ZipFile(path)
    names = [s.get('name') for s in ET.fromstring(z.read('xl/workbook.xml')).iter(NS + 'sheet')]
    out = {}
    for i, name in enumerate(names, 1):
        rows = []
        for _, el in ET.iterparse(z.open(f'xl/worksheets/sheet{i}.xml')):
            if el.tag != NS + 'row':
                continue
            row = {}
            for c in el.findall(NS + 'c'):
                col = 0
                for ch in re.match(r'[A-Z]+', c.get('r')).group():
                    col = col * 26 + ord(ch) - 64
                if c.get('t') == 'inlineStr':
                    row[col - 1] = ''.join(x.text or '' for x in c.iter(NS + 't'))
                elif (v := c.find(NS + 'v')) is not None:
                    row[col - 1] = float(v.text) if c.get('t') is None else v.text
            rows.append([row.get(k) for k in range(max(row) + 1)] if row else [])
            el.clear()
        out[name] = rows
    return out


def main():
    path = LOCAL or tempfile.gettempdir() + '/nta_export_2027.xlsx'
    if not LOCAL:
        request = urllib.request.Request(URL, headers={'User-Agent': 'Mozilla/5.0 (compatible; data-fetch)'})
        with urllib.request.urlopen(request) as response, open(path, 'wb') as out:
            out.write(response.read())
    book = sheets(path)
    head = book['Provinces'][0]
    years = [int(h[3:]) for h in head if isinstance(h, str) and re.fullmatch(r'FY \d{4}', h)]
    # Only years the export fills; the earlier columns are written as 0.
    # Every year the export fills is kept on the units (a page can check an earlier year's receipt
    # against it); `years`, the ones the pages headline, are the last two.
    years = [y for y in years if any(r and r[head.index(f'FY {y}')] for r in book['Provinces'][1:])]

    def figures(row, header):
        # A blank is a unit DBM lists with no share of its own (Old Kaabakan and Pahamuddin), not a zero.
        return {str(y): row[header.index(f'FY {y}')] for y in years if row[header.index(f'FY {y}')] is not None}

    barmm = lambda cell: 'BARMM' in str(cell)

    units, unmatched, listed = {}, [], {}
    for sheet, level in (('Provinces', 'province'), ('Cities', 'lgu'), ('Municipalities', 'lgu'), ('Barangays', 'barangays')):
        header = book[sheet][0]
        for r in book[sheet][1:]:
            if not r or not barmm(r[1] if level == 'barangays' else r[0]):
                continue
            if level == 'province':
                key = provinces.get(norm(r[1]))
            elif level == 'barangays':
                key = BY_CODE.get(str(r[0])[:7])
            else:
                key = towns.get(norm(r[2]))
            if key is None:
                unmatched.append(f'{sheet}: {" / ".join(str(c) for c in r[:5] if c)}')
                continue
            if not figures(r, header):
                continue
            slot = units.setdefault(key, {}).setdefault(level, {})
            if level == 'barangays':
                for y in figures(r, header):
                    listed[y] = listed.get(y, 0) + 1
            for y, v in figures(r, header).items():
                slot[y] = round(slot.get(y, 0) + v, 2)

    region = next(r for r in book['Regions'] if r and barmm(r[0]))
    OUT.write_text(json.dumps({
        'name': 'National Tax Allotment shares of BARMM local governments (DBM)',
        'generatedAt': date.today().isoformat(),
        'source': [
            {'label': 'DBM COMPASS — National Tax Allotment', 'href': 'https://compass.dbm.gov.ph/nta'},
            {'label': 'DBM Local Budget Memorandum No. 94A, 23 December 2026', 'href': 'https://www.dbm.gov.ph/wp-content/uploads/Issuances/2026/Local-Budget-Memorandum/LOCAL-BUDGET-MEMORANDUM-NO.-94A.pdf'},
        ],
        'note': 'The NTA share DBM set for each BARMM LGU, in pesos: "province" is a province government\'s own share, "lgu" a city\'s or municipality\'s, "barangays" the total of its barangays\' shares. An allocation, not a receipt: what each treasurer reported receiving is BLGF\'s figure in finances.json. "region" is DBM\'s BARMM total, barangays included. Barangays are placed by their PSGC code; "barangaysListed" is how many DBM lists with a share. "budgetStatus" says where the year\'s shares stand: "proposed" is DBM\'s allocation under the budget it proposed, "final" is made final by a DBM memorandum, "enacted" is under a budget that is law.',
        'years': years[-2:],
        'budgetStatus': {str(y): BUDGET_STATUS.get(str(y), 'enacted') for y in years[-2:]},
        'region': figures(region, book['Regions'][0]),
        'barangaysListed': listed,
        'units': dict(sorted(units.items())),
    }, ensure_ascii=False, indent='\t') + '\n')
    print(f'wrote {OUT.relative_to(ROOT)}: {len(units)} units, {years}')
    print('unmatched:', unmatched or 'none')
    print('directory units with no figure:', sorted((set(provinces.values()) | set(towns.values())) - set(units)) or 'none')


if __name__ == '__main__':
    main()
