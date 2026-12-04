"""Take stories off the news, or put them back: what the admin's News page asks for, run by strike-news.yml.

    STRIKE_URLS='["https://…"]' STRIKE_REASON=off-topic python3 -I datasets/news/scripts/strike.py
    STRIKE_URLS='["https://…"]' STRIKE_REASON=restore   python3 -I datasets/news/scripts/strike.py

A struck story moves whole from its week's file to `dropped` in index.json, with the reason; nothing is deleted. The
fetch reads `dropped`, so it does not come back by itself. Run with `check` for the self-check.
"""
import json, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import store  # noqa: E402  the news, a week to a file

# The reasons an editor can give. The file is public, so a fixed list and no free text.
REASONS = {'off-topic': 'not about the region', 'not-news': 'not a news report', 'copy': 'a copy of another story here'}


def strike(data, urls, reason):
    """Returns how many stories moved."""
    urls = set(urls)
    dropped = data.setdefault('dropped', [])
    if reason == 'restore':
        # A story struck before whole records were kept has no date to file it under, and stays struck.
        back = [d for d in dropped if d['url'] in urls and d.get('published_at')]
        data['dropped'] = [d for d in dropped if d not in back]
        data['items'] += [{k: v for k, v in d.items() if k != 'reason'} for d in back]
        return len(back)
    gone = [i for i in data['items'] if i['url'] in urls]
    data['items'] = [i for i in data['items'] if i['url'] not in urls]
    dropped += [{**i, 'reason': REASONS[reason]} for i in gone]
    return len(gone)


if __name__ == '__main__':
    if sys.argv[1:] == ['check']:
        a, b = {'url': 'a', 'title': 'A', 'published_at': '2026-12-03T00:00:00Z'}, {'url': 'b', 'title': 'B', 'published_at': '2026-12-03T00:00:00Z'}
        d = {'items': [a, b], 'dropped': [{'url': 'old', 'title': 'Old', 'reason': 'x'}]}
        assert strike(d, ['a', 'nowhere'], 'off-topic') == 1 and d['items'] == [b]
        assert d['dropped'][1] == {**a, 'reason': 'not about the region'}
        assert strike(d, ['a', 'old'], 'restore') == 1 and d['items'] == [b, a] and [x['url'] for x in d['dropped']] == ['old']
        print('ok: strike and restore')
    else:
        urls, reason = json.loads(os.environ['STRIKE_URLS']), os.environ['STRIKE_REASON']
        if not isinstance(urls, list) or (reason != 'restore' and reason not in REASONS):
            sys.exit('STRIKE_URLS is a JSON list; STRIKE_REASON is restore or one of ' + ', '.join(REASONS))
        data = store.load()
        n = strike(data, urls, reason)
        store.save(data)
        print(f"{'restored' if reason == 'restore' else 'struck'} {n} of {len(urls)}")
