    // =========================================================================
    // 场景母版：category（分类导购页 · 浅绿顶栏实拍一级类目 + 左85px完整二级导航 + 排序/富商卡/推荐搭配3列）
    // 对应 Figma：分类页 (25708:87526) / 展开三级分类 (25708:87741) / 分类聚合面板 (25708:88231) / 最佳搭配弹窗 (25708:152376)
    // 三段式结构：1. 数据配置区 → 2. 状态机与交互区 → 3. 独立楼层渲染区
    // =========================================================================

    // 【第 1 段：场景数据与文案配置区】
    const SCENE_CONFIG = {
      topCategories: [
        { key: 'veg', label: '蔬菜豆制品', image: DDMC.media('cat-veg') },
        { key: 'meat', label: '肉禽蛋', image: DDMC.media('cat-meat') },
        { key: 'seafood', label: '水产海鲜', image: DDMC.media('cat-seafood') },
        { key: 'fruit', label: '水果鲜花', image: DDMC.media('cat-fruit') },
        { key: 'dairy', label: '乳品烘焙', image: DDMC.media('cat-dairy') },
        { key: 'deli', label: '熟食卤味', image: DDMC.media('cat-deli') },
        { key: 'quick', label: '快手菜', image: DDMC.media('cat-quick') },
        { key: 'drink', label: '酒水饮料', image: DDMC.media('cat-drink') },
        { key: 'grain', label: '粮油调味', image: DDMC.media('cat-grain') }
      ],
      sideCategories: [
        { key: 'rec', label: '推荐' },
        { key: 'new', label: '新品' },
        { key: 'daily', label: '日日鲜' },
        { key: 'hotpot', label: '火锅/烧烤' },
        { key: 'leaf', label: '绿叶蔬菜' },
        { key: 'root', label: '根茎瓜果' },
        { key: 'mushroom', label: '菌菇类' },
        { key: 'organic', label: '有机蔬菜' },
        { key: 'tofu', label: '豆制品' },
        { key: 'seasoning', label: '葱姜蒜椒' },
        { key: 'salad', label: '轻食沙拉' }
      ],
      subTags: ['全部', '好评榜单', '绿叶蔬菜', '根茎/瓜果', '有机认证', '水培免洗', '火锅配菜'],
      products: [
        {
          id: 'c1', sub: '有机认证', cornerBadge: '新品', titleTag: '新品',
          title: '崇明霜打甜大白菜 约600g/份', benefit: '霜打更清甜 | 农残快检 | 基地现采',
          tags: [{ label: '明日达', tone: 'green' }, { label: '特惠 省1.8元', tone: 'pink' }],
          salesText: '2.1万人已下单', rankText: '叶菜热销榜第1名',
          price: '4.9', originalPrice: '6.9', unit: '/份', image: DDMC.media('cabbage')
        },
        {
          id: 'c2', sub: '绿叶蔬菜', cornerBadge: '新品', titleTag: '新品',
          title: '嫩叶鲜采有机菠菜 300g/袋', benefit: '根红叶绿 | 清炒涮锅皆宜',
          tags: [{ label: '明日达', tone: 'green' }, { label: '满39减8', tone: 'pink' }],
          salesText: '1.6万人已下单', rankText: '有机叶菜榜第2名',
          price: '5.5', originalPrice: '7.5', unit: '/份', image: DDMC.media('spinach')
        },
        {
          id: 'c3', sub: '火锅配菜', cornerBadge: '', titleTag: '日日鲜',
          title: '鲜采脆嫩金针菇 200g/袋', benefit: '菌丝洁白 | 火锅涮煮必备',
          tags: [{ label: '买2省2元', tone: 'pink' }],
          salesText: '3.4万人已下单', rankText: '火锅菌菇榜第1名',
          price: '3.5', originalPrice: '4.9', unit: '/袋', image: DDMC.media('enoki')
        },
        {
          id: 'c4', sub: '水培免洗', cornerBadge: '', titleTag: '',
          title: '农家鲜嫩鸡毛菜 250g/袋', benefit: '脆嫩多汁 | 清炒蒜蓉绝配',
          tags: [{ label: '回头客TOP', tone: 'green' }],
          salesText: '4.2万人已下单', rankText: '绿叶菜复购榜第1名',
          price: '4.2', originalPrice: '5.8', unit: '/袋', image: DDMC.media('greens')
        }
      ],
      inlineBundles: [
        { id: 'ib1', badge: '1万+人一起买', title: '原切谷饲牛肉 250g', price: '26.9', unit: '/盒', image: DDMC.media('beef') },
        { id: 'ib2', badge: '5000+人一起买', title: '沙瓤西红柿 500g', price: '6.9', unit: '/份', image: DDMC.media('tomato') },
        { id: 'ib3', badge: '常年热销', title: '有机初生土鸡蛋', price: '15.9', unit: '/盒', image: DDMC.media('egg') }
      ]
    };

    const CATEGORY_PRODUCTS = [...SCENE_CONFIG.products, ...SCENE_CONFIG.inlineBundles];

    // 【第 2 段：状态机与交互事件区】
    let state = {
      topCat: 'seafood',
      sideCat: 'new',
      activeSubTag: '全部',
      sortBy: 'default', // 'default' | 'sales' | 'price'
      subExpanded: false,
      topPanelOpen: false,
      cart: { c1: 1 }
    };

    function resetByStateName(stateName) {
      DDMC.closeSheet();
      if (stateName === 'default') {
        state = { topCat: 'seafood', sideCat: 'new', activeSubTag: '全部', sortBy: 'default', subExpanded: false, topPanelOpen: false, cart: { c1: 1 } };
      } else if (stateName === 'subCategoryExpanded') {
        state = { topCat: 'veg', sideCat: 'leaf', activeSubTag: '有机认证', sortBy: 'default', subExpanded: true, topPanelOpen: false, cart: { c1: 1 } };
      } else if (stateName === 'categoryPanel') {
        state = { topCat: 'veg', sideCat: 'new', activeSubTag: '全部', sortBy: 'default', subExpanded: false, topPanelOpen: true, cart: { c1: 1 } };
      } else if (stateName === 'bundleSheet') {
        state = { topCat: 'veg', sideCat: 'new', activeSubTag: '全部', sortBy: 'default', subExpanded: false, topPanelOpen: false, cart: { c1: 1, ib1: 1 } };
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

    window.handleSelectSort = function (s) {
      state.sortBy = s;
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
        '<div data-ddmc-block="CategoryHeader" class="shrink-0 flex flex-col border-b ddmc-mint-header">' +
          DDMC.statusBar('dark') +
          '<div class="flex items-center gap-8 px-9 pb-6">' +
            '<div class="flex flex-1 items-center gap-6 rounded-full bg-card px-9" style="height:var(--search-bar-input-height);">' +
              DDMC.icon('Search', 16, 'icon-tertiary') +
              '<span class="type-standard-14 text-secondary flex-1 truncate">请输入商品名称</span>' +
            '</div>' +
          '</div>' +
          '<div class="relative flex items-center">' +
            '<div class="flex items-center gap-6 overflow-x-auto px-9 pb-8 flex-1">' +
              SCENE_CONFIG.topCategories.map(c => {
                const active = state.topCat === c.key;
                return (
                  '<button type="button" onclick="handleSelectTopCat(\'' + c.key + '\')" class="flex flex-col items-center gap-3 shrink-0" style="width:54px;">' +
                    '<div class="rounded-full bg-card flex items-center justify-center overflow-hidden p-4" style="width:42px;height:42px;' + (active ? 'border:1.5px solid var(--color-brand-default);box-shadow:var(--shadow-level-1);' : '') + '">' +
                      '<img src="' + c.image + '" alt="" class="w-full h-full object-contain" />' +
                    '</div>' +
                    '<span class="px-4 py-2 rounded-full truncate w-full text-center ' + (active ? 'type-header-10 text-inverse ddmc-promo-pill-green' : 'type-standard-10 text-primary') + '">' + c.label + '</span>' +
                  '</button>'
                );
              }).join('') +
            '</div>' +
            '<button type="button" onclick="handleToggleTopPanel()" class="shrink-0 flex flex-col items-center justify-center px-6 py-4 border-l" style="background:transparent;">' +
              '<span class="type-standard-10 text-secondary">全</span>' +
              '<span class="type-standard-10 text-secondary">部</span>' +
              DDMC.icon(state.topPanelOpen ? 'Up 2' : 'Down 2', 12, 'icon-secondary') +
            '</button>' +
          '</div>' +
        '</div>'
      );
    }

    function renderInlineBundleBlock() {
      return (
        '<div data-ddmc-block="CategoryRecommendBundle" class="bg-page rounded-8 p-9 flex flex-col gap-6">' +
          '<div class="flex items-center justify-between">' +
            '<span class="type-header-12 text-primary">推荐搭配</span>' +
            '<button type="button" onclick="DDMC.openSheet(\'bundle-sheet\')" class="type-standard-10 text-tertiary">查看更多 &gt;</button>' +
          '</div>' +
          '<div class="grid grid-cols-3 gap-6">' +
            SCENE_CONFIG.inlineBundles.map(b => (
              '<div class="bg-card rounded-6 p-4 flex flex-col gap-3 min-w-0">' +
                '<div class="relative rounded-6 overflow-hidden w-full" style="aspect-ratio:1/1;background:var(--cart-item-group-image-overlay);">' +
                  '<img src="' + b.image + '" alt="" class="w-full h-full object-cover" />' +
                '</div>' +
                '<span class="type-standard-10 text-tertiary truncate">' + b.badge + '</span>' +
                '<span class="type-header-11 text-primary truncate">' + b.title + '</span>' +
                '<div class="flex items-center justify-between gap-2">' +
                  DDMC.price(b.price, { size: 'compact' }) +
                  DDMC.cartButton({ size: 'small', count: state.cart[b.id] || 0, onClickAttr: 'onclick="handleCatAddCart(\'' + b.id + '\')"' }) +
                '</div>' +
              '</div>'
            )).join('') +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockCategorySplitView() {
      let items = SCENE_CONFIG.products.filter(p => state.activeSubTag === '全部' || p.sub === state.activeSubTag);
      if (state.sortBy === 'price') {
        items = [...items].sort((a, b) => parseFloat(a.price) - parseFloat(b.price));
      }
      return (
        '<div data-ddmc-block="CategoryView" class="flex flex-1 min-h-0 overflow-hidden relative">' +
          '<div class="shrink-0 bg-page overflow-y-auto flex flex-col" style="width:var(--category-view-sidebar-width);">' +
            SCENE_CONFIG.sideCategories.map(sc => {
              const active = state.sideCat === sc.key;
              return (
                '<button type="button" onclick="handleSelectSideCat(\'' + sc.key + '\')" class="px-6 py-9 text-center relative ' + (active ? 'bg-card type-header-12 text-brand' : 'type-standard-12 text-secondary') + '">' +
                  (active ? '<span class="absolute left-0 top-9 bottom-9 rounded-full" style="width:3px;background:var(--color-brand-default);"></span>' : '') +
                  sc.label +
                '</button>'
              );
            }).join('') +
          '</div>' +
          '<div class="flex-1 min-w-0 bg-card flex flex-col overflow-hidden">' +
            '<div class="shrink-0 px-9 pt-6 pb-4 flex items-center justify-between gap-4">' +
              '<div class="flex items-center gap-4 ' + (state.subExpanded ? 'flex-wrap' : 'overflow-x-auto') + ' flex-1">' +
                SCENE_CONFIG.subTags.map(tag => {
                  const active = state.activeSubTag === tag;
                  return '<button type="button" onclick="handleSelectSubTag(\'' + tag + '\')" class="rounded-full px-8 py-3 shrink-0 ' + (active ? 'bg-brand-subtle text-brand type-header-11' : 'bg-page text-secondary type-standard-11') + '">' + tag + '</button>';
                }).join('') +
              '</div>' +
              '<button type="button" onclick="handleToggleSubExpand()" class="shrink-0 p-4" aria-label="展开三级分类">' + DDMC.icon(state.subExpanded ? 'Up 2' : 'Down 2', 12, 'icon-tertiary') + '</button>' +
            '</div>' +
            '<div class="shrink-0 border-b px-9 pb-6 flex items-center justify-between">' +
              '<span class="type-standard-11 text-secondary">热销推荐</span>' +
              '<div class="flex items-center gap-12">' +
                '<button type="button" onclick="handleSelectSort(\'sales\')" class="type-standard-11 ' + (state.sortBy === 'sales' ? 'text-brand type-header-11' : 'text-secondary') + '">销量</button>' +
                '<button type="button" onclick="handleSelectSort(\'price\')" class="type-standard-11 ' + (state.sortBy === 'price' ? 'text-brand type-header-11' : 'text-secondary') + '">价格 ⇅</button>' +
              '</div>' +
            '</div>' +
            '<div data-scroll-key="' + [state.topCat, state.sideCat, state.activeSubTag, state.sortBy].join('-') + '" class="flex-1 overflow-y-auto p-9 flex flex-col gap-9">' +
              (items[0] ? DDMC.richProductCard(items[0], { layout: 'list', cartCount: state.cart[items[0].id] || 0, onAddAttr: 'onclick="handleCatAddCart(\'' + items[0].id + '\')"' }) : '') +
              renderInlineBundleBlock() +
              items.slice(1).map(item => DDMC.richProductCard(item, {
                layout: 'list',
                cartCount: state.cart[item.id] || 0,
                onAddAttr: 'onclick="handleCatAddCart(\'' + item.id + '\')"'
              })).join('') +
            '</div>' +
          '</div>' +
          (state.topPanelOpen
            ? '<div class="absolute inset-0 z-dropdown flex flex-col" style="background:var(--color-overlay-mask);">' +
                '<div class="bg-card p-12 rounded-b-card grid grid-cols-3 gap-9">' +
                  SCENE_CONFIG.topCategories.map(c =>
                    '<button type="button" onclick="handleSelectTopCat(\'' + c.key + '\')" class="rounded-8 bg-page p-9 flex flex-col items-center gap-4">' +
                      '<img src="' + c.image + '" alt="" style="width:40px;height:40px;object-fit:contain;" />' +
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
              SCENE_CONFIG.inlineBundles.map(b => (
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
      state.cart = DDMC.cart.sync(CATEGORY_PRODUCTS, state.cart);
      document.getElementById('app-root').innerHTML =
        renderBlockCategoryHeader() +
        renderBlockCategorySplitView() +
        DDMC.tabBar({ activeKey: 'category', cartCount: DDMC.cart.count(getCartCount()) });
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
      },
      onShow() {
        renderView();
      }
    });
