"""The news, kept a week to a file (user decision): datasets/news/weeks/<Monday>.json holds that week's stories,
Monday to Sunday on Manila's clock, and datasets/news/index.json what is about all of them (the note, the day the
record starts, the stories struck as off-topic). Nothing is deleted; the page shows the newest week and hides the
rest. load() hands a script the whole record as one dict, and save() splits it again.

    python3 -I datasets/news/scripts/store.py               # the self-check
    python3 -I datasets/news/scripts/store.py add <folder>  # bring in what a copy of datasets/news has and this has not

The national pages (national.json, a rolling week of what is not about the region) are fetch_news.ts's own file.
"""
import json, os, sys
from datetime import datetime, timedelta, timezone

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
WEEKS = os.path.join(ROOT, 'weeks')
BRAIN = os.path.join(ROOT, '..', '..', 'packages', 'ai', 'src', 'news-weeks.ts')
INDEX = os.path.join(ROOT, 'index.json')
MANILA = timezone(timedelta(hours=8))

def monday(iso):
    d = datetime.fromisoformat(iso.replace('Z', '+00:00')).astimezone(MANILA).date()
    return (d - timedelta(days=d.weekday())).isoformat()

def _write(path, obj):
    text = obj if isinstance(obj, str) else json.dumps(obj, indent=1, ensure_ascii=False) + '\n'
    if not os.path.exists(path) or open(path).read() != text:
        open(path, 'w').write(text)

def load(root=ROOT):
    data = json.load(open(os.path.join(root, 'index.json')))
    data['items'] = []
    for f in sorted(os.listdir(os.path.join(root, 'weeks'))):
        if f.endswith('.json'):
            data['items'] += json.load(open(os.path.join(root, 'weeks', f)))['items']
    data['items'].sort(key=lambda i: i.get('published_at') or '', reverse=True)
    return data

def merge(items):
    """One story per address. A Google News copy whose link resolve_links.py swapped for the outlet's can land on a
    story the outlet's own feed already brought: the copy with the outlet's teaser stays, and keeps the other's
    Google link as `via`, so the fetch still knows it."""
    groups = {}
    for item in items:
        groups.setdefault(item['url'], []).append(item)
    out = []
    for group in groups.values():
        best = max(group, key=lambda i: len(i.get('summary') or ''))
        via = next((i['via'] for i in group if i.get('via')), None)
        if via and not best.get('via'):
            best['via'] = via
        out.append(best)
    return out

def add(data, fetched):
    """What a scheduled fetch found, put into the record as it is on main by the time it finishes. An editor may have struck
    or restored a story meanwhile, which a merge of the files' lines cannot settle: what main says of a story stands,
    and only stories it does not have come in."""
    known = {u for i in data['items'] + data.get('dropped', []) for u in (i['url'], i.get('via')) if u}
    new = lambda i: i['url'] not in known and i.get('via') not in known
    data['items'] += [i for i in fetched['items'] if new(i)]
    data['dropped'] = data.get('dropped', []) + [i for i in fetched.get('dropped', []) if new(i)]
    for k in ('generatedAt', 'feedErrors', 'note'):
        if k in fetched:
            data[k] = fetched[k]

def save(data):
    os.makedirs(WEEKS, exist_ok=True)
    data['items'] = merge(data['items'])
    weeks = {}
    for item in data['items']:
        weeks.setdefault(monday(item['published_at']), []).append(item)
    for week, items in weeks.items():
        items.sort(key=lambda i: i.get('published_at') or '', reverse=True)
        _write(os.path.join(WEEKS, f'{week}.json'), {'week': week, 'items': items})
    # A week whose stories all moved (a Monday story re-dated to Sunday) or were struck would come back from its old file.
    for f in os.listdir(WEEKS):
        if f.endswith('.json') and f[:-5] not in weeks:
            os.remove(os.path.join(WEEKS, f))
    index = {k: v for k, v in data.items() if k != 'items'}
    index['weeks'] = sorted(weeks, reverse=True)
    _write(INDEX, index)
    _write(BRAIN, brain(sorted(weeks)))

def brain(weeks):
    """The assistant's imports, one a week, so a new Monday reaches it without anyone adding a line."""
    ident = lambda w: 'week' + w.replace('-', '')
    return '\n'.join([
        '/* Written by datasets/news/scripts/store.py: every week of the news, imported so it is bundled wherever the assistant runs. */',
        *(f"import {ident(w)} from '../../../datasets/news/weeks/{w}.json'" for w in weeks),
        '', 'export const NEWS_WEEKS: Record<string, unknown> = {',
        *(f"\t'{w}': {ident(w)}," for w in weeks), '}', ''])

if __name__ == '__main__' and sys.argv[1:2] == ['add']:
    data = load()
    before = len(data['items'])
    add(data, load(sys.argv[2])); save(data)
    # The national pages are the fetch's alone (no editor strikes them): the newest fetch's copy stands.
    fetched = os.path.join(sys.argv[2], 'national.json')
    if os.path.exists(fetched): _write(os.path.join(ROOT, 'national.json'), open(fetched).read())
    print(f"{len(data['items']) - before} new stories")
elif __name__ == '__main__':
    # Self-check: what load() reads, save() writes back unchanged, and every story sits in its own week's file.
    before = {f: open(os.path.join(WEEKS, f)).read() for f in os.listdir(WEEKS)}
    data = load(); save(data)
    assert before == {f: open(os.path.join(WEEKS, f)).read() for f in os.listdir(WEEKS)}, 'a load and save changed the files'
    for f in before:
        assert all(monday(i['published_at']) == f[:-5] for i in json.load(open(os.path.join(WEEKS, f)))['items']), f
    assert len({i['url'] for i in data['items']}) == len(data['items']), 'two stories share an address'
    a, b = {'url': 'u', 'summary': '', 'via': 'g'}, {'url': 'u', 'summary': 'teaser'}
    assert merge([a, b]) == [{'url': 'u', 'summary': 'teaser', 'via': 'g'}], 'merge keeps the teaser and the Google link'
    # Struck by an editor on main ('s') and restored there ('r') while a fetch that started earlier still has them the other way round.
    main = {'items': [{'url': 'r'}], 'dropped': [{'url': 's', 'via': 'g/s'}]}
    add(main, {'items': [{'url': 's'}, {'url': 'n'}, {'url': 'other', 'via': 'g/s'}], 'dropped': [{'url': 'r'}, {'url': 'q'}], 'generatedAt': 'now'})
    assert main == {'items': [{'url': 'r'}, {'url': 'n'}], 'dropped': [{'url': 's', 'via': 'g/s'}, {'url': 'q'}], 'generatedAt': 'now'}, 'main wins over the fetch'
    print('ok:', len(data['items']), 'stories in', len(before), 'weeks')
