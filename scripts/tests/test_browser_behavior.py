#!/usr/bin/env python3
"""黄金场景母版的真实浏览器行为测试（仅用 python3 标准库 + 本机已安装的 Chrome / Chromium）。

静态校验器只查文本，查不出「加购后跳回顶部」「弹层误关」这类运行时问题，因此在无头浏览器里
真正点击页面，再读回结果。找不到浏览器时整组跳过，可用环境变量 DDAPP_CHROME 指定可执行文件。

运行：python3 -m unittest discover -s scripts/tests -v
"""

import html
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SCRIPTS_DIR))

import new_prototype as np

CHROME_CANDIDATES = [
    'google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'chrome', 'msedge',
    '/opt/pw-browsers/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
]
PROBE_RE = re.compile(r'<pre id="ddapp-probe">(.*?)</pre>', re.S)

# 注入到页面里的公共辅助函数，body 段由各用例提供，return 的对象会以 JSON 形式读回
PROBE_TEMPLATE = """<script>
(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const $ = (sel, scope = document) => scope.querySelector(sel);
  const $$ = (sel, scope = document) => [...scope.querySelectorAll(sel)];
  const root = $('#app-root');
  const pageScroll = () => $$('.ddmc-page-scroll', root).find(el => el.scrollHeight > el.clientHeight);
  const openSheets = () => $$('.ddmc-sheet-backdrop[data-open="true"]').map(el => el.id);
  const byText = (text, scope = $('#app-viewport')) => $$('button', scope).find(el => el.textContent.includes(text));
  const goState = async key => { DDMC.setState(key); await wait(80); };
  const errors = [];
  window.addEventListener('error', e => errors.push(e.message));
  if (document.readyState === 'loading') await new Promise(r => window.addEventListener('DOMContentLoaded', r));
  let result;
  try { result = await (async () => { %s })(); } catch (err) { result = { probeError: String(err && err.stack || err) }; }
  if (errors.length) result.pageErrors = errors;
  const pre = document.createElement('pre');
  pre.id = 'ddapp-probe';
  pre.textContent = JSON.stringify(result);
  document.body.appendChild(pre);
})();
</script>
</body>"""


def find_chrome():
    override = os.environ.get('DDAPP_CHROME')
    for candidate in ([override] if override else CHROME_CANDIDATES):
        found = shutil.which(candidate)
        if found:
            return found
    return None


CHROME = find_chrome()


def probe(scene, body, window='1200,1000'):
    """生成场景原型，在无头浏览器里执行 body，返回其结果字典。"""
    with tempfile.TemporaryDirectory() as tmp:
        page = np.scaffold('probe', None, tmp, scene=scene, offline=True)
        content = page.read_text(encoding='utf-8')
        head, sep, tail = content.rpartition('</body>')
        page.write_text(head + PROBE_TEMPLATE.replace('%s', body) + tail, encoding='utf-8')
        cmd = [CHROME, '--headless', '--disable-gpu', f'--window-size={window}', '--virtual-time-budget=8000',
               f'--user-data-dir={tmp}/profile', '--dump-dom', page.as_uri()]
        if hasattr(os, 'geteuid') and os.geteuid() == 0:
            cmd.insert(1, '--no-sandbox')
        done = subprocess.run(cmd, capture_output=True, text=True, encoding='utf-8', timeout=60)
    match = PROBE_RE.search(done.stdout)
    if not match:
        raise AssertionError(f'{scene}: 浏览器没有返回结果\n{done.stderr[-800:]}')
    result = json.loads(html.unescape(match[1]))
    if 'probeError' in result or 'pageErrors' in result:
        raise AssertionError(f'{scene}: {result}')
    return result


@unittest.skipUnless(CHROME, '未找到 Chrome / Chromium，可用 DDAPP_CHROME 指定')
class TestRerenderKeepsUiState(unittest.TestCase):
    """场景用 innerHTML 整页重绘，底座必须保住用户正在使用的界面状态。"""

    def test_add_to_cart_keeps_page_scroll(self):
        body = """
          const el = pageScroll(); el.scrollTop = 200;
          const before = root.innerHTML;
          $('[onclick*="Add"][onclick*="art("]', el).click();
          await wait(80);
          return { rerendered: root.innerHTML !== before, top: pageScroll().scrollTop };
        """
        for scene in ('home', 'promo-venue', 'search-result'):
            with self.subTest(scene=scene):
                self.assertEqual(probe(scene, body), {'rerendered': True, 'top': 200})

    def test_state_tab_switch_starts_from_top_with_sheet_closed(self):
        result = probe('promo-venue', """
          pageScroll().scrollTop = 200;
          DDMC.openSheet('rule-sheet');
          await goState('claimed');
          return { top: pageScroll().scrollTop, sheets: openSheets() };
        """)
        self.assertEqual(result, {'top': 0, 'sheets': []})

    def test_changing_quantity_inside_sheet_keeps_it_open(self):
        added = probe('cart', """
          await goState('addonSheet');
          $('#addon-sheet button[aria-label="加入购物车"]').click();
          await wait(80);
          return { sheets: openSheets(), badge: $('#addon-sheet .ddmc-badge').textContent };
        """)
        self.assertEqual(added, {'sheets': ['addon-sheet'], 'badge': '1'})
        stepped = probe('promo-venue', """
          await goState('discountSheet');
          const count = () => $$('[onclick^="handleStepCart"]', $('#discount-sheet')).length;
          const before = count();
          $('[onclick*=",-1)"]', $('#discount-sheet')).click();
          await wait(80);
          return { sheets: openSheets(), removed: count() < before };
        """)
        self.assertEqual(stepped, {'sheets': ['discount-sheet'], 'removed': True})

    def test_sheet_closed_by_handler_stays_closed(self):
        result = probe('promo-venue', """
          byText('去结算').click();
          const opened = openSheets();
          byText('提交订单').click();
          await wait(80);
          return { opened, after: openSheets(), done: !!$('[data-ddmc-block="OrderSuccessBanner"]') };
        """)
        self.assertEqual(result, {'opened': ['checkout-sheet'], 'after': [], 'done': True})

    def test_search_input_keeps_focus_and_caret(self):
        result = probe('address-select', """
          const input = () => $('input', root);
          input().focus();
          input().value = '张江高科';
          input().setSelectionRange(2, 2);
          input().dispatchEvent(new InputEvent('input', { bubbles: true }));
          await wait(80);
          return { focused: document.activeElement === input(), value: input().value, caret: input().selectionStart };
        """)
        self.assertEqual(result, {'focused': True, 'value': '张江高科', 'caret': 2})

    def test_rerender_waits_for_ime_composition(self):
        result = probe('address-select', """
          const input = $('input', root);
          input.focus();
          input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
          input.value = 'zhang';
          input.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }));
          await wait(80);
          const sameNodeWhileComposing = $('input', root) === input;
          input.value = '长泰';
          input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: '长泰' }));
          await wait(80);
          return { sameNodeWhileComposing, value: $('input', root).value, filtered: !root.textContent.includes('叮咚买菜总部园区') };
        """)
        self.assertEqual(result, {'sameNodeWhileComposing': True, 'value': '长泰', 'filtered': True})

    def test_switching_category_resets_only_the_product_list(self):
        result = probe('category', """
          const panes = () => $$('.overflow-y-auto', root);
          // 压低视口，保证左右两栏都能滚动
          $('#app-viewport').style.height = '420px';
          panes()[0].scrollTop = 60; panes()[1].scrollTop = 90;
          const before = panes().map(el => el.scrollTop);
          $$('[onclick^="handleSelectSideCat"]', root)[3].click();
          await wait(80);
          return { before, after: panes().map(el => el.scrollTop) };
        """)
        self.assertEqual(result, {'before': [60, 90], 'after': [60, 0]})


@unittest.skipUnless(CHROME, '未找到 Chrome / Chromium，可用 DDAPP_CHROME 指定')
class TestViewerChrome(unittest.TestCase):
    """查看器外壳：极简工具栏只占一行，手机画布在工具栏以下垂直居中。"""

    def test_canvas_is_vertically_centered_below_toolbar(self):
        body = """
          const bar = $('.ddmc-viewer-toolbar').getBoundingClientRect();
          const phone = $('#viewer-device-shell').getBoundingClientRect();
          return { above: Math.round(phone.top - bar.bottom), below: Math.round(innerHeight - phone.bottom),
                   offCenter: Math.round(phone.left + phone.width / 2 - document.documentElement.clientWidth / 2) };
        """
        tall = probe('home', body, window='1200,1300')
        self.assertGreater(tall['above'], 40)
        self.assertLessEqual(abs(tall['above'] - tall['below']), 1)
        self.assertLessEqual(abs(tall['offCenter']), 1)
        short = probe('home', body, window='1200,700')
        self.assertGreaterEqual(short['above'], 12, '窗口太矮时应改为滚动，不能把手机顶部裁掉')

    def test_toolbar_stays_on_one_slim_row(self):
        body = """
          const bar = $('.ddmc-viewer-toolbar').getBoundingClientRect();
          const inside = $$('.ddmc-viewer-toolbar button[id]').every(el => {
            const r = el.getBoundingClientRect(); return r.left >= bar.left && r.right <= bar.right + 0.5;
          });
          return { slim: bar.height <= 44, inside, pageOverflow: document.documentElement.scrollWidth > innerWidth };
        """
        for window in ('1400,1000', '620,1000'):
            with self.subTest(window=window):
                self.assertEqual(probe('home', body, window=window), {'slim': True, 'inside': True, 'pageOverflow': False})

    def test_icon_buttons_are_named_and_report_state(self):
        result = probe('home', """
          const frame = $('#btn-frame-toggle'), outline = $('#btn-outline-toggle');
          const read = () => [frame.getAttribute('aria-pressed'), $('#viewer-device-shell').dataset.deviceFrame,
                              outline.getAttribute('aria-pressed'), 'ddmcOutline' in $('#viewer-screen-wrap').dataset];
          const before = read(); frame.click(); outline.click();
          return { before, after: read(), unnamed: $$('.ddmc-viewer-toolbar button').filter(b => !(b.getAttribute('aria-label') || b.textContent).trim()).length };
        """)
        self.assertEqual(result, {'before': ['true', 'on', 'false', False], 'after': ['false', 'off', 'true', True], 'unnamed': 0})

    def test_one_theme_button_flips_and_returns_to_system(self):
        result = probe('home', """
          const btn = $('#btn-theme-toggle');
          const read = () => [document.documentElement.dataset.theme, btn.dataset.themeMode, btn.getAttribute('aria-label')];
          const start = read(); btn.click(); const flipped = read(); btn.click();
          return { start, flipped, back: read() };
        """)
        self.assertEqual(result, {'start': ['light', 'system', '切换到深色'], 'flipped': ['dark', 'dark', '切换到浅色'],
                                  'back': ['light', 'system', '切换到深色']})

    def test_arrow_keys_step_through_states_except_while_typing(self):
        result = probe('address-select', """
          const active = () => $('.ddmc-viewer-tab[data-active="true"]').dataset.stateKey;
          const press = (key, target = document.body) => target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
          const seen = [active()];
          press('ArrowRight'); seen.push(active());
          press('ArrowLeft'); seen.push(active());
          press('ArrowLeft'); seen.push(active());
          press('ArrowRight'); press('ArrowRight', $('input', root)); seen.push(active());
          return { seen };
        """)
        self.assertEqual(result, {'seen': ['default', 'homeSelected', 'default', 'addSheet', 'default']})


@unittest.skipUnless(CHROME, '未找到 Chrome / Chromium，可用 DDAPP_CHROME 指定')
class TestSceneInteractions(unittest.TestCase):
    def test_cart_checkout_ends_with_order_result(self):
        result = probe('cart', """
          const paid = $('#estimate-sheet').textContent.match(/确认去结算 · ¥([\\d.]+)/);
          byText('去结算(').click();
          const opened = openSheets();
          byText('提交订单').click();
          await wait(80);
          const done = $('[data-ddmc-block="CartOrderSuccess"]');
          return { opened, sheets: openSheets(), hasOrderNo: /DD\\d+/.test(done.textContent),
                   settleBar: !!$('[data-ddmc-block="CartSettleBar"]') };
        """)
        self.assertEqual(result, {'opened': ['estimate-sheet'], 'sheets': [], 'hasOrderNo': True, 'settleBar': False})

    def test_cart_promotions_follow_the_quantity(self):
        result = probe('cart', """
          const read = () => ({
            bundle: root.textContent.includes('已享8折'),
            estimate: root.textContent.includes('预估到手价'),
            gift: root.textContent.includes('已满29元'),
            rows: $$('#estimate-sheet [data-row]').map(el => [el.dataset.row, parseFloat(el.lastElementChild.textContent.replace(/[^\\d.]/g, ''))])
          });
          const met = read();
          handleCartStep('k2', -1); handleCartStep('k3', -1); handleCartStep('k1', -1);
          await wait(80);
          return { met, unmet: read() };
        """)
        met, unmet = result['met'], result['unmet']
        # 8.9 + 20.9 + 19.9 + 15.9 = 65.6；满折 (20.9 + 19.9 + 15.9) × 20% = 11.3；满39减8
        self.assertEqual(dict(met['rows']), {'raw': 65.6, 'bundle': 11.3, 'promo': 8.0, 'final': 46.3})
        self.assertTrue(met['bundle'] and met['estimate'] and met['gift'])
        self.assertEqual(dict(unmet['rows']), {'raw': 15.9, 'bundle': 0.0, 'promo': 0.0, 'final': 15.9})
        self.assertFalse(unmet['bundle'] or unmet['estimate'] or unmet['gift'])

    def test_choosing_nearby_address_changes_selection(self):
        result = probe('address-select', """
          const checked = () => $$('button', root).filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.textContent.trim());
          byText('长泰广场西区').click();
          await wait(80);
          return { checked: checked().map(t => t.includes('长泰广场西区')) };
        """)
        self.assertEqual(result, {'checked': [True]})

    def test_text_left_buttons_are_left_aligned(self):
        """button 默认居中，标了 text-left 的整行按钮（地址、客服问题等）必须真的左对齐。"""
        body = """
          const els = $$('#app-viewport .text-left');
          return { found: els.length > 0, wrong: els.filter(el => getComputedStyle(el).textAlign !== 'left').length };
        """
        for scene in ('address-select', 'customer-service', 'checkout'):
            with self.subTest(scene=scene):
                self.assertEqual(probe(scene, body), {'found': True, 'wrong': 0})

    def test_selected_markers_and_badges_are_visible(self):
        """选中下划线、竖条和角标靠 left-0 / right-0 等定位类撑开，缺了定义就会缩成 0 或跑到另一边。"""
        size = """
          const el = $('%s', root);
          const r = el.getBoundingClientRect();
          return { w: Math.round(r.width) > 0, h: Math.round(r.height) > 0 };
        """
        markers = {
            'order-list': '.absolute.left-0.right-0',
            'coupons': '.absolute.left-0.right-0',
            'supermarket': '.absolute.left-0.right-0',
            'category': '.absolute.left-0.top-9',
        }
        for scene, selector in markers.items():
            with self.subTest(scene=scene):
                self.assertEqual(probe(scene, size.replace('%s', selector)), {'w': True, 'h': True})
        with self.subTest(scene='cart'):
            gap = probe('cart', """
              const el = $('.absolute.top-0.right-0', root);
              return { right: Math.round(el.offsetParent.getBoundingClientRect().right - el.getBoundingClientRect().right) };
            """)
            self.assertEqual(gap, {'right': 0})

    def test_every_class_used_by_scenes_is_defined_in_shell(self):
        body = r"""
          const defined = new Set();
          const collect = rules => [...rules].forEach(rule => {
            for (const m of (rule.selectorText || '').matchAll(/\.((?:[\w-]|\\.)+)/g)) defined.add(m[1].replace(/\\/g, ''));
            if (rule.cssRules) collect(rule.cssRules);
          });
          [...document.styleSheets].forEach(sheet => collect(sheet.cssRules));
          const missing = new Set();
          for (const tab of $$('#viewer-state-tabs .ddmc-viewer-tab').map(b => b.dataset.stateKey)) {
            await goState(tab);
            $$('#app-viewport *').forEach(el => el.classList.forEach(name => { if (!defined.has(name)) missing.add(name); }));
          }
          return { sane: defined.has('flex') && defined.has('ddmc-btn'), missing: [...missing].sort() };
        """
        scenes = list(np.load_scenes())
        with ThreadPoolExecutor(max_workers=4) as pool:
            results = dict(zip(scenes, pool.map(lambda sid: probe(sid, body), scenes)))
        self.assertEqual({sid: r for sid, r in results.items() if r != {'sane': True, 'missing': []}}, {})

    def test_no_scene_overflows_the_390_viewport(self):
        body = """
          const bad = [];
          for (const tab of $$('#viewer-state-tabs .ddmc-viewer-tab').map(b => b.dataset.stateKey)) {
            await goState(tab);
            if (root.scrollWidth > root.clientWidth) bad.push(tab + ':' + root.scrollWidth);
            $$('.ddmc-page-scroll', root).forEach(el => { if (el.scrollWidth > el.clientWidth) bad.push(tab + ':scroll'); });
          }
          return { width: root.clientWidth, bad };
        """
        scenes = list(np.load_scenes())
        with ThreadPoolExecutor(max_workers=4) as pool:
            results = dict(zip(scenes, pool.map(lambda sid: probe(sid, body), scenes)))
        self.assertEqual({sid: r for sid, r in results.items() if r != {'width': 390, 'bad': []}}, {})


if __name__ == '__main__':
    unittest.main()
