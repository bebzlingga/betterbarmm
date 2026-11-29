#!/usr/bin/env python3
"""Write datasets/lgu/barangay-population.json — PSA's 2024 census count for
each barangay the directory lists, keyed "<area>/<town>" and then by the
barangay's own key in barmm-lgu.json (its PSGC code, or its name where it has
none, as the barangay officials are keyed).

PSA prints the 2024 count beside every barangay in its PSGC publication; the
psgc R package (MIT, github.com/yng-me/psgc) bundles those releases. Each
directory barangay is found in the latest release by PSA's own correspondence
code (the older nine-digit code the directory stores), and failing that by
name inside its town's current code (set_psgc_current.py's `psgcCurrent`) —
the Special Geographic Area, and the barangays Marawi gained after the older
edition. Never by name across the province: that once gave both of Shariff
Saydona Mustapha's barangays called Pagatin the same count. A barangay neither
finds is left out and counted in "unmatched".

    curl -sL -o <scratch>/sysdata.rda https://raw.githubusercontent.com/yng-me/psgc/main/R/sysdata.rda
    python3 -I datasets/lgu/scripts/build_barangay_population.py --rda <scratch>/sysdata.rda
"""
import argparse, json, pathlib, re

import rdata

ROOT = pathlib.Path(__file__).resolve().parents[3]
OUT = ROOT / 'datasets/lgu/barangay-population.json'

place = lambda s: re.sub(r'[^a-z0-9]', '', re.sub(r'\(pob\.?\)|poblacion', '', s.lower()))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--rda', type=pathlib.Path, required=True)
    data = rdata.read_rda(ap.parse_args().rda)
    release = list(data['psgc_releases'].keys())[-1]
    rows = data['psgc_releases'][release]
    bgys = rows[(rows['geographic_level'] == 'Bgy') & rows['psgc_code'].astype(str).str.startswith('19')]
    by_old = {str(r.correspondence_code): str(r.psgc_code) for r in bgys.itertuples() if isinstance(r.correspondence_code, str)}
    by_name = {(str(r.psgc_code)[:7], place(str(r.area_name))): str(r.psgc_code) for r in bgys.itertuples()}
    pop = data['psgc_population'][release]
    pop = pop[(pop['year'].astype(int) == 2024) & pop['population'].notna()]
    counts = {str(c): int(n) for c, n in zip(pop['psgc_code'], pop['population'])}

    lgu = json.loads((ROOT / 'datasets/lgu/barmm-lgu.json').read_text())
    units, unmatched, short = {}, [], []
    for area in lgu['provinces']:
        for unit in area['municipalities']:
            prefix = unit['psgcCurrent'][:7]
            found, seen = {}, set()
            for b in unit['barangays']:
                code = by_old.get(b['psgc'] or '') or by_name.get((prefix, place(b['name'])))
                if code is None or code[:7] != prefix or code in seen or code not in counts:
                    unmatched.append(f"{area['slug']}/{unit['slug']}: {b['name']}")
                    continue
                seen.add(code)
                found[b['psgc'] or b['name']] = counts[code]
            units[f"{area['slug']}/{unit['slug']}"] = found
            # Every barangay found: its counts must add up to PSA's own figure for the town.
            if len(found) == len(unit['barangays']) and sum(found.values()) != counts.get(unit['psgcCurrent']):
                short.append(f"{unit['name']}: {sum(found.values())} vs {counts.get(unit['psgcCurrent'])}")

    total = sum(len(u['barangays']) for a in lgu['provinces'] for u in a['municipalities'])
    matched = sum(len(u) for u in units.values())
    OUT.write_text(json.dumps({
        'name': 'Population of BARMM barangays, 2024, by town',
        'generatedAt': __import__('datetime').date.today().isoformat(),
        'source': {
            'label': 'PSA, 2024 Census of Population (POPCEN), by barangay, as printed in the PSGC',
            'href': 'https://psa.gov.ph/classification/psgc',
            'via': f'psgc R package, release {release}',
            'viaHref': 'https://github.com/yng-me/psgc',
        },
        'note': f"PSA's 2024 census count for {matched} of the directory's {total} barangays, matched by PSA's "
                "correspondence code, or by name inside the town's current PSGC code."
                + ('' if matched == total else ' The rest are not found in the release.'),
        'unmatched': unmatched,
        'units': units,
    }, ensure_ascii=False, indent=1) + '\n')
    print(f'wrote {OUT.relative_to(ROOT)} from {release}: {matched}/{total}, {len(unmatched)} unmatched')
    print('towns whose barangays do not sum to PSA\'s figure:', short or 'none')


if __name__ == '__main__':
    main()
