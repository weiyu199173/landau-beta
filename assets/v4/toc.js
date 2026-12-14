/* 第四版共享壳 · 目录与工作台交互
   职责：
   1. 从 #v4Doc h2[id] 自动生成目录；滚动高亮；顶部进度条。
   2. 左栏收起/展开：顶栏与图标轨按钮、Ctrl/Cmd+B、localStorage、inert、焦点回归。
   3. 通用浮层 V4UI：桌面右侧面板 / 手机底部 sheet，公式与词条共用。
   4. 主题切换：写入 <html data-v4-mode> 与 localStorage['v4.mode']。 */
(function (w, d) {
  'use strict';
  var root = d.documentElement;
  var UI = {};
  var MOBILE = 960;

  function q(s, r) { return (r || d).querySelector(s); }
  function qa(s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); }
  function isMobile() { return w.innerWidth <= MOBILE; }
  function reduced() {
    return root.getAttribute('data-v4-reduced') === 'true' ||
      !!(w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function ready(fn) {
    if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', fn);
    else fn();
  }
  function renderMath(box) {
    if (!box || !w.renderMathInElement) return;
    try {
      w.renderMathInElement(box, {
        delimiters: [
          { left: '\\[', right: '\\]', display: true },
          { left: '\\(', right: '\\)', display: false },
          { left: '$$', right: '$$', display: true }
        ],
        throwOnError: false,
        ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code']
      });
    } catch (e) {}
  }
  UI.renderMath = renderMath;
  UI.isMobile = isMobile;
  UI.reduced = reduced;

  /* ---------- 浮层 ---------- */
  var panel, scrim, panelBody, panelTitle, panelKicker, closeBtn, openKind = null, lastFocus = null;

  function buildPanel() {
    if (panel) return;
    scrim = d.createElement('div');
    scrim.className = 'v4-scrim';
    scrim.setAttribute('aria-hidden', 'true');
    panel = d.createElement('aside');
    panel.className = 'v4-panel';
    panel.id = 'v4Panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-labelledby', 'v4PanelTitle');
    panel.setAttribute('aria-hidden', 'true');
    panel.innerHTML =
      '<div class="v4-dialog-head"><div>' +
      '<p class="v4-panel-kicker"></p>' +
      '<h2 class="v4-panel-title" id="v4PanelTitle" tabindex="-1"></h2>' +
      '</div><button type="button" class="v4-panel-close" aria-label="关闭面板">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">' +
      '<path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
      '<div class="v4-panel-body" id="v4PanelBody"></div>';
    panelBody = q('#v4PanelBody', panel);
    panelTitle = q('#v4PanelTitle', panel);
    panelKicker = q('.v4-panel-kicker', panel);
    closeBtn = q('.v4-panel-close', panel);
    d.body.appendChild(scrim);
    d.body.appendChild(panel);
    closeBtn.addEventListener('click', UI.close);
    scrim.addEventListener('click', UI.close);
    panel.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var f = qa('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])', panel)
        .filter(function (el) { return el.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && d.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && d.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    panelBody.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a) return;
      var target = d.getElementById(a.getAttribute('href').slice(1));
      e.preventDefault();
      UI.close();
      if (target) setTimeout(function () {
        target.scrollIntoView({ block: 'start', behavior: reduced() ? 'auto' : 'smooth' });
      }, 80);
    });
  }

  function lock(on) {
    qa('.v4-mast,.v4-workbench,.v4-statusbar,.v4-bottom-bar').forEach(function (el) {
      try { el.inert = on; } catch (e) {}
    });
  }

  UI.open = function (o) {
    buildPanel();
    openKind = o.kind || 'term';
    panel.className = 'v4-panel v4-panel--' + openKind;
    panelKicker.textContent = o.kicker || '';
    panelTitle.textContent = o.title || '';
    panelBody.innerHTML = o.html || '';
    lastFocus = o.trigger || d.activeElement;
    renderMath(panelBody);
    panel.classList.add('on');
    scrim.classList.add('on');
    panel.setAttribute('aria-hidden', 'false');
    root.classList.add('v4-locked');
    lock(true);
    panelBody.scrollTop = 0;
    closeBtn.focus();
  };

  UI.update = function (o) {
    if (!panel || !panel.classList.contains('on')) return;
    panel.className = 'v4-panel v4-panel--' + (o.kind || openKind || 'term') + ' on';
    if (o.kicker != null) panelKicker.textContent = o.kicker;
    if (o.title != null) panelTitle.textContent = o.title;
    if (o.html != null) panelBody.innerHTML = o.html;
    renderMath(panelBody);
    panelBody.scrollTop = 0;
    panelTitle.focus();
  };

  UI.close = function () {
    if (!panel || !panel.classList.contains('on')) return;
    panel.classList.remove('on');
    scrim.classList.remove('on');
    panel.setAttribute('aria-hidden', 'true');
    root.classList.remove('v4-locked');
    lock(false);
    try { d.dispatchEvent(new CustomEvent('v4:close', { detail: { kind: openKind } })); } catch (e) {}
    openKind = null;
    if (lastFocus && lastFocus.focus) {
      try { lastFocus.focus({ preventScroll: true }); } catch (e) { lastFocus.focus(); }
    }
  };

  UI.isOpen = function () { return !!(panel && panel.classList.contains('on')); };
  UI.kind = function () { return openKind; };
  w.V4UI = UI;

  /* ---------- 主题 ---------- */
  function setMode(mode, persist) {
    root.setAttribute('data-v4-mode', mode);
    qa('[data-v4-mode-toggle]').forEach(function (b) {
      var night = mode === 'night';
      b.setAttribute('aria-pressed', night ? 'true' : 'false');
      b.setAttribute('aria-label', night ? '切换到日间模式' : '切换到夜间模式');
      b.title = night ? '切换到日间模式' : '切换到夜间模式';
    });
    if (persist) { try { localStorage.setItem('v4.mode', mode); } catch (e) {} }
    try { d.dispatchEvent(new CustomEvent('v4:mode', { detail: { mode: mode } })); } catch (e) {}
  }

  ready(function () {
    var lesson = q('.v4-lesson');
    var doc = q('#v4Doc') || lesson;
    var tocNav = q('#v4Toc');
    var tocHost = q('[data-v4-toc]');
    var navStatus = q('#v4NavStatus');
    var statNav = q('#v4StatNav');
    var navBtns = qa('[data-v4-nav-toggle]');
    var tocLinks = [], heads = [], byId = {};

    /* 自动目录 */
    if (tocHost && tocHost.getAttribute('data-v4-toc') === 'auto' && doc) {
      var frag = d.createDocumentFragment();
      qa('h2[id]', doc).forEach(function (h) {
        var clone = h.cloneNode(true);
        var idx = q('.v4-idx', clone);
        var no = idx ? idx.textContent.trim() : '';
        if (idx) idx.parentNode.removeChild(idx);
        var label = clone.textContent.replace(/\s+/g, ' ').trim();
        var a = d.createElement('a');
        a.href = '#' + h.id;
        var span = d.createElement('span');
        span.textContent = label;
        a.appendChild(span);
        if (no) a.title = no + ' ' + label;
        frag.appendChild(a);
      });
      tocHost.appendChild(frag);
    }
    tocLinks = qa('.v4-toc-list a[href^="#"]');
    heads = tocLinks.map(function (a) { return d.getElementById(a.getAttribute('href').slice(1)); });
    tocLinks.forEach(function (a, i) {
      if (heads[i]) byId[heads[i].id] = a;
    });

    function progress() {
      var bar = q('#v4Progress');
      if (!bar) return;
      var max = isMobile()
        ? d.documentElement.scrollHeight - w.innerHeight
        : (lesson ? lesson.scrollHeight - lesson.clientHeight : 0);
      var pos = isMobile() ? (w.pageYOffset || d.documentElement.scrollTop) : (lesson ? lesson.scrollTop : 0);
      bar.style.width = (max > 0 ? Math.max(0, Math.min(100, pos / max * 100)) : 0) + '%';
    }
    function spy() {
      if (!lesson || !heads.length) return;
      var base = isMobile() ? 0 : lesson.getBoundingClientRect().top;
      var active = heads[0] ? heads[0].id : null;
      heads.forEach(function (h) {
        if (h && h.getBoundingClientRect().top - base <= 96) active = h.id;
      });
      tocLinks.forEach(function (a) {
        var on = a.getAttribute('href') === '#' + active;
        a.classList.toggle('is-active', on);
        if (on) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      });
      progress();
    }
    if (lesson) lesson.addEventListener('scroll', spy, { passive: true });
    w.addEventListener('scroll', spy, { passive: true });
    w.addEventListener('resize', spy);
    spy();

    /* 左栏折叠 */
    var NAV_KEY = 'v4.nav';
    function navCollapsed() { return root.getAttribute('data-v4-nav') === 'collapsed'; }
    function applyNav(collapsed, o) {
      o = o || {};
      var focusInToc = !!(tocNav && tocNav.contains(d.activeElement));
      root.setAttribute('data-v4-nav', collapsed ? 'collapsed' : 'expanded');
      navBtns.forEach(function (b) {
        b.classList.toggle('is-on', !collapsed);
        b.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
        var label = (collapsed ? '展开' : '收起') + '课节目录';
        b.setAttribute('aria-label', label);
        b.title = label + ' (⌘B / Ctrl+B)';
      });
      if (tocNav) {
        try { tocNav.inert = collapsed; } catch (e) {}
        if (collapsed) tocNav.setAttribute('aria-hidden', 'true');
        else tocNav.removeAttribute('aria-hidden');
        if (collapsed && o.moveFocus && focusInToc) {
          var t = q('.v4-mast [data-v4-nav-toggle]') || navBtns[0];
          if (t) t.focus();
        }
      }
      if (statNav) statNav.textContent = collapsed ? '目录：收起' : '目录：展开';
      if (o.persist) { try { localStorage.setItem(NAV_KEY, collapsed ? 'collapsed' : 'expanded'); } catch (e) {} }
      if (o.announce && navStatus) navStatus.textContent = collapsed ? '课节目录已收起' : '课节目录已展开';
    }
    applyNav(navCollapsed(), {});
    navBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        applyNav(!navCollapsed(), { persist: true, announce: true, moveFocus: true });
      });
    });

    /* 目录面板 / 手机 sheet */
    function tocHTML() {
      var wrap = d.createElement('div');
      wrap.className = 'v4-toc-list';
      tocLinks.forEach(function (a) {
        var c = a.cloneNode(true);
        c.classList.remove('is-active');
        c.removeAttribute('aria-current');
        wrap.appendChild(c);
      });
      return wrap.outerHTML;
    }
    qa('[data-v4-toc-open]').forEach(function (b) {
      b.addEventListener('click', function () {
        UI.open({ kind: 'toc', kicker: 'OUTLINE · 本页目录', title: '目录', html: tocHTML(), trigger: b });
      });
    });

    /* 视图标签 */
    var tabs = qa('.v4-tab[data-v4-view]');
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        tabs.forEach(function (t) { t.setAttribute('aria-selected', t === tab ? 'true' : 'false'); });
        var firstEq = q('.v4-eq[id]');
        if (tab.getAttribute('data-v4-view') === 'eqs' && firstEq) {
          firstEq.scrollIntoView({ block: 'center', behavior: reduced() ? 'auto' : 'smooth' });
          try { firstEq.focus({ preventScroll: true }); } catch (e) {}
        } else if (lesson) {
          lesson.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' });
        }
      });
    });

    /* 主题 */
    setMode(root.getAttribute('data-v4-mode') || 'night', false);
    qa('[data-v4-mode-toggle]').forEach(function (b) {
      b.addEventListener('click', function () {
        setMode(root.getAttribute('data-v4-mode') === 'night' ? 'day' : 'night', true);
      });
    });
    d.addEventListener('v4:mode', function () { spy(); });

    /* 快捷键：Ctrl/Cmd+B 折叠；Ctrl/Cmd+K 目录 */
    d.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { UI.close(); return; }
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return;
      var el = e.target;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      var k = (e.key || '').toLowerCase();
      if (k === 'b') {
        if (isMobile()) return;
        e.preventDefault();
        applyNav(!navCollapsed(), { persist: true, announce: true, moveFocus: true });
      } else if (k === 'k') {
        e.preventDefault();
        UI.open({ kind: 'toc', kicker: 'OUTLINE · 本页目录', title: '目录', html: tocHTML(), trigger: d.activeElement });
      }
    });
  });
})(window, document);
