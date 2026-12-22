#!/usr/bin/env python3
"""把版本号、场景数、状态表等派生内容同步到所有文档（仅用 python3 标准库，只在源码仓库里使用）。

用法：
  python3 scripts/sync_docs.py           # 写入
  python3 scripts/sync_docs.py --check   # 只检查，有过期内容时退出码 1

每项内容只有一处来源，其余地方都由本脚本写：
  版本号                    skill.json
  场景清单与一句话说明      assets/scenes/manifest.json（id / title / brief）
  场景状态                  assets/scenes/<id>.js 里注册的 states
  图标数、变量数、底座体积  assets/prototype-shell.html
  素材中文名与键            assets/media-catalog.json
  示例页的底座              assets/prototype-shell.html（业务脚本与图片保留示例自己的）

退出码：0 一致或已写入；1 --check 发现过期内容；2 文档里找不到要更新的句子，或场景没有登记。
"""

import argparse
import json
import re
import sys
from html import unescape
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import new_prototype as np
import validate_prototype as vp

ROOT = Path(__file__).resolve().parent.parent
DEMO = 'demo-fresh-fruit-prototype.html'
MANIFEST = 'assets/scenes/manifest.json'
RECIPES = 'references/03-block-and-page-patterns.md'
SPECS = 'references/02-ui-and-biz-specs.md'
MEDIA_CATALOG = 'assets/media-catalog.json'
# 索引里的名字看不出图上是什么的，在这里写清楚
MEDIA_NAMES = {'cart-swap-1': '白萝卜段', 'cart-swap-2': '牛油火锅底料', 'cart-swap-3': '二八酱', 'cart-swap-4': '鲜切牛肉片',
               'home-tab-1': '车厘子（带盘）', 'home-tab-2': '青椒（带盘）', 'home-tab-3': '瓶装果汁饮料', 'home-tab-4': '绿色袋装食品', 'home-tab-5': '三明治（带盘）',
               'ad-invite': '¥30 红包', 'ad-welfare': '优惠券', 'ad-orchard': '果树', 'ad-pond': '小鱼', 'ad-vip': '会员卡',
               'home-hero': '散养鸡头图', 'home-outing-banner': '出游食材横幅（左侧绿底可写字）'}
STATE_RE = re.compile(r"""(['"]?)([\w$-]+)\1\s*:\s*\{\s*label\s*:\s*(['"`])(.*?)\3""", re.S)


class SyncError(Exception):
    """有内容没法自动同步，需要人来改。"""


def read(name):
    return (ROOT / name).read_text(encoding='utf-8')


def states_of(script, name):
    """业务脚本注册的状态：[(key, 显示名)]。"""
    start = re.search(r'\bstates\s*:\s*\{', script)
    states = [(m[2], m[4]) for m in STATE_RE.finditer(script, start.end())] if start else []
    if not states or len(states) != vp._count_states(script):
        raise SyncError(f'{name}：读不出注册的状态，请保持 key: {{ label: \'…\' }} 的写法')
    return states


def load_scenes():
    scenes = json.loads(read(MANIFEST))['scenes']
    listed = {scene['file'] for scene in scenes}
    actual = {path.name for path in np.SCENES_DIR.glob('*.js')}
    if listed != actual:
        detail = [f'{name} 没有登记' for name in sorted(actual - listed)] + [f'{name} 不存在' for name in sorted(listed - actual)]
        raise SyncError(f'{MANIFEST}：' + '，'.join(detail))
    for scene in scenes:
        if not scene.get('brief'):
            raise SyncError(f'{MANIFEST}：场景 {scene["id"]} 缺少 brief（一句话说明）')
        script = read(f'assets/scenes/{scene["file"]}')
        scene['states'] = [key for key, _ in states_of(script, scene['file'])]
        scene['lines'] = script.count('\n')
    return scenes


def build_demo():
    old = read(DEMO)
    script = vp.APP_SCRIPT_RE.search(old)[1].removeprefix('\n')
    title = unescape(re.search(r'<title>(.*?)</title>', old, re.S)[1])
    media = json.loads(np.MEDIA_SLOT_RE.search(old)[1])
    return np.assemble(title, script, media), script


def replace(name, text, rules):
    """rules：[(说明, 正则, 值)]；每条正则都必须匹配得上，否则说明文档被改写过。"""
    for label, pattern, value in rules:
        text, count = re.subn(pattern, lambda _: str(value), text, flags=re.M)
        if not count:
            raise SyncError(f'{name}：找不到「{label}」对应的句子，请恢复原写法或更新 scripts/sync_docs.py 里的规则')
    return text


def sync_manifest(text, scenes, version):
    rules = [('版本号', r'(?<="version": ")[^"]+', version)]
    text = replace(MANIFEST, text, rules)
    for scene in scenes:
        states = json.dumps(scene['states'], ensure_ascii=False)
        pattern = r'("id": "%s".*?"states": )\[[^\]]*\]' % re.escape(scene['id'])
        text, count = re.subn(pattern, lambda m: m[1] + states, text, count=1, flags=re.S)
        if not count:
            raise SyncError(f'{MANIFEST}：场景 {scene["id"]} 缺少 states 字段')
    return text


def sync_recipes(text, scenes):
    """场景配方表第 4 列开头的状态清单由脚本写，「；」后面的说明保留。"""
    count = len(scenes)
    text = replace(RECIPES, text, [('场景数', r'\d+(?= 大(?:高频页面)?场景)', count)])
    lines = text.split('\n')
    for scene in scenes:
        rows = [i for i, line in enumerate(lines) if line.startswith('|') and f'`--scene {scene["id"]}`' in line]
        cells = lines[rows[0]].split(' | ') if len(rows) == 1 else []
        if len(cells) != 5 or '；' not in cells[3]:
            raise SyncError(f'{RECIPES}：场景 {scene["id"]} 需要恰好一行 5 列的配方，第 4 列写成「状态；交互说明」')
        cells[3] = ' / '.join(f'`{key}`' for key in scene['states']) + '；' + cells[3].split('；', 1)[1]
        lines[rows[0]] = ' | '.join(cells)
    return '\n'.join(lines)


def media_rules():
    catalog = json.loads(read(MEDIA_CATALOG))
    names = {key: alias for alias, key in catalog['aliases'].items()} | MEDIA_NAMES
    listing = lambda kind: '、'.join(f'{names[key].removesuffix("图标")} `{key}`' for key, item in catalog['items'].items() if item['kind'] == kind)
    return [(f'{label}清单', rf'(?<=^- \*\*{label}可用键\*\*：).*(?=。$)', listing(kind))
            for label, kind in (('商品图', 'product'), ('图标', 'icon'), ('横幅', 'banner'))]


def expected_files():
    """返回 {文件名: 应有内容}。"""
    scenes = load_scenes()
    version = json.loads(read('skill.json'))['version']
    shell = np.SHELL_PATH.read_text(encoding='utf-8')
    extra = json.loads(read('assets/tokens-extra.json'))
    demo, demo_script = build_demo()

    count = len(scenes)
    icons = len(vp._defined_icons(shell))
    size_kb = round(len(shell.encode('utf-8')) / 10240) * 10
    lines = [scene['lines'] for scene in scenes]
    demo_line = demo[:demo.index('<script id="prototype-app-script">')].count('\n') + 1
    brief_list = '、'.join(f'`{scene["id"]}`（{scene["brief"]}）' for scene in scenes)
    demo_states = ' / '.join(re.sub(r'（.*?）', '', label) for _, label in states_of(demo_script, DEMO))
    json_version = ('版本号', r'(?<="version": ")[^"]+', version)

    rules = {
        'SKILL.md': [
            ('版本号', r'(?<=^  version: ")[^"]+', version),
            ('场景数', r'\d+(?= 大黄金场景)', count),
            ('场景清单', r'(?<=大黄金场景\*\*——).*?(?= → 直接用)', brief_list),
            ('场景脚本行数', r'(?<=每个 `\.js` 约 )\d+~\d+(?= 行)', f'{min(lines) // 10 * 10}~{-(-max(lines) // 10) * 10}'),
            ('图标数', r'\d+(?= 个原生(?:矢量)?图标)', icons),
            ('示例脚本行号', r'(?<=只读第 )\d+(?= 行之后)', demo_line),
            ('示例底座行数', r'(?<=前 )\d+(?= 行重复底座)', demo_line - 1),
        ],
        'README.md': [
            ('场景数', r'\d+(?= (?:个业务场景母版|大高保真场景脚本))', count),
            ('底座体积', r'(?<=约 )\d+(?= KB)', size_kb),
            ('变量数', r'\d+(?= 个核心设计变量)', len(vp._defined_css_vars(shell))),
            ('图标数', r'\d+(?= 个紧凑矢量图标)', icons),
            ('长尾浅色变量数', r'\d+(?= 个浅色 / )', len(extra['light'])),
            ('长尾暗黑变量数', r'(?<= 个浅色 / )\d+(?= 个暗黑)', len(extra['dark'])),
            ('示例页状态', r'(?<=\*\*状态 Tab\*\*：).*?(?=（点击切换)', demo_states),
        ],
        'skill.json': [('场景数', r'\d+(?= 个全链路业务场景)', count)],
        '.claude-plugin/plugin.json': [json_version, ('场景数', r'\d+(?= 个业务场景)', count)],
        'assets/tokens-extra.json': [json_version],
        SPECS: media_rules(),
    }
    files = {name: replace(name, read(name), items) for name, items in rules.items()}
    files[MANIFEST] = sync_manifest(read(MANIFEST), scenes, version)
    files[RECIPES] = sync_recipes(read(RECIPES), scenes)
    files[DEMO] = demo
    return files


def main():
    parser = argparse.ArgumentParser(description='同步版本号、场景数、状态表等派生内容')
    parser.add_argument('--check', action='store_true', help='只检查，不改文件')
    args = parser.parse_args()
    if not (ROOT / 'README.md').exists():
        sys.exit('只能在 ddapp 源码仓库里运行')
    try:
        stale = {name: text for name, text in expected_files().items() if text != read(name)}
    except SyncError as exc:
        print(f'无法同步：{exc}', file=sys.stderr)
        sys.exit(2)
    if not stale:
        print('✓ 文档与来源一致')
        return
    for name, text in stale.items():
        if not args.check:
            (ROOT / name).write_text(text, encoding='utf-8')
        print(f'{"✗ 已过期" if args.check else "✓ 已更新"}：{name}')
    if args.check:
        print('运行 python3 scripts/sync_docs.py 同步')
        sys.exit(1)


if __name__ == '__main__':
    main()
