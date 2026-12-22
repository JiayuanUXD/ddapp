    // =========================================================================
    // 场景母版：promo-venue（主题活动 / 落地会场页）
    // 对应 Figma：疯抢落地页 (25708:78288) / 新品落地页 (25708:79093) / 满折活动 (25723:193261)
    // 三段式结构：1. 数据配置区 → 2. 状态机与交互区 → 3. 独立楼层渲染区
    // =========================================================================

    // 【第 1 段：场景数据与文案配置区（换主题/换品类/改门槛时优先改这里）】
    const SCENE_CONFIG = {
      pageTitle: '时令鲜果尝鲜专场',
      heroTag: '产地直采 · 坏果包赔',
      heroSubtitle: '每日 10:00 / 16:00 上新补贴 · 满49元免运费',
      freeShippingThreshold: 49,
      coupons: {
        regular: { id: 'regular', amount: '8', threshold: 39, title: '鲜果专场神券', desc: '满39元可用 · 不含礼盒', label: '满39减8', scope: p => p.category !== 'gift' },
        member:  { id: 'member',  amount: '12', threshold: 59, title: '绿卡大额补贴券', desc: '满59元可用 · 全场通用', label: '绿卡满59减12', scope: () => true }
      },
      categories: [
        { key: 'all', label: '全部推荐' },
        { key: 'hot', label: '当季热销' },
        { key: 'tropical', label: '热带鲜果' },
        { key: 'gift', label: '礼盒整箱' }
      ]
    };

    const FLASH_PRODUCTS = [
      { id: 'f1', title: '海南树熟甜橙 约1kg/份', price: '12.9', originalPrice: '19.9', unit: '/份', tag: '限100份', image: DDMC.media('orange', { glyph: '🍊', tone: 'amber' }) },
      { id: 'f2', title: '云南高山蓝莓 125g/盒(18mm+)', price: '14.8', originalPrice: '22.0', unit: '/盒', tag: '直降7.2元', image: DDMC.media('blueberry', { glyph: '🫐', tone: 'purple' }) },
      { id: 'f3', title: '泰国进口山竹 约500g/盒', price: '29.9', originalPrice: '39.9', unit: '/盒', tag: '爆款疯抢', image: DDMC.media('mangosteen', { glyph: '🍈', tone: 'purple' }) }
    ];

    const WATERFALL_PRODUCTS = [
      { id: 'p1', category: 'hot', titleTag: '疯抢', title: '智利进口车厘子JJJ级 250g/盒', benefit: '脆甜爆汁｜冷链空运直达', rankTag: '时令鲜果榜 第1名', mktTag: '满39减8', price: '29.9', memberPrice: '26.9', originalPrice: '39.9', unit: '/盒', image: DDMC.media('cherry', { glyph: '🍒', tone: 'red' }) },
      { id: 'p2', category: 'hot', titleTag: '当季', title: '丹东红颜奶油草莓 约300g/盒', benefit: '大棚现摘｜奶香浓郁', rankTag: '回头客热买榜 第2名', mktTag: '特价', price: '20.9', memberPrice: '18.8', originalPrice: '26.8', unit: '/盒', image: DDMC.media('strawberry', { glyph: '🍓', tone: 'rose' }) },
      { id: 'p3', category: 'tropical', titleTag: '疯抢', title: '海南小米蕉 约500g/把', benefit: '软糯香甜｜自然树熟', rankTag: '热带水果榜 第1名', mktTag: '特价直降', price: '9.8', memberPrice: '8.9', originalPrice: '13.9', unit: '/把', image: DDMC.media('banana', { glyph: '🍌', tone: 'amber' }) },
      { id: 'p4', category: 'tropical', titleTag: '', title: '越南红心火龙果 2个装(约750g)', benefit: '皮薄肉厚｜花青素满满', rankTag: '', mktTag: '2件8.8折', price: '13.5', memberPrice: '11.9', originalPrice: '16.9', unit: '/份', image: DDMC.media('dragonfruit', { glyph: '🍉', tone: 'red' }) },
      { id: 'p5', category: 'gift', titleTag: '礼盒', title: '新疆树上干鲜杏 500g/盒', benefit: '核心产区｜果香浓郁多汁', rankTag: '送礼体面榜 第1名', mktTag: '满39减8', price: '25.9', memberPrice: '22.9', originalPrice: '32.0', unit: '/盒', image: DDMC.media('apricot', { glyph: '🍑', tone: 'amber' }) },
      { id: 'p6', category: 'gift', titleTag: '尝鲜', title: '云南千禧脆甜小番茄 500g/盒', benefit: '皮薄爆汁｜酸甜爽口', rankTag: '', mktTag: '满39减8', price: '12.9', memberPrice: '11.5', originalPrice: '16.8', unit: '/盒', image: DDMC.media('cherry-tomato', { glyph: '🍅', tone: 'red' }) }
    ];

    const ALL_PRODUCTS = [...FLASH_PRODUCTS, ...WATERFALL_PRODUCTS];

    // 【第 2 段：状态机与交互事件区】
    let state = {
      activeCategory: 'all',
      claimedRegular: false,
      claimedMember: false,
      couponFilter: null,
      soldOutMode: false,
      orderNo: null,
      cart: { f1: 1, p2: 1 }
    };

    function resetByStateName(stateName) {
      DDMC.closeSheet();
      if (stateName === 'default') {
        state = { activeCategory: 'all', claimedRegular: false, claimedMember: false, couponFilter: null, soldOutMode: false, orderNo: null, cart: { f1: 1, p2: 1 } };
      } else if (stateName === 'claimed') {
        state = { activeCategory: 'all', claimedRegular: true, claimedMember: true, couponFilter: 'regular', soldOutMode: false, orderNo: null, cart: { f1: 1, p1: 1 } };
      } else if (stateName === 'freeShipping') {
        state = { activeCategory: 'all', claimedRegular: true, claimedMember: false, couponFilter: null, soldOutMode: false, orderNo: null, cart: { p1: 1, p2: 1, p3: 1 } };
      } else if (stateName === 'discountSheet') {
        state = { activeCategory: 'all', claimedRegular: true, claimedMember: true, couponFilter: null, soldOutMode: false, orderNo: null, cart: { p1: 1, p2: 1, p3: 1 } };
      } else if (stateName === 'soldOut') {
        state = { activeCategory: 'all', claimedRegular: false, claimedMember: false, couponFilter: null, soldOutMode: true, orderNo: null, cart: { p3: 1 } };
      }
    }

    function calcSummary() {
      let count = 0;
      let rawTotal = 0;
      for (const [id, qty] of Object.entries(state.cart)) {
        if (!qty || qty <= 0) continue;
        const item = ALL_PRODUCTS.find(p => p.id === id);
        if (!item) continue;
        count += qty;
        rawTotal += parseFloat(item.price) * qty;
      }
      let couponDiscount = 0;
      let appliedCouponName = '';
      if (state.claimedMember && rawTotal >= SCENE_CONFIG.coupons.member.threshold) {
        couponDiscount = parseFloat(SCENE_CONFIG.coupons.member.amount);
        appliedCouponName = SCENE_CONFIG.coupons.member.label;
      } else if (state.claimedRegular && rawTotal >= SCENE_CONFIG.coupons.regular.threshold) {
        couponDiscount = parseFloat(SCENE_CONFIG.coupons.regular.amount);
        appliedCouponName = SCENE_CONFIG.coupons.regular.label;
      }
      const finalTotal = Math.max(0, rawTotal - couponDiscount);
      const diffForFreeShip = Math.max(0, SCENE_CONFIG.freeShippingThreshold - finalTotal);
      return {
        count,
        rawTotal: rawTotal.toFixed(1),
        couponDiscount: couponDiscount.toFixed(1),
        appliedCouponName,
        finalTotal: finalTotal.toFixed(1),
        diffForFreeShip: diffForFreeShip.toFixed(1),
        isFreeShip: finalTotal >= SCENE_CONFIG.freeShippingThreshold && count > 0
      };
    }

    window.handleClaimCoupon = function (type) {
      const rule = SCENE_CONFIG.coupons[type];
      const claimed = type === 'regular' ? state.claimedRegular : state.claimedMember;
      if (claimed) {
        state.couponFilter = state.couponFilter === type ? null : type;
        renderView();
        DDMC.toast(state.couponFilter === type ? '已筛选可用' + rule.label + '的商品' : '已取消券范围筛选');
        return;
      }
      if (type === 'regular') state.claimedRegular = true;
      else state.claimedMember = true;
      const summary = calcSummary();
      const gap = Math.max(0, rule.threshold - parseFloat(summary.rawTotal));
      state.couponFilter = type;
      renderView();
      DDMC.toast(gap > 0
        ? '领券成功：再买 ¥' + gap.toFixed(1) + ' 即可抵扣 ¥' + rule.amount
        : '领券成功：已自动抵扣 ¥' + rule.amount);
    };

    window.handleAddCart = function (id, isOut) {
      if (isOut) {
        DDMC.toast('已设置到货提醒，补货第一时间通知');
        return;
      }
      state.cart[id] = (state.cart[id] || 0) + 1;
      renderView();
      DDMC.toast('已加入购物车');
    };

    window.handleStepCart = function (id, delta) {
      const next = (state.cart[id] || 0) + delta;
      if (next <= 0) delete state.cart[id];
      else state.cart[id] = next;
      renderView();
    };

    window.handleSelectCategory = function (cat) {
      state.activeCategory = cat;
      renderView();
    };

    window.handleOpenCheckout = function () {
      const summary = calcSummary();
      if (summary.count === 0) return;
      if (DDMC.hasPage('checkout')) {
        DDMC.store.checkout = {
          items: ALL_PRODUCTS.filter(p => state.cart[p.id] > 0).map(p => ({ ...p, qty: state.cart[p.id] })),
          discount: Number(summary.couponDiscount),
          discountLabel: summary.appliedCouponName || '优惠券'
        };
        DDMC.go('checkout');
        return;
      }
      DDMC.openSheet('checkout-sheet');
    };

    window.handleSubmitOrder = function () {
      const summary = calcSummary();
      state.orderNo = 'DD' + Date.now().toString().slice(-10);
      state.cart = {};
      state.couponFilter = null;
      DDMC.closeSheet();
      renderView();
      DDMC.toast('下单成功，实付 ¥' + summary.finalTotal);
    };

    window.handleFinishOrder = function () {
      state.orderNo = null;
      renderView();
    };

    // 【第 3 段：独立楼层与半屏浮层渲染函数区】
    function renderBlockHeroBanner() {
      return (
        '<div data-ddmc-block="PromoHeroBanner" class="px-9 flex flex-col gap-6">' +
          '<div class="rounded-card overflow-hidden relative p-12 flex items-center justify-between" style="background:var(--color-bg-card);">' +
            '<div class="flex flex-col gap-4 min-w-0 flex-1">' +
              '<div class="flex items-center gap-6">' +
                '<span class="type-header-10 text-inverse px-6 py-2 rounded-3" style="background:var(--color-brand-default);">' + SCENE_CONFIG.heroTag + '</span>' +
                '<button type="button" onclick="DDMC.openSheet(\'rule-sheet\')" class="type-standard-11 text-tertiary flex items-center gap-2">规则' + DDMC.icon('Right 2', 12, 'icon-tertiary') + '</button>' +
              '</div>' +
              '<span class="type-header-18 text-primary">' + SCENE_CONFIG.pageTitle + '</span>' +
              '<span class="type-standard-11 text-secondary">' + SCENE_CONFIG.heroSubtitle + '</span>' +
            '</div>' +
            '<img src="' + DDMC.sceneBanner({ glyphs: ['🍒', '🥭', '🍓'], tone: 'green', width: 120, height: 96 }) + '" alt="" class="rounded-8 shrink-0" style="width:96px;height:76px;object-fit:cover;" />' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockCouponBelt() {
      const list = [
        { ...SCENE_CONFIG.coupons.regular, claimed: state.claimedRegular, isMember: false },
        { ...SCENE_CONFIG.coupons.member, claimed: state.claimedMember, isMember: true }
      ];
      return (
        '<div data-ddmc-block="CouponBelt" class="px-9 flex flex-col gap-6">' +
          '<div class="bg-card rounded-card p-12 flex flex-col gap-9">' +
            '<div class="flex items-center justify-between">' +
              '<span class="type-header-16 text-primary">专场神券 · 领券再省</span>' +
              '<span class="type-standard-11 text-tertiary">' + (state.couponFilter ? '当前仅看可用券商品' : '结算自动选最优券') + '</span>' +
            '</div>' +
            '<div class="flex flex-col gap-6">' +
              list.map(c => {
                const bg = c.isMember ? 'var(--color-member-subtle)' : 'var(--coupon-card-regular-bg)';
                const bd = c.isMember ? 'var(--color-border-brand)' : 'var(--coupon-card-regular-border)';
                const isFiltering = state.couponFilter === c.id;
                const btnLabel = c.claimed ? (isFiltering ? '取消筛选' : '看可用商品') : '立即领取';
                const btnStyle = c.claimed
                  ? 'background:var(--color-bg-card);color:var(--color-brand-default);border:0.5px solid var(--color-brand-default);'
                  : 'background:var(--coupon-card-cta-bg);';
                return (
                  '<div class="flex items-center rounded-8 overflow-hidden" style="min-height:var(--coupon-card-content-min-height);background:' + bg + ';border:0.5px solid ' + bd + ';">' +
                    '<div class="flex flex-col items-center justify-center shrink-0" style="width:var(--coupon-card-amount-width);">' +
                      DDMC.price(c.amount, { size: 'detail', tone: c.isMember ? 'member' : 'default' }) +
                      '<span class="type-standard-10 ' + (c.isMember ? 'text-member-text' : 'text-price') + '">满' + c.threshold + '可用</span>' +
                    '</div>' +
                    '<div class="flex flex-1 min-w-0 items-center justify-between px-12 py-9" style="border-left:0.5px dashed var(--coupon-card-divider);">' +
                      '<div class="flex flex-col gap-2 min-w-0">' +
                        '<span class="type-header-14 text-primary truncate">' + c.title + '</span>' +
                        '<span class="type-standard-11 text-tertiary truncate">' + c.desc + '</span>' +
                      '</div>' +
                      '<button type="button" onclick="handleClaimCoupon(\'' + c.id + '\')" class="rounded-full px-12 py-3 type-header-12 text-inverse shrink-0" style="' + btnStyle + '">' + btnLabel + '</button>' +
                    '</div>' +
                  '</div>'
                );
              }).join('') +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockFlashSale() {
      return (
        '<div data-ddmc-block="FlashSaleSwimlane" class="px-9">' +
          '<div class="bg-card rounded-card p-12 flex flex-col gap-9">' +
            '<div class="flex items-center justify-between">' +
              '<div class="flex items-center gap-6">' +
                '<span class="type-header-16 text-primary">限时疯抢</span>' +
                '<span class="type-header-10 text-inverse px-4 py-2 rounded-3" style="background:var(--color-price-default);">距本场结束 01:28:46</span>' +
              '</div>' +
              '<span class="type-standard-11 text-tertiary">' + (state.soldOutMode ? '部分爆款已抢光' : '补贴直降') + '</span>' +
            '</div>' +
            '<div class="grid grid-cols-3 gap-6">' +
              FLASH_PRODUCTS.map((item, idx) => {
                const isOut = state.soldOutMode && idx === 0;
                const qty = state.cart[item.id] || 0;
                return (
                  '<div class="flex flex-col gap-4 min-w-0">' +
                    '<div class="relative rounded-8 overflow-hidden w-full" style="aspect-ratio:1/1;background:var(--cart-item-group-image-overlay);">' +
                      '<img src="' + item.image + '" alt="" class="w-full h-full object-cover" />' +
                      (isOut ? '<div class="absolute inset-0 flex items-center justify-center" style="background:var(--color-overlay-mask);"><span class="type-header-11 text-inverse">已抢光</span></div>' : '') +
                    '</div>' +
                    '<span class="type-header-12 text-primary truncate">' + item.title + '</span>' +
                    '<div class="flex items-center justify-between">' +
                      DDMC.price(item.price, { size: 'compact' }) +
                      DDMC.cartButton({ size: 'small', count: qty, outOfStock: isOut, onClickAttr: 'onclick="handleAddCart(\'' + item.id + '\',' + isOut + ')"' }) +
                    '</div>' +
                  '</div>'
                );
              }).join('') +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockCategoryTabs() {
      return (
        '<div data-ddmc-block="CategoryTabs" class="px-9 flex items-center gap-6 overflow-x-auto">' +
          SCENE_CONFIG.categories.map(cat => {
            const active = state.activeCategory === cat.key;
            const cls = active ? 'text-inverse type-header-12' : 'bg-card text-secondary type-standard-12';
            const style = active ? 'background:var(--color-brand-default);' : '';
            return '<button type="button" onclick="handleSelectCategory(\'' + cat.key + '\')" class="rounded-full px-12 py-6 shrink-0 ' + cls + '" style="' + style + '">' + cat.label + '</button>';
          }).join('') +
        '</div>'
      );
    }

    function renderBlockWaterfall() {
      const couponRule = state.couponFilter ? SCENE_CONFIG.coupons[state.couponFilter] : null;
      const items = WATERFALL_PRODUCTS
        .filter(p => state.activeCategory === 'all' || p.category === state.activeCategory)
        .filter(p => !couponRule || couponRule.scope(p));

      return (
        '<div data-ddmc-block="ProductWaterfall" class="px-9 flex flex-col gap-6">' +
          (items.length === 0
            ? '<div class="bg-card rounded-card p-24 text-center type-standard-12 text-tertiary">当前筛选条件下暂无鲜果，点击上方分类查看全部</div>'
            : '<div class="grid grid-cols-2 gap-9">' +
                items.map(item => {
                  const qty = state.cart[item.id] || 0;
                  return (
                    '<div class="bg-card rounded-card overflow-hidden flex flex-col">' +
                      '<div class="relative w-full" style="aspect-ratio:1/1;background:var(--cart-item-group-image-overlay);">' +
                        '<img src="' + item.image + '" alt="" class="w-full h-full object-cover" />' +
                      '</div>' +
                      '<div class="p-9 flex flex-col flex-1 justify-between gap-6">' +
                        '<div class="flex flex-col gap-4">' +
                          '<p class="type-header-14 text-primary line-clamp-2">' +
                            (item.titleTag ? '<span class="inline-flex items-center px-3 rounded-3 type-header-10 text-inverse" style="background:var(--title-tag-color-frenzy);margin-right:3px;">' + item.titleTag + '</span>' : '') +
                            item.title +
                          '</p>' +
                          '<span class="type-standard-11 text-tertiary truncate">' + item.benefit + '</span>' +
                          '<div class="flex flex-wrap gap-3">' +
                            '<span class="type-standard-10 px-3 rounded-3" style="background:var(--tag-bg-red-subtle);color:var(--color-price-default);border:0.5px solid var(--color-status-error-border);">' + item.mktTag + '</span>' +
                            (item.rankTag ? '<span class="type-standard-10 px-3 rounded-3" style="background:var(--product-card-rank-tag-bg);color:var(--product-card-rank-tag-text);">' + item.rankTag + '</span>' : '') +
                          '</div>' +
                        '</div>' +
                        '<div class="flex items-end justify-between mt-3">' +
                          DDMC.price(item.price, { size: 'card', unit: item.unit, originalPrice: item.originalPrice }) +
                          DDMC.cartButton({ size: 'large', count: qty, onClickAttr: 'onclick="handleAddCart(\'' + item.id + '\', false)"' }) +
                        '</div>' +
                      '</div>' +
                    '</div>'
                  );
                }).join('') +
              '</div>') +
        '</div>'
      );
    }

    function renderSheets(summary) {
      const cartItems = Object.entries(state.cart)
        .filter(([, q]) => q > 0)
        .map(([id, qty]) => {
          const item = ALL_PRODUCTS.find(p => p.id === id);
          return item ? { ...item, qty } : null;
        })
        .filter(Boolean);

      document.getElementById('app-sheets').innerHTML =
        '<div id="discount-sheet" class="ddmc-sheet-backdrop" data-open="false" onclick="if(event.target===this)DDMC.closeSheet()">' +
          '<div class="ddmc-sheet-panel" data-height="auto">' +
            '<div class="ddmc-sheet-header border-b">' +
              '<span class="type-header-16 text-primary">优惠与已选明细</span>' +
              '<button type="button" class="ddmc-sheet-close" onclick="DDMC.closeSheet()" aria-label="关闭">' + DDMC.icon('Sheet Close', 24) + '</button>' +
            '</div>' +
            '<div class="ddmc-sheet-body p-12 flex flex-col gap-9">' +
              '<div class="bg-card rounded-card p-12 flex flex-col gap-6" style="border:0.5px solid var(--price-estimate-border);background:var(--price-estimate-header-bg);">' +
                '<div class="flex items-center justify-between"><span class="type-header-14 text-primary">预估到手总价</span>' + DDMC.price(summary.finalTotal, { size: 'detail' }) + '</div>' +
                '<div class="flex items-center justify-between type-standard-12 text-secondary"><span>商品原价合计（' + summary.count + '件）</span><span>¥' + summary.rawTotal + '</span></div>' +
                '<div class="flex items-center justify-between type-standard-12 text-price"><span>优惠券抵扣' + (summary.appliedCouponName ? '（' + summary.appliedCouponName + '）' : '（未达门槛）') + '</span><span>-¥' + summary.couponDiscount + '</span></div>' +
              '</div>' +
              '<div class="bg-card rounded-card p-12 flex flex-col gap-6">' +
                '<span class="type-header-14 text-primary">已选商品（' + summary.count + '）</span>' +
                (cartItems.length === 0
                  ? '<p class="type-standard-12 text-tertiary py-12 text-center">购物车还没有选中商品</p>'
                  : cartItems.map(item =>
                      '<div class="flex items-center justify-between py-6 border-t gap-6">' +
                        '<div class="flex items-center gap-9 min-w-0 flex-1">' +
                          '<img src="' + item.image + '" alt="" class="rounded-6 shrink-0" style="width:44px;height:44px;object-fit:cover;" />' +
                          '<div class="flex flex-col gap-2 min-w-0 flex-1">' +
                            '<span class="type-header-12 text-primary truncate">' + item.title + '</span>' +
                            DDMC.price(item.price, { size: 'compact', unit: item.unit }) +
                          '</div>' +
                        '</div>' +
                        DDMC.stepper({ count: item.qty, onMinusAttr: 'onclick="handleStepCart(\'' + item.id + '\',-1)"', onPlusAttr: 'onclick="handleStepCart(\'' + item.id + '\',1)"' }) +
                      '</div>'
                    ).join('')) +
              '</div>' +
            '</div>' +
            DDMC.homeIndicator('bg-card') +
          '</div>' +
        '</div>' +

        '<div id="rule-sheet" class="ddmc-sheet-backdrop" data-open="false" onclick="if(event.target===this)DDMC.closeSheet()">' +
          '<div class="ddmc-sheet-panel" data-height="auto">' +
            '<div class="ddmc-sheet-header border-b"><span class="type-header-16 text-primary">活动规则</span><button type="button" class="ddmc-sheet-close" onclick="DDMC.closeSheet()" aria-label="关闭">' + DDMC.icon('Sheet Close', 24) + '</button></div>' +
            '<div class="ddmc-sheet-body p-16 flex flex-col gap-9 bg-card">' +
              '<p class="type-paragraph-12 text-secondary">1. 专场神券：满39减8元券适用于非礼盒鲜果；绿卡满59减12元券全场通用。</p>' +
              '<p class="type-paragraph-12 text-secondary">2. 满49元免运费，优惠抵扣后按实付金额核算门槛。</p>' +
            '</div>' +
            DDMC.homeIndicator('bg-card') +
          '</div>' +
        '</div>' +

        '<div id="checkout-sheet" class="ddmc-sheet-backdrop" data-open="false" onclick="if(event.target===this)DDMC.closeSheet()">' +
          '<div class="ddmc-sheet-panel" data-height="auto">' +
            '<div class="ddmc-sheet-header border-b"><span class="type-header-16 text-primary">确认订单</span><button type="button" class="ddmc-sheet-close" onclick="DDMC.closeSheet()" aria-label="关闭">' + DDMC.icon('Sheet Close', 24) + '</button></div>' +
            '<div class="ddmc-sheet-body p-12 flex flex-col gap-9">' +
              '<div class="bg-card rounded-card p-12 flex flex-col gap-6">' +
                '<div class="flex items-center justify-between type-standard-12 text-secondary"><span>配送地址</span><span class="text-primary">张江创意工坊·集镇站 · 29分钟达</span></div>' +
                '<div class="flex items-center justify-between type-standard-12 text-secondary border-t pt-6"><span>商品合计</span><span>¥' + summary.rawTotal + '</span></div>' +
                '<div class="flex items-center justify-between type-standard-12 text-price"><span>优惠券抵扣</span><span>-¥' + summary.couponDiscount + '</span></div>' +
                '<div class="flex items-center justify-between border-t pt-6"><span class="type-header-14 text-primary">待支付</span>' + DDMC.price(summary.finalTotal, { size: 'detail' }) + '</div>' +
              '</div>' +
            '</div>' +
            '<div class="px-12 py-9 flex items-center gap-12 border-t bg-card">' +
              '<button type="button" onclick="DDMC.closeSheet()" class="ddmc-btn ddmc-btn--neutral ddmc-btn--xlarge" style="min-width:96px;">再想想</button>' +
              '<button type="button" onclick="handleSubmitOrder()" class="ddmc-btn ddmc-btn--danger ddmc-btn--xlarge ddmc-btn--full">提交订单 · ¥' + summary.finalTotal + '</button>' +
            '</div>' +
            DDMC.homeIndicator('bg-card') +
          '</div>' +
        '</div>';
    }

    function renderView(openSheetId) {
      state.cart = DDMC.cart.sync(ALL_PRODUCTS, state.cart);
      const summary = calcSummary();
      const orderSuccessBanner = state.orderNo
        ? '<div data-ddmc-block="OrderSuccessBanner" class="px-9"><div class="bg-brand-subtle rounded-card p-12 flex items-center justify-between" style="border:0.5px solid var(--color-border-brand);"><div class="flex flex-col gap-2"><span class="type-header-14 text-brand">下单成功 · 正在为您极速分拣</span><span class="type-standard-11 text-secondary">订单号 ' + state.orderNo + '</span></div><button type="button" onclick="handleFinishOrder()" class="ddmc-btn ddmc-btn--secondary ddmc-btn--medium">继续逛</button></div></div>'
        : '';

      document.getElementById('app-root').innerHTML =
        '<div class="ddmc-page-scroll">' +
          '<div class="relative">' +
            '<div class="pointer-events-none absolute inset-x-0 top-0" style="height:var(--secondary-template-header-backdrop-height);background-image:var(--secondary-template-header-backdrop);"><div class="ddmc-image-dim"></div></div>' +
            '<div class="relative flex flex-col gap-9 pb-16">' +
              '<div>' +
                DDMC.statusBar('light') +
                DDMC.navBar({ appearance: 'immersive', title: SCENE_CONFIG.pageTitle, onBackAttr: 'onclick="DDMC.back(\'home\', \'返回首页\')"', showCart: true, cartCount: DDMC.cart.count(summary.count), onCartAttr: 'onclick="DDMC.openSheet(\'discount-sheet\')"', showShare: true, onShareAttr: 'onclick="DDMC.toast(\'已复制专场链接\')"' }) +
              '</div>' +
              orderSuccessBanner +
              renderBlockHeroBanner() +
              renderBlockCouponBelt() +
              renderBlockFlashSale() +
              renderBlockCategoryTabs() +
              renderBlockWaterfall() +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div data-ddmc-block="CartSettleBar" class="shrink-0 bg-card border-t">' +
          '<div class="px-12 py-4 flex items-center justify-between" style="background:var(--color-bg-brand-subtle);">' +
            '<span class="type-standard-11 text-brand">' + (summary.isFreeShip ? '已满49元，本单享免运费配送' : '再买 ¥' + summary.diffForFreeShip + ' 即可免运费') + '</span>' +
            '<button type="button" onclick="DDMC.openSheet(\'discount-sheet\')" class="type-standard-11 text-brand">查看明细 &gt;</button>' +
          '</div>' +
          '<div class="flex items-center justify-between px-12 py-6">' +
            '<button type="button" onclick="DDMC.openSheet(\'discount-sheet\')" class="flex flex-col items-start">' +
              '<div class="flex items-baseline gap-3"><span class="type-standard-12 text-primary">合计:</span>' + DDMC.price(summary.finalTotal, { size: 'card' }) + '</div>' +
              '<span class="type-standard-10 text-price">' + (parseFloat(summary.couponDiscount) > 0 ? '已省 ¥' + summary.couponDiscount + ' · 优惠明细 >' : '共 ' + summary.count + ' 件 · 点击查看明细 >') + '</span>' +
            '</button>' +
            '<button type="button" onclick="handleOpenCheckout()" ' + (summary.count === 0 ? 'disabled' : '') + ' class="ddmc-btn ddmc-btn--danger ddmc-btn--xlarge" style="min-width:var(--cart-settle-bar-button-width);">去结算(' + summary.count + ')</button>' +
          '</div>' +
          DDMC.homeIndicator('bg-card') +
        '</div>';

      renderSheets(summary);
      if (openSheetId) setTimeout(() => DDMC.openSheet(openSheetId), 30);
    }

    DDMC.setupPrototype({
      states: {
        default:       { label: '默认会场态' },
        claimed:       { label: '已领双券筛选态' },
        freeShipping:  { label: '已满49免运费态' },
        discountSheet: { label: '优惠明细半屏展开态' },
        soldOut:       { label: '爆款售罄态' }
      },
      onRender(stateName) {
        resetByStateName(stateName);
        renderView(stateName === 'discountSheet' ? 'discount-sheet' : '');
      },
      onShow() {
        renderView();
      }
    });
