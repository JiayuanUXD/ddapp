    // =========================================================================
    // 场景母版：recipe-ai（灵魂菜谱详情 & AI 饮食管家）
    // 对应 Figma：推荐做法/灵魂菜谱 (25708:143149) / AI饮食管家 (25704:74493)
    // 三段式结构：1. 数据配置区 → 2. 状态机与交互区 → 3. 独立楼层渲染区
    // =========================================================================

    // 【第 1 段：场景数据与文案配置区】
    const SCENE_CONFIG = {
      recipeTitle: '芦笋口蘑炒黑椒牛柳',
      soulQuote: '原汁原味 超鲜！',
      cookTime: '15分钟',
      difficulty: '简单',
      followers: '1.8万人跟做',
      author: '肖先生的餐桌',
      soulIngredientTip: '芦笋洗净切小段，口蘑撕去外皮切片，大火快炒锁住汁水',
      coverImage: DDMC.media('recipe-beef', { glyph: '🥩', tone: 'warm' }),
      nutrition: [
        { name: '热量', val: '385 kcal', pct: '19%' },
        { name: '蛋白质', val: '32.4 g', pct: '54%' },
        { name: '脂肪', val: '14.2 g', pct: '24%' },
        { name: '碳水', val: '18.6 g', pct: '6%' }
      ]
    };

    const INGREDIENTS = [
      { id: 'i1', role: '主料', name: '原切谷饲黑椒牛柳 200g', spec: '约1份', price: 24.9, unit: '/盒', defaultChecked: true, image: DDMC.media('beef', { glyph: '🥩', tone: 'red' }) },
      { id: 'i2', role: '主料', name: '崇明鲜嫩青椒 250g', spec: '约1份', price: 5.9, unit: '/份', defaultChecked: true, image: DDMC.media('green-pepper', { glyph: '🫑', tone: 'green' }) },
      { id: 'i3', role: '主料', name: '鲜采脆嫩金针菇 200g/袋', spec: '约1袋', price: 3.5, unit: '/袋', defaultChecked: true, image: DDMC.media('enoki', { glyph: '🍄', tone: 'warm' }) },
      { id: 'i4', role: '辅料', name: '红皮洋葱 约400g', spec: '家中常备', price: 3.9, unit: '/份', defaultChecked: false, image: DDMC.media('onion', { glyph: '🧅', tone: 'amber' }) }
    ];

    const COOKING_STEPS = [
      { step: 1, title: '食材改刀焯水', desc: '芦笋去老根斜切段，沸水加少许盐焯烫 40 秒捞出过凉；口蘑切厚片备用。' },
      { step: 2, title: '大火滑炒牛柳', desc: '热锅冷油下黑椒牛柳，大火快速翻炒 60 秒至八分熟盛出，保持嫩滑。' },
      { step: 3, title: '合炒收汁出锅', desc: '锅留底油炒软口蘑出鲜汁，下芦笋和牛柳翻炒 30 秒，撒现磨黑胡椒即可。' }
    ];

    const AI_PROMPTS = ['帮我配一顿30分钟低脂晚餐', '孩子不爱吃蔬菜做什么好', '冰箱剩口蘑和牛肉怎么做'];

    // 【第 2 段：状态机与交互事件区】
    let state = {
      mode: 'recipe', // 'recipe' | 'ai'
      checkedMap: { i1: true, i2: true, i3: true, i4: false },
      boughtCount: 0,
      aiMessages: [
        { role: 'ai', text: '晚上好！我是叮咚 AI 饮食管家。结合今天生鲜特价，为您推荐「高蛋白快手晚餐」：芦笋口蘑炒黑椒牛柳，15 分钟上桌，全套主料仅需 ¥42.3。', hasCard: true }
      ]
    };

    function resetByStateName(stateName) {
      DDMC.closeSheet();
      if (stateName === 'recipeDetail') {
        state = { mode: 'recipe', checkedMap: { i1: true, i2: true, i3: true, i4: false }, boughtCount: 0, aiMessages: state.aiMessages };
      } else if (stateName === 'ingredientCustom') {
        state = { mode: 'recipe', checkedMap: { i1: true, i2: false, i3: true, i4: true }, boughtCount: 0, aiMessages: state.aiMessages };
      } else if (stateName === 'aiButler') {
        state = { mode: 'ai', checkedMap: { i1: true, i2: true, i3: true, i4: false }, boughtCount: 0, aiMessages: state.aiMessages };
      } else if (stateName === 'nutritionSheet') {
        state = { mode: 'recipe', checkedMap: { i1: true, i2: true, i3: true, i4: false }, boughtCount: 0, aiMessages: state.aiMessages };
      }
    }

    function calcCheckedSummary() {
      const selected = INGREDIENTS.filter(i => state.checkedMap[i.id]);
      const total = selected.reduce((sum, i) => sum + i.price, 0);
      return { count: selected.length, total: total.toFixed(1), selected };
    }

    window.handleToggleIngredient = function (id) {
      state.checkedMap[id] = !state.checkedMap[id];
      renderView();
    };

    window.handleBuyAllIngredients = function () {
      const summary = calcCheckedSummary();
      if (summary.count === 0) return;
      state.boughtCount += summary.count;
      summary.selected.forEach(item => DDMC.cart.add({ ...item, title: item.name }));
      renderView();
      DDMC.toast('已一键加购 ' + summary.count + ' 样食材，共 ¥' + summary.total);
    };

    window.handleSwitchRecipeMode = function (mode) {
      state.mode = mode;
      renderView();
    };

    window.handleAskAiPrompt = function (promptText) {
      state.aiMessages = [
        ...state.aiMessages,
        { role: 'user', text: promptText },
        { role: 'ai', text: '收到！已按「' + promptText + '」为您匹配了这道 15 分钟高蛋白灵魂菜谱，点击下方卡片可直接查看步骤并一键买齐食材。', hasCard: true }
      ];
      renderView();
    };

    // 【第 3 段：独立楼层与半屏浮层渲染函数区】
    function renderBlockRecipeCover() {
      return (
        '<div data-ddmc-block="RecipeHeroCover" class="relative w-full" style="height:var(--soul-recipe-cover-height);">' +
          '<img src="' + SCENE_CONFIG.coverImage + '" alt="" class="w-full h-full object-cover" />' +
          '<div class="pointer-events-none absolute inset-0" style="background:var(--soul-recipe-cover-dim-gradient);"></div>' +
          '<div class="absolute inset-x-0 top-0 z-sticky">' +
            DDMC.statusBar('light') +
            DDMC.navBar({ appearance: 'immersive', title: '', onBackAttr: 'onclick="DDMC.back(\'home\', \'返回吃什么频道\')"', showShare: true, onShareAttr: 'onclick="DDMC.toast(\'已分享菜谱\')"', rightText: 'AI管家', onRightTextAttr: 'onclick="handleSwitchRecipeMode(\'ai\')"' }) +
          '</div>' +
          '<div class="absolute inset-x-0 bottom-0 p-12 flex flex-col gap-6">' +
            '<div class="flex items-center justify-between">' +
              '<span class="type-header-20 text-inverse">' + SCENE_CONFIG.soulQuote + '</span>' +
              '<button type="button" onclick="DDMC.toast(\'播放 45 秒教学短视频\')" class="rounded-full flex items-center justify-center text-inverse" style="width:36px;height:36px;background:var(--color-overlay-mask);">' + DDMC.icon('Play', 24, 'icon-inverse') + '</button>' +
            '</div>' +
            '<div class="rounded-8 p-6 flex items-center gap-6" style="background:var(--soul-recipe-ingredient-bar-gradient);">' +
              '<span class="type-header-10 text-inverse px-4 py-2 rounded-3 shrink-0" style="background:var(--color-brand-default);">灵魂食材</span>' +
              '<span class="type-standard-11 text-inverse truncate">' + SCENE_CONFIG.soulIngredientTip + '</span>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockRecipeMeta() {
      return (
        '<div data-ddmc-block="RecipeMetaHeader" class="px-9">' +
          '<div class="bg-card rounded-card p-12 flex flex-col gap-8">' +
            '<div class="flex items-start justify-between gap-8">' +
              '<span class="type-header-18 text-primary">' + SCENE_CONFIG.recipeTitle + '</span>' +
              '<button type="button" onclick="DDMC.openSheet(\'nutrition-sheet\')" class="rounded-full bg-brand-subtle px-8 py-3 type-header-11 text-brand shrink-0">营养成分 &gt;</button>' +
            '</div>' +
            '<div class="flex items-center gap-12 type-standard-12 text-secondary">' +
              '<span class="flex items-center gap-3">' + DDMC.icon('User', 16, 'icon-tertiary') + SCENE_CONFIG.followers + '</span>' +
              '<span class="flex items-center gap-3">' + DDMC.icon('Clock', 16, 'icon-tertiary') + SCENE_CONFIG.cookTime + '</span>' +
              '<span class="px-6 py-2 rounded-3 bg-page type-standard-11 text-secondary">难度：' + SCENE_CONFIG.difficulty + '</span>' +
            '</div>' +
            '<div class="flex items-center justify-between pt-6 border-t">' +
              '<span class="type-standard-12 text-secondary">达人推荐：' + SCENE_CONFIG.author + '</span>' +
              '<button type="button" onclick="handleSwitchRecipeMode(\'ai\')" class="type-header-12 text-brand">让 AI 换搭配 &gt;</button>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockIngredientChecklist(summary) {
      return (
        '<div data-ddmc-block="IngredientChecklist" class="px-9">' +
          '<div class="bg-card rounded-card p-12 flex flex-col gap-9">' +
            '<div class="flex items-center justify-between">' +
              '<span class="type-header-16 text-primary">菜谱食材清单</span>' +
              '<span class="type-standard-11 text-tertiary">已勾选 ' + summary.count + '/' + INGREDIENTS.length + ' 样</span>' +
            '</div>' +
            '<div class="flex flex-col gap-8">' +
              INGREDIENTS.map(item => {
                const checked = !!state.checkedMap[item.id];
                return (
                  '<div class="flex items-center justify-between gap-8 py-6 border-t">' +
                    '<button type="button" onclick="handleToggleIngredient(\'' + item.id + '\')" class="flex items-center gap-8 min-w-0 flex-1 text-left">' +
                      DDMC.icon(checked ? 'circle-Check' : 'Check 1', 24, checked ? 'icon-brand' : 'icon-tertiary') +
                      '<img src="' + item.image + '" alt="" class="rounded-6 shrink-0" style="width:48px;height:48px;object-fit:cover;" />' +
                      '<div class="flex flex-col gap-2 min-w-0 flex-1">' +
                        '<span class="type-header-14 text-primary truncate">' + item.name + '</span>' +
                        '<span class="type-standard-11 text-tertiary">' + item.role + ' · ' + item.spec + '</span>' +
                      '</div>' +
                    '</button>' +
                    '<div class="shrink-0">' + DDMC.price(item.price, { size: 'compact', unit: item.unit }) + '</div>' +
                  '</div>'
                );
              }).join('') +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockCookingSteps() {
      return (
        '<div data-ddmc-block="CookingSteps" class="px-9 pb-16">' +
          '<div class="bg-card rounded-card p-12 flex flex-col gap-9">' +
            '<span class="type-header-16 text-primary">3 步搞定 · 烹饪步骤</span>' +
            COOKING_STEPS.map(s => (
              '<div class="flex flex-col gap-4 pt-6 border-t">' +
                '<div class="flex items-center gap-6">' +
                  '<span class="type-header-11 text-inverse px-6 py-2 rounded-full" style="background:var(--color-brand-default);">Step ' + s.step + '</span>' +
                  '<span class="type-header-14 text-primary">' + s.title + '</span>' +
                '</div>' +
                '<p class="type-paragraph-12 text-secondary">' + s.desc + '</p>' +
              '</div>'
            )).join('') +
          '</div>' +
        '</div>'
      );
    }

    function renderAiButlerView() {
      return (
        '<div class="shrink-0 bg-card border-b">' +
          DDMC.statusBar('dark') +
          DDMC.navBar({ appearance: 'standard', title: 'AI 饮食管家', onBackAttr: 'onclick="handleSwitchRecipeMode(\'recipe\')"', rightText: '回菜谱', onRightTextAttr: 'onclick="handleSwitchRecipeMode(\'recipe\')"' }) +
        '</div>' +
        '<div data-ddmc-block="AiButlerChat" class="ddmc-page-scroll bg-page p-12 flex flex-col gap-12">' +
          state.aiMessages.map(msg => {
            if (msg.role === 'user') {
              return '<div class="flex justify-end"><div class="rounded-card px-12 py-8 type-standard-14 text-inverse" style="background:var(--color-brand-default);max-width:80%;">' + msg.text + '</div></div>';
            }
            return (
              '<div class="flex flex-col gap-8">' +
                '<div class="bg-card rounded-card p-12 type-paragraph-14 text-primary">' + msg.text + '</div>' +
                (msg.hasCard
                  ? '<div class="bg-card rounded-card overflow-hidden flex flex-col">' +
                      '<img src="' + SCENE_CONFIG.coverImage + '" alt="" class="w-full" style="height:128px;object-fit:cover;" />' +
                      '<div class="p-12 flex items-center justify-between gap-8">' +
                        '<div class="flex flex-col gap-2 min-w-0 flex-1">' +
                          '<span class="type-header-14 text-primary truncate">' + SCENE_CONFIG.recipeTitle + '</span>' +
                          '<span class="type-standard-11 text-tertiary">' + SCENE_CONFIG.cookTime + ' · 385kcal · 一键配齐主料</span>' +
                        '</div>' +
                        '<button type="button" onclick="handleSwitchRecipeMode(\'recipe\')" class="ddmc-btn ddmc-btn--primary ddmc-btn--medium shrink-0">去跟做</button>' +
                      '</div>' +
                    '</div>'
                  : '') +
              '</div>'
            );
          }).join('') +
        '</div>' +
        '<div data-ddmc-block="AiQuickPromptBar" class="shrink-0 bg-card border-t p-9 flex flex-col gap-8">' +
          '<div class="flex items-center gap-6 overflow-x-auto">' +
            AI_PROMPTS.map(p =>
              '<button type="button" onclick="handleAskAiPrompt(\'' + p + '\')" class="rounded-full bg-page px-12 py-4 type-standard-11 text-primary shrink-0">' + p + '</button>'
            ).join('') +
          '</div>' +
          DDMC.homeIndicator('bg-card') +
        '</div>'
      );
    }

    function renderSheets() {
      document.getElementById('app-sheets').innerHTML =
        '<div id="nutrition-sheet" class="ddmc-sheet-backdrop" data-open="false" onclick="if(event.target===this)DDMC.closeSheet()">' +
          '<div class="ddmc-sheet-panel" data-height="auto">' +
            '<div class="ddmc-sheet-header border-b"><span class="type-header-16 text-primary">本道菜谱营养估算（每份）</span><button type="button" class="ddmc-sheet-close" onclick="DDMC.closeSheet()" aria-label="关闭">' + DDMC.icon('Sheet Close', 24) + '</button></div>' +
            '<div class="ddmc-sheet-body p-12 bg-card flex flex-col gap-9">' +
              '<div class="grid grid-cols-2 gap-8">' +
                SCENE_CONFIG.nutrition.map(n => (
                  '<div class="bg-page rounded-8 p-12 flex flex-col gap-4">' +
                    '<span class="type-standard-11 text-tertiary">' + n.name + '</span>' +
                    '<span class="type-header-16 text-primary">' + n.val + '</span>' +
                    '<span class="type-standard-10 text-brand">占每日参考值 ' + n.pct + '</span>' +
                  '</div>'
                )).join('') +
              '</div>' +
            '</div>' +
            DDMC.homeIndicator('bg-card') +
          '</div>' +
        '</div>';
    }

    function renderView(openSheetId) {
      const summary = calcCheckedSummary();
      const root = document.getElementById('app-root');
      if (state.mode === 'ai') {
        root.innerHTML = renderAiButlerView();
      } else {
        root.innerHTML =
          '<div class="ddmc-page-scroll bg-page flex flex-col gap-9">' +
            renderBlockRecipeCover() +
            renderBlockRecipeMeta() +
            renderBlockIngredientChecklist(summary) +
            renderBlockCookingSteps() +
          '</div>' +
          '<div data-ddmc-block="RecipeBuyBar" class="shrink-0 bg-card border-t px-12 py-6 flex items-center justify-between gap-12">' +
            '<div class="flex flex-col">' +
              '<span class="type-standard-11 text-tertiary">已选 ' + summary.count + ' 样食材' + (state.boughtCount > 0 ? ' · 已加购' + state.boughtCount + '件' : '') + '</span>' +
              DDMC.price(summary.total, { size: 'card' }) +
            '</div>' +
            '<button type="button" onclick="handleBuyAllIngredients()" ' + (summary.count === 0 ? 'disabled' : '') + ' class="ddmc-btn ddmc-btn--primary ddmc-btn--xlarge flex-1">一键买齐食材(' + summary.count + ')</button>' +
          '</div>' +
          DDMC.homeIndicator('bg-card');
      }
      renderSheets();
      if (openSheetId) setTimeout(() => DDMC.openSheet(openSheetId), 30);
    }

    DDMC.setupPrototype({
      states: {
        recipeDetail:     { label: '灵魂菜谱详情态' },
        ingredientCustom: { label: '自定义勾选食材重算态' },
        aiButler:         { label: 'AI饮食管家配菜对话态' },
        nutritionSheet:   { label: '营养成分明细展开态' }
      },
      onRender(stateName) {
        resetByStateName(stateName);
        renderView(stateName === 'nutritionSheet' ? 'nutrition-sheet' : '');
      }
    });
