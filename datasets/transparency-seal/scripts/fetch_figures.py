#!/usr/bin/env python3
"""Read the figures in every other office's financial reports, as fetch_seal.py does for MFBM.

User request, 2 Dec 2026: "add analysis on other transparency, similar to MFBM on
other ministries". Every office's seal page is already merged into
offices/<slug>.json with each document's kind, budget year and date. This takes
the ones that are financial reports and reads them with fetch_seal.py's own
readers:

  - FAR No. 1 (kind far1, or a BFARs bundle, kind bfar, whose first statement is
    FAR No. 1): the GRAND TOTAL row, found by the statement's own arithmetic
    (fetch_seal.far1). A year's own reports are its current appropriations, a
    later year's its continuing ones.
  - The same total on a report that is a scan or a spreadsheet: read by eye into
    readings.txt (scans.py cuts the rows out) and kept only while the
    statement's own sums prove it. Money under another Act than the year's
    budget (supplemental, Special Development and contingent funds) goes in
    `funds`, not in `spending`.
  - Audited financial statements (kind fs) with a trial balance: every expense
    account summed into plain groups (fetch_seal.trial_balance).

PDFs are cached outside the repo. A scan with no reading is skipped, as are
links that do not answer with a PDF (a Drive file behind a sign-in). check()
keeps a figure only if it is printed in its PDF or proved in readings.txt.

Writes figures/<slug>.json: {spending, funds, expenses, read, unreadable}, and
latest.json: each office's newest report on a yearly budget, for the assistant.

Run:  python3 -I datasets/transparency-seal/scripts/fetch_figures.py [cache dir]
      python3 -I datasets/transparency-seal/scripts/fetch_figures.py --check
      (no network: every reading still adds up and is on the site as read)
"""
import hashlib, json, pathlib, re, subprocess, sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import fetch_seal as seal  # noqa: E402  (its readers; it caches in the same dir)

ROOT = HERE.parents[2]
OFFICES = ROOT / 'datasets/transparency-seal/offices'
OUT = ROOT / 'datasets/transparency-seal/figures'
MONTHS = {m: f'{i:02d}' for i, m in enumerate('January February March April May June July August September October November December'.split(), 1)}
LAST_DAY = {'02': '28', '04': '30', '06': '30', '09': '30', '11': '30'}


def direct(url):
	"""A link that answers with the file itself: Drive's viewer pages go to its download address."""
	m = re.search(r'drive\.google\.com/file/d/([\w-]+)|[?&]id=([\w-]+)', url)
	return f'https://drive.google.com/uc?export=download&confirm=t&id={m[1] or m[2]}' if m else url


def text(url):
	"""The PDF's text layer: '' for a scan, None when the link gives no PDF."""
	path = seal.CACHE / (key(url) + '.pdf')
	if not path.exists():
		try:
			body = seal.get(direct(url))
		except OSError:
			return None
		if not body.startswith(b'%PDF'):
			return None
		path.write_bytes(body)
	out = subprocess.run(['pdftotext', '-layout', str(path), '-'], capture_output=True, text=True).stdout
	return out if len(re.sub(r'\s', '', out)) > 200 else ''


def as_of(t):
	"""The date a statement closes, from its own heading: "As of September 30, 2026", "for the quarter ending June 30, 2025"."""
	m = re.search(r'(?:AS OF|ENDING|ENDED)\s+(\w+)\s+(\d{1,2}),?\s*(20\d\d)', t[:4000], re.I)
	if m and m[1].title() in MONTHS:
		return f'{m[3]}-{MONTHS[m[1].title()]}-{int(m[2]):02d}'
	m = re.search(r'(?:AS OF|ENDING|ENDED)\s+(\w+)\s*,?\s*(20\d\d)', t[:4000], re.I)
	if m and m[1].title() in MONTHS:
		mm = MONTHS[m[1].title()]
		return f'{m[2]}-{mm}-{LAST_DAY.get(mm, "31")}'
	return None


FUNDS = ('regular', 'supplemental', 'sdf', 'contingent')


def key(url):
	return hashlib.sha1(url.encode()).hexdigest()[:16]


def prove(line):
	"""A line of readings.txt as figures, or an AssertionError naming the sum that does not hold."""
	head, *proofs = [part.strip() for part in line.split('|')]
	file, page, fy, date, fund, *four = head.split()
	total = lambda s: round(sum(map(float, s.split('+'))), 2) if s else None
	a, t, o, d = map(total, four)
	free, due, by_quarter, paid_by_quarter = map(total, (proofs + [''] * 4)[:4])
	same = lambda x, y: x is not None and abs(x - y) < 0.03
	assert fund in FUNDS and re.fullmatch(r'20\d\d-\d\d-\d\d', date) and int(fy) <= int(date[:4]), f'{line}: fund or date'
	assert a + 0.03 >= t and t + 0.03 >= o and o + 0.03 >= d >= 0, f'{line}: more spent than given'
	assert same(free, t - o) or same(by_quarter, o), f'{line}: obligations'
	assert same(due, o - d) or same(paid_by_quarter, d), f'{line}: disbursements'
	return file, {'fund': fund, 'fy': int(fy), 'asOf': date, 'kind': 'current' if date[:4] == fy else 'continuing', 'appropriations': a, 'allotments': t,
	              'obligations': o, 'disbursements': d, 'unpaid': round(o - d, 2), 'unobligated': round(t - o, 2), **({'page': int(page)} if page != '-' else {})}


def readings():
	out = {}
	for line in (ROOT / 'datasets/transparency-seal/readings.txt').read_text().splitlines():
		if line.strip() and not line.startswith('#'):
			file, row = prove(line)
			out.setdefault(file, []).append(row)
	return out


READINGS = readings()


def linked(row, url):
	"""A reading as the site keeps it: its page on the end of the report's address."""
	fund, page = row['fund'], row.get('page')
	kept = {k: v for k, v in row.items() if k not in ('fund', 'page')}
	return {**({'fund': fund} if fund != 'regular' else {}), **kept, 'source': url + (f'#page={page}' if page else ''), **({'scan': True} if page else {})}


def read(slug):
	data = json.loads((OFFICES / f'{slug}.json').read_text())
	spending, funds, expenses, done, unreadable = [], [], [], set(), []
	for section in data['sections']:
		for d in section['documents']:
			kind = d.get('kind')
			if kind not in ('far1', 'bfar', 'fs') or d.get('dead') or d['url'] in done:
				continue
			if 'not OCM)' in d['label']:
				continue  # another office's report, on the Chief Minister's page
			done.add(d['url'])
			if rows := READINGS.get(key(d['url'])):
				for r in rows:
					into = spending if r['fund'] == 'regular' else funds
					if not any((x['fy'], x['asOf'], x.get('fund', 'regular')) == (r['fy'], r['asOf'], r['fund']) for x in into):
						into.append(linked(r, d['url']))
				continue
			t = text(d['url'])
			if not t:
				unreadable.append({'url': d['url'], 'label': d['label'], 'why': 'scan' if t == '' else 'no PDF'})
				continue
			if kind == 'fs':
				year = d.get('fy') or (int(m[1]) if (m := re.search(r'DECEMBER 31,?\s*(20\d\d)', t, re.I)) else None)
				groups, subsidy = seal.trial_balance(t)
				if year and groups and not any(e['year'] == year for e in expenses):
					expenses.append({'year': year, 'subsidy': subsidy, 'groups': groups, 'source': d['url']})
				continue
			figures = seal.far1(t)
			date = as_of(t) or d.get('asOf')
			fy = d.get('fy') or (int(m[1]) if (m := re.search(r'FY\s*(20\d\d)|(20\d\d)\s+(?:GAAB|BAA)', t[:4000])) else None)
			if not figures or not date or not fy:
				unreadable.append({'url': d['url'], 'label': d['label'], 'why': 'no FAR No. 1 total'})
				continue
			if any(r['fy'] == fy and r['asOf'] == date for r in spending):
				continue  # one statement posted twice, or a second fund's bundle for the same date
			spending.append({'fy': fy, 'asOf': date, 'kind': 'current' if int(date[:4]) == fy else 'continuing', **figures, 'source': d['url']})
	return {
		'spending': sorted(spending, key=lambda r: (r['fy'], r['asOf'])),
		'funds': sorted(funds, key=lambda r: (r['fund'], r['fy'], r['asOf'])),
		'expenses': sorted(expenses, key=lambda r: r['year']),
		'read': len(done) - len(unreadable),
		'unreadable': unreadable,
	}


def check(data):
	printed = lambda t: [float(n.replace(',', '')) for n in re.findall(r'[\d,]+\.\d\d', t)]
	problems = []
	for r in data['spending']:
		if key(r['source'].split('#')[0]) in READINGS:
			continue  # proved by its own sums
		numbers = printed(text(r['source']))
		for k in ('appropriations', 'allotments', 'obligations', 'disbursements'):
			if not any(abs(n - r[k]) < 0.05 for n in numbers):
				problems.append(f"{r['fy']} {r['asOf']} {k}")
	for r in data['expenses']:
		if r['subsidy'] and f"{r['subsidy']:,.2f}" not in text(r['source']):
			problems.append(f"{r['year']} subsidy")
	return problems


def demo():
	"""Every reading adds up (readings() has just proved it), a slip in one does not pass, and the site has each as read."""
	good = 'x 2 2026 2026-09-30 regular 3390758400 3292184935 1764028785.96 972262220.09 | 1528156149.04 | 24028852.26+767737713.61'
	assert prove(good)[1]['unpaid'] == 791766565.87
	for slip in (good.replace('972262220.09', '972262220.90'), good.replace('1764028785.96', '1764023785.96'), good.replace(' 3390758400', ' 339075840')):
		try:
			prove(slip)
		except AssertionError:
			continue
		sys.exit(f'a slip passed: {slip}')
	shown = {(key(r['source'].split('#')[0]), r['fy'], r.get('fund', 'regular')): r for f in OUT.glob('*.json') for k in ('spending', 'funds') for r in json.loads(f.read_text())[k]}
	for file, rows in READINGS.items():
		for r in rows:
			got = shown.get((file, r['fy'], r['fund']))
			assert got and got['disbursements'] == r['disbursements'] and got['obligations'] == r['obligations'], f'{file} {r["fy"]} {r["fund"]}: not in figures/ as read'
	print(f'{sum(map(len, READINGS.values()))} readings add up and are in figures/')


def main():
	OUT.mkdir(exist_ok=True)
	latest = {}
	for file in sorted(OFFICES.glob('*.json')):
		slug = file.stem
		if slug == 'mfbm':
			continue  # read in full by fetch_seal.py
		data = read(slug)
		if not data['read'] and not data['unreadable']:
			continue
		problems = check(data)
		if problems:
			print(f'{slug}: not written; not found in their PDFs: {", ".join(problems)}')
			continue
		if own := [r for r in data['spending'] if r['kind'] == 'current']:
			latest[slug] = own[-1]
		(OUT / f'{slug}.json').write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n')
		print(f"{slug}: {len(data['spending'])} FAR No. 1 totals, {len(data['funds'])} of other funds, {len(data['expenses'])} years of expenses; "
		      f"{data['read']} read, {len(data['unreadable'])} unreadable")
	(OUT.parent / 'latest.json').write_text(json.dumps(latest, ensure_ascii=False, indent=1) + '\n')


if __name__ == '__main__':
	demo() if '--check' in sys.argv else main()
