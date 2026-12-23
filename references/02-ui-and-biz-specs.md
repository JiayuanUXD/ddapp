# 叮咚移动端设计系统 · 基础与业务组件代码配方

> 在 `prototype-shell.html` 中编写新页面时，优先调用内置的 `DDMC.*` 辅助函数或直接复用下方标准 HTML 结构，保证视觉 100% 还原叮咚原生质感。

---

## 一、 内置 JS 辅助函数速查（`window.DDMC`）

`prototype-shell.html` 已内置以下开箱即用的渲染与交互函数：

| 调用写法 | 作用与参数说明 |
|---|---|
| `DDMC.icon(name, size, className)` | 渲染内置矢量图标。常用 `name`：`'Left 2'`, `'Right 2'`, `'Down 2'`, `'Up 2'`, `'Close'`, `'Sheet Close'`, `'Cart'`, `'Share'`, `'Star'`, `'Scanner'`, `'Search'`, `'Location'`, `'locate'`, `'Headphones'`, `'Check 1'`, `'Check 2'`, `'circle-Check'`, `'circle-Close'`, `'Bell'`, `'Settings'`, `'Filter'`, `'Refresh'`, `'Plus'`, `'Minus'`, `'More'`, `'Trash'`, `'Play'`, `'Clock'`, `'Fire'`, `'Home'`, `'Category'`, `'Recipe'`, `'User'`；`size` 支持 `12 / 16 / 24 / 32`。 |
| `DDMC.statusBar(theme, time)` | 渲染 59px 高 iOS 状态栏。`theme`: `'dark'`（浅色白底页头用深色字，夜间自动变白字）或 `'light'`（彩色/深色头图上固定白字）。 |
| `DDMC.navBar(opts)` | 渲染 44px 高二级页导航栏（已对齐 `ddmc-ds` 设计稿：32×32 点击帧、图标距屏幕边 13px、右侧图标间距 20px、左侧 `hit-area-min-e` / 右侧 `hit-area-min-y`）。`opts`: `{ appearance: 'standard' \| 'immersive', title, leftAction: 'back' \| 'close' \| 'none', onBackAttr, showCart, cartCount, onCartAttr, showShare, onShareAttr, showService, rightText, onRightTextAttr }`。 |
| `DDMC.homeIndicator(bgClass)` | 渲染 34px 高底部安全区横条（134×5px 圆角条，随主题自动变黑/白）。手机上打开时，它和 `statusBar` 会自动缩成真机的安全区高度；页面高度别写死 844px，用 `h-full` 和 `flex-1` 撑开。 |
| `DDMC.price(value, opts)` | 渲染叮咚专属拆分价格（`DdmcSans` 字体）。`opts`: `{ size: 'detail' \| 'card' \| 'compact' \| 'cart', tone: 'default' \| 'member', unit: '/份', originalPrice: '29.9', prefix: '预估到手', memberPrice: '16.8' }`。 |
| `DDMC.cartButton(opts)` | 渲染商品卡右下角超椭圆绿底加购按钮。`opts`: `{ size: 'large'(26) \| 'medium'(22) \| 'small'(18), count: 0, outOfStock: false, disabled: false, onClickAttr: 'onclick="..."' }`。 |
| `DDMC.media(key, fallbackOpts)` | 读取已内联的素材，可用键见下方「素材规范」。类目图缺失时按类目回退为 SVG，商品图缺失时使用 `DDMC.productImage(fallbackOpts)`。 |
| `DDMC.productImage(opts)` | 兜底生成高质感柔光商品图离线 SVG Data URI。`opts`: `{ glyph: '🍒', tone: 'red' \| 'green' \| 'amber' \| 'purple' \| 'blue' \| 'rose' \| 'warm', badge: '智利空运' }`。 |
| `DDMC.sceneBanner(opts)` | 生成多层渐变场景横幅 / 菜谱封面离线 SVG Data URI。`opts`: `{ glyphs: ['🥩','🥦','🍄'], tone: 'green' \| 'warm' \| 'red' \| 'gold' \| 'dark', width: 360, height: 220 }`。 |
| `DDMC.stepper(opts)` | 渲染紧凑数量步进器（`- 1 +`，`22×22px` 轻底圆角按钮）。`opts`: `{ count: 1, onMinusAttr: 'onclick="..."', onPlusAttr: 'onclick="..."' }`。 |
| `DDMC.tabBar(opts)` | 渲染一级页底部 5 格导航栏（默认紫蓝渐变「AI」球，传入 `middleTab: 'store'` 可切换为「叮咚超市」中间页签 + `HomeIndicator`）。`opts`: `{ activeKey: 'home' \| 'category' \| 'recipe' \| 'store' \| 'cart' \| 'profile', middleTab: 'ai' \| 'store', cartCount: 0, onSelectFn: 'handleTab' }`。 |
| `DDMC.richProductCard(item, opts)` | **首选电商富商卡**：`opts`: `{ layout: 'list' \| 'grid', cartCount, onAddAttr, actionHtml }`。`item` 支持 `cornerBadge`、`titleTag`、`title`、`benefit`、`tags: [{ label, tone: 'green' \| 'pink' }]`、`salesText`、`rankText`（自动渲染 TOP 榜单胶囊）、`price`、`originalPrice`、`unit`、`image`。 |
| `DDMC.promoStrip(opts)` | 渲染标准满赠/全场换购/满折活动条。`opts`: `{ tag: '满赠活动', text, actionText: '去凑单 >', onActionAttr, tone: 'red' \| 'pink' \| 'green' }`。 |
| `DDMC.vipBannerCard(opts)` | 渲染个人中心深绿渐变绿卡会员大卡（内嵌开卡礼 / ¥15 限时福利 / ¥0 免费领菜 3 张白底权益小卡）。`opts`: `{ isVip, subText, ctaText, onCtaAttr, freeVegImage }`。 |
| `DDMC.couponBelt(opts)` | 渲染个人中心/会场粉红渐变神券横条（3 张面额券 + 最高省¥66 红色 CTA）。`opts`: `{ tickets, highlightTitle, ctaText, subText, onActionAttr }`。 |
| `DDMC.toast(text, duration)` | 在手机屏幕中央弹出毛玻璃轻提示（默认 1800ms 自动消失）。 |
| `DDMC.openSheet(sheetId)` / `DDMC.closeSheet()` | 打开或关闭挂载在 `#app-sheets` 里的半屏浮层面板。重绘后弹层保持打开，需要收起时显式调用 `closeSheet()`。 |
| `data-scroll-key="<条件>"` | 写在滚动容器上的属性。底座在重绘 `#app-root` / `#app-sheets`（`innerHTML` 赋值）时自动还原滚动位置和输入焦点；key 变了就回到顶部。例：`'<div data-scroll-key="' + state.activeTab + '" class="ddmc-page-scroll bg-page">'`。切换顶部状态 Tab 时一律从头渲染。 |
| `DDMC.setupPrototype({ states, onRender, onShow })` | 注册页面状态列表（与顶部工具条「状态 Tab」自动同步），并在状态切换或数据变更时触发重绘。`onShow` 只在多页原型里用：每次从别的页面进来时执行。 |
| `DDMC.go('cart', '兜底提示')` / `DDMC.back('home', '兜底提示')` | 去另一个页面 / 返回上一页。原型里没有那个页面时弹出兜底提示，所以同一段代码单页、多页都能用。详见下方「多页串联」。 |

---

## 多页串联（`--pages`）

一个 HTML 里放多个页面，共用一块手机屏。用 `--pages home,cart,checkout` 生成；要加母版以外的页面，写成 `--pages home,group-buy=拼团页`。

```js
DDMC.definePage('group-buy', '拼团页', () => {
  // 这里就是一个场景的完整三段式代码，写法和单页完全一样
  let state = {};
  window.handleJoin = () => { /* … */ renderView(); };
  function renderView() { /* … */ }
  DDMC.setupPrototype({
    states: { default: { label: '默认态' }, joined: { label: '已参团态' }, full: { label: '满员态' } },
    onRender(name) { state = {}; renderView(); },
    onShow() { renderView(); }   // 从别的页面进来时，带入最新的购物车、地址
  });
});
```

- 内联事件只能调用 `window.handleXxx`。不同页面可以用同名函数，运行时会按当前页面切换。
- 离开页面后，它的状态和滚动位置会保留，计时器会停掉。

| 调用写法 | 作用 |
|---|---|
| `DDMC.go(id, 兜底提示, { tab, replace })` | 去另一个页面。`tab: true` 是一级页切换，清空返回路径；`replace: true` 表示不能再退回本页（例如支付后）。 |
| `DDMC.back(兜底页面, 兜底提示)` | 返回来的那一页；直接打开、没有上一页时去兜底页面。 |
| `DDMC.hasPage(id)` | 原型里有没有这个页面。用来决定跳走还是在本页打开半屏。 |
| `DDMC.tabBar(...)` | 底部导航已接好 `home / category / recipe-ai / supermarket / cart / profile`，不用自己写跳转。 |
| `DDMC.richProductCard(...)` | 有 `product-detail` 页时，点商品卡自动打开那件商品。自己拼的卡片在根节点加 `' + DDMC.productLink(item) + '`。 |
| `DDMC.cart.sync(商品数组, 本页件数)` | 每次渲染前调用一次：`state.cart = DDMC.cart.sync(PRODUCTS, state.cart)`。把本页改动写进共用购物车，并取回最新件数。商品按 `title` 合并，所以同一件商品在各页要用同一个名称和价格。 |
| `DDMC.cart.count(本页件数)` | 角标数字。单页时原样返回本页件数。 |
| `DDMC.cart.add(商品, 件数)` / `.total()` / `.lines()` | 直接增减一件商品 / 商品合计 / 全部商品。 |
| `DDMC.store.address` | 收货地址 `{ title, detail }`，首页、购物车、确认订单共用。 |
| `DDMC.store.checkout` | 去确认订单前写入 `{ items: [{ title, price, image, qty }], discount, discountLabel }`，确认页按它算金额。 |
| `DDMC.store.order` | 支付后写入 `{ no, items, amount, savings, address }`，支付结果、订单详情、订单列表读它。 |

**自检**：从头走一遍主流程，角标、件数、合计、地址在每一页都要对得上。

---

## 素材规范

- **商品图**使用 1:1 白底实拍或概念图，主体完整居中，柔光棚拍，同组视角一致。建议使用 280 × 280 WebP，单张控制在 32 KiB 内。需要还原包装、品牌和 SKU 时使用对应实拍。
- **类目图标**沿用叮咚分类素材的透明背景和安全区，尺寸 112 × 112。**活动横幅与宽幅封面**按场景裁切，单张控制在 80 KiB 内。首页两张横幅保留 540 × 320 和 540 × 170。
- **商品图可用键**：基围虾 `shrimp`、小番茄 `cherry-tomato`、小米辣椒 `chili`、山竹 `mangosteen`、杏子 `apricot`、橙 `orange`、洋葱 `onion`、火龙果 `dragonfruit`、烘焙可颂 `bakery`、牛排 `steak`、牛肉 `beef`、白菜 `cabbage`、石斑鱼 `grouper`、胡萝卜 `carrot`、茄子 `eggplant`、茼蒿 `chrysanthemum`、草莓 `strawberry`、菠菜 `spinach`、蒜苗 `garlic-sprout`、蓝莓 `blueberry`、蚕豆 `broad-bean`、西红柿 `tomato`、车厘子 `cherry`、酸奶 `yogurt`、金针菇 `enoki`、青椒 `green-pepper`、香蕉 `banana`、鸡毛菜 `greens`、鸡蛋 `egg`、元气森林气泡水 `cart-soda`、艾草精美小锤 `cart-gift`、白萝卜段 `cart-swap-1`、牛油火锅底料 `cart-swap-2`、二八酱 `cart-swap-3`、鲜切牛肉片 `cart-swap-4`。
- **图标可用键**：车厘子（带盘） `home-tab-1`、青椒（带盘） `home-tab-2`、瓶装果汁饮料 `home-tab-3`、绿色袋装食品 `home-tab-4`、三明治（带盘） `home-tab-5`、蔬菜豆制品 `cat-veg`、肉禽蛋 `cat-meat`、水产海鲜 `cat-seafood`、水果鲜花 `cat-fruit`、乳品烘焙 `cat-dairy`、熟食卤味 `cat-deli`、快手菜 `cat-quick`、粮油调味 `cat-grain`、酒水饮料 `cat-drink`、火锅到家 `cat-hotpot`、速食冻品 `cat-frozen`、个护清洁 `cat-clean`、用户头像 `user-avatar`、¥30 红包 `ad-invite`、优惠券 `ad-welfare`、果树 `ad-orchard`、小鱼 `ad-pond`、会员卡 `ad-vip`。
- **横幅可用键**：黑椒牛柳芦笋 `recipe-beef`、散养鸡头图 `home-hero`、出游食材横幅（左侧绿底可写字） `home-outing-banner`。
- 表里没有的商品用 `DDMC.productImage({ glyph, tone })` 画占位图，别拿不相干的实拍图顶替。
- **同一个列表里只用一种图**：要么全是实拍，要么全是占位图，混在一起很显眼。只缺几张时，先把商品换成表里有的。
- **菜品用成菜图，不用生食材冒充**。图库里的成菜只有 `recipe-beef`，其他菜用 `DDMC.sceneBanner({ glyphs, tone })` 画封面，食材实拍放到“用料”里。
- 场景使用 `DDMC.media('shrimp')` 这样的字面量，脚手架按引用装配，素材保存在 HTML 内。增删素材键后，运行 `python3 "<本技能目录>/scripts/new_prototype.py" --refresh-media "<原型.html>"`。自带本地图可使用图片内联脚本转成 data URI。

---

## 二、 核心业务组件标准 HTML 写法

### 1. 通用按钮（Button）
- **核心 5 档尺寸**：`ddmc-btn--xxlarge`（44px 高，**半屏面板/弹层底部确认按钮专用**，通常配 `solid`）、`ddmc-btn--xlarge`（42px 高，页面底部固定操作栏专用，配 `primary` 或 `danger`）、`ddmc-btn--large`（30px 高）、`ddmc-btn--medium`（24px 高）、`ddmc-btn--small`（20px 高）。
- **场景专用尺寸**：`ddmc-btn--coupon`（26px 高，券卡内行动按钮）、`ddmc-btn--coupon-large`（28px 高，大字券行动按钮）、`ddmc-btn--inline-small`（24px 高，说明行内紧凑操作如「使用最大优惠」「详情」）。
- **5 种变体**：`ddmc-btn--primary`（品牌绿渐变主操作）、`ddmc-btn--solid`（品牌纯色无渐变，用于半屏/弹层底部确认）、`ddmc-btn--secondary`（绿框白底）、`ddmc-btn--neutral`（灰框白底）、`ddmc-btn--danger`（红渐变抢购/支付按钮）。
```html
<!-- 页面底部固定操作栏主按钮 -->
<button type="button" class="ddmc-btn ddmc-btn--primary ddmc-btn--xlarge ddmc-btn--full" onclick="...">
  加入购物车
</button>
<!-- 半屏面板 / 弹层底部确认按钮 -->
<button type="button" class="ddmc-btn ddmc-btn--solid ddmc-btn--xxlarge ddmc-btn--full" onclick="...">
  保存并使用
</button>
<button type="button" class="ddmc-btn ddmc-btn--neutral ddmc-btn--medium" onclick="...">
  查看详情
</button>
```

### 2. 顶部搜索栏（SearchBar）
用于首页、分类页或专区页顶部，高 32px 胶囊：
```html
<div class="flex items-center gap-9 px-9 py-6 w-full">
  <div class="flex flex-1 items-center gap-9 rounded-full bg-card" style="height:var(--search-bar-input-height);padding-inline:9px 2px;">
    <span class="flex icon-primary">${DDMC.icon('Search', 16)}</span>
    <span class="type-standard-14 text-secondary flex-1 truncate">有机高山小台农芒果</span>
    <button type="button" onclick="DDMC.toast('正在搜索：有机高山小台农芒果')" class="rounded-full type-standard-14 text-inverse flex items-center justify-center shrink-0" style="width:var(--search-bar-btn-width);height:var(--search-bar-btn-height);background:var(--search-bar-btn-bg);">
      搜索
    </button>
  </div>
</div>
```

### 3. 商品卡片（ProductCard —— 双列瀑布流与单列列表）

#### (a) 双列瀑布流卡片（`grid-cols-2 gap-9`）
```html
<div class="bg-card rounded-card overflow-hidden flex flex-col">
  <!-- 1:1 商品主图容器。占位图一律内联 SVG（断网可看）：'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(SVG 字符串)，色块 + 字形即可，禁止 Unsplash 等远程地址 -->
  <div class="relative w-full" style="aspect-ratio:1/1;background:var(--cart-item-group-image-overlay);">
    <img src="data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20200%20200%22%3E%3Crect%20width%3D%22200%22%20height%3D%22200%22%20fill%3D%22%23FFE9E9%22%2F%3E%3Ctext%20x%3D%22100%22%20y%3D%22104%22%20font-size%3D%2296%22%20text-anchor%3D%22middle%22%20dominant-baseline%3D%22central%22%3E%F0%9F%8D%89%3C%2Ftext%3E%3C%2Fsvg%3E" alt="" class="w-full h-full object-cover" />
  </div>
  <!-- 信息区 -->
  <div class="p-9 flex flex-col flex-1 justify-between gap-6">
    <div class="flex flex-col gap-4">
      <p class="type-header-14 text-primary line-clamp-2">
        <span class="inline-flex items-center px-3 rounded-3 type-header-10 text-inverse" style="background:var(--title-tag-color-frenzy);margin-right:3px;">疯抢</span>
        海南树熟贵妃芒 约650g/盒
      </p>
      <span class="type-standard-11 text-tertiary truncate">皮薄核小｜果肉细腻无纤维</span>
      <!-- 营销标签行 -->
      <div class="flex flex-wrap gap-3">
        <span class="type-standard-10 px-3 rounded-3" style="background:var(--tag-bg-red-subtle);color:var(--color-price-default);border:0.5px solid var(--color-status-error-border);">特价</span>
        <span class="type-standard-10 px-3 rounded-3" style="background:var(--product-card-rank-tag-bg);color:var(--product-card-rank-tag-text);">热带水果榜 第1名</span>
      </div>
    </div>
    <!-- 底部价格 + 加购车按钮 -->
    <div class="flex items-end justify-between mt-3">
      ${DDMC.price('15.9', { size: 'card', unit: '/盒', originalPrice: '22.8' })}
      ${DDMC.cartButton({ size: 'large', count: item.cartCount, onClickAttr: `onclick="addCart('${item.id}')"` })}
    </div>
  </div>
</div>
```

#### (b) 单列横排商品卡（分类页 / 活动专场常用）
```html
<div class="bg-card rounded-card p-9 flex gap-9 items-stretch">
  <div class="relative rounded-8 overflow-hidden shrink-0" style="width:90px;height:90px;background:var(--cart-item-group-image-overlay);">
    <img src="${item.image}" alt="" class="w-full h-full object-cover" /><!-- image 字段为内联 SVG data URI，写法见双列卡示例与 03 手册§三.4 -->
  </div>
  <div class="flex flex-col flex-1 min-w-0 justify-between">
    <div class="flex flex-col gap-3">
      <p class="type-header-14 text-primary truncate">鲜活基围虾 约250g</p>
      <span class="type-standard-11 text-tertiary truncate">充氧配送｜死虾包退</span>
      <div class="flex gap-3">
        <span class="type-standard-10 px-3 rounded-3" style="background:var(--product-card-tag-blue-bg);color:var(--product-card-tag-blue-text);border:0.5px solid var(--product-card-tag-blue-border);">鲜活到家</span>
      </div>
    </div>
    <div class="flex items-end justify-between">
      ${DDMC.price('19.9', { size: 'card', unit: '/袋', memberPrice: '17.9' })}
      ${DDMC.cartButton({ size: 'medium', count: 0, onClickAttr: 'onclick="..."' })}
    </div>
  </div>
</div>
```

### 4. 数量步进器（Stepper —— 购物车与已加购态）
```html
<div class="inline-flex items-center gap-2">
  <button type="button" onclick="..." class="flex items-center justify-center rounded-3 border border-default" style="width:23px;height:23px;">
    ${DDMC.icon('Minus', 12, 'icon-primary')}
  </button>
  <span class="flex items-center justify-center type-header-12 text-primary rounded-3" style="min-width:28px;height:23px;background:var(--stepper-box-bg);">
    2
  </span>
  <button type="button" onclick="..." class="flex items-center justify-center rounded-3 border border-default" style="width:23px;height:23px;">
    ${DDMC.icon('Plus', 12, 'icon-primary')}
  </button>
</div>
```

### 5. 优惠券卡片（CouponCard —— 本体固定浅色 `data-theme="light"`）
```html
<!-- 普通优惠券（外层加 data-theme="light"，暗黑模式下保留浅色券面并由整屏 NightDim 柔和压暗） -->
<div data-theme="light" class="flex items-center rounded-8 overflow-hidden" style="min-height:var(--coupon-card-content-min-height);background:var(--coupon-card-regular-bg);border:0.5px solid var(--coupon-card-regular-border);">
  <div class="flex flex-col items-center justify-center shrink-0" style="width:var(--coupon-card-amount-width);">
    ${DDMC.price('8', { size: 'detail', tone: 'default' })}
    <span class="type-standard-11 text-price">满39元可用</span>
  </div>
  <div class="flex flex-1 min-w-0 items-center justify-between px-12 py-9" style="border-left:0.5px dashed var(--coupon-card-divider);">
    <div class="flex flex-col gap-3 min-w-0">
      <span class="type-header-14 text-primary truncate">生鲜水果专享券</span>
      <span class="type-standard-11 text-tertiary">今日 23:59 到期 · 限指定商品</span>
    </div>
    <button type="button" onclick="..." class="ddmc-btn ddmc-btn--danger ddmc-btn--coupon shrink-0">
      立即领取
    </button>
  </div>
</div>
```

### 6. 吸底操作栏（3 种标准吸底栏）

#### (a) 商详加购栏（`AddToCartBar`）
```html
<div class="flex w-full items-center gap-24 bg-card py-6 px-12 shrink-0 border-t">
  <div class="flex shrink-0 items-center gap-12">
    <button type="button" onclick="..." class="relative flex flex-col items-center hit-area-min">
      ${DDMC.icon('Cart', 24, 'icon-primary')}
      <span class="ddmc-badge absolute" style="top:-4px;right:-6px;">2</span>
    </button>
    <button type="button" onclick="..." class="relative flex flex-col items-center hit-area-min">
      ${DDMC.icon('Star', 24, favorited ? 'text-price' : 'icon-primary')}
    </button>
  </div>
  <div class="flex-1 min-w-0">
    <button type="button" onclick="..." class="ddmc-btn ddmc-btn--primary ddmc-btn--xlarge ddmc-btn--full">
      加入购物车
    </button>
  </div>
</div>
```

#### (b) 购物车/凑单结算栏（`CartSettleBar`）
```html
<div class="flex w-full items-center justify-between bg-card px-12 py-6 shrink-0 border-t">
  <button type="button" onclick="..." class="flex items-center gap-6">
    ${DDMC.icon(allChecked ? 'circle-Check' : 'Check 1', 24, allChecked ? 'icon-brand' : 'icon-tertiary')}
    <span class="type-standard-14 text-primary">全选</span>
  </button>
  <div class="flex items-center gap-9">
    <div class="flex flex-col items-end">
      <div class="flex items-baseline gap-3">
        <span class="type-standard-12 text-primary">合计:</span>
        ${DDMC.price(totalAmount, { size: 'card' })}
      </div>
      <span class="type-standard-10 text-price">已减 ¥6.00 · 优惠明细 &gt;</span>
    </div>
    <button type="button" onclick="..." class="ddmc-btn ddmc-btn--danger ddmc-btn--xlarge" style="min-width:var(--cart-settle-bar-button-width);">
      去结算(3)
    </button>
  </div>
</div>
```

### 7. 半屏浮层面板（`Sheet` —— 挂载到 `#app-sheets`，支持 `auto` / `max70` / `max85`）
```html
<div id="coupon-sheet" class="ddmc-sheet-backdrop" data-open="false" onclick="if(event.target===this)DDMC.closeSheet()">
  <div class="ddmc-sheet-panel" data-height="max85">
    <div class="ddmc-sheet-header">
      <span class="type-header-16 text-primary">优惠明细</span>
      <button type="button" class="ddmc-sheet-close" onclick="DDMC.closeSheet()" aria-label="关闭">
        ${DDMC.icon('Sheet Close', 24)}
      </button>
    </div>
    <div class="ddmc-sheet-body p-12 flex flex-col gap-9">
      <!-- 半屏浮层内容卡片 -->
    </div>
    ${DDMC.homeIndicator('bg-card')}
  </div>
</div>
```
