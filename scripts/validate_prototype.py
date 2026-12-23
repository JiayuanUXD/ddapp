#!/usr/bin/env python3
"""叮咚单文件原型交付校验器（仅用 python3 标准库）。

用法：
  python3 scripts/validate_prototype.py <原型.html> [更多原型.html ...]
      [--shots <目录>]                      每个状态存一张截图，左浅右深，并附一张自评表
      [--flow "去结算>提交订单"]             指定主流程依次点哪些按钮（默认自动识别）
      [--static]                            只做静态检查，不打开浏览器

静态检查（只看代码）：
  1. 母版结构完整（DDMC 运行时 / NightDim / DdmcSans / 脚本槽 / 查看器工具栏）
  2. 零硬编码颜色：样式、JS 数据、渐变里的 hex/rgb/hsl 与 white、red 等命名颜色（内联 SVG 占位图豁免）
  3. 间距、圆角在白名单内且只用 px；不手写 font、字号、字重、行高（统一走 .type-* 工具类）
  4. 引用的 CSS 变量、图标、类名、DDMC 接口、图库素材键都真实存在；内联事件调用的函数定义过
  5. 零远程资源；不手写价格；脚本没有语法错误（需要 node，没有时由浏览器检查兜底）
  6. 每个页面注册状态 >= 3 个；至少 1 个 data-ddmc-block 楼层标记；标题已改、图片有 alt（仅警告）

浏览器检查（本机装有 Chrome / Edge 时自动进行，见 browser_check.py）：
  脚本报错、390px 横向溢出、主流程能否走到结果、控件点了没反应或被别的点击区盖住、运行时才拼出来的颜色与类名。

退出码：0 全部通过；1 存在错误。没有浏览器时会明确写出“未做浏览器校验”，不影响退出码。
"""

import argparse
import difflib
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

ASSETS_DIR = Path(__file__).resolve().parent.parent / 'assets'
SPACING_WHITELIST = {0, 1, 2, 3, 4, 6, 8, 9, 12, 16, 18, 24, 32}
RADIUS_WHITELIST = {0, 3, 6, 8, 12, 18, 9999}
DEFAULT_TITLE = '叮咚高保真原型'
SHELL_MARKERS = [
    'window.DDMC',
    'ddmc-night-dim',
    'DdmcSans',
    'id="prototype-app-script"',
    'ddmc-viewer-toolbar',
]

APP_SCRIPT_RE = re.compile(r'<script id="prototype-app-script">(.*?)</script>', re.S)
STYLE_ATTR_RE = re.compile(r'style\s*=\s*(["\'])(.*?)\1', re.S)
STYLE_BLOCK_RE = re.compile(r'<style[^>]*>(.*?)</style>', re.S)
COLOR_RE = re.compile(
    r'#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)|(?<![\w-])(?:oklch|oklab|lch|lab|hwb)\([^)]*\)'
)
COLOR_PROP_RE = re.compile(
    r'(?<![\w-])((?:background|color|border|outline|fill|stroke|box-shadow|text-shadow|caret-color|text-decoration)'
    r'(?:-[a-z]+)*)\s*:\s*([^;{}"\']+)'
)
CSS_FUNC_RE = re.compile(r'(?:var|url)\([^()]*\)')
CSS_WORD_RE = re.compile(r'(?<![\w-])[a-zA-Z]+(?![\w-])')
NAMED_COLORS = set("""
aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue
chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey
darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray
darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen
fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki
lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen
lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime
limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue
mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive
olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum
powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver
skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white
whitesmoke yellow yellowgreen""".split())
SVG_RE = re.compile(r'<svg\b.*?</svg>', re.S)
SVG_PAINT_RE = re.compile(r'(?:fill|stroke|stop-color|flood-color)\s*=\s*$')
QUOTED_COLOR_RE = re.compile(r'(["\'`])\s*(' + COLOR_RE.pattern + r')\s*\1')
GRADIENT_RE = re.compile(r'gradient\((?:[^()]|\([^()]*\))*\)')
JS_STYLE_RE = re.compile(r'\.style\.([a-zA-Z]+)\s*=(?!=)\s*(["\'`])(.*?)\2', re.S)
JS_SET_PROPERTY_RE = re.compile(r'\.style\.setProperty\(\s*(["\'])([a-z][\w-]*)\1\s*,\s*(["\'`])(.*?)\3', re.S)
SPACING_PROP_RE = re.compile(
    r'(?:padding|margin|(?:row-|column-)?gap)'
    r'(?:-(?:top|right|bottom|left|inline|block)(?:-(?:start|end))?)?'
    r'\s*:\s*([^;{}"\']+)'
)
RADIUS_PROP_RE = re.compile(r'border-radius\s*:\s*([^;{}"\']+)')
FONT_PROP_RE = re.compile(r'(?<![\w-])(font|font-size|font-weight|font-family|line-height)\s*:\s*([^;{}"\']+)')
VAR_DEF_RE = re.compile(r'(--[a-zA-Z0-9-]+)\s*:')
VAR_REF_RE = re.compile(r'var\(\s*(--[a-zA-Z0-9-]+)')
CLASS_DEF_RE = re.compile(r'\.([a-zA-Z_][\w-]*)')
CLASS_ATTR_RE = re.compile(r'class\s*=\s*(["\'])(.*?)\1', re.S)
SELECTOR_CALL_RE = re.compile(r'(?:querySelector(?:All)?|closest|matches)\(\s*(["\'`])(.*?)\1', re.S)
# HTML 字符串里夹着的 JS：'... ' + expr + ' ...' 或 ${expr}
JS_GAP_RE = re.compile(r"""(?<!\\)'\s*\+(.*?)\+\s*'|\$\{((?:[^{}]|\{[^{}]*\})*)\}""", re.S)
BRANCH_LITERAL_RE = re.compile(r"""[?:]\s*(["'`])([^"'`]*)\1""")
EXPORTS_RE = re.compile(r'return \{([\w\s,]+)\};\s*\}\)\(\);')
API_REF_RE = re.compile(r'(?<![\w$])DDMC\.([A-Za-z_$][\w$]*)(\s*=(?!=))?')
MEDIA_REF_RE = re.compile(r"""DDMC\.media\(\s*(['"])([^'"]+)\1""")
HANDLER_RE = re.compile(r'(?<![\w$.])on[a-z]+\s*=\s*(["\'])(.*?)\1', re.S)
HANDLER_STRING_RE = re.compile(r"""\\?'[^']*'|`[^`]*`|&quot;.*?&quot;""")
DEFINE_PAGE_RE = re.compile(r"""DDMC\.definePage\(\s*(['"])([^'"]+)\1\s*,\s*(['"])(.*?)\3\s*,""")
CALL_RE = re.compile(r'(?<![\w$.])([A-Za-z_$][\w$]*)\s*\(')
FUNC_DEF_RE = re.compile(r'\bfunction\s*\*?\s*([\w$]+)|\b(?:const|let|var)\s+([\w$]+)|\b(?:window|globalThis)\.([\w$]+)\s*=(?!=)')
ASSIGN_WINDOW_RE = re.compile(r'Object\.assign\(\s*(?:window|globalThis)\s*,\s*\{(.*?)\}\s*\)', re.S)
HANDLER_BUILTINS = set("""if for while switch catch return function typeof void alert confirm prompt fetch open scrollTo
setTimeout setInterval clearTimeout clearInterval requestAnimationFrame Number String Boolean Array Object Date Set Map
parseInt parseFloat isNaN encodeURIComponent decodeURIComponent""".split())
PRICE_RE = re.compile(r'>\s*[¥￥]\s*\d[\d.,]*\s*<')
IMG_NO_ALT_RE = re.compile(r'<img\b(?![^>]*\balt\s*=)[^>]*>')
SINGLETON_BLOCK_RE = re.compile(r'data-ddmc-block\s*=\s*["\']([A-Za-z0-9_-]*(?:Header|Footer|SettleBar|PayBar|ActionBar|TabBar|InputBar))["\']')
INNER_HTML_RE = re.compile(r'\.innerHTML\s*=\s*(.*?);', re.S)
ICON_DEF_RE = re.compile(r'"([^"\\]+)"\s*:\s*"<svg')
ICON_CALL_RE = re.compile(r"""DDMC\.icon\(\s*(['"])([^'"]+)\1(?:\s*,\s*(\d+))?""")
PX_RE = re.compile(r'(-?\d+(?:\.\d+)?)px')
OTHER_UNIT_RE = re.compile(r'(?<![\w.])-?(?:\d+\.?\d*|\.\d+)(?:rem|em|vw|vh|pt)\b')
REMOTE_RE = re.compile(
    r'(?:src|href|poster|srcset)\s*=\s*["\'](?:https?:)?//'
    r'|url\(\s*["\']?(?:https?:)?//'
    r'|(?:fetch|import)\s*\(\s*["\'](?:https?:)?//'
)
REMOTE_LITERAL_RE = re.compile(r'["\'`](?:https?:)?//(?!www\.w3\.org/)[\w-]+\.[\w-]')
MAX_ERRORS_SHOWN = 8


class Result:
    def __init__(self, label):
        self.label = label
        self.errors = []
        self.warnings = []
        self.notes = []
        self.review = None  # (自评表路径, 还没写好的项)

    @property
    def passed(self):
        return not self.errors


def _style_regions(app_script):
    regions = [m.group(2) for m in STYLE_ATTR_RE.finditer(app_script)]
    regions += [m.group(1) for m in STYLE_BLOCK_RE.finditer(app_script)]
    # el.style.paddingTop = '15px' 与 setProperty 还原成 CSS 声明，和内联样式走同一套检查
    for m in JS_STYLE_RE.finditer(app_script):
        prop = re.sub(r'[A-Z]', lambda c: '-' + c.group().lower(), m.group(1))
        regions.append(m.group(3) if prop == 'css-text' else f'{prop}:{m.group(3)}')
    regions += [f'{m.group(2)}:{m.group(4)}' for m in JS_SET_PROPERTY_RE.finditer(app_script)]
    return regions


def _before_app(content):
    match = APP_SCRIPT_RE.search(content)
    return content[:match.start()] if match else content


def _defined_css_vars(content):
    return set(VAR_DEF_RE.findall(_before_app(content)))


def _css_classes(text):
    return set(CLASS_DEF_RE.findall('\n'.join(m.group(1) for m in STYLE_BLOCK_RE.finditer(text))))


def _defined_icons(content):
    return set(ICON_DEF_RE.findall(_before_app(content)))


def _similar(name, known, cutoff=0.6, label='相近'):
    close = difflib.get_close_matches(name, sorted(known), n=3, cutoff=cutoff)
    return f'（{label}：{", ".join(close)}）' if close else ''


def _read_asset(name):
    try:
        return json.loads((ASSETS_DIR / name).read_text(encoding='utf-8'))
    except (OSError, ValueError):
        return {}


def check_style(region):
    """检查一段 CSS 声明文本，返回错误列表。"""
    errors = [f'[颜色] 硬编码颜色 {m.group()}：改用 .bg-card / .text-primary 等工具类或 var(--color-*)'
              for m in COLOR_RE.finditer(region)]
    for m in COLOR_PROP_RE.finditer(region):
        for word in CSS_WORD_RE.findall(CSS_FUNC_RE.sub(' ', m.group(2))):
            if word.lower() in NAMED_COLORS:
                errors.append(f'[颜色] 硬编码颜色 {m.group(1)}:{word}：改用 .bg-card / .text-primary 等工具类或 var(--color-*)')
    for tag, prop_re, allowed in (('间距', SPACING_PROP_RE, SPACING_WHITELIST), ('圆角', RADIUS_PROP_RE, RADIUS_WHITELIST)):
        scale = '/'.join(str(v) for v in sorted(allowed))
        for m in prop_re.finditer(region):
            bad = [px.group() for px in PX_RE.finditer(m.group(1)) if float(px.group(1)) not in allowed]
            bad += OTHER_UNIT_RE.findall(m.group(1))
            errors += [f'[{tag}] {m.group(0).strip()} 中的 {value} 不在白名单 {scale}（单位只用 px）' for value in bad]
    for m in FONT_PROP_RE.finditer(region):
        if m.group(1) == 'font' and re.match(r'(?:var\(|inherit)', m.group(2)):
            continue
        errors.append(f'[字号] 禁止手写 {m.group(0).strip()}：请改用 .type-header-* / .type-standard-* / .type-paragraph-* 工具类')
    return errors


def _check_js_colors(app):
    """JS 数据里写死的颜色（主题配置、渐变字符串等）；内联 SVG 占位图豁免。"""
    text = SVG_RE.sub('', app)
    found = [m.group(2) for m in QUOTED_COLOR_RE.finditer(text) if not SVG_PAINT_RE.search(text[max(0, m.start() - 20):m.start()])]
    for m in GRADIENT_RE.finditer(text):
        found += COLOR_RE.findall(m.group())
    return [f'[颜色] 硬编码颜色 {color}：改用 .bg-card / .text-primary 等工具类或 var(--color-*)' for color in found]


def _class_tokens(app):
    """取出 class 属性里能确定的完整类名；拼接出来的半截类名（如 gap-${n}）留给浏览器校验。"""
    for attr in CLASS_ATTR_RE.finditer(app):
        value, literals = attr.group(2), []
        for gap in JS_GAP_RE.finditer(value):
            glued_left = gap.start() > 0 and not value[gap.start() - 1].isspace()
            glued_right = gap.end() < len(value) and not value[gap.end()].isspace()
            for branch in BRANCH_LITERAL_RE.finditer(gap.group(1) or gap.group(2) or ''):
                text = branch.group(2)
                literals.append(('\0' if glued_left else '') + text + ('\0' if glued_right else ''))
        for piece in [JS_GAP_RE.sub('\0', value), *literals]:
            # 底座没有带符号的类，w-1/2、hover:x、w-[9px] 这类 Tailwind 写法也要算作类名
            yield from (tok for tok in piece.split() if re.fullmatch(r'[a-zA-Z_][\w/:.%#\[\]-]*', tok))


def undefined_classes(names, content):
    """names 中在底座、业务 <style> 和脚本选择器里都找不到的类名。"""
    match = APP_SCRIPT_RE.search(content)
    app = match.group(1) if match else ''
    defined = _css_classes(_before_app(content))
    if not defined:
        return [], defined
    hooks = {name for m in SELECTOR_CALL_RE.finditer(app) for name in CLASS_DEF_RE.findall(m.group(2))}
    return sorted(set(names) - defined - _css_classes(app) - hooks), defined


def _check_classes(app, content):
    missing, defined = undefined_classes(_class_tokens(app), content)
    return [f'[类名] 引用了母版不存在的类 .{name}{_similar(name, defined, label="相近类名")}' for name in missing]


def _check_vars(app, content):
    defined = _defined_css_vars(content)
    if not defined:
        return []
    extra = _read_asset('tokens-extra.json')
    long_tail = {**extra.get('light', {}), **extra.get('dark', {})}
    errors = []
    for name in dict.fromkeys(VAR_REF_RE.findall(app)):
        if name in defined:
            continue
        if name in long_tail:
            errors.append(f'[变量] {name} 是长尾变量，尚未注入本文件：运行 new_prototype.py --refresh-tokens "<原型.html>"')
        else:
            errors.append(f'[变量] 引用了母版不存在的 CSS 变量 {name}{_similar(name, defined, label="相近变量")}')
    return errors


def _check_icons(app, content):
    defined = _defined_icons(content)
    if not defined:
        return []
    names = {key.split('/')[0] for key in defined}
    errors = []
    for m in ICON_CALL_RE.finditer(app):
        name, size = m.group(2), m.group(3) or '24'
        if name not in defined and f'{name}/{size}' not in defined and f'{name}/24' not in defined:
            errors.append(f'[图标] 引用了母版不存在的图标 DDMC.icon({name!r}, {size}){_similar(name, names, 0.4, "相近图标")}')
    return errors


def _check_api(app, content):
    exports = EXPORTS_RE.search(_before_app(content))
    if not exports:
        return []
    defined = set(re.findall(r'[\w$]+', exports.group(1)))
    refs = [(m.group(1), m.group(2)) for m in API_REF_RE.finditer(app)]
    defined |= {name for name, assigned in refs if assigned}
    return [f'[接口] 底座没有 DDMC.{name}{_similar(name, defined, label="相近接口")}'
            for name in dict.fromkeys(name for name, _ in refs) if name not in defined]


def _check_media(app, content):
    catalog = _read_asset('media-catalog.json')
    known = set(catalog.get('items', {})) | set(catalog.get('aliases', {}))
    if not known:
        return []
    slot = re.search(r'window\.DDMC_MEDIA\s*=\s*(\{[^\r\n]*\})\s*;', _before_app(content))
    known |= set(re.findall(r'"([^"]+)"\s*:', slot.group(1))) if slot else set()
    return [f'[素材] 图库没有素材键 {key!r}{_similar(key, known, label="相近素材")}；没有合适的图就用 DDMC.productImage()'
            for key in dict.fromkeys(m.group(2) for m in MEDIA_REF_RE.finditer(app)) if key not in known]


def _split_pages(app):
    """按 DDMC.definePage 切成 [(页面名, 代码)]；没有调用时整段算一个页面，页面名为空。"""
    marks = list(DEFINE_PAGE_RE.finditer(app))
    ends = [m.start() for m in marks[1:]] + [len(app)]
    return [(m.group(4), app[m.start():end]) for m, end in zip(marks, ends)] or [('', app)]


def _check_handlers(app):
    """内联事件里调用的函数必须在业务脚本里定义过，否则点击时才报错。"""
    first_page = DEFINE_PAGE_RE.search(app)
    defined = set(HANDLER_BUILTINS)
    for m in FUNC_DEF_RE.finditer(app):
        # 页面代码在 definePage 的函数里执行，里面的 function / const 内联事件够不着，只有挂到 window 上的才算
        if m.group(3) or not first_page or m.start() < first_page.start():
            defined.add(m.group(1) or m.group(2) or m.group(3))
    hint = '（页面里的函数要写成 window.{0} = ...）' if first_page else ''
    for m in ASSIGN_WINDOW_RE.finditer(app):
        defined |= set(re.findall(r'[\w$]+', m.group(1)))
    errors = []
    for m in HANDLER_RE.finditer(app):
        code = HANDLER_STRING_RE.sub("''", JS_GAP_RE.sub('0', m.group(2)))
        errors += [f'[事件] 内联事件调用了未定义的函数 {name}(){hint.format(name)}' for name in CALL_RE.findall(code) if name not in defined]
    return errors


def _check_remote(content, app):
    hits = [(content, m) for m in REMOTE_RE.finditer(content)]
    hits += [(app, m) for m in REMOTE_LITERAL_RE.finditer(app)]
    return ['[远程] 发现网络资源引用（断网会空白）：' + text[m.start():m.start() + 80].replace('\n', ' ')
            + '... 改用 DDMC.productImage() / 内联 SVG 或 Base64' for text, m in hits]


def _check_syntax(app, first_line):
    """装了 node 时静态检查语法；没装则由浏览器校验兜底。"""
    node = shutil.which('node')
    if not node:
        return []
    code = ("const vm=require('vm');try{new vm.Script(require('fs').readFileSync(0,'utf8'),{filename:'app'})}"
            "catch(e){console.log(JSON.stringify([+(/^app:(\\d+)/.exec(e.stack)||[0,1])[1],e.message]))}")
    try:
        done = subprocess.run([node, '-e', code], input=app, capture_output=True, text=True, encoding='utf-8', timeout=20)
        line, message = json.loads(done.stdout)
    except (OSError, subprocess.SubprocessError, ValueError):
        return []
    return [f'[语法] 第 {first_line + line - 1} 行：{message}，整页脚本不会执行']


def _count_states(app_script):
    m = re.search(r'\bstates\s*:\s*\{', app_script)
    if not m:
        return 0
    start = m.end() - 1
    depth = 0
    for j in range(start, len(app_script)):
        if app_script[j] == '{':
            depth += 1
        elif app_script[j] == '}':
            depth -= 1
            if depth == 0:
                return len(re.findall(r'\blabel\s*:', app_script[start:j + 1]))
    return 0


def validate_content(content, label):
    result = Result(label)

    missing = [mk for mk in SHELL_MARKERS if mk not in content]
    if missing:
        result.errors.append(f'[母版] 结构缺失：{", ".join(missing)}。疑似脱离母版重写，必须用 scripts/new_prototype.py 生成')

    app_match = APP_SCRIPT_RE.search(content)
    if app_match:
        app = app_match.group(1)
        result.errors += _check_syntax(app, content.count('\n', 0, app_match.start(1)) + 1)
        for region in _style_regions(app):
            result.errors += check_style(region)
        result.errors += _check_js_colors(app)
        result.errors += _check_vars(app, content)
        result.errors += _check_icons(app, content)
        result.errors += _check_classes(app, content)
        result.errors += _check_api(app, content)
        result.errors += _check_media(app, content)
        result.errors += _check_handlers(app)
        result.errors += [f'[价格] 手写价格 {m.group()[1:-1].strip()}：改用 DDMC.price()' for m in PRICE_RE.finditer(app)]
        missing_alt = len(IMG_NO_ALT_RE.findall(app))
        if missing_alt:
            result.warnings.append(f'[图片] {missing_alt} 处 <img> 没有 alt；装饰图写 alt=""')

        if '--secondary-template-header-backdrop' in app and 'ddmc-image-dim' not in app:
            result.errors.append('[暗黑] 使用了 --secondary-template-header-backdrop 氛围渐变，但缺少 <div class="ddmc-image-dim"></div> 暗黑压暗层')

        for title, code in _split_pages(app):
            states = _count_states(code)
            if states < 3:
                where = f'页面「{title}」' if title else '工具栏'
                result.errors.append(f'[状态] {where}仅注册 {states} 个状态，要求 >= 3 个有业务意义的状态（states 对象）')

        blanks = app.count('【待填】')
        if blanks:
            result.errors.append(f'[内容] 还有 {blanks} 处「【待填】」没有写')

        blocks = app.count('data-ddmc-block')
        if blocks < 1:
            result.errors.append('[楼层] 未找到 data-ddmc-block 标记，每个业务区块根节点必须标注')

        # 页面级设计检查（对齐 ddmc-ds design-checks.ts）：同一次 innerHTML 拼装内不重复放同名页头/页脚/操作栏
        seen_dup_singletons = set()
        for ih in INNER_HTML_RE.finditer(app):
            expr = ih.group(1)
            counts = {}
            for bm in SINGLETON_BLOCK_RE.finditer(expr):
                bname = bm.group(1)
                counts[bname] = counts.get(bname, 0) + 1
            for bname, cnt in counts.items():
                if cnt > 1 and bname not in seen_dup_singletons:
                    seen_dup_singletons.add(bname)
                    result.warnings.append(f'[设计] 同一渲染片段内重复出现 {cnt} 次页头/页脚/操作栏楼层 {bname}，请确认是否误重复')
    elif not missing:
        result.errors.append('[母版] 未找到 <script id="prototype-app-script"> 业务脚本槽')

    title_match = re.search(r'<title>(.*?)</title>', content, re.S)
    if title_match and title_match.group(1).strip() == DEFAULT_TITLE:
        result.warnings.append('[标题] 仍是母版默认标题，建议改为当前原型中文名')

    result.errors += _check_remote(content, app_match.group(1) if app_match else '')
    result.errors = list(dict.fromkeys(result.errors))
    return result


def validate_file(path):
    path = Path(path)
    if not path.exists():
        result = Result(str(path))
        result.errors.append('文件不存在')
        return result
    return validate_content(path.read_text(encoding='utf-8'), path.name)


def print_result(result):
    print(f'  {"✓" if result.passed else "✗"} {result.label}')
    for err in result.errors[:MAX_ERRORS_SHOWN]:
        print(f'      ├─ {err}')
    if len(result.errors) > MAX_ERRORS_SHOWN:
        print(f'      └─ ... 另有 {len(result.errors) - MAX_ERRORS_SHOWN} 条错误')
    for warn in result.warnings:
        print(f'      [warn] {warn}')
    for note in result.notes:
        print(f'      · {note}')


def self_review(path, shots):
    """在截图旁放一张自评表（题目取自 references/04），返回表的路径和还没写好的项。已有的表不覆盖。"""
    guide = (Path(__file__).resolve().parents[1] / 'references' / '04-directions-and-review.md').read_text(encoding='utf-8')
    questions = re.findall(r'^\| \*\*(\d+)\. (.+?)\*\*.*? \| (.+?) \| (.+?) \|$', guide, re.M)
    sheet = Path(shots[0]).parent / f'{path.stem.removesuffix("-prototype")}-self-review.md'
    if not sheet.exists():
        sheet.write_text('\n'.join([
            f'# 自评：{path.name}', '',
            '打开下面每张截图，把【待填】换成「通过。在截图里看到了什么」。不通过的先改，再写「不通过。哪里不对 → 怎么改的」；',
            '改不了的写「→ 没解决：原因」。没出过方向稿的，第 9 项写「不适用」。', '',
            *(f'- {Path(shot).name}' for shot in shots), '',
            *(f'{no}. {name}：【待填】\n   - 怎么看：{how}\n   - 不通过的样子：{bad}' for no, name, how, bad in questions), '',
        ]), encoding='utf-8')
    answers = dict(re.findall(r'^\d+\. (.+?)：(.*)$', sheet.read_text(encoding='utf-8'), re.M))

    def written(answer):
        if '【待填】' in answer:
            return False
        if answer.startswith('不适用'):
            return True
        evidence = re.sub(r'^(不?通过)?[。，：,.\s]*', '', answer)
        return len(evidence) >= 6 and ('→' in answer or not answer.startswith('不通过'))

    return sheet, [name for _, name, _, _ in questions if not written(answers.get(name, '【待填】').strip())]


def add_browser_result(path, result, flow, shots_dir):
    """在浏览器里再查一遍，并入静态结果；脚本不完整时没有必要打开。"""
    import browser_check

    if any(e.startswith(('[语法]', '[母版]')) for e in result.errors) or not Path(path).exists():
        return
    report = browser_check.check(path, flow=flow, shots_dir=shots_dir)
    result.errors = list(dict.fromkeys(result.errors + report.errors))
    result.warnings += report.warnings
    result.notes += report.notes + [f'截图 {shot}' for shot in report.shots]
    is_draft = 'const DIRECTIONS = {' in Path(path).read_text(encoding='utf-8')
    if report.shots and not is_draft:
        result.review = self_review(Path(path), report.shots)


def main():
    parser = argparse.ArgumentParser(description='叮咚单文件原型交付校验器')
    parser.add_argument('files', nargs='+', help='要校验的原型 HTML 文件')
    parser.add_argument('--static', action='store_true', help='只做静态检查，不打开浏览器')
    parser.add_argument('--shots', metavar='目录', help='把每个状态的浅色 / 深色截图存到这个目录')
    parser.add_argument('--flow', metavar='"按钮>按钮"', help='主流程依次点击的按钮文字，用 > 分隔；不填则自动识别')
    args = parser.parse_args()

    results = [validate_file(f) for f in args.files]
    skipped = '指定了 --static' if args.static else None
    if not args.static:
        import browser_check
        skipped = browser_check.unavailable_reason()
        if not skipped:
            flow = [step.strip() for step in args.flow.split('>') if step.strip()] if args.flow else None
            for path, result in zip(args.files, results):
                add_browser_result(path, result, flow, args.shots)

    print('叮咚原型校验')
    for result in results:
        print_result(result)
    if skipped:
        print(f'  ! 未做浏览器校验（{skipped}）：脚本报错、溢出、主流程和深浅色请打开页面人工确认')

    passed = sum(1 for r in results if r.passed)
    errors = sum(len(r.errors) for r in results)
    print(f'汇总：{passed}/{len(results)} 通过，共 {errors} 条错误')
    for result in results:
        if result.review and result.review[1]:
            sheet, items = result.review
            print(f'还不能交付：自评 {len(items)} 项没写（{"、".join(items)}），对着截图写进 {sheet}，写完再跑一遍')
    sys.exit(0 if errors == 0 else 1)


if __name__ == '__main__':
    main()
