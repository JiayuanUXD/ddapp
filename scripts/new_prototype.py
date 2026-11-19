#!/usr/bin/env python3
"""叮咚单文件原型脚手架（仅用 python3 标准库）。

从母版复制生成新原型：换标题 + 注入黄金场景设计稿（或空白槽），其余原样保留。
避免手工编辑 2000+ 行母版时误伤变量、工具类与外壳。

用法：
  python3 scripts/new_prototype.py --list-scenes
  python3 scripts/new_prototype.py <页面英文名> [--scene <场景ID>] [--title "<页面中文名>"] [--out-dir <目录>]

示例：
  python3 scripts/new_prototype.py watermelon-fest --scene promo-venue --title "夏季西瓜节会场"
  python3 scripts/new_prototype.py beef-search --scene search-result --title "牛肉搜索结果"
"""

import argparse
import json
import re
import sys
from html import escape
from pathlib import Path

ASSETS_DIR = Path(__file__).resolve().parent.parent / 'assets'
SHELL_PATH = ASSETS_DIR / 'prototype-shell.html'
SCENES_DIR = ASSETS_DIR / 'scenes'
MANIFEST_PATH = SCENES_DIR / 'manifest.json'
MEDIA_PACK_PATH = ASSETS_DIR / 'fresh-media-pack.json'
EXTRA_TOKENS_PATH = ASSETS_DIR / 'tokens-extra.json'
NAME_RE = re.compile(r'^[a-z][a-z0-9-]*$')
MEDIA_REF_RE = re.compile(r"""DDMC\.media\(\s*(['"])([^'"]+)\1""")
VAR_REF_RE = re.compile(r'var\(\s*(--[a-zA-Z0-9-]+)')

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


def _build_media_bundle(script_body):
    if not MEDIA_PACK_PATH.exists():
        return {}
    keys = sorted({m.group(2) for m in MEDIA_REF_RE.finditer(script_body)})
    if not keys:
        return {}
    pack = json.loads(MEDIA_PACK_PATH.read_text(encoding='utf-8'))
    items = pack.get('items', {})
    aliases = pack.get('aliases', {})
    bundle = {}
    for k in keys:
        resolved = aliases.get(k, k)
        if resolved in items:
            bundle[k] = items[resolved]['dataUri']
    return bundle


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


def scaffold(name, title=None, out_dir='.', scene='blank'):
    if not NAME_RE.match(name or ''):
        raise ValueError(f'页面英文名不合法：{name!r}（要求小写字母开头，仅含小写字母/数字/连字符）')

    scenes = load_scenes()
    if scene and scene != 'blank':
        if scene not in scenes:
            avail = ', '.join(['blank'] + sorted(scenes.keys()))
            raise ValueError(f'未知场景 ID：{scene!r}（可用：{avail}）')
        meta = scenes[scene]
        scene_path = SCENES_DIR / meta['file']
        if not scene_path.exists():
            raise FileNotFoundError(f'场景脚本缺失：{scene_path}')
        script_body = scene_path.read_text(encoding='utf-8').rstrip() + '\n  '
        resolved_title = title or meta.get('title') or name
    else:
        script_body = STARTER
        resolved_title = title or name

    shell = SHELL_PATH.read_text(encoding='utf-8')
    content = re.sub(r'<title>.*?</title>', f'<title>{escape(resolved_title)}</title>', shell, count=1, flags=re.S)
    extra_css = _build_extra_tokens_css(script_body)
    if extra_css:
        content = content.replace('/* DDMC_EXTRA_TOKENS_SLOT */', extra_css, 1)
    media_bundle = _build_media_bundle(script_body)
    if media_bundle:
        media_json = json.dumps(media_bundle, ensure_ascii=False)
        content = content.replace('window.DDMC_MEDIA = {};', f'window.DDMC_MEDIA = {media_json};', 1)
    content = re.sub(
        r'(<script id="prototype-app-script">).*?(</script>)',
        lambda m: m.group(1) + '\n' + script_body + m.group(2),
        content,
        count=1,
        flags=re.S,
    )
    out = Path(out_dir) / f'{name}-prototype.html'
    if out.exists():
        raise FileExistsError(f'已存在，拒绝覆盖：{out}')
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(content, encoding='utf-8')
    return out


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


def main():
    parser = argparse.ArgumentParser(description='ddapp 叮咚单文件原型脚手架')
    parser.add_argument('name', nargs='?', help='页面英文名（小写字母/数字/连字符）')
    parser.add_argument('--scene', '-s', default='blank', help='黄金场景母版 ID（默认 blank；用 --list-scenes 查看全部）')
    parser.add_argument('--title', default=None, help='页面中文名（写入 <title>，省略时取场景默认标题）')
    parser.add_argument('--out-dir', default='.', help='输出目录，默认当前目录')
    parser.add_argument('--list-scenes', action='store_true', help='列出所有可用的黄金场景母版')
    parser.add_argument('--no-update-check', action='store_true', help='本次跳过静默版本更新检查')
    args = parser.parse_args()

    if args.list_scenes:
        print_scenes()
        if not args.no_update_check:
            _maybe_print_update_notice()
        return

    if not args.name:
        parser.error('请提供页面英文名，或使用 --list-scenes 查看可用场景')

    try:
        out = scaffold(args.name, args.title, args.out_dir, scene=args.scene)
    except (ValueError, FileExistsError, FileNotFoundError, OSError) as exc:
        print(f'错误：{exc}', file=sys.stderr)
        sys.exit(1)

    print(f'✓ 已生成 {out}（场景：{args.scene}）')
    print('下一步：')
    if args.scene == 'blank':
        print('  1. 编辑 <script id="prototype-app-script"> 中的状态机与楼层渲染（参考 references/ 与 demo）')
    else:
        print('  1. 在 <script id="prototype-app-script"> 中按用户需求做差量修改（优先改第 1 段数据区，按需增删第 3 段楼层）')
    print(f'  2. 完成后运行 python3 scripts/validate_prototype.py {out}')
    if not args.no_update_check:
        _maybe_print_update_notice()


if __name__ == '__main__':
    main()
