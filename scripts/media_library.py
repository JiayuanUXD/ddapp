"""在生成端解析并内联当前页面引用的素材。"""

import base64
import binascii
import json
import os
import re
import sys
import tempfile
import time
from hashlib import sha256
from http.client import HTTPException
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, build_opener
from xml.etree import ElementTree


ASSETS_DIR = Path(__file__).resolve().parents[1] / 'assets'
_PATH_RE = re.compile(r'(?:[a-zA-Z0-9_-]+/)*[a-zA-Z0-9_.-]+\.(webp|svg)')
_HASH_RE = re.compile(r'[a-f0-9]{64}')
MEDIA_LIMITS = {'product': 32 * 1024, 'icon': 32 * 1024, 'banner': 80 * 1024}
_MIME_TYPES = {'webp': 'image/webp', 'svg': 'image/svg+xml'}
_REQUEST_TIMEOUT = 2.0
_PAGE_BUDGET = 6.0


class _GalleryRedirects(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if urlsplit(req.full_url)[:2] != urlsplit(newurl)[:2]:
            return None
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def _download(url, timeout, limit):
    deadline = time.monotonic() + timeout
    payload = bytearray()
    with build_opener(_GalleryRedirects()).open(url, timeout=timeout) as response:
        while len(payload) <= limit:
            if time.monotonic() >= deadline:
                raise TimeoutError('图库图片下载超时')
            chunk = response.read1(limit + 1 - len(payload))
            if not chunk:
                break
            payload.extend(chunk)
    return bytes(payload)


def write_atomically(path, payload, *, mode=None):
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as handle:
        staged = Path(handle.name)
        try:
            handle.write(payload)
            handle.close()
            if mode is not None:
                staged.chmod(mode)
            staged.replace(path)
        finally:
            staged.unlink(missing_ok=True)


def _read_json(path):
    try:
        value = json.loads(path.read_text(encoding='utf-8'))
    except (OSError, ValueError):
        return {}
    return value if isinstance(value, dict) else {}


def normalize_gallery_base(base):
    if not isinstance(base, str):
        return ''
    try:
        parts = urlsplit(base)
        parts.port  # 非法端口会抛错
        if parts.scheme == 'https' and parts.hostname and not (
            parts.username or parts.password or parts.query or parts.fragment
        ):
            return base.rstrip('/')
    except (TypeError, ValueError):
        pass
    return ''


def valid_image(data, extension):
    if extension == 'webp':
        return (
            len(data) >= 20 and data.startswith(b'RIFF') and data[8:12] == b'WEBP'
            and int.from_bytes(data[4:8], 'little') == len(data) - 8
            and data[12:16] in (b'VP8 ', b'VP8L', b'VP8X')
        )
    # 图库沿用旧素材包的 SVG，要求独立 SVG 文档且不带实体定义。
    if b'<!DOCTYPE' in data.upper() or b'<!ENTITY' in data.upper():
        return False
    try:
        return ElementTree.fromstring(data).tag == '{http://www.w3.org/2000/svg}svg'
    except (ElementTree.ParseError, LookupError, ValueError):
        return False


def _checked(data, extension, digest, limit):
    return len(data) <= limit and sha256(data).hexdigest() == digest and valid_image(data, extension)


def _decode_uri(uri, extension):
    prefix = f'data:{_MIME_TYPES[extension]};base64,'
    if not isinstance(uri, str) or not uri.startswith(prefix):
        return b''
    try:
        return base64.b64decode(uri[len(prefix):], validate=True)
    except (binascii.Error, ValueError):
        return b''


def _pack_asset(pack, key):
    canonical = pack.get('aliases', {}).get(key, key)
    return pack.get('items', {}).get(canonical, {}).get('dataUri')


def _read_cache(path, limit):
    try:
        with path.open('rb') as cached:
            return cached.read(limit + 1)
    except OSError:
        return b''


def resolve_media(keys, *, offline=False, assets_dir=ASSETS_DIR, previous=None):
    keys = sorted(set(keys))
    if not keys:
        return {}
    assets_dir = Path(assets_dir)
    catalog = _read_json(assets_dir / 'media-catalog.json')
    fallback = _read_json(assets_dir / 'media-fallback.json')
    legacy = _read_json(assets_dir / 'fresh-media-pack.json')
    cache_dir = Path(os.getenv('DDAPP_MEDIA_CACHE_DIR') or Path.home() / '.cache' / 'ddapp' / 'media').expanduser()
    base = '' if offline else normalize_gallery_base(os.getenv('DDAPP_MEDIA_BASE_URL') or catalog.get('baseUrl'))
    gallery_available = bool(base)
    deadline = time.monotonic() + _PAGE_BUDGET
    previous = previous or {}
    resolved = {}
    acquired = {}

    for key in keys:
        canonical = catalog.get('aliases', {}).get(key, key)
        local = _pack_asset(fallback, key) or _pack_asset(fallback, canonical)
        if local:
            resolved[key] = local
            continue
        original = previous.get(key)
        entry = catalog.get('items', {}).get(canonical, {})
        path = entry.get('path', '')
        match = _PATH_RE.fullmatch(path) if isinstance(path, str) else None
        digest = entry.get('sha256', '')
        if match and isinstance(digest, str) and _HASH_RE.fullmatch(digest):
            extension = match[1]
            limit = MEDIA_LIMITS.get(entry.get('kind'), MEDIA_LIMITS['product'])
            cache_file = cache_dir / f'{digest}.{extension}'
            if digest not in acquired:
                for value in (_read_cache(cache_file, limit), _decode_uri(original, extension)):
                    if _checked(value, extension, digest, limit):
                        acquired[digest] = value
                        break
                else:
                    remaining = deadline - time.monotonic()
                    value = b''
                    if gallery_available and remaining > 0:
                        try:
                            value = _download(f'{base}/{path}', min(_REQUEST_TIMEOUT, remaining), limit)
                        except HTTPError as exc:
                            exc.close()
                        except (OSError, HTTPException, ValueError):
                            gallery_available = False
                    if _checked(value, extension, digest, limit):
                        try:
                            cache_dir.mkdir(parents=True, exist_ok=True)
                            write_atomically(cache_file, value)
                        except OSError:
                            pass
                        acquired[digest] = value
                    else:
                        acquired[digest] = b''
            if acquired[digest]:
                payload = base64.b64encode(acquired[digest]).decode('ascii')
                resolved[key] = f'data:{_MIME_TYPES[extension]};base64,{payload}'
                continue

        local = _pack_asset(legacy, key) or _pack_asset(legacy, canonical)
        if local:
            resolved[key] = local
        elif any(valid_image(_decode_uri(original, fmt), fmt) for fmt in _MIME_TYPES):
            resolved[key] = original

    missing = sorted(set(keys) - resolved.keys())
    if missing:
        suffix = '。如需实拍图，可配置 DDAPP_MEDIA_BASE_URL' if not base and not offline else ''
        print(f'素材未命中，已使用 SVG 占位：{", ".join(missing)}{suffix}', file=sys.stderr)
    return resolved
