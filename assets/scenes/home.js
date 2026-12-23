    // =========================================================================
    // 场景母版：home（改版首页主频道 · 1:1 还原 ddmc-ds home-v2 视觉与交互）
    // 对应 Figma：首页-改版 (27209:31158) / 首页-上滑后 (25699:12513) / 金刚位左滑 (25699:15296) / 优惠券皮肤一 / 超级品牌周 / 选择地址 (25699:55933)
    // 三段式结构：1. 数据配置与内置矢量资产区 → 2. 状态机与真实交互区 → 3. 独立楼层与弹层渲染区
    // =========================================================================

    // 【第 1 段：场景数据与 ddmc-ds 官方矢量图形资产区】
    const HOME_ASSETS = {
      // home-v2 顶栏薄荷绿氛围底图 + 右上微光爱心（直接内联 SVG，同步渲染零解码闪烁）
      heroBgSvg:
        '<svg width="390" height="268" viewBox="0 0 390 268" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" class="w-full h-full">' +
          '<rect width="390" height="268" fill="url(#hv2g0)"/>' +
          '<path d="M361.2 11C359.7 10.1 357.5 9 357.5 9C345.3 3.3 331.7 6.9 323.2 15.8C323.2 15.8 312.8 25.6 308.9 43.4C305 25.6 294.6 15.8 294.6 15.8C286.1 6.9 272.5 3.3 260.4 9C260.4 9 258.2 10.1 256.6 11C245.5 18.2 241.2 31.4 244 43.3C246.6 54.6 253.6 59.5 258.9 64.9C270.9 77.1 300.9 105.8 303.6 108C305.3 109.6 307 110.2 308.9 110.2C310.8 110.2 312.5 109.6 314.2 108C316.9 105.8 346.9 77.1 358.9 64.9C364.2 59.5 371.2 54.6 373.8 43.3C376.6 31.4 372.3 18.2 361.2 11Z" fill="url(#hv2g1)" fill-opacity="0.16"/>' +
          '<defs>' +
            '<linearGradient id="hv2g0" x1="195" y1="0" x2="195" y2="268" gradientUnits="userSpaceOnUse">' +
              '<stop offset="0" stop-color="#E4FFE0"/>' +
              '<stop offset="0.58" stop-color="#E2FFDC"/>' +
              '<stop offset="1" stop-color="#E0FFDA" stop-opacity="0"/>' +
            '</linearGradient>' +
            '<linearGradient id="hv2g1" x1="352" y1="86" x2="197" y2="-37" gradientUnits="userSpaceOnUse">' +
              '<stop stop-color="#0BED5B"/>' +
              '<stop offset="0.77" stop-color="#09DB52" stop-opacity="0.22"/>' +
              '<stop offset="1" stop-color="#07CB4B" stop-opacity="0"/>' +
            '</linearGradient>' +
          '</defs>' +
        '</svg>',
      // 上滑吸顶左侧配送图标（绿底小车/叮咚配送标）
      deliveryIcon: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        '<path d="M8 2.2C5.2 2.2 3.2 4.3 3.2 7.1V10.6C3.2 11.4 3.8 12 4.6 12H11.4C12.2 12 12.8 11.4 12.8 10.6V7.1C12.8 4.3 10.8 2.2 8 2.2Z" fill="#00B740"/>' +
        '<circle cx="8" cy="2.1" r="1.1" fill="#00B740"/>' +
        '<path d="M5.6 12.6C5.6 13.3 6.2 13.8 6.9 13.8H9.1C9.8 13.8 10.4 13.3 10.4 12.6H5.6Z" fill="#00B740"/>' +
        '<circle cx="6.2" cy="7.4" r="0.8" fill="#FFFFFF"/><circle cx="9.8" cy="7.4" r="0.8" fill="#FFFFFF"/>' +
      '</svg>',
      // 搜索栏左侧 32×32 炫彩 AI 球（还原 SearchBar ai-circle + ai-glyph + ai-spark）
      aiOrb: '<svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        '<defs>' +
          '<linearGradient id="aiBg" x1="4" y1="2" x2="28" y2="30" gradientUnits="userSpaceOnUse">' +
            '<stop offset="0" stop-color="#19D9FF"/>' +
            '<stop offset="0.45" stop-color="#2952FF"/>' +
            '<stop offset="0.78" stop-color="#8A2EFF"/>' +
            '<stop offset="1" stop-color="#FF47D8"/>' +
          '</linearGradient>' +
          '<radialGradient id="aiGlow" cx="25%" cy="22%" r="65%">' +
            '<stop offset="0" stop-color="#70FFFF" stop-opacity="0.75"/>' +
            '<stop offset="1" stop-color="#2336FF" stop-opacity="0"/>' +
          '</radialGradient>' +
        '</defs>' +
        '<circle cx="16" cy="16" r="15" fill="url(#aiBg)"/>' +
        '<circle cx="16" cy="16" r="15" fill="url(#aiGlow)"/>' +
        '<circle cx="16" cy="16" r="14.5" stroke="#FFFFFF" stroke-opacity="0.38" stroke-width="1"/>' +
        '<path d="M8.8 22.8C8.8 22.8 14.5 16.4 23.6 16.9" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="2.1" stroke-linecap="round"/>' +
        '<path d="M14.4 9.7C14.8 9.7 15.1 9.9 15.3 10.3L19.9 21C20 21.4 19.8 21.8 19.4 21.8H18.4C18 21.8 17.7 21.6 17.6 21.2L16 17.5C13.6 18.2 12.1 19.2 11.2 20L10 21.3C9.8 21.6 9.5 21.8 9.2 21.8H8.2C7.8 21.8 7.5 21.4 7.7 21L12.3 10.3C12.5 9.9 12.8 9.7 13.2 9.7H14.4ZM22.2 13.8C22.7 13.8 23 14.1 23 14.5V21C23 21.4 22.7 21.8 22.2 21.8H21.5C21.1 21.8 20.8 21.4 20.8 21V14.5C20.8 14.1 21.1 13.8 21.5 13.8H22.2ZM11.9 17C12.8 16.5 13.9 16 15.1 15.6L13.8 12.5L11.9 17ZM21.5 8.6C21.6 8.3 22.1 8.3 22.2 8.6L22.5 9.6C22.6 9.8 22.8 10 23 10.1L24 10.4C24.3 10.5 24.3 11 24 11.1L23 11.5C22.8 11.6 22.6 11.7 22.5 12L22.2 12.9C22.1 13.3 21.6 13.3 21.5 12.9L21.1 12C21 11.7 20.9 11.6 20.6 11.5L19.7 11.1C19.3 11 19.3 10.5 19.7 10.4L20.6 10.1C20.9 10 21 9.8 21.1 9.6L21.5 8.6Z" fill="#FFFFFF"/>' +
      '</svg>',
      // 右上角 24×24「免费菜」三层福利中心图标（还原 HomeHeaderActions welfare）
      welfareIcon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        '<circle cx="12" cy="12" r="11.5" fill="#F2FBF5"/>' +
        '<path d="M5 10.2C5.2 7.8 7 6.8 9.2 6.8C11.4 6.8 12.6 8.4 12.4 10.6C12.2 12.8 10.4 13.6 8.4 13.5C6.2 13.4 4.8 12.2 5 10.2Z" fill="#FFE252"/>' +
        '<path d="M10.4 11.6C10.2 8.8 12 6.2 14.8 5.6C17.4 5 19.4 7.2 19 10.2C18.6 12.8 16.4 13.8 13.8 13.6C11.8 13.5 10.5 12.6 10.4 11.6Z" fill="#52C44B"/>' +
        '<path d="M12.2 11.2C13 8.8 15.2 7.4 17.2 7.5C15.5 8.2 13.8 9.8 13 11.8Z" fill="#FFFFFF" fill-opacity="0.85"/>' +
        '<rect x="3" y="12.2" width="18" height="9.4" rx="2.4" fill="url(#wfBag)"/>' +
        '<defs><linearGradient id="wfBag" x1="3" y1="17" x2="21" y2="17" gradientUnits="userSpaceOnUse"><stop stop-color="#128840"/><stop offset="1" stop-color="#0B6B4A"/></linearGradient></defs>' +
      '</svg>',
      // 频道 Tab 激活态绿色微笑弧线指示器（还原 home-header tab-indicator.svg）
      tabSmile: '<svg width="19" height="5" viewBox="0 0 19 5" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        '<path d="M1.5 1.5C1.5 1.5 3.72 3.5 9.5 3.5C15.28 3.5 17.5 1.5 17.5 1.5" stroke="#00B740" stroke-width="3" stroke-linecap="round"/>' +
      '</svg>',
      // 今日疯抢品牌标题（含橙红渐变闪电，字体随主题色适配）
      frenzyTitle: '<svg width="64" height="22" viewBox="0 0 64 22" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        '<text x="0" y="16.5" fill="currentColor" font-family="PingFang SC,-apple-system,sans-serif" font-size="15.5" font-weight="800" letter-spacing="0.2">今日疯抢</text>' +
        '<path d="M39.9 8.2C40.2 7.9 40.7 8.3 40.5 8.7L39.1 11.4L40.6 12C40.9 12.1 41 12.5 40.7 12.7L37.9 15L36.5 16.2C36.2 16.4 35.7 16.1 35.9 15.7L37.2 12.8L35.8 12.3C35.5 12.2 35.4 11.8 35.7 11.6L38.5 9.3L39.9 8.2Z" fill="url(#fzBolt)"/>' +
        '<defs><linearGradient id="fzBolt" x1="35.5" y1="16.5" x2="41.5" y2="8" gradientUnits="userSpaceOnUse"><stop stop-color="#FF2828"/><stop offset="1" stop-color="#FFA620"/></linearGradient></defs>' +
      '</svg>',
      // 绿卡皇冠微标（券弹窗绿卡专项券）
      vipCrown: '<svg width="15" height="12" viewBox="0 0 16 12" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        '<path d="M1.2 3.2L4.6 6L8 1.4L11.4 6L14.8 3.2L13.5 10.6H2.5L1.2 3.2Z" fill="#F2C864"/>' +
        '<path d="M5.8 7.1L7.3 8.8L10.3 5.2" stroke="#0C7E3B" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>'
    };

    function buildFlipCardSvg(balance) {
      return (
        '<svg width="68" height="64" viewBox="0 0 68 64" fill="none" xmlns="http://www.w3.org/2000/svg">' +
          '<defs>' +
            '<linearGradient id="fcBg" x1="0" y1="0" x2="68" y2="64" gradientUnits="userSpaceOnUse"><stop stop-color="#FFF5F5"/><stop offset="1" stop-color="#FFE6E6"/></linearGradient>' +
            '<linearGradient id="fcFrame" x1="34" y1="4" x2="34" y2="60" gradientUnits="userSpaceOnUse"><stop stop-color="#FF8F2E"/><stop offset="0.45" stop-color="#FF3133"/><stop offset="1" stop-color="#FF1E56"/></linearGradient>' +
          '</defs>' +
          '<rect width="68" height="64" rx="8" fill="url(#fcBg)"/>' +
          '<path d="M8 15L14 13V55L10 52L8 15Z" fill="#FF7B85" fill-opacity="0.55"/>' +
          '<path d="M60 15L54 13V55L58 52L60 15Z" fill="#FF7B85" fill-opacity="0.55"/>' +
          '<rect x="13" y="5" width="42" height="54" rx="8" fill="#FFF9EA" stroke="url(#fcFrame)" stroke-width="3.2"/>' +
          '<circle cx="13" cy="36" r="3" fill="#FFE6E6"/>' +
          '<circle cx="55" cy="36" r="3" fill="#FFE6E6"/>' +
          '<line x1="25" y1="36" x2="43" y2="36" stroke="#F5D3A8" stroke-width="1" stroke-linecap="round"/>' +
          '<text x="34" y="28" text-anchor="middle" fill="#FF3133" font-family="DdmcSans,PingFang SC,sans-serif" font-size="15" font-weight="700">¥' + balance + '</text>' +
          '<text x="34" y="49" text-anchor="middle" fill="#D9443A" font-family="PingFang SC,sans-serif" font-size="9" font-weight="500">余额</text>' +
        '</svg>'
      );
    }

    const SCENE_CONFIG = {
      searchHotWord: '有机鸡蛋',
      scrolledHotWord: '母亲节鲜花',
      hotSearches: ['有机鸡蛋', '丹东草莓', '基围虾', '黄油可颂', '鲜嫩茼蒿', '云南蓝莓'],
      deliveryText: '可约09:30配送',
      promptText: '今日满减已就绪，去精选好物看看',
      outingBannerImage: DDMC.media('home-outing-banner'),
      addresses: [
        { id: 'a1', title: '张江创意工坊·集镇站', detail: '浦东新区申江路5005号 · 29分钟达', tag: '公司' },
        { id: 'a2', title: '静安嘉里中心 2号楼', detail: '南京西路1266号 · 28分钟达', tag: '常用' },
        { id: 'a3', title: '仁恒河滨花园 18栋', detail: '长宁区水城南路 · 30分钟达', tag: '家' }
      ],
      channelTabs: [
        { key: 'recommend', label: '推荐', page: 'home', feedTab: 'all', hint: '每日严选时令生鲜' },
        { key: 'newArrivals', label: '新品', page: 'promo-venue', feedTab: 'fresh', hint: '本周上新 · 产地直发尝鲜' },
        { key: 'qualityLove', label: '品质之爱', page: 'quality-love', feedTab: 'brand', hint: '7+1品控 · 配料干净更安心' },
        { key: 'supermarket', label: '超市', page: 'supermarket', feedTab: 'all', hint: '日用百货与休闲酒饮一站达' },
        { key: 'ranking', label: '榜单', page: 'search-result', feedTab: 'brand', hint: '全城复购口碑 TOP 榜' },
        { key: 'freshWeekly', label: '鲜周刊', page: 'recipe-ai', feedTab: 'fresh', hint: '当季食谱与应季寻鲜灵感' }
      ],
      // 三行双屏金刚位：第一页前 2 行 48px 主类目 + 第 3 行 38px 圆形特色场景；第二页全部 15 格 38px 圆形场景
      iconGridPages: [
        [
          { label: '菜豆制品', image: DDMC.media('cat-veg'), badge: '', small: false },
          { label: '肉禽蛋', image: DDMC.media('cat-meat'), badge: '', small: false },
          { label: '水产海鲜', image: DDMC.media('cat-seafood'), badge: '鲜活', small: false },
          { label: '水果鲜花', image: DDMC.media('cat-fruit'), badge: '', small: false },
          { label: '乳品烘焙', image: DDMC.media('cat-dairy'), badge: '', small: false },
          { label: '快手菜', image: DDMC.media('cat-quick'), badge: '', small: false },
          { label: '速食冻品', image: DDMC.media('cat-frozen'), badge: '', small: false },
          { label: '粮油调味', image: DDMC.media('cat-grain'), badge: '', small: false },
          { label: '酒水饮料', image: DDMC.media('cat-drink'), badge: '', small: false },
          { label: '火锅到家', image: DDMC.media('cat-hotpot'), badge: '', small: false },
          { label: '一日五餐', image: DDMC.media('home-tab-5'), badge: '', small: true },
          { label: '滋补好物', image: DDMC.media('home-tab-1'), badge: '热卖', small: true },
          { label: '宝妈严选', image: DDMC.media('home-tab-4'), badge: '安心', small: true },
          { label: '一周一花', image: DDMC.media('strawberry'), badge: '', small: true },
          { label: '日日鲜', image: DDMC.media('home-tab-2'), badge: '', small: true }
        ],
        [
          { label: '清凉一夏', image: DDMC.media('orange'), badge: '', small: true },
          { label: '熟食卤味', image: DDMC.media('cat-deli'), badge: '', small: true },
          { label: '冰品酒饮', image: DDMC.media('cart-soda'), badge: '冰镇', small: true },
          { label: '一周一花', image: DDMC.media('strawberry'), badge: '', small: true },
          { label: '营养早餐', image: DDMC.media('bakery'), badge: '', small: true },
          { label: '澳洲直达', image: DDMC.media('home-tab-3'), badge: '', small: true },
          { label: '有机生活', image: DDMC.media('greens'), badge: '', small: true },
          { label: '品质之爱', image: DDMC.media('home-tab-4'), badge: '', small: true },
          { label: '日用百货', image: DDMC.media('cat-clean'), badge: '', small: true },
          { label: '方便食品', image: DDMC.media('cat-frozen'), badge: '', small: true },
          { label: '一日五餐', image: DDMC.media('home-tab-5'), badge: '', small: true },
          { label: '滋补好物', image: DDMC.media('home-tab-1'), badge: '', small: true },
          { label: '叮咚出品', image: DDMC.media('enoki'), badge: '', small: true },
          { label: '舌尖老广', image: DDMC.media('shrimp'), badge: '', small: true },
          { label: '全部分类', image: DDMC.media('cat-veg'), badge: '', small: true }
        ]
      ],
      frenzySession: '14点场',
      frenzySubtitle: '金秋甜柚 低至¥2.8/个',
      frenzyItems: [
        { id: 'hf1', title: '鲜活青壳基围虾 约250g/份', benefit: '鲜活直达 | 虾肉紧实清甜', price: '19.9', originalPrice: '24.9', unit: '/份', image: DDMC.media('shrimp') },
        { id: 'hf2', title: '保萝工坊黄油可颂 4只装', benefit: '动物黄油起酥 | 每日现烤', price: '9.9', originalPrice: '14.8', unit: '/袋', image: DDMC.media('bakery') },
        { id: 'hf3', title: '崇明有机鸡毛菜 300g', benefit: '有机基地直采 | 鲜嫩无筋', price: '4.9', originalPrice: '6.9', unit: '/份', image: DDMC.media('greens') },
        { id: 'hf4', title: '有机千禧小番茄 500g', benefit: '自然熟透 | 酸甜爆汁', price: '9.9', originalPrice: '15.8', unit: '/盒', image: DDMC.media('cherry-tomato') }
      ],
      feedTabs: [
        { key: 'all', label: '猜你喜欢', sub: '精选推荐' },
        { key: 'fresh', label: '时令新品', sub: '产地直采' },
        { key: 'brand', label: '自有品牌', sub: '口碑爆款' }
      ],
      feedProducts: [
        {
          id: 'hp1', tab: 'fresh', cornerBadge: '', titleTag: '新品', star: true,
          title: '丹东红颜奶油草莓 约300g/盒', benefit: '大棚现摘 | 奶香浓郁爆汁',
          tags: [{ label: '今日达', tone: 'green' }, { label: '省5.9元', tone: 'save' }],
          orderCount: '2.1万人已下单',
          rankText: '时令草莓热销榜第1名',
          price: '20.9', originalPrice: '26.8', unit: '/盒', image: DDMC.media('strawberry')
        },
        {
          id: 'hp2', tab: 'brand', cornerBadge: '冰鲜', titleTag: '叮咚王牌', star: true,
          title: '原切安格斯眼肉牛排 200g', benefit: '谷饲120天 | 全批次检测',
          tags: [{ label: '省18元', tone: 'save' }, { label: '明日送达', tone: 'green' }],
          orderCount: '1.6万人已下单',
          rankText: '口碑牛排榜第2名',
          price: '39.9', originalPrice: '58.0', unit: '/份', image: DDMC.media('steak')
        },
        {
          id: 'hp3', tab: 'fresh', cornerBadge: '', titleTag: '趋势',
          title: '云南高山蓝莓 125g(18mm+)', benefit: '脆甜果粉足 | 冷链直达',
          tags: [{ label: '近14天低价', tone: 'pink' }, { label: '坏果包赔', tone: 'green' }],
          orderCount: '3.4万人已下单',
          rankText: '浆果复购榜第1名',
          price: '14.8', originalPrice: '21.9', unit: '/盒', image: DDMC.media('blueberry')
        },
        {
          id: 'hp4', tab: 'brand', cornerBadge: '鲜活', titleTag: '自营', star: true,
          title: '深海鲜活珍珠龙胆石斑鱼 500g', benefit: '现杀去鳞 | 肉质Q弹鲜甜',
          tags: [{ label: '死鱼包退', tone: 'green' }, { label: '省11.1元', tone: 'save' }],
          orderCount: '8900人已下单',
          rankText: '鲜活海产榜第1名',
          price: '36.9', originalPrice: '48.0', unit: '/条', image: DDMC.media('grouper')
        },
        {
          id: 'hp5', tab: 'fresh', cornerBadge: '', titleTag: '新品',
          title: '叮咚自产 鲜嫩茼蒿 300g', benefit: '叮咚基地 | 当日采摘现送',
          tags: [{ label: '今日达', tone: 'green' }],
          orderCount: '1.2万人已下单',
          rankText: '叶菜复购榜第1名',
          price: '5.9', originalPrice: '7.9', unit: '/把', image: DDMC.media('chrysanthemum')
        },
        {
          id: 'hp6', tab: 'brand', cornerBadge: '', titleTag: '宝妈严选', star: true,
          title: '散养无抗鲜鸡蛋 10枚', benefit: '可生食标准 | 谷物生态散养',
          tags: [{ label: '省3.0元', tone: 'save' }, { label: '安心溯源', tone: 'green' }],
          orderCount: '4.5万人已下单',
          rankText: '生态鲜蛋热销榜第1名',
          price: '12.9', originalPrice: '15.9', unit: '/盒', image: DDMC.media('egg')
        }
      ],
      coupons: [
        { id: 'c0', amount: '12', threshold: '满 109 元使用', title: '家常食材专享券', expiry: '有效期至 2026-08-31 23:59', member: false, hint: '' },
        { id: 'c1', amount: '8', threshold: '满 59 元使用', title: '8元绿卡专项券', expiry: '有效期至 2026-08-31 23:59', member: true, hint: '剩 3 天' },
        { id: 'c2', amount: '7', threshold: '满 49 元使用', title: '4元社群专享券', expiry: '有效期至 2026-08-31 23:59', member: false, hint: '剩 3 天' },
        { id: 'c3', amount: '3', threshold: '满 29 元使用', title: '3元社群专享券（限品类）', expiry: '有效期至 2026-12-31 23:59', member: false, hint: '' }
      ],
      promoProductIds: ['hp5', 'hf2', 'hp1'],
      messages: [
        { id: 'm1', tag: '优惠', title: '专属 ¥12 家常食材满减券已到账', time: '刚刚', unread: true },
        { id: 'm2', tag: '履约', title: '集镇站冷链运力充足，预计 29 分钟送达', time: '09:15', unread: false },
        { id: 'm3', tag: '上新', title: '丹东红颜奶油草莓今晨空运到仓', time: '昨天', unread: false }
      ],
      aiPrompts: [
        { label: '减脂轻食三餐', desc: '500大卡以内 · 鸡毛菜+鸡蛋+蓝莓', ids: ['hf3', 'hp6', 'hp3'] },
        { label: '周末海鲜大餐', desc: '基围虾+龙胆石斑鱼 · 29分钟鲜活达', ids: ['hf1', 'hp4'] },
        { label: '5分钟元气早餐', desc: '黄油可颂+奶油草莓+生态鲜蛋', ids: ['hf2', 'hp1', 'hp6'] }
      ]
    };

    const HOME_PRODUCTS = [...SCENE_CONFIG.frenzyItems, ...SCENE_CONFIG.feedProducts];

    // 【第 2 段：状态机与真实交互事件区】
    let state = {
      addressId: 'a1',
      activeChannel: 'recommend',
      scrolled: false,
      iconPage: 0,
      activeFeedTab: 'all',
      showPromoDialog: false,
      showCouponModal: false,
      showFlipModal: false,
      flipBalance: 0.2,
      flipCount: 3,
      flipWon: null,
      countdownSec: 4 * 3600 + 45 * 60 + 26,
      searchQuery: '',
      detailProductId: '',
      activeCategoryLabel: '',
      cart: { hf1: 1 }
    };

    let frenzyTimer = null;
    let iconDrag = { active: false, startX: 0, startLeft: 0, moved: false, suppressClick: false };

    function ensureCountdownTimer() {
      if (frenzyTimer) return;
      frenzyTimer = setInterval(() => {
        if (state.countdownSec > 0) state.countdownSec -= 1;
        const h = String(Math.floor(state.countdownSec / 3600)).padStart(2, '0');
        const m = String(Math.floor((state.countdownSec % 3600) / 60)).padStart(2, '0');
        const s = String(state.countdownSec % 60).padStart(2, '0');
        const elH = document.getElementById('fz-cd-h');
        const elM = document.getElementById('fz-cd-m');
        const elS = document.getElementById('fz-cd-s');
        if (elH) elH.textContent = h;
        if (elM) elM.textContent = m;
        if (elS) elS.textContent = s;
      }, 1000);
    }

    function resetByStateName(stateName) {
      DDMC.closeSheet();
      const base = {
        addressId: 'a1',
        activeChannel: 'recommend',
        scrolled: false,
        iconPage: 0,
        activeFeedTab: 'all',
        showPromoDialog: false,
        showCouponModal: false,
        showFlipModal: false,
        flipBalance: 0.2,
        flipCount: 3,
        flipWon: null,
        countdownSec: 4 * 3600 + 45 * 60 + 26,
        searchQuery: '',
        detailProductId: '',
        activeCategoryLabel: '',
        cart: { hf1: 1 }
      };
      if (stateName === 'scrolled') {
        state = { ...base, scrolled: true, activeFeedTab: 'all', cart: { hf1: 1, hp1: 1 } };
      } else if (stateName === 'iconSwiped') {
        state = { ...base, iconPage: 1 };
      } else if (stateName === 'promoDialog') {
        state = { ...base, showPromoDialog: true };
      } else if (stateName === 'couponModal') {
        state = { ...base, showCouponModal: true };
      } else {
        state = base;
      }
    }

    function getTotalCartCount() {
      return Object.values(state.cart).reduce((s, q) => s + q, 0);
    }

    /** 多页原型里各页共用同一个收货地址 */
    function getAddress() {
      return DDMC.store.address || SCENE_CONFIG.addresses.find(a => a.id === state.addressId) || SCENE_CONFIG.addresses[0];
    }

    function splitAddress(fullTitle) {
      const idx = fullTitle.indexOf('·');
      if (idx > 0) return { main: fullTitle.slice(0, idx), site: fullTitle.slice(idx + 1), hasDot: true };
      return { main: fullTitle, site: '', hasDot: false };
    }

    function syncIconGridVisual(scroller, pageIdx) {
      const pill = document.getElementById('home-icon-pill');
      if (pill) {
        const shift = pageIdx === 1 ? 'calc(var(--icon-grid-indicator-track-width) - var(--icon-grid-indicator-pill-width))' : '0px';
        pill.style.transform = 'translateX(' + shift + ')';
      }
      if (scroller && scroller.clientWidth > 0) {
        const targetLeft = pageIdx * scroller.clientWidth;
        if (Math.abs(scroller.scrollLeft - targetLeft) > 4) {
          scroller.scrollLeft = targetLeft;
        }
      }
    }

    window.handleHomeScroll = function (scroller) {
      const compact = document.getElementById('home-compact-sticky');
      if (!compact) return;
      compact.dataset.visible = scroller.scrollTop > 48 ? 'true' : 'false';
    };

    /** 局部刷新商品加购角标与底部 TabBar 购物车角标，避免整页重绘导致头部闪烁 */
    function patchCartDom(changedId) {
      state.cart = DDMC.cart.sync(HOME_PRODUCTS, state.cart);
      const total = DDMC.cart.count(getTotalCartCount());

      if (changedId) {
        const qty = state.cart[changedId] || 0;
        document.querySelectorAll('[data-cart-slot="' + changedId + '"]').forEach(slot => {
          slot.innerHTML = DDMC.cartButton({
            size: 'large',
            count: qty,
            onClickAttr: 'onclick="handleHomeAddCart(\'' + changedId + '\', event)"'
          });
        });
        document.querySelectorAll('[data-frenzy-badge="' + changedId + '"]').forEach(holder => {
          holder.innerHTML = qty > 0 ? '<span class="ddmc-badge absolute" style="top:2px;right:2px;">' + qty + '</span>' : '';
        });
      }

      const tabWrap = document.getElementById('home-tabbar-wrap');
      if (tabWrap) {
        tabWrap.innerHTML = DDMC.tabBar({ activeKey: 'home', cartCount: total });
      }

      const openSheet = document.querySelector('#app-sheets .ddmc-sheet-backdrop[data-open="true"]');
      if (openSheet) renderSheets();
    }

    window.handleIconGridScroll = function (scroller) {
      if (!scroller || scroller.clientWidth <= 0) return;
      const next = Math.max(0, Math.min(SCENE_CONFIG.iconGridPages.length - 1, Math.round(scroller.scrollLeft / scroller.clientWidth)));
      if (next !== state.iconPage) {
        state.iconPage = next;
      }
      const pill = document.getElementById('home-icon-pill');
      if (pill) {
        const ratio = Math.max(0, Math.min(1, scroller.scrollLeft / Math.max(1, scroller.scrollWidth - scroller.clientWidth)));
        pill.style.transform = 'translateX(calc(' + ratio.toFixed(3) + ' * (var(--icon-grid-indicator-track-width) - var(--icon-grid-indicator-pill-width))))';
      }
    };

    window.handleIconGridDragStart = function (e, scroller) {
      if (!scroller || e.button !== 0) return;
      iconDrag = { active: true, startX: e.clientX, startLeft: scroller.scrollLeft, moved: false, suppressClick: false };
      const onMove = ev => {
        if (!iconDrag.active) return;
        const dx = ev.clientX - iconDrag.startX;
        if (Math.abs(dx) > 5) iconDrag.moved = true;
        if (iconDrag.moved) scroller.scrollLeft = iconDrag.startLeft - dx;
      };
      const onUp = () => {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        if (!iconDrag.active) return;
        iconDrag.active = false;
        if (iconDrag.moved && scroller.clientWidth > 0) {
          const next = Math.max(0, Math.min(SCENE_CONFIG.iconGridPages.length - 1, Math.round(scroller.scrollLeft / scroller.clientWidth)));
          state.iconPage = next;
          scroller.scrollTo({ left: next * scroller.clientWidth, behavior: 'smooth' });
          iconDrag.suppressClick = true;
          setTimeout(() => { iconDrag.suppressClick = false; }, 80);
        }
      };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    };

    window.handleToggleIconPage = function (pageIdx) {
      const target = typeof pageIdx === 'number' ? pageIdx : (state.iconPage === 0 ? 1 : 0);
      state.iconPage = target;
      const scroller = document.getElementById('home-icon-scroller');
      if (scroller && scroller.clientWidth > 0) {
        scroller.scrollTo({ left: target * scroller.clientWidth, behavior: 'smooth' });
      }
      syncIconGridVisual(null, target);
    };

    window.handlePressIconItem = function (label) {
      if (iconDrag.suppressClick) return;
      if (DDMC.hasPage('category')) {
        DDMC.go('category', '进入「' + label + '」频道', { tab: true });
        return;
      }
      state.activeCategoryLabel = label;
      state.activeFeedTab = 'all';
      renderView();
      const wf = document.getElementById('home-waterfall-anchor');
      if (wf) wf.scrollIntoView({ behavior: 'smooth', block: 'start' });
      DDMC.toast('已为您筛选「' + label + '」精选好物');
    };

    window.handleClearCategoryFilter = function () {
      state.activeCategoryLabel = '';
      renderView();
    };

    window.handleSelectAddress = function (id) {
      state.addressId = id;
      const addr = SCENE_CONFIG.addresses.find(a => a.id === id);
      if (DDMC.hasPage('home') && addr) DDMC.store.address = { title: addr.title, detail: addr.detail.split(' · ')[0] };
      DDMC.closeSheet();
      renderView();
      DDMC.toast('已切换配送地址：' + (addr ? addr.title : ''));
    };

    window.handleSelectChannel = function (key) {
      const ch = SCENE_CONFIG.channelTabs.find(t => t.key === key);
      if (!ch) return;
      state.activeChannel = key;
      state.activeCategoryLabel = '';
      state.activeFeedTab = ch.feedTab;
      if (key !== 'recommend' && DDMC.hasPage(ch.page)) {
        DDMC.go(ch.page, '进入「' + ch.label + '」频道');
        return;
      }
      renderView();
    };

    window.handleSelectFeedTab = function (key) {
      state.activeFeedTab = key;
      renderView();
    };

    window.handleHomeSearch = function () {
      const kw = state.scrolled ? SCENE_CONFIG.scrolledHotWord : SCENE_CONFIG.searchHotWord;
      if (DDMC.hasPage('search-overlay') || DDMC.hasPage('search-result')) {
        DDMC.go(DDMC.hasPage('search-overlay') ? 'search-overlay' : 'search-result', '正在搜索：' + kw);
        return;
      }
      state.searchQuery = '';
      renderSheets();
      DDMC.openSheet('search-sheet');
    };

    window.handleUpdateSearch = function (val) {
      state.searchQuery = val;
      renderSheets();
    };

    window.handleOpenAi = function () {
      if (DDMC.hasPage('recipe-ai')) {
        DDMC.go('recipe-ai', '打开叮咚 AI 饮食管家');
        return;
      }
      renderSheets();
      DDMC.openSheet('ai-sheet');
    };

    window.handleAiAddBundle = function (idx) {
      const bundle = SCENE_CONFIG.aiPrompts[idx];
      if (!bundle) return;
      bundle.ids.forEach(id => { state.cart[id] = (state.cart[id] || 0) + 1; });
      DDMC.closeSheet();
      renderView();
      DDMC.toast('已一键加购「' + bundle.label + '」' + bundle.ids.length + ' 件食材');
    };

    window.handleOpenMessage = function () {
      if (DDMC.hasPage('message-center')) {
        DDMC.go('message-center', '打开消息中心');
        return;
      }
      renderSheets();
      DDMC.openSheet('message-sheet');
    };

    window.handleOpenWelfare = function () {
      state.showCouponModal = true;
      renderSheets();
    };

    window.handleHomeAddCart = function (id, ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      state.cart[id] = (state.cart[id] || 0) + 1;
      patchCartDom(id);
      DDMC.toast('已加入购物车');
    };

    window.handleHomeSubCart = function (id) {
      const next = (state.cart[id] || 0) - 1;
      if (next <= 0) delete state.cart[id];
      else state.cart[id] = next;
      patchCartDom(id);
    };

    window.handleOpenProductDetail = function (id) {
      const item = HOME_PRODUCTS.find(p => p.id === id);
      if (!item) return;
      if (DDMC.hasPage('product-detail')) {
        DDMC.store.product = item;
        DDMC.go('product-detail');
        return;
      }
      state.detailProductId = id;
      renderSheets();
      DDMC.openSheet('product-sheet');
    };

    window.handleOpenFlipModal = function () {
      state.flipWon = null;
      state.showFlipModal = true;
      renderSheets();
    };

    window.handlePickFlipCard = function (idx) {
      if (state.flipCount <= 0) {
        DDMC.toast('今日翻牌次数已用完，明日再来');
        return;
      }
      const rewards = [0.3, 0.5, 0.8];
      const bonus = rewards[idx % rewards.length];
      state.flipBalance = Number((state.flipBalance + bonus).toFixed(1));
      state.flipCount -= 1;
      state.flipWon = bonus.toFixed(1);
      renderView();
      DDMC.toast('恭喜翻出 ¥' + bonus.toFixed(1) + ' 买菜金，已入账');
    };

    window.handleCloseFlipModal = function () {
      state.showFlipModal = false;
      state.flipWon = null;
      renderSheets();
    };

    window.handleClosePromoDialog = function (goVenue) {
      state.showPromoDialog = false;
      renderView();
      if (goVenue) DDMC.go('promo-venue', '进入超级品牌周爆款会场');
    };

    window.handleCloseCouponModal = function (goGather) {
      state.showCouponModal = false;
      renderView();
      if (goGather) DDMC.go('coupon-gather', '已领取专属红包并前往凑单会场');
    };

    // 【第 3 段：独立楼层与半屏浮层渲染函数区】
    function renderChannelTabsRow() {
      return (
        '<div role="tablist" aria-label="首页频道" class="flex items-center justify-between px-12 pb-6 pt-4">' +
          SCENE_CONFIG.channelTabs.map(tab => {
            const active = state.activeChannel === tab.key;
            return (
              '<button type="button" role="tab" aria-selected="' + (active ? 'true' : 'false') + '" onclick="handleSelectChannel(\'' + tab.key + '\')" class="relative flex flex-col items-center shrink-0 pb-6">' +
                '<span class="' + (active ? 'type-header-16 text-primary' : 'type-standard-16 text-primary') + ' whitespace-nowrap">' + tab.label + '</span>' +
                (active ? '<span class="absolute bottom-0 flex items-center justify-center">' + HOME_ASSETS.tabSmile + '</span>' : '') +
              '</button>'
            );
          }).join('') +
        '</div>'
      );
    }

    function renderScrolledHeaderContent(includeBlockAttr) {
      return (
        '<div' + (includeBlockAttr ? ' data-ddmc-block="HomeHeader"' : '') + ' class="shrink-0 flex flex-col bg-card border-b">' +
          DDMC.statusBar('dark') +
          '<div class="flex items-center gap-8 px-9 pb-6">' +
            '<button type="button" onclick="DDMC.openSheet(\'address-sheet\')" class="flex items-center gap-4 px-9 rounded-full bg-card border shrink-0" style="height:var(--search-bar-input-height);">' +
              '<span class="inline-flex items-center justify-center shrink-0">' + HOME_ASSETS.deliveryIcon + '</span>' +
              '<span class="type-standard-12 text-brand whitespace-nowrap">' + SCENE_CONFIG.deliveryText + '</span>' +
            '</button>' +
            '<div class="flex flex-1 min-w-0 items-center gap-6 rounded-full bg-card" style="height:var(--search-bar-input-height);padding:2px 2px 2px 9px;box-shadow:inset 0 0 0 1px var(--color-brand-default);">' +
              DDMC.icon('Search', 16, 'icon-brand') +
              '<button type="button" onclick="handleHomeSearch()" class="type-standard-14 text-secondary flex-1 min-w-0 truncate text-left">' + SCENE_CONFIG.scrolledHotWord + '</button>' +
              '<button type="button" onclick="handleHomeSearch()" class="rounded-full type-standard-14 text-inverse flex items-center justify-center shrink-0" style="width:var(--search-bar-btn-width);height:var(--search-bar-btn-height);background:var(--color-brand-default);">搜索</button>' +
            '</div>' +
          '</div>' +
          renderChannelTabsRow() +
        '</div>'
      );
    }

    function renderBlockHomeHeader() {
      const addr = getAddress();
      const parts = splitAddress(addr.title);

      if (state.scrolled) {
        return renderScrolledHeaderContent(true);
      }

      return (
        '<div data-ddmc-block="HomeHeader" class="relative flex flex-col gap-6">' +
          DDMC.statusBar('dark') +
          '<div class="flex items-center justify-between px-9 gap-8" style="height:var(--size-24);">' +
            '<button type="button" onclick="DDMC.openSheet(\'address-sheet\')" class="flex items-center gap-3 min-w-0 flex-1 text-left">' +
              DDMC.icon('Location', 16, 'icon-primary') +
              '<span class="min-w-0 truncate text-primary" style="font:var(--location-bar-address-text);">' +
                parts.main +
                (parts.hasDot ? '<span aria-hidden="true" class="inline-block overflow-hidden" style="width:0;opacity:0;">·</span>' : '') +
              '</span>' +
              (parts.site
                ? '<span class="shrink-0 whitespace-nowrap rounded-3 px-3 py-2 text-secondary" style="font:var(--location-bar-site-text);box-shadow:inset 0 0 0 1px var(--color-border-default);">' + parts.site + '</span>'
                : '') +
              DDMC.icon('Down 2', 12, 'icon-primary') +
            '</button>' +
            '<div class="flex items-center gap-12 shrink-0">' +
              '<button type="button" onclick="handleOpenWelfare()" class="relative flex items-center justify-center shrink-0" style="width:var(--size-24);height:var(--size-24);" aria-label="免费菜福利">' +
                HOME_ASSETS.welfareIcon +
                '<span class="absolute whitespace-nowrap text-inverse" style="left:50%;transform:translateX(-50%);top:60%;font:var(--location-bar-welfare-stamp-text);letter-spacing:var(--location-bar-welfare-stamp-text-letter-spacing);">免费菜</span>' +
              '</button>' +
              '<button type="button" onclick="handleOpenMessage()" class="relative flex items-center justify-center shrink-0" aria-label="消息">' +
                DDMC.icon('Bell', 24, 'icon-primary') +
              '</button>' +
            '</div>' +
          '</div>' +
          '<div class="flex items-center gap-9 px-9">' +
            '<button type="button" onclick="handleOpenAi()" class="flex items-center justify-center shrink-0" style="width:var(--size-32);height:var(--size-32);" aria-label="AI助手">' +
              HOME_ASSETS.aiOrb +
            '</button>' +
            '<div class="flex flex-1 min-w-0 items-center gap-9 rounded-full bg-card" style="height:var(--search-bar-input-height);padding:2px 2px 2px 9px;">' +
              '<button type="button" onclick="DDMC.toast(\'打开扫一扫识别条码与溯源码\')" class="flex items-center justify-center shrink-0" aria-label="扫码">' +
                DDMC.icon('Scanner', 16, 'icon-primary') +
              '</button>' +
              '<span class="shrink-0" style="width:1px;height:var(--search-bar-divider-height);background:var(--search-bar-divider-bg);"></span>' +
              '<button type="button" onclick="handleHomeSearch()" class="type-standard-14 text-secondary flex-1 min-w-0 truncate text-left">' + SCENE_CONFIG.searchHotWord + '</button>' +
              '<button type="button" onclick="handleHomeSearch()" class="rounded-full type-standard-14 text-inverse flex items-center justify-center shrink-0" style="width:var(--search-bar-btn-width);height:var(--search-bar-btn-height);background:var(--color-brand-default);">搜索</button>' +
            '</div>' +
          '</div>' +
          renderChannelTabsRow() +
        '</div>'
      );
    }

    function renderIconGridItem(ic) {
      const sz = ic.small ? 'var(--icon-grid-small-icon-size)' : 'var(--icon-grid-standard-icon-size)';
      const imgCls = ic.small ? 'w-full h-full object-cover rounded-full' : 'w-full h-full object-contain rounded-12';
      const labelColor = ic.small ? 'var(--icon-grid-label-color-small)' : 'var(--icon-grid-label-color-standard)';
      return (
        '<button type="button" onclick="handlePressIconItem(\'' + ic.label + '\')" class="flex flex-col items-center gap-4 min-w-0">' +
          '<div class="relative flex items-center justify-center shrink-0" style="width:' + sz + ';height:' + sz + ';">' +
            '<img src="' + ic.image + '" alt="" class="' + imgCls + '" />' +
            (ic.badge
              ? '<span class="absolute type-standard-9 text-inverse whitespace-nowrap" style="top:0;right:0;background:var(--icon-grid-badge-bg);border:var(--size-0-6) solid var(--color-text-inverse);border-radius:var(--icon-grid-badge-radius-round) var(--icon-grid-badge-radius-round) var(--icon-grid-badge-radius-round) var(--icon-grid-badge-radius-sharp);padding:var(--icon-grid-badge-padding-y) var(--icon-grid-badge-padding-x);">' + ic.badge + '</span>'
              : '') +
          '</div>' +
          '<span class="type-standard-12 truncate w-full text-center" style="color:' + labelColor + ';">' + ic.label + '</span>' +
        '</button>'
      );
    }

    function renderBlockIconGrid() {
      const pillShift = state.iconPage === 1
        ? 'calc(var(--icon-grid-indicator-track-width) - var(--icon-grid-indicator-pill-width))'
        : '0px';
      return (
        '<div data-ddmc-block="HomeIconGrid" class="relative mt-6 pt-12 pb-6 flex flex-col gap-9" style="background:var(--icon-grid-block-bg-gradient);border-radius:var(--radius-card) var(--radius-card) 0 0;">' +
          '<div id="home-icon-scroller" class="home-icon-scroller flex overflow-x-auto select-none" onscroll="handleIconGridScroll(this)" onmousedown="handleIconGridDragStart(event, this)">' +
            SCENE_CONFIG.iconGridPages.map(pageItems => (
              '<div class="home-icon-page shrink-0 w-full px-9 grid grid-cols-5 gap-8">' +
                pageItems.map(renderIconGridItem).join('') +
              '</div>'
            )).join('') +
          '</div>' +
          '<div class="flex items-center justify-center">' +
            '<button type="button" onclick="handleToggleIconPage()" aria-label="切换金刚位分页" class="relative rounded-full overflow-hidden" style="width:var(--icon-grid-indicator-track-width);height:var(--icon-grid-indicator-height);background:var(--color-border-default);">' +
              '<span id="home-icon-pill" class="home-icon-pill absolute top-0 left-0 rounded-full bg-brand" style="width:var(--icon-grid-indicator-pill-width);height:var(--icon-grid-indicator-height);transform:translateX(' + pillShift + ');"></span>' +
            '</button>' +
          '</div>' +
        '</div>'
      );
    }

    function renderBlockOutingBanner() {
      return (
        '<div data-ddmc-block="HomePromoBanner" class="px-9">' +
          '<button type="button" onclick="DDMC.go(\'promo-venue\', \'进入「一站购齐出游食材」会场\')" class="relative w-full overflow-hidden flex items-center text-left" style="height:82px;border-radius:var(--radius-9);">' +
            '<img src="' + SCENE_CONFIG.outingBannerImage + '" alt="一站购齐出游食材" class="absolute inset-0 w-full h-full object-cover" />' +
            '<div class="ddmc-image-dim"></div>' +
            '<div class="relative flex flex-col gap-6 px-12">' +
              '<span class="type-header-20 text-inverse">一站购齐出游食材</span>' +
              '<div data-theme="light" class="flex items-center gap-4">' +
                '<span class="type-header-11 px-8 py-2 rounded-full bg-brand-subtle text-brand">进口奶源 多维营养</span>' +
                '<span class="type-header-10 px-6 py-2 rounded-full ddmc-vip-cta">抢 &gt;</span>' +
              '</div>' +
            '</div>' +
          '</button>' +
        '</div>'
      );
    }

    function renderBlockTodayFrenzy() {
      const h = String(Math.floor(state.countdownSec / 3600)).padStart(2, '0');
      const m = String(Math.floor((state.countdownSec % 3600) / 60)).padStart(2, '0');
      const s = String(state.countdownSec % 60).padStart(2, '0');
      const digitBox = (id, val) => (
        '<span id="' + id + '" class="inline-flex items-center justify-center text-inverse shrink-0" style="width:var(--today-frenzy-countdown-digit-width);height:var(--today-frenzy-countdown-digit-height);border-radius:var(--today-frenzy-countdown-digit-radius);background:var(--today-frenzy-countdown-digit-bg);font:var(--today-frenzy-countdown-digit-text);">' + val + '</span>'
      );
      const sep = '<span style="font:var(--today-frenzy-countdown-separator-text);color:var(--today-frenzy-separator-color);">:</span>';

      return (
        '<div data-ddmc-block="HomeTodayFrenzy" class="mx-9 overflow-hidden" style="border-radius:var(--radius-9);background:var(--today-frenzy-module-bg-fade), var(--today-frenzy-module-bg-base);">' +
          '<div class="flex items-center justify-between px-9 pt-6 pb-8 gap-4">' +
            '<div class="flex items-center gap-4 min-w-0">' +
              '<span class="inline-flex items-center text-primary shrink-0" aria-label="今日疯抢">' + HOME_ASSETS.frenzyTitle + '</span>' +
              '<span class="shrink-0" style="font:var(--today-frenzy-session-text);color:var(--color-price-default);">' + SCENE_CONFIG.frenzySession + '</span>' +
              '<div class="flex items-center gap-2 shrink-0">' +
                digitBox('fz-cd-h', h) + sep + digitBox('fz-cd-m', m) + sep + digitBox('fz-cd-s', s) +
              '</div>' +
            '</div>' +
            '<button type="button" onclick="DDMC.go(\'promo-venue\', \'进入今日疯抢会场\')" class="flex items-center gap-2 shrink-0">' +
              '<span class="type-standard-12 truncate" style="color:var(--today-frenzy-subtitle-text-color);">' + SCENE_CONFIG.frenzySubtitle + '</span>' +
              DDMC.icon('Right 2', 12, 'icon-tertiary') +
            '</button>' +
          '</div>' +
          '<div class="flex items-start gap-8 overflow-x-auto px-9 pb-12">' +
            '<div class="shrink-0 flex flex-col items-center" style="width:var(--today-frenzy-flip-card-width);">' +
              '<button type="button" onclick="handleOpenFlipModal()" class="flex flex-col items-center">' +
                '<div class="overflow-hidden rounded-8 shrink-0" style="width:var(--today-frenzy-flip-card-image-width);height:var(--today-frenzy-flip-card-image-height);">' +
                  buildFlipCardSvg(state.flipBalance.toFixed(1)) +
                '</div>' +
                '<span class="inline-flex items-center justify-center rounded-8 type-standard-11 text-inverse whitespace-nowrap" style="margin-top:var(--space-5);width:var(--today-frenzy-flip-btn-width);height:var(--today-frenzy-flip-btn-height);background:var(--button-danger-gradient-bg);">去翻牌</span>' +
                '<span class="type-standard-11 text-price whitespace-nowrap mt-3">今日' + state.flipCount + '次翻牌</span>' +
              '</button>' +
            '</div>' +
            SCENE_CONFIG.frenzyItems.map(item => {
              const qty = state.cart[item.id] || 0;
              return (
                '<button type="button" onclick="handleHomeAddCart(\'' + item.id + '\')" class="shrink-0 flex flex-col items-center text-center" style="width:var(--today-frenzy-flip-card-width);">' +
                  '<div class="relative rounded-8 overflow-hidden shrink-0" style="width:var(--today-frenzy-item-image-size);height:var(--today-frenzy-item-image-size);background:var(--cart-item-group-image-overlay);">' +
                    '<img src="' + item.image + '" alt="' + item.title + '" class="w-full h-full object-cover" />' +
                    '<span data-frenzy-badge="' + item.id + '">' + (qty > 0 ? '<span class="ddmc-badge absolute" style="top:2px;right:2px;">' + qty + '</span>' : '') + '</span>' +
                  '</div>' +
                  '<div class="inline-flex items-center rounded-full overflow-hidden shrink-0" style="margin-top:var(--space-5);height:var(--size-16);background:var(--color-status-error-subtle);">' +
                    '<span class="inline-flex items-baseline text-price" style="padding-left:4px;padding-right:2px;">' +
                      '<span class="type-price-10">¥</span><span class="type-price-14">' + item.price + '</span>' +
                    '</span>' +
                    '<span class="inline-flex items-center justify-center text-inverse shrink-0" style="width:var(--frenzy-price-tag-badge-width);height:var(--size-16);background-image:var(--frenzy-price-tag-badge-gradient);clip-path:polygon(5px 0, 100% 0, 100% 100%, 5px 100%, 0 50%);padding-left:4px;font:var(--frenzy-price-tag-badge-text);">抢</span>' +
                  '</div>' +
                  '<s class="type-strike-10 mt-3" style="color:var(--today-frenzy-original-price-text);">¥' + item.originalPrice + '</s>' +
                '</button>'
              );
            }).join('') +
          '</div>' +
        '</div>'
      );
    }

    function renderWaterfallCard(item) {
      const cardHtml = DDMC.richProductCard(item, {
        layout: 'grid',
        cartCount: state.cart[item.id] || 0,
        onAddAttr: 'onclick="handleHomeAddCart(\'' + item.id + '\', event)"'
      });
      if (DDMC.hasPage('product-detail')) return cardHtml;
      return '<div onclick="if(!event.target.closest(\'button\'))handleOpenProductDetail(\'' + item.id + '\')">' + cardHtml + '</div>';
    }

    function renderBlockFeedWaterfall() {
      const filtered = SCENE_CONFIG.feedProducts.filter(p => state.activeFeedTab === 'all' || p.tab === state.activeFeedTab);
      const list = filtered.length % 2 === 1 ? [...filtered, ...SCENE_CONFIG.feedProducts.filter(p => !filtered.includes(p)).slice(0, 1)] : filtered;
      const leftCol = list.filter((_, i) => i % 2 === 0);
      const rightCol = list.filter((_, i) => i % 2 === 1);
      const activeCh = SCENE_CONFIG.channelTabs.find(t => t.key === state.activeChannel) || SCENE_CONFIG.channelTabs[0];

      return (
        '<div id="home-waterfall-anchor" data-ddmc-block="ProductWaterfall" class="px-9 pb-16 flex flex-col gap-9">' +
          (state.activeChannel !== 'recommend'
            ? '<div class="bg-brand-subtle rounded-8 px-12 py-8 flex items-center justify-between gap-8">' +
                '<span class="type-header-12 text-brand truncate">' + activeCh.label + ' · ' + activeCh.hint + '</span>' +
                '<button type="button" onclick="handleSelectChannel(\'recommend\')" class="type-standard-11 text-secondary shrink-0">返回推荐</button>' +
              '</div>'
            : '') +
          (state.activeCategoryLabel
            ? '<div class="bg-card rounded-8 px-12 py-8 flex items-center justify-between gap-8 border">' +
                '<span class="type-header-12 text-primary truncate">已筛选金刚位：' + state.activeCategoryLabel + '</span>' +
                '<button type="button" onclick="handleClearCategoryFilter()" class="type-standard-11 text-brand shrink-0">查看全部</button>' +
              '</div>'
            : '') +
          '<div class="flex items-start gap-9">' +
            '<div class="flex flex-1 min-w-0 flex-col gap-9">' + leftCol.map(renderWaterfallCard).join('') + '</div>' +
            '<div class="flex flex-1 min-w-0 flex-col gap-9">' + rightCol.map(renderWaterfallCard).join('') + '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderSheets() {
      const promoItems = SCENE_CONFIG.promoProductIds.map(id => HOME_PRODUCTS.find(p => p.id === id)).filter(Boolean);

      // 超级品牌周弹窗（还原 HomeModalCard campaign 变体）
      const dialogHtml = state.showPromoDialog
        ? '<div class="absolute inset-0 z-dialog flex flex-col items-center justify-center p-24 gap-16" style="background:var(--color-overlay-mask);">' +
            '<div class="w-full flex flex-col items-center overflow-hidden rounded-card p-16 gap-12" style="background:var(--gradient-promo-red-strong);">' +
              '<div class="flex flex-col items-center text-center gap-6">' +
                '<span class="type-header-20 text-inverse">超级品牌周</span>' +
                '<span class="type-header-12 rounded-full px-12 py-4" style="background:var(--gradient-member-gold);color:var(--coupon-card-member-use-text);">爆款买一赠一</span>' +
              '</div>' +
              '<div data-theme="light" class="w-full grid grid-cols-3 gap-8">' +
                promoItems.map(item => (
                  '<button type="button" onclick="handleHomeAddCart(\'' + item.id + '\');handleClosePromoDialog(false)" class="bg-card rounded-8 p-6 flex flex-col items-center text-center gap-4">' +
                    '<div class="w-full rounded-6 overflow-hidden bg-page" style="aspect-ratio:1/1;"><img src="' + item.image + '" alt="' + item.title + '" class="w-full h-full object-cover" /></div>' +
                    '<span class="type-standard-11 text-primary w-full truncate">' + item.title.replace(/^叮咚自产\s+|^保萝工坊|^丹东红颜/, '').split(' ')[0] + '</span>' +
                    DDMC.price(item.price, { size: 'compact' }) +
                  '</button>'
                )).join('') +
              '</div>' +
              '<button type="button" onclick="handleClosePromoDialog(true)" class="w-full rounded-full flex items-center justify-center gap-4 type-header-16" style="height:var(--size-44);background:var(--gradient-member-gold);color:var(--coupon-card-member-use-text);">' +
                '<span>去看看</span>' + DDMC.icon('Right 2', 16) +
              '</button>' +
            '</div>' +
            '<button type="button" onclick="handleClosePromoDialog(false)" aria-label="关闭活动弹窗" class="rounded-full flex items-center justify-center text-inverse" style="width:var(--size-32);height:var(--size-32);border:1px solid var(--color-text-inverse);">' +
              DDMC.icon('Close', 16, 'icon-inverse') +
            '</button>' +
          '</div>'
        : '';

      // 首页专属券弹窗·皮肤一（还原 HomeModalCard coupon skin one，暗黑模式下本体保持浅色）
      const couponModalHtml = state.showCouponModal
        ? '<div class="absolute inset-0 z-dialog flex flex-col items-center justify-center p-16 gap-16" style="background:var(--color-overlay-mask);">' +
            '<section data-theme="light" aria-label="专属红包已到账" class="w-full overflow-hidden flex flex-col" style="max-width:var(--home-coupon-modal-width);border-radius:var(--home-coupon-modal-radius);background:var(--home-coupon-modal-background-overlay), var(--home-coupon-modal-background);">' +
              '<div class="flex flex-col items-center justify-center gap-4 px-16 pt-12 pb-9 text-inverse text-center">' +
                '<span style="font:var(--home-coupon-modal-title);">专属红包已到账</span>' +
                '<span class="type-standard-12 text-inverse">用券买菜更划算</span>' +
              '</div>' +
              '<div class="px-12 pb-12 flex flex-col gap-6 overflow-y-auto" style="max-height:var(--home-coupon-modal-list-max-height);">' +
                SCENE_CONFIG.coupons.map(cp => {
                  const leftBg = cp.member ? 'var(--coupon-card-member-bg)' : 'var(--coupon-card-regular-bg)';
                  const divider = cp.member ? 'var(--coupon-card-member-divider)' : 'var(--coupon-card-regular-border)';
                  const amtColor = cp.member ? 'var(--coupon-card-member-accent)' : 'var(--color-price-default)';
                  const btnStyle = cp.member
                    ? 'background:var(--coupon-card-member-button-bg);color:var(--coupon-card-member-use-text);'
                    : 'background:var(--coupon-card-cta-bg);color:var(--color-text-inverse);';
                  return (
                    '<div class="bg-card rounded-card overflow-hidden flex items-stretch shrink-0">' +
                      '<div class="flex flex-col items-center justify-center px-6 py-9 shrink-0 text-center" style="width:86px;background:' + leftBg + ';border-right:1px dashed ' + divider + ';">' +
                        '<div class="inline-flex items-baseline" style="color:' + amtColor + ';">' +
                          '<span class="type-price-12">¥</span><span class="type-price-28">' + cp.amount + '</span>' +
                        '</div>' +
                        '<span class="type-standard-9 mt-3" style="color:' + amtColor + ';">' + cp.threshold + '</span>' +
                      '</div>' +
                      '<div class="flex flex-1 min-w-0 items-center justify-between gap-6 px-9 py-9">' +
                        '<div class="flex flex-col gap-3 min-w-0">' +
                          '<div class="flex items-center gap-3 min-w-0">' +
                            (cp.member ? '<span class="shrink-0 inline-flex">' + HOME_ASSETS.vipCrown + '</span>' : '') +
                            '<span class="type-header-12 text-primary line-clamp-2">' + cp.title + '</span>' +
                          '</div>' +
                          '<span class="type-standard-10 text-tertiary">' +
                            (cp.hint ? '<span class="text-price">' + cp.hint + ' </span>' : '') + cp.expiry +
                          '</span>' +
                        '</div>' +
                        '<button type="button" onclick="handleCloseCouponModal(true)" class="rounded-full px-9 py-4 type-header-11 shrink-0" style="' + btnStyle + '">去使用</button>' +
                      '</div>' +
                    '</div>'
                  );
                }).join('') +
              '</div>' +
            '</section>' +
            '<button type="button" onclick="handleCloseCouponModal(false)" aria-label="关闭红包弹窗" class="rounded-full flex items-center justify-center text-inverse" style="width:var(--size-32);height:var(--size-32);border:1px solid var(--color-text-inverse);">' +
              DDMC.icon('Close', 16, 'icon-inverse') +
            '</button>' +
          '</div>'
        : '';

      // 今日疯抢翻牌互动弹窗
      const flipModalHtml = state.showFlipModal
        ? '<div class="absolute inset-0 z-dialog flex flex-col items-center justify-center p-24 gap-16" style="background:var(--color-overlay-mask);">' +
            '<div class="w-full rounded-card p-16 flex flex-col items-center gap-12 text-center" style="background:var(--gradient-promo-red-strong);">' +
              '<span class="type-header-18 text-inverse">翻牌赢买菜余额</span>' +
              '<span class="type-standard-12 text-inverse">当前余额 ¥' + state.flipBalance.toFixed(1) + ' · 今日剩余 ' + state.flipCount + ' 次机会</span>' +
              '<div class="w-full grid grid-cols-3 gap-8">' +
                [0, 1, 2].map(idx => (
                  '<button type="button" onclick="handlePickFlipCard(' + idx + ')" class="bg-card rounded-8 p-9 flex flex-col items-center gap-6">' +
                    '<span class="type-header-12 text-price">' + (state.flipWon ? '+¥' + state.flipWon : '翻我') + '</span>' +
                    '<span class="type-standard-10 text-tertiary">点击翻牌</span>' +
                  '</button>'
                )).join('') +
              '</div>' +
              '<button type="button" onclick="handleCloseFlipModal()" class="w-full rounded-full py-8 type-header-14" style="background:var(--gradient-member-gold);color:var(--coupon-card-member-use-text);">收下并返回首页</button>' +
            '</div>' +
          '</div>'
        : '';

      // 独立浏览态下的搜索半屏弹层
      const q = (state.searchQuery || '').trim();
      const searchMatches = q ? HOME_PRODUCTS.filter(p => p.title.includes(q) || (p.benefit || '').includes(q)) : HOME_PRODUCTS.slice(0, 4);
      const searchSheetHtml =
        '<div id="search-sheet" class="ddmc-sheet-backdrop" data-open="false" onclick="if(event.target===this)DDMC.closeSheet()">' +
          '<div class="ddmc-sheet-panel" data-height="max70">' +
            '<div class="ddmc-sheet-header border-b"><span class="type-header-16 text-primary">搜索商品</span><button type="button" class="ddmc-sheet-close" onclick="DDMC.closeSheet()" aria-label="关闭">' + DDMC.icon('Sheet Close', 24) + '</button></div>' +
            '<div class="ddmc-sheet-body p-12 flex flex-col gap-12">' +
              '<div class="flex items-center gap-8 bg-card rounded-full px-12 border" style="height:var(--search-bar-input-height);">' +
                DDMC.icon('Search', 16, 'icon-brand') +
                '<input type="text" value="' + q.replace(/"/g, '&quot;') + '" placeholder="搜有机鸡蛋、草莓、基围虾…" oninput="handleUpdateSearch(this.value)" class="flex-1 min-w-0 type-standard-14 text-primary" />' +
              '</div>' +
              '<div class="flex flex-wrap gap-6">' +
                SCENE_CONFIG.hotSearches.map(word => (
                  '<button type="button" onclick="handleUpdateSearch(\'' + word + '\')" class="px-9 py-4 rounded-full bg-card type-standard-12 text-secondary border">' + word + '</button>'
                )).join('') +
              '</div>' +
              '<div class="flex flex-col gap-8">' +
                (searchMatches.length
                  ? searchMatches.map(item => (
                      '<div class="bg-card rounded-card p-9 flex items-center gap-9">' +
                        '<img src="' + item.image + '" alt="' + item.title + '" class="rounded-8 object-cover shrink-0" style="width:52px;height:52px;" />' +
                        '<div class="flex flex-col flex-1 min-w-0 gap-3">' +
                          '<span class="type-header-14 text-primary truncate">' + item.title + '</span>' +
                          DDMC.price(item.price, { size: 'compact', unit: item.unit || '', originalPrice: item.originalPrice || '' }) +
                        '</div>' +
                        DDMC.cartButton({ size: 'medium', count: state.cart[item.id] || 0, onClickAttr: 'onclick="handleHomeAddCart(\'' + item.id + '\', event)"' }) +
                      '</div>'
                    )).join('')
                  : '<div class="bg-card rounded-card p-16 text-center type-standard-12 text-tertiary">暂无匹配商品，试试搜索「草莓」或「鸡蛋」</div>') +
              '</div>' +
            '</div>' +
            DDMC.homeIndicator('bg-card') +
          '</div>' +
        '</div>';

      // 独立浏览态下的商品快览半屏
      const detailItem = HOME_PRODUCTS.find(p => p.id === state.detailProductId) || HOME_PRODUCTS[0];
      const detailQty = detailItem ? (state.cart[detailItem.id] || 0) : 0;
      const productSheetHtml =
        '<div id="product-sheet" class="ddmc-sheet-backdrop" data-open="false" onclick="if(event.target===this)DDMC.closeSheet()">' +
          '<div class="ddmc-sheet-panel" data-height="auto">' +
            '<div class="ddmc-sheet-header border-b"><span class="type-header-16 text-primary">商品详情</span><button type="button" class="ddmc-sheet-close" onclick="DDMC.closeSheet()" aria-label="关闭">' + DDMC.icon('Sheet Close', 24) + '</button></div>' +
            '<div class="ddmc-sheet-body p-12 flex flex-col gap-12">' +
              '<div class="bg-card rounded-card p-12 flex gap-12">' +
                '<img src="' + detailItem.image + '" alt="' + detailItem.title + '" class="rounded-8 object-cover shrink-0" style="width:92px;height:92px;" />' +
                '<div class="flex flex-col flex-1 min-w-0 justify-between gap-4">' +
                  '<div class="flex flex-col gap-3">' +
                    '<span class="type-header-16 text-primary">' + detailItem.title + '</span>' +
                    (detailItem.benefit ? '<span class="type-standard-12 text-tertiary">' + detailItem.benefit + '</span>' : '') +
                  '</div>' +
                  DDMC.price(detailItem.price, { size: 'card', unit: detailItem.unit || '', originalPrice: detailItem.originalPrice || '' }) +
                '</div>' +
              '</div>' +
              '<div class="bg-card rounded-card p-12 flex items-center justify-between">' +
                '<span class="type-standard-12 text-secondary">最快 29 分钟送达 · 坏果包赔 · 7+1 品控</span>' +
                (detailQty > 0
                  ? DDMC.stepper({ count: detailQty, onMinusAttr: 'onclick="handleHomeSubCart(\'' + detailItem.id + '\')"', onPlusAttr: 'onclick="handleHomeAddCart(\'' + detailItem.id + '\', event)"' })
                  : '<button type="button" onclick="handleHomeAddCart(\'' + detailItem.id + '\', event)" class="ddmc-btn ddmc-btn--solid ddmc-btn--large">加入购物车</button>') +
              '</div>' +
            '</div>' +
            DDMC.homeIndicator('bg-card') +
          '</div>' +
        '</div>';

      // AI 饮食管家快捷半屏
      const aiSheetHtml =
        '<div id="ai-sheet" class="ddmc-sheet-backdrop" data-open="false" onclick="if(event.target===this)DDMC.closeSheet()">' +
          '<div class="ddmc-sheet-panel" data-height="auto">' +
            '<div class="ddmc-sheet-header border-b"><span class="type-header-16 text-primary">叮咚 AI 饮食管家</span><button type="button" class="ddmc-sheet-close" onclick="DDMC.closeSheet()" aria-label="关闭">' + DDMC.icon('Sheet Close', 24) + '</button></div>' +
            '<div class="ddmc-sheet-body p-12 flex flex-col gap-8">' +
              SCENE_CONFIG.aiPrompts.map((p, idx) => (
                '<div class="bg-card rounded-card p-12 flex items-center justify-between gap-8">' +
                  '<div class="flex flex-col gap-3 min-w-0">' +
                    '<span class="type-header-14 text-primary">' + p.label + '</span>' +
                    '<span class="type-standard-11 text-tertiary">' + p.desc + '</span>' +
                  '</div>' +
                  '<button type="button" onclick="handleAiAddBundle(' + idx + ')" class="ddmc-btn ddmc-btn--solid ddmc-btn--medium shrink-0">一键买齐</button>' +
                '</div>'
              )).join('') +
            '</div>' +
            DDMC.homeIndicator('bg-card') +
          '</div>' +
        '</div>';

      // 消息中心快捷半屏
      const messageSheetHtml =
        '<div id="message-sheet" class="ddmc-sheet-backdrop" data-open="false" onclick="if(event.target===this)DDMC.closeSheet()">' +
          '<div class="ddmc-sheet-panel" data-height="auto">' +
            '<div class="ddmc-sheet-header border-b"><span class="type-header-16 text-primary">消息通知</span><button type="button" class="ddmc-sheet-close" onclick="DDMC.closeSheet()" aria-label="关闭">' + DDMC.icon('Sheet Close', 24) + '</button></div>' +
            '<div class="ddmc-sheet-body p-12 flex flex-col gap-8">' +
              SCENE_CONFIG.messages.map(m => (
                '<div class="bg-card rounded-card p-12 flex items-center justify-between gap-8">' +
                  '<div class="flex flex-col gap-4 min-w-0">' +
                    '<div class="flex items-center gap-6"><span class="type-header-10 px-4 py-2 rounded-3 bg-brand-subtle text-brand">' + m.tag + '</span><span class="type-standard-10 text-tertiary">' + m.time + '</span></div>' +
                    '<span class="type-standard-12 text-primary">' + m.title + '</span>' +
                  '</div>' +
                '</div>'
              )).join('') +
            '</div>' +
            DDMC.homeIndicator('bg-card') +
          '</div>' +
        '</div>';

      document.getElementById('app-sheets').innerHTML =
        dialogHtml +
        couponModalHtml +
        flipModalHtml +
        searchSheetHtml +
        productSheetHtml +
        aiSheetHtml +
        messageSheetHtml +
        '<div id="address-sheet" class="ddmc-sheet-backdrop" data-open="false" onclick="if(event.target===this)DDMC.closeSheet()">' +
          '<div class="ddmc-sheet-panel" data-height="auto">' +
            '<div class="ddmc-sheet-header border-b"><span class="type-header-16 text-primary">选择收货地址</span><button type="button" class="ddmc-sheet-close" onclick="DDMC.closeSheet()" aria-label="关闭">' + DDMC.icon('Sheet Close', 24) + '</button></div>' +
            '<div class="ddmc-sheet-body p-12 flex flex-col gap-8">' +
              SCENE_CONFIG.addresses.map(a => {
                const active = a.title === getAddress().title;
                return (
                  '<button type="button" onclick="handleSelectAddress(\'' + a.id + '\')" class="bg-card rounded-card p-12 flex items-center justify-between text-left" style="' + (active ? 'border:0.5px solid var(--color-border-brand);' : '') + '">' +
                    '<div class="flex flex-col gap-4 min-w-0">' +
                      '<div class="flex items-center gap-6"><span class="type-header-14 text-primary">' + a.title + '</span><span class="type-standard-10 px-4 py-2 rounded-3 bg-brand-subtle text-brand">' + a.tag + '</span></div>' +
                      '<span class="type-standard-11 text-tertiary">' + a.detail + '</span>' +
                    '</div>' +
                    (active ? DDMC.icon('circle-Check', 24, 'icon-brand') : '') +
                  '</button>'
                );
              }).join('') +
            '</div>' +
            DDMC.homeIndicator('bg-card') +
          '</div>' +
        '</div>';
    }

    function renderView(openSheetId) {
      state.cart = DDMC.cart.sync(HOME_PRODUCTS, state.cart);
      const prevScroller = document.getElementById('home-main-scroll');
      const wasLifted = Boolean(prevScroller && prevScroller.scrollTop > 48);
      const localStyle =
        '<style>' +
          '.home-compact-sticky{position:absolute;top:0;left:0;right:0;z-index:var(--z-sticky);display:none;}' +
          '.home-compact-sticky[data-visible="true"]{display:block;}' +
          '.home-icon-scroller{scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;}' +
          '.home-icon-page{scroll-snap-align:start;scroll-snap-stop:always;}' +
          '.home-icon-pill{transition:transform 180ms ease;}' +
        '</style>';

      const bodyContent = state.scrolled
        ? renderBlockHomeHeader() +
          '<div id="home-main-scroll" class="ddmc-page-scroll bg-page">' +
            '<div class="flex flex-col gap-9 pt-9">' +
              renderBlockTodayFrenzy() +
              renderBlockFeedWaterfall() +
            '</div>' +
          '</div>'
        : '<div class="relative flex flex-col flex-1 min-h-0 overflow-hidden">' +
            '<div id="home-compact-sticky" class="home-compact-sticky" data-visible="' + (wasLifted ? 'true' : 'false') + '">' +
              renderScrolledHeaderContent(false) +
            '</div>' +
            '<div id="home-main-scroll" class="ddmc-page-scroll bg-page relative flex flex-col" onscroll="handleHomeScroll(this)">' +
              '<div aria-hidden="true" class="pointer-events-none absolute top-0 left-0 right-0 overflow-hidden" style="height:268px;">' +
                HOME_ASSETS.heroBgSvg +
                '<div class="ddmc-image-dim"></div>' +
              '</div>' +
              renderBlockHomeHeader() +
              '<div class="relative flex flex-col gap-9">' +
                renderBlockIconGrid() +
                renderBlockOutingBanner() +
                renderBlockTodayFrenzy() +
                renderBlockFeedWaterfall() +
              '</div>' +
            '</div>' +
          '</div>';

      document.getElementById('app-root').innerHTML =
        localStyle +
        bodyContent +
        '<div id="home-tabbar-wrap" class="shrink-0">' +
          DDMC.tabBar({ activeKey: 'home', cartCount: DDMC.cart.count(getTotalCartCount()) }) +
        '</div>';

      const iconScroller = document.getElementById('home-icon-scroller');
      if (iconScroller) {
        syncIconGridVisual(iconScroller, state.iconPage);
      }

      renderSheets();
      ensureCountdownTimer();
      if (openSheetId) setTimeout(() => DDMC.openSheet(openSheetId), 30);
    }

    DDMC.setupPrototype({
      states: {
        default:      { label: '首页改版首屏态' },
        scrolled:     { label: '上滑吸顶态' },
        iconSwiped:   { label: '金刚位左滑态' },
        couponModal:  { label: '专属红包弹窗' },
        promoDialog:  { label: '超级品牌周弹窗' },
        addressSheet: { label: '选择收货地址' }
      },
      onRender(stateName) {
        resetByStateName(stateName);
        renderView(stateName === 'addressSheet' ? 'address-sheet' : '');
      },
      onShow() {
        renderView();
      }
    });
