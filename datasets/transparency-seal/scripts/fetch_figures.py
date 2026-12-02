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
  - Audited financial statements (kind fs) with a trial balance: every expense
    account summed into plain groups (fetch_seal.trial_balance).

PDFs are cached outside the repo. Image-only scans give no text and are
skipped, as are links that do not answer with a PDF (a Drive file behind a
sign-in). check() keeps a figure only if it is printed in its PDF.

Writes figures/<slug>.json: {spending, expenses, read, unreadable}.

Run:  python3 -I datasets/transparency-seal/scripts/fetch_figures.py [cache dir]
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
	path = seal.CACHE / (hashlib.sha1(url.encode()).hexdigest()[:16] + '.pdf')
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


def read(slug):
	data = json.loads((OFFICES / f'{slug}.json').read_text())
	spending, expenses, done, unreadable = [], [], set(), []
	for section in data['sections']:
		for d in section['documents']:
			kind = d.get('kind')
			if kind not in ('far1', 'bfar', 'fs') or d.get('dead') or d['url'] in done:
				continue
			done.add(d['url'])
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
		'expenses': sorted(expenses, key=lambda r: r['year']),
		'read': len(done) - len(unreadable),
		'unreadable': unreadable,
	}


def check(data):
	printed = lambda t: [float(n.replace(',', '')) for n in re.findall(r'[\d,]+\.\d\d', t)]
	problems = []
	for r in data['spending']:
		numbers = printed(text(r['source']))
		for k in ('appropriations', 'allotments', 'obligations', 'disbursements'):
			if not any(abs(n - r[k]) < 0.05 for n in numbers):
				problems.append(f"{r['fy']} {r['asOf']} {k}")
	for r in data['expenses']:
		if r['subsidy'] and f"{r['subsidy']:,.2f}" not in text(r['source']):
			problems.append(f"{r['year']} subsidy")
	return problems


def main():
	OUT.mkdir(exist_ok=True)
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
		(OUT / f'{slug}.json').write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n')
		print(f"{slug}: {len(data['spending'])} FAR No. 1 totals, {len(data['expenses'])} years of expenses; "
		      f"{data['read']} read, {len(data['unreadable'])} unreadable")


if __name__ == '__main__':
	main()
