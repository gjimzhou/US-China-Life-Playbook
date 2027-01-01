"""Protect offline print layout without changing the EPUB or online checkboxes."""
import re
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import build_exports


class PrintStyles(unittest.TestCase):
    def test_task_lists_after_paragraphs(self):
        # Pandoc treats lists without a separating blank line as literal prose.
        for name in build_exports.export_paths():
            previous = ""
            for n, line in enumerate((build_exports.ROOT / name).read_text().splitlines(), 1):
                if re.match(r"^(?:- |[0-9]+\. )", line) and previous.strip():
                    self.assertRegex(previous, r"^(?:- |[0-9]+\. )", f"{name}:{n}")
                previous = line

    def test_print_tasks(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(build_exports, "WORK", Path(tmp)):
            css = build_exports.write_css().read_text()
            epub = build_exports.write_css(paged=False).read_text()
        self.assertIn("ul.task-list li > label", css)
        self.assertIn("ul.task-list li > p > label", css)
        self.assertIn("page-break-inside:avoid", css)
        self.assertIn('ul.task-list li label input[type="checkbox"]', css)
        self.assertNotIn("ul.task-list", epub)
