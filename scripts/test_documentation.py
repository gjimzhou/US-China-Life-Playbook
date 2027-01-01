"""Keep public entry points, their local links and the reader inventory in sync."""
import re
import unittest
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
INDEXES = {
    "docs/README.md": ("docs/reader", "docs/releases"),
    "docs/maintenance/README.md": ("docs/maintenance",),
    "docs/audits/README.md": ("docs/audits",),
}


def relative_links(page):
    """Resolve inline Markdown file links. Reader section anchors run in check_site."""
    for href in re.findall(r'\]\(([^\s)]+)\)', page.read_text(encoding="utf-8")):
        url = urlsplit(href)
        if url.scheme or url.netloc or not url.path:
            continue
        yield (page.parent / unquote(url.path)).resolve()


class Documentation(unittest.TestCase):
    def test_directory_inventory(self):
        catalog = set(relative_links(ROOT / 'CONTENTS.md'))
        counts = []
        for folder in ('book', 'checklists'):
            pages = set((ROOT / folder).glob('*.md'))
            self.assertTrue(pages)
            self.assertEqual(pages, {p for p in catalog if p.parent == ROOT / folder})
            counts.append(len(pages))
        for name in ('README.md', 'HOME.md'):
            with self.subTest(page=name):
                text = (ROOT / name).read_text(encoding="utf-8")
                stated = re.findall(r'(\d+)\s*章(?:正文)?[、，与及\s]+(\d+)\s*(?:页|份)清单', text)
                self.assertEqual(stated, [tuple(map(str, counts))])

    def test_manuals_are_indexed(self):
        for index, folders in INDEXES.items():
            page = ROOT / index
            listed = set(relative_links(page))
            for folder in folders:
                with self.subTest(index=index, folder=folder):
                    self.assertFalse(set((ROOT / folder).glob('*.md')) - listed - {page})

    def test_navigation_targets(self):
        pages = ['README.md', 'HOME.md', 'CONTENTS.md', 'CONTRIBUTING.md', 'AGENTS.md',
                 'references/editorial-status.md', 'maintenance/reviews/README.md']
        for page in [*(ROOT / name for name in pages), *(ROOT / 'docs').rglob('*.md')]:
            for target in relative_links(page):
                if target.parent == ROOT / 'downloads':
                    continue  # Generated files are checked after export.
                with self.subTest(page=page.relative_to(ROOT), target=target):
                    self.assertTrue(target.is_relative_to(ROOT) and target.is_file())


if __name__ == '__main__':
    unittest.main()
