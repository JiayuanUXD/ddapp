    // =========================================================================
    // 场景母版：product-detail（商品详情页 PDP · 含优惠面板/搭配购/加购成功弹窗）
    // 对应 Figma：商品详情主页 (25708:142879) / 优惠面板 (25708:144098) / 搭配购买 (25708:151509) / 加购成功弹窗 (25708:150943)
    // 三段式结构：1. 数据配置区 → 2. 状态机与交互区 → 3. 独立楼层渲染区
    // =========================================================================

    // 【第 1 段：场景数据与文案配置区】
    const SCENE_CONFIG = {
      titleTag: '疯抢',
      title: '丹东红颜奶油草莓 约300g/盒',
      subtitle: '大棚现摘冷链直达｜奶香浓郁｜果肉紧实多汁',
      sincereText: '真诚提醒：春季头茬熟果娇嫩，建议收货后 24 小时内食用风味最佳',
      specs: [
        { id: 'sp1', label: '精选大果 300g/盒', price: '20.9', originalPrice: '26.8', memberPrice: '18.8', image: DDMC.media('strawberry', { glyph: '🍓', tone: 'rose' }) },
        { id: 'sp2', label: '家庭分享装 600g/盒', cartTitle: '丹东红颜奶油草莓 约600g/盒', price: '38.8', originalPrice: '49.9', memberPrice: '35.5', image: DDMC.media('strawberry', { glyph: '🍓', tone: 'rose' }) }
      ],
      baseInfo: [
        { val: '辽宁丹东东港', label: '原料产地' },
        { val: '奶香浓郁', label: '推荐理由' },
        { val: '冷藏更甜', label: '食用建议' }
      ],
      traceSteps: ['产地采收', '供应商发货', '大仓检测', '前置仓收货', '品控上架'],
      coupons: [
        { id: 'c1', amount: '5', threshold: 29, title: '时令鲜果专享券', desc: '满29元可用 · 今日到期' },
        { id: 'c2', amount: '10', threshold: 59, title: '绿卡生鲜补贴券', desc: '满59元可用 · 全场通用' }
      ],
      bundleItem: { id: 'b1', title: '云南高山蓝莓 125g/盒', price: '14.8', bundlePrice: '12.9', image: DDMC.media('blueberry', { glyph: '🫐', tone: 'purple' }) },
      review: { user: '豆芽儿', tag: '回头客', text: '太新鲜了！嫩到根部都不用削皮，配口蘑炒牛柳非常清甜，希望一直有货。', rate: '99.2%' }
    };

    // 【第 2 段：状态机与交互事件区】
    let state = {
      specId: 'sp1',
      favorited: false,
      cartCount: 2,
      claimedIds: {},
      bundleMode: false,
      bundleChecked: true,
      outOfStock: false
    };

    function resetByStateName(stateName) {
      DDMC.closeSheet();
      if (stateName === 'default') {
        state = { specId: 'sp1', favorited: false, cartCount: 2, claimedIds: {}, bundleMode: false, bundleChecked: true, outOfStock: false };
      } else if (stateName === 'couponSheet') {
        state = { specId: 'sp1', favorited: true, cartCount: 2, claimedIds: { c1: true }, bundleMode: false, bundleChecked: true, outOfStock: false };
      } else if (stateName === 'bundleBuy') {
        state = { specId: 'sp1', favorited: false, cartCount: 2, claimedIds: {}, bundleMode: true, bundleChecked: true, outOfStock: false };
      } else if (stateName === 'addSuccessSheet') {
        state = { specId: 'sp1', favorited: false, cartCount: 3, claimedIds: {}, bundleMode: false, bundleChecked: true, outOfStock: false };
      } else if (stateName === 'outOfStock') {
        state = { specId: 'sp1', favorited: false, cartCount: 2, claimedIds: {}, bundleMode: false, bundleChecked: false, outOfStock: true };
      }
    }

    /** 从其他页面点进来的商品：换成它的名称、图片和价格；产地、评价这类只属于示例商品的内容换成通用说明 */
    function getProduct() {
      const tapped = DDMC.store.product;
      if (!tapped || tapped.title === SCENE_CONFIG.title) return SCENE_CONFIG;
      return {
        ...SCENE_CONFIG,
        titleTag: tapped.titleTag || '自营',
        title: tapped.title,
        subtitle: tapped.benefit || '前置仓现货，冷链直达',
        sincereText: '签收后 24 小时内如有品质问题，拍照即可申请极速退款',
        specs: [{ id: 'sp1', label: '标准装', price: tapped.price, originalPrice: tapped.originalPrice, image: tapped.image }],
        baseInfo: [
          { val: '29 分钟', label: '最快送达' },
          { val: '全程冷链', label: '配送方式' },
          { val: '不满意可退', label: '售后保障' }
        ],
        review: { ...SCENE_CONFIG.review, text: '到手很新鲜，包装也干净，已经回购好几次了。' }
      };
    }

    function getCurrentSpec() {
      const specs = getProduct().specs;
      return specs.find(s => s.id === state.specId) || specs[0];
    }

    /** 角标与弹窗里的购物车件数；多页原型里是所有页面共用的件数 */
    const cartCount = () => DDMC.cart.count(state.cartCount);

    function addBundleItem() {
      const item = SCENE_CONFIG.bundleItem;
      state.cartCount += 1;
      DDMC.cart.add({ ...item, price: item.bundlePrice, originalPrice: item.price });
    }

    window.handleSelectSpec = function (specId) {
      state.specId = specId;
      renderView();
    };

    window.handleToggleFavorite = function () {
      state.favorited = !state.favorited;
      renderView();
      DDMC.toast(state.favorited ? '已收藏商品' : '已取消收藏');
    };

    window.handleToggleBundleMode = function (isBundle) {
      state.bundleMode = isBundle;
      renderView();
    };

    window.handleToggleBundleItem = function () {
      state.bundleChecked = !state.bundleChecked;
      renderView();
    };

    window.handleClaimPdpCoupon = function (cid) {
      state.claimedIds[cid] = true;
      renderView('coupon-sheet');
      DDMC.toast('优惠券已入账，结算自动抵扣');
    };

    window.handlePdpAddToCart = function () {
      if (state.outOfStock) {
        DDMC.toast('已开启到货提醒');
        return;
      }
      const spec = getCurrentSpec();
      state.cartCount += 1;
      DDMC.cart.add({ ...spec, title: spec.cartTitle || getProduct().title });
      if (state.bundleMode && state.bundleChecked) addBundleItem();
      renderView('add-success-sheet');
    };

    window.handleAddBundleItem = function () {
      addBundleItem();
      DDMC.closeSheet();
      renderView();
      DDMC.toast('已顺手加购' + SCENE_CONFIG.bundleItem.title);
    };

    // 【第 3 段：独立楼层与半屏浮层渲染函数区】
    function renderBlockGallery(spec) {
      return (
        '<div data-ddmc-block="ProductGallery" class="relative w-full" style="aspect-ratio:1/1;background:var(--cart-item-group-image-overlay);">' +
          '<img src="' + spec.image + '" alt="" class="w-full h-full object-cover" />' +
          '<div class="pointer-events-none absolute inset-x-0 top-0" style="height:104px;background:var(--secondary-template-header-scrim);"></div>' +
          '<div class="absolute inset-x-0 top-0 z-sticky">' +
            DDMC.statusBar('light') +
            DDMC.navBar({ appearance: 'immersive', onBackAttr: 'onclick="DDMC.back(\'home\', \'返回上一页\')"', showShare: true, onShareAttr: 'onclick="DDMC.toast(\'已复制商品链接\')"' }) +
          '</div>' +
          '<div class="absolute bottom-0 inset-x-0 px-12 pb-9 flex items-center justify-between">' +
            '<div class="flex items-center gap-4 rounded-full px-8 py-2" style="background:var(--color-overlay-mask);">' +
              '<button type="button" onclick="handleToggleBundleMode(false)" class="type-header-10 ' + (!state.bundleMode ? 'text-inverse' : 'text-disabled') + '">单品主图</button>' +
              '<span class="type-standard-10 text-disabled">|</span>' +
              '<button type="button" onclick="handleToggleBundleMode(true)" class="type-header-10 ' + (state.bundleMode ? 'text-inverse' : 'text-disabled') + '">搭配购买</button>' +
            '</div>' +
            '<span class="rounded-full px-8 py-2 type-standard-10 text-inverse" style="background:var(--color-overlay-mask);">1 / 5</span>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockSummary(spec) {
      const product = getProduct();
      return (
        '<div data-ddmc-block="ProductSummary" class="px-9 flex flex-col">' +
          '<div class="rounded-t-card px-12 py-6 flex items-center justify-between" style="background:var(--gradient-brand);">' +
            '<span class="type-header-12 text-inverse">叮咚品控直采 · 29分钟鲜活送达</span>' +
            '<span class="type-standard-10 text-inverse">好评率 ' + product.review.rate + '</span>' +
          '</div>' +
          '<div class="bg-card rounded-card p-12 flex flex-col gap-9">' +
            '<div class="flex items-center gap-6 overflow-x-auto">' +
              product.specs.map(s => {
                const active = s.id === state.specId;
                return (
                  '<button type="button" onclick="handleSelectSpec(\'' + s.id + '\')" class="rounded-6 px-9 py-4 flex items-center gap-6 shrink-0 ' + (active ? 'bg-brand-subtle text-brand type-header-12' : 'bg-page text-secondary type-standard-12') + '" style="' + (active ? 'border:0.5px solid var(--color-border-brand);' : '') + '">' +
                    s.label +
                  '</button>'
                );
              }).join('') +
            '</div>' +
            '<div class="flex items-end justify-between">' +
              DDMC.price(spec.price, { size: 'detail', unit: '/份', originalPrice: spec.originalPrice, memberPrice: spec.memberPrice }) +
              (state.outOfStock ? '<span class="type-header-11 text-price">当前补货中</span>' : '<span class="type-standard-11 text-tertiary">月销 1.2万+</span>') +
            '</div>' +
            '<p class="type-header-16 text-primary">' +
              '<span class="inline-flex items-center px-4 py-2 rounded-3 type-header-10 text-inverse" style="background:var(--title-tag-color-frenzy);margin-right:4px;">' + product.titleTag + '</span>' +
              product.title +
            '</p>' +
            '<span class="type-standard-12 text-secondary">' + product.subtitle + '</span>' +
            '<div class="grid grid-cols-3 gap-6 rounded-8 bg-page p-9 text-center">' +
              product.baseInfo.map(b => '<div class="flex flex-col gap-2"><span class="type-header-12 text-primary">' + b.val + '</span><span class="type-standard-10 text-tertiary">' + b.label + '</span></div>').join('') +
            '</div>' +
            '<div class="rounded-8 bg-brand-subtle px-9 py-6 type-standard-11 text-member-text">' + product.sincereText + '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockBundleBuy(spec) {
      if (!state.bundleMode) return '';
      const b = SCENE_CONFIG.bundleItem;
      const comboTotal = (parseFloat(spec.price) + (state.bundleChecked ? parseFloat(b.bundlePrice) : 0)).toFixed(1);
      return (
        '<div data-ddmc-block="BundleBuyCard" class="px-9">' +
          '<div class="bg-card rounded-card p-12 flex flex-col gap-9" style="border:0.5px solid var(--color-border-brand);">' +
            '<div class="flex items-center justify-between">' +
              '<span class="type-header-14 text-brand">黄金搭配购 · 一起买立省 ¥1.6</span>' +
              '<span class="type-header-12 text-price">组合价 ¥' + comboTotal + '</span>' +
            '</div>' +
            '<div class="flex items-center justify-between gap-8">' +
              '<button type="button" onclick="handleToggleBundleItem()" class="flex items-center gap-8 min-w-0 flex-1 text-left">' +
                DDMC.icon(state.bundleChecked ? 'circle-Check' : 'Check 1', 24, state.bundleChecked ? 'icon-brand' : 'icon-tertiary') +
                '<img src="' + b.image + '" alt="" class="rounded-6 shrink-0" style="width:48px;height:48px;object-fit:cover;" />' +
                '<div class="flex flex-col gap-2 min-w-0 flex-1">' +
                  '<span class="type-header-12 text-primary truncate">' + b.title + '</span>' +
                  DDMC.price(b.bundlePrice, { size: 'compact', originalPrice: b.price }) +
                '</div>' +
              '</button>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockQualityTrace() {
      return (
        '<div data-ddmc-block="QualityTraceability" class="px-9">' +
          '<div class="bg-card rounded-card p-12 flex flex-col gap-8">' +
            '<div class="flex items-center justify-between">' +
              '<span class="type-header-14 text-primary">叮咚品控 · 安心溯源</span>' +
              '<span class="type-standard-11 text-brand">农残快检合格</span>' +
            '</div>' +
            '<div class="flex items-center justify-between gap-4">' +
              SCENE_CONFIG.traceSteps.map(step => '<span class="type-standard-10 text-secondary text-center flex-1">' + step + '</span>').join('') +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockPromoAndService() {
      const claimedCount = Object.keys(state.claimedIds).length;
      return (
        '<div data-ddmc-block="PromoAndServiceBar" class="px-9 flex flex-col gap-9">' +
          '<button type="button" onclick="DDMC.openSheet(\'coupon-sheet\')" class="bg-card rounded-card p-12 flex items-center justify-between w-full text-left">' +
            '<div class="flex items-center gap-8 min-w-0 flex-1">' +
              '<span class="type-standard-12 text-tertiary shrink-0">优惠</span>' +
              '<div class="flex items-center gap-4 flex-wrap">' +
                '<span class="type-standard-10 px-4 py-2 rounded-3" style="background:var(--tag-bg-red-subtle);color:var(--color-price-default);">满29减5</span>' +
                '<span class="type-standard-10 px-4 py-2 rounded-3" style="background:var(--tag-bg-red-subtle);color:var(--color-price-default);">绿卡满59减10</span>' +
                (claimedCount > 0 ? '<span class="type-standard-10 text-brand">已领' + claimedCount + '张</span>' : '') +
              '</div>' +
            '</div>' +
            DDMC.icon('Right 2', 16, 'icon-tertiary') +
          '</button>' +
          '<div class="bg-card rounded-card p-12 flex flex-col gap-8">' +
            '<div class="flex items-center gap-8"><span class="type-standard-12 text-tertiary shrink-0">配送</span><span class="type-standard-12 text-primary">现在下单，预计 29 分钟送达</span></div>' +
            '<div class="flex items-center gap-8 border-t pt-8"><span class="type-standard-12 text-tertiary shrink-0">服务</span><span class="type-standard-12 text-secondary">坏果包赔 · 不满意极速退款 · 全程冷链</span></div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockReviewArea() {
      const product = getProduct();
      const rateHtml = '好评率 ' + product.review.rate + ' &gt;';
      return (
        '<div data-ddmc-block="ReviewArea" class="px-9 pb-16">' +
          '<div class="bg-card rounded-card p-12 flex flex-col gap-8">' +
            '<div class="flex items-center justify-between">' +
              '<span class="type-header-14 text-primary">商品评价（2600+）</span>' +
              (DDMC.hasPage('product-reviews') && product === SCENE_CONFIG
                ? '<button type="button" onclick="DDMC.go(\'product-reviews\')" class="type-standard-11 text-brand">' + rateHtml + '</button>'
                : '<span class="type-standard-11 text-brand">' + rateHtml + '</span>') +
            '</div>' +
            '<div class="rounded-8 bg-page p-9 flex flex-col gap-4">' +
              '<div class="flex items-center justify-between"><span class="type-header-12 text-primary">' + product.review.user + '</span><span class="type-standard-10 text-brand">' + product.review.tag + '</span></div>' +
              '<p class="type-paragraph-12 text-secondary">' + product.review.text + '</p>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderSheets(spec) {
      document.getElementById('app-sheets').innerHTML =
        '<div id="coupon-sheet" class="ddmc-sheet-backdrop" data-open="false" onclick="if(event.target===this)DDMC.closeSheet()">' +
          '<div class="ddmc-sheet-panel" data-height="auto">' +
            '<div class="ddmc-sheet-header border-b"><span class="type-header-16 text-primary">领券与优惠明细</span><button type="button" class="ddmc-sheet-close" onclick="DDMC.closeSheet()" aria-label="关闭">' + DDMC.icon('Sheet Close', 24) + '</button></div>' +
            '<div class="ddmc-sheet-body p-12 flex flex-col gap-8">' +
              SCENE_CONFIG.coupons.map(c => {
                const claimed = !!state.claimedIds[c.id];
                return (
                  '<div class="flex items-center rounded-8 overflow-hidden" style="min-height:var(--coupon-card-content-min-height);background:var(--coupon-card-regular-bg);border:0.5px solid var(--coupon-card-regular-border);">' +
                    '<div class="flex flex-col items-center justify-center shrink-0" style="width:var(--coupon-card-amount-width);">' +
                      DDMC.price(c.amount, { size: 'detail' }) +
                      '<span class="type-standard-10 text-price">满' + c.threshold + '可用</span>' +
                    '</div>' +
                    '<div class="flex flex-1 min-w-0 items-center justify-between px-12 py-9" style="border-left:0.5px dashed var(--coupon-card-divider);">' +
                      '<div class="flex flex-col gap-2 min-w-0"><span class="type-header-14 text-primary truncate">' + c.title + '</span><span class="type-standard-11 text-tertiary">' + c.desc + '</span></div>' +
                      '<button type="button" onclick="handleClaimPdpCoupon(\'' + c.id + '\')" class="rounded-full px-12 py-3 type-header-12 shrink-0 ' + (claimed ? 'text-brand bg-card' : 'text-inverse') + '" style="' + (claimed ? 'border:0.5px solid var(--color-brand-default);' : 'background:var(--coupon-card-cta-bg);') + '">' + (claimed ? '已领取' : '领取') + '</button>' +
                    '</div>' +
                  '</div>'
                );
              }).join('') +
            '</div>' +
            DDMC.homeIndicator('bg-card') +
          '</div>' +
        '</div>' +

        '<div id="add-success-sheet" class="ddmc-sheet-backdrop" data-open="false" onclick="if(event.target===this)DDMC.closeSheet()">' +
          '<div class="ddmc-sheet-panel" data-height="auto">' +
            '<div class="ddmc-sheet-header border-b"><span class="type-header-16 text-brand">已成功加入购物车</span><button type="button" class="ddmc-sheet-close" onclick="DDMC.closeSheet()" aria-label="关闭">' + DDMC.icon('Sheet Close', 24) + '</button></div>' +
            '<div class="ddmc-sheet-body p-12 flex flex-col gap-9">' +
              '<div class="bg-card rounded-card p-12 flex items-center justify-between">' +
                '<span class="type-standard-12 text-secondary">当前已选：' + spec.label + '</span>' +
                '<span class="type-header-14 text-primary">购物车共 ' + cartCount() + ' 件</span>' +
              '</div>' +
              '<div class="bg-card rounded-card p-12 flex items-center justify-between gap-8">' +
                '<div class="flex items-center gap-8 min-w-0 flex-1">' +
                  '<img src="' + SCENE_CONFIG.bundleItem.image + '" alt="" class="rounded-6 shrink-0" style="width:48px;height:48px;object-fit:cover;" />' +
                  '<div class="flex flex-col gap-2 min-w-0 flex-1"><span class="type-header-12 text-primary truncate">顺手带：' + SCENE_CONFIG.bundleItem.title + '</span>' + DDMC.price(SCENE_CONFIG.bundleItem.bundlePrice, { size: 'compact' }) + '</div>' +
                '</div>' +
                '<button type="button" onclick="handleAddBundleItem()" class="ddmc-btn ddmc-btn--secondary ddmc-btn--medium shrink-0">顺手买</button>' +
              '</div>' +
            '</div>' +
            '<div class="px-12 py-9 bg-card border-t flex gap-12">' +
              '<button type="button" onclick="DDMC.closeSheet()" class="ddmc-btn ddmc-btn--neutral ddmc-btn--xlarge flex-1">继续浏览</button>' +
              '<button type="button" onclick="DDMC.closeSheet();DDMC.go(\'cart\', \'进入购物车结算\')" class="ddmc-btn ddmc-btn--primary ddmc-btn--xlarge flex-1">去购物车(' + cartCount() + ')</button>' +
            '</div>' +
            DDMC.homeIndicator('bg-card') +
          '</div>' +
        '</div>';
    }

    function renderView(openSheetId) {
      const spec = getCurrentSpec();
      document.getElementById('app-root').innerHTML =
        '<div class="ddmc-page-scroll bg-page flex flex-col gap-9">' +
          renderBlockGallery(spec) +
          renderBlockSummary(spec) +
          renderBlockBundleBuy(spec) +
          renderBlockQualityTrace() +
          renderBlockPromoAndService() +
          renderBlockReviewArea() +
        '</div>' +
        '<div data-ddmc-block="AddToCartBar" class="flex w-full items-center gap-24 bg-card py-6 px-12 shrink-0 border-t">' +
          '<div class="flex shrink-0 items-center gap-12">' +
            '<button type="button" onclick="DDMC.go(\'cart\', \'购物车共 ' + cartCount() + ' 件\')" class="relative flex flex-col items-center hit-area-min">' +
              DDMC.icon('Cart', 24, 'icon-primary') +
              '<span class="ddmc-badge absolute" style="top:-4px;right:-6px;">' + cartCount() + '</span>' +
            '</button>' +
            '<button type="button" onclick="handleToggleFavorite()" class="relative flex flex-col items-center hit-area-min">' +
              DDMC.icon('Star', 24, state.favorited ? 'text-price' : 'icon-primary') +
            '</button>' +
          '</div>' +
          '<div class="flex-1 min-w-0">' +
            '<button type="button" onclick="handlePdpAddToCart()" class="ddmc-btn ' + (state.outOfStock ? 'ddmc-btn--neutral' : 'ddmc-btn--primary') + ' ddmc-btn--xlarge ddmc-btn--full">' +
              (state.outOfStock ? '到货提醒我' : (state.bundleMode && state.bundleChecked ? '搭配加入购物车' : '加入购物车')) +
            '</button>' +
          '</div>' +
        '</div>' +
        DDMC.homeIndicator('bg-card');

      renderSheets(spec);
      if (openSheetId) setTimeout(() => DDMC.openSheet(openSheetId), 30);
    }

    DDMC.setupPrototype({
      states: {
        default:         { label: '商详默认态' },
        couponSheet:     { label: '优惠领券面板展开态' },
        bundleBuy:       { label: '搭配购买切换态' },
        addSuccessSheet: { label: '加购成功推荐弹窗态' },
        outOfStock:      { label: '缺货到货提醒态' }
      },
      onRender(stateName) {
        resetByStateName(stateName);
        const openId = stateName === 'couponSheet' ? 'coupon-sheet' : stateName === 'addSuccessSheet' ? 'add-success-sheet' : '';
        renderView(openId);
      },
      onShow() {
        state.specId = 'sp1';
        renderView();
      }
    });
