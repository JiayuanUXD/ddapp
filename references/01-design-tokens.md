# 叮咚移动端设计系统 · 设计变量与暗黑模式规范

> 本手册供 AI 编写单文件 HTML 原型时查阅。`assets/prototype-shell.html` 已内置全部 CSS 变量与工具类，**严禁在业务代码里写死颜色十六进制值、任意像素间距或非标圆角**。

---

## 一、 语义颜色与工具类（自动适配浅色 / 暗黑模式）

### 1. 背景色（Background）
| 用途 | CSS 变量 | 工具类 | 浅色值 | 暗黑值 |
|---|---|---|---|---|
| 页面灰底 | `var(--color-bg-page)` | `.bg-page` | `#F5F5F5` | `#0C0C0C` |
| 卡片 / 模块底 | `var(--color-bg-card)` | `.bg-card` | `#FFFFFF` | `#1F1F1F` |
| 品牌主色底 | `var(--color-bg-brand)` | `.bg-brand` | `#00B740` | `#00B740` |
| 品牌浅绿底 | `var(--color-bg-brand-subtle)` | `.bg-brand-subtle` | `#F2FBF5` | `#16301F` |
| 会员浅绿底 | `var(--color-member-subtle)` | `.bg-member-subtle` | `#EFF7F2` | `#16301F` |
| 弹窗/面板遮罩 | `var(--color-overlay-mask)` | `.bg-mask` | `rgba(0,0,0,0.6)` | `rgba(0,0,0,0.6)` |
| 报错/促销浅红底 | `var(--color-status-error-subtle)` | `.bg-status-error-subtle` | `#FFF5F5` | `#352020` |
| 警告/提醒浅黄底 | `var(--color-status-warning-subtle)` | `.bg-status-warning-subtle` | `#FFF9E5` | `#392A1C` |
| 信息浅蓝底 | `var(--color-status-info-subtle)` | `.bg-status-info-subtle` | `#F2FAFF` | `#1A2B36` |

### 2. 文字与价格色（Text & Price）
| 用途 | CSS 变量 | 工具类 | 浅色值 | 暗黑值 |
|---|---|---|---|---|
| 一级正文 / 标题 | `var(--color-text-primary)` | `.text-primary` | `#1A1A1A` | `#F9F9F9` |
| 二级正文 / 摘要 | `var(--color-text-secondary)` | `.text-secondary` | `#4D4D4D` | `#999999` |
| 三级辅助 / 单位 / 划线价 | `var(--color-text-tertiary)` | `.text-tertiary` | `#808080` | `#999999` |
| 禁用文字 | `var(--color-text-disabled)` | `.text-disabled` | `#B3B3B3` | `#5C5C5C` |
| 反白文字（深色/彩色底上） | `var(--color-text-inverse)` | `.text-inverse` | `#FFFFFF` | `#FFFFFF` |
| 品牌绿文字 | `var(--color-brand-default)` | `.text-brand` | `#00B740` | `#00B740` |
| 销售价格红 | `var(--color-price-default)` | `.text-price` | `#FF3133` | `#FF3133` |
| 绿卡会员价绿 | `var(--color-price-member)` | `.text-price-member` | `#218F47` | `#5EBC79` |
| 会员专属深绿字 | `var(--color-member-text)` | `.text-member-text` | `#006600` | `#5EBC79` |
| 会员金文字 | `var(--color-member-gold)` | `.text-member-gold` | `#D29F24` | `#D29F24` |

### 3. 描边与分割线（Border —— 严格区分三种角色）
| 角色 | CSS 变量 | 工具类 | 浅色值 | 暗黑值 | 适用场景 |
|---|---|---|---|---|---|
| **分割线** | `var(--color-border-divider)` | `.border-divider` / `.border-t` / `.border-b` | `#E6E6E6` | `#515151` | 列表行之间、卡片内部上下分隔线、底部栏顶边线 |
| **外框描边** | `var(--color-border-default)` | `.border-default` / `.border` | `#E6E6E6` | `#2D2D2D` | 标签、胶囊、输入框、下拉框等封闭容器外框 |
| **灰描边按钮** | `var(--color-border-button)` | `.border-button` | `#CCCCCC` | `#515151` | 次要灰色描边按钮外框（如“修改订单”、“查看详情”） |

### 4. 常用品牌与营销渐变（Gradient）
- **主按钮品牌绿渐变**：`var(--gradient-brand)` → `linear-gradient(90deg, #24D64E 0%, #2DBA59 100%)`
- **抢购/支付主按钮红渐变**：`var(--button-danger-gradient-bg)` → `linear-gradient(90deg, #FF3133 0%, #EC1212 100%)`
- **优惠券行动按钮渐变**：`var(--coupon-card-cta-bg)` → `linear-gradient(-70.14deg, #FF0D01 0%, #FFA439 110.95%)`
- **绿卡会员金渐变**：`var(--gradient-member-gold)` → `linear-gradient(90deg, #FFE4A1 0%, #E9BF5D 100%)`
- **二级页顶部氛围绿渐变**：`var(--secondary-template-header-backdrop)` → `linear-gradient(180deg, #00B740 62%, #F5F5F5 98%)`（暗黑模式下自动切为 `#00B740 → #0C0C0C`）

---

## 二、 排版规范（Typography）

所有文字必须通过 `.type-*` 工具类或 `font: var(--text-*)` 设置，禁止手写 `font-size` / `line-height`：

1. **标题与强调类（字重 Medium 500，PingFang SC）**
   - `.type-header-10`（10/12）、`.type-header-11`（11/14）、`.type-header-12`（12/14）
   - `.type-header-14`（14/16，卡片主标题、按钮字）、`.type-header-16`（16/18，导航栏标题、模块大标题）
   - `.type-header-18`（18/22）、`.type-header-20`（20/24，订单状态大标题）、`.type-header-24`（24/28）
2. **标准单行正文类（字重 Regular 400，紧凑行高）**
   - `.type-standard-9`（9/10）、`.type-standard-10`（10/12）、`.type-standard-11`（11/14，辅助标签/单位）
   - `.type-standard-12`（12/14，副标题/卖点/说明）、`.type-standard-14`（14/16，常规正文）、`.type-standard-16`（16/18）
3. **多行段落类（字重 Regular 400，舒适阅读行高）**
   - `.type-paragraph-12`（12/16，评价正文/规则说明）、`.type-paragraph-14`（14/18）、`.type-paragraph-14-loose`（14/22）
4. **叮咚价格数字类（字重 Bold 700，内置 `DdmcSans` 字体）**
   - `.type-price-10`（10/12）、`.type-price-12`（12/14）、`.type-price-12-medium`（500 12/14）
   - `.type-price-14`（14/16，商品卡 `¥` 符号）、`.type-price-16`（16/18，商品卡小数部分 / 商详 `¥` 符号）
   - `.type-price-20`（20/20，商品卡整数部分）、`.type-price-24`（24/28）、`.type-price-28`（28/36，商详主价格整数部分）
5. **划线原价类**
   - `.type-strike-10`（10/10）、`.type-strike-12`（12/14）

---

## 三、 间距与圆角选值铁律

### 1. 间距选值（Spacing）
**合法像素值白名单：`0 / 1 / 2 / 3 / 4 / 6 / 8 / 9 / 12 / 16 / 18 / 24 / 32`**（与母版工具类一一对应；白名单外的值如 `15px`、`22px` 一律禁止）。按用途选档：
- **微间距（图标与文字、角标偏移等）**：`1 / 2 / 3 / 4 / 6px`（`gap-2`、`gap-4`、`py-2` 等）。
- **元素内部紧凑间隔**：优先 `3 / 6 / 9 / 12px`（`gap-3` / `p-3`、`gap-6` / `p-6`、`gap-9` / `p-9`、`gap-12` / `p-12`）。
- **页面边距与楼层间距**：内容流左右外边距统一 `9px` (`px-9`) 或 `12px` (`px-12`)；楼层卡片之间的垂直间距统一 `8px` (`gap-8`) 或 `9px` (`gap-9`)。
- **大区域容器留白**：`16 / 18 / 24 / 32px`（`p-16`、`p-24` 等）。

### 2. 圆角选值（Border Radius）
- **小标签 / 促销角标**：`3px`（`.rounded-3` / `var(--radius-3)`）
- **中型内部控件 / 规格块 / 优惠券**：`6px`（`.rounded-6` / `var(--radius-6)`）或 `8px`（`.rounded-8`）
- **所有业务楼层大卡片 / 商品卡**：统一用 `12px`（`.rounded-card` / `var(--radius-card)`）
- **半屏面板顶部 / 模态弹窗**：统一用 `18px`（`var(--sheet-radius)` / `var(--dialog-radius)`）
- **胶囊按钮 / 搜索框 / 圆形头像**：统一用 `9999px`（`.rounded-full` / `var(--radius-full)`）

---

## 四、 暗黑模式 6 条核心规则

1. **禁止写死白底与黑字**：卡片底一律用 `.bg-card`（浅色 `#FFFFFF`，夜间自动变 `#1F1F1F`），页面底一律用 `.bg-page`（浅色 `#F5F5F5`，夜间自动变 `#0C0C0C`）。
2. **整屏 16% 黑色蒙层（`NightDim`）**：`prototype-shell.html` 已在 `#app-viewport` 顶层内置 `<div class="ddmc-night-dim"></div>`。彩色（品牌绿、价格红、按钮渐变）在暗黑模式下保持原色值，靠这层 16% 全局蒙层统一柔和压暗，不要删掉它。
3. **衬底背景图/渐变必须叠 60% 压暗（`ImageDim`）**：如果页面顶部有衬在文字下面的氛围背景图，必须在图片容器内放一个 `<div class="ddmc-image-dim"></div>`（浅色透明，暗黑模式自动变为 60% 黑色遮罩）；商品图、横幅 Banner 等内容图**不加**压暗。
4. **商品图白底融合**：如果浅色下需要 `mix-blend-mode: darken`，在暗黑模式下必须切回 `normal`。
5. **分割线与外框区分**：列表分割线必须用 `var(--color-border-divider)`（夜间 `#515151`），不要误用外框 `var(--color-border-default)`（夜间 `#2D2D2D`）。
6. **优惠券本体固定浅色（对齐 `ddmc-ds` `20cd4e69`）**：所有优惠券卡片容器加上 `data-theme="light"`，使券面、面额、门槛与按钮在暗黑模式下保持清晰的浅色配色，外层页面背景照常切换为深色并由整屏 `NightDim` 统一柔和压暗。
