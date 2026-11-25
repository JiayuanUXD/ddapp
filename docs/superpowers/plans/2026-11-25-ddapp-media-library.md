# ddapp 线上图库与离线交付实施计划

**目标**　将大部分生鲜商品图移到线上图库。Codex 按页面取图，交付给评审者的仍是可以断网打开的单文件 HTML。

**方案**　沿用 12 个场景中的 `DDMC.media('shrimp')` 等素材键。技能包随安装附带图库索引，以及首页横幅和类目图标。脚手架从本地兜底包、缓存或图库取得当前页面用到的 WebP 或 SVG，写入现有 `window.DDMC_MEDIA`。

**技术栈**　生成端继续使用 Python 标准库。素材整理复用现有 WebP 压缩流程，图片预览和最终验证使用 Chrome。

## 基线与验收目标

| 指标 | 当前基线 | 目标 |
| --- | --- | --- |
| Codex 技能目录的文件字节数 | 当前工作区实测约 1.28 MB | **≤ 900,000 字节**。以全新项目安装后逐文件加总 |
| 素材包 | 已发布版本 61 张，约 631 KB。工作区素材包约 624 KB | 第一版保留 4 张核心类目图及两张首页横幅，实测约 79 KB。其他类目按需取图并提供离线 SVG |
| 首页 HTML | 当前工作区默认首页约 409 KB | 同场景尽量维持相近体积。按页面实际引用内联，记录与基线的差值 |
| 分享体验 | 用浏览器双击打开单文件 | 将 HTML 单独复制到空目录，以 `file://` 断网打开。首屏应正常渲染，图片、价格字体及关键交互均可用 |
| 图片质量 | 效果依赖现有场景素材 | 有网首次生成时，试点场景的引用素材全部命中图库或本地兜底包。与现有 390px 截图对比，商品和类目可辨，图片比例和裁切符合场景 |

图库使用腾讯云 COS 上海桶 `ddapp-1253925058`。首版导出以已发布提交 `a893a19` 为来源。自动化用例用测试替身，端到端验证使用默认 COS 地址。

**验收结果**　COS 上的 61 项素材 SHA-256 与索引逐项匹配。全新 Codex 安装约 792 KB，首页随包图和下载素材合计内联 28 项。首页、商详、购物车、菜谱、个人中心及空缓存的离线首页已在断网 Chrome 中打开，图片均完成解码。58 项自动化测试通过。

## 素材规范与接口

- **商品主图**采用 1:1 白底、柔和棚拍光、商品主体居中且完整、同组构图一致。建议交付 280 × 280 WebP，单张预算 32 KiB。包装、品牌和 SKU 需要真实还原时选用对应的实拍。作为概念示意的生成图也按这一规范处理。
- **类目图标**保留现有透明背景、112 × 112 尺寸和统一安全区。**活动横幅和菜谱封面**按槽位比例提供图片，重要内容留在安全区，单张预算 80 KiB。首页两张横幅沿用 540 × 320 和 540 × 170。
- `assets/media-catalog.json` 使用 `baseUrl`、`aliases` 和 `items`。每条素材含相对路径 `path`、内容校验值 `sha256` 和类型 `kind`（`product`、`icon` 或 `banner`）。沿用现有素材键和别名，图片更新时修改对应的版本路径与校验值。
- **取图顺序**为随包兜底图 → 本地缓存 → 图库。图库不可达、图片缺失或校验失败时，跳过该素材并沿用 `DDMC.media` 的 SVG 占位。生成结束汇总缺失的素材键，便于设计师决定是否补图。
- `DDAPP_MEDIA_BASE_URL` 可指定测试或团队镜像；正式配置可使用索引中的 `baseUrl`。缓存位于用户缓存目录，按素材内容的 SHA-256 存放，技能升级时可以继续复用。
- `--offline-media` 只允许兜底包和已有缓存参与装配。原型运行时只读取内联图片；图库地址、读取凭据和本地缓存路径都只在生成端使用。

以下以已发布版本的基围虾为例。

```json
{
  "baseUrl": "https://ddapp-1253925058.cos.ap-shanghai.myqcloud.com",
  "aliases": {"基围虾": "shrimp"},
  "items": {
    "shrimp": {
      "path": "product/shrimp.266205b868c8.webp",
      "sha256": "266205b868c814eeac12b1b556b153b48558a7d3fabc48deb9a162a0074bb3d6",
      "kind": "product"
    }
  }
}
```

## PR 1 · 建立图库索引与素材规范

**涉及文件**　新增 `assets/media-catalog.json` 和 `assets/media-fallback.json`，更新 `scripts/build_media_pack.py` 与 `references/02-ui-and-biz-specs.md`。

- [x] 从现有素材包导出 WebP、SVG 和索引写入独立的输出目录。每张图按内容生成版本路径及 SHA-256，保持 61 个素材键和现有别名的映射。已发布的 WebP 和 SVG 原样迁移。
- [x] 用现有首页、商详、购物车、活动和菜谱场景核对素材键与角色。选出 6 张随包素材，按现有 JSON 结构保留 `items` 和 `aliases`，单独写入 `assets/media-fallback.json`。
- [x] 在 `scripts/tests/test_media_export.py` 增加导出测试，校验别名和输出校验值。使用完整导出结果核对已有素材键、兜底图的尺寸和文件预算。
- [ ] 从产物中抽检商品图、透明类目图和横幅裁切。线上发布由图库维护者将导出的图片放到设计组可访问的 HTTPS 图库路径，先验证两张代表图及代替旧图时的版本路径。

**验收**　已知素材有稳定的键和内容版本，6 张兜底图可直接从包中读取。运行 `python3 -B -m unittest discover -s scripts/tests -p 'test_media_export.py' -v`。

## PR 2 · 接通按需取图与 HTML 内联

**涉及文件**　新增 `scripts/media_library.py`，更新 `scripts/new_prototype.py`、`scripts/tests/test_media_library.py` 和 `scripts/tests/test_prototype_tools.py`。

- [ ] 先写解析器测试，覆盖「兜底命中零请求」「缓存命中零请求」「同一图的两个别名只下载一次」「只下载页面引用的键」以及「离线模式零请求」。远程响应由测试替身提供，单测可离线跑。
- [ ] 实现 `resolve_media(keys, *, offline=False) -> dict[str, str]`。出参保持 `{素材键: "data:image/…;base64,…"}`。请求从图库索引组装，同一批次内去重。校验 HTTPS、目标主机（含重定向）、下载大小、图片格式和 SHA-256，再原子写入缓存。失败文件不进入缓存。
- [ ] 为 404、权限失败、超时和校验值不符加测试。请求设置超时和页面级等待预算，连接失败时本次生成优先回退，避免为同一不可达图库逐图等待。坏图只影响对应素材键，其他图片照常装配。
- [ ] 接到现有脚手架的 `_build_media_bundle` 和 `window.DDMC_MEDIA` 槽。增加 `--offline-media` 和 `--refresh-media <原型.html>`。刷新用于 Codex 修改页面后增加或更换素材键，只更新图片槽，维持业务脚本、标题和交互。找到唯一的业务脚本和图片槽后才写回文件。
- [ ] 切换前继续兼容现有安装目录。新索引或兜底包未安装时，沿用旧全量包的本地注入路径。过渡期若全量包仍在，可用它补齐图库缺图。测试分别验证旧安装目录和只带新索引、兜底图的目录。
- [ ] 用测试覆盖「修改业务脚本后，新增素材进入 HTML、移除的键不再随文件携带」「生成结果没有图库地址」「刷新后业务脚本内容原样保留」。通过现有校验器检查生成文件。

**验收命令**

```bash
ddapp_preview_dir=$(mktemp -d /tmp/ddapp-media-preview.XXXXXX)
DDAPP_NO_UPDATE_CHECK=1 python3 -B scripts/new_prototype.py home-preview \
  --scene home --offline-media --out-dir "$ddapp_preview_dir"
DDAPP_NO_UPDATE_CHECK=1 python3 -B scripts/new_prototype.py \
  --refresh-media "$ddapp_preview_dir/home-preview-prototype.html" --offline-media
python3 -B scripts/validate_prototype.py "$ddapp_preview_dir/home-preview-prototype.html"
env -u DDAPP_NO_UPDATE_CHECK python3 -B -m unittest discover -s scripts/tests -v
```

**预期**　命令成功，离线生成和刷新使用本地素材，12 个场景均通过原型校验，安装与升级回归一并通过。

## PR 3 · 切换安装包、试点与发布

**涉及文件**　更新 `scripts/install_skill.py`、`SKILL.md`、`README.md`、`skill.json` 和安装回归测试。

- [ ] 先用正式图库生成首页、商详、购物车和菜谱样例。各抽查白底商品图、透明类目图、宽幅封面及有意义的图片替换。保留同一需求、同一 390px 首屏的前后对照，确认主要商品图清晰、比例正确、没有错配。
- [ ] 将安装器的素材清单改为只复制图库索引与核心兜底包。用全新 Codex 项目测字节数，验收 ≤ 900,000 字节及全量旧图包已从安装目录排除。把已安装版本升级一遍，验证缓存还能命中。
- [ ] 分别验证冷缓存、热缓存、图库断开三种生成情形。把生成的单个 HTML 复制到空目录，关闭浏览器网络，验证首页加购角标、商详规格或加购、购物车数量与金额、菜谱封面显示。确认页面图片解码成功、控制台无报错，网络面板里也没有运行时取图。
- [ ] 更新技能说明和 README，区分「生成时访问图库」与「接收者离线打开」。新增素材键后运行刷新命令。商品缺图时可以先将本地实拍或生成图用现有 `scripts/inline_images.py` 内联，再决定是否补入图库。同步两处版本元数据。发布前记录当前稳定提交 `a893a19`，遇到大范围图库访问失败可恢复上一版带全量素材的安装包。
- [ ] 试点通过后，由素材维护者确认全量素材已有可追溯来源，再清理仓库中的旧全量包。若仓库体积也需下降，可另提一个只涉及 README 和截图的提交，将两张 PNG 换成试压过的 WebP Q88，预计再减约 1.23 MB。

**发布验收**　Codex 从新安装的技能中生成一次真实首页，报告安装文件字节数、生成 HTML 大小、图片命中情况和离线浏览器检查结果。

```bash
ddapp_install_dir=$(mktemp -d /tmp/ddapp-media-install.XXXXXX)
python3 -B scripts/install_skill.py --target codex --project-dir "$ddapp_install_dir"
python3 -B - "$ddapp_install_dir/.codex/skills/ddapp" <<'PY'
from pathlib import Path
import sys

root = Path(sys.argv[1])
size = sum(path.stat().st_size for path in root.rglob('*') if path.is_file())
print(f'安装目录共 {size:,} 字节')
assert size <= 900_000
assert (root / 'assets' / 'media-catalog.json').is_file()
assert (root / 'assets' / 'media-fallback.json').is_file()
assert not (root / 'assets' / 'fresh-media-pack.json').exists()
PY
```
