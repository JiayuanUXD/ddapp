import base64
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest


BUILD_SCRIPT = Path(__file__).resolve().parents[1] / 'build_media_pack.py'
TRANSPARENT_WEBP = base64.b64decode('UklGRhoAAABXRUJQVlA4TA0AAAAvAUAAEAcQERGIiP4HAA==')
DATA_URI = 'data:image/webp;base64,' + base64.b64encode(TRANSPARENT_WEBP).decode('ascii')


class MediaExportTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.source = Path(temp.name) / 'source.json'
        self.output = Path(temp.name) / 'gallery'
        self.pack = {
            'aliases': {'类目图标': 'cat-veg', '基围虾': 'shrimp', '首页头图': 'home-hero'},
            'items': {
                key: {'category': category, 'dataUri': DATA_URI, 'bytes': len(TRANSPARENT_WEBP)}
                for key, category in [
                    ('cat-veg', '分类图标'),
                    ('shrimp', '水产海鲜'),
                    ('home-hero', '首页氛围'),
                ]
            },
        }

    def export(self, *extra_args):
        self.source.write_text(json.dumps(self.pack), encoding='utf-8')
        return subprocess.run(
            [sys.executable, '-B', '-S', str(BUILD_SCRIPT), '--source-pack', str(self.source),
             '--export-gallery', str(self.output), *extra_args],
            capture_output=True,
            text=True,
        )

    def test_export_records_explicit_https_gallery_origin(self):
        run = self.export('--base-url', 'https://media.example.test/ddapp/')
        self.assertEqual(run.returncode, 0, run.stderr)
        catalog = json.loads((self.output / 'media-catalog.json').read_text(encoding='utf-8'))
        self.assertEqual(catalog['baseUrl'], 'https://media.example.test/ddapp')

    def test_export_rejects_non_https_gallery_origin(self):
        run = self.export('--base-url', 'http://media.example.test/ddapp')
        self.assertNotEqual(run.returncode, 0)
        self.assertFalse(self.output.exists())

    def test_exports_versioned_media_without_pillow_or_reencoding(self):
        run = self.export()
        self.assertEqual(run.returncode, 0, run.stderr)
        catalog = json.loads((self.output / 'media-catalog.json').read_text(encoding='utf-8'))
        self.assertEqual(catalog['baseUrl'], '')
        self.assertEqual(catalog['aliases'], self.pack['aliases'])
        self.assertEqual(catalog['items'].keys(), self.pack['items'].keys())
        sha = hashlib.sha256(TRANSPARENT_WEBP).hexdigest()
        for key, kind in {'cat-veg': 'icon', 'shrimp': 'product', 'home-hero': 'banner'}.items():
            with self.subTest(key=key):
                path = f'{kind}/{key}.{sha[:12]}.webp'
                self.assertEqual(catalog['items'][key], {'path': path, 'sha256': sha, 'kind': kind})
                self.assertEqual((self.output / path).read_bytes(), TRANSPARENT_WEBP)

    def test_fallback_contains_only_selected_items_and_their_aliases(self):
        run = self.export()
        self.assertEqual(run.returncode, 0, run.stderr)
        fallback = json.loads((self.output / 'media-fallback.json').read_text(encoding='utf-8'))
        self.assertEqual(fallback['aliases'], {'类目图标': 'cat-veg', '首页头图': 'home-hero'})
        self.assertEqual(fallback['items'], {
            key: self.pack['items'][key] for key in ['cat-veg', 'home-hero']
        })
        self.assertEqual(fallback['count'], 2)
        self.assertEqual(fallback['totalWebpBytes'], 2 * len(TRANSPARENT_WEBP))

    def test_rejects_unsafe_keys_without_writing(self):
        self.pack['items']['../outside'] = self.pack['items']['shrimp']
        run = self.export()
        self.assertNotEqual(run.returncode, 0)
        self.assertIn('../outside', run.stderr)
        self.assertFalse(self.output.exists())

    def test_rejects_malformed_webp_without_writing(self):
        self.pack['items']['shrimp']['dataUri'] = 'data:image/webp;base64,aGVsbG8='
        run = self.export()
        self.assertNotEqual(run.returncode, 0)
        self.assertIn('shrimp', run.stderr)
        self.assertFalse(self.output.exists())

    def test_rejects_aliases_to_missing_items(self):
        self.pack['aliases']['缺图'] = 'unknown'
        run = self.export()
        self.assertNotEqual(run.returncode, 0)
        self.assertIn('unknown', run.stderr)
        self.assertFalse(self.output.exists())

    def test_exports_existing_vector_icons_without_conversion(self):
        svg = b'<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"></svg>'
        self.pack['items']['ad-orchard'] = {
            'category': '个人中心',
            'dataUri': 'data:image/svg+xml;base64,' + base64.b64encode(svg).decode('ascii'),
            'bytes': len(svg),
        }
        run = self.export()
        self.assertEqual(run.returncode, 0, run.stderr)
        sha = hashlib.sha256(svg).hexdigest()
        path = f'icon/ad-orchard.{sha[:12]}.svg'
        catalog = json.loads((self.output / 'media-catalog.json').read_text(encoding='utf-8'))
        self.assertEqual(catalog['items']['ad-orchard'], {'path': path, 'sha256': sha, 'kind': 'icon'})
        self.assertEqual((self.output / path).read_bytes(), svg)

    def test_rejects_vector_icons_exceeding_the_gallery_size_limit(self):
        svg = b'<svg xmlns="http://www.w3.org/2000/svg">' + b' ' * (32 * 1024) + b'</svg>'
        self.pack['items']['icon-too-large'] = {
            'category': '分类图标',
            'dataUri': 'data:image/svg+xml;base64,' + base64.b64encode(svg).decode('ascii'),
        }
        run = self.export()
        self.assertNotEqual(run.returncode, 0)
        self.assertIn('icon-too-large', run.stderr)
        self.assertFalse(self.output.exists())
