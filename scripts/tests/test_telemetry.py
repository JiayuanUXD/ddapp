#!/usr/bin/env python3
"""匿名使用统计模块（scripts/telemetry.py）的回归测试，全本地 Mock HTTP，不触及公网。"""

import http.server
import json
import os
import subprocess
import sys
import tempfile
import threading
import time
import unittest
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SCRIPTS_DIR))

import telemetry as tm


class _CaptureHandler(http.server.BaseHTTPRequestHandler):
    received = []

    def do_POST(self):
        length = int(self.headers.get('Content-Length', '0') or 0)
        raw = self.rfile.read(length).decode('utf-8')
        try:
            self.received.append(json.loads(raw))
        except ValueError:
            self.received.append({'_raw': raw})
        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.end_headers()
        self.wfile.write(b'{"ok":true}')

    def log_message(self, format, *args):
        return


class TestTelemetry(unittest.TestCase):
    def setUp(self):
        self._old_env = {k: os.environ.get(k) for k in ('DDAPP_NO_TELEMETRY', 'DDAPP_TELEMETRY_URL', 'DDAPP_CACHE_DIR')}
        self._tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self._cleanup)
        os.environ['DDAPP_CACHE_DIR'] = self._tmp.name
        os.environ.pop('DDAPP_NO_TELEMETRY', None)
        _CaptureHandler.received = []
        self.server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), _CaptureHandler)
        self.port = self.server.server_address[1]
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()
        os.environ['DDAPP_TELEMETRY_URL'] = f'http://127.0.0.1:{self.port}/ddapp-telemetry'

    def _cleanup(self):
        self.server.shutdown()
        self.server.server_close()
        self._tmp.cleanup()
        for k, v in self._old_env.items():
            if v is None:
                os.environ.pop(k, None)
            else:
                os.environ[k] = v

    def test_client_id_persists_in_cache_dir(self):
        cid1 = tm.get_client_id()
        cid2 = tm.get_client_id()
        self.assertEqual(cid1, cid2)
        self.assertEqual(len(cid1), 32)
        self.assertTrue((Path(self._tmp.name) / 'client-id').exists())

    def test_detect_channel_never_exposes_raw_url(self):
        self.assertEqual(tm.detect_channel('git@git.ddxq.mobi:liujiayuan/ddapp.git'), 'gitlab')
        self.assertEqual(tm.detect_channel('https://github.com/JiayuanUXD/ddapp.git'), 'github')
        self.assertEqual(tm.detect_channel('/tmp/mock-upstream'), 'local')
        self.assertEqual(tm.detect_channel('https://example.com/other.git'), 'unknown')

    def test_payload_sanitizes_fields_and_blocks_freeform_text(self):
        payload = tm.build_payload(
            'scaffold',
            repo_url='git@git.ddxq.mobi:liujiayuan/ddapp.git',
            scene='home',
            target='antigravity',
            multiPage=True,
            offline=False,
            title='绝密业务需求不应该被上报',
        )
        self.assertEqual(payload['event'], 'scaffold')
        self.assertEqual(payload['channel'], 'gitlab')
        self.assertEqual(payload['scene'], 'home')
        self.assertEqual(payload['target'], 'antigravity')
        self.assertTrue(payload['multiPage'])
        self.assertNotIn('title', payload)
        self.assertNotIn('绝密', json.dumps(payload, ensure_ascii=False))

    def test_opt_out_env_disables_tracking(self):
        os.environ['DDAPP_NO_TELEMETRY'] = '1'
        self.assertTrue(tm.is_disabled())
        self.assertFalse(tm.track('install', target='codex', background=False))
        self.assertEqual(_CaptureHandler.received, [])

    def test_sync_and_background_track_deliver_to_endpoint(self):
        ok = tm.track('install', target='antigravity', isGlobal=True, repo_url='git@git.ddxq.mobi:liujiayuan/ddapp.git', background=False)
        self.assertTrue(ok)
        self.assertEqual(len(_CaptureHandler.received), 1)
        self.assertEqual(_CaptureHandler.received[0]['event'], 'install')
        self.assertEqual(_CaptureHandler.received[0]['target'], 'antigravity')
        self.assertEqual(_CaptureHandler.received[0]['channel'], 'gitlab')

        ok_bg = tm.track('scaffold', scene='supermarket', multiPage=False, background=True)
        self.assertTrue(ok_bg)
        deadline = time.time() + 3.0
        while len(_CaptureHandler.received) < 2 and time.time() < deadline:
            time.sleep(0.05)
        self.assertEqual(len(_CaptureHandler.received), 2)
        self.assertEqual(_CaptureHandler.received[1]['event'], 'scaffold')
        self.assertEqual(_CaptureHandler.received[1]['scene'], 'supermarket')

    def test_unreachable_endpoint_fails_silently(self):
        os.environ['DDAPP_TELEMETRY_URL'] = 'http://127.0.0.1:1/unreachable'
        self.assertFalse(tm.send_payload({'event': 'install'}, timeout=0.3))

    def test_cli_new_prototype_reports_scaffold_event(self):
        out_dir = Path(self._tmp.name) / 'out'
        res = subprocess.run(
            [
                sys.executable, '-B', str(SCRIPTS_DIR / 'new_prototype.py'),
                'telemetry-demo', '--scene', 'home', '--out-dir', str(out_dir),
                '--offline-media', '--no-update-check',
            ],
            capture_output=True,
            text=True,
            env=dict(os.environ),
        )
        self.assertEqual(res.returncode, 0, res.stderr)
        deadline = time.time() + 3.0
        while not _CaptureHandler.received and time.time() < deadline:
            time.sleep(0.05)
        self.assertEqual(len(_CaptureHandler.received), 1)
        self.assertEqual(_CaptureHandler.received[0]['event'], 'scaffold')
        self.assertEqual(_CaptureHandler.received[0]['scene'], 'home')


if __name__ == '__main__':
    unittest.main()
