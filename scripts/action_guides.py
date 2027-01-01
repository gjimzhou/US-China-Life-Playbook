"""Build both the non-JS home links and optional offline bundles from one worksheet."""
from html import escape
import json
from pathlib import PurePosixPath
import posixpath
import re
from urllib.parse import unquote, urlsplit

WORKSHEET = 'checklists/action-plans.md'


def compile_guides(root, docs):
    guides = json.loads((root / 'site/action-guides.json').read_text())
    by_path = {d['path']: d for d in docs}
    worksheet = by_path[WORKSHEET]
    sections = {s['contentId']: s for s in worksheet['sections'][1:]}
    assert len(guides) == len(sections) == len({g['key'] for g in guides})
    assert {g['section'] for g in guides} == set(sections)
    cards, bundles = [], []
    for item in guides:
        sid = item['section']
        step = sections[sid]
        assert len(step['taskIds']) == 3, step['title']
        assert re.fullmatch('[a-z]+', item['key'])
        pages = [worksheet['contentId']]
        for link in re.findall(r'\]\(([^)]+)\)', step['markdown']):
            u = urlsplit(link)
            if u.scheme or u.netloc or not u.path:
                continue
            dest = posixpath.normpath(posixpath.join(str(PurePosixPath(WORKSHEET).parent), unquote(u.path)))
            target = by_path[dest]
            if u.fragment:
                assert any(unquote(u.fragment) in [s['id'], *s['aliases']] for s in target['sections']), link
            if target['contentId'] not in pages:
                pages.append(target['contentId'])
        assert 2 <= len(pages) <= 8
        bundles.append({**{k: item[k] for k in ('key', 'title', 'section')}, 'pages': pages})
        did = worksheet['contentId']
        cards.append(f'''<a class="route-card" href="read/{did}.html#{sid}" data-reader-content="{did}" data-reader-section="{sid}">
        <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="{escape(item['icon'])}"/></svg>
        <span><strong>{escape(item['title'])}</strong><small>{escape(item['summary'])}</small></span><span aria-hidden="true">↗</span></a>''')
    return '\n'.join(cards), json.dumps(bundles, ensure_ascii=False, separators=(',', ':'))
