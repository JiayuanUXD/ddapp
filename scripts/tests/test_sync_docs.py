"""版本号、场景数、状态表等派生内容必须与唯一来源一致（python3 标准库）。"""

import json
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
IS_SOURCE_REPO = (REPO_ROOT / 'README.md').exists() and (REPO_ROOT / '.claude-plugin').exists()


def run(root, *args):
    return subprocess.run([sys.executable, '-B', str(root / 'scripts/sync_docs.py'), *args],
                          capture_output=True, text=True, encoding='utf-8', timeout=60)


@unittest.skipUnless(IS_SOURCE_REPO, '只在源码仓库里检查，安装版不带 README')
class TestSyncDocs(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name) / 'ddapp'
        shutil.copytree(REPO_ROOT, self.root, ignore=shutil.ignore_patterns(
            '.git', '__pycache__', 'docs', 'fresh-media-pack.json'))

    def read(self, name):
        return (self.root / name).read_text(encoding='utf-8')

    def replace(self, name, old, new):
        text = self.read(name)
        self.assertIn(old, text)
        (self.root / name).write_text(text.replace(old, new, 1), encoding='utf-8')

    def assert_sync_fixes(self, *stale):
        """--check 指出过期的文件且不改动它们；同步之后再查就干净了。"""
        before = {name: self.read(name) for name in stale}
        done = run(self.root, '--check')
        self.assertEqual(done.returncode, 1, done.stdout + done.stderr)
        for name in stale:
            self.assertIn(name, done.stdout)
            self.assertEqual(self.read(name), before[name], '--check 不应该改文件')
        done = run(self.root)
        self.assertEqual(done.returncode, 0, done.stdout + done.stderr)
        self.assertEqual(run(self.root, '--check').returncode, 0)

    def test_repository_is_in_sync(self):
        done = run(REPO_ROOT, '--check')
        self.assertEqual(done.returncode, 0, done.stdout + done.stderr)

    def test_every_picture_is_listed_by_chinese_name(self):
        """找图不用翻索引 JSON：规范里按「中文名 `键`」列全。"""
        name = 'references/02-ui-and-biz-specs.md'
        catalog = json.loads(self.read('assets/media-catalog.json'))
        self.assertEqual([key for key in catalog['items'] if f' `{key}`' not in self.read(name)], [])
        self.assertIn('茄子 `eggplant`', self.read(name))
        self.assertNotIn('换购好物', self.read(name), '看名字要能知道图里是什么')
        del catalog['items']['eggplant'], catalog['aliases']['茄子']
        (self.root / 'assets/media-catalog.json').write_text(json.dumps(catalog, ensure_ascii=False), encoding='utf-8')
        self.assert_sync_fixes(name)
        self.assertNotIn('eggplant', self.read(name))

    def test_version_comes_from_skill_json(self):
        version = json.loads(self.read('skill.json'))['version']
        self.replace('skill.json', f'"version": "{version}"', '"version": "9.8.7"')
        others = ['SKILL.md', '.claude-plugin/plugin.json', 'assets/scenes/manifest.json', 'assets/tokens-extra.json']
        self.assert_sync_fixes(*others)
        for name in others:
            self.assertIn('9.8.7', self.read(name), name)

    def test_states_come_from_scene_scripts(self):
        self.replace('assets/scenes/cart.js', 'states: {', "states: {\n        brandNew: { label: '新增状态' },")
        self.assert_sync_fixes('assets/scenes/manifest.json', 'references/03-block-and-page-patterns.md')
        scenes = {s['id']: s for s in json.loads(self.read('assets/scenes/manifest.json'))['scenes']}
        self.assertEqual(scenes['cart']['states'][0], 'brandNew')
        row = next(l for l in self.read('references/03-block-and-page-patterns.md').splitlines() if '`--scene cart`' in l)
        self.assertIn('`brandNew` / `default`', row)
        self.assertIn('勾选/步进实时重算合计与满减', row, '状态后面的手写说明要保留')

    def test_scene_count_and_list_follow_the_manifest(self):
        manifest = json.loads(self.read('assets/scenes/manifest.json'))
        dropped = manifest['scenes'].pop()
        (self.root / 'assets/scenes/manifest.json').write_text(json.dumps(manifest, ensure_ascii=False), encoding='utf-8')
        (self.root / 'assets/scenes' / dropped['file']).unlink()
        table = self.read('references/03-block-and-page-patterns.md').splitlines(True)
        (self.root / 'references/03-block-and-page-patterns.md').write_text(
            ''.join(l for l in table if f'`--scene {dropped["id"]}`' not in l), encoding='utf-8')
        self.assert_sync_fixes('README.md', 'SKILL.md', 'skill.json', '.claude-plugin/plugin.json')
        count = len(manifest['scenes'])
        self.assertIn(f'{count} 大黄金场景', self.read('SKILL.md'))
        self.assertIn(f'{count} 个业务场景', self.read('.claude-plugin/plugin.json'))
        self.assertNotIn(f'`{dropped["id"]}`（', self.read('SKILL.md'))

    def test_shell_change_updates_counts_and_demo(self):
        self.replace('assets/prototype-shell.html', 'window.DDMC_ICONS = {', 'window.DDMC_ICONS = {"Extra":"<svg></svg>",')
        self.replace('assets/prototype-shell.html', '<body', '\n\n<body')
        self.assert_sync_fixes('README.md', 'SKILL.md', 'demo-fresh-fruit-prototype.html')
        demo = self.read('demo-fresh-fruit-prototype.html')
        self.assertIn('"Extra":"<svg></svg>"', demo)
        line = demo[:demo.index('<script id="prototype-app-script">')].count('\n') + 1
        self.assertIn(f'只读第 {line} 行之后', self.read('SKILL.md'))

    def test_problems_that_cannot_be_synced_are_named(self):
        """文档里的句子被改写、场景没登记时，要指出来而不是悄悄跳过。"""
        cases = [
            ('README.md', '个紧凑矢量图标', '枚图标', 'README.md'),
            ('references/03-block-and-page-patterns.md', '`--scene cart`', '`cart`', 'cart'),
            ('assets/scenes/manifest.json', '"file": "home.js"', '"file": "homepage.js"', 'homepage.js'),
        ]
        for name, old, new, expected in cases:
            with self.subTest(name=name):
                original = self.read(name)
                self.replace(name, old, new)
                done = run(self.root)
                self.assertEqual(done.returncode, 2, done.stdout + done.stderr)
                self.assertIn(expected, done.stderr)
                (self.root / name).write_text(original, encoding='utf-8')
        (self.root / 'assets/scenes/orphan.js').write_text('// 没登记', encoding='utf-8')
        done = run(self.root)
        self.assertEqual(done.returncode, 2)
        self.assertIn('orphan.js', done.stderr)


if __name__ == '__main__':
    unittest.main()
