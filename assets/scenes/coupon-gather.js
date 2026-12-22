    // =========================================================================
    // 场景母版：coupon-gather（优惠券凑单 / 购物车促销凑单页 · 固定浅色券卡 + 实时凑单重算）
    // 对应 Figma：优惠券凑单 & 购物车促销凑单 (5663:63057 / 5544:95993) & ddmc-ds coupon-gather / cart-gather
    // 三段式结构：1. 数据配置区 → 2. 状态机与交互区 → 3. 独立楼层渲染区
    // =========================================================================

    // 【第 1 段：场景数据与文案配置区】
    const SCENE_CONFIG = {
      coupon: {
        amount: 8,
        threshold: 39,
        title: '8元时令生鲜满减神券',
        expiry: '今日 23:59 到期',
        scope: '限本会场生鲜水果、乳品烘焙及水产肉禽商品使用，可与免运费券叠加。'
      },
      sortTabs: [
        { key: 'default', label: '综合' },
        { key: 'sales', label: '销量' },
        { key: 'priceAsc', label: '价格 ↑' }
      ]
    };

    const GATHER_PRODUCTS = [
      { id: 'cg-1', sales: 4800, title: '丹东红颜奶油草莓 约300g/盒', benefit: '大棚现摘 | 凑单爆款', tags: [{ label: '可用券', tone: 'pink' }], rankText: '凑单热买第1名', price: '20.9', originalPrice: '26.8', unit: '/盒', image: DDMC.media('strawberry', { glyph: '🍓', tone: 'rose' }) },
      { id: 'cg-2', sales: 5200, title: '简爱0%蔗糖高蛋白酸奶 400g', benefit: '生牛乳+乳酸菌 | 0蔗糖', tags: [{ label: '可用券', tone: 'pink' }], rankText: '', price: '15.9', originalPrice: '19.9', unit: '/杯', image: DDMC.media('yogurt', { glyph: '🥛', tone: 'blue' }) },
      { id: 'cg-3', sales: 3600, title: '保萝工坊法国黄油可颂 4只装', benefit: '发酵黄油 | 早餐必备', tags: [{ label: '可用券', tone: 'pink' }], rankText: '', price: '12.9', originalPrice: '16.9', unit: '/袋', image: DDMC.media('bakery', { glyph: '🥐', tone: 'warm' }) },
      { id: 'cg-4', sales: 2900, title: '散养无抗鲜鸡蛋 10枚', benefit: '谷物慢养 | 凑单神器', tags: [{ label: '可用券', tone: 'pink' }], rankText: '', price: '12.9', originalPrice: '16.8', unit: '/盒', image: DDMC.media('egg', { glyph: '🥚', tone: 'amber' }) },
      { id: 'cg-5', sales: 3100, title: '云南高山蓝莓 125g/盒', benefit: '脆甜果粉足 | 宝宝爱吃', tags: [{ label: '可用券', tone: 'pink' }], rankText: '', price: '14.8', originalPrice: '21.9', unit: '/盒', image: DDMC.media('blueberry', { glyph: '🫐', tone: 'purple' }) },
      { id: 'cg-6', sales: 4100, title: '海南树熟甜橙 1kg 家庭装', benefit: '皮薄多汁 | 维C满满', tags: [{ label: '可用券', tone: 'pink' }], rankText: '', price: '12.9', originalPrice: '17.9', unit: '/份', image: DDMC.media('orange', { glyph: '🍊', tone: 'amber' }) }
    ];

    // 【第 2 段：状态机与交互事件区】
    let state = {
      mode: 'coupon', // 'coupon' | 'cartPromo'
      sortBy: 'default',
      cart: { 'cg-1': 1 }
    };

    function resetByStateName(stateName) {
      DDMC.closeSheet();
      if (stateName === 'cartGather') {
        state = { mode: 'cartPromo', sortBy: 'default', cart: { 'cg-1': 1, 'cg-4': 1 } };
      } else if (stateName === 'thresholdMet') {
        state = { mode: 'coupon', sortBy: 'sales', cart: { 'cg-1': 1, 'cg-2': 1, 'cg-3': 1 } };
      } else {
        state = { mode: 'coupon', sortBy: 'default', cart: { 'cg-1': 1 } };
      }
    }

    function getSummary() {
      let count = 0;
      let rawTotal = 0;
      for (const [id, qty] of Object.entries(state.cart)) {
        const item = GATHER_PRODUCTS.find(p => p.id === id);
        if (item && qty > 0) {
          count += qty;
          rawTotal += parseFloat(item.price) * qty;
        }
      }
      const met = rawTotal >= SCENE_CONFIG.coupon.threshold;
      const gap = Math.max(0, SCENE_CONFIG.coupon.threshold - rawTotal);
      const discount = met ? SCENE_CONFIG.coupon.amount : 0;
      const finalPay = Math.max(0, rawTotal - discount);
      return {
        count,
        rawTotal: rawTotal.toFixed(1),
        met,
        gap: gap.toFixed(1),
        discount: discount.toFixed(1),
        finalPay: finalPay.toFixed(1)
      };
    }

    function getSortedProducts() {
      const list = [...GATHER_PRODUCTS];
      if (state.sortBy === 'sales') list.sort((a, b) => b.sales - a.sales);
      else if (state.sortBy === 'priceAsc') list.sort((a, b) => parseFloat(a.price) - parseFloat(b.price));
      return list;
    }

    window.handleGatherSort = function (key) {
      state.sortBy = key;
      renderView();
    };

    window.handleGatherAdd = function (id) {
      state.cart[id] = (state.cart[id] || 0) + 1;
      renderView();
      DDMC.toast('已加入凑单购物车');
    };

    window.handleOpenGatherCart = function () {
      if (DDMC.hasPage('cart')) DDMC.go('cart');
      else DDMC.openSheet('confirm-gather-sheet');
    };

    window.handleSubmitGatherOrder = function () {
      const summary = getSummary();
      if (summary.count === 0) return;
      state.paidOrder = { no: 'DD' + Date.now().toString().slice(-10), amount: summary.finalPay, count: summary.count };
      state.cart = {};
      DDMC.closeSheet();
      renderView();
    };

    window.handleFinishGatherOrder = function () {
      state.paidOrder = null;
      renderView();
    };

    // 【第 3 段：独立楼层与半屏浮层渲染函数区】
    function renderBlockPromoGatherHeader(summary) {
      const cp = SCENE_CONFIG.coupon;
      return (
        '<div data-ddmc-block="PromoGatherHeader" class="shrink-0 bg-card flex flex-col border-b">' +
          DDMC.statusBar('dark') +
          DDMC.navBar({
            appearance: 'standard',
            title: state.mode === 'cartPromo' ? '购物车促销凑单' : '优惠券适用商品凑单',
            onBackAttr: 'onclick="DDMC.back(\'cart\', \'返回上一页\')"',
            showCart: true,
            cartCount: DDMC.cart.count(summary.count),
            onCartAttr: 'onclick="DDMC.go(\'cart\', \'查看购物车（' + summary.count + '件）\')"'
          }) +
          '<div class="px-9 pb-8">' +
            (state.mode === 'cartPromo'
              ? DDMC.promoStrip({
                  tag: '满39减8',
                  text: summary.met ? '已满39元，已抵扣 ¥8.0（再买更多享叠加）' : '当前小计 ¥' + summary.rawTotal + '，还差 ¥' + summary.gap + ' 可立减 ¥8',
                  actionText: '活动规则 >',
                  onActionAttr: 'onclick="DDMC.openSheet(\'coupon-detail-sheet\')"',
                  tone: summary.met ? 'green' : 'red'
                })
              : '<div data-theme="light" class="rounded-8 p-9 flex items-center justify-between gap-9" style="background:var(--coupon-card-regular-bg);border:0.5px solid var(--coupon-card-regular-border);">' +
                  '<div class="flex items-center gap-9 min-w-0">' +
                    '<div class="flex flex-col items-center shrink-0 px-6">' +
                      '<span class="type-price-20 text-price">¥' + cp.amount + '</span>' +
                      '<span class="type-standard-10 text-price">满' + cp.threshold + '可用</span>' +
                    '</div>' +
                    '<div class="flex flex-col gap-3 min-w-0 px-9" style="border-left:0.5px dashed var(--coupon-card-divider);">' +
                      '<span class="type-header-14 text-primary truncate">' + cp.title + '</span>' +
                      '<span class="type-standard-11 ' + (summary.met ? 'text-brand' : 'text-price') + '">' + (summary.met ? '已达门槛 · 立减 ¥' + summary.discount : '还差 ¥' + summary.gap + ' 可用此券') + '</span>' +
                    '</div>' +
                  '</div>' +
                  '<button type="button" onclick="DDMC.openSheet(\'coupon-detail-sheet\')" class="ddmc-btn ddmc-btn--neutral ddmc-btn--inline-small shrink-0">详情</button>' +
                '</div>') +
          '</div>' +
          '<div class="flex items-center justify-around px-12 pb-8">' +
            SCENE_CONFIG.sortTabs.map(t => {
              const active = state.sortBy === t.key;
              return '<button type="button" onclick="handleGatherSort(\'' + t.key + '\')" class="' + (active ? 'type-header-14 text-brand' : 'type-standard-14 text-secondary') + '">' + t.label + '</button>';
            }).join('') +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockGatherOrderSuccess() {
      if (!state.paidOrder) return '';
      return (
        '<div data-ddmc-block="GatherOrderSuccess" class="px-9 pt-9">' +
          '<div class="bg-card rounded-card p-16 flex flex-col items-center gap-9 text-center">' +
            DDMC.icon('circle-Check', 32, 'icon-brand') +
            '<span class="type-header-16 text-primary">下单成功，预计 29 分钟送达</span>' +
            '<div class="flex items-baseline gap-4"><span class="type-standard-12 text-secondary">共 ' + state.paidOrder.count + ' 件，实付</span>' + DDMC.price(state.paidOrder.amount, { size: 'card' }) + '</div>' +
            '<span class="type-standard-11 text-tertiary">订单号 ' + state.paidOrder.no + '</span>' +
            '<button type="button" onclick="handleFinishGatherOrder()" class="ddmc-btn ddmc-btn--secondary ddmc-btn--large">继续凑单</button>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockProductWaterfall() {
      const items = getSortedProducts();
      return (
        '<div data-ddmc-block="ProductWaterfall" class="p-9 grid grid-cols-2 gap-8">' +
          items.map(item => DDMC.richProductCard(item, {
            layout: 'grid',
            cartCount: state.cart[item.id] || 0,
            onAddAttr: 'onclick="handleGatherAdd(\'' + item.id + '\')"'
          })).join('') +
        '</div>'
      );
    }

    function renderBlockPromoGatherFooter(summary) {
      return (
        '<div data-ddmc-block="PromoGatherFooter" class="shrink-0 bg-card border-t px-12 py-6 flex items-center justify-between gap-9">' +
          '<div class="flex flex-col gap-2">' +
            '<div class="flex items-baseline gap-4">' +
              '<span class="type-standard-12 text-primary">预估到手:</span>' +
              DDMC.price(summary.finalPay, { size: 'card' }) +
            '</div>' +
            '<span class="type-standard-10 ' + (summary.met ? 'text-brand' : 'text-price') + '">' +
              (summary.met ? '已满39元，优惠券已立减 ¥' + summary.discount : '再凑 ¥' + summary.gap + ' 可立减 ¥' + SCENE_CONFIG.coupon.amount) +
            '</span>' +
          '</div>' +
          '<button type="button" onclick="handleOpenGatherCart()" ' + (summary.count === 0 ? 'disabled' : '') + ' class="ddmc-btn ' + (summary.met ? 'ddmc-btn--primary' : 'ddmc-btn--danger') + ' ddmc-btn--xlarge">' +
            '去购物车(' + summary.count + ')' +
          '</button>' +
        '</div>'
      );
    }

    function renderSheets(summary) {
      const cp = SCENE_CONFIG.coupon;
      document.getElementById('app-sheets').innerHTML =
        '<div id="coupon-detail-sheet" class="ddmc-sheet-backdrop" data-open="false" onclick="if(event.target===this)DDMC.closeSheet()">' +
          '<div class="ddmc-sheet-panel" data-height="max70">' +
            '<div class="ddmc-sheet-header border-b"><span class="type-header-16 text-primary">优惠券使用详情</span><button type="button" class="ddmc-sheet-close" onclick="DDMC.closeSheet()" aria-label="关闭">' + DDMC.icon('Sheet Close', 24) + '</button></div>' +
            '<div class="ddmc-sheet-body p-16 flex flex-col gap-12 bg-card">' +
              '<div data-theme="light" class="rounded-card p-12 flex items-center justify-between" style="background:var(--coupon-card-regular-bg);border:0.5px solid var(--coupon-card-regular-border);">' +
                '<div class="flex flex-col gap-3">' +
                  '<span class="type-header-14 text-primary">' + cp.title + '</span>' +
                  '<span class="type-standard-11 text-tertiary">' + cp.expiry + '</span>' +
                '</div>' +
                '<span class="type-price-24 text-price">¥' + cp.amount + '</span>' +
              '</div>' +
              '<p class="type-paragraph-12 text-secondary">' + cp.scope + '</p>' +
              '<button type="button" onclick="DDMC.closeSheet()" class="ddmc-btn ddmc-btn--solid ddmc-btn--xxlarge ddmc-btn--full">继续凑单</button>' +
            '</div>' +
            DDMC.homeIndicator('bg-card') +
          '</div>' +
        '</div>' +
        '<div id="confirm-gather-sheet" class="ddmc-sheet-backdrop" data-open="false" onclick="if(event.target===this)DDMC.closeSheet()">' +
          '<div class="ddmc-sheet-panel" data-height="auto">' +
            '<div class="ddmc-sheet-header border-b"><span class="type-header-16 text-primary">凑单金额汇总</span><button type="button" class="ddmc-sheet-close" onclick="DDMC.closeSheet()" aria-label="关闭">' + DDMC.icon('Sheet Close', 24) + '</button></div>' +
            '<div class="ddmc-sheet-body p-16 flex flex-col gap-9 bg-card">' +
              '<div class="flex items-center justify-between type-standard-14 text-secondary"><span>商品原总价（' + summary.count + '件）</span><span>¥' + summary.rawTotal + '</span></div>' +
              '<div class="flex items-center justify-between type-standard-14 text-price"><span>本单优惠立减</span><span>-¥' + summary.discount + '</span></div>' +
              '<div class="flex items-center justify-between pt-8 border-t"><span class="type-header-14 text-primary">预估到手</span>' + DDMC.price(summary.finalPay, { size: 'card' }) + '</div>' +
              '<button type="button" onclick="handleSubmitGatherOrder()" class="ddmc-btn ddmc-btn--solid ddmc-btn--xxlarge ddmc-btn--full mt-6">提交订单 · ¥' + summary.finalPay + '</button>' +
            '</div>' +
            DDMC.homeIndicator('bg-card') +
          '</div>' +
        '</div>';
    }

    function renderView(openSheetId) {
      state.cart = DDMC.cart.sync(GATHER_PRODUCTS, state.cart);
      const summary = getSummary();
      document.getElementById('app-root').innerHTML =
        renderBlockPromoGatherHeader(summary) +
        '<div data-scroll-key="' + state.mode + '-' + state.sortBy + '" class="ddmc-page-scroll bg-page">' +
          renderBlockGatherOrderSuccess() +
          renderBlockProductWaterfall() +
        '</div>' +
        renderBlockPromoGatherFooter(summary) +
        DDMC.homeIndicator('bg-card');

      renderSheets(summary);
      if (openSheetId) setTimeout(() => DDMC.openSheet(openSheetId), 30);
    }

    DDMC.setupPrototype({
      states: {
        couponGather: { label: '优惠券未达门槛凑单态' },
        cartGather:   { label: '购物车促销满减凑单态' },
        thresholdMet: { label: '已达门槛立减抵扣态' },
        detailSheet:  { label: '优惠券使用详情半屏态' }
      },
      onRender(stateName) {
        resetByStateName(stateName);
        renderView(stateName === 'detailSheet' ? 'coupon-detail-sheet' : '');
      },
      onShow() {
        renderView();
      }
    });
