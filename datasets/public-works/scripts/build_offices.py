"""Infrastructure built by Bangsamoro offices other than the Ministry of Public Works.

E-BARMM, the tracker build_mpw.py reads, holds only the Ministry of Public
Works' district offices (its projects carry no other implementing office), so
the housing, halls, health stations, ports and the like that other ministries
build are gathered here from four places:

  · MHSD's own project map, "MHSD PROJECTS (WORKING DOCUMENT)", the Google My
    Map embedded on mhsd.bangsamoro.gov.ph/mhsd-projects-working-document/,
    read as KML: one placemark a project with its units, fund, status,
    contractor and point. The map repeats most projects in four layers (by
    type, fund, mode, province); a project is one row, the "Project Type"
    layer's copy where there is one.
  · PhilGEPS civil-works bid notices of BARMM offices other than the Ministry
    of Public Works, from datasets/procurement/philgeps.json. One row a
    notice: a rebid is a notice of its own, so a project rebid is two rows.
    `cost` is the approved budget for the contract (ABC).
  · The Bangsamoro budget Acts (datasets/budget): the provisions that name a
    facility at a place are rows (amount as appropriated, no status); the
    program lines and lump earmarks (KAPYANAN, MHSD housing, MILG halls, MOH
    health stations, MBHTE school buildings, MSSD shelter) go to `programs`.
  · Bangsamoro Information Office news (bangsamoro.gov.ph, read through its
    WordPress API): turnovers, groundbreakings and agreements, each read by
    hand into NEWS below with only what the story says. Where two stories
    tell of one project (a groundbreaking, then its turnover) they are one
    row citing both.

`year` is the fund year where the source gives one, else the year it was
completed (news) or the notice's year (PhilGEPS). `town` is the directory's
name where the place matches a town in datasets/lgu/barmm-lgu.json, else the
place as the source writes it. `sameAs` links a news row to the MHSD map row
for the same town and number of units. Standard library only:

    python3 -I datasets/public-works/scripts/build_offices.py [--refresh]
"""
import json
import re
import sys
import time
import unicodedata
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from collections import Counter
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CACHE = Path.home() / '.cache' / 'betterbarmm' / 'offices'
UA = {'User-Agent': 'Mozilla/5.0 (compatible; research script)'}
REFRESH = '--refresh' in sys.argv
MHSD_MAP = 'https://www.google.com/maps/d/kml?mid=1zOlWwnrDWovOL1UWhvgfGByouWPVnSg&forcekml=1'
BIO_API = 'https://bangsamoro.gov.ph/wp-json/wp/v2/posts'
PHILGEPS_NOTICE = 'https://notices.philgeps.gov.ph/GEPSNONPILOT/Tender/SplashBidNoticeAbstractUI.aspx?refID={}'


def get(url, name):
    path = CACHE / name
    path.parent.mkdir(parents=True, exist_ok=True)
    if REFRESH or not path.exists():
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=300) as r:
            path.write_bytes(r.read())
        time.sleep(0.5)
    return path.read_bytes()


OFFICES = [
    ('ocm', 'Office of the Chief Minister', 'OCM'),
    ('mhsd', 'Ministry of Human Settlements and Development', 'MHSD'),
    ('milg', 'Ministry of the Interior and Local Government', 'MILG'),
    ('moh', 'Ministry of Health', 'MOH'),
    ('mbhte', 'Ministry of Basic, Higher and Technical Education', 'MBHTE'),
    ('mafar', 'Ministry of Agriculture, Fisheries and Agrarian Reform', 'MAFAR'),
    ('motc', 'Ministry of Transportation and Communications', 'MOTC'),
    ('menre', 'Ministry of Environment, Natural Resources and Energy', 'MENRE'),
    ('mssd', 'Ministry of Social Services and Development', 'MSSD'),
    ('mtit', 'Ministry of Trade, Investments and Tourism', 'MTIT'),
    ('most', 'Ministry of Science and Technology', 'MOST'),
    ('mipa', "Ministry of Indigenous Peoples' Affairs", 'MIPA'),
    ('mfbm', 'Ministry of Finance, and Budget and Management', 'MFBM'),
    ('sgada', 'Special Geographic Area Development Authority', 'SGADA'),
    ('bcpch', 'Bangsamoro Commission for the Preservation of Cultural Heritage', 'BCPCH'),
    ('bta', 'Bangsamoro Transition Authority (Parliament)', 'BTA'),
]
KINDS = ['Road', 'Bridge', 'Footbridge', 'Water', 'Flood control', 'Building', 'Port', 'Lighting', 'Housing', 'Other']
STATUSES = {'completed', 'ongoing', 'planned', None}
BAS, LDS, MDN, MDS, SGA, TT, CC, SULU = 'basilan', 'lanao-del-sur', 'maguindanao-del-norte', 'maguindanao-del-sur', 'special-geographic-area', 'tawi-tawi', 'cotabato-city', 'sulu'
AREAS = {BAS, LDS, MDN, MDS, SGA, TT, CC, SULU, None}

# The words of a title, in the order mpw.ts tries them, with housing first.
TITLE_KINDS = [
    ('Housing', r'housing|shelter|resettlement|\bhomes?\b|houses'),
    ('Footbridge', r'footbridge|foot bridge|hanging bridge'),
    ('Bridge', r'\bbridge\b|box culvert'),
    ('Water', r'water system|water supply|water tank|level ii|level iii|level 2|deep well|spring development|rainwater|potable|waterline|irrigation'),
    ('Flood control', r'flood|riverbank|river bank|riverwall|slope protection|drainage|canal|seawall|sea wall|revetment|shore protection|dike|embankment of'),
    ('Port', r'\bports?\b|wharf|jetty|causeway|boat landing|fishport'),
    ('Lighting', r'solar|street ?light'),
    ('Road', r'\broads?\b|street|highway|concreting|pavement|asphalt|gravelling|\bfmr\b'),
    ('Building', r'building|center|centre|\bhall\b|school|classroom|madrasah|masjid|mosque|market|gym|covered court|clinic|hospital|terminal|office|warehouse|facility|stage|fence|guardhouse|toilet|nursery|laborator|arc\b|archway|room|stairs|garage|court'),
]
kind_of = lambda t: next((k for k, r in TITLE_KINDS if re.search(r, t, re.I)), 'Other')

# ---- the towns (build_mpw.py's matcher, with the SGA's barangays: its towns are new, the sources name the old clusters) ----
fold = lambda s: unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
toks = lambda s: re.findall(r'[a-z0-9]+', fold(s).replace('city of ', ''))
directory = json.loads((ROOT / 'lgu' / 'barmm-lgu.json').read_text())
TOWNS, SGA_BRGY = {}, {}
for p in directory['provinces']:
    for m in p['municipalities']:
        TOWNS.setdefault(''.join(toks(m['name'])), []).append((p['slug'], m['name']))
        if p['slug'] == SGA:
            for b in m['barangays']:
                SGA_BRGY.setdefault(''.join(toks(b['name'])), []).append((SGA, m['name']))
ALIASES = {
    'dos': 'datuodinsinsuat', 'dbs': 'datublahtsinsuat', 'datusaudi': 'datusaudiampatuan', 'sharifaguak': 'shariffaguak',
    'buadipusobuntong': 'buadiposobuntong', 'buadiposobuntong': 'buadiposobuntong', 'datublahsinsuat': 'datublahtsinsuat',
    'bumbaran': 'amaimanabilang', 'turtleisland': 'turtleislands', 'gensalipadakpendatun': 'genskpendatun',
    'hadjimuhammadajul': 'hadjimohammadajul', 'muhammadajul': 'hadjimohammadajul', 'mohammadajul': 'hadjimohammadajul',
    'tagoloan': 'tagoloanii', 'ramain': 'ditsaanramain', 'datuhoffer': 'datuhofferampatuan', 'lamitancity': 'lamitan',
    'marawicity': 'marawi', 'kibayao': 'kibayao', 'binasing': 'datubinasing', 'rajamuda': 'rajahmuda', 'gotokan': 'gokoton',
    'gokotan': 'gokoton', 'tapodok': 'tapodoc', 'nangaan': 'nangaan', 'sultandumalundong': 'sultandumalondong',
    'guindulugan': 'guindulungan', 'datublahsibnsuat': 'datublahtsinsuat', 'bacolod': 'bacolodkalawi',
}
SULU_TOWNS = {''.join(toks(n)): n for n in ['Banguingui', 'Tongkil', 'Hadji Panglima Tahil', 'Indanan', 'Jolo', 'Kalingalan Caluang', 'Lugus', 'Luuk', 'Maimbung', 'Old Panamao', 'Omar', 'Pandami', 'Panglima Estino', 'Pangutaran', 'Parang', 'Pata', 'Patikul', 'Siasi', 'Talipao', 'Tapul']}
# The SGA's old cluster names (towns of Cotabato province); its new towns are in the directory and match as towns.
SGA_WORDS = re.compile(r'\bsga\b|special geographic|north cotabato|cotabato province|pikit|midsayap|kabacan|carmen|pigcawayan|aleosan', re.I)
PROVINCE_WORDS = [(SULU, r'\bsulu\b|\bjolo\b'), (BAS, r'basilan|lamitan'), (TT, r'tawi'), (LDS, r'lanao del sur|\blds\b|marawi'), (MDN, r'maguindanao del norte|\bmdn\b|magnorte'), (MDS, r'maguindanao del sur|\bmds\b|magsur'), (CC, r'cotabato city'), (SGA, r'\bsga\b|special geographic')]


def spans(text, names):
    t, found = toks(text), []
    for n in (4, 3, 2, 1):
        for i in range(len(t) - n + 1):
            sq = ''.join(t[i:i + n])
            sq = ALIASES.get(sq, sq)
            if sq in names and not any(a <= i and i + n <= b for a, b, _ in found):
                found.append((i, i + n, sq))
    return sorted(found, reverse=True)


def place(text, area=None):
    """(area, town) for a place as a source writes it: the last town it names, in `area` if given."""
    text = text or ''
    if re.search(r'cotabato city', text, re.I) and area in (None, CC, SGA):  # MHSD's map files the city's projects under SGA
        return CC, 'Cotabato City'
    if area is None:
        area = next((a for a, r in PROVINCE_WORDS if re.search(r, text, re.I)), None)
    if area == SULU:
        hit = spans(text, SULU_TOWNS)
        return SULU, (SULU_TOWNS[hit[0][2]] if hit else None)
    if area == SGA or (area is None and SGA_WORDS.search(text)):
        for _, _, sq in spans(text, SGA_BRGY):
            if len({m for _, m in SGA_BRGY[sq]}) == 1:
                return SGA, SGA_BRGY[sq][0][1]
        town = next((h for _, _, sq in spans(text, TOWNS) for h in TOWNS[sq] if h[0] == SGA), None)
        return town or (SGA, None)
    for _, _, sq in spans(text, TOWNS):
        hits = [h for h in TOWNS[sq] if h[1] != 'Cotabato City']
        pick = next((h for h in hits if h[0] == area), None) if area else (hits[0] if len(hits) == 1 else None)
        if pick:
            return pick
    return area, None


assert place('BRGY. CALSADA, SULTAN KUDARAT, MAGUINDANAO DEL NORTE') == (MDN, 'Sultan Kudarat')
assert place('Brgy. Kitulaan, Carmen cluster, SGA') == (SGA, 'Kapalawan')
assert place('BRGY. PITOGO POBLACION, KALINGALAN CALUANG, SULU') == (SULU, 'Kalingalan Caluang')
assert place('Construction of Barangay Hall Building On-Stilt Type B Two Storey)') == (None, None)
assert place('BRGY. NABALAWAG, BARIRA, MAGUINDANAO') == (MDN, 'Barira')
assert place('BRGY. NABALAWAG, MIDSAYAP, NORTH COTABATO (SGA)', SGA) == (SGA, 'Nabalawag')
assert place('BRGY. BAGUA II, COTABATO CITY, SGA', SGA) == (CC, 'Cotabato City')

rows, programs, sources = [], [], {}


def source(sid, title, href):
    sources[sid] = {'id': sid, 'title': title, 'href': href}
    return sid


def row(**r):
    r = {'id': None, 'office': None, 'program': None, 'title': None, 'kind': None, 'area': None, 'town': None, 'year': None, 'cost': None,
         'units': None, 'status': None, 'source': None, 'sourceRef': None, 'href': None, **r}
    rows.append({k: v for k, v in r.items() if v is not None or k in ('program', 'area', 'town', 'year', 'cost', 'units', 'status', 'href')})


num = lambda v: (int(float(v)) if float(v).is_integer() else float(v)) if v not in (None, '') else None

# ---- 1. MHSD's project map ----
K = '{http://www.opengis.net/kml/2.2}'
src = source('mhsd-map', 'MHSD projects (working document), the ministry’s Google My Map of its projects, embedded on its website', 'https://mhsd.bangsamoro.gov.ph/mhsd-projects-working-document/')
MHSD_KIND = {'HOUSING': 'Housing', 'LAND DEVELOPMENT': 'Other', 'EMBANKMENT': 'Other', 'DOCKING STATION': 'Port', 'SOLAR STREET SYSTEM': 'Lighting', 'SOLAR POWER SYSTEM': 'Lighting', 'WASH STATION': 'Water'}
MHSD_AREA = {'LANAO DEL SUR': LDS, 'SULU': SULU, 'SGA': SGA, 'BASILAN': BAS, 'TAWI-TAWI': TT, 'TAWI TAWI': TT, 'MAGUINDANAO DEL NORTE': MDN, 'MAGUINDANAO DEL SUR': MDS, 'COTABATO CITY': CC}
seen = {}
for folder in ET.fromstring(get(MHSD_MAP, 'mhsd-map.kml')).iter(K + 'Folder'):
    layer = folder.findtext(K + 'name')
    for pm in folder.findall(K + 'Placemark'):
        d = {x.get('name'): (x.findtext(K + 'value') or '').strip() for x in pm.iter(K + 'Data')}
        name = ' '.join((pm.findtext(K + 'name') or '').split())
        key = (name.upper(), d.get('LATITUDE'), d.get('LONGITUDE'))
        if key not in seen or layer == 'Project Type':
            seen[key] = (name, d)
# Some projects appear twice, once under the SGA's old cluster name and once under its new town (same point, fund and
# contractor): keep the one under the new town.
same = {}
for name, d in sorted(seen.values(), key=lambda v: bool(re.search(r'pigcawayan|midsayap|pikit|kabacan|carmen|aleosan', v[0], re.I))):
    same.setdefault((d.get('LATITUDE'), d.get('LONGITUDE'), d.get('SOURCE OF FUNDS'), d.get('CONTRACTOR') or name), (name, d))
for i, (name, d) in enumerate(sorted(same.values(), key=lambda v: v[0].upper()), 1):
    typ, fund, st, prov = d.get('TYPE OF PROJECT', '').upper(), d.get('SOURCE OF FUNDS', ''), d.get('STATUS', '').upper(), d.get('PROVINCE', '').upper()
    kind = MHSD_KIND.get(typ) or ('Water' if 'WATER' in typ else 'Building')
    area = MHSD_AREA.get(prov)
    if prov == 'MAGUINDANAO' or prov.startswith('BRGY'):
        area = None
    if prov in ('OUTSIDE BARMM', 'LANAO DEL NORTE', 'NORTH COTABATO', 'REGION WIDE'):
        area = 'outside'
    a, town = place(f"{d.get('LOCATION', '')}, {name}", None if area in (None, 'outside') else area)
    if area == 'outside':  # SGA barangays are filed under North Cotabato on the map
        a = SGA if a == SGA else None
        town = town if a == SGA else None
    lat, lng = num(d.get('LATITUDE')), num(d.get('LONGITUDE'))
    year = re.search(r'(20\d\d)', fund)
    row(id=f'mhsd-map-{i}', office='mhsd', program='KAPYANAN' if 'KAPYANAN' in fund else 'MRP' if fund.startswith('MRP') else None, title=name, kind=kind,
        area=a, town=town or d.get('LOCATION') or None, year=int(year.group(1)) if year else None,
        units=num(d.get('NO. OF UNITS')) if kind == 'Housing' else None,
        status='completed' if st in ('COMPLETED', 'COMPETED') else 'ongoing' if st == 'ONGOING' else 'planned' if st in ('ONGOING PROCUREMENT', 'AWARDED TO CONTRACTOR') else None,
        source=src, sourceRef=f"Placemark “{name[:80]}”; status as given: {d.get('STATUS') or 'blank'}; accomplishment {d.get('PHYSICAL ACCOMPLISHMENT') or 'not given'}",
        href=sources[src]['href'], fund=fund or None, contractor=d.get('CONTRACTOR') or None,
        lat=lat, lng=lng)
    if rows[-1]['units'] is not None:
        rows[-1]['units'] = int(rows[-1]['units'])

# ---- 2. PhilGEPS civil-works notices of other BARMM offices ----
pg = json.loads((ROOT / 'procurement' / 'philgeps.json').read_text())
src = source('philgeps', 'PhilGEPS bid notices of BARMM procuring entities (datasets/procurement/philgeps.json)', 'https://philgeps.gov.ph/CmsHomePages/open-data')
ENTITY = [('HUMAN SETTLE', 'mhsd'), ('SPECIAL GEOGRAPHIC AREA DEV', 'sgada'), ('INTERIOR AND LOCAL', 'milg'), ('ENVIRONMENT', 'menre'), ('CHIEF MINISTER', 'ocm'),
          ('FINANCE AND BUDGET', 'mfbm'), ('SCIENCE AND TECH', 'most'), ('SOCIAL SERVICES', 'mssd'), ('BASIC HIGHER', 'mbhte'), ('BASIC, HIGHER', 'mbhte'),
          ('TRADE, INV', 'mtit'), ('TRANSPORTA', 'motc'), ('MINISTRY OF HEALTH', 'moh'), ('AGRICULTURE, FISHERIES', 'mafar'), ('INDIGENOUS PEOPLE', 'mipa')]
NOT_WORKS = re.compile(r'vehicle|truck|carts?\b', re.I)
c = {k: i for i, k in enumerate(pg['columns'])}
for n in pg['notices']:
    cls = pg['classes'][n[c['class']]] if n[c['class']] is not None else ''
    ent = pg['entities'][n[c['entity']]]['name']
    office = next((o for w, o in ENTITY if w in ent), None)
    title = ' '.join((n[c['title']] or '').split())
    if not office or not cls.startswith('Civil') or NOT_WORKS.search(title):
        continue
    status = pg['statuss'][n[c['status']]] if n[c['status']] is not None else None
    awards = [f"{pg['awardees'][a[0]] if isinstance(a[0], int) else a[0]} ₱{a[1]:,.2f}" for a in n[c['awards']] if a[1]]
    area, town = place(title, SGA if office == 'sgada' else None)
    fund = re.search(r'(?:GAAB|TDIF|SDF|BAA|SF|Supplemental|Contingency Fund)[\s-]*(20\d\d)', title, re.I)
    units = re.search(r'(\d+)[- ]units?\b', title, re.I)
    kind = kind_of(title)
    row(id=f"philgeps-{n[c['ref']]}", office=office, title=title, kind=kind, area=area, town=town,
        year=int(fund.group(1)) if fund else int(n[c['date']][:4]), cost=num(n[c['abc']]),
        units=int(units.group(1)) if units and kind == 'Housing' else None, source=src,
        sourceRef=f"PhilGEPS notice {n[c['ref']]}, posted {n[c['date']]}, {ent}" + (f', {status}' if status else '') + (f"; awarded to {'; '.join(awards)}" if awards else '') + ('; a rebid' if re.search(r're-?bid', title, re.I) else ''),
        href=None if n[c['modern']] else PHILGEPS_NOTICE.format(n[c['ref']]))

# ---- 3. The budget Acts ----
src = source('baa', 'The General Appropriations Acts of the Bangsamoro, FY 2020–2026, as read into datasets/budget', 'https://budget.betterbarmm.com')
acts = {}
for f in sorted((ROOT / 'budget').glob('BAA*_FY*_line_items.json')):
    m = re.search(r'BAA(\d+)_FY(\d{4})', f.name)
    acts[int(m.group(2))] = (int(m.group(1)), {it['id']: it for it in json.loads(f.read_text())['line_items']})


def act(year, lid):
    no, items = acts[year]
    it = items[lid]
    return it, f'BAA {no} (FY {year}), p. {it["source_page"]}, {lid}'


# Provisions that name a facility at a place: (year, line id, office, kind, title, place, area)
BUDGET_PROJECTS = [
    (2021, 'SP-VIII-14', 'mbhte', 'Building', 'Regional Madrasah Graduate Academy', '', None),
    (2022, 'SP-X-10', 'moh', 'Building', 'Field Health Office in the Special Geographic Area (land and building)', '', SGA),
    (2024, 'SP-VII-1.a', 'motc', 'Other', 'Parking lot at Sanga-Sanga Airport', 'Bongao', TT),
    (2024, 'SP-VII-1.b', 'motc', 'Water', 'Water facility at Sanga-Sanga Airport', 'Bongao', TT),
    (2024, 'SP-VII-1.c', 'motc', 'Water', 'Water facility at Cotabato (Awang) Airport', 'Datu Odin Sinsuat', MDN),
    (2024, 'SP-VII-1.d', 'motc', 'Water', 'Water facility at Jolo Airport', 'Jolo', SULU),
    (2024, 'SP-VII-1.i', 'motc', 'Building', 'Power house with a 200 kVA generator at Sanga-Sanga Airport', 'Bongao', TT),
    (2024, 'SP-VII-4.a', 'motc', 'Port', 'Passenger terminal building at Siasi Port', 'Siasi', SULU),
    (2024, 'SP-VII-4.b', 'motc', 'Port', 'Passenger terminal building at Mapun Port', 'Mapun', TT),
    (2024, 'SP-VIII-9', 'mbhte', 'Building', 'MSU-Maguindanao Learning Resource Center', 'Datu Odin Sinsuat', MDN),
    (2024, 'SP-XII-7', 'milg', 'Building', 'SGADA office building', '', SGA),
    (2024, 'SP-XII-10', 'milg', 'Building', 'Bangsamoro Local Governance Academy office building', '', None),
    (2025, 'SP-VII-1.a', 'motc', 'Building', 'Concession building at Cotabato Airport', 'Datu Odin Sinsuat', MDN),
    (2025, 'SP-VII-1.b', 'motc', 'Other', 'Perimeter fence at Cotabato (Awang) Airport', 'Datu Odin Sinsuat', MDN),
    (2025, 'SP-VII-1.c', 'motc', 'Other', 'Perimeter fence at Sanga-Sanga Airport', 'Bongao', TT),
    (2025, 'SP-VII-5', 'motc', 'Port', 'Lake ports at Bairan, Bayang and Brgy. Abdullah Buisan, Masiu (Bangsamoro Ports Management Authority)', '', LDS),
    (2026, 'SP-I-4', 'bta', 'Building', 'Parliament Building, Bangsamoro Government Center (design and construction)', 'Cotabato City', CC),
    (2026, 'SP-VII-1.a', 'motc', 'Building', 'Concession building at Cotabato Airport, phase 2', 'Datu Odin Sinsuat', MDN),
    (2026, 'SP-VII-4.a', 'motc', 'Port', 'Warehouse at Sibutu Port', 'Sibutu', TT),
    (2026, 'SP-VII-4.b', 'motc', 'Port', 'Passenger waiting area at Cotabato City wharf', 'Cotabato City', CC),
]
for year, lid, office, kind, title, where, area in BUDGET_PROJECTS:
    it, ref = act(year, lid)
    a, town = place(where, area) if where else (area, None)
    row(id=f'baa-{year}-{lid}', office=office, title=title, kind=kind, area=a, town=town, year=year, cost=num(it['amount']), source=src, sourceRef=ref)
# Program lines and lump earmarks: (year, line id, office, program)
BUDGET_PROGRAMS = [
    *[(y, l, 'ocm', 'KAPYANAN') for y, l in [(2020, 'PRG-II-005'), (2021, 'PRG-II-007'), (2022, 'PRG-II-006'), (2023, 'PRG-II-006'), (2024, 'PRG-II-006'), (2025, 'PRG-II-010'), (2026, 'PRG-II-010')]],
    *[(y, l, 'ocm', 'SLMG') for y, l in [(2021, 'PRG-II-009'), (2022, 'PRG-II-008'), (2023, 'PRG-II-008'), (2024, 'PRG-II-008'), (2025, 'PRG-II-012'), (2026, 'PRG-II-011')]],
    *[(y, l, 'mhsd', None) for y, l in [(2020, 'PRG-XIV-002'), (2021, 'PRG-XIV-004'), (2022, 'PRG-XIV-003'), (2023, 'PRG-XIV-001'), (2024, 'PRG-XIV-001'), (2025, 'PRG-XIV-001'), (2026, 'PRG-XIV-001')]],
    (2020, 'SP-XIV-1', 'mhsd', 'KAPYANAN'), (2026, 'SP-XIV-1.i', 'mhsd', None),
    *[(y, l, 'mbhte', 'School Building Program') for y, l in [(2022, 'PRG-VIII-016'), (2023, 'PRG-VIII-016'), (2024, 'PRG-VIII-015'), (2025, 'PRG-VIII-016'), (2026, 'PRG-VIII-016')]],
    (2024, 'SP-VIII-25', 'mbhte', None), (2025, 'SP-VIII-21', 'mbhte', None), (2026, 'SP-VIII-22', 'mbhte', None),
    (2021, 'SP-X-2.b', 'moh', None), (2021, 'SP-X-2.c', 'moh', None), (2022, 'SP-X-2.b', 'moh', None), (2026, 'SP-X-1.c', 'moh', None), (2026, 'SP-X-1.d', 'moh', None),
    (2021, 'SP-IV-5', 'mssd', None), (2021, 'SP-IV-6', 'mssd', None),
    (2023, 'SP-XII-2.a', 'milg', 'LGFDP'), (2023, 'SP-XII-2.b', 'milg', 'LGFDP'), (2023, 'SP-XII-2.c', 'milg', 'LGFDP'), (2023, 'SP-XII-4.b', 'milg', None),
    (2024, 'SP-XII-2.a', 'milg', 'BLESS'), (2024, 'SP-XII-3.a', 'milg', 'LGFDP'), (2024, 'SP-XII-3.b', 'milg', 'LGFDP'), (2024, 'SP-XII-3.c', 'milg', 'LGFDP'),
    (2024, 'SP-XII-5.a', 'milg', 'TUGON'), (2025, 'SP-XII-2.a', 'milg', 'TUGON'), (2026, 'SP-XII-3.a', 'milg', 'TUGON'), (2026, 'SP-XII-2.a', 'milg', None),
    (2024, 'SP-XIII-1', 'menre', None),
]
for year, lid, office, prog in BUDGET_PROGRAMS:
    it, ref = act(year, lid)
    text = ' '.join((it.get('search_text') or it['name']).split('|')[-1].split())
    programs.append({'office': office, 'program': prog, 'year': year, 'description': (it['name'] if it['item_type'].endswith('program') else text)[:400],
                     'cost': num(it['amount']), 'units': None, 'source': src, 'sourceRef': ref, 'href': sources[src]['href']})

# ---- 4. Bangsamoro Information Office news, read by hand ----
src = source('bio', 'Bangsamoro Information Office news, bangsamoro.gov.ph', 'https://bangsamoro.gov.ph/news/latest-news/')
# (post id or ids, office, program, kind, title, place, area, year, cost, units, status)
NEWS = [
    (452, 'moh', None, 'Building', 'Barangay health station with birthing facility', 'Brgy. Tariken, Sultan Mastura', MDN, 2019, None, None, 'completed'),
    (19803, 'moh', None, 'Building', 'Parang Rural Health Unit upgrade (halfway home, pathway, staff house)', 'Parang', MDN, 2020, 3_900_000, None, 'completed'),
    (19803, 'moh', None, 'Building', 'GT Biruar barangay health station', 'Brgy. GT Biruar, Parang', MDN, 2020, 3_500_000, None, 'completed'),
    (19803, 'moh', None, 'Building', 'Nituan barangay health station', 'Brgy. Nituan, Parang', MDN, 2020, 3_500_000, None, 'completed'),
    ((55481, 20154), 'milg', 'LGFDP', 'Building', 'Two-storey municipal hall of Butig', 'Butig', LDS, 2023, 25_000_000, None, 'completed'),
    (20154, 'milg', 'LGFDP', 'Building', 'Two-storey municipal hall of Sultan Dumalondong (₱25 million agreed)', 'Sultan Dumalondong', LDS, None, 25_000_000, None, 'planned'),
    (20154, 'milg', 'LGFDP', 'Building', 'Two-storey municipal hall of Poona Bayabao (₱25 million agreed)', 'Poona Bayabao', LDS, None, 25_000_000, None, 'planned'),
    (20154, 'milg', 'LGFDP', 'Building', 'Two-storey municipal hall of Lumbaca Unayan (₱25 million agreed)', 'Lumbaca Unayan', LDS, None, 25_000_000, None, 'planned'),
    (20154, 'milg', 'LGFDP', 'Building', 'Two-storey municipal hall of Pandag (₱25 million agreed)', 'Pandag', MDS, None, 25_000_000, None, 'planned'),
    (21834, 'milg', 'LGFDP', 'Building', 'Two-storey municipal hall of Datu Blah Sinsuat (first half of ₱25 million released)', 'Datu Blah Sinsuat', MDN, None, 25_000_000, None, 'planned'),
    (21855, 'milg', 'LGFDP', 'Building', 'Two-storey municipal hall of South Upi (first ₱12.5-million tranche released)', 'Brgy. Timanan, South Upi', MDS, None, None, None, 'ongoing'),
    ((55979, 20597), 'ocm', 'KAPYANAN', 'Housing', '50 core shelters with solar light and water, Sitio Tamigin', 'Brgy. Tariken, Sultan Mastura', MDN, 2023, 23_000_000, 50, 'completed'),
    ((24537, 20700), 'mafar', None, 'Water', 'Solar-powered irrigation system for Cabasaran, Sumalindaw and Malalis (with Task Force Bangon Marawi)', 'Butig', LDS, 2021, 10_000_000, None, 'completed'),
    (20966, 'mbhte', None, 'Building', '26 classrooms in 7 schools, Sulu Schools Division', 'Sulu', SULU, 2021, 50_402_250.40, None, 'completed'),
    (21513, 'mbhte', None, 'Building', '55 classrooms in 24 schools, Tawi-Tawi Schools Division (2018 Basic Educational Facilities Fund)', 'Tawi-Tawi', TT, 2018, 73_978_858.97, None, 'completed'),
    (21530, 'mssd', 'BAHAY', 'Housing', '100 shelter units under the Bangsamoro Housing Assistance (BAHAY) program', 'Bongao', TT, 2021, 50_000_000, 100, 'ongoing'),
    ((55346, 22295), 'ocm', 'KAPYANAN', 'Housing', '50 core shelters', 'Brgy. Sugadol, Datu Abdullah Sangki', MDS, 2023, None, 50, 'completed'),
    (55346, 'ocm', 'KAPYANAN', 'Housing', '50 core shelters', 'Brgy. Bagong Upam, Shariff Aguak', MDS, 2023, None, 50, 'completed'),
    (22869, 'mbhte', None, 'Building', 'School buildings and water-and-sanitation facilities at Endaila Silongan Central ES and Sambulawan ES (MP Silongan’s 2020 TDIF)', 'Midsayap, North Cotabato', None, 2020, None, None, 'ongoing'),
    ((65434, 23061), 'ocm', 'KAPYANAN', 'Housing', '50 core shelters with solar power and water, built by MPW Lanao del Sur 1st DEO', 'Brgy. Bo-ot (Buot), Wao', LDS, 2024, None, 50, 'completed'),
    (23793, 'mafar', None, 'Building', 'Community fish landing center', 'Mangudadatu', MDS, 2021, 3_000_000, None, 'completed'),
    (23857, 'moh', None, 'Building', 'Amito Marantao barangay health station (DOH-funded Marawi recovery program)', 'Brgy. Amito Marantao, Marawi City', LDS, 2021, 2_500_000, None, 'completed'),
    (23857, 'moh', None, 'Building', 'Bacolod Chico barangay health station (DOH-funded Marawi recovery program)', 'Brgy. Bacolod Chico, Marawi City', LDS, 2021, 2_500_000, None, 'completed'),
    (23857, 'moh', None, 'Building', 'East Basak barangay health station (DOH-funded Marawi recovery program)', 'Brgy. East Basak, Marawi City', LDS, 2021, 2_500_000, None, 'completed'),
    (23867, 'mbhte', None, 'Building', 'TESD municipal training center', 'Panglima Sugala', TT, None, 5_000_000, None, 'planned'),
    (23867, 'mbhte', None, 'Building', 'TESD municipal training center', 'Simunul', TT, None, 5_000_000, None, 'planned'),
    (24158, 'mafar', None, 'Building', 'Seaweed buying station with solar dryer and warehouse', 'Brgy. Sarmiento, Parang', MDN, 2020, 4_719_532.74, None, 'ongoing'),
    (24342, 'milg', None, 'Building', '18 two-storey barangay halls: Rajamuda, Bagoinged, Barungis, Kabasalan, Gli-Gli, Bulol, Macabual, Balong, Manaulan, Pamalian, Lagunde, Bualan, Panicupan, Nalapaan, Nunguan, Gokotan, Nabundas, Macasendeg', 'Pikit cluster', SGA, None, None, 18, 'ongoing'),
    (24342, 'milg', None, 'Building', 'Two-storey barangay halls of Dunguan and Tapodok', 'Aleosan cluster', SGA, None, None, 2, 'ongoing'),
    ((55984, 24342), 'milg', None, 'Building', 'Two-storey barangay hall of Batulawan', 'Brgy. Batulawan, Pikit cluster', SGA, 2023, 3_500_000, None, 'completed'),
    ((55984, 24342), 'milg', None, 'Building', 'Two-storey barangay hall of Buliok', 'Brgy. Buliok, Pikit cluster', SGA, 2023, 3_500_000, None, 'completed'),
    (24947, 'mbhte', None, 'Building', 'Two-storey 10-classroom building, Batabor National High School (2020 SDF)', 'Marawi City', LDS, 2020, 20_628_111.46, None, 'ongoing'),
    (24947, 'mbhte', None, 'Building', 'Two-storey 10-classroom building, Sittie Amanie Moha. Kiram National High School, Lanao del Sur I Division (2020 SDF)', '', LDS, 2020, 20_940_057.96, None, 'ongoing'),
    (24947, 'mbhte', None, 'Building', 'Two-storey 10-classroom building, Balabagan Central Elementary School (2020 SDF)', 'Balabagan', LDS, 2020, 20_900_000, None, 'ongoing'),
    (24947, 'mbhte', None, 'Building', 'One-storey classroom building, Banga Primary School (2020 Contingent Fund)', '', LDS, 2020, 4_228_179.25, None, 'ongoing'),
    (25224, 'milg', 'LGFDP', 'Building', 'Two-storey barangay hall (contractor FM4 Builders)', 'Brgy. Banubo, Sultan Kudarat', MDN, 2020, 3_388_333.33, None, 'completed'),
    (25937, 'milg', None, 'Building', 'Two-storey barangay hall of Ganta', 'Brgy. Ganta, Kabuntalan', MDN, 2021, None, None, 'completed'),
    (27162, 'milg', 'LGFDP', 'Building', 'Two-storey barangay hall of Gang', 'Brgy. Gang, Sultan Kudarat', MDN, 2020, 3_390_000, None, 'completed'),
    ((84368, 27361), 'mhsd', None, 'Housing', '50 resettlement houses', 'Brgy. Butun, Tandubas', TT, 2021, None, 50, 'completed'),
    (27361, 'mhsd', None, 'Housing', '50 resettlement houses', 'Sapa-Sapa', TT, 2021, None, 50, 'ongoing'),
    (27361, 'mhsd', None, 'Housing', '50 resettlement houses', 'Bongao', TT, 2020, None, 50, 'ongoing'),
    (27361, 'mhsd', None, 'Housing', '50 resettlement houses', 'Simunul', TT, 2020, None, 50, 'ongoing'),
    (27591, 'ocm', 'KAPYANAN', 'Housing', '350 core shelters with solar light, water, street lights and canals in seven barangays', 'Brgy. Kadingilan and six more, Midsayap cluster', SGA, None, 231_000_000, 350, 'ongoing'),
    (28155, 'ocm', 'KAPYANAN', 'Housing', '300 core shelters (₱370 million with the 250 in Maguindanao, GAAB 2021)', 'Pigcawayan cluster', SGA, 2021, None, 300, 'ongoing'),
    (28155, 'ocm', 'KAPYANAN', 'Housing', '250 core shelters in Barira, Buldon, Matanog and Parang (₱370 million with the 300 in Pigcawayan, GAAB 2021)', 'Barira, Buldon, Matanog and Parang', MDN, 2021, None, 250, 'ongoing'),
    (28957, 'milg', None, 'Building', 'Three-storey municipal police station', 'Brgy. Pura, Datu Blah Sinsuat', MDN, 2020, 6_250_000, None, 'completed'),
    (29128, 'ocm', 'KAPYANAN', 'Housing', '300 core shelters in Nalapaan, Nunguan, Balungis, Gotokan, Macabual and Nabundas', 'Pikit cluster', SGA, None, 198_000_000, 300, 'ongoing'),
    (29567, 'mhsd', None, 'Building', 'MHSD office building, Bangsamoro Government Center', 'Cotabato City', CC, 2022, None, None, 'completed'),
    ((30285, 35904), 'ocm', 'KAPYANAN', 'Housing', '50 two-bedroom core shelters with light and water', 'Brgy. Kibleg, Upi', MDN, 2022, None, 50, 'completed'),
    (35904, 'ocm', 'KAPYANAN', 'Housing', '50 core shelters, turned over with MPW (₱80.8 million for 200 units in three towns)', 'Brgy. Pinantao, Parang', MDN, 2022, None, 50, 'completed'),
    (35904, 'ocm', 'KAPYANAN', 'Housing', '100 core shelters, turned over with MPW (₱80.8 million for 200 units in three towns)', 'Brgy. Camp Darapanan, Sultan Kudarat', MDN, 2022, None, 100, 'completed'),
    ((35937, 32603), 'mhsd', None, 'Housing', '50 housing units, Sitio Bubong (GAAB 2022)', 'Brgy. Kalanganan II, Cotabato City', CC, 2022, 31_700_000, 50, 'ongoing'),
    (32908, 'moh', None, 'Building', '10 barangay health stations at ₱2.5 million each', 'Cotabato City', CC, None, None, 10, 'planned'),
    (33694, 'moh', 'TBKP', 'Building', 'Kitulaan barangay health station', 'Brgy. Kitulaan, Carmen cluster, SGA', SGA, 2021, 2_200_000, None, 'completed'),
    (34661, 'mbhte', None, 'Building', '2 classrooms, Looy Integrated Technical High School (2018 BEFF)', 'South Upi', MDS, 2018, 2_532_684, None, 'completed'),
    (34661, 'mbhte', None, 'Building', '3 classrooms, Looy Elementary School (2018 BEFF)', 'South Upi', MDS, 2018, 3_385_952, None, 'completed'),
    (34661, 'mbhte', None, 'Building', '3 classrooms, Refra Elementary School (2018 BEFF)', 'South Upi', MDS, 2018, 3_385_952, None, 'completed'),
    (34661, 'mbhte', None, 'Building', '3 classrooms, Embing Mama Elementary School (2018 BEFF)', 'South Upi', MDS, 2018, 3_609_541, None, 'completed'),
    (34661, 'mbhte', None, 'Building', '4 classrooms, Don A. Martinez Elementary School (2018 BEFF)', 'Datu Odin Sinsuat', MDN, 2018, 4_550_702, None, 'completed'),
    (35611, 'mafar', None, 'Building', 'Rice processing building for the Datu Paglas Farmers Irrigators cooperative', 'Brgy. Damalusay, Datu Paglas', MDS, 2020, 8_000_000, None, 'completed'),
    *[(36343, 'moh', None, 'Building', f'{b} barangay health station', f'Brgy. {b}, {t}', a, 2022, 2_500_000, None, 'completed')
      for b, t, a in [('Making', 'Parang', MDN), ('Campo Islam', 'Parang', MDN), ('Magsaysay', 'Parang', MDN), ('Central Labas', 'Midsayap cluster', SGA), ('Binasing', 'Pigcawayan cluster', SGA), ('Langogan', 'Carmen cluster', SGA)]],
    ((80363, 39697), 'milg', 'BLESS', 'Building', 'Upi public market', 'Upi', MDN, 2025, 25_000_000, None, 'completed'),
    (39697, 'milg', None, 'Building', 'Two-storey legislative building of Kabuntalan (first half, ₱7,595,000, released)', 'Kabuntalan', MDN, None, None, None, 'ongoing'),
    *[(40611, 'moh', None, 'Building', f'{b} barangay health station', f'Brgy. {b}, {t}', MDS, 2023, 2_500_000, None, 'completed')
      for b, t in [('Manindolo', 'Datu Paglas'), ('Muti', 'Guindulungan'), ('Kakal', 'Ampatuan'), ('Kapinpilan', 'Ampatuan')]],
    (42275, 'moh', 'TBKP', 'Building', 'Barorao barangay health station', 'Brgy. Barorao, Balabagan', LDS, 2023, 2_500_000, None, 'completed'),
    (42275, 'moh', 'TBKP', 'Building', 'Salamen barangay health station', 'Brgy. Salamen, Kapatagan', LDS, 2023, 2_500_000, None, 'completed'),
    (43443, 'milg', 'READi', 'Building', 'Sulu provincial emergency operation center', 'Patikul', SULU, None, None, None, 'ongoing'),
    (43527, 'milg', 'SLMG', 'Building', '14 two-storey barangay halls at ₱5 million each: Anak Jati, Bualu Lahi, Bulabug, Ipil, Kulasi, Laba, Lantung, Laud Kulasi, Lower Tambaking, Lunggang, Patao, Ratag Limbun, Tubig Samin, Upper Tambaking', 'Maimbung', SULU, None, 70_000_000, 14, 'planned'),
    (43619, 'mssd', None, 'Building', '“Kanlungan” action center for women and children (renovated)', 'Datu Odin Sinsuat', MDN, 2023, None, None, 'completed'),
    (44870, 'milg', None, 'Building', 'Fire station (BAA 2022)', 'Pagalungan', MDS, 2022, 7_000_000, None, 'ongoing'),
    (44870, 'milg', 'SLMG', 'Building', 'Four two-storey barangay halls', 'Pagalungan', MDS, None, None, 4, 'ongoing'),
    (44894, 'moh', None, 'Building', 'SGA field health office', '', SGA, None, None, None, 'ongoing'),
    *[(44894, 'moh', 'TBKP', 'Building', f'{b} barangay health station', f'Brgy. {b}, Pikit cluster', SGA, 2021, None, None, 'completed') for b in ('Batulawan', 'Balungis', 'Fort Pikit')],
    (48696, 'mhsd', None, 'Housing', 'Permanent housing units for families of martyrs', 'Brgy. Buricain, Pigcawayan cluster', SGA, 2023, None, None, 'completed'),
    (48696, 'mhsd', None, 'Housing', 'Permanent housing units for calamity victims', 'Brgy. Balobo, Lamitan City', BAS, 2023, None, None, 'completed'),
    (49983, 'mhsd', None, 'Building', 'Multi-purpose youth training center, Sulu State College (MP Lorena’s TDIF)', 'Jolo', SULU, 2023, 7_500_000, None, 'completed'),
    ((51233, 31681), 'milg', None, 'Port', 'Simunul seaport passenger terminal and tourism center, mat-weaving design (estimated cost)', 'Simunul', TT, None, 50_000_000, None, 'ongoing'),
    (52941, 'mbhte', None, 'Building', 'Two-storey 10-classroom building, Upi Agricultural School', 'Upi', MDN, 2023, 18_200_000, None, 'completed'),
    (55033, 'mbhte', None, 'Building', 'Two-storey school building, Kibayao High School', 'Brgy. Kibayao, Carmen cluster', SGA, 2023, 20_000_000, None, 'completed'),
    (55955, 'milg', None, 'Building', 'Municipal hall of Mapun (first half released)', 'Mapun', TT, None, 30_000_000, None, 'planned'),
    (56172, 'mhsd', None, 'Housing', '50 housing units at ₱620,000 each', 'Brgy. Tubig Dakulah, Indanan', SULU, 2023, None, 50, 'completed'),
    (56172, 'mhsd', None, 'Housing', '50 housing units at ₱620,000 each', 'Brgy. Langpas, Indanan', SULU, 2023, None, 50, 'completed'),
    (58094, 'mhsd', None, 'Housing', '50 housing units with a level II solar water system, for former combatants', 'Brgy. Laguitan, Datu Blah Sinsuat', MDN, 2024, None, 50, 'completed'),
    (58094, 'mhsd', None, 'Housing', '50 housing units for former combatants', 'Brgy. Banubo, Sultan Kudarat', MDN, 2024, None, 50, 'completed'),
    (58147, 'mbhte', None, 'Building', 'Two-storey schools division office building', 'Bongao', TT, 2024, 38_000_000, None, 'completed'),
    (59083, 'mtit', None, 'Building', 'Pasalubong center at Jolo port', 'Jolo', SULU, 2024, None, None, 'completed'),
    (59094, 'mipa', None, 'Building', 'Multipurpose hall for indigenous peoples (2021 SDF)', 'Brgy. Talisawa, Datu Abdullah Sangki', MDS, 2021, 7_200_000, None, 'completed'),
    (59358, 'ocm', 'KAPYANAN', 'Housing', '225 core shelters at ₱600,000 each, built with MPW Basilan DEO', 'Brgy. Sironggon, Muhammad Ajul', BAS, None, 135_000_000, 225, 'ongoing'),
    (60415, 'mhsd', None, 'Housing', '50 housing units, archway and level III solar water system, “Darussalam Village” (2022 SDF)', 'Brgy. Daguan, Kapatagan', LDS, 2022, 43_717_800, 50, 'planned'),
    ((89426, 60941), 'mhsd', None, 'Housing', '50 housing units for ulama families, “Darussalam Village” (2022 SDF)', 'Brgy. Bayanga, Matanog', MDN, 2022, 43_700_000, 50, 'completed'),
    (60941, 'mhsd', None, 'Housing', '50 resettlement housing units, Sitio Malingao', 'Brgy. Nituan, Parang', MDN, None, None, 50, 'ongoing'),
    (60772, 'mhsd', None, 'Housing', '50 housing units with solar power (2020 SDF)', 'Simsiman, Pigcawayan cluster', SGA, 2020, 27_800_000, 50, 'completed'),
    (61114, 'mbhte', None, 'Building', 'Three one-storey madrasah buildings: Madrasah Mentok (Damatulan), Mahad Darul Ahlil Ijtima and Madrasatol Hissatol Jareed (Pedtad) (MP Silongan’s TDIF)', 'Damatulan and Pedtad', SGA, 2024, 6_500_000, None, 'completed'),
    (62736, 'ocm', 'KAPYANAN', 'Housing', '159 houses: Colonia 104, Sengal 15, Ubit 40', 'Lamitan City', BAS, 2024, 95_000_000, 159, 'completed'),
    (63167, 'mhsd', None, 'Housing', '50 resettlement housing units', 'Lumbayanague', LDS, None, None, 50, 'ongoing'),
    (63220, 'mhsd', None, 'Housing', '50 houses for former MILF combatants and widows, Sitio Marang-Marang', 'Brgy. Tuburan Proper, Muhammad Ajul', BAS, 2024, None, 50, 'completed'),
    (63281, 'mhsd', None, 'Housing', '50 housing units', 'Pitogo, Kalingalan Caluang', SULU, 2024, None, 50, 'completed'),
    (63281, 'mhsd', None, 'Housing', '50 housing units', 'Tangkuan, Omar', SULU, 2024, None, 50, 'completed'),
    (65150, 'milg', None, 'Building', '12 two-storey village halls: Kuden and Poblacion (Talitay), Kiga and Kibleg (Upi), Poblacion 2, Limbayan and Polloc (Parang), Poblacion, Gambar and Dadtumeg (Kabuntalan), Namuken (Sultan Mastura), Kidama (Matanog)', '', MDN, None, None, 12, 'planned'),
    (65177, 'milg', 'LGFDP', 'Building', '20 barangay halls across the province (first tranche ₱53,361,000, GAAB 2023)', '', LDS, 2023, None, 20, 'planned'),
    (68058, 'mhsd', None, 'Housing', '50 resettlement housing units', 'Brgy. Pedtad, Old Kaabakan', SGA, None, None, 50, 'ongoing'),
    (68058, 'mhsd', None, 'Housing', '50 resettlement housing units', 'Brgy. Batulawan, Malidegao', SGA, None, None, 50, 'ongoing'),
    (68403, 'milg', None, 'Building', 'Indanan public market', 'Indanan', SULU, 2024, None, None, 'completed'),
    (68403, 'milg', None, 'Building', 'Panglima Estino public market', 'Panglima Estino', SULU, 2024, None, None, 'completed'),
    (68403, 'milg', None, 'Building', 'Takut-Takut village hall', 'Jolo', SULU, 2024, None, None, 'completed'),
    (68403, 'milg', None, 'Building', 'Chinese Pier village hall', 'Jolo', SULU, 2024, None, None, 'completed'),
    (72022, 'mhsd', None, 'Building', 'Two-storey human development training center (with MP Gayak)', 'Brgy. Salimbao, Sultan Kudarat', MDN, 2024, 15_500_000, None, 'completed'),
    (72469, 'mipa', None, 'Building', 'Teduray tribal hall (2021 SDF)', 'Brgy. Pura, Datu Blah Sinsuat', MDN, 2021, 5_000_000, None, 'completed'),
    (72469, 'mipa', None, 'Building', 'Teduray tribal hall (2021 SDF)', 'Brgy. Bugabungan, Upi', MDN, 2021, 5_000_000, None, 'completed'),
    (74344, 'bcpch', None, 'Building', 'Cultural training center and hall (contractor South Ironrock Corporation)', 'Brgy. Bagua I, Cotabato City', CC, None, 32_000_000, None, 'ongoing'),
    (74404, 'mssd', None, 'Building', 'Child development (day-care) center', 'Brgy. Macasandag, Parang', MDN, 2024, None, None, 'completed'),
    (77634, 'mhsd', None, 'Building', 'Multi-purpose human development training center (with MP Parcasio)', 'Brgy. Mana, Malita, Davao Occidental', None, 2025, None, None, 'completed'),
    *[(79861, 'milg', None, 'Building', f'{b} barangay hall', f'Brgy. {b}, {t}', MDS, None, None, None, 'ongoing')
      for b, t in [('Kanguan', 'Datu Piang'), ('Montay', 'Datu Piang'), ('Kitango', 'Datu Saudi Ampatuan'), ('Campo Islam', 'Paglat')]],
    (80018, 'ocm', 'KAPYANAN', 'Housing', '50 housing units', 'Brgy. Masulot, Sultan sa Barongis', MDS, 2025, None, 50, 'completed'),
    (80180, 'mhsd', None, 'Housing', '50 housing units', 'Brgy. Salbu, Datu Saudi Ampatuan', MDS, 2025, None, 50, 'completed'),
    (80191, 'ocm', 'KAPYANAN', 'Housing', '69 houses: Ubit 10, Sengal 7, Lumuton 20, Lo-ok 4, Boheyakan 8, Bulingan 20', 'Lamitan City', BAS, 2025, None, 69, 'completed'),
    (81580, 'mhsd', 'SALAM Homes', 'Housing', 'SALAM Homes for government employees, Pag-IBIG-financed: 192 built, 30 awarded', 'Brgy. Semba, Datu Odin Sinsuat', MDN, 2025, None, 192, 'completed'),
    (82524, 'mhsd', None, 'Housing', '50 “costless” resettlement houses (GAAB 2021)', 'Brgy. Poblacion 9, Cotabato City', CC, 2021, 25_150_000, 50, 'completed'),
    (83212, 'milg', 'TUGON', 'Housing', '38 houses for former members of local threat groups', 'Brgy. Tumahubong, Sumisip', BAS, 2025, None, 38, 'completed'),
    (83307, 'milg', None, 'Building', 'Kapinpilan barangay hall', 'Brgy. Kapinpilan, Kadayangan', SGA, 2025, None, None, 'completed'),
    (83307, 'milg', None, 'Building', 'Tugal barangay hall', 'Brgy. Tugal, Kadayangan', SGA, 2025, None, None, 'completed'),
    (84092, 'ocm', 'KAPYANAN', 'Housing', '100 solar-powered core housing units, Sitio Butuasan', 'Brgy. Dahican, Mati City, Davao Oriental', None, 2025, None, 100, 'completed'),
    (84260, 'ocm', 'KAPYANAN', 'Housing', 'Madinatul Badjao Complex: 150 houses with mosque, school, health station, road and footbridge (with MHSD and MPW)', 'Brgy. Doh-Tong, Simunul', TT, 2025, None, 150, 'completed'),
    (84527, 'ocm', 'KAPYANAN', 'Housing', '50 housing units at ₱680,000 each', 'Brgy. Kalian, Mangudadatu', MDS, 2025, None, 50, 'completed'),
    ((84640, 44079), 'milg', None, 'Building', '9 two-storey barangay halls at ₱5 million each: Panglayahan, Kabbon Takas, Buhanginan, Bakung, Maligay, Latih, Bungkaung, Tugas, Pansul', 'Patikul', SULU, None, None, 9, 'ongoing'),
    (85501, 'ocm', 'KAPYANAN', 'Housing', '92 houses: Malo-ong Canal 10, Ubit (Tinog 32, Panansangan 10), Kulaybato 40', 'Lamitan City', BAS, 2025, None, 92, 'completed'),
    (86138, 'ocm', 'KAPYANAN', 'Housing', '50 core shelters with solar light and water', 'Brgy. Tubig Dakulah, Indanan', SULU, 2025, None, 50, 'completed'),
    (88594, 'ocm', 'KAPYANAN', 'Housing', '100 core shelters with solar light and water', 'Brgy. Tamontaka Mother, Cotabato City', CC, 2025, None, 100, 'completed'),
    (88898, 'mhsd', None, 'Housing', '50 resettlement housing units', 'Brgy. Semmut, Akbar', BAS, 2025, None, 50, 'completed'),
    (88898, 'mhsd', None, 'Housing', '50 resettlement housing units', 'Brgy. Bulanza, Lantawan', BAS, 2025, None, 50, 'completed'),
    (88898, 'mhsd', None, 'Building', 'One-storey youth training and management center (MP Alauddin’s TDIF)', 'Brgy. Pipil, Ungkaya Pukan', BAS, 2025, None, None, 'completed'),
    (89455, 'mhsd', None, 'Housing', '100 housing units for former combatants, Camp Abubakar As-Siddique (SDF; first of 600 in six camps)', 'Brgy. Togaig, Barira', MDN, None, None, 100, 'ongoing'),
    (91037, 'ocm', 'KAPYANAN', 'Housing', '150 housing units, 100 turned over', 'Brgy. Bagua I, Cotabato City', CC, None, None, 150, 'ongoing'),
    (91661, 'mbhte', None, 'Building', 'One-storey two-classroom building, Mompong Elementary School', 'Brgy. Mompong, Datu Odin Sinsuat', MDN, 2026, 5_686_460, None, 'completed'),
    (91661, 'mbhte', None, 'Building', 'One-storey two-classroom building, Sitio Linab', 'Brgy. Bugawas, Datu Odin Sinsuat', MDN, 2026, 5_686_460, None, 'completed'),
    (91928, 'ocm', 'KAPYANAN', 'Housing', '60 housing units, about ₱710,000 each', 'Brgy. Kabungkol, Talipao', SULU, 2026, None, 60, 'completed'),
    (91934, 'ocm', 'MRP', 'Housing', 'Lilang Ka Village: 50 permanent houses for Marawi IDPs with hall, covered court, roads, street lights and a level III water system', 'Kapai', LDS, 2026, None, 50, 'completed'),
    (92009, 'motc', None, 'Port', 'Bongao port passenger terminal renovation (GAAB 2023)', 'Bongao', TT, 2023, 20_000_000, None, 'completed'),
    (92009, 'motc', None, 'Port', 'Bongao port expansion', 'Bongao', TT, None, None, None, 'ongoing'),
    (93711, 'menre', None, 'Building', 'Two-storey PENREO Basilan office, Basilan Government Center', 'Lamitan City', BAS, 2026, None, None, 'completed'),
    (95089, 'mhsd', None, 'Building', 'One-storey multipurpose training center (MP Sema’s TDIF and supplemental fund)', 'Brgy. Dalumangcob, Sultan Kudarat', MDN, None, None, None, 'ongoing'),
    (95089, 'mhsd', None, 'Water', 'Level II solar-powered water system (MP Sema’s TDIF and supplemental fund)', 'Brgy. Dalumangcob, Sultan Kudarat', MDN, None, None, None, 'ongoing'),
    (95198, 'mhsd', None, 'Building', 'Youth training center, Santanina sports complex (MP Lorena’s 2024 TDIF)', 'Brgy. San Raymundo, Jolo', SULU, 2024, None, None, 'completed'),
    (95198, 'mhsd', None, 'Building', 'Youth training center (MP Lorena’s 2024 TDIF)', 'Brgy. Kahawa, Talipao', SULU, 2024, None, None, 'completed'),
    (95237, 'mhsd', None, 'Housing', 'Two school housing units and a covered court, Timanan Central Elementary School (with MP Mendoza)', 'Brgy. Timanan, South Upi', MDS, None, None, 2, 'ongoing'),
    (95237, 'mhsd', None, 'Housing', 'Two school housing units, Upi Agricultural School (with MP Mendoza)', 'Upi', MDN, None, None, 2, 'ongoing'),
    (95286, 'mhsd', None, 'Housing', '50-unit housing resettlement project (2025 supplemental fund)', 'Brgy. Lambayong, Indanan', SULU, 2025, 42_075_000, 50, 'ongoing'),
    (95286, 'mhsd', None, 'Water', 'Level II solar-powered water supply system (2025 supplemental fund)', 'Brgy. Lambayong, Indanan', SULU, 2025, 9_000_000, None, 'ongoing'),
    (95295, 'ocm', 'KAPYANAN', 'Housing', '50 core shelters, Brgy. Malanta (the story gives both Pandami and Indanan)', 'Pandami', SULU, 2026, None, 50, 'completed'),
    (95927, 'ocm', 'KAPYANAN', 'Housing', '60 solar-powered core shelters across six villages', 'Lamitan City', BAS, 2026, None, 60, 'completed'),
    (96318, 'ocm', 'KAPYANAN', 'Housing', '50 disaster-resilient houses with solar light and water', 'Brgy. Katil, Datu Paglas', MDS, 2026, None, 50, 'completed'),
    (96606, 'ocm', 'KAPYANAN', 'Housing', '50 core houses with solar light and water', 'Brgy. Pedtad, Old Kaabakan', SGA, 2026, None, 50, 'completed'),
    (96606, 'ocm', 'KAPYANAN', 'Housing', '50 core houses with solar light and water', 'Brgy. Buluan, Old Kaabakan', SGA, 2026, None, 50, 'completed'),
    (98950, 'mhsd', None, 'Housing', '50 resettlement housing units for former combatants and vulnerable families', 'Sultan Kudarat', MDN, 2026, 38_860_000, 50, 'completed'),
    (100773, 'motc', None, 'Port', 'Two-storey passenger terminal, Jolo Port (SDF; Bangsamoro Ports Management Authority)', 'Jolo', SULU, 2026, 63_000_000, None, 'completed'),
    (100773, 'motc', None, 'Port', 'Operational-area perimeter fence with gates, Jolo Port', 'Jolo', SULU, 2026, 18_000_000, None, 'completed'),
    (100773, 'motc', None, 'Lighting', 'Solar street lights (70 posts), Jolo Port', 'Jolo', SULU, 2026, 3_960_000, None, 'completed'),
    (102991, 'mhsd', None, 'Building', 'Multipurpose covered court (MP Omar Yasser Sema’s TDIF)', 'Brgy. Tamontaka Mother, Cotabato City', CC, 2026, None, None, 'completed'),
    (103102, 'mhsd', None, 'Housing', '50-unit resettlement housing with level II solar water system (2025 supplemental fund; contract amount)', 'Brgy. Pamalian, Tugunan', SGA, 2025, 45_080_000, 50, 'ongoing'),
    (25518, 'milg', None, 'Building', 'Public market', 'Brgy. Manarapan, Carmen cluster', SGA, None, None, None, 'ongoing'),
    (31681, 'milg', None, 'Building', 'Multipurpose center of Bongao', 'Bongao', TT, None, None, None, 'ongoing'),
    (31681, 'milg', None, 'Building', 'Two-storey municipal hall of South Ubian', 'South Ubian', TT, None, None, None, 'ongoing'),
    (31681, 'milg', None, 'Building', 'Two-storey municipal hall of Tandubas', 'Tandubas', TT, None, None, None, 'ongoing'),
    (31681, 'milg', None, 'Building', 'Two-storey municipal hall of Sapa-Sapa', 'Sapa-Sapa', TT, None, None, None, 'ongoing'),
    (36346, 'milg', 'SLMG', 'Building', '8 barangay halls: Bungabong, Dagurongan, Macabiso, Boliok, Solon, Tambo, Tapayan, Tuka', 'Sultan Mastura', MDN, None, None, 8, 'planned'),
    (38809, 'mhsd', None, 'Housing', '50 housing units for families of martyrs', 'Brgy. Nabalawag, Midsayap cluster', SGA, None, None, 50, 'ongoing'),
    (38809, 'mhsd', None, 'Housing', '50 housing units for families of martyrs', 'Brgy. Kapinpilan, Midsayap cluster', SGA, None, None, 50, 'ongoing'),
    (43287, 'milg', 'SLMG', 'Building', 'Six two-storey barangay halls at ₱3.5 million each: Nituan, Magsaysay, Orandan, BM Biruar, Litayen, Making', 'Parang', MDN, None, None, 6, 'ongoing'),
    (43287, 'milg', 'SLMG', 'Building', 'Four two-storey barangay halls at ₱3.5 million each: Bualan, Lipa, Liong, Panggao', 'Barira', MDN, None, None, 4, 'ongoing'),
    (46971, 'milg', None, 'Building', 'Two-storey barangay hall of Salipongan', 'Brgy. Salipongan, Balindong', LDS, 2023, None, None, 'completed'),
    *[(51212, 'milg', None, 'Building', f'Two-storey barangay hall of {b}', f'Brgy. {b}, Old Kaabakan', SGA, 2023, None, None, 'completed') for b in ('Pedtad', 'Buluan', 'Sanggadong')],
    (53036, 'ocm', 'KAPYANAN', 'Housing', '50 core shelters with solar power and water', 'Brgy. Kibayao, Carmen cluster', SGA, None, None, 50, 'ongoing'),
    (53036, 'ocm', 'KAPYANAN', 'Housing', '50 core shelters with solar power and water', 'Brgy. Manarapan, Carmen cluster', SGA, None, None, 50, 'ongoing'),
    *[(55227, 'ocm', 'KAPYANAN', 'Housing', '50 solar-powered houses at ₱521,729.03 each', p, MDN, 2023, None, 50, 'completed') for p in ('Brgy. Tuka, Sultan Mastura', 'Brgy. Raguisi, Sultan Kudarat', 'Brgy. Maputi, Parang')],
    (55518, 'milg', None, 'Building', '15 two-storey barangay halls across the province', '', TT, None, 83_000_000, 15, 'planned'),
    (55935, 'milg', None, 'Building', 'Two-storey barangay hall of Bagua 1', 'Brgy. Bagua 1, Cotabato City', CC, 2023, 3_500_000, None, 'completed'),
    *[(55979, 'ocm', 'KAPYANAN', 'Housing', '50 core shelters with solar light and water', p, a, 2023, None, 50, 'completed') for p, a in [('Brgy. Margues, Datu Odin Sinsuat', MDN), ('Brgy. Niketan, Sultan Kudarat', MDN), ('Brgy. Dapiawan, Datu Saudi Ampatuan', MDS)]],
    (56262, 'milg', None, 'Building', 'Two-storey barangay hall of Damatulan', 'Brgy. Damatulan, Midsayap cluster', SGA, 2023, None, None, 'completed'),
    (56262, 'milg', None, 'Building', 'Community activity center', 'Brgy. Olandang, Midsayap cluster', SGA, 2023, None, None, 'completed'),
    (56262, 'milg', None, 'Water', 'Level 2 water system', 'Brgy. Mudseng, Midsayap cluster', SGA, 2023, 3_000_000, None, 'completed'),
    (100187, 'milg', None, 'Building', 'Two-storey municipal hall of Kapalawan', 'Brgy. Manarapan, Kapalawan', SGA, None, None, None, 'ongoing'),
    (100187, 'milg', None, 'Road', '500-metre concrete access road to the Kapalawan municipal center', 'Kapalawan', SGA, None, None, None, 'ongoing'),
    (100187, 'milg', None, 'Building', 'Two-storey municipal hall of Malidegao', 'Malidegao', SGA, None, None, None, 'ongoing'),
]
ids = sorted({i for n in NEWS for i in (n[0] if isinstance(n[0], tuple) else (n[0],))})
posts = {}
for k in range(0, len(ids), 100):
    chunk = ids[k:k + 100]
    q = urllib.parse.urlencode({'include': ','.join(map(str, chunk)), 'per_page': 100, '_fields': 'id,date,link,title'})
    for p in json.loads(get(f'{BIO_API}?{q}', f'bio/posts-{k}.json')):
        posts[p['id']] = p
missing = set(ids) - set(posts)
assert not missing, f'news posts not found: {missing}'
clean_link = lambda u: u.split('?')[0]
for j, (pid, office, prog, kind, title, where, area, year, cost, units, status) in enumerate(NEWS, 1):
    pids = pid if isinstance(pid, tuple) else (pid,)
    a, town = place(where, area) if where else (area, None)
    refs = '; '.join(f"“{re.sub('<[^>]+>', '', posts[p]['title']['rendered'])}” ({posts[p]['date'][:10]}, post {p})" for p in pids)
    row(id=f'bio-{j}', office=office, program=prog, title=title, kind=kind, area=a, town=town or where or None, year=year, cost=cost, units=units,
        status=status, source=src, sourceRef=refs, href=clean_link(posts[pids[0]]['link']))

# Program totals the news and MILG reports give: (source, office, program, year, description, cost, units, ref, href)
src_milg = source('milg-ar', 'MILG annual accomplishment reports (milgbarmm.com › Reports & Resources › Accomplishments)', 'https://www.milgbarmm.com/')
NEWS_PROGRAMS = [
    (21530, 'mssd', 'BAHAY', 2021, '1,500 shelter units targeted in 2021: 400 in Tawi-Tawi (₱200 million), 500 for Marawi siege-affected families (₱250 million), 600 elsewhere', None, 1500),
    (22295, 'ocm', 'KAPYANAN', 2021, '350 core shelters in five Maguindanao towns', None, 350),
    (23234, 'mbhte', None, 2021, '22 two-storey 10-classroom school buildings (SDF 2020 and GAAB 2021), about ₱472 million; 17 under SDF 2020 worth ₱375,143,953.26', None, 22),
    (24208, 'milg', None, 2021, 'Near completion: 11 municipal buildings, 64 barangay halls, 4 police stations; in procurement: 6 municipal halls, 56 barangay halls, 5 police stations; 250 barangay halls to be built or started in 2021', None, None),
    (42275, 'moh', 'TBKP', 2023, '100 barangay health stations to be built across the region in 2023', None, 100),
    (53032, 'mhsd', None, 2023, 'As of August 2023: 2,593 housing units approved — 257 completed, 2,136 under construction, 200 not yet started; target of 1,000 turned over by end-2023', None, 2593),
    (70121, 'mhsd', None, 2024, 'As of 30 June 2024: 1,107 housing units built (Basilan 300, MDN 257, Sulu 200, SGA 200, Tawi-Tawi 100, MDS 50); 2,561 under construction; 725 yet to start; 50 in procurement', None, 1107),
    (87793, 'mhsd', None, 2025, 'As of 15 September 2025: 1,707 housing units completed (Basilan 400, MDN 307, SGA 300, Tawi-Tawi 200, LDS 150, MDS 100) and 250 in Sulu; 2,586 under construction', None, 1707),
    (89455, 'mhsd', None, 2025, '600 resettlement housing units for former combatants in six MILF camps (Abubakar, Bad’r, Omar, Rajamuda, Bushra, Bilal), SDF', 400_000_000, 600),
]
extra = sorted({n[0] for n in NEWS_PROGRAMS} - set(posts))
if extra:
    q = urllib.parse.urlencode({'include': ','.join(map(str, extra)), 'per_page': 100, '_fields': 'id,date,link,title'})
    for p in json.loads(get(f'{BIO_API}?{q}', 'bio/posts-programs.json')):
        posts[p['id']] = p
for pid, office, prog, year, desc, cost, units in NEWS_PROGRAMS:
    p = posts[pid]
    programs.append({'office': office, 'program': prog, 'year': year, 'description': desc, 'cost': cost, 'units': units, 'source': 'bio',
                     'sourceRef': f"“{re.sub('<[^>]+>', '', p['title']['rendered'])}” ({p['date'][:10]}, post {pid})", 'href': clean_link(p['link'])})
programs.append({'office': 'milg', 'program': None, 'year': 2025,
                 'description': 'Turned over in 2025: 10 barangay halls, a public market, a municipal hall and a training center; Project TUGON turned over 88 housing units in Sumisip, Basilan and Mudseng, SGA',
                 'cost': None, 'units': None, 'source': src_milg, 'sourceRef': 'FY 2025 MILG Accomplishment Report, message and Local Government Facilities Development pages',
                 'href': 'https://milg-intranet.s3.ap-south-1.amazonaws.com/website/resources/FY%202025%20MILG%20Accomplishment%20Rreport_HQ0Fcv_3p1dzi.pdf'})

# ---- a news row and the MHSD map row for the same houses: same town, same units ----
mapped = [r for r in rows if r['source'] == 'mhsd-map' and r['units']]
for r in rows:
    if r['source'] == 'bio' and r['office'] in ('mhsd', 'ocm') and r['units'] and r['town']:
        same = [m['id'] for m in mapped if m['town'] == r['town'] and m['units'] == r['units'] and (m['program'] == 'KAPYANAN') == (r['program'] == 'KAPYANAN')]
        if len(same) == 1:
            r['sameAs'] = same[0]

# ---- checks, then write ----
used = {r['office'] for r in rows} | {p['office'] for p in programs}
offices = [{'slug': s, 'name': n, 'short': a} for s, n, a in OFFICES if s in used]
for r in rows + programs:
    assert r['office'] in used and r['source'] in sources, r
for r in rows:
    assert r['kind'] in KINDS and r['status'] in STATUSES and r['area'] in AREAS, r
    assert r['cost'] is None or r['cost'] > 0, r
assert len({r['id'] for r in rows}) == len(rows)
out = {
    'name': 'Infrastructure of Bangsamoro offices other than the Ministry of Public Works',
    'generatedAt': date.today().isoformat(),
    'note': ('One row a project as one source gives it; never estimated. mhsd-map: MHSD’s own project map (units, fund, status, contractor, point; no costs). '
             'philgeps: one row a civil-works bid notice (a rebid is its own row); cost is the approved budget for the contract; status not known. '
             'baa: a budget-Act provision naming a facility at a place; cost is the amount appropriated. bio: a news story of a turnover, groundbreaking or '
             'agreement, cost and units as the story gives them. year is the fund year where given, else the year completed (news) or posted (PhilGEPS). '
             'Rows from different sources may be the same project: sameAs links a news row to the MHSD map row for the same town and units. '
             'programs holds totals and lump appropriations that name no single project.'),
    'sources': list(sources.values()),
    'offices': offices,
    'projects': rows,
    'programs': programs,
}
(ROOT / 'public-works' / 'offices.json').write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n')
print(f'{len(rows)} projects, {len(programs)} program rows')
print('by source:', dict(Counter(r['source'] for r in rows)))
print('by office:', dict(Counter(r['office'] for r in rows).most_common()))
print('by program:', dict(Counter(r['program'] for r in rows if r['program'])))
print('no area:', sum(1 for r in rows if not r['area']), '· no town:', sum(1 for r in rows if not r['town']), '· sameAs:', sum(1 for r in rows if r.get('sameAs')))
