    // =========================================================================
    // 场景母版：home（首页主频道 · 定位搜索/金刚位/今日疯抢/品质之爱/双列猜你喜欢）
    // 对应 Figma：首页 (25699:12981) / 首页-上滑后 (25699:12513) / 金刚位左滑 (25699:15296) / 首页弹窗 (25699:19402) / 选择地址 (25699:55933)
    // 三段式结构：1. 数据配置区 → 2. 状态机与交互区 → 3. 独立楼层渲染区
    // =========================================================================

    // 【第 1 段：场景数据与文案配置区】
    const SCENE_CONFIG = {
      searchHotWord: '有机高山小台农芒果',
      addresses: [
        { id: 'a1', title: '静安嘉里中心 2号楼', detail: '南京西路1266号 · 29分钟达', tag: '公司' },
        { id: 'a2', title: '仁恒河滨花园 18栋', detail: '长宁区水城南路 · 28分钟达', tag: '家' },
        { id: 'a3', title: '张江科学城软件园', detail: '浦东新区博云路 · 35分钟达', tag: '常用' }
      ],
      iconGridPages: [
        [
          { label: '蔬菜豆制品', glyph: '🥬', badge: '' },
          { label: '肉禽蛋', glyph: '🥩', badge: '' },
          { label: '水产海鲜', glyph: '🦐', badge: '鲜活' },
          { label: '水果鲜花', glyph: '🍓', badge: '直降' },
          { label: '乳品烘焙', glyph: '🥐', badge: '' },
          { label: '熟食卤味', glyph: '🍗', badge: '' },
          { label: '快手菜', glyph: '🍲', badge: '新品' },
          { label: '粮油调味', glyph: '🌾', badge: '' },
          { label: '酒水饮料', glyph: '🧃', badge: '' },
          { label: '火锅到家', glyph: '🫕', badge: '热卖' }
        ],
        [
          { label: '保萝工坊', glyph: '🍞', badge: '自营' },
          { label: '蔡长青', glyph: '🥘', badge: '' },
          { label: '宝妈严选', glyph: '🍼', badge: '安心' },
          { label: '低GI轻食', glyph: '🥗', badge: '' },
          { label: '清洁洗护', glyph: '🧴', badge: '' }
        ]
      ],
      frenzyItems: [
        { id: 'hf1', title: '鲜活青壳基围虾 250g', price: '16.9', originalPrice: '24.9', image: DDMC.media('shrimp', { glyph: '🦐', tone: 'blue' }) },
        { id: 'hf2', title: '保萝工坊黄油可颂', price: '9.9', originalPrice: '14.8', image: DDMC.media('bakery', { glyph: '🥐', tone: 'warm' }) },
        { id: 'hf3', title: '崇明有机鸡毛菜 300g', price: '5.9', originalPrice: '8.9', image: DDMC.media('greens', { glyph: '🥬', tone: 'green' }) }
      ],
      feedTabs: [
        { key: 'all', label: '猜你喜欢', sub: '精选推荐' },
        { key: 'fresh', label: '时令尝鲜', sub: '产地直采' },
        { key: 'brand', label: '自有品牌', sub: '口碑爆款' }
      ],
      feedProducts: [
        { id: 'hp1', tab: 'fresh', title: '丹东红颜奶油草莓 约300g/盒', benefit: '大棚现摘｜奶香爆汁', mktTag: '满39减8', price: '19.9', originalPrice: '26.8', unit: '/盒', image: DDMC.media('strawberry', { glyph: '🍓', tone: 'rose' }) },
        { id: 'hp2', tab: 'brand', title: '原切安格斯眼肉牛排 200g', benefit: '谷饲120天｜大理石纹清晰', mktTag: '叮咚王牌', price: '39.9', originalPrice: '58.0', unit: '/份', image: DDMC.media('steak', { glyph: '🥩', tone: 'red' }) },
        { id: 'hp3', tab: 'fresh', title: '云南高山蓝莓 125g(18mm+)', benefit: '脆甜果粉足｜冷链直达', mktTag: '特价', price: '14.8', originalPrice: '21.9', unit: '/盒', image: DDMC.media('blueberry', { glyph: '🫐', tone: 'purple' }) },
        { id: 'hp4', tab: 'brand', title: '深海鲜活珍珠龙胆石斑鱼 500g', benefit: '现杀去鳞｜肉质Q弹鲜甜', mktTag: '鲜活到家', price: '36.9', originalPrice: '48.0', unit: '/条', image: DDMC.media('grouper', { glyph: '🐟', tone: 'blue' }) }
      ]
    };

    // 【第 2 段：状态机与交互事件区】
    let state = {
      addressId: 'a1',
      scrolled: false,
      iconPage: 0,
      activeFeedTab: 'all',
      showPromoDialog: false,
      cart: { hf1: 1 }
    };

    function resetByStateName(stateName) {
      DDMC.closeSheet();
      if (stateName === 'default') {
        state = { addressId: 'a1', scrolled: false, iconPage: 0, activeFeedTab: 'all', showPromoDialog: false, cart: { hf1: 1 } };
      } else if (stateName === 'scrolled') {
        state = { addressId: 'a1', scrolled: true, iconPage: 0, activeFeedTab: 'fresh', showPromoDialog: false, cart: { hf1: 1, hp1: 1 } };
      } else if (stateName === 'iconSwiped') {
        state = { addressId: 'a1', scrolled: false, iconPage: 1, activeFeedTab: 'all', showPromoDialog: false, cart: { hf1: 1 } };
      } else if (stateName === 'promoDialog') {
        state = { addressId: 'a1', scrolled: false, iconPage: 0, activeFeedTab: 'all', showPromoDialog: true, cart: { hf1: 1 } };
      } else if (stateName === 'addressSheet') {
        state = { addressId: 'a1', scrolled: false, iconPage: 0, activeFeedTab: 'all', showPromoDialog: false, cart: { hf1: 1 } };
      }
    }

    function getTotalCartCount() {
      return Object.values(state.cart).reduce((s, q) => s + q, 0);
    }

    window.handleSelectAddress = function (id) {
      state.addressId = id;
      DDMC.closeSheet();
      renderView();
      const addr = SCENE_CONFIG.addresses.find(a => a.id === id);
      DDMC.toast('已切换配送地址：' + (addr ? addr.title : ''));
    };

    window.handleToggleIconPage = function (pageIdx) {
      state.iconPage = pageIdx;
      renderView();
    };

    window.handleSelectFeedTab = function (key) {
      state.activeFeedTab = key;
      renderView();
    };

    window.handleHomeAddCart = function (id) {
      state.cart[id] = (state.cart[id] || 0) + 1;
      renderView();
      DDMC.toast('已加入购物车');
    };

    window.handleClosePromoDialog = function (claimed) {
      state.showPromoDialog = false;
      renderView();
      if (claimed) DDMC.toast('已领取 ¥15 首页专享新人/回归礼包');
    };

    // 【第 3 段：独立楼层与半屏浮层渲染函数区】
    function renderBlockHomeHeader() {
      const addr = SCENE_CONFIG.addresses.find(a => a.id === state.addressId) || SCENE_CONFIG.addresses[0];
      return (
        '<div data-ddmc-block="HomeHeader" class="shrink-0 flex flex-col ' + (state.scrolled ? 'bg-card border-b' : '') + '" style="' + (state.scrolled ? '' : 'background:var(--color-bg-brand);') + '">' +
          DDMC.statusBar(state.scrolled ? 'dark' : 'light') +
          (state.scrolled
            ? ''
            : '<div class="flex items-center justify-between px-12 pb-6">' +
                '<button type="button" onclick="DDMC.openSheet(\'address-sheet\')" class="flex items-center gap-4 min-w-0">' +
                  DDMC.icon('Location', 16, 'icon-inverse') +
                  '<span class="type-header-14 text-inverse truncate">' + addr.title + '</span>' +
                  DDMC.icon('Down 2', 12, 'icon-inverse') +
                '</button>' +
                '<div class="flex items-center gap-12 shrink-0">' +
                  '<button type="button" onclick="DDMC.toast(\'打开扫一扫\')" class="flex" aria-label="扫一扫">' + DDMC.icon('Scanner', 24, 'icon-inverse') + '</button>' +
                  '<button type="button" onclick="DDMC.toast(\'打开消息中心\')" class="flex" aria-label="消息">' + DDMC.icon('Bell', 24, 'icon-inverse') + '</button>' +
                '</div>' +
              '</div>') +
          '<div class="flex items-center gap-9 px-9 pb-8">' +
            '<div class="flex flex-1 items-center gap-6 rounded-full ' + (state.scrolled ? 'bg-page' : 'bg-card') + '" style="height:var(--search-bar-input-height);padding-inline:9px 2px;">' +
              DDMC.icon('Search', 16, 'icon-primary') +
              '<span class="type-standard-14 text-secondary flex-1 truncate">' + SCENE_CONFIG.searchHotWord + '</span>' +
              '<button type="button" onclick="DDMC.toast(\'正在搜索：' + SCENE_CONFIG.searchHotWord + '\')" class="rounded-full type-standard-12 text-inverse flex items-center justify-center shrink-0" style="width:var(--search-bar-btn-width);height:var(--search-bar-btn-height);background:var(--search-bar-btn-bg);">搜索</button>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockIconGrid() {
      const icons = SCENE_CONFIG.iconGridPages[state.iconPage] || SCENE_CONFIG.iconGridPages[0];
      return (
        '<div data-ddmc-block="HomeIconGrid" class="px-9">' +
          '<div class="bg-card rounded-card p-12 flex flex-col gap-9">' +
            '<div class="grid grid-cols-5 gap-8">' +
              icons.map(ic => (
                '<button type="button" onclick="DDMC.toast(\'进入「' + ic.label + '」频道\')" class="flex flex-col items-center gap-4 relative">' +
                  '<div class="rounded-12 bg-page flex items-center justify-center" style="width:44px;height:44px;">' +
                    '<span class="type-header-20">' + ic.glyph + '</span>' +
                  '</div>' +
                  (ic.badge ? '<span class="absolute type-header-10 text-inverse px-3 rounded-full" style="top:-4px;right:0;background:var(--color-price-default);">' + ic.badge + '</span>' : '') +
                  '<span class="type-standard-11 text-primary truncate w-full text-center">' + ic.label + '</span>' +
                '</button>'
              )).join('') +
            '</div>' +
            '<div class="flex items-center justify-center gap-6">' +
              '<button type="button" onclick="handleToggleIconPage(0)" class="rounded-full" style="width:' + (state.iconPage === 0 ? '18px' : '6px') + ';height:4px;background:' + (state.iconPage === 0 ? 'var(--color-brand-default)' : 'var(--color-border-button)') + ';"></button>' +
              '<button type="button" onclick="handleToggleIconPage(1)" class="rounded-full" style="width:' + (state.iconPage === 1 ? '18px' : '6px') + ';height:4px;background:' + (state.iconPage === 1 ? 'var(--color-brand-default)' : 'var(--color-border-button)') + ';"></button>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockTodayFrenzy() {
      return (
        '<div data-ddmc-block="HomeTodayFrenzy" class="px-9">' +
          '<div class="bg-card rounded-card p-12 flex flex-col gap-9">' +
            '<div class="flex items-center justify-between">' +
              '<div class="flex items-center gap-6">' +
                '<span class="type-header-16 text-primary">今日疯抢</span>' +
                '<span class="type-header-10 text-inverse px-4 py-2 rounded-3" style="background:var(--color-price-default);">10点场</span>' +
              '</div>' +
              '<span class="type-standard-12 text-tertiary flex items-center gap-2">更多' + DDMC.icon('Right 2', 12, 'icon-tertiary') + '</span>' +
            '</div>' +
            '<div class="grid grid-cols-3 gap-6">' +
              SCENE_CONFIG.frenzyItems.map(item => (
                '<div class="flex flex-col gap-4 min-w-0">' +
                  '<div class="rounded-8 overflow-hidden w-full" style="aspect-ratio:1/1;background:var(--cart-item-group-image-overlay);"><img src="' + item.image + '" alt="" class="w-full h-full object-cover" /></div>' +
                  '<span class="type-header-12 text-primary truncate">' + item.title + '</span>' +
                  '<div class="flex items-center justify-between">' +
                    DDMC.price(item.price, { size: 'compact' }) +
                    DDMC.cartButton({ size: 'small', count: state.cart[item.id] || 0, onClickAttr: 'onclick="handleHomeAddCart(\'' + item.id + '\')"' }) +
                  '</div>' +
                '</div>'
              )).join('') +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockFeedWaterfall() {
      const list = SCENE_CONFIG.feedProducts.filter(p => state.activeFeedTab === 'all' || p.tab === state.activeFeedTab);
      return (
        '<div data-ddmc-block="ProductWaterfall" class="px-9 pb-16 flex flex-col gap-9">' +
          '<div class="flex items-center justify-around">' +
            SCENE_CONFIG.feedTabs.map(t => {
              const active = state.activeFeedTab === t.key;
              return (
                '<button type="button" onclick="handleSelectFeedTab(\'' + t.key + '\')" class="flex flex-col items-center gap-2">' +
                  '<span class="' + (active ? 'type-header-16 text-brand' : 'type-header-14 text-primary') + '">' + t.label + '</span>' +
                  '<span class="type-standard-10 px-6 py-2 rounded-full ' + (active ? 'text-inverse' : 'text-tertiary') + '" style="' + (active ? 'background:var(--color-brand-default);' : '') + '">' + t.sub + '</span>' +
                '</button>'
              );
            }).join('') +
          '</div>' +
          '<div class="grid grid-cols-2 gap-9">' +
            list.map(item => (
              '<div class="bg-card rounded-card overflow-hidden flex flex-col">' +
                '<div class="relative w-full" style="aspect-ratio:1/1;background:var(--cart-item-group-image-overlay);"><img src="' + item.image + '" alt="" class="w-full h-full object-cover" /></div>' +
                '<div class="p-9 flex flex-col flex-1 justify-between gap-6">' +
                  '<div class="flex flex-col gap-4">' +
                    '<p class="type-header-14 text-primary line-clamp-2">' + item.title + '</p>' +
                    '<span class="type-standard-11 text-tertiary truncate">' + item.benefit + '</span>' +
                    '<span class="type-standard-10 px-3 rounded-3 self-start" style="background:var(--tag-bg-red-subtle);color:var(--color-price-default);">' + item.mktTag + '</span>' +
                  '</div>' +
                  '<div class="flex items-end justify-between mt-3">' +
                    DDMC.price(item.price, { size: 'card', unit: item.unit, originalPrice: item.originalPrice }) +
                    DDMC.cartButton({ size: 'large', count: state.cart[item.id] || 0, onClickAttr: 'onclick="handleHomeAddCart(\'' + item.id + '\')"' }) +
                  '</div>' +
                '</div>' +
              '</div>'
            )).join('') +
          '</div>' +
        '</div>'
      );
    }

    function renderSheets() {
      const dialogHtml = state.showPromoDialog
        ? '<div class="absolute inset-0 z-dialog flex items-center justify-center p-24" style="background:var(--color-overlay-mask);">' +
            '<div class="bg-card rounded-18 p-16 w-full flex flex-col items-center gap-12 text-center">' +
              '<span class="type-header-10 text-inverse px-8 py-2 rounded-full" style="background:var(--color-price-default);">限时专享福利</span>' +
              '<span class="type-header-20 text-primary">送您 ¥15 鲜果满减礼包</span>' +
              '<span class="type-standard-12 text-secondary">满49元立减15元，今日下单立即抵扣</span>' +
              '<button type="button" onclick="handleClosePromoDialog(true)" class="ddmc-btn ddmc-btn--danger ddmc-btn--xlarge ddmc-btn--full">开心收下</button>' +
              '<button type="button" onclick="handleClosePromoDialog(false)" class="type-standard-12 text-tertiary">暂不需要</button>' +
            '</div>' +
          '</div>'
        : '';

      document.getElementById('app-sheets').innerHTML =
        dialogHtml +
        '<div id="address-sheet" class="ddmc-sheet-backdrop" data-open="false" onclick="if(event.target===this)DDMC.closeSheet()">' +
          '<div class="ddmc-sheet-panel" data-height="auto">' +
            '<div class="ddmc-sheet-header border-b"><span class="type-header-16 text-primary">选择收货地址</span><button type="button" class="ddmc-sheet-close" onclick="DDMC.closeSheet()" aria-label="关闭">' + DDMC.icon('Sheet Close', 24) + '</button></div>' +
            '<div class="ddmc-sheet-body p-12 flex flex-col gap-8">' +
              SCENE_CONFIG.addresses.map(a => {
                const active = a.id === state.addressId;
                return (
                  '<button type="button" onclick="handleSelectAddress(\'' + a.id + '\')" class="bg-card rounded-card p-12 flex items-center justify-between text-left" style="' + (active ? 'border:0.5px solid var(--color-border-brand);' : '') + '">' +
                    '<div class="flex flex-col gap-4 min-w-0">' +
                      '<div class="flex items-center gap-6"><span class="type-header-14 text-primary">' + a.title + '</span><span class="type-standard-10 px-4 py-2 rounded-3 bg-brand-subtle text-brand">' + a.tag + '</span></div>' +
                      '<span class="type-standard-11 text-tertiary">' + a.detail + '</span>' +
                    '</div>' +
                    (active ? DDMC.icon('circle-Check', 24, 'icon-brand') : '') +
                  '</button>'
                );
              }).join('') +
            '</div>' +
            DDMC.homeIndicator('bg-card') +
          '</div>' +
        '</div>';
    }

    function renderView(openSheetId) {
      document.getElementById('app-root').innerHTML =
        renderBlockHomeHeader() +
        '<div class="ddmc-page-scroll bg-page flex flex-col gap-9 pt-9">' +
          (state.scrolled ? '' : renderBlockIconGrid() + renderBlockTodayFrenzy()) +
          renderBlockFeedWaterfall() +
        '</div>' +
        DDMC.tabBar({ activeKey: 'home', cartCount: getTotalCartCount() });

      renderSheets();
      if (openSheetId) setTimeout(() => DDMC.openSheet(openSheetId), 30);
    }

    DDMC.setupPrototype({
      states: {
        default:      { label: '首页首屏完整态' },
        scrolled:     { label: '上滑吸顶商品流态' },
        iconSwiped:   { label: '金刚位左滑第二页态' },
        promoDialog:  { label: '首页营销弹窗态' },
        addressSheet: { label: '切换收货地址弹层态' }
      },
      onRender(stateName) {
        resetByStateName(stateName);
        renderView(stateName === 'addressSheet' ? 'address-sheet' : '');
      }
    });
