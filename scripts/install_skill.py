#!/usr/bin/env python3
"""ddapp 叮咚移动端高保真原型技能跨平台一键安装脚本（仅用 python3 标准库）。

支持将技能安装到 19 种常见 AI 编程/设计工具（项目级或全局级）：
  - 自动创建规范目录名 `ddapp`
  - 仅复制运行必需文件（排除原始大尺寸 `assets/商品图素材/` 与 `__pycache__`，保持轻量）
  - 自动将目标 `SKILL.md` 中的 `<本技能目录>` 替换为实际安装路径
  - 自动写入 `.ddapp-meta.json` 记录版本、Commit 与上游仓库，供后续静默检查更新与一键升级

用法：
  python3 scripts/install_skill.py --list-targets
  python3 scripts/install_skill.py --target codex,workbuddy,trae --global --force
  python3 scripts/install_skill.py --target claude --project-dir /path/to/your-project
  python3 scripts/install_skill.py --target all --global --force
"""

import argparse
import json
import os
import shutil
import subprocess
import sys
import tempfile
from datetime import datetime, timezone
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
SKILL_NAME = 'ddapp'
DEFAULT_REPO_URL = 'git@git.ddxq.mobi:liujiayuan/ddapp.git'
DEFAULT_BRANCH = 'main'
META_FILENAME = '.ddapp-meta.json'
UPDATE_CACHE_FILENAME = '.ddapp-update-cache.json'

# platform -> (显示名称, 项目级相对目录, 全局级相对用户主目录)
TARGETS = {
    'claude':      ('Claude Code',          '.claude/skills',      '.claude/skills'),
    'cursor':      ('Cursor',               '.cursor/skills',      '.cursor/skills'),
    'codex':       ('OpenAI Codex',         '.codex/skills',       '.codex/skills'),
    'qoder':       ('Qoder',                '.qoder/skills',       '.qoder-cn/skills'),
    'trae':        ('Trae',                 '.trae/skills',        '.trae/skills'),
    'workbuddy':   ('WorkBuddy',            '.workbuddy/skills',   '.workbuddy/skills'),
    'codebuddy':   ('CodeBuddy',            '.codebuddy/skills',   '.codebuddy/skills'),
    'windsurf':    ('Windsurf',             '.windsurf/skills',    '.windsurf/skills'),
    'antigravity': ('Antigravity',          '.gemini/skills',      '.gemini/config/skills'),
    'gemini':      ('Gemini CLI',           '.gemini/skills',      '.gemini/skills'),
    'agents':      ('Universal (.agents)',  '.agents/skills',      '.agents/skills'),
    'opencode':    ('OpenCode',             '.opencode/skills',    '.opencode/skills'),
    'copilot':     ('GitHub Copilot',       '.github/skills',      '.copilot/skills'),
    'kiro':        ('Kiro',                 '.kiro/steering',      '.kiro/steering'),
    'roocode':     ('Roo Code',             '.roo/skills',         '.roo/skills'),
    'kilocode':    ('KiloCode',             '.kilocode/skills',    '.kilocode/skills'),
    'continue':    ('Continue',             '.continue/skills',    '.continue/skills'),
    'augment':     ('Augment',              '.augment/skills',     '.augment/skills'),
    'warp':        ('Warp',                 '.warp/skills',        '.warp/skills'),
}

COPY_FILES = ['SKILL.md', 'skill.json', 'demo-fresh-fruit-prototype.html']
COPY_DIRS = ['references', 'scripts']
ASSET_ITEMS = ['prototype-shell.html', 'tokens-extra.json', 'directions-starter.js', 'scenes']
GALLERY_ASSET_ITEMS = ['media-catalog.json', 'media-fallback.json']


class UnsafeDestinationError(RuntimeError):
    """目标目录不是 ddapp 自己的安装目录，覆盖会删掉别的内容。"""


def _is_ddapp_install(path: Path) -> bool:
    try:
        if json.loads((path / META_FILENAME).read_text(encoding='utf-8')).get('name') == SKILL_NAME:
            return True
    except (OSError, ValueError, AttributeError):
        pass
    # 早期版本或手工复制的目录没有元数据，改看 SKILL.md 的 frontmatter
    try:
        lines = (path / 'SKILL.md').read_text(encoding='utf-8').splitlines()[:10]
    except (OSError, ValueError):
        return False
    return f'name: {SKILL_NAME}' in lines


def _ensure_replaceable(dest: Path, source_root: Path) -> None:
    """覆盖安装会整体替换目标目录，因此只放行空目录和 ddapp 自己的安装目录。"""
    source_root = Path(source_root).resolve()
    if dest == source_root or dest in source_root.parents:
        raise UnsafeDestinationError(f'目标包含正在使用的 ddapp 源码，拒绝覆盖：{dest}')
    if (dest / '.git').exists():
        raise UnsafeDestinationError(f'目标是 Git 仓库，拒绝覆盖：{dest}')
    if not dest.is_dir():
        raise UnsafeDestinationError(f'目标不是目录，拒绝覆盖：{dest}')
    if any(dest.iterdir()) and not _is_ddapp_install(dest):
        raise UnsafeDestinationError(
            f'目标不是 ddapp 安装目录，拒绝覆盖：{dest}（如需装到该目录下，请改用 --dest "{dest / SKILL_NAME}"）'
        )


def _ignore_junk(_dir, names):
    return [
        n for n in names
        if n in ('__pycache__', '.DS_Store', META_FILENAME, UPDATE_CACHE_FILENAME)
        or n.endswith('.pyc')
    ]


def _run_git(args, cwd: Path) -> str:
    env = {**os.environ, 'GIT_TERMINAL_PROMPT': '0'}
    try:
        res = subprocess.run(
            ['git', *args],
            cwd=str(cwd),
            capture_output=True,
            text=True,
            timeout=3,
            env=env,
        )
        if res.returncode == 0:
            return res.stdout.strip()
    except (OSError, subprocess.SubprocessError):
        pass
    return ''


def read_skill_version(source_root: Path = REPO_ROOT) -> str:
    skill_json = source_root / 'skill.json'
    if skill_json.exists():
        try:
            data = json.loads(skill_json.read_text(encoding='utf-8'))
            if data.get('version'):
                return str(data['version'])
        except (OSError, json.JSONDecodeError):
            pass
    return '0.0.0'


def detect_source_git_info(source_root: Path = REPO_ROOT, repo_url: str = None, branch: str = None) -> dict:
    commit = _run_git(['rev-parse', 'HEAD'], source_root)
    detected_url = _run_git(['remote', 'get-url', 'origin'], source_root)
    detected_branch = _run_git(['rev-parse', '--abbrev-ref', 'HEAD'], source_root)
    if detected_branch in ('', 'HEAD'):
        detected_branch = DEFAULT_BRANCH
    return {
        'commit': commit,
        'repoUrl': repo_url or detected_url or DEFAULT_REPO_URL,
        'branch': branch or detected_branch or DEFAULT_BRANCH,
    }


def install_to(
    dest_skill_dir: Path,
    force: bool = False,
    *,
    source_root: Path = REPO_ROOT,
    target: str = None,
    is_global: bool = None,
    repo_url: str = None,
    branch: str = None,
) -> Path:
    dest_skill_dir = Path(dest_skill_dir).resolve()
    prev_meta = {}
    prev_meta_path = dest_skill_dir / META_FILENAME
    if prev_meta_path.exists():
        try:
            prev_meta = json.loads(prev_meta_path.read_text(encoding='utf-8'))
        except (OSError, json.JSONDecodeError):
            prev_meta = {}

    if dest_skill_dir.exists():
        _ensure_replaceable(dest_skill_dir, source_root)
        if not force:
            raise FileExistsError(f'目标已存在：{dest_skill_dir}（如需覆盖请加 --force）')

    # 先在同级临时目录装好新版本，再把旧版本挪作备份、换入新版本；任何一步失败都还原旧版本
    dest_skill_dir.parent.mkdir(parents=True, exist_ok=True)
    staging = Path(tempfile.mkdtemp(prefix='.ddapp-install-', dir=dest_skill_dir.parent))
    staged, backup = staging / 'new', staging / 'previous'
    try:
        staged.mkdir()
        _write_bundle(
            staged,
            dest_skill_dir,
            source_root=source_root,
            prev_meta=prev_meta,
            target=target,
            is_global=is_global,
            repo_url=repo_url,
            branch=branch,
        )
        if dest_skill_dir.exists():
            os.replace(dest_skill_dir, backup)
        os.replace(staged, dest_skill_dir)
    finally:
        if backup.exists() and not dest_skill_dir.exists():
            os.replace(backup, dest_skill_dir)  # 若还原也失败会在此抛出，备份仍留在 staging 里
        shutil.rmtree(staging)

    return dest_skill_dir


def _write_bundle(
    out_dir: Path,
    dest_skill_dir: Path,
    *,
    source_root: Path,
    prev_meta: dict,
    target: str,
    is_global: bool,
    repo_url: str,
    branch: str,
) -> None:
    """把运行必需文件写入 out_dir；SKILL.md 里的路径按最终安装位置 dest_skill_dir 固化。"""
    for fname in COPY_FILES:
        src = source_root / fname
        if src.exists():
            shutil.copy2(src, out_dir / fname)

    for dname in COPY_DIRS:
        src = source_root / dname
        if src.exists():
            shutil.copytree(src, out_dir / dname, ignore=_ignore_junk)

    dest_assets = out_dir / 'assets'
    dest_assets.mkdir(parents=True, exist_ok=True)
    source_assets = source_root / 'assets'
    media_items = GALLERY_ASSET_ITEMS if all((source_assets / item).is_file() for item in GALLERY_ASSET_ITEMS) else [
        'fresh-media-pack.json'
    ]
    for item in ASSET_ITEMS + media_items:
        src = source_assets / item
        if not src.exists():
            continue
        if src.is_dir():
            shutil.copytree(src, dest_assets / item, ignore=_ignore_junk)
        else:
            shutil.copy2(src, dest_assets / item)

    skill_md = out_dir / 'SKILL.md'
    if skill_md.exists():
        text = skill_md.read_text(encoding='utf-8')
        skill_md.write_text(text.replace('<本技能目录>', str(dest_skill_dir)), encoding='utf-8')

    git_info = detect_source_git_info(
        source_root,
        repo_url=repo_url or prev_meta.get('repoUrl'),
        branch=branch or prev_meta.get('branch'),
    )
    meta = {
        'name': SKILL_NAME,
        'version': read_skill_version(source_root),
        'commit': git_info['commit'],
        'repoUrl': git_info['repoUrl'],
        'branch': git_info['branch'],
        'target': target if target is not None else prev_meta.get('target', 'custom'),
        'isGlobal': is_global if is_global is not None else prev_meta.get('isGlobal', False),
        'installedAt': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
    }
    (out_dir / META_FILENAME).write_text(
        json.dumps(meta, ensure_ascii=False, indent=2) + '\n',
        encoding='utf-8',
    )


def resolve_target_dir(target: str, is_global: bool, project_dir: Path) -> Path:
    _display, local_rel, global_rel = TARGETS[target]
    base = Path.home() if is_global else project_dir
    rel = global_rel if is_global else local_rel
    return (base / rel / SKILL_NAME).resolve()


def parse_targets(raw: str):
    tokens = [t.strip().lower() for t in raw.split(',') if t.strip()]
    if 'all' in tokens:
        return list(TARGETS.keys())
    unknown = [t for t in tokens if t not in TARGETS]
    if unknown:
        avail = ', '.join(TARGETS.keys())
        raise ValueError(f'不支持的平台：{", ".join(unknown)}（可用：{avail}, all）')
    return list(dict.fromkeys(tokens))


def print_targets():
    print(f'支持一键安装的 AI 工具平台（共 {len(TARGETS)} 个）：\n')
    for key, (display, local_rel, global_rel) in TARGETS.items():
        print(f'  • {key:12s} {display:20s}  项目级: {local_rel}/{SKILL_NAME}   全局: ~/{global_rel}/{SKILL_NAME}')


def _track_install(target: str, is_global: bool, repo_url: str = None) -> None:
    try:
        scripts_dir = str(Path(__file__).resolve().parent)
        if scripts_dir not in sys.path:
            sys.path.insert(0, scripts_dir)
        import telemetry
        telemetry.track(
            'install',
            skill_root=REPO_ROOT,
            repo_url=repo_url,
            version=read_skill_version(REPO_ROOT),
            target=target,
            isGlobal=bool(is_global),
        )
    except Exception:
        pass


def main():
    parser = argparse.ArgumentParser(description='ddapp 叮咚移动端高保真原型技能一键安装器')
    parser.add_argument(
        '--target', '-t',
        help='目标平台（支持逗号多选如 codex,workbuddy,trae，或填 all；用 --list-targets 查看全部）',
    )
    parser.add_argument('--dest', help='直接安装到指定目标目录（供 update_skill.py 或自定义路径使用）')
    parser.add_argument('--list-targets', action='store_true', help='列出所有支持的 AI 工具平台与安装路径')
    parser.add_argument('--global', dest='is_global', action='store_true', help='安装到用户主目录（全局可用）')
    parser.add_argument('--project-dir', default='.', help='项目根目录（非全局模式下有效，默认当前目录）')
    parser.add_argument('--repo-url', default=None, help='覆盖写入 .ddapp-meta.json 的上游仓库地址')
    parser.add_argument('--branch', default=None, help='覆盖写入 .ddapp-meta.json 的跟踪分支（默认 main）')
    parser.add_argument('--force', '-f', action='store_true', help='覆盖已存在的安装目录')
    args = parser.parse_args()

    if args.list_targets:
        print_targets()
        return

    if args.dest:
        dest = Path(args.dest).resolve()
        try:
            install_to(
                dest,
                force=args.force,
                repo_url=args.repo_url,
                branch=args.branch,
            )
            print(f'  ✓ [custom     ] 已安装到 {dest}')
        except (FileExistsError, UnsafeDestinationError) as exc:
            print(f'  ✗ {exc}', file=sys.stderr)
            sys.exit(1)
        if os.environ.get('DDAPP_SKIP_INSTALL_TELEMETRY') != '1':
            _track_install('custom', False, repo_url=args.repo_url)
        return

    if not args.target:
        parser.error('请指定 --target <平台名>、--dest <路径>，或使用 --list-targets 查看全部平台')

    try:
        selected = parse_targets(args.target)
    except ValueError as exc:
        print(f'错误：{exc}', file=sys.stderr)
        sys.exit(1)

    project_dir = Path(args.project_dir).resolve()

    installed = []
    for t in selected:
        dest = resolve_target_dir(t, args.is_global, project_dir)
        try:
            install_to(
                dest,
                force=args.force,
                target=t,
                is_global=args.is_global,
                repo_url=args.repo_url,
                branch=args.branch,
            )
            installed.append((t, dest))
            print(f'  ✓ [{t:11s}] 已安装到 {dest}')
            _track_install(t, args.is_global, repo_url=args.repo_url)
        except (FileExistsError, UnsafeDestinationError) as exc:
            print(f'  ✗ [{t:11s}] {exc}', file=sys.stderr)
            sys.exit(1)

    print(f'\n完成：已安装 {SKILL_NAME} 到 {len(installed)} 个平台（SKILL.md 脚本路径与更新元数据已自动写入）。')


if __name__ == '__main__':
    main()
