"""The Ministry of Public Works' own projects, from its tracker, E-BARMM.

E-BARMM (e-barmm.com, the Expanded Bangsamoro Advanced Road Mapping and
Management System) is where the ministry's district offices file every
project: its title, place, fund source and year, cost, contractor and status,
and for about half of them the road's line or the structure's point, drawn on
a map. Its public portal reads from an open API (/api/v1/public), which this
reads: every project, and every mapped feature by kind. The 100-metre
"geofences" the portal draws round each feature are left out; they are made
from the features.

Three things are added:

  · the town, from the project's own location field ("Datu Odin Sinsuat,
    Maguindanao"), or else from its title's last part, or else where its
    first mapped point falls inside the PSGC town outlines;
  · the line of the General Appropriations Act that funded it, for the
    RegularInfra projects of FY 2020 on: the Act's project in the same year
    with the same distinctive words, and the same amount or one a bid could
    have brought down. Each Act line goes to one project at most;
  · the shapes, in UTM 51N metres (the frame of the region map's tiles),
    thinned to within 3 m.

Writes datasets/public-works/mpw.json (the projects) and mpw-shapes.json (the
lines and points, by project). Standard library only:

    python3 -I datasets/public-works/scripts/build_mpw.py [--refresh]
"""
import glob
import json
import math
import re
import sys
import time
import unicodedata
import urllib.request
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CACHE = Path.home() / '.cache' / 'betterbarmm' / 'ebarmm'
API = 'https://e-barmm.com/api/v1/public'
UA = {'User-Agent': 'Mozilla/5.0 (compatible; research script)'}
REFRESH = '--refresh' in sys.argv
KINDS = ['road', 'bridge', 'foot_bridge', 'drainage', 'port', 'water_system', 'slope_shore_protection', 'other']
BBOX = '116,4,127,10'
OUTLINES = 'https://raw.githubusercontent.com/faeldon/philippines-json-maps/master/latest/geojson/provdists/lowres/municities-provdist-{code}.0.001.json'
PROVINCES = {'1900700000': 'basilan', '1903600000': 'lanao-del-sur', '1908700000': 'maguindanao-del-norte', '1908800000': 'maguindanao-del-sur', '1907000000': 'tawi-tawi', '1999900000': 'special-geographic-area'}


def get(url, name):
    path = CACHE / name
    path.parent.mkdir(parents=True, exist_ok=True)
    if REFRESH or not path.exists():
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=300) as r:
            path.write_bytes(r.read())
        time.sleep(0.3)
    return json.loads(path.read_text())


# ---- the projects: paged in a fixed order (the default order shifts between pages) ----
def projects():
    path = CACHE / 'projects.json'
    if not REFRESH and path.exists():
        return json.loads(path.read_text())
    seen, off = {}, 0
    while True:
        d = get(f'{API}/projects?limit=500&offset={off}&sort_by=created_at&sort_order=asc', f'page-{off}.json')
        for p in d['items']:
            seen[p['project_id']] = p
        off += 500
        if off >= d['total']:
            break
    if len(seen) != d['total']:
        sys.exit(f'paging lost projects: {len(seen)} of {d["total"]}')
    path.write_text(json.dumps(list(seen.values())))
    return list(seen.values())


# ---- UTM zone 51N, WGS84 (Snyder, Map Projections, 1987, pp. 61-64) ----
A, F, K0, LON0 = 6378137.0, 1 / 298.257223563, 0.9996, math.radians(123)
E2 = F * (2 - F)
EP2 = E2 / (1 - E2)


def utm(lon, lat):
    p, l = math.radians(lat), math.radians(lon)
    n = A / math.sqrt(1 - E2 * math.sin(p) ** 2)
    t = math.tan(p) ** 2
    c = EP2 * math.cos(p) ** 2
    a = math.cos(p) * (l - LON0)
    m = A * ((1 - E2 / 4 - 3 * E2**2 / 64 - 5 * E2**3 / 256) * p - (3 * E2 / 8 + 3 * E2**2 / 32 + 45 * E2**3 / 1024) * math.sin(2 * p) + (15 * E2**2 / 256 + 45 * E2**3 / 1024) * math.sin(4 * p) - (35 * E2**3 / 3072) * math.sin(6 * p))
    x = K0 * n * (a + (1 - t + c) * a**3 / 6 + (5 - 18 * t + t * t + 72 * c - 58 * EP2) * a**5 / 120) + 500000
    y = K0 * (m + n * math.tan(p) * (a * a / 2 + (5 - t + 9 * c + 4 * c * c) * a**4 / 24 + (61 - 58 * t + t * t + 600 * c - 330 * EP2) * a**6 / 720))
    return x, y


# Checked against pyproj (EPSG:32651) to the centimetre, Tawi-Tawi included.
assert [round(v, 2) for v in utm(119.95, 5.03)] == [161751.28, 556770.37]


def thin(pts, tol=3.0):
    """Douglas-Peucker, in metres."""
    if len(pts) < 3:
        return pts
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        i, j = stack.pop()
        (x0, y0), (x1, y1) = pts[i], pts[j]
        dx, dy = x1 - x0, y1 - y0
        L = math.hypot(dx, dy) or 1e-9
        best, k = 0.0, -1
        for q in range(i + 1, j):
            d = abs(dy * (pts[q][0] - x0) - dx * (pts[q][1] - y0)) / L
            if d > best:
                best, k = d, q
        if best > tol:
            keep[k] = True
            stack += [(i, k), (k, j)]
    return [p for p, k in zip(pts, keep) if k]


# ---- the towns ----
fold = lambda s: unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()


def toks(s):
    return re.findall(r'[a-z0-9]+', fold(s).replace('city of ', ''))


directory = json.loads((ROOT / 'lgu' / 'barmm-lgu.json').read_text())
AREA_NAME = {p['slug']: p['name'] for p in directory['provinces']}
# Each town by its name's letters run together, so "Ditsa-an Ramain" meets "Ditsaan-Ramain"; Marawi as
# "marawi" (the tracker adds "City" or not), but Cotabato City only in full (a bare "Cotabato" is the province).
TOWNS = {}  # squashed name -> [(area, slug, name)]
for p in directory['provinces']:
    for m in p['municipalities']:
        sq = ''.join(toks(m['name']))
        TOWNS.setdefault(sq, []).append((p['slug'], m['slug'], m['name']))
# The tracker's other spellings and former names, to the directory's.
ALIASES = {
    'pagagawan': 'datumontawal', 'dos': 'datuodinsinsuat', 'datusaudi': 'datusaudiampatuan', 'sharifaguak': 'shariffaguak',
    'buadipusobuntong': 'buadiposobuntong', 'datublahsinsuat': 'datublahtsinsuat', 'bumbaran': 'amaimanabilang',
    'turtleisland': 'turtleislands', 'gensalipadakpendatun': 'genskpendatun', 'generalsalipadakpendatun': 'genskpendatun',
    'generalskpendatun': 'genskpendatun', 'gskpendatun': 'genskpendatun', 'hadjimuhammadajul': 'hadjimohammadajul',
    'tagoloan2': 'tagoloanii', 'tagoloan': 'tagoloanii', 'ramain': 'ditsaanramain', 'ditsaan': 'ditsaanramain',
    'sultangumander': 'malabang', 'hjmuhtamad': 'hadjimuhtamad', 'datuhoffer': 'datuhofferampatuan', 'mohammadajul': 'hadjimohammadajul', 'saguiran': 'saguiaran', 'lamitancity': 'lamitan', 'marawicity': 'marawi',
}
SULU = {''.join(toks(n)): n for n in ['Banguingui', 'Tongkil', 'Hadji Panglima Tahil', 'Indanan', 'Jolo', 'Kalingalan Caluang', 'Lugus', 'Luuk', 'Maimbung', 'Old Panamao', 'Omar', 'Pandami', 'Panglima Estino', 'Pangutaran', 'Parang', 'Pata', 'Patikul', 'Siasi', 'Talipao', 'Tapul']}

# The district office's province: where a name is in two provinces (Parang), the office decides.
DEO_AREA = {'Basilan': 'basilan', 'Cotabato City': 'cotabato-city', 'Lanao del Sur District 1': 'lanao-del-sur', 'Lanao del Sur District 2': 'lanao-del-sur', 'Maguindanao Del Norte': 'maguindanao-del-norte', 'Maguindanao Del Sur': 'maguindanao-del-sur', 'Special Geographic Area': 'special-geographic-area', 'Tawi-Tawi': 'tawi-tawi', 'Sulu District 1': None, 'Sulu District 2': None, 'Regional Main Office': None}


def spans(text, names):
    """Every name a text gives, as (start, end, squashed name); a name inside a longer one ("Upi" in "South Upi") left out."""
    t = toks(text)
    found = []
    for n in (4, 3, 2, 1):
        for i in range(len(t) - n + 1):
            sq = ''.join(t[i:i + n])
            sq = ALIASES.get(sq, sq)
            if sq in names and not any(a <= i and i + n <= b for a, b, _ in found):
                found.append((i, i + n, sq))
    return found


def town_in(text, area):
    """The directory town a text gives as the place: the last one it names (the tracker writes the town last,
    after the barangay), in the office's province if the name is in two."""
    for _, _, sq in sorted(spans(text, TOWNS), reverse=True):
        hits = TOWNS[sq]
        pick = next((h for h in hits if h[0] == area), None)
        if not pick and area and area.startswith('maguindanao'):
            pick = next((h for h in hits if h[0].startswith('maguindanao')), None)
        if pick or len(hits) == 1:
            return pick or hits[0]
    return None


def sulu_in(text):
    found = sorted(spans(text, SULU), reverse=True)
    return SULU[found[0][2]] if found else None


polygons = []
for code, area in PROVINCES.items():
    for f in get(OUTLINES.format(code=code), f'outline-{code}.json')['features']:
        name = f['properties']['adm3_en']
        sq = ''.join(toks(name))
        sq = 'cotabatocity' if sq == 'cotabato' else ALIASES.get(sq, sq)
        t = next((h for h in TOWNS.get(sq, []) if h[0] in (area, 'cotabato-city')), None)
        if not t:
            sys.exit(f'outline town not in the directory: {name}')
        g = f['geometry']
        for poly in g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]:
            ring = [utm(*p) for p in poly[0]]
            xs, ys = [p[0] for p in ring], [p[1] for p in ring]
            polygons.append((t, ring, min(xs), max(xs), min(ys), max(ys)))


def inside(x, y, ring):
    c, j = False, len(ring) - 1
    for i in range(len(ring)):
        (xi, yi), (xj, yj) = ring[i], ring[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            c = not c
        j = i
    return c


def locate(x, y):
    return next((t for t, ring, x0, x1, y0, y1 in polygons if x0 <= x <= x1 and y0 <= y <= y1 and inside(x, y, ring)), None)


# ---- the shapes ----
shapes = defaultdict(lambda: {'l': [], 'p': [], 'k': Counter()})
for kind in KINDS:
    for f in get(f'{API}/gis-features?bbox={BBOX}&feature_type={kind}&limit=50000', f'gis-{kind}.json')['features']:
        g, s = f['geometry'], shapes[f['properties']['project_id']]
        if not g:
            continue
        s['k'][kind] += 1
        if g['type'] in ('LineString', 'MultiLineString'):
            for line in [g['coordinates']] if g['type'] == 'LineString' else g['coordinates']:
                pts = thin([utm(*c[:2]) for c in line])
                if len(pts) >= 2:
                    s['l'].append(pts)
        elif g['type'] == 'Point':
            s['p'].append(utm(*g['coordinates'][:2]))
        elif g['type'] in ('Polygon', 'MultiPolygon'):
            for poly in [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']:
                pts = thin([utm(*c[:2]) for c in poly[0]])
                if len(pts) >= 3:
                    s['l'].append(pts + [pts[0]])


def middle(s):
    """A point to pin the project on: the middle of its longest line, or the middle of its points."""
    if s['l']:
        line = max(s['l'], key=lambda l: sum(math.dist(a, b) for a, b in zip(l, l[1:])))
        half, run = sum(math.dist(a, b) for a, b in zip(line, line[1:])) / 2, 0.0
        for a, b in zip(line, line[1:]):
            d = math.dist(a, b)
            if run + d >= half:
                k = (half - run) / (d or 1)
                return a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k
            run += d
        return line[0]
    xs, ys = sorted(p[0] for p in s['p']), sorted(p[1] for p in s['p'])
    return xs[len(xs) // 2], ys[len(ys) // 2]


# ---- the Acts: every infrastructure line, in the order works.ts numbers them ----
words = lambda s: {w for w in re.findall(r'[a-z0-9]+', fold(s)) if len(w) > 2 and not w.isdigit()}
KIND_WORDS = [
    ('road', r'\broad|street|highway|concreting|pavement|asphalt'),
    ('bridge', r'\bbridge\b|box culvert|footbridge'),
    ('water', r'water system|water supply|water tank|level ii|deep well|spring|rainwater'),
    ('flood', r'flood|riverbank|river bank|slope protection|drainage|canal|seawall|sea wall|revetment|shore protection|dike'),
    ('building', r'building|center|centre|hall|school|classroom|madrasah|masjid|mosque|market|gym|clinic|hospital|terminal|office|court'),
    ('port', r'\bport\b|wharf|jetty|causeway|boat landing'),
    ('light', r'solar|street ?light'),
]
kinds_of = lambda s: {k for k, r in KIND_WORDS if re.search(r, fold(s))}

acts = []
for path in sorted(glob.glob(str(ROOT / 'budget' / 'BAA*_FY*_budget.json'))):
    year, i = int(re.search(r'FY(\d{4})', path).group(1)), 0
    for a in json.loads(Path(path).read_text())['agencies']:
        for g in (a.get('infrastructure_projects') or {}).get('by_province', []):
            for p in g['projects']:
                i += 1
                acts.append({'id': f'{year}-{i}', 'year': year, 'name': p['project'], 'amount': p['amount'], 'w': words(p['project']), 'k': kinds_of(p['project'])})
freq = Counter(w for a in acts for w in a['w'])
weight = lambda ws: sum(1 / math.sqrt(freq.get(w, 1)) for w in ws)
acts_by_year = defaultdict(list)
for a in acts:
    acts_by_year[a['year']].append(a)


def candidates(p):
    """Each Act line this project could be, with how sure."""
    y, cost = p['fund_year'], p['project_cost'] or 0
    if not y or y < 2020 or p['fund_source'] not in ('RegularInfra', None, 'SF', 'Supplemental Fund'):
        return []
    pw, pk = words(p['project_title']), kinds_of(p['project_title'])
    out = []
    for a in acts_by_year[y]:
        both = pw & a['w']
        if not both:
            continue
        s = weight(both) / weight(pw | a['w'])
        same = abs(a['amount'] - cost) <= max(1, a['amount'] * 0.005)
        under = a['amount'] * 0.6 <= cost <= a['amount'] * 1.001  # bid down, never up
        kind = not pk or not a['k'] or bool(pk & a['k'])
        if (same and s >= 0.3) or (under and kind and s >= 0.5) or (kind and s >= 0.75):
            out.append((s + (0.5 if same else 0.2 if under else 0), a['id']))
    return out


# ---- everything together ----
raw = projects()
pairs = sorted(((sc, p['project_id'], aid) for p in raw for sc, aid in candidates(p)), reverse=True)
act_of, taken = {}, set()
for sc, pid, aid in pairs:
    if pid in act_of or aid in taken:
        continue
    act_of[pid] = aid
    taken.add(aid)

clean = lambda s: re.sub(r'\s+', ' ', s or '').strip() or None
short = {}
for p in raw:
    sid = p['project_id'].replace('-', '')[:8]
    assert sid not in short, sid
    short[sid] = p

rows, geo, how = [], {}, Counter()
for p in sorted(raw, key=lambda p: (-(p['fund_year'] or 0), p['project_title'] or '')):
    pid, sid = p['project_id'], p['project_id'].replace('-', '')[:8]
    area = DEO_AREA.get(p['deo_name'])
    s = shapes.get(pid)
    at = middle(s) if s and (s['l'] or s['p']) else None
    town, placed = None, None
    sulu = p['deo_name'].startswith('Sulu')
    if not sulu:
        for text, why in ((p['location'] or '', 'location'), ((p['project_title'] or '').split(',')[-1], 'title')):
            town = town_in(text, area) if text else None
            if town:
                placed = why
                break
        if not town and at:
            town = locate(*at)
            placed = 'point' if town else None
        if not town:
            town = town_in(p['project_title'] or '', area)
            placed = 'title' if town else None
    how[placed or ('sulu' if sulu else 'none')] += 1
    t_area = town[0] if town else area
    if s and (s['l'] or s['p']):
        g = {}
        if s['l']:
            g['l'] = [[round(v) for pt in line for v in pt] for line in s['l']]
        if s['p']:
            seen = {(round(x / 5), round(y / 5)) for x, y in s['p']}
            g['p'] = [round(v * 5) for q in sorted(seen)[:60] for v in q]
        geo[sid] = g
    rows.append([
        sid,
        p['project_id'],
        clean(p['project_code']),
        clean(p['project_title']),
        clean(p['location']),
        p['deo_name'],
        t_area if not sulu else None,
        AREA_NAME.get(t_area) if t_area and not sulu else ('Sulu' if sulu else None),
        town[1] if town and not sulu else None,
        town[2] if town and not sulu else sulu_in(f"{p['project_title'] or ''}, {p['location'] or ''}"),
        placed,
        p['fund_year'],
        clean(p['fund_source']),
        p['category'],
        p['project_type'],
        p['project_cost'],
        p['status'],
        clean(p['contractor']),
        clean(p['length']),
        p['photo_count'] or 0,
        sorted(s['k'], key=lambda k: -s['k'][k]) if s else [],
        [round(at[0]), round(at[1])] if at else None,
        act_of.get(pid),
        (p['updated_at'] or '')[:10] or None,
    ])

cols = ['id', 'uuid', 'code', 'title', 'location', 'office', 'area', 'areaName', 'town', 'townName', 'placed', 'year', 'fund', 'category', 'type', 'cost', 'status', 'contractor', 'length', 'photos', 'features', 'at', 'act', 'updated']
out = {
    'name': 'The Ministry of Public Works’ projects, from E-BARMM',
    'generatedAt': date.today().isoformat(),
    'source': {'label': 'E-BARMM, the Ministry of Public Works’ project tracker', 'href': 'https://e-barmm.com/portal/projects', 'api': API},
    'note': 'One row a project as E-BARMM lists it. `at` is a point on its mapped feature in UTM 51N metres; `act` is the id of the General Appropriations Act line that likely funded it (works.ts numbering: "<year>-<n>").',
    'columns': cols,
    'rows': rows,
}
(ROOT / 'public-works' / 'mpw.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')))
(ROOT / 'public-works' / 'mpw-shapes.json').write_text(json.dumps({'note': 'By project id: l, lines as flat [x, y, x, y, ...] in UTM 51N metres (rings closed); p, points the same way.', 'shapes': geo}, separators=(',', ':')))

reg = [p for p in raw if p['fund_source'] == 'RegularInfra' and (p['fund_year'] or 0) >= 2020]
print(f'{len(rows)} projects, {len(geo)} mapped; placed by {dict(how)}')
print(f'Act lines matched: {len(act_of)} ({sum(1 for p in reg if p["project_id"] in act_of)} of {len(reg)} RegularInfra FY2020+); {len(acts) - len(taken)} of {len(acts)} Act lines unmatched')
