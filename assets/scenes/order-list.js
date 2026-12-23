    // =========================================================================
    // 场景母版：order-list（订单列表页 · 四态切换 + 去支付闭环 + 再来一单）
    // 对应 Figma：订单列表 (25708:176170) & ddmc-ds order-list
    // 三段式结构：1. 数据配置区 → 2. 状态机与交互区 → 3. 独立楼层渲染区
    // =========================================================================

    // 【第 1 段：场景数据与文案配置区】
    const SCENE_CONFIG = {
      title: '我的订单',
      tabs: [
        { key: 'all', label: '全部' },
        { key: 'pending-pay', label: '待支付' },
        { key: 'pending-receive', label: '待收货' },
        { key: 'pending-review', label: '待评价' }
      ]
    };

    const INITIAL_ORDERS = [
      {
        id: 'ord-1001',
        tabGroup: 'pending-pay',
        time: '2026-12-07 15:42:18',
        statusText: '待支付',
        statusTone: 'price',
        itemCount: 3,
        totalPrice: '46.70',
        feeNote: '(含配送费 ¥0.00)',
        countdown: '06:03',
        items: [
          { name: '丹东红颜奶油草莓 约300g/盒', price: 20.9, qty: 1, image: DDMC.media('strawberry', { glyph: '🍓', tone: 'rose' }) },
          { name: '简爱0%蔗糖高蛋白酸奶 400g', price: 15.9, qty: 1, image: DDMC.media('yogurt', { glyph: '🥛', tone: 'blue' }) },
          { name: '保萝工坊黄油可颂 4只装', price: 9.9, qty: 1, image: DDMC.media('bakery', { glyph: '🥐', tone: 'warm' }) }
        ]
      },
      {
        id: 'ord-1002',
        tabGroup: 'pending-receive',
        time: '2026-12-07 14:15:09',
        statusText: '配送中 · 预计12分钟送达',
        statusTone: 'brand',
        itemCount: 4,
        totalPrice: '69.70',
        feeNote: '(绿卡已省 ¥8.50)',
        countdown: '',
        items: [
          { name: '鲜活青壳基围虾 约250g/份', price: 19.9, qty: 1, image: DDMC.media('shrimp', { glyph: '🦐', tone: 'rose' }) },
          { name: '原切安格斯眼肉牛排 200g', price: 39.9, qty: 1, image: DDMC.media('steak', { glyph: '🥩', tone: 'red' }) },
          { name: '嫩叶鲜采有机菠菜 300g/袋', price: 5.5, qty: 1, image: DDMC.media('spinach', { glyph: '🥬', tone: 'green' }) },
          { name: '散养无抗鲜鸡蛋 10枚', price: 12.9, qty: 1, image: DDMC.media('egg', { glyph: '🥚', tone: 'amber' }) }
        ]
      },
      {
        id: 'ord-1003',
        tabGroup: 'pending-receive',
        time: '2026-12-07 13:50:22',
        statusText: '待分拣 · 极速备货中',
        statusTone: 'brand',
        itemCount: 3,
        totalPrice: '34.50',
        feeNote: '(满39减8已抵扣)',
        countdown: '',
        items: [
          { name: '云南高山蓝莓 125g(18mm+)', price: 14.8, qty: 2, image: DDMC.media('blueberry', { glyph: '🫐', tone: 'purple' }) },
          { name: '海南树熟甜橙 约1kg/份', price: 12.9, qty: 1, image: DDMC.media('orange', { glyph: '🍊', tone: 'amber' }) }
        ]
      },
      {
        id: 'ord-1004',
        tabGroup: 'done',
        time: '2026-12-05 18:10:44',
        statusText: '已完成',
        statusTone: 'tertiary',
        itemCount: 3,
        totalPrice: '18.30',
        feeNote: '(共3件商品)',
        countdown: '',
        items: [
          { name: '有机千禧小番茄 500g', price: 9.9, qty: 1, image: DDMC.media('cherry-tomato', { glyph: '🍅', tone: 'red' }) },
          { name: '崇明有机鸡毛菜 300g', price: 4.9, qty: 1, image: DDMC.media('greens', { glyph: '🥬', tone: 'green' }) },
          { name: '鲜采脆嫩金针菇 200g/袋', price: 3.5, qty: 1, image: DDMC.media('enoki', { glyph: '🍄', tone: 'warm' }) }
        ]
      }
    ];

    /** 示例订单；多页原型里把刚支付的那一单放在最前 */
    function loadOrders() {
      const paid = DDMC.store.order;
      const latest = paid ? [{
        id: paid.no,
        tabGroup: 'pending-receive',
        time: '刚刚',
        statusText: '待分拣 · 极速备货中',
        statusTone: 'brand',
        itemCount: paid.items.reduce((sum, item) => sum + item.qty, 0),
        totalPrice: paid.amount,
        feeNote: paid.savings > 0 ? '(已优惠 ¥' + paid.savings.toFixed(1) + ')' : '(已免配送费)',
        countdown: '',
        items: paid.items.map(item => ({ name: item.title, price: item.price, qty: item.qty, image: item.image }))
      }] : [];
      return [...latest, ...INITIAL_ORDERS.map(o => ({ ...o }))];
    }

    // 【第 2 段：状态机与交互事件区】
    let state = {
      activeTab: 'all',
      orders: loadOrders(),
      cartCount: 2,
      activeOrderId: 'ord-1001',
      searchKeyword: ''
    };

    function resetByStateName(stateName) {
      DDMC.closeSheet();
      const map = { all: 'all', pendingPay: 'pending-pay', pendingReceive: 'pending-receive', pendingReview: 'pending-review' };
      state = {
        activeTab: map[stateName] || 'all',
        orders: loadOrders(),
        cartCount: 2,
        activeOrderId: 'ord-1001',
        searchKeyword: ''
      };
    }

    function getVisibleOrders() {
      return state.orders.filter(o => {
        const matchTab = state.activeTab === 'all' || o.tabGroup === state.activeTab;
        const kw = state.searchKeyword.trim();
        const matchKw = !kw || o.items.some(i => i.name.includes(kw)) || o.statusText.includes(kw);
        return matchTab && matchKw;
      });
    }

    window.handleOrderTab = function (key) {
      state.activeTab = key;
      renderView();
    };

    window.handleSearchOrder = function (val) {
      state.searchKeyword = val;
      renderView();
    };

    window.handleOpenPaySheet = function (id) {
      state.activeOrderId = id;
      renderView('pay-sheet');
    };

    window.handleConfirmPay = function () {
      const ord = state.orders.find(o => o.id === state.activeOrderId);
      if (ord) {
        ord.tabGroup = 'pending-receive';
        ord.statusText = '待分拣 · 刚刚支付成功';
        ord.statusTone = 'brand';
        ord.countdown = '';
      }
      DDMC.closeSheet();
      renderView();
      DDMC.toast('支付成功！前置仓已开始分拣');
    };

    window.handleCancelOrder = function (id) {
      const ord = state.orders.find(o => o.id === id);
      if (ord) {
        ord.tabGroup = 'done';
        ord.statusText = '已取消';
        ord.statusTone = 'tertiary';
        ord.countdown = '';
      }
      renderView();
      DDMC.toast('订单已取消，优惠券已自动退回');
    };

    window.handleRebuy = function (id) {
      const ord = state.orders.find(o => o.id === id);
      const added = ord ? ord.itemCount : 1;
      state.cartCount += added;
      if (ord) ord.items.forEach(item => DDMC.cart.add({ ...item, title: item.name }, item.qty));
      renderView();
      DDMC.toast('已将 ' + added + ' 件商品加入购物车');
    };

    window.handleConfirmReceipt = function (id) {
      const ord = state.orders.find(o => o.id === id);
      if (ord) {
        ord.tabGroup = 'pending-review';
        ord.statusText = '已签收 · 待评价';
        ord.statusTone = 'brand';
      }
      renderView();
      DDMC.toast('已确认收货，评价可领 20 积分');
    };

    // 【第 3 段：独立楼层与半屏浮层渲染函数区】
    function renderBlockOrderListHeader() {
      return (
        '<div data-ddmc-block="OrderListHeader" class="shrink-0 bg-card flex flex-col border-b">' +
          DDMC.statusBar('dark') +
          DDMC.navBar({
            appearance: 'standard',
            title: SCENE_CONFIG.title,
            onBackAttr: 'onclick="DDMC.back(\'profile\', \'返回个人中心\')"',
            showCart: true,
            cartCount: DDMC.cart.count(state.cartCount),
            onCartAttr: 'onclick="DDMC.go(\'cart\', \'前往购物车（' + state.cartCount + '件）\')"'
          }) +
          '<div class="px-9 pb-8">' +
            '<div class="flex items-center gap-6 rounded-full bg-page px-12" style="height:var(--search-bar-input-height);">' +
              DDMC.icon('Search', 16, 'icon-tertiary') +
              '<input type="text" value="' + state.searchKeyword + '" oninput="handleSearchOrder(this.value)" placeholder="搜索订单商品名称（如草莓、基围虾）" class="flex-1 bg-transparent type-standard-12 text-primary" />' +
            '</div>' +
          '</div>' +
          '<div class="flex items-center justify-around px-9">' +
            SCENE_CONFIG.tabs.map(t => {
              const active = state.activeTab === t.key;
              return (
                '<button type="button" onclick="handleOrderTab(\'' + t.key + '\')" class="relative py-8 ' + (active ? 'type-header-14 text-brand' : 'type-standard-14 text-secondary') + '">' +
                  t.label +
                  (active ? '<span class="absolute bottom-0 left-0 right-0 rounded-full bg-brand" style="height:2px;"></span>' : '') +
                '</button>'
              );
            }).join('') +
          '</div>' +
        '</div>'
      );
    }

    function renderOrderCard(ord) {
      const toneCls = ord.statusTone === 'price' ? 'text-price' : (ord.statusTone === 'brand' ? 'text-brand' : 'text-tertiary');
      let actionsHtml = '';
      if (ord.tabGroup === 'pending-pay') {
        actionsHtml =
          '<button type="button" onclick="handleCancelOrder(\'' + ord.id + '\')" class="ddmc-btn ddmc-btn--neutral ddmc-btn--large">取消订单</button>' +
          '<button type="button" onclick="handleOpenPaySheet(\'' + ord.id + '\')" class="ddmc-btn ddmc-btn--primary ddmc-btn--large">去支付 ' + ord.countdown + '</button>';
      } else if (ord.tabGroup === 'pending-receive') {
        actionsHtml =
          '<button type="button" onclick="handleRebuy(\'' + ord.id + '\')" class="ddmc-btn ddmc-btn--neutral ddmc-btn--large">再来一单</button>' +
          '<button type="button" onclick="handleConfirmReceipt(\'' + ord.id + '\')" class="ddmc-btn ddmc-btn--secondary ddmc-btn--large">确认收货</button>';
      } else {
        actionsHtml =
          '<button type="button" onclick="handleRebuy(\'' + ord.id + '\')" class="ddmc-btn ddmc-btn--secondary ddmc-btn--large">再来一单</button>';
      }

      return (
        '<div class="bg-card rounded-card p-12 flex flex-col gap-9">' +
          '<div class="flex items-center justify-between pb-6 border-b">' +
            '<span class="type-standard-11 text-tertiary">' + ord.time + '</span>' +
            '<span class="type-header-12 ' + toneCls + '">' + ord.statusText + '</span>' +
          '</div>' +
          '<div class="flex items-center justify-between gap-9">' +
            '<div class="flex items-center gap-6 overflow-x-auto">' +
              ord.items.map(it => (
                '<div class="rounded-6 overflow-hidden shrink-0" style="width:56px;height:56px;background:var(--cart-item-group-image-overlay);">' +
                  '<img src="' + it.image + '" alt="" class="w-full h-full object-cover" />' +
                '</div>'
              )).join('') +
            '</div>' +
            '<div class="flex flex-col items-end shrink-0">' +
              DDMC.price(ord.totalPrice, { size: 'card' }) +
              '<span class="type-standard-10 text-tertiary">共' + ord.itemCount + '件</span>' +
            '</div>' +
          '</div>' +
          '<div class="flex items-center justify-between pt-6 border-t">' +
            '<span class="type-standard-11 text-tertiary">' + ord.feeNote + '</span>' +
            '<div class="flex items-center gap-8">' + actionsHtml + '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockOrderCardList() {
      const list = getVisibleOrders();
      if (list.length === 0) {
        return (
          '<div data-ddmc-block="OrderCardList" class="p-16">' +
            '<div class="bg-card rounded-card p-24 flex flex-col items-center gap-8 text-center">' +
              '<span class="type-header-16 text-primary">暂无对应订单</span>' +
              '<span class="type-standard-12 text-tertiary">去逛逛今日时令鲜果与热销好物吧</span>' +
              '<button type="button" onclick="handleOrderTab(\'all\')" class="ddmc-btn ddmc-btn--primary ddmc-btn--large">查看全部订单</button>' +
            '</div>' +
          '</div>'
        );
      }
      return (
        '<div data-ddmc-block="OrderCardList" class="p-9 flex flex-col gap-9">' +
          list.map(renderOrderCard).join('') +
        '</div>'
      );
    }

    function renderSheets() {
      const ord = state.orders.find(o => o.id === state.activeOrderId) || state.orders[0];
      document.getElementById('app-sheets').innerHTML =
        '<div id="pay-sheet" class="ddmc-sheet-backdrop" data-open="false" onclick="if(event.target===this)DDMC.closeSheet()">' +
          '<div class="ddmc-sheet-panel" data-height="auto">' +
            '<div class="ddmc-sheet-header border-b"><span class="type-header-16 text-primary">确认支付订单</span><button type="button" class="ddmc-sheet-close" onclick="DDMC.closeSheet()" aria-label="关闭">' + DDMC.icon('Sheet Close', 24) + '</button></div>' +
            '<div class="ddmc-sheet-body p-16 flex flex-col gap-12 bg-card">' +
              '<div class="flex flex-col items-center gap-4 py-8">' +
                '<span class="type-standard-12 text-tertiary">待支付金额</span>' +
                DDMC.price(ord ? ord.totalPrice : '46.70', { size: 'detail' }) +
                '<span class="type-standard-11 text-secondary">微信免密支付 · 支付后预计 29 分钟送达</span>' +
              '</div>' +
              '<button type="button" onclick="handleConfirmPay()" class="ddmc-btn ddmc-btn--solid ddmc-btn--xxlarge ddmc-btn--full">立即支付</button>' +
            '</div>' +
            DDMC.homeIndicator('bg-card') +
          '</div>' +
        '</div>';
    }

    function renderView(openSheetId) {
      document.getElementById('app-root').innerHTML =
        renderBlockOrderListHeader() +
        '<div data-scroll-key="' + state.activeTab + '" class="ddmc-page-scroll bg-page">' +
          renderBlockOrderCardList() +
        '</div>' +
        DDMC.homeIndicator('bg-page');

      renderSheets();
      if (openSheetId) setTimeout(() => DDMC.openSheet(openSheetId), 30);
    }

    DDMC.setupPrototype({
      states: {
        all:            { label: '全部订单态' },
        pendingPay:     { label: '待支付订单态' },
        pendingReceive: { label: '待收货配送态' },
        pendingReview:  { label: '待评价空态' }
      },
      onRender(stateName) {
        resetByStateName(stateName);
        renderView();
      },
      onShow() {
        const paid = DDMC.store.order;
        if (paid && !state.orders.some(o => o.id === paid.no)) state.orders = loadOrders();
        renderView();
      }
    });
