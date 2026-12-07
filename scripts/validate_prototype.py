#!/usr/bin/env python3
"""叮咚单文件原型交付校验器（仅用 python3 标准库）。

用法：
  python3 scripts/validate_prototype.py <原型.html> [更多原型.html ...]

检查项（对应 SKILL.md 第 4 步自查清单中可机器裁决的部分）：
  1. 母版结构完整（DDMC 运行时 / NightDim / DdmcSans / 脚本槽 / 查看器工具栏）
  2. 业务代码零硬编码颜色（style 属性与 <style> 块中的 hex/rgb/hsl；内联 SVG 占位图豁免）
  3. 零远程资源（src/href/url()/fetch/import 中的 http(s)，断网可看）
  4. 间距像素值在白名单 0/1/2/3/4/6/8/9/12/16/18/24/32 内
  5. 圆角像素值在白名单 0/3/6/8/12/18/9999 内（百分比与 var() 不限）
  6. 禁止在业务内联样式中手写 font-size / line-height（统一走 .type-* 工具类）
  7. CSS 变量真伪校验：业务代码中引用的 var(--*) 必须真实存在于母版中
  8. 图标真伪校验：DDMC.icon('name', size) 引用的图标必须真实存在于 window.DDMC_ICONS 中
  9. 工具栏注册状态 >= 3 个
 10. 至少 1 个 data-ddmc-block 楼层标记
 11. 标题已改（未改仅警告）

退出码：0 全部通过；1 存在错误。
"""

import argparse
import difflib
import re
import sys
from pathlib import Path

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
COLOR_RE = re.compile(r'#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)')
SPACING_PROP_RE = re.compile(
    r'(?:padding|margin|(?:row-|column-)?gap)'
    r'(?:-(?:top|right|bottom|left|inline|block)(?:-(?:start|end))?)?'
    r'\s*:\s*([^;{}"\']+)'
)
RADIUS_PROP_RE = re.compile(r'border-radius\s*:\s*([^;{}"\']+)')
FONT_PROP_RE = re.compile(r'\b(font-size|line-height)\s*:\s*([^;{}"\']+)')
VAR_DEF_RE = re.compile(r'(--[a-zA-Z0-9-]+)\s*:')
VAR_REF_RE = re.compile(r'var\(\s*(--[a-zA-Z0-9-]+)')
CLASS_DEF_RE = re.compile(r'\.([a-zA-Z][a-zA-Z0-9_-]*)\s*(?:\{|,|\[|:)')
CLASS_ATTR_RE = re.compile(r'class\s*=\s*(["\'])(.*?)\1', re.S)
CHECKED_CLASS_RE = re.compile(
    r'^(?:(?:p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr|gap)-\d+'
    r'|rounded-[a-z0-9-]+'
    r'|type-(?:header|standard|paragraph|price|strike)-[a-z0-9-]+'
    r'|ddmc-btn--[a-z0-9-]+)$'
)
SINGLETON_BLOCK_RE = re.compile(r'data-ddmc-block\s*=\s*["\']([A-Za-z0-9_-]*(?:Header|Footer|SettleBar|PayBar|ActionBar|TabBar|InputBar))["\']')
INNER_HTML_RE = re.compile(r'\.innerHTML\s*=\s*(.*?);', re.S)
ICON_DEF_RE = re.compile(r'"([^"\\]+)"\s*:\s*"<svg')
ICON_CALL_RE = re.compile(r"""DDMC\.icon\(\s*(['"])([^'"]+)\1(?:\s*,\s*(\d+))?""")
PX_RE = re.compile(r'(-?\d+(?:\.\d+)?)px')
REMOTE_RE = re.compile(
    r'(?:src|href)\s*=\s*["\']https?://'
    r'|url\(\s*["\']?https?://'
    r'|(?:fetch|import)\s*\(\s*["\']https?://'
)
MAX_ERRORS_SHOWN = 8


class Result:
    def __init__(self, label):
        self.label = label
        self.errors = []
        self.warnings = []

    @property
    def passed(self):
        return not self.errors


def _style_regions(app_script):
    regions = [m.group(2) for m in STYLE_ATTR_RE.finditer(app_script)]
    regions += [m.group(1) for m in STYLE_BLOCK_RE.finditer(app_script)]
    return regions


def _defined_css_vars(content):
    before_app = APP_SCRIPT_RE.sub('', content)
    return set(VAR_DEF_RE.findall(before_app))


def _defined_css_classes(content):
    before_app = APP_SCRIPT_RE.sub('', content)
    styles = '\n'.join(m.group(1) for m in STYLE_BLOCK_RE.finditer(before_app))
    return set(CLASS_DEF_RE.findall(styles))


def _defined_icons(content):
    before_app = APP_SCRIPT_RE.sub('', content)
    return set(ICON_DEF_RE.findall(before_app))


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

    for m in REMOTE_RE.finditer(content):
        snippet = content[m.start():m.start() + 80].replace('\n', ' ')
        result.errors.append(f'[远程] 发现网络资源引用（断网会空白）：{snippet}... 改用 DDMC.productImage() / 内联 SVG 或 Base64')

    app_match = APP_SCRIPT_RE.search(content)
    if app_match:
        app = app_match.group(1)
        defined_vars = _defined_css_vars(content)
        defined_classes = _defined_css_classes(content)
        defined_icons = _defined_icons(content)

        for region in _style_regions(app):
            for cm in COLOR_RE.finditer(region):
                result.errors.append(f'[颜色] 硬编码颜色 {cm.group()}：改用 .bg-card / .text-primary 等工具类或 var(--color-*)')
            for sm in SPACING_PROP_RE.finditer(region):
                for px in PX_RE.finditer(sm.group(1)):
                    value = float(px.group(1))
                    if value not in SPACING_WHITELIST:
                        result.errors.append(f'[间距] {sm.group(0).strip()} 中的 {px.group()} 不在白名单 0/1/2/3/4/6/8/9/12/16/18/24/32')
            for rm in RADIUS_PROP_RE.finditer(region):
                for px in PX_RE.finditer(rm.group(1)):
                    value = float(px.group(1))
                    if value not in RADIUS_WHITELIST:
                        result.errors.append(f'[圆角] {rm.group(0).strip()} 中的 {px.group()} 不在白名单 0/3/6/8/12/18/9999')
            for fm in FONT_PROP_RE.finditer(region):
                result.errors.append(f'[字号] 禁止手写 {fm.group(0).strip()}：请改用 .type-header-* / .type-standard-* / .type-paragraph-* 工具类')

        if defined_vars:
            seen_bad_vars = set()
            for vm in VAR_REF_RE.finditer(app):
                var_name = vm.group(1)
                if var_name not in defined_vars and var_name not in seen_bad_vars:
                    seen_bad_vars.add(var_name)
                    close = difflib.get_close_matches(var_name, defined_vars, n=2, cutoff=0.6)
                    hint = f'（相近变量：{", ".join(close)}）' if close else ''
                    result.errors.append(f'[变量] 引用了母版不存在的 CSS 变量 {var_name}{hint}')

        if defined_icons:
            seen_bad_icons = set()
            for im in ICON_CALL_RE.finditer(app):
                icon_name = im.group(2)
                icon_size = im.group(3) or '24'
                key = f'{icon_name}/{icon_size}'
                fallback_key = f'{icon_name}/24'
                if (
                    key not in defined_icons
                    and icon_name not in defined_icons
                    and fallback_key not in defined_icons
                    and key not in seen_bad_icons
                ):
                    seen_bad_icons.add(key)
                    avail_names = sorted({k.split('/')[0] for k in defined_icons})
                    close = difflib.get_close_matches(icon_name, avail_names, n=3, cutoff=0.4)
                    hint = f'（相近图标：{", ".join(close)}）' if close else ''
                    result.errors.append(f'[图标] 引用了母版不存在的图标 DDMC.icon({icon_name!r}, {icon_size}){hint}')

        if defined_classes:
            seen_bad_cls = set()
            for cm in CLASS_ATTR_RE.finditer(app):
                raw_cls = re.sub(r'\$\{[^}]*\}', ' ', cm.group(2))
                for tok in re.split(r'\s+', raw_cls):
                    tok = tok.strip()
                    if not tok or not CHECKED_CLASS_RE.match(tok):
                        continue
                    if tok not in defined_classes and tok not in seen_bad_cls:
                        seen_bad_cls.add(tok)
                        close = difflib.get_close_matches(tok, defined_classes, n=2, cutoff=0.6)
                        hint = f'（相近类名：{", ".join(close)}）' if close else ''
                        result.errors.append(f'[类名] 引用了母版不存在的工具类 .{tok}{hint}')

        if '--secondary-template-header-backdrop' in app and 'ddmc-image-dim' not in app:
            result.errors.append('[暗黑] 使用了 --secondary-template-header-backdrop 氛围渐变，但缺少 <div class="ddmc-image-dim"></div> 暗黑压暗层')

        states = _count_states(app)
        if states < 3:
            result.errors.append(f'[状态] 工具栏仅注册 {states} 个状态，要求 >= 3 个有业务意义的状态（states 对象）')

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


def main():
    parser = argparse.ArgumentParser(description='叮咚单文件原型交付校验器')
    parser.add_argument('files', nargs='+', help='要校验的原型 HTML 文件')
    args = parser.parse_args()

    results = [validate_file(f) for f in args.files]
    print('叮咚原型校验')
    for result in results:
        print_result(result)

    passed = sum(1 for r in results if r.passed)
    errors = sum(len(r.errors) for r in results)
    print(f'汇总：{passed}/{len(results)} 通过，共 {errors} 条错误')
    sys.exit(0 if errors == 0 else 1)


if __name__ == '__main__':
    main()
