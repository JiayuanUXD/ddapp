import base64
import contextlib
import io
import json
import os
import subprocess
import sys
import tempfile
import unittest
from hashlib import sha256
from http.client import BadStatusLine
from pathlib import Path
from urllib.error import HTTPError, URLError
from unittest.mock import MagicMock, patch


SCRIPTS = Path(__file__).resolve().parents[1]
ASSETS = SCRIPTS.parent / 'assets'
sys.path.insert(0, str(SCRIPTS))

import new_prototype as prototype


class TestMediaLibrary(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        items = json.loads((ASSETS / 'media-fallback.json').read_text(encoding='utf-8'))['items']
        svg = b'<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"/>'
        self.images = {
            'shrimp': items['cat-meat']['dataUri'],
            'egg': items['cat-fruit']['dataUri'],
            'cat-veg': items['cat-veg']['dataUri'],
            'ad-orchard': 'data:image/svg+xml;base64,' + base64.b64encode(svg).decode('ascii'),
        }
        self.payloads = {key: base64.b64decode(uri.split(',', 1)[1]) for key, uri in self.images.items()}
        self.hashes = {key: sha256(value).hexdigest() for key, value in self.payloads.items()}
        self.catalog = {
            'baseUrl': 'https://media.example.test/ddapp/',
            'aliases': {'基围虾': 'shrimp'},
            'items': {
                key: {
                    'path': f'icons/{key}.svg' if key == 'ad-orchard' else f'product/{key}.webp',
                    'kind': 'banner' if key == 'ad-orchard' else 'product',
                    'sha256': digest,
                }
                for key, digest in self.hashes.items()
            },
        }
        self.write_catalog()
        self.write_pack('media-fallback.json', {'cat-veg': self.images['cat-veg']})

    def write_catalog(self):
        (self.root / 'media-catalog.json').write_text(json.dumps(self.catalog), encoding='utf-8')

    def write_pack(self, name, images):
        pack = {'items': {key: {'dataUri': uri} for key, uri in images.items()}, 'aliases': {}}
        (self.root / name).write_text(json.dumps(pack), encoding='utf-8')

    @contextlib.contextmanager
    def isolated(self):
        import media_library as media
        with patch.object(prototype, 'ASSETS_DIR', self.root), patch.dict(os.environ, {
            'DDAPP_MEDIA_CACHE_DIR': str(self.root / 'cache'), 'DDAPP_MEDIA_BASE_URL': ''
        }), patch.object(media, '_download') as download, contextlib.redirect_stderr(io.StringIO()):
            yield download

    def test_cli_offline_media_and_refresh_are_available(self):
        command = [sys.executable, '-B', str(SCRIPTS / 'new_prototype.py'), '--no-update-check', '--offline-media']
        result = subprocess.run(command + ['test-home', '--scene', 'home', '--out-dir', str(self.root)],
                                capture_output=True, text=True)
        self.assertEqual(result.returncode, 0, result.stderr)
        page = self.root / 'test-home-prototype.html'
        self.assertTrue(page.is_file())
        result = subprocess.run(command + ['--refresh-media', str(page)], capture_output=True, text=True)
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_only_referenced_images_are_downloaded_and_aliases_share_cache(self):
        with self.isolated() as download:
            download.return_value = self.payloads['shrimp']
            bundle = prototype._build_media_bundle("DDMC.media('shrimp'); DDMC.media('基围虾'); DDMC.media('cat-veg');")
            self.assertEqual(bundle, {'shrimp': self.images['shrimp'], '基围虾': self.images['shrimp'],
                                      'cat-veg': self.images['cat-veg']})
            download.assert_called_once()
            self.assertEqual(download.call_args.args[0], 'https://media.example.test/ddapp/product/shrimp.webp')
            cached = self.root / 'cache' / (self.hashes['shrimp'] + '.webp')
            self.assertEqual(cached.read_bytes(), self.payloads['shrimp'])
            download.reset_mock()
            self.assertEqual(prototype._build_media_bundle("DDMC.media('shrimp')", offline=True),
                             {'shrimp': self.images['shrimp']})
            download.assert_not_called()

    def test_offline_generation_uses_only_available_local_assets(self):
        with self.isolated() as download:
            bundle = prototype._build_media_bundle("DDMC.media('cat-veg'); DDMC.media('shrimp')", offline=True)
            self.assertEqual(bundle, {'cat-veg': self.images['cat-veg']})
            download.assert_not_called()

    def test_gallery_error_and_hash_mismatch_leave_cache_empty(self):
        with self.isolated() as download:
            download.side_effect = [HTTPError('https://media.example.test', 404, 'missing', {}, io.BytesIO()),
                                    self.payloads['egg']]
            bundle = prototype._build_media_bundle("DDMC.media('egg'); DDMC.media('shrimp')")
            self.assertEqual(bundle, {})
            self.assertEqual(download.call_count, 2)
            self.assertFalse((self.root / 'cache').exists())

    def test_unreachable_gallery_stops_network_attempts_for_the_scene(self):
        with self.isolated() as download:
            download.side_effect = URLError(TimeoutError())
            bundle = prototype._build_media_bundle("DDMC.media('egg'); DDMC.media('shrimp'); DDMC.media('cat-veg')")
            self.assertEqual(bundle, {'cat-veg': self.images['cat-veg']})
            download.assert_called_once()

    def test_malformed_http_response_keeps_local_fallback(self):
        with self.isolated() as download:
            download.side_effect = BadStatusLine('invalid response')
            bundle = prototype._build_media_bundle("DDMC.media('cat-veg'); DDMC.media('shrimp')")
            self.assertEqual(bundle, {'cat-veg': self.images['cat-veg']})

    def test_slow_response_times_out_between_partial_reads(self):
        import media_library as media
        opener = MagicMock()
        response = opener.open.return_value.__enter__.return_value
        response.read1.side_effect = [b'R', b'I', b'F']
        with patch.object(media, 'build_opener', return_value=opener), patch.object(
            media.time, 'monotonic', side_effect=[0.0, 0.1, 0.75, 1.1]
        ), self.assertRaises(TimeoutError):
            media._download('https://media.example.test/a.webp', 1.0, 32768)
        self.assertEqual(response.read1.call_count, 2)

    def test_existing_gallery_svg_is_embedded_with_its_mime_type(self):
        with self.isolated() as download:
            download.return_value = self.payloads['ad-orchard']
            self.assertEqual(prototype._build_media_bundle("DDMC.media('ad-orchard')"),
                             {'ad-orchard': self.images['ad-orchard']})

    def test_old_install_uses_existing_full_pack(self):
        with self.isolated() as download:
            (self.root / 'media-catalog.json').unlink()
            (self.root / 'media-fallback.json').unlink()
            self.write_pack('fresh-media-pack.json', {'shrimp': self.images['shrimp']})
            self.assertEqual(prototype._build_media_bundle("DDMC.media('shrimp')"),
                             {'shrimp': self.images['shrimp']})
            download.assert_not_called()

    def test_refresh_replaces_only_media_slot_and_reuses_embedded_media_offline(self):
        page = self.root / 'page.html'
        old_assets = {'egg': self.images['egg'], 'shrimp': self.images['shrimp']}
        prefix = '<title>自定义</title>\r\n<script>\r\n  window.DDMC_MEDIA = '
        suffix = (';\r\n</script>\r\n<script id="prototype-app-script">\r\n'
                  "DDMC.media('shrimp'); DDMC.media('cat-veg');\r\n</script>\r\n")
        page.write_bytes((prefix + json.dumps(old_assets) + suffix).encode())
        with self.isolated() as download:
            prototype.refresh_media(page, offline=True)
            updated = page.read_bytes().decode()
            self.assertTrue(updated.startswith(prefix))
            self.assertTrue(updated.endswith(suffix))
            bundle = json.loads(updated[len(prefix):-len(suffix)])
            self.assertEqual(bundle, {'cat-veg': self.images['cat-veg'], 'shrimp': self.images['shrimp']})
            download.assert_not_called()

    def test_refresh_rejects_ambiguous_media_slots_without_overwriting_the_file(self):
        page = self.root / 'page.html'
        original = ('<script>\nwindow.DDMC_MEDIA = {};\nwindow.DDMC_MEDIA = {};\n</script>\n'
                    '<script id="prototype-app-script">DDMC.media("shrimp");</script>')
        page.write_text(original, encoding='utf-8')
        with self.assertRaises(ValueError):
            prototype.refresh_media(page)
        self.assertEqual(page.read_text(encoding='utf-8'), original)

    def test_refresh_preserves_edits_made_while_the_gallery_downloads(self):
        page = self.root / 'page.html'
        original = ('<title>旧标题</title>\n<script>\nwindow.DDMC_MEDIA = {};\n</script>\n'
                    '<script id="prototype-app-script">DDMC.media("shrimp");</script>')
        changed = original.replace('旧标题', '新标题')
        page.write_text(original, encoding='utf-8')

        def download_while_editing(*_):
            page.write_text(changed, encoding='utf-8')
            return self.payloads['shrimp']

        with self.isolated() as download, self.assertRaisesRegex(ValueError, '已被修改'):
            download.side_effect = download_while_editing
            prototype.refresh_media(page)
        self.assertEqual(page.read_text(encoding='utf-8'), changed)
