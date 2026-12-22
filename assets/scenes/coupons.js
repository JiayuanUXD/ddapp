    // =========================================================================
    // 场景母版：coupons（我的优惠券 · 独立券包页 + 神券膨胀 + 兑换码领券）
    // 对应 Figma：优惠券页 (25721:192567) & ddmc-ds coupons
    // 三段式结构：1. 数据配置区 → 2. 状态机与交互区 → 3. 独立楼层渲染区
    // =========================================================================

    // 【第 1 段：场景数据与文案配置区】
    const SCENE_CONFIG = {
      title: '我的优惠券',
      footerText: '去福利中心领更多好券',
      defaultRedeemCode: 'DD2026'
    };

    const INITIAL_COUPONS = [
      { id: 'cp-1', status: 'unused', faceType: 'amount', faceValue: '4', expandedValue: '12', threshold: '满55元使用', title: '4元绿卡会员专享券', memberBadge: true, expiry: '今日 23:59 到期', urgent: true, expandHint: '最高可膨胀至 12 元', scope: '全场生鲜可用（不含烟酒及特价商品），不可与其他满减券叠加', actionMode: 'expand', expanded: false },
      { id: 'cp-2', status: 'unused', faceType: 'amount', faceValue: '8', expandedValue: '15', threshold: '满69元使用', title: '8元时令鲜果专享券', memberBadge: true, expiry: '今日 23:59 到期', urgent: true, expandHint: '最高可膨胀至 15 元', scope: '限水果鲜花频道指定商品使用，支持凑单满减叠加', actionMode: 'expand', expanded: false },
      { id: 'cp-3', status: 'unused', faceType: 'amount', faceValue: '12', expandedValue: '12', threshold: '满55元使用', title: '12元已膨胀超级神券', memberBadge: true, expiry: '有效期至 2026-12-31 23:59', urgent: false, expandHint: '', scope: '全品类通用，结算页自动匹配最优抵扣方案', actionMode: 'use', expanded: true },
      { id: 'cp-4', status: 'unused', faceType: 'discount', faceValue: '8.8', expandedValue: '8.8', threshold: '满39元享折扣', title: '低温乳品烘焙 8.8 折券', memberBadge: false, expiry: '有效期至 2026-12-28 23:59', urgent: false, expandHint: '', scope: '限低温酸奶、鲜奶及保萝工坊烘焙商品使用，最高立减20元', actionMode: 'use', expanded: false },
      { id: 'cp-5', status: 'unused', faceType: 'amount', faceValue: '5', expandedValue: '5', threshold: '无门槛运费券', title: '5元极速达免运费券', memberBadge: false, expiry: '3天后到期', urgent: false, expandHint: '', scope: '单笔订单实付满29元可抵扣基础配送费', actionMode: 'use', expanded: false },
      { id: 'cp-6', status: 'history', faceType: 'amount', faceValue: '10', expandedValue: '10', threshold: '满59元使用', title: '10元周末狂欢神券', memberBadge: true, expiry: '已于 2026-12-01 使用', urgent: false, expandHint: '', scope: '订单 202612018842 已核销', actionMode: 'used', expanded: false },
      { id: 'cp-7', status: 'history', faceType: 'amount', faceValue: '6', expandedValue: '6', threshold: '满49元使用', title: '6元水产海鲜尝鲜券', memberBadge: false, expiry: '已于 2026-11-28 过期', urgent: false, expandHint: '', scope: '超过有效期自动失效', actionMode: 'expired', expanded: false }
    ];

    // 【第 2 段：状态机与交互事件区】
    let state = {
      activeTab: 'unused',     // 'unused' | 'history'
      historySubTab: 'used',   // 'used' | 'expired'（对齐 ddmc-ds coupons-history）
      coupons: INITIAL_COUPONS.map(c => ({ ...c })),
      expandedRuleId: '',
      activeExpandId: 'cp-1',
      redeemInput: SCENE_CONFIG.defaultRedeemCode,
      redeemApplied: false
    };

    function resetByStateName(stateName) {
      DDMC.closeSheet();
      state = {
        activeTab: stateName === 'history' ? 'history' : 'unused',
        historySubTab: 'used',
        coupons: INITIAL_COUPONS.map(c => ({ ...c })),
        expandedRuleId: stateName === 'unused' ? 'cp-1' : '',
        activeExpandId: 'cp-1',
        redeemInput: SCENE_CONFIG.defaultRedeemCode,
        redeemApplied: false
      };
    }

    window.handleHistorySubTab = function (sub) {
      state.historySubTab = sub;
      renderView();
    };

    function getUnusedCount() {
      return state.coupons.filter(c => c.status === 'unused').length;
    }

    window.handleCouponTab = function (tab) {
      state.activeTab = tab;
      renderView();
    };

    window.handleToggleRule = function (id) {
      state.expandedRuleId = state.expandedRuleId === id ? '' : id;
      renderView();
    };

    window.handleOpenExpand = function (id) {
      state.activeExpandId = id;
      renderView('expand-sheet');
    };

    window.handleConfirmExpand = function () {
      const target = state.coupons.find(c => c.id === state.activeExpandId);
      if (target && target.actionMode === 'expand') {
        target.faceValue = target.expandedValue;
        target.title = target.expandedValue + '元已膨胀专享券';
        target.actionMode = 'use';
        target.expanded = true;
        target.expandHint = '';
      }
      DDMC.closeSheet();
      renderView();
      DDMC.toast('恭喜！优惠券已膨胀至 ¥' + (target ? target.faceValue : '12'));
    };

    window.handleRedeemCodeChange = function (val) {
      state.redeemInput = val;
    };

    window.handleConfirmRedeem = function () {
      const code = (state.redeemInput || '').trim();
      if (!code) {
        DDMC.toast('请输入兑换码');
        return;
      }
      if (!state.redeemApplied) {
        state.coupons.unshift({
          id: 'cp-redeem-' + Date.now(),
          status: 'unused',
          faceType: 'amount',
          faceValue: '15',
          expandedValue: '15',
          threshold: '满79元使用',
          title: '15元兑换码专属神券（' + code + '）',
          memberBadge: true,
          expiry: '7天内有效',
          urgent: false,
          expandHint: '',
          scope: '通过兑换码领取，全场自营生鲜通用',
          actionMode: 'use',
          expanded: false
        });
        state.redeemApplied = true;
        state.activeTab = 'unused';
      }
      DDMC.closeSheet();
      renderView();
      DDMC.toast('兑换成功！15元神券已放入券包');
    };

    window.handleUseCoupon = function (id) {
      const target = state.coupons.find(c => c.id === id);
      if (!target) return;
      target.status = 'history';
      target.actionMode = 'used';
      target.expiry = '刚刚已去结算使用';
      renderView();
      DDMC.go('cart', '已选中「' + target.title + '」并带入购物车结算');
    };

    // 【第 3 段：独立楼层与半屏浮层渲染函数区】
    function renderBlockCouponCenterHeader() {
      const unusedCount = getUnusedCount();
      return (
        '<div data-ddmc-block="CouponCenterHeader" class="shrink-0 bg-card flex flex-col border-b">' +
          DDMC.statusBar('dark') +
          DDMC.navBar({
            appearance: 'standard',
            title: SCENE_CONFIG.title,
            onBackAttr: 'onclick="DDMC.back(\'profile\', \'返回个人中心\')"',
            rightText: '兑换',
            onRightTextAttr: 'onclick="DDMC.openSheet(\'redeem-sheet\')"'
          }) +
          '<div class="flex items-center justify-between px-12 pb-8 pt-4">' +
            '<div class="flex items-center gap-18">' +
              '<button type="button" onclick="handleCouponTab(\'unused\')" class="relative pb-6 ' + (state.activeTab === 'unused' ? 'type-header-14 text-brand' : 'type-standard-14 text-secondary') + '">' +
                '未使用(' + unusedCount + ')' +
                (state.activeTab === 'unused' ? '<span class="absolute bottom-0 left-0 right-0 rounded-full bg-brand" style="height:2px;"></span>' : '') +
              '</button>' +
              '<button type="button" onclick="handleCouponTab(\'history\')" class="relative pb-6 ' + (state.activeTab === 'history' ? 'type-header-14 text-brand' : 'type-standard-14 text-secondary') + '">' +
                '历史优惠券' +
                (state.activeTab === 'history' ? '<span class="absolute bottom-0 left-0 right-0 rounded-full bg-brand" style="height:2px;"></span>' : '') +
              '</button>' +
            '</div>' +
            '<button type="button" onclick="DDMC.openSheet(\'help-sheet\')" class="type-standard-11 text-tertiary">使用说明</button>' +
          '</div>' +
        '</div>'
      );
    }

    function renderCouponCard(c) {
      const isHistory = c.status === 'history';
      const isRuleOpen = state.expandedRuleId === c.id;
      const cardBg = isHistory ? 'var(--color-bg-card)' : (c.memberBadge ? 'var(--color-member-subtle)' : 'var(--coupon-card-regular-bg)');
      const borderCol = isHistory ? 'var(--color-border-default)' : (c.memberBadge ? 'var(--color-border-brand)' : 'var(--coupon-card-regular-border)');
      const faceHtml = c.faceType === 'discount'
        ? '<span class="type-price-24 ' + (isHistory ? 'text-disabled' : 'text-price') + '">' + c.faceValue + '<span class="type-standard-12">折</span></span>'
        : '<span class="type-price-24 ' + (isHistory ? 'text-disabled' : 'text-price') + '"><span class="type-price-14">¥</span>' + c.faceValue + '</span>';

      let actionHtml = '';
      if (isHistory) {
        actionHtml = '<span class="px-8 py-3 rounded-full bg-page type-standard-11 text-disabled shrink-0">' + (c.actionMode === 'used' ? '已使用' : '已过期') + '</span>';
      } else if (c.actionMode === 'expand') {
        actionHtml = '<button type="button" onclick="handleOpenExpand(\'' + c.id + '\')" class="ddmc-btn ddmc-btn--danger ddmc-btn--coupon shrink-0">去膨胀</button>';
      } else {
        actionHtml = '<button type="button" onclick="handleUseCoupon(\'' + c.id + '\')" class="ddmc-btn ddmc-btn--primary ddmc-btn--coupon shrink-0">去使用</button>';
      }

      return (
        '<div data-theme="light" class="rounded-card overflow-hidden flex flex-col" style="background:' + cardBg + ';border:0.5px solid ' + borderCol + ';">' +
          '<div class="flex items-stretch">' +
            '<div class="flex flex-col items-center justify-center px-9 py-12 shrink-0" style="width:var(--coupon-card-amount-width);">' +
              faceHtml +
              '<span class="type-standard-10 ' + (isHistory ? 'text-disabled' : 'text-secondary') + ' mt-3">' + c.threshold + '</span>' +
            '</div>' +
            '<div class="flex flex-1 min-w-0 items-center justify-between gap-8 px-12 py-12" style="border-left:0.5px dashed var(--coupon-card-divider);">' +
              '<div class="flex flex-col gap-4 min-w-0">' +
                '<div class="flex items-center gap-4">' +
                  (c.memberBadge ? '<span class="px-4 py-2 rounded-3 type-header-10 text-member-text bg-brand-subtle shrink-0">绿卡</span>' : '') +
                  (c.expanded ? '<span class="px-4 py-2 rounded-3 type-header-10 text-price bg-status-error-subtle shrink-0">已膨胀</span>' : '') +
                  '<span class="type-header-14 ' + (isHistory ? 'text-tertiary' : 'text-primary') + ' truncate">' + c.title + '</span>' +
                '</div>' +
                '<span class="type-standard-11 ' + (c.urgent && !isHistory ? 'text-price' : 'text-tertiary') + '">' + c.expiry + '</span>' +
                (c.expandHint && !isHistory ? '<span class="type-standard-10 text-price">' + c.expandHint + '</span>' : '') +
                '<button type="button" onclick="handleToggleRule(\'' + c.id + '\')" class="flex items-center gap-2 type-standard-10 text-tertiary self-start">' +
                  '<span>使用规则</span>' + DDMC.icon(isRuleOpen ? 'Up 2' : 'Down 2', 12, 'icon-tertiary') +
                '</button>' +
              '</div>' +
              actionHtml +
            '</div>' +
          '</div>' +
          (isRuleOpen
            ? '<div class="px-12 py-8 bg-card border-t type-paragraph-12 text-secondary">' + c.scope + '</div>'
            : '') +
        '</div>'
      );
    }

    function renderBlockCouponCenterList() {
      const items = state.coupons.filter(c => {
        if (c.status !== state.activeTab) return false;
        if (state.activeTab === 'history') return c.actionMode === state.historySubTab;
        return true;
      });
      const historyBar = state.activeTab === 'history'
        ? '<div class="flex items-center gap-8 pb-4">' +
            '<button type="button" onclick="handleHistorySubTab(\'used\')" class="rounded-full px-12 py-4 ' + (state.historySubTab === 'used' ? 'bg-brand text-inverse type-header-12' : 'bg-card text-secondary type-standard-12') + '">已使用</button>' +
            '<button type="button" onclick="handleHistorySubTab(\'expired\')" class="rounded-full px-12 py-4 ' + (state.historySubTab === 'expired' ? 'bg-brand text-inverse type-header-12' : 'bg-card text-secondary type-standard-12') + '">已失效</button>' +
          '</div>'
        : '';
      if (items.length === 0) {
        return (
          '<div data-ddmc-block="CouponCenterList" class="p-16">' +
            historyBar +
            '<div class="bg-card rounded-card p-24 flex flex-col items-center gap-8 text-center">' +
              '<span class="type-header-16 text-primary">暂无对应优惠券</span>' +
              '<span class="type-standard-12 text-tertiary">点击右上角「兑换」或前往福利中心领取</span>' +
              '<button type="button" onclick="DDMC.openSheet(\'redeem-sheet\')" class="ddmc-btn ddmc-btn--primary ddmc-btn--large">输入兑换码领券</button>' +
            '</div>' +
          '</div>'
        );
      }
      return (
        '<div data-ddmc-block="CouponCenterList" class="p-9 flex flex-col gap-9">' +
          historyBar +
          items.map(renderCouponCard).join('') +
        '</div>'
      );
    }

    function renderBlockCouponCenterFooter() {
      return (
        '<div data-ddmc-block="CouponCenterFooter" class="shrink-0 bg-card border-t px-12 py-8 flex items-center gap-9">' +
          '<button type="button" onclick="DDMC.openSheet(\'redeem-sheet\')" class="ddmc-btn ddmc-btn--secondary ddmc-btn--xlarge flex-1">兑换码领券</button>' +
          '<button type="button" onclick="DDMC.toast(\'正在前往福利中心\')" class="ddmc-btn ddmc-btn--primary ddmc-btn--xlarge flex-1">' + SCENE_CONFIG.footerText + '</button>' +
        '</div>'
      );
    }

    function renderSheets() {
      const target = state.coupons.find(c => c.id === state.activeExpandId) || state.coupons[0];
      document.getElementById('app-sheets').innerHTML =
        '<div id="expand-sheet" class="ddmc-sheet-backdrop" data-open="false" onclick="if(event.target===this)DDMC.closeSheet()">' +
          '<div class="ddmc-sheet-panel" data-height="auto">' +
            '<div class="ddmc-sheet-header border-b"><span class="type-header-16 text-primary">绿卡神券免费膨胀</span><button type="button" class="ddmc-sheet-close" onclick="DDMC.closeSheet()" aria-label="关闭">' + DDMC.icon('Sheet Close', 24) + '</button></div>' +
            '<div class="ddmc-sheet-body p-16 flex flex-col gap-12 bg-card">' +
              '<div class="rounded-card p-16 bg-status-error-subtle flex flex-col items-center gap-6 text-center">' +
                '<span class="type-standard-12 text-secondary">当前面额 ¥' + (target ? target.faceValue : '4') + ' → 膨胀后可得</span>' +
                '<span class="type-price-36 text-price">¥' + (target ? target.expandedValue : '12') + '</span>' +
                '<span class="type-standard-11 text-tertiary">' + (target ? target.threshold : '满55元使用') + ' · 膨胀后立即可用</span>' +
              '</div>' +
              '<button type="button" onclick="handleConfirmExpand()" class="ddmc-btn ddmc-btn--solid ddmc-btn--xxlarge ddmc-btn--full">立即免费膨胀</button>' +
            '</div>' +
            DDMC.homeIndicator('bg-card') +
          '</div>' +
        '</div>' +
        '<div id="redeem-sheet" class="ddmc-sheet-backdrop" data-open="false" onclick="if(event.target===this)DDMC.closeSheet()">' +
          '<div class="ddmc-sheet-panel" data-height="auto">' +
            '<div class="ddmc-sheet-header border-b"><span class="type-header-16 text-primary">兑换优惠券</span><button type="button" class="ddmc-sheet-close" onclick="DDMC.closeSheet()" aria-label="关闭">' + DDMC.icon('Sheet Close', 24) + '</button></div>' +
            '<div class="ddmc-sheet-body p-16 flex flex-col gap-12 bg-card">' +
              '<div class="rounded-8 bg-page px-12 py-9 border border-default">' +
                '<input type="text" value="' + state.redeemInput + '" oninput="handleRedeemCodeChange(this.value)" placeholder="请输入口令或兑换码（如 DD2026）" class="w-full bg-transparent type-standard-14 text-primary" />' +
              '</div>' +
              '<span class="type-standard-11 text-tertiary">提示：输入 DD2026 可立即兑换 15 元全场满减神券</span>' +
              '<button type="button" onclick="handleConfirmRedeem()" class="ddmc-btn ddmc-btn--solid ddmc-btn--xxlarge ddmc-btn--full">确认兑换</button>' +
            '</div>' +
            DDMC.homeIndicator('bg-card') +
          '</div>' +
        '</div>' +
        '<div id="help-sheet" class="ddmc-sheet-backdrop" data-open="false" onclick="if(event.target===this)DDMC.closeSheet()">' +
          '<div class="ddmc-sheet-panel" data-height="auto">' +
            '<div class="ddmc-sheet-header border-b"><span class="type-header-16 text-primary">优惠券使用说明</span><button type="button" class="ddmc-sheet-close" onclick="DDMC.closeSheet()" aria-label="关闭">' + DDMC.icon('Sheet Close', 24) + '</button></div>' +
            '<div class="ddmc-sheet-body p-16 flex flex-col gap-9 bg-card type-paragraph-12 text-secondary">' +
              '<p>1. 每笔订单默认自动匹配最优满减券与运费券组合，可在确认订单页手动切换。</p>' +
              '<p>2. 标记「可膨胀」的绿卡专享券每日享 1 次免费膨胀机会，膨胀后有效期不变。</p>' +
              '<p>3. 订单取消或全额退款后，仍在有效期内的优惠券将在 5 分钟内退回券包。</p>' +
              '<button type="button" onclick="DDMC.closeSheet()" class="ddmc-btn ddmc-btn--solid ddmc-btn--xxlarge ddmc-btn--full mt-6">我知道了</button>' +
            '</div>' +
            DDMC.homeIndicator('bg-card') +
          '</div>' +
        '</div>';
    }

    function renderView(openSheetId) {
      document.getElementById('app-root').innerHTML =
        renderBlockCouponCenterHeader() +
        '<div data-scroll-key="' + state.activeTab + '-' + state.historySubTab + '" class="ddmc-page-scroll bg-page">' +
          renderBlockCouponCenterList() +
        '</div>' +
        renderBlockCouponCenterFooter() +
        DDMC.homeIndicator('bg-card');

      renderSheets();
      if (openSheetId) setTimeout(() => DDMC.openSheet(openSheetId), 30);
    }

    DDMC.setupPrototype({
      states: {
        unused:      { label: '未使用券包态' },
        expandSheet: { label: '神券膨胀半屏态' },
        redeemSheet: { label: '兑换码领券态' },
        history:     { label: '历史优惠券态' }
      },
      onRender(stateName) {
        resetByStateName(stateName);
        const sheet = stateName === 'expandSheet' ? 'expand-sheet' : (stateName === 'redeemSheet' ? 'redeem-sheet' : '');
        renderView(sheet);
      }
    });
