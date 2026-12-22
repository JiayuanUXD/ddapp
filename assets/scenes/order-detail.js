    // =========================================================================
    // 场景母版：order-detail（订单履约详情 & 订单列表页）
    // 对应 Figma：待分拣 (25708:175918) / 配送中 (25708:175995) / 配送中-地图展开 (25708:176057) / 订单列表 (25708:176170)
    // 三段式结构：1. 数据配置区 → 2. 状态机与交互区 → 3. 独立楼层渲染区
    // =========================================================================

    // 【第 1 段：场景数据与文案配置区】
    const SCENE_CONFIG = {
      orderNo: 'DD202611190088',
      orderTime: '2026-11-19 10:32:18',
      address: '张江创意工坊·集镇站 浦东新区申江路5005号',
      rider: { name: '张师傅', rating: '4.9分', distance: '距您 420 米', eta: '预计 11:02 送达' },
      items: [
        { id: 'od1', title: '丹东红颜奶油草莓 约300g/盒', qty: 1, price: '20.9', image: DDMC.media('strawberry', { glyph: '🍓', tone: 'rose' }) },
        { id: 'od2', title: '鲜活青壳基围虾 约250g/份', qty: 1, price: '19.9', image: DDMC.media('shrimp', { glyph: '🦐', tone: 'blue' }) }
      ],
      paidAmount: '32.8',
      orders: [
        { no: 'DD202611190088', status: '配送中', itemsCount: 2, total: '32.8', time: '今天 10:32' },
        { no: 'DD202611170412', status: '已完成', itemsCount: 4, total: '68.5', time: '11-17 18:15' },
        { no: 'DD202611140219', status: '已完成', itemsCount: 3, total: '45.2', time: '11-14 09:40' }
      ]
    };

    // 【第 2 段：状态机与交互事件区】
    let state = {
      viewMode: 'detail', // 'detail' | 'list'
      status: 'delivering', // 'sorting' | 'delivering'
      mapExpanded: false,
      listTab: 'all',
      urged: false
    };

    function resetByStateName(stateName) {
      DDMC.closeSheet();
      if (stateName === 'sorting') {
        state = { viewMode: 'detail', status: 'sorting', mapExpanded: false, listTab: 'all', urged: false };
      } else if (stateName === 'delivering') {
        state = { viewMode: 'detail', status: 'delivering', mapExpanded: false, listTab: 'all', urged: false };
      } else if (stateName === 'mapExpanded') {
        state = { viewMode: 'detail', status: 'delivering', mapExpanded: true, listTab: 'all', urged: false };
      } else if (stateName === 'orderList') {
        state = { viewMode: 'list', status: 'delivering', mapExpanded: false, listTab: 'all', urged: false };
      }
    }

    /** 刚下的那一单由支付流程带过来；单独打开时用示例订单 */
    function getOrder() {
      const paid = DDMC.store.order;
      const order = paid
        ? { no: paid.no, time: '刚刚', address: paid.address || SCENE_CONFIG.address, items: paid.items, amount: paid.amount }
        : { no: SCENE_CONFIG.orderNo, time: SCENE_CONFIG.orderTime, address: SCENE_CONFIG.address, items: SCENE_CONFIG.items, amount: SCENE_CONFIG.paidAmount };
      const goodsTotal = order.items.reduce((sum, item) => sum + item.price * item.qty, 0);
      return { ...order, count: order.items.reduce((sum, item) => sum + item.qty, 0), discount: goodsTotal - order.amount };
    }

    function getOrders() {
      const order = DDMC.store.order ? getOrder() : null;
      return order
        ? [{ no: order.no, status: '待分拣', itemsCount: order.count, total: order.amount, time: order.time }, ...SCENE_CONFIG.orders]
        : SCENE_CONFIG.orders;
    }

    /** 多页原型返回来的那一页；单独打开时返回订单列表 */
    window.handleLeaveOrder = function () {
      if (DDMC.hasPage('order-detail')) DDMC.back('profile');
      else window.handleSwitchOrderView('list');
    };

    window.handleToggleMap = function () {
      state.mapExpanded = !state.mapExpanded;
      renderView();
    };

    window.handleUrgeOrder = function () {
      state.urged = true;
      renderView();
      DDMC.toast('已为您加急催单，预计提前送达');
    };

    window.handleSwitchOrderView = function (mode) {
      if (mode === 'list' && DDMC.hasPage('order-list')) {
        DDMC.go('order-list');
        return;
      }
      state.viewMode = mode;
      renderView();
    };

    window.handleOrderListTab = function (tab) {
      state.listTab = tab;
      renderView();
    };

    // 【第 3 段：独立楼层与半屏浮层渲染函数区】
    function renderBlockMapHero() {
      if (!state.mapExpanded) return '';
      return (
        '<div data-ddmc-block="DeliveryMapHero" class="relative w-full overflow-hidden" style="height:240px;">' +
          '<img src="' + DDMC.sceneBanner({ glyphs: ['🛵', '📍', '🏠'], tone: 'green', width: 390, height: 240 }) + '" alt="" class="w-full h-full object-cover" />' +
          '<div class="absolute bottom-9 left-12 right-12 bg-card rounded-card p-9 flex items-center justify-between">' +
            '<span class="type-header-12 text-primary">' + SCENE_CONFIG.rider.distance + ' · ' + SCENE_CONFIG.rider.eta + '</span>' +
            '<button type="button" onclick="handleToggleMap()" class="type-header-11 text-brand">收起地图</button>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockStatusHeader() {
      const isSorting = state.status === 'sorting';
      return (
        '<div data-ddmc-block="OrderStatusHeader" class="px-9">' +
          '<div class="bg-card rounded-card p-12 flex flex-col gap-8">' +
            '<div class="flex items-center justify-between">' +
              '<span class="type-header-20 text-primary">' + (isSorting ? '前置仓正在为您分拣' : '骑手正在极速配送中') + '</span>' +
              (!isSorting ? '<button type="button" onclick="handleToggleMap()" class="type-header-12 text-brand">' + (state.mapExpanded ? '收起地图' : '查看地图 >') + '</button>' : '') +
            '</div>' +
            '<span class="type-standard-12 text-secondary">' + (isSorting ? '已核验生鲜品质，预计 5 分钟内打包出仓' : SCENE_CONFIG.rider.eta + ' · ' + SCENE_CONFIG.rider.distance) + '</span>' +
            '<div class="flex items-center gap-8 pt-4">' +
              '<button type="button" onclick="handleUrgeOrder()" class="ddmc-btn ddmc-btn--primary ddmc-btn--large">' + (state.urged ? '已催单' : '催单提醒') + '</button>' +
              '<button type="button" onclick="DDMC.openSheet(\'refund-sheet\')" class="ddmc-btn ddmc-btn--neutral ddmc-btn--large">申请售后</button>' +
              '<button type="button" onclick="handleSwitchOrderView(\'list\')" class="ddmc-btn ddmc-btn--neutral ddmc-btn--large">全部订单</button>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockRiderPanel() {
      if (state.status === 'sorting') return '';
      return (
        '<div data-ddmc-block="OrderRiderPanel" class="px-9">' +
          '<div class="bg-card rounded-card p-12 flex items-center justify-between">' +
            '<div class="flex items-center gap-9">' +
              '<div class="rounded-full bg-brand-subtle flex items-center justify-center" style="width:40px;height:40px;">' + DDMC.icon('User', 24, 'icon-brand') + '</div>' +
              '<div class="flex flex-col gap-2"><span class="type-header-14 text-primary">叮咚骑手 · ' + SCENE_CONFIG.rider.name + '</span><span class="type-standard-11 text-tertiary">综合评分 ' + SCENE_CONFIG.rider.rating + ' · 测温正常</span></div>' +
            '</div>' +
            '<button type="button" onclick="DDMC.toast(\'正在呼叫骑手张师傅...\')" class="ddmc-btn ddmc-btn--secondary ddmc-btn--medium">联系骑手</button>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockOrderItems() {
      const order = getOrder();
      return (
        '<div data-ddmc-block="OrderItemList" class="px-9">' +
          '<div class="bg-card rounded-card p-12 flex flex-col gap-9">' +
            '<span class="type-header-14 text-primary">商品清单（共 ' + order.count + ' 件）</span>' +
            order.items.map(item => (
              '<div class="flex items-center justify-between gap-8 py-6 border-t">' +
                '<div class="flex items-center gap-8 min-w-0 flex-1">' +
                  '<img src="' + item.image + '" alt="" class="rounded-6 shrink-0" style="width:48px;height:48px;object-fit:cover;" />' +
                  '<div class="flex flex-col gap-2 min-w-0"><span class="type-header-12 text-primary truncate">' + item.title + '</span><span class="type-standard-10 text-tertiary">× ' + item.qty + '</span></div>' +
                '</div>' +
                '<span class="type-standard-12 text-primary shrink-0">¥' + (item.price * item.qty).toFixed(1) + '</span>' +
              '</div>'
            )).join('') +
            (order.discount >= 0.1 ? '<div class="flex items-center justify-between type-standard-12 text-price"><span>优惠抵扣</span><span>-¥' + order.discount.toFixed(1) + '</span></div>' : '') +
            '<div class="flex items-center justify-between pt-8 border-t"><span class="type-header-14 text-primary">实付金额</span>' + DDMC.price(order.amount, { size: 'card' }) + '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockOrderInfo() {
      const order = getOrder();
      return (
        '<div data-ddmc-block="OrderInfoRows" class="px-9 pb-16">' +
          '<div class="bg-card rounded-card p-12 flex flex-col gap-8">' +
            '<div class="flex items-center justify-between type-standard-12"><span class="text-tertiary">订单编号</span><span class="text-primary">' + order.no + '</span></div>' +
            '<div class="flex items-center justify-between type-standard-12"><span class="text-tertiary">下单时间</span><span class="text-primary">' + order.time + '</span></div>' +
            '<div class="flex items-center justify-between type-standard-12 gap-12"><span class="text-tertiary shrink-0">收货地址</span><span class="text-primary truncate">' + order.address + '</span></div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderOrderListView() {
      const tabs = [{ key: 'all', label: '全部' }, { key: 'delivering', label: '配送中' }, { key: 'done', label: '已完成' }];
      const list = getOrders().filter(o => state.listTab === 'all' || (state.listTab === 'done') === (o.status === '已完成'));
      return (
        '<div class="shrink-0 bg-card border-b">' +
          DDMC.statusBar('dark') +
          DDMC.navBar({ appearance: 'standard', title: '我的订单', onBackAttr: 'onclick="handleSwitchOrderView(\'detail\')"' }) +
          '<div class="flex items-center justify-around px-12 pb-8">' +
            tabs.map(t => '<button type="button" onclick="handleOrderListTab(\'' + t.key + '\')" class="' + (state.listTab === t.key ? 'type-header-14 text-brand' : 'type-standard-14 text-secondary') + '">' + t.label + '</button>').join('') +
          '</div>' +
        '</div>' +
        '<div data-ddmc-block="OrderListCards" class="ddmc-page-scroll bg-page p-9 flex flex-col gap-9">' +
          list.map(o => (
            '<div class="bg-card rounded-card p-12 flex flex-col gap-8">' +
              '<div class="flex items-center justify-between"><span class="type-standard-11 text-tertiary">' + o.time + '</span><span class="type-header-12 ' + (o.status !== '已完成' ? 'text-brand' : 'text-secondary') + '">' + o.status + '</span></div>' +
              '<div class="flex items-center justify-between"><span class="type-header-14 text-primary">订单 ' + o.no + '（共' + o.itemsCount + '件）</span>' + DDMC.price(o.total, { size: 'compact' }) + '</div>' +
              '<div class="flex justify-end gap-8 pt-4 border-t"><button type="button" onclick="handleSwitchOrderView(\'detail\')" class="ddmc-btn ddmc-btn--secondary ddmc-btn--medium">查看详情</button></div>' +
            '</div>'
          )).join('') +
        '</div>' +
        DDMC.homeIndicator('bg-page')
      );
    }

    function renderSheets() {
      document.getElementById('app-sheets').innerHTML =
        '<div id="refund-sheet" class="ddmc-sheet-backdrop" data-open="false" onclick="if(event.target===this)DDMC.closeSheet()">' +
          '<div class="ddmc-sheet-panel" data-height="auto">' +
            '<div class="ddmc-sheet-header border-b"><span class="type-header-16 text-primary">极速售后保障</span><button type="button" class="ddmc-sheet-close" onclick="DDMC.closeSheet()" aria-label="关闭">' + DDMC.icon('Sheet Close', 24) + '</button></div>' +
            '<div class="ddmc-sheet-body p-16 bg-card flex flex-col gap-9">' +
              '<p class="type-paragraph-12 text-secondary">生鲜商品如有磕碰、缺重或品质问题，签收后 24 小时内一键拍照即可极速退款到原账户。</p>' +
              '<button type="button" onclick="DDMC.closeSheet();DDMC.toast(\'已提交售后工单，客服 1 分钟内响应\')" class="ddmc-btn ddmc-btn--primary ddmc-btn--xlarge ddmc-btn--full">一键申请售后</button>' +
            '</div>' +
            DDMC.homeIndicator('bg-card') +
          '</div>' +
        '</div>';
    }

    function renderView() {
      const root = document.getElementById('app-root');
      if (state.viewMode === 'list') {
        root.innerHTML = renderOrderListView();
      } else {
        root.innerHTML =
          '<div class="shrink-0 bg-card border-b">' +
            DDMC.statusBar('dark') +
            DDMC.navBar({ appearance: 'standard', title: '订单详情', onBackAttr: 'onclick="handleLeaveOrder()"', showService: true, onServiceAttr: 'onclick="DDMC.openSheet(\'refund-sheet\')"' }) +
          '</div>' +
          '<div class="ddmc-page-scroll bg-page flex flex-col gap-9">' +
            renderBlockMapHero() +
            '<div class="pt-9 flex flex-col gap-9">' +
              renderBlockStatusHeader() +
              renderBlockRiderPanel() +
              renderBlockOrderItems() +
              renderBlockOrderInfo() +
            '</div>' +
          '</div>' +
          DDMC.homeIndicator('bg-page');
      }
      renderSheets();
    }

    DDMC.setupPrototype({
      states: {
        sorting:     { label: '待分拣状态' },
        delivering:  { label: '骑手配送中态' },
        mapExpanded: { label: '配送中地图展开态' },
        orderList:   { label: '我的订单列表态' }
      },
      onRender(stateName) {
        resetByStateName(stateName);
        renderView();
      },
      onShow() {
        renderView();
      }
    });
