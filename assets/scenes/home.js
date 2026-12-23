    // =========================================================================
    // 场景母版：home（首页主频道 · 实拍氛围头图/心智专区/10格实拍金刚位/出游横幅/今日疯抢补贴卡/双列流）
    // 对应 Figma：首页 (25699:12981) / 首页-上滑后 (25699:12513) / 金刚位左滑 (25699:15296) / 首页弹窗 (25699:19402) / 选择地址 (25699:55933)
    // 三段式结构：1. 数据配置区 → 2. 状态机与交互区 → 3. 独立楼层渲染区
    // =========================================================================

    // 【第 1 段：场景数据与文案配置区】
    const SCENE_CONFIG = {
      searchHotWord: '有机鸡蛋',
      heroImage: DDMC.media('home-hero'),
      outingBannerImage: DDMC.media('home-outing-banner'),
      addresses: [
        { id: 'a1', title: '张江创意工坊·集镇站', detail: '浦东新区申江路5005号 · 29分钟达', tag: '公司' },
        { id: 'a2', title: '静安嘉里中心 2号楼', detail: '南京西路1266号 · 28分钟达', tag: '常用' },
        { id: 'a3', title: '仁恒河滨花园 18栋', detail: '长宁区水城南路 · 30分钟达', tag: '家' }
      ],
      featureStrips: [
        { label: '寻味中国', image: DDMC.media('home-tab-1') },
        { label: '有机汇', image: DDMC.media('home-tab-2') },
        { label: '澳洲直达', image: DDMC.media('home-tab-3') },
        { label: '配料干净', image: DDMC.media('home-tab-4') },
        { label: '低卡减脂', image: DDMC.media('home-tab-5') }
      ],
      iconGridPages: [
        [
          { label: '蔬菜豆制品', image: DDMC.media('cat-veg'), badge: '' },
          { label: '肉禽蛋', image: DDMC.media('cat-meat'), badge: '' },
          { label: '水产海鲜', image: DDMC.media('cat-seafood'), badge: '鲜活' },
          { label: '水果鲜花', image: DDMC.media('cat-fruit'), badge: '直降' },
          { label: '乳品烘焙', image: DDMC.media('cat-dairy'), badge: '' },
          { label: '熟食卤味', image: DDMC.media('cat-deli'), badge: '' },
          { label: '快手菜', image: DDMC.media('cat-quick'), badge: '新品' },
          { label: '粮油调味', image: DDMC.media('cat-grain'), badge: '' },
          { label: '酒水饮料', image: DDMC.media('cat-drink'), badge: '' },
          { label: '火锅到家', image: DDMC.media('cat-hotpot'), badge: '热卖' }
        ],
        [
          { label: '速食冻品', image: DDMC.media('cat-frozen'), badge: '热卖' },
          { label: '个护清洁', image: DDMC.media('cat-clean'), badge: '' },
          { label: '保萝工坊', image: DDMC.media('bakery'), badge: '自营' },
          { label: '鲜活水产', image: DDMC.media('shrimp'), badge: '' },
          { label: '低糖乳品', image: DDMC.media('yogurt'), badge: '安心' },
          { label: '时令鲜果', image: DDMC.media('strawberry'), badge: '' },
          { label: '澳洲直达', image: DDMC.media('steak'), badge: '' },
          { label: '有机菜场', image: DDMC.media('greens'), badge: '' },
          { label: '鲜嫩菌菇', image: DDMC.media('enoki'), badge: '' },
          { label: '全部分类', image: DDMC.media('cat-veg'), badge: '' }
        ]
      ],
      frenzyItems: [
        { id: 'hf1', title: '鲜活青壳基围虾 约250g/份', price: '19.9', originalPrice: '24.9', image: DDMC.media('shrimp') },
        { id: 'hf2', title: '保萝工坊黄油可颂 4只装', price: '9.9', originalPrice: '14.8', image: DDMC.media('bakery') },
        { id: 'hf3', title: '崇明有机鸡毛菜 300g', price: '4.9', originalPrice: '6.9', image: DDMC.media('greens') }
      ],
      feedTabs: [
        { key: 'all', label: '猜你喜欢', sub: '精选推荐' },
        { key: 'fresh', label: '时令新品', sub: '产地直采' },
        { key: 'brand', label: '自有品牌', sub: '口碑爆款' }
      ],
      feedProducts: [
        {
          id: 'hp1', tab: 'fresh', cornerBadge: '新品', titleTag: '产地直采',
          title: '丹东红颜奶油草莓 约300g/盒', benefit: '大棚现摘 | 奶香浓郁爆汁',
          tags: [{ label: '满39减8', tone: 'pink' }, { label: '明日达', tone: 'green' }],
          rankText: '时令草莓热销榜第1名',
          price: '20.9', originalPrice: '26.8', unit: '/盒', image: DDMC.media('strawberry')
        },
        {
          id: 'hp2', tab: 'brand', cornerBadge: '热卖', titleTag: '叮咚王牌',
          title: '原切安格斯眼肉牛排 200g', benefit: '谷饲120天 | 大理石纹清晰',
          tags: [{ label: '特惠 省18元', tone: 'pink' }],
          rankText: '口碑牛排榜第2名',
          price: '39.9', originalPrice: '58.0', unit: '/份', image: DDMC.media('steak')
        },
        {
          id: 'hp3', tab: 'fresh', cornerBadge: '', titleTag: '',
          title: '云南高山蓝莓 125g(18mm+)', benefit: '脆甜果粉足 | 冷链直达',
          tags: [{ label: '特价', tone: 'pink' }, { label: '坏果包赔', tone: 'green' }],
          rankText: '浆果复购榜第1名',
          price: '14.8', originalPrice: '21.9', unit: '/盒', image: DDMC.media('blueberry')
        },
        {
          id: 'hp4', tab: 'brand', cornerBadge: '鲜活', titleTag: '自营',
          title: '深海鲜活珍珠龙胆石斑鱼 500g', benefit: '现杀去鳞 | 肉质Q弹鲜甜',
          tags: [{ label: '死鱼包退', tone: 'green' }],
          rankText: '鲜活海产榜第1名',
          price: '36.9', originalPrice: '48.0', unit: '/条', image: DDMC.media('grouper')
        }
      ]
    };

    const HOME_PRODUCTS = [...SCENE_CONFIG.frenzyItems, ...SCENE_CONFIG.feedProducts];

    // 【第 2 段：状态机与交互事件区】
    let state = {
      addressId: 'a1',
      scrolled: false,
      iconPage: 0,
      activeFeedTab: 'all',
      showPromoDialog: false,
      showCouponModal: false,
      frenzyCouponClaimed: false,
      cart: { hf1: 1 }
    };

    function resetByStateName(stateName) {
      DDMC.closeSheet();
      if (stateName === 'default') {
        state = { addressId: 'a1', scrolled: false, iconPage: 0, activeFeedTab: 'all', showPromoDialog: false, showCouponModal: false, frenzyCouponClaimed: false, cart: { hf1: 1 } };
      } else if (stateName === 'scrolled') {
        state = { addressId: 'a1', scrolled: true, iconPage: 0, activeFeedTab: 'fresh', showPromoDialog: false, showCouponModal: false, frenzyCouponClaimed: false, cart: { hf1: 1, hp1: 1 } };
      } else if (stateName === 'iconSwiped') {
        state = { addressId: 'a1', scrolled: false, iconPage: 1, activeFeedTab: 'all', showPromoDialog: false, showCouponModal: false, frenzyCouponClaimed: false, cart: { hf1: 1 } };
      } else if (stateName === 'promoDialog') {
        state = { addressId: 'a1', scrolled: false, iconPage: 0, activeFeedTab: 'all', showPromoDialog: true, showCouponModal: false, frenzyCouponClaimed: false, cart: { hf1: 1 } };
      } else if (stateName === 'couponModal') {
        state = { addressId: 'a1', scrolled: false, iconPage: 0, activeFeedTab: 'all', showPromoDialog: false, showCouponModal: true, frenzyCouponClaimed: false, cart: { hf1: 1 } };
      } else if (stateName === 'addressSheet') {
        state = { addressId: 'a1', scrolled: false, iconPage: 0, activeFeedTab: 'all', showPromoDialog: false, showCouponModal: false, frenzyCouponClaimed: false, cart: { hf1: 1 } };
      }
    }

    window.handleCloseCouponModal = function (goGather) {
      state.showCouponModal = false;
      if (goGather) state.frenzyCouponClaimed = true;
      renderView();
      if (goGather) DDMC.go('coupon-gather', '已领取专属红包并前往凑单会场');
    };

    function getTotalCartCount() {
      return Object.values(state.cart).reduce((s, q) => s + q, 0);
    }

    /** 多页原型里各页共用同一个收货地址 */
    function getAddress() {
      return DDMC.store.address || SCENE_CONFIG.addresses.find(a => a.id === state.addressId) || SCENE_CONFIG.addresses[0];
    }

    window.handleSelectAddress = function (id) {
      state.addressId = id;
      const addr = SCENE_CONFIG.addresses.find(a => a.id === id);
      if (DDMC.hasPage('home') && addr) DDMC.store.address = { title: addr.title, detail: addr.detail.split(' · ')[0] };
      DDMC.closeSheet();
      renderView();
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

    window.handleHomeSearch = function () {
      DDMC.go(DDMC.hasPage('search-overlay') ? 'search-overlay' : 'search-result', '正在搜索：' + SCENE_CONFIG.searchHotWord);
    };

    window.handleHomeAddCart = function (id) {
      state.cart[id] = (state.cart[id] || 0) + 1;
      renderView();
      DDMC.toast('已加入购物车');
    };

    window.handleClaimFrenzyCoupon = function () {
      state.frenzyCouponClaimed = true;
      renderView();
      DDMC.toast('已领取 ¥10 限量补贴券，下单自动抵扣');
    };

    window.handleClosePromoDialog = function (claimed) {
      state.showPromoDialog = false;
      renderView();
      if (claimed) DDMC.toast('已领取 ¥15 首页专享新人/回归礼包');
    };

    // 【第 3 段：独立楼层与半屏浮层渲染函数区】
    function renderBlockHomeHeader() {
      const addr = getAddress();
      if (state.scrolled) {
        return (
          '<div data-ddmc-block="HomeHeader" class="shrink-0 flex flex-col bg-card border-b">' +
            DDMC.statusBar('dark') +
            '<div class="flex items-center gap-8 px-9 pb-8">' +
              '<div class="flex flex-1 items-center gap-6 rounded-full bg-page" style="height:var(--search-bar-input-height);padding-inline:9px 2px;">' +
                DDMC.icon('Search', 16, 'icon-primary') +
                '<span class="type-standard-14 text-secondary flex-1 truncate">' + SCENE_CONFIG.searchHotWord + '</span>' +
                '<button type="button" onclick="handleHomeSearch()" class="rounded-full type-standard-12 text-inverse flex items-center justify-center shrink-0" style="width:var(--search-bar-btn-width);height:var(--search-bar-btn-height);background:var(--search-bar-btn-bg);">搜索</button>' +
              '</div>' +
            '</div>' +
          '</div>'
        );
      }

      return (
        '<div data-ddmc-block="HomeHeader" class="relative shrink-0 overflow-hidden">' +
          '<img src="' + SCENE_CONFIG.heroImage + '" alt="" class="absolute inset-0 w-full h-full object-cover" />' +
          '<div class="absolute inset-0 ddmc-hero-scrim"></div>' +
          '<div class="ddmc-image-dim"></div>' +
          '<div class="relative flex flex-col pb-12">' +
            DDMC.statusBar('light') +
            '<div class="flex items-center justify-between px-12 pb-6">' +
              '<button type="button" onclick="DDMC.openSheet(\'address-sheet\')" class="flex items-center gap-4 min-w-0">' +
                DDMC.icon('Location', 16, 'icon-inverse') +
                '<span class="type-header-14 text-inverse truncate">' + addr.title + '</span>' +
                DDMC.icon('Down 2', 12, 'icon-inverse') +
              '</button>' +
              '<div class="flex items-center gap-12 shrink-0">' +
                '<button type="button" onclick="DDMC.toast(\'打开扫一扫\')" class="flex" aria-label="扫一扫">' + DDMC.icon('Scanner', 20, 'icon-inverse') + '</button>' +
                '<button type="button" onclick="DDMC.go(\'message-center\', \'打开消息中心\')" class="flex" aria-label="消息">' + DDMC.icon('Bell', 20, 'icon-inverse') + '</button>' +
              '</div>' +
            '</div>' +
            '<div class="flex items-center gap-8 px-9 pb-8">' +
              '<div class="flex flex-1 items-center gap-6 rounded-full bg-card" style="height:var(--search-bar-input-height);padding-inline:9px 2px;">' +
                DDMC.icon('Search', 16, 'icon-primary') +
                '<span class="type-standard-14 text-secondary flex-1 truncate">' + SCENE_CONFIG.searchHotWord + '</span>' +
                '<button type="button" onclick="handleHomeSearch()" class="rounded-full type-standard-12 text-inverse flex items-center justify-center shrink-0" style="width:var(--search-bar-btn-width);height:var(--search-bar-btn-height);background:var(--search-bar-btn-bg);">搜索</button>' +
              '</div>' +
            '</div>' +
            '<div class="flex items-center justify-between px-12 pb-6">' +
              '<div class="flex items-center gap-6">' +
                '<span class="type-header-14 text-inverse">叮咚买菜 · 品质之爱</span>' +
                '<span class="type-header-10 px-4 py-2 rounded-full ddmc-promo-pill-red">天天满免邮</span>' +
              '</div>' +
              '<span class="type-standard-10 text-inverse" style="opacity:0.86;">29分钟鲜活到家</span>' +
            '</div>' +
            '<div class="grid grid-cols-5 gap-6 px-9 pb-6">' +
              SCENE_CONFIG.featureStrips.map(f => (
                '<button type="button" onclick="DDMC.go(\'quality-love\', \'进入「' + f.label + '」专区\')" class="bg-card rounded-8 p-4 flex flex-col items-center gap-3">' +
                  '<span class="type-header-10 text-primary truncate w-full text-center">' + f.label + '</span>' +
                  '<img src="' + f.image + '" alt="" class="rounded-6 w-full object-cover" style="aspect-ratio:1/1;" />' +
                '</button>'
              )).join('') +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockIconGrid() {
      const icons = SCENE_CONFIG.iconGridPages[state.iconPage] || SCENE_CONFIG.iconGridPages[0];
      return (
        '<div data-ddmc-block="HomeIconGrid" class="bg-card rounded-t-card px-9 pt-12 pb-9 flex flex-col gap-9 relative" style="margin-top:calc(-1 * var(--space-9));">' +
          '<div class="grid grid-cols-5 gap-8">' +
            icons.map(ic => (
              '<button type="button" onclick="DDMC.go(\'category\', \'进入「' + ic.label + '」频道\', { tab: true })" class="flex flex-col items-center gap-3 relative">' +
                '<div class="flex items-center justify-center overflow-hidden rounded-8" style="width:44px;height:44px;">' +
                  '<img src="' + ic.image + '" alt="" class="w-full h-full object-contain" />' +
                '</div>' +
                (ic.badge ? '<span class="absolute type-header-10 px-3 rounded-full ddmc-promo-pill-red" style="top:-3px;right:0;">' + ic.badge + '</span>' : '') +
                '<span class="type-standard-11 text-primary truncate w-full text-center">' + ic.label + '</span>' +
              '</button>'
            )).join('') +
          '</div>' +
          '<div class="flex items-center justify-center gap-6">' +
            '<button type="button" onclick="handleToggleIconPage(0)" class="rounded-full" style="width:' + (state.iconPage === 0 ? '18px' : '6px') + ';height:4px;background:' + (state.iconPage === 0 ? 'var(--color-brand-default)' : 'var(--color-border-button)') + ';"></button>' +
            '<button type="button" onclick="handleToggleIconPage(1)" class="rounded-full" style="width:' + (state.iconPage === 1 ? '18px' : '6px') + ';height:4px;background:' + (state.iconPage === 1 ? 'var(--color-brand-default)' : 'var(--color-border-button)') + ';"></button>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockOutingBanner() {
      return (
        '<div data-ddmc-block="HomePromoBanner" class="px-9">' +
          '<button type="button" onclick="DDMC.go(\'promo-venue\', \'进入「一站购齐出游食材」会场\')" class="relative w-full rounded-card overflow-hidden flex items-center text-left" style="height:82px;">' +
            '<img src="' + SCENE_CONFIG.outingBannerImage + '" alt="" class="absolute inset-0 w-full h-full object-cover" />' +
            '<div class="ddmc-image-dim"></div>' +
            '<div class="relative flex flex-col gap-4 px-12">' +
              '<span class="type-header-16 text-inverse">一站购齐出游食材</span>' +
              '<span class="type-header-10 px-6 py-2 rounded-full self-start ddmc-vip-cta">春日踏青 满69减15 &gt;</span>' +
            '</div>' +
          '</button>' +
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
                '<div class="flex items-center gap-2">' +
                  '<span class="type-header-10 px-3 py-2 rounded-3 ddmc-promo-pill-red">04</span>' +
                  '<span class="type-header-10 text-price">:</span>' +
                  '<span class="type-header-10 px-3 py-2 rounded-3 ddmc-promo-pill-red">45</span>' +
                  '<span class="type-header-10 text-price">:</span>' +
                  '<span class="type-header-10 px-3 py-2 rounded-3 ddmc-promo-pill-red">25</span>' +
                '</div>' +
              '</div>' +
              '<span class="type-standard-11 text-tertiary flex items-center gap-2">低至¥2.8/个' + DDMC.icon('Right 2', 12, 'icon-tertiary') + '</span>' +
            '</div>' +
            '<div class="grid grid-cols-4 gap-6">' +
              '<button type="button" onclick="handleClaimFrenzyCoupon()" class="ddmc-frenzy-coupon-card rounded-8 p-6 flex flex-col items-center justify-between text-center gap-4">' +
                '<span class="type-header-10">限量补贴</span>' +
                '<div class="flex items-baseline"><span class="type-header-11">¥</span><span class="type-price-20">10</span></div>' +
                '<span class="type-standard-10">满49立减</span>' +
                '<span class="rounded-full px-6 py-2 type-header-10 ddmc-promo-pill-red">' + (state.frenzyCouponClaimed ? '已领取' : '抢补贴') + '</span>' +
              '</button>' +
              SCENE_CONFIG.frenzyItems.map(item => (
                '<button type="button" onclick="handleHomeAddCart(\'' + item.id + '\')" class="flex flex-col items-center gap-3 min-w-0 text-center">' +
                  '<div class="rounded-8 overflow-hidden w-full" style="aspect-ratio:1/1;background:var(--cart-item-group-image-overlay);"><img src="' + item.image + '" alt="" class="w-full h-full object-cover" /></div>' +
                  '<span class="type-standard-10 text-primary truncate w-full">' + item.title + '</span>' +
                  '<div class="flex items-center justify-center gap-2">' +
                    DDMC.price(item.price, { size: 'compact' }) +
                    '<span class="type-header-10 px-3 rounded-3 ddmc-promo-pill-red">抢</span>' +
                  '</div>' +
                  '<span class="type-strike-10 text-tertiary line-through">¥' + item.originalPrice + '</span>' +
                '</button>'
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
          '<div class="grid grid-cols-3 gap-8 pt-4">' +
            SCENE_CONFIG.feedTabs.map(t => {
              const active = state.activeFeedTab === t.key;
              return (
                '<button type="button" onclick="handleSelectFeedTab(\'' + t.key + '\')" class="flex flex-col items-center gap-3">' +
                  '<span class="' + (active ? 'type-header-16 text-brand' : 'type-header-14 text-primary') + '">' + t.label + '</span>' +
                  '<span class="type-standard-10 px-8 py-2 rounded-full ' + (active ? 'text-inverse ddmc-promo-pill-green' : 'text-tertiary') + '">' + t.sub + '</span>' +
                '</button>'
              );
            }).join('') +
          '</div>' +
          '<div class="grid grid-cols-2 gap-8">' +
            list.map(item => DDMC.richProductCard(item, {
              layout: 'grid',
              cartCount: state.cart[item.id] || 0,
              onAddAttr: 'onclick="handleHomeAddCart(\'' + item.id + '\')"'
            })).join('') +
          '</div>' +
        '</div>'
      );
    }

    function renderSheets() {
      const dialogHtml = state.showPromoDialog
        ? '<div class="absolute inset-0 z-dialog flex items-center justify-center p-24" style="background:var(--color-overlay-mask);">' +
            '<div class="bg-card rounded-18 p-16 w-full flex flex-col items-center gap-12 text-center">' +
              '<span class="type-header-10 px-8 py-2 rounded-full ddmc-promo-pill-red">限时专享福利</span>' +
              '<span class="type-header-20 text-primary">送您 ¥15 鲜果满减礼包</span>' +
              '<span class="type-standard-12 text-secondary">满49元立减15元，今日下单立即抵扣</span>' +
              '<button type="button" onclick="handleClosePromoDialog(true)" class="ddmc-btn ddmc-btn--danger ddmc-btn--xlarge ddmc-btn--full">开心收下</button>' +
              '<button type="button" onclick="handleClosePromoDialog(false)" class="type-standard-12 text-tertiary">暂不需要</button>' +
            '</div>' +
          '</div>'
        : '';

      const couponModalHtml = state.showCouponModal
        ? '<div class="absolute inset-0 z-dialog flex items-center justify-center p-16" style="background:var(--color-overlay-mask);">' +
            '<div class="bg-card rounded-18 p-16 w-full flex flex-col gap-9">' +
              '<div class="flex flex-col items-center gap-3 text-center">' +
                '<span class="type-header-10 px-8 py-2 rounded-full ddmc-promo-pill-red">专属红包已到账</span>' +
                '<span class="type-header-18 text-primary">用券买菜更划算</span>' +
              '</div>' +
              '<div data-theme="light" class="flex flex-col gap-6">' +
                [
                  { amount: '12', threshold: '满109可用', title: '家常食材专享券', hint: '剩3天' },
                  { amount: '8', threshold: '满59可用', title: '8元绿卡专项券', hint: '会员专享' },
                  { amount: '3', threshold: '满29可用', title: '3元社群专享券', hint: '限品类' }
                ].map(cp => (
                  '<div class="rounded-8 p-9 flex items-center justify-between gap-8" style="background:var(--coupon-card-regular-bg);border:0.5px solid var(--coupon-card-regular-border);">' +
                    '<div class="flex items-center gap-8 min-w-0">' +
                      '<div class="flex flex-col items-center shrink-0" style="width:56px;">' +
                        '<span class="type-price-20 text-price">¥' + cp.amount + '</span>' +
                        '<span class="type-standard-9 text-price">' + cp.threshold + '</span>' +
                      '</div>' +
                      '<div class="flex flex-col gap-2 min-w-0">' +
                        '<span class="type-header-12 text-primary truncate">' + cp.title + '</span>' +
                        '<span class="type-standard-10 text-tertiary">' + cp.hint + '</span>' +
                      '</div>' +
                    '</div>' +
                    '<button type="button" onclick="handleCloseCouponModal(true)" class="ddmc-btn ddmc-btn--danger ddmc-btn--coupon shrink-0">去使用</button>' +
                  '</div>'
                )).join('') +
              '</div>' +
              '<button type="button" onclick="handleCloseCouponModal(true)" class="ddmc-btn ddmc-btn--solid ddmc-btn--xxlarge ddmc-btn--full">一键去凑单用券</button>' +
              '<button type="button" onclick="handleCloseCouponModal(false)" class="type-standard-12 text-tertiary text-center">稍后再看</button>' +
            '</div>' +
          '</div>'
        : '';

      document.getElementById('app-sheets').innerHTML =
        dialogHtml +
        couponModalHtml +
        '<div id="address-sheet" class="ddmc-sheet-backdrop" data-open="false" onclick="if(event.target===this)DDMC.closeSheet()">' +
          '<div class="ddmc-sheet-panel" data-height="auto">' +
            '<div class="ddmc-sheet-header border-b"><span class="type-header-16 text-primary">选择收货地址</span><button type="button" class="ddmc-sheet-close" onclick="DDMC.closeSheet()" aria-label="关闭">' + DDMC.icon('Sheet Close', 24) + '</button></div>' +
            '<div class="ddmc-sheet-body p-12 flex flex-col gap-8">' +
              SCENE_CONFIG.addresses.map(a => {
                const active = a.title === getAddress().title;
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
      state.cart = DDMC.cart.sync(HOME_PRODUCTS, state.cart);
      document.getElementById('app-root').innerHTML =
        (state.scrolled ? renderBlockHomeHeader() : '') +
        '<div class="ddmc-page-scroll bg-page flex flex-col gap-9">' +
          (state.scrolled ? '' : renderBlockHomeHeader() + renderBlockIconGrid() + renderBlockOutingBanner() + renderBlockTodayFrenzy()) +
          renderBlockFeedWaterfall() +
        '</div>' +
        DDMC.tabBar({ activeKey: 'home', cartCount: DDMC.cart.count(getTotalCartCount()) });

      renderSheets();
      if (openSheetId) setTimeout(() => DDMC.openSheet(openSheetId), 30);
    }

    DDMC.setupPrototype({
      states: {
        default:      { label: '首页首屏完整态' },
        scrolled:     { label: '上滑吸顶商品流态' },
        iconSwiped:   { label: '金刚位左滑第二页态' },
        promoDialog:  { label: '首页营销弹窗态' },
        couponModal:  { label: '首页专属券弹窗态' },
        addressSheet: { label: '切换收货地址弹层态' }
      },
      onRender(stateName) {
        resetByStateName(stateName);
        renderView(stateName === 'addressSheet' ? 'address-sheet' : '');
      },
      onShow() {
        renderView();
      }
    });
