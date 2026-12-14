/* 第四版 · 课页套壳（N1）
   职责：把第二版课页原地升级为 v4 工作台，不改正文。
   1) 收起旧顶栏/旧页脚，article.lesson 搬进 #v4Doc；2) .eq → .v4-eq（含编号）；
   3) .term → button.v4-term（名称取自本节词条块）；4) figure.lab → .v4-lab；
   5) 用旧公式卡数据填 window.V4_FORMULAS，用本节词条块填 window.V4_TERMS；
   6) 产出 mast / rail / toc / inspector / statusbar / bottom-bar 骨架，交给 toc.js。
   依赖：assets/v4/{tokens,shell}.css，boot.js（head 首帧），toc.js / formula.js / term.js（后加载）。 */
(function (w, d) {
  'use strict';
  var article = d.querySelector('article.lesson');
  if (!article) return;

  function q(s, r) { return (r || d).querySelector(s); }
  function qa(s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function el(tag, cls, html) {
    var n = d.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  var topbar = q('header.topbar');
  var wrap = q('main.wrap');
  var foot = q('footer.foot');
  var kickerEl = q('.kicker', article);
  var kicker = kickerEl ? kickerEl.textContent.trim() : '';
  var m = /[LR]\d-\d+/.exec(kicker) || /[LR]\d-\d+/.exec(d.title);
  var lessonId = m ? m[0] : '';
  var volume = (kicker.match(/第\s*(\d+)\s*卷/) || [])[1] || '1';
  var brandB = topbar ? (q('.brand b', topbar) || {}).textContent : '';
  var brandS = topbar ? (q('.brand span', topbar) || {}).textContent : '';
  var tabs = topbar ? qa('.topnav a', topbar).map(function (a) {
    return { href: a.getAttribute('href'), text: a.textContent.trim() };
  }) : [];

  /* ---------- 1. 词条：先取数据，再把 span 换成 button ---------- */
  var TERMS = {};
  var nameById = {};
  qa('.gloss-item[data-term]', article).forEach(function (item) {
    var id = item.getAttribute('data-term');
    var name = item.getAttribute('data-name') || '';
    if (!name) return;
    nameById[id] = name;
    if (TERMS[name]) return;
    var what = q('.gloss-what', item);
    var where = q('.gloss-where', item);
    var who = q('.gloss-who', item);
    TERMS[name] = {
      cat: { C: '概念', T: '定理·法则', P: '人物' }[item.getAttribute('data-cat')] || '词条',
      what: what ? what.textContent.trim() : '',
      where: where ? where.textContent.trim() : '',
      who: who && !who.classList.contains('is-pending') ? who.textContent.trim() : ''
    };
    item.removeAttribute('data-term'); /* 词条卡改由 v4 term.js 接管，旧面板不再重复打开 */
  });

  qa('.term[data-term]', article).forEach(function (span) {
    var id = span.getAttribute('data-term');
    var name = nameById[id] || span.textContent.trim();
    var btn = el('button', 'v4-term');
    btn.type = 'button';
    btn.setAttribute('data-v4-term', name);
    btn.innerHTML = span.innerHTML;
    if (!TERMS[name]) {
      TERMS[name] = {
        cat: { C: '概念', T: '定理·法则', P: '人物' }[span.getAttribute('data-cat')] || '词条',
        what: '', where: '', who: ''
      };
    }
    span.parentNode.replaceChild(btn, span);
  });
  w.V4_TERMS = TERMS;

  /* ---------- 2. 公式：换成 .v4-eq 并补编号（旧 formula-card.js 只认 .eq，自动让位） ---------- */
  qa('.eq', article).forEach(function (eq) {
    eq.className = eq.className.replace(/\beq\b/, 'v4-eq').replace(/\s+/g, ' ').trim();
    var id = eq.id || '';
    if (!id) return;
    var tail = id.replace(/^eq-/, '');
    var parts = tail.split('-');
    var serial = parts.length > 1 ? parts.pop() : '';
    var no = parts.length ? parts.join('.') + (serial ? '-' + serial : '') : serial;
    if (!q('.v4-eq-no', eq)) {
      var span = el('span', 'v4-eq-no');
      span.textContent = no;
      eq.insertBefore(span, eq.firstChild);
    }
  });

  /* ---------- 3. 图版 / 提示卡 ---------- */
  qa('figure.lab', article).forEach(function (fig) {
    fig.className = 'v4-lab lab'; /* 保留 lab 类：SVG 的 axis / curve / lbl 样式仍在用 */
    var head = q('.lab-head', fig), stage = q('.lab-stage', fig), fc = q('.lab-foot', fig);
    if (head) head.className = 'v4-lab-head';
    if (stage) stage.className = 'v4-lab-stage';
    if (fc) fc.className = 'v4-lab-foot';
    var no = q('.fig-no', fig);
    if (no) no.className = 'v4-fig-no';
  });
  qa('.note', article).forEach(function (n) { n.classList.add('v4-note'); });
  var lede = q('p.lede', article);
  if (lede) lede.classList.add('v4-lede');

  /* ---------- 4. 正文搬家 ---------- */
  var head = q('.lesson-head', article);
  if (head) {
    head.classList.add('v4-lesson-head');
    var k = q('.kicker', head); if (k) k.className = 'v4-kicker';
    var sf = q('.standfirst', head); if (sf) sf.className = 'v4-standfirst';
    var bl = q('.byline', head); if (bl) bl.className = 'v4-byline';
  }
  var idx = 0;
  qa('h2[id]', article).forEach(function (h) {
    if (h.closest('.glossary-block')) {
      var gid = h.id;
      h.removeAttribute('id');
      var anchor = el('span');
      anchor.id = gid;
      h.insertBefore(anchor, h.firstChild);
      return;
    }
    if (q('.v4-idx', h)) return;
    idx += 1;
    var n = el('span', 'v4-idx');
    n.textContent = idx < 10 ? '0' + idx : String(idx);
    h.insertBefore(n, h.firstChild);
  });
  article.className = 'v4-doc';

  /* ---------- 5. 壳骨架 ---------- */
  var navCurrent = (location.pathname.split('/').pop() || '').toLowerCase();
  var tabHTML = tabs.filter(function (t) { return t.href && !/总目录/.test(t.text); }).map(function (t) {
    var cur = t.href.toLowerCase() === navCurrent;
    return '<a href="' + esc(t.href) + '"' + (cur ? ' aria-current="page"' : '') + '>' + esc(t.text) + '</a>';
  }).join('');
  var eqCount = qa('.v4-eq', article).length;
  var termCount = Object.keys(TERMS).length;
  var demoCount = qa('[data-demo]', article).length;
  var quizCount = qa('[data-quiz]', article).length;
  var dirName = (location.pathname.replace(/[^/]+$/, '').replace(/\/$/, '').split('/').pop()) || 'landau-v3';

  var mast = el('header', 'v4-mast',
    '<div class="v4-mast-in">' +
    '<a class="v4-brand" href="index.html">' +
    '<span class="v4-seal">' + esc((brandB || '数').slice(0, 1)) + '</span>' +
    '<span><b>' + esc(brandB || '从初中到朗道场论') + '</b><i>' + esc(brandS || 'LANDAU · V4') + '</i></span></a>' +
    '<div class="v4-crumbs"><span>' + esc(dirName) + '</span><i>/</i><b>' + esc(lessonId) + '</b></div>' +
    '<button class="v4-cmdk" type="button" data-v4-toc-open>' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/></svg>' +
    '<span>本页目录</span><kbd>⌘K</kbd></button>' +
    (tabHTML ? '<nav class="v4-tabs" aria-label="课节导航">' + tabHTML + '</nav>' : '') +
    '<div class="v4-actions">' +
    '<button class="v4-icon-btn v4-nav-toggle" type="button" data-v4-nav-toggle aria-controls="v4Toc" aria-expanded="true" aria-label="收起课节目录" aria-keyshortcuts="Control+B Meta+B" title="收起课节目录 (⌘B / Ctrl+B)">' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M9.5 4.5v15"/><path d="M15 9l-2 3 2 3"/></svg></button>' +
    '<button class="v4-icon-btn" type="button" data-v4-toc-open aria-label="打开目录">' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 5h14M5 12h14M5 19h9"/></svg></button>' +
    '<button class="v4-icon-btn" type="button" data-v4-mode-toggle aria-label="切换明暗">' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/></svg></button>' +
    '</div></div>');

  var rail = el('aside', 'v4-apprail',
    '<button class="v4-rail-btn is-on" type="button" data-v4-nav-toggle aria-controls="v4Toc" aria-expanded="true" aria-label="收起课节目录" aria-keyshortcuts="Control+B Meta+B" title="收起课节目录 (⌘B / Ctrl+B)">' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3.5 6.2c0-.7.6-1.2 1.2-1.2h4.1l1.8 1.8h7.7c.7 0 1.2.6 1.2 1.2v9.8c0 .7-.6 1.2-1.2 1.2H4.7c-.7 0-1.2-.6-1.2-1.2z"/></svg></button>' +
    '<button class="v4-rail-btn" type="button" data-v4-formula-open aria-label="打开第一张公式卡">' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M18 5H7l5.2 7L7 19h11"/></svg></button>' +
    '<button class="v4-rail-btn" type="button" data-v4-terms-open aria-label="本节词条">' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 4.5h8.5L19 10v9.5H5z"/><path d="M13.5 4.5V10H19M8 14h8M8 17h5"/></svg></button>' +
    '<span class="v4-grow"></span>' +
    '<button class="v4-rail-btn" type="button" data-v4-mode-toggle aria-label="切换明暗">' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M20 14.2A8 8 0 0 1 9.8 4a8 8 0 1 0 10.2 10.2z"/></svg></button>' +
    '<span class="v4-avatar">V4</span>');

  var toc = el('nav', 'v4-toc',
    '<div class="v4-panel-head">本页目录<b>OUTLINE</b></div>' +
    '<div class="v4-toc-list" data-v4-toc="auto"></div>' +
    '<p class="v4-toc-note">⌘B / Ctrl+B 收起</p>');
  toc.id = 'v4Toc';
  toc.setAttribute('aria-label', '本页目录');

  var lesson = el('main', 'v4-lesson',
    '<div class="v4-tabbar" role="tablist" aria-label="课节视图">' +
    '<button class="v4-tab" type="button" role="tab" data-v4-view="top" aria-selected="true">课节</button>' +
    '<button class="v4-tab" type="button" role="tab" data-v4-view="eqs" aria-selected="false">公式 <span class="v4-count">' + eqCount + '</span></button>' +
    '<span class="v4-tab-meta">' + esc(lessonId) + ' · ' + esc(volume) + ' 卷</span></div>');
  lesson.id = 'v4Doc';
  lesson.appendChild(article);

  var eqLinks = qa('.v4-eq[id]', article).slice(0, 8).map(function (eq) {
    var card = (w.LANDAU_FORMULA_CARDS || []).filter(function (c) { return c.eq_id === eq.id; })[0];
    var title = card && card.title ? card.title : eq.id;
    return '<li><a href="#' + esc(eq.id) + '" data-v4-eq-open="' + esc(eq.id) + '"><span>' + esc(title) + '</span><code>↗</code></a></li>';
  }).join('');

  var inspector = el('aside', 'v4-inspector',
    '<div class="v4-panel-head">检查器<b>INSPECTOR</b></div>' +
    '<section class="v4-insp-sec"><div class="v4-insp-t">本页档案<b>DOSSIER</b></div>' +
    '<table class="v4-arch">' +
    '<tr><th>课节</th><td>' + esc(lessonId) + '</td></tr>' +
    '<tr><th>公式</th><td>' + eqCount + '</td></tr>' +
    '<tr><th>词条</th><td>' + termCount + '</td></tr>' +
    '<tr><th>演示</th><td>' + demoCount + '</td></tr>' +
    '<tr><th>诊断</th><td>' + quizCount + '</td></tr>' +
    '</table></section>' +
    '<section class="v4-insp-sec"><div class="v4-insp-t">入口<b>ENTRY</b></div>' +
    '<button class="v4-insp-link" type="button" data-v4-terms-open><span>本节词条 · ' + termCount + '</span><span>→</span></button>' +
    '<button class="v4-insp-link" type="button" data-v4-formula-open><span>公式卡 · ' + eqCount + '</span><span>→</span></button>' +
    '</section>' +
    (eqLinks ? '<section class="v4-insp-sec"><div class="v4-insp-t">公式卡<b>EQ</b></div><ul class="v4-eq-links">' + eqLinks + '</ul></section>' : '') +
    '<p class="v4-insp-note">第四版共享壳：正文由第二版页面原地接管，未改写段落与公式。</p>');
  inspector.setAttribute('aria-label', '本节检查器');

  var shell = el('div', 'v4-shell');
  shell.appendChild(toc);
  shell.appendChild(lesson);
  shell.appendChild(inspector);

  var bench = el('div', 'v4-workbench');
  bench.appendChild(rail);
  bench.appendChild(shell);

  var status = el('footer', 'v4-statusbar',
    '<span><i class="v4-dot"></i><b>' + esc(lessonId) + '</b> · 第四版</span>' +
    '<span id="v4StatNav">目录：展开</span>' +
    '<span>' + eqCount + ' 公式 · ' + termCount + ' 词条</span>' +
    '<span class="v4-sp">KaTeX 本地</span><span>' + demoCount + ' 演示</span>');

  var bottom = el('nav', 'v4-bottom-bar',
    '<button type="button" data-v4-toc-open aria-label="打开目录">' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10"/></svg><b>目录</b></button>' +
    '<button type="button" data-v4-formula-open aria-label="打开公式卡">' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M18 5H7l5.2 7L7 19h11"/></svg><b>公式</b></button>' +
    '<button type="button" data-v4-terms-open aria-label="打开词条">' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 4h9l5 5v11H5z"/><path d="M14 4v5h5M8 13h8M8 17h6"/></svg><b>词条</b></button>' +
    '<button type="button" data-v4-mode-toggle aria-label="切换明暗">' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2"/></svg><b>明暗</b></button>');
  bottom.setAttribute('aria-label', '移动端工具');

  var progress = el('div', 'v4-progress');
  progress.id = 'v4Progress';
  var sr = el('span', 'v4-sr-only');
  sr.id = 'v4NavStatus';
  sr.setAttribute('role', 'status');
  sr.setAttribute('aria-live', 'polite');

  if (topbar && topbar.parentNode) topbar.parentNode.removeChild(topbar);
  if (foot && foot.parentNode) foot.parentNode.removeChild(foot);
  if (wrap && wrap.parentNode) wrap.parentNode.removeChild(wrap);
  d.body.classList.add('v4-body');
  d.body.appendChild(progress);
  d.body.appendChild(sr);
  d.body.appendChild(mast);
  d.body.appendChild(bench);
  d.body.appendChild(status);
  d.body.appendChild(bottom);

  /* ---------- 6. 旧公式卡数据 → V4_FORMULAS ---------- */
  var cards = w.LANDAU_FORMULA_CARDS || [];
  var FORMULAS = {};
  cards.forEach(function (c) {
    if (!c.eq_id) return;
    FORMULAS[c.eq_id] = {
      title: c.title || c.eq_id,
      tex: c.tex || '',
      question: c.question || '',
      given: c.given || [],
      asking: c.unknown || [],
      symbols: c.symbols || [],
      steps: (c.steps || []).map(function (s) {
        return { no: s.no || '', basis: s.basis || '', tex: s.tex || '', note: s.note || '' };
      }),
      result: c.result || '',
      example: c.example ? {
        scenario: c.example.scenario || '',
        inputs: c.example.inputs || {},
        calc: (c.example.calc || []).map(function (x) {
          return { no: x.no || '', display: x.display != null ? x.display : x.value, unit: x.unit || '', note: x.note || x.expr || '' };
        }),
        expected: c.example.expected_display != null ? c.example.expected_display : c.example.expected,
        unit: c.example.unit || '',
        reading: c.example.reading || ''
      } : null,
      pitfalls: (c.pitfalls || []).map(function (p) { return { wrong: p.wrong || '', why: p.why || '' }; }),
      source: c.source || {}
    };
  });
  w.V4_FORMULAS = FORMULAS;

  d.documentElement.classList.add('ld-ready');
})(window, document);
