    // =========================================================================
    // 场景母版：vip-club（绿卡会员主页 · 省钱计算器/每日免费领菜/绿卡专享券）
    // 对应 Figma：绿卡主页 (25699:43007)
    // 三段式结构：1. 数据配置区 → 2. 状态机与交互区 → 3. 独立楼层渲染区
    // =========================================================================

    // 【第 1 段：场景数据与文案配置区】
    const SCENE_CONFIG = {
      yearlyEstimateSave: '826',
      benefits: [
        { label: '免费领菜', badge: '每日1份' },
        { label: '绿卡专享价', badge: '8.8折起' },
        { label: '优惠券礼包', badge: '每周领' },
        { label: '周五绿卡日', badge: '折上折' }
      ],
      freeVegList: [
        { id: 'v1', title: '崇明新鲜蒜苗 150g', originPrice: '2.9', image: DDMC.media('garlic-sprout', { glyph: '🥬', tone: 'green' }) },
        { id: 'v2', title: '嫩叶有机菠菜 300g/份', originPrice: '3.5', image: DDMC.media('spinach', { glyph: '🥬', tone: 'green' }) },
        { id: 'v3', title: '霜打甜大白菜 500g', originPrice: '4.2', image: DDMC.media('cabbage', { glyph: '🥦', tone: 'green' }) }
      ],
      vipCoupons: [
        { id: 'vc1', amount: '12', threshold: 59, title: '绿卡生鲜满减神券', desc: '每周限领1张 · 全场通用' },
        { id: 'vc2', amount: '8', threshold: 39, title: '绿卡烘焙乳品券', desc: '保萝工坊/低温奶可用' }
      ],
      savingBreakdown: [
        { item: '每日免费领菜（按每周3次）', val: '¥360' },
        { item: '绿卡专享会员价差额', val: '¥286' },
        { item: '每周专享满减券礼包', val: '¥180' }
      ]
    };

    // 【第 2 段：状态机与交互事件区】
    let state = {
      claimedVegId: '',
      claimedCoupons: {}
    };

    function resetByStateName(stateName) {
      DDMC.closeSheet();
      if (stateName === 'default') {
        state = { claimedVegId: '', claimedCoupons: {} };
      } else if (stateName === 'calculatorSheet') {
        state = { claimedVegId: '', claimedCoupons: {} };
      } else if (stateName === 'freeVegClaimed') {
        state = { claimedVegId: 'v1', claimedCoupons: {} };
      } else if (stateName === 'vipCouponClaimed') {
        state = { claimedVegId: 'v1', claimedCoupons: { vc1: true, vc2: true } };
      }
    }

    window.handleClaimFreeVeg = function (id) {
      state.claimedVegId = id;
      renderView();
      DDMC.toast('免费菜已加入今日购物车（0元随单配送）');
    };

    window.handleClaimVipCoupon = function (id) {
      state.claimedCoupons[id] = true;
      renderView();
      DDMC.toast('绿卡专享券已入账');
    };

    // 【第 3 段：独立楼层与半屏浮层渲染函数区】
    function renderBlockVipHero() {
      return (
        '<div data-ddmc-block="VipHeroCard" class="px-9">' +
          '<div class="rounded-card p-16 flex flex-col gap-12" style="background:var(--gradient-member-gold);">' +
            '<div class="flex items-center justify-between">' +
              '<div class="flex flex-col gap-4">' +
                '<span class="type-header-20 text-member-text">叮咚绿卡 · 吃好更省钱</span>' +
                '<span class="type-standard-12 text-secondary">预计全年为您节省 ¥' + SCENE_CONFIG.yearlyEstimateSave + '</span>' +
              '</div>' +
              '<button type="button" onclick="DDMC.openSheet(\'calc-sheet\')" class="rounded-full bg-card px-9 py-4 type-header-11 text-member-text shrink-0">省钱计算器 &gt;</button>' +
            '</div>' +
            '<div class="grid grid-cols-4 gap-6 text-center">' +
              SCENE_CONFIG.benefits.map(b => (
                '<div class="rounded-8 bg-card p-6 flex flex-col items-center gap-2">' +
                  '<span class="type-header-11 text-primary">' + b.label + '</span>' +
                  '<span class="type-standard-10 text-member-text">' + b.badge + '</span>' +
                '</div>'
              )).join('') +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockFreeVeg() {
      return (
        '<div data-ddmc-block="VipFreeVegGrid" class="px-9">' +
          '<div class="bg-card rounded-card p-12 flex flex-col gap-9">' +
            '<div class="flex items-center justify-between">' +
              '<span class="type-header-16 text-primary">今日免费领菜（任选 1 份）</span>' +
              '<span class="type-standard-11 text-member-text">' + (state.claimedVegId ? '今日已领取' : '0元随单带走') + '</span>' +
            '</div>' +
            '<div class="grid grid-cols-3 gap-8">' +
              SCENE_CONFIG.freeVegList.map(v => {
                const claimed = state.claimedVegId === v.id;
                return (
                  '<div class="flex flex-col gap-4">' +
                    '<div class="rounded-8 overflow-hidden w-full" style="aspect-ratio:1/1;"><img src="' + v.image + '" alt="" class="w-full h-full object-cover" /></div>' +
                    '<span class="type-header-12 text-primary truncate">' + v.title + '</span>' +
                    '<div class="flex items-center justify-between">' +
                      DDMC.price('0', { size: 'compact', tone: 'member', originalPrice: v.originPrice }) +
                      '<button type="button" onclick="handleClaimFreeVeg(\'' + v.id + '\')" class="ddmc-btn ' + (claimed ? 'ddmc-btn--secondary' : 'ddmc-btn--primary') + ' ddmc-btn--small">' + (claimed ? '已领' : '领') + '</button>' +
                    '</div>' +
                  '</div>'
                );
              }).join('') +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockVipCoupons() {
      return (
        '<div data-ddmc-block="VipCouponList" class="px-9 pb-16">' +
          '<div class="bg-card rounded-card p-12 flex flex-col gap-9">' +
            '<span class="type-header-16 text-primary">绿卡每周专享神券</span>' +
            SCENE_CONFIG.vipCoupons.map(c => {
              const claimed = !!state.claimedCoupons[c.id];
              return (
                '<div class="flex items-center rounded-8 overflow-hidden" style="min-height:var(--coupon-card-content-min-height);background:var(--color-member-subtle);border:0.5px solid var(--color-border-brand);">' +
                  '<div class="flex flex-col items-center justify-center shrink-0" style="width:var(--coupon-card-amount-width);">' +
                    DDMC.price(c.amount, { size: 'detail', tone: 'member' }) +
                    '<span class="type-standard-10 text-member-text">满' + c.threshold + '可用</span>' +
                  '</div>' +
                  '<div class="flex flex-1 min-w-0 items-center justify-between px-12 py-9" style="border-left:0.5px dashed var(--coupon-card-divider);">' +
                    '<div class="flex flex-col gap-2 min-w-0"><span class="type-header-14 text-primary truncate">' + c.title + '</span><span class="type-standard-11 text-tertiary truncate">' + c.desc + '</span></div>' +
                    '<button type="button" onclick="handleClaimVipCoupon(\'' + c.id + '\')" class="rounded-full px-12 py-3 type-header-12 shrink-0 ' + (claimed ? 'bg-card text-brand' : 'text-inverse') + '" style="' + (claimed ? 'border:0.5px solid var(--color-brand-default);' : 'background:var(--gradient-brand);') + '">' + (claimed ? '已领取' : '领取') + '</button>' +
                  '</div>' +
                '</div>'
              );
            }).join('') +
          '</div>' +
        '</div>'
      );
    }

    function renderSheets() {
      document.getElementById('app-sheets').innerHTML =
        '<div id="calc-sheet" class="ddmc-sheet-backdrop" data-open="false" onclick="if(event.target===this)DDMC.closeSheet()">' +
          '<div class="ddmc-sheet-panel" data-height="auto">' +
            '<div class="ddmc-sheet-header border-b"><span class="type-header-16 text-primary">绿卡全年省钱计算器</span><button type="button" class="ddmc-sheet-close" onclick="DDMC.closeSheet()" aria-label="关闭">' + DDMC.icon('Sheet Close', 24) + '</button></div>' +
            '<div class="ddmc-sheet-body p-12 bg-card flex flex-col gap-9">' +
              SCENE_CONFIG.savingBreakdown.map(row => (
                '<div class="flex items-center justify-between py-6 border-b type-standard-14"><span class="text-secondary">' + row.item + '</span><span class="type-header-14 text-member-text">' + row.val + '</span></div>'
              )).join('') +
              '<div class="flex items-center justify-between pt-4"><span class="type-header-16 text-primary">预计全年合计可省</span>' + DDMC.price(SCENE_CONFIG.yearlyEstimateSave, { size: 'detail', tone: 'member' }) + '</div>' +
            '</div>' +
            DDMC.homeIndicator('bg-card') +
          '</div>' +
        '</div>';
    }

    function renderView(openSheetId) {
      document.getElementById('app-root').innerHTML =
        '<div class="shrink-0 bg-card border-b">' +
          DDMC.statusBar('dark') +
          DDMC.navBar({ appearance: 'standard', title: '叮咚绿卡会员中心', onBackAttr: 'onclick="DDMC.back(\'profile\', \'返回我的页\')"' }) +
        '</div>' +
        '<div class="ddmc-page-scroll bg-page flex flex-col gap-9 pt-9">' +
          renderBlockVipHero() +
          renderBlockFreeVeg() +
          renderBlockVipCoupons() +
        '</div>' +
        DDMC.homeIndicator('bg-page');
      renderSheets();
      if (openSheetId) setTimeout(() => DDMC.openSheet(openSheetId), 30);
    }

    DDMC.setupPrototype({
      states: {
        default:          { label: '绿卡尊享主页态' },
        calculatorSheet:  { label: '省钱计算器弹窗态' },
        freeVegClaimed:   { label: '今日免费菜已领态' },
        vipCouponClaimed: { label: '专享神券全部已领态' }
      },
      onRender(stateName) {
        resetByStateName(stateName);
        renderView(stateName === 'calculatorSheet' ? 'calc-sheet' : '');
      }
    });
