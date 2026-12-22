// 浏览器校验探针：由 browser_check.py 注入到原型副本里执行，结果以 JSON 写到页面末尾读回。
// 三种模式各在独立页面里跑，避免互相污染数据：states 逐个页面、逐个状态巡检；flow 走主流程；clicks 逐个点击一个页面里的控件。
(async () => {
  const { mode, flow, page: only } = window.__ddappProbe;
  const errors = window.__ddappErrors;
  // 用底座改写前的计时器：多页原型会停掉已离开页面的计时器，探针自己的等待不能跟着停
  const wait = ms => new Promise(r => window.__ddappTimeout(r, ms));
  const $$ = (sel, scope) => [...scope.querySelectorAll(sel)];
  const byId = id => document.getElementById(id);
  if (document.readyState !== 'complete') await new Promise(r => window.addEventListener('load', r));

  const viewport = byId('app-viewport');
  const root = byId('app-root');
  const sheets = byId('app-sheets');
  const picker = byId('viewer-page-select');
  // 只有一个页面时 id、title 都为空，报错里不带页面名
  const pages = picker && picker.options.length > 1 ? [...picker.options].map(o => ({ id: o.value, title: o.textContent.trim() })) : [{ id: '', title: '' }];
  const currentPage = () => (pages[0].id ? picker.value : '');
  const goPage = id => {
    if (currentPage() === id) return;
    picker.value = id;
    picker.dispatchEvent(new Event('change'));
  };
  const tabs = () => $$('#viewer-state-tabs [data-state-key]', document);
  // 点真实页签而不是调 setState：渲染抛错时会像用户操作一样冒泡成页面报错，带行号，也不会中断巡检
  const goState = key => tabs().find(b => b.dataset.stateKey === key).click();
  const states = [];
  for (const { id, title } of pages) {
    goPage(id);
    tabs().forEach(b => states.push({ page: id, title, key: b.dataset.stateKey, label: b.textContent.trim() }));
  }
  goPage(pages[0].id);
  const nameOf = ({ title, label }) => (title ? title + ' · ' : '') + label;
  const visit = state => { goPage(state.page); goState(state.key); };
  // 步骤描述里带上当前页面名，报错时才知道是哪一页
  const at = step => { const page = pages.find(p => p.id && p.id === currentPage()); return (page ? '在「' + page.title + '」' : '') + step; };
  const CONTROLS = 'button, a, [onclick], [role="button"]';

  const visible = el => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
  };
  // 打开着的弹层：半屏组件看 data-open，直接渲染在 #app-sheets 里的对话框看是否可见
  const openSheet = () => $$('.ddmc-sheet-backdrop[data-open="true"], :scope > :not(.ddmc-sheet-backdrop)', sheets).filter(visible).pop() || null;
  const labelOf = el => (el.getAttribute('aria-label') || el.innerText || el.getAttribute('title') || '').trim().replace(/\s+/g, ' ').slice(0, 20) || el.tagName.toLowerCase();
  const describe = el => {
    const block = el.closest('[data-ddmc-block]');
    const name = el.id ? '#' + el.id : '<' + el.tagName.toLowerCase() + '>';
    const text = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 16);
    return name + (text ? '「' + text + '」' : '') + (block && block !== el ? '（楼层 ' + block.dataset.ddmcBlock + '）' : '');
  };
  // 倒计时会自己变，不算点击带来的变化
  const still = html => html.replace(/\d{1,2}(?::\d{2}){1,2}/g, '');
  const pageHtml = () => still(root.innerHTML);
  const sheetHtml = () => { const s = openSheet(); return s ? (s.id || 'dialog') + still(s.innerHTML) : ''; };
  const toastText = () => byId('app-toast-text')?.textContent || '';

  // 目标可点区域：弹层打开时只能点弹层里的控件
  const controls = () => {
    const scope = openSheet() || root;
    return $$(CONTROLS, scope).filter(el => visible(el) && !el.disabled && !el.classList.contains('ddmc-sheet-backdrop'));
  };
  const stolenViews = [];
  const click = async (el, step) => {
    const before = { page: pageHtml(), sheet: sheetHtml() };
    if (byId('app-toast-text')) byId('app-toast-text').textContent = '';
    window.__ddappStep = step;
    el.click();
    await wait(60);
    window.__ddappStep = '';
    const result = { page: pageHtml() !== before.page, sheet: sheetHtml() !== before.sheet, toast: toastText() !== '' };
    // 有的画面点过按钮才出现，状态页签里看不到
    if (result.page || result.sheet) stolenTaps().forEach(item => stolenViews.push({ where: step + '之后', ...item }));
    return result;
  };

  // 整个手机屏内横向超出且不能横滑的元素；只报最外层的那一个
  const overflow = () => {
    const limit = viewport.getBoundingClientRect();
    const clipped = el => {
      for (let p = el.parentElement; p && p !== root && p !== sheets; p = p.parentElement) {
        const style = getComputedStyle(p);
        if (/auto|scroll/.test(style.overflowX) && !p.classList.contains('ddmc-page-scroll')) return true;
        if (/hidden|clip/.test(style.overflowX) && !p.classList.contains('ddmc-page-scroll') && p.getBoundingClientRect().right <= limit.right + 1) return true;
      }
      return false;
    };
    const wide = [...$$('*', root), ...$$('*', openSheet() || document.createElement('i'))].filter(el => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.right > limit.right + 1 && !clipped(el);
    });
    return wide.filter(el => !wide.some(other => other !== el && other.contains(el))).slice(0, 3)
      .map(el => describe(el) + ' 超出 ' + Math.round(el.getBoundingClientRect().right - limit.right) + 'px');
  };

  // 手指点在控件中间，实际会点到谁。点击区允许扩到 44×44，超出还能接住点击，说明有一层看不见的伪元素盖在别人上面
  const TOUCH_MIN = 44;
  const stolenTaps = () => {
    const stolen = {};
    controls().forEach(el => {
      const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      const top = document.elementFromPoint(x, y);
      if (!top || !viewport.contains(top) || el.contains(top) || top.contains(el)) return;
      const box = top.getBoundingClientRect();
      const beyond = (at, start, size) => Math.abs(at - start - size / 2) > Math.max(size, TOUCH_MIN) / 2 + 1;
      if (beyond(x, box.left, box.width) || beyond(y, box.top, box.height)) (stolen[labelOf(top)] = stolen[labelOf(top)] || []).push(labelOf(el));
    });
    return Object.entries(stolen).map(([by, names]) => ({ by, names }));
  };

  // 内联事件在全局作用域执行，写在闭包里的函数点了才会报错，这里提前查
  const RESERVED = new Set(['if', 'for', 'while', 'switch', 'catch', 'return', 'function', 'typeof', 'void']);
  const missingHandlers = () => {
    const missing = new Set();
    $$('*', viewport).forEach(el => [...el.attributes].filter(a => a.name.startsWith('on')).forEach(a => {
      const code = a.value.replace(/'[^']*'|"[^"]*"|`[^`]*`/g, "''");
      for (const m of code.matchAll(/(?<![\w$.])([A-Za-z_$][\w$]*)\s*\(/g)) {
        if (!RESERVED.has(m[1]) && (0, eval)('typeof ' + m[1]) === 'undefined') missing.add(m[1]);
      }
    }));
    return [...missing];
  };

  const inspectStates = async () => {
    const classes = new Set(), styles = new Set(), images = new Set(), handlers = new Set(), seen = new Map();
    const shown = [];
    for (const state of states) {
      const label = nameOf(state);
      window.__ddappStep = '切到状态「' + label + '」';
      visit(state);
      await wait(80);
      window.__ddappStep = '';
      const snapshot = pageHtml() + '|' + sheetHtml();
      shown.push({ label, blank: !root.textContent.trim() && !root.querySelector('img, svg'), overflow: overflow(), sameAs: seen.get(snapshot) || '' });
      if (!seen.has(snapshot)) seen.set(snapshot, label);
      stolenTaps().forEach(item => stolenViews.push({ where: '状态「' + label + '」', ...item }));
      $$('*', viewport).forEach(el => {
        el.classList.forEach(name => classes.add(name));
        if (el.getAttribute('style')) styles.add(el.getAttribute('style'));
      });
      $$('img', viewport).filter(i => i.complete && !i.naturalWidth).forEach(i => images.add((i.getAttribute('src') || '空地址').slice(0, 80)));
      missingHandlers().forEach(name => handlers.add(name));
    }
    return { shown, classes: [...classes], styles: [...styles], images: [...images], handlers: [...handlers] };
  };

  // 主按钮：优先看文案，其次看是不是主样式、是不是在吸底栏里
  const MAIN_TEXT = [/去结算|立即结算|提交订单|立即购买|去支付|立即支付|确认支付|确认订单/, /提交|支付|下单|买齐|开通|兑换/, /确认|保存|领取|发布|发送|预约|完成|选好了/];
  const NOT_MAIN = /关闭|返回|取消|清空|删除|更多|搜索|结束|退出|稍后|暂不|暂未|知道了|待支付|^[x×]$/i;
  const score = el => {
    const text = labelOf(el);
    if (NOT_MAIN.test(text) || el.closest('[data-ddmc-block*="TabBar"]')) return 0;
    const rank = MAIN_TEXT.findIndex(re => re.test(text));
    const block = el.closest('[data-ddmc-block]');
    const inBar = !!block && /Bar|Footer/.test(block.dataset.ddmcBlock);
    // 「提交」「开通」这类字眼也会出现在正文里，只有长得像按钮时才算
    let value = rank === 0 || (rank > 0 && (inBar || /ddmc-btn/.test(el.className))) ? 60 - rank * 15 : 0;
    if (/ddmc-btn--(primary|solid|danger)/.test(el.className)) value += 20;
    if (/ddmc-btn--(large|xlarge|xxlarge)/.test(el.className)) value += 5;
    if (inBar) value += 10;
    return value;
  };
  const pickMain = (used, least) => {
    const ranked = controls().filter(el => !used.has(labelOf(el))).map(el => [score(el), el]).filter(([s]) => s >= least).sort((a, b) => b[0] - a[0]);
    return ranked.length ? ranked[0][1] : null;
  };

  const runFlow = async () => {
    const steps = [], used = new Set();
    const planned = flow && flow.length ? flow : null;
    // 多页原型的首页往往没有主按钮，从第一个有主按钮的页面开始走
    if (!planned) goPage((pages.find(p => { goPage(p.id); return pickMain(used, 30); }) || pages[0]).id);
    const start = pageHtml();
    let jumped = false;
    for (let i = 0; i < (planned ? planned.length : 6); i++) {
      const el = planned
        ? controls().filter(c => labelOf(c).includes(planned[i]) || c.textContent.includes(planned[i])).sort((a, b) => a.textContent.length - b.textContent.length)[0]
        : pickMain(used, i && !jumped ? 20 : 30);
      if (!el) {
        if (planned) return { steps, missing: planned[i], index: i + 1 };
        break;
      }
      const label = planned ? planned[i] : labelOf(el);
      used.add(labelOf(el));
      const from = currentPage();
      const result = await click(el, at('点击「' + label + '」'));
      steps.push({ label, ...result });
      jumped = currentPage() !== from;
      if (!planned && !openSheet() && !jumped) break;
    }
    return { steps, changed: pageHtml() !== start, jumped, sheetOpen: !!openSheet() };
  };

  const isCurrentTab = el => el.getAttribute('aria-current') === 'page';
  const signature = el => (el.getAttribute('onclick') || '') + '|' + labelOf(el);
  // 本来就选中的页签再点一次没变化是正常的：先点同组的另一项切走，再点回来，仍没变化才算没反应
  const isDead = async sign => {
    const group = sign.split('(')[0];
    const sibling = group && controls().find(c => signature(c) !== sign && signature(c).split('(')[0] === group);
    if (!sibling) return true;
    await click(sibling, at('点击「' + labelOf(sibling) + '」'));
    const el = controls().find(c => signature(c).split('|')[0] === sign.split('|')[0]);
    if (!el) return false;
    const result = await click(el, at('点击「' + labelOf(el) + '」'));
    return !result.page && !result.sheet;
  };

  const runClicks = async () => {
    const seen = new Set(), dead = [];
    let clicked = 0, toastOnly = 0;
    for (const state of states.filter(s => s.page === (only || pages[0].id))) {
      visit(state);
      await wait(30);
      for (const sign of [...new Set(controls().map(signature))]) {
        if (seen.has(sign)) continue;
        if (clicked >= 200) break;
        visit(state);
        await wait(20);
        const el = controls().find(c => signature(c) === sign);
        if (!el) continue;
        seen.add(sign);
        clicked++;
        const label = labelOf(el);
        const result = await click(el, at('点击「' + label + '」'));
        if (!result.page && !result.sheet) {
          if (result.toast) toastOnly++;
          else if (!isCurrentTab(el) && await isDead(sign)) dead.push(label);
        }
      }
    }
    return { clicked, toastOnly, dead: [...new Set(dead)] };
  };

  let result = {};
  try {
    result = await { states: inspectStates, flow: runFlow, clicks: runClicks }[mode]();
  } catch (err) {
    errors.push({ message: '探针中断：' + (err && err.message || err), line: 0, step: window.__ddappStep });
  }
  result.states = states;
  result.stolen = stolenViews;
  result.errors = errors;
  const pre = document.createElement('pre');
  pre.id = 'ddapp-probe';
  pre.textContent = JSON.stringify(result);
  document.body.appendChild(pre);
})();
