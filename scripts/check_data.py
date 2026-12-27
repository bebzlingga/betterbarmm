#!/usr/bin/env python3
"""Stop a bad data update before it is published.

Compares the datasets in the folder with the last published version (a git
commit) and fails, saying why, when:

  - a file is gone, empty or not JSON
  - records disappear: a list loses more than 5% of its records (and more than 5)
  - a total jumps: a money column moves by more than 30% while the number of
    records hardly changes, or one new amount is over 10 times the largest before
  - a date is wrong: news, an incident or a measure dated after tomorrow, a story
    filed under a week it is not from
  - a story or an incident appears twice
  - text came through broken ("undefined", "[object Object]", a garbled accent)

The news and legislation jobs run it before they commit (.github/workflows), so
a failed run leaves the site as it was and GitHub emails about it. It runs on
every push to main that changes a dataset too. A desk change that means to
remove records will be named here as well: read what it says and carry on.

Run:  python3 -I scripts/check_data.py [commit]    (default: HEAD, the last commit)
      python3 -I scripts/check_data.py --demo      (its own check)
"""
import datetime, json, os, pathlib, re, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
#: Files that turn over by nature, and the share of records they must keep: the national news is a rolling week, and
#: mphilgeps.json only the notices open on the day it was read.
ROLLING = {'datasets/news/national.json': 0.5, 'datasets/procurement/mphilgeps.json': 0}
#: What a dated record in these folders reports has already happened.
PAST = ('datasets/news/', 'datasets/accidents/', 'datasets/bills/')
WHEN = {'date', 'published', 'publishedAt', 'generatedAt', 'generated', 'as_of', 'filed'}
BROKEN = re.compile(r'\[object Object\]|^(?:undefined|NaN)$|â€|Ã[±©¡³]|ï¿½|�')


def git(*args):
	return subprocess.run(['git', '-C', str(ROOT), *args], capture_output=True, text=True)


def day(s):
	"""'2026-12-27…' or Parliament's '12/27/2026' as a date."""
	if m := re.match(r'(\d{4})-(\d\d)-(\d\d)', s):
		y, mo, d = map(int, m.groups())
	elif m := re.fullmatch(r'(\d\d)/(\d\d)/(\d{4})', s):
		mo, d, y = map(int, m.groups())
	else:
		return None
	try:
		return datetime.date(y, mo, d)
	except ValueError:
		return False  # 31 February


def lists(node, path=''):
	"""Every list of records in a file, by where it is."""
	if isinstance(node, list):
		if node and isinstance(node[0], (dict, list)):
			yield path or '(top)', node
	elif isinstance(node, dict):
		for key, child in node.items():
			yield from lists(child, f'{path}.{key}' if path else str(key))


def columns(records):
	"""The large-number columns of a list of records: each one's values."""
	out = {}
	for r in records:
		for key, v in (r.items() if isinstance(r, dict) else enumerate(r)):
			if isinstance(v, (int, float)) and not isinstance(v, bool):
				out.setdefault(key, []).append(v)
	# Money, not a year, a count or a coordinate.
	return {k: v for k, v in out.items() if max(v) >= 100_000 and not re.search(r'id$|code|psgc|lat|lon|population', str(k), re.I)}


def strings(node, key=''):
	if isinstance(node, str):
		yield key, node
	elif isinstance(node, dict):
		for k, v in node.items():
			yield from strings(v, k)
	elif isinstance(node, list):
		for v in node:
			yield from strings(v, key)


def compare(name, before, after, today):
	"""What is wrong with one file, in words. `before` is None for a new file."""
	bad = []
	if not after:
		return [f'{name}: is empty'] if before else []
	old = dict(lists(before)) if before is not None else {}
	new = dict(lists(after))
	for path, was in old.items():
		if path == 'unreadable':
			continue  # reports a script could not read: fewer is better
		now = new.get(path, [])
		keep = ROLLING.get(name, 0.95)
		# A long list that shrinks, or one of the file's own lists that empties. Short lists inside a record come and go.
		if (len(was) >= 20 and len(was) - len(now) > 5 and len(now) < len(was) * keep) or (not now and keep and '.' not in path):
			bad.append(f'{name}: {path} went from {len(was):,} records to {len(now):,}')
			continue
		if name in ROLLING or len(was) < 20 or abs(len(now) - len(was)) > len(was) * 0.1:
			continue  # too few to have a usual total, or it grew by enough to move one
		then, here = columns(was), columns(now)
		for key in then.keys() & here.keys():
			a, b = sum(then[key]), sum(here[key])
			if a and abs(b - a) > abs(a) * 0.3:
				bad.append(f'{name}: the total of {path} › {key} went from {a:,.0f} to {b:,.0f}')
			elif max(here[key]) > 10 * max(then[key]):
				bad.append(f'{name}: {path} › {key} has a new amount of {max(here[key]):,.0f}, over 10 times the largest before ({max(then[key]):,.0f})')
	if name.startswith(PAST):
		seen = {v for k, v in strings(before) if k in WHEN} if before is not None else set()
		for key, v in strings(after):
			if key in WHEN and v not in seen:
				d = day(v)
				if d is False:
					bad.append(f'{name}: {key} "{v}" is not a real date')
				elif d and d > today + datetime.timedelta(days=1):
					bad.append(f'{name}: {key} "{v}" has not happened yet')
	if m := re.fullmatch(r'datasets/news/weeks/(\d{4}-\d\d-\d\d)\.json', name):
		first = day(m[1])
		stories = after.get('items', [])
		for s in stories:
			d = day(s.get('date') or '')
			# A day either side: outlets stamp their stories in their own time zones.
			if d and not first - datetime.timedelta(days=1) <= d <= first + datetime.timedelta(days=7):
				bad.append(f'{name}: "{s["title"][:70]}" is dated {d}, not in that week')
	for path, now in new.items():
		for key in ('url', 'id'):
			ids = [r[key] for r in now if isinstance(r, dict) and isinstance(r.get(key), str)]
			had = [r[key] for r in old.get(path, []) if isinstance(r, dict) and isinstance(r.get(key), str)]
			twice = {i for i in ids if ids.count(i) > 1} if len(ids) - len(set(ids)) > len(had) - len(set(had)) else ()
			if name.startswith(PAST[:2]) and twice:
				bad.append(f'{name}: {path} repeats {len(twice)}, first {sorted(twice)[0][:90]}')
	known = {v for _, v in strings(before)} if before is not None else set()
	for key, v in strings(after):
		if v not in known and BROKEN.search(v):
			bad.append(f'{name}: broken text in {key}: "{v[:80]}"')
	return bad


def changed(base):
	out = git('diff', '--name-only', base, '--', 'datasets').stdout.split('\n')
	out += git('ls-files', '--others', '--exclude-standard', '--', 'datasets').stdout.split('\n')
	return sorted({n for n in out if n.endswith('.json')})


def main(base):
	if git('rev-parse', '--verify', '--quiet', f'{base}^{{commit}}').returncode:
		sys.exit(f'check_data: no commit called {base}')
	today, names, bad = datetime.date.today(), changed(base), []
	for name in names:
		shown = git('show', f'{base}:{name}')
		before = json.loads(shown.stdout) if shown.returncode == 0 else None
		file = ROOT / name
		if not file.exists():
			bad.append(f'{name}: is gone')
			continue
		try:
			after = json.loads(file.read_text())
		except ValueError as error:
			bad.append(f'{name}: is not JSON ({error})')
			continue
		bad += compare(name, before, after, today)
	if bad:
		more = [f'… and {len(bad) - 30} more'] if len(bad) > 30 else []
		report = '\n  - '.join(['Data check failed, nothing was published:' if os.environ.get('DATA_JOB') else 'Data check failed:', *bad[:30], *more])
		if summary := os.environ.get('GITHUB_STEP_SUMMARY'):
			with open(summary, 'a') as f:
				f.write(report + '\n')
		sys.exit(report)
	print(f'Data check passed: {len(names)} changed files against {base}')


def demo():
	today = datetime.date(2026, 12, 27)
	week = 'datasets/news/weeks/2026-12-21.json'
	story = lambda i, date='2026-12-22': {'url': f'https://x/{i}', 'title': f'Story {i}', 'date': date}
	good = {'items': [story(i) for i in range(40)]}
	says = lambda before, after, name=week: ' '.join(compare(name, before, after, today))
	assert not says(good, {'items': good['items'] + [story(99)]}), 'a new story is fine'
	assert not says(good, {'items': good['items'][3:]}), 'an editor striking 3 is fine'
	assert 'went from 40 records to 20' in says(good, {'items': good['items'][:20]})
	assert 'went from 40 records to 0' in says(good, {'other': 1})
	assert 'has not happened yet' in says(good, {'items': good['items'] + [story(99, '2027-01-05')]})
	assert 'not in that week' in says(good, {'items': good['items'] + [story(99, '2026-12-02')]})
	assert 'repeats 1' in says(good, {'items': good['items'] + [story(3)]})
	assert 'broken text' in says(good, {'items': good['items'] + [{**story(99), 'title': '[object Object]'}]})
	assert 'is empty' in says(good, {}) and not says(None, [])
	assert 'went from 7 records to 0' in says({'bills': good['items'][:7]}, {'bills': []})
	money = lambda n, x=1: {'rows': [{'name': i, 'amount': 1_000_000 * x + i} for i in range(n)]}
	name = 'datasets/public-works/mpw.json'
	assert not says(money(100), money(105), name)
	assert 'the total of rows › amount' in says(money(100), money(100, 2), name)
	typo = money(100)
	typo['rows'].append({'name': 'x', 'amount': 28_000_000})
	assert 'over 10 times' in says(money(100), typo, name) and 'total' not in says(money(100), typo, name)
	assert day('02/31/2026') is False and day('12/27/2026') == today
	print('check_data.py ok')


if __name__ == '__main__':
	demo() if '--demo' in sys.argv else main(sys.argv[1] if len(sys.argv) > 1 else 'HEAD')
