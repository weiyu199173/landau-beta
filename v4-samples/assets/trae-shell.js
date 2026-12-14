/* Trae 工作台外壳交互：目录折叠、公式入口、词条入口、编辑器标签 */
(function (w, d) {
  'use strict';
  function ready(fn) {
    if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', fn);
    else fn();
  }
  ready(function () {
    var wb = d.querySelector('.workbench');
    var lesson = d.querySelector('.lesson');
    var navBtns = Array.prototype.slice.call(d.querySelectorAll('[data-app="nav"]'));
    var topNav = d.querySelector('.mast [data-app="nav"]');
    var tocNav = d.getElementById('tocNav');
    var navStatus = d.getElementById('navStatus');
    var formulaBtn = d.querySelector('[data-app="formula"]');
    var termsBtn = d.querySelector('[data-app="terms"]');
    var NAV_KEY = 'v4.nav';

    function navCollapsed() {
      return d.documentElement.getAttribute('data-nav') === 'collapsed';
    }
    function applyNav(collapsed, opts) {
      opts = opts || {};
      var focusWasInToc = !!tocNav && tocNav.contains(d.activeElement);
      d.documentElement.setAttribute('data-nav', collapsed ? 'collapsed' : 'expanded');
      if (wb) wb.classList.toggle('nav-collapsed', collapsed);
      navBtns.forEach(function (btn) {
        btn.classList.toggle('on', !collapsed);
        btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
        btn.setAttribute('aria-label', (collapsed ? '展开' : '收起') + '课节目录');
        btn.title = (collapsed ? '展开' : '收起') + '课节目录 (⌘B / Ctrl+B)';
      });
      if (tocNav) {
        try { tocNav.inert = collapsed; } catch (err) {}
        if (collapsed) tocNav.setAttribute('aria-hidden', 'true');
        else tocNav.removeAttribute('aria-hidden');
        if (collapsed && opts.moveFocus && focusWasInToc) {
          var target = topNav || navBtns[0];
          if (target) target.focus();
        }
      }
      if (opts.persist) {
        try { localStorage.setItem(NAV_KEY, collapsed ? 'collapsed' : 'expanded'); } catch (err) {}
      }
      if (opts.announce && navStatus) {
        navStatus.textContent = collapsed ? '课节目录已收起' : '课节目录已展开';
      }
    }
    applyNav(navCollapsed(), {});
    navBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyNav(!navCollapsed(), { persist: true, announce: true, moveFocus: true });
      });
    });
    Array.prototype.forEach.call(d.querySelectorAll('[data-app="formula"]'), function (btn) {
      if (btn.dataset.bound) return;
      btn.dataset.bound = '1';
      btn.addEventListener('click', function () {
        var eq = d.querySelector('.eq[id]');
        if (!eq) return;
        eq.scrollIntoView({ block: 'center', behavior: w.V4 && w.V4.reduced ? 'auto' : 'smooth' });
        setTimeout(function () { eq.click(); }, 180);
      });
    });
    if (termsBtn) {
      termsBtn.addEventListener('click', function () {
        if (w.V4 && w.V4.openSheet) w.V4.openSheet('terms');
      });
    }

    /* 目录滚动高亮 + 进度条（编辑器内部滚动） */
    var progress = d.getElementById('progress');
    var tocLinks = Array.prototype.slice.call(d.querySelectorAll('.toc a[href^="#"]'));
    var heads = tocLinks.map(function (a) { return d.getElementById(a.getAttribute('href').slice(1)); });
    function onScroll() {
      if (!lesson) return;
      var max = lesson.scrollHeight - lesson.clientHeight;
      if (progress) progress.style.width = (max > 0 ? Math.min(100, lesson.scrollTop / max * 100) : 0) + '%';
      var active = 0;
      for (var i = 0; i < heads.length; i++) {
        if (heads[i] && heads[i].offsetTop <= lesson.scrollTop + 96) active = i;
      }
      tocLinks.forEach(function (a, i) { a.classList.toggle('on', i === active); });
    }
    if (lesson) {
      lesson.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }
    tocLinks.forEach(function (a, i) {
      if (heads[i]) a.title = heads[i].textContent.trim();
    });

    var tabs = Array.prototype.slice.call(d.querySelectorAll('.tabbar .tab'));
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var view = tab.getAttribute('data-view');
        tabs.forEach(function (t) {
          t.classList.toggle('on', t === tab);
          t.setAttribute('aria-selected', t === tab ? 'true' : 'false');
        });
        if (view === 'top') {
          if (lesson) lesson.scrollTo({ top: 0, behavior: w.V4 && w.V4.reduced ? 'auto' : 'smooth' });
        } else {
          var target = view === 'figs' ? d.querySelector('.lab') : d.querySelector('.eq[id]');
          if (target) target.scrollIntoView({ block: 'start', behavior: w.V4 && w.V4.reduced ? 'auto' : 'smooth' });
        }
      });
    });

    /* Trae 风格命令入口：⌘K / Ctrl+K 打开课节目录；⌘B / Ctrl+B 收起/展开目录 */
    d.addEventListener('keydown', function (e) {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return;
      var tag = e.target && e.target.tagName;
      if (e.target && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tag))) return;
      var key = (e.key || '').toLowerCase();
      if (key === 'b') {
        if (w.innerWidth <= 960) return;
        e.preventDefault();
        applyNav(!navCollapsed(), { persist: true, announce: true, moveFocus: true });
        return;
      }
      if (key === 'k') {
        e.preventDefault();
        if (w.V4 && w.V4.openSheet) w.V4.openSheet('toc');
      }
    });

    /* 目录行：单行省略，贴近 Trae 资源管理器 */
    Array.prototype.forEach.call(d.querySelectorAll('.toc a'), function (a) {
      if (a.querySelector('.toc-label')) return;
      var txt = a.textContent.trim();
      a.textContent = '';
      var sp = d.createElement('span');
      sp.className = 'toc-label';
      sp.textContent = txt;
      a.appendChild(sp);
    });

    var mode = d.documentElement.getAttribute('data-mode') || 'night';
    Array.prototype.forEach.call(d.querySelectorAll('[data-act="theme"]'), function (b) {
      b.setAttribute('aria-pressed', mode === 'night' ? 'true' : 'false');
    });
  });
})(window, document);
