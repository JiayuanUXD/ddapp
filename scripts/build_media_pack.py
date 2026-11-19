#!/usr/bin/env python3
"""将 assets/商品图素材/ 中的原始生鲜商品图批量压缩为轻量 WebP Base64 素材包（assets/fresh-media-pack.json）。

依赖：Pillow (pip install pillow)
用法：
  python3 scripts/build_media_pack.py [--size 280] [--quality 78]
"""

import argparse
import base64
import io
import json
from pathlib import Path
from PIL import Image, ImageOps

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


def compress_to_webp_data_uri(img_path: Path, size: int, quality: int, is_banner: bool = False) -> tuple[str, int]:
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


def main():
    parser = argparse.ArgumentParser(description='压缩 assets/商品图素材/ 生成离线 WebP 素材包')
    parser.add_argument('--size', type=int, default=280, help='方形商品图输出边长（默认 280px）')
    parser.add_argument('--quality', type=int, default=78, help='WebP 压缩质量（默认 78）')
    args = parser.parse_args()
    build_pack(size=args.size, quality=args.quality)


if __name__ == '__main__':
    main()
