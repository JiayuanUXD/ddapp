    // =========================================================================
    // 场景母版：cart（购物车页 · 绿卡省钱条/多阶梯满赠换购/4列换购泳道/分组勾选/我常买/优惠明细）
    // 对应 Figma：购物车 (25723:195126) / 我常买 (25708:105045) / 明细弹窗 (25708:106019) / 凑单弹窗 (25708:106344) / 全场换购 (25708:109455)
    // 三段式结构：1. 数据配置区 → 2. 状态机与交互区 → 3. 独立楼层渲染区
    // =========================================================================

    // 【第 1 段：场景数据与文案配置区】
    const SCENE_CONFIG = {
      address: { title: '张江创意工坊·集镇站' },
      freeShippingThreshold: 49,
      promoThreshold: 39,
      promoDiscount: 8,
      giftThreshold: 29,
      fullGiftThreshold: 40,
      bundleCount: 3,      // 满折：group 为 discount 的商品满 3 件
      bundleRate: 0.8,     // 满折：享 8 折
      vipExtraSave: '10.26',
      swapItems: [
        { id: 'sw1', badge: '7折', title: '去皮白萝卜段 约400g', price: 4.9, originalPrice: '6.9', image: DDMC.media('cart-swap-1') },
        { id: 'sw2', badge: '7折', title: '麻婆风味牛油锅底', price: 14.9, originalPrice: '20.8', image: DDMC.media('cart-swap-2') },
        { id: 'sw3', badge: '7折', title: '老北京石磨二八酱', price: 9.9, originalPrice: '13.9', image: DDMC.media('cart-swap-3') },
        { id: 'sw4', badge: '7折', title: '鲜切牛肉片 200g', price: 16.9, originalPrice: '23.8', image: DDMC.media('cart-swap-4') }
      ],
      giftItem: {
        title: '【指定风味】艾草精美小锤1个',
        price: '0',
        originalPrice: '12.8',
        image: DDMC.media('cart-gift')
      },
      items: [
        { id: 'k1', group: 'swap', badge: '换购', title: '元气森林气泡水乳酸菌味 480ml', spec: '仅今日可配送', price: 8.9, originalPrice: '12.8', image: DDMC.media('cart-soda') },
        { id: 'k2', group: 'discount', badge: '', title: '丹东红颜奶油草莓 约300g/盒', spec: '约300g/盒 · 满3件8折', price: 20.9, originalPrice: '26.8', image: DDMC.media('strawberry') },
        { id: 'k3', group: 'discount', badge: '', title: '鲜活青壳基围虾 约250g/份', spec: '充氧鲜活配送', price: 19.9, originalPrice: '24.9', image: DDMC.media('shrimp') },
        { id: 'k4', group: 'discount', badge: '', title: '简爱0%蔗糖高蛋白酸奶 400g', spec: '400g/杯 · 冷链直达', price: 15.9, originalPrice: '19.9', image: DDMC.media('yogurt') }
      ],
      addonItems: [
        { id: 'a1', title: '崇明有机鸡毛菜 300g', price: 4.9, image: DDMC.media('greens') },
        { id: 'a2', title: '保萝工坊黄油可颂 4只装', price: 9.9, image: DDMC.media('bakery') }
      ]
    };

    // 【第 2 段：状态机与交互事件区】
    let state = {
      activeTab: 'cart', // 'cart' | 'frequent'
      checked: { k1: true, k2: true, k3: true, k4: true },
      qty: { k1: 1, k2: 1, k3: 1, k4: 1 }
    };
    let guestItems = []; // 从其他页面加进来、本页商品数据里没有的商品
    DDMC.cart.seed(SCENE_CONFIG.items, state.qty);

    function resetByStateName(stateName) {
      DDMC.closeSheet();
      if (stateName === 'default') {
        state = { activeTab: 'cart', checked: { k1: true, k2: true, k3: true, k4: true }, qty: { k1: 1, k2: 1, k3: 1, k4: 1 } };
      } else if (stateName === 'frequentBuy') {
        state = { activeTab: 'frequent', checked: { k1: true, k2: true, k3: true, k4: true }, qty: { k1: 1, k2: 1, k3: 1, k4: 1 } };
      } else if (stateName === 'estimateSheet') {
        state = { activeTab: 'cart', checked: { k1: true, k2: true, k3: true, k4: true }, qty: { k1: 1, k2: 1, k3: 1, k4: 1 } };
      } else if (stateName === 'addonSheet') {
        state = { activeTab: 'cart', checked: { k1: true, k2: false, k3: false, k4: false }, qty: { k1: 1, k2: 1, k3: 1, k4: 1 } };
      } else if (stateName === 'empty') {
        state = { activeTab: 'cart', checked: {}, qty: {} };
      }
    }

    function getAllProducts() {
      return [...SCENE_CONFIG.items, ...SCENE_CONFIG.swapItems, ...SCENE_CONFIG.addonItems, ...guestItems];
    }

    /** 多页原型：与其他页面共用同一个购物车；新加进来的商品默认勾选 */
    function syncCart() {
      const known = getAllProducts().map(p => p.title);
      DDMC.cart.lines().filter(line => !known.includes(line.title)).forEach(line => {
        guestItems.push({ ...line, id: 'g' + (guestItems.length + 1) });
      });
      state.qty = DDMC.cart.sync(getAllProducts(), state.qty);
      for (const id of Object.keys(state.qty)) {
        if (state.checked[id] === undefined) state.checked[id] = true;
      }
    }

    /** 有确认订单页时，带上勾选的商品和已算好的优惠过去 */
    function goCheckout(summary) {
      DDMC.store.checkout = {
        items: getAllProducts().filter(p => state.checked[p.id] && state.qty[p.id] > 0).map(p => ({ ...p, qty: state.qty[p.id] })),
        discount: Number(summary.discount),
        discountLabel: '活动优惠'
      };
      DDMC.go('checkout');
    }

    function calcCartSummary() {
      const all = getAllProducts();
      let totalCount = 0;
      let checkedCount = 0;
      let rawTotal = 0;
      let bundleQty = 0;
      let bundleTotal = 0;
      for (const p of all) {
        const q = state.qty[p.id] || 0;
        if (q <= 0) continue;
        totalCount += q;
        if (state.checked[p.id]) {
          checkedCount += q;
          rawTotal += p.price * q;
          if (p.group === 'discount') {
            bundleQty += q;
            bundleTotal += p.price * q;
          }
        }
      }
      const bundleMet = bundleQty >= SCENE_CONFIG.bundleCount;
      // 先取到角再相减，保证明细各行加起来等于合计
      const bundleDiscount = bundleMet ? Math.round(bundleTotal * (1 - SCENE_CONFIG.bundleRate) * 10) / 10 : 0;
      const promoDiscount = rawTotal >= SCENE_CONFIG.promoThreshold ? SCENE_CONFIG.promoDiscount : 0;
      const finalTotal = Math.max(0, rawTotal - bundleDiscount - promoDiscount);
      const diffPromo = Math.max(0, SCENE_CONFIG.promoThreshold - rawTotal);
      const diffShip = Math.max(0, SCENE_CONFIG.freeShippingThreshold - finalTotal);
      const activeIds = all.filter(p => (state.qty[p.id] || 0) > 0).map(p => p.id);
      const allChecked = activeIds.length > 0 && activeIds.every(id => state.checked[id]);
      return {
        totalCount,
        checkedCount,
        rawTotal: rawTotal.toFixed(1),
        bundleMet,
        bundleGap: Math.max(0, SCENE_CONFIG.bundleCount - bundleQty),
        bundleDiscount: bundleDiscount.toFixed(1),
        promoDiscount: promoDiscount.toFixed(1),
        discount: (bundleDiscount + promoDiscount).toFixed(1),
        diffGift: Math.max(0, SCENE_CONFIG.giftThreshold - rawTotal).toFixed(1),
        diffFullGift: Math.max(0, SCENE_CONFIG.fullGiftThreshold - rawTotal).toFixed(1),
        finalTotal: finalTotal.toFixed(1),
        diffPromo: diffPromo.toFixed(1),
        diffShip: diffShip.toFixed(1),
        allChecked
      };
    }

    window.handleToggleCartItem = function (id) {
      state.checked[id] = !state.checked[id];
      renderView();
    };

    window.handleToggleAllCart = function () {
      const summary = calcCartSummary();
      const target = !summary.allChecked;
      for (const id of Object.keys(state.qty)) {
        if (state.qty[id] > 0) state.checked[id] = target;
      }
      renderView();
    };

    window.handleCartStep = function (id, delta) {
      const next = (state.qty[id] || 0) + delta;
      if (next <= 0) {
        delete state.qty[id];
        delete state.checked[id];
      } else {
        state.qty[id] = next;
        state.checked[id] = true;
      }
      renderView();
    };

    window.handleCartTab = function (tab) {
      state.activeTab = tab;
      renderView();
    };

    window.handleCartCheckout = function () {
      const summary = calcCartSummary();
      if (summary.checkedCount === 0) return;
      if (DDMC.hasPage('checkout')) goCheckout(summary);
      else DDMC.openSheet('estimate-sheet');
    };

    window.handleSubmitCartOrder = function () {
      const summary = calcCartSummary();
      if (summary.checkedCount === 0) return;
      if (DDMC.hasPage('checkout')) {
        goCheckout(summary);
        return;
      }
      state.paidOrder = { no: 'DD' + Date.now().toString().slice(-10), amount: summary.finalTotal, count: summary.checkedCount };
      for (const id of Object.keys(state.checked)) {
        if (!state.checked[id]) continue;
        delete state.qty[id];
        delete state.checked[id];
      }
      DDMC.closeSheet();
      renderView();
    };

    window.handleFinishCartOrder = function () {
      state.paidOrder = null;
      renderView();
    };

    // 【第 3 段：独立楼层与半屏浮层渲染函数区】
    function renderBlockCartHeader(summary) {
      return (
        '<div data-ddmc-block="CartHeader" class="shrink-0 bg-card flex flex-col">' +
          DDMC.statusBar('dark') +
          '<div class="px-12 pb-4 flex items-center gap-3">' +
            '<span class="type-standard-10 text-secondary truncate">配送至：' + (DDMC.store.address || SCENE_CONFIG.address).title + ' &gt;</span>' +
          '</div>' +
          '<div class="flex items-center justify-between px-12 pb-6">' +
            '<div class="flex items-center gap-12">' +
              '<button type="button" onclick="handleCartTab(\'cart\')" class="' + (state.activeTab === 'cart' ? 'type-header-18 text-primary' : 'type-standard-14 text-secondary') + '">购物车(' + summary.totalCount + ')</button>' +
              '<button type="button" onclick="handleCartTab(\'frequent\')" class="flex items-center gap-4 ' + (state.activeTab === 'frequent' ? 'type-header-18 text-primary' : 'type-standard-14 text-secondary') + '">' +
                '<span>我常买</span>' +
                '<span class="type-header-10 px-4 py-2 rounded-full ddmc-promo-pill-red">2件降价</span>' +
              '</button>' +
            '</div>' +
            '<div class="flex items-center gap-9 type-standard-12 text-secondary">' +
              '<button type="button" onclick="DDMC.go(\'coupons\', \'查看3张可用优惠券\')">优惠券(3)</button>' +
              '<button type="button" onclick="DDMC.toast(\'进入购物车批量管理\')">管理</button>' +
            '</div>' +
          '</div>' +
          '<div class="px-9 pb-8">' +
            '<button type="button" onclick="DDMC.go(\'vip-club\', \'进入绿卡会员开通页\')" class="ddmc-vip-strip rounded-8 px-9 py-6 w-full flex items-center justify-between">' +
              '<span class="type-header-11">开通绿卡会员，本单预计多省 ' + SCENE_CONFIG.vipExtraSave + ' 元</span>' +
              '<span class="type-header-11 shrink-0">去看看 &gt;</span>' +
            '</button>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockCartOrderSuccess() {
      return (
        '<div data-ddmc-block="CartOrderSuccess" class="px-9 pt-9">' +
          '<div class="bg-card rounded-card p-16 flex flex-col items-center gap-9 text-center">' +
            DDMC.icon('circle-Check', 32, 'icon-brand') +
            '<span class="type-header-16 text-primary">下单成功，预计 29 分钟送达</span>' +
            '<div class="flex items-baseline gap-4"><span class="type-standard-12 text-secondary">共 ' + state.paidOrder.count + ' 件，实付</span>' + DDMC.price(state.paidOrder.amount, { size: 'card' }) + '</div>' +
            '<span class="type-standard-11 text-tertiary">订单号 ' + state.paidOrder.no + '</span>' +
            '<button type="button" onclick="handleFinishCartOrder()" class="ddmc-btn ddmc-btn--secondary ddmc-btn--large">返回购物车</button>' +
          '</div>' +
        '</div>'
      );
    }

    function renderCartRow(item, summary) {
      const checked = !!state.checked[item.id];
      const showEstimate = checked && summary.bundleMet && item.group === 'discount';
      const q = state.qty[item.id] || 0;
      return (
        '<div class="flex items-center gap-8 py-6 border-b">' +
          '<button type="button" onclick="handleToggleCartItem(\'' + item.id + '\')" class="shrink-0">' + DDMC.icon(checked ? 'circle-Check' : 'Check 1', 20, checked ? 'icon-brand' : 'icon-tertiary') + '</button>' +
          '<img src="' + item.image + '" alt="" class="rounded-8 shrink-0" style="width:68px;height:68px;object-fit:cover;background:var(--cart-item-group-image-overlay);" />' +
          '<div class="flex flex-col flex-1 min-w-0 justify-between gap-3">' +
            '<div class="flex items-center gap-4 min-w-0">' +
              (item.badge ? '<span class="type-header-10 px-3 rounded-3 shrink-0 ddmc-promo-pill-pink">' + item.badge + '</span>' : '') +
              '<span class="type-header-12 text-primary truncate">' + item.title + '</span>' +
            '</div>' +
            '<span class="type-standard-10 text-tertiary truncate">' + (item.spec || '产地直采') + '</span>' +
            '<div class="flex items-center justify-between gap-4">' +
              '<div class="flex flex-col">' +
                DDMC.price(item.price, { size: 'compact', originalPrice: item.originalPrice }) +
                (showEstimate ? '<span class="type-standard-10 text-price">¥' + (item.price * SCENE_CONFIG.bundleRate).toFixed(1) + ' 预估到手价</span>' : '') +
              '</div>' +
              DDMC.stepper({ count: q, onMinusAttr: 'onclick="handleCartStep(\'' + item.id + '\',-1)"', onPlusAttr: 'onclick="handleCartStep(\'' + item.id + '\',1)"' }) +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockCartItems(summary) {
      const activeItems = getAllProducts().filter(p => (state.qty[p.id] || 0) > 0);
      if (activeItems.length === 0) {
        if (state.paidOrder) return '';
        return (
          '<div data-ddmc-block="CartEmptyState" class="p-16 flex flex-col gap-12">' +
            '<div class="bg-card rounded-card p-24 flex flex-col items-center gap-9 text-center">' +
              '<span class="type-header-16 text-primary">购物车还是空的</span>' +
              '<span class="type-standard-12 text-tertiary">去逛逛当季鲜果或复购常买好物吧</span>' +
              '<button type="button" onclick="handleCartStep(\'k2\', 1)" class="ddmc-btn ddmc-btn--primary ddmc-btn--large">一键加购热销草莓</button>' +
            '</div>' +
          '</div>'
        );
      }

      const bundleGroup = activeItems.filter(p => p.group === 'discount');
      const otherGroup = activeItems.filter(p => p.group !== 'discount');

      return (
        '<div data-ddmc-block="CartItemGroup" class="p-9 flex flex-col gap-8">' +
          '<div class="bg-card rounded-card p-9 flex flex-col gap-6">' +
            (parseFloat(summary.diffGift) > 0
              ? DDMC.promoStrip({ tag: '满赠活动', text: '满29元可得免费赠品，还差¥' + summary.diffGift, actionText: '去凑单 >', onActionAttr: 'onclick="DDMC.openSheet(\'addon-sheet\')"' })
              : DDMC.promoStrip({ tag: '满赠活动', text: '已满29元，可获得免费赠品', actionText: '选择赠品 >', onActionAttr: 'onclick="DDMC.toast(\'已自动加入满赠好礼\')"' })) +
            DDMC.promoStrip({
              tag: '全场换购',
              text: parseFloat(summary.diffPromo) > 0 ? '满39元享超值换购，还差¥' + summary.diffPromo : '已满39元，以下好物享7折起换购',
              actionText: '去凑单 >',
              onActionAttr: 'onclick="DDMC.openSheet(\'addon-sheet\')"'
            }) +
            '<div class="grid grid-cols-4 gap-6 py-4 border-b">' +
              SCENE_CONFIG.swapItems.map(sw => (
                '<div class="flex flex-col gap-3 min-w-0">' +
                  '<div class="relative rounded-6 overflow-hidden w-full" style="aspect-ratio:1/1;background:var(--cart-item-group-image-overlay);">' +
                    '<img src="' + sw.image + '" alt="" class="w-full h-full object-cover" />' +
                    '<span class="absolute top-0 right-0 px-3 rounded-3 type-header-10 ddmc-promo-pill-red">' + sw.badge + '</span>' +
                  '</div>' +
                  '<span class="type-standard-10 text-primary truncate">' + sw.title + '</span>' +
                  '<div class="flex items-center justify-between gap-2">' +
                    DDMC.price(sw.price, { size: 'compact' }) +
                    DDMC.cartButton({ size: 'small', count: state.qty[sw.id] || 0, onClickAttr: 'onclick="handleCartStep(\'' + sw.id + '\',1)"' }) +
                  '</div>' +
                '</div>'
              )).join('') +
            '</div>' +
            otherGroup.map(item => renderCartRow(item, summary)).join('') +
            DDMC.promoStrip({ tag: '全场满赠', text: parseFloat(summary.diffFullGift) > 0 ? '满40元赠以下商品，还差¥' + summary.diffFullGift : '已满40元，赠以下商品（赠完即止）', actionText: '查看活动 >', onActionAttr: 'onclick="DDMC.toast(\'满40元自动随单赠送\')"', tone: 'pink' }) +
            '<div class="flex items-center gap-8 py-4 border-b">' +
              '<span class="shrink-0" style="width:20px;"></span>' +
              '<img src="' + SCENE_CONFIG.giftItem.image + '" alt="" class="rounded-6 shrink-0" style="width:52px;height:52px;object-fit:cover;" />' +
              '<div class="flex flex-col flex-1 min-w-0 gap-2">' +
                '<div class="flex items-center gap-4"><span class="type-header-10 px-3 rounded-3 ddmc-promo-pill-pink">赠品</span><span class="type-standard-12 text-primary truncate">' + SCENE_CONFIG.giftItem.title + '</span></div>' +
                '<div class="flex items-center justify-between">' +
                  DDMC.price(SCENE_CONFIG.giftItem.price, { size: 'compact', unit: '/份', originalPrice: SCENE_CONFIG.giftItem.originalPrice }) +
                  '<span class="type-standard-11 text-tertiary">x1</span>' +
                '</div>' +
              '</div>' +
            '</div>' +
            (bundleGroup.length > 0
              ? DDMC.promoStrip({ tag: '满折', text: summary.bundleMet ? '满3件立享8折，已享8折优惠' : '满3件立享8折，还差' + summary.bundleGap + '件', actionText: '查看明细 >', onActionAttr: 'onclick="DDMC.openSheet(\'estimate-sheet\')"' })
              : '') +
            bundleGroup.map(item => renderCartRow(item, summary)).join('') +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockFrequentBuy() {
      return (
        '<div data-ddmc-block="CartFrequentPurchase" class="p-9 flex flex-col gap-9">' +
          '<div class="bg-card rounded-card p-12 flex flex-col gap-9">' +
            '<span class="type-header-16 text-primary">历史复购高频好物</span>' +
            SCENE_CONFIG.items.map(item => (
              '<div class="flex items-center justify-between gap-8 py-6 border-t">' +
                '<div class="flex items-center gap-8 min-w-0 flex-1">' +
                  '<img src="' + item.image + '" alt="" class="rounded-8 shrink-0" style="width:60px;height:60px;object-fit:cover;" />' +
                  '<div class="flex flex-col gap-3 min-w-0">' +
                    '<span class="type-header-14 text-primary truncate">' + item.title + '</span>' +
                    DDMC.price(item.price, { size: 'card', originalPrice: item.originalPrice }) +
                  '</div>' +
                '</div>' +
                DDMC.cartButton({ size: 'large', count: state.qty[item.id] || 0, onClickAttr: 'onclick="handleCartStep(\'' + item.id + '\',1)"' }) +
              '</div>'
            )).join('') +
          '</div>' +
        '</div>'
      );
    }

    function renderSheets(summary) {
      document.getElementById('app-sheets').innerHTML =
        '<div id="estimate-sheet" class="ddmc-sheet-backdrop" data-open="false" onclick="if(event.target===this)DDMC.closeSheet()">' +
          '<div class="ddmc-sheet-panel" data-height="auto">' +
            '<div class="ddmc-sheet-header border-b"><span class="type-header-16 text-primary">优惠金额明细</span><button type="button" class="ddmc-sheet-close" onclick="DDMC.closeSheet()" aria-label="关闭">' + DDMC.icon('Sheet Close', 24) + '</button></div>' +
            '<div class="ddmc-sheet-body p-12 flex flex-col gap-9">' +
              '<div class="bg-card rounded-card p-12 flex flex-col gap-6">' +
                '<div data-row="raw" class="flex items-center justify-between type-standard-12 text-secondary"><span>商品原价（' + summary.checkedCount + '件）</span><span>¥' + summary.rawTotal + '</span></div>' +
                '<div data-row="bundle" class="flex items-center justify-between type-standard-12 text-price"><span>满3件享8折' + (summary.bundleMet ? '' : '（还差' + summary.bundleGap + '件）') + '</span><span>-¥' + summary.bundleDiscount + '</span></div>' +
                '<div data-row="promo" class="flex items-center justify-between type-standard-12 text-price"><span>满39元减8元' + (parseFloat(summary.diffPromo) > 0 ? '（还差¥' + summary.diffPromo + '）' : '') + '</span><span>-¥' + summary.promoDiscount + '</span></div>' +
                '<div data-row="final" class="flex items-center justify-between border-t pt-6"><span class="type-header-14 text-primary">预估到手价</span>' + DDMC.price(summary.finalTotal, { size: 'detail' }) + '</div>' +
              '</div>' +
              '<button type="button" onclick="handleSubmitCartOrder()" ' + (summary.checkedCount === 0 ? 'disabled' : '') + ' class="ddmc-btn ddmc-btn--solid ddmc-btn--xxlarge ddmc-btn--full">提交订单 · ¥' + summary.finalTotal + '</button>' +
            '</div>' +
            DDMC.homeIndicator('bg-card') +
          '</div>' +
        '</div>' +

        '<div id="addon-sheet" class="ddmc-sheet-backdrop" data-open="false" onclick="if(event.target===this)DDMC.closeSheet()">' +
          '<div class="ddmc-sheet-panel" data-height="auto">' +
            '<div class="ddmc-sheet-header border-b"><span class="type-header-16 text-primary">低价好物凑单</span><button type="button" class="ddmc-sheet-close" onclick="DDMC.closeSheet()" aria-label="关闭">' + DDMC.icon('Sheet Close', 24) + '</button></div>' +
            '<div class="ddmc-sheet-body p-12 flex flex-col gap-8">' +
              SCENE_CONFIG.addonItems.map(a => (
                '<div class="bg-card rounded-card p-9 flex items-center justify-between gap-8">' +
                  '<div class="flex items-center gap-8 min-w-0 flex-1">' +
                    '<img src="' + a.image + '" alt="" class="rounded-6 shrink-0" style="width:48px;height:48px;object-fit:cover;" />' +
                    '<div class="flex flex-col gap-2 min-w-0"><span class="type-header-14 text-primary truncate">' + a.title + '</span>' + DDMC.price(a.price, { size: 'compact' }) + '</div>' +
                  '</div>' +
                  DDMC.cartButton({ size: 'medium', count: state.qty[a.id] || 0, onClickAttr: 'onclick="handleCartStep(\'' + a.id + '\',1)"' }) +
                '</div>'
              )).join('') +
            '</div>' +
            DDMC.homeIndicator('bg-card') +
          '</div>' +
        '</div>';
    }

    function renderView(openSheetId) {
      syncCart();
      const summary = calcCartSummary();
      document.getElementById('app-root').innerHTML =
        renderBlockCartHeader(summary) +
        '<div class="ddmc-page-scroll bg-page">' +
          (state.activeTab === 'frequent' ? renderBlockFrequentBuy() : (state.paidOrder ? renderBlockCartOrderSuccess() : '') + renderBlockCartItems(summary)) +
        '</div>' +
        (state.activeTab === 'cart' && summary.totalCount > 0
          ? '<div data-ddmc-block="CartSettleBar" class="shrink-0 bg-card border-t px-12 py-6 flex items-center justify-between">' +
              '<button type="button" onclick="handleToggleAllCart()" class="flex items-center gap-6">' +
                DDMC.icon(summary.allChecked ? 'circle-Check' : 'Check 1', 20, summary.allChecked ? 'icon-brand' : 'icon-tertiary') +
                '<span class="type-standard-14 text-primary">全选</span>' +
              '</button>' +
              '<div class="flex items-center gap-9">' +
                '<button type="button" onclick="DDMC.openSheet(\'estimate-sheet\')" class="flex flex-col items-end">' +
                  '<div class="flex items-baseline gap-3"><span class="type-standard-12 text-primary">合计:</span>' + DDMC.price(summary.finalTotal, { size: 'card' }) + '</div>' +
                  '<span class="type-standard-10 text-price">' + (parseFloat(summary.discount) > 0 ? '已减 ¥' + summary.discount + ' · 明细 >' : '还差 ¥' + summary.diffShip + ' 免运费') + '</span>' +
                '</button>' +
                '<button type="button" onclick="handleCartCheckout()" ' + (summary.checkedCount === 0 ? 'disabled' : '') + ' class="ddmc-btn ddmc-btn--primary ddmc-btn--xlarge" style="min-width:var(--cart-settle-bar-button-width);">去结算(' + summary.checkedCount + ')</button>' +
              '</div>' +
            '</div>'
          : '') +
        DDMC.tabBar({ activeKey: 'cart', cartCount: summary.totalCount });

      renderSheets(summary);
      if (openSheetId) setTimeout(() => DDMC.openSheet(openSheetId), 30);
    }

    DDMC.setupPrototype({
      states: {
        default:       { label: '购物车已满减态' },
        frequentBuy:   { label: '我常买复购列表态' },
        estimateSheet: { label: '优惠明细弹窗展开态' },
        addonSheet:    { label: '差额去凑单弹窗态' },
        empty:         { label: '空购物车态' }
      },
      onRender(stateName) {
        resetByStateName(stateName);
        const openId = stateName === 'estimateSheet' ? 'estimate-sheet' : stateName === 'addonSheet' ? 'addon-sheet' : '';
        renderView(openId);
      },
      onShow() {
        renderView();
      }
    });
