/* 数理炼气篇 · 第四版样例共享运行时（≤9 KB，无依赖） */
(function (w, d) {
  'use strict';
  var V4 = {};
  V4.q = function (s, r) { return (r || d).querySelector(s); };
  V4.qa = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  V4.on = function (el, ev, fn, o) { if (el) el.addEventListener(ev, fn, o); };
  V4.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  V4.num = function (v, n) { return Number(v).toFixed(n == null ? 2 : n); };
  V4.reduced = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  V4.ready = function (fn) {
    if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', fn);
    else fn();
  };

  /* ---------- 主题 ---------- */
  var root = d.documentElement;
  var saved = null;
  try { saved = localStorage.getItem('landau-v4-mode'); } catch (e) {}
  if (saved) root.setAttribute('data-mode', saved);
  function toggleTheme() {
    var next = root.getAttribute('data-mode') === 'night' ? 'day' : 'night';
    root.setAttribute('data-mode', next);
    try { localStorage.setItem('landau-v4-mode', next); } catch (e) {}
    V4.qa('[data-act="theme"]').forEach(function (b) {
      b.setAttribute('aria-pressed', next === 'night' ? 'true' : 'false');
    });
    d.dispatchEvent(new CustomEvent('v4:theme', { detail: { mode: next } }));
  }

  /* ---------- 抽屉 ---------- */
  var sheet = V4.q('#sheet'), backdrop = V4.q('#sheetBackdrop');
  var lastFocus = null;
  function openSheet(kind, html) {
    if (!sheet) return;
    var head = V4.q('#sheetTitle'), body = V4.q('#sheetBody');
    if (kind === 'toc') {
      head.textContent = '本页目录';
      body.innerHTML = '<p class="meta">ON THIS PAGE</p>' + (V4.q('#tocSource') ? V4.q('#tocSource').innerHTML : '');
    } else if (kind === 'eqs') {
      head.textContent = '公式卡';
      body.innerHTML = '<p class="meta">FORMULA CARDS · 点击打开推导</p>' + (V4.q('#eqSource') ? V4.q('#eqSource').innerHTML : '');
    } else if (kind === 'terms') {
      head.textContent = '本节词条';
      var names = Object.keys(gloss);
      body.innerHTML = '<p class="meta">GLOSSARY · ' + names.length + ' 条已接入</p>' +
        (names.length ? names.map(function (n) {
          return '<button type="button" class="rail-link" data-term="' + n + '" style="margin:0;border:0;border-bottom:1px solid var(--rule);background:none;width:100%"><span style="color:var(--ink)">' + n + '</span><span>' + (gloss[n].cat || '') + '</span></button>';
        }).join('') : '<p>本页词条未接入。</p>');
    } else {
      head.textContent = kind.title || '词条';
      body.innerHTML = html || '';
    }
    lastFocus = d.activeElement;
    sheet.classList.add('on');
    sheet.removeAttribute('aria-hidden');
    if (backdrop) backdrop.classList.add('on');
    var c = V4.q('.sheet-close', sheet); if (c) c.focus();
    V4.qa('.bottom-bar button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-sheet') === kind ? 'true' : 'false'); });
  }
  function closeSheet() {
    if (!sheet) return;
    sheet.classList.remove('on');
    sheet.setAttribute('aria-hidden', 'true');
    if (backdrop) backdrop.classList.remove('on');
    V4.qa('.bottom-bar button').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  V4.openSheet = openSheet;
  V4.closeSheet = closeSheet;

  /* ---------- 词条 / 符号 ---------- */
  var gloss = {};
  try { gloss = JSON.parse((V4.q('#glossData') || {}).textContent || '{}'); } catch (e) {}
  var syms = {};
  try { syms = JSON.parse((V4.q('#symData') || {}).textContent || '{}'); } catch (e) {}
  function termHTML(name) {
    var g = gloss[name];
    if (!g) return '<p class="meta">TERM · ' + name + '</p><p>本词条的完整卡片由 <code>glossary/volNN.json</code> 提供；本样例只带 ' + Object.keys(gloss).length + ' 个高频词条。词条入口、版式与交互已可评审。</p>';
    return '<p class="meta">' + (g.cat || 'TERM') + ' · 词条</p>' +
      '<dl><dt>这是什么</dt><dd>' + g.what + '</dd>' +
      (g.where ? '<dt>用在哪里</dt><dd>' + g.where + '</dd>' : '') +
      (g.who ? '<dt>谁提出</dt><dd>' + g.who + '</dd>' : '') +
      '</dl>';
  }
  V4.ready(function () {
    d.addEventListener('click', function (e) {
      var t = e.target.closest('[data-act="theme"]');
      if (t) { e.preventDefault(); toggleTheme(); return; }
      t = e.target.closest('[data-term]');
      if (t) { e.preventDefault(); openSheet({ title: t.getAttribute('data-term') }, termHTML(t.getAttribute('data-term'))); return; }
      t = e.target.closest('.term');
      if (t) {
        var name = t.textContent.replace(/[“”"·]/g, '').trim();
        e.preventDefault(); openSheet({ title: name }, termHTML(name)); return;
      }
      t = e.target.closest('.sym-hit');
      if (t) {
        var k = t.getAttribute('data-sym') || t.textContent.trim(), s = syms[k];
        e.preventDefault();
        openSheet({ title: '符号 · ' + t.textContent.trim() },
          '<p class="meta">SYMBOL CARD</p><p style="font-family:var(--serif);font-size:18px;color:var(--ink)">' + (s && s.tex ? s.tex : t.textContent.trim()) + '</p><p>' + (s && s.note ? s.note : '符号卡在完整版接入 <code>data/symbols/volN.json</code>。') + '</p>');
        return;
      }
      t = e.target.closest('[data-sheet]');
      if (t) { e.preventDefault(); openSheet(t.getAttribute('data-sheet')); return; }
      if (e.target.closest('[data-close]')) { closeSheet(); return; }
      var a = e.target.closest('#sheetBody a[href^="#"]');
      if (a) { setTimeout(closeSheet, 60); }
    });
    V4.on(d, 'keydown', function (e) {
      if (e.key === 'Escape') closeSheet();
      var t = e.target.closest && e.target.closest('.term');
      if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); t.click(); }
    });

    /* 片头：不自动播放；可跳过 */
    V4.qa('[data-video]').forEach(function (box) {
      var v = V4.q('video', box), play = V4.q('[data-play]', box), skip = V4.q('[data-skip]', box);
      V4.on(play, 'click', function () {
        if (V4.reduced) { var f = V4.q('.poster', box); if (f) f.style.display = 'block'; return; }
        box.classList.add('is-playing');
        if (v) { v.muted = true; v.play().catch(function () {}); }
      });
      V4.on(skip, 'click', function () {
        box.classList.add('is-collapsed');
        if (v) v.pause();
        try { sessionStorage.setItem('v4-skip-' + box.id, '1'); } catch (e) {}
      });
      try { if (box.id && sessionStorage.getItem('v4-skip-' + box.id)) box.classList.add('is-collapsed'); } catch (e) {}
      V4.on(v, 'ended', function () { box.classList.remove('is-playing'); });
    });

    /* 进度与目录高亮 */
    var bar = V4.q('#progress');
    var heads = V4.qa('.lesson h2[id], .lesson h3[id]');
    var links = {};
    V4.qa('.toc a[href^="#"]').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
    function onScroll() {
      if (bar) {
        var h = d.documentElement.scrollHeight - w.innerHeight;
        bar.style.width = (h > 0 ? V4.clamp(w.pageYOffset / h * 100, 0, 100) : 0) + '%';
      }
      var cur = null;
      heads.forEach(function (h2) { if (h2.getBoundingClientRect().top < 120) cur = h2.id; });
      V4.qa('.toc a').forEach(function (a) { a.classList.remove('on'); });
      if (cur && links[cur]) links[cur].classList.add('on');
    }
    V4.on(w, 'scroll', onScroll, { passive: true });
    onScroll();

    /* 公式编号跳转 */
    V4.qa('[data-eq-jump]').forEach(function (a) {
      V4.on(a, 'click', function (e) {
        var id = a.getAttribute('data-eq-jump'), el = d.getElementById(id);
        if (!el) return;
        e.preventDefault();
        el.scrollIntoView({ block: 'center', behavior: V4.reduced ? 'auto' : 'smooth' });
        el.style.transition = 'background .5s';
        el.style.background = 'var(--accent-soft)';
        setTimeout(function () { el.style.background = 'transparent'; }, 1200);
      });
    });
  });

  /* ---------- 动画控制器：只在用户点播放后启动 ---------- */
  V4.ticker = function (step) {
    var raf = 0, last = 0, running = false;
    function frame(t) {
      if (!running) return;
      if (!last) last = t;
      var dt = Math.min((t - last) / 1000, 0.05);
      last = t;
      step(dt);
      raf = w.requestAnimationFrame(frame);
    }
    return {
      start: function () { if (running) return; running = true; last = 0; raf = w.requestAnimationFrame(frame); },
      stop: function () { running = false; cancelAnimationFrame(raf); },
      get on() { return running; }
    };
  };
  w.V4 = V4;
})(window, document);
