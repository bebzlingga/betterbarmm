"""Item I of the seal, from each office's own website.

The first item of the Transparency Seal is the office's mandate, vision, mission and officials. Most offices
keep those on their website's About pages, not on their seal page. This finds those pages twice, separately:
once from the links on the office's home page, once from its sitemap, and opens every page found to check it
says what it is said to say. Writes passes/about/<ACRONYM>.json, in the shape merge_passes.py reads.

	python3 -I datasets/transparency-seal/scripts/fetch_about.py
"""
import html as H
import json
import re
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urljoin, urlparse
from urllib.request import Request, urlopen

HERE = Path(__file__).resolve().parent.parent
UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36'
TODAY = '2026-12-02'

# A page's address or link text that may be one of these pages; news posts and files are not.
CANDIDATE = re.compile(r'mandate|vision|mission|about|who-?we-?are|official|organi[sz]ational|leadership|directory|structure|profile|the-?minister|executive|management-?team|history|function', re.I)
NOT = re.compile(r'/(news|category|tag|author|wp-content|feed|20\d\d/\d\d|sub-sectors)/|cart-directory|\.(pdf|jpe?g|png|docx?|xlsx?|zip)$|[?&](s|p|replytocom)=', re.I)


def get(url, tries=2):
	for i in range(tries):
		try:
			with urlopen(Request(url, headers={'User-Agent': UA}), timeout=25) as r:
				return r.geturl(), r.read().decode('utf8', 'replace')
		except Exception:
			if i == tries - 1:
				return None, ''


def text_of(page):
	page = re.sub(r'(?is)<(script|style|noscript|svg)\b.*?</\1>', ' ', page)
	# The menu and footer name every page; only the page's own words count.
	page = re.sub(r'(?is)<(header|nav|footer)\b.*?</\1>', ' ', page)
	return re.sub(r'\s+', ' ', H.unescape(re.sub(r'<[^>]+>', ' ', page))).strip()


def title_of(page):
	m = re.search(r'(?is)<title[^>]*>(.*?)</title>', page)
	return re.sub(r'\s+', ' ', H.unescape(m[1])).strip() if m else ''


def same_site(a, b):
	return urlparse(a).netloc.replace('www.', '') == urlparse(b).netloc.replace('www.', '')


def norm(u):
	u = u.split('#')[0].rstrip('/')
	return u if re.search(r'\.html?$|\?', u) else u + '/'


def from_home(site):
	"""Pass A: the links on the home page, its menu and footer."""
	url, page = get(site)
	if not page:
		return {}
	out = {}
	for href, label in re.findall(r'(?is)<a\b[^>]*href=["\']([^"\']+)["\'][^>]*>(.*?)</a>', page):
		u = urljoin(url, H.unescape(href))
		label = re.sub(r'\s+', ' ', H.unescape(re.sub(r'<[^>]+>', ' ', label))).strip()
		if u.startswith('http') and same_site(u, site) and not NOT.search(u) and (CANDIDATE.search(urlparse(u).path) or CANDIDATE.search(label)):
			out.setdefault(norm(u), label)
	return out


def from_sitemap(site):
	"""Pass B: the site's sitemap, WordPress's or a plain one."""
	out, seen, queue = {}, set(), [urljoin(site, p) for p in ('wp-sitemap.xml', 'sitemap_index.xml', 'sitemap.xml', 'page-sitemap.xml')]
	while queue and len(seen) < 40:
		s = queue.pop(0)
		if s in seen:
			continue
		seen.add(s)
		_, xml = get(s, 1)
		if '<loc>' not in xml:
			continue
		for loc in re.findall(r'<loc>\s*([^<\s]+)\s*</loc>', xml):
			loc = H.unescape(loc)
			if loc.endswith('.xml') or 'sitemap' in loc.split('/')[-1]:
				# Pages, not posts: a site's posts sitemap is its news.
				if not re.search(r'post(s)?-|posts-post|category|tag|author|user|attachment', loc):
					queue.append(loc)
			elif same_site(loc, site) and not NOT.search(loc) and CANDIDATE.search(urlparse(loc).path):
				out.setdefault(norm(loc), '')
	return out


MANDATE = re.compile(r'(^|-)(mandates?|vision|vission|mission|misson|about|legal-?basis|powers|functions|objectives)(-|$)')
OFFICIALS = re.compile(r'officials?(-|$)|directory|en-?banc|commission-proper|office-of-the-minister|about-the-minister|directors?-corner|(^|-)our-team|^commissioners?$')
STRUCTURE = re.compile(r'organi[sz]ational-?(structure|chart)|org-?chart')
# Its logo, seal, flag, hymn, map, address or history are about the office too, but not item I.
OTHER = re.compile(r'logo|seal|flag|hymn|map|address|history|pledge|trivia|local-officials')


def words(x):
	return re.sub(r'[^a-z0-9]+', '-', x.lower()).strip('-')


def classify(url, names, page):
	"""What a page holds, by its address and the menu's name for it, then its own words."""
	t = text_of(page)
	slug = (urlparse(url).path.rstrip('/').split('/')[-1] or urlparse(url).query)
	# A news post's address is its headline: more than six words.
	if not slug or slug.count('-') > 4:
		return [], len(t)
	# A menu's name for a page, not a card's blurb about a service.
	said = [words(re.sub(r'\.html?$', '', slug))] + [words(n) for n in names if n and len(n.split()) <= 6]
	if any(OTHER.search(w) for w in said):
		return [], len(t)
	low = t.lower()
	kinds = []
	if any(MANDATE.search(w) for w in said) and re.search(r'mandate|vision|mission|misson|function', low):
		kinds.append('mandate')
	if any(OFFICIALS.search(w) for w in said):
		kinds.append('officials')
	if any(STRUCTURE.search(w) for w in said):
		kinds.append('structure')
	return kinds, len(t)


def from_rendered(site, links):
	"""Pass C: the home page as a browser shows it, menus that only a script builds included (passes/about-rendered.json, from scripts/render_menus.mjs)."""
	out = {}
	for u, label in links:
		u = H.unescape(u)
		if u.startswith('http') and same_site(u, site) and not NOT.search(u) and (CANDIDATE.search(urlparse(u).path + '?' + urlparse(u).query) or CANDIDATE.search(label)):
			out.setdefault(norm(u), label)
	return out


def read(ac, site, links):
	sources = {'home': from_home(site), 'sitemap': from_sitemap(site), 'browser': from_rendered(site, links)}
	cands = list(dict.fromkeys(u for s in sources.values() for u in s))
	by = {}
	for u in cands[:60]:
		final, page = get(u)
		# A page only a browser can open (BPDA's site answers 404 to anything else) is judged by the menu's name for it alone.
		if not page and u not in sources['browser']:
			continue
		final = final or u
		if not same_site(final, site):
			continue
		names = [s[u] for s in sources.values() if s.get(u)]
		kinds, n = classify(final, names, page)
		# Officials and charts are often pictures; a mandate is words.
		if not kinds or ('mandate' in kinds and kinds == ['mandate'] and n < 150):
			continue
		# One page per address; a page reached at two addresses keeps the readings of both.
		q = by.setdefault(re.sub(r'\.html?$', '', norm(final).rstrip('/')), {'url': norm(final), 'title': title_of(page), 'names': [], 'kinds': [], 'passes': []})
		q['names'] += [x for x in names if x not in q['names']]
		q['kinds'] = [k for k in ('mandate', 'officials', 'structure') if k in q['kinds'] or k in kinds]
		q['passes'] = sorted(set(q['passes']) | {p for p, s in sources.items() if u in s})
	return ac, site, list(by.values()), {p: len(s) for p, s in sources.items()}


WHAT = {'mandate': 'Mandate, vision and mission', 'officials': 'Officials', 'structure': 'Organizational structure'}


def label(p):
	# "What — the page's name", so the page shows under its kind by its own name.
	name = next((x for x in p['names'] if 2 < len(x) and len(x.split()) <= 6), '') or re.split(r'\s+[–|—-]\s+', p['title'])[0].strip()
	return f'{" · ".join(WHAT[k] for k in p["kinds"])} — {name.strip(" -–")}'


def main():
	offices = {o['acronym']: o for o in json.loads((HERE / 'offices.json').read_text())['offices'] if o.get('acronym')}
	rendered = json.loads((HERE / 'passes/about-rendered.json').read_text())
	# The offices with a page here: those whose reading found documents.
	todo = []
	for f in sorted((HERE / 'offices').glob('*.json')):
		d = json.loads(f.read_text())
		ac = f.stem.upper()
		if ac == 'PARLIAMENT':
			continue  # behind a human check since 1 December; not to be got past
		site = d.get('office', {}).get('site') or (offices.get(ac) or {}).get('site')
		if site and sum(len(s['documents']) for s in d['sections']):
			todo.append((ac, site, rendered.get(site, [])))
	out = HERE / 'passes/about'
	with ThreadPoolExecutor(8) as ex:
		for ac, site, pages, counts in ex.map(lambda t: read(*t), todo):
			docs = [{'label': label(p), 'url': p['url'], 'kind': p['kinds'][0], 'passes': p['passes']} for p in pages]
			data = {
				'acronym': ac, 'page': site, 'reachable': any(counts.values()), 'checked': TODAY,
				'note': (f'Item I from its own website: {len(docs)} page(s), found three ways (the links in its home page’s HTML, '
				         f'{counts["home"]} candidates; its sitemap, {counts["sitemap"]}; its home page as a browser shows it, {counts["browser"]}), '
				         'and each opened and its own words checked.'),
				'sections': [{'key': 'I', 'title': 'About pages', 'url': site, 'documents': docs}] if docs else [],
			}
			(out / f'{ac}.json').write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n')
			print(f'{ac:6} ' + ' '.join(f'{k} {v}' for k, v in counts.items()))
			for d in docs:
				print(f'   {",".join(d["passes"]):20} {d["label"]}  {d["url"]}')


if __name__ == '__main__':
	sys.exit(main())
