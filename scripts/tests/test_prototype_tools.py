#!/usr/bin/env python3
"""校验器、脚手架与黄金场景母版的回归测试。运行：python3 -m unittest discover -s scripts/tests -v"""

import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parents[1]
REPO_ROOT = SCRIPTS_DIR.parent
sys.path.insert(0, str(SCRIPTS_DIR))

import install_skill as inst
import new_prototype as np
import update_skill as upd
import validate_prototype as vp

DEMO = REPO_ROOT / 'demo-fresh-fruit-prototype.html'
SHELL = REPO_ROOT / 'assets' / 'prototype-shell.html'
ANCHOR = 'DDMC.setupPrototype({'


def inject(content, snippet):
    return content.replace(ANCHOR, snippet + '\n    ' + ANCHOR, 1)


class TestValidator(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.demo = DEMO.read_text(encoding='utf-8')

    def test_demo_passes(self):
        result = vp.validate_file(DEMO)
        self.assertEqual(result.errors, [])
        self.assertTrue(result.passed)

    def test_hardcoded_hex_flagged(self):
        content = inject(self.demo, 'const _bad = \'<div style="background:#fff">x</div>\';')
        result = vp.validate_content(content, 'bad.html')
        self.assertTrue(any('颜色' in e and '#fff' in e for e in result.errors))

    def test_remote_resource_flagged(self):
        content = inject(self.demo, 'const _bad = \'<img src="https://images.unsplash.com/photo-x">\';')
        result = vp.validate_content(content, 'bad.html')
        self.assertTrue(any('远程' in e for e in result.errors))

    def test_non_whitelist_spacing_flagged(self):
        content = inject(self.demo, 'const _bad = \'<div style="gap:15px">x</div>\';')
        result = vp.validate_content(content, 'bad.html')
        self.assertTrue(any('间距' in e and '15' in e for e in result.errors))

    def test_non_whitelist_radius_flagged(self):
        content = inject(self.demo, 'const _bad = \'<div style="border-radius:10px">x</div>\';')
        result = vp.validate_content(content, 'bad.html')
        self.assertTrue(any('圆角' in e and '10' in e for e in result.errors))

    def test_hardcoded_font_size_flagged(self):
        content = inject(self.demo, 'const _bad = \'<div style="font-size:13px">x</div>\';')
        result = vp.validate_content(content, 'bad.html')
        self.assertTrue(any('字号' in e and 'font-size' in e for e in result.errors))

    def test_unknown_css_var_flagged(self):
        content = inject(self.demo, 'const _bad = \'<div style="color:var(--color-text-muted-fake)">x</div>\';')
        result = vp.validate_content(content, 'bad.html')
        self.assertTrue(any('变量' in e and '--color-text-muted-fake' in e for e in result.errors))

    def test_unknown_icon_flagged(self):
        content = inject(self.demo, "const _bad = DDMC.icon('NonExistentIcon', 24);")
        result = vp.validate_content(content, 'bad.html')
        self.assertTrue(any('图标' in e and 'NonExistentIcon' in e for e in result.errors))

    def test_unknown_utility_class_flagged(self):
        content = inject(self.demo, 'const _bad = \'<div class="gap-10 p-15 type-header-15 ddmc-btn--huge">x</div>\';')
        result = vp.validate_content(content, 'bad.html')
        self.assertTrue(any('类名' in e and '.gap-10' in e for e in result.errors))
        self.assertTrue(any('类名' in e and '.p-15' in e for e in result.errors))
        self.assertTrue(any('类名' in e and '.type-header-15' in e for e in result.errors))
        self.assertTrue(any('类名' in e and '.ddmc-btn--huge' in e for e in result.errors))

    def test_solid_xxlarge_button_allowed_and_dup_singleton_warns(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = np.scaffold('btn-check', '按钮校验', tmp, scene='coupons', offline=True)
            base = path.read_text(encoding='utf-8')
        content = inject(
            base,
            'const _okBtn = \'<button class="ddmc-btn ddmc-btn--solid ddmc-btn--xxlarge">保存</button>\';'
            'function _dup(el){ el.innerHTML = \'<div data-ddmc-block="DemoHeader">1</div><div data-ddmc-block="DemoHeader">2</div>\'; }'
        )
        result = vp.validate_content(content, 'warn.html')
        self.assertEqual(result.errors, [])
        self.assertTrue(any('重复出现' in w and 'DemoHeader' in w for w in result.warnings))

    def test_missing_image_dim_on_header_backdrop_flagged(self):
        content = self.demo.replace('ddmc-image-dim', 'ddmc-no-dim')
        result = vp.validate_content(content, 'bad.html')
        self.assertTrue(any('暗黑' in e and 'ddmc-image-dim' in e for e in result.errors))

    def test_whitelist_spacing_allowed(self):
        content = inject(self.demo, 'const _ok = \'<div style="gap:12px;padding:9px;margin-right:3px">x</div>\';')
        result = vp.validate_content(content, 'ok.html')
        self.assertEqual(result.errors, [])

    def test_svg_placeholder_colors_exempt(self):
        content = inject(self.demo, 'const _p = "data:image/svg+xml,<svg fill=\'#FFE9E9\'></svg>";')
        result = vp.validate_content(content, 'ok.html')
        self.assertFalse(any('颜色' in e for e in result.errors))

    def test_few_states_flagged(self):
        content = self.demo
        for label in ['已领双券抵扣态', '已满49免运费态', '优惠明细半屏展开态']:
            content = re.sub(r"\w+: \{ label: '" + label + r"' \},?\n?", '', content)
        result = vp.validate_content(content, 'bad.html')
        self.assertTrue(any('状态' in e for e in result.errors))

    def test_missing_block_attr_flagged(self):
        content = self.demo.replace('data-ddmc-block', 'data-x-block')
        result = vp.validate_content(content, 'bad.html')
        self.assertTrue(any('楼层' in e for e in result.errors))

    def test_missing_shell_markers_flagged(self):
        result = vp.validate_content('<html><body>hello</body></html>', 'bad.html')
        self.assertTrue(any('母版' in e for e in result.errors))

    def test_unchanged_title_warns_only(self):
        content = re.sub(r'<title>.*?</title>', '<title>叮咚高保真原型</title>', self.demo, count=1)
        result = vp.validate_content(content, 'ok.html')
        self.assertTrue(result.passed)
        self.assertTrue(any('标题' in w for w in result.warnings))

    def test_cli_exit_codes(self):
        ok = subprocess.run([sys.executable, str(SCRIPTS_DIR / 'validate_prototype.py'), str(DEMO)],
                            capture_output=True, text=True)
        self.assertEqual(ok.returncode, 0)
        with tempfile.TemporaryDirectory() as tmp:
            bad = Path(tmp) / 'bad.html'
            bad.write_text(inject(self.demo, 'const _bad = \'<div style="background:#fff">x</div>\';'),
                           encoding='utf-8')
            fail = subprocess.run([sys.executable, str(SCRIPTS_DIR / 'validate_prototype.py'), str(bad)],
                                  capture_output=True, text=True)
            self.assertEqual(fail.returncode, 1)


class TestScaffoldAndScenes(unittest.TestCase):
    def test_creates_file_with_title_and_shell(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = np.scaffold('watermelon-fest', '夏季西瓜节会场', tmp)
            self.assertEqual(path.name, 'watermelon-fest-prototype.html')
            content = path.read_text(encoding='utf-8')
            self.assertIn('<title>夏季西瓜节会场</title>', content)
            self.assertIn('window.DDMC', content)
            self.assertIn('ddmc-night-dim', content)
            self.assertIn('DdmcSans', content)
            self.assertIn('setupPrototype', content)
            self.assertIn('id="viewer-state-tabs"', content)
            self.assertIn('id="viewer-theme-tabs"', content)
            self.assertIn('id="btn-frame-toggle"', content)
            self.assertIn('id="btn-screenshot"', content)
            self.assertIn('captureScreenshot', content)
            self.assertIn('data-device-frame="on"', content)
            self.assertNotIn('btn-width-375', content)
            self.assertNotIn('viewer-state-select', content)
            self.assertNotIn('viewer-theme-select', content)

    def test_creates_missing_out_dir(self):
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / 'nested' / 'protos'
            path = np.scaffold('watermelon-fest', '夏季西瓜节会场', out_dir)
            self.assertTrue(path.exists())

    def test_refuses_overwrite(self):
        with tempfile.TemporaryDirectory() as tmp:
            np.scaffold('watermelon-fest', '夏季西瓜节会场', tmp)
            with self.assertRaises(FileExistsError):
                np.scaffold('watermelon-fest', '夏季西瓜节会场', tmp)

    def test_invalid_name_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            for name in ['Bad Name', '中文名', '9lives', '']:
                with self.assertRaises(ValueError):
                    np.scaffold(name, '标题', tmp)

    def test_invalid_scene_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            with self.assertRaises(ValueError):
                np.scaffold('demo-page', '标题', tmp, scene='not-a-scene')

    def test_fresh_blank_scaffold_only_states_error(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = np.scaffold('watermelon-fest', '夏季西瓜节会场', tmp, scene='blank')
            result = vp.validate_file(path)
            self.assertFalse(result.passed)
            self.assertTrue(result.errors)
            self.assertTrue(all('状态' in e for e in result.errors))

    def test_all_registered_scenes_scaffold_and_pass_validation(self):
        scenes = np.load_scenes()
        self.assertEqual(len(scenes), 22)
        with tempfile.TemporaryDirectory() as tmp:
            for sid, meta in scenes.items():
                path = np.scaffold(f'test-{sid}', None, tmp, scene=sid, offline=True)
                result = vp.validate_file(path)
                self.assertEqual(result.errors, [], f'Scene {sid} failed validation: {result.errors}')
                self.assertTrue(result.passed)
                content = path.read_text(encoding='utf-8')
                self.assertIn(f'<title>{meta["title"]}</title>', content)

    def test_extra_tokens_injected_on_demand(self):
        css = np._build_extra_tokens_css(
            'const s = "height:var(--ad-slot-height);background:var(--search-content-ranking-background);color:var(--supermarket-header-chip-active-bg)";'
        )
        self.assertIn('--ad-slot-height:', css)
        self.assertIn('--search-content-ranking-background:', css)
        self.assertIn('--supermarket-header-chip-active-bg:', css)
        self.assertEqual(np._build_extra_tokens_css('const s = "color:var(--color-brand-default)";'), '')

    def test_scene_injects_only_referenced_webp_media(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = np.scaffold('media-test', '媒体注入测试', tmp, scene='home', offline=True)
            bundle = json.loads(np.MEDIA_SLOT_RE.search(path.read_text(encoding='utf-8'))[1])
            self.assertTrue(bundle['cat-veg'].startswith('data:image/webp;base64,'))
            self.assertNotIn('recipe-beef', bundle)

    def test_cli_list_scenes(self):
        res = subprocess.run([sys.executable, str(SCRIPTS_DIR / 'new_prototype.py'), '--list-scenes'],
                             capture_output=True, text=True)
        self.assertEqual(res.returncode, 0)
        self.assertIn('promo-venue', res.stdout)
        self.assertIn('search-overlay', res.stdout)
        self.assertIn('search-result', res.stdout)
        self.assertIn('recipe-ai', res.stdout)
        self.assertIn('product-detail', res.stdout)

    def test_install_skill_creates_lightweight_bundle_and_rewrites_paths(self):
        with tempfile.TemporaryDirectory() as tmp:
            dest = inst.resolve_target_dir('claude', False, Path(tmp))
            inst.install_to(dest, force=True, target='claude', is_global=False)
            self.assertEqual(dest.name, 'ddapp')
            self.assertTrue((dest / 'SKILL.md').exists())
            self.assertTrue((dest / 'skill.json').exists())
            self.assertTrue((dest / '.ddapp-meta.json').exists())
            self.assertTrue((dest / 'assets' / 'prototype-shell.html').exists())
            self.assertFalse((dest / 'assets' / 'fresh-media-pack.json').exists())
            self.assertTrue((dest / 'assets' / 'media-catalog.json').exists())
            self.assertTrue((dest / 'assets' / 'media-fallback.json').exists())
            self.assertTrue((dest / 'assets' / 'tokens-extra.json').exists())
            self.assertTrue((dest / 'assets' / 'scenes' / 'manifest.json').exists())
            self.assertFalse((dest / 'assets' / '商品图素材').exists())
            skill_text = (dest / 'SKILL.md').read_text(encoding='utf-8')
            self.assertNotIn('<本技能目录>', skill_text)
            self.assertIn(str(dest), skill_text)
            meta = json.loads((dest / '.ddapp-meta.json').read_text(encoding='utf-8'))
            self.assertEqual(meta['name'], 'ddapp')
            self.assertEqual(meta['target'], 'claude')
            self.assertFalse(meta['isGlobal'])
            self.assertTrue(meta['repoUrl'])

    def test_install_skill_multi_targets_and_list(self):
        parsed = inst.parse_targets('codex,workbuddy,trae,codebuddy')
        self.assertEqual(parsed, ['codex', 'workbuddy', 'trae', 'codebuddy'])
        res = subprocess.run([sys.executable, str(SCRIPTS_DIR / 'install_skill.py'), '--list-targets'],
                             capture_output=True, text=True)
        self.assertEqual(res.returncode, 0)
        for name in ['codex', 'workbuddy', 'trae', 'codebuddy', 'claude', 'cursor', 'qoder']:
            self.assertIn(name, res.stdout)


class TestUpdateMechanism(unittest.TestCase):
    def _init_mock_upstream_repo(self, repo_dir: Path, version: str = '1.2.0'):
        repo_dir.mkdir(parents=True, exist_ok=True)
        (repo_dir / 'SKILL.md').write_text('path: <本技能目录>/scripts/new_prototype.py\n', encoding='utf-8')
        (repo_dir / 'skill.json').write_text(json.dumps({'name': 'ddapp', 'version': version}), encoding='utf-8')
        (repo_dir / 'assets').mkdir(exist_ok=True)
        (repo_dir / 'assets' / 'prototype-shell.html').write_text('<html>shell</html>', encoding='utf-8')
        (repo_dir / 'scripts').mkdir(exist_ok=True)
        shutil.copy2(SCRIPTS_DIR / 'install_skill.py', repo_dir / 'scripts' / 'install_skill.py')
        shutil.copy2(SCRIPTS_DIR / 'update_skill.py', repo_dir / 'scripts' / 'update_skill.py')

        def git(*args):
            subprocess.run(['git', *args], cwd=str(repo_dir), check=True, capture_output=True, text=True)

        git('init', '-b', 'main')
        git('config', 'user.email', 'test@ddapp.local')
        git('config', 'user.name', 'Test Bot')
        git('add', '-A')
        git('commit', '-m', f'release {version}')
        return subprocess.run(['git', 'rev-parse', 'HEAD'], cwd=str(repo_dir), check=True,
                              capture_output=True, text=True).stdout.strip()

    def test_check_update_cache_and_one_click_upgrade(self):
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            upstream = tmp_path / 'upstream'
            commit_v1 = self._init_mock_upstream_repo(upstream, version='1.2.0')

            installed_dir = tmp_path / 'installed' / 'ddapp'
            inst.install_to(
                installed_dir,
                force=True,
                source_root=upstream,
                target='codex',
                is_global=True,
                repo_url=str(upstream),
                branch='main',
            )

            # 1) 刚安装完：已是最新
            r1 = upd.check_for_update(installed_dir, force=True)
            self.assertEqual(r1['status'], 'up_to_date')
            self.assertFalse(r1['hasUpdate'])
            self.assertEqual(r1['localCommit'], commit_v1)

            # 2) 上游推送新提交 v1.3.0
            (upstream / 'skill.json').write_text(json.dumps({'name': 'ddapp', 'version': '1.3.0'}), encoding='utf-8')
            (upstream / 'SKILL.md').write_text('v1.3.0 path: <本技能目录>/scripts/new_prototype.py\n', encoding='utf-8')
            subprocess.run(['git', 'add', '-A'], cwd=str(upstream), check=True, capture_output=True)
            subprocess.run(['git', 'commit', '-m', 'release 1.3.0'], cwd=str(upstream), check=True, capture_output=True)
            commit_v2 = subprocess.run(['git', 'rev-parse', 'HEAD'], cwd=str(upstream), check=True,
                                       capture_output=True, text=True).stdout.strip()

            # 3) 24h 节流缓存生效：不加 force 时仍命中缓存（不频繁触网）
            r_cached = upd.check_for_update(installed_dir, force=False, ttl_seconds=86400)
            self.assertTrue(r_cached.get('cached'))
            self.assertFalse(r_cached['hasUpdate'])

            # 4) 缓存过期或 force=True：立即发现新版本并生成提醒文案
            r2 = upd.check_for_update(installed_dir, force=True)
            self.assertEqual(r2['status'], 'update_available')
            self.assertTrue(r2['hasUpdate'])
            self.assertEqual(r2['remoteCommit'], commit_v2)
            notice = upd.format_update_notice(r2)
            self.assertIn('发现 ddapp 新版本', notice)
            self.assertIn('update_skill.py', notice)

            # 5) 一键原地升级，保留 target/isGlobal，并重写 <本技能目录>
            info = upd.upgrade_skill(installed_dir)
            self.assertEqual(info['oldVersion'], '1.2.0')
            self.assertEqual(info['newVersion'], '1.3.0')
            self.assertEqual(info['newCommit'], commit_v2)
            new_meta = upd.load_meta(installed_dir)
            self.assertEqual(new_meta['target'], 'codex')
            self.assertTrue(new_meta['isGlobal'])
            self.assertEqual(new_meta['commit'], commit_v2)
            skill_text = (installed_dir / 'SKILL.md').read_text(encoding='utf-8')
            self.assertIn('v1.3.0', skill_text)
            self.assertIn(str(installed_dir), skill_text)
            self.assertNotIn('<本技能目录>', skill_text)

            # 6) 升级后再检查：恢复为 up_to_date
            r3 = upd.check_for_update(installed_dir, force=True)
            self.assertEqual(r3['status'], 'up_to_date')
            self.assertFalse(r3['hasUpdate'])

    def test_offline_and_opt_out_and_git_repo_guard(self):
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            installed_dir = tmp_path / 'ddapp'
            inst.install_to(
                installed_dir,
                force=True,
                repo_url='/nonexistent/ddapp-unreachable.git',
                branch='main',
            )
            r_off = upd.check_for_update(installed_dir, force=True, timeout=1.0)
            self.assertEqual(r_off['status'], 'offline')
            self.assertFalse(r_off['hasUpdate'])

            prev = os.environ.get('DDAPP_NO_UPDATE_CHECK')
            os.environ['DDAPP_NO_UPDATE_CHECK'] = '1'
            try:
                r_dis = upd.check_for_update(installed_dir, force=False)
                self.assertEqual(r_dis['status'], 'disabled')
            finally:
                if prev is None:
                    os.environ.pop('DDAPP_NO_UPDATE_CHECK', None)
                else:
                    os.environ['DDAPP_NO_UPDATE_CHECK'] = prev

            with self.assertRaises(RuntimeError):
                upd.upgrade_skill(REPO_ROOT)


if __name__ == '__main__':
    unittest.main()
