    // =========================================================================
    // 场景母版：search-overlay（搜索浮层 & 联想页）
    // 对应 Figma：搜索-浮层页 (25708:91243) / 搜索-联想页 (25708:91059)
    // 三段式结构：1. 数据配置区 → 2. 状态机与交互区 → 3. 独立楼层渲染区
    // =========================================================================

    // 【第 1 段：场景数据与文案配置区】
    const SCENE_CONFIG = {
      placeholder: '丹东红颜草莓 限时直降',
      searchTabs: [
        { key: 'goods', label: '商品' },
        { key: 'recipe', label: '菜谱' }
      ],
      initialHistory: ['红颜草莓', '鲜活基围虾', '有机西兰花', '低温鲜牛奶', '手撕吐司', '金枕榴莲'],
      discoverBatches: [
        [
          { text: '智利车厘子JJJ', tag: '热' },
          { text: '清甜小台农芒', tag: '新' },
          { text: '低脂鸡胸肉', tag: '' },
          { text: '鲜切潮汕牛肉', tag: '热' },
          { text: '黑松露苏打饼干', tag: '' },
          { text: '无抗可生食鸡蛋', tag: '荐' }
        ],
        [
          { text: '云南高山蓝莓', tag: '热' },
          { text: '原切安格斯牛排', tag: '新' },
          { text: '每日鲜语4.0', tag: '' },
          { text: '免洗有机沙拉菜', tag: '荐' },
          { text: '蒜蓉粉丝扇贝', tag: '' },
          { text: '手工鲜肉小馄饨', tag: '' }
        ]
      ],
      hotRanks: [
        { rank: 1, title: '丹东红颜奶油草莓', sub: '近2小时 3.8万人搜索', badge: '热' },
        { rank: 2, title: '鲜活青壳基围虾', sub: '充氧到家 · 死虾包退', badge: '爆' },
        { rank: 3, title: '智利车厘子JJJ级', sub: '产地直采限时补贴', badge: '新' },
        { rank: 4, title: '有机高山娃娃菜', sub: '回头客热买第1名', badge: '' },
        { rank: 5, title: '原切谷饲肥牛卷', sub: '冬日火锅必囤TOP', badge: '' }
      ],
      suggestionsMap: {
        '草莓': [
          { word: '丹东红颜草莓 300g', tags: ['大棚现摘', '甜度高'] },
          { word: '白草莓 淡雪奶油', tags: ['稀缺新品'] },
          { word: '草莓酸奶 低温', tags: ['早餐热卖'] },
          { word: '冻干草莓脆', tags: ['0添加'] },
          { word: '草莓大福 手工烘焙', tags: ['保萝工坊'] },
          { word: '有机草莓 基地直供', tags: ['有机认证'] }
        ]
      }
    };

    // 【第 2 段：状态机与交互事件区】
    let state = {
      activeTab: 'goods',
      query: '',
      history: [...SCENE_CONFIG.initialHistory],
      discoverBatchIdx: 0,
      showKeyboard: true,
      selectedKeyword: ''
    };

    function resetByStateName(stateName) {
      DDMC.closeSheet();
      if (stateName === 'default') {
        state = { activeTab: 'goods', query: '', history: [...SCENE_CONFIG.initialHistory], discoverBatchIdx: 0, showKeyboard: true, selectedKeyword: '' };
      } else if (stateName === 'typing') {
        state = { activeTab: 'goods', query: '草莓', history: [...SCENE_CONFIG.initialHistory], discoverBatchIdx: 0, showKeyboard: true, selectedKeyword: '' };
      } else if (stateName === 'historyCleared') {
        state = { activeTab: 'goods', query: '', history: [], discoverBatchIdx: 1, showKeyboard: false, selectedKeyword: '' };
      } else if (stateName === 'keyboardHidden') {
        state = { activeTab: 'goods', query: '', history: [...SCENE_CONFIG.initialHistory], discoverBatchIdx: 0, showKeyboard: false, selectedKeyword: '' };
      }
    }

    window.handleSwitchSearchTab = function (tabKey) {
      state.activeTab = tabKey;
      renderView();
    };

    window.handleSearchInput = function (val) {
      state.query = val;
      renderView();
    };

    window.handleClearQuery = function () {
      state.query = '';
      renderView();
    };

    window.handleExecuteSearch = function (keyword) {
      const kw = (keyword || state.query || SCENE_CONFIG.placeholder.split(' ')[0]).trim();
      if (!kw) return;
      state.query = kw;
      state.selectedKeyword = kw;
      state.history = [kw, ...state.history.filter(h => h !== kw)].slice(0, 8);
      state.showKeyboard = false;
      renderView();
      DDMC.store.keyword = kw;
      DDMC.go('search-result', '正在搜索「' + kw + '」');
    };

    window.handleClearHistory = function () {
      state.history = [];
      DDMC.closeSheet();
      renderView();
      DDMC.toast('已清空全部历史搜索');
    };

    window.handleRefreshDiscover = function () {
      state.discoverBatchIdx = (state.discoverBatchIdx + 1) % SCENE_CONFIG.discoverBatches.length;
      renderView();
    };

    window.handleKeyTap = function (ch) {
      if (ch === 'BACK') {
        state.query = state.query.slice(0, -1);
      } else if (ch === 'SEARCH') {
        window.handleExecuteSearch(state.query);
        return;
      } else {
        state.query = state.query + ch;
      }
      renderView();
    };

    // 【第 3 段：独立楼层与半屏浮层渲染函数区】
    function renderBlockSearchHeader() {
      return (
        '<div data-ddmc-block="SearchHeader" class="shrink-0 bg-card flex flex-col">' +
          DDMC.statusBar('dark') +
          '<div class="flex items-center justify-between px-9" style="height:36px;">' +
            '<button type="button" onclick="DDMC.back(\'home\', \'返回上一页\')" class="flex hit-area-min" aria-label="返回">' + DDMC.icon('Left 2', 24, 'icon-primary') + '</button>' +
            '<div class="flex items-center gap-18">' +
              SCENE_CONFIG.searchTabs.map(t => {
                const active = state.activeTab === t.key;
                return (
                  '<button type="button" onclick="handleSwitchSearchTab(\'' + t.key + '\')" class="flex flex-col items-center gap-2">' +
                    '<span class="' + (active ? 'type-header-16 text-primary' : 'type-standard-14 text-secondary') + '">' + t.label + '</span>' +
                    '<span class="rounded-full" style="width:18px;height:3px;background:' + (active ? 'var(--color-brand-default)' : 'transparent') + ';"></span>' +
                  '</button>'
                );
              }).join('') +
            '</div>' +
            '<button type="button" onclick="DDMC.go(\'cart\', \'前往购物车\')" class="flex hit-area-min" aria-label="购物车">' + DDMC.icon('Cart', 24, 'icon-primary') + '</button>' +
          '</div>' +
          '<div class="flex items-center gap-9 px-9 py-6">' +
            '<div class="flex flex-1 items-center gap-6 rounded-full bg-page" style="height:var(--search-bar-input-height);padding-inline:9px 2px;">' +
              DDMC.icon('Search', 16, 'icon-tertiary') +
              '<input type="text" value="' + state.query + '" oninput="handleSearchInput(this.value)" placeholder="' + SCENE_CONFIG.placeholder + '" class="flex-1 min-w-0 bg-transparent type-standard-14 text-primary" style="border:none;outline:none;" />' +
              (state.query ? '<button type="button" onclick="handleClearQuery()" class="flex" aria-label="清除">' + DDMC.icon('circle-Close', 16, 'icon-tertiary') + '</button>' : '') +
              '<button type="button" onclick="handleExecuteSearch()" class="rounded-full type-header-12 text-inverse flex items-center justify-center shrink-0" style="width:var(--search-bar-btn-width);height:var(--search-bar-btn-height);background:var(--search-bar-btn-bg);">搜索</button>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockSuggestions() {
      const baseList = SCENE_CONFIG.suggestionsMap[state.query] || [
        { word: state.query + ' 当季新鲜', tags: ['热销'] },
        { word: state.query + ' 有机直采', tags: ['品质之爱'] },
        { word: state.query + ' 限时特价', tags: ['满39减8'] },
        { word: state.query + ' 家庭装', tags: ['高性价比'] }
      ];
      return (
        '<div data-ddmc-block="SearchSuggestList" class="bg-card px-12 flex flex-col flex-1">' +
          baseList.map(item => (
            '<button type="button" onclick="handleExecuteSearch(\'' + item.word + '\')" class="flex items-center justify-between py-12 border-b w-full text-left">' +
              '<div class="flex items-center gap-8 min-w-0 flex-1">' +
                DDMC.icon('Search', 16, 'icon-tertiary') +
                '<span class="type-standard-14 text-primary truncate">' + item.word + '</span>' +
              '</div>' +
              '<div class="flex items-center gap-4 shrink-0">' +
                item.tags.map(tg => '<span class="type-standard-10 text-secondary bg-page px-6 py-2 rounded-full">' + tg + '</span>').join('') +
              '</div>' +
            '</button>'
          )).join('') +
        '</div>'
      );
    }

    function renderBlockHistory() {
      if (state.history.length === 0) return '';
      return (
        '<div data-ddmc-block="SearchHistory" class="px-12 flex flex-col gap-8">' +
          '<div class="flex items-center justify-between">' +
            '<span class="type-header-14 text-primary">历史搜索</span>' +
            '<button type="button" onclick="DDMC.openSheet(\'clear-history-sheet\')" class="flex items-center gap-2 type-standard-11 text-tertiary">' + DDMC.icon('Trash', 16, 'icon-tertiary') + '清空</button>' +
          '</div>' +
          '<div class="flex flex-wrap gap-6">' +
            state.history.map(word =>
              '<button type="button" onclick="handleExecuteSearch(\'' + word + '\')" class="rounded-full bg-page px-12 py-4 type-standard-12 text-primary">' + word + '</button>'
            ).join('') +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockDiscover() {
      const batch = SCENE_CONFIG.discoverBatches[state.discoverBatchIdx];
      return (
        '<div data-ddmc-block="SearchDiscover" class="px-12 flex flex-col gap-8">' +
          '<div class="flex items-center justify-between">' +
            '<span class="type-header-14 text-primary">猜你想搜</span>' +
            '<button type="button" onclick="handleRefreshDiscover()" class="flex items-center gap-3 type-standard-11 text-tertiary">' + DDMC.icon('Refresh', 12, 'icon-tertiary') + '换一换</button>' +
          '</div>' +
          '<div class="flex flex-wrap gap-6">' +
            batch.map(item => (
              '<button type="button" onclick="handleExecuteSearch(\'' + item.text + '\')" class="rounded-full bg-page px-12 py-4 flex items-center gap-4">' +
                '<span class="type-standard-12 text-primary">' + item.text + '</span>' +
                (item.tag ? '<span class="type-header-10 px-3 rounded-3 text-inverse" style="background:' + (item.tag === '热' ? 'var(--color-price-default)' : 'var(--color-brand-default)') + ';">' + item.tag + '</span>' : '') +
              '</button>'
            )).join('') +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockHotRank() {
      return (
        '<div data-ddmc-block="SearchHotRankBelt" class="px-12 pb-16 flex flex-col gap-8">' +
          '<div class="rounded-card p-12 flex flex-col gap-9" style="background:var(--color-status-warning-subtle);border:0.5px solid var(--color-border-subtle);">' +
            '<div class="flex items-center justify-between">' +
              '<div class="flex items-center gap-4">' +
                DDMC.icon('Fire', 16, 'text-price') +
                '<span class="type-header-14 text-primary">叮咚实时热搜榜</span>' +
              '</div>' +
              '<span class="type-standard-10 text-tertiary">每小时更新</span>' +
            '</div>' +
            '<div class="flex flex-col gap-8">' +
              SCENE_CONFIG.hotRanks.map(row => (
                '<button type="button" onclick="handleExecuteSearch(\'' + row.title + '\')" class="flex items-center justify-between gap-8 text-left">' +
                  '<div class="flex items-center gap-8 min-w-0 flex-1">' +
                    '<span class="type-price-14 shrink-0 ' + (row.rank <= 3 ? 'text-price' : 'text-tertiary') + '" style="width:16px;text-align:center;">' + row.rank + '</span>' +
                    '<div class="flex flex-col gap-2 min-w-0 flex-1">' +
                      '<span class="type-header-12 text-primary truncate">' + row.title + '</span>' +
                      '<span class="type-standard-10 text-tertiary truncate">' + row.sub + '</span>' +
                    '</div>' +
                  '</div>' +
                  (row.badge ? '<span class="type-header-10 px-4 py-2 rounded-3 text-inverse shrink-0" style="background:' + (row.badge === '新' ? 'var(--color-brand-default)' : 'var(--color-price-default)') + ';">' + row.badge + '</span>' : '') +
                '</button>'
              )).join('') +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockKeyboard() {
      if (!state.showKeyboard) return DDMC.homeIndicator('bg-card');
      const quickKeys = ['草', '莓', '虾', '牛', '奶', '菜', '苹', '果'];
      return (
        '<div data-ddmc-block="VirtualKeyboard" class="shrink-0 flex flex-col gap-6 pt-6 px-6" style="background:var(--keyboard-bg);">' +
          '<div class="flex items-center justify-between gap-4 px-4">' +
            quickKeys.map(k =>
              '<button type="button" onclick="handleKeyTap(\'' + k + '\')" class="flex-1 py-4 rounded-6 type-standard-12 text-primary bg-card text-center">' + k + '</button>'
            ).join('') +
          '</div>' +
          '<div class="flex items-center gap-6 px-4">' +
            '<button type="button" onclick="handleKeyTap(\'草莓\')" class="flex-1 py-8 rounded-6 bg-card type-standard-12 text-primary">输入「草莓」看联想</button>' +
            '<button type="button" onclick="handleKeyTap(\'BACK\')" class="px-12 py-8 rounded-6 bg-card type-header-12 text-secondary">退格</button>' +
            '<button type="button" onclick="handleKeyTap(\'SEARCH\')" class="px-16 py-8 rounded-6 type-header-12 text-inverse" style="background:var(--color-brand-default);">搜索</button>' +
          '</div>' +
          DDMC.homeIndicator('') +
        '</div>'
      );
    }

    function renderSheets() {
      document.getElementById('app-sheets').innerHTML =
        '<div id="clear-history-sheet" class="ddmc-sheet-backdrop" data-open="false" onclick="if(event.target===this)DDMC.closeSheet()">' +
          '<div class="ddmc-sheet-panel" data-height="auto">' +
            '<div class="ddmc-sheet-header border-b"><span class="type-header-16 text-primary">清空历史搜索</span><button type="button" class="ddmc-sheet-close" onclick="DDMC.closeSheet()" aria-label="关闭">' + DDMC.icon('Sheet Close', 24) + '</button></div>' +
            '<div class="ddmc-sheet-body p-16 bg-card flex flex-col gap-12">' +
              '<p class="type-standard-14 text-secondary text-center">确定删除全部历史搜索记录吗？</p>' +
              '<div class="flex items-center gap-12">' +
                '<button type="button" onclick="DDMC.closeSheet()" class="ddmc-btn ddmc-btn--neutral ddmc-btn--xlarge flex-1">取消</button>' +
                '<button type="button" onclick="handleClearHistory()" class="ddmc-btn ddmc-btn--danger ddmc-btn--xlarge flex-1">确认清空</button>' +
              '</div>' +
            '</div>' +
            DDMC.homeIndicator('bg-card') +
          '</div>' +
        '</div>';
    }

    function renderView() {
      const selectedBanner = state.selectedKeyword
        ? '<div data-ddmc-block="SearchResultPreviewTip" class="mx-12 p-9 rounded-8 bg-brand-subtle flex items-center justify-between"><span class="type-standard-12 text-brand">已选中关键词「' + state.selectedKeyword + '」，可进入结果页</span><button type="button" onclick="handleClearQuery()" class="type-header-11 text-brand">重搜</button></div>'
        : '';

      document.getElementById('app-root').innerHTML =
        renderBlockSearchHeader() +
        '<div class="ddmc-page-scroll bg-card flex flex-col gap-16 pt-9">' +
          selectedBanner +
          (state.query.trim()
            ? renderBlockSuggestions()
            : renderBlockHistory() + renderBlockDiscover() + renderBlockHotRank()) +
        '</div>' +
        renderBlockKeyboard();

      renderSheets();
    }

    DDMC.setupPrototype({
      states: {
        default:        { label: '默认历史与热搜榜态' },
        typing:         { label: '输入联想词列表态' },
        historyCleared: { label: '清空历史记录态' },
        keyboardHidden: { label: '收起键盘浏览热榜态' }
      },
      onRender(stateName) {
        resetByStateName(stateName);
        renderView();
      }
    });
