# 叮咚移动端设计系统 · 页面骨架与典型场景装配蓝图

> 当用户用自然语言描述一个移动端页面、活动或功能诉求时，先对照本手册锁定**顶层页面骨架（Template）**与**楼层序列（Blocks）**，再编写具体 HTML 代码。每个业务楼层根节点必须加上 `data-ddmc-block="<楼层英文名>"` 属性，以支持查看器顶部工具栏的「楼层轮廓」高亮。

---

## 一、 三种标准页面骨架（Templates）

### 1. 一级常驻页骨架（`PrimaryTemplate`）
适用于：**首页、分类页、吃什么/菜谱频道、购物车主 Tab、个人中心**。
- **结构**：顶部 `StatusBar` → 可滚动内容区 `.ddmc-page-scroll`（可选顶部氛围底图 + `ddmc-image-dim`） → 可选吸底栏（如购物车结算栏） → 底部 5 格 `TabBar`（44px 高） + `HomeIndicator`（34px 高）。

### 2. 二级详情/活动/交易页骨架（`SecondaryTemplate`）
适用于：**商品详情、大促/主题活动会场、确认订单（提单）、订单详情、会员开通页、榜单页、搜索结果页**。
- **三种页头模式**：
  1. **标准白底页头（`standard`）**：顶部固定 `bg-card`，内含 `DDMC.statusBar('dark')` + `DDMC.navBar({ appearance: 'standard', title: '...' })`。
  2. **沉浸式主图页头（`immersive`，商详页常用）**：可滚动区从屏幕最顶部（y=0）开始画大图；状态栏与 `DDMC.navBar({ appearance: 'immersive' })` 绝对定位叠在顶部（`absolute inset-x-0 top-0 z-sticky`），背后衬一层顶部压暗渐变 `background: var(--secondary-template-header-scrim)`。
  3. **氛围绿渐变页头（`immersive + headerBackdrop`，提单页/活动页常用）**：在可滚动内容区顶部放一个高 `196px` 的绝对定位背景层 `background: var(--secondary-template-header-backdrop)`（并叠一层 `<div class="ddmc-image-dim"></div>`），上面顺排 `DDMC.statusBar('light')` + `DDMC.navBar({ appearance: 'immersive', title: '...' })` + 内容卡片。

### 3. 半屏面板浮层骨架（`SheetTemplate`）
适用于：**优惠明细、领券面板、规格选择、配送时段选择、收货地址选择、规则说明**。
- 挂载在 `#app-sheets` 中，高 `max85`（85% 屏幕高）或 `auto`（25%~85% 自适应），顶部 54px 标题栏 + 右上角关闭按钮。

---

## 二、 8 大高频页面场景楼层配方

| 场景类型 | 推荐骨架 | 从上到下标准楼层序列（`data-ddmc-block`） | 必备交互与多状态（`states`） |
|---|---|---|---|
| **1. 主题大促 / 品类专场页**<br>（如：夏季西瓜节、火锅季、夜宵专场） | 二级页（氛围渐变或标准页头） | `PromoHeroBanner`（头图+活动规则入口）→ `CouponBelt`（横滑或单张专场神券）→ `FlashSaleSwimlane`（限时疯抢横滑）→ `CategoryTabs`（吸顶锚点分类）→ `ProductWaterfall`（双列或单列商品流） + 底部悬浮购物车条 | - **状态**：`default`（活动进行中）、`claimed`（已领券态）、`soldOut`（爆品抢光态）、`ruleSheet`（规则弹窗打开态）<br>- **交互**：领券变“已领取”、点商品加购底部角标+1并算凑单差额 |
| **2. 商品详情页（PDP）** | 二级页（`immersive` 沉浸页头） | `ProductGallery`（主图+角标）→ `ProductSummary`（心智腰封+价格+规格+标题+卖点）→ `PromoBar`（促销领券行）→ `ServiceBar`（配送/保障）→ `ReviewArea`（好评率+精选评价）→ `SoulRecipe`（推荐做法）→ `IngredientNutrition`（配料/营养表）→ `RichTextDetail` + 吸底 `BottomActionBar` | - **状态**：`default`（默认可买）、`viewCoupons`（打开优惠面板）、`otherSpec`（切换规格）、`outOfStock`（缺货态）<br>- **交互**：加购角标+1、收藏红星切换、点促销打开优惠半屏面板 |
| **3. 首页 / 频道页** | 一级页（含顶部氛围头图） | `HomeHeader`（定位栏+热词搜索栏）→ `HomeBanner` → `HomeIconGrid`（5列金刚位）→ `HomeTodayFrenzy`（今日疯抢倒计时+三列品）→ `HomeFeatures`（品质之爱瓷片）→ `ProductWaterfall`（双列猜你喜欢） | - **状态**：`default`（默认）、`locationSheet`（切换地址弹层）<br>- **交互**：分类筛选切换、商品加购角标联动 |
| **4. 分类导购页** | 一级页（固定头部+双栏独立滚动） | `CategoryHeader`（搜索栏+横向一级圆图标分类）→ `CategoryView`（左栏 85px 宽二级导航 `#F3F3F3` + 右栏三级胶囊筛选条 + 单列商品流） | - **状态**：`default`（推荐分类）、`filtered`（按价格/销量排序态）、`empty`（筛选无结果态）<br>- **交互**：点击左侧类目切换右侧商品、点击加购 |
| **5. 购物车页** | 一级页或二级页 | `CartHeader`（站点提示+满减凑单进度条）→ `CartItemGroup`（勾选框+商品图+规格+价格+步进器）→ `DividerTitle`（猜你喜欢）→ `ProductWaterfall` + 吸底 `CartSettleBar` | - **状态**：`default`（有商品已凑满）、`needMore`（差X元免运费）、`detailSheet`（优惠明细弹窗）、`empty`（空车态）<br>- **交互**：勾选/全选实时重算合计金额、步进器加减数量 |
| **6. 提单 / 确认订单页** | 二级页（`immersive` + 绿渐变背景） | `PageNotice`（顶部温馨提示条）→ `CheckoutAddressDelivery`（送货上门/自提 Tab + 地址 + 送达时间）→ `OrderItemCorridor`（横排商品小图泳道）→ `CheckoutMemberCard`（绿卡开通勾选卡）→ `CheckoutPriceDetail`（商品金额/运费/优惠券/余额开关/小计） + 吸底 `CheckoutPayBar` | - **状态**：`default`（送货上门+勾选绿卡）、`selfPickup`（站点自提态）、`timeSheet`（选择配送时段弹层）<br>- **交互**：切换上门/自提、勾选绿卡或余额实时改变底部待支付总价 |
| **7. 订单履约 / 详情页** | 二级页 | `PageNotice` → `OrderStatusHeader`（大字状态+详细信息）→ `OrderRiderPanel`（配送员/站点卡片+联系按钮）→ `OrderActionBar`（快捷操作按钮组）→ `OrderItem`（商品清单+实付小计）→ `OrderInfoRows`（订单编号/时间/地址） | - **状态**：`delivering`（配送中）、`completed`（已送达）、`refundSheet`（申请售后弹层） |
| **8. 个人中心 / 会员中心页** | 一级页或二级页 | `ProfileHeader`（头像+会员年限角标+绿卡开通大卡+省钱计算器/三张权益子卡）→ `ProfileBenefitBar`（优惠券/积分/余额 4 等分数字栏）→ `ProfileOrderBelt`（5 格订单入口+履约跟踪条）→ `ProfileServiceGrid`（常用功能宫格） | - **状态**：`default`（待开通/续费态）、`vipActive`（已开通尊享态）、`savingSheet`（省钱账单明细弹层） |

---

## 三、 创造新楼层（Custom Blocks）的设计法则

当用户的文字需求包含上述固定模块之外的**全新业务区块**（如：拼团进度卡、盲盒抽奖区、饮食打卡日历、AI 营养师对话卡、新品试用申领卡）时，按以下 4 步编写新代码：

1. **外层容器统一规整**：
   - 卡片式楼层：`data-ddmc-block="CustomBlockName" class="bg-card rounded-card p-12 mx-9 flex flex-col gap-9"`；
   - 通栏式楼层：`data-ddmc-block="CustomBlockName" class="w-full px-9 flex flex-col gap-9"`。
2. **内部头部（Header）统一用「左主标题 + 右辅助入口」**：
   - 左侧：`type-header-16 text-primary` + 可选小标签（`rounded-3 px-4 py-2 type-standard-10`）；
   - 右侧：`type-standard-12 text-tertiary flex items-center gap-2` + `${DDMC.icon('Right 2', 12, 'icon-tertiary')}`。
3. **色彩克制**：
   - 每个卡片内部最多出现 **1 种强调色**（生鲜/健康/会员用品牌绿 `var(--color-brand-default)` 或会员绿 `var(--color-member-default)`；秒杀/价格/满减用价格红 `var(--color-price-default)`；榜单/尊享权益用会员金 `var(--color-member-gold)` 或榜单金 `#955931`）。
4. **图片兜底策略**：
   - 原型是发给别人、双击就能打开的单文件，**不能依赖网络**：图片一律用内联 SVG 占位（`data:image/svg+xml;charset=utf-8,` + `encodeURIComponent` 过的字形与色块，写法见 `demo-fresh-fruit-prototype.html` 的 `image:` 字段），不要写 Unsplash 等远程地址；断网时远程图会全部空白。
   - 用户另外给了产品图时，先压到合适体积（单张 500 KB 以内、宽不超过 1200px，照片优先 JPEG、需要透明的用 WebP），再转成 Base64 内联，同样不要留外链。
   - 给图片父容器设好 `aspect-ratio` 与 `background: var(--cart-item-group-image-overlay)` 浅灰底，防止加载或占位差异导致布局跳动。
