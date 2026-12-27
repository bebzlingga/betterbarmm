#!/usr/bin/env python3
"""Read an office's Transparency Seal page into datasets/transparency-seal/<office>.json.

The Transparency Seal (DBM National Budget Circular 542, s. 2012) asks every
office to post on its website, under one page, its mandate and officials, its
financial accountability reports, its approved budget and targets, its major
programs, its procurement plan and a handful of compliance items. This reads
that page as the office publishes it and the figures inside its PDFs.

Only MFBM so far (user decision, 1 Dec 2026: "let's start with MFBM first").

  1. The page (mfbm.bangsamoro.gov.ph/transparency-seal/) is plain HTML; every
     link is in it. Its sections are the headings numbered I. to XII. plus the
     Treasury's reports under it. A document's name is the text printed just
     before its link (most links only say "Download").
  2. Every PDF is downloaded into CACHE (not committed) and read with
     pdftotext -layout. All of MFBM's have a text layer.
  3. Figures:
     - FAR No. 1, the Statement of Appropriations, Allotments, Obligations,
       Disbursements and Balances: its GRAND TOTAL row. The columns differ from
       quarter to quarter (one to four quarters, bracketed or bare figures), so
       each figure is found by the statement's own arithmetic rather than by
       position: unreleased = appropriations - allotments, then obligations =
       allotments - unobligated and disbursements = obligations - unpaid, and a
       row is kept only if both obligations and disbursements are printed in it.
       The page labels each file with its budget year and date ("2025 BFARS - as
       of the quarter ending June 30, 2026"); a year's own reports are its
       current appropriations, later years' its continuing ones. The files that
       are FAR No. 3 (prior years' unpaid obligations) are listed, not charted.
     - The year-end trial balances in the financial statements: every expense
       account (UACS 5...) summed into plain groups, and the subsidy received.
     - The Treasury's quarterly summaries: collections by source and fund
       transfers by fund.
  4. check() before writing: every figure kept is printed in its PDF.

Run:  python3 -I datasets/transparency-seal/scripts/fetch_seal.py [cache dir]
"""
import datetime, html, json, os, pathlib, re, subprocess, sys, tempfile, urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[3]
OUT = ROOT / 'datasets/transparency-seal/mfbm.json'
CACHE = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 and sys.argv[1] != '--check' else os.path.join(tempfile.gettempdir(), 'transparency-seal'))
CACHE.mkdir(parents=True, exist_ok=True)
UA = {'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'}
PAGE = 'https://mfbm.bangsamoro.gov.ph/transparency-seal/'
MONTH_END = {'March': '03-31', 'June': '06-30', 'September': '09-30', 'December': '12-31'}


def get(url, tries=3):
	for i in range(tries):
		try:
			with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
				return r.read()
		except OSError as error:
			if getattr(error, 'code', None) == 404 or i == tries - 1:
				raise


def pdf(url):
	"""The PDF's text, or None when the office's link is dead."""
	path = CACHE / url.split('/')[-1]
	if not path.exists():
		try:
			path.write_bytes(get(url))
		except OSError:
			return None
	return subprocess.run(['pdftotext', '-layout', str(path), '-'], capture_output=True, text=True).stdout


# ---- The page: sections and their documents ----

SECTIONS = [
	('I', 'Mandate, vision, mission and officials'),
	('II', 'Annual financial reports'),
	('III', 'Approved budgets and targets'),
	('IV', 'Major programs and projects'),
	('V', 'Annual procurement plan'),
	('VI', 'Programs, projects, beneficiaries and their status'),
	('VII', 'System of ranking delivery units'),
	('VIII', 'Review of statements of assets and financial disclosures'),
	('IX', 'Freedom of Information'),
	('X', 'Management accountability report card'),
	('XI', 'Anti-Red Tape Act compliance'),
	('XII', 'Agency action plan and status of implementation'),
	('T', 'Treasury reports'),
]


def page():
	raw = get(PAGE).decode('utf-8', 'replace')
	raw = re.sub(r'<script.*?</script>|<style.*?</style>', '', raw, flags=re.S)
	main = raw[raw.find('MFBM Transparency Seal Compliance'):]
	sections = {no: {'no': no, 'title': title, 'documents': [], 'pending': False} for no, title in SECTIONS}
	order = [no for no, _ in SECTIONS]
	clean = lambda s: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', s or '')).replace('​', '')).strip()
	current, label = None, None
	for m in re.finditer(r'<a\s[^>]*href=([\'"])([^\'"]*)\1[^>]*>(.*?)</a>|>([^<>]+)<', main, re.S):
		if m[4] is not None:
			text = clean(m[4])
			n = re.match(r'(I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII)\.\s+[A-Z]', text)
			# Forward only: the tabs under IV repeat a stray "II. ANNUAL FINANCIAL REPORT" heading.
			nxt = n[1] if n else 'T' if text in ('REPORTS', 'BANGSAMORO TREASURY OFFICE') else None
			if nxt and (current is None or order.index(nxt) > order.index(current)):
				current = nxt
			if current and text == 'To be updated':
				sections[current]['pending'] = True
			if text not in ('Download', 'Search') and len(text) > 2:
				label = text
			continue
		href, inner = html.unescape(m[2]), clean(m[3])
		if not current or not re.search(r'\.pdf$|/download/|mandate-mission-vision', href):
			continue
		# A link's own words name it when it has any; most only say "Download" and are named by the text before them.
		name = inner if inner and inner != 'Download' and len(inner) > 2 else label
		docs = sections[current]['documents']
		if not any(d['url'] == href and d['label'] == name for d in docs):
			docs.append({'label': name, 'url': href})
	for section in sections.values():
		# One file linked under several names: say so once, under the first.
		seen = {}
		for d in section['documents']:
			seen.setdefault(d['url'], []).append(d['label'])
		section['documents'] = [{'label': names[0], 'url': url, **({'alsoAs': names[1:]} if len(names) > 1 else {})} for url, names in seen.items()]
	return [s for s in sections.values()]


# ---- FAR No. 1 grand totals ----

def row(line):
	line = re.sub(r'^\s*[A-Z][A-Z ,]+', '', line)
	out = []
	for m in re.finditer(r'\(\s*-\s*\)|\(\s*\(?([\d,]+\.\d\d)\)?\s*\)|\(([\d,]+\.\d\d)\)|([\d,]+\.\d\d)|(?<!\S)-(?!\S)', line):
		g = m.group(0).replace(' ', '')
		if g in ('-', '(-)'):
			out.append(0.0)
			continue
		v = float((m[1] or m[2] or m[3]).replace(',', ''))
		out.append(-v if (g.startswith('((') or m[2] is not None) else v)
	return out


def far1(text):
	"""Appropriations, allotments, obligations and disbursements from the first GRAND TOTAL."""
	head = re.search(r'STATEMENT OF [A-Z ,]+|SUMMARY OF [A-Z\' ,]+', text)
	if head and 'UNPAID' in head[0]:
		return None
	lines = [l for l in text.split('\n') if re.match(r'\s*GRAND TOTAL', l)]
	if not lines:
		return None
	N = row(lines[0])
	if len(N) < 6:
		return None
	A = N[2]
	for t in range(3, len(N)):
		T = N[t]
		for u in range(t + 1, len(N) - 1):
			if abs(N[u] - (A - T)) < 0.02:
				U = N[u + 1]
				O, P = T - U, sum(N[u + 2:])
				D = O - P
				if O > 0 and any(abs(v - O) < 0.02 for v in N[t + 1:u]) and any(abs(v - D) < 0.02 for v in N[t + 1:u]):
					return {'appropriations': A, 'allotments': T, 'obligations': round(O, 2), 'disbursements': round(D, 2), 'unpaid': round(P, 2), 'unobligated': U}
	return None


def spending(sections):
	out = []
	for d in next(s for s in sections if s['no'] == 'II')['documents']:
		m = re.match(r'(20\d\d) BFARs?\s*(?:–\s*)?AS OF THE QUARTER ENDING (\w+) \d+, (\d{4})', d['label'], re.I)
		if not m or not d['url'].endswith('.pdf'):
			continue
		text = pdf(d['url'])
		figures = text and far1(text)
		if not figures:
			continue
		fy, as_of = int(m[1]), f'{m[3]}-{MONTH_END[m[2].title()]}'
		if any(r['fy'] == fy and r['asOf'] == as_of for r in out):
			continue  # MFBM posts some files twice
		out.append({'fy': fy, 'asOf': as_of, 'kind': 'current' if int(m[3]) == fy else 'continuing', **figures, 'source': d['url']})
	return sorted(out, key=lambda r: (r['fy'], r['asOf']))


# ---- Trial balances: what the money went on ----

GROUPS = [
	('Salaries and wages', '50101'), ('Allowances and bonuses', '50102'), ('Contributions and other benefits', '50103 50104'),
	('Training', '50202'), ('Travel', '50201'), ('Professional and consultancy services', '50211'), ('Representation', '50299030'),
	('Supplies', '50203'), ('Rent', '5029905'), ('Utilities and communication', '50204 50205'),
	('Janitorial, security and other services', '50212'), ('Repairs and maintenance', '50213'),
	('Depreciation and impairment', '505'), ('Grants and subsidies', '50214'), ('Other running costs', '5'),
]


def trial_balance(text):
	"""Every expense account (UACS 5...) in a year-end trial balance, summed into GROUPS, and the subsidy received."""
	text = re.split(r'POST[- ]CLOSING', text, flags=re.I)[0]
	groups, subsidy, seen = {}, 0.0, set()
	value = lambda s: 0.0 if s == '-' else float(s.replace(',', ''))
	for line in text.split('\n'):
		a = re.match(r'\s*(.+?)\s+(\d{8})\s+(\d{2})\s+(.*)$', line)
		if not a or (a[2], a[3]) in seen:
			continue
		nums = re.findall(r'[\d,]+\.\d\d|(?<!\S)-(?!\S)', a[4])
		if not nums:
			continue
		seen.add((a[2], a[3]))
		if a[2].startswith('5'):
			group = next(name for name, prefixes in GROUPS if any(a[2].startswith(p) for p in prefixes.split()))
			groups[group] = groups.get(group, 0) + value(nums[0])
		elif a[2].startswith('40301'):
			subsidy += value(nums[-1])
	return {k: round(v, 2) for k, v in sorted(groups.items(), key=lambda x: -x[1])}, round(subsidy, 2)


def expenses(sections):
	out = []
	for d in next(s for s in sections if s['no'] == 'II')['documents']:
		m = re.match(r'Financial Statement (?:as of December |for )(20\d\d)', d['label'])
		text = m and pdf(d['url'])
		if not text:
			continue  # 2022's is to September only, so not a year
		groups, subsidy = trial_balance(text)
		out.append({'year': int(m[1]), 'subsidy': subsidy, 'groups': groups, 'source': d['url']})
	return sorted(out, key=lambda r: r['year'])


# ---- The Treasury's summaries ----

def treasury(sections):
	out = {'collections': None, 'transfers': None, 'lgsf': None, 'missing': []}
	for d in next(s for s in sections if s['no'] == 'T')['documents']:
		text = pdf(d['url'])
		if text is None:
			out['missing'].append(d['url'])
			continue
		period = re.search(r'(?:Fourth|Third|Second|First) Quarter of \d{4}|[A-Z][a-z]+ (?:\d{4} )?- [A-Z][a-z]+ \d{4}', text)
		lines = [re.split(r'\s{2,}', l.strip()) for l in text.split('\n') if re.search(r'[\d,]+\.\d\d|\s-\s*$', l)]
		money = lambda s: 0.0 if s.strip() == '-' else float(s.replace(',', ''))
		if 'SUMMARY REPORT OF COLLECTION' in text:
			rows = [{'source': cells[0], 'amount': money(cells[-1])} for cells in lines if len(cells) >= 2 and cells[0] != 'Total']
			out['collections'] = {'period': period[0], 'rows': rows, 'total': money(next(c for c in lines if c[0] == 'Total')[-1]), 'source': d['url']}
		elif 'FUND TRANSFERS' in text:
			rows = [{'fund': c[0], 'ps': money(c[1]), 'mooe': money(c[2]), 'co': money(c[3]), 'total': money(c[4])} for c in lines if len(c) == 5]
			out['transfers'] = {'period': period[0], 'rows': [r for r in rows if r['fund'] != 'TOTAL'], 'total': next(r['total'] for r in rows if r['fund'] == 'TOTAL'), 'source': d['url']}
		elif 'LOCAL GOVERNMENT SUPPORT FUND' in text:
			total = next(c for c in lines if c[0] == 'TOTAL')
			out['lgsf'] = {'period': period[0], 'total': money(total[-1]), 'source': d['url']}
	return out


def check(data):
	"""Every figure kept is printed in its PDF, as printed (or as the statement's own difference of two printed ones)."""
	shown = lambda v: f'{v:,.2f}'
	printed = lambda text: [float(n.replace(',', '')) for n in re.findall(r'[\d,]+\.\d\d', text)]
	problems = []
	for r in data['spending']:
		numbers = printed(pdf(r['source']))
		for k in ('appropriations', 'allotments', 'obligations', 'disbursements'):
			# Within 5 centavos: the statements' own columns are rounded and can differ from each other by one.
			if not any(abs(n - r[k]) < 0.05 for n in numbers):
				problems.append(f"{r['fy']} {r['asOf']} {k} {shown(r[k])}")
	for r in data['expenses']:
		if r['subsidy'] and shown(r['subsidy']) not in pdf(r['source']):
			problems.append(f"{r['year']} subsidy")
	t = data['treasury']
	for part in ('collections', 'transfers'):
		if t[part]:
			rows = t[part]['rows']
			key = 'amount' if part == 'collections' else 'total'
			if abs(sum(r[key] for r in rows) - t[part]['total']) > 1:
				problems.append(f'{part} rows do not add to their total')
	return problems


def main():
	sections = page()
	data = {
		'office': {'acronym': 'MFBM', 'slug': 'ministry-of-finance-and-budget-and-management', 'name': 'Ministry of Finance, and Budget and Management', 'site': 'https://mfbm.bangsamoro.gov.ph/', 'page': PAGE},
		'checked': datetime.date.today().isoformat(),
		'sections': sections,
	}
	data['spending'] = spending(sections)
	data['expenses'] = expenses(sections)
	data['treasury'] = treasury(sections)
	# Links that answer 404 stay listed, marked, so the page can say the office's own link is dead.
	for section in sections:
		for d in section['documents']:
			if d['url'] in data['treasury']['missing']:
				d['dead'] = True
	problems = check(data)
	if problems:
		sys.exit('not written; figures not found in their PDFs:\n  ' + '\n  '.join(problems))
	OUT.parent.mkdir(parents=True, exist_ok=True)
	OUT.write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n')
	docs = sum(len(s['documents']) for s in sections)
	print(f"wrote {OUT.relative_to(ROOT)}: {docs} documents in {sum(1 for s in sections if s['documents'])} sections, "
	      f"{len(data['spending'])} FAR No. 1 totals, {len(data['expenses'])} years of expenses")


if __name__ == '__main__':
	main()
