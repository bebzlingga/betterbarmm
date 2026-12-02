#!/usr/bin/env python3
"""Merge the two independent readings of every office's Transparency Seal into one file per office.

Each office's seal page was read twice, by two separate passes that did not see each other's work
(passes/1 and passes/2, both written to passes/BRIEF.md; user decision, 2 Dec 2026: "do it 2 times
just to ensure all are accurate"). This joins them:

  - A document is keyed by its link (a Google Drive file by its id), so the two passes' copies of it meet.
  - Its seal item (I–XII) is the first pass's, unless the first pass filed it under "other" and the second
    under a numbered item. `seen` says whether one pass found it or both.
  - A ZIP copy one pass listed beside the same report's PDF (MPOS posts both) is left out.
  - A section is "pending" when either pass read "to be updated" / "coming soon" under it.
  - Bangsamoro Parliament's site put up a human check on 1 Dec 2026, after it had been read once; its page
    is taken from that copy (passes/parliament-2026-12-01.html), read twice (a scan of its links and an
    HTML parser, which agree on 33 files) and filed by file name.
  - Then every link is checked again here (a third look): a 404/410 is dead; a Drive file that answers
    401/403 needs a sign-in.

MFBM's page is read in full, figures and all, by fetch_seal.py into mfbm.json; it is not touched here.

Run:  python3 -I datasets/transparency-seal/scripts/merge_passes.py [--no-check]
"""
import concurrent.futures as cf, datetime, hashlib, json, pathlib, re, sys, urllib.request
from urllib.parse import unquote

ROOT = pathlib.Path(__file__).resolve().parents[3]
HERE = ROOT / 'datasets/transparency-seal'
OUT = HERE / 'offices'
UA = {'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'}

TITLES = {
	'I': 'Mandate, vision, mission and officials', 'II': 'Annual financial reports', 'III': 'Approved budgets and targets',
	'IV': 'Major programs and projects', 'V': 'Annual procurement plan', 'VI': 'Programs, projects, beneficiaries and their status',
	'VII': 'System of ranking delivery units', 'VIII': 'Review of statements of assets and financial disclosures',
	'IX': 'Freedom of Information', 'X': 'Management accountability report card', 'XI': 'Anti-Red Tape Act compliance',
	'XII': 'Agency action plan and status of implementation', 'other': 'Other items on its page', 'E': 'Elsewhere on its website',
}
ORDER = list(TITLES)
# Files that are not transparency documents and carry a private person's details: left out, said in the notes.
# Kept by fingerprint so the file's address is not repeated here.
PRIVATE = {'3e1b9e2b1cb47a0979464b62f329e28fb81511f4'}


def private(key):
	return hashlib.sha1(key.encode()).hexdigest() in PRIVATE


def key_of(url):
	u = unquote(url.strip())
	m = re.search(r'drive\.google\.com/(?:file/d/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{20,})', u) or re.search(r'docs\.google\.com/\w+/d/([\w-]{20,})', u)
	if m:
		return 'g:' + m[1]
	m = re.search(r'drive\.google\.com/drive/(?:u/\d/)?folders/([\w-]{20,})', u)
	if m:
		return 'gf:' + m[1]
	return re.sub(r'^https?://(www\.)?', '', u).split('#')[0].rstrip('/').lower()


def read(path, elsewhere=False):
	"""(file, sections by key, documents by link). A document is (key, entry, item): `item` is the seal item a
	document found elsewhere on the site belongs to, its page's key in an "elsewhere" reading."""
	d = json.loads(path.read_text())
	docs = {}
	sections = {}
	for s in d.get('sections', []):
		k = s.get('key') or 'other'
		if elsewhere:
			sec = sections.setdefault('E', {'titles': [], 'pending': False})
			if s.get('title'):
				sec['titles'].append(s['title'])
			for x in s.get('documents', []):
				if x.get('url'):
					docs.setdefault(key_of(x['url']), ('E', {**x, 'page': s.get('url') or s.get('title')}, k))
			continue
		sec = sections.setdefault(k, {'titles': [], 'pending': False})
		if s.get('title'):
			sec['titles'].append(s['title'])
		sec['pending'] |= bool(s.get('pending'))
		for x in s.get('documents', []):
			if x.get('url'):
				docs.setdefault(key_of(x['url']), (k, x, None))
	# Pages the office links from its menu rather than its seal page: one pass kept them apart.
	for page in d.get('offSeal', []) or []:
		for x in page.get('documents', []):
			if x.get('url'):
				docs.setdefault(key_of(x['url']), ('E', {**x, 'page': page.get('page')}, None))
	for x in d.get('elsewhere', []) or []:
		if x.get('url'):
			docs.setdefault(key_of(x['url']), ('E', x, None))
	return d, sections, docs


def clean(x, k, seen, item=None):
	note = '; '.join(v for v in (x.get('wrongFile'), x.get('linkNote'), x.get('note')) if isinstance(v, str) and v) or None
	out = {'label': x.get('label') or x['url'], 'url': x['url']}
	for f in ('fy', 'asOf', 'kind', 'alsoAs', 'posted', 'page'):
		if x.get(f):
			out[f] = x[f]
	if k == 'E' and item and item in TITLES and item not in ('E',):
		out['item'] = item
	if note:
		out['note'] = note
	out['seen'] = seen
	return out


def merge(ac, p1, p2):
	d1, s1, x1 = read(p1) if p1 else ({}, {}, {})
	d2, s2, x2 = read(p2) if p2 else ({}, {}, {})
	docs = {}
	for key in list(x1) + [k for k in x2 if k not in x1]:
		if private(key):
			continue
		a, b = x1.get(key), x2.get(key)
		if a is None and b[1]['url'].lower().endswith('.zip') and '(zip)' in b[1].get('label', '').lower():
			continue  # the ZIP twin of a report the other pass listed as its PDF
		k = a[0] if a else b[0]
		if a and b and a[0] in ('other', 'E') and b[0] not in ('other', 'E'):
			k = b[0]
		# Either reading found it off the seal page (MPOS's REPORTS menu): it is elsewhere on the site, under the item the other gave it.
		item = None
		if (a and a[0] == 'E') or (b and b[0] == 'E'):
			item = next((p[0] for p in (a, b) if p and p[0] not in ('E', 'other')), None)
			k = 'E'
		docs[key] = (k, clean((a or b)[1], k, 2 if (a and b) else 1, item))
	# The reports elsewhere on the office's website, from the two separate searches of the site (passes/else1, else2),
	# and a page given by hand and read twice (passes/extra). One already on the seal page is not repeated.
	reads = [(n, read(HERE / f'passes/{n}/{ac}.json', elsewhere=True)) for n in ('else1', 'else2', 'extra', 'about') if (HERE / f'passes/{n}/{ac}.json').exists()]
	found = {}
	for n, (_, _, xs) in reads:
		for key, entry in xs.items():
			found.setdefault(key, {})[n] = entry
	notes_else = []
	for n, (d, _, _) in reads:
		if d.get('note'):
			notes_else.append(d['note'])
	# MFBM's seal page is read on its own into mfbm.json; a file already listed there is not repeated as elsewhere.
	on_seal = set()
	if ac == 'MFBM' and (HERE / 'mfbm.json').exists():
		on_seal = {key_of(d['url']) for sec in json.loads((HERE / 'mfbm.json').read_text())['sections'] for d in sec['documents']}
	for key, by in found.items():
		if private(key) or key in on_seal or (key in docs and docs[key][0] != 'E'):
			continue
		# MFBM's "Editor-Transparency Seal" is an unpublished draft of its seal page; its 31 FY 2026 links were never uploaded.
		if any('editor-transparency-seal' in str(e[1].get('page') or '').lower() for e in by.values()):
			continue
		entry = by.get('else1') or by.get('extra') or by.get('else2') or by.get('about')
		seen = 2 if ('extra' in by or ('else1' in by and 'else2' in by)) else 1
		# Item I's pages (passes/about, scripts/fetch_about.py): found from the home page's HTML, the sitemap and the home page in a browser.
		if 'about' in by:
			seen = 2 if len(by['about'][1].get('passes') or []) >= 2 else 1
		if key in docs:  # already found off the seal page by the seal readings
			seen = 2
		docs[key] = ('E', clean(entry[1], 'E', seen, entry[2]))
	s_else = {'titles': [t for _, (_, ss, _) in reads for t in ss.get('E', {}).get('titles', [])], 'pending': False}
	keys = set(s1) | set(s2) | {k for k, _ in docs.values()}
	if any(k == 'E' for k, _ in docs.values()):
		s1.setdefault('E', {'titles': [], 'pending': False})['titles'] += [t for t in s_else['titles'] if t not in s1['E']['titles']]
	sections = []
	for k in sorted(keys, key=lambda k: ORDER.index(k) if k in ORDER else 99):
		heads = (s1.get(k, {}).get('titles') or []) + [t for t in (s2.get(k, {}).get('titles') or []) if t not in (s1.get(k, {}).get('titles') or [])]
		ds = [d for kk, d in docs.values() if kk == k]
		sections.append({
			'no': k, 'title': TITLES.get(k, k), 'heading': heads[:3],
			'pending': not ds and (s1.get(k, {}).get('pending', False) or s2.get(k, {}).get('pending', False)),
			'documents': ds,
		})
	return {
		'reachable': bool(d1.get('reachable', True)) and bool(d2.get('reachable', True)),
		'page': d1.get('page') or d2.get('page'),
		'notes': [n for n in (d1.get('note'), d2.get('note'), *notes_else) if n],
		'sections': sections,
	}


def parliament():
	"""The saved copy of Parliament's page, filed by each file's own name."""
	html = (HERE / 'passes/parliament-2026-12-01.html').read_text()
	links = sorted({h for h in re.findall(r'href=["\']([^"\']+)["\']', html) if re.search(r'\.pdf($|\?)|drive\.google', h, re.I)})
	FAR = {'1': 'Statement of appropriations, allotments, obligations, disbursements and balances', '2': 'Statement of approved budget, utilizations, disbursements and balances',
	       '3': 'Aging of due and demandable obligations', '4': 'Monthly report of disbursements', '5': 'Quarterly report of revenue and other receipts'}
	docs = {k: [] for k in ('II', 'III', 'V')}
	for u in links:
		f = u.split('/')[-1]
		y = re.search(r'(20\d\d)', f)
		fy = int(y[1]) if y else None
		if 'drive.google' in u:
			docs['II'].append({'label': 'III. Annual Reports — a Google Drive file the page gives no name', 'url': u, 'kind': 'other'})
		elif m := re.match(r'FAR-(\d)-(20\d\d)', f):
			docs['II'].append({'label': f'FAR No. {m[1]} ({FAR[m[1]]}), FY {m[2]}', 'url': u, 'fy': fy, 'kind': f'far{m[1]}'})
		elif m := re.match(r'BAR-1-(20\d\d)', f):
			docs['II'].append({'label': f'BAR No. 1 (Quarterly physical report of operation), FY {m[1]}', 'url': u, 'fy': fy, 'kind': 'bar1'})
		elif f.startswith('Approved-Budget'):
			docs['III'].append({'label': f'Approved budget, FY {fy}', 'url': u, 'fy': fy, 'kind': 'budget'})
		elif f.startswith('Corresponding-Targets'):
			docs['III'].append({'label': f'Corresponding targets, FY {fy}', 'url': u, 'fy': fy, 'kind': 'targets'})
		elif f.startswith('APP'):
			kind = 'CSE and non-CSE' if 'CSE-AND' in f else 'non-CSE' if 'NON-CSE' in f else 'CSE' if 'CSE' in f else ''
			docs['V'].append({'label': f'Annual procurement plan{" (" + kind + ")" if kind else ""}, FY {fy}', 'url': u, 'fy': fy, 'kind': 'app'})
	for k in docs:
		docs[k].sort(key=lambda d: (-(d.get('fy') or 0), d['label']))
		for d in docs[k]:
			d['seen'] = 2
	return {
		'reachable': False,
		'page': 'https://parliament.bangsamoro.gov.ph/transparency-seal/',
		'notes': [
			'Read from the page as it stood on 1 December 2026. Later that day the whole site put up a "Checking your browser" human check, which this was not allowed past, so the documents could not be opened again.',
			'The page lists FAR No. 4 for FY 2020, but its link opens FAR No. 3 for FY 2020, so no FY 2020 FAR No. 4 is posted. Several "(Quarterly Physical Report of Operation)" links under FY 2021, 2020 and 2019 open the FY 2022 BAR No. 1. FY 2023’s annual reports say "Updating…".',
		],
		'sections': [{'no': k, 'title': TITLES[k], 'heading': [], 'pending': False, 'documents': v} for k, v in docs.items()],
	}


def status(url):
	m = re.search(r'drive\.google\.com/(?:file/d/|open\?id=)([\w-]{20,})', url)
	probe = f'https://drive.google.com/file/d/{m[1]}/view' if m else url
	for _ in range(2):
		try:
			req = urllib.request.Request(probe, headers=UA)
			with urllib.request.urlopen(req, timeout=40) as r:
				return r.status
		except urllib.error.HTTPError as e:
			return e.code
		except OSError:
			continue
	return None


def main():
	offices = json.loads((HERE / 'offices.json').read_text())['offices']
	slug = {(o['acronym'] or ('WALI' if 'Wali' in o['name'] else 'PARLIAMENT')).upper(): o for o in offices}
	names = sorted({p.stem for n in ('1', '2', 'else1', 'else2', 'extra', 'about') for p in (HERE / f'passes/{n}').glob('*.json')})
	OUT.mkdir(exist_ok=True)
	written = {}
	for ac in names:
		p1, p2 = HERE / f'passes/1/{ac}.json', HERE / f'passes/2/{ac}.json'
		data = parliament() if ac == 'PARLIAMENT' else merge(ac, p1 if p1.exists() else None, p2 if p2.exists() else None)
		o = slug.get(ac, {})
		data = {'office': {'acronym': o.get('acronym') or ac.title(), 'slug': o.get('slug'), 'name': o.get('name'), 'site': o.get('site')}, 'checked': datetime.date.today().isoformat(), **data}
		written[ac] = data
	if '--no-check' not in sys.argv:
		# Parliament's site turns every request away now, so its links are not checked.
		urls = sorted({d['url'] for data in written.values() for s in data['sections'] for d in s['documents'] if 'parliament.bangsamoro' not in d['url']})
		with cf.ThreadPoolExecutor(12) as ex:
			codes = dict(zip(urls, ex.map(status, urls)))
		for ac, data in written.items():
			for s in data['sections']:
				for d in s['documents']:
					c = codes.get(d['url'])
					if c in (404, 410):
						d['dead'] = True
					elif c in (401, 403) and 'google.com' in d['url']:
						d['login'] = True
		bad = sum(1 for c in codes.values() if c in (404, 410))
		print(f'checked {len(codes)} links: {bad} dead, {sum(1 for c in codes.values() if c in (401, 403))} need a sign-in or refuse, {sum(1 for c in codes.values() if c is None)} did not answer')
	# One line per office, for the Brain and the assistant, which take their data as imports rather than reading folders.
	summary = []
	for ac, data in written.items():
		docs = [d for sec in data['sections'] for d in sec['documents']]
		summary.append({
			'slug': ac.lower(), 'acronym': data['office']['acronym'], 'name': data['office']['name'], 'documents': len(docs),
			'posted': sum(1 for sec in data['sections'] if sec['no'] in TITLES and sec['no'] not in ('other', 'E') and any(not d.get('dead') for d in sec['documents'])),
			'elsewhere': sum(len(sec['documents']) for sec in data['sections'] if sec['no'] == 'E'),
			'dead': sum(1 for d in docs if d.get('dead')),
		})
	(HERE / 'summary.json').write_text(json.dumps({'checked': datetime.date.today().isoformat(), 'offices': summary}, ensure_ascii=False, indent=1) + '\n')
	for ac, data in written.items():
		(OUT / f'{ac.lower()}.json').write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n')
		n = sum(len(s['documents']) for s in data['sections'])
		one = sum(1 for s in data['sections'] for d in s['documents'] if d['seen'] == 1)
		print(f'{ac:11} {n:4} documents ({one} seen by one pass only), {len(data["sections"])} sections')


if __name__ == '__main__':
	main()
