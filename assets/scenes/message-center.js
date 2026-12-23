    // =========================================================================
    // 场景母版：message-center（消息中心 · 未读红点 + 分类快捷入口 + 全部已读）
    // 对应 Figma：消息中心 (25699:25349) & ddmc-ds message-center
    // 三段式结构：1. 数据配置区 → 2. 状态机与交互区 → 3. 独立楼层渲染区
    // =========================================================================

    // 【第 1 段：场景数据与文案配置区】
    const SCENE_CONFIG = {
      title: '消息中心',
      noticeText: '开启系统通知，第一时间接收骑手送达与神券到期提醒',
      categories: [
        { key: 'all', label: '全部消息', icon: 'Bell', tone: 'brand' },
        { key: 'logistics', label: '交易物流', icon: 'Clock', tone: 'info' },
        { key: 'promo', label: '优惠活动', icon: 'Fire', tone: 'error' },
        { key: 'service', label: '客服消息', icon: 'Headphones', tone: 'warning' }
      ]
    };

    const INITIAL_MESSAGES = [
      { id: 'm1', category: 'logistics', title: '骑手消息 · 丁晓咚', preview: '您的订单已送达外卖架，冷链商品请尽快取回保鲜~', time: '15:32', unread: 2, detail: '订单 202612070981（含丹东红颜草莓、鲜活基围虾等 4 件商品）已由骑手丁晓咚送达指定放置点，请及时签收。' },
      { id: 'm2', category: 'logistics', title: '订单履约动态', preview: '前置仓已完成分拣打包，正在为您安排极速配送', time: '15:10', unread: 1, detail: '您的生鲜商品已通过品控复核，保温箱+冰袋已封箱，预计 15 分钟内送达。' },
      { id: 'm3', category: 'promo', title: '绿卡专享福利提醒', preview: '您有 2 张会员神券今晚 23:59 到期，最高可膨胀至 15 元！', time: '12:05', unread: 5, detail: '4元绿卡会员专享券、8元时令鲜果券今日即将失效，进入「我的优惠券」即可免费膨胀使用。' },
      { id: 'm4', category: 'promo', title: '叮咚农场', preview: '叮咚~今日免费水滴已发放，再浇水 2 次即可兑换鲜果一箱！', time: '昨天 08:30', unread: 3, detail: '您的草莓果树进度已达 92%，完成每日逛一逛任务即可立即收获包邮鲜果。' },
      { id: 'm5', category: 'service', title: '客服小助手', preview: '您的「包装破损极速退款」工单已处理完成，退款已原路退回', time: '12-05 19:20', unread: 0, detail: '工单号 #83838494 已结案，¥12.90 退款已原路退回至微信零钱，感谢您的反馈。' }
    ];

    // 【第 2 段：状态机与交互事件区】
    let state = {
      noticeVisible: true,
      activeCategory: 'all',
      messages: INITIAL_MESSAGES.map(m => ({ ...m })),
      selectedMessageId: 'm1'
    };

    function resetByStateName(stateName) {
      DDMC.closeSheet();
      state = {
        noticeVisible: stateName !== 'allRead',
        activeCategory: stateName === 'logisticsOnly' ? 'logistics' : 'all',
        messages: INITIAL_MESSAGES.map(m => ({ ...m, unread: stateName === 'allRead' ? 0 : m.unread })),
        selectedMessageId: 'm1'
      };
    }

    function getTotalUnread() {
      return state.messages.reduce((sum, m) => sum + m.unread, 0);
    }

    window.handleMarkAllRead = function () {
      state.messages.forEach(m => { m.unread = 0; });
      renderView();
      DDMC.toast('已全部标记为已读');
    };

    window.handleDismissNotice = function (enabled) {
      state.noticeVisible = false;
      renderView();
      if (enabled) DDMC.toast('已开启系统消息通知');
    };

    window.handleMsgCategory = function (key) {
      state.activeCategory = key;
      renderView();
    };

    window.handleOpenMessage = function (id) {
      const msg = state.messages.find(m => m.id === id);
      if (msg) {
        msg.unread = 0;
        state.selectedMessageId = id;
      }
      renderView('msg-detail-sheet');
    };

    // 【第 3 段：独立楼层与半屏浮层渲染函数区】
    function renderBlockMessageCenterHeader() {
      const totalUnread = getTotalUnread();
      return (
        '<div data-ddmc-block="MessageCenterHeader" class="shrink-0 bg-card flex flex-col border-b">' +
          DDMC.statusBar('dark') +
          DDMC.navBar({
            appearance: 'standard',
            title: SCENE_CONFIG.title + (totalUnread > 0 ? '(' + totalUnread + ')' : ''),
            onBackAttr: 'onclick="DDMC.back(\'home\', \'返回首页\')"',
            rightText: '全部已读',
            onRightTextAttr: 'onclick="handleMarkAllRead()"'
          }) +
          (state.noticeVisible
            ? '<div class="mx-9 px-12 py-8 rounded-8 bg-brand-subtle flex items-center justify-between gap-8" style="margin-bottom:var(--space-8);">' +
                '<span class="type-standard-11 text-primary flex-1">' + SCENE_CONFIG.noticeText + '</span>' +
                '<div class="flex items-center gap-6 shrink-0">' +
                  '<button type="button" onclick="handleDismissNotice(true)" class="ddmc-btn ddmc-btn--primary ddmc-btn--small">去开启</button>' +
                  '<button type="button" onclick="handleDismissNotice(false)" class="flex hit-area-min" aria-label="关闭通知提醒">' + DDMC.icon('Close', 12, 'icon-tertiary') + '</button>' +
                '</div>' +
              '</div>'
            : '') +
          '<div class="grid grid-cols-4 gap-6 px-9 pb-9 pt-4">' +
            SCENE_CONFIG.categories.map(cat => {
              const active = state.activeCategory === cat.key;
              const catUnread = cat.key === 'all'
                ? totalUnread
                : state.messages.filter(m => m.category === cat.key).reduce((s, m) => s + m.unread, 0);
              return (
                '<button type="button" onclick="handleMsgCategory(\'' + cat.key + '\')" class="relative flex flex-col items-center gap-4 py-6 rounded-8 ' + (active ? 'bg-brand-subtle' : 'bg-page') + '">' +
                  '<span class="relative flex items-center justify-center rounded-full bg-card" style="width:36px;height:36px;">' +
                    DDMC.icon(cat.icon, 16, active ? 'icon-brand' : 'icon-primary') +
                    (catUnread > 0 ? '<span class="ddmc-badge absolute" style="top:-4px;right:-6px;">' + (catUnread > 99 ? '99+' : catUnread) + '</span>' : '') +
                  '</span>' +
                  '<span class="' + (active ? 'type-header-11 text-brand' : 'type-standard-11 text-secondary') + '">' + cat.label + '</span>' +
                '</button>'
              );
            }).join('') +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockMessageList() {
      const items = state.activeCategory === 'all'
        ? state.messages
        : state.messages.filter(m => m.category === state.activeCategory);
      return (
        '<div data-ddmc-block="MessageList" class="p-9 flex flex-col gap-8">' +
          items.map(m => (
            '<button type="button" onclick="handleOpenMessage(\'' + m.id + '\')" class="bg-card rounded-card p-12 flex items-start gap-9 text-left w-full">' +
              '<span class="relative flex items-center justify-center rounded-full shrink-0 ' + (m.category === 'promo' ? 'bg-status-error-subtle' : (m.category === 'logistics' ? 'bg-status-info-subtle' : 'bg-brand-subtle')) + '" style="width:40px;height:40px;">' +
                DDMC.icon(m.category === 'promo' ? 'Fire' : (m.category === 'logistics' ? 'Clock' : 'Headphones'), 16, m.category === 'promo' ? 'text-price' : 'icon-brand') +
                (m.unread > 0 ? '<span class="ddmc-badge absolute" style="top:-2px;right:-4px;">' + (m.unread > 99 ? '99+' : m.unread) + '</span>' : '') +
              '</span>' +
              '<div class="flex flex-col flex-1 min-w-0 gap-4">' +
                '<div class="flex items-center justify-between gap-6">' +
                  '<span class="type-header-14 text-primary truncate">' + m.title + '</span>' +
                  '<span class="type-standard-10 text-tertiary shrink-0">' + m.time + '</span>' +
                '</div>' +
                '<span class="type-standard-12 text-secondary line-clamp-2">' + m.preview + '</span>' +
              '</div>' +
            '</button>'
          )).join('') +
        '</div>'
      );
    }

    function renderSheets() {
      const msg = state.messages.find(m => m.id === state.selectedMessageId) || state.messages[0];
      document.getElementById('app-sheets').innerHTML =
        '<div id="msg-detail-sheet" class="ddmc-sheet-backdrop" data-open="false" onclick="if(event.target===this)DDMC.closeSheet()">' +
          '<div class="ddmc-sheet-panel" data-height="auto">' +
            '<div class="ddmc-sheet-header border-b"><span class="type-header-16 text-primary">' + (msg ? msg.title : '消息详情') + '</span><button type="button" class="ddmc-sheet-close" onclick="DDMC.closeSheet()" aria-label="关闭">' + DDMC.icon('Sheet Close', 24) + '</button></div>' +
            '<div class="ddmc-sheet-body p-16 flex flex-col gap-12 bg-card">' +
              '<span class="type-standard-11 text-tertiary">发送时间：' + (msg ? msg.time : '') + '</span>' +
              '<p class="type-paragraph-14 text-primary">' + (msg ? msg.detail : '') + '</p>' +
              '<button type="button" onclick="DDMC.closeSheet()" class="ddmc-btn ddmc-btn--solid ddmc-btn--xxlarge ddmc-btn--full">知道了</button>' +
            '</div>' +
            DDMC.homeIndicator('bg-card') +
          '</div>' +
        '</div>';
    }

    function renderView(openSheetId) {
      document.getElementById('app-root').innerHTML =
        renderBlockMessageCenterHeader() +
        '<div data-scroll-key="' + state.activeCategory + '" class="ddmc-page-scroll bg-page">' +
          renderBlockMessageList() +
        '</div>' +
        DDMC.homeIndicator('bg-page');

      renderSheets();
      if (openSheetId) setTimeout(() => DDMC.openSheet(openSheetId), 30);
    }

    DDMC.setupPrototype({
      states: {
        default:       { label: '未读消息与通知提醒态' },
        allRead:       { label: '全部已读清空态' },
        logisticsOnly: { label: '交易物流筛选态' },
        detailSheet:   { label: '消息详情半屏态' }
      },
      onRender(stateName) {
        resetByStateName(stateName);
        renderView(stateName === 'detailSheet' ? 'msg-detail-sheet' : '');
      }
    });
