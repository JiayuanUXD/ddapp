#!/usr/bin/env python3
"""浏览器校验器的测试：用最小页面逐一制造问题，确认能报出来、且说得清在哪。找不到浏览器时跳过。"""

import os
import re
import struct
import subprocess
import sys
import tempfile
import unittest
import unittest.mock
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parents[1]
REPO_ROOT = SCRIPTS_DIR.parent
sys.path.insert(0, str(SCRIPTS_DIR))

import browser_check as bc
import new_prototype as np

# 一个能走完「去结算 → 提交订单 → 下单成功」的最小页面，各用例在它上面制造问题
APP = """
    const state = { view: 'default', count: 1, done: false };
    window.handleAdd = () => { state.count += 1; render(); };
    window.handleSubmit = () => { state.done = true; DDMC.closeSheet(); render(); };
    /*EXTRA*/
    function render() {
      const root = document.getElementById('app-root');
      const sheets = document.getElementById('app-sheets');
      root.innerHTML = state.done
        ? '<div data-ddmc-block="OrderSuccess" class="bg-card p-12">下单成功</div>'
        : '<div data-ddmc-block="Goods" class="bg-card p-12">' + state.view + ' 共 ' + state.count + ' 件' +
            '<button type="button" onclick="handleAdd()">加一件</button>/*GOODS*/</div>' +
          '<div data-ddmc-block="SettleBar"><button type="button" class="ddmc-btn ddmc-btn--primary" onclick="/*PAY*/DDMC.openSheet(\\'pay\\')">去结算</button></div>';
      sheets.innerHTML =
        '<div class="ddmc-sheet-backdrop" id="pay"><div class="ddmc-sheet-panel">' +
          '<button type="button" aria-label="关闭" onclick="DDMC.closeSheet()">x</button>' +
          '<button type="button" class="ddmc-btn ddmc-btn--solid" onclick="handleSubmit()">提交订单</button></div></div>';
    }
    DDMC.setupPrototype({
      states: { default: { label: '默认态' }, few: { label: '少量态' }, many: { label: '多件态' } },
      onRender(name) { state.view = name; /*RENDER*/ render(); }
    });
  """


def build(folder, **patches):
    app = APP
    for slot, code in patches.items():
        assert f'/*{slot}*/' in app
        app = app.replace(f'/*{slot}*/', code)
    page = np.scaffold('page', '测试页', folder, offline=True)
    text = page.read_text(encoding='utf-8')
    page.write_text(np.APP_SCRIPT_RE.sub(lambda _: f'<script id="prototype-app-script">{app}</script>', text), encoding='utf-8')
    return page


@unittest.skipUnless(bc.find_chrome(), '未找到 Chrome / Chromium，可用 DDAPP_CHROME 指定')
class TestBrowserCheck(unittest.TestCase):
    def check(self, flow=None, shots=None, timeout=40, **patches):
        with tempfile.TemporaryDirectory() as tmp:
            self.page = build(tmp, **patches)
            self.source = self.page.read_text(encoding='utf-8')
            return bc.check(self.page, flow=flow, shots_dir=shots, timeout=timeout)

    def assert_error(self, report, *parts):
        self.assertTrue(any(all(p in e for p in parts) for e in report.errors), f'期望 {parts}，实际 {report.errors}')

    def line_of(self, text):
        return self.source[:self.source.index(text)].count('\n') + 1

    def test_healthy_page_passes_and_reports_what_was_checked(self):
        report = self.check()
        self.assertEqual(report.errors, [])
        summary = '\n'.join(report.notes)
        self.assertIn('3 个状态', summary)
        self.assertIn('去结算 → 提交订单', summary)

    def test_error_while_rendering_names_the_state_and_line(self):
        report = self.check(RENDER="if (name === 'many') null.boom;")
        self.assert_error(report, '[脚本]', '多件态', 'boom', f"第 {self.line_of('null.boom')} 行")

    def test_syntax_error_is_the_only_thing_reported(self):
        report = self.check(EXTRA='const = 1;')
        self.assertEqual(len(report.errors), 1, report.errors)
        self.assert_error(report, '[脚本]', 'SyntaxError', f"第 {self.line_of('const = 1')} 行")

    def test_error_on_click_names_the_button(self):
        report = self.check(EXTRA='window.handleBad = () => { missing.value = 1; };',
                            GOODS='<button type="button" onclick="handleBad()">换一批</button>')
        self.assert_error(report, '[脚本]', '换一批', 'missing')

    def test_horizontal_overflow_names_state_and_element(self):
        report = self.check(GOODS="' + (state.view === 'few' ? '<div id=\"wide\" style=\"width:460px\">超宽</div>' : '') + '")
        self.assert_error(report, '[溢出]', '少量态', '#wide')
        self.assertFalse(any('默认态' in e for e in report.errors))

    def test_horizontal_lane_is_not_overflow(self):
        report = self.check(GOODS='<div class="flex overflow-x-auto"><div class="shrink-0" style="width:800px">泳道</div></div>')
        self.assertEqual(report.errors, [])

    def test_main_button_that_only_toasts_fails(self):
        report = self.check(PAY="DDMC.toast(1);return;")
        self.assert_error(report, '[主流程]', '去结算', '只弹')

    def test_big_primary_button_in_bottom_bar_is_the_main_button_whatever_its_text(self):
        with tempfile.TemporaryDirectory() as tmp:
            page = build(tmp)
            text = page.read_text(encoding='utf-8')
            page.write_text(text.replace('ddmc-btn--primary" onclick="', 'ddmc-btn--primary ddmc-btn--xlarge" onclick="').replace('>去结算<', '>发起拼团<'), encoding='utf-8')
            report = bc.check(page)
        self.assertIn('发起拼团 → 提交订单', '\n'.join(report.notes))

    def test_flow_that_closes_the_sheet_without_result_fails(self):
        report = self.check(EXTRA="window.handleSubmit = () => { DDMC.closeSheet(); DDMC.toast('已提交'); };")
        self.assert_error(report, '[主流程]', '提交订单')

    def test_explicit_flow_is_followed_and_missing_step_fails(self):
        self.assertEqual(self.check(flow=['加一件', '去结算', '提交订单']).errors, [])
        report = self.check(flow=['去结算', '确认支付'])
        self.assert_error(report, '[主流程]', '第 2 步', '确认支付')

    def test_handler_hidden_in_a_closure_is_reported(self):
        report = self.check(EXTRA='(() => { function handleInner() {} })();',
                            GOODS='<button type="button" onclick="handleInner()">换一批</button>')
        self.assert_error(report, '[事件]', 'handleInner')

    def test_values_only_known_at_runtime_are_checked(self):
        report = self.check(EXTRA="const tone = 'w' + 'hite', size = 'gap-' + 77;",
                            GOODS="<p class=\"' + size + '\" style=\"background:' + tone + '\">x</p>")
        self.assert_error(report, '[颜色]', 'white')
        self.assert_error(report, '[类名]', '.gap-77')

    def test_blank_and_identical_states_are_reported(self):
        blank = self.check(RENDER="if (name === 'few') { document.getElementById('app-root').innerHTML = ''; return; }")
        self.assert_error(blank, '[状态]', '少量态', '空白')
        same = self.check(RENDER="state.view = 'x';")
        self.assert_error(same, '[状态]', '默认态', '少量态', '一样')

    def test_dialog_rendered_into_sheets_counts_as_a_different_state(self):
        """不用半屏组件、直接渲染在 #app-sheets 里的对话框也算画面变化，且只能点对话框里的按钮。"""
        report = self.check(RENDER="""if (name === 'few') { state.view = 'default'; render();
            document.getElementById('app-sheets').innerHTML = '<div class="absolute inset-0 z-dialog p-24"><button type="button" onclick="handleAdd()">知道了</button></div>'; return; }""")
        self.assertEqual(report.errors, [])

    def test_only_truly_dead_controls_are_listed(self):
        """已选中的页签再点一次没变化是正常的；点了永远没变化的才算没反应。"""
        report = self.check(EXTRA="window.handleTab = key => { state.tab = key; render(); }; window.handleNothing = () => {};",
                            GOODS="' + ['甲', '乙'].map(k => '<button type=\"button\" onclick=\"handleTab(\\'' + k + '\\')\">' + k + ((state.tab || '甲') === k ? '·' : '') + '</button>').join('') + '<button type=\"button\" onclick=\"handleNothing()\">摆设</button>")
        dead = [w for w in report.warnings if w.startswith('[交互]')]
        self.assertEqual(len(dead), 1, report.warnings)
        self.assertIn('摆设', dead[0])
        self.assertNotIn('甲', dead[0])

    def test_invisible_layer_that_steals_taps_is_reported(self):
        """看不见的伪元素铺满全页时，代码触发的点击一切正常，手指点哪儿却都点到它。"""
        report = self.check(GOODS='<style>.ghost::before{content:"";position:absolute;inset:0}</style>'
                                  '<button type="button" class="ghost" onclick="handleAdd()">收藏</button>')
        self.assert_error(report, '[遮挡]', '「收藏」', '「加一件」')

    def test_stolen_taps_are_found_on_views_only_reachable_by_clicking(self):
        """有的画面要点过按钮才出现，状态页签里看不到。"""
        report = self.check(GOODS="' + (state.count > 1 ? '<style>.ghost::before{content:\"\";position:absolute;inset:0}</style>"
                                  "<button type=\"button\" class=\"ghost\" onclick=\"handleAdd()\">收藏</button>' : '') + '")
        self.assert_error(report, '[遮挡]', '点击「加一件」', '「收藏」')

    def test_unopenable_image_is_reported(self):
        report = self.check(GOODS='<img alt="" src="./local.png">')
        self.assert_error(report, '[图片]', 'local.png')

    def test_hanging_page_is_reported_instead_of_waiting_forever(self):
        report = self.check(EXTRA='window.handleAdd = () => { while (true) {} };', timeout=6)
        self.assert_error(report, '[浏览器]', '卡死')

    def test_page_that_navigates_away_is_reported(self):
        report = self.check(EXTRA="window.handleAdd = () => { location.href = 'about:blank'; };")
        self.assert_error(report, '[浏览器]', '跳')

    def test_screenshots_pair_light_and_dark_for_each_state(self):
        with tempfile.TemporaryDirectory() as out:
            report = self.check(shots=out)
            self.assertEqual([Path(p).name for p in report.shots],
                             ['page-1-default.png', 'page-2-few.png', 'page-3-many.png'])
            for shot in report.shots:
                data = Path(shot).read_bytes()
                width, height = struct.unpack('>II', data[16:24])
                self.assertEqual((data[:4], width, height), (b'\x89PNG', (390 * 2 + 72) * 2, (844 + 72) * 2))


# 两个页面：清单页「去结算」跳到确认页，确认页「提交订单」出结果
PAGES_APP = """
    DDMC.definePage('goods', '清单页', () => {
      let view = 'default';
      window.handlePick = key => { view = key; render(); };
      const render = () => { document.getElementById('app-root').innerHTML =
        '<div data-ddmc-block="Goods" class="bg-card p-12">清单 ' + view + '</div>' +
        '<button type="button" onclick="DDMC.toast(\\'收藏\\')">收藏</button>' +
        '<div data-ddmc-block="SettleBar"><button type="button" class="ddmc-btn ddmc-btn--primary" onclick="/*PAY*/DDMC.go(\\'confirm\\')">去结算</button></div>' +
        DDMC.tabBar({ activeKey: 'home', cartCount: 0 }); };
      DDMC.setupPrototype({ states: { default: { label: '默认态' }, few: { label: '少量态' }, many: { label: '多件态' } },
        onRender(name) { view = name; render(); } });
    });
    DDMC.definePage('confirm', '确认页', () => {
      let view = 'default', done = false;
      window.handleSubmit = () => { done = true; render(); };
      const render = () => { document.getElementById('app-root').innerHTML = done
        ? '<div data-ddmc-block="OrderSuccess" class="bg-card p-12">下单成功</div>'
        : '<div data-ddmc-block="Confirm" class="bg-card p-12">确认 ' + view + '/*GOODS*/</div>' +
          '<button type="button" class="ddmc-btn ddmc-btn--solid" onclick="handleSubmit()">提交订单</button>'; };
      DDMC.setupPrototype({ states: { default: { label: '默认态' }, noted: { label: '有备注态' }, late: { label: '超时态' } },
        onRender(name) { view = name; done = false; /*RENDER*/ render(); } });
    });
  """


@unittest.skipUnless(bc.find_chrome(), '未找到 Chrome / Chromium，可用 DDAPP_CHROME 指定')
class TestMultiPageCheck(unittest.TestCase):
    """多页原型：每个页面都要打开、点过、截到图，报错要说清是哪一页。"""

    def check(self, shots=None, flow=None, **patches):
        app = PAGES_APP
        for slot, code in patches.items():
            app = app.replace(f'/*{slot}*/', code)
        with tempfile.TemporaryDirectory() as tmp:
            page = Path(tmp) / 'pair-prototype.html'
            page.write_text(np.assemble('两页', app, {}), encoding='utf-8')
            return bc.check(page, flow=flow, shots_dir=shots)

    def assert_error(self, report, *parts):
        self.assertTrue(any(all(p in e for p in parts) for e in report.errors), f'期望 {parts}，实际 {report.errors}')

    def test_every_page_is_opened_and_the_main_flow_crosses_pages(self):
        report = self.check()
        self.assertEqual((report.errors, report.warnings), ([], []))
        summary = '\n'.join(report.notes)
        self.assertIn('2 个页面共 6 个状态', summary)
        self.assertIn('去结算 → 提交订单', summary)

    def test_problems_on_the_second_page_are_found_and_name_the_page(self):
        report = self.check(GOODS='<div id="wide" style="width:460px">超宽</div>')
        self.assert_error(report, '[溢出]', '确认页', '默认态', '#wide')
        self.assertFalse(any('清单页' in e for e in report.errors), report.errors)
        self.assert_error(self.check(RENDER="if (name === 'late') null.boom;"), '[脚本]', '确认页', '超时态', 'boom')
        self.assert_error(self.check(RENDER="view = 'x';"), '[状态]', '确认页', '有备注态', '一样')

    def test_controls_on_the_second_page_are_clicked(self):
        report = self.check(GOODS='<button type="button" onclick="missing.value = 1">换一批</button>')
        self.assert_error(report, '[脚本]', '确认页', '换一批', 'missing')

    def test_flow_that_never_leaves_the_first_page_fails(self):
        self.assert_error(self.check(PAY='DDMC.toast(1);return;'), '[主流程]', '去结算', '只弹')

    def test_screenshots_cover_every_page(self):
        with tempfile.TemporaryDirectory() as out:
            names = [Path(p).name for p in self.check(shots=out).shots]
            sizes = {Path(p).read_bytes() for p in Path(out).glob('*.png')}
        self.assertEqual(names, ['pair-goods-1-default.png', 'pair-goods-2-few.png', 'pair-goods-3-many.png',
                                 'pair-confirm-1-default.png', 'pair-confirm-2-noted.png', 'pair-confirm-3-late.png'])
        self.assertEqual(len(sizes), 6, '每张截图都应该是不同的画面')


class TestBrowserCheckCli(unittest.TestCase):
    def run_cli(self, *args, **env):
        return subprocess.run([sys.executable, str(SCRIPTS_DIR / 'validate_prototype.py'), *args],
                              capture_output=True, text=True, env={**os.environ, **env})

    def test_without_browser_static_result_stands_but_gap_is_stated(self):
        done = self.run_cli(str(REPO_ROOT / 'demo-fresh-fruit-prototype.html'), DDAPP_CHROME='/no/such/browser')
        self.assertEqual(done.returncode, 0, done.stdout)
        self.assertIn('未做浏览器校验', done.stdout)

    @unittest.skipUnless(Path('/bin/false').exists(), '用 /bin/false 模拟启动失败的浏览器')
    def test_browser_that_cannot_start_is_not_blamed_on_the_page(self):
        """沙盒里常见：装了浏览器但起不来。应说明没查，而不是判原型不合格。"""
        done = self.run_cli(str(REPO_ROOT / 'demo-fresh-fruit-prototype.html'), DDAPP_CHROME='/bin/false')
        self.assertEqual(done.returncode, 0, done.stdout)
        self.assertIn('未做浏览器校验', done.stdout)
        self.assertIn('启动失败', done.stdout)

    @unittest.skipUnless(bc.find_chrome(), '未找到 Chrome / Chromium，可用 DDAPP_CHROME 指定')
    def test_works_on_the_python_that_ships_with_macos(self):
        """macOS 自带 Python 3.9，临时目录还没有 ignore_cleanup_errors 参数。"""
        class Python39TemporaryDirectory(tempfile.TemporaryDirectory):
            def __init__(self, suffix=None, prefix=None, dir=None):
                super().__init__(suffix, prefix, dir)

        with tempfile.TemporaryDirectory() as tmp:
            page = build(tmp)
            with unittest.mock.patch.object(tempfile, 'TemporaryDirectory', Python39TemporaryDirectory):
                self.assertIsNone(bc.unavailable_reason())
                self.assertEqual(bc.check(page).errors, [])

    @unittest.skipUnless(bc.find_chrome(), '未找到 Chrome / Chromium，可用 DDAPP_CHROME 指定')
    def test_browser_errors_fail_the_run_unless_static(self):
        with tempfile.TemporaryDirectory() as tmp:
            page = build(tmp, PAY="DDMC.toast(1);return;")
            done = self.run_cli(str(page))
            self.assertEqual(done.returncode, 1, done.stdout)
            self.assertIn('[主流程]', done.stdout)
            self.assertEqual(self.run_cli('--static', str(page)).returncode, 0)


@unittest.skipUnless(bc.find_chrome(), '未找到 Chrome / Chromium，可用 DDAPP_CHROME 指定')
class TestScenesInBrowser(unittest.TestCase):
    def test_demo_and_all_scenes_pass(self):
        with tempfile.TemporaryDirectory() as tmp:
            pages = [np.scaffold(sid, None, tmp, scene=sid, offline=True) for sid in np.load_scenes()]
            pages.append(REPO_ROOT / 'demo-fresh-fruit-prototype.html')
            with ThreadPoolExecutor(max_workers=2) as pool:
                reports = list(pool.map(bc.check, pages))
        self.assertEqual({p.name: r.errors for p, r in zip(pages, reports) if r.errors}, {})


if __name__ == '__main__':
    unittest.main()
