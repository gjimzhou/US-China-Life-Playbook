"""Reader-facing worksheet contract. Build also checks actual pages and anchors."""
from pathlib import Path
import json
import unittest

from action_guides import compile_guides, WORKSHEET

ROOT = Path(__file__).resolve().parents[1]


class GuideTest(unittest.TestCase):
    def setUp(self):
        self.rows = json.loads((ROOT / 'site/action-guides.json').read_text())
        self.assertEqual(len(self.rows), 6)
        self.sections = [{'contentId': row['section'], 'title': row['title'],
                          'markdown': '[a](next.md#old) [b](next.md) [external](https://example.org/)',
                          'taskIds': ['a', 'b', 'c']} for row in self.rows]
        self.docs = [{'path': WORKSHEET, 'contentId': 'main', 'sections': [{}, *self.sections]},
                     {'path': 'checklists/next.md', 'contentId': 'next',
                      'sections': [{'id': 'new', 'aliases': ['old']}]}]

    def test_unique_destinations(self):
        cards, bundles = compile_guides(ROOT, self.docs)
        for row, bundle in zip(self.rows, json.loads(bundles), strict=True):
            self.assertIn(f'read/main.html#{row["section"]}', cards)
            self.assertEqual(bundle['pages'], ['main', 'next'])

    def test_missing_action(self):
        self.sections[0]['taskIds'].pop()
        with self.assertRaises(AssertionError):
            compile_guides(ROOT, self.docs)

    def test_anchor_validation(self):
        self.sections[0]['markdown'] = '[outdated](next.md#missing)'
        with self.assertRaises(AssertionError):
            compile_guides(ROOT, self.docs)
