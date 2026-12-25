"""What national offices get for their own work in the Bangsamoro, by sector and province, FY 2020 to FY 2027.

Reads the General Appropriations Acts and the FY 2027 bill as BetterGov.PH has
encoded them (budget.bettergov.ph, data CC BY 4.0, credit "People's Budget
Coalition × BetterGov.PH"), and keeps every line that lands in BARMM:

  · office   — a national office, hospital or state university that sits in BARMM,
    wherever the budget files it: Amai Pakpak Medical Center is under Region X;
  · project  — a line whose title names a place in BARMM.

Left out: what goes straight to the regional and local governments, who budget it
themselves. The block grant, the share in national taxes and the Special Development
Fund are in revenue.json; the National Tax Allotment is in datasets/lgu/nta-shares.json,
unit by unit (the budget's own regional line does not match today's BARMM).

How a title is placed: the LAST province it names is where the work is
("Bubong – Kapai – Tagoloan (Lanao del Norte) Road, Lanao del Sur" is in Lanao
del Sur). A road's own name is not a place, so the Iligan City–Marawi City Road is
left out. A DPWH district office outside the region never builds inside it
("Purok Maguindanao, General Santos City"). A municipality is given only when the
title names one of that province's.

This is an appropriation: the authority to spend, not what was released or
spent. Lines that no title or office places (4Ps, soldiers, most DSWD and DOH money
run from Regions IX, X and XII) are not here, so an area's total is a floor.

FY 2027 is the bicameral report both chambers ratified on 23 December 2026, before
the President's signature. Its block grant is automatic, outside the bill, and
comes from the National Expenditure Program.

Sulu left BARMM by the Supreme Court's 2024 ruling and Isabela City was never in
it: both are kept as areas of their own, inBarmm false, outside every BARMM total.

Every line is given one sector, by the department and agency that holds it (SECTOR_RULES),
so sectors add up to the whole. The same rules sort the whole national budget, and the
ARMM's own budget before 2020 is sorted by its regional offices. Before 2020 the source
gives no split of the ARMM's budget in 2014 and 2019, and for the country it lumps debt
and local government shares into one sum in 4 of the 11 years, so the country starts in 2020.

Writes datasets/budget/national-budget.json. Needs duckdb:

    python3 -m venv /tmp/nb-venv && /tmp/nb-venv/bin/pip install duckdb
    /tmp/nb-venv/bin/python -I datasets/budget/scripts/build_national_budget.py
"""
import collections
import concurrent.futures
import hashlib
import json
import re
import sys
import urllib.request
from datetime import date
from pathlib import Path

import duckdb

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'national-budget.json'
CACHE = Path.home() / '.cache' / 'betterbarmm' / 'national-budget'
UA = {'User-Agent': 'Mozilla/5.0 (compatible; research script)'}
FILES = 'https://budget-assets.bettergov.ph'
API = 'https://budget.bettergov.ph/api/v1'
YEARS = range(2020, 2027)


def get(url, name, sha=None):
    path = CACHE / name
    path.parent.mkdir(parents=True, exist_ok=True)
    if not path.exists() or (sha and hashlib.sha256(path.read_bytes()).hexdigest() != sha):
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=100) as r:
            path.write_bytes(r.read())
    if sha and hashlib.sha256(path.read_bytes()).hexdigest() != sha:
        sys.exit(f'{name}: does not match the published checksum')
    return path


# ---- places ----
def fold(s):
    return ' ' + re.sub(r'[^a-z0-9]+', ' ', (s or '').lower().replace('city of ', '')).strip() + ' '


directory = json.loads((ROOT.parent / 'lgu' / 'barmm-lgu.json').read_text())
AREAS = {p['slug']: p['name'] for p in directory['provinces']}
AREAS |= {
    'maguindanao': 'Maguindanao, province not split in the line',
    'barmm': 'Whole region, or no province named',
    'sulu': 'Sulu',
    'isabela-city': 'Isabela City',
}
OUTSIDE = {'sulu', 'isabela-city'}
TOWNS = {p['slug']: {fold(m['name'].replace(' City', '')).strip(): f"{p['slug']}/{m['slug']}" for m in p['municipalities']} for p in directory['provinces']}
ALIASES = {
    'maguindanao-del-sur': {
        'datu saudi': 'datu saudi ampatuan', 'datu hoffer': 'datu hoffer ampatuan', 'datu angal': 'datu anggal midtimbang', 'datu abdulla sangki': 'datu abdullah sangki',
        'paglas': 'datu paglas', 'panglat': 'paglat', 'pagagawan': 'datu montawal', 'sariff aguak': 'shariff aguak',
        **dict.fromkeys(('general salipada k pendatun', 'gen salipada k pendatun', 'gen salidapa k pendatun', 'salipada k pendatun', 'general s k pendatun', 'gen sk pendatun', 'gsk pendatun'), 'gen s k pendatun'),
    },
    'maguindanao-del-norte': {'datu odin': 'datu odin sinsuat', 'datu blah sinsuat': 'datu blah t sinsuat'},
    'lanao-del-sur': {'bumbaran': 'amai manabilang', 'bacolod grande': 'bacolod kalawi', 'ramain': 'ditsaan ramain', 'tagoloan': 'tagoloan ii', 'buadipuso buntong': 'buadiposo buntong'},
    'basilan': {'hadji mohamad ajul': 'hadji mohammad ajul'},
    'tawi-tawi': {'turtle island': 'turtle islands', 'bongo': 'bongao', 'tawi tawi regional agricultural college': 'bongao'},
    'special-geographic-area': {'kapawalan': 'kapalawan'},
}
for area, names in ALIASES.items():
    for alias, name in names.items():
        TOWNS[area][alias] = TOWNS[area][name]

IN = {
    'lanao del sur': 'lanao-del-sur', 'marawi': 'lanao-del-sur', 'maguindanao del norte': 'maguindanao-del-norte', 'maguindanao del sur': 'maguindanao-del-sur',
    'maguindano del norte': 'maguindanao-del-norte', 'maguindano del sur': 'maguindanao-del-sur',
    'maguindanao': 'maguindanao', 'basilan': 'basilan', 'lamitan': 'basilan', 'tawi tawi': 'tawi-tawi', 'cotabato city': 'cotabato-city', 'sulu': 'sulu',
    'special geographic area': 'special-geographic-area', 'sga': 'special-geographic-area',
}
# Every other province, and the cities that stand without one.
OUT_NAMES = (
    'abra|agusan|aklan|albay|antique|apayao|aurora|bataan|batanes|batangas|benguet|biliran|bohol|bukidnon|bulacan|cagayan|camarines|camiguin|capiz|catanduanes|cavite|cebu|'
    'davao|dinagat|samar|guimaras|ifugao|ilocos|iloilo|kalinga|la union|laguna|lanao del norte|leyte|marinduque|masbate|misamis|mountain province|negros|cotabato province|'
    'north cotabato|south cotabato|nueva ecija|nueva vizcaya|mindoro|palawan|pampanga|pangasinan|quezon|quirino province|rizal|romblon|sarangani|siquijor|sorsogon|sultan kudarat|'
    'surigao|tarlac|zambales|zamboanga|manila|marikina|valenzuela|caloocan|taguig|makati|pasig|muntinlupa|las pinas|paranaque|iligan|general santos|koronadal|kidapawan|tacurong'
)
PLACE = re.compile(r' (' + '|'.join(sorted(IN, key=len, reverse=True)) + '|' + OUT_NAMES + r')(?= )')
ISABELA = re.compile(r' (isabela city|isabela basilan|isabela port|kumalarang|binuangan|tabiawan|aguada br|busay br|busay lanote|basilan medical center|basilan general hospital) ')
REGION = re.compile(r' (barmm|armm|bangsamoro) ')
# Roads named for towns the work is not in, and the few lines that name a place only by a road or its code.
CITY = re.compile(r' cotabato city (?:province of )?maguind')
ROADS = re.compile(r'(iligan(?: city)? marawi(?: city)?|marawi iligan) (?:road|rd) ')
BY_ROAD = [
    (re.compile(r's\d{5}tw | b\d{5}tw | sibutu ligayan | bongao pahut | ungus matala | mapun airport '), 'tawi-tawi'),
    (re.compile(r's\d{5}sl | b\d{5}sl | jolo indanan '), 'sulu'),
    (re.compile(r'[sb]\d{5}bl '), 'basilan'),
    (re.compile(r' wao bumbaran | mulondo wao | masiu ganassi | new marantao br '), 'lanao-del-sur'),
    (re.compile(r' cotabato lanao r(?:oad|d) '), 'barmm'),
]
# Towns whose name belongs to nowhere else: these place a line that names no province.
SURE = {
    'datu odin sinsuat', 'datu piang', 'datu saudi ampatuan', 'datu abdullah sangki', 'datu unsay', 'datu montawal', 'shariff saydona mustapha', 'sultan sa barongis',
    'sultan mastura', 'talitay', 'maluso', 'sumisip', 'tandubas', 'languyan', 'balabagan', 'ditsaan ramain', 'marantao', 'nabalawag',
}
SURE_AT = {name: (area, slug) for area, names in TOWNS.items() for name, slug in names.items() if name in SURE}
ROAD_NAME = re.compile(r"[a-z.']+(?: [a-z.']+){0,3}(?:\s*-\s*[a-z.']+(?: [a-z.']+){0,3})+\s*(?:rd|road)\b", re.I)
SHARED = re.compile(r'kabulnan 2', re.I)  # one sum for Sultan Kudarat province and Maguindanao

# National offices that sit in BARMM, by the name the budget gives them.
OFFICES = [
    (re.compile(r'mindanao state university marawi'), 'lanao-del-sur', 'lanao-del-sur/marawi'),
    (re.compile(r'mindanao state university maguindanao'), 'maguindanao-del-norte', 'maguindanao-del-norte/datu-odin-sinsuat'),
    (re.compile(r'mindanao state university sulu|sulu state|sulu sanitarium|paro sulu'), 'sulu', None),
    (re.compile(r'msu tawi tawi college|tawi tawi regional agricultural'), 'tawi-tawi', 'tawi-tawi/bongao'),
    (re.compile(r'adiong memorial'), 'lanao-del-sur', 'lanao-del-sur/ditsaan-ramain'),
    (re.compile(r'marawi compensation board|amai pakpak'), 'lanao-del-sur', 'lanao-del-sur/marawi'),
    (re.compile(r'cotabato state university|cotabato city state polytechnic|cotabato regional and medical|cotabato city district engineering| (division of )?cotabato city (national|$)'), 'cotabato-city', 'cotabato-city/cotabato-city'),
    (re.compile(r'cotabato sanitarium'), 'maguindanao-del-norte', 'maguindanao-del-norte/sultan-kudarat'),
    (re.compile(r'paro lanao del sur'), 'lanao-del-sur', None),
    (re.compile(r'paro maguindanao'), 'maguindanao', None),
    (re.compile(r'paro tawi tawi'), 'tawi-tawi', None),
    (re.compile(r'paro basilan'), 'basilan', None),
    (re.compile(r'basilan state|basilan general|basilan medical|basilan national|isabela city district engineering|division of isabela city'), 'isabela-city', None),
]
NOT_HERE = re.compile(r'mindanao state university (general santos|msu lnac|naawan|buug|sindangan|iligan)|marawi national high|sulu an integrated|sulungan|marawir|maguindanao integrated')

dropped = collections.defaultdict(lambda: [0, 0, set()])


def drop(why, r):
    d = dropped[why]
    d[0] += 1
    d[1] += r['amount']
    d[2].add(r['title'])


def town(area, title):
    """The last of the province's municipalities a title names, roads' names aside: an address ends with it."""
    t = fold(ROAD_NAME.sub(' ', title))
    areas = ('maguindanao-del-norte', 'maguindanao-del-sur') if area == 'maguindanao' else (area,)
    best = (-1, 0, None)
    for a in areas:
        for name, slug in TOWNS.get(a, {}).items():
            at = t.rfind(f' {name} ')
            if at >= 0 and (at + len(name), len(name)) > best[:2]:
                best = (at + len(name), len(name), slug)
    return best[2]


def by_title(r):
    title, office = r['title'], fold(r['office'])
    if SHARED.search(title):
        return drop('shared with a province outside', r)
    t = fold(title)
    bare = fold(ROADS.sub(' ', t))
    found = PLACE.findall(bare)
    outside_office = 'district engineering' in office and not re.search(r' (cotabato city|isabela city|sulu 1st|sulu 2nd) district ', office)
    if found and found[-1] in IN:
        area = IN[found[-1]]
        if outside_office and not town(area, title):
            return drop('filed under a district office outside BARMM, no municipality named', r)
        if CITY.search(t):
            return 'cotabato-city', 'cotabato-city/cotabato-city'
        if ISABELA.search(t):
            in_basilan = town('basilan', title)
            if not in_basilan:
                return 'isabela-city', None
        unit = town(area, title)
        if area == 'lanao-del-sur' and not unit and found[-1] == 'marawi':
            unit = 'lanao-del-sur/marawi'
        if area == 'maguindanao' and unit:
            area = unit.split('/')[0]
        return area, unit if area not in OUTSIDE else None
    if found:  # the last place named is outside
        if any(f in IN for f in found):
            drop('names a BARMM place, but the work is outside', r)
        return None
    if outside_office:
        return None
    if ISABELA.search(t) and ('isabela city district' in office or 'basilan' in t):
        return 'isabela-city', None
    for rx, area in BY_ROAD:
        if rx.search(t):
            return area, None
    sure = [(t.rfind(f' {n} '), at) for n, at in SURE_AT.items() if f' {n} ' in t]
    if sure:
        return max(sure)[1]
    return ('barmm', None) if REGION.search(t) else None


def place(r):
    agency, office, title = fold(r['agency']), fold(r['office']), r['title']
    if 'bangsamoro autonomous region' in agency:
        return 'barmm', None, 'transfer'
    if 'national tax allotment' in agency:
        return ('barmm', None, 'nta') if r['region'] in ('15', '19') else None
    where = agency + office
    if NOT_HERE.search(where) or re.search(r'maigo|msat', title, re.I):
        return None
    works = 'district engineering' in office  # a works office's lines are placed by their titles first
    if not works:
        for rx, area, unit in OFFICES:
            if rx.search(where):
                return area, unit, 'office'
    if office.startswith(' division of '):  # a school named for a place it is not in
        return None
    hit = by_title(r)
    if hit:
        return (*hit, 'project')
    if 'cotabato city district' in office:
        return ('cotabato-city', 'cotabato-city/cotabato-city', 'office') if 'general management' in title.lower() else ('barmm', None, 'project')
    if 'isabela city district' in office:
        return 'isabela-city', None, 'office' if 'general management' in title.lower() else 'project'
    if r['region'] in ('15', '19'):
        return 'barmm', None, 'office'
    return None


# ---- sectors ----
SECTORS = {
    'regional': 'The Bangsamoro government',
    'local': 'Local governments',
    'education': 'Education',
    'health': 'Health',
    'works': 'Roads and public works',
    'transport': 'Transport and communications',
    'farming': 'Farming, fishing and land reform',
    'welfare': 'Social welfare and labor',
    'housing': 'Housing and water',
    'safety': 'Defense, police and public safety',
    'peace': 'Peace, recovery and disasters',
    'justice': 'Courts and justice',
    'environment': 'Environment, energy and science',
    'economy': 'Trade, tourism and culture',
    'governance': 'Running the government',
    'benefits': 'Pensions and staff benefits',
    'debt': 'Debt and other automatic sums',
    'mixed': 'Mixed programs of the regional governor',
}
# First match wins, on " department | agency " in plain lower case: agencies filed under a department of another sector come first.
SECTOR_RULES = [(re.compile(rx), s) for rx, s in (
    (r'bangsamoro autonomous region', 'regional'),
    (r'national tax allotment|internal revenue allotment|local government support fund|special shares? of|barangay officials|metropolitan manila development|allocations to local|local government academy|baguio city la trinidad', 'local'),
    (r'debt|net lending|customs duties', 'debt'),
    (r'technical education and skills|commission on higher education|department of education|state universities', 'education'),
    (r'department of health|philippine health insurance|lung center|kidney|children s medical|childrens medical|childrenæs|children aes|heart center|alternative health', 'health'),
    (r'department of public works', 'works'),
    (r'peace reconciliation|peace process|marawi compensation|amnesty commission|disaster risk reduction|southern philippines development', 'peace'),
    (r'muslim filipinos|indigenous peoples|senior citizens|youth commission|commission on women|urban poor|social welfare|department of labor|migrant workers|filipinos overseas|social security system|land bank|anti poverty', 'welfare'),
    (r'national dairy|national food auth|irrigation admin|tobacco admin|coconut auth|crop insurance|fisheries development auth|rice research|sugar regulatory|department of agriculture|agrarian reform', 'farming'),
    (r'housing|home guaranty|home mortgage|guarantee corp|human settlements|water utilities|waterworks', 'housing'),
    (r'department of transportation|information and communications tech|civil aviation|airport auth|light rail|national railways|ports auth|postal corp', 'transport'),
    (r'interior and local government (office of the secretary|dilg proper) ', 'governance'),
    (r'national defense|interior and local|afp modernization|intelligence coordinating|national security council|drug enforcement|dangerous drugs', 'safety'),
    (r'department of justice|judiciary|ombudsman|human rights', 'justice'),
    (r'environment and natural|department of energy|science and technology|electrification|national power corp|power sector assets|energy regulatory|climate change|space agency|laguna lake|pasig river|aerospace', 'environment'),
    (r'trade and industry|department of tourism|economic zone|freeport|bases conversion|subic bay|bangko sentral|trade expositions|credit information|cultural center|nayong|small business corp|tourism|trade and investment dev|culture and the arts|filipino language|film development|historical commission|sports commission|racing commission|games and amusements|optical media|movie and television|national library|national archives|competition commission|mindanao development auth|center for economic dev|deposit insurance|duty free|reclamation auth', 'economy'),
    (r'pension and gratuity|personnel benefits', 'benefits'),
    (r'congress|office of the president|vice president|budget and management|economy planning|national economic|department of finance|foreign affairs|civil service|commission on audit|commission on elections|presidential|press secretary|anti money|anti red tape|governance commission|information agency|development academy|institute for development|tax academy|broadcasting|television network|contingent fund|legislative executive|bsgc others|government corporations others', 'governance'),
)]
# The ARMM's regional offices, by the office or program its own budget names.
ARMM_RULES = [(re.compile(rx), s) for rx, s in (
    (r'department of public works', 'works'),
    (r'pamana', 'peace'),
    (r'h e l p s|inclusive development program|bridging support|humanitarian and development|loan proceeds|peso counterpart', 'mixed'),
    (r'deped|education|a03b04', 'education'),
    (r'hospital|ipho|health|doh|a03b06', 'health'),
    (r'rdafar|agriculture|agrarian', 'farming'),
    (r'environment|science and technology', 'environment'),
    (r'transportation', 'transport'),
    (r'housing|hlurb|human settlement', 'housing'),
    (r'social welfare|labor|workers|wage and productivity|cultural communities|socio economic and cultural', 'welfare'),
    (r'interior and local|rdilg', 'governance'),
    (r'human rights', 'justice'),
    (r'tourism trade|trade and industry|department of tourism|board of investments|cooperatives', 'economy'),
    (r'public works|rdpwh|b01[a-d]', 'works'),
    (r'governor|legislative|treasurer|planning|revenue generation|administration of personnel', 'governance'),
)]
unsorted = collections.Counter()


def sector(department, agency, rules=SECTOR_RULES):
    where = fold(department) + fold(agency).lstrip()
    for rx, s in rules:
        if rx.search(where):
            return s
    unsorted[where] += 1
    return 'governance'


# ---- the enacted budgets ----
manifest = json.loads(get(f'{FILES}/gaa-explorer/manifest.json', 'manifest.json').read_text())
sha = {y['year']: y['sha256'] for y in manifest['years']}
depts = [d['id'] for d in json.loads(get(f'{FILES}/bicam/2027/overview.json', '2027/overview.json').read_text())['depts']]
with concurrent.futures.ThreadPoolExecutor(8) as ex:
    gaa = list(ex.map(lambda y: get(f'{FILES}/gaa-explorer/gaa-{y}.parquet', f'gaa-{y}.parquet', sha[y]), YEARS))
    trees = list(ex.map(lambda d: get(f'{FILES}/bicam/2027/d/{d}.json', f'2027/{d}.json'), depts))
    annexes = list(ex.map(lambda k: get(f'{FILES}/bicam/2027/programs/{k}/projects.parquet', f'2027/{k}.parquet'), ('dpwh', 'fmr', 'hfep', 'nia')))
    auto = get(f'{API}/nep/2027/departments/AUTO', '2027/automatic.json')

ARMM = range(2009, 2020)
with concurrent.futures.ThreadPoolExecutor(8) as ex:
    old = list(ex.map(lambda y: get(f'{FILES}/gaa-explorer/gaa-{y}.parquet', f'gaa-{y}.parquet', sha[y]), ARMM))
armm = {y: collections.Counter() for y in ARMM}
for y, office, title, code, amount in duckdb.sql(f"""select fy, operunit_dsc, fpap_dsc, fpap_code, sum(amount)::bigint from read_parquet({[str(p) for p in old]}, union_by_name=true)
        where agency_dsc ilike 'Autonomous Regional Government in Muslim Mindanao' and budget_scope ilike '%new_appropriations' group by all""").fetchall():
    # 2009 to 2013 print no office, only a code: "Regional Office" is Education's under A.03.b.04 and Health's under A.03.b.06.
    armm[y][sector(office, f"{title or ''} {(code or '').replace('.', '')[:6] if y < 2014 else ''}", ARMM_RULES) if title else 'total'] += amount
if sum(unsorted.values()) > 1:  # the one: the governor's office in 2012, whose title the source prints as ####
    sys.exit(f'ARMM lines with no sector: {dict(unsorted)}')
unsorted.clear()

rows = [
    dict(zip(('year', 'department', 'agency', 'title', 'office', 'region', 'amount'), r))
    for r in duckdb.sql(f"""select fy, department_dsc, agency_dsc, fpap_dsc, operunit_dsc, region_code, sum(amount)::bigint
        from read_parquet({[str(p) for p in gaa]}) group by all having sum(amount) <> 0""").fetchall()
]
checks = {y: sum(r['amount'] for r in rows if r['year'] == y) for y in YEARS}
for y in manifest['years']:
    if y['year'] in checks and checks[y['year']] != sum(s['amount'] for s in y['scopes']):
        sys.exit(f"{y['year']}: rows add up to {checks[y['year']]}, not the published total")

# ---- FY 2027: the bicameral report ----
country = {y: collections.Counter() for y in [*YEARS, 2027]}
for r in rows:
    country[r['year']][sector(r['department'], r['agency'])] += r['amount']
bill = 0
WORKS = 'DEPARTMENT OF PUBLIC WORKS AND HIGHWAYS'


def walk(node, dept, agency, at):
    global bill
    k, label = node.get('k'), node['l']
    at = {**at, **({'region': label} if k == 'region' else {'office': label} if k == 'office' else {'title': label})}
    amount = sum(x.get('b') or 0 for x in node.get('x', []))
    bill += amount
    # DPWH's projects are read from its list below; here they are only their programs' sums.
    if amount and (dept != WORKS or 'General Management' in at.get('title', '')):
        rows.append({
            'year': 2027, 'department': dept, 'agency': agency, 'title': at.get('title') if k != 'office' or 'BANGSAMORO' not in agency else label,
            'office': at.get('office'), 'region': '19' if 'Bangsamoro' in at.get('region', '') else None, 'amount': amount,
        })
    for c in node.get('c', []):
        walk(c, dept, agency, at)


for p in trees:
    d = json.loads(p.read_text())
    before = bill
    for a in d['agencies']:
        for n in a['tree']:
            start = bill
            walk(n, d['name'], a['name'], {})
            if bill != start and 'UNPROGRAMMED' not in d['name']:  # money only if revenue allows; the enacted years leave it out too
                country[2027][sector(d['name'], a['name'])] += bill - start
    if bill - before != d['bicam']:
        sys.exit(f"{d['name']}: lines add up to {bill - before}, not {d['bicam']}")
LISTS = {'dpwh': (WORKS, 'OFFICE OF THE SECRETARY'), 'fmr': ('DEPARTMENT OF AGRICULTURE', 'Farm-to-market roads'), 'hfep': ('DEPARTMENT OF HEALTH', 'Health Facilities Enhancement Program'),
         'nia': ('BUDGETARY SUPPORT TO GOVERNMENT CORPORATIONS', 'NATIONAL IRRIGATION ADMINISTRATION')}
for (dept, agency), p in zip(LISTS.values(), annexes):
    for title, region, office, amount in duckdb.sql(f"select title, region, office, bicam_php from read_parquet('{p}') where bicam_php > 0").fetchall():
        rows.append({'year': 2027, 'department': dept, 'agency': agency, 'title': title, 'office': office, 'region': '19' if region == 'BARMM' else None, 'amount': amount})
automatic = json.loads(auto.read_text())['data']['agencies']
for a in automatic:
    country[2027][sector('Automatic Appropriations', a['description'])] += int(a['amount'])
grant = next(a for a in automatic if 'Bangsamoro' in a['description'])
rows.append({'year': 2027, 'department': 'Automatic Appropriations', 'agency': grant['description'], 'title': 'Allocations to Local Government Units - Annual Block Grant', 'office': None, 'region': None, 'amount': int(grant['amount'])})

# ---- keep what lands here ----
SPELT = {}  # the enacted budgets' spelling, for the FY 2027 bill's capitals


def tidy(name):
    n = re.sub(r'\s*\([^)]*\)\s*$', '', name or '').strip()
    if not n.isupper():
        return SPELT.setdefault(n.lower(), n)
    return SPELT.get(n.lower()) or re.sub(r'\b(Of|And|The|To|On|In|For)\b', lambda m: m[0].lower(), n.title())


merged = collections.OrderedDict()
for r in rows:
    hit = place(r)
    if not hit:
        continue
    area, unit, kind = hit
    if kind in ('transfer', 'nta'):
        continue
    k = (r['year'], area, unit, kind, tidy(r['department']), tidy(r['agency']), r['office'], re.sub(r'\s+', ' ', r['title'] or '').strip())
    merged[k] = merged.get(k, 0) + r['amount']
lines = [
    {'year': y, 'area': a, 'unit': u, 'kind': kind, 'sector': sector(dep, ag), 'department': dep, 'agency': ag, 'office': off, 'title': t, 'amount': amt}
    for (y, a, u, kind, dep, ag, off, t), amt in merged.items()
]
order = list(AREAS)
lines.sort(key=lambda x: (x['year'], order.index(x['area']), x['kind'], -x['amount']))

summary = {a: {} for a in AREAS}
by_sector = {y: collections.Counter() for y in [*YEARS, 2027]}
for x in lines:
    if x['area'] not in OUTSIDE:
        by_sector[x['year']][x['sector']] += x['amount']
    s = summary[x['area']].setdefault(str(x['year']), {})
    s[x['kind']] = s.get(x['kind'], 0) + x['amount']

if unsorted:
    sys.exit(f'agencies with no sector: {dict(unsorted)}')
for y in by_sector:
    for k, v in by_sector[y].items():
        assert v <= country[y][k], f'{y} {k}: BARMM has more than the country'
in_order = lambda c: {k: c[k] for k in SECTORS if c[k]}

OUT.write_text(json.dumps({
    'name': 'National offices’ budget for the Bangsamoro, by sector and province',
    'generatedAt': date.today().isoformat(),
    'source': {
        'label': 'BetterGov Budget: General Appropriations Acts, FY 2020 to FY 2026, and the FY 2027 bicameral report',
        'href': 'https://budget.bettergov.ph/', 'credit': 'People’s Budget Coalition × BetterGov.PH', 'license': 'CC BY 4.0',
        'documents': 'https://www.dbm.gov.ph/index.php/budget',
    },
    'note': 'Appropriations in pesos: the authority to spend, not what was released or spent. A line is here because its office sits in BARMM or its title names a place in BARMM. What goes straight to the regional and local governments (block grant, tax share, Special Development Fund, National Tax Allotment) is left out. Money run from offices outside the region that names no place, such as 4Ps, is not here, so an area’s total is a floor. FY 2027 is the bicameral report Congress ratified on 23 December 2026, before the President’s signature; it leaves out the automatic sums inside departments, such as retirement premiums, about ₱125 billion for the whole country, which the earlier years include. Each line has one sector, by the department and agency that holds it.',
    'years': [*YEARS, 2027],
    'status': {**{str(y): 'enacted' for y in YEARS}, '2027': 'ratified by Congress, not yet signed'},
    'kinds': {'office': 'National offices, hospitals and state universities in BARMM', 'project': 'Lines that name a place in BARMM'},
    'areas': [{'slug': a, 'name': n, 'inBarmm': a not in OUTSIDE} for a, n in AREAS.items()],
    'dropped': {k: {'lines': v[0], 'amount': v[1]} for k, v in dropped.items()},
    'sectors': [{'slug': k, 'name': n} for k, n in SECTORS.items()],
    'bySector': {str(y): in_order(c) for y, c in by_sector.items()},
    'country': {str(y): in_order(c) for y, c in country.items()},
    'armm': {str(y): {'total': sum(c.values()), 'sectors': None if 'total' in c else in_order(c)} for y, c in armm.items()},
    'summary': summary,
    'lines': lines,
}, ensure_ascii=False, indent=1) + '\n')

if __name__ == '__main__':
    print(f'{len(rows):,} budget lines read, {len(lines):,} kept → {OUT}')
    for a in AREAS:
        print(f'{a:26}', ' '.join(f"{sum(summary[a].get(str(y), {}).values()) / 1e6:>9,.0f}" for y in [*YEARS, 2027]))
    for k in SECTORS:
        print(f'{k:12} BARMM', ' '.join(f'{c[k] / 1e9:>7.2f}' for c in by_sector.values()), '| country', ' '.join(f'{c[k] / 1e9:>7.0f}' for c in country.values()), '| ARMM', ' '.join(f'{c[k] / 1e9:>5.2f}' for c in armm.values()))
    print('total', [round(sum(c.values()) / 1e9, 1) for c in by_sector.values()], [round(sum(c.values()) / 1e9, 1) for c in country.values()], [round(sum(c.values()) / 1e9, 2) for c in armm.values()])
    for k, v in dropped.items():
        print(f'left out: {k}: {v[0]} lines, ₱{v[1] / 1e6:,.0f}M')
        for t in sorted(v[2])[:60]:
            print('   ', t[:170])
