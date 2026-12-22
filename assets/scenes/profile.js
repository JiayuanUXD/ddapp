    // =========================================================================
    // 场景母版：profile（个人中心 · 浅绿氛围顶/深绿3合1绿卡大卡/粉红神券条/彩色互动行/双行服务宫格）
    // 对应 Figma：我的页-非会员 (25708:112235) / 我的页-会员 (25723:196433) / 优惠券 (25721:192567) / 客服与帮助 (25708:163111)
    // 三段式结构：1. 数据配置区 → 2. 状态机与交互区 → 3. 独立楼层渲染区
    // =========================================================================

    // 【第 1 段：场景数据与文案配置区】
    const SCENE_CONFIG = {
      userName: '豆芽儿',
      phoneMasked: '130****8876',
      avatarImage: DDMC.media('user-avatar'),
      freeVegImage: DDMC.media('greens'),
      assets: [
        { key: 'coupons', label: '优惠券', val: '30', badge: '' },
        { key: 'balance', label: '余额·充值', val: '¥1000.9', badge: '' },
        { key: 'points', label: '福利·积分', val: '80', badge: '+15 签到领' }
      ],
      orderEntries: [
        { label: '待支付', icon: 'Clock' },
        { label: '待发货', icon: 'Category' },
        { label: '待评价', icon: 'Star' },
        { label: '售后/退款', icon: 'Refresh' },
        { label: '我的订单', icon: 'Cart' }
      ],
      promoRow: [
        { label: '叮咚果园', image: DDMC.media('ad-orchard') },
        { label: '叮咚鱼塘', image: DDMC.media('ad-pond') },
        { label: '免费领绿卡', image: DDMC.media('ad-vip') },
        { label: '邀友领奖', image: DDMC.media('ad-invite') },
        { label: '福利中心', image: DDMC.media('ad-welfare') }
      ],
      services: [
        { label: '收货地址', icon: 'Location', page: 'address-select' },
        { label: '开具发票', icon: 'Filter' },
        { label: '客服与帮助', icon: 'Headphones', action: 'service' },
        { label: '商品收藏', icon: 'Star' },
        { label: '菜谱', icon: 'Recipe', page: 'recipe-ai' },
        { label: '扫一扫', icon: 'Scanner' },
        { label: '消息通知', icon: 'Bell', page: 'message-center' },
        { label: '分享好物', icon: 'Share' },
        { label: '意见反馈', icon: 'More' },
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
      const target = { coupons: 'coupons', service: 'customer-service' }[page];
      if (DDMC.hasPage(target)) {
        DDMC.go(target);
        return;
      }
      state.subPage = page;
      renderView();
    };

    window.handleOpenOrders = function (label) {
      DDMC.go(DDMC.hasPage('order-list') ? 'order-list' : 'order-detail', '查看「' + label + '」');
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
        '<div data-ddmc-block="ProfileHeader" class="ddmc-mint-header flex flex-col gap-9 pb-6">' +
          DDMC.statusBar('dark') +
          '<div class="flex items-center justify-between px-12">' +
            '<div class="flex items-center gap-9 min-w-0">' +
              '<img src="' + SCENE_CONFIG.avatarImage + '" alt="" class="rounded-full shrink-0 object-cover border border-default" style="width:46px;height:46px;" />' +
              '<div class="flex flex-col gap-2 min-w-0">' +
                '<div class="flex items-center gap-6">' +
                  '<span class="type-header-18 text-primary truncate">' + SCENE_CONFIG.userName + '</span>' +
                  (state.isVip ? '<span class="type-header-10 px-6 py-2 rounded-full ddmc-vip-cta">绿卡VIP</span>' : '') +
                '</div>' +
                '<span class="type-standard-11 text-secondary">' + SCENE_CONFIG.phoneMasked + '</span>' +
              '</div>' +
            '</div>' +
            '<div class="flex items-center gap-12 shrink-0">' +
              '<button type="button" onclick="handleProfileSubPage(\'service\')" aria-label="客服">' + DDMC.icon('Headphones', 20, 'icon-primary') + '</button>' +
              '<button type="button" onclick="DDMC.go(\'message-center\', \'打开消息通知\')" aria-label="消息">' + DDMC.icon('Bell', 20, 'icon-primary') + '</button>' +
              '<button type="button" onclick="DDMC.toast(\'打开系统设置\')" aria-label="设置">' + DDMC.icon('Settings', 20, 'icon-primary') + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="px-9">' +
            DDMC.vipBannerCard({
              isVip: state.isVip,
              freeVegImage: SCENE_CONFIG.freeVegImage,
              onCtaAttr: 'onclick="handleToggleVipStatus()"'
            }) +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockBenefitBar() {
      return (
        '<div data-ddmc-block="ProfileBenefitBar" class="px-9">' +
          '<div class="bg-card rounded-card pt-12 pb-9 px-8 grid grid-cols-3 gap-6 text-center">' +
            SCENE_CONFIG.assets.map(a => (
              '<button type="button" onclick="' + (a.key === 'coupons' ? 'handleProfileSubPage(\'coupons\')' : 'DDMC.toast(\'查看' + a.label + '\')') + '" class="flex flex-col items-center gap-3 relative">' +
                '<div class="flex items-center justify-center gap-3">' +
                  '<span class="type-price-16 text-primary">' + a.val + '</span>' +
                  (a.badge ? '<span class="type-header-10 px-4 py-2 rounded-full ddmc-promo-pill-red shrink-0">' + a.badge + '</span>' : '') +
                '</div>' +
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
          '<div class="bg-card rounded-card p-12 grid grid-cols-5 gap-4 text-center">' +
            SCENE_CONFIG.orderEntries.map(entry => (
              '<button type="button" onclick="handleOpenOrders(\'' + entry.label + '\')" class="flex flex-col items-center gap-4">' +
                DDMC.icon(entry.icon, 22, 'icon-primary') +
                '<span class="type-standard-10 text-primary">' + entry.label + '</span>' +
              '</button>'
            )).join('') +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockCouponBelt() {
      return (
        '<div data-ddmc-block="ProfileCouponBelt" class="px-9">' +
          DDMC.couponBelt({ onActionAttr: 'onclick="handleProfileSubPage(\'coupons\')"' }) +
        '</div>'
      );
    }

    function renderBlockPromoAndServiceGrid() {
      return (
        '<div data-ddmc-block="ProfileServiceGrid" class="px-9 pb-16 flex flex-col gap-9">' +
          '<div class="bg-card rounded-card p-12 grid grid-cols-5 gap-6 text-center">' +
            SCENE_CONFIG.promoRow.map(p => (
              '<button type="button" onclick="DDMC.toast(\'进入「' + p.label + '」\')" class="flex flex-col items-center gap-4">' +
                '<img src="' + p.image + '" alt="" style="width:36px;height:36px;object-fit:contain;" />' +
                '<span class="type-standard-10 text-primary truncate w-full">' + p.label + '</span>' +
              '</button>'
            )).join('') +
          '</div>' +
          '<div class="bg-card rounded-card p-12 grid grid-cols-5 gap-8 text-center">' +
            SCENE_CONFIG.services.map(s => (
              '<button type="button" onclick="' + (s.action === 'service' ? 'handleProfileSubPage(\'service\')' : 'DDMC.go(\'' + (s.page || '') + '\', \'进入' + s.label + '\')') + '" class="flex flex-col items-center gap-4">' +
                DDMC.icon(s.icon, 20, 'icon-primary') +
                '<span class="type-standard-10 text-secondary truncate w-full">' + s.label + '</span>' +
              '</button>'
            )).join('') +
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
                '<button type="button" onclick="DDMC.go(\'coupon-gather\', \'已选用「' + c.title + '」去凑单\')" class="rounded-full px-12 py-3 type-header-12 text-inverse shrink-0" style="background:var(--coupon-card-cta-bg);">去使用</button>' +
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
          '<div class="ddmc-page-scroll bg-page flex flex-col gap-8">' +
            renderBlockProfileHeader() +
            renderBlockBenefitBar() +
            renderBlockOrderBelt() +
            renderBlockCouponBelt() +
            renderBlockPromoAndServiceGrid() +
          '</div>' +
          DDMC.tabBar({ activeKey: 'profile', cartCount: DDMC.cart.count(4) });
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
      },
      onShow() {
        renderView();
      }
    });
