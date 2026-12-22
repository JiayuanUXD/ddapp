    // =========================================================================
    // 场景母版：payment-result（支付结果页 · 普通/会员双态 + 翻牌领券 + 顺手加购 + 猜你喜欢）
    // 对应 Figma：支付结果页 (4404:61216) & ddmc-ds payment-result
    // 三段式结构：1. 数据配置区 → 2. 状态机与交互区 → 3. 独立楼层渲染区
    // =========================================================================

    // 【第 1 段：场景数据与文案配置区】
    const SCENE_CONFIG = {
      deliveryText: '预计今日 12:30–13:00 送达',
      points: 114,
      savings: '5.31',
      cashback: '1.30',
      flipCards: [
        { key: 'c1', label: '翻我赢神券', rewardTitle: '超值 3 元饮料立减券', amount: '3', threshold: '满39元可用' },
        { key: 'c2', label: '翻我赢好礼', rewardTitle: '5 元生鲜复购神券', amount: '5', threshold: '满49元可用' },
        { key: 'c3', label: '翻我领运费', rewardTitle: '极速达免运费券', amount: '5', threshold: '无门槛免运费' }
      ],
      appendItems: [
        { id: 'ap-1', title: '散养无抗鲜鸡蛋 10枚', price: '12.9', originalPrice: '16.8', unit: '/盒', image: DDMC.media('egg', { glyph: '🥚', tone: 'amber' }) },
        { id: 'ap-2', title: '有机千禧小番茄 500g', price: '9.9', originalPrice: '13.9', unit: '/盒', image: DDMC.media('cherry-tomato', { glyph: '🍅', tone: 'red' }) },
        { id: 'ap-3', title: '保萝工坊黄油可颂 4只装', price: '9.9', originalPrice: '14.8', unit: '/袋', image: DDMC.media('bakery', { glyph: '🥐', tone: 'warm' }) }
      ],
      recommendations: [
        { id: 'pr-1', cornerBadge: '复购', titleTag: '产地直采', title: '丹东红颜奶油草莓 约300g/盒', benefit: '大棚现摘 | 奶香爆汁', tags: [{ label: '满39减8', tone: 'pink' }], rankText: '时令草莓榜第1名', price: '20.9', originalPrice: '26.8', unit: '/盒', image: DDMC.media('strawberry', { glyph: '🍓', tone: 'rose' }) },
        { id: 'pr-2', cornerBadge: '', titleTag: '自营', title: '云南高山蓝莓 125g(18mm+)', benefit: '脆甜果粉足 | 冷链直达', tags: [{ label: '特价', tone: 'pink' }], rankText: '浆果复购榜第1名', price: '14.8', originalPrice: '21.9', unit: '/盒', image: DDMC.media('blueberry', { glyph: '🫐', tone: 'purple' }) }
      ]
    };

    // 【第 2 段：状态机与交互事件区】
    let state = {
      appearance: 'guest', // 'guest' | 'member'
      flipChances: 1,
      revealedKey: '',
      claimedReward: false,
      appendedIds: [],
      cart: {}
    };

    function resetByStateName(stateName) {
      DDMC.closeSheet();
      if (stateName === 'member') {
        state = { appearance: 'member', flipChances: 1, revealedKey: '', claimedReward: false, appendedIds: [], cart: {} };
      } else if (stateName === 'flipped') {
        state = { appearance: 'member', flipChances: 0, revealedKey: 'c2', claimedReward: false, appendedIds: [], cart: {} };
      } else {
        state = { appearance: 'guest', flipChances: 1, revealedKey: '', claimedReward: false, appendedIds: [], cart: {} };
      }
    }

    /** 刚支付的订单由确认订单页带过来；单独打开时用示例数字 */
    function getBenefit() {
      const order = DDMC.store.order;
      if (!order) return { paidText: '', points: SCENE_CONFIG.points, savings: SCENE_CONFIG.savings, cashback: SCENE_CONFIG.cashback };
      return { paidText: '实付 ¥' + order.amount + ' · ', points: Math.round(order.amount), savings: order.savings.toFixed(1), cashback: (order.amount * 0.01).toFixed(2) };
    }

    window.handleFlipCard = function (key) {
      if (state.flipChances <= 0) {
        DDMC.toast('本单翻牌机会已用完');
        return;
      }
      state.revealedKey = key;
      state.flipChances = 0;
      renderView();
      const hit = SCENE_CONFIG.flipCards.find(c => c.key === key);
      DDMC.toast('恭喜翻出：' + (hit ? hit.rewardTitle : '专属神券'));
    };

    window.handleClaimFlipReward = function () {
      state.claimedReward = true;
      renderView();
      DDMC.toast('神券已存入「我的优惠券」，下笔订单可用');
    };

    window.handleAppendOrderItem = function (id) {
      if (!state.appendedIds.includes(id)) {
        state.appendedIds.push(id);
        const item = SCENE_CONFIG.appendItems.find(p => p.id === id);
        const order = DDMC.store.order;
        if (order) DDMC.store.order = { ...order, items: [...order.items, { ...item, qty: 1 }], amount: (Number(order.amount) + Number(item.price)).toFixed(1) };
      }
      renderView();
      DDMC.toast('已免运费追加到当前订单');
    };

    window.handleRecAdd = function (id) {
      state.cart[id] = (state.cart[id] || 0) + 1;
      renderView();
      DDMC.toast('已加入购物车');
    };

    // 【第 3 段：独立楼层与半屏浮层渲染函数区】
    function renderBlockPaymentResultHeader() {
      const isMember = state.appearance === 'member';
      return (
        '<div data-ddmc-block="PaymentResultHeader" class="relative overflow-hidden flex flex-col">' +
          '<div class="absolute inset-0" style="background:' + (isMember ? 'var(--gradient-member-gold)' : 'var(--secondary-template-header-backdrop)') + ';">' +
            '<div class="ddmc-image-dim"></div>' +
          '</div>' +
          '<div class="relative flex flex-col">' +
            DDMC.statusBar(isMember ? 'dark' : 'light') +
            DDMC.navBar({
              appearance: isMember ? 'standard' : 'immersive',
              title: '支付成功',
              onBackAttr: 'onclick="DDMC.back(\'cart\', \'返回购物车\')"'
            }) +
            '<div class="px-16 pt-4 pb-16 flex flex-col items-center gap-6 text-center">' +
              '<span class="flex items-center justify-center rounded-full bg-card" style="width:44px;height:44px;">' +
                DDMC.icon('circle-Check', 32, 'icon-brand') +
              '</span>' +
              '<span class="type-header-20 ' + (isMember ? 'text-primary' : 'text-inverse') + '">下单成功 · 前置仓极速备货中</span>' +
              '<span class="type-standard-12 ' + (isMember ? 'text-secondary' : 'text-inverse') + '">' + getBenefit().paidText + SCENE_CONFIG.deliveryText + '</span>' +
              '<div class="flex items-center gap-9 pt-6">' +
                '<button type="button" onclick="DDMC.go(\'order-detail\', \'查看订单履约进度\')" class="ddmc-btn ddmc-btn--neutral ddmc-btn--large bg-card">查看订单</button>' +
                '<button type="button" onclick="DDMC.openSheet(\'append-sheet\')" class="ddmc-btn ddmc-btn--primary ddmc-btn--large">免运费追加商品' + (state.appendedIds.length > 0 ? '(' + state.appendedIds.length + ')' : '') + '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockPaymentBenefitBar() {
      const isMember = state.appearance === 'member';
      return (
        '<div data-ddmc-block="PaymentBenefitBar" class="px-9 pt-9">' +
          '<div class="bg-card rounded-card p-12 flex items-center justify-between gap-9">' +
            '<div class="flex items-center gap-8">' +
              '<span class="px-6 py-2 rounded-3 ' + (isMember ? 'bg-brand-subtle text-member-text' : 'bg-status-error-subtle text-price') + ' type-header-10">' + (isMember ? '绿卡尊享' : '本单福利') + '</span>' +
              '<span class="type-standard-12 text-primary">本单已省 <strong class="type-price-14 text-price">¥' + getBenefit().savings + '</strong> · 获 <strong class="type-header-12 text-brand">' + getBenefit().points + '</strong> 积分</span>' +
            '</div>' +
            '<span class="type-standard-11 text-brand shrink-0">' + (isMember ? '返现 ¥' : '开通再省¥') + getBenefit().cashback + '</span>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockPaymentFlipReward() {
      const revealed = SCENE_CONFIG.flipCards.find(c => c.key === state.revealedKey);
      return (
        '<div data-ddmc-block="PaymentFlipReward" class="px-9 pt-9">' +
          '<div class="bg-card rounded-card p-12 flex flex-col gap-9">' +
            '<div class="flex items-center justify-between">' +
              '<div class="flex items-center gap-6">' +
                '<span class="type-header-16 text-primary">下单翻牌抽神券</span>' +
                '<span class="px-6 py-2 rounded-full bg-status-error-subtle type-header-10 text-price">剩余 ' + state.flipChances + ' 次机会</span>' +
              '</div>' +
              '<span class="type-standard-11 text-tertiary">100%中奖</span>' +
            '</div>' +
            (revealed
              ? '<div data-theme="light" class="rounded-card p-12 flex items-center justify-between gap-9" style="background:var(--coupon-card-regular-bg);border:0.5px solid var(--coupon-card-regular-border);">' +
                  '<div class="flex items-center gap-12">' +
                    '<span class="type-price-24 text-price">¥' + revealed.amount + '</span>' +
                    '<div class="flex flex-col gap-3">' +
                      '<span class="type-header-14 text-primary">' + revealed.rewardTitle + '</span>' +
                      '<span class="type-standard-11 text-tertiary">' + revealed.threshold + ' · 7天内有效</span>' +
                    '</div>' +
                  '</div>' +
                  (state.claimedReward
                    ? '<span class="px-8 py-3 rounded-full bg-page type-standard-11 text-tertiary shrink-0">已入券包</span>'
                    : '<button type="button" onclick="handleClaimFlipReward()" class="ddmc-btn ddmc-btn--danger ddmc-btn--coupon shrink-0">收下使用</button>') +
                '</div>'
              : '<div class="grid grid-cols-3 gap-8">' +
                  SCENE_CONFIG.flipCards.map(c => (
                    '<button type="button" onclick="handleFlipCard(\'' + c.key + '\')" class="rounded-card p-12 bg-status-error-subtle flex flex-col items-center justify-center gap-6" style="border:0.5px solid var(--coupon-card-regular-border);min-height:92px;">' +
                      DDMC.icon('Fire', 24, 'text-price') +
                      '<span class="type-header-12 text-price">' + c.label + '</span>' +
                    '</button>'
                  )).join('') +
                '</div>') +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockRecommendations() {
      return (
        '<div data-ddmc-block="ProductWaterfall" class="p-9 flex flex-col gap-9">' +
          '<div class="flex items-center justify-center gap-8 py-4">' +
            '<span class="type-header-14 text-primary">猜你喜欢 · 凑下一单</span>' +
          '</div>' +
          '<div class="grid grid-cols-2 gap-8">' +
            SCENE_CONFIG.recommendations.map(item => DDMC.richProductCard(item, {
              layout: 'grid',
              cartCount: state.cart[item.id] || 0,
              onAddAttr: 'onclick="handleRecAdd(\'' + item.id + '\')"'
            })).join('') +
          '</div>' +
        '</div>'
      );
    }

    function renderSheets() {
      document.getElementById('app-sheets').innerHTML =
        '<div id="append-sheet" class="ddmc-sheet-backdrop" data-open="false" onclick="if(event.target===this)DDMC.closeSheet()">' +
          '<div class="ddmc-sheet-panel" data-height="max70">' +
            '<div class="ddmc-sheet-header border-b"><span class="type-header-16 text-primary">10分钟内免运费追加商品</span><button type="button" class="ddmc-sheet-close" onclick="DDMC.closeSheet()" aria-label="关闭">' + DDMC.icon('Sheet Close', 24) + '</button></div>' +
            '<div class="ddmc-sheet-body p-12 flex flex-col gap-9 bg-page">' +
              SCENE_CONFIG.appendItems.map(it => {
                const added = state.appendedIds.includes(it.id);
                return (
                  '<div class="bg-card rounded-card p-9 flex items-center justify-between gap-9">' +
                    '<img src="' + it.image + '" alt="" class="rounded-6 object-cover shrink-0" style="width:52px;height:52px;" />' +
                    '<div class="flex flex-col flex-1 min-w-0 gap-3">' +
                      '<span class="type-header-14 text-primary truncate">' + it.title + '</span>' +
                      DDMC.price(it.price, { size: 'compact', originalPrice: it.originalPrice, unit: it.unit }) +
                    '</div>' +
                    '<button type="button" onclick="handleAppendOrderItem(\'' + it.id + '\')" class="ddmc-btn ' + (added ? 'ddmc-btn--neutral' : 'ddmc-btn--primary') + ' ddmc-btn--medium shrink-0">' + (added ? '已追加' : '顺手带') + '</button>' +
                  '</div>'
                );
              }).join('') +
              '<button type="button" onclick="DDMC.closeSheet()" class="ddmc-btn ddmc-btn--solid ddmc-btn--xxlarge ddmc-btn--full mt-6">完成追加</button>' +
            '</div>' +
            DDMC.homeIndicator('bg-card') +
          '</div>' +
        '</div>';
    }

    function renderView(openSheetId) {
      state.cart = DDMC.cart.sync(SCENE_CONFIG.recommendations, state.cart);
      document.getElementById('app-root').innerHTML =
        '<div class="ddmc-page-scroll bg-page">' +
          renderBlockPaymentResultHeader() +
          renderBlockPaymentBenefitBar() +
          renderBlockPaymentFlipReward() +
          renderBlockRecommendations() +
        '</div>' +
        DDMC.homeIndicator('bg-page');

      renderSheets();
      if (openSheetId) setTimeout(() => DDMC.openSheet(openSheetId), 30);
    }

    DDMC.setupPrototype({
      states: {
        guest:       { label: '普通用户支付成功态' },
        member:      { label: '绿卡会员支付成功态' },
        flipped:     { label: '已翻牌领神券态' },
        appendSheet: { label: '免运费追加商品半屏态' }
      },
      onRender(stateName) {
        resetByStateName(stateName);
        renderView(stateName === 'appendSheet' ? 'append-sheet' : '');
      },
      onShow() {
        renderView();
      }
    });
