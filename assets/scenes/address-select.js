    // =========================================================================
    // 场景母版：address-select（选择收货地址 · 定位搜索 + 常用/不可配送分区 + 新增地址）
    // 对应 Figma：选择收货地址 (25699:55933) & ddmc-ds address-select
    // 三段式结构：1. 数据配置区 → 2. 状态机与交互区 → 3. 独立楼层渲染区
    // =========================================================================

    // 【第 1 段：场景数据与文案配置区】
    const SCENE_CONFIG = {
      title: '选择收货地址',
      city: '上海市',
      currentLocation: {
        title: '张江科学之门东塔',
        subtitle: '上海市浦东新区中环路 888 号 · 距张江前置仓 650m'
      },
      nearbyList: [
        { id: 'near-1', title: '叮咚买菜总部园区', subtitle: '上海市浦东新区育才路 98 号' },
        { id: 'near-2', title: '长泰广场西区', subtitle: '上海市浦东新区祖冲之路 1239 弄' },
        { id: 'near-3', title: '张江高科地铁站', subtitle: '上海市浦东新区松涛路 696 号' }
      ]
    };

    const INITIAL_SAVED = [
      { id: 'addr-1', title: '张江创意工坊·集镇站', detail: '浦东新区申江路5005号', contact: '王先生 188****8888', tags: ['默认', '公司'], disabled: false },
      { id: 'addr-2', title: '张江科学之门公寓', detail: '8号楼 808 室', contact: '王先生 188****8888', tags: ['家'], disabled: false },
      { id: 'addr-3', title: '上海迪士尼度假区', detail: '入口游客服务中心', contact: '王先生 188****8888', tags: ['暂未开通'], disabled: true }
    ];

    // 【第 2 段：状态机与交互事件区】
    let state = {
      selectedId: 'addr-1',
      keyword: '',
      saved: INITIAL_SAVED.map(a => ({ ...a })),
      relocated: false,
      newTitle: '紫竹国际大厦',
      newDetail: 'B座 1203 室',
      newContact: '李女士 139****6688',
      newTag: '公司'
    };

    function resetByStateName(stateName) {
      DDMC.closeSheet();
      state = {
        selectedId: stateName === 'homeSelected' ? 'addr-2' : 'addr-1',
        keyword: stateName === 'searching' ? '张江' : '',
        saved: INITIAL_SAVED.map(a => ({ ...a })),
        relocated: false,
        newTitle: '紫竹国际大厦',
        newDetail: 'B座 1203 室',
        newContact: '李女士 139****6688',
        newTag: '公司'
      };
    }

    window.handleAddressSearch = function (val) {
      state.keyword = val;
      renderView();
    };

    /** 多页原型：选好地址就回到来的那一页，其他页面一起换 */
    function useAddress(target) {
      if (!target || !DDMC.hasPage('address-select')) return;
      DDMC.store.address = { title: target.title, detail: target.detail || target.subtitle || '' };
      DDMC.back('home');
    }

    window.handleSelectAddress = function (id) {
      const target = [...state.saved, ...SCENE_CONFIG.nearbyList].find(a => a.id === id);
      if (target && target.disabled) {
        DDMC.toast('该地址超出当前前置仓配送范围');
        return;
      }
      state.selectedId = id;
      renderView();
      DDMC.toast('已切换收货地址：' + (target ? target.title : '当前定位'));
      useAddress(target);
    };

    window.handleRelocate = function () {
      state.relocated = true;
      renderView();
      DDMC.toast('已更新当前定位：张江科学之门东塔');
    };

    window.handleAddNewAddress = function () {
      const title = (state.newTitle || '').trim();
      if (!title) {
        DDMC.toast('请填写小区或写字楼名称');
        return;
      }
      const newId = 'addr-' + Date.now();
      state.saved.unshift({
        id: newId,
        title: title,
        detail: state.newDetail || '门牌号待补',
        contact: state.newContact || '收件人',
        tags: [state.newTag],
        disabled: false
      });
      state.selectedId = newId;
      DDMC.closeSheet();
      renderView();
      DDMC.toast('新增地址成功并已设为当前配送地址');
      useAddress(state.saved[0]);
    };

    window.handleNewAddrField = function (field, val) {
      state[field] = val;
    };

    // 【第 3 段：独立楼层与半屏浮层渲染函数区】
    function renderBlockAddressHeader() {
      return (
        '<div data-ddmc-block="AddressHeader" class="shrink-0 bg-card flex flex-col border-b">' +
          DDMC.statusBar('dark') +
          DDMC.navBar({
            appearance: 'standard',
            title: SCENE_CONFIG.title,
            onBackAttr: 'onclick="DDMC.back(\'home\', \'返回上一页\')"',
            rightText: '新增地址',
            onRightTextAttr: 'onclick="DDMC.openSheet(\'add-address-sheet\')"'
          }) +
          '<div class="flex items-center gap-8 px-12 pb-9 pt-4">' +
            '<span class="flex items-center gap-2 type-header-14 text-primary shrink-0">' +
              SCENE_CONFIG.city + DDMC.icon('Down 2', 12, 'icon-secondary') +
            '</span>' +
            '<div class="flex flex-1 items-center gap-6 rounded-full bg-page px-12" style="height:var(--search-bar-input-height);">' +
              DDMC.icon('Search', 16, 'icon-tertiary') +
              '<input type="text" value="' + state.keyword + '" oninput="handleAddressSearch(this.value)" placeholder="输入小区、写字楼或街道名称" class="flex-1 bg-transparent type-standard-12 text-primary" />' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockAddressSectionList() {
      const kw = state.keyword.trim();
      const savedList = kw ? state.saved.filter(a => a.title.includes(kw) || a.detail.includes(kw)) : state.saved;
      const nearbyList = kw ? SCENE_CONFIG.nearbyList.filter(a => a.title.includes(kw) || a.subtitle.includes(kw)) : SCENE_CONFIG.nearbyList;

      return (
        '<div data-ddmc-block="AddressSectionList" class="p-9 flex flex-col gap-9">' +
          '<div class="bg-card rounded-card p-12 flex flex-col gap-8">' +
            '<div class="flex items-center justify-between">' +
              '<span class="type-standard-12 text-tertiary">当前定位</span>' +
              '<button type="button" onclick="handleRelocate()" class="flex items-center gap-4 type-header-12 text-brand">' +
                DDMC.icon('locate', 16, 'icon-brand') +
                '<span>' + (state.relocated ? '定位已更新' : '重新定位') + '</span>' +
              '</button>' +
            '</div>' +
            '<div class="flex flex-col gap-3">' +
              '<span class="type-header-14 text-primary">' + SCENE_CONFIG.currentLocation.title + '</span>' +
              '<span class="type-standard-11 text-tertiary">' + SCENE_CONFIG.currentLocation.subtitle + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="bg-card rounded-card p-12 flex flex-col gap-9">' +
            '<span class="type-standard-12 text-tertiary">我的收货地址</span>' +
            savedList.map(a => {
              const selected = state.selectedId === a.id;
              return (
                '<button type="button" aria-pressed="' + selected + '" onclick="handleSelectAddress(\'' + a.id + '\')" class="flex items-start justify-between gap-9 pb-9 border-b text-left w-full">' +
                  '<div class="flex flex-col gap-4 flex-1 min-w-0">' +
                    '<div class="flex items-center gap-4 flex-wrap">' +
                      a.tags.map(t => (
                        '<span class="px-4 py-2 rounded-3 type-header-10 ' + (t === '暂未开通' ? 'bg-page text-disabled' : (t === '默认' ? 'bg-brand text-inverse' : 'bg-brand-subtle text-brand')) + '">' + t + '</span>'
                      )).join('') +
                      '<span class="type-header-14 ' + (a.disabled ? 'text-disabled' : 'text-primary') + ' truncate">' + a.title + '</span>' +
                    '</div>' +
                    '<span class="type-standard-12 ' + (a.disabled ? 'text-disabled' : 'text-secondary') + '">' + a.detail + '</span>' +
                    '<span class="type-standard-11 text-tertiary">' + a.contact + '</span>' +
                  '</div>' +
                  '<span class="shrink-0 mt-3">' +
                    (a.disabled ? '' : DDMC.icon(selected ? 'circle-Check' : 'Check 1', 24, selected ? 'icon-brand' : 'icon-tertiary')) +
                  '</span>' +
                '</button>'
              );
            }).join('') +
          '</div>' +
          '<div class="bg-card rounded-card p-12 flex flex-col gap-9">' +
            '<span class="type-standard-12 text-tertiary">附近推荐地址</span>' +
            nearbyList.map(n => (
              '<button type="button" aria-pressed="' + (state.selectedId === n.id) + '" onclick="handleSelectAddress(\'' + n.id + '\')" class="flex items-center justify-between gap-8 pb-8 border-b text-left w-full">' +
                '<div class="flex flex-col gap-3 min-w-0">' +
                  '<span class="type-header-14 text-primary truncate">' + n.title + '</span>' +
                  '<span class="type-standard-11 text-tertiary truncate">' + n.subtitle + '</span>' +
                '</div>' +
                (state.selectedId === n.id ? DDMC.icon('circle-Check', 24, 'icon-brand') : DDMC.icon('Right 2', 16, 'icon-tertiary')) +
              '</button>'
            )).join('') +
          '</div>' +
        '</div>'
      );
    }

    function renderSheets() {
      document.getElementById('app-sheets').innerHTML =
        '<div id="add-address-sheet" class="ddmc-sheet-backdrop" data-open="false" onclick="if(event.target===this)DDMC.closeSheet()">' +
          '<div class="ddmc-sheet-panel" data-height="auto">' +
            '<div class="ddmc-sheet-header border-b"><span class="type-header-16 text-primary">新增收货地址</span><button type="button" class="ddmc-sheet-close" onclick="DDMC.closeSheet()" aria-label="关闭">' + DDMC.icon('Sheet Close', 24) + '</button></div>' +
            '<div class="ddmc-sheet-body p-16 flex flex-col gap-9 bg-card">' +
              '<div class="flex flex-col gap-4">' +
                '<span class="type-standard-12 text-secondary">小区 / 写字楼</span>' +
                '<input type="text" value="' + state.newTitle + '" oninput="handleNewAddrField(\'newTitle\', this.value)" class="rounded-8 bg-page px-12 py-8 type-standard-14 text-primary border border-default" />' +
              '</div>' +
              '<div class="flex flex-col gap-4">' +
                '<span class="type-standard-12 text-secondary">楼号 / 门牌号</span>' +
                '<input type="text" value="' + state.newDetail + '" oninput="handleNewAddrField(\'newDetail\', this.value)" class="rounded-8 bg-page px-12 py-8 type-standard-14 text-primary border border-default" />' +
              '</div>' +
              '<div class="flex flex-col gap-4">' +
                '<span class="type-standard-12 text-secondary">收货人及手机号</span>' +
                '<input type="text" value="' + state.newContact + '" oninput="handleNewAddrField(\'newContact\', this.value)" class="rounded-8 bg-page px-12 py-8 type-standard-14 text-primary border border-default" />' +
              '</div>' +
              '<button type="button" onclick="handleAddNewAddress()" class="ddmc-btn ddmc-btn--solid ddmc-btn--xxlarge ddmc-btn--full mt-6">保存并使用地址</button>' +
            '</div>' +
            DDMC.homeIndicator('bg-card') +
          '</div>' +
        '</div>';
    }

    function renderView(openSheetId) {
      document.getElementById('app-root').innerHTML =
        renderBlockAddressHeader() +
        '<div class="ddmc-page-scroll bg-page">' +
          renderBlockAddressSectionList() +
        '</div>' +
        DDMC.homeIndicator('bg-page');

      renderSheets();
      if (openSheetId) setTimeout(() => DDMC.openSheet(openSheetId), 30);
    }

    DDMC.setupPrototype({
      states: {
        default:      { label: '默认地址选中态' },
        homeSelected: { label: '切换家庭地址态' },
        searching:    { label: '关键词搜索地址态' },
        addSheet:     { label: '新增地址半屏态' }
      },
      onRender(stateName) {
        resetByStateName(stateName);
        renderView(stateName === 'addSheet' ? 'add-address-sheet' : '');
      },
      onShow() {
        const current = DDMC.store.address && state.saved.find(a => a.title === DDMC.store.address.title);
        if (current) state.selectedId = current.id;
        renderView();
      }
    });
