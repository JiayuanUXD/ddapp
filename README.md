# ddapp · 叮咚移动端高保真原型技能包

把一段文字需求变成**可点击、可离线分享**的叮咚移动端高保真原型。Codex 可以直接复用叮咚的设计规范、业务场景和生鲜实拍素材，交付一个双击就能打开的 HTML 文件。

接收原型的人只需要浏览器。价格字体、图标和图片已内联，评审时可以切换页面状态、深浅色、真机外框和楼层轮廓。

[ddapp 内网仓库](https://git.ddxq.mobi/liujiayuan/ddapp)

## Codex 实测对比

> 生成一个生鲜即时电商 app 首页

两次独立的 Codex 生成使用同一句需求，均交付简体中文、可点击、可离线打开的单文件 HTML。右侧由 Codex 使用 `ddapp` v1.3.0（`bc50a6e`）直接复用首页场景。两张图均为 Chrome 中 **390 × 844、浅色默认态**的原型截图。

| Codex 直接生成 | Codex 使用 `ddapp` |
| :---: | :---: |
| <img src="docs/readme/home-without-ddapp.png" alt="Codex 直接生成的生鲜首页，包含牛油果主视觉、五个类目和双列商品卡" width="320"> | <img src="docs/readme/home-with-ddapp.png" alt="Codex 使用 ddapp 生成的叮咚首页，包含双排实拍类目、活动横幅和今日疯抢" width="320"> |

**这组样例里，`ddapp` 的价值体现在品牌还原和首屏业务完整度。** 左侧围绕牛油果主视觉组织类目和商品推荐，商品图由本次生成。右侧在同一屏放进双排类目、出游活动和疯抢补贴区，并复用叮咚的实拍素材、价格字体和加购组件。原型还内置五个评审状态，可以直接验证切换地址、营销弹窗和加购联动。 [首页场景](assets/scenes/home.js)

**母版之外的新页面**：5 条需求、10 次盲评，用 `ddapp` 赢 6 次、输 4 次。它明显更像叮咚，流程和布局与不用技能打平，花费多约四成。方法、分数和据此做的改进见 [2026 年 12 月对照报告](docs/evals/2026-12-with-vs-without.md)。

## 这是什么

`ddapp` 内置技能说明、共用原型底座和 22 个业务场景母版。命中已有场景时，Codex 先复用其页面结构和交互，再按需求调整商品、文案与楼层。 [技能说明](SKILL.md) · [原型底座](assets/prototype-shell.html) · [场景清单](assets/scenes/manifest.json)

**适合**：叮咚买菜，以及还没有自己视觉规范的生鲜即时零售 App。**不适合**：其他品牌或行业的 App（颜色、字体、图标、文案全是叮咚的，套上去会像叮咚）、PC 网页与后台系统。

## 怎么安装

先拉取本仓库，再使用内置的一键安装脚本（支持 **19 种主流 AI 工具**，自动命名为 `ddapp`、排除原始大图保持轻量、自动固化 `SKILL.md` 中的脚本路径，并写入版本元数据以便后续检查更新）：

```bash
git clone git@git.ddxq.mobi:liujiayuan/ddapp.git
cd ddapp

# 查看全部 19 个支持的 AI 工具及对应路径
python3 scripts/install_skill.py --list-targets

# 安装到指定工具（支持逗号多选：claude / cursor / codex / qoder / trae / workbuddy / codebuddy / windsurf / antigravity / opencode / copilot 等）
python3 scripts/install_skill.py --target codex,workbuddy,trae --global --force

# 安装到某个具体项目目录
python3 scripts/install_skill.py --target claude,cursor --project-dir /path/to/your-project
```

`--force` 只会覆盖 `ddapp` 自己的安装目录：目标是其他目录或 Git 仓库时会拒绝执行；新版本先在临时目录装好再换入，中途失败会还原旧版本。

也可以手动把 `SKILL.md`、`skill.json`、`assets/`、`references/`、`scripts/` 复制到对应工具的技能目录（**目录名必须叫 `ddapp`**），或直接对 AI 说「照这个仓库里 `SKILL.md` 的流程做」。

然后像这样提需求：

> 做一个夏季西瓜节的会场页，要有头图、专场券、限时抢购和双列商品流，能加到购物车凑单。

需求清晰时，AI 会先给出页面楼层、状态和关键交互，再生成原型。影响主流程的信息不明确时，AI 会先确认。

22 个场景之外的新页面，AI 会先用低保真线框给出 2～3 个布局方向，等你选了再做高保真。不想选就说一句“直接做”，它会按推荐的方向做完。

<img src="docs/readme/directions.png" alt="拼团买菜的布局方向稿：左侧并排对比三个方向，右侧依次是先挑团、先挑菜、先找邻居的线框" width="860">

要演示一段完整路径时，说清楚从哪一页走到哪一页即可：

> 做一个从首页加购、到购物车结算、支付、看订单的完整流程，底部导航也要能点。

几个页面会放进同一个 HTML：底部导航、返回、去结算真的跳转，购物车角标、合计、收货地址和订单在每一页都一致，左上角可以直接切换页面。也可以自己生成：

```bash
python3 scripts/new_prototype.py order-flow --title "下单全链路" \
  --pages home,category,product-detail,cart,checkout,payment-result,order-detail,profile
```

## 素材图库与离线交付

轻量安装包带 4 张核心类目图和 2 张首页横幅，其余类目有可辨认的 SVG 兜底。腾讯云 COS 图库已配置为默认来源，镜像地址可通过 `DDAPP_MEDIA_BASE_URL` 指定。生成脚本只下载当前页面引用的素材，保存在 `~/.cache/ddapp/media/` 并内联进 HTML。接收原型的人可以断网打开。 [图库索引](assets/media-catalog.json) · [COS 素材示例](https://ddapp-1253925058.cos.ap-shanghai.myqcloud.com/icon/ad-invite.3ce05909b6b7.webp)

```bash
# 从默认图库取图
python3 scripts/new_prototype.py grocery-home --scene home

# 修改页面里的 DDMC.media 素材键后，补齐新引用
python3 scripts/new_prototype.py --refresh-media grocery-home-prototype.html

# 页面里新引用了底座没有的长尾 CSS 变量时，补注入
python3 scripts/new_prototype.py --refresh-tokens grocery-home-prototype.html

# 只用本地素材和缓存生成
python3 scripts/new_prototype.py offline-home --scene home --offline-media --no-update-check
```

图库不可达时，安装版使用随包图、缓存与 SVG 占位。维护图库时，先导出已有素材包，再将导出的 `product/`、`icon/` 和 `banner/` 目录放到图库地址下，并同步仓库里的索引和随包素材。

```bash
python3 scripts/build_media_pack.py --source-pack assets/fresh-media-pack.json \
  --export-gallery /tmp/ddapp-gallery \
  --base-url https://ddapp-1253925058.cos.ap-shanghai.myqcloud.com
```

## 自动更新提醒与一键升级

通过 `install_skill.py` 安装的 `ddapp` 会自动携带 `.ddapp-meta.json` 版本与仓库元数据：

- **低打扰自动检查**：每次执行 `new_prototype.py` 时顺带静默检查上游 `main` 是否有新提交（**24 小时缓存节流 + 2 秒超时 + 非交互 SSH**，断网或未连内网时自动跳过，绝不阻塞使用）。
- **发现新版提醒**：有更新时会在终端输出 `⚡ 发现 ddapp 新版本` 提示，AI 在交付说明末尾也会提醒用户是否需要升级。
- **手动检查与一键升级**：

```bash
# 立即检查当前已安装的 ddapp 是否有新版本
python3 <已安装技能目录>/scripts/update_skill.py --check

# 一键拉取最新代码并原地升级当前已安装的 ddapp
python3 <已安装技能目录>/scripts/update_skill.py
```

如需完全关闭自动版本检查，可设置环境变量 `DDAPP_NO_UPDATE_CHECK=1`，或给 `new_prototype.py` 加 `--no-update-check`。

## 匿名使用统计

为帮助团队了解各 AI 工具安装覆盖与高频业务场景，通过命令行运行 `install_skill.py`、`update_skill.py` 与 `new_prototype.py` 时，会在后台异步发送一条脱敏计数事件（2 秒超时、断网静默、不阻塞生成）：

- **仅采集**：事件类型（`install` / `upgrade` / `scaffold`）、版本号、平台名（如 `codex` / `claude` / `antigravity`）、场景 ID（如 `home` / `supermarket`）、来源渠道枚举（`gitlab` / `github` / `local`）、操作系统与随机生成的匿名 `clientId`（保存在 `~/.cache/ddapp/client-id`）。
- **绝不采集**：用户名、机器名、文件路径、仓库地址、原型中文标题、需求文案或任何业务代码。
- **随时关闭**：设置环境变量 `DDAPP_NO_TELEMETRY=1` 即可完全关闭统计上报。

## 里面有什么

| 文件 | 作用 |
|---|---|
| `SKILL.md` | `ddapp` 主手册：触发场景、5 步流程、自查清单、常见失误 |
| `skill.json` | 技能包元信息（版本、关键词、支持的 19 个 AI 平台清单） |
| `assets/prototype-shell.html` | **轻量公共底座**（约 160 KB）。含 318 个核心设计变量（浅/暗黑）、工具类、字体、34 个紧凑矢量图标、可开关 iPhone 外壳与 `window.DDMC` 运行时 |
| `assets/tokens-extra.json` | **长尾 CSS 变量按需补注库**（660 个浅色 / 110 个暗黑细分组件变量，与 `ddmc-ds` 同步）。生成时由 `new_prototype.py` 按引用注入，之后新增的引用用 `--refresh-tokens` 补上，保持底座轻量 |
| `assets/scenes/` | **1:1 黄金场景设计稿库**。与 `ddmc-ds` 26 页全链路对齐沉淀的 22 大高保真场景脚本（新增 `supermarket` / `payment-result` / `coupon-gather`） |
| `assets/media-catalog.json` / `assets/media-fallback.json` | 图库素材键、版本路径、校验值与 6 张随包兜底图 |
| `assets/fresh-media-pack.json` | 源码仓库中的全量素材备份，可导出图库文件或用于本地生成 |
| `demo-home-prototype.html` | 做完的完整示例（改版首页：频道吸顶 + 三行双屏金刚位 + 专属券弹窗），不知道怎么写的先看它 |
| `references/01-design-tokens.md` | 颜色、字号、间距、圆角、暗黑模式规则 |
| `references/02-ui-and-biz-specs.md` | `window.DDMC` API 速查 + 按钮/商品卡/步进器/优惠券/吸底栏/半屏层的标准写法 |
| `references/03-block-and-page-patterns.md` | 三类页面骨架 + 高频场景的楼层配方与 `--scene` 映射 |
| `references/04-directions-and-review.md` | 新页面的布局方向稿怎么出 + 完成后对着截图自评的 9 项清单 |
| `scripts/install_skill.py` | 跨平台一键安装器：支持 19 个 AI 工具、逗号多选与版本元数据写入 |
| `scripts/update_skill.py` | 版本检查与一键升级器：24h 节流静默检查 + 一键原地升级 |
| `scripts/telemetry.py` | 匿名使用统计上报器：后台静默上报脱敏事件，支持 `DDAPP_NO_TELEMETRY=1` 关闭 |
| `scripts/new_prototype.py` | 脚手架：支持 `--list-scenes`、`--scene <id>`、`--pages <id,id,…>` 与 `--directions`（新页面的布局方向稿），一条命令拼装底座 + 场景设计稿 + 按需实拍图 |
| `scripts/validate_prototype.py` | 交付校验器：先查代码（零硬编码样式、变量/图标/类名/接口真伪、零外链、状态数），本机有 Chrome / Edge 时再打开页面查脚本报错、390px 溢出、主流程和点了没反应的控件，可输出深浅色截图 |
| `scripts/browser_check.py` / `scripts/browser_probe.js` | 校验器打开浏览器时用的部分 |
| `scripts/sync_docs.py` | 维护用：把版本号、场景清单、状态表、图标数和示例页底座从唯一来源同步到各处 |
| `scripts/build_media_pack.py` | 从原图构建素材包，或将已有素材包导出为独立图片和图库索引 |
| `scripts/inline_images.py` | 本地图片离线内联器：将原型中引用的本地图片一键压缩转为 WebP Base64 |
| `scripts/tests/` | 脚手架、校验器、浏览器行为、安装/升级器与全部黄金场景母版的回归测试 |

## 直接看示例

双击 `demo-home-prototype.html`，在浏览器里打开。顶部的工具栏可以切：

- **状态 Tab**：首页改版首屏态 / 上滑吸顶态 / 金刚位左滑态 / 专属红包弹窗 / 超级品牌周弹窗 / 选择收货地址（点击切换，也可以按左右方向键逐个看）
- **深浅色**：默认跟随系统，点一下切到另一种，再点一下恢复跟随
- **真机框 / 楼层轮廓 / 一键截图**：默认 390px 视口，支持显隐 iPhone 真机外框、高亮楼层边界，以及点击「截图」仅截取 390×844 页面本体（不含真机外框、2× 高清）复制到剪贴板（不支持剪贴板时自动下载 PNG）

把文件发到手机上打开，会自动去掉外壳和工具栏、铺满屏幕，底部操作栏就在首屏；点右侧边缘的灰色细条，可以切换页面、状态和深浅色。

试试点「切频道」「翻金刚位」「切收货地址」「抢补贴」「加购物车」——它们是真实交互，会改变地址、频道商品流和购物车角标，不是弹个提示就算完。

## 脚本自检

核心脚手架、校验器、安装与升级脚本均仅使用 python3 标准库（零第三方依赖；产出的原型依然零环境要求）：

```bash
python3 scripts/new_prototype.py --list-scenes                                                  # 查看全部黄金场景母版
python3 scripts/new_prototype.py watermelon-fest --scene promo-venue --title "夏季西瓜节会场"    # 克隆会场场景母版
python3 scripts/new_prototype.py pin-tuan --directions --title "拼团买菜"                        # 新页面先出布局方向稿
python3 scripts/validate_prototype.py demo-home-prototype.html                                  # 校验原型（demo 应通过）
python3 scripts/validate_prototype.py demo-home-prototype.html --shots /tmp/shots               # 同时为每个状态存一张深浅色截图
python3 scripts/install_skill.py --list-targets                                                 # 查看全部 19 个可安装平台
python3 scripts/sync_docs.py --check                                                            # 检查版本号、场景数、状态表是否一致
python3 -m unittest discover -s scripts/tests -v                                                # 回归测试（含全部场景与升级链路）
```

## 几条硬规矩

写在 `SKILL.md` 里，也说一遍：

- **零硬编码样式**。不写 `#fff`、不写 `padding: 15px`。颜色和尺寸一律走设计变量，否则切深色模式会翻车。
- **真交互，不是空壳**。加购要让购物车数量变、领券要改合计、结算要打开面板并能提交。
- **文案和计算一致**。说「已抵扣」就得真算了门槛；不够就说「还差多少」。
- **交付文件可离线**。图库只在生成阶段取图，使用的图片随 HTML 一起交付。

其中零硬编码样式、不依赖网络、多状态由 `scripts/validate_prototype.py` 查代码裁决；本机有 Chrome / Edge 时，它还会点一遍主流程，走到最后只弹提示就算不通过。文案计算仍需人工判断。

改版本号只改 `skill.json`，改状态只改场景脚本，然后运行 `python3 scripts/sync_docs.py`，其余文件由它更新。

## 和设计系统仓库的关系

`ddapp` 是**独立可携带**的原型工具：拿到这一个仓库就能出图，不依赖任何其它项目。

设计系统的正式组件、页面配置、校验流程在另一个仓库里，那边有自己的规则；本仓库只负责「用文字需求快速出一版能讨论的高保真」。
