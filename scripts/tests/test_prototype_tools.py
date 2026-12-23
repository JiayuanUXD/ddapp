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
from unittest import mock

SCRIPTS_DIR = Path(__file__).resolve().parents[1]
REPO_ROOT = SCRIPTS_DIR.parent
sys.path.insert(0, str(SCRIPTS_DIR))

import install_skill as inst
import new_prototype as np
import update_skill as upd
import validate_prototype as vp

DEMO = REPO_ROOT / 'demo-home-prototype.html'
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

    def test_demo_embeds_current_shell_runtime(self):
        """示例页内嵌了一份底座，底座修复后示例也要重新拼装，否则会继续示范旧问题。"""
        def runtime(text):
            return re.search(r'window\.DDMC = \(function.*?</script>', text, re.S)[0]
        self.assertEqual(runtime(self.demo), runtime(SHELL.read_text(encoding='utf-8')))
        script_line = self.demo[:self.demo.index('<script id="prototype-app-script">')].count('\n') + 1
        self.assertIn(f'只读第 {script_line} 行之后', (REPO_ROOT / 'SKILL.md').read_text(encoding='utf-8'))

    def test_demo_product_images_match_their_names(self):
        """示例页商品图各自对应真实内联图库素材，不能多件商品共用同一张图。"""
        aliases = json.loads((REPO_ROOT / 'assets/media-catalog.json').read_text(encoding='utf-8'))['aliases']
        products = re.findall(r"title: '([^']+)',(?:(?!title:).)*?image: (DDMC\.media\('([^']+)'\))", self.demo, re.S)
        self.assertGreaterEqual(len(products), 7)
        self.assertEqual(len({key for _, _, key in products}), len(products))
        inlined = json.loads(np.MEDIA_SLOT_RE.search(self.demo)[1])
        for title, _expr, key in products:
            with self.subTest(title=title):
                self.assertIn(key, inlined, '实拍图要内联进示例页')
                matched = [aliases[a] for a in aliases if a in title]
                if matched:
                    self.assertIn(key, matched, f'{title} 使用了不匹配的素材键 {key}')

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
        with tempfile.TemporaryDirectory() as tmp:
            promo = np.scaffold('promo-dim', '会场压暗校验', tmp, scene='promo-venue', offline=True).read_text(encoding='utf-8')
        content = promo.replace('ddmc-image-dim', 'ddmc-no-dim')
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
        content = re.sub(
            r'(DDMC\.setupPrototype\(\{\s*states:\s*\{).*?(\n\s*\},)',
            r"\1\n        default: { label: '默认态' },\n        other: { label: '另一态' }\2",
            self.demo,
            count=1,
            flags=re.S,
        )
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


class TestValidatorCatchesBadSnippets(unittest.TestCase):
    """AI 生成页面时真实会写出来的问题写法，静态校验必须拦下；右侧是同类但合规的写法，不能误报。"""

    @classmethod
    def setUpClass(cls):
        cls.demo = DEMO.read_text(encoding='utf-8')

    def errors(self, snippet):
        return vp.validate_content(inject(self.demo, snippet), 'x.html').errors

    def assert_flagged(self, tag, snippet):
        errors = self.errors(snippet)
        self.assertTrue(any(tag in e for e in errors), f'漏检 {snippet!r}：{errors}')

    def test_bad_snippets_are_flagged(self):
        cases = {
            '[颜色]': [
                """const x='<div style="background:white;color:black">x</div>';""",
                """const x='<div style="border:1px solid Tomato">x</div>';""",
                """document.body.style.color="#ff0000";""",
                """document.body.style.background='white';""",
                """const c="#ff0000"; const x='<div style="background:'+c+'">x</div>';""",
                """const x={bg:'rgba(255, 233, 233, .5)'};""",
                """const x=`<div style="background:${'#fff'}">x</div>`;""",
                """const x='linear-gradient(90deg, #fff, #000)';""",
            ],
            '[间距]': [
                """const x='<div style="padding:1.3rem">x</div>';""",
                """document.body.style.paddingTop="15px";""",
                """document.body.style.setProperty('margin-left', '7px');""",
                """document.body.style.cssText='gap:15px';""",
            ],
            '[圆角]': ["""document.body.style.borderRadius='10px';"""],
            '[字号]': [
                """const x='<div style="font:13px/17px Arial">x</div>';""",
                """const x='<div style="font-weight:900">x</div>';""",
                """document.body.style.fontSize='13px';""",
            ],
            '[类名]': [
                """const x='<div class="text-muted">x</div>';""",
                """const x='<div class="flex left-7 justify-evenly">x</div>';""",
                """const x='<div class="flex '+(on?'bg-red-500':'bg-card')+' p-12">x</div>';""",
                """const x=`<div class="flex ${on ? 'shadow-lg' : ''}">x</div>`;""",
                """const x='<div class="flex w-1/2">x</div>';""",
                """const x='<div class="w-[120px] flex">x</div>';""",
                """const x='<div class="hover:bg-card flex">x</div>';""",
            ],
            '[接口]': ["""const x=DDMC.productGrid({});"""],
            '[素材]': ["""const x=DDMC.media("not-exist-key");"""],
            '[事件]': [
                """const x='<button onclick="noSuchFn()">x</button>';""",
                """const x='<input oninput="state.q=this.value;reRender(1)">';""",
            ],
            '[远程]': [
                """new Image().src="https://a.com/x.png";""",
                """const x='<img alt="" src="//a.com/x.png">';""",
                """const img='https://a.com/x.png';""",
                """const x='<img alt="" srcset="https://a.com/x.png 2x">';""",
            ],
            '[价格]': ["""const x='<span class="text-price">¥19.90</span>';"""],
        }
        for tag, snippets in cases.items():
            for snippet in snippets:
                with self.subTest(tag=tag, snippet=snippet):
                    self.assert_flagged(tag, snippet)

    def test_compliant_snippets_are_not_flagged(self):
        for snippet in [
            # 说明文字、单号里的 # 与颜色词不是颜色
            """const x='<span>订单 #83838494 · 红 red 富士</span>';""",
            """// 旧写法 background:#fff 已废弃，参考 https://example.com/spec""",
            """const x='<div style="color:var(--color-brand-default);background:transparent;border:none">x</div>';""",
            """const x='<div style="font:var(--text-standard-12);padding:0 12px;margin:0 auto">x</div>';""",
            # 内联 SVG 占位图允许固定色
            """const x="data:image/svg+xml;charset=utf-8,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg"><rect fill="#FFE9E9"/></svg>');""",
            """const x='<svg viewBox="0 0 8 8"><path stroke="#FF5A5A"/></svg>';""",
            # 拼接出来的类名片段、业务自定义类和脚本钩子类
            """const x='<div class="gap-'+n+' flex">x</div>';""",
            """const x='<style>.my-ring{width:9px}</style><div class="my-ring">x</div>';""",
            """const x='<div class="js-lane">x</div>'; document.querySelector('.js-lane');""",
            """const x='<div class="'+(tab === 'all' ? 'text-primary' : 'text-tertiary')+'">x</div>';""",
            """function okFn(){} window.okFn2=okFn; const x='<button onclick="event.stopPropagation();okFn();okFn2(1)">x</button>';""",
            """const x='<button onclick="if(confirm(1)){DDMC.toast(1)}">x</button>';""",
            """const x='<button onclick="document.querySelector(`input`).focus()">x</button>';""",
            """const x='<img alt="" src="'+DDMC.media('shrimp')+'">';""",
        ]:
            with self.subTest(snippet=snippet):
                self.assertEqual(self.errors(snippet), [])

    @unittest.skipUnless(shutil.which('node'), '需要 node 才能静态检查语法')
    def test_syntax_error_reports_line_in_the_html_file(self):
        content = inject(self.demo, 'function ( {')
        errors = vp.validate_content(content, 'x.html').errors
        line = content[:content.index('function ( {')].count('\n') + 1
        self.assertTrue(any('[语法]' in e and f'第 {line} 行' in e for e in errors), errors)

    def test_missing_alt_only_warns(self):
        result = vp.validate_content(inject(self.demo, """const x='<img src="data:,">';"""), 'x.html')
        self.assertEqual(result.errors, [])
        self.assertTrue(any('alt' in w for w in result.warnings))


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
            self.assertIn('id="btn-theme-toggle"', content)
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
        self.assertTrue(scenes)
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

    def test_refresh_tokens_injects_variables_added_after_scaffold(self):
        extra = json.loads(np.EXTRA_TOKENS_PATH.read_text(encoding='utf-8'))
        with tempfile.TemporaryDirectory() as tmp:
            path = np.scaffold('tokens-late', '后补变量', tmp, scene='category', offline=True)
            before = path.read_text(encoding='utf-8')
            used = set(np.VAR_REF_RE.findall(vp.APP_SCRIPT_RE.search(before)[1]))
            late = next(k for k in extra['light'] if k in extra['dark'] and k not in used and k not in before)
            path.write_text(inject(before, f'const _late = \'<div style="color:var({late})">x</div>\';'), encoding='utf-8')

            errors = vp.validate_file(path).errors
            self.assertTrue(any(late in e and '--refresh-tokens' in e for e in errors), errors)
            self.assertGreaterEqual(np.refresh_tokens(path), 1)
            self.assertEqual(vp.validate_file(path).errors, [])
            after = path.read_text(encoding='utf-8')
            self.assertEqual(after.count(f'  {late}: '), 2, '浅色和深色各注入一次')
            np.refresh_tokens(path)
            self.assertEqual(path.read_text(encoding='utf-8'), after, '重复运行不能越加越多')

    def test_refresh_tokens_upgrades_files_generated_by_older_versions(self):
        """旧版本生成的文件没有留下注入位置，仍要能补。"""
        with tempfile.TemporaryDirectory() as tmp:
            path = np.scaffold('tokens-old', '旧文件', tmp, scene='blank', offline=True)
            old = path.read_text(encoding='utf-8').replace('/* DDMC_EXTRA_TOKENS_SLOT */', ':root {\n  --ad-slot-height: 1px;\n}')
            path.write_text(inject(old, 'const _late = "height:var(--ad-slot-height)";'), encoding='utf-8')
            np.refresh_tokens(path)
            css = path.read_text(encoding='utf-8').split('</style>')[0]
            values = re.findall(r'--ad-slot-height: ([^;]+);', css)
            self.assertEqual(len(values), 2)
            self.assertNotEqual(values[-1], '1px', '后写的正式值要生效')

    def test_refresh_tokens_cli(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = np.scaffold('tokens-cli', '命令行', tmp, scene='blank', offline=True)
            path.write_text(inject(path.read_text(encoding='utf-8'), 'const _late = "height:var(--ad-slot-height)";'), encoding='utf-8')
            res = subprocess.run([sys.executable, str(SCRIPTS_DIR / 'new_prototype.py'), '--refresh-tokens', str(path)],
                                 capture_output=True, text=True)
            self.assertEqual(res.returncode, 0, res.stderr)
            self.assertIn('已补注入 1 个', res.stdout)
            self.assertIn('--ad-slot-height:', path.read_text(encoding='utf-8'))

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


class TestInstallSafety(unittest.TestCase):
    """--force 只允许覆盖 ddapp 自己的安装目录，且失败时不能丢掉旧版本。"""

    def test_force_refuses_directory_that_is_not_ddapp(self):
        with tempfile.TemporaryDirectory() as tmp:
            skills = Path(tmp) / 'skills'
            other = skills / 'other-skill' / 'SKILL.md'
            other.parent.mkdir(parents=True)
            other.write_text('---\nname: other-skill\n---\n', encoding='utf-8')
            res = subprocess.run(
                [sys.executable, str(SCRIPTS_DIR / 'install_skill.py'), '--dest', str(skills), '--force'],
                capture_output=True, text=True)
            self.assertEqual(res.returncode, 1)
            self.assertIn('不是 ddapp 安装目录', res.stderr)
            self.assertNotIn('Traceback', res.stderr)
            self.assertEqual(sorted(p.name for p in skills.iterdir()), ['other-skill'])
            self.assertTrue(other.exists())

    def test_force_refuses_source_checkout_and_its_parents(self):
        with tempfile.TemporaryDirectory() as tmp:
            source = Path(tmp) / 'workspace' / 'ddapp'
            shutil.copytree(REPO_ROOT, source, ignore=shutil.ignore_patterns('.git', '__pycache__', '*.png'))
            for dest in (source, source.parent, source / 'assets'):
                with self.subTest(dest=dest.name), self.assertRaises(inst.UnsafeDestinationError):
                    inst.install_to(dest, force=True, source_root=source)
            self.assertTrue((source / 'SKILL.md').exists())
            self.assertTrue((source / 'assets' / 'prototype-shell.html').exists())

    def test_force_replaces_legacy_copy_without_metadata(self):
        with tempfile.TemporaryDirectory() as tmp:
            dest = Path(tmp) / 'ddapp'
            dest.mkdir()
            (dest / 'SKILL.md').write_text('---\nname: ddapp\n---\nold\n', encoding='utf-8')
            (dest / 'stale.txt').write_text('old', encoding='utf-8')
            inst.install_to(dest, force=True)
            self.assertFalse((dest / 'stale.txt').exists())
            self.assertTrue((dest / 'assets' / 'prototype-shell.html').exists())
            self.assertEqual([p.name for p in Path(tmp).iterdir()], ['ddapp'])

    def test_failed_install_keeps_previous_version(self):
        with tempfile.TemporaryDirectory() as tmp:
            dest = Path(tmp) / 'ddapp'
            inst.install_to(dest, force=True)
            (dest / 'marker.txt').write_text('previous', encoding='utf-8')
            with mock.patch.object(inst, 'read_skill_version', side_effect=OSError('disk full')):
                with self.assertRaises(OSError):
                    inst.install_to(dest, force=True)
            self.assertEqual((dest / 'marker.txt').read_text(encoding='utf-8'), 'previous')
            self.assertTrue((dest / 'SKILL.md').exists())
            self.assertEqual([p.name for p in Path(tmp).iterdir()], ['ddapp'])

    def test_reinstall_inside_source_checkout_is_allowed(self):
        """默认 --project-dir 是当前目录，在源码仓库里运行会装到仓库内的 .claude/skills/ddapp。"""
        with tempfile.TemporaryDirectory() as tmp:
            source = Path(tmp) / 'ddapp'
            shutil.copytree(REPO_ROOT, source, ignore=shutil.ignore_patterns('.git', '__pycache__', '*.png'))
            dest = source / '.claude' / 'skills' / 'ddapp'
            inst.install_to(dest, force=True, source_root=source)
            inst.install_to(dest, force=True, source_root=source)
            self.assertTrue((dest / 'SKILL.md').exists())

    def test_backup_survives_when_restore_also_fails(self):
        with tempfile.TemporaryDirectory() as tmp:
            dest = Path(tmp).resolve() / 'ddapp'
            inst.install_to(dest, force=True)
            (dest / 'marker.txt').write_text('previous', encoding='utf-8')
            real_replace = os.replace

            def broken_replace(src, dst):
                if Path(dst) == dest:
                    raise OSError('cannot write destination')
                return real_replace(src, dst)

            with mock.patch.object(inst.os, 'replace', side_effect=broken_replace):
                with self.assertRaises(OSError):
                    inst.install_to(dest, force=True)
            backups = list(Path(tmp).glob('.ddapp-install-*/previous/marker.txt'))
            self.assertEqual([b.read_text(encoding='utf-8') for b in backups], ['previous'])

    def test_failed_swap_restores_previous_version(self):
        with tempfile.TemporaryDirectory() as tmp:
            dest = Path(tmp).resolve() / 'ddapp'
            inst.install_to(dest, force=True)
            (dest / 'marker.txt').write_text('previous', encoding='utf-8')
            real_replace = os.replace

            def flaky_replace(src, dst):
                if Path(dst) == dest and Path(src).name == 'new':
                    raise OSError('swap failed')
                return real_replace(src, dst)

            with mock.patch.object(inst.os, 'replace', side_effect=flaky_replace):
                with self.assertRaises(OSError):
                    inst.install_to(dest, force=True)
            self.assertEqual((dest / 'marker.txt').read_text(encoding='utf-8'), 'previous')
            self.assertEqual([p.name for p in Path(tmp).iterdir()], ['ddapp'])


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
