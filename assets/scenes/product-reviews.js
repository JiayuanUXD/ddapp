    // =========================================================================
    // 场景母版：product-reviews（商品评价详情页 · 筛选胶囊 + 晒图评价流 + 吸底加购）
    // 对应 Figma：商品评价页 (25708:150505) & ddmc-ds product-reviews
    // 三段式结构：1. 数据配置区 → 2. 状态机与交互区 → 3. 独立楼层渲染区
    // =========================================================================

    // 【第 1 段：场景数据与文案配置区】
    const SCENE_CONFIG = {
      title: '商品评价',
      product: { title: '丹东红颜奶油草莓 约300g/盒', price: '20.9', originalPrice: '26.8', image: DDMC.media('strawberry', { glyph: '🍓', tone: 'rose' }) },
      goodRate: '99.2%',
      filters: [
        { id: 'all', label: '综合', count: '5280' },
        { id: 'with-photo', label: '有图', count: '684' },
        { id: 'good', label: '好评', count: '5120' },
        { id: 'tasty', label: '味道不错', count: '1240' },
        { id: 'fresh', label: '新鲜饱满', count: '890' }
      ]
    };

    const INITIAL_REVIEWS = [
      {
        id: 'rv-1',
        userName: '豆芽儿',
        avatar: DDMC.media('user-avatar', { glyph: '👩', tone: 'rose' }),
        isVip: true,
        date: '2026-12-05',
        stars: 5,
        repurchaseTag: '已购10次以上',
        tasterTag: '品鉴官心得',
        tags: ['with-photo', 'good', 'tasty', 'fresh'],
        dimensions: ['口味 很满意', '包装 很满意', '配送 很满意'],
        content: '果子个头特别均匀，几乎每一颗都很甜没有烂果！洗完直接吃香气扑鼻，配酸奶当早餐太满足了，每周必囤两盒。',
        photos: [
          DDMC.media('strawberry', { glyph: '🍓', tone: 'rose' }),
          DDMC.media('yogurt', { glyph: '🥛', tone: 'blue' }),
          DDMC.media('blueberry', { glyph: '🫐', tone: 'purple' })
        ],
        replyText: '丁小咚回复：感谢咚友一直以来的支持，当季现摘每日直发，祝您用餐愉快~',
        likes: 128,
        liked: false
      },
      {
        id: 'rv-2',
        userName: '清风徐来',
        avatar: DDMC.media('user-avatar', { glyph: '🧑', tone: 'green' }),
        isVip: true,
        date: '2026-12-03',
        stars: 5,
        repurchaseTag: '回购3次',
        tasterTag: '',
        tags: ['with-photo', 'good', 'fresh'],
        dimensions: ['口味 很满意', '新鲜度 很满意'],
        content: '冷链冰袋包装很用心，收到的时候还带着冰凉露珠。口感清脆多汁，小朋友一次能吃掉半盒。',
        photos: [
          DDMC.media('cherry', { glyph: '🍒', tone: 'red' }),
          DDMC.media('orange', { glyph: '🍊', tone: 'amber' })
        ],
        replyText: '',
        likes: 46,
        liked: true
      },
      {
        id: 'rv-3',
        userName: '烘焙爱好者小陈',
        avatar: DDMC.media('user-avatar', { glyph: '👩', tone: 'amber' }),
        isVip: false,
        date: '2026-11-30',
        stars: 5,
        repurchaseTag: '',
        tasterTag: '',
        tags: ['good', 'tasty'],
        dimensions: ['口味 很满意'],
        content: '甜度刚好不腻，用来做奶油蛋糕夹心非常出片，30分钟就送到了，救急神器！',
        photos: [],
        replyText: '',
        likes: 19,
        liked: false
      }
    ];

    // 【第 2 段：状态机与交互事件区】
    let state = {
      activeFilter: 'all',
      reviews: INITIAL_REVIEWS.map(r => ({ ...r })),
      cartCount: 2,
      favorited: false,
      draftText: '刚收到就试吃了，果肉紧实香甜，配送也很快！'
    };

    function resetByStateName(stateName) {
      DDMC.closeSheet();
      state = {
        activeFilter: stateName === 'withPhoto' ? 'with-photo' : (stateName === 'good' ? 'good' : 'all'),
        reviews: INITIAL_REVIEWS.map(r => ({ ...r })),
        cartCount: 2,
        favorited: false,
        draftText: '刚收到就试吃了，果肉紧实香甜，配送也很快！'
      };
    }

    function getFilteredReviews() {
      if (state.activeFilter === 'all') return state.reviews;
      return state.reviews.filter(r => r.tags.includes(state.activeFilter));
    }

    window.handleReviewFilter = function (id) {
      state.activeFilter = id;
      renderView();
    };

    window.handleToggleLike = function (id) {
      const r = state.reviews.find(x => x.id === id);
      if (!r) return;
      r.liked = !r.liked;
      r.likes += r.liked ? 1 : -1;
      renderView();
    };

    window.handleReviewAddCart = function () {
      state.cartCount += 1;
      DDMC.cart.add(SCENE_CONFIG.product);
      renderView();
      DDMC.toast('已加入购物车');
    };

    window.handleReviewFavorite = function () {
      state.favorited = !state.favorited;
      renderView();
      DDMC.toast(state.favorited ? '已加入收藏' : '已取消收藏');
    };

    window.handleDraftChange = function (val) {
      state.draftText = val;
    };

    window.handleSubmitReview = function () {
      const txt = (state.draftText || '').trim();
      if (!txt) {
        DDMC.toast('请输入评价内容');
        return;
      }
      state.reviews.unshift({
        id: 'rv-new-' + Date.now(),
        userName: '我（绿卡会员）',
        avatar: DDMC.media('user-avatar', { glyph: '😊', tone: 'green' }),
        isVip: true,
        date: '刚刚',
        stars: 5,
        repurchaseTag: '新发评价',
        tasterTag: '',
        tags: ['good', 'tasty', 'fresh'],
        dimensions: ['口味 很满意', '配送 很满意'],
        content: txt,
        photos: [],
        replyText: '',
        likes: 1,
        liked: true
      });
      state.activeFilter = 'all';
      DDMC.closeSheet();
      renderView();
      DDMC.toast('评价发布成功，获得 20 积分');
    };

    // 【第 3 段：独立楼层与半屏浮层渲染函数区】
    function renderBlockReviewFilterHeader() {
      return (
        '<div data-ddmc-block="ReviewFilterHeader" class="shrink-0 bg-card flex flex-col border-b">' +
          DDMC.statusBar('dark') +
          DDMC.navBar({
            appearance: 'standard',
            title: SCENE_CONFIG.title + '（好评率 ' + SCENE_CONFIG.goodRate + '）',
            onBackAttr: 'onclick="DDMC.back(\'product-detail\', \'返回商品详情\')"',
            rightText: '写评价',
            onRightTextAttr: 'onclick="DDMC.openSheet(\'write-review-sheet\')"'
          }) +
          '<div class="flex flex-wrap gap-6 px-12 pb-9 pt-4">' +
            SCENE_CONFIG.filters.map(f => {
              const active = state.activeFilter === f.id;
              return (
                '<button type="button" onclick="handleReviewFilter(\'' + f.id + '\')" class="rounded-full px-12 py-4 ' + (active ? 'type-header-12 text-brand bg-brand-subtle' : 'type-standard-12 text-secondary bg-page') + '" style="' + (active ? 'border:0.5px solid var(--color-border-brand);' : '') + '">' +
                  f.label + ' ' + f.count +
                '</button>'
              );
            }).join('') +
          '</div>' +
        '</div>'
      );
    }

    function renderReviewCard(r) {
      return (
        '<div class="bg-card rounded-card p-12 flex flex-col gap-9">' +
          '<div class="flex items-center justify-between gap-8">' +
            '<div class="flex items-center gap-8 min-w-0">' +
              '<img src="' + r.avatar + '" alt="" class="rounded-full object-cover shrink-0" style="width:32px;height:32px;" />' +
              '<div class="flex flex-col gap-2 min-w-0">' +
                '<div class="flex items-center gap-4">' +
                  '<span class="type-header-14 text-primary truncate">' + r.userName + '</span>' +
                  (r.isVip ? '<span class="px-4 py-2 rounded-3 type-header-10 text-member-text bg-brand-subtle shrink-0">绿卡</span>' : '') +
                  (r.repurchaseTag ? '<span class="px-4 py-2 rounded-3 type-standard-10 text-secondary bg-page shrink-0">' + r.repurchaseTag + '</span>' : '') +
                '</div>' +
                '<span class="type-standard-10 text-tertiary">' + r.date + ' · ' + r.dimensions.join(' | ') + '</span>' +
              '</div>' +
            '</div>' +
            (r.tasterTag ? '<span class="px-6 py-2 rounded-3 type-header-10 text-member-gold shrink-0" style="background:var(--product-card-rank-tag-bg);">' + r.tasterTag + '</span>' : '') +
          '</div>' +
          '<p class="type-paragraph-14 text-primary">' + r.content + '</p>' +
          (r.photos.length > 0
            ? '<div class="grid grid-cols-3 gap-6">' +
                r.photos.map(src => (
                  '<div class="rounded-8 overflow-hidden" style="aspect-ratio:1/1;background:var(--cart-item-group-image-overlay);">' +
                    '<img src="' + src + '" alt="" class="w-full h-full object-cover" />' +
                  '</div>'
                )).join('') +
              '</div>'
            : '') +
          (r.replyText
            ? '<div class="rounded-8 bg-page p-9 type-paragraph-12 text-secondary">' + r.replyText + '</div>'
            : '') +
          '<div class="flex items-center justify-between pt-6 border-t">' +
            '<span class="type-standard-11 text-tertiary">规格：约300g/盒</span>' +
            '<button type="button" onclick="handleToggleLike(\'' + r.id + '\')" class="inline-flex items-center gap-4 px-8 py-3 rounded-full ' + (r.liked ? 'bg-brand-subtle text-brand type-header-11' : 'bg-page text-secondary type-standard-11') + '">' +
              DDMC.icon('Star', 12, r.liked ? 'icon-brand' : 'icon-secondary') +
              '<span>有用 ' + r.likes + '</span>' +
            '</button>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockReviewFeedList() {
      const items = getFilteredReviews();
      return (
        '<div data-ddmc-block="ReviewFeedList" class="p-9 flex flex-col gap-9">' +
          items.map(renderReviewCard).join('') +
        '</div>'
      );
    }

    function renderBlockBottomActionBar() {
      return (
        '<div data-ddmc-block="BottomActionBar" class="shrink-0 bg-card border-t px-12 py-6 flex items-center gap-16">' +
          '<div class="flex items-center gap-16 shrink-0">' +
            '<button type="button" onclick="DDMC.go(\'cart\', \'前往购物车（' + state.cartCount + '件）\')" class="relative flex flex-col items-center hit-area-min" aria-label="购物车">' +
              DDMC.icon('Cart', 24, 'icon-primary') +
              (DDMC.cart.count(state.cartCount) > 0 ? '<span class="ddmc-badge absolute" style="top:-4px;right:-6px;">' + DDMC.cart.count(state.cartCount) + '</span>' : '') +
            '</button>' +
            '<button type="button" onclick="handleReviewFavorite()" class="relative flex flex-col items-center hit-area-min" aria-label="收藏">' +
              DDMC.icon('Star', 24, state.favorited ? 'text-price' : 'icon-primary') +
            '</button>' +
            '<button type="button" onclick="DDMC.go(\'customer-service\', \'联系客服咨询商品\')" class="relative flex flex-col items-center hit-area-min" aria-label="客服">' +
              DDMC.icon('Headphones', 24, 'icon-primary') +
            '</button>' +
          '</div>' +
          '<button type="button" onclick="handleReviewAddCart()" class="ddmc-btn ddmc-btn--primary ddmc-btn--xlarge flex-1">加入购物车</button>' +
        '</div>'
      );
    }

    function renderSheets() {
      document.getElementById('app-sheets').innerHTML =
        '<div id="write-review-sheet" class="ddmc-sheet-backdrop" data-open="false" onclick="if(event.target===this)DDMC.closeSheet()">' +
          '<div class="ddmc-sheet-panel" data-height="auto">' +
            '<div class="ddmc-sheet-header border-b"><span class="type-header-16 text-primary">发表商品评价</span><button type="button" class="ddmc-sheet-close" onclick="DDMC.closeSheet()" aria-label="关闭">' + DDMC.icon('Sheet Close', 24) + '</button></div>' +
            '<div class="ddmc-sheet-body p-16 flex flex-col gap-12 bg-card">' +
              '<div class="rounded-8 bg-page p-12 border border-default">' +
                '<textarea rows="3" oninput="handleDraftChange(this.value)" class="w-full bg-transparent type-paragraph-14 text-primary">' + state.draftText + '</textarea>' +
              '</div>' +
              '<button type="button" onclick="handleSubmitReview()" class="ddmc-btn ddmc-btn--solid ddmc-btn--xxlarge ddmc-btn--full">发布评价</button>' +
            '</div>' +
            DDMC.homeIndicator('bg-card') +
          '</div>' +
        '</div>';
    }

    function renderView(openSheetId) {
      document.getElementById('app-root').innerHTML =
        renderBlockReviewFilterHeader() +
        '<div data-scroll-key="' + state.activeFilter + '" class="ddmc-page-scroll bg-page">' +
          renderBlockReviewFeedList() +
        '</div>' +
        renderBlockBottomActionBar() +
        DDMC.homeIndicator('bg-card');

      renderSheets();
      if (openSheetId) setTimeout(() => DDMC.openSheet(openSheetId), 30);
    }

    DDMC.setupPrototype({
      states: {
        all:        { label: '综合评价流态' },
        withPhoto:  { label: '只看有图晒单态' },
        good:       { label: '高分好评筛选态' },
        writeSheet: { label: '发表评价半屏态' }
      },
      onRender(stateName) {
        resetByStateName(stateName);
        renderView(stateName === 'writeSheet' ? 'write-review-sheet' : '');
      },
      onShow() {
        renderView();
      }
    });
