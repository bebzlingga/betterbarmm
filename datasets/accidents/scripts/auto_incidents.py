"""Incidents read from the news by rule, with no AI and nobody at a desk: datasets/news/weeks/ in, reports/auto.json out.

    python3 -I datasets/accidents/scripts/auto_incidents.py             # write reports/auto.json
    python3 -I datasets/accidents/scripts/auto_incidents.py check       # the self-check
    python3 -I datasets/accidents/scripts/auto_incidents.py backtest    # against what editors recorded by hand

Only the headline and the outlet's teaser are read, so a story becomes an incident only when they say all of it: that
it happened (not that someone was charged, condemned it or remembered it), which kind it is, and one town of the
region. Everything else waits for an editor in the admin's "Possible incidents". A toll is taken only where a figure is
written; otherwise it is left unknown. Bombings are not carried, by rule.

The file is worked out afresh each time from the stories kept, so a story an editor strikes from the news takes its
incident with it. build_accidents.py marks each record `auto`, and drops it where an editor's own record covers it.
"""
import glob, json, os, re, sys
from datetime import date, datetime, timedelta, timezone

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'reports', 'auto.json')
SINCE = '2026-12-23'  # the day after the last sweep by hand
MANILA = timezone(timedelta(hours=8))
LGU = json.load(open(os.path.join(ROOT, '..', 'lgu', 'barmm-lgu.json')))

# ---- What happened. The first kind that matches the headline is the incident's.
NUM = {w: n for n, ws in enumerate(['', 'one isa isang', 'two dalawa dalawang', 'three tatlo tatlong', 'four apat', 'five lima limang', 'six anim', 'seven pito pitong', 'eight walo walong', 'nine siyam', 'ten sampu sampung']) for w in ws.split()}
KINDS = [
    ('sea', r'capsiz\w*|(boat|bangka|ferry|vessel|motorbanca)\b.*\b(sinks?|sank|sunk|mishap|distress|aground|collid\w*|lumubog|tumaob)|(sinks?|sank|lumubog|tumaob)\b.*\b(boat|bangka|ferry|vessel|motorbanca)|rescues? \w+ (off|from (a )?(sinking|capsized))'),
    ('drowning', r'drown(s|ed|ing)?|nalunod'),
    ('road', r'(car|van|suv|truck|bus|motorcycle|tricycle|vehicle|vehicular|road|highway)\b.*\b(crash(es|ed)?|collision|collides?|accident|mishap|plunges?|overturns?)|(crash(es|ed)?|collision|collides?|plunges?) .*\b(car|van|suv|truck|bus|motorcycle|tricycle|highway)|banggaan|nabangga|naaksidente|aksidente'),
    ('fire', r'(razed|gutted|destroyed|hit) by (a )?(fire|blaze)|fire (razes|guts|destroys|hits|kills|burns|leaves|engulfs)|blaze|nasunog|sunog'),
    ('landslide', r'landslides? (kills?|buries|buried|hits?|leaves)|natabunan'),
    ('electrocution', r'electrocuted|nakuryente'),
    ('lightning', r'(struck|hit|killed) by lightning|tinamaan ng kidlat'),
    ('shooting', r'shot|gunned down|gun attack|shoot(ing|out)s?|gun(men|man) (kill|wound|attack|ambush|open|fire)\w*|gun(battle|fight|fire)s?|ambush(ed)?|firefights?|clash(es)?|strafed|strafing|binaril|pinagbabaril|pamamaril|barilan|bakbakan|pananambang|tinambangan|inambush|putukan'),
]
KINDS = [(k, re.compile(rf'\b(?:{p})\b', re.I)) for k, p in KINDS]
words = lambda pattern: re.compile(re.sub(r'\n\s*', '', pattern), re.I)  # a list too long for a line
# What came after an incident, or only sounds like one. In the headline, any of these leaves the story to an editor.
AFTER = words(r"""\b(arrest\w*|nabbed|nab|surrender\w*|charged?|charges|raps|complaints?|court|judges?|trial|verdict|suspects? (in|tagged|identified|eludes?)|persons? of interest|tagged|linked|
    condemn\w*|kinondena|denounce\w*|justice|hustisya|nananawagan|probe\w*|investigat\w*|panayam|pahayag|manhunt|hunt|reward|bounty|motive|appeals?|seeks?|urges?|calls? for|vows?|orders?|warns?|caution\w*|
    aid|relief|ayuda|assist\w* famil\w*|evacuees?|displac\w*|lumikas|honou?rs?|medals?|award\w*|cited|tribute|burial|nailibing|nakikiramay|anniversary|massacre|years? (after|ago|since)|commemorat\w*|gunitain|remember\w*|
    settle\w*|settlement|peace (talks?|pact|covenant|dialogue)|sigalot|task force|flood control|shootfest|marksmanship|drill|training|forecast|outlook|risk|flu|fake|ai-generated|maling impormasyon|
    buy-?bust|drug bust|raid|escapee|photo|tv patrol|watch list|post-\w+|statistics|bilang ng|tumaas|season|movie|film|match|game|vs|sangkot)\b""")
BOMB = re.compile(r'\b(bomb\w*|blast|explo\w+|grenade|granada|ied|m203|landmine|rocket|rpg|sumabog|pagsabog)\b', re.I)
# Places outside the region, and Sulu, which left it in 2024: a story that names one is not placed by rule.
ELSEWHERE = words(r"""\b(Zamboanga|Isabela City|Kidapawan|Tacurong|Koronadal|General Santos|GenSan|Sarangani|South Cotabato|North Cotabato|Cotabato province|Midsayap|Kabacan|Pigcawayan|Pikit|Libungan|Aleosan|M['’]?lang|Makilala|Isulan|Esperanza|
    Lebak|Kalamansig|Lambayong|President Quirino|Sultan Kudarat province|Lanao del Norte|Iligan|Bukidnon|Cagayan de Oro|Davao|Pagadian|Sulu|Jolo|Sabah|Malaysia\w*|Manila|Cavite|Quezon City|Yemen)\b""")

# ---- Where. A town counts when it is named as a place; a few names are also a person's, a province's or a town elsewhere's.
SPELLINGS = {'Gen. S. K. Pendatun': ['General SK Pendatun', 'Gen. SK Pendatun', 'GSK Pendatun', 'General Salipada K. Pendatun', 'S.K. Pendatun'], 'Datu Saudi-Ampatuan': ['Datu Saudi Ampatuan', 'Datu Saudi'],
             'Datu Blah T. Sinsuat': ['Datu Blah Sinsuat', 'Datu Blah'], 'Datu Montawal': ['Pagagawan'], 'Talitay': ['Sultan Sumagka'], 'Datu Hoffer Ampatuan': ['Datu Hoffer'], 'Shariff Saydona Mustapha': ['Shariff Saydona'],
             'Lumba-Bayabao': ['Lumba Bayabao'], 'Ditsaan-Ramain': ['Ditsaan Ramain'], 'Datu Odin Sinsuat': ['DOS, Maguindanao'], 'Marawi': ['Marawi City'], 'Lamitan': ['Lamitan City'], 'Datu Unsay': [], 'Datu Anggal Midtimbang': ['Datu Anggal']}
SURE = {'Cotabato City', 'Marawi', 'Lamitan'}  # known on their own; every other town needs the region or its province beside it
REGION = re.compile(r'Maguindanao|Lanao (del )?Sur|Basilan|Tawi-?Tawi|BARMM|Bangsamoro|Special Geographic Area|\bSGA\b', re.I)
NEEDS_PROVINCE = {'Sultan Kudarat', 'Parang', 'Ampatuan', 'Upi', 'Carmen', 'Kapatagan', 'Butig', 'Maluso'}
TOWNS = []
for p in LGU['provinces']:
    for m in p['municipalities']:
        for s in [m['name'], *SPELLINGS.get(m['name'], [])]:
            TOWNS.append((s, m['name'], p['name']))
TOWNS.sort(key=lambda t: -len(t[0]))  # "Datu Saudi Ampatuan" is read before "Ampatuan"
DATELINE = re.compile(r'^([A-Z][A-Z .,’\'/-]{3,60}?)(?:,? (?:Maguindanao|Lanao|Philippines|Basilan|Tawi)[^–—]{0,24})?\s*(?:\([^)]*\))?\s*[–—-]+\s*')


def place(title, teaser):
    """The one town the story happened in, or None when it names none, several, or somewhere outside the region."""
    line = DATELINE.match(teaser)
    said = teaser[line.end():] if line else teaser
    text = f'{title} . {said}'
    sga = re.search(r'Special Geographic Area|\bSGA\b', text)
    if ELSEWHERE.search(re.sub(r'Cotabato province', '', text, flags=re.I) if sga else text): return None
    found, rest = [], text
    for spelling, name, province in TOWNS:
        near = r'\s*,?\s*' + (r'(?:Maguindanao|Lanao|Basilan|Tawi)' if name in NEEDS_PROVINCE else r'')
        hit = re.compile(rf"(?<![\w-]){re.escape(spelling)}(?![\w-]){near if name in NEEDS_PROVINCE else ''}", re.I)
        if hit.search(rest) and (name in SURE or REGION.search(text)):
            found.append((name, province)); rest = hit.sub(' ', rest)
    # "… in Barangay Rosary Heights 5 here", under a dateline: here is where the reporter filed from.
    if not found and line and re.search(r'\bhere\b', said):
        found = [(n, p) for s, n, p in TOWNS if s.upper() == line.group(1).split(',')[0].strip()][:1]
    return found[0] if len(set(found)) == 1 else None


# ---- When. A date or a weekday written in the story; otherwise the day it was published, marked as a guess.
MONTHS = 'January February March April May June July August September October November December'.split()
DAYS = ['Monday Lunes', 'Tuesday Martes', 'Wednesday Miyerkules', 'Thursday Huwebes', 'Friday Biyernes', 'Saturday Sabado', 'Sunday Linggo']


def when(text, published):
    m = re.search(rf"\b({'|'.join(x[:3] for x in MONTHS)})[a-z]*\.? (\d{{1,2}})\b", text)
    if m:
        month = [x[:3] for x in MONTHS].index(m[1]) + 1
        for year in (published.year, published.year - 1):
            try: d = date(year, month, int(m[2]))
            except ValueError: break
            if timedelta(0) <= published - d <= timedelta(14): return d, True
    for i, names in enumerate(DAYS):
        if re.search(rf"\b({'|'.join(names.split())})\b", text, re.I): return published - timedelta((published.weekday() - i) % 7), True
    if re.search(r'\b(kagabi|last night|kahapon|yesterday)\b', text, re.I): return published - timedelta(1), True
    if re.search(r'\b(ngayong (gabi|umaga|tanghali|hapon|araw)|tonight|today)\b', text, re.I): return published, True
    return published, False


# ---- How many, only where a figure is written beside the word.
N = r'(\d{1,3}|' + '|'.join(NUM) + r')'
DEAD, HURT = r'(?:killed|dead|slain|die|died|shot dead|patay|nasawi|napatay)', r'(?:wounded|injured|hurt|sugatan|nasugatan)'


COUNTED = {w: [re.compile(p, re.I) for p in (
    rf"\b{N}\b(?: (?!and\b|but\b|as\b|in\b|at\b|{DEAD}|{HURT})[\w’'-]+){{0,3}},? (?:were |are |was |is )?{w}\b",  # 2 farmers killed
    rf"\b{w}(?: ang| si) {N}\b",  # patay ang dalawang
    rf"\b{verb} {N}\b(?! ?(?:-year|bullet|time|day|hour|house|home|town))",  # kills 2
)] for w, verb in ((DEAD, '(?:kills?|killing)'), (HURT, '(?:wounds?|injures?|hurts?|wounding|injuring)'))}


def count(text, word):
    for pattern in COUNTED[word]:
        m = pattern.search(text)
        if not m: continue
        # "Barangay chief, 2 others hurt" and "3 terrorists, one soldier killed" count only the last of them: no figure.
        clause = re.split(r'[.;:—–]', text[:m.start()])[-1]
        if re.search(r'\bothers?\b', m[0], re.I) or (re.search(r'(,|\band|&)\s*$', clause) and not re.search(rf'\b({DEAD}|{HURT})\b', clause, re.I)): return None
        n = m[1].lower()
        return int(n) if n.isdigit() else NUM[n]
    return None


LABEL = re.compile(r'^\s*(?:(?:WATCH|LOOK|JUST IN|BREAKING(?: NEWS)?|PANOORIN|TINGNAN|UPDATE|ICYMI)\s*[:|]\s*)+', re.I)
longday = lambda d: f'{d.day} {MONTHS[d.month - 1]} {d.year}'


def read(story):
    """One story as an incident, or None when the rules cannot say all of it."""
    title, teaser = LABEL.sub('', story['title']).strip(), (story.get('summary') or '').strip()
    kind = next((k for k, re_ in KINDS if re_.search(title)), None)
    if not kind or AFTER.search(title) or BOMB.search(f'{title} {teaser}'): return None
    where = place(title, teaser)
    if not where: return None
    text = f'{title}. {teaser}'
    published = datetime.fromisoformat(story['published_at'].replace('Z', '+00:00')).astimezone(MANILA).date()
    day, dated = when(text, published)
    barangays = {b.strip() for b in re.findall(r'\b(?:Barangay|Brgy\.?) ((?:[A-Z][\w’\'-]*|\d+)(?: (?:[A-Z][\w’\'-]*|\d+))*)', text)}
    return {'date': day.isoformat(), 'dated': dated, 'type': kind, 'province': where[1], 'municipality': where[0], 'barangay': barangays.pop() if len(barangays) == 1 else None, 'title': title,
            'summary': f"{story['source']} reported on {longday(published)}: “{teaser}”" if teaser else f"{story['source']} reported this on {longday(published)}. Only its headline has been read.",
            'deaths': count(text, DEAD), 'injured': count(text, HURT), 'missing': None, 'vehicles': [],
            'sources': [{'outlet': story['source'], 'url': story['url'], 'title': title, 'date': published.isoformat()}]}


def gather(stories):
    """The stories as incidents, one each: the same kind in the same town within 2 days is one, told by several outlets."""
    out = []
    for r in filter(None, map(read, sorted(stories, key=lambda s: s['published_at']))):
        same = next((o for o in out if (o['municipality'], o['type']) == (r['municipality'], r['type']) and abs((date.fromisoformat(o['date']) - date.fromisoformat(r['date'])).days) <= (2 if r['dated'] else 7)), None)
        if not same: out.append(r); continue
        same['sources'] += r['sources']
        if r['dated'] and not same['dated']: same.update(date=r['date'], dated=True)
        if not same['barangay']: same['barangay'] = r['barangay']
        for k in ('deaths', 'injured'):
            if r[k] is not None: same[k] = max(r[k], same[k] or 0)
        if '“' not in same['summary'] and '“' in r['summary']: same['summary'] = r['summary']
    return out


def stories(since, until='9999'):
    return [s for f in sorted(glob.glob(os.path.join(ROOT, '..', 'news', 'weeks', '*.json'))) for s in json.load(open(f))['items'] if s.get('published_at') and since <= s['published_at'][:10] < until]


def check():
    """Real headlines the rules must read, and ones they must leave to an editor."""
    story = lambda title, teaser='', at='2026-12-16T08:57:00.000Z': {'title': title, 'summary': teaser, 'source': 'X', 'url': title, 'published_at': at}
    got = lambda *a: (lambda r: r and (r['date'], r['type'], r['municipality'], r['barangay'], r['deaths'], r['injured']))(read(story(*a)))
    assert got('7 hurt in Cotabato town gun attack', 'Seven Moro men sustained bullet wounds on Tuesday night, December 15, in Barangay Dunguan in Nabalawag town in the Bangsamoro Special Geographic Area in Cotabato province.') == ('2026-12-15', 'shooting', 'Nabalawag', 'Dunguan', None, 7)
    assert got('2 PCG men shot dead in Cotabato City; station chief unharmed', 'COTABATO CITY- Two personnel were shot dead at noon on Tuesday.') == ('2026-12-15', 'shooting', 'Cotabato City', None, 2, None)
    assert got('JUST IN: Kaso ng pamamaril, naitala ngayong Gabi sa Barangay Ungap, Sultan Kudarat, Maguindanao del Norte.') == ('2026-12-16', 'shooting', 'Sultan Kudarat', 'Ungap', None, None)
    assert got('Barangay chief, 2 others hurt in ambush in Marawi')[4:] == (None, None), 'a list is not a count'
    assert got('3 rebels, one soldier killed in Marawi clash')[4] is None
    assert got('1 dead, 3 hurt as van crashes in Lamitan')[1:] == ('road', 'Lamitan', None, 1, 3)
    for title, teaser in [
        ('Basilan judge shot dead in Zamboanga City', ''), ('Bubong, Lanao del Sur police chief gunned down in Kidapawan City', ''),
        ('Businessman killed, 2 arrested in Marawi shooting', ''), ('Army condemns ambulance attack in Shariff Aguak, Maguindanao del Sur', ''),
        ('Cotabato City blast kills Marine soldier, hurts another', ''), ('Gunman kills man in Isulan, Sultan Kudarat', ''),
        ('Farmer shot dead', 'COTABATO CITY – A farmer was shot dead in Midsayap town, Cotabato.'), ('Gunmen kill farmer in Maguindanao del Sur', ''),
        ('3 killed in clashes', 'Fighting in Datu Unsay and Shariff Aguak, Maguindanao del Sur.'), ('2 pasyente ng Marawi flu shot drive', ''),
        ('Netizen, pinasasagot ng Datu Odin Sinsuat police sa umano’y maling impormasyon sa shooting incidents', 'Maguindanao del Norte'),
    ]: assert read(story(title, teaser)) is None, title
    two = gather([story('2 killed in Marawi ambush'), story('3 killed in Marawi ambush; 1 hurt', '', '2026-12-17T01:00:00.000Z')])
    assert len(two) == 1 and len(two[0]['sources']) == 2 and (two[0]['deaths'], two[0]['injured']) == (3, 1), 'one incident, two outlets'
    print('ok: the rules')


def backtest():
    """Each incident the rules would have added since the news record began, beside the one an editor recorded."""
    group = {'sea': 'water', 'drowning': 'water', 'landslide': 'other', 'electrocution': 'other', 'lightning': 'other'}
    hand = [a for a in json.load(open(os.path.join(ROOT, 'accidents.json')))['incidents'] if not a.get('auto') and a['date'] >= '2026-10-18']
    met, extra, toll = set(), [], []
    found = gather(stories('2026-10-19'))
    for r in found:
        hits = [a for a in hand if a['municipality'] == r['municipality'] and a['type'] == group.get(r['type'], r['type']) and abs((date.fromisoformat(a['date']) - date.fromisoformat(r['date'])).days) <= 2]
        met |= {a['id'] for a in hits}
        if not hits: extra.append(r)
        elif not any((r['deaths'] in (None, a['deaths'])) and (r['injured'] in (None, a['injured'])) for a in hits): toll.append((r, hits[0]))
    print(f'{len(found)} by rule: {len(found) - len(extra)} an editor also recorded, {len(extra)} not; {len(met)} of {len(hand)} hand records found; {len(toll)} with another toll')
    for r in extra: print('  not by hand:', r['date'], r['type'], r['municipality'], r['deaths'], r['injured'], '|', r['title'][:120])
    for r, a in toll: print('  toll:', r['deaths'], r['injured'], 'for', a['deaths'], a['injured'], a['id'], '|', ' // '.join(s['title'][:70] for s in r['sources']))


if __name__ == '__main__':
    if sys.argv[1:2] == ['backtest']: backtest()
    elif sys.argv[1:2] == ['check']: check()
    else:
        found = gather(stories(SINCE))
        text = json.dumps(found, indent=1, ensure_ascii=False) + '\n'
        if not os.path.exists(OUT) or open(OUT).read() != text: open(OUT, 'w').write(text)
        print(len(found), 'incidents by rule')
