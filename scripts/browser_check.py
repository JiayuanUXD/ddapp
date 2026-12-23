#!/usr/bin/env python3
"""浏览器校验：在本机已安装的 Chrome / Edge 里真正打开原型，查静态校验看不到的问题。

只用 python3 标准库。由 validate_prototype.py 调用，不需要单独运行。检查内容：
  1. 脚本报错：加载、逐个切换状态、逐个点击控件时有没有异常
  2. 溢出：每个状态在 390px 屏宽下有没有内容横向撑破
  3. 主流程：最关键的按钮能不能一路点到页面出现结果，而不是只弹提示
  4. 运行时才拼出来的颜色、类名、事件函数，以及打不开的图片、空白或重复的状态
  5. 遮挡：手指点在控件上，会不会被看不见的点击区截走
  6. 截图：每个状态一张，左浅右深
多页原型（DDMC.definePage）会逐页检查，报错和截图文件名里带页面名。

原型只在临时目录的副本里打开，且禁止访问网络；原文件不会被改动。
"""

import html
import json
import os
import re
import shutil
import subprocess
import tempfile
from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager
from functools import lru_cache
from pathlib import Path
from urllib.parse import urlencode

PROBE_JS = Path(__file__).resolve().with_name('browser_probe.js')
PROBE_RE = re.compile(r'<pre id="ddapp-probe">(.*?)</pre>', re.S)
HEAD_RE = re.compile(r'<head[^>]*>', re.I)
CHROME_CANDIDATES = [
    'google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'chrome', 'microsoft-edge', 'msedge',
    '/opt/pw-browsers/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    *(str(Path(os.environ[var]) / tail)
      for var in ('PROGRAMFILES', 'PROGRAMFILES(X86)', 'LOCALAPPDATA') if os.environ.get(var)
      for tail in ('Google/Chrome/Application/chrome.exe', 'Microsoft/Edge/Application/msedge.exe')),
]
SCREEN_W, SCREEN_H, SHOT_GAP = 390, 844, 24

# 写在 <head> 同一行，不改变后面代码的行号；尽早装好才能接到加载期的报错
HEAD_SCRIPT = """<script>(() => {
window.__ddappErrors = []; window.__ddappStep = ''; window.__ddappTimeout = window.setTimeout.bind(window);
const add = (message, line) => window.__ddappErrors.length < 50 && window.__ddappErrors.push({ message: String(message), line: line || 0, step: window.__ddappStep });
window.addEventListener('error', e => e.message && add(e.message, e.lineno));
window.addEventListener('unhandledrejection', e => add(e.reason && e.reason.message || e.reason));
const log = console.error; console.error = (...args) => { add(args.join(' ')); log(...args); };
window.alert = () => {}; window.confirm = () => true; window.prompt = () => ''; window.open = () => null;
document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href]'); if (a) e.preventDefault(); }, true);
document.head.insertAdjacentHTML('beforeend', '<style>*,*::before,*::after{transition:none!important;animation:none!important}</style>');
const theme = new URLSearchParams(location.search).get('ddapp-shot');
if (theme) {
document.head.insertAdjacentHTML('beforeend', '<style>.ddmc-viewer-toolbar{display:none!important}.ddmc-viewer-root{gap:0!important;padding:0!important}</style>');
window.addEventListener('load', () => { document.documentElement.dataset.theme = theme; document.documentElement.removeAttribute('data-phone'); });
}
})()</script>""".replace('\n', ' ')


class Report:
    def __init__(self):
        self.errors = []
        self.warnings = []
        self.notes = []
        self.shots = []


class PageHung(Exception):
    """页面在时限内没有跑完。"""


class PageLost(Exception):
    """页面跑到一半离开了当前文档，探针没能交回结果。"""


def find_chrome():
    override = os.environ.get('DDAPP_CHROME')
    for candidate in ([override] if override else CHROME_CANDIDATES):
        found = shutil.which(candidate)
        if found:
            return found
    return None


@contextmanager
def temp_folder(prefix):
    """用完即删的临时目录，删不干净也不报错。

    TemporaryDirectory 的 ignore_cleanup_errors 要 Python 3.10，而 macOS 自带的是 3.9。
    """
    folder = tempfile.mkdtemp(prefix=prefix)
    try:
        yield folder
    finally:
        shutil.rmtree(folder, ignore_errors=True)


def run_chrome(args, url, timeout):
    """跑一次无头浏览器，返回标准输出；超时说明页面卡死。"""
    with temp_folder('ddapp-chrome-') as profile:
        cmd = [find_chrome(), '--headless', '--disable-gpu', '--no-first-run', '--hide-scrollbars',
               '--host-resolver-rules=MAP * ~NOTFOUND', f'--user-data-dir={profile}', *args, url]
        if hasattr(os, 'geteuid') and os.geteuid() == 0:
            cmd.insert(1, '--no-sandbox')
        try:
            done = subprocess.run(cmd, capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=timeout)
        except subprocess.TimeoutExpired as exc:
            raise PageHung from exc
    return done.stdout, done.stderr


@lru_cache(maxsize=None)
def unavailable_reason():
    """浏览器能用时返回 None；否则返回原因。先试开空白页，避免把启动失败算到原型头上。"""
    if not find_chrome():
        return '没有找到 Chrome / Edge，可用环境变量 DDAPP_CHROME 指定'
    try:
        stdout, stderr = run_chrome(['--dump-dom'], 'about:blank', 20)
    except (PageHung, OSError):
        stdout, stderr = '', '启动超时'
    if '<html' in stdout:
        return None
    detail = (stderr.strip().splitlines() or ['没有输出'])[-1][:120]
    return f'浏览器启动失败：{detail}。可能是当前环境的沙盒限制'


def _instrument(content, probe=''):
    head = HEAD_RE.search(content)
    at = head.end() if head else 0
    content = content[:at] + HEAD_SCRIPT + content[at:]
    before, tag, after = content.rpartition('</body>')
    return before + probe + tag + after if tag else content + probe


def _run_probe(content, folder, mode, flow, timeout, page_id=''):
    setup = json.dumps({'mode': mode, 'flow': flow or [], 'page': page_id}, ensure_ascii=False).replace('<', '\\u003c')
    probe = f'<script>window.__ddappProbe = {setup};\n{PROBE_JS.read_text(encoding="utf-8")}</script>'
    page = Path(folder) / f'{mode}{page_id}.html'
    page.write_text(_instrument(content, probe), encoding='utf-8')
    stdout, _ = run_chrome(['--window-size=1200,1000', '--virtual-time-budget=60000', '--dump-dom'], page.as_uri(), timeout)
    match = PROBE_RE.search(stdout, max(stdout.rfind('<pre id="ddapp-probe">'), 0))
    if not match:
        raise PageLost
    return json.loads(html.unescape(match[1]))


def _script_errors(result):
    errors = []
    for item in result['errors']:
        where = f'{item["step"]}时' if item['step'] else '打开页面时'
        line = f'（第 {item["line"]} 行）' if item['line'] else ''
        errors.append(f'[脚本] {where}报错：{item["message"]}{line}')
    return errors


def _check_flow(result, explicit):
    """主流程必须以页面内容变化收尾；只弹提示、没反应、停在弹层里都不算走完。"""
    path = ' → '.join(step['label'] for step in result['steps'])
    if 'missing' in result:
        return [f'[主流程] 第 {result["index"]} 步找不到可点的「{result["missing"]}」'
                + (f'（已点过 {path}）' if path else '')], []
    if not result['steps']:
        return [], ['[主流程] 没有认出主按钮，请用 --flow "按钮文字>下一步按钮文字" 指定后重跑']
    last = result['steps'][-1]
    if not last['page'] and not last['sheet']:
        what = '只弹了提示' if last['toast'] else '没有反应'
        return [f'[主流程] 点「{last["label"]}」{what}，页面没有任何变化（{path}）'], []
    if not result['changed'] and not result['sheetOpen']:
        return [f'[主流程] {path} 走完后页面和原来一样，缺少订单结果或状态变化'], []
    if result['sheetOpen'] and not explicit:
        return [], [f'[主流程] {path} 之后停在弹层里，没找到下一步按钮，请人工确认或用 --flow 指定']
    return [], []


def _screenshots(content, folder, name, states, out_dir, timeout):
    out_dir = Path(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    (Path(folder) / 'shot.html').write_text(_instrument(content), encoding='utf-8')
    width, height = SCREEN_W * 2 + SHOT_GAP * 3, SCREEN_H + SHOT_GAP * 3

    def shoot(item):
        order, state = item
        title = f'{state["title"]} · {state["label"]}' if state['page'] else state['label']
        link = html.escape(urlencode({'page': state['page'], 'state': state['key']} if state['page'] else {'state': state['key']}))
        board = Path(folder) / f'board-{order}.html'
        frames = ''.join(
            f'<iframe style="left:{left}px" src="shot.html?ddapp-shot={theme}#{link}"></iframe>'
            for theme, left in (('light', SHOT_GAP), ('dark', SCREEN_W + SHOT_GAP * 2)))
        board.write_text(
            '<!DOCTYPE html><meta charset="utf-8"><style>body{margin:0;background:#dcdcdc;font:14px/48px sans-serif;color:#333}'
            f'p{{margin:0 {SHOT_GAP}px}}iframe{{position:absolute;top:48px;width:{SCREEN_W}px;height:{SCREEN_H}px;border:0}}</style>'
            f'<p>{html.escape(title)}</p>{frames}', encoding='utf-8')
        index = 1 + sum(1 for other in states[:order] if other['page'] == state['page'])
        parts = [name, state['page'], str(index), re.sub(r'[^A-Za-z0-9_-]+', '-', state['key'])]
        target = out_dir / f'{"-".join(filter(None, parts))}.png'
        target.unlink(missing_ok=True)
        run_chrome([f'--window-size={width},{height}', '--force-device-scale-factor=2', '--virtual-time-budget=3000',
                    f'--screenshot={target.resolve()}'], board.as_uri(), timeout)
        return str(target) if target.exists() else None

    with ThreadPoolExecutor(max_workers=3) as pool:
        return [shot for shot in pool.map(shoot, enumerate(states)) if shot]


def check(path, *, flow=None, shots_dir=None, timeout=60):
    """在浏览器里校验一个原型，返回 Report。调用前先用 unavailable_reason() 确认浏览器能用。"""
    import validate_prototype as vp

    path = Path(path)
    content = path.read_text(encoding='utf-8')
    report = Report()
    modes = ('states', 'flow', 'clicks')
    with temp_folder('ddapp-check-') as folder:
        def probe(mode, page_id=''):
            try:
                return _run_probe(content, folder, mode, flow, timeout, page_id)
            except PageHung:
                return f'[浏览器] {timeout} 秒没有结束，页面卡死，多半是死循环'
            except PageLost:
                return '[浏览器] 检查途中页面跳走了：单文件原型不要用 location 跳转，改成页面内的状态变化'

        with ThreadPoolExecutor(max_workers=3) as pool:
            results = list(pool.map(probe, modes))
            # 有几个页面要等打开后才知道；第一页的点击已经在上面做了，其余页面各开一次
            titles = {s['page']: s['title'] for s in results[0]['states']} if isinstance(results[0], dict) else {}
            results += pool.map(lambda page_id: probe('clicks', page_id), list(titles)[1:])

        report.errors += dict.fromkeys(r for r in results if isinstance(r, str))
        visited, walked = (r if isinstance(r, dict) else None for r in results[:2])
        clicked = [r for r in results[2:] if isinstance(r, dict)]

        # 同一个控件盖住别人只报一次，说最早出现的那个画面
        stolen = {}
        for item in (item for r in results if isinstance(r, dict) for item in r.get('stolen', [])):
            stolen.setdefault(item['by'], item)

        if visited:
            load_errors = [e for e in _script_errors(visited) if '打开页面时' in e]
            if load_errors:
                report.errors = list(dict.fromkeys(load_errors))
                return report
            report.errors += _script_errors(visited)
            for page in visited.get('shown', []):
                if page['blank']:
                    report.errors.append(f'[状态] 「{page["label"]}」渲染出来是空白')
                elif page['sameAs']:
                    report.errors.append(f'[状态] 「{page["sameAs"]}」与「{page["label"]}」画面完全一样，切换没有效果')
                report.errors += [f'[溢出] 状态「{page["label"]}」：{item}' for item in page['overflow']]
            report.errors += [f'[事件] {name}() 不在全局作用域，点击会报错：改成 window.{name} = ...' for name in visited.get('handlers', [])]
            missing, _ = vp.undefined_classes(visited.get('classes', []), content)
            report.errors += [f'[类名] 页面上出现了没有定义的类 .{name}' for name in missing]
            for style in visited.get('styles', []):
                report.errors += [e for e in vp.check_style(style) if e.startswith('[颜色]')]
            report.errors += [f'[图片] 打不开：{src}（本地图先用 inline_images.py 内联）' for src in visited.get('images', [])]
            scope = f'{len(titles)} 个页面共 ' if len(titles) > 1 else ''
            report.notes.append(f'逐个打开了 {scope}{len(visited["states"])} 个状态，检查 390px 屏宽溢出')
        for item in stolen.values():
            names = '、'.join(f'「{name}」' for name in item['names'][:4])
            report.errors.append(f'[遮挡] {item["where"]}：手指点 {names} 等 {len(item["names"])} 个控件，实际点到的是「{item["by"]}」。'
                                 '它有一层看不见的伪元素铺得太大，给它加 class="relative"')
        if walked:
            report.errors += _script_errors(walked)
        if walked and 'steps' in walked:
            errors, warnings = _check_flow(walked, bool(flow))
            report.errors += errors
            report.warnings += warnings
            if walked['steps'] and not errors and not warnings:
                report.notes.append('主流程走通：' + ' → '.join(step['label'] for step in walked['steps']))
        for result in clicked:
            report.errors += _script_errors(result)
        if clicked:
            total, toast_only = (sum(r.get(key, 0) for r in clicked) for key in ('clicked', 'toastOnly'))
            report.notes.append(f'逐个点击了 {total} 个控件，其中 {toast_only} 个只弹提示')
            dead = list(dict.fromkeys(name for r in clicked for name in r.get('dead', [])))
            if dead:
                names = '、'.join(f'「{name}」' for name in dead[:6])
                report.warnings.append(f'[交互] {len(dead)} 个控件点了没反应：{names}')
        report.errors = list(dict.fromkeys(report.errors))

        if shots_dir and visited:
            try:
                report.shots = _screenshots(content, folder, path.stem.removesuffix('-prototype'), visited['states'], shots_dir, timeout)
            except PageHung:
                report.warnings.append('[截图] 截图超时，请人工打开确认深浅色')
    return report
