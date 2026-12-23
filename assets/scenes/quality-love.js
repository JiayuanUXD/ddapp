    // =========================================================================
    // 场景母版：quality-love（品质之爱频道 · 有机汇/配料干净/低GI 品质选品 + 溯源认证）
    // 对应 Figma：品质之爱频道页 (25699:23339) & ddmc-ds quality-love
    // 三段式结构：1. 数据配置区 → 2. 状态机与交互区 → 3. 独立楼层渲染区
    // =========================================================================

    // 【第 1 段：场景数据与文案配置区】
    const SCENE_CONFIG = {
      title: '叮咚买菜 · 品质之爱',
      subtitle: '7+1 道品控标准 · 配料表干净看得见',
      topics: [
        { id: 'organic', label: '有机汇', icon: DDMC.media('home-tab-2', { glyph: '🌿', tone: 'green' }) },
        { id: 'china', label: '寻味中国', icon: DDMC.media('home-tab-1', { glyph: '🏮', tone: 'red' }) },
        { id: 'clean', label: '配料干净', icon: DDMC.media('home-tab-4', { glyph: '✨', tone: 'blue' }) },
        { id: 'lowgi', label: '低卡减脂', icon: DDMC.media('home-tab-5', { glyph: '🥗', tone: 'green' }) },
        { id: 'aus', label: '澳洲直达', icon: DDMC.media('home-tab-3', { glyph: '🥩', tone: 'amber' }) }
      ],
      categories: [
        { id: 'all', label: '精选推荐' },
        { id: 'organic', label: '有机/0系列' },
        { id: 'seafood', label: '安心水产' },
        { id: 'produce', label: '严选果蔬' },
        { id: 'dairy', label: '清洁乳品' }
      ]
    };

    const QUALITY_PRODUCTS = [
      { id: 'ql-1', topic: 'organic', cat: 'dairy', title: '有机 A2 β-酪蛋白鲜牛奶 950ml', highlight: '4.0g 优质乳蛋白 · 一码有机溯源', bullets: ['原生高钙', '0添加蔗糖', '牧场直供'], rankBadge: '有机乳品榜 第1名', price: 24.9, originalPrice: '29.9', unit: '/瓶', image: DDMC.media('yogurt', { glyph: '🥛', tone: 'blue' }) },
      { id: 'ql-2', topic: 'organic', cat: 'produce', title: '崇明生态基地有机菠菜 300g', highlight: '0农药残留检测 · 当日现采', bullets: ['国家有机认证', '嫩叶少梗', '清甜无涩'], rankBadge: '有机叶菜榜 第1名', price: 8.9, originalPrice: '11.9', unit: '/袋', image: DDMC.media('spinach', { glyph: '🥬', tone: 'green' }) },
      { id: 'ql-3', topic: 'clean', cat: 'seafood', title: '鲜活充氧大基围虾 约250g', highlight: '无药残快检合格 · 活虾到家', bullets: ['源头直采', '死虾包退', '肉质Q弹'], rankBadge: '品质水产 TOP1', price: 22.8, originalPrice: '28.0', unit: '/袋', image: DDMC.media('shrimp', { glyph: '🦐', tone: 'rose' }) },
      { id: 'ql-4', topic: 'clean', cat: 'produce', title: '云南高山花青素有机蓝莓 125g', highlight: '18mm+ 脆甜大果 · 果粉完整', bullets: ['低GI水果', '零农残', '宝宝爱吃'], rankBadge: '严选鲜果 TOP2', price: 16.8, originalPrice: '22.9', unit: '/盒', image: DDMC.media('blueberry', { glyph: '🫐', tone: 'purple' }) },
      { id: 'ql-5', topic: 'aus', cat: 'organic', title: '澳洲谷饲120天原切西冷牛排 200g', highlight: '配料只有牛肉 · 0拼接0腌制', bullets: ['原切整块', '冷链锁鲜', '煎烤俱佳'], rankBadge: '清洁配料榜 第1名', price: 39.9, originalPrice: '49.9', unit: '/盒', image: DDMC.media('steak', { glyph: '🥩', tone: 'red' }) },
      { id: 'ql-6', topic: 'lowgi', cat: 'produce', title: '山东自然熟千禧小番茄 500g', highlight: '自然挂果成熟 · 甜酸黄金比', bullets: ['低卡轻食', '薄皮爆汁', '维生素C丰富'], rankBadge: '', price: 11.9, originalPrice: '15.9', unit: '/盒', image: DDMC.media('cherry-tomato', { glyph: '🍅', tone: 'red' }) }
    ];

    // 【第 2 段：状态机与交互事件区】
    let state = {
      activeTopic: 'organic',
      activeCat: 'all',
      cart: { 'ql-1': 1, 'ql-3': 1 }
    };

    function resetByStateName(stateName) {
      DDMC.closeSheet();
      if (stateName === 'seafood') {
        state = { activeTopic: 'clean', activeCat: 'seafood', cart: { 'ql-3': 1 } };
      } else if (stateName === 'clean') {
        state = { activeTopic: 'clean', activeCat: 'all', cart: { 'ql-1': 1 } };
      } else {
        state = { activeTopic: 'organic', activeCat: 'all', cart: { 'ql-1': 1, 'ql-3': 1 } };
      }
    }

    function getCartCount() {
      return Object.values(state.cart).reduce((s, n) => s + n, 0);
    }

    function getFilteredProducts() {
      if (state.activeCat !== 'all') {
        return QUALITY_PRODUCTS.filter(p => p.cat === state.activeCat);
      }
      const byTopic = QUALITY_PRODUCTS.filter(p => p.topic === state.activeTopic);
      return byTopic.length >= 2 ? [...byTopic, ...QUALITY_PRODUCTS.filter(p => p.topic !== state.activeTopic)] : QUALITY_PRODUCTS;
    }

    window.handleQualityTopic = function (id) {
      state.activeTopic = id;
      state.activeCat = 'all';
      renderView();
    };

    window.handleQualityCat = function (id) {
      state.activeCat = id;
      renderView();
    };

    window.handleQualityAdd = function (id) {
      state.cart[id] = (state.cart[id] || 0) + 1;
      renderView();
      DDMC.toast('已加入购物车');
    };

    // 【第 3 段：独立楼层与半屏浮层渲染函数区】
    function renderBlockQualityChannelHeader() {
      return (
        '<div data-ddmc-block="QualityChannelHeader" class="relative shrink-0 overflow-hidden flex flex-col">' +
          '<div class="absolute inset-0" style="background:var(--secondary-template-header-backdrop);">' +
            '<div class="ddmc-image-dim"></div>' +
          '</div>' +
          '<div class="relative flex flex-col">' +
            DDMC.statusBar('light') +
            DDMC.navBar({
              appearance: 'immersive',
              title: SCENE_CONFIG.title,
              onBackAttr: 'onclick="DDMC.back(\'home\', \'返回首页\')"',
              showShare: true,
              onShareAttr: 'onclick="DDMC.toast(\'分享品质之爱频道\')"',
              showCart: true,
              cartCount: DDMC.cart.count(getCartCount()),
              onCartAttr: 'onclick="DDMC.go(\'cart\', \'前往购物车（' + getCartCount() + '件）\')"'
            }) +
            '<div class="px-12 pb-8 flex items-center justify-between gap-8">' +
              '<span class="type-standard-12 text-inverse">' + SCENE_CONFIG.subtitle + '</span>' +
              '<button type="button" onclick="DDMC.openSheet(\'trace-sheet\')" class="px-8 py-3 rounded-full bg-card type-header-11 text-brand shrink-0">品控溯源 &gt;</button>' +
            '</div>' +
            '<div class="flex items-center gap-8 px-12 pb-12 overflow-x-auto">' +
              SCENE_CONFIG.topics.map(t => {
                const active = state.activeTopic === t.id;
                return (
                  '<button type="button" onclick="handleQualityTopic(\'' + t.id + '\')" class="flex flex-col items-center gap-4 px-8 py-6 rounded-card shrink-0 ' + (active ? 'bg-card' : 'bg-brand-subtle') + '" style="min-width:68px;">' +
                    '<img src="' + t.icon + '" alt="" class="rounded-full object-cover" style="width:36px;height:36px;" />' +
                    '<span class="' + (active ? 'type-header-11 text-brand' : 'type-standard-11 text-primary') + '">' + t.label + '</span>' +
                  '</button>'
                );
              }).join('') +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockQualityChannelFeed() {
      const items = getFilteredProducts();
      return (
        '<div data-ddmc-block="QualityChannelFeed" class="flex flex-col gap-9 p-9">' +
          '<div class="flex items-center gap-6 overflow-x-auto">' +
            SCENE_CONFIG.categories.map(c => {
              const active = state.activeCat === c.id;
              return '<button type="button" onclick="handleQualityCat(\'' + c.id + '\')" class="rounded-full px-12 py-4 shrink-0 ' + (active ? 'bg-brand text-inverse type-header-12' : 'bg-card text-secondary type-standard-12') + '">' + c.label + '</button>';
            }).join('') +
          '</div>' +
          items.map(item => (
            '<div class="bg-card rounded-card p-12 flex gap-12 items-stretch">' +
              '<div class="relative rounded-8 overflow-hidden shrink-0" style="width:108px;height:108px;background:var(--cart-item-group-image-overlay);">' +
                '<img src="' + item.image + '" alt="" class="w-full h-full object-cover" />' +
                '<span class="absolute top-0 left-0 px-4 py-2 rounded-3 bg-brand text-inverse type-header-10">品质严选</span>' +
              '</div>' +
              '<div class="flex flex-col flex-1 min-w-0 justify-between gap-6">' +
                '<div class="flex flex-col gap-4">' +
                  '<p class="type-header-14 text-primary line-clamp-2">' + item.title + '</p>' +
                  '<span class="type-standard-11 text-brand truncate">' + item.highlight + '</span>' +
                  '<div class="flex flex-wrap gap-3">' +
                    item.bullets.map(b => '<span class="px-4 py-2 rounded-3 bg-brand-subtle text-member-text type-standard-10">' + b + '</span>').join('') +
                  '</div>' +
                  (item.rankBadge ? '<span class="self-start px-4 py-2 rounded-3 type-standard-10" style="background:var(--product-card-rank-tag-bg);color:var(--product-card-rank-tag-text);">' + item.rankBadge + '</span>' : '') +
                '</div>' +
                '<div class="flex items-end justify-between">' +
                  DDMC.price(item.price, { size: 'card', unit: item.unit, originalPrice: item.originalPrice }) +
                  DDMC.cartButton({ size: 'large', count: state.cart[item.id] || 0, onClickAttr: 'onclick="handleQualityAdd(\'' + item.id + '\')"' }) +
                '</div>' +
              '</div>' +
            '</div>'
          )).join('') +
        '</div>'
      );
    }

    function renderSheets() {
      document.getElementById('app-sheets').innerHTML =
        '<div id="trace-sheet" class="ddmc-sheet-backdrop" data-open="false" onclick="if(event.target===this)DDMC.closeSheet()">' +
          '<div class="ddmc-sheet-panel" data-height="auto">' +
            '<div class="ddmc-sheet-header border-b"><span class="type-header-16 text-primary">叮咚 7+1 品控溯源标准</span><button type="button" class="ddmc-sheet-close" onclick="DDMC.closeSheet()" aria-label="关闭">' + DDMC.icon('Sheet Close', 24) + '</button></div>' +
            '<div class="ddmc-sheet-body p-16 flex flex-col gap-9 bg-card">' +
              '<div class="rounded-8 bg-brand-subtle p-12 flex flex-col gap-4">' +
                '<span class="type-header-14 text-brand">每批次农残/兽残快检全覆盖</span>' +
                '<span class="type-paragraph-12 text-secondary">有机汇、配料干净与低GI专栏商品均经过基地源头审核、大仓实验室抽检及前置仓上架复检，一物一码可追溯。</span>' +
              '</div>' +
              '<button type="button" onclick="DDMC.closeSheet()" class="ddmc-btn ddmc-btn--solid ddmc-btn--xxlarge ddmc-btn--full">放心选购</button>' +
            '</div>' +
            DDMC.homeIndicator('bg-card') +
          '</div>' +
        '</div>';
    }

    function renderView(openSheetId) {
      state.cart = DDMC.cart.sync(QUALITY_PRODUCTS, state.cart);
      document.getElementById('app-root').innerHTML =
        '<div class="ddmc-page-scroll bg-page">' +
          renderBlockQualityChannelHeader() +
          renderBlockQualityChannelFeed() +
        '</div>' +
        DDMC.homeIndicator('bg-page');

      renderSheets();
      if (openSheetId) setTimeout(() => DDMC.openSheet(openSheetId), 30);
    }

    DDMC.setupPrototype({
      states: {
        organic:    { label: '有机汇推荐态' },
        seafood:    { label: '安心水产筛选态' },
        clean:      { label: '配料干净专题态' },
        traceSheet: { label: '品控溯源认证半屏态' }
      },
      onRender(stateName) {
        resetByStateName(stateName);
        renderView(stateName === 'traceSheet' ? 'trace-sheet' : '');
      },
      onShow() {
        renderView();
      }
    });
