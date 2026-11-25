#!/usr/bin/env python3
"""将 assets/商品图素材/ 中的原始生鲜商品图批量压缩为轻量 WebP Base64 素材包（assets/fresh-media-pack.json）。

原始图片压缩需要 Pillow (pip install pillow)，图库导出只需要 Python 标准库。
用法：
  python3 scripts/build_media_pack.py [--size 280] [--quality 78]
  python3 scripts/build_media_pack.py --source-pack <素材包.json> --export-gallery <输出目录> [--base-url <图库地址>]
"""

import argparse
import base64
import hashlib
import io
import json
import re
from pathlib import Path

from media_library import MEDIA_LIMITS, normalize_gallery_base, valid_image

REPO_ROOT = Path(__file__).resolve().parent.parent
RAW_DIR = REPO_ROOT / 'assets' / '商品图素材'
OUT_PACK = REPO_ROOT / 'assets' / 'fresh-media-pack.json'

# 中文文件名 → (语义英文 key, 所属品类, 是否宽幅菜谱/场景图)
METADATA_MAP = {
    '草莓':       ('strawberry',    '水果', False),
    '蓝莓':       ('blueberry',     '水果', False),
    '火龙果':     ('dragonfruit',   '水果', False),
    '山竹':       ('mangosteen',    '水果', False),
    '杏子':       ('apricot',       '水果', False),
    '橙':         ('orange',        '水果', False),
    '香蕉':       ('banana',        '水果', False),
    '车厘子':     ('cherry',        '水果', False),
    '白菜':       ('cabbage',       '蔬菜', False),
    '菠菜':       ('spinach',       '蔬菜', False),
    '鸡毛菜':     ('greens',        '蔬菜', False),
    '茼蒿':       ('chrysanthemum', '蔬菜', False),
    '西红柿':     ('tomato',        '蔬菜', False),
    '小番茄':     ('cherry-tomato', '蔬菜', False),
    '胡萝卜':     ('carrot',        '蔬菜', False),
    '茄子':       ('eggplant',      '蔬菜', False),
    '青椒':       ('green-pepper',  '蔬菜', False),
    '小米辣椒':   ('chili',         '蔬菜', False),
    '蒜苗':       ('garlic-sprout', '蔬菜', False),
    '洋葱':       ('onion',         '蔬菜', False),
    '蚕豆':       ('broad-bean',    '蔬菜', False),
    '金针菇':     ('enoki',         '蔬菜', False),
    '牛排':       ('steak',         '肉禽蛋', False),
    '牛肉':       ('beef',          '肉禽蛋', False),
    '鸡蛋':       ('egg',           '肉禽蛋', False),
    '石斑鱼':     ('grouper',       '水产海鲜', False),
    '基围虾':     ('shrimp',        '水产海鲜', False),
    '酸奶':       ('yogurt',        '乳品烘焙', False),
    '烘焙可颂':   ('bakery',        '乳品烘焙', False),
    '黑椒牛柳芦笋': ('recipe-beef', '菜谱成品', True),
}

IMG_EXTS = {'.jpg', '.jpeg', '.png', '.webp'}
FALLBACK_KEYS = {
    'cat-veg', 'cat-meat', 'cat-seafood', 'cat-fruit', 'home-hero', 'home-outing-banner',
}
MEDIA_KEY = re.compile(r'[a-z0-9]+(?:-[a-z0-9]+)*')
MEDIA_DATA_HEADERS = {'data:image/webp;base64': 'webp', 'data:image/svg+xml;base64': 'svg'}


def compress_to_webp_data_uri(img_path: Path, size: int, quality: int, is_banner: bool = False) -> tuple[str, int]:
    from PIL import Image, ImageOps

    im = Image.open(img_path)
    im = ImageOps.exif_transpose(im)
    if im.mode in ('RGBA', 'LA', 'P'):
        bg = Image.new('RGB', im.size, (255, 255, 255))
        rgba = im.convert('RGBA')
        bg.paste(rgba, mask=rgba.split()[-1])
        im = bg
    else:
        im = im.convert('RGB')

    target = (480, 320) if is_banner else (size, size)
    im = ImageOps.fit(im, target, method=Image.Resampling.LANCZOS)

    buf = io.BytesIO()
    im.save(buf, format='WEBP', quality=quality, method=6)
    raw = buf.getvalue()
    b64 = base64.b64encode(raw).decode('ascii')
    return f'data:image/webp;base64,{b64}', len(raw)


def build_pack(size: int = 280, quality: int = 78):
    if not RAW_DIR.exists():
        raise FileNotFoundError(f'未找到素材目录：{RAW_DIR}')

    items = {}
    aliases = {}
    total_bytes = 0

    for img_path in sorted(RAW_DIR.iterdir()):
        if img_path.name.startswith('.') or img_path.suffix.lower() not in IMG_EXTS:
            continue
        stem = img_path.stem
        if stem in METADATA_MAP:
            key, category, is_banner = METADATA_MAP[stem]
        else:
            key, category, is_banner = stem, '其它生鲜', False

        data_uri, byte_len = compress_to_webp_data_uri(img_path, size, quality, is_banner=is_banner)
        total_bytes += byte_len
        items[key] = {
            'name': stem,
            'category': category,
            'bytes': byte_len,
            'dataUri': data_uri,
        }
        aliases[stem] = key

    pack = {
        'version': '1.0.0',
        'count': len(items),
        'totalWebpBytes': total_bytes,
        'size': size,
        'quality': quality,
        'aliases': aliases,
        'items': items,
    }
    OUT_PACK.write_text(json.dumps(pack, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f'✓ 已构建素材包：{OUT_PACK.name}（共 {len(items)} 张，总 WebP 体积 {total_bytes / 1024:.1f} KB，均价 {total_bytes / max(1, len(items)) / 1024:.1f} KB/张）')
    for k, info in items.items():
        print(f'    • {k:14s} ({info["name"]}) [{info["category"]}] -> {info["bytes"] / 1024:.1f} KB')


def media_kind(key: str, category: str) -> str:
    if category in {'首页氛围', '菜谱成品'} or key == 'home-outing-banner':
        return 'banner'
    if category in {'分类图标', '心智专区', '个人中心'}:
        return 'icon'
    return 'product'


def decode_media(key: str, item: dict) -> tuple[str, bytes]:
    uri = item.get('dataUri', '')
    if not isinstance(uri, str):
        raise ValueError(f'{key} 的 data URI 必须是文本')
    header, _, payload = uri.partition(',')
    extension = MEDIA_DATA_HEADERS.get(header)
    if extension is None:
        raise ValueError(f'{key} 缺少 WebP 或 SVG data URI')
    try:
        data = base64.b64decode(payload, validate=True)
    except ValueError as error:
        raise ValueError(f'{key} 的 Base64 内容无效') from error
    if item.get('bytes', len(data)) != len(data):
        raise ValueError(f'{key} 的文件长度与素材包记录不符')
    if not valid_image(data, extension):
        raise ValueError(f'{key} 的 {extension} 文件格式无效')
    return extension, data


def export_gallery(source_pack: Path, output_dir: Path, *, base_url: str = '') -> None:
    gallery_base = normalize_gallery_base(base_url)
    if base_url and not gallery_base:
        raise ValueError('图库地址必须是 HTTPS 地址，且地址中不能包含凭据、查询参数或锚点')
    pack = json.loads(source_pack.read_text(encoding='utf-8'))
    if not isinstance(pack, dict):
        raise ValueError('素材包必须是 JSON 对象')
    items = pack.get('items')
    aliases = pack.get('aliases')
    if not isinstance(items, dict) or not items or not isinstance(aliases, dict):
        raise ValueError('素材包需要完整的 items 和 aliases 对象')
    for alias, target in aliases.items():
        if not isinstance(target, str) or target not in items:
            raise ValueError(f'别名 {alias!r} 指向不存在的素材 {target!r}')
        if alias in items and alias != target:
            raise ValueError(f'别名 {alias!r} 与素材键冲突')

    catalog_items = {}
    images = {}
    fallback_items = {}
    fallback_bytes = 0
    for key, item in items.items():
        if not MEDIA_KEY.fullmatch(key):
            raise ValueError(f'无效的素材键 {key!r}')
        if not isinstance(item, dict):
            raise ValueError(f'{key} 的素材信息必须是 JSON 对象')
        category = item.get('category', '')
        if not isinstance(category, str):
            raise ValueError(f'{key} 的 category 必须是文本')
        extension, data = decode_media(key, item)
        kind = media_kind(key, category)
        if len(data) > MEDIA_LIMITS[kind]:
            raise ValueError(f'{key} 的大小超过 {kind} 素材的 {MEDIA_LIMITS[kind] // 1024} KiB 上限')
        sha256 = hashlib.sha256(data).hexdigest()
        path = f'{kind}/{key}.{sha256[:12]}.{extension}'
        catalog_items[key] = {'path': path, 'sha256': sha256, 'kind': kind}
        images[path] = data
        if key in FALLBACK_KEYS:
            fallback_items[key] = item
            if extension == 'webp':
                fallback_bytes += len(data)

    catalog = {'baseUrl': gallery_base, 'aliases': aliases, 'items': catalog_items}
    fallback = {
        field: pack[field] for field in ('version', 'size', 'quality') if field in pack
    }
    fallback.update(
        count=len(fallback_items),
        totalWebpBytes=fallback_bytes,
        aliases={alias: target for alias, target in aliases.items() if target in fallback_items},
        items=fallback_items,
    )
    for path, data in images.items():
        destination = output_dir / path
        destination.parent.mkdir(parents=True, exist_ok=True)
        destination.write_bytes(data)
    for filename, manifest in [('media-catalog.json', catalog), ('media-fallback.json', fallback)]:
        (output_dir / filename).write_text(
            json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8'
        )


def main():
    parser = argparse.ArgumentParser(description='压缩 assets/商品图素材/ 生成离线 WebP 素材包')
    parser.add_argument('--size', type=int, default=280, help='方形商品图输出边长（默认 280px）')
    parser.add_argument('--quality', type=int, default=78, help='WebP 压缩质量（默认 78）')
    parser.add_argument('--source-pack', type=Path, help='要导出的现有素材包')
    parser.add_argument('--export-gallery', type=Path, help='图库文件和索引的输出目录')
    parser.add_argument('--base-url', default='', help='写入导出索引的 HTTPS 图库地址')
    args = parser.parse_args()
    if args.source_pack is None and args.export_gallery is None:
        if args.base_url:
            parser.error('--base-url 仅用于导出图库')
        build_pack(size=args.size, quality=args.quality)
        return
    if args.source_pack is None or args.export_gallery is None:
        parser.error('--source-pack 和 --export-gallery 需要一起使用')
    try:
        export_gallery(args.source_pack, args.export_gallery, base_url=args.base_url)
    except (OSError, ValueError) as error:
        parser.error(str(error))


if __name__ == '__main__':
    main()
