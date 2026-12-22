#!/usr/bin/env python3
"""布局方向稿（`--directions`）：新页面动手前，先用低保真线框摆出 2～3 个方向给用户选。"""

import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import browser_check as bc
import install_skill
import new_prototype as np
import validate_prototype as vp
from test_browser_behavior import CHROME, PROBE_RE, PROBE_TEMPLATE

SCRIPT = Path(np.__file__)
FILLED = """    const PAGE_TASK = '找到能马上成团的菜，三分钟内拼上';
    const DIRECTIONS = {
      a: { name: '先挑团', lead: '快成团的列表', fit: '目的明确的老用户', cost: '新用户看不懂规则', recommended: true,
        blocks: [
          { type: 'tabs', items: ['快成团', '蔬菜', '水果'] },
          { type: 'rows', title: '还差 1 人成团', items: ['云南蓝莓 125g|拼团价 9.9 元|去参团', '大连樱桃 500g|拼团价 29.9 元|去参团'] }
        ], bar: ['我的团 2 个进行中', '发起拼团'] },
      b: { name: '先挑菜', lead: '大图商品流', fit: '随便逛的人', cost: '成团进度不显眼',
        blocks: [
          { type: 'photo', title: '今晚最多人拼：麻辣小龙虾', height: 220 },
          { type: 'feed', title: '大家都在拼', items: ['手剥虾仁|2 人团 19.9 元', '宁夏菜心|2 人团 3.9 元'] }
        ] }
    };
"""


def scaffold(folder):
    return np.scaffold_directions('pin-tuan', '拼团买菜', folder)


def fill(path):
    """按示例填好两个方向，并删掉用不上的 C。"""
    content = path.read_text(encoding='utf-8')
    start = content.index('    const PAGE_TASK')
    end = content.index('    // ==== 以下不用改 ====')
    content = content[:start] + FILLED + '\n' + content[end:]
    line = next(line for line in content.splitlines(keepends=True) if line.strip().startswith('c: { label:'))
    path.write_text(content.replace(line, ''), encoding='utf-8')


class TestDirectionsScaffold(unittest.TestCase):
    def test_draft_does_not_take_the_prototype_name(self):
        with tempfile.TemporaryDirectory() as tmp:
            draft = scaffold(tmp)
            self.assertEqual(draft.name, 'pin-tuan-directions.html')
            self.assertIn('<title>拼团买菜 · 布局方向</title>', draft.read_text(encoding='utf-8'))
            self.assertEqual(np.scaffold('pin-tuan', '拼团买菜', tmp, offline=True).name, 'pin-tuan-prototype.html')
            with self.assertRaises(FileExistsError):
                scaffold(tmp)

    def test_unfilled_placeholders_fail_and_filled_draft_passes(self):
        with tempfile.TemporaryDirectory() as tmp:
            draft = scaffold(tmp)
            fresh = vp.validate_file(draft)
            self.assertEqual(len(fresh.errors), 1, fresh.errors)
            self.assertIn('【待填】', fresh.errors[0])
            fill(draft)
            self.assertEqual(vp.validate_file(draft).errors, [])

    def test_command_line_creates_the_draft_and_rejects_mixed_modes(self):
        run = lambda *args: subprocess.run([sys.executable, '-B', str(SCRIPT), *args, '--no-update-check'], capture_output=True, text=True)
        with tempfile.TemporaryDirectory() as tmp:
            done = run('pin-tuan', '--directions', '--title', '拼团买菜', '--out-dir', tmp)
            self.assertEqual(done.returncode, 0, done.stderr)
            self.assertTrue((Path(tmp) / 'pin-tuan-directions.html').exists())
            for extra in (['--scene', 'cart'], ['--pages', 'home,cart']):
                mixed = run('other', '--directions', *extra, '--out-dir', tmp)
                self.assertNotEqual(mixed.returncode, 0)
                self.assertIn('--directions', mixed.stderr)

    def test_installed_skill_carries_the_draft_starter(self):
        with tempfile.TemporaryDirectory() as tmp:
            subprocess.run([sys.executable, '-B', str(Path(install_skill.__file__)), '--target', 'claude', '--project-dir', tmp],
                           capture_output=True, text=True, check=True)
            installed = next(Path(tmp).rglob('new_prototype.py'))
            done = subprocess.run([sys.executable, '-B', str(installed), 'pin-tuan', '--directions', '--out-dir', tmp, '--no-update-check'],
                                  capture_output=True, text=True)
            self.assertEqual(done.returncode, 0, done.stderr)


@unittest.skipUnless(CHROME, '未找到 Chrome / Chromium，可用 DDAPP_CHROME 指定')
class TestDirectionsInBrowser(unittest.TestCase):
    def test_compare_view_shows_every_direction_and_opens_one(self):
        with tempfile.TemporaryDirectory() as tmp:
            draft = scaffold(tmp)
            fill(draft)
            head, _, tail = draft.read_text(encoding='utf-8').rpartition('</body>')
            draft.write_text(head + PROBE_TEMPLATE.replace('%s', """
              const cards = $$('[data-direction]', root), box = root.getBoundingClientRect();
              const out = { cards: cards.map(el => el.dataset.direction), task: root.textContent.includes('三分钟内拼上'),
                facts: ['快成团的列表', '目的明确的老用户', '新用户看不懂规则', '推荐'].every(text => cards[0].textContent.includes(text)),
                previews: cards.every(el => el.querySelectorAll('[data-ddmc-block]').length >= 2),
                oneScreen: cards.every(el => el.getBoundingClientRect().bottom <= box.bottom) };
              cards[1].click(); await wait(80);
              out.opened = [$('[data-ddmc-block]', root) !== null, root.textContent.includes('今晚最多人拼'), $$('[data-direction]', root).length];
              $('button', root).click(); await wait(80);
              out.back = $$('[data-direction]', root).length;
              return out;
            """) + tail, encoding='utf-8')
            stdout, stderr = bc.run_chrome(['--window-size=1200,1000', '--virtual-time-budget=8000', '--dump-dom'], draft.as_uri(), 60)
        match = PROBE_RE.search(stdout)
        self.assertTrue(match, stderr[-400:])
        self.assertEqual(json.loads(match[1]), {'cards': ['a', 'b'], 'task': True, 'facts': True, 'previews': True, 'oneScreen': True,
                                                'opened': [True, True, 0], 'back': 2})

    def test_filled_draft_passes_the_browser_check(self):
        with tempfile.TemporaryDirectory() as tmp:
            draft = scaffold(tmp)
            fill(draft)
            result = vp.validate_file(draft)
            vp.add_browser_result(draft, result, None, None)
        self.assertEqual(result.errors, [])


if __name__ == '__main__':
    unittest.main()
