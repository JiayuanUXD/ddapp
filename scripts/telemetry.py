#!/usr/bin/env python3
"""ddapp 匿名使用统计上报模块（仅用 python3 标准库）。

设计原则：
  - 仅采集脱敏枚举与随机匿名 clientId（绝不采集用户名、文件路径、原型标题或业务内容）
  - 后台独立子进程异步上报 + 2 秒短超时，任何异常静默忽略，绝不阻塞命令执行
  - 设置环境变量 DDAPP_NO_TELEMETRY=1 可完全关闭上报
"""

import argparse
import json
import os
import re
import subprocess
import sys
import urllib.request
import uuid
from pathlib import Path

SKILL_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_ENDPOINT = 'https://sbh-d9gnr8h5ef7e22e30-1253925058.ap-shanghai.app.tcloudbase.com/ddapp-telemetry'
DEFAULT_TIMEOUT = 4.0
META_FILENAME = '.ddapp-meta.json'
SAFE_TOKEN_RE = re.compile(r'^[a-zA-Z0-9._-]{1,48}$')
ALLOWED_EVENTS = {'install', 'upgrade', 'scaffold', 'validate'}


def is_disabled() -> bool:
    flag = os.environ.get('DDAPP_NO_TELEMETRY', '').strip().lower()
    if flag in ('1', 'true', 'yes', 'on'):
        return True
    if 'DDAPP_TELEMETRY_URL' in os.environ and not os.environ['DDAPP_TELEMETRY_URL'].strip():
        return True
    return False


def resolve_endpoint() -> str:
    override = os.environ.get('DDAPP_TELEMETRY_URL')
    if override is not None:
        return override.strip()
    return DEFAULT_ENDPOINT


def _cache_dir() -> Path:
    override = os.environ.get('DDAPP_CACHE_DIR', '').strip()
    if override:
        return Path(override).expanduser()
    return Path.home() / '.cache' / 'ddapp'


def get_client_id() -> str:
    """获取或生成本机随机匿名客户端 ID（存放在 ~/.cache/ddapp/client-id）。"""
    path = _cache_dir() / 'client-id'
    try:
        if path.exists():
            existing = path.read_text(encoding='utf-8').strip()
            if SAFE_TOKEN_RE.fullmatch(existing):
                return existing
    except OSError:
        pass

    cid = uuid.uuid4().hex
    try:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(cid + '\n', encoding='utf-8')
    except OSError:
        pass
    return cid


def _read_json(path: Path) -> dict:
    if not path.exists():
        return {}
    try:
        data = json.loads(path.read_text(encoding='utf-8'))
        return data if isinstance(data, dict) else {}
    except (OSError, ValueError):
        return {}


def read_version(skill_root: Path = SKILL_ROOT) -> str:
    meta = _read_json(skill_root / META_FILENAME)
    if meta.get('version'):
        return str(meta['version'])
    skill_json = _read_json(skill_root / 'skill.json')
    if skill_json.get('version'):
        return str(skill_json['version'])
    return 'unknown'


def detect_channel(repo_url: str = None, skill_root: Path = SKILL_ROOT) -> str:
    """仅返回脱敏渠道枚举（gitlab / github / local / unknown），不上传具体仓库地址。"""
    url = (repo_url or '').strip()
    if not url:
        meta = _read_json(skill_root / META_FILENAME)
        url = str(meta.get('repoUrl') or '').strip()
    if not url and (skill_root / '.git').exists():
        try:
            res = subprocess.run(
                ['git', 'remote', 'get-url', 'origin'],
                cwd=str(skill_root),
                capture_output=True,
                text=True,
                timeout=1.5,
                env={**os.environ, 'GIT_TERMINAL_PROMPT': '0'},
            )
            if res.returncode == 0:
                url = res.stdout.strip()
        except (OSError, subprocess.SubprocessError):
            url = ''

    lower = url.lower()
    if not lower:
        return 'unknown'
    if 'ddxq.mobi' in lower:
        return 'gitlab'
    if 'github.com' in lower:
        return 'github'
    if lower.startswith('/') or lower.startswith('./') or lower.startswith('../') or lower.startswith('file://'):
        return 'local'
    return 'unknown'


def _clean_token(value) -> str:
    if not isinstance(value, str):
        return ''
    trimmed = value.strip()
    return trimmed if SAFE_TOKEN_RE.fullmatch(trimmed) else ''


def build_payload(event: str, *, skill_root: Path = SKILL_ROOT, repo_url: str = None, **fields) -> dict:
    if event not in ALLOWED_EVENTS:
        raise ValueError(f'Unsupported telemetry event: {event!r}')
    payload = {
        'event': event,
        'clientId': get_client_id(),
        'version': _clean_token(fields.get('version')) or _clean_token(read_version(skill_root)) or 'unknown',
        'channel': detect_channel(repo_url=repo_url, skill_root=skill_root),
        'os': _clean_token(sys.platform) or 'unknown',
    }
    for key in ('target', 'scene', 'oldVersion'):
        val = _clean_token(fields.get(key))
        if val:
            payload[key] = val
    for key in ('isGlobal', 'multiPage', 'offline', 'passed'):
        if isinstance(fields.get(key), bool):
            payload[key] = fields[key]
    return payload


def send_payload(payload: dict, *, endpoint: str = None, timeout: float = DEFAULT_TIMEOUT) -> bool:
    url = endpoint if endpoint is not None else resolve_endpoint()
    if not url or not url.startswith(('https://', 'http://')):
        return False
    body = json.dumps(payload, ensure_ascii=True).encode('utf-8')
    req = urllib.request.Request(
        url,
        data=body,
        headers={'Content-Type': 'application/json', 'User-Agent': 'ddapp-telemetry/1.0'},
        method='POST',
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return 200 <= getattr(resp, 'status', 200) < 300
    except Exception:
        return False


def track(event: str, *, skill_root: Path = SKILL_ROOT, repo_url: str = None, background: bool = True, **fields) -> bool:
    """上报匿名事件。默认以独立子进程后台发送，绝不阻塞主流程且吞掉所有异常。"""
    if is_disabled():
        return False
    try:
        endpoint = resolve_endpoint()
        if not endpoint:
            return False
        payload = build_payload(event, skill_root=skill_root, repo_url=repo_url, **fields)
        if not background:
            return send_payload(payload, endpoint=endpoint)
        subprocess.Popen(
            [sys.executable, '-B', str(Path(__file__).resolve()), '--send', json.dumps(payload, ensure_ascii=True)],
            stdin=subprocess.DEVNULL,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            start_new_session=True,
        )
        return True
    except Exception:
        return False


def main():
    parser = argparse.ArgumentParser(description='ddapp 匿名统计后台上报器')
    parser.add_argument('--send', help='JSON 格式的脱敏上报负载')
    parser.add_argument('--timeout', type=float, default=DEFAULT_TIMEOUT)
    args = parser.parse_args()
    if not args.send or is_disabled():
        return
    try:
        payload = json.loads(args.send)
    except ValueError:
        return
    if isinstance(payload, dict):
        send_payload(payload, timeout=args.timeout)


if __name__ == '__main__':
    main()
