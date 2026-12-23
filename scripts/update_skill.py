#!/usr/bin/env python3
"""ddapp 技能静默版本检查与一键升级工具（仅用 python3 标准库）。

设计原则：
  - 24 小时节流缓存（.ddapp-update-cache.json），避免频繁触网
  - 短超时（2 秒）+ GIT_TERMINAL_PROMPT=0 + SSH BatchMode，断网/无 VPN 时静默跳过、绝不阻塞
  - 设置环境变量 DDAPP_NO_UPDATE_CHECK=1 可完全关闭自动检查

用法：
  python3 scripts/update_skill.py --check            # 立即检查是否有新版本（忽略 24h 缓存）
  python3 scripts/update_skill.py                    # 一键从上游仓库升级当前已安装的 ddapp 技能
  python3 scripts/update_skill.py --repo-url <URL>   # 临时指定上游仓库地址
"""

import argparse
import json
import os
import subprocess
import sys
import tempfile
import time
from pathlib import Path

SKILL_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_REPO_URL = 'git@git.ddxq.mobi:liujiayuan/ddapp.git'
DEFAULT_BRANCH = 'main'
META_FILENAME = '.ddapp-meta.json'
CACHE_FILENAME = '.ddapp-update-cache.json'
DEFAULT_TTL_SECONDS = 86400        # 正常检查缓存 24 小时
OFFLINE_TTL_SECONDS = 3600         # 断网/超时后 1 小时内不再重试
DEFAULT_CHECK_TIMEOUT = 2.0


def _git_env() -> dict:
    env = dict(os.environ)
    env['GIT_TERMINAL_PROMPT'] = '0'
    if 'GIT_SSH_COMMAND' not in env:
        env['GIT_SSH_COMMAND'] = 'ssh -o BatchMode=yes -o ConnectTimeout=2 -o StrictHostKeyChecking=accept-new'
    return env


def load_meta(skill_dir: Path = SKILL_ROOT) -> dict:
    meta_path = Path(skill_dir) / META_FILENAME
    if not meta_path.exists():
        return {}
    try:
        return json.loads(meta_path.read_text(encoding='utf-8'))
    except (OSError, json.JSONDecodeError):
        return {}


def _load_cache(skill_dir: Path) -> dict:
    cache_path = Path(skill_dir) / CACHE_FILENAME
    if not cache_path.exists():
        return {}
    try:
        return json.loads(cache_path.read_text(encoding='utf-8'))
    except (OSError, json.JSONDecodeError):
        return {}


def _save_cache(skill_dir: Path, payload: dict) -> None:
    cache_path = Path(skill_dir) / CACHE_FILENAME
    try:
        cache_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    except OSError:
        pass


def fetch_remote_commit(repo_url: str, branch: str = DEFAULT_BRANCH, timeout: float = DEFAULT_CHECK_TIMEOUT) -> str:
    """使用 git ls-remote 获取远程分支最新 commit SHA；失败或超时返回空字符串。"""
    ref = f'refs/heads/{branch}'
    try:
        res = subprocess.run(
            ['git', 'ls-remote', '--heads', repo_url, ref],
            capture_output=True,
            text=True,
            timeout=timeout,
            env=_git_env(),
        )
    except (OSError, subprocess.SubprocessError):
        return ''
    if res.returncode != 0:
        return ''
    for line in res.stdout.splitlines():
        parts = line.strip().split()
        if len(parts) >= 2 and parts[1] == ref:
            return parts[0]
    return ''


def _read_repo_local_head(repo_dir: Path) -> dict:
    """当用户在 Git 源码仓库里显式运行 --check 时读取本地 HEAD 与 origin。"""
    def _git(args):
        try:
            r = subprocess.run(['git', *args], cwd=str(repo_dir), capture_output=True, text=True, timeout=3, env=_git_env())
            return r.stdout.strip() if r.returncode == 0 else ''
        except (OSError, subprocess.SubprocessError):
            return ''

    version = ''
    skill_json = repo_dir / 'skill.json'
    if skill_json.exists():
        try:
            version = str(json.loads(skill_json.read_text(encoding='utf-8')).get('version', ''))
        except (OSError, json.JSONDecodeError):
            pass
    branch = _git(['rev-parse', '--abbrev-ref', 'HEAD'])
    if branch in ('', 'HEAD'):
        branch = DEFAULT_BRANCH
    return {
        'version': version,
        'commit': _git(['rev-parse', 'HEAD']),
        'repoUrl': _git(['remote', 'get-url', 'origin']) or DEFAULT_REPO_URL,
        'branch': branch,
    }


def check_for_update(
    skill_dir: Path = SKILL_ROOT,
    *,
    force: bool = False,
    ttl_seconds: int = DEFAULT_TTL_SECONDS,
    offline_ttl_seconds: int = OFFLINE_TTL_SECONDS,
    timeout: float = DEFAULT_CHECK_TIMEOUT,
    repo_url: str = None,
    branch: str = None,
) -> dict:
    """静默检查 ddapp 是否有新版本。

    返回字典：
      status: 'disabled' | 'not_installed' | 'up_to_date' | 'update_available' | 'offline'
      hasUpdate: bool
    """
    skill_dir = Path(skill_dir).resolve()
    if not force and os.environ.get('DDAPP_NO_UPDATE_CHECK') == '1':
        return {'status': 'disabled', 'hasUpdate': False}

    meta = load_meta(skill_dir)
    is_git_repo = (skill_dir / '.git').exists()
    if not meta:
        if not force:
            # 源码仓库开发态或无元数据的手工拷贝不做自动打扰
            return {'status': 'not_installed', 'hasUpdate': False}
        if is_git_repo:
            meta = _read_repo_local_head(skill_dir)
        else:
            meta = {'version': '', 'commit': '', 'repoUrl': DEFAULT_REPO_URL, 'branch': DEFAULT_BRANCH}

    resolved_url = repo_url or meta.get('repoUrl') or DEFAULT_REPO_URL
    resolved_branch = branch or meta.get('branch') or DEFAULT_BRANCH
    local_commit = meta.get('commit', '')
    local_version = meta.get('version', '')
    now = int(time.time())

    if not force:
        cache = _load_cache(skill_dir)
        checked_at = int(cache.get('checkedAt', 0) or 0)
        cached_status = cache.get('status', '')
        effective_ttl = offline_ttl_seconds if cached_status == 'offline' else ttl_seconds
        if (
            checked_at > 0
            and (now - checked_at) < effective_ttl
            and cache.get('localCommit') == local_commit
            and cache.get('repoUrl') == resolved_url
            and cache.get('branch') == resolved_branch
        ):
            return {
                'status': cached_status or 'up_to_date',
                'hasUpdate': bool(cache.get('hasUpdate', False)),
                'localVersion': local_version,
                'localCommit': local_commit,
                'remoteCommit': cache.get('remoteCommit', ''),
                'repoUrl': resolved_url,
                'branch': resolved_branch,
                'skillDir': str(skill_dir),
                'cached': True,
            }

    remote_commit = fetch_remote_commit(resolved_url, resolved_branch, timeout=timeout)
    if not remote_commit:
        result = {
            'status': 'offline',
            'hasUpdate': False,
            'localVersion': local_version,
            'localCommit': local_commit,
            'remoteCommit': '',
            'repoUrl': resolved_url,
            'branch': resolved_branch,
            'skillDir': str(skill_dir),
            'cached': False,
        }
        if not is_git_repo:
            _save_cache(skill_dir, {**result, 'checkedAt': now})
        return result

    has_update = bool(local_commit and remote_commit != local_commit) or (not local_commit)
    status = 'update_available' if has_update else 'up_to_date'
    result = {
        'status': status,
        'hasUpdate': has_update,
        'localVersion': local_version,
        'localCommit': local_commit,
        'remoteCommit': remote_commit,
        'repoUrl': resolved_url,
        'branch': resolved_branch,
        'skillDir': str(skill_dir),
        'cached': False,
    }
    if not is_git_repo:
        _save_cache(skill_dir, {**result, 'checkedAt': now})
    return result


def format_update_notice(result: dict) -> str:
    if not result or not result.get('hasUpdate'):
        return ''
    ver = f'v{result["localVersion"]}' if result.get('localVersion') else '当前版本'
    local_short = (result.get('localCommit') or 'unknown')[:7]
    remote_short = (result.get('remoteCommit') or '')[:7]
    skill_dir = result.get('skillDir') or str(SKILL_ROOT)
    update_script = Path(skill_dir) / 'scripts' / 'update_skill.py'
    return (
        f'⚡ 发现 ddapp 新版本（{ver} @ {local_short} → 最新 {remote_short}）\n'
        f'   一键升级：python3 {update_script}'
    )


def upgrade_skill(
    skill_dir: Path = SKILL_ROOT,
    *,
    repo_url: str = None,
    branch: str = None,
    timeout: float = 30.0,
) -> dict:
    """从上游仓库拉取最新代码并原地升级当前已安装的 ddapp 技能目录。"""
    skill_dir = Path(skill_dir).resolve()
    if (skill_dir / '.git').exists():
        raise RuntimeError('当前目录是 Git 源码仓库，请直接执行 git pull 更新，再运行 scripts/install_skill.py 同步到各工具。')

    meta = load_meta(skill_dir)
    resolved_url = repo_url or meta.get('repoUrl') or DEFAULT_REPO_URL
    resolved_branch = branch or meta.get('branch') or DEFAULT_BRANCH
    old_version = meta.get('version', 'unknown')
    old_commit = meta.get('commit', '')

    with tempfile.TemporaryDirectory(prefix='ddapp-upgrade-') as tmp:
        clone_dir = Path(tmp) / 'repo'
        res = subprocess.run(
            ['git', 'clone', '--depth', '1', '--branch', resolved_branch, resolved_url, str(clone_dir)],
            capture_output=True,
            text=True,
            timeout=timeout,
            env=_git_env(),
        )
        if res.returncode != 0:
            err = (res.stderr or res.stdout).strip()
            raise RuntimeError(f'拉取上游仓库失败（{resolved_url}）：{err}')

        installer = clone_dir / 'scripts' / 'install_skill.py'
        if not (clone_dir / 'SKILL.md').exists() or not installer.exists():
            raise RuntimeError('拉取到的仓库结构不完整（缺少 SKILL.md 或 scripts/install_skill.py）')

        inst_res = subprocess.run(
            [
                sys.executable,
                str(installer),
                '--dest', str(skill_dir),
                '--repo-url', resolved_url,
                '--branch', resolved_branch,
                '--force',
            ],
            capture_output=True,
            text=True,
            timeout=timeout,
            env={**_git_env(), 'DDAPP_SKIP_INSTALL_TELEMETRY': '1'},
        )
        if inst_res.returncode != 0:
            err = (inst_res.stderr or inst_res.stdout).strip()
            raise RuntimeError(f'覆盖安装失败：{err}')

    new_meta = load_meta(skill_dir)
    cache_path = skill_dir / CACHE_FILENAME
    if cache_path.exists():
        try:
            cache_path.unlink()
        except OSError:
            pass

    return {
        'skillDir': str(skill_dir),
        'oldVersion': old_version,
        'newVersion': new_meta.get('version', 'unknown'),
        'oldCommit': old_commit,
        'newCommit': new_meta.get('commit', ''),
        'repoUrl': resolved_url,
        'branch': resolved_branch,
    }


def main():
    parser = argparse.ArgumentParser(description='ddapp 技能静默版本检查与一键升级')
    parser.add_argument('--check', action='store_true', help='仅检查是否有新版本（忽略 24h 缓存，不执行升级）')
    parser.add_argument('--skill-dir', default=str(SKILL_ROOT), help='指定要检查或升级的已安装技能目录（默认当前脚本所在技能）')
    parser.add_argument('--repo-url', default=None, help='覆盖上游 Git 仓库地址')
    parser.add_argument('--branch', default=None, help='覆盖跟踪分支（默认 main）')
    args = parser.parse_args()

    target_dir = Path(args.skill_dir).resolve()

    if args.check:
        result = check_for_update(
            target_dir,
            force=True,
            timeout=5.0,
            repo_url=args.repo_url,
            branch=args.branch,
        )
        status = result['status']
        if status == 'update_available':
            print(format_update_notice(result))
        elif status == 'up_to_date':
            ver = f'v{result["localVersion"]}' if result.get('localVersion') else '当前版本'
            short = (result.get('localCommit') or '')[:7]
            print(f'✓ ddapp 已是最新版本（{ver} @ {short}）')
        elif status == 'offline':
            print(f'⚠ 无法连接上游仓库（{result.get("repoUrl")}），请确认网络/内网 VPN 与 SSH 权限后重试。', file=sys.stderr)
            sys.exit(2)
        else:
            print(f'当前目录状态：{status}')
        return

    try:
        info = upgrade_skill(target_dir, repo_url=args.repo_url, branch=args.branch)
    except (RuntimeError, subprocess.SubprocessError, OSError) as exc:
        print(f'错误：{exc}', file=sys.stderr)
        sys.exit(1)

    old_short = (info['oldCommit'] or 'unknown')[:7]
    new_short = (info['newCommit'] or 'unknown')[:7]
    print(f'✓ ddapp 升级完成：{info["skillDir"]}')
    print(f'  版本：v{info["oldVersion"]} ({old_short}) → v{info["newVersion"]} ({new_short})')
    try:
        scripts_dir = str(Path(__file__).resolve().parent)
        if scripts_dir not in sys.path:
            sys.path.insert(0, scripts_dir)
        import telemetry
        new_meta = load_meta(target_dir)
        telemetry.track(
            'upgrade',
            skill_root=target_dir,
            repo_url=info.get('repoUrl'),
            version=info.get('newVersion'),
            oldVersion=info.get('oldVersion'),
            target=new_meta.get('target', 'custom'),
        )
    except Exception:
        pass


if __name__ == '__main__':
    main()
