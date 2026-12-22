    // =========================================================================
    // 场景母版：customer-service（联系客服中心 · 常规/绿卡专属双皮肤 + 工单 + FAQ + 在线会话）
    // 对应 Figma：联系客服 (25708:163111) & ddmc-ds customer-service
    // 三段式结构：1. 数据配置区 → 2. 状态机与交互区 → 3. 独立楼层渲染区
    // =========================================================================

    // 【第 1 段：场景数据与文案配置区】
    const SCENE_CONFIG = {
      greeting: 'Hi，叮咚小食客',
      tools: [
        { id: 'refund', label: '售后/退款', icon: 'Refresh' },
        { id: 'urge', label: '极速催单', icon: 'Bell' },
        { id: 'modify', label: '修改订单', icon: 'Clock' },
        { id: 'area', label: '配送范围', icon: 'Location' },
        { id: 'vip', label: '绿卡会员', icon: 'Star' },
        { id: 'coupon', label: '优惠券', icon: 'Fire' },
        { id: 'order', label: '订单查询', icon: 'Category' },
        { id: 'more', label: '意见反馈', icon: 'More' }
      ],
      recentOrder: {
        title: '澳洲谷饲和牛牛肉粒 200g 等 3 件',
        time: '预计今日 16:30 前送达',
        ticketNo: '8383849499',
        ticketStatus: '极速处理中',
        image: DDMC.media('beef', { glyph: '🥩', tone: 'red' })
      },
      faqTabs: [
        { key: 'focus', label: '问题聚焦' },
        { key: 'order', label: '订单问题' },
        { key: 'coupon', label: '优惠券问题' },
        { key: 'account', label: '账户问题' }
      ],
      faqs: [
        { id: 'f1', tab: 'focus', title: '生鲜水果收到有磕碰如何申请极速退款？', answer: '在订单详情页点击「申请售后」，上传商品实拍照片后 3 分钟内自动审核退款，无需退回商品。' },
        { id: 'f2', tab: 'focus', title: '配送超时有哪些赔付保障？', answer: '超时 10 分钟以上系统自动发放无门槛赔付红包至您的账户，绿卡会员享双倍保障。' },
        { id: 'f3', tab: 'order', title: '下单后还能修改送达时间或收货地址吗？', answer: '订单进入「分拣中」状态前，点击订单卡片的「修改订单」即可自助变更送达时段和备注。' },
        { id: 'f4', tab: 'order', title: '缺货商品会怎么处理？', answer: '若前置仓分拣时发现缺货，系统将第一时间原路退款并发放差价补偿券，不会延迟其余商品配送。' },
        { id: 'f5', tab: 'coupon', title: '订单取消后优惠券会退回吗？', answer: '全额取消订单后，未过期的优惠券会在 5 分钟内自动退回「我的优惠券」账户。' },
        { id: 'f6', tab: 'account', title: '绿卡会员专属客服服务时间是几点？', answer: '绿卡会员享受 7:00-23:00 专属优先接入通道，平均等待时长不超过 15 秒。' }
      ]
    };

    // 【第 2 段：状态机与交互事件区】
    let state = {
      theme: 'regular', // 'regular' | 'member'
      activeFaqTab: 'focus',
      expandedFaqId: 'f1',
      unreadCount: 3,
      messages: [
        { role: 'bot', text: '您好！我是叮咚智能客服丁小咚，请问关于您的「澳洲谷饲和牛牛肉粒」订单需要什么帮助？' }
      ]
    };

    function resetByStateName(stateName) {
      DDMC.closeSheet();
      state = {
        theme: stateName === 'member' ? 'member' : 'regular',
        activeFaqTab: stateName === 'faqOrder' ? 'order' : 'focus',
        expandedFaqId: stateName === 'faqOrder' ? 'f3' : 'f1',
        unreadCount: stateName === 'member' ? 0 : 3,
        messages: [
          { role: 'bot', text: stateName === 'member' ? '尊贵的绿卡会员您好！专属客服已为您优先接入，请问有什么可以帮您？' : '您好！我是叮咚智能客服丁小咚，请问关于您的近期订单需要什么帮助？' }
        ]
      };
    }

    window.handleServiceFaqTab = function (key) {
      state.activeFaqTab = key;
      const first = SCENE_CONFIG.faqs.find(f => f.tab === key);
      state.expandedFaqId = first ? first.id : '';
      renderView();
    };

    window.handleToggleFaq = function (id) {
      state.expandedFaqId = state.expandedFaqId === id ? '' : id;
      renderView();
    };

    window.handleServiceTool = function (label) {
      state.messages.push({ role: 'user', text: '我想咨询：' + label });
      state.messages.push({ role: 'bot', text: '已为您定位最近一笔订单，点击下方「极速处理」即可一键办理「' + label + '」。' });
      state.unreadCount = 0;
      renderView('chat-sheet');
    };

    window.handleQuickAsk = function (text) {
      state.messages.push({ role: 'user', text: text });
      state.messages.push({ role: 'bot', text: '收到！系统已为您优先核实「' + text + '」，预计 1 分钟内为您同步处理结果。' });
      renderView('chat-sheet');
    };

    // 【第 3 段：独立楼层与半屏浮层渲染函数区】
    function renderBlockServiceCenterHeader() {
      const isMember = state.theme === 'member';
      return (
        '<div data-ddmc-block="ServiceCenterHeader" class="relative shrink-0 overflow-hidden flex flex-col">' +
          '<div class="absolute inset-0" style="background:' + (isMember ? 'var(--gradient-member-gold)' : 'var(--secondary-template-header-backdrop)') + ';">' +
            '<div class="ddmc-image-dim"></div>' +
          '</div>' +
          '<div class="relative flex flex-col">' +
            DDMC.statusBar(isMember ? 'dark' : 'light') +
            DDMC.navBar({
              appearance: isMember ? 'standard' : 'immersive',
              title: isMember ? '绿卡专属客服' : '联系客服',
              onBackAttr: 'onclick="DDMC.back(\'profile\', \'返回个人中心\')"'
            }) +
            '<div class="px-16 pb-12 pt-4 flex items-center justify-between gap-9">' +
              '<div class="flex flex-col gap-4">' +
                '<div class="flex items-center gap-6">' +
                  '<span class="type-header-18 ' + (isMember ? 'text-primary' : 'text-inverse') + '">' + SCENE_CONFIG.greeting + '</span>' +
                  (isMember ? '<span class="px-6 py-2 rounded-full bg-brand text-inverse type-header-10">绿卡优先通道</span>' : '') +
                '</div>' +
                '<span class="type-standard-12 ' + (isMember ? 'text-secondary' : 'text-inverse') + '">' + (isMember ? '专属客服 7:00-23:00 极速响应' : '叮咚客服 7:00-22:00 竭诚为您服务') + '</span>' +
              '</div>' +
              '<span class="flex items-center justify-center rounded-full bg-card shrink-0" style="width:44px;height:44px;">' +
                DDMC.icon('Headphones', 24, 'icon-brand') +
              '</span>' +
            '</div>' +
            '<div class="mx-9 bg-card rounded-card p-12 grid grid-cols-4 gap-12" style="margin-bottom:var(--space-9);">' +
              SCENE_CONFIG.tools.map(t => (
                '<button type="button" onclick="handleServiceTool(\'' + t.label + '\')" class="flex flex-col items-center gap-4">' +
                  '<span class="flex items-center justify-center rounded-full bg-brand-subtle" style="width:36px;height:36px;">' +
                    DDMC.icon(t.icon, 16, 'icon-brand') +
                  '</span>' +
                  '<span class="type-standard-11 text-primary">' + t.label + '</span>' +
                '</button>'
              )).join('') +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockServiceCenterBody() {
      const ord = SCENE_CONFIG.recentOrder;
      const faqs = SCENE_CONFIG.faqs.filter(f => f.tab === state.activeFaqTab);
      return (
        '<div data-ddmc-block="ServiceCenterBody" class="px-9 pb-12 flex flex-col gap-9">' +
          '<div class="bg-card rounded-card p-12 flex flex-col gap-9">' +
            '<div class="flex items-center justify-between">' +
              '<span class="type-header-14 text-primary">进行中的服务单</span>' +
              '<span class="px-6 py-2 rounded-3 bg-brand-subtle type-header-10 text-brand">' + ord.ticketStatus + '</span>' +
            '</div>' +
            '<div class="flex items-center gap-9">' +
              '<img src="' + ord.image + '" alt="" class="rounded-8 object-cover shrink-0" style="width:56px;height:56px;" />' +
              '<div class="flex flex-col flex-1 min-w-0 gap-3">' +
                '<span class="type-header-14 text-primary truncate">' + ord.title + '</span>' +
                '<span class="type-standard-11 text-tertiary">' + ord.time + ' · 工单 #' + ord.ticketNo + '</span>' +
              '</div>' +
              '<button type="button" onclick="handleServiceTool(\'查看工单进度\')" class="ddmc-btn ddmc-btn--secondary ddmc-btn--medium shrink-0">查进度</button>' +
            '</div>' +
          '</div>' +
          '<div class="bg-card rounded-card p-12 flex flex-col gap-9">' +
            '<div class="flex items-center gap-12 border-b pb-8 overflow-x-auto">' +
              SCENE_CONFIG.faqTabs.map(tab => {
                const active = state.activeFaqTab === tab.key;
                return '<button type="button" onclick="handleServiceFaqTab(\'' + tab.key + '\')" class="shrink-0 ' + (active ? 'type-header-14 text-brand' : 'type-standard-14 text-secondary') + '">' + tab.label + '</button>';
              }).join('') +
            '</div>' +
            faqs.map(f => {
              const open = state.expandedFaqId === f.id;
              return (
                '<div class="flex flex-col gap-6 pb-8 border-b">' +
                  '<button type="button" onclick="handleToggleFaq(\'' + f.id + '\')" class="flex items-center justify-between gap-8 text-left w-full">' +
                    '<span class="type-header-14 text-primary flex-1">' + f.title + '</span>' +
                    DDMC.icon(open ? 'Up 2' : 'Down 2', 16, 'icon-tertiary') +
                  '</button>' +
                  (open ? '<p class="type-paragraph-12 text-secondary bg-page rounded-8 p-9">' + f.answer + '</p>' : '') +
                '</div>'
              );
            }).join('') +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockServiceCenterFooter() {
      const isMember = state.theme === 'member';
      return (
        '<div data-ddmc-block="ServiceCenterFooter" class="shrink-0 bg-card border-t px-12 py-8 flex items-center gap-9">' +
          '<button type="button" onclick="DDMC.toast(\'正在拨打叮咚官方客服热线 400-888-8888\')" class="ddmc-btn ddmc-btn--neutral ddmc-btn--xlarge shrink-0" style="padding-inline:12px;">客服热线</button>' +
          '<button type="button" onclick="DDMC.openSheet(\'chat-sheet\')" class="ddmc-btn ddmc-btn--primary ddmc-btn--xlarge flex-1" style="padding-inline:12px;">' +
            (isMember ? '专属在线客服 7:00-23:00' : '在线客服' + (state.unreadCount > 0 ? '（' + state.unreadCount + '条未读）' : '')) +
          '</button>' +
        '</div>'
      );
    }

    function renderSheets() {
      document.getElementById('app-sheets').innerHTML =
        '<div id="chat-sheet" class="ddmc-sheet-backdrop" data-open="false" onclick="if(event.target===this)DDMC.closeSheet()">' +
          '<div class="ddmc-sheet-panel" data-height="max85">' +
            '<div class="ddmc-sheet-header border-b"><span class="type-header-16 text-primary">' + (state.theme === 'member' ? '绿卡专属在线客服' : '在线客服 · 丁小咚') + '</span><button type="button" class="ddmc-sheet-close" onclick="DDMC.closeSheet()" aria-label="关闭">' + DDMC.icon('Sheet Close', 24) + '</button></div>' +
            '<div class="ddmc-sheet-body p-12 flex flex-col gap-9 bg-page">' +
              state.messages.map(m => (
                '<div class="flex ' + (m.role === 'user' ? 'justify-end' : 'justify-start') + '">' +
                  '<div class="rounded-card px-12 py-9 type-paragraph-14 ' + (m.role === 'user' ? 'bg-brand text-inverse' : 'bg-card text-primary') + '" style="max-width:82%;">' + m.text + '</div>' +
                '</div>'
              )).join('') +
              '<div class="flex flex-wrap gap-6 pt-6">' +
                '<button type="button" onclick="handleQuickAsk(\'帮我催一下骑手\')" class="px-9 py-4 rounded-full bg-card border border-default type-standard-12 text-primary">帮我催一下骑手</button>' +
                '<button type="button" onclick="handleQuickAsk(\'申请生鲜极速退款\')" class="px-9 py-4 rounded-full bg-card border border-default type-standard-12 text-primary">申请生鲜极速退款</button>' +
              '</div>' +
              '<button type="button" onclick="DDMC.closeSheet()" class="ddmc-btn ddmc-btn--solid ddmc-btn--xxlarge ddmc-btn--full mt-6">结束本次咨询</button>' +
            '</div>' +
            DDMC.homeIndicator('bg-card') +
          '</div>' +
        '</div>';
    }

    function renderView(openSheetId) {
      document.getElementById('app-root').innerHTML =
        '<div class="ddmc-page-scroll bg-page">' +
          renderBlockServiceCenterHeader() +
          renderBlockServiceCenterBody() +
        '</div>' +
        renderBlockServiceCenterFooter() +
        DDMC.homeIndicator('bg-card');

      renderSheets();
      if (openSheetId) setTimeout(() => DDMC.openSheet(openSheetId), 30);
    }

    DDMC.setupPrototype({
      states: {
        regular:   { label: '普通用户客服态' },
        member:    { label: '绿卡专属客服态' },
        faqOrder:  { label: '订单常见问题态' },
        chatSheet: { label: '在线客服对话态' }
      },
      onRender(stateName) {
        resetByStateName(stateName);
        renderView(stateName === 'chatSheet' ? 'chat-sheet' : '');
      }
    });
