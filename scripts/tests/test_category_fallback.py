"""Exercise the shell's media lookup without browser or network dependencies."""

import json
import re
import shutil
import subprocess
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import unquote


ASSETS = Path(__file__).resolve().parents[2] / 'assets'


@unittest.skipUnless(shutil.which('node'), 'Node.js is required for shell media tests')
class TestCategoryFallback(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        shell = (ASSETS / 'prototype-shell.html').read_text(encoding='utf-8')
        helper_script = next(script for script in shell.split('<script>') if 'window.DDMC = (function' in script)
        cls.helper_script = helper_script.split('</script>', 1)[0]
        cls.keys = sorted({
            key
            for scene in ('home', 'category')
            for key in re.findall(r"DDMC\.media\('(cat-[^']+)'\)", (ASSETS / 'scenes' / f'{scene}.js').read_text())
        })

    def run_javascript(self, program):
        result = subprocess.run(
            ['node', '-'],
            input='const window = { addEventListener() {} };\n' + self.helper_script +
                  '\nconst { DDMC } = window;\n' + program,
            text=True,
            capture_output=True,
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        return json.loads(result.stdout)

    def test_home_and_category_thumbnails_have_distinct_offline_art(self):
        images = self.run_javascript(f'console.log(JSON.stringify({json.dumps(self.keys)}.map(key => DDMC.media(key))));')
        self.assertGreater(len(images), 1)
        self.assertEqual(len(set(images)), len(images))
        for key, image in zip(self.keys, images):
            with self.subTest(key=key):
                self.assertTrue(image.startswith('data:image/svg+xml;'))
                svg = ET.fromstring(unquote(image.split(',', 1)[1]))
                _, _, width, height = svg.attrib['viewBox'].split()
                self.assertEqual(width, height)
                for element in svg.iter():
                    self.assertIn(element.tag.rsplit('}', 1)[-1], {'svg', 'g', 'path', 'rect', 'circle', 'ellipse'})

    def test_unknown_category_uses_neutral_offline_art(self):
        image = self.run_javascript("console.log(JSON.stringify(DDMC.media('cat-new')));")
        svg = ET.fromstring(unquote(image.split(',', 1)[1]))
        self.assertIsNone(svg.find('.//{http://www.w3.org/2000/svg}text'))

    def test_catalog_category_aliases_use_the_same_offline_art(self):
        catalog = json.loads((ASSETS / 'media-catalog.json').read_text(encoding='utf-8'))
        aliases = [(alias, key) for alias, key in catalog['aliases'].items() if key.startswith('cat-')]
        matches = self.run_javascript(f'''
            console.log(JSON.stringify({json.dumps(aliases)}.map(([alias, key]) =>
                DDMC.media(alias) === DDMC.media(key)
            )));
        ''')
        self.assertTrue(aliases)
        self.assertEqual(matches, [True] * len(aliases))

    def test_category_alias_uses_embedded_art_when_available(self):
        results = self.run_javascript('''
            window.DDMC_MEDIA = {
                'cat-dairy': 'data:image/webp;base64,AAAA',
                '乳品烘焙图标': 'data:image/webp;base64,BBBB'
            };
            const directAlias = DDMC.media('乳品烘焙图标');
            const directKey = DDMC.media('cat-dairy');
            delete window.DDMC_MEDIA['乳品烘焙图标'];
            const resolvedKey = DDMC.media('乳品烘焙图标');
            console.log(JSON.stringify([directAlias, directKey, resolvedKey]));
        ''')
        self.assertEqual(results, [
            'data:image/webp;base64,BBBB', 'data:image/webp;base64,AAAA', 'data:image/webp;base64,AAAA'
        ])

    def test_injected_webp_takes_precedence(self):
        preferred = self.run_javascript("""
            window.DDMC_MEDIA = { 'cat-dairy': 'data:image/webp;base64,AAAA' };
            console.log(JSON.stringify(DDMC.media('cat-dairy')));
        """)
        self.assertEqual(preferred, 'data:image/webp;base64,AAAA')

    def test_non_category_media_keeps_product_fallback_options(self):
        matches = self.run_javascript("""
            const opts = { glyph: 'A', tone: 'amber', badge: 'test' };
            console.log(JSON.stringify(DDMC.media('未收录商品图标', opts) === DDMC.productImage(opts)));
        """)
        self.assertTrue(matches)
