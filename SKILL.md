---
name: ddapp
description: Use when the user wants a standalone single-file HTML prototype, clickable demo or mockup of a 叮咚买菜（Dingdong / ddmc）App page or flow, or of a fresh-grocery instant-delivery App that has no visual style of its own yet（生鲜即时零售、买菜 App、前置仓到家）. Typical requests：高保真原型、交互原型、评审稿、可点击 demo，页面如生鲜首页、时令会场、秒杀、分类、搜索、商详、购物车与凑单、提单与配送时段、支付结果、订单履约与骑手轨迹、绿卡会员、领券、菜谱一键买齐、AI 饮食管家，或把这些页面串成完整流程. Example prompts："帮我搭个叮咚中秋会场原型，能发给同事看"、"画一个生鲜 App 从加购到支付的可点击流程". NOT for 其他品牌或其他行业的 App（服饰、美妆、数码、外卖餐饮、咖啡、记账、社区等，即使也要高保真原型、瀑布流、规格弹窗、领券）、PC 网页与后台系统，也不用于修改业务仓库里的页面配置（如 page.json）或走项目构建流程。
metadata:
  version: "1.6.0"
---

# ddapp · 叮咚移动端高保真原型生成技能

## 什么时候用、什么时候不用

- **用**：给叮咚买菜，或还没有自己视觉规范的生鲜即时零售 App（买菜、前置仓到家）做页面，用户只给了一段文字需求，要一个能直接双击打开、或发给别人看的**单文件 HTML 原型**。
- **不用，换别的办法做**：
  - 其他品牌或其他行业的 App。本技能的颜色、字体、图标、组件和文案全是叮咚的，套上去会让对方的产品看起来像叮咚；即使页面类型相同（首页、商详、购物车、领券），也按对方自己的品牌从头设计。
  - PC 网页、后台系统。
  - 已经绑定了某个仓库的页面配置、组件库或构建流程（比如要求改 `page.json`、接进文档站），按那个项目自己的规范做。
- **拿不准是不是叮咚**：需求只说“生鲜 App”“买菜 App”就用，并在交付说明里写一句“视觉用的是叮咚的规范”；需求里出现了别的品牌名，先问一句要用谁的视觉。

## Overview

本技能包是一套**零外部仓库依赖、可随身携带**的叮咚买菜移动端高保真原型生成器。
它已将叮咚移动端设计系统的完整设计变量（浅色 + 暗黑模式）、`DdmcSans` 专属价格字体、34 个原生矢量图标（尺寸可任意指定）、iPhone 16 Pro 可开关真机外壳（默认 390px）、顶部状态 Tab / 主题图标 / 楼层轮廓工具栏打包在技能目录内。

收到用户的文字需求后，直接基于内置底座编写**全新的、可交互的单文件 HTML 原型**，双击即可在任意浏览器中体验。

## 技能包内置文件地图

- `assets/prototype-shell.html`：**单文件高保真原型公共底座**（含完整 CSS 变量、工具类、iPhone 16 Pro 可开关真机外壳、默认 390px 视口、顶部状态 Tab / 主题图标 / 真机框 / 楼层轮廓 / 一键截图工具栏、`window.DDMC` 运行时辅助函数）。**严禁全文读取本文件**，始终通过 `scripts/new_prototype.py` 复制生成。
- `assets/scenes/`：**1:1 黄金场景设计稿库**（基于 Figma `App全链路页面` 收敛，由 `manifest.json` 索引，每个 `.js` 约 180~470 行三段式业务代码）。命中既有场景时**优先用 `--scene <id>` 直接克隆，再做差量修改**，最大程度还原设计稿。
- `assets/media-catalog.json` 与 `assets/media-fallback.json` 提供 61 项素材的图库索引和 6 张随包图（蔬菜、肉禽蛋、水产、水果及两张首页横幅）。其余类目自带离线 SVG，操作图标沿用底座 SVG。
- `references/01-design-tokens.md`：语义颜色、字号排版类、间距白名单（`0/1/2/3/4/6/8/9/12/16/18/24/32px`）、圆角阶梯（`3/6/8/12/18/full`）与暗黑模式 5 条铁律。
- `references/02-ui-and-biz-specs.md`：`window.DDMC` 内置 API 速查（含 `productImage` / `sceneBanner` / `stepper` / `tabBar`）、多页串联（`definePage` / `go` / `back` / 共用购物车），以及按钮、搜索栏、价格、加购车按钮、商品卡、优惠券、吸底栏、半屏浮层的标准 HTML 代码片段。
- `references/03-block-and-page-patterns.md`：三大页面骨架（一级页 / 二级页 / 半屏浮层）与高频业务场景的楼层搭配蓝图、新楼层创作规范。
- `references/04-directions-and-review.md`：新页面的布局方向稿怎么出（第 1 步用）、完成后对着截图自评的 9 项清单（第 4 步用）。
- `demo-fresh-fruit-prototype.html`：**已按本技能标准做完的完整示例**（「时令鲜果尝鲜专场」）。如需对照写法，**只读第 2601 行之后的业务脚本段**（切勿从第 1 行读取前 2600 行重复底座）。
- `scripts/new_prototype.py`：**脚手架**。支持 `--list-scenes` 查看全部黄金场景，一条命令从底座 + 场景设计稿拼装新原型，`--pages` 可把多个场景串成一个（第 3 步用），`--directions` 生成布局方向稿（第 1 步用），并会静默检查 `ddapp` 是否有新版本。
- `scripts/validate_prototype.py`：**交付校验器**（第 4 步用）。先查代码：零硬编码颜色/间距/圆角/字号，CSS 变量、图标、类名、`DDMC` 接口、素材键、事件函数都真实存在，零远程资源，状态数 ≥ 3，楼层标记，母版完整性。本机有 Chrome / Edge 时再打开页面查：脚本报错、390px 横向溢出、主流程能否走到结果、点了没反应的控件，并可输出深浅色截图。
- `scripts/browser_check.py`、`scripts/browser_probe.js`：校验器打开浏览器时用的部分，不需要单独运行。
- `scripts/update_skill.py`：**版本检查与一键升级器**。支持 `--check` 手动检查更新，直接运行即可从上游仓库一键原地升级当前已安装的 `ddapp`。
- `scripts/sync_docs.py`：维护本技能包时用。版本号、场景清单、状态表、图标数、示例页底座都由它从唯一来源写到各处；改了底座、场景或版本号后运行一次，`--check` 只检查。
- `scripts/tests/`：脚手架、校验器、浏览器行为、安装/升级器与全部黄金场景母版的回归测试（`python3 -m unittest discover -s scripts/tests`），找不到浏览器时自动跳过需要浏览器的部分。

---

## 生成高保真原型的 5 步标准流程

### 第 1 步：需求解析与黄金场景匹配
阅读用户的文字需求，先跑 `python3 <本技能目录>/scripts/new_prototype.py --list-scenes`（或查阅 `assets/scenes/manifest.json`）判断是否命中已有黄金场景设计稿：
- **命中已知场景（优先走「克隆 + 差量修改」）**：全链路已内置 **22 大黄金场景**——`home`（首页/含专属券弹窗）、`promo-venue`（会场/大促/疯抢/满减/新品变体）、`category`（分类导购）、`search-overlay`（搜索浮层/联想）、`search-result`（搜索结果双列/混排榜单/穹顶氛围/单列）、`product-detail`（商品详情）、`cart`（购物车/我常买）、`checkout`（提单确认）、`order-detail`（订单履约）、`profile`（个人中心）、`vip-club`（绿卡会员主页）、`recipe-ai`（灵魂菜谱/AI饮食管家）、`coupons`（我的优惠券/膨胀/兑换/历史）、`order-list`（订单列表）、`product-reviews`（商品评价详情）、`message-center`（消息中心）、`address-select`（选择收货地址）、`customer-service`（联系客服/绿卡专属客服）、`quality-love`（品质之爱频道）、`supermarket`（叮咚超市一级频道）、`payment-result`（支付结果/翻牌领券/免运费追加）、`coupon-gather`（优惠券/购物车促销凑单） → 直接用 `--scene <场景ID>` 克隆 1:1 设计稿，再基于用户需求改数据/增删楼层/调交互。
- **多个页面连着走**：需求里出现「从 A 点到 B」「整条流程」「底部导航能切」，或要给人演示一段完整路径时，用 `--pages` 把几个场景放进同一个 HTML，导航、返回、去结算会真的跳转，购物车、地址和订单在页面间保持一致。例：下单全链路 `--pages home,category,product-detail,cart,checkout,payment-result,order-detail,profile`。只要一个页面时不用。
- **跨场景组合**：在同一个页面里用到两个场景的楼层时，以主场景 `--scene` 启动，参考另一场景的独立楼层渲染函数插入。
- **全新创意页**：**先出 2～3 个布局方向给用户选，再做高保真**。运行 `python3 <本技能目录>/scripts/new_prototype.py <页面英文名> --directions --title "<页面中文名>" --out-dir <输出目录>`，按 `references/04-directions-and-review.md` 填好并看过截图，发给用户，问清选哪个，停下来等回复。选定后用 `--scene blank` 空白骨架，按 `references/01~03` 从零拼装。
  - 用户说过“直接做”“不用问我”，或当前没人能回答：照样出方向稿，按推荐的那个往下做，交付时说明选了哪个、可以换哪个。
  - 用户给了线框、截图，或写明了从上到下有哪些楼层：跳过方向稿。

动笔写代码前明确 4 件事（需求极其模糊时用 1~2 个简短问题确认；清晰则直接给蓝图并生成）：
1. **命中场景与顶层骨架**：复用哪个 `--scene`（或 `PrimaryTemplate` / `SecondaryTemplate`）？
2. **楼层拆解**：沿用哪些既有楼层，新增或调整哪些 `data-ddmc-block`？
3. **多状态设计（`states`）**：至少规划 **3~4 个有业务意义的页面状态**，注册到顶部工具栏的「状态 Tab」中。
4. **真交互闭环**：点击主按钮、加购、领券、筛选排序、勾选或 Tab 后，分别改变什么数据或打开哪个 `Sheet`？

### 第 2 步：查阅内置规范与组件配方
动手修改或编写代码前，按需查阅：
- `references/01-design-tokens.md`（确认颜色、字号、间距、圆角与暗黑模式规则）
- `references/02-ui-and-biz-specs.md`（复用 `DDMC.price`、`DDMC.cartButton`、`DDMC.productImage`、`DDMC.sceneBanner`、`DDMC.stepper`、`DDMC.tabBar`、`DDMC.navBar`）
- `references/03-block-and-page-patterns.md`（参考场景骨架与楼层组织）

### 第 3 步：基于底座与黄金场景生成单文件 HTML 原型
1. **一条命令克隆底座 + 黄金场景**：
   `python3 <本技能目录>/scripts/new_prototype.py <页面英文名> --scene <场景ID或blank> --title "<页面中文名>" --out-dir <输出目录>`
   脚本会将 `assets/prototype-shell.html` 与 `assets/scenes/<场景ID>.js` 拼装为完整单文件 HTML。
   多页时把 `--scene` 换成 `--pages home,cart,checkout`，第一个是打开时看到的页面；母版以外的页面写成 `英文名=页面中文名`，会放一个空白页。跳转与共用数据的写法见 `references/02-ui-and-biz-specs.md`「多页串联」。
2. **三段式差量修改**（编辑 `<script id="prototype-app-script">`）：
   - **换主题/换商品/改门槛**：优先只改第 1 段 `SCENE_CONFIG` 与商品数组，保留第 3 段设计稿楼层 DOM 零走样；
   - **新增/调整模块**：在第 3 段新增或编辑独立 `renderBlockXxx()` 函数（根节点加 `data-ddmc-block="<BlockName>"`）；
   - **所有价格**用 `DDMC.price(value, opts)`，**所有加购按钮**用 `DDMC.cartButton(opts)`，**电商富商卡/活动条/绿卡大卡/粉红神券条**优先直接调用 `DDMC.richProductCard`、`DDMC.promoStrip`、`DDMC.vipBannerCard`、`DDMC.couponBelt`（勿手拼简陋 HTML）；
   - **生鲜商品、类目图、氛围头图和头像**优先使用 `DDMC.media('素材键', fallbackOpts)`。可用键见 `references/02-ui-and-biz-specs.md`「素材规范」，不用翻索引 JSON。脚手架从索引配置的腾讯云 COS 图库按引用取图并内联，已有图片通过缓存复用。`DDAPP_MEDIA_BASE_URL` 可覆盖图库地址。商品图统一用 1:1 白底、柔光、主体完整居中的图片，需还原 SKU 时使用对应实拍。类目图优先使用图库透明图，缺图时使用底座自带的 SVG。
   - **增删或替换了素材键**时，运行 `python3 "<本技能目录>/scripts/new_prototype.py" --refresh-media "<原型.html>"`，再运行交付校验。断网生成时用 `--offline-media` 复用随包图、已有缓存和 SVG。自定义本地图可用 `python3 "<本技能目录>/scripts/inline_images.py" "<原型.html>"` 内联。
   - **新引用了底座没有的 CSS 变量**（校验器会提示“属于长尾变量”）时，运行 `python3 "<本技能目录>/scripts/new_prototype.py" --refresh-tokens "<原型.html>"` 补注入，不要自己手写变量值。
   - **一级页信息密度红线**：首页/分类/购物车/我的页默认态必须内容饱满，严禁下半屏出现大面积留白（例如购物车默认勾选商品展示真实合计与换购泳道；分类页左侧不少于 8 个类目且右侧含推荐搭配；我的页完整展示 3 合 1 绿卡大卡、神券横条与双行服务宫格）；
   - **半屏弹窗**写在 `#app-sheets` 中，通过 `DDMC.openSheet('<id>')` / `DDMC.closeSheet()` 控制。重绘不会关闭已打开的弹层，操作完需要收起时必须显式调用 `DDMC.closeSheet()`；
   - **重绘会自动保住滚动位置**，加购、勾选后不用自己处理。切换分类、筛选、排序等换成另一份列表、应回到顶部时，给滚动容器加随条件变化的 `data-scroll-key`（写法见 `references/02-ui-and-biz-specs.md`）。
3. 写完后按第 4 步运行校验器。

### 第 4 步：自查清单（生成后必核）
**先跑脚本裁决机器可查项**：
`python3 <本技能目录>/scripts/validate_prototype.py <原型.html> --shots <截图目录>`
1. 报错就逐条修复重跑，直到通过。
2. 看「主流程走通」那一行点的是不是本页最关键的按钮。没认出来或认错了，用 `--flow "去结算>提交订单"` 按顺序写出按钮文字再跑一遍。首页、分类页这类浏览页没有主按钮，提示没认出属正常。
3. 打开每张截图（每个页面的每个状态一张，左浅右深），确认文字看得清、没有刺眼白块、没有错位重叠。
4. 出现「未做浏览器校验」时，说明只查了代码：在浏览器里人工确认报错、溢出、主流程和深浅色，并在交付说明里写明这几项是人工确认还是没有确认。

再打开 `references/04-directions-and-review.md` 第二节，对着截图逐项写下 9 项自评的结论和依据，不通过的改完再重跑校验器。

再核其余需要人工判断的条目：
- [ ] **零硬编码样式**：没有写死十六进制颜色（`#xxx`），全部走 `.bg-card`、`.bg-page`、`.text-primary`、`var(--color-*)` 等设计变量，确保顶部切换「深色」主题时页面完美适配暗黑模式（颜色/间距/圆角/字号已由脚本裁决）；
- [ ] **真交互而非空壳提示**：点击加购、领券、勾选、切换分类或打开明细时，页面数据（购物车角标、合计金额、按钮文字、列表内容）发生真实变化，绝不只弹一个 `DDMC.toast` 敷衍；
- [ ] **主流程走到底**：页面上最关键的那个按钮（去结算 / 立即购买 / 提交）必须能走完一段真实流程——打开确认面板 → 提交 → 页面出现订单结果或状态改变，不能以弹提示收尾；没有下一步可走的按钮就别放；
- [ ] **页面之间对得上**（多页时）：从头走一遍主流程，角标、件数、合计、地址在每一页都一致，返回键回到来的那一页；
- [ ] **文案与计算一致**：任何「已抵扣 / 已省 / 还差多少」的提示，都从当前合计和门槛真算出来，不是写死的字符串；不满足门槛就不说已抵扣（示例的领券提示就是这么算的）；
- [ ] **多状态可切换**：顶部工具栏「状态 Tab」包含至少 3 个状态（数量已由脚本裁决），点击 Tab 时页面或半屏弹层立即响应；
- [ ] **390px 视口无横向溢出**：卡片与文字自适应不破版（横向溢出由脚本在浏览器里裁决，文字截断、重叠看截图确认）。

### 第 5 步：向用户交付说明
用通俗、面向设计师友好的中文汇报：
1. 生成的单文件 HTML 路径（提示双击即可在浏览器打开）；
2. 页面从上到下包含了哪些模块；
3. 多页原型说明包含哪几页、从哪一页开始、主流程怎么走，左上角可以直接切换页面；
4. 自评结果：对着截图改了什么、还有什么没解决；出过方向稿的，说明按哪个方向做的、另外几个在哪里看；
5. 顶部工具栏预置了哪几个「状态 Tab」可以一键切换、页面内支持哪些点击交互，以及可用左右方向键逐个切换状态，右上角四个图标依次是深浅色、真机框、楼层轮廓、截图（默认跟随系统主题，悬停显示名称）；发到手机上打开会自动铺满屏幕，点右侧边缘的小把手可以切换页面和状态。
6. 若第 3 步运行 `new_prototype.py` 时输出了 `⚡ 发现 ddapp 新版本` 提示，在交付说明末尾顺带告知用户可运行 `python3 <本技能目录>/scripts/update_skill.py` 一键升级（不打断本次交付）。

---

## 常见失误与红线对照表（Red Flags）

| 错误念头 / 常见失误 | 正确做法（叮咚设计系统标准） |
|---|---|
| “我直接手写一个普通 HTML + Tailwind CDN 吧” | **禁止**。必须基于 `assets/prototype-shell.html` 生成，否则会丢失 `DdmcSans` 价格字体、34 个原生图标、iPhone 16 Pro 外壳、NightDim 夜间蒙层与全部叮咚语义变量。 |
| “价格直接写 `<span>¥19.90</span>` 就行” | **禁止**。叮咚价格有严格的字号配比与小数点拆分规则，必须调用 `DDMC.price('19.9', { size: 'card', unit: '/份' })`。 |
| “卡片背景写 `background: #fff`，文字写 `#333`” | **禁止**。写死白底黑字会导致切到「深色」模式时变成刺眼白块。卡片一律用 `.bg-card`，页面底用 `.bg-page`，文字用 `.text-primary` / `.text-secondary` / `.text-tertiary`。 |
| “商品图先写个 Unsplash 链接，回头再换” | **交付前内联**。图库图片由脚手架生成时取用，自定义图片用内联工具处理。图库缺图可使用 SVG 占位，确保接收者用一个 HTML 就能查看。 |
| “点击按钮弹个 `DDMC.toast('操作成功')` 就算有交互了” | **禁止只弹 Toast**。点击加购必须让购物车数量 `+1`；点击领券必须把按钮变成“已领取/去使用”；点击促销行/明细必须拉起真实的 `Sheet` 半屏面板。 |
| “间距随便写 `15px`、`22px`，圆角写 `10px`” | **禁止**。间距只允许白名单 `0/1/2/3/4/6/8/9/12/16/18/24/32px`（微间距 1~6、紧凑 3/6/9/12、楼层 8/9、容器 16/18/24/32）；圆角只允许 `3/6/8/12/18px` 与 `rounded-full`：小标签 3、中控件 6/8、大卡片 12、半屏/弹窗 18。 |
