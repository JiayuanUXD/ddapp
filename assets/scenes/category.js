    // =========================================================================
    // 场景母版：category（分类导购页 · 顶部一级横滑 + 左85px二级导航 + 右三级胶囊单列流）
    // 对应 Figma：分类页 (25708:87526) / 展开三级分类 (25708:87741) / 分类聚合面板 (25708:88231) / 最佳搭配弹窗 (25708:152376)
    // 三段式结构：1. 数据配置区 → 2. 状态机与交互区 → 3. 独立楼层渲染区
    // =========================================================================

    // 【第 1 段：场景数据与文案配置区】
    const SCENE_CONFIG = {
      topCategories: [
        { key: 'veg', label: '蔬菜豆制品', glyph: '🥬' },
        { key: 'meat', label: '肉禽蛋', glyph: '🥩' },
        { key: 'seafood', label: '水产海鲜', glyph: '🦐' },
        { key: 'fruit', label: '水果鲜花', glyph: '🍓' },
        { key: 'dairy', label: '乳品烘焙', glyph: '🥛' },
        { key: 'quick', label: '快手菜', glyph: '🍲' }
      ],
      sideCategories: [
        { key: 'leaf', label: '叶菜类' },
        { key: 'root', label: '根茎瓜果' },
        { key: 'mushroom', label: '菌菇类' },
        { key: 'organic', label: '有机蔬菜' },
        { key: 'tofu', label: '豆制品' },
        { key: 'seasoning', label: '葱姜蒜椒' }
      ],
      subTags: ['全部', '今日推荐', '有机认证', '水培免洗', '沙拉轻食', '火锅配菜', '低卡高纤'],
      products: [
        { id: 'c1', side: 'leaf', sub: '有机认证', title: '崇明霜打甜大白菜 600g/份', benefit: '霜打更清甜｜农残快检合格', mktTag: '满39减8', price: '4.9', originalPrice: '6.9', unit: '/份', image: DDMC.media('cabbage', { glyph: '🥬', tone: 'green' }) },
        { id: 'c2', side: 'leaf', sub: '今日推荐', title: '嫩叶鲜采有机菠菜 300g', benefit: '根红叶绿｜清炒涮锅皆宜', mktTag: '特价', price: '5.5', originalPrice: '7.5', unit: '/份', image: DDMC.media('spinach', { glyph: '🥬', tone: 'green' }) },
        { id: 'c3', side: 'mushroom', sub: '火锅配菜', title: '鲜采脆嫩金针菇 200g/袋', benefit: '菌丝洁白｜火锅涮煮必备', mktTag: '买2省2元', price: '3.5', originalPrice: '4.9', unit: '/袋', image: DDMC.media('enoki', { glyph: '🍄', tone: 'warm' }) },
        { id: 'c4', side: 'leaf', sub: '水培免洗', title: '农家鲜嫩鸡毛菜 250g', benefit: '脆嫩多汁｜清炒蒜蓉绝配', mktTag: '回头客TOP', price: '4.2', originalPrice: '5.8', unit: '/袋', image: DDMC.media('greens', { glyph: '🥗', tone: 'green' }) }
      ],
      bundleItems: [
        { id: 'cb1', title: '原切谷饲精选牛肉 250g', price: '26.9', image: DDMC.media('beef', { glyph: '🥩', tone: 'red' }) },
        { id: 'cb2', title: '自然熟沙瓤西红柿 500g', price: '6.9', image: DDMC.media('tomato', { glyph: '🍅', tone: 'red' }) }
      ]
    };

    // 【第 2 段：状态机与交互事件区】
    let state = {
      topCat: 'veg',
      sideCat: 'leaf',
      activeSubTag: '全部',
      subExpanded: false,
      topPanelOpen: false,
      cart: { c1: 1 }
    };

    function resetByStateName(stateName) {
      DDMC.closeSheet();
      if (stateName === 'default') {
        state = { topCat: 'veg', sideCat: 'leaf', activeSubTag: '全部', subExpanded: false, topPanelOpen: false, cart: { c1: 1 } };
      } else if (stateName === 'subCategoryExpanded') {
        state = { topCat: 'veg', sideCat: 'leaf', activeSubTag: '有机认证', subExpanded: true, topPanelOpen: false, cart: { c1: 1 } };
      } else if (stateName === 'categoryPanel') {
        state = { topCat: 'veg', sideCat: 'leaf', activeSubTag: '全部', subExpanded: false, topPanelOpen: true, cart: { c1: 1 } };
      } else if (stateName === 'bundleSheet') {
        state = { topCat: 'veg', sideCat: 'leaf', activeSubTag: '全部', subExpanded: false, topPanelOpen: false, cart: { c1: 1, c2: 1 } };
      }
    }

    function getCartCount() {
      return Object.values(state.cart).reduce((s, q) => s + q, 0);
    }

    window.handleSelectTopCat = function (key) {
      state.topCat = key;
      state.topPanelOpen = false;
      renderView();
    };

    window.handleSelectSideCat = function (key) {
      state.sideCat = key;
      state.activeSubTag = '全部';
      renderView();
    };

    window.handleSelectSubTag = function (tag) {
      state.activeSubTag = tag;
      state.subExpanded = false;
      renderView();
    };

    window.handleToggleSubExpand = function () {
      state.subExpanded = !state.subExpanded;
      renderView();
    };

    window.handleToggleTopPanel = function () {
      state.topPanelOpen = !state.topPanelOpen;
      renderView();
    };

    window.handleCatAddCart = function (id) {
      state.cart[id] = (state.cart[id] || 0) + 1;
      renderView();
      DDMC.toast('已加入购物车');
    };

    // 【第 3 段：独立楼层与半屏浮层渲染函数区】
    function renderBlockCategoryHeader() {
      return (
        '<div data-ddmc-block="CategoryHeader" class="shrink-0 flex flex-col border-b" style="background:var(--category-header-bg-gradient);">' +
          DDMC.statusBar('dark') +
          '<div class="flex items-center gap-8 px-9 pb-6">' +
            '<div class="flex flex-1 items-center gap-6 rounded-full bg-card px-9" style="height:var(--search-bar-input-height);">' +
              DDMC.icon('Search', 16, 'icon-tertiary') +
              '<span class="type-standard-14 text-secondary flex-1 truncate">搜有机蔬菜 / 鲜活基围虾</span>' +
            '</div>' +
          '</div>' +
          '<div class="relative flex items-center">' +
            '<div class="flex items-center gap-6 overflow-x-auto px-9 pb-6 flex-1">' +
              SCENE_CONFIG.topCategories.map(c => {
                const active = state.topCat === c.key;
                return (
                  '<button type="button" onclick="handleSelectTopCat(\'' + c.key + '\')" class="flex flex-col items-center gap-4 shrink-0" style="width:56px;">' +
                    '<div class="rounded-full bg-card flex items-center justify-center" style="width:40px;height:40px;' + (active ? 'border:1.5px solid var(--color-brand-default);' : '') + '"><span class="type-header-18">' + c.glyph + '</span></div>' +
                    '<span class="px-4 py-2 rounded-full truncate w-full text-center ' + (active ? 'type-header-10 text-inverse' : 'type-standard-10 text-primary') + '" style="' + (active ? 'background:var(--color-brand-default);' : '') + '">' + c.label + '</span>' +
                  '</button>'
                );
              }).join('') +
            '</div>' +
            '<button type="button" onclick="handleToggleTopPanel()" class="shrink-0 flex flex-col items-center justify-center px-6 py-4 bg-card border-l">' +
              '<span class="type-standard-10 text-secondary">全部</span>' +
              DDMC.icon(state.topPanelOpen ? 'Up 2' : 'Down 2', 12, 'icon-secondary') +
            '</button>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockCategorySplitView() {
      const items = SCENE_CONFIG.products.filter(p => state.activeSubTag === '全部' || p.sub === state.activeSubTag);
      return (
        '<div data-ddmc-block="CategoryView" class="flex flex-1 min-h-0 overflow-hidden relative">' +
          // 左侧 85px 二级导航独立滚动
          '<div class="shrink-0 bg-page overflow-y-auto flex flex-col" style="width:var(--category-view-sidebar-width);">' +
            SCENE_CONFIG.sideCategories.map(sc => {
              const active = state.sideCat === sc.key;
              return (
                '<button type="button" onclick="handleSelectSideCat(\'' + sc.key + '\')" class="px-8 py-12 text-center relative ' + (active ? 'bg-card type-header-12 text-brand' : 'type-standard-12 text-secondary') + '">' +
                  (active ? '<span class="absolute left-0 top-12 bottom-12 rounded-full" style="width:3px;background:var(--color-brand-default);"></span>' : '') +
                  sc.label +
                '</button>'
              );
            }).join('') +
          '</div>' +
          // 右侧三级标签 + 单列商品流独立滚动
          '<div class="flex-1 min-w-0 bg-card flex flex-col overflow-hidden">' +
            '<div class="shrink-0 border-b px-9 py-6 flex items-center justify-between gap-4">' +
              '<div class="flex items-center gap-4 ' + (state.subExpanded ? 'flex-wrap' : 'overflow-x-auto') + ' flex-1">' +
                SCENE_CONFIG.subTags.map(tag => {
                  const active = state.activeSubTag === tag;
                  return '<button type="button" onclick="handleSelectSubTag(\'' + tag + '\')" class="rounded-full px-8 py-3 shrink-0 ' + (active ? 'bg-brand-subtle text-brand type-header-11' : 'bg-page text-secondary type-standard-11') + '">' + tag + '</button>';
                }).join('') +
              '</div>' +
              '<button type="button" onclick="handleToggleSubExpand()" class="shrink-0 p-4" aria-label="展开三级分类">' + DDMC.icon(state.subExpanded ? 'Up 2' : 'Down 2', 12, 'icon-tertiary') + '</button>' +
            '</div>' +
            '<div class="flex-1 overflow-y-auto p-9 flex flex-col gap-9">' +
              items.map(item => (
                '<div class="flex gap-8 items-stretch pb-9 border-b">' +
                  '<div class="rounded-8 overflow-hidden shrink-0" style="width:84px;height:84px;background:var(--cart-item-group-image-overlay);"><img src="' + item.image + '" alt="" class="w-full h-full object-cover" /></div>' +
                  '<div class="flex flex-col flex-1 min-w-0 justify-between">' +
                    '<div class="flex flex-col gap-3">' +
                      '<span class="type-header-14 text-primary truncate">' + item.title + '</span>' +
                      '<span class="type-standard-11 text-tertiary truncate">' + item.benefit + '</span>' +
                      '<div class="flex items-center gap-4">' +
                        '<span class="type-standard-10 px-3 rounded-3" style="background:var(--tag-bg-red-subtle);color:var(--color-price-default);">' + item.mktTag + '</span>' +
                        '<button type="button" onclick="DDMC.openSheet(\'bundle-sheet\')" class="type-standard-10 text-brand">看搭配 &gt;</button>' +
                      '</div>' +
                    '</div>' +
                    '<div class="flex items-end justify-between">' +
                      DDMC.price(item.price, { size: 'card', unit: item.unit, originalPrice: item.originalPrice }) +
                      DDMC.cartButton({ size: 'medium', count: state.cart[item.id] || 0, onClickAttr: 'onclick="handleCatAddCart(\'' + item.id + '\')"' }) +
                    '</div>' +
                  '</div>' +
                '</div>'
              )).join('') +
            '</div>' +
          '</div>' +
          (state.topPanelOpen
            ? '<div class="absolute inset-0 z-dropdown flex flex-col" style="background:var(--color-overlay-mask);">' +
                '<div class="bg-card p-12 rounded-b-card grid grid-cols-3 gap-9">' +
                  SCENE_CONFIG.topCategories.map(c =>
                    '<button type="button" onclick="handleSelectTopCat(\'' + c.key + '\')" class="rounded-8 bg-page p-9 flex flex-col items-center gap-4">' +
                      '<span class="type-header-20">' + c.glyph + '</span>' +
                      '<span class="type-header-12 ' + (state.topCat === c.key ? 'text-brand' : 'text-primary') + '">' + c.label + '</span>' +
                    '</button>'
                  ).join('') +
                '</div>' +
              '</div>'
            : '') +
        '</div>'
      );
    }

    function renderSheets() {
      document.getElementById('app-sheets').innerHTML =
        '<div id="bundle-sheet" class="ddmc-sheet-backdrop" data-open="false" onclick="if(event.target===this)DDMC.closeSheet()">' +
          '<div class="ddmc-sheet-panel" data-height="auto">' +
            '<div class="ddmc-sheet-header border-b"><span class="type-header-16 text-primary">最佳搭配推荐</span><button type="button" class="ddmc-sheet-close" onclick="DDMC.closeSheet()" aria-label="关闭">' + DDMC.icon('Sheet Close', 24) + '</button></div>' +
            '<div class="ddmc-sheet-body p-12 flex flex-col gap-8">' +
              SCENE_CONFIG.bundleItems.map(b => (
                '<div class="bg-card rounded-card p-9 flex items-center justify-between gap-8">' +
                  '<div class="flex items-center gap-8 min-w-0 flex-1">' +
                    '<img src="' + b.image + '" alt="" class="rounded-6 shrink-0" style="width:48px;height:48px;object-fit:cover;" />' +
                    '<div class="flex flex-col gap-2 min-w-0"><span class="type-header-14 text-primary truncate">' + b.title + '</span>' + DDMC.price(b.price, { size: 'compact' }) + '</div>' +
                  '</div>' +
                  DDMC.cartButton({ size: 'medium', count: state.cart[b.id] || 0, onClickAttr: 'onclick="handleCatAddCart(\'' + b.id + '\')"' }) +
                '</div>'
              )).join('') +
            '</div>' +
            DDMC.homeIndicator('bg-card') +
          '</div>' +
        '</div>';
    }

    function renderView(openSheetId) {
      document.getElementById('app-root').innerHTML =
        renderBlockCategoryHeader() +
        renderBlockCategorySplitView() +
        DDMC.tabBar({ activeKey: 'category', cartCount: getCartCount() });
      renderSheets();
      if (openSheetId) setTimeout(() => DDMC.openSheet(openSheetId), 30);
    }

    DDMC.setupPrototype({
      states: {
        default:             { label: '默认分类双栏态' },
        subCategoryExpanded: { label: '展开三级分类胶囊态' },
        categoryPanel:       { label: '顶部分类聚合面板态' },
        bundleSheet:         { label: '最佳搭配半屏弹窗态' }
      },
      onRender(stateName) {
        resetByStateName(stateName);
        renderView(stateName === 'bundleSheet' ? 'bundle-sheet' : '');
      }
    });
