    // =========================================================================
    // 场景母版：supermarket（叮咚超市一级频道页 · 分类吸顶 + 精选轮播头图 + 双列商品流）
    // 对应 Figma：叮咚超市首页 (27004:54862) / 分类吸顶 (27004:54446) & ddmc-ds supermarket
    // 三段式结构：1. 数据配置区 → 2. 状态机与交互区 → 3. 独立楼层渲染区
    // =========================================================================

    // 【第 1 段：场景数据与文案配置区】
    const SCENE_CONFIG = {
      title: '叮咚超市',
      subtitle: '生活好物，一站到家',
      categories: [
        { id: 'recommend', name: '推荐', icon: DDMC.media('cat-drink', { glyph: '🛒', tone: 'green' }), subs: ['全部', '当季尝鲜', '回购榜', '新品'] },
        { id: 'drinks', name: '饮品', icon: DDMC.media('cart-soda', { glyph: '🥤', tone: 'blue' }), subs: ['全部', '果汁饮料', '茶饮料', '碳酸饮料', '气泡水'] },
        { id: 'snacks', name: '零食', icon: DDMC.media('bakery', { glyph: '🥐', tone: 'warm' }), subs: ['全部', '烘焙糕点', '坚果炒货', '膨化食品'] },
        { id: 'instant', name: '速食', icon: DDMC.media('cat-quick', { glyph: '🍜', tone: 'amber' }), subs: ['全部', '火锅底料', '自热食品', '即食汤包'] },
        { id: 'care', name: '洗护', icon: DDMC.media('cat-clean', { glyph: '🧴', tone: 'purple' }), subs: ['全部', '衣物清洁', '个人护理', '纸品湿巾'] }
      ],
      heroSlides: [
        { id: 'hero-1', tag: '超市爆款', title: '叮咚V5 HPP 鲜榨海南甜橙汁 750ml', desc: '冷压锁鲜 · 配料只有甜橙', price: '24.9', unit: '/瓶', image: DDMC.media('orange', { glyph: '🍊', tone: 'amber' }) },
        { id: 'hero-2', tag: '回购TOP1', title: '元气森林白桃味苏打气泡水 480ml*6', desc: '0糖0脂0卡 · 冰镇更爽口', price: '26.9', unit: '/组', image: DDMC.media('cart-soda', { glyph: '🍑', tone: 'blue' }) }
      ]
    };

    const SUPERMARKET_PRODUCTS = [
      { id: 'sm-1', cat: 'drinks', sub: '气泡水', cornerBadge: '热卖', titleTag: '超市直采', title: '元气森林白桃味苏打气泡水 480ml', benefit: '0糖0脂0卡 | 整箱囤货更划算', tags: [{ label: '满59减10', tone: 'pink' }, { label: '冰镇直达', tone: 'green' }], rankText: '碳酸气泡榜第1名', price: '5.5', originalPrice: '6.8', unit: '/瓶', image: DDMC.media('cart-soda', { glyph: '🥤', tone: 'blue' }) },
      { id: 'sm-2', cat: 'snacks', sub: '烘焙糕点', cornerBadge: '新品', titleTag: '自有品牌', title: '保萝工坊法国黄油可颂 4只装', benefit: '发酵黄油 | 早餐下午茶首选', tags: [{ label: '2件8.8折', tone: 'pink' }], rankText: '超市烘焙榜第1名', price: '12.9', originalPrice: '16.9', unit: '/袋', image: DDMC.media('bakery', { glyph: '🥐', tone: 'warm' }) },
      { id: 'sm-3', cat: 'drinks', sub: '果汁饮料', cornerBadge: '', titleTag: 'V5定制', title: '鲜榨海南甜橙维C果汁 300ml', benefit: 'NFC非浓缩还原 | 每瓶约3颗橙', tags: [{ label: '特价', tone: 'pink' }, { label: '冷链配送', tone: 'green' }], rankText: '', price: '9.9', originalPrice: '13.9', unit: '/瓶', image: DDMC.media('orange', { glyph: '🍊', tone: 'amber' }) },
      { id: 'sm-4', cat: 'snacks', sub: '烘焙糕点', cornerBadge: '回购', titleTag: '', title: '简爱0%蔗糖高蛋白原味酸奶 400g', benefit: '生牛乳+乳酸菌 | 家庭分享装', tags: [{ label: '满59减10', tone: 'pink' }], rankText: '低温乳品榜第1名', price: '15.9', originalPrice: '19.9', unit: '/杯', image: DDMC.media('yogurt', { glyph: '🥛', tone: 'blue' }) },
      { id: 'sm-5', cat: 'instant', sub: '火锅底料', cornerBadge: '', titleTag: '热销', title: '麻婆风味牛油锅底', benefit: '牛油醇厚 | 在家涮火锅', tags: [{ label: '换购好物', tone: 'pink' }], rankText: '', price: '14.9', originalPrice: '19.9', unit: '/袋', image: DDMC.media('cart-swap-2', { glyph: '🍲', tone: 'red' }) },
      { id: 'sm-6', cat: 'care', sub: '个人护理', cornerBadge: '囤货', titleTag: '', title: '艾草养生小锤 1个', benefit: '轻敲肩颈 | 居家放松', tags: [{ label: '满59减10', tone: 'pink' }], rankText: '个人护理榜第1名', price: '16.8', originalPrice: '22.9', unit: '/个', image: DDMC.media('cart-gift', { glyph: '🌿', tone: 'purple' }) }
    ];

    // 【第 2 段：状态机与交互事件区】
    let state = {
      activeCat: 'recommend',
      activeSub: '全部',
      stickyMode: false,
      heroIndex: 0,
      cart: { 'sm-1': 2, 'sm-2': 1 }
    };

    function resetByStateName(stateName) {
      DDMC.closeSheet();
      if (stateName === 'stickyTabs') {
        state = { activeCat: 'drinks', activeSub: '气泡水', stickyMode: true, heroIndex: 0, cart: { 'sm-1': 2, 'sm-2': 1 } };
      } else if (stateName === 'drinks') {
        state = { activeCat: 'drinks', activeSub: '全部', stickyMode: false, heroIndex: 1, cart: { 'sm-1': 2, 'sm-3': 1 } };
      } else {
        state = { activeCat: 'recommend', activeSub: '全部', stickyMode: false, heroIndex: 0, cart: { 'sm-1': 2, 'sm-2': 1 } };
      }
    }

    function getCartSummary() {
      let count = 0;
      let total = 0;
      for (const [id, qty] of Object.entries(state.cart)) {
        const item = SUPERMARKET_PRODUCTS.find(p => p.id === id);
        if (item && qty > 0) {
          count += qty;
          total += parseFloat(item.price) * qty;
        }
      }
      return { count, total: total.toFixed(1), gap: Math.max(0, 59 - total).toFixed(1) };
    }

    function getFilteredProducts() {
      let list = state.activeCat === 'recommend'
        ? SUPERMARKET_PRODUCTS
        : SUPERMARKET_PRODUCTS.filter(p => p.cat === state.activeCat);
      if (state.activeSub !== '全部') {
        const subFiltered = list.filter(p => p.sub === state.activeSub);
        if (subFiltered.length > 0) list = subFiltered;
      }
      return list;
    }

    window.handleSmCat = function (id) {
      state.activeCat = id;
      state.activeSub = '全部';
      renderView();
    };

    window.handleSmSub = function (sub) {
      state.activeSub = sub;
      renderView();
    };

    window.handleSmNextHero = function () {
      state.heroIndex = (state.heroIndex + 1) % SCENE_CONFIG.heroSlides.length;
      renderView();
    };

    window.handleSmAdd = function (id) {
      state.cart[id] = (state.cart[id] || 0) + 1;
      renderView();
      DDMC.toast('已加入超市购物袋');
    };

    window.handleSmQty = function (id, delta) {
      const next = (state.cart[id] || 0) + delta;
      if (next <= 0) delete state.cart[id];
      else state.cart[id] = next;
      renderView();
    };

    window.handleSmCheckout = function () {
      const summary = getCartSummary();
      if (summary.count === 0) return;
      DDMC.closeSheet();
      if (DDMC.hasPage('cart')) {
        DDMC.go('cart');
        return;
      }
      state.cart = {};
      renderView();
      DDMC.toast('已提交超市订单 ¥' + summary.total);
    };

    // 【第 3 段：独立楼层与半屏浮层渲染函数区】
    function renderBlockSupermarketHeader() {
      const activeCatObj = SCENE_CONFIG.categories.find(c => c.id === state.activeCat) || SCENE_CONFIG.categories[0];
      return (
        '<div data-ddmc-block="SupermarketHeader" class="shrink-0 bg-card flex flex-col border-b">' +
          DDMC.statusBar('dark') +
          '<div class="flex items-center justify-between px-12 pt-4 pb-8">' +
            '<div class="flex items-baseline gap-6">' +
              '<span class="type-header-20 text-primary">' + SCENE_CONFIG.title + '</span>' +
              '<span class="type-standard-11 text-brand">' + SCENE_CONFIG.subtitle + '</span>' +
            '</div>' +
            '<button type="button" onclick="DDMC.openSheet(\'sm-bag-sheet\')" class="flex items-center gap-4 px-9 py-4 rounded-full bg-brand-subtle type-header-11 text-brand">' +
              DDMC.icon('Search', 12, 'icon-brand') + '<span>满59减10</span>' +
            '</button>' +
          '</div>' +
          '<div class="flex items-center gap-12 px-12 pb-6 overflow-x-auto">' +
            SCENE_CONFIG.categories.map(c => {
              const active = state.activeCat === c.id;
              return (
                '<button type="button" onclick="handleSmCat(\'' + c.id + '\')" class="relative pb-6 shrink-0 ' + (active ? 'type-header-14 text-brand' : 'type-standard-14 text-secondary') + '">' +
                  c.name +
                  (active ? '<span class="absolute bottom-0 left-0 right-0 rounded-full bg-brand" style="height:2px;"></span>' : '') +
                '</button>'
              );
            }).join('') +
          '</div>' +
          (state.stickyMode
            ? '<div class="flex items-center gap-6 px-12 pb-8 overflow-x-auto">' +
                activeCatObj.subs.map(s => {
                  const active = state.activeSub === s;
                  return '<button type="button" onclick="handleSmSub(\'' + s + '\')" class="rounded-full px-9 py-3 shrink-0 ' + (active ? 'bg-brand text-inverse type-header-11' : 'bg-page text-secondary type-standard-11') + '">' + s + '</button>';
                }).join('') +
              '</div>'
            : '') +
        '</div>'
      );
    }

    function renderBlockSupermarketHero() {
      const slide = SCENE_CONFIG.heroSlides[state.heroIndex];
      return (
        '<div data-ddmc-block="SupermarketHero" class="px-9 pt-9">' +
          '<div class="relative rounded-card overflow-hidden p-12 flex items-center justify-between gap-9" style="background:var(--secondary-template-header-backdrop);">' +
            '<div class="ddmc-image-dim"></div>' +
            '<div class="relative flex flex-col gap-6 flex-1 min-w-0">' +
              '<div class="flex items-center gap-6">' +
                '<span class="px-6 py-2 rounded-full bg-card type-header-10 text-brand">' + slide.tag + '</span>' +
                '<button type="button" onclick="handleSmNextHero()" class="type-standard-10 text-inverse">切换精选 (' + (state.heroIndex + 1) + '/' + SCENE_CONFIG.heroSlides.length + ') &gt;</button>' +
              '</div>' +
              '<span class="type-header-16 text-inverse line-clamp-2">' + slide.title + '</span>' +
              '<span class="type-standard-11 text-inverse">' + slide.desc + '</span>' +
              '<div class="flex items-center justify-between pt-4">' +
                '<span class="px-8 py-3 rounded-full bg-card type-price-16 text-price">¥' + slide.price + '<span class="type-standard-10 text-tertiary">' + slide.unit + '</span></span>' +
                '<button type="button" onclick="handleSmAdd(\'sm-1\')" class="ddmc-btn ddmc-btn--solid ddmc-btn--medium">立即加购</button>' +
              '</div>' +
            '</div>' +
            '<div class="relative rounded-8 overflow-hidden bg-card shrink-0" style="width:92px;height:92px;">' +
              '<img src="' + slide.image + '" alt="" class="w-full h-full object-cover" />' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockSupermarketCategories() {
      return (
        '<div data-ddmc-block="SupermarketCategories" class="px-9 pt-9">' +
          '<div class="bg-card rounded-card p-12 grid grid-cols-5 gap-6">' +
            SCENE_CONFIG.categories.map(c => {
              const active = state.activeCat === c.id;
              return (
                '<button type="button" onclick="handleSmCat(\'' + c.id + '\')" class="flex flex-col items-center gap-4">' +
                  '<div class="rounded-full overflow-hidden flex items-center justify-center ' + (active ? 'bg-brand-subtle' : 'bg-page') + '" style="width:44px;height:44px;' + (active ? 'border:1px solid var(--color-border-brand);' : '') + '">' +
                    '<img src="' + c.icon + '" alt="" class="w-full h-full object-cover" />' +
                  '</div>' +
                  '<span class="' + (active ? 'type-header-11 text-brand' : 'type-standard-11 text-primary') + '">' + c.name + '</span>' +
                '</button>'
              );
            }).join('') +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockSupermarketFeed() {
      const items = getFilteredProducts();
      const summary = getCartSummary();
      return (
        '<div data-ddmc-block="SupermarketFeed" class="p-9 flex flex-col gap-9">' +
          DDMC.promoStrip({
            tag: '超市满减',
            text: parseFloat(summary.gap) > 0 ? '再买 ¥' + summary.gap + ' 可享满59减10' : '已满59元，结算立减 ¥10.0',
            actionText: '看购物袋 >',
            onActionAttr: 'onclick="DDMC.openSheet(\'sm-bag-sheet\')"',
            tone: parseFloat(summary.gap) > 0 ? 'red' : 'green'
          }) +
          '<div class="grid grid-cols-2 gap-8">' +
            items.map(item => DDMC.richProductCard(item, {
              layout: 'grid',
              cartCount: state.cart[item.id] || 0,
              onAddAttr: 'onclick="handleSmAdd(\'' + item.id + '\')"'
            })).join('') +
          '</div>' +
        '</div>'
      );
    }

    function renderSheets() {
      const summary = getCartSummary();
      const entries = Object.entries(state.cart).map(([id, qty]) => ({
        item: SUPERMARKET_PRODUCTS.find(p => p.id === id),
        qty
      })).filter(e => e.item && e.qty > 0);

      document.getElementById('app-sheets').innerHTML =
        '<div id="sm-bag-sheet" class="ddmc-sheet-backdrop" data-open="false" onclick="if(event.target===this)DDMC.closeSheet()">' +
          '<div class="ddmc-sheet-panel" data-height="max70">' +
            '<div class="ddmc-sheet-header border-b"><span class="type-header-16 text-primary">叮咚超市购物袋（' + summary.count + '件）</span><button type="button" class="ddmc-sheet-close" onclick="DDMC.closeSheet()" aria-label="关闭">' + DDMC.icon('Sheet Close', 24) + '</button></div>' +
            '<div class="ddmc-sheet-body p-12 flex flex-col gap-9 bg-page">' +
              entries.map(({ item, qty }) => (
                '<div class="bg-card rounded-card p-9 flex items-center justify-between gap-9">' +
                  '<img src="' + item.image + '" alt="" class="rounded-6 object-cover shrink-0" style="width:48px;height:48px;" />' +
                  '<div class="flex flex-col flex-1 min-w-0 gap-3">' +
                    '<span class="type-header-14 text-primary truncate">' + item.title + '</span>' +
                    DDMC.price(item.price, { size: 'compact' }) +
                  '</div>' +
                  DDMC.stepper({
                    count: qty,
                    onMinusAttr: 'onclick="handleSmQty(\'' + item.id + '\', -1)"',
                    onPlusAttr: 'onclick="handleSmQty(\'' + item.id + '\', 1)"'
                  }) +
                '</div>'
              )).join('') +
              '<div class="bg-card rounded-card p-12 flex items-center justify-between">' +
                '<span class="type-standard-12 text-secondary">预估小计（' + (parseFloat(summary.gap) > 0 ? '还差¥' + summary.gap + '减10' : '已立减¥10') + '）</span>' +
                DDMC.price(summary.total, { size: 'card' }) +
              '</div>' +
              '<button type="button" onclick="handleSmCheckout()" class="ddmc-btn ddmc-btn--solid ddmc-btn--xxlarge ddmc-btn--full">去结算（¥' + summary.total + '）</button>' +
            '</div>' +
            DDMC.homeIndicator('bg-card') +
          '</div>' +
        '</div>';
    }

    function renderView(openSheetId) {
      state.cart = DDMC.cart.sync(SUPERMARKET_PRODUCTS, state.cart);
      const summary = getCartSummary();
      document.getElementById('app-root').innerHTML =
        renderBlockSupermarketHeader() +
        '<div data-scroll-key="' + state.activeCat + '-' + state.activeSub + '" class="ddmc-page-scroll bg-page">' +
          (state.stickyMode ? '' : renderBlockSupermarketHero() + renderBlockSupermarketCategories()) +
          renderBlockSupermarketFeed() +
        '</div>' +
        DDMC.tabBar({ activeKey: 'store', middleTab: 'store', cartCount: DDMC.cart.count(summary.count) });

      renderSheets();
      if (openSheetId) setTimeout(() => DDMC.openSheet(openSheetId), 30);
    }

    DDMC.setupPrototype({
      states: {
        default:    { label: '超市首页首屏态' },
        stickyTabs: { label: '分类吸顶二级筛选态' },
        drinks:     { label: '饮品专场筛选态' },
        bagSheet:   { label: '超市购物袋半屏态' }
      },
      onRender(stateName) {
        resetByStateName(stateName);
        renderView(stateName === 'bagSheet' ? 'sm-bag-sheet' : '');
      },
      onShow() {
        renderView();
      }
    });
