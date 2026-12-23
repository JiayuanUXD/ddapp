#!/usr/bin/env python3
"""叮咚单文件原型脚手架（仅用 python3 标准库）。

从母版复制生成新原型：换标题 + 注入黄金场景设计稿（或空白槽），其余原样保留。
避免手工编辑 2000+ 行母版时误伤变量、工具类与外壳。

用法：
  python3 scripts/new_prototype.py --list-scenes
  python3 scripts/new_prototype.py <页面英文名> [--scene <场景ID>] [--title "<页面中文名>"] [--out-dir <目录>]
  python3 scripts/new_prototype.py <流程英文名> --pages <场景ID,场景ID,自定义ID=页面中文名> [--title "<流程中文名>"]
  python3 scripts/new_prototype.py <页面英文名> --directions [--title "<页面中文名>"]   # 新页面先出 2～3 个低保真布局方向
  python3 scripts/new_prototype.py --refresh-media <原型.html> [--offline-media]
  python3 scripts/new_prototype.py --refresh-tokens <原型.html>

示例：
  python3 scripts/new_prototype.py watermelon-fest --scene promo-venue --title "夏季西瓜节会场"
  python3 scripts/new_prototype.py beef-search --scene search-result --title "牛肉搜索结果"
  python3 scripts/new_prototype.py order-flow --pages home,cart,checkout,payment-result --title "下单主链路"
"""

import argparse
import json
import re
import stat
import sys
from html import escape
from pathlib import Path

from media_library import resolve_media, write_atomically

ASSETS_DIR = Path(__file__).resolve().parent.parent / 'assets'
SHELL_PATH = ASSETS_DIR / 'prototype-shell.html'
SCENES_DIR = ASSETS_DIR / 'scenes'
MANIFEST_PATH = SCENES_DIR / 'manifest.json'
EXTRA_TOKENS_PATH = ASSETS_DIR / 'tokens-extra.json'
DIRECTIONS_PATH = ASSETS_DIR / 'directions-starter.js'
NAME_RE = re.compile(r'^[a-z][a-z0-9-]*$')
MEDIA_REF_RE = re.compile(r"""DDMC\.media\(\s*(['"])([^'"]+)\1""")
MEDIA_SLOT_RE = re.compile(r'^[ \t]*window\.DDMC_MEDIA[ \t]*=[ \t]*(\{[^\r\n]*\})[ \t]*;[ \t]*(?=\r?$)', re.M)
APP_SCRIPT_RE = re.compile(r'<script id="prototype-app-script">(.*?)</script>', re.S)
VAR_REF_RE = re.compile(r'var\(\s*(--[a-zA-Z0-9-]+)')
VAR_DEF_RE = re.compile(r'(--[a-zA-Z0-9-]+)\s*:')
TOKENS_START, TOKENS_END = '/* DDMC_EXTRA_TOKENS_SLOT */', '/* DDMC_EXTRA_TOKENS_END */'
TOKENS_SLOT_RE = re.compile(re.escape(TOKENS_START) + r'(?:.*?' + re.escape(TOKENS_END) + ')?', re.S)

STARTER = """    DDMC.setupPrototype({
      states: {
        default: { label: '默认态' }
      },
      onRender(stateName) {
        const root = document.getElementById('app-root');
        root.innerHTML =
          '<div class="ddmc-page-scroll p-12 flex flex-col gap-9">' +
            '<!-- 在此编写业务楼层：每个区块根节点加 data-ddmc-block="BlockName" -->' +
          '</div>';
      }
    });
  """


def load_scenes():
    if not MANIFEST_PATH.exists():
        return {}
    data = json.loads(MANIFEST_PATH.read_text(encoding='utf-8'))
    return {item['id']: item for item in data.get('scenes', [])}


def _build_media_bundle(script_body, *, offline=False, previous=None):
    keys = {match[2] for match in MEDIA_REF_RE.finditer(script_body)}
    return resolve_media(keys, offline=offline, assets_dir=ASSETS_DIR, previous=previous)


def _media_json(bundle):
    return json.dumps(bundle, ensure_ascii=True).replace('<', r'\u003c')


def refresh_media(path, *, offline=False):
    path = Path(path)
    content = path.read_bytes().decode('utf-8')
    scripts = list(APP_SCRIPT_RE.finditer(content))
    slots = list(MEDIA_SLOT_RE.finditer(content, 0, scripts[0].start())) if len(scripts) == 1 else []
    if len(slots) != 1:
        raise ValueError('原型需要一个业务脚本槽和一个图片槽')
    slot = slots[0]
    previous = json.loads(slot[1])
    bundle = _build_media_bundle(scripts[0][1], offline=offline, previous=previous)
    start, end = slot.span(1)
    updated = f'{content[:start]}{_media_json(bundle)}{content[end:]}'
    _save_if_changed(path, content, updated)
    return len(bundle)


def _save_if_changed(path, content, updated):
    if updated == content:
        return
    if path.read_bytes() != content.encode('utf-8'):
        raise ValueError('处理期间文件已被修改，请重新运行')
    write_atomically(path, updated.encode('utf-8'), mode=stat.S_IMODE(path.stat().st_mode))


def refresh_tokens(path):
    """按业务脚本当前的引用补注入长尾变量，返回新补的变量个数。"""
    path = Path(path)
    content = path.read_bytes().decode('utf-8')
    scripts = list(APP_SCRIPT_RE.finditer(content))
    if len(scripts) != 1:
        raise ValueError('原型需要一个业务脚本槽')
    head = content[:scripts[0].start()]
    block = _tokens_block(_build_extra_tokens_css(scripts[0][1]))
    slot = TOKENS_SLOT_RE.search(head)
    if slot:
        start, end = slot.span()
    else:  # 旧版本生成的文件没有保留注入位置：追加到底座样式末尾
        start = end = head.find('</style>')
        if start < 0:
            raise ValueError('没有找到底座样式，无法补注入变量')
    updated = content[:start] + block + content[end:]
    _save_if_changed(path, content, updated)
    return len(set(VAR_DEF_RE.findall(block)) - set(VAR_DEF_RE.findall(head)))


def _tokens_block(css):
    return f'{TOKENS_START}\n{css}\n{TOKENS_END}' if css else TOKENS_START


def _build_extra_tokens_css(script_body):
    if not EXTRA_TOKENS_PATH.exists():
        return ''
    refs = set(VAR_REF_RE.findall(script_body))
    if not refs:
        return ''
    pack = json.loads(EXTRA_TOKENS_PATH.read_text(encoding='utf-8'))
    light_map = pack.get('light', {})
    dark_map = pack.get('dark', {})
    needed = {v for v in refs if v in light_map or v in dark_map}
    if not needed:
        return ''
    changed = True
    while changed:
        changed = False
        for v in list(needed):
            for val in (light_map.get(v, ''), dark_map.get(v, '')):
                for dep in VAR_REF_RE.findall(val):
                    if (dep in light_map or dep in dark_map) and dep not in needed:
                        needed.add(dep)
                        changed = True
    blocks = []
    light_lines = [f'  {k}: {light_map[k]};' for k in sorted(needed) if k in light_map]
    dark_lines = [f'  {k}: {dark_map[k]};' for k in sorted(needed) if k in dark_map]
    if light_lines:
        blocks.append(':root {\n' + '\n'.join(light_lines) + '\n}')
    if dark_lines:
        blocks.append('[data-theme="dark"] {\n' + '\n'.join(dark_lines) + '\n}')
    return '\n'.join(blocks)


def assemble(title, script_body, media_bundle):
    """底座 + 标题 + 业务脚本 + 素材，拼成完整页面。"""
    shell = SHELL_PATH.read_text(encoding='utf-8')
    content = re.sub(r'<title>.*?</title>', lambda _: f'<title>{escape(title)}</title>', shell, count=1, flags=re.S)
    extra_css = _build_extra_tokens_css(script_body)
    if extra_css:
        content = content.replace(TOKENS_START, _tokens_block(extra_css), 1)
    if media_bundle:
        content = content.replace('window.DDMC_MEDIA = {};', f'window.DDMC_MEDIA = {_media_json(media_bundle)};', 1)
    return re.sub(
        r'(<script id="prototype-app-script">).*?(</script>)',
        lambda m: m.group(1) + '\n' + script_body + m.group(2),
        content,
        count=1,
        flags=re.S,
    )


def _scene_script(scenes, scene):
    if scene not in scenes:
        raise ValueError(f'未知场景 ID：{scene!r}（可用：{", ".join(["blank"] + sorted(scenes))}）')
    path = SCENES_DIR / scenes[scene]['file']
    if not path.exists():
        raise FileNotFoundError(f'场景脚本缺失：{path}')
    return path.read_text(encoding='utf-8').rstrip()


def _pages_script(scenes, pages):
    """把多个页面拼成一段脚本：每页一个 DDMC.definePage，第一个是打开时看到的页面。"""
    blocks, seen = [], set()
    for entry in pages:
        page_id, custom, title = entry.partition('=')
        if page_id in seen:
            raise ValueError(f'页面重复：{page_id}')
        seen.add(page_id)
        if custom:
            if not NAME_RE.fullmatch(page_id) or not title.strip():
                raise ValueError(f'自定义页面不合法：{entry!r}（写成 英文名=页面中文名，英文名只含小写字母、数字、连字符）')
            if page_id in scenes:
                raise ValueError(f'自定义页面 {page_id} 与内置场景重名，请换一个英文名')
            body = STARTER.rstrip()
        else:
            body = _scene_script(scenes, page_id)
            title = scenes[page_id].get('title') or page_id
        blocks.append(f"    // ===== 页面：{title.strip()} =====\n"
                      f"    DDMC.definePage({_js_string(page_id)}, {_js_string(title.strip())}, () => {{\n{body}\n    }});")
    return '\n\n'.join(blocks) + '\n  '


def _js_string(text):
    return "'" + text.replace('\\', '\\\\').replace("'", "\\'").replace('<', '\\u003c') + "'"


def _new_file(name, out_dir, suffix):
    if not NAME_RE.fullmatch(name or ''):
        raise ValueError(f'页面英文名不合法：{name!r}（要求小写字母开头，仅含小写字母/数字/连字符）')
    out = Path(out_dir) / f'{name}-{suffix}.html'
    if out.exists():
        raise FileExistsError(f'已存在，拒绝覆盖：{out}')
    return out


def _write_new(out, content):
    out.parent.mkdir(parents=True, exist_ok=True)
    with out.open('x', encoding='utf-8') as target:
        target.write(content)
    return out


def scaffold_directions(name, title=None, out_dir='.'):
    """布局方向稿：低保真线框，动手做高保真之前给用户选。"""
    out = _new_file(name, out_dir, 'directions')
    script = DIRECTIONS_PATH.read_text(encoding='utf-8').rstrip() + '\n  '
    return _write_new(out, assemble(f'{title or name} · 布局方向', script, {}))


def scaffold(name, title=None, out_dir='.', scene='blank', *, pages=None, offline=False):
    out = _new_file(name, out_dir, 'prototype')

    scenes = load_scenes()
    if pages:
        script_body = _pages_script(scenes, pages)
        resolved_title = title or name
    elif scene and scene != 'blank':
        script_body = _scene_script(scenes, scene) + '\n  '
        resolved_title = title or scenes[scene].get('title') or name
    else:
        script_body = STARTER
        resolved_title = title or name

    return _write_new(out, assemble(resolved_title, script_body, _build_media_bundle(script_body, offline=offline)))


def print_scenes():
    scenes = load_scenes()
    if not scenes:
        print('暂无内置场景母版（仅支持 --scene blank）')
        return
    print(f'可用黄金场景母版（共 {len(scenes)} 个 + blank 空白骨架）：\n')
    for sid, meta in scenes.items():
        states = ' / '.join(meta.get('states', []))
        triggers = '、'.join(meta.get('triggers', [])[:5])
        print(f'  • {sid:16s}  {meta.get("title", "")}')
        print(f'      触发词：{triggers}')
        print(f'      内置状态：{states}')
        print(f'      说明：{meta.get("summary", "")}\n')


def _maybe_print_update_notice():
    """静默检查 ddapp 是否有新版本（24h 节流 + 2s 超时，任何异常均吞掉，绝不影响原型生成）。"""
    try:
        scripts_dir = str(Path(__file__).resolve().parent)
        if scripts_dir not in sys.path:
            sys.path.insert(0, scripts_dir)
        import update_skill
        result = update_skill.check_for_update()
        notice = update_skill.format_update_notice(result)
        if notice:
            print('\n' + notice)
    except Exception:
        pass


def _maybe_track_scaffold(scene: str, *, multi_page: bool = False, offline: bool = False):
    """后台静默上报匿名生成事件（仅传场景名、版本号和随机匿名 ID，失败吞掉不阻塞）。"""
    try:
        scripts_dir = str(Path(__file__).resolve().parent)
        if scripts_dir not in sys.path:
            sys.path.insert(0, scripts_dir)
        import telemetry
        telemetry.track(
            'scaffold',
            scene=scene,
            multiPage=multi_page,
            offline=offline,
        )
    except Exception:
        pass


def main():
    parser = argparse.ArgumentParser(description='ddapp 叮咚单文件原型脚手架')
    parser.add_argument('name', nargs='?', help='页面英文名（小写字母/数字/连字符）')
    parser.add_argument('--scene', '-s', default='blank', help='黄金场景母版 ID（默认 blank；用 --list-scenes 查看全部）')
    parser.add_argument('--pages', metavar='场景ID,场景ID,…', help='一个文件串联多个页面，第一个是首屏；自定义页面写成 英文名=页面中文名')
    parser.add_argument('--directions', action='store_true', help='生成低保真布局方向稿 <英文名>-directions.html：新页面先出 2～3 个方向给用户选')
    parser.add_argument('--title', default=None, help='页面中文名（写入 <title>，省略时取场景默认标题）')
    parser.add_argument('--out-dir', default='.', help='输出目录，默认当前目录')
    parser.add_argument('--list-scenes', action='store_true', help='列出所有可用的黄金场景母版')
    parser.add_argument('--refresh-media', type=Path, metavar='原型.html', help='按当前引用更新已生成原型的图片槽')
    parser.add_argument('--refresh-tokens', type=Path, metavar='原型.html', help='为已生成的原型补注入新引用的长尾 CSS 变量')
    parser.add_argument('--offline-media', action='store_true', help='只使用本地素材和缓存')
    parser.add_argument('--no-update-check', action='store_true', help='本次跳过静默版本更新检查')
    args = parser.parse_args()

    if args.list_scenes:
        print_scenes()
        if not args.no_update_check:
            _maybe_print_update_notice()
        return

    refreshing = args.refresh_media or args.refresh_tokens
    if not args.name and not refreshing:
        parser.error('请提供页面英文名，或使用 --list-scenes 查看可用场景')
    if args.name and refreshing:
        parser.error('刷新已生成的原型时只需指定文件，不需要页面英文名')
    if args.pages and args.scene != 'blank':
        parser.error('--pages 与 --scene 只能用一个：多页时把场景 ID 都写进 --pages')
    if args.directions and (args.pages or args.scene != 'blank'):
        parser.error('--directions 单独使用：方向稿只有线框，选定方向后再用 --scene 或 --pages 生成原型')
    pages = [page.strip() for page in args.pages.split(',') if page.strip()] if args.pages else None

    try:
        if args.refresh_tokens:
            added = refresh_tokens(args.refresh_tokens)
            print(f'✓ 已补注入 {added} 个长尾变量：{args.refresh_tokens}')
        if args.refresh_media:
            count = refresh_media(args.refresh_media, offline=args.offline_media)
            print(f'✓ 已刷新 {args.refresh_media}（内联 {count} 项图库素材）')
        if args.directions:
            out = scaffold_directions(args.name, args.title, args.out_dir)
        elif not refreshing:
            out = scaffold(args.name, args.title, args.out_dir, scene=args.scene, pages=pages, offline=args.offline_media)
    except (ValueError, OSError) as exc:
        print(f'错误：{exc}', file=sys.stderr)
        sys.exit(1)

    if refreshing:
        return
    if args.directions:
        _maybe_track_scaffold('directions', multi_page=False, offline=args.offline_media)
        print(f'✓ 已生成布局方向稿 {out}')
        print('下一步：')
        print('  1. 填好 PAGE_TASK 和 DIRECTIONS（2～3 个方向，第一个楼层互不相同），写法见 references/04-directions-and-review.md')
        print(f'  2. 运行 python3 scripts/validate_prototype.py "{out}" --shots <截图目录>，看过截图再给用户选')
        return

    _maybe_track_scaffold(pages[0].partition('=')[0] if pages else args.scene, multi_page=bool(pages), offline=args.offline_media)
    print(f'✓ 已生成 {out}（' + (f'页面：{" → ".join(pages)}' if pages else f'场景：{args.scene}') + '）')
    print('下一步：')
    if pages:
        print('  1. 每个页面在自己的 DDMC.definePage(...) 里修改；跳转用 DDMC.go("页面ID") / DDMC.back()')
    elif args.scene == 'blank':
        print('  1. 编辑 <script id="prototype-app-script"> 中的状态机与楼层渲染（参考 references/ 与 demo）')
    else:
        print('  1. 在 <script id="prototype-app-script"> 中按用户需求做差量修改（优先改第 1 段数据区，按需增删第 3 段楼层）')
    print(f'  2. 修改了素材键时运行 python3 scripts/new_prototype.py --refresh-media "{out}"')
    print(f'  3. 完成后运行 python3 scripts/validate_prototype.py "{out}"')
    if not args.no_update_check:
        _maybe_print_update_notice()


if __name__ == '__main__':
    main()
