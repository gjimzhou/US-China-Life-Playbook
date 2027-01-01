"""Check the generated public artifact and source links before deployment."""
from pathlib import Path
from urllib.parse import unquote, urlsplit
import json
import re

root = Path(__file__).resolve().parents[1]
assets = list((root / '_site').glob('data.*.json'))
assert len(assets) == 1, 'Expected one versioned content bundle'
docs = json.loads(assets[0].read_text())
by_path = {d['path']: d for d in docs}
assert 'HOME.md' in by_path and len(by_path) == len(docs)
errors = []
for doc in docs:
    sections = doc['sections']
    ids = [s['id'] for s in sections]
    if len(ids) != len(set(ids)):
        errors.append(f'Duplicate anchors: {doc["path"]}')
    routes = [a for s in sections for a in [s['id'], *s['aliases']]]
    if len(routes) != len(set(routes)):
        errors.append(f'Ambiguous section routes: {doc["path"]}')
    for section in sections:
        for label, href in re.findall(r'\[([^\]]+)\]\(([^)]+)\)', section['markdown']):
            url = urlsplit(href)
            if url.scheme or url.netloc:
                continue
            source = root / doc['path']
            target = (source.parent / unquote(url.path)).resolve() if url.path else source
            if not target.is_relative_to(root):
                errors.append(f'Missing relative link: {doc["path"]} -> {href}')
                continue
            relative = target.relative_to(root).as_posix()
            if not target.is_file():
                public_target = root / '_site' / relative
                if relative.startswith('downloads/') and public_target.is_file():
                    continue
                errors.append(f'Missing relative link: {doc["path"]} -> {href}')
                continue
            if url.fragment and relative in by_path:
                anchors = {s['id'] for s in by_path[relative]['sections']}
                aliases = {a for s in by_path[relative]['sections'] for a in s['aliases']}
                if unquote(url.fragment) not in anchors | aliases:
                    errors.append(f'Missing fragment: {doc["path"]} -> {href}')
    for line in (root / doc['path']).read_text().splitlines():
        if re.match(r'^#{1,6}\s', line) and re.search(r'[A-Za-z]{3}', line) and not re.search(r'[\u4e00-\u9fff]', line):
            errors.append(f'Untranslated heading: {doc["path"]}: {line}')
expected_exports = [
    'US-China-Life-Playbook.epub',
    'US-China-Life-Playbook.pdf',
    'US-China-Life-Playbook.docx',
    'US-China-Life-Playbook.html',
    'US-China-Life-Playbook.md',
    'US-China-Life-Playbook-source-markdown.zip',
    'manifest.json',
    'SHA256SUMS.txt',
]
assert 'DOWNLOADS.md' in by_path, 'Downloads page missing from content bundle'
for name in expected_exports:
    p = root / '_site' / 'downloads' / name
    if not p.is_file() or p.stat().st_size == 0:
        errors.append(f'Missing export: downloads/{name}')
app = (root / '_site/app.js').read_text()
assert repr(assets[0].name) in app, 'App and content bundle must use the same version'
assert "fetch('data.json')" not in app, 'Unversioned content request'
assert not errors, '\n'.join(errors)
version = (root / 'VERSION').read_text().strip()
manifest = json.loads((root / '_site/downloads/manifest.json').read_text())
assert manifest.get('version') == version, 'Export release version mismatch'
assert f'离线阅读版 {version}' in (root / '_site/downloads/US-China-Life-Playbook.md').read_text()
assert version in (root / 'HOME.md').read_text() and version in (root / 'DOWNLOADS.md').read_text(), 'Reader release label mismatch'
print(f'Validated {len(docs)} documents: relative links, fragments, unique anchors, Chinese headings and content version')

# Reader utility assets and RSS must be part of the public artifact.
from xml.etree import ElementTree as ET
for name in ['reader.js', 'services.json', 'updates.json', 'content-ids.json', 'feed.xml']:
    assert (root / '_site' / name).is_file(), f'Missing reader artifact: {name}'
feed = ET.parse(root / '_site/feed.xml')
assert feed.findall('./channel/item'), 'Missing curated feed entries'
assert 'application/rss+xml' in (root / '_site/index.html').read_text()
assert all(d.get('contentId') and all(s.get('contentId') for s in d['sections']) for d in docs)

# Every stable share URL must contain its own readable text and SEO metadata.
from html.parser import HTMLParser
class StaticLinks(HTMLParser):
    def __init__(self): super().__init__(); self.links=[]; self.ids=set()
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if 'id' in a:self.ids.add(a['id'])
        if tag=='a' and a.get('href'):self.links.append(a['href'])
for d in docs:
    page=root/'_site/read'/(d['contentId']+'.html')
    text=page.read_text();parser=StaticLinks();parser.feed(text)
    assert '<article>' in text and 'og:title' in text and 'rel="canonical"' in text
    assert all(s['contentId'] in parser.ids for s in d['sections'])
    for href in parser.links:
        u=urlsplit(href)
        if u.scheme or u.netloc:continue
        target=(page.parent/unquote(u.path)).resolve() if u.path else page
        assert target.exists(), f'Missing static target: {page} -> {href}'
        if u.fragment and target.suffix=='.html' and target.name!='index.html':
            p=StaticLinks();p.feed(target.read_text());assert unquote(u.fragment) in p.ids, href
for name in ['tools.js','task-ids.json','reading-paths.json','offline.html','offline.js','sw.js','offline-catalog.json','sitemap.xml']:
    assert (root/'_site'/name).is_file(), name
paths=json.loads((root/'_site/reading-paths.json').read_text())
assert all(i in {d['contentId'] for d in docs} for p in paths for i in p['contentIds'])
print('Validated stable static pages, section links, offline assets and reading paths')

# Publication boundaries: notices, canonical identities, excerpt-only RSS and reader-only archives.
from reader_features import BASE
import zipfile
rights = by_path['COPYRIGHT.md']['contentId']
for page in [*(root/'_site').glob('*.html'), *(root/'_site/read').glob('*.html')]:
    text = page.read_text()
    assert 'class="copyright"' in text and rights + '.html' in text, f'Missing rights notice: {page}'
for d in docs:
    text = (root/'_site/read'/(d['contentId']+'.html')).read_text()
    assert f'rel="canonical" href="{BASE}read/{d["contentId"]}.html"' in text
    assert '引用本章' in text
entries = json.loads((root/'updates/entries.json').read_text())
assert sorted(i.findtext('description') for i in feed.findall('./channel/item')) == sorted(e['summary'] for e in entries)
assert not any(d['path'].startswith(('docs/', 'drafts/')) for d in docs)
sitemap = ET.parse(root/'_site/sitemap.xml')
ns = {'s': 'http://www.sitemaps.org/schemas/sitemap/0.9'}
assert {i.text for i in sitemap.findall('.//s:loc', ns)} == {BASE+'read/'+d['contentId']+'.html' for d in docs}
with zipfile.ZipFile(root/'_site/downloads/US-China-Life-Playbook-source-markdown.zip') as archive:
    assert {'LICENSE', 'LICENSING.md', 'COPYRIGHT.md'} <= set(archive.namelist())
    assert not any(p.startswith(('docs/', 'drafts/', '.github/', '_')) for p in archive.namelist())
text = (root/'_site/downloads/US-China-Life-Playbook.md').read_text()
assert '© 2026 Junliang Zhou' in text and '历史有效许可继续适用' in text
assert 'prior grants' in manifest['license']
print('Validated copyright notices, exact canonical URLs, RSS summaries and export boundaries')

# The web renderer and Pandoc differ on lists that immediately follow prose.
# Compare the final HTML download with every article in the export, before publishing.
from collections import Counter
from build_exports import doc_anchor, export_paths


class Structure(HTMLParser):
    def __init__(self, single=False):
        super().__init__()
        self.single = single
        self.counts = {}
        self.current = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if self.single and tag == 'article':
            self.current = 'article'
        elif not self.single and tag == 'h1' and attrs.get('id', '').startswith('doc-'):
            self.current = attrs['id']
        if self.current:
            counts = self.counts.setdefault(self.current, Counter())
            if tag in ('li', 'table', 'th', 'td', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'):
                counts[tag] += 1
            elif tag == 'input' and attrs.get('type') == 'checkbox':
                counts['boxes'] += 1

    def handle_endtag(self, tag):
        if self.single and tag == 'article':
            self.current = None


combined = Structure()
combined.feed((root / '_site/downloads/US-China-Life-Playbook.html').read_text())
assert set(combined.counts) == {doc_anchor(path) for path in export_paths()}
for path in export_paths():
    standalone = Structure(single=True)
    page = root / '_site/read' / (by_path[path]['contentId'] + '.html')
    standalone.feed(page.read_text())
    expected = standalone.counts['article']
    actual = combined.counts[doc_anchor(path)]
    assert expected == actual, f'Exported reader structure changed for {path}: {expected} vs {actual}'
print('Checked exported headings, tables, list items and checkboxes', sum(combined.counts.values(), Counter()))
