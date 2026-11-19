    // =========================================================================
    // 场景母版：cart（购物车页 · 分组勾选/我常买/优惠明细/去凑单/空车态）
    // 对应 Figma：购物车 (25723:195126) / 我常买 (25708:105045) / 明细弹窗 (25708:106019) / 凑单弹窗 (25708:106344) / 全场换购 (25708:109455)
    // 三段式结构：1. 数据配置区 → 2. 状态机与交互区 → 3. 独立楼层渲染区
    // =========================================================================

    // 【第 1 段：场景数据与文案配置区】
    const SCENE_CONFIG = {
      freeShippingThreshold: 49,
      promoThreshold: 39,
      promoDiscount: 8,
      stationText: '静安前置仓 · 29分钟鲜活送达',
      items: [
        { id: 'k1', title: '丹东红颜奶油草莓 约300g/盒', spec: '约300g/盒', tag: '满39减8', price: 20.9, originalPrice: '26.8', image: DDMC.media('strawberry', { glyph: '🍓', tone: 'rose' }) },
        { id: 'k2', title: '鲜活青壳基围虾 约250g/份', spec: '充氧配送', tag: '死虾包退', price: 19.9, originalPrice: '24.9', image: DDMC.media('shrimp', { glyph: '🦐', tone: 'blue' }) },
        { id: 'k3', title: '简爱0%蔗糖高蛋白酸奶 400g', spec: '400g/杯', tag: '满39减8', price: 15.9, originalPrice: '19.9', image: DDMC.media('yogurt', { glyph: '🥛', tone: 'purple' }) }
      ],
      addonItems: [
        { id: 'a1', title: '崇明有机鸡毛菜 300g', price: 4.9, image: DDMC.media('greens', { glyph: '🥬', tone: 'green' }) },
        { id: 'a2', title: '保萝工坊黄油可颂 4只装', price: 9.9, image: DDMC.media('bakery', { glyph: '🥐', tone: 'warm' }) }
      ]
    };

    // 【第 2 段：状态机与交互事件区】
    let state = {
      activeTab: 'cart', // 'cart' | 'frequent'
      checked: { k1: true, k2: true, k3: false },
      qty: { k1: 1, k2: 1, k3: 1 }
    };

    function resetByStateName(stateName) {
      DDMC.closeSheet();
      if (stateName === 'default') {
        state = { activeTab: 'cart', checked: { k1: true, k2: true, k3: true }, qty: { k1: 1, k2: 1, k3: 1 } };
      } else if (stateName === 'frequentBuy') {
        state = { activeTab: 'frequent', checked: { k1: true, k2: true, k3: false }, qty: { k1: 1, k2: 1, k3: 1 } };
      } else if (stateName === 'estimateSheet') {
        state = { activeTab: 'cart', checked: { k1: true, k2: true, k3: true }, qty: { k1: 1, k2: 1, k3: 1 } };
      } else if (stateName === 'addonSheet') {
        state = { activeTab: 'cart', checked: { k1: true, k2: false, k3: false }, qty: { k1: 1, k2: 1, k3: 1 } };
      } else if (stateName === 'empty') {
        state = { activeTab: 'cart', checked: {}, qty: {} };
      }
    }

    function getAllProducts() {
      return [...SCENE_CONFIG.items, ...SCENE_CONFIG.addonItems];
    }

    function calcCartSummary() {
      const all = getAllProducts();
      let totalCount = 0;
      let checkedCount = 0;
      let rawTotal = 0;
      for (const p of all) {
        const q = state.qty[p.id] || 0;
        if (q <= 0) continue;
        totalCount += q;
        if (state.checked[p.id]) {
          checkedCount += q;
          rawTotal += p.price * q;
        }
      }
      const discount = rawTotal >= SCENE_CONFIG.promoThreshold ? SCENE_CONFIG.promoDiscount : 0;
      const finalTotal = Math.max(0, rawTotal - discount);
      const diffPromo = Math.max(0, SCENE_CONFIG.promoThreshold - rawTotal);
      const diffShip = Math.max(0, SCENE_CONFIG.freeShippingThreshold - finalTotal);
      const activeIds = all.filter(p => (state.qty[p.id] || 0) > 0).map(p => p.id);
      const allChecked = activeIds.length > 0 && activeIds.every(id => state.checked[id]);
      return {
        totalCount,
        checkedCount,
        rawTotal: rawTotal.toFixed(1),
        discount: discount.toFixed(1),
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
      DDMC.openSheet('estimate-sheet');
    };

    // 【第 3 段：独立楼层与半屏浮层渲染函数区】
    function renderBlockCartHeader(summary) {
      return (
        '<div data-ddmc-block="CartHeader" class="shrink-0 bg-card border-b flex flex-col">' +
          DDMC.statusBar('dark') +
          '<div class="flex items-center justify-between px-12 pb-8">' +
            '<div class="flex items-center gap-16">' +
              '<button type="button" onclick="handleCartTab(\'cart\')" class="' + (state.activeTab === 'cart' ? 'type-header-18 text-primary' : 'type-standard-16 text-secondary') + '">购物车(' + summary.totalCount + ')</button>' +
              '<button type="button" onclick="handleCartTab(\'frequent\')" class="' + (state.activeTab === 'frequent' ? 'type-header-18 text-primary' : 'type-standard-16 text-secondary') + '">我常买</button>' +
            '</div>' +
            '<span class="type-standard-11 text-tertiary">' + SCENE_CONFIG.stationText + '</span>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockCartItems(summary) {
      const activeItems = getAllProducts().filter(p => (state.qty[p.id] || 0) > 0);
      if (activeItems.length === 0) {
        return (
          '<div data-ddmc-block="CartEmptyState" class="p-16 flex flex-col gap-12">' +
            '<div class="bg-card rounded-card p-24 flex flex-col items-center gap-9 text-center">' +
              '<span class="type-header-16 text-primary">购物车还是空的</span>' +
              '<span class="type-standard-12 text-tertiary">去逛逛当季鲜果或复购常买好物吧</span>' +
              '<button type="button" onclick="handleCartStep(\'k1\', 1)" class="ddmc-btn ddmc-btn--primary ddmc-btn--large">一键加购热销草莓</button>' +
            '</div>' +
          '</div>'
        );
      }
      return (
        '<div data-ddmc-block="CartItemGroup" class="p-9 flex flex-col gap-9">' +
          '<div class="bg-card rounded-card p-12 flex flex-col gap-9">' +
            '<div class="flex items-center justify-between pb-6 border-b">' +
              '<div class="flex items-center gap-6">' +
                '<span class="type-header-10 text-inverse px-4 py-2 rounded-3" style="background:var(--color-price-default);">满减</span>' +
                '<span class="type-standard-12 text-primary">' + (parseFloat(summary.diffPromo) > 0 ? '再买 ¥' + summary.diffPromo + ' 可减 ¥' + SCENE_CONFIG.promoDiscount : '已满足满39减8，自动抵扣 ¥8') + '</span>' +
              '</div>' +
              '<button type="button" onclick="DDMC.openSheet(\'addon-sheet\')" class="type-header-12 text-price">去凑单 &gt;</button>' +
            '</div>' +
            activeItems.map(item => {
              const checked = !!state.checked[item.id];
              const q = state.qty[item.id] || 0;
              return (
                '<div class="flex items-center gap-8 py-6 border-b">' +
                  '<button type="button" onclick="handleToggleCartItem(\'' + item.id + '\')" class="shrink-0">' + DDMC.icon(checked ? 'circle-Check' : 'Check 1', 24, checked ? 'icon-brand' : 'icon-tertiary') + '</button>' +
                  '<img src="' + item.image + '" alt="" class="rounded-8 shrink-0" style="width:72px;height:72px;object-fit:cover;" />' +
                  '<div class="flex flex-col flex-1 min-w-0 justify-between gap-4">' +
                    '<span class="type-header-14 text-primary truncate">' + item.title + '</span>' +
                    '<span class="type-standard-11 text-tertiary">' + (item.spec || '产地直采') + '</span>' +
                    '<div class="flex items-center justify-between">' +
                      DDMC.price(item.price, { size: 'cart' }) +
                      DDMC.stepper({ count: q, onMinusAttr: 'onclick="handleCartStep(\'' + item.id + '\',-1)"', onPlusAttr: 'onclick="handleCartStep(\'' + item.id + '\',1)"' }) +
                    '</div>' +
                  '</div>' +
                '</div>'
              );
            }).join('') +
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
                '<div class="flex items-center justify-between type-standard-12 text-secondary"><span>商品原价（' + summary.checkedCount + '件）</span><span>¥' + summary.rawTotal + '</span></div>' +
                '<div class="flex items-center justify-between type-standard-12 text-price"><span>满减优惠抵扣</span><span>-¥' + summary.discount + '</span></div>' +
                '<div class="flex items-center justify-between border-t pt-6"><span class="type-header-14 text-primary">预估到手价</span>' + DDMC.price(summary.finalTotal, { size: 'detail' }) + '</div>' +
              '</div>' +
              '<button type="button" onclick="DDMC.closeSheet();DDMC.toast(\'正在进入提单确认页\')" class="ddmc-btn ddmc-btn--danger ddmc-btn--xlarge ddmc-btn--full">确认去结算 · ¥' + summary.finalTotal + '</button>' +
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
      const summary = calcCartSummary();
      document.getElementById('app-root').innerHTML =
        renderBlockCartHeader(summary) +
        '<div class="ddmc-page-scroll bg-page">' +
          (state.activeTab === 'frequent' ? renderBlockFrequentBuy() : renderBlockCartItems(summary)) +
        '</div>' +
        (state.activeTab === 'cart' && summary.totalCount > 0
          ? '<div data-ddmc-block="CartSettleBar" class="shrink-0 bg-card border-t px-12 py-6 flex items-center justify-between">' +
              '<button type="button" onclick="handleToggleAllCart()" class="flex items-center gap-6">' +
                DDMC.icon(summary.allChecked ? 'circle-Check' : 'Check 1', 24, summary.allChecked ? 'icon-brand' : 'icon-tertiary') +
                '<span class="type-standard-14 text-primary">全选</span>' +
              '</button>' +
              '<div class="flex items-center gap-9">' +
                '<button type="button" onclick="DDMC.openSheet(\'estimate-sheet\')" class="flex flex-col items-end">' +
                  '<div class="flex items-baseline gap-3"><span class="type-standard-12 text-primary">合计:</span>' + DDMC.price(summary.finalTotal, { size: 'card' }) + '</div>' +
                  '<span class="type-standard-10 text-price">' + (parseFloat(summary.discount) > 0 ? '已减 ¥' + summary.discount + ' · 明细 >' : '还差 ¥' + summary.diffShip + ' 免运费') + '</span>' +
                '</button>' +
                '<button type="button" onclick="handleCartCheckout()" ' + (summary.checkedCount === 0 ? 'disabled' : '') + ' class="ddmc-btn ddmc-btn--danger ddmc-btn--xlarge" style="min-width:var(--cart-settle-bar-button-width);">去结算(' + summary.checkedCount + ')</button>' +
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
      }
    });
