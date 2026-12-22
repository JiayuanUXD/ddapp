#!/usr/bin/env python3
"""手机上打开原型：去掉外壳和工具栏，页面铺满屏幕，评审工具收进侧边把手。

Chrome 窗口最窄 500px，所以把原型放进手机大小的 iframe 里测，结果用 postMessage 传回外层页面。
"""

import html
import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import new_prototype as np
from browser_check import run_chrome
from test_browser_behavior import CHROME, PROBE_RE, PROBE_TEMPLATE

SEND = ("<script>new MutationObserver((_, watcher) => { const pre = document.getElementById('ddapp-probe');"
        " if (pre) { watcher.disconnect(); parent.postMessage(pre.textContent, '*'); } }).observe(document.body, { childList: true });</script>")
HOST = """<!DOCTYPE html><body style="margin:0"><iframe src="page.html" style="border:0;width:%dpx;height:%dpx"></iframe>
<script>addEventListener('message', e => { const pre = document.createElement('pre'); pre.id = 'ddapp-probe'; pre.textContent = e.data; document.body.appendChild(pre); });</script></body>"""

SHOWN = """
  const shown = el => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
"""


def phone(body, *, size=(390, 700), scene='cart', pages=None):
    with tempfile.TemporaryDirectory() as tmp:
        source = np.scaffold('phone', None, tmp, **({'pages': pages} if pages else {'scene': scene}), offline=True)
        head, _, tail = source.read_text(encoding='utf-8').rpartition('</body>')
        probe = PROBE_TEMPLATE.replace('%s', SHOWN + body).replace('</body>', '')
        (Path(tmp) / 'page.html').write_text(head + SEND + probe + '</body>' + tail, encoding='utf-8')
        host = Path(tmp) / 'host.html'
        host.write_text(HOST % size, encoding='utf-8')
        stdout, stderr = run_chrome(['--window-size=1200,1000', '--virtual-time-budget=20000', '--dump-dom'], host.as_uri(), 60)
    match = PROBE_RE.search(stdout)
    if not match:
        raise AssertionError(f'浏览器没有返回结果\n{stderr[-800:]}')
    result = json.loads(html.unescape(match[1]))
    if isinstance(result, dict) and ('probeError' in result or 'pageErrors' in result):
        raise AssertionError(result)
    return result


@unittest.skipUnless(CHROME, '未找到 Chrome / Chromium，可用 DDAPP_CHROME 指定')
class TestPhonePreview(unittest.TestCase):
    def test_page_fills_the_phone_screen(self):
        """工具栏不占位置，底部操作栏在首屏内；真手机自带状态栏，假的不再画。"""
        for size in ((360, 640), (430, 860)):
            with self.subTest(size=size):
                self.assertEqual(phone("""
                  const view = $('#app-viewport').getBoundingClientRect(), pay = byText('去结算').getBoundingClientRect();
                  return { toolbar: shown($('.ddmc-viewer-toolbar')), view: [view.left, view.top, view.width, view.height],
                           payVisible: pay.bottom <= innerHeight && pay.right <= innerWidth, clock: $$('*', root).some(el => !el.children.length && el.textContent.trim() === '9:41' && shown(el)),
                           scrolls: document.documentElement.scrollHeight > innerHeight || document.documentElement.scrollWidth > innerWidth };
                """, size=size), {'toolbar': False, 'view': [0, 0, *size], 'payVisible': True, 'clock': False, 'scrolls': False})

    def test_side_handle_opens_the_review_tools(self):
        self.assertEqual(phone("""
          const handle = $('#btn-viewer-tools'), bar = $('.ddmc-viewer-toolbar'), box = handle.getBoundingClientRect();
          const seen = { handle: [shown(handle), box.width <= 12 && box.right === innerWidth, handle.getAttribute('aria-expanded')] };
          handle.click(); await wait(40);
          const r = bar.getBoundingClientRect();
          seen.open = [shown(bar), r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, handle.getAttribute('aria-expanded')];
          seen.frameToggle = shown($('#btn-frame-toggle'));
          seen.touch = $$('button, select', bar).filter(shown).every(el => el.getBoundingClientRect().height >= 40);
          $('[data-state-key="empty"]').click(); await wait(80);
          seen.state = root.textContent.includes('购物车还是空的') && shown(bar);
          $('#viewer-tools-scrim').click(); await wait(40);
          seen.closed = [shown(bar), handle.getAttribute('aria-expanded')];
          return seen;
        """), {'handle': [True, True, 'false'], 'open': [True, True, 'true'], 'frameToggle': False, 'touch': True, 'state': True, 'closed': [False, 'false']})

    def test_handle_never_covers_text_or_icons(self):
        """把手常驻在屏幕右侧，落在页边距里，任何页面、任何状态下都不压住文字、金额和图标。"""
        scenes = list(np.load_scenes())
        half = len(scenes) // 2
        for group in (scenes[:half], scenes[half:]):
            self.assertEqual(phone("""
              const covered = [], h = $('#btn-viewer-tools').getBoundingClientRect(), range = document.createRange();
              const inLane = el => { for (let p = el.parentElement; p && p.id !== 'app-viewport'; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX) && !/ddmc-page-scroll/.test(p.className) && p.scrollWidth > p.clientWidth) return true; return false; };
              for (const option of $('#viewer-page-select').options) {
                DDMC.go(option.value, '', { tab: true });
                for (const tab of $$('[data-state-key]')) {
                  tab.click(); await wait(20);
                  for (const el of $$('#app-viewport *')) {
                    const text = [...el.childNodes].find(n => n.nodeType === 3 && n.data.trim());
                    if (!text && el.tagName !== 'svg') continue;
                    if (text) range.selectNodeContents(text);
                    const r = (text ? range : el).getBoundingClientRect();
                    if (r.right > h.left && r.left < h.right && r.bottom > h.top && r.top < h.bottom && shown(el) && !inLane(el)) covered.push(option.value + '/' + tab.dataset.stateKey + ' ' + (text ? text.data.trim().slice(0, 12) : 'svg'));
                  }
                }
              }
              return covered;
            """, pages=group), [])

    def test_page_switcher_is_reachable_and_closes_the_tools(self):
        self.assertEqual(phone("""
          $('#btn-viewer-tools').click(); await wait(40);
          const picker = $('#viewer-page-select'), visible = shown(picker);
          picker.value = 'profile'; picker.dispatchEvent(new Event('change')); await wait(60);
          return { visible, page: !!$('[data-ddmc-block="ProfileHeader"]') };
        """, pages=['cart', 'profile']), {'visible': True, 'page': True})

    def test_desktop_viewer_is_unchanged(self):
        self.assertEqual(phone("""
          return { toolbar: shown($('.ddmc-viewer-toolbar')), handle: shown($('#btn-viewer-tools')), height: $('#app-viewport').offsetHeight,
                   clock: $$('*', root).some(el => !el.children.length && el.textContent.trim() === '9:41' && shown(el)) };
        """, size=(700, 900)), {'toolbar': True, 'handle': False, 'height': 844, 'clock': True})

    def test_every_state_fits_a_narrow_phone(self):
        """常见安卓机宽 360px，比设计稿窄 30px，所有页面、所有状态都不能横向撑破。"""
        scenes = list(np.load_scenes())
        half = len(scenes) // 2
        for group in (scenes[:half], scenes[half:]):
            self.assertEqual(phone("""
              const wide = [];
              const clipped = el => { for (let p = el.parentElement; p && p.id !== 'app-viewport'; p = p.parentElement) {
                const s = getComputedStyle(p); if (!/ddmc-page-scroll/.test(p.className) && p.id !== 'app-root' && /auto|scroll|hidden/.test(s.overflowX) && p.getBoundingClientRect().right <= innerWidth + 1) return true; } return false; };
              for (const option of $('#viewer-page-select').options) {
                DDMC.go(option.value, '', { tab: true });
                for (const tab of $$('[data-state-key]')) {
                  tab.click(); await wait(20);
                  const bad = $$('#app-viewport *').find(el => shown(el) && el.getBoundingClientRect().right > innerWidth + 1 && !clipped(el));
                  if (bad) wide.push(option.value + '/' + tab.dataset.stateKey + ' ' + Math.round(bad.getBoundingClientRect().right) + ' ' + bad.className.slice(0, 60) + ' ' + bad.textContent.trim().slice(0, 20));
                }
              }
              return wide;
            """, size=(360, 700), pages=group), [])


if __name__ == '__main__':
    unittest.main()
