    // =========================================================================
    // 场景母版：search-result（搜索结果页 · 双列/单列切换 + 混排榜单促销卡 + 四维排序快筛）
    // 对应 Figma：搜索-结果页/双列商卡 (25708:91092) / 单列商卡 (25708:91178) & ddmc-ds search
    // 三段式结构：1. 数据配置区 → 2. 状态机与交互区 → 3. 独立楼层渲染区
    // =========================================================================

    // 【第 1 段：场景数据与文案配置区】
    const SCENE_CONFIG = {
      keyword: '低温酸奶',
      quickTags: [
        { key: 'all', label: '全部' },
        { key: 'zeroSugar', label: '0蔗糖' },
        { key: 'highProtein', label: '高蛋白' },
        { key: 'organic', label: '有机认证' },
        { key: 'kids', label: '宝妈严选' }
      ],
      sortTabs: [
        { key: 'default', label: '综合' },
        { key: 'sales', label: '销量' },
        { key: 'price', label: '价格' }
      ],
      rankingCard: {
        type: '人气榜',
        title: '低温酸奶热卖榜',
        subtitle: '2.1万人已回购',
        items: [
          { rank: '1', name: '简爱0%蔗糖', price: '15.9', image: DDMC.media('yogurt', { glyph: '🥛', tone: 'blue' }) },
          { rank: '2', name: '丹东红颜草莓', price: '20.9', image: DDMC.media('strawberry', { glyph: '🍓', tone: 'rose' }) },
          { rank: '3', name: '云南高山蓝莓', price: '14.8', image: DDMC.media('blueberry', { glyph: '🫐', tone: 'purple' }) }
        ]
      },
      promoCard: {
        tag: '换购专场',
        title: '乳品满39享超值换购',
        desc: '黄油可颂/鲜鸡蛋 最低¥6.9带走',
        cta: '去凑单'
      }
    };

    const SEARCH_PRODUCTS = [
      { id: 's1', title: '简爱0%蔗糖高蛋白原味酸奶 400g', benefit: '生牛乳+乳酸菌｜配料极简', tags: ['zeroSugar', 'highProtein'], sales: 4820, price: 15.9, originalPrice: '19.9', memberPrice: '14.5', unit: '/杯', rankTag: '低温酸奶榜 第1名', mktTag: '满39减8', image: DDMC.media('yogurt', { glyph: '🥛', tone: 'blue' }) },
      { id: 's2', title: '丹东红颜奶油草莓 约300g/盒', benefit: '大棚现摘｜配酸奶绝佳搭档', tags: ['kids'], sales: 3650, price: 20.9, originalPrice: '26.8', memberPrice: '18.5', unit: '/盒', rankTag: '复购热买榜 第2名', mktTag: '特价', image: DDMC.media('strawberry', { glyph: '🍓', tone: 'rose' }) },
      { id: 's3', title: '云南高山蓝莓 125g/盒(18mm+)', benefit: '花青素满满｜宝宝安心吃', tags: ['organic', 'kids', 'zeroSugar'], sales: 2910, price: 14.8, originalPrice: '21.9', memberPrice: '13.5', unit: '/盒', rankTag: '宝妈严选 TOP1', mktTag: '2件8.8折', image: DDMC.media('blueberry', { glyph: '🫐', tone: 'purple' }) },
      { id: 's4', title: '保萝工坊法国黄油可颂 4只装', benefit: '发酵黄油｜早餐配酸奶首选', tags: ['highProtein'], sales: 5120, price: 12.9, originalPrice: '16.9', memberPrice: '11.5', unit: '/袋', rankTag: '自有品牌爆款', mktTag: '满39减8', image: DDMC.media('bakery', { glyph: '🥐', tone: 'warm' }) },
      { id: 's5', title: '散养无抗可生食鲜鸡蛋 10枚', benefit: '谷物慢养｜蛋黄橘红饱满', tags: ['kids', 'highProtein'], sales: 1980, price: 16.8, originalPrice: '21.0', memberPrice: '', unit: '/盒', rankTag: '', mktTag: '换购价', image: DDMC.media('egg', { glyph: '🥚', tone: 'amber' }) },
      { id: 's6', title: '海南树熟甜橙 1kg 家庭装', benefit: '皮薄多汁｜维C满满', tags: ['organic', 'zeroSugar'], sales: 2430, price: 12.9, originalPrice: '17.9', memberPrice: '11.8', unit: '/份', rankTag: '', mktTag: '家庭囤货', image: DDMC.media('orange', { glyph: '🍊', tone: 'amber' }) }
    ];

    // 【第 2 段：状态机与交互事件区】
    let state = {
      layout: 'waterfall', // 'waterfall' | 'list'
      mixedCards: false,   // 混排榜单卡 + 促销卡（对齐 ddmc-ds mixed-grid）
      domeHero: false,     // 穹顶氛围活动头部（对齐 ddmc-ds 7b7c7ed1）
      sortBy: 'default',   // 'default' | 'sales' | 'priceAsc' | 'priceDesc'
      activeTag: 'all',
      promoOnly: false,
      emptyMode: false,
      cart: { s1: 1 }
    };

    function resetByStateName(stateName) {
      DDMC.closeSheet();
      if (stateName === 'waterfall') {
        state = { layout: 'waterfall', mixedCards: false, domeHero: false, sortBy: 'default', activeTag: 'all', promoOnly: false, emptyMode: false, cart: { s1: 1 } };
      } else if (stateName === 'mixedGrid') {
        state = { layout: 'waterfall', mixedCards: true, domeHero: false, sortBy: 'default', activeTag: 'all', promoOnly: false, emptyMode: false, cart: { s1: 1 } };
      } else if (stateName === 'domeHero') {
        state = { layout: 'waterfall', mixedCards: true, domeHero: true, sortBy: 'default', activeTag: 'all', promoOnly: false, emptyMode: false, cart: { s1: 1 } };
      } else if (stateName === 'list') {
        state = { layout: 'list', mixedCards: false, domeHero: false, sortBy: 'sales', activeTag: 'all', promoOnly: false, emptyMode: false, cart: { s1: 1, s4: 1 } };
      } else if (stateName === 'filterSheet') {
        state = { layout: 'waterfall', mixedCards: false, domeHero: false, sortBy: 'priceAsc', activeTag: 'zeroSugar', promoOnly: true, emptyMode: false, cart: { s1: 1 } };
      } else if (stateName === 'empty') {
        state = { layout: 'waterfall', mixedCards: false, domeHero: false, sortBy: 'default', activeTag: 'all', promoOnly: false, emptyMode: true, cart: {} };
      }
    }

    function getFilteredProducts() {
      if (state.emptyMode) return [];
      let list = SEARCH_PRODUCTS.filter(p => state.activeTag === 'all' || p.tags.includes(state.activeTag));
      if (state.promoOnly) list = list.filter(p => p.mktTag.includes('满') || p.mktTag.includes('特价'));
      if (state.sortBy === 'sales') list = [...list].sort((a, b) => b.sales - a.sales);
      else if (state.sortBy === 'priceAsc') list = [...list].sort((a, b) => a.price - b.price);
      else if (state.sortBy === 'priceDesc') list = [...list].sort((a, b) => b.price - a.price);
      return list;
    }

    function getCartSummary() {
      if (DDMC.hasPage('cart')) return { count: DDMC.cart.count(), total: DDMC.cart.total().toFixed(1) };
      let count = 0;
      let total = 0;
      for (const [id, qty] of Object.entries(state.cart)) {
        const item = SEARCH_PRODUCTS.find(p => p.id === id);
        if (item && qty > 0) {
          count += qty;
          total += item.price * qty;
        }
      }
      return { count, total: total.toFixed(1) };
    }

    window.handleToggleLayout = function () {
      state.layout = state.layout === 'waterfall' ? 'list' : 'waterfall';
      renderView();
    };

    window.handleSortClick = function (key) {
      if (key === 'price') {
        state.sortBy = state.sortBy === 'priceAsc' ? 'priceDesc' : 'priceAsc';
      } else {
        state.sortBy = key;
      }
      renderView();
    };

    window.handleSelectQuickTag = function (tagKey) {
      state.activeTag = tagKey;
      state.emptyMode = false;
      renderView();
    };

    window.handleTogglePromo = function () {
      state.promoOnly = !state.promoOnly;
      renderView();
    };

    window.handleAddResultCart = function (id) {
      state.cart[id] = (state.cart[id] || 0) + 1;
      renderView();
      DDMC.toast('已加入购物车');
    };

    window.handleApplyFilterSheet = function (tagKey, promoOnly) {
      state.activeTag = tagKey;
      state.promoOnly = promoOnly;
      state.emptyMode = false;
      DDMC.closeSheet();
      renderView();
    };

    window.handleBagStep = function (id, delta) {
      state.cart[id] = Math.max(0, (state.cart[id] || 0) + delta);
      renderView();
    };

    window.handleOpenBag = function () {
      if (DDMC.hasPage('cart')) DDMC.go('cart');
      else DDMC.openSheet('bag-sheet');
    };

    window.handleSubmitSearchOrder = function () {
      const summary = getCartSummary();
      if (summary.count === 0) return;
      state.paidOrder = { no: 'DD' + Date.now().toString().slice(-10), amount: summary.total, count: summary.count };
      state.cart = {};
      DDMC.closeSheet();
      renderView();
    };

    window.handleFinishSearchOrder = function () {
      state.paidOrder = null;
      renderView();
    };

    // 【第 3 段：独立楼层与半屏浮层渲染函数区】
    function renderBlockSearchResultHeader(summary) {
      if (state.domeHero) {
        return (
          '<div data-ddmc-block="SearchResultHeader" class="relative shrink-0 overflow-hidden flex flex-col">' +
            '<div class="absolute inset-0" style="background:var(--secondary-template-header-backdrop);">' +
              '<div class="ddmc-image-dim"></div>' +
            '</div>' +
            '<div class="relative flex flex-col">' +
              DDMC.statusBar('light') +
              '<div class="flex items-center gap-8 px-9 py-6">' +
                '<button type="button" onclick="DDMC.back(\'home\', \'返回搜索浮层\')" class="flex hit-area-min" aria-label="返回">' + DDMC.icon('Left 2', 24, 'icon-inverse') + '</button>' +
                '<div class="flex flex-1 items-center gap-6 rounded-full bg-card px-9" style="height:var(--search-bar-input-height);">' +
                  DDMC.icon('Search', 16, 'icon-tertiary') +
                  '<span class="inline-flex items-center gap-4 rounded-full bg-page px-8 py-2 type-header-12 text-primary">' +
                    (DDMC.store.keyword || SCENE_CONFIG.keyword) +
                    DDMC.icon('Close', 12, 'icon-tertiary') +
                  '</span>' +
                '</div>' +
                '<button type="button" onclick="handleToggleLayout()" class="px-6 py-4 rounded-6 bg-card type-standard-11 text-primary shrink-0">' + (state.layout === 'waterfall' ? '单列' : '双列') + '</button>' +
              '</div>' +
              '<div class="px-12 pb-9 pt-4 flex items-center justify-between gap-8">' +
                '<div class="flex flex-col gap-2">' +
                  '<span class="type-header-16 text-inverse">乳品鲜奶囤货专场 · 满39减8</span>' +
                  '<span class="type-standard-11 text-inverse">搜索词触发品牌穹顶氛围页，上滑可平滑收起</span>' +
                '</div>' +
                '<button type="button" onclick="handleTogglePromo()" class="ddmc-btn ddmc-btn--solid ddmc-btn--small shrink-0">只看活动</button>' +
              '</div>' +
            '</div>' +
          '</div>'
        );
      }
      return (
        '<div data-ddmc-block="SearchResultHeader" class="shrink-0 bg-card flex flex-col">' +
          DDMC.statusBar('dark') +
          '<div class="flex items-center gap-8 px-9 py-6">' +
            '<button type="button" onclick="DDMC.back(\'home\', \'返回搜索浮层\')" class="flex hit-area-min" aria-label="返回">' + DDMC.icon('Left 2', 24, 'icon-primary') + '</button>' +
            '<div class="flex flex-1 items-center gap-6 rounded-full bg-page px-9" style="height:var(--search-bar-input-height);">' +
              DDMC.icon('Search', 16, 'icon-tertiary') +
              '<span class="inline-flex items-center gap-4 rounded-full bg-card px-8 py-2 type-header-12 text-primary">' +
                (state.emptyMode ? '稀有外星水果' : DDMC.store.keyword || SCENE_CONFIG.keyword) +
                DDMC.icon('Close', 12, 'icon-tertiary') +
              '</span>' +
            '</div>' +
            '<button type="button" onclick="handleToggleLayout()" class="px-6 py-4 rounded-6 bg-page type-standard-11 text-secondary shrink-0">' + (state.layout === 'waterfall' ? '单列' : '双列') + '</button>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockSearchOrderSuccess() {
      if (!state.paidOrder) return '';
      return (
        '<div data-ddmc-block="SearchOrderSuccess" class="px-9 pt-9">' +
          '<div class="bg-card rounded-card p-16 flex flex-col items-center gap-9 text-center">' +
            DDMC.icon('circle-Check', 32, 'icon-brand') +
            '<span class="type-header-16 text-primary">下单成功，预计 29 分钟送达</span>' +
            '<div class="flex items-baseline gap-4"><span class="type-standard-12 text-secondary">共 ' + state.paidOrder.count + ' 件，实付</span>' + DDMC.price(state.paidOrder.amount, { size: 'card' }) + '</div>' +
            '<span class="type-standard-11 text-tertiary">订单号 ' + state.paidOrder.no + '</span>' +
            '<button type="button" onclick="handleFinishSearchOrder()" class="ddmc-btn ddmc-btn--secondary ddmc-btn--large">继续逛逛</button>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockFilterSort() {
      return (
        '<div data-ddmc-block="SegmentedFilterSort" class="shrink-0 bg-card border-b flex flex-col">' +
          '<div class="flex items-center justify-between px-12 py-8">' +
            SCENE_CONFIG.sortTabs.map(tab => {
              const isPrice = tab.key === 'price';
              const active = isPrice ? (state.sortBy === 'priceAsc' || state.sortBy === 'priceDesc') : state.sortBy === tab.key;
              const arrow = isPrice ? (state.sortBy === 'priceAsc' ? ' ↑' : state.sortBy === 'priceDesc' ? ' ↓' : ' ⇅') : '';
              return '<button type="button" onclick="handleSortClick(\'' + tab.key + '\')" class="' + (active ? 'type-header-14 text-brand' : 'type-standard-14 text-secondary') + '">' + tab.label + arrow + '</button>';
            }).join('') +
            '<button type="button" onclick="handleTogglePromo()" class="' + (state.promoOnly ? 'type-header-14 text-brand' : 'type-standard-14 text-secondary') + '">仅看促销</button>' +
            '<button type="button" onclick="DDMC.openSheet(\'filter-sheet\')" class="flex items-center gap-2 type-standard-14 text-secondary">' + DDMC.icon('Filter', 16, 'icon-secondary') + '筛选</button>' +
          '</div>' +
          '<div class="flex items-center gap-6 px-9 pb-8 overflow-x-auto">' +
            SCENE_CONFIG.quickTags.map(t => {
              const active = state.activeTag === t.key;
              return '<button type="button" onclick="handleSelectQuickTag(\'' + t.key + '\')" class="rounded-full px-12 py-3 shrink-0 ' + (active ? 'type-header-11 text-brand bg-brand-subtle' : 'type-standard-11 text-secondary bg-page') + '" style="' + (active ? 'border:0.5px solid var(--color-border-brand);' : '') + '">' + t.label + '</button>';
            }).join('') +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockProductResults(items) {
      if (items.length === 0) {
        return (
          '<div data-ddmc-block="SearchEmptyState" class="p-16 flex flex-col gap-12">' +
            '<div class="bg-card rounded-card p-24 flex flex-col items-center gap-8 text-center">' +
              '<span class="type-header-16 text-primary">未找到相关商品</span>' +
              '<span class="type-standard-12 text-tertiary">换个关键词试试，或看看大家都在买的热销好物</span>' +
              '<button type="button" onclick="handleSelectQuickTag(\'all\')" class="ddmc-btn ddmc-btn--primary ddmc-btn--large">恢复搜索「' + SCENE_CONFIG.keyword + '」</button>' +
            '</div>' +
            '<span class="type-header-14 text-primary">为您推荐热销酸奶</span>' +
            '<div class="grid grid-cols-2 gap-9">' +
              SEARCH_PRODUCTS.slice(0, 2).map(renderWaterfallCard).join('') +
            '</div>' +
          '</div>'
        );
      }
      if (state.layout === 'list') {
        return (
          '<div data-ddmc-block="ProductList" class="p-9 flex flex-col gap-9">' +
            items.map(item => (
              '<div class="bg-card rounded-card p-9 flex gap-9 items-stretch">' +
                '<div class="relative rounded-8 overflow-hidden shrink-0" style="width:96px;height:96px;background:var(--cart-item-group-image-overlay);">' +
                  '<img src="' + item.image + '" alt="" class="w-full h-full object-cover" />' +
                '</div>' +
                '<div class="flex flex-col flex-1 min-w-0 justify-between">' +
                  '<div class="flex flex-col gap-3">' +
                    '<p class="type-header-14 text-primary line-clamp-2">' + item.title + '</p>' +
                    '<span class="type-standard-11 text-tertiary truncate">' + item.benefit + '</span>' +
                    '<div class="flex flex-wrap gap-3">' +
                      '<span class="type-standard-10 px-3 rounded-3" style="background:var(--tag-bg-red-subtle);color:var(--color-price-default);">' + item.mktTag + '</span>' +
                      (item.rankTag ? '<span class="type-standard-10 px-3 rounded-3" style="background:var(--product-card-rank-tag-bg);color:var(--product-card-rank-tag-text);">' + item.rankTag + '</span>' : '') +
                    '</div>' +
                  '</div>' +
                  '<div class="flex items-end justify-between">' +
                    DDMC.price(item.price, { size: 'card', unit: item.unit, originalPrice: item.originalPrice, memberPrice: item.memberPrice }) +
                    DDMC.cartButton({ size: 'medium', count: state.cart[item.id] || 0, onClickAttr: 'onclick="handleAddResultCart(\'' + item.id + '\')"' }) +
                  '</div>' +
                '</div>' +
              '</div>'
            )).join('') +
          '</div>'
        );
      }
      if (state.mixedCards) {
        const first = items[0] ? renderWaterfallCard(items[0]) : '';
        const rest = items.slice(1).map(renderWaterfallCard).join('');
        return (
          '<div data-ddmc-block="ProductWaterfall" class="p-9 flex flex-col gap-9">' +
            '<div class="rounded-card p-12 flex items-center justify-between gap-9" style="background:var(--search-promotion-card-exchange-bg);border:0.5px solid var(--color-status-error-border);">' +
              '<div class="flex flex-col gap-3 min-w-0">' +
                '<div class="flex items-center gap-4">' +
                  '<span class="px-4 py-2 rounded-3 type-header-10 text-inverse" style="background:var(--color-price-default);">' + SCENE_CONFIG.promoCard.tag + '</span>' +
                  '<span class="type-header-14 text-primary truncate">' + SCENE_CONFIG.promoCard.title + '</span>' +
                '</div>' +
                '<span class="type-standard-11 text-secondary truncate">' + SCENE_CONFIG.promoCard.desc + '</span>' +
              '</div>' +
              '<button type="button" onclick="handleTogglePromo()" class="ddmc-btn ddmc-btn--danger ddmc-btn--medium shrink-0">' + SCENE_CONFIG.promoCard.cta + '</button>' +
            '</div>' +
            '<div class="grid grid-cols-2 gap-9">' +
              first +
              renderSearchRankingCard() +
              rest +
            '</div>' +
          '</div>'
        );
      }
      return (
        '<div data-ddmc-block="ProductWaterfall" class="p-9 grid grid-cols-2 gap-9">' +
          items.map(renderWaterfallCard).join('') +
        '</div>'
      );
    }

    function renderSearchRankingCard() {
      const rc = SCENE_CONFIG.rankingCard;
      return (
        '<div class="rounded-card p-9 flex flex-col justify-between gap-8" style="background:var(--search-content-ranking-background);border:0.5px solid var(--color-border-default);">' +
          '<div class="flex flex-col gap-3">' +
            '<span class="inline-flex self-start px-4 py-2 rounded-3 type-header-10 text-member-gold" style="background:var(--product-card-rank-tag-bg);">' + rc.type + '</span>' +
            '<span class="type-header-14 text-primary">' + rc.title + '</span>' +
            '<span class="type-standard-11 text-tertiary">' + rc.subtitle + '</span>' +
          '</div>' +
          '<div class="flex flex-col gap-6">' +
            rc.items.map(it => (
              '<div class="flex items-center gap-6 bg-card rounded-6 p-4">' +
                '<span class="type-header-11 text-member-gold shrink-0">TOP' + it.rank + '</span>' +
                '<img src="' + it.image + '" alt="" class="rounded-4 object-cover shrink-0" style="width:32px;height:32px;" />' +
                '<div class="flex flex-col min-w-0 flex-1">' +
                  '<span class="type-standard-11 text-primary truncate">' + it.name + '</span>' +
                  DDMC.price(it.price, { size: 'compact' }) +
                '</div>' +
              '</div>'
            )).join('') +
          '</div>' +
          '<button type="button" onclick="handleSortClick(\'sales\')" class="ddmc-btn ddmc-btn--secondary ddmc-btn--medium ddmc-btn--full">看完整榜单</button>' +
        '</div>'
      );
    }

    function renderWaterfallCard(item) {
      return (
        '<div class="bg-card rounded-card overflow-hidden flex flex-col">' +
          '<div class="relative w-full" style="aspect-ratio:1/1;background:var(--cart-item-group-image-overlay);">' +
            '<img src="' + item.image + '" alt="" class="w-full h-full object-cover" />' +
          '</div>' +
          '<div class="p-9 flex flex-col flex-1 justify-between gap-6">' +
            '<div class="flex flex-col gap-4">' +
              '<p class="type-header-14 text-primary line-clamp-2">' + item.title + '</p>' +
              '<span class="type-standard-11 text-tertiary truncate">' + item.benefit + '</span>' +
              '<div class="flex flex-wrap gap-3">' +
                '<span class="type-standard-10 px-3 rounded-3" style="background:var(--tag-bg-red-subtle);color:var(--color-price-default);">' + item.mktTag + '</span>' +
                (item.rankTag ? '<span class="type-standard-10 px-3 rounded-3" style="background:var(--product-card-rank-tag-bg);color:var(--product-card-rank-tag-text);">' + item.rankTag + '</span>' : '') +
              '</div>' +
            '</div>' +
            '<div class="flex items-end justify-between mt-3">' +
              DDMC.price(item.price, { size: 'card', unit: item.unit, originalPrice: item.originalPrice }) +
              DDMC.cartButton({ size: 'large', count: state.cart[item.id] || 0, onClickAttr: 'onclick="handleAddResultCart(\'' + item.id + '\')"' }) +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderSheets(summary) {
      const bag = SEARCH_PRODUCTS.filter(p => state.cart[p.id] > 0);
      document.getElementById('app-sheets').innerHTML =
        '<div id="filter-sheet" class="ddmc-sheet-backdrop" data-open="false" onclick="if(event.target===this)DDMC.closeSheet()">' +
          '<div class="ddmc-sheet-panel" data-height="auto">' +
            '<div class="ddmc-sheet-header border-b"><span class="type-header-16 text-primary">全部筛选</span><button type="button" class="ddmc-sheet-close" onclick="DDMC.closeSheet()" aria-label="关闭">' + DDMC.icon('Sheet Close', 24) + '</button></div>' +
            '<div class="ddmc-sheet-body p-12 flex flex-col gap-12 bg-card">' +
              '<div class="flex flex-col gap-8">' +
                '<span class="type-header-14 text-primary">核心卖点属性</span>' +
                '<div class="flex flex-wrap gap-6">' +
                  SCENE_CONFIG.quickTags.map(t =>
                    '<button type="button" onclick="handleSelectQuickTag(\'' + t.key + '\')" class="rounded-full px-12 py-6 ' + (state.activeTag === t.key ? 'type-header-12 text-brand bg-brand-subtle' : 'type-standard-12 text-secondary bg-page') + '">' + t.label + '</button>'
                  ).join('') +
                '</div>' +
              '</div>' +
              '<div class="flex items-center gap-12 pt-8 border-t">' +
                '<button type="button" onclick="handleApplyFilterSheet(\'all\', false)" class="ddmc-btn ddmc-btn--neutral ddmc-btn--xxlarge flex-1">重置</button>' +
                '<button type="button" onclick="DDMC.closeSheet()" class="ddmc-btn ddmc-btn--solid ddmc-btn--xxlarge flex-1">查看 ' + getFilteredProducts().length + ' 件商品</button>' +
              '</div>' +
            '</div>' +
            DDMC.homeIndicator('bg-card') +
          '</div>' +
        '</div>' +
        '<div id="bag-sheet" class="ddmc-sheet-backdrop" data-open="false" onclick="if(event.target===this)DDMC.closeSheet()">' +
          '<div class="ddmc-sheet-panel" data-height="auto">' +
            '<div class="ddmc-sheet-header border-b"><span class="type-header-16 text-primary">购物车（' + summary.count + ' 件）</span><button type="button" class="ddmc-sheet-close" onclick="DDMC.closeSheet()" aria-label="关闭">' + DDMC.icon('Sheet Close', 24) + '</button></div>' +
            '<div class="ddmc-sheet-body p-16 flex flex-col gap-12 bg-card">' +
              bag.map(item => (
                '<div class="flex items-center gap-9">' +
                  '<img src="' + item.image + '" alt="" class="rounded-8 shrink-0 object-cover" style="width:48px;height:48px;" />' +
                  '<div class="flex flex-col gap-4 flex-1 min-w-0">' +
                    '<span class="type-header-12 text-primary truncate">' + item.title + '</span>' +
                    DDMC.price(item.price, { size: 'compact', unit: item.unit }) +
                  '</div>' +
                  DDMC.stepper({
                    count: state.cart[item.id],
                    onMinusAttr: 'onclick="handleBagStep(\'' + item.id + '\', -1)"',
                    onPlusAttr: 'onclick="handleBagStep(\'' + item.id + '\', 1)"'
                  }) +
                '</div>'
              )).join('') +
              (bag.length ? '' : '<span class="type-standard-14 text-tertiary text-center p-24">购物车空了，先去加购几件</span>') +
              '<button type="button" onclick="handleSubmitSearchOrder()" ' + (summary.count === 0 ? 'disabled' : '') + ' class="ddmc-btn ddmc-btn--solid ddmc-btn--xxlarge ddmc-btn--full">提交订单 · ¥' + summary.total + '</button>' +
            '</div>' +
            DDMC.homeIndicator('bg-card') +
          '</div>' +
        '</div>';
    }

    function renderView(openSheetId) {
      state.cart = DDMC.cart.sync(SEARCH_PRODUCTS, state.cart);
      const items = getFilteredProducts();
      const summary = getCartSummary();
      document.getElementById('app-root').innerHTML =
        renderBlockSearchResultHeader(summary) +
        renderBlockFilterSort() +
        '<div data-scroll-key="' + [state.layout, state.sortBy, state.activeTag, state.promoOnly, state.emptyMode].join('-') + '" class="ddmc-page-scroll bg-page">' +
          renderBlockSearchOrderSuccess() +
          renderBlockProductResults(items) +
        '</div>' +
        '<div data-ddmc-block="FloatingCartBar" class="shrink-0 bg-card border-t px-12 py-6 flex items-center justify-between">' +
          '<div class="flex items-center gap-8">' +
            '<span class="relative flex">' + DDMC.icon('Cart', 24, 'icon-primary') + (summary.count > 0 ? '<span class="ddmc-badge absolute" style="top:-4px;right:-6px;">' + summary.count + '</span>' : '') + '</span>' +
            DDMC.price(summary.total, { size: 'card' }) +
          '</div>' +
          '<button type="button" onclick="handleOpenBag()" ' + (summary.count === 0 ? 'disabled' : '') + ' class="ddmc-btn ddmc-btn--primary ddmc-btn--large">去购物车(' + summary.count + ')</button>' +
        '</div>' +
        DDMC.homeIndicator('bg-card');

      renderSheets(summary);
      if (openSheetId) setTimeout(() => DDMC.openSheet(openSheetId), 30);
    }

    DDMC.setupPrototype({
      states: {
        waterfall:   { label: '双列瀑布流商卡态' },
        mixedGrid:   { label: '混排榜单促销态' },
        domeHero:    { label: '穹顶氛围活动页态' },
        list:        { label: '单列商卡销量排序态' },
        filterSheet: { label: '筛选半屏面板展开态' },
        empty:       { label: '无结果兜底推荐态' }
      },
      onRender(stateName) {
        resetByStateName(stateName);
        renderView(stateName === 'filterSheet' ? 'filter-sheet' : '');
      },
      onShow() {
        renderView();
      }
    });
