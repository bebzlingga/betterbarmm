#!/usr/bin/env python3
"""Give every area and unit in datasets/lgu/barmm-lgu.json its current PSGC code, for display.

The directory's `psgc` is the pre-2023 nine-digit code (region 15, Maguindanao 1538xx, Cotabato City
129804000). It stays: boundaries, house seats, barangay officials and barangay population all join on
it. This writes `psgcCurrent`, the ten-digit code of PSA's latest PSGC release, matched through PSA's
own correspondence code, and for the Special Geographic Area (no old code) by name inside 1999900000.

It also brings the Special Geographic Area's barangay names to PSGC's spelling (the Autonomy Acts
spell a few differently), renaming the matching keys in barangay-officials.json so the rosters,
which are keyed by name there, still join. Rebuild barangay-population.json afterwards.

Reads the PSGC through the psgc R package (MIT, github.com/yng-me/psgc), as
datasets/preparedness/scripts/build_population.py does. Needs rdata and pandas.

    curl -sL -o <scratch>/sysdata.rda https://raw.githubusercontent.com/yng-me/psgc/main/R/sysdata.rda
    python3 -I datasets/lgu/scripts/set_psgc_current.py --rda <scratch>/sysdata.rda
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import rdata

LGU = Path(__file__).resolve().parents[1]

# Directory spelling (from BAA 41-48) -> PSGC spelling, by SGA municipality.
SGA_SPELLING = {
    'kapalawan': {'Kibayao': 'Kib-Ayao'},
    'old-kaabakan': {'Nangaan': 'Nanga-an'},
    'nabalawag': {'Dungguan': 'Dunguan'},
    'pahamuddin': {'Kadilingan': 'Kadingilan', 'Lower Baquer': 'Lower Baguer'},
    'malidegao': {'Gokotan': 'Gokoton'},
    'ligawasan': {'Rajamuda': 'Rajah Muda', 'Bagoinged': 'Bagoaingud', 'Gli-Gli': 'Gligli'},
}


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument('--rda', type=Path, required=True)
    args = ap.parse_args()

    releases = rdata.read_rda(args.rda)['psgc_releases']
    release = list(releases.keys())[-1]
    rows = releases[release]
    rows = rows[rows['psgc_code'].astype(str).str.startswith('19')]
    by_old = {str(r.correspondence_code): str(r.psgc_code) for r in rows.itertuples() if isinstance(r.correspondence_code, str)}
    # Provinces and municipalities only: Nabalawag is also one of its own barangays.
    by_name = {(str(r.psgc_code)[:5], str(r.area_name)): str(r.psgc_code) for r in rows.itertuples() if r.geographic_level in ('Prov', 'Mun', 'City')}
    bgy = {(str(r.psgc_code)[:7], str(r.area_name)) for r in rows.itertuples() if r.geographic_level == 'Bgy'}

    path = LGU / 'barmm-lgu.json'
    data = json.loads(path.read_text())
    renames: dict[str, dict[str, str]] = {}
    for province in data['provinces']:
        if province['slug'] == 'special-geographic-area':
            province['psgcCurrent'] = '1999900000'
        elif province['psgc']:
            province['psgcCurrent'] = by_old[province['psgc']]
        else:
            province['psgcCurrent'] = by_name[('19' + {'maguindanao-del-norte': '087', 'maguindanao-del-sur': '088'}[province['slug']], province['name'])]
        for unit in province['municipalities']:
            if unit['psgc']:
                unit['psgcCurrent'] = by_old[unit['psgc']]
            else:
                unit['psgcCurrent'] = by_name[('19999', unit['name'])]
            for barangay in unit['barangays']:
                new = SGA_SPELLING.get(unit['slug'], {}).get(barangay['name'])
                if new:
                    assert (unit['psgcCurrent'][:7], new) in bgy, (unit['name'], new)
                    renames.setdefault(unit['slug'], {})[barangay['name']] = new
                    barangay['name'] = new
            if province['slug'] == 'special-geographic-area':
                missing = [b['name'] for b in unit['barangays'] if (unit['psgcCurrent'][:7], b['name']) not in bgy]
                assert not missing, (unit['name'], missing)
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')))

    officials_path = LGU / 'barangay-officials.json'
    officials = json.loads(officials_path.read_text())
    for slug, names in renames.items():
        roster = officials['units'].get(slug, {})
        officials['units'][slug] = {names.get(k, k): v for k, v in roster.items()}
    officials_path.write_text(json.dumps(officials, ensure_ascii=False, indent=1) + '\n')

    print(f'{release}: psgcCurrent on {len(data["provinces"])} areas and every unit; renamed', renames)


if __name__ == '__main__':
    main()
