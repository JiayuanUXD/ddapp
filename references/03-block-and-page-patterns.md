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
- 挂载在 `#app-sheets` 中，高 `max85`（85% 屏高）、`max70`（70% 屏高，适合券详情/追加商品/购物袋）或 `auto`（25%~85% 自适应），顶部 54px 标题栏 + 右上角关闭按钮。

---

## 二、 22 大高频页面场景楼层配方与专属红线

> 以下 22 大场景已与 `ddmc-ds` 全链路 26 页对齐，沉淀为 `assets/scenes/<scene>.js` 1:1 黄金设计稿母版（其中今日疯抢/满减凑单/新品时令沿用 `promo-venue` 变体，历史优惠券与购物车凑单分别合入 `coupons` 与 `coupon-gather`），执行 `python3 scripts/new_prototype.py <页面名> --scene <scene>` 即可克隆并在其上做差量修改。

| 场景类型（`--scene`） | 推荐骨架 | 从上到下标准楼层序列（`data-ddmc-block`） | 必备多状态（`states`）与真交互 | 场景专属红线（Anti-Patterns） |
|---|---|---|---|---|
| **1. 主题大促 / 品类专场页**<br>`--scene promo-venue` | 二级页（氛围绿渐变） | `PromoHeroBanner` → `CouponBelt` → `FlashSaleSwimlane` → `CategoryTabs` → `ProductWaterfall` + `CartSettleBar` | `default` / `claimed` / `freeShipping` / `discountSheet` / `soldOut`；领券真实筛选、加购实时算门槛 | 禁止遗漏 `ddmc-image-dim`；禁止未达门槛谎称已抵扣 |
| **2. 商品详情页（PDP）**<br>`--scene product-detail` | 二级页（`immersive` 沉浸页头） | `ProductGallery` → `ProductSummary`（心智腰封+多规格+价格+真诚卡）→ `BundleBuyCard` → `QualityTraceability` → `PromoAndServiceBar` → `ReviewArea` + `AddToCartBar` | `default` / `couponSheet` / `bundleBuy` / `addSuccessSheet` / `outOfStock`；切规格变价、加购弹搭配弹窗 | 禁止用白底 `standard` 页头割裂首屏主图；禁止加购按钮随页面滚走 |
| **3. 首页 / 改版主频道**<br>`--scene home` | 一级页（底部 5 格 `TabBar`） | `HomeHeader`（薄荷顶栏+位置搜索+6频道吸顶Tab）→ `HomeIconGrid`（三行15格双屏金刚位）→ `HomePromoBanner` → `HomeTodayFrenzy` → `ProductWaterfall` | `default` / `scrolled` / `iconSwiped` / `couponModal` / `promoDialog` / `addressSheet`；切频道、切地址更新顶栏、翻页三行金刚位 | 禁止缺少底部 `TabBar`；禁止金刚位超过 5 列挤压换行 |
| **4. 分类导购页**<br>`--scene category` | 一级页（固定头部+双栏独立滚动） | `CategoryHeader`（搜索+一级横滑/聚合面板）→ `CategoryView`（左85px二级导航 + 右三级胶囊+单列流） | `default` / `subCategoryExpanded` / `categoryPanel` / `bundleSheet`；左栏切类目、三级展开 | **严禁左右双栏共用同一个外层滚动条**（必须各自 `overflow-y: auto`） |
| **5. 购物车页**<br>`--scene cart` | 一级页（吸底结算+`TabBar`） | `CartHeader`（购物车/我常买切换）→ `CartItemGroup`（满减凑单条+勾选+步进器）+ `CartSettleBar` | `default` / `frequentBuy` / `estimateSheet` / `addonSheet` / `empty`；勾选/步进实时重算合计与满减 | 禁止勾选/步进只改数量不重算底部合计；禁止缺少空车兜底态 |
| **6. 提单 / 确认订单页**<br>`--scene checkout` | 二级页（氛围绿渐变） | `CheckoutAddressDelivery`（上门/自提+送达时间）→ `OrderItemCorridor` → `CheckoutMemberCard` → `CheckoutPriceDetail` + `CheckoutPayBar` | `default` / `selfPickup` / `timeSheet` / `remarkSheet` / `paySuccess`；勾选绿卡/余额实时改实付 | 禁止勾选绿卡或余额后底部待支付总价不变；禁止遗漏 `ddmc-image-dim` |
| **7. 订单履约 / 详情页**<br>`--scene order-detail` | 二级页（`standard` 白底顶栏） | `DeliveryMapHero`（可选展开）→ `OrderStatusHeader` → `OrderRiderPanel` → `OrderItemList` → `OrderInfoRows` | `sorting` / `delivering` / `mapExpanded` / `orderList`；展开收起地图、催单、申请售后弹窗 | 禁止待分拣态错误展示骑手配送中面板；禁止售后入口仅弹 Toast |
| **8. 个人中心 / 客服 / 券**<br>`--scene profile` | 一级页（底部 5 格 `TabBar`） | `ProfileHeader`（会员/非会员大卡）→ `ProfileBenefitBar` → `ProfileOrderBelt` → `ProfileServiceGrid` | `nonMember` / `vipMember` / `couponList` / `serviceHelp`；支持站内切优惠券与客服子页 | 禁止会员态与非会员态文案混用；禁止点击优惠券数字无跳转响应 |
| **9. 搜索浮层 & 联想页**<br>`--scene search-overlay` | 二级页（`standard` + 软键盘） | `SearchHeader`（商品/菜谱Tab+输入框）→ `SearchHistory` → `SearchDiscover` → `SearchHotRankBelt` 或 `SearchSuggestList` + `VirtualKeyboard` | `default` / `typing` / `historyCleared` / `keyboardHidden`；换一换刷新词组、输入出实时联想 | 禁止清空历史无二次确认；禁止输入态仍把热搜榜盖在联想词之上 |
| **10. 搜索结果页**<br>`--scene search-result` | 二级页（固定头部+排序吸顶） | `SearchResultHeader`（词胶囊+单双列切换）→ `SegmentedFilterSort`（综合/销量/价格/筛选+快筛胶囊）→ `ProductWaterfall`（含混排榜单卡/促销卡）/`ProductList` + `FloatingCartBar` | `waterfall` / `mixedGrid` / `domeHero` / `list` / `filterSheet` / `empty`；点销量/价格**真实重排数组**、混排榜单/促销卡、单双列无缝切换、去购物车半屏改数量并提交订单 | 禁止点击排序按钮仅变高亮但不重排列表；禁止无结果态留白无推荐 |
| **11. 灵魂菜谱 & AI饮食管家**<br>`--scene recipe-ai` | 二级页（沉浸封面 / 对话流） | `RecipeHeroCover`（视频封面+灵魂食材条）→ `RecipeMetaHeader` → `IngredientChecklist` → `CookingSteps` + `RecipeBuyBar`（支持切 `AiButlerChat`） | `recipeDetail` / `ingredientCustom` / `aiButler` / `nutritionSheet`；勾选食材实时重算一键买齐总价 | 禁止封面图白字缺少 `--soul-recipe-cover-dim-gradient` 压暗；禁止勾选食材不重算总价 |
| **12. 绿卡会员主页**<br>`--scene vip-club` | 二级页（`standard` 白底顶栏） | `VipHeroCard`（绿卡金卡+省钱计算器入口）→ `VipFreeVegGrid`（今日0元领菜）→ `VipCouponList`（每周专享神券） | `default` / `calculatorSheet` / `freeVegClaimed` / `vipCouponClaimed`；领菜/领券状态即时反馈 | 禁止绿卡页面使用大面积价格红抢夺品牌绿与会员金主视觉 |
| **13. 我的优惠券 / 领券页**<br>`--scene coupons` | 二级页（`standard` + 吸底福利栏） | `CouponCenterHeader`（未使用/历史Tab+兑换入口）→ `CouponCenterList`（满减/折扣/膨胀券+规则展开）+ `CouponCenterFooter` | `unused` / `expandSheet` / `redeemSheet` / `history`；神券免费膨胀改面额、兑换码真增券 | 禁止历史已用/过期券仍显示红色高亮价格；半屏确认按钮须用 `solid + xxlarge` |
| **14. 订单列表页**<br>`--scene order-list` | 二级页（`standard` + 搜索+四Tab） | `OrderListHeader`（搜索框+全部/待支付/待收货/待评价）→ `OrderCardList`（多图订单卡+状态按钮） | `all` / `pendingPay` / `pendingReceive` / `pendingReview`；去支付半屏完成状态流转、再来一单加车 | 禁止不同订单状态共用同一组操作按钮；待评价空态须给引导按钮 |
| **15. 商品评价详情页**<br>`--scene product-reviews` | 二级页（`standard` + 吸底加购栏） | `ReviewFilterHeader`（好评率+筛选胶囊）→ `ReviewFeedList`（晒图/品鉴官/回复/点赞）+ `BottomActionBar` | `all` / `withPhoto` / `good` / `writeSheet`；点筛选胶囊真过滤、点赞改计数、写评价插入列表 | 禁止点击「有图」不滤掉无图评价；禁止吸底加购栏随内容滚动消失 |
| **16. 消息中心页**<br>`--scene message-center` | 二级页（`standard` 白底顶栏） | `MessageCenterHeader`（未读计数+全部已读+开启通知条+4类入口）→ `MessageList`（消息红点卡片） | `default` / `allRead` / `logisticsOnly` / `detailSheet`；点全部已读清红点、点消息消减未读并弹详情 | 禁止点全部已读后角标不归零；关闭通知条须真移除横幅 |
| **17. 选择收货地址页**<br>`--scene address-select` | 二级页（`standard` + 城市搜索栏） | `AddressHeader`（城市+地址搜索+新增入口）→ `AddressSectionList`（当前定位+我的地址+附近推荐） | `default` / `homeSelected` / `searching` / `addSheet`；选地址改勾选、新增地址写入列表 | 禁止「暂未开通」地址可被选中；搜索框输入须实时过滤列表 |
| **18. 联系客服中心页**<br>`--scene customer-service` | 二级页（氛围渐变/绿卡金双皮肤） | `ServiceCenterHeader`（问候+8格服务工具）→ `ServiceCenterBody`（进行中工单+4类FAQ手风琴）+ `ServiceCenterFooter` | `regular` / `member` / `faqOrder` / `chatSheet`；点工具/客服开会话半屏、FAQ手风琴展开 | 禁止氛围头图缺少 `ddmc-image-dim`；普通态与绿卡会员态服务时间勿混用 |
| **19. 品质之爱频道页**<br>`--scene quality-love` | 二级页（氛围绿渐变沉浸页头） | `QualityChannelHeader`（品控溯源入口+5大专题横滑）→ `QualityChannelFeed`（品类胶囊+严选商卡流） | `organic` / `seafood` / `clean` / `traceSheet`；切专题/品类真实筛选、溯源认证半屏 | 禁止遗漏 `ddmc-image-dim`；泳道横排小商卡宽度对齐 112px 规范 |
| **20. 叮咚超市频道页**<br>`--scene supermarket` | 一级页（`TabBar` 切 `middleTab:'store'`） | `SupermarketHeader`（标题+分类吸顶+二级胶囊）→ `SupermarketHero`（轮播精选头图）→ `SupermarketCategories` → `SupermarketFeed` | `default` / `stickyTabs` / `drinks` / `bagSheet`；切类目与二级胶囊、轮播切换、购物袋 `max70` 半屏 | 禁止遗漏 `middleTab:'store'`；吸顶态隐藏头图与宫格以留足商品流空间 |
| **21. 支付结果页（翻牌版）**<br>`--scene payment-result` | 二级页（氛围绿/绿卡金双皮肤） | `PaymentResultHeader`（下单成功+追加入口）→ `PaymentBenefitBar`（本单已省/积分）→ `PaymentFlipReward`（翻牌领神券）→ `ProductWaterfall` | `guest` / `member` / `flipped` / `appendSheet`；真实点击翻牌开奖、免运费追加商品半屏 | 禁止翻牌点击只弹 Toast 不展示中奖券面；翻出券卡须固定浅色 `data-theme="light"` |
| **22. 优惠券/购物车凑单页**<br>`--scene coupon-gather` | 二级页（`standard` + 吸底预估到手栏） | `PromoGatherHeader`（固定浅色券卡或促销进度条+排序）→ `ProductWaterfall` + `PromoGatherFooter` | `couponGather` / `cartGather` / `thresholdMet` / `detailSheet`；加购实时重算「还差/已减」金额、券详情 `max70` 半屏、确认汇总后提交订单 | 禁止未达门槛谎称已抵扣；券卡容器须带 `data-theme="light"` |

---

## 三、 创造新楼层（Custom Blocks）的设计法则

> 整个页面都是新的（没有命中上面任何场景）时，先按 `references/04-directions-and-review.md` 出 2～3 个布局方向，选定后再写楼层。

当用户的文字需求包含上述固定模块之外的**全新业务区块**（如：拼团进度卡、盲盒抽奖区、饮食打卡日历、AI 营养师对话卡、新品试用申领卡）时，按以下 6 步编写新代码：

1. **外层容器统一规整**：
   - 卡片式楼层：`data-ddmc-block="CustomBlockName" class="bg-card rounded-card p-12 mx-9 flex flex-col gap-9"`；
   - 通栏式楼层：`data-ddmc-block="CustomBlockName" class="w-full px-9 flex flex-col gap-9"`。
2. **内部头部（Header）统一用「左主标题 + 右辅助入口」**：
   - 左侧：`type-header-16 text-primary` + 可选小标签（`rounded-3 px-4 py-2 type-standard-10`）；
   - 右侧：`type-standard-12 text-tertiary flex items-center gap-2` + `${DDMC.icon('Right 2', 12, 'icon-tertiary')}`。
3. **色彩克制**：
   - 每个卡片内部最多出现 **1 种强调色**（生鲜/健康/会员用品牌绿 `var(--color-brand-default)` 或会员绿 `var(--color-member-default)`；秒杀/价格/满减用价格红 `var(--color-price-default)`；榜单/尊享权益用会员金 `var(--color-member-gold)` 或榜单金 `var(--product-card-rank-tag-text)`）。
4. **页面级防误用与图片兜底策略**：
   - **单页操作栏不重复**（对齐 `ddmc-ds` `design-checks.ts`）：同一页面或同一半屏面板内，同名页头/页脚/吸底操作栏（`*Header / *Footer / *SettleBar / *PayBar / *ActionBar / *TabBar / *InputBar`）只放 1 个；横向泳道商卡宽度优先对齐 `112px` 规范；半屏/弹层底部主确认按钮统一用 `.ddmc-btn--solid.ddmc-btn--xxlarge`。
   - 原型是发给别人、双击就能打开的单文件，**不能依赖网络**：商品图优先用 `DDMC.media('键')` 的实拍图（生成时已放进文件，可用键见 `references/02-ui-and-biz-specs.md`「素材规范」），图库没有的才用 `DDMC.productImage` 占位；不要写 Unsplash 等远程地址，断网时会全部空白。
   - 用户另外给了产品图时，先压到合适体积（单张 500 KB 以内、宽不超过 1200px，照片优先 JPEG、需要透明的用 WebP），再转成 Base64 内联，同样不要留外链。
   - 给图片父容器设好 `aspect-ratio` 与 `background: var(--cart-item-group-image-overlay)` 浅灰底，防止加载或占位差异导致布局跳动。
5. **把关键信息画出来**（整页都是新的时必做，一页只做一处）：
   - 找到这一页最想让人一眼看懂的那件事（还差几户成团、哪几样快过期、送到哪了），画成它在生活里的样子：拼团是一辆还空着两格的菜车，临期食材是冰箱里的三层搁板。只写数字或列表，页面就和别的页面没有区别。
   - 图里用真实数据：格子数、亮着的部分跟着状态变，用户自己的那一份有标记，能点的直接点开。
   - 高度不超过第一屏的四分之一，旁边仍有一句说清结论的文字；主要列表和主按钮留在第一屏里。
   - 用 `div`、图标和商品实拍拼，颜色走设计变量，深色下也要看得清。
6. **选项旁直接写结果**：让人选档位、方案、时段时，每个选项上就写选了会怎样（“明早 7 点到 · 免运费”“季卡 ¥12 · 本单先省 ¥6.5”），不用点了才知道。
