#!/usr/bin/env python3
"""完成后自评：校验器存截图时附一张自评表，没写完就一直提醒，写过的内容不会被覆盖。"""

import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import browser_check as bc
import validate_prototype as vp
from test_browser_check import build


def write_all(sheet, verdict='通过。默认态最先看到还差几人成团'):
    sheet.write_text(sheet.read_text(encoding='utf-8').replace('【待填】', verdict), encoding='utf-8')


class TestSelfReviewSheet(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.shots = [str(Path(self.tmp.name) / 'page-1-default.png')]

    def pending(self, name='page-prototype.html'):
        sheet, items = vp.self_review(Path(name), self.shots)
        self.sheet = sheet
        return items

    def test_new_sheet_asks_all_nine_questions(self):
        items = self.pending()
        self.assertEqual(self.sheet.name, 'page-self-review.md')
        self.assertEqual((len(items), items[0], items[-1]), (9, '主角', '符合方向'))
        text = self.sheet.read_text(encoding='utf-8')
        self.assertIn('眯起眼看默认态', text)
        self.assertIn('page-1-default.png', text)

    def test_written_sheet_is_kept_and_no_longer_pending(self):
        self.pending()
        write_all(self.sheet)
        written = self.sheet.read_text(encoding='utf-8')
        self.assertEqual(self.pending(), [])
        self.assertEqual(self.sheet.read_text(encoding='utf-8'), written)

    def test_verdict_without_evidence_does_not_count(self):
        self.pending()
        write_all(self.sheet, '通过')
        self.assertEqual(len(self.pending()), 9)

    def test_item_that_does_not_apply_needs_no_evidence(self):
        self.pending()
        write_all(self.sheet, '不适用')
        self.assertEqual(self.pending(), [])

    def test_unsolved_item_stays_pending_until_it_says_what_was_done(self):
        self.pending()
        write_all(self.sheet, '不通过。成团后底部仍写还差 1 人')
        self.assertEqual(len(self.pending()), 9)
        self.sheet.write_text(self.sheet.read_text(encoding='utf-8').replace('还差 1 人', '还差 1 人 → 已改为按人数计算'), encoding='utf-8')
        self.assertEqual(self.pending(), [])


@unittest.skipUnless(bc.find_chrome(), '未找到 Chrome / Chromium，可用 DDAPP_CHROME 指定')
class TestSelfReviewCli(unittest.TestCase):
    def test_passing_page_is_not_done_until_the_sheet_is_written(self):
        with tempfile.TemporaryDirectory() as tmp:
            page, shots = build(tmp), Path(tmp) / 'shots'
            run = lambda: subprocess.run([sys.executable, vp.__file__, str(page), '--shots', str(shots)], capture_output=True, text=True)
            first = run()
            self.assertEqual(first.returncode, 0, first.stdout)
            self.assertIn('还不能交付：自评 9 项没写', first.stdout.splitlines()[-1])
            write_all(shots / 'page-self-review.md')
            self.assertNotIn('自评', run().stdout.splitlines()[-1])


if __name__ == '__main__':
    unittest.main()
