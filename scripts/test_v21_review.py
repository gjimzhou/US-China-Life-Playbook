"""Check the fixed v2.1 inventory and source mapping, independent of later editions."""
from collections import Counter
from pathlib import Path
import re
import unittest

ROOT = Path(__file__).resolve().parents[1]
EDITION = ROOT / "maintenance/reviews/v2.1"
LABELS = ("核实", "修正或补充", "部分核实")
SNAPSHOT = "838305e4b8fe3c82b0ffc13a77b3e570b00d08ff"


def table_records(text):
    return [line for line in text.splitlines() if re.match(r"^\| \d+ \|", line)]


class EditionReviewTests(unittest.TestCase):
    def test_evidence_tables_and_partial_findings(self):
        index = (EDITION / "README.md").read_text(encoding="utf-8")
        pages = re.findall(
            r"^\| \[.+?\]\(([\w-]+\.md)\) \| (\d+) \| (\d+) \| (\d+) \| (\d+) \|$",
            index, re.MULTILINE,
        )
        inventory = {p.name for p in EDITION.glob("*.md")} - {"README.md", "pending.md"}
        self.assertEqual(len(pages), 115)
        self.assertEqual({row[0] for row in pages}, inventory)
        self.assertEqual(Counter(name.split("-")[0] for name in inventory),
                         {"book": 40, "list": 62, "guide": 13})
        pending, total, sections, mapped = [], Counter(), 0, 0
        for name, count, *stats in pages:
            with self.subTest(name=name):
                text = (EDITION / name).read_text(encoding="utf-8")
                claims, mapping = text.split("## 逐节对照")
                rows = table_records(claims)
                found = Counter()
                spans = {}
                for i, row in enumerate(rows, 1):
                    number, lines, status, topic, finding, sources = row[2:-2].split(" | ")
                    self.assertEqual(number, str(i))
                    self.assertTrue(topic and finding)
                    self.assertIn(status, LABELS)
                    self.assertRegex(sources, r"\]\(<https://[^<> ]+>\)")
                    first, *last = map(int, lines.split("–"))
                    spans[i] = (first, last[0] if last else first)
                    found[status] += 1
                    if status == "部分核实":
                        pending.append(row)
                self.assertEqual([found[k] for k in LABELS], list(map(int, stats)))
                self.assertIn(f"{count} 节，{len(rows)} 条记录", claims)
                total.update(found)
                segments = [line for line in mapping.splitlines() if "#L" in line]
                self.assertEqual(len(segments), int(count))
                sections += len(segments)
                previous = 0
                for line in segments:
                    self.assertIn(f"/blob/{SNAPSHOT}/", line)
                    start, end = map(int, re.search(r"#L(\d+)-L(\d+)", line).groups())
                    self.assertEqual(start, previous + 1)
                    self.assertLessEqual(start, end)
                    previous = end
                    refs = line.rsplit(" | ", 1)[-1].removesuffix(" |")
                    expected = [i for i, (a, b) in spans.items() if a <= end and b >= start]
                    if expected:
                        self.assertEqual(refs, "、".join(map(str, expected)))
                        mapped += 1
                    else:
                        self.assertIn(refs, {"仅标题", "开篇说明", "目录与导航",
                                             "清单及交接建议", "说明、建议或重复提醒"})
                self.assertTrue(all(1 <= a <= b <= previous for a, b in spans.values()))
        self.assertEqual((sections, mapped), (1906, 1575))
        self.assertEqual([total[k] for k in LABELS], [1741, 387, 80])
        self.assertEqual(pending, table_records((EDITION / "pending.md").read_text(encoding="utf-8")))
