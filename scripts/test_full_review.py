"""Language regression checks. Editorial judgement and source review stay separate."""
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CHINESE = re.compile(r"[\u3400-\u9fff]")
PAGES = sorted(p for folder in ("book", "checklists") for p in (ROOT / folder).glob("*.md"))


class EditorialTests(unittest.TestCase):
    def test_standalone_reading(self):
        """Every heading and stand-alone English speech block has a Chinese cue."""
        for path in PAGES:
            previous = ""
            for number, raw in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
                line = re.sub(r"\]\([^)]+\)", "]", raw).strip(" >")
                if not line:
                    continue
                where = f"{path.name}:{number}"
                if line.startswith("#"):
                    self.assertRegex(line, CHINESE, where)
                if not CHINESE.search(line) and re.search(r"(?:[A-Za-z]+\s+){3}", line):
                    self.assertRegex(previous, CHINESE, where)
                self.assertNotRegex(line, r"现场人(?!员|身)|远程人(?!员)|完成信号|完成节点|全部搞定|重开订单", where)
                previous = line

    def test_route_advice_remains_labelled_in_search(self):
        text = (ROOT / "checklists/action-plans.md").read_text(encoding="utf-8")
        self.assertIn("> **内容性质：办事与交接建议。**", text.split("## ", 1)[0])

    def test_v2_review_inventory(self):
        """Historical snapshot. Later additions do not change the audit denominator."""
        report = (ROOT / "docs/audits/v2-full-language-2027-01-01.md").read_text(encoding="utf-8")
        rows = re.findall(
            r"^\| \[.+?\]\(\.\./\.\./([^)]+)\) \| (\d+) \| (\d+) \| (\d+) \|", report, re.M
        )
        self.assertEqual(len(rows), 115)
        self.assertEqual(len({p for p, *_ in rows}), 115)
        self.assertEqual(sum(p.startswith("book/") for p, *_ in rows), 40)
        self.assertEqual(sum(p.startswith("checklists/") for p, *_ in rows), 62)
        self.assertEqual(sum(int(r[1]) for r in rows), 1906)
        self.assertEqual(sum(int(r[2]) for r in rows), 657)
        self.assertEqual(sum(int(r[3]) for r in rows), 852)
        rules = re.findall(r"^\| (\d+) [^|]+ \|", report, re.M)
        self.assertEqual(list(map(int, rules)), list(range(1, 14)))
