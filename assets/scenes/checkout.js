    // =========================================================================
    // 场景母版：checkout（提单确认 & 支付结果页）
    // 对应 Figma：提单页 (25720:188895) / 选择时间 (25720:191016) / 备注 (25720:189272) / 支付成功 (25720:191939)
    // 三段式结构：1. 数据配置区 → 2. 状态机与交互区 → 3. 独立楼层渲染区
    // =========================================================================

    // 【第 1 段：场景数据与文案配置区】
    const SCENE_CONFIG = {
      address: { title: '张江创意工坊·集镇站', detail: '浦东新区申江路5005号' },
      contact: '刘女士 138****8820',
      pickupStation: '张江申江路前置仓自提点（距您 260m）',
      deliverySlots: ['尽快送达（预计 29 分钟）', '今天 14:00 - 15:00', '今天 17:30 - 18:30', '今天 19:00 - 20:00'],
      remarkTags: ['放门口即可，勿敲门', '电话联系再放门口', '需要冰袋保鲜', '选甜一点的水果'],
      orderItems: [
        { id: 'o1', title: '丹东红颜奶油草莓 约300g/盒', qty: 1, price: 20.9, image: DDMC.media('strawberry', { glyph: '🍓', tone: 'rose' }) },
        { id: 'o2', title: '鲜活青壳基围虾 约250g/份', qty: 1, price: 19.9, image: DDMC.media('shrimp', { glyph: '🦐', tone: 'blue' }) },
        { id: 'o3', title: '原切谷饲眼肉牛排 200g', qty: 1, price: 29.9, image: DDMC.media('steak', { glyph: '🥩', tone: 'red' }) }
      ],
      couponDiscount: 8.0,
      deliveryFee: 0.0,
      vipCardPrice: 12.0,
      vipInstantSave: 6.5
    };

    // 【第 2 段：状态机与交互事件区】
    let state = {
      deliveryType: 'delivery', // 'delivery' | 'pickup'
      slotIdx: 0,
      remark: '放门口即可，勿敲门',
      buyVip: false,
      useBalance: false,
      paidOrderNo: ''
    };

    function resetByStateName(stateName) {
      DDMC.closeSheet();
      if (stateName === 'default') {
        state = { deliveryType: 'delivery', slotIdx: 0, remark: '放门口即可，勿敲门', buyVip: true, useBalance: false, paidOrderNo: '' };
      } else if (stateName === 'selfPickup') {
        state = { deliveryType: 'pickup', slotIdx: 1, remark: '到站自提', buyVip: false, useBalance: false, paidOrderNo: '' };
      } else if (stateName === 'timeSheet') {
        state = { deliveryType: 'delivery', slotIdx: 0, remark: '放门口即可，勿敲门', buyVip: false, useBalance: false, paidOrderNo: '' };
      } else if (stateName === 'remarkSheet') {
        state = { deliveryType: 'delivery', slotIdx: 0, remark: '需要冰袋保鲜', buyVip: false, useBalance: false, paidOrderNo: '' };
      } else if (stateName === 'paySuccess') {
        state = { deliveryType: 'delivery', slotIdx: 0, remark: '放门口即可，勿敲门', buyVip: true, useBalance: false, paidOrderNo: 'DD202611190088' };
      }
    }

    function getAddressText() {
      const address = DDMC.store.address || SCENE_CONFIG.address;
      return address.title + ' ' + address.detail;
    }

    /** 待结算的清单：从购物车等页面带过来；单独打开时用示例商品 */
    function getOrder() {
      const order = DDMC.store.checkout || { items: SCENE_CONFIG.orderItems, discount: SCENE_CONFIG.couponDiscount, discountLabel: '优惠券' };
      return {
        ...order,
        count: order.items.reduce((sum, item) => sum + item.qty, 0),
        goodsTotal: order.items.reduce((sum, item) => sum + item.price * item.qty, 0)
      };
    }

    function calcPayable() {
      const order = getOrder();
      let amount = order.goodsTotal - order.discount;
      if (state.buyVip) amount += (SCENE_CONFIG.vipCardPrice - SCENE_CONFIG.vipInstantSave);
      if (state.useBalance) amount = Math.max(0, amount - 10);
      return amount.toFixed(1);
    }

    window.handleDeliveryType = function (type) {
      state.deliveryType = type;
      renderView();
    };

    window.handleSelectSlot = function (idx) {
      state.slotIdx = idx;
      DDMC.closeSheet();
      renderView();
    };

    window.handleSelectRemark = function (text) {
      state.remark = text;
      DDMC.closeSheet();
      renderView();
    };

    window.handleToggleVip = function () {
      state.buyVip = !state.buyVip;
      renderView();
    };

    window.handleToggleBalance = function () {
      state.useBalance = !state.useBalance;
      renderView();
    };

    window.handleConfirmPay = function () {
      const order = getOrder();
      const orderNo = 'DD' + Date.now().toString().slice(-10);
      DDMC.store.order = { no: orderNo, items: order.items, amount: calcPayable(), savings: order.discount, address: getAddressText() };
      order.items.forEach(item => DDMC.cart.add(item, -item.qty));
      if (DDMC.hasPage('payment-result')) {
        DDMC.store.checkout = null;
        DDMC.go('payment-result', '', { replace: true });
        return;
      }
      state.paidOrderNo = orderNo;
      renderView();
      DDMC.toast('支付成功，前置仓已开始极速分拣');
    };

    /** 离开支付成功页：已支付的单子不能再退回去提交一次 */
    window.handleLeavePaySuccess = function () {
      state.paidOrderNo = '';
      DDMC.store.checkout = null;
      if (DDMC.hasPage('checkout')) DDMC.back('cart');
      else renderView();
    };

    // 【第 3 段：独立楼层与半屏浮层渲染函数区】
    function renderBlockAddressDelivery() {
      return (
        '<div data-ddmc-block="CheckoutAddressDelivery" class="px-9">' +
          '<div class="bg-card rounded-card overflow-hidden flex flex-col">' +
            '<div class="flex items-center border-b">' +
              '<button type="button" onclick="handleDeliveryType(\'delivery\')" class="flex-1 py-9 text-center ' + (state.deliveryType === 'delivery' ? 'type-header-14 text-brand bg-card' : 'type-standard-14 text-secondary bg-page') + '">送货上门</button>' +
              '<button type="button" onclick="handleDeliveryType(\'pickup\')" class="flex-1 py-9 text-center ' + (state.deliveryType === 'pickup' ? 'type-header-14 text-brand bg-card' : 'type-standard-14 text-secondary bg-page') + '">到站自提</button>' +
            '</div>' +
            '<div class="p-12 flex flex-col gap-9">' +
              '<div class="flex flex-col gap-4">' +
                '<span class="type-header-16 text-primary">' + (state.deliveryType === 'delivery' ? getAddressText() : SCENE_CONFIG.pickupStation) + '</span>' +
                '<span class="type-standard-12 text-secondary">' + SCENE_CONFIG.contact + '</span>' +
              '</div>' +
              '<button type="button" onclick="DDMC.openSheet(\'time-sheet\')" class="flex items-center justify-between pt-9 border-t w-full text-left">' +
                '<span class="type-header-14 text-primary">送达时间</span>' +
                '<span class="flex items-center gap-4 type-header-12 text-brand">' + SCENE_CONFIG.deliverySlots[state.slotIdx] + DDMC.icon('Right 2', 12, 'icon-brand') + '</span>' +
              '</button>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockOrderCorridor() {
      return (
        '<div data-ddmc-block="OrderItemCorridor" class="px-9">' +
          '<div class="bg-card rounded-card p-12 flex items-center justify-between gap-8">' +
            '<div class="flex items-center gap-6 overflow-x-auto">' +
              getOrder().items.map(item =>
                '<img src="' + item.image + '" alt="" class="rounded-8 shrink-0" style="width:56px;height:56px;object-fit:cover;" />'
              ).join('') +
            '</div>' +
            '<span class="type-standard-12 text-secondary shrink-0">共 ' + getOrder().count + ' 件</span>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockMemberCard() {
      return (
        '<div data-ddmc-block="CheckoutMemberCard" class="px-9">' +
          '<button type="button" onclick="handleToggleVip()" class="rounded-card p-12 w-full flex items-center justify-between text-left" style="background:var(--checkout-member-card-bg);border:0.5px solid var(--color-border-brand);">' +
            '<div class="flex flex-col gap-4 min-w-0 flex-1">' +
              '<div class="flex items-center gap-6"><span class="type-header-14 text-member-text">开通叮咚绿卡季卡</span><span class="type-header-10 px-4 py-2 rounded-3" style="background:var(--checkout-member-card-badge-bg);color:var(--checkout-member-card-badge-text);">本单立省 ¥' + SCENE_CONFIG.vipInstantSave + '</span></div>' +
              '<span class="type-standard-11 text-secondary">享每日免费领菜 + 全场会员价（¥' + SCENE_CONFIG.vipCardPrice + '/季）</span>' +
            '</div>' +
            DDMC.icon(state.buyVip ? 'circle-Check' : 'Check 1', 24, state.buyVip ? 'icon-brand' : 'icon-tertiary') +
          '</button>' +
        '</div>'
      );
    }

    function renderBlockPriceDetail(payable) {
      const order = getOrder();
      return (
        '<div data-ddmc-block="CheckoutPriceDetail" class="px-9 pb-16">' +
          '<div class="bg-card rounded-card p-12 flex flex-col gap-9">' +
            '<div class="flex items-center justify-between type-standard-12 text-secondary"><span>商品金额</span><span class="text-primary">¥' + order.goodsTotal.toFixed(1) + '</span></div>' +
            '<div class="flex items-center justify-between type-standard-12 text-secondary"><span>配送费</span><span class="text-brand">已免运费</span></div>' +
            (order.discount > 0 ? '<div class="flex items-center justify-between type-standard-12 text-price"><span>' + order.discountLabel + '</span><span>-¥' + order.discount.toFixed(1) + '</span></div>' : '') +
            (state.buyVip ? '<div class="flex items-center justify-between type-standard-12 text-member-text"><span>绿卡开通（含本单立省）</span><span>+¥' + (SCENE_CONFIG.vipCardPrice - SCENE_CONFIG.vipInstantSave).toFixed(1) + '</span></div>' : '') +
            '<button type="button" onclick="handleToggleBalance()" class="flex items-center justify-between pt-8 border-t w-full text-left">' +
              '<span class="type-standard-12 text-primary">使用账户余额抵扣（可用 ¥10.0）</span>' +
              DDMC.icon(state.useBalance ? 'circle-Check' : 'Check 1', 24, state.useBalance ? 'icon-brand' : 'icon-tertiary') +
            '</button>' +
            '<button type="button" onclick="DDMC.openSheet(\'remark-sheet\')" class="flex items-center justify-between pt-8 border-t w-full text-left">' +
              '<span class="type-standard-12 text-primary">订单备注</span>' +
              '<span class="flex items-center gap-4 type-standard-12 text-tertiary">' + state.remark + DDMC.icon('Right 2', 12, 'icon-tertiary') + '</span>' +
            '</button>' +
            '<div class="flex items-center justify-between pt-8 border-t"><span class="type-header-14 text-primary">实付小计</span>' + DDMC.price(payable, { size: 'detail' }) + '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderPaySuccessView(payable) {
      return (
        '<div class="ddmc-page-scroll bg-page flex flex-col gap-9">' +
          '<div class="relative">' +
            '<div class="pointer-events-none absolute inset-x-0 top-0" style="height:var(--secondary-template-header-backdrop-height);background-image:var(--secondary-template-header-backdrop);"><div class="ddmc-image-dim"></div></div>' +
            '<div class="relative flex flex-col gap-12">' +
              DDMC.statusBar('light') +
              DDMC.navBar({ appearance: 'immersive', title: '支付成功', onBackAttr: 'onclick="handleLeavePaySuccess()"' }) +
              '<div data-ddmc-block="PaySuccessHero" class="px-16 flex flex-col items-center gap-8 text-center">' +
                DDMC.icon('circle-Check', 32, 'icon-inverse') +
                '<span class="type-header-20 text-inverse">支付成功 · 实付 ¥' + payable + '</span>' +
                '<span class="type-standard-12 text-inverse">订单号 ' + state.paidOrderNo + ' · 预计 29 分钟送达</span>' +
                '<div class="flex items-center gap-12 pt-4">' +
                  '<button type="button" onclick="handleLeavePaySuccess()" class="ddmc-btn ddmc-btn--neutral ddmc-btn--large bg-card">' + (DDMC.hasPage('checkout') ? '返回' : '返回提单') + '</button>' +
                  '<button type="button" onclick="DDMC.go(\'order-detail\', \'查看实时配送进度\')" class="ddmc-btn ddmc-btn--primary ddmc-btn--large">查看订单</button>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div data-ddmc-block="PaySuccessReward" class="px-9">' +
            '<div class="bg-card rounded-card p-12 flex items-center justify-between">' +
              '<div class="flex flex-col gap-4"><span class="type-header-14 text-primary">本单已返 ' + Math.round(payable) + ' 积分 + 领满减红包</span><span class="type-standard-11 text-tertiary">下次买菜可直接抵扣现金</span></div>' +
              '<button type="button" onclick="DDMC.toast(\'已领取下单返券\')" class="ddmc-btn ddmc-btn--danger ddmc-btn--medium">立即领取</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        DDMC.homeIndicator('bg-page')
      );
    }

    function renderSheets() {
      document.getElementById('app-sheets').innerHTML =
        '<div id="time-sheet" class="ddmc-sheet-backdrop" data-open="false" onclick="if(event.target===this)DDMC.closeSheet()">' +
          '<div class="ddmc-sheet-panel" data-height="auto">' +
            '<div class="ddmc-sheet-header border-b"><span class="type-header-16 text-primary">选择送达时间</span><button type="button" class="ddmc-sheet-close" onclick="DDMC.closeSheet()" aria-label="关闭">' + DDMC.icon('Sheet Close', 24) + '</button></div>' +
            '<div class="ddmc-sheet-body p-12 flex flex-col gap-6 bg-card">' +
              SCENE_CONFIG.deliverySlots.map((slot, idx) => (
                '<button type="button" onclick="handleSelectSlot(' + idx + ')" class="flex items-center justify-between py-12 border-b text-left">' +
                  '<span class="' + (state.slotIdx === idx ? 'type-header-14 text-brand' : 'type-standard-14 text-primary') + '">' + slot + '</span>' +
                  (state.slotIdx === idx ? DDMC.icon('circle-Check', 24, 'icon-brand') : '') +
                '</button>'
              )).join('') +
            '</div>' +
            DDMC.homeIndicator('bg-card') +
          '</div>' +
        '</div>' +

        '<div id="remark-sheet" class="ddmc-sheet-backdrop" data-open="false" onclick="if(event.target===this)DDMC.closeSheet()">' +
          '<div class="ddmc-sheet-panel" data-height="auto">' +
            '<div class="ddmc-sheet-header border-b"><span class="type-header-16 text-primary">快捷订单备注</span><button type="button" class="ddmc-sheet-close" onclick="DDMC.closeSheet()" aria-label="关闭">' + DDMC.icon('Sheet Close', 24) + '</button></div>' +
            '<div class="ddmc-sheet-body p-12 flex flex-wrap gap-8 bg-card">' +
              SCENE_CONFIG.remarkTags.map(tag => (
                '<button type="button" onclick="handleSelectRemark(\'' + tag + '\')" class="rounded-full px-12 py-6 ' + (state.remark === tag ? 'bg-brand-subtle text-brand type-header-12' : 'bg-page text-primary type-standard-12') + '">' + tag + '</button>'
              )).join('') +
            '</div>' +
            DDMC.homeIndicator('bg-card') +
          '</div>' +
        '</div>';
    }

    function renderView(openSheetId) {
      const payable = calcPayable();
      const root = document.getElementById('app-root');
      if (state.paidOrderNo) {
        root.innerHTML = renderPaySuccessView(payable);
      } else {
        root.innerHTML =
          '<div class="ddmc-page-scroll bg-page">' +
            '<div class="relative">' +
              '<div class="pointer-events-none absolute inset-x-0 top-0" style="height:var(--secondary-template-header-backdrop-height);background-image:var(--secondary-template-header-backdrop);"><div class="ddmc-image-dim"></div></div>' +
              '<div class="relative flex flex-col gap-9">' +
                '<div>' + DDMC.statusBar('light') + DDMC.navBar({ appearance: 'immersive', title: '确认订单', onBackAttr: 'onclick="DDMC.back(\'cart\', \'返回购物车\')"' }) + '</div>' +
                renderBlockAddressDelivery() +
                renderBlockOrderCorridor() +
                renderBlockMemberCard() +
                renderBlockPriceDetail(payable) +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div data-ddmc-block="CheckoutPayBar" class="shrink-0 bg-card border-t px-12 py-6 flex items-center justify-between">' +
            '<div class="flex items-baseline gap-4"><span class="type-standard-12 text-primary">实付:</span>' + DDMC.price(payable, { size: 'detail' }) + '</div>' +
            '<button type="button" onclick="handleConfirmPay()" class="ddmc-btn ddmc-btn--danger ddmc-btn--xlarge" style="min-width:132px;">立即支付</button>' +
          '</div>' +
          DDMC.homeIndicator('bg-card');
      }
      renderSheets();
      if (openSheetId) setTimeout(() => DDMC.openSheet(openSheetId), 30);
    }

    DDMC.setupPrototype({
      states: {
        default:     { label: '送货上门+勾选绿卡态' },
        selfPickup:  { label: '站点自提态' },
        timeSheet:   { label: '选择送达时间弹窗态' },
        remarkSheet: { label: '订单备注弹窗态' },
        paySuccess:  { label: '支付成功结果态' }
      },
      onRender(stateName) {
        resetByStateName(stateName);
        const openId = stateName === 'timeSheet' ? 'time-sheet' : stateName === 'remarkSheet' ? 'remark-sheet' : '';
        renderView(openId);
      },
      onShow() {
        if (DDMC.store.checkout) state.buyVip = false; // 金额与来源页保持一致，绿卡由用户自己勾选
        renderView();
      }
    });
