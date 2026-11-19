#!/usr/bin/env python3
"""将原型 HTML 中引用的本地图片（png/jpg/webp）自动压缩并转为离线 WebP Base64 内联。

用法：
  python3 scripts/inline_images.py <原型.html> [--max-size 400] [--quality 80]
"""

import argparse
import base64
import io
import re
import sys
from pathlib import Path

try:
    from PIL import Image, ImageOps
except ImportError:
    Image = None

LOCAL_IMG_RE = re.compile(r'(["\'])([^"\']+\.(?:png|jpe?g|webp))\1', re.I)


def encode_image(img_path: Path, max_size: int, quality: int) -> str:
    if Image is not None:
        im = Image.open(img_path)
        im = ImageOps.exif_transpose(im)
        if im.mode in ('RGBA', 'LA', 'P'):
            bg = Image.new('RGB', im.size, (255, 255, 255))
            rgba = im.convert('RGBA')
            bg.paste(rgba, mask=rgba.split()[-1])
            im = bg
        else:
            im = im.convert('RGB')
        im.thumbnail((max_size, max_size), Image.Resampling.LANCZOS)
        buf = io.BytesIO()
        im.save(buf, format='WEBP', quality=quality, method=6)
        b64 = base64.b64encode(buf.getvalue()).decode('ascii')
        return f'data:image/webp;base64,{b64}'
    mime = 'image/png' if img_path.suffix.lower() == '.png' else 'image/jpeg'
    b64 = base64.b64encode(img_path.read_bytes()).decode('ascii')
    return f'data:{mime};base64,{b64}'


def inline_html(html_path: Path, max_size: int = 400, quality: int = 80) -> int:
    text = html_path.read_text(encoding='utf-8')
    replaced = 0

    def _repl(match):
        nonlocal replaced
        quote, raw_ref = match.group(1), match.group(2)
        if raw_ref.startswith(('http://', 'https://', 'data:')):
            return match.group(0)
        candidate = (html_path.parent / raw_ref).resolve()
        if not candidate.exists():
            candidate = Path(raw_ref).resolve()
        if not candidate.exists():
            return match.group(0)
        uri = encode_image(candidate, max_size, quality)
        replaced += 1
        return f'{quote}{uri}{quote}'

    new_text = LOCAL_IMG_RE.sub(_repl, text)
    if replaced > 0:
        html_path.write_text(new_text, encoding='utf-8')
    return replaced


def main():
    parser = argparse.ArgumentParser(description='将原型 HTML 中的本地图片压缩并内联为 Base64')
    parser.add_argument('html_file', help='目标原型 HTML 文件路径')
    parser.add_argument('--max-size', type=int, default=400, help='图片最大边长像素（默认 400）')
    parser.add_argument('--quality', type=int, default=80, help='WebP 压缩质量（默认 80）')
    args = parser.parse_args()

    path = Path(args.html_file)
    if not path.exists():
        print(f'错误：文件不存在：{path}', file=sys.stderr)
        sys.exit(1)

    count = inline_html(path, max_size=args.max_size, quality=args.quality)
    print(f'✓ 已将 {count} 张本地图片压缩并内联到 {path.name}')


if __name__ == '__main__':
    main()
