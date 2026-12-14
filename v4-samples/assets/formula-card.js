/* 公式推导卡 · 第四版样例
   数据：window.LANDAU_FORMULA_CARDS（由 data/<lesson>.js 注入，源自第三版公式数据）
   交互：点击/Enter/Space 打开；Esc、遮罩、关闭钮关闭；焦点回到触发公式。 */
(function (w, d) {
  'use strict';
  var cards = Array.isArray(w.LANDAU_FORMULA_CARDS) ? w.LANDAU_FORMULA_CARDS : [];
  var byEq = {};
  var scriptEl = d.currentScript || d.querySelector('script[data-cards]');
  var dataUrl = scriptEl ? scriptEl.getAttribute('data-cards') : '';
  var cardsLoaded = !dataUrl, loading = false, queue = [];
  var panel, scrim, bodyEl, closeBtn, lastFocus = null, currentEq = null, built = false;
  var html = d.documentElement;

  function indexCards() {
    byEq = {};
    cards.forEach(function (c) { if (c && c.eq_id) byEq[c.eq_id] = c; });
  }
  indexCards();

  function updateStats() {
    var stats = { total: 0, matched: 0, missing: 0, pending: 0, clickable: 0, missingIds: [], readyIds: [] };
    Array.prototype.forEach.call(d.querySelectorAll('.eq[id]'), function (eq) {
      stats.total += 1;
      stats.clickable += 1;
      var c = byEq[eq.id];
      if (!cardsLoaded) {
        stats.pending += 1;
        eq.dataset.fc = 'pending';
        return;
      }
      if (c) {
        stats.matched += 1;
        stats.readyIds.push(eq.id);
        eq.dataset.fc = 'ready';
        eq.setAttribute('aria-label', '打开公式卡：' + c.title);
        eq.title = '点击查看推导与算例';
        var hint = eq.querySelector('.fc-hint');
        if (hint) hint.textContent = '推导 ↗';
      } else {
        stats.missing += 1;
        stats.missingIds.push(eq.id);
        eq.dataset.fc = 'missing';
        eq.setAttribute('aria-label', '打开公式卡（待补）：' + eq.id);
        eq.title = '公式卡待补';
        var h2 = eq.querySelector('.fc-hint');
        if (h2) h2.textContent = '待补';
      }
    });
    if (w.V4_FC) w.V4_FC.stats = stats;
    return stats;
  }

  function loadCards(done) {
    if (cardsLoaded) { if (done) done(); return; }
    if (done) queue.push(done);
    if (loading || !dataUrl) return;
    loading = true;
    var sc = d.createElement('script');
    sc.src = dataUrl;
    sc.async = true;
    sc.onload = function () {
      cards = Array.isArray(w.LANDAU_FORMULA_CARDS) ? w.LANDAU_FORMULA_CARDS : [];
      indexCards();
      cardsLoaded = true;
      loading = false;
      updateStats();
      var q = queue.slice();
      queue = [];
      q.forEach(function (fn) { try { fn(); } catch (e) {} });
    };
    sc.onerror = function () {
      cardsLoaded = true;
      loading = false;
      updateStats();
      var q = queue.slice();
      queue = [];
      q.forEach(function (fn) { try { fn(); } catch (e) {} });
    };
    d.head.appendChild(sc);
  }

  function mk(tag, cls, text) {
    var e = d.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = String(text);
    return e;
  }
  function tex(parent, t, display) {
    var box = mk('div', 'fc-tex');
    if (t && w.katex && w.katex.render) {
      try {
        w.katex.render(String(t), box, {
          displayMode: !!display, throwOnError: false, strict: false,
          macros: { '\\d': '\\mathrm{d}', '\\e': '\\mathrm{e}' }
        });
        return box;
      } catch (e) {}
    }
    box.classList.add('is-raw');
    box.textContent = t ? String(t) : '';
    return box;
  }
  function section(no, title) {
    var s = mk('section', 'fc-sec');
    var h = mk('h3', 'fc-h');
    h.appendChild(mk('span', 'fc-n', no));
    h.appendChild(mk('span', null, title));
    s.appendChild(h);
    return s;
  }
  function list(items) {
    var ul = mk('ul', 'fc-ul');
    (items || []).forEach(function (t) { ul.appendChild(mk('li', null, t)); });
    return ul;
  }
  function para(text, cls) { return mk('p', cls || 'fc-p', text); }

  function build() {
    if (built) return;
    built = true;
    scrim = mk('div', 'fc-scrim');
    scrim.setAttribute('aria-hidden', 'true');
    panel = mk('aside', 'fc-panel');
    panel.id = 'fcPanel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-labelledby', 'fcTitle');
    panel.setAttribute('aria-hidden', 'true');

    var head = mk('div', 'fc-head');
    head.appendChild(mk('span', 'fc-kicker', 'FORMULA · 推导卡'));
    head.appendChild(mk('span', 'fc-kind', '显示式'));
    closeBtn = mk('button', 'fc-close', '×');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', '关闭公式推导卡');
    head.appendChild(closeBtn);
    bodyEl = mk('div', 'fc-body');
    panel.appendChild(head);
    panel.appendChild(bodyEl);
    d.body.appendChild(scrim);
    d.body.appendChild(panel);

    closeBtn.addEventListener('click', function () { close(); });
    scrim.addEventListener('click', function () { close(); });
    panel.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var f = panel.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && d.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && d.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  function renderLoading(eq) {
    bodyEl.innerHTML = '';
    var h = mk('h2', 'fc-title', '正在加载公式卡…');
    h.id = 'fcTitle';
    bodyEl.appendChild(h);
    bodyEl.appendChild(mk('p', 'fc-sub', eq ? eq.id : ''));
    var box = mk('div', 'fc-missing', '推导与算例数据按需加载，通常不足一秒；加载失败时公式本体与编号仍保留。');
    bodyEl.appendChild(box);
  }

  function render(card, eq) {
    bodyEl.innerHTML = '';
    var title = card ? card.title : '公式卡待补';
    var h = mk('h2', 'fc-title', title);
    h.id = 'fcTitle';
    bodyEl.appendChild(h);
    bodyEl.appendChild(mk('p', 'fc-sub', (card && card.eq_id ? card.eq_id : (eq ? eq.id : '')) + ' · 推导 + 算例'));

    var eqBox = mk('div', 'fc-eq');
    if (card) {
      eqBox.appendChild(tex(eqBox, card.tex, true));
    } else if (eq && eq.querySelector('.katex-display')) {
      eqBox.appendChild(eq.querySelector('.katex-display').cloneNode(true));
    } else {
      eqBox.appendChild(tex(eqBox, eq ? eq.textContent.trim() : '', true));
    }
    bodyEl.appendChild(eqBox);

    if (!card) {
      bodyEl.appendChild(mk('div', 'fc-missing',
        '此公式在本样例中暂未收录推导卡（待补）。公式本体、编号与页面锚点已保留，交互入口可用；补齐时将接入与第三版相同的推导与算例数据。'));
      return;
    }

    var s1 = section('01', '问题');
    if (card.question) s1.appendChild(para(card.question));
    var dl = mk('dl', 'fc-dl');
    dl.appendChild(mk('dt', null, '已知'));
    var dd1 = mk('dd'); dd1.appendChild(list(card.given)); dl.appendChild(dd1);
    dl.appendChild(mk('dt', null, '待求'));
    var dd2 = mk('dd'); dd2.appendChild(list(card.unknown)); dl.appendChild(dd2);
    s1.appendChild(dl);
    bodyEl.appendChild(s1);

    if (card.symbols && card.symbols.length) {
      var s2 = section('02', '符号');
      card.symbols.forEach(function (sy) {
        var row = mk('div', 'fc-sym');
        var left = mk('div');
        var sym = mk('div', 'fc-sym-s'); sym.appendChild(tex(sym, sy.sym, false));
        left.appendChild(sym);
        if (sy.read) left.appendChild(mk('span', 'fc-sym-r', sy.read));
        var main = mk('div', 'fc-sym-mean', sy.meaning);
        if (sy.unit) main.appendChild(mk('span', 'fc-sym-u', sy.unit));
        row.appendChild(left); row.appendChild(main);
        s2.appendChild(row);
      });
      bodyEl.appendChild(s2);
    }

    if (card.steps && card.steps.length) {
      var s3 = section('03', '推导');
      card.steps.forEach(function (st) {
        var row = mk('div', 'fc-step');
        var head = mk('div', 'fc-step-head');
        head.appendChild(mk('span', 'fc-step-no', st.no || ''));
        if (st.basis) head.appendChild(mk('span', 'fc-basis', st.basis));
        row.appendChild(head);
        row.appendChild(tex(row, st.tex, true));
        if (st.note) row.appendChild(mk('p', 'fc-note', st.note));
        s3.appendChild(row);
      });
      if (card.result) {
        var res = mk('div', 'fc-result');
        res.appendChild(mk('p', 'fc-result-label', '结论'));
        res.appendChild(tex(res, card.result, true));
        s3.appendChild(res);
      }
      if (card.dimension && card.dimension.check) {
        s3.appendChild(mk('p', 'fc-note', '量纲检查：' + card.dimension.check + (card.dimension.note ? ' — ' + card.dimension.note : '')));
      }
      bodyEl.appendChild(s3);
    }

    var ex = card.example;
    if (ex) {
      var s4 = section('04', '算例');
      if (ex.scenario) s4.appendChild(para(ex.scenario));
      if (ex.time_note) s4.appendChild(mk('p', 'fc-note', ex.time_note));
      var inputs = ex.inputs || {};
      var keys = Object.keys(inputs);
      if (keys.length) {
        var wrap = mk('div', 'fc-inputs');
        keys.forEach(function (k) { wrap.appendChild(mk('span', 'fc-input', k + ' = ' + inputs[k])); });
        s4.appendChild(wrap);
      }
      if (ex.calc && ex.calc.length) {
        var table = mk('table', 'fc-calc');
        var thead = mk('thead'), trh = mk('tr');
        ['步', '结果', '说明'].forEach(function (t) { trh.appendChild(mk('th', null, t)); });
        thead.appendChild(trh); table.appendChild(thead);
        var tb = mk('tbody');
        ex.calc.forEach(function (c) {
          var tr = mk('tr');
          tr.appendChild(mk('td', null, c.no || ''));
          tr.appendChild(mk('td', null, (c.display != null ? c.display : c.value) + (c.unit && c.unit !== '1' ? ' ' + c.unit : '')));
          tr.appendChild(mk('td', null, c.note || c.expr || ''));
          tb.appendChild(tr);
        });
        table.appendChild(tb);
        s4.appendChild(table);
      }
      var ans = (ex.expected_display != null ? ex.expected_display : ex.expected);
      if (ans != null) s4.appendChild(mk('p', 'fc-answer', '结果：' + ans + (ex.unit ? ' ' + ex.unit : '')));
      if (ex.reading) s4.appendChild(para(ex.reading));
      bodyEl.appendChild(s4);
    }

    if (card.pitfalls && card.pitfalls.length) {
      var s5 = section('05', '易错');
      card.pitfalls.forEach(function (p) {
        var row = mk('div', 'fc-wrong');
        row.appendChild(mk('b', null, p.wrong || ''));
        row.appendChild(mk('span', null, p.why || ''));
        s5.appendChild(row);
      });
      bodyEl.appendChild(s5);
    }

    var s6 = section('06', '来源');
    var src = card.source || {};
    var label = { contest: '真题', mock: '模拟题', real: '真实数据', self: '自编' }[src.type] || '自编';
    var srcText = label + (src.ref && src.ref !== label ? ' · ' + src.ref : '') + (src.note ? '。' + src.note : '');
    s6.appendChild(mk('p', 'fc-src', srcText));
    if (card.verify && card.verify.pass) s6.appendChild(mk('p', 'fc-src', '数值复验：' + (card.verify.script || '脚本') + ' · 通过'));
    bodyEl.appendChild(s6);
  }

  function open(eq, card, trigger) {
    build();
    currentEq = eq;
    lastFocus = trigger || eq || d.activeElement;
    var known = card || (eq ? byEq[eq.id] : null);
    if (cardsLoaded || known) render(known, eq);
    else renderLoading(eq);
    panel.classList.add('on');
    scrim.classList.add('on');
    panel.setAttribute('aria-hidden', 'false');
    if (eq) eq.setAttribute('aria-expanded', 'true');
    bodyEl.scrollTop = 0;
    closeBtn.focus();
    html.classList.add('fc-open');
    if (!cardsLoaded && !known) {
      loadCards(function () {
        if (currentEq === eq && panel.classList.contains('on')) {
          render(byEq[eq.id] || null, eq);
          bodyEl.scrollTop = 0;
        }
      });
    }
  }

  function close() {
    if (!panel || !panel.classList.contains('on')) return;
    panel.classList.remove('on');
    scrim.classList.remove('on');
    panel.setAttribute('aria-hidden', 'true');
    if (currentEq) { currentEq.removeAttribute('aria-expanded'); currentEq = null; }
    html.classList.remove('fc-open');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function openById(id, trigger) {
    var eq = d.getElementById(id);
    if (!eq) return false;
    if (w.V4 && w.V4.closeSheet) w.V4.closeSheet();
    open(eq, byEq[id], trigger);
    return true;
  }

  var eqs = Array.prototype.slice.call(d.querySelectorAll('.eq[id]'));
  eqs.forEach(function (eq) {
    eq.classList.add('eq-hit');
    eq.tabIndex = 0;
    eq.setAttribute('role', 'button');
    eq.setAttribute('aria-haspopup', 'dialog');
    eq.setAttribute('aria-controls', 'fcPanel');
    eq.setAttribute('aria-expanded', 'false');
    eq.setAttribute('aria-label', '打开公式卡：' + eq.id);
    eq.title = '点击查看推导与算例';
    var hint = mk('span', 'fc-hint');
    hint.setAttribute('aria-hidden', 'true');
    hint.textContent = '推导 ↗';
    eq.appendChild(hint);
    eq.dataset.fc = 'pending';
    eq.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('a')) return;
      open(eq, byEq[eq.id] || null, eq);
    });
    eq.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault();
        open(eq, byEq[eq.id] || null, eq);
      }
    });
  });

  /* 侧栏 / 底部“公式卡”入口改为打开推导卡，而不是只滚动 */
  d.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-eq-jump]');
    if (!a) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    openById(a.getAttribute('data-eq-jump'), a);
  }, true);

  d.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') close();
  });

  w.V4_FC = { stats: null, openById: openById, close: close, load: loadCards };
  updateStats();
  if (dataUrl && !cardsLoaded) setTimeout(function () { loadCards(); }, 900);
})(window, document);
