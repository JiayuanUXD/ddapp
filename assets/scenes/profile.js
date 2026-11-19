    // =========================================================================
    // 场景母版：profile（个人中心 · 会员/非会员态 + 我的优惠券 + 客服与帮助）
    // 对应 Figma：我的页-非会员 (25708:112235) / 我的页-会员 (25723:196433) / 优惠券 (25721:192567) / 客服与帮助 (25708:163111)
    // 三段式结构：1. 数据配置区 → 2. 状态机与交互区 → 3. 独立楼层渲染区
    // =========================================================================

    // 【第 1 段：场景数据与文案配置区】
    const SCENE_CONFIG = {
      userName: '叮咚美食家',
      memberYears: '第 4 年',
      assets: [
        { key: 'coupons', label: '优惠券', val: '6' },
        { key: 'points', label: '积分', val: '1,280' },
        { key: 'balance', label: '余额(元)', val: '42.5' },
        { key: 'giftCard', label: '礼品卡', val: '1' }
      ],
      orderEntries: ['待支付', '待收货', '待评价', '售后/退款', '全部订单'],
      services: [
        { label: '收货地址', icon: 'Location' },
        { label: '客服与帮助', icon: 'Headphones', action: 'service' },
        { label: '我的收藏', icon: 'Star' },
        { label: '系统设置', icon: 'Settings' }
      ],
      coupons: [
        { id: 'mc1', amount: '8', threshold: 39, title: '生鲜果蔬满减券', expire: '今日 23:59 到期', isVip: false },
        { id: 'mc2', amount: '12', threshold: 59, title: '绿卡专属大额补贴券', expire: '3 天后到期', isVip: true },
        { id: 'mc3', amount: '5', threshold: 25, title: '烘焙乳品立减券', expire: '本周日到期', isVip: false }
      ],
      faqs: [
        '生鲜商品有磕碰/缺重如何申请极速退款？',
        '绿卡会员每日免费领菜怎么使用？',
        '订单超时未送达有什么补偿保障？'
      ]
    };

    // 【第 2 段：状态机与交互事件区】
    let state = {
      subPage: 'profile', // 'profile' | 'coupons' | 'service'
      isVip: false,
      savedTotal: 368.5
    };

    function resetByStateName(stateName) {
      DDMC.closeSheet();
      if (stateName === 'nonMember') {
        state = { subPage: 'profile', isVip: false, savedTotal: 0 };
      } else if (stateName === 'vipMember') {
        state = { subPage: 'profile', isVip: true, savedTotal: 368.5 };
      } else if (stateName === 'couponList') {
        state = { subPage: 'coupons', isVip: true, savedTotal: 368.5 };
      } else if (stateName === 'serviceHelp') {
        state = { subPage: 'service', isVip: true, savedTotal: 368.5 };
      }
    }

    window.handleProfileSubPage = function (page) {
      state.subPage = page;
      renderView();
    };

    window.handleToggleVipStatus = function () {
      state.isVip = true;
      state.savedTotal = 368.5;
      renderView();
      DDMC.toast('已开通叮咚绿卡会员，权益即时生效');
    };

    // 【第 3 段：独立楼层与半屏浮层渲染函数区】
    function renderBlockProfileHeader() {
      return (
        '<div data-ddmc-block="ProfileHeader" class="px-9 flex flex-col gap-9">' +
          '<div class="flex items-center justify-between px-4 pt-6">' +
            '<div class="flex items-center gap-9">' +
              '<div class="rounded-full bg-card flex items-center justify-center" style="width:48px;height:48px;">' + DDMC.icon('User', 24, 'icon-brand') + '</div>' +
              '<div class="flex flex-col gap-3">' +
                '<div class="flex items-center gap-6">' +
                  '<span class="type-header-18 text-primary">' + SCENE_CONFIG.userName + '</span>' +
                  '<span class="type-header-10 px-6 py-2 rounded-full ' + (state.isVip ? 'text-member-text' : 'bg-card text-secondary') + '" style="' + (state.isVip ? 'background:var(--gradient-member-gold);' : '') + '">' + (state.isVip ? '绿卡VIP · ' + SCENE_CONFIG.memberYears : '普通用户') + '</span>' +
                '</div>' +
                '<span class="type-standard-11 text-secondary">' + (state.isVip ? '绿卡已累计为您省下 ¥' + state.savedTotal : '开通绿卡，预计每年可省 ¥820') + '</span>' +
              '</div>' +
            '</div>' +
            '<div class="flex items-center gap-12">' +
              '<button type="button" onclick="handleProfileSubPage(\'service\')" aria-label="客服">' + DDMC.icon('Headphones', 24, 'icon-primary') + '</button>' +
              '<button type="button" onclick="DDMC.toast(\'打开消息通知\')" aria-label="消息">' + DDMC.icon('Bell', 24, 'icon-primary') + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="rounded-card p-12 flex items-center justify-between" style="background:' + (state.isVip ? 'var(--gradient-member-gold)' : 'var(--checkout-member-card-bg)') + ';border:0.5px solid var(--color-border-brand);">' +
            '<div class="flex flex-col gap-4">' +
              '<span class="type-header-16 text-member-text">' + (state.isVip ? '叮咚绿卡尊享权益生效中' : '开通叮咚绿卡 · 天天免费领菜') + '</span>' +
              '<span class="type-standard-11 text-secondary">' + (state.isVip ? '今日可领免费菜 1 份 · 3 张专享券待用' : '首季仅 ¥12 · 享会员价 + 每周专享神券') + '</span>' +
            '</div>' +
            '<button type="button" onclick="' + (state.isVip ? 'DDMC.toast(\'进入绿卡会员中心\')' : 'handleToggleVipStatus()') + '" class="ddmc-btn ddmc-btn--primary ddmc-btn--medium shrink-0">' + (state.isVip ? '去领菜' : '立即开通') + '</button>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockBenefitBar() {
      return (
        '<div data-ddmc-block="ProfileBenefitBar" class="px-9">' +
          '<div class="bg-card rounded-card p-12 grid grid-cols-4 gap-6 text-center">' +
            SCENE_CONFIG.assets.map(a => (
              '<button type="button" onclick="' + (a.key === 'coupons' ? 'handleProfileSubPage(\'coupons\')' : 'DDMC.toast(\'查看' + a.label + '\')') + '" class="flex flex-col items-center gap-4">' +
                '<span class="type-price-16 text-primary">' + a.val + '</span>' +
                '<span class="type-standard-11 text-secondary">' + a.label + '</span>' +
              '</button>'
            )).join('') +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockOrderBelt() {
      return (
        '<div data-ddmc-block="ProfileOrderBelt" class="px-9">' +
          '<div class="bg-card rounded-card p-12 flex flex-col gap-9">' +
            '<div class="flex items-center justify-between"><span class="type-header-14 text-primary">我的订单</span><span class="type-standard-11 text-tertiary">全部订单 &gt;</span></div>' +
            '<div class="grid grid-cols-5 gap-4 text-center">' +
              SCENE_CONFIG.orderEntries.map(label => (
                '<button type="button" onclick="DDMC.toast(\'查看「' + label + '」\')" class="flex flex-col items-center gap-4">' +
                  '<div class="rounded-full bg-page flex items-center justify-center" style="width:32px;height:32px;">' + DDMC.icon('Cart', 16, 'icon-primary') + '</div>' +
                  '<span class="type-standard-10 text-secondary">' + label + '</span>' +
                '</button>'
              )).join('') +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockServiceGrid() {
      return (
        '<div data-ddmc-block="ProfileServiceGrid" class="px-9 pb-16">' +
          '<div class="bg-card rounded-card p-12 flex flex-col gap-9">' +
            '<span class="type-header-14 text-primary">常用功能与服务</span>' +
            '<div class="grid grid-cols-4 gap-8 text-center">' +
              SCENE_CONFIG.services.map(s => (
                '<button type="button" onclick="' + (s.action === 'service' ? 'handleProfileSubPage(\'service\')' : 'DDMC.toast(\'进入' + s.label + '\')') + '" class="flex flex-col items-center gap-4">' +
                  DDMC.icon(s.icon, 24, 'icon-primary') +
                  '<span class="type-standard-11 text-secondary">' + s.label + '</span>' +
                '</button>'
              )).join('') +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderCouponSubPage() {
      return (
        '<div class="shrink-0 bg-card border-b">' +
          DDMC.statusBar('dark') +
          DDMC.navBar({ appearance: 'standard', title: '我的优惠券（' + SCENE_CONFIG.coupons.length + '）', onBackAttr: 'onclick="handleProfileSubPage(\'profile\')"' }) +
        '</div>' +
        '<div data-ddmc-block="MyCouponList" class="ddmc-page-scroll bg-page p-9 flex flex-col gap-9">' +
          SCENE_CONFIG.coupons.map(c => (
            '<div class="flex items-center rounded-8 overflow-hidden" style="min-height:var(--coupon-card-content-min-height);background:' + (c.isVip ? 'var(--color-member-subtle)' : 'var(--coupon-card-regular-bg)') + ';border:0.5px solid ' + (c.isVip ? 'var(--color-border-brand)' : 'var(--coupon-card-regular-border)') + ';">' +
              '<div class="flex flex-col items-center justify-center shrink-0" style="width:var(--coupon-card-amount-width);">' +
                DDMC.price(c.amount, { size: 'detail', tone: c.isVip ? 'member' : 'default' }) +
                '<span class="type-standard-10 ' + (c.isVip ? 'text-member-text' : 'text-price') + '">满' + c.threshold + '可用</span>' +
              '</div>' +
              '<div class="flex flex-1 min-w-0 items-center justify-between px-12 py-9" style="border-left:0.5px dashed var(--coupon-card-divider);">' +
                '<div class="flex flex-col gap-2 min-w-0"><span class="type-header-14 text-primary truncate">' + c.title + '</span><span class="type-standard-11 text-tertiary">' + c.expire + '</span></div>' +
                '<button type="button" onclick="DDMC.toast(\'已选用「' + c.title + '」去凑单\')" class="rounded-full px-12 py-3 type-header-12 text-inverse shrink-0" style="background:var(--coupon-card-cta-bg);">去使用</button>' +
              '</div>' +
            '</div>'
          )).join('') +
        '</div>' +
        DDMC.homeIndicator('bg-page')
      );
    }

    function renderServiceSubPage() {
      return (
        '<div class="shrink-0 bg-card border-b">' +
          DDMC.statusBar('dark') +
          DDMC.navBar({ appearance: 'standard', title: '客服与帮助', onBackAttr: 'onclick="handleProfileSubPage(\'profile\')"' }) +
        '</div>' +
        '<div data-ddmc-block="ServiceHelpCenter" class="ddmc-page-scroll bg-page p-9 flex flex-col gap-9">' +
          '<div class="bg-card rounded-card p-12 flex flex-col gap-8">' +
            '<span class="type-header-16 text-primary">猜您想问</span>' +
            SCENE_CONFIG.faqs.map(q => (
              '<button type="button" onclick="DDMC.toast(\'已展开解答：' + q.slice(0, 10) + '...\')" class="flex items-center justify-between py-9 border-t text-left">' +
                '<span class="type-standard-14 text-primary">' + q + '</span>' +
                DDMC.icon('Right 2', 16, 'icon-tertiary') +
              '</button>'
            )).join('') +
          '</div>' +
          '<button type="button" onclick="DDMC.toast(\'正在接入 7×24h 专属人工客服\')" class="ddmc-btn ddmc-btn--primary ddmc-btn--xlarge ddmc-btn--full">联系在线客服</button>' +
        '</div>' +
        DDMC.homeIndicator('bg-page')
      );
    }

    function renderView() {
      const root = document.getElementById('app-root');
      if (state.subPage === 'coupons') {
        root.innerHTML = renderCouponSubPage();
      } else if (state.subPage === 'service') {
        root.innerHTML = renderServiceSubPage();
      } else {
        root.innerHTML =
          '<div class="ddmc-page-scroll bg-page flex flex-col gap-9">' +
            DDMC.statusBar('dark') +
            renderBlockProfileHeader() +
            renderBlockBenefitBar() +
            renderBlockOrderBelt() +
            renderBlockServiceGrid() +
          '</div>' +
          DDMC.tabBar({ activeKey: 'profile', cartCount: 2 });
      }
      document.getElementById('app-sheets').innerHTML = '';
    }

    DDMC.setupPrototype({
      states: {
        nonMember:   { label: '我的页-非会员态' },
        vipMember:   { label: '我的页-绿卡会员态' },
        couponList:  { label: '我的优惠券列表态' },
        serviceHelp: { label: '客服与帮助中心态' }
      },
      onRender(stateName) {
        resetByStateName(stateName);
        renderView();
      }
    });
