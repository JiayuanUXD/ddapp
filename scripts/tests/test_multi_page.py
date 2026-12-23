#!/usr/bin/env python3
"""多页串联：一个 HTML 里放多个页面，导航、返回、购物车与订单在页面之间保持一致。

运行：python3 -m unittest discover -s scripts/tests -v
"""

import html
import json
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SCRIPTS_DIR))
sys.path.insert(0, str(Path(__file__).resolve().parent))

import new_prototype as np
import validate_prototype as vp
from browser_check import run_chrome
from test_browser_behavior import CHROME, PROBE_RE, PROBE_TEMPLATE

# 两个最小页面：同名事件函数、各自的状态，用来验证运行时本身
TINY = """
DDMC.definePage('a', '甲页', () => {
  let n = 0;
  window.handleBump = () => { n += 1; render(); };
  const render = () => { document.getElementById('app-root').innerHTML =
    '<div class="ddmc-page-scroll"><b id="n">甲' + n + '</b><div style="height:2000px"></div></div>'; };
  DDMC.setupPrototype({ states: { one: { label: '甲一' }, two: { label: '甲二' } },
    onRender(s) { n = s === 'two' ? 20 : 0; render(); } });
});
DDMC.definePage('b', '乙页', () => {
  let n = 0;
  window.handleBump = () => { n += 10; render(); };
  window.handleTick = () => { setInterval(() => { n += 1; render(); }, 20); };
  const render = () => { document.getElementById('app-root').innerHTML = '<b id="n">乙' + n + '</b>'; };
  DDMC.setupPrototype({ states: { one: { label: '乙一' }, two: { label: '乙二' } },
    onRender(s) { n = s === 'two' ? 200 : 0; render(); } });
});
"""


def run_page(page, body, query=''):
    """在无头浏览器里打开 page 并执行 body，返回其结果。"""
    content = page.read_text(encoding='utf-8')
    head, _, tail = content.rpartition('</body>')
    page.write_text(head + PROBE_TEMPLATE.replace('%s', body) + tail, encoding='utf-8')
    stdout, stderr = run_chrome(['--window-size=1200,1000', '--virtual-time-budget=12000', '--dump-dom'], page.as_uri() + query, 60)
    match = PROBE_RE.search(stdout)
    if not match:
        raise AssertionError(f'浏览器没有返回结果\n{stderr[-800:]}')
    result = json.loads(html.unescape(match[1]))
    if isinstance(result, dict) and ('probeError' in result or 'pageErrors' in result):
        raise AssertionError(result)
    return result


def probe_pages(pages, body, query=''):
    with tempfile.TemporaryDirectory() as tmp:
        return run_page(np.scaffold('flow', None, tmp, pages=pages, offline=True), body, query)


def probe_script(script, body, query=''):
    with tempfile.TemporaryDirectory() as tmp:
        page = Path(tmp) / 'tiny.html'
        page.write_text(np.assemble('多页', script, {}), encoding='utf-8')
        return run_page(page, body, query)


class TestScaffoldPages(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)

    def test_pages_are_combined_into_one_file(self):
        out = np.scaffold('shop', '下单主链路', self.tmp.name, pages=['home', 'cart'], offline=True)
        content = out.read_text(encoding='utf-8')
        app = vp.APP_SCRIPT_RE.search(content).group(1)
        self.assertIn("DDMC.definePage('home', '首页主频道'", app)
        self.assertIn("DDMC.definePage('cart', ", app)
        self.assertIn('<title>下单主链路</title>', content)
        for key in ('home-outing-banner', 'cart-soda'):  # 每个页面引用的图片都要进图片槽
            self.assertIn(f'"{key}"', content)
        self.assertEqual(vp.validate_file(out).errors, [])

    def test_custom_page_gets_a_blank_starter_with_its_own_title(self):
        out = np.scaffold('shop', None, self.tmp.name, pages=['home', 'coupon-rain=红包雨'], offline=True)
        app = vp.APP_SCRIPT_RE.search(out.read_text(encoding='utf-8')).group(1)
        self.assertIn("DDMC.definePage('coupon-rain', '红包雨'", app)

    def test_bad_page_lists_are_rejected_with_the_reason(self):
        for pages, reason in ((['home', 'nope'], '未知场景'), (['home', 'home'], '重复'), (['home', 'Bad=标题'], '不合法')):
            with self.subTest(pages=pages), self.assertRaisesRegex(ValueError, reason):
                np.scaffold('shop', None, self.tmp.name, pages=pages, offline=True)

    def test_cli_generates_pages(self):
        done = subprocess.run([sys.executable, '-B', str(SCRIPTS_DIR / 'new_prototype.py'), 'shop', '--pages', 'home,cart',
                               '--out-dir', self.tmp.name, '--offline-media', '--no-update-check'],
                              capture_output=True, text=True, encoding='utf-8')
        self.assertEqual(done.returncode, 0, done.stderr)
        self.assertIn('home → cart', done.stdout)
        self.assertTrue((Path(self.tmp.name) / 'shop-prototype.html').exists())


@unittest.skipUnless(CHROME, '未找到 Chrome / Chromium，可用 DDAPP_CHROME 指定')
class TestPageRuntime(unittest.TestCase):
    def test_first_page_shows_and_back_returns_to_it_as_it_was(self):
        self.assertEqual(probe_script(TINY, """
          const n = () => $('#n').textContent;
          const start = n(); handleBump(); pageScroll().scrollTop = 300;
          DDMC.go('b'); const there = n(); handleBump(); const bumped = n();
          DDMC.back(); const again = n(); const top = pageScroll().scrollTop; handleBump();
          return { start, there, bumped, again, top, own: n() };
        """), {'start': '甲0', 'there': '乙0', 'bumped': '乙10', 'again': '甲1', 'top': 300, 'own': '甲2'})

    def test_page_left_by_back_starts_over_next_time(self):
        self.assertEqual(probe_script(TINY, """
          DDMC.go('b'); handleBump(); DDMC.back(); DDMC.go('b');
          return $('#n').textContent;
        """), '乙0')

    def test_timers_of_a_page_stop_painting_after_leaving_it(self):
        self.assertEqual(probe_script(TINY, """
          DDMC.go('b'); handleTick(); await wait(100); const ticking = $('#n').textContent !== '乙0';
          DDMC.back(); await wait(100);
          return { ticking, shown: $('#n').textContent };
        """), {'ticking': True, 'shown': '甲0'})

    def test_toolbar_follows_the_page_and_can_switch_it(self):
        self.assertEqual(probe_script(TINY, """
          const picker = $('#viewer-page-select'), tabs = () => $$('#viewer-state-tabs button').map(b => b.textContent).join();
          const first = { tabs: tabs(), options: [...picker.options].map(o => o.textContent).join(), shown: picker.offsetWidth > 0 };
          picker.value = 'b'; picker.dispatchEvent(new Event('change', { bubbles: true }));
          $('[data-state-key="two"]').click();
          return { first, tabs: tabs(), n: $('#n').textContent, picked: picker.value, hash: location.hash };
        """), {'first': {'tabs': '甲一,甲二', 'options': '甲页,乙页', 'shown': True},
               'tabs': '乙一,乙二', 'n': '乙200', 'picked': 'b', 'hash': '#page=b&state=two'})

    def test_link_opens_a_given_page_and_state(self):
        self.assertEqual(probe_script(TINY, "return { n: $('#n').textContent, picked: $('#viewer-page-select').value };",
                                      '#page=b&state=two'), {'n': '乙200', 'picked': 'b'})

    def test_missing_page_and_empty_history_fall_back_to_a_toast(self):
        self.assertEqual(probe_script(TINY, """
          const toast = () => $('#app-toast-text').textContent;
          const went = DDMC.go('nope', '进入会场'), first = toast();
          DDMC.back('', '返回上一页');
          return { went, first, second: toast(), n: $('#n').textContent };
        """), {'went': False, 'first': '进入会场', 'second': '返回上一页', 'n': '甲0'})

    def test_single_page_prototype_has_no_page_picker_and_keeps_toasts(self):
        with tempfile.TemporaryDirectory() as tmp:
            result = run_page(np.scaffold('one', None, tmp, scene='home', offline=True), """
              const before = root.innerHTML;
              byText('我的').click();
              return { picker: $('#viewer-page-select').offsetWidth, same: root.innerHTML === before,
                       toast: $('#app-toast-text').textContent, count: DDMC.cart.count(7) };
            """)
        self.assertEqual(result, {'picker': 0, 'same': True, 'toast': '切换到我的', 'count': 7})


# 主链路上的读数：角标、合计都从页面上读，不读内部变量
FLOW_HELPERS = r"""
  const page = () => $('#viewer-page-select').value;
  const badge = () => { const el = $$('.ddmc-badge', root).pop(); return el ? Number(el.textContent) : 0; };
  const tab = async name => { $$('button', root).filter(b => b.textContent.trim().replace(/^\d+/, '') === name).pop().click(); await wait(60); };
  const tap = async (text, scope) => { byText(text, scope).click(); await wait(60); };
  const money = el => { const m = /[¥￥]\s*([\d.]+)/.exec(el.textContent.replace(/\s+/g, '')); return m && m[1]; };
  const block = name => $('[data-ddmc-block="' + name + '"]');
"""


@unittest.skipUnless(CHROME, '未找到 Chrome / Chromium，可用 DDAPP_CHROME 指定')
class TestShoppingFlow(unittest.TestCase):
    """黄金场景串起来后，跳转真的发生，件数与金额前后一致。"""

    PAGES = ['home', 'category', 'cart', 'checkout', 'payment-result', 'order-detail', 'profile']

    def flow(self, body, pages=None):
        return probe_pages(pages or self.PAGES, FLOW_HELPERS + body)

    def test_tab_bar_reaches_each_page_and_badges_agree(self):
        self.assertEqual(self.flow("""
          const seen = { start: [page(), badge()] };
          for (const name of ['分类', '购物车', '我的', '首页']) { await tab(name); seen[name] = [page(), badge()]; }
          return seen;
        """), {'start': ['home', 4], '分类': ['category', 4], '购物车': ['cart', 4], '我的': ['profile', 4], '首页': ['home', 4]})

    def test_product_added_elsewhere_shows_up_in_the_cart(self):
        self.assertEqual(self.flow("""
          const card = $$('.bg-card', block('ProductWaterfall')).find(el => el.textContent.includes('石斑鱼'));
          $('button', card).click(); await wait(60);
          const after = badge();
          await tab('购物车');
          const row = root.textContent.includes('深海鲜活珍珠龙胆石斑鱼'), total = badge();
          $('[data-state-key="empty"]').click(); await wait(60);
          await tab('首页');
          return { after, row, total, emptied: badge() };
        """), {'after': 5, 'row': True, 'total': 5, 'emptied': 0})

    def test_amount_and_items_stay_the_same_until_the_order_page(self):
        result = self.flow(r"""
          await tab('购物车');
          const cart = money(block('CartSettleBar'));
          await tap('去结算');
          const at = page(), checkout = money(block('CheckoutPayBar')), count = /共 (\d+) 件/.exec(root.textContent)[1];
          await tap('立即支付');
          const paidAt = page(), paid = money(block('PaymentResultHeader'));
          await tap('查看订单');
          const orderAt = page(), order = money($$('.border-t', block('OrderItemList')).pop()), rows = $$('img', block('OrderItemList')).length;
          DDMC.go('cart', '', { tab: true }); await wait(60);
          return { at, paidAt, orderAt, amounts: [checkout, paid, order].every(v => v === cart) || [cart, checkout, paid, order],
                   positive: Number(cart) > 0, count, rows, left: badge() };
        """)
        self.assertEqual(result, {'at': 'checkout', 'paidAt': 'payment-result', 'orderAt': 'order-detail', 'amounts': True,
                                  'positive': True, 'count': '4', 'rows': 4, 'left': 0})

    def test_unchecked_products_stay_in_the_cart_after_paying(self):
        self.assertEqual(self.flow("""
          await tab('购物车');
          $('[onclick^="handleToggleCartItem"]').click(); await wait(60);
          await tap('去结算'); await tap('立即支付');
          DDMC.go('cart', '', { tab: true }); await wait(60);
          return badge();
        """), 1)

    def test_back_goes_to_where_you_came_from(self):
        self.assertEqual(self.flow("""
          await tab('购物车'); await tap('去结算');
          $('[aria-label="返回"]').click(); await wait(60); const first = page();
          await tap('去结算'); await tap('立即支付');
          $('[aria-label="返回"]').click(); await wait(60);
          return { first, afterPaying: page() };
        """), {'first': 'cart', 'afterPaying': 'cart'})  # 支付后不能退回已提交的确认页

    def test_tapping_a_product_opens_that_product(self):
        self.assertEqual(self.flow("""
          const card = $$('[role="link"]', block('ProductWaterfall')).find(el => el.textContent.includes('石斑鱼'));
          $('img', card).click(); await wait(60);
          const title = block('ProductSummary').textContent.includes('深海鲜活珍珠龙胆石斑鱼'), strawberry = root.textContent.includes('丹东');
          const at = page(), before = badge();
          await tap('加入购物车', root); await wait(60); await tap('去购物车');
          return { at, title, strawberry, now: page(), added: badge() - before, row: root.textContent.includes('深海鲜活珍珠龙胆石斑鱼') };
        """, ['home', 'product-detail', 'cart']),
            {'at': 'product-detail', 'title': True, 'strawberry': False, 'now': 'cart', 'added': 1, 'row': True})

    def test_delivery_address_follows_the_user(self):
        body = """
          const seen = [];
          const has = text => root.textContent.includes(text);
          for (const [title, detail] of [['张江创意工坊·集镇站', '申江路5005号'], ['静安嘉里中心 2号楼', '南京西路1266号']]) {
            await tab('首页');
            byText(title, $('#address-sheet')).click(); await wait(60);
            const home = has(title);
            await tab('购物车'); const cart = has(title);
            if (!badge()) { await tap('一键加购热销草莓'); }
            await tap('去结算'); const checkout = has(title) && has(detail);
            await tap('立即支付'); await tap('查看订单');
            seen.push([home, cart, checkout, has(title) && has(detail)]);
            DDMC.go('home', '', { tab: true }); await wait(60);
          }
          return seen;
        """
        self.assertEqual(self.flow(body), [[True] * 4] * 2)

    def test_address_picked_on_the_address_page_is_used(self):
        self.assertEqual(self.flow("""
          const before = root.textContent.includes('张江科学之门公寓');
          DDMC.go('address-select'); await wait(60);
          await tap('张江科学之门公寓');
          DDMC.go('cart', '', { tab: true }); await wait(60); const cart = root.textContent.includes('张江科学之门公寓');
          await tab('首页');
          return { before, cart, home: root.textContent.includes('张江科学之门公寓') };
        """, ['home', 'cart', 'address-select']), {'before': False, 'cart': True, 'home': True})

    def test_every_built_in_scene_works_as_one_page_of_a_big_flow(self):
        scenes = list(np.load_scenes())
        result = self.flow("""
          const blank = [];
          for (const option of $('#viewer-page-select').options) {
            DDMC.go(option.value); await wait(20);
            if (!root.textContent.trim()) blank.push(option.value);
          }
          return { count: $('#viewer-page-select').options.length, blank };
        """, scenes)
        self.assertEqual(result, {'count': len(scenes), 'blank': []})


class TestValidatePages(unittest.TestCase):
    """静态校验：多页文件逐页检查，报错带页面名。"""

    def errors(self, script):
        return vp.validate_content(np.assemble('多页', script, {}), 'pages.html').errors

    def test_scaffolded_flow_passes(self):
        with tempfile.TemporaryDirectory() as tmp:
            page = np.scaffold('flow', None, tmp, pages=TestShoppingFlow.PAGES, offline=True)
            self.assertEqual(vp.validate_file(page).errors, [])

    def test_too_few_states_names_the_page(self):
        third = ", three: { label: '甲三' } }"
        errors = self.errors(TINY.replace("two: { label: '甲二' } }", "two: { label: '甲二' }" + third))
        states = [e for e in errors if e.startswith('[状态]')]
        self.assertEqual(len(states), 1, errors)
        self.assertIn('乙页', states[0])

    def test_handler_that_is_not_on_window_is_flagged(self):
        """页面代码在函数里执行，内联事件只能调用挂在 window 上的函数。"""
        script = TINY.replace('window.handleBump = () => { n += 10; render(); };',
                              "function handleInner() {} const html = '<button onclick=\"handleInner()\">x</button>';")
        self.assertTrue(any('[事件]' in e and 'handleInner' in e and 'window.' in e for e in self.errors(script)), self.errors(script))
        shared = 'function handleShared() {}\n' + TINY.replace('let n = 0;', "let n = 0; const html = '<button onclick=\"handleShared()\">x</button>';", 1)
        self.assertFalse(any('handleShared' in e for e in self.errors(shared)))


class TestSceneData(unittest.TestCase):
    def test_same_product_has_the_same_price_in_every_scene(self):
        prices = {}
        pattern = re.compile(r"title: '([^']+)'((?:(?!title: ')[\s\S]){0,400}?)\bprice: '?([\d.]+)")
        for path in sorted(np.SCENES_DIR.glob('*.js')):
            for m in pattern.finditer(path.read_text(encoding='utf-8')):
                prices.setdefault(m[1], {}).setdefault(float(m[3]), []).append(path.stem)
        self.assertGreater(len(prices), 40)
        self.assertEqual({title: found for title, found in prices.items() if len(found) > 1}, {})

    def test_default_address_is_the_same_everywhere(self):
        for scene in ('home', 'cart', 'checkout', 'order-detail', 'address-select'):
            self.assertIn('张江创意工坊·集镇站', (np.SCENES_DIR / f'{scene}.js').read_text(encoding='utf-8'), scene)

    def test_membership_fee_and_balance_agree_between_pages(self):
        read = lambda name: (np.SCENES_DIR / f'{name}.js').read_text(encoding='utf-8')
        fee = re.search(r'vipCardPrice: ([\d.]+)', read('checkout'))[1].removesuffix('.0')
        self.assertIn(f"ctaText = '¥{fee}开季卡 >'", np.SHELL_PATH.read_text(encoding='utf-8'))
        balance = re.search(r'可用 (¥[\d.]+)', read('checkout'))[1]
        self.assertIn(f"label: '余额·充值', val: '{balance}'", read('profile'))
        self.assertIn(re.search(r"contact: '\S+ (\S+)'", read('checkout'))[1], read('profile'))

    def test_checkout_sample_amount_is_computed_from_its_items(self):
        source = (np.SCENES_DIR / 'checkout.js').read_text(encoding='utf-8')
        self.assertNotRegex(source, r'goodsRawTotal: [\d.]')


if __name__ == '__main__':
    unittest.main()
