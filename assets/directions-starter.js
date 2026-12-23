    // 布局方向稿：低保真线框，只比较「先看到什么、怎么完成任务」，不比较颜色和图片。
    // 三个方向的第一个楼层必须不同；文案、价格、时间写真实内容。写法见 references/04-directions-and-review.md
    const PAGE_TASK = '【待填】用户打开这一页，最想马上完成的一件事';
    const DIRECTIONS = {
      a: { name: '【待填】方向名', lead: '【待填】第一眼看到什么', fit: '【待填】适合什么人或什么时候', cost: '【待填】要付出的代价', recommended: true,
        blocks: [
          { type: 'rows', title: '【待填】楼层标题', items: ['主文案|副文案|按钮'] }
        ], bar: ['左侧说明', '主按钮'] },
      b: { name: '【待填】方向名', lead: '【待填】第一眼看到什么', fit: '【待填】适合什么人或什么时候', cost: '【待填】要付出的代价',
        blocks: [
          { type: 'photo', title: '【待填】楼层标题', height: 220 }
        ] },
      c: { name: '【待填】方向名', lead: '【待填】第一眼看到什么', fit: '【待填】适合什么人或什么时候', cost: '【待填】要付出的代价',
        blocks: [
          { type: 'grid', title: '【待填】楼层标题', cols: 3, items: ['主文案|副文案'] }
        ] }
    };

    // ==== 以下不用改 ====（只做两个方向时，删掉最后 states 里的 c 那一行）
    const grey = (style, text = '') => '<div class="bg-page rounded-6 flex items-center justify-center shrink-0 text-center type-standard-12 text-tertiary" style="' + style + '">' + text + '</div>';
    const words = item => { const [main, sub = '', action = ''] = item.split('|'); return { main, sub, action }; };
    const caption = ({ main, sub }) =>
      '<div class="min-w-0 flex-1 flex flex-col gap-2"><span class="type-standard-14 text-primary">' + main + '</span>' +
      (sub ? '<span class="type-standard-12 text-tertiary">' + sub + '</span>' : '') + '</div>';
    const action = text => text ? '<span class="shrink-0 rounded-full border border-button px-9 py-4 type-standard-12 text-primary">' + text + '</span>' : '';
    const tile = (item, height) => '<div class="min-w-0 flex flex-col gap-4">' + grey('width:100%;height:' + height + 'px') + caption(words(item)) + '</div>';
    const columns = (count, body) => '<div class="grid gap-9" style="grid-template-columns:repeat(' + count + ',minmax(0,1fr));">' + body + '</div>';

    // 楼层类型：photo 大图 / tabs 切换 / rows 列表 / grid 宫格 / lane 横滑 / feed 双列 / text 文字 / custom 自己写 html（地图、日历、进度等）
    const BLOCKS = {
      photo: b => grey('width:100%;height:' + (b.height || 160) + 'px', '图'),
      tabs: b => '<div class="flex gap-16 overflow-hidden">' + b.items.map((text, i) => '<span class="shrink-0 whitespace-nowrap ' + (i ? 'type-standard-14 text-tertiary' : 'type-header-14 text-primary') + '">' + text + '</span>').join('') + '</div>',
      rows: b => b.items.map(item => '<div class="flex items-center gap-9">' + grey('width:64px;height:64px') + caption(words(item)) + action(words(item).action) + '</div>').join(''),
      grid: b => columns(b.cols || 4, b.items.map(item => tile(item, b.height || 56)).join('')),
      lane: b => '<div class="flex gap-9 overflow-hidden">' + b.items.map(item => '<div class="shrink-0" style="width:112px;">' + tile(item, b.height || 112) + '</div>').join('') + '</div>',
      feed: b => columns(2, b.items.map(item => tile(item, b.height || 150)).join('')),
      text: b => b.items.map(item => '<div class="flex items-center gap-9">' + caption(words(item)) + action(words(item).action) + '</div>').join(''),
      custom: b => b.html
    };
    const block = b =>
      '<div data-ddmc-block="Direction-' + b.type + '" class="bg-card rounded-card p-12 flex flex-col gap-9">' +
        (b.title ? '<div class="type-header-16 text-primary">' + b.title + '</div>' : '') + BLOCKS[b.type](b) +
      '</div>';
    const screen = (d, back) =>
      '<div class="flex flex-col w-full h-full bg-page">' +
        '<div class="bg-card shrink-0">' + DDMC.statusBar('dark') + DDMC.navBar({ title: document.title.split(' · ')[0], onBackAttr: back }) + '</div>' +
        '<div class="ddmc-page-scroll p-9 flex flex-col gap-9">' + d.blocks.map(block).join('') + '</div>' +
        (d.bar ? '<div class="bg-card border-t shrink-0 px-12 py-8 flex items-center gap-12"><span class="flex-1 type-standard-14 text-secondary">' + d.bar[0] + '</span><span class="rounded-full px-24 py-12 type-header-14 text-inverse" style="background-color:var(--color-text-secondary);">' + d.bar[1] + '</span></div>' : '') +
        DDMC.homeIndicator('bg-card') +
      '</div>';
    const fact = (label, text) => '<div class="flex gap-6 type-paragraph-12"><span class="shrink-0 text-tertiary">' + label + '</span><span class="min-w-0 text-primary">' + text + '</span></div>';
    const compare = () =>
      '<div data-ddmc-block="DirectionCompare" class="ddmc-page-scroll bg-page flex flex-col">' + DDMC.statusBar('dark') +
        '<div class="px-12 pb-9 type-paragraph-14 text-secondary">' + PAGE_TASK + '</div>' +
        '<div class="px-9 pb-12 flex flex-col gap-9">' + Object.entries(DIRECTIONS).map(([key, d]) =>
          '<button type="button" data-direction="' + key + '" onclick="DDMC.setState(\'' + key + '\')" class="bg-card rounded-card p-9 flex gap-12 text-left">' +
            '<div class="shrink-0 rounded-6 border overflow-hidden" style="width:98px;height:200px;" aria-hidden="true"><div style="width:390px;height:800px;transform:scale(0.25);transform-origin:0 0;">' + screen(d, '') + '</div></div>' +
            '<div class="min-w-0 flex-1 flex flex-col gap-6">' +
              '<div class="flex items-center gap-6"><span class="type-header-16 text-primary">' + key.toUpperCase() + ' ' + d.name + '</span>' +
                (d.recommended ? '<span class="shrink-0 rounded-3 px-4 py-2 type-standard-10 text-inverse" style="background-color:var(--color-text-secondary);">推荐</span>' : '') + '</div>' +
              fact('先看到', d.lead) + fact('适合', d.fit) + fact('代价', d.cost) +
            '</div>' +
          '</button>').join('') +
        '</div>' +
      '</div>';

    DDMC.setupPrototype({
      states: {
        compare: { label: '方向对比' },
        a: { label: 'A ' + DIRECTIONS.a.name },
        b: { label: 'B ' + DIRECTIONS.b.name },
        c: { label: 'C ' + DIRECTIONS.c.name }
      },
      onRender(stateName) {
        document.getElementById('app-root').innerHTML = stateName === 'compare' ? compare() : screen(DIRECTIONS[stateName], 'onclick="DDMC.setState(\'compare\')"');
      }
    });
