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
    var navBtn = d.querySelector('[data-app="nav"]');
    var formulaBtn = d.querySelector('[data-app="formula"]');
    var termsBtn = d.querySelector('[data-app="terms"]');

    if (navBtn && wb) {
      navBtn.addEventListener('click', function () {
        var closed = wb.classList.toggle('nav-collapsed');
        navBtn.classList.toggle('on', !closed);
        navBtn.setAttribute('aria-pressed', closed ? 'false' : 'true');
      });
    }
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

    /* Trae 风格命令入口：⌘K / Ctrl+K 打开课节目录 */
    d.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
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
