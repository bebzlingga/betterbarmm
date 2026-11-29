#!/usr/bin/env python3
"""Set each itemised infrastructure project's `province` in
datasets/budget/BAA*_FY*_line_items.json to the heading it is printed under.

The Acts list the Ministry of Public Works' projects under province and
district headings ("BASILAN", "SULU 1", "LANAO DEL SUR 2", "63 BARANGAYS").
The extraction that wrote the line items missed some of them, so whole
districts were filed under the heading before: FY 2023-2025's Sulu under
Basilan, FY 2023's Maguindanao, Lanao del Sur and SGA under Tawi-tawi, the
FY 2020 SGA under Lanao II, and every Lanao del Sur 2 from FY 2024 on under
Lanao del Sur 1. This re-reads the headings from the PDFs' text layers and
walks the projects in page order, matching each to its printed line by page,
amount and name. Only `province` changes; amounts and every other field stay.

    python3 datasets/budget/scripts/fix_project_provinces.py          # check: exits 1 if any tag is wrong
    python3 datasets/budget/scripts/fix_project_provinces.py --write  # fix them

FY 2021 and FY 2022 were extracted right and come out unchanged, which is the
check that the walk reads the headings the way the extraction should have.
"""
import glob, json, re, subprocess, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[3]
HEADER = re.compile(
    r'(BASILAN|SULU [12I]+|TAWI-TAWI|MAGUINDANAO(?: [12I]+| DEL NORTE| DEL SUR)'
    r'|LANAO(?: DEL SUR)? [12I]+|SPECIAL GEOGRAPHIC AREA|63 BARANGAYS|COTABATO CITY)')
AMOUNT = re.compile(r'(?:^|\s)([\d,]+\.\d\d)$')
ROMAN = {'1': 'I', '2': 'Ii', 'I': 'I', 'II': 'Ii'}


def spelling(h):
    """A heading in the title-cased spelling the line items already use."""
    words = h.split()
    if words[-1] in ROMAN:
        return ' '.join(w.title() for w in words[:-1]) + ' ' + ROMAN[words[-1]]
    if h == '63 BARANGAYS':  # the FY 2020-2023 Acts' heading for the SGA
        return 'Special Geographic Area (63 Barangays)'
    return h.title().replace('Tawi-Tawi', 'Tawi-tawi')


def norm(s):
    return re.sub(r'[^a-z0-9]', '', s.lower())


def reassign(fy):
    path = glob.glob(str(ROOT / f'datasets/budget/BAA*_FY{fy}_line_items.json'))[0]
    data = json.load(open(path))
    rows = [r for r in data['line_items'] if r['item_type'] == 'infrastructure_project']
    pdf = glob.glob(str(ROOT / f'datasets/budget/GAAB/FY-{fy}-*.pdf'))[0]
    pages = subprocess.run(['pdftotext', '-layout', pdf, '-'], capture_output=True, text=True).stdout.split('\f')
    # Every line of the project pages as (page, heading or None, text before its amount, amount).
    stream = []
    for p, text in enumerate(pages[rows[0]['source_page'] - 1:rows[-1]['source_page']], rows[0]['source_page']):
        for line in text.split('\n'):
            s = line.strip()
            m, a = HEADER.fullmatch(s), AMOUNT.search(s)
            stream.append((p, spelling(s) if m else None, norm(s[:a.start()]) if a else '',
                           float(a.group(1).replace(',', '')) if a else None))
    current, pos, changes = None, 0, []
    for r in rows:
        key = norm(re.sub(r'^63 BARANGAYS ', '', r['name']))  # FY 2020 glued the heading onto one name
        while True:
            if pos >= len(stream):
                raise SystemExit(f'FY {fy} {r["id"]}: not found on page {r["source_page"]}: {r["name"]!r}')
            p, heading, text, amount = stream[pos]
            pos += 1
            if heading:
                current = heading
            # The amount sits on the name's first line, a wrapped line, or a line of its own.
            elif p == r['source_page'] and amount == r['amount'] and (text in key or text.startswith(key[:40])):
                break
        if current is None:
            raise SystemExit(f'FY {fy} {r["id"]}: no heading above it')
        if current != r['province']:
            changes.append((r, current))
    return path, data, changes


if __name__ == '__main__':
    write, pending = '--write' in sys.argv, 0
    for fy in range(2020, 2027):
        path, data, changes = reassign(fy)
        moved = {}
        for r, new in changes:
            n, amt = moved.get((r['province'], new), (0, 0.0))
            moved[(r['province'], new)] = (n + 1, amt + (r['amount'] or 0))
        print(f'FY {fy}: {len(changes)} retagged')
        for (old, new), (n, amt) in sorted(moved.items()):
            print(f'   {old} -> {new}: {n} projects, ₱{amt / 1e6:,.1f}M')
        pending += len(changes)
        if write and changes:
            for r, new in changes:
                r['province'] = new
            # The line items are written indent 2, unescaped, no trailing newline.
            pathlib.Path(path).write_text(json.dumps(data, indent=2, ensure_ascii=False))
    if pending and not write:
        sys.exit(1)
