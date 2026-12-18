/* Landau V5.1 Beta · 内页外壳脚本
   默认进入深空夜读、把主题按钮的“去属性=浅色”翻译成显式 light、
   补一个键盘跳转链接、补窄屏品牌可访问名、补平图注标题层级。
   窄屏把「搜索/符号/笔记」收进可见的「工具」入口，并给横向滚动的图与公式加渐隐状态。
   不改正文、公式或交互实验。 */
(function () {
  'use strict';
  var root = document.documentElement;
  var KEY = 'ld-mode';
  /* 供 CSS 判断脚本已生效：无脚本时保留浏览器原生滚动条，不退化成无提示的裁切 */
  root.setAttribute('data-shell', 'on');
  function read(k) {
    try { return localStorage.getItem(k); } catch (e) { return null; }
  }
  /* 1. 首帧前定色：默认夜读，只有主动选过日读才走浅色 */
  var saved = read(KEY);
  root.setAttribute('data-mode', saved === 'light' ? 'light' : 'night');

  /* 2. 旧主题按钮用“移除属性”表示浅色；这里补成显式 light，避免闪烁与状态错位 */
  if (window.MutationObserver) {
    new MutationObserver(function () {
      if (!root.hasAttribute('data-mode')) root.setAttribute('data-mode', 'light');
    }).observe(root, { attributes: true, attributeFilter: ['data-mode'] });
  }

  /* 3. 键盘跳转：首个可聚焦元素直达正文 */
  function skip() {
    var main = document.querySelector('main.wrap, main');
    if (!main || document.querySelector('.v51Skip')) return;
    if (!main.id) main.id = 'main';
    var a = document.createElement('a');
    a.className = 'v51Skip';
    a.href = '#' + main.id;
    a.textContent = '跳到正文';
    document.body.insertBefore(a, document.body.firstChild);
  }

  /* 4. 窄屏品牌文字被隐藏，补一个等价的可访问名（不新增可见文字） */
  function brandName() {
    var brand = document.querySelector('.topbar .brand');
    if (!brand || brand.getAttribute('aria-label')) return;
    var name = (brand.textContent || '').replace(/\s+/g, ' ').trim();
    if (name) brand.setAttribute('aria-label', name);
  }

  /* 5. 图注标题是图的标题而不是章节标题：按二级标题暴露，补平 h1→h3 的层级跳级 */
  function figureHeads() {
    var heads = document.querySelectorAll('.lab-head h3');
    for (var i = 0; i < heads.length; i++) {
      if (heads[i].getAttribute('role') === 'heading') continue;
      heads[i].setAttribute('role', 'heading');
      heads[i].setAttribute('aria-level', '2');
    }
  }

  /* 6. 顶栏「目录 / 总目录」的近义差别写进可访问名与提示 */
  function navLabels() {
    var nav = document.querySelector('.topnav');
    if (nav) nav.setAttribute('aria-label', '站内导航');
    var as = document.querySelectorAll('.topnav a');
    for (var i = 0; i < as.length; i++) {
      var a = as[i];
      var text = (a.textContent || '').trim();
      if (text === '目录' && !a.getAttribute('aria-label')) {
        a.setAttribute('aria-label', '本卷目录');
        a.setAttribute('title', '本卷目录：这一卷的全部课节');
      } else if (text === '总目录' && !a.getAttribute('aria-label')) {
        a.setAttribute('aria-label', '全站总目录');
        a.setAttribute('title', '全站总目录：八卷全部课节');
      } else if (text === '进度' && !a.getAttribute('aria-label')) {
        a.setAttribute('aria-label', '学习进度');
      }
    }
  }

  /* 6b. 课页顶栏：上一课 / 当前课 / 下一课
     数据只取页内已有的 .lesson-nav 链接，不新增请求；当前课号取自 URL。 */
  var LESSON_PATH = /\/(?:sample|vol\d+)\/(L\d+-\d+)\.html$/;

  function lessonCodeOf(href) {
    if (!href) return '';
    var m = /(?:^|\/)(L\d+-\d+)\.html(?:[?#].*)?$/.exec(href);
    return m ? m[1] : '';
  }

  function lessonNavModel() {
    var m = LESSON_PATH.exec(location.pathname);
    if (!m) return null;
    var model = { code: m[1], prev: null, next: null };
    var nav = document.querySelector('.lesson-nav');
    if (!nav) return model;
    var as = nav.querySelectorAll('a[href]');
    for (var i = 0; i < as.length; i++) {
      var a = as[i];
      var cls = a.className || '';
      if (/(?:^|\s)next(?:\s|$)/.test(cls)) {
        if (!model.next) model.next = a;
      } else if (!model.prev) {
        model.prev = a;
      }
    }
    return model;
  }

  function lessonTitle(source) {
    if (!source) return '';
    var to = source.querySelector('.to');
    return ((to ? to.textContent : source.textContent) || '')
      .replace(/[←→]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function currentLessonTitle() {
    var h = document.querySelector('article.lesson h1');
    return h ? (h.textContent || '').replace(/\s+/g, ' ').trim() : '';
  }

  function lessonItem(role, source, label) {
    var href = source ? source.getAttribute('href') : '';
    var isIndex = /(?:^|\/)index\.html(?:[?#].*)?$/.test(href || '');
    var node;
    if (href) {
      node = document.createElement('a');
      node.href = href;
      node.setAttribute('data-ld-lesson', role);
      node.textContent = isIndex ? '卷目录' : label;
      if (isIndex) {
        node.setAttribute('aria-label', '返回本卷目录');
      } else {
        var code = lessonCodeOf(href) || href;
        var name = lessonTitle(source);
        node.setAttribute('aria-label', label + ' ' + code + (name ? '：' + name : ''));
      }
      node.title = node.getAttribute('aria-label');
    } else {
      var note = role === 'prev' ? '本页没有上一课' : '本课没有下一课';
      node = document.createElement('span');
      node.className = 'ld-lesson-off';
      node.setAttribute('data-ld-lesson', role);
      node.textContent = label;
      /* span 映射 generic，ARIA 1.2 下 Firefox 不取 aria-label；用真实文本补全 */
      var sr = document.createElement('span');
      sr.className = 'v51-sr-only';
      sr.textContent = '（' + note + '）';
      node.appendChild(sr);
      node.title = note;
    }
    return node;
  }

  function lessonNav() {
    var bar = document.querySelector('.topbar');
    var nav = bar && bar.querySelector('.topnav');
    var model = lessonNavModel();
    if (!nav || !model || nav.getAttribute('data-ld-lesson') === '1') return;
    nav.setAttribute('data-ld-lesson', '1');

    var as = Array.prototype.slice.call(nav.querySelectorAll('a'));
    for (var i = 0; i < as.length; i++) {
      var a = as[i];
      var text = (a.textContent || '').trim();
      var href = a.getAttribute('href') || '';
      /* 旧顶栏的 01–06 只是硬编码的邻近课号，换成全站一致的上一课/当前课/下一课 */
      if (/^\d{1,2}$/.test(text) && /L\d+-\d+\.html(?:[?#].*)?$/.test(href)) {
        a.parentNode.removeChild(a);
        continue;
      }
      if (a.getAttribute('aria-current') === 'page') a.removeAttribute('aria-current');
    }

    var frag = document.createDocumentFragment();
    frag.appendChild(lessonItem('prev', model.prev, '上一课'));

    var cur = document.createElement('a');
    cur.href = location.pathname.split('/').pop() || '';
    cur.textContent = model.code;
    cur.setAttribute('data-ld-lesson', 'current');
    cur.setAttribute('aria-current', 'page');
    var curName = currentLessonTitle();
    cur.setAttribute('aria-label', '当前课 ' + model.code + (curName ? '：' + curName : ''));
    cur.title = cur.getAttribute('aria-label');
    frag.appendChild(cur);

    frag.appendChild(lessonItem('next', model.next, '下一课'));
    nav.insertBefore(frag, nav.firstChild);
  }

  /* 6c. 本课小节：复用页内 h2[id]，浮层不占排版、开合不改变 scrollHeight */
  function sectionMenu() {
    var bar = document.querySelector('.topbar');
    var article = document.querySelector('article.lesson');
    /* foundation 是基座示例页，不挂「本课小节」 */
    if (/\/foundation\.html$/.test(location.pathname)) return;
    if (!bar || !article || bar.querySelector('.top-sections')) return;
    var heads = Array.prototype.filter.call(article.querySelectorAll('h2[id]'), function (h) {
      return !h.closest('.glossary-block');
    });
    if (!heads.length) return;

    var box = document.createElement('details');
    box.className = 'top-sections';
    var sum = document.createElement('summary');
    /* 单一可见串即可访问名，不再依赖 aria-label，也不会在 flex 项间插空格 */
    sum.textContent = '本课小节：' + heads.length + ' 个';
    box.appendChild(sum);

    var panel = document.createElement('nav');
    panel.className = 'top-sections-panel';
    panel.setAttribute('aria-label', '本课小节');
    var list = document.createElement('ol');
    for (var i = 0; i < heads.length; i++) {
      var h = heads[i];
      var li = document.createElement('li');
      var a = document.createElement('a');
      /* KaTeX 会在 h2 里同时留一份 MathML；title 只取可见层，避免把
         “i\\mathrm ii”这类残片读进小节列表。 */
      var clone = h.cloneNode(true);
      Array.prototype.forEach.call(clone.querySelectorAll('.katex-mathml'), function (m) {
        m.parentNode.removeChild(m);
      });
      var title = (clone.textContent || '').replace(/\s+/g, ' ').trim();
      a.href = '#' + h.id;
      a.setAttribute('data-ld-section', h.id);
      a.textContent = title;
      a.title = title;
      li.appendChild(a);
      list.appendChild(li);
    }
    panel.appendChild(list);
    box.appendChild(panel);
    bar.insertBefore(box, bar.querySelector('.theme-toggle') || bar.querySelector('.readbar') || null);

    panel.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a[data-ld-section]') : null;
      if (!a) return;
      var id = a.getAttribute('data-ld-section');
      var target = document.getElementById(id);
      if (!target) return;
      /* 复用 scroll-padding-top 定位；用 instant 避免验收与低动效下等平滑滚动 */
      e.preventDefault();
      box.open = false;
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      try {
        target.scrollIntoView({ block: 'start', behavior: 'instant' });
      } catch (err) {
        location.hash = '#' + id;
      }
      try { history.replaceState(null, '', '#' + id); } catch (err) {}
      try { target.focus({ preventScroll: true }); } catch (err) {}
    });
  }

  /* 6d. 阅读进度条：所有课页都由外壳驱动，宽比 = 已滚比例 */
  function readProgress() {
    var bar = document.querySelector('.topbar .readbar i');
    if (!bar) return;
    function upd() {
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      var pct = max > 0 ? Math.min(1, Math.max(0, (h.scrollTop || 0) / max)) : 0;
      bar.style.width = (pct * 100).toFixed(3) + '%';
    }
    document.addEventListener('scroll', upd, { passive: true });
    window.addEventListener('resize', upd);
    window.addEventListener('load', upd);
    upd();
  }

  /* 7. 窄屏工具入口：把 搜索 / 符号 / 笔记 从横滚条里收进一个可见的「工具」菜单 */
  var mqTools = window.matchMedia ? window.matchMedia('(max-width:860px)') : { matches: false };
  var toolsEl = null, toolsPanel = null, syncing = false;

  function isToolLink(a) {
    if (a.hasAttribute('data-ld-nav') || a.hasAttribute('data-global-nav')) return true;
    var href = a.getAttribute('href') || '';
    return /(?:^|\/)(?:search|symbols|progress)\.html(?:[?#].*)?$/.test(href) ||
      /(?:^|\/)notes\/manage\.html(?:[?#].*)?$/.test(href);
  }

  /* 目录 / 总目录也是主航项：窄屏一并收进工具面板，把整行让给课节序号 */
  function isNavExtra(a) {
    var t = (a.textContent || '').trim();
    return (t === '目录' || t === '总目录') && !isToolLink(a);
  }

  function toolRank(a) {
    var t = (a.textContent || '').trim();
    return t === '搜索' ? 0 : (t === '符号' ? 1 : (t === '笔记' ? 2 : (t === '进度' ? 3 : (t === '目录' ? 4 : 5))));
  }

  function hrefKey(a) {
    var h = a.getAttribute('href') || '';
    try {
      var u = new URL(h, location.href);
      return u.pathname;
    } catch (e) {
      return h;
    }
  }

  function updateToolsLabel() {
    if (!toolsEl) return;
    var sum = toolsEl.querySelector('summary');
    if (!sum) return;
    var labels = [], as = toolsPanel ? toolsPanel.querySelectorAll('a') : [];
    for (var i = 0; i < as.length; i++) {
      var t = (as[i].textContent || '').trim();
      if (t) labels.push(t);
    }
    sum.setAttribute('aria-label', '工具菜单');
  }

  function makeTools(bar) {
    toolsEl = document.createElement('details');
    toolsEl.className = 'top-tools';
    var sum = document.createElement('summary');
    sum.textContent = '工具';
    sum.setAttribute('aria-label', '工具菜单');
    toolsEl.appendChild(sum);
    toolsPanel = document.createElement('div');
    toolsPanel.className = 'top-tools-panel';
    toolsEl.appendChild(toolsPanel);
    toolsEl.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('a')) toolsEl.open = false;
    });
    var anchor = bar.querySelector('.theme-toggle') || bar.querySelector('.readbar');
    bar.insertBefore(toolsEl, anchor || null);
  }

  function syncTools() {
    if (syncing) return;
    syncing = true;
    try {
      var bar = document.querySelector('.topbar');
      var nav = bar && bar.querySelector('.topnav');
      if (!bar || !nav) return;
      if (!mqTools.matches) {
        if (toolsEl && toolsEl.parentNode) {
          var back = toolsPanel.querySelectorAll('a');
          for (var i = 0; i < back.length; i++) {
            if (back[i].parentNode !== nav) nav.appendChild(back[i]);
          }
          toolsEl.parentNode.removeChild(toolsEl);
        }
        toolsEl = null;
        toolsPanel = null;
        return;
      }
      var links = [], boxes = [nav, toolsPanel];
      for (var b = 0; b < boxes.length; b++) {
        if (!boxes[b]) continue;
        var as = boxes[b].querySelectorAll('a');
        for (var j = 0; j < as.length; j++) {
          if (!isToolLink(as[j]) && !isNavExtra(as[j])) continue;
          /* 工具菜单不放指回当前页的自链；留在主航里，窄屏也仍然可达 */
          if (isToolLink(as[j]) && hrefKey(as[j]) === location.pathname) continue;
          links.push(as[j]);
        }
      }
      /* paper.js 与 landau-pack.js 各自补过入口；迁移后按目标地址去重，避免菜单里出现两份 */
      var seen = {}, uniq = [];
      for (var u = 0; u < links.length; u++) {
        var key = hrefKey(links[u]);
        if (seen[key]) {
          if (links[u].parentNode) links[u].parentNode.removeChild(links[u]);
          continue;
        }
        seen[key] = 1;
        uniq.push(links[u]);
      }
      links = uniq;
      if (!links.length) {
        if (toolsEl) {
          toolsEl.style.display = 'none';
          updateToolsLabel();
        }
        return;
      }
      if (!toolsEl) makeTools(bar);
      toolsEl.style.display = '';
      links.sort(function (x, y) { return toolRank(x) - toolRank(y); });
      for (var k = 0; k < links.length; k++) {
        if (toolsPanel.children[k] !== links[k]) {
          toolsPanel.insertBefore(links[k], toolsPanel.children[k] || null);
        }
      }
      updateToolsLabel();
      navGroups();
    } finally {
      syncing = false;
    }
  }

  /* 7b. 顶栏分组：课节组与工具组之间留一处可见分隔（仅桌面宽度） */
  function navGroups() {
    var bar = document.querySelector('.topbar');
    var nav = bar && bar.querySelector('.topnav');
    if (!nav) return;
    var as = nav.querySelectorAll('a');
    var firstTool = null;
    for (var j = 0; j < as.length; j++) {
      var a = as[j];
      if (isToolLink(a)) {
        a.classList.add('ld-nav-tool');
        a.classList.remove('ld-nav-lesson');
        if (!firstTool) firstTool = a;
      } else {
        a.classList.add('ld-nav-lesson');
        a.classList.remove('ld-nav-tool');
      }
    }
    var marks = nav.querySelectorAll('[aria-current="page"], .ld-lesson-off');
    for (var m = 0; m < marks.length; m++) marks[m].classList.add('ld-nav-lesson');
    var old = nav.querySelectorAll('.ld-nav-sep');
    var keep = !mqTools.matches && firstTool && firstTool.previousElementSibling &&
      firstTool.previousElementSibling.classList.contains('ld-nav-sep');
    for (var i = old.length - 1; i >= 0; i--) {
      if (keep && old[i] === firstTool.previousElementSibling) continue;
      old[i].parentNode.removeChild(old[i]);
    }
    if (keep) return;
    if (mqTools.matches || !firstTool || !firstTool.previousElementSibling) return;
    var sep = document.createElement('span');
    sep.className = 'ld-nav-sep';
    sep.setAttribute('aria-hidden', 'true');
    nav.insertBefore(sep, firstTool);
  }

  /* 7c. 空态主行动：搜索/符号无结果时只给一个「清空搜索」按钮 */
  function emptyActions() {
    var main = document.querySelector('main.sr-page, main.symbols-page');
    if (!main) return;
    var input = main.querySelector('input[type="search"]');
    if (!input) return;
    var empty = main.querySelector('.sr-empty, .sym-empty');
    var stale = main.querySelectorAll('.ld-empty-action');
    for (var s = stale.length - 1; s >= 0; s--) {
      if (!empty || stale[s].parentNode !== empty) stale[s].parentNode.removeChild(stale[s]);
    }
    if (!empty) return;
    var hasPrimary = main.querySelector('.sr-retry, .prog-retry');
    if (hasPrimary || !input.value.trim()) return;
    if (empty.querySelector('.ld-empty-action')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ld-empty-action';
    btn.textContent = '清空搜索';
    btn.addEventListener('click', function () {
      input.value = '';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      try { input.focus(); } catch (err) {}
    });
    empty.appendChild(btn);
  }

  function watchEmpty() {
    var main = document.querySelector('main.sr-page, main.symbols-page');
    if (!main || !window.MutationObserver) return;
    var timer = 0;
    new MutationObserver(function () {
      window.clearTimeout(timer);
      timer = window.setTimeout(emptyActions, 0);
    }).observe(main, { childList: true, subtree: true, characterData: true });
    emptyActions();
  }

  /* 8. 横向滚动状态：图与公式在还有右侧内容时给渐隐，滚动到底自动撤掉 */
  /* 可横滚图的读屏名称：图号 + 图注（去掉 MathML 残片）+ 操作说明 */
  function figName(st) {
    var fig = st.closest && st.closest('figure.lab');
    var no = '', title = '';
    if (fig) {
      var n = fig.querySelector('.fig-no');
      no = n ? (n.textContent || '').replace(/\s+/g, ' ').trim() : '';
      var h = fig.querySelector('.lab-head h3');
      if (h) {
        var clone = h.cloneNode(true);
        Array.prototype.forEach.call(clone.querySelectorAll('.katex-mathml'), function (m) {
          m.parentNode.removeChild(m);
        });
        title = (clone.textContent || '').replace(/\s+/g, ' ').trim();
      }
    }
    var head = no && title ? no + '：' + title : (title || no || '插图');
    return head + '。图较宽，可横向滚动查看';
  }

  function sectionMap(article) {
    var last = 'root', n = 0;
    if (!window.NodeFilter || !document.createTreeWalker) return;
    var walker = document.createTreeWalker(article, NodeFilter.SHOW_ELEMENT, null);
    while (walker.nextNode()) {
      var el = walker.currentNode;
      if (el.tagName === 'H2') last = el.id || ('h2-' + (++n));
      else if (el.classList && (el.classList.contains('katex-display') || el.classList.contains('lab-stage'))) el.__ldSec = last;
    }
  }

  function markScroll(el) {
    var hidden = el.scrollWidth - el.clientWidth;
    var more = hidden > 2;
    var end = !more || el.scrollLeft + el.clientWidth >= el.scrollWidth - 2;
    var state = !more ? 'none' : (end ? 'end' : 'more');
    if (el.getAttribute('data-scrollx') !== state) el.setAttribute('data-scrollx', state);
    var isFig = !!(el.classList && el.classList.contains('lab-stage'));
    /* 同一对象只留一个 tab stop：父级已可聚焦（如公式卡 .eq）时不再挂 tabindex */
    var parentStop = !!(el.parentElement && el.parentElement.closest('[tabindex="0"]'));
    if (more) {
      var cap = el.classList && el.classList.contains('katex-display') ? 28 : 36;
      el.style.setProperty('--swipe-fade', Math.min(cap, hidden).toFixed(1) + 'px');
      if (!parentStop) {
        el.setAttribute('tabindex', '0');
        if (isFig) {
          el.setAttribute('role', 'group');
          el.setAttribute('aria-label', figName(el));
          el.setAttribute('data-ld-name', '1');
        }
      } else {
        /* 首轮可能先挂了 tabindex（公式卡后到），这里回撤 */
        el.removeAttribute('tabindex');
      }
    } else {
      el.style.removeProperty('--swipe-fade');
      el.removeAttribute('tabindex');
      if (isFig && el.getAttribute('data-ld-name') === '1') {
        el.removeAttribute('data-ld-name');
        el.removeAttribute('role');
        el.removeAttribute('aria-label');
      }
    }
    var wrap = el.closest && el.closest('.eq-wrap, .lab-stage-wrap');
    if (wrap) wrap.setAttribute('data-scrollx', state);
    var fig = el.closest && el.closest('figure.lab');
    if (fig) fig.setAttribute('data-figscroll', state);
  }

  function bindScroller(el) {
    if (el.getAttribute('data-ld-scroll') === '1') {
      markScroll(el);
      return;
    }
    el.setAttribute('data-ld-scroll', '1');
    el.addEventListener('scroll', function () { markScroll(el); }, { passive: true });
    if (window.ResizeObserver) {
      new ResizeObserver(function () { markScroll(el); }).observe(el);
    }
    markScroll(el);
  }

  function wrapEq(eq) {
    var p = eq.parentElement;
    if (p && p.classList.contains('eq-wrap')) return p;
    var w = document.createElement('div');
    w.className = 'eq-wrap';
    p.insertBefore(w, eq);
    w.appendChild(eq);
    return w;
  }

  function wrapStage(st) {
    var p = st.parentElement;
    if (p && p.classList.contains('lab-stage-wrap')) return p;
    var w = document.createElement('div');
    w.className = 'lab-stage-wrap';
    p.insertBefore(w, st);
    w.appendChild(st);
    return w;
  }

  function makeHint(wrap, cls) {
    var hint = wrap.querySelector(':scope > .' + cls);
    if (!hint) {
      hint = document.createElement('span');
      hint.className = cls;
      hint.textContent = '左右滑动查看';
      wrap.appendChild(hint);
    }
    return hint;
  }

  function clearHints(article) {
    var hints = article.querySelectorAll('.eq-swipe, .fig-swipe');
    for (var i = hints.length - 1; i >= 0; i--) hints[i].parentNode.removeChild(hints[i]);
  }

  function figureScroll() {
    var article = document.querySelector('article.lesson');
    if (!article) return;
    var stages = article.querySelectorAll('figure.lab .lab-stage');
    var used = {};
    for (var i = 0; i < stages.length; i++) {
      var st = stages[i];
      if (!st.querySelector('svg')) continue;
      var fig = st.closest('figure.lab');
      if (!fig) continue;
      /* 只处理纯静态图；实验台/动画 demo 的滑杆与滚动行为保持原样 */
      if (fig.querySelector('.lab-controls, input, button, canvas, select, textarea')) continue;
      fig.setAttribute('data-ld-static', '1');
      var sec = st.__ldSec || 'root';
      if (st.scrollWidth - st.clientWidth > 2 && !used[sec]) {
        used[sec] = 1;
        makeHint(wrapStage(st), 'fig-swipe');
      }
      bindScroller(st);
    }
  }

  function eqScroll() {
    var article = document.querySelector('article.lesson');
    if (!article) return;
    var nodes = article.querySelectorAll('.katex-display');
    var used = {};
    for (var i = 0; i < nodes.length; i++) {
      var kd = nodes[i];
      var hidden = kd.scrollWidth - kd.clientWidth;
      var eq = kd.closest('.eq');
      /* 每节最多一条提示，且只有实际溢出 ≥32px 才提示；其余只保留渐隐 */
      if (eq && hidden >= 32) {
        var sec = kd.__ldSec || 'root';
        if (!used[sec]) {
          used[sec] = 1;
          makeHint(wrapEq(eq), 'eq-swipe');
        }
      }
      bindScroller(kd);
      /* 公式卡里的 .eq 已是一个 tab stop + role=button：内层不再叠 group 语义 */
      if (hidden > 2 && !kd.closest('.eq[data-eq-card]')) {
        kd.setAttribute('role', 'group');
        kd.setAttribute('aria-label', '公式较宽，可横向滚动查看');
      } else {
        kd.removeAttribute('role');
        kd.removeAttribute('aria-label');
      }
    }
  }

  function refreshScroll() {
    var article = document.querySelector('article.lesson');
    if (!article) return;
    sectionMap(article);
    clearHints(article);
    figureScroll();
    eqScroll();
  }

  function enhance() {
    skip();
    brandName();
    figureHeads();
    navLabels();
    lessonNav();
    navGroups();
    sectionMenu();
    readProgress();
    syncTools();
    watchEmpty();
    /* paper.js / landau-pack.js 在 DOMContentLoaded 里补入口，晚一拍再收一次 */
    window.setTimeout(syncTools, 0);
    window.setTimeout(syncTools, 200);
    window.setTimeout(navGroups, 240);
    refreshScroll();
    if (window.MutationObserver) {
      var nav = document.querySelector('.topbar .topnav');
      if (nav) new MutationObserver(syncTools).observe(nav, { childList: true });
    }
    if (mqTools.addEventListener) mqTools.addEventListener('change', syncTools);
    document.addEventListener('click', function (e) {
      var sections = document.querySelector('.topbar .top-sections');
      if (sections && sections.open && !sections.contains(e.target)) sections.open = false;
      if (toolsEl && toolsEl.open && !toolsEl.contains(e.target)) toolsEl.open = false;
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      var sections = document.querySelector('.topbar .top-sections');
      if (sections && sections.open) {
        sections.open = false;
        var secSum = sections.querySelector('summary');
        if (secSum) { try { secSum.focus({ preventScroll: true }); } catch (err) {} }
        return;
      }
      if (toolsEl && toolsEl.open) {
        toolsEl.open = false;
        var sum = toolsEl.querySelector('summary');
        if (sum) { try { sum.focus({ preventScroll: true }); } catch (err) {} }
      }
    });
    window.addEventListener('load', refreshScroll);
    window.addEventListener('resize', function () {
      window.clearTimeout(syncTools._t);
      syncTools._t = window.setTimeout(refreshScroll, 160);
    });
    /* 字体与 KaTeX 排版可能晚一拍，再补一次横向状态 */
    window.setTimeout(refreshScroll, 320);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', enhance, { once: true });
  } else {
    enhance();
  }
})();
