/* formula-card.js · 公式推导卡
   数据源：data/formulas/vol01/<lesson>.js 注入的 window.LANDAU_FORMULA_CARDS。
   复用 glossary.css 的面板骨架（左侧折页 / 手机底部弹层），不改词条逻辑。 */
(function () {
  'use strict';

  var CARDS = Array.isArray(window.LANDAU_FORMULA_CARDS) ? window.LANDAU_FORMULA_CARDS : [];
  var SOURCE_LABEL = { contest: '真题', mock: '模拟题', real: '真实数据', self: '自编' };
  var KIND_LABEL = { display: '显示式', inline: '行内式' };
  var EXCL_TAG = { svg: 1, code: 1, pre: 1, script: 1, style: 1 };
  var EXCL_CLASS = { 'note-no': 1, 'note-selbar': 1, 'note-card': 1, 'notes-fallback': 1 };

  var html = document.documentElement;
  var panel = null, scrim = null, closeBtn = null, titleEl = null, bodyEl = null;
  var open = false, lastFocus = null;
  var mq = window.matchMedia ? window.matchMedia('(max-width:899px)') : { matches: false };
  var byId = {};
  var marked = { display: 0, inline: 0 };
  var unmatched = [];
  var katexErrors = 0;

  CARDS.forEach(function (c) { byId[c.id] = c; });

  function isMobile() { return !!mq.matches; }

  /* 立即滚动，不受 html{scroll-behavior:smooth} 影响 */
  function scrollToY(y) {
    var prev = html.style.scrollBehavior;
    html.style.scrollBehavior = 'auto';
    window.scrollTo(0, y);
    html.style.scrollBehavior = prev;
  }

  /* 手机底部弹层会盖住被点公式：抬到弹层上方（验收线 10px，取整留 12px），只滚动不改正文排版 */
  function revealTrigger(trigger) {
    if (!panel || !trigger) return;
    var sheetTop = window.innerHeight - panel.offsetHeight;
    var r = trigger.getBoundingClientRect();
    var gap = sheetTop - r.bottom;
    if (gap >= 12) return;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var y = (window.scrollY || window.pageYOffset || 0) + (12 - gap);
    scrollToY(Math.max(0, Math.min(max, y)));
  }

  function add(parent, tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = String(text);
    parent.appendChild(el);
    return el;
  }

  /* 源 JSON 里个别 TeX 有笔误（只读，不改源）：渲染前做最小兼容修正。
     1) 撇号前多了细空格：p\,' → p'\,
     2) 末尾多一个未配对的右花括号：仅当 close = open + 1 时去掉末位 } */
  function repairTex(tex) {
    var t = String(tex == null ? '' : tex);
    t = t.replace(/\\,\s*'/g, "'\\,");
    var open = 0, close = 0;
    for (var i = 0; i < t.length; i++) {
      var ch = t.charAt(i);
      if (ch === '\\') { i += 1; continue; }
      if (ch === '{') open += 1;
      else if (ch === '}') close += 1;
    }
    if (close === open + 1 && /\}$/.test(t)) t = t.slice(0, -1);
    return t;
  }

  function texEl(tex, display) {
    var box = document.createElement(display ? 'div' : 'span');
    box.className = 'fc-tex' + (display ? ' is-display' : '');
    if (!tex) return box;
    if (window.katex && window.katex.render) {
      try {
        window.katex.render(repairTex(tex), box, {
          displayMode: !!display,
          throwOnError: true,
          strict: false,
          macros: { '\\d': '\\mathrm{d}', '\\e': '\\mathrm{e}' }
        });
        return box;
      } catch (e) {
        katexErrors += 1;
      }
    }
    box.classList.add('fc-tex-raw');
    box.textContent = String(tex);
    return box;
  }

  function sourceText(src) {
    if (!src) return '';
    var label = SOURCE_LABEL[src.type] || '自编';
    var ref = String(src.ref || '').trim();
    if (src.type === 'self' || !ref || ref === label) return label;
    return label + ' · ' + ref;
  }

  function section(body, no, title) {
    var sec = add(body, 'section', 'fc-sec');
    var h = add(sec, 'h3', 'fc-h');
    add(h, 'span', 'fc-n', no);
    add(h, 'span', 'fc-h-t', title);
    return sec;
  }

  function fillList(parent, items) {
    var ul = add(parent, 'ul', 'fc-list');
    (items || []).forEach(function (t) { add(ul, 'li', null, t); });
    return ul;
  }

  /* ---------- 面板 ---------- */
  function buildPanel() {
    if (panel) return;
    scrim = document.createElement('div');
    scrim.className = 'fc-scrim';
    scrim.setAttribute('aria-hidden', 'true');

    panel = document.createElement('aside');
    panel.className = 'fc-panel';
    panel.id = 'fc-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'false');
    panel.setAttribute('aria-labelledby', 'fc-panel-title');
    panel.setAttribute('aria-hidden', 'true');
    panel.innerHTML =
      '<div class="fc-handle" aria-hidden="true"><span></span></div>' +
      '<div class="fc-panel-head">' +
        '<div class="fc-badges">' +
          '<span class="fc-badge" data-kind="formula">公式推导</span>' +
          '<span class="fc-badge" data-kind="kind"></span>' +
        '</div>' +
        '<button type="button" class="fc-close" aria-label="关闭公式推导卡">×</button>' +
      '</div>' +
      '<h2 class="fc-title" id="fc-panel-title"></h2>' +
      '<div class="fc-body"></div>';

    document.body.appendChild(scrim);
    document.body.appendChild(panel);

    closeBtn = panel.querySelector('.fc-close');
    titleEl = panel.querySelector('.fc-title');
    bodyEl = panel.querySelector('.fc-body');

    closeBtn.addEventListener('click', function () { closePanel(true); });
    /* 遮罩关闭同样把焦点还给原来的 .eq；否则 activeElement 落回 BODY */
    scrim.addEventListener('click', function () { closePanel(true); });
    bindDrag();
  }

  function render(card) {
    bodyEl.innerHTML = '';
    titleEl.textContent = card.title || '';
    panel.querySelector('.fc-badge[data-kind="kind"]').textContent =
      KIND_LABEL[card.kind] || '公式';

    add(bodyEl, 'p', 'fc-sub', card.eq_id || ('行内式 · ' + (card.lesson || '')));

    /* 1 从哪来 */
    var s1 = section(bodyEl, '1', '从哪来');
    var origin = add(s1, 'p', 'fc-origin');
    add(origin, 'b', null, '来源');
    add(origin, 'span', 'fc-origin-ref', sourceText(card.source));
    if (card.source && card.source.note) add(s1, 'p', 'fc-p fc-muted', card.source.note);
    add(s1, 'p', 'fc-p fc-question', card.question).setAttribute('data-eq-field', 'question');
    var dl = add(s1, 'dl', 'fc-dl');
    add(dl, 'dt', null, '已知');
    var dd1 = add(dl, 'dd');
    dd1.setAttribute('data-eq-field', 'given');
    fillList(dd1, card.given);
    add(dl, 'dt', null, '待求');
    var dd2 = add(dl, 'dd');
    dd2.setAttribute('data-eq-field', 'unknown');
    fillList(dd2, card.unknown);

    /* 2 符号是什么 */
    var s2 = section(bodyEl, '2', '符号是什么');
    var symWrap = add(s2, 'div', 'fc-symbols');
    symWrap.setAttribute('data-eq-field', 'symbols');
    (card.symbols || []).forEach(function (sy) {
      var row = add(symWrap, 'div', 'fc-sym');
      var left = add(row, 'div', 'fc-sym-l');
      add(left, 'span', 'fc-sym-s', sy.sym);
      add(left, 'span', 'fc-sym-r', sy.read);
      var main = add(row, 'div', 'fc-sym-m');
      add(main, 'span', 'fc-sym-mean', sy.meaning);
      if (sy.unit) add(main, 'span', 'fc-sym-u', sy.unit);
    });

    /* 3 为什么能写 */
    var s3 = section(bodyEl, '3', '为什么能写');
    var stepWrap = add(s3, 'div', 'fc-steps');
    stepWrap.setAttribute('data-eq-field', 'steps');
    (card.steps || []).forEach(function (st) {
      var row = add(stepWrap, 'div', 'fc-step');
      var head = add(row, 'div', 'fc-step-head');
      add(head, 'span', 'fc-step-no', st.no);
      if (st.basis) add(head, 'span', 'fc-basis', st.basis);
      row.appendChild(texEl(st.tex, true));
      if (st.note) add(row, 'p', 'fc-note', st.note);
    });
    var res = add(s3, 'div', 'fc-result');
    res.setAttribute('data-eq-field', 'result');
    add(res, 'p', 'fc-result-label', '结论');
    res.appendChild(texEl(card.result, true));

    /* 4 代入什么 */
    var s4 = section(bodyEl, '4', '代入什么');
    var ex = card.example || {};
    if (ex.scenario) add(s4, 'p', 'fc-p', ex.scenario);
    if (ex.time_note) add(s4, 'p', 'fc-note fc-time', ex.time_note);
    if (ex.time_anchor) add(s4, 'p', 'fc-mono-line', '代入时刻 ' + ex.time_anchor);
    var units = {};
    (card.symbols || []).forEach(function (sy) { units[sy.sym] = sy.unit; });
    var inputs = ex.inputs || {};
    var inWrap = add(s4, 'div', 'fc-inputs');
    inWrap.setAttribute('data-eq-field', 'inputs');
    Object.keys(inputs).forEach(function (k) {
      var row = add(inWrap, 'div', 'fc-input');
      add(row, 'span', 'fc-input-k', k);
      add(row, 'span', 'fc-input-eq', '=');
      add(row, 'span', 'fc-input-v', inputs[k]);
      if (units[k]) add(row, 'span', 'fc-input-u', units[k]);
    });

    /* 5 算一遍 */
    var s5 = section(bodyEl, '5', '算一遍');
    var calcWrap = add(s5, 'div', 'fc-calcs');
    calcWrap.setAttribute('data-eq-field', 'calc');
    (ex.calc || []).forEach(function (c) {
      var row = add(calcWrap, 'div', 'fc-calc');
      var head = add(row, 'div', 'fc-calc-head');
      add(head, 'span', 'fc-calc-no', c.no);
      if (c.expr) add(head, 'span', 'fc-calc-expr', c.expr);
      var val = c.display != null ? c.display : c.value;
      add(head, 'span', 'fc-calc-val', val);
      if (c.unit) add(head, 'span', 'fc-calc-unit', c.unit);
      if (c.note) add(row, 'p', 'fc-calc-note', c.note);
    });
    var expected = add(s5, 'p', 'fc-expected');
    add(expected, 'b', null, '结果');
    add(expected, 'span', null,
      (ex.expected_display != null ? ex.expected_display : ex.expected) +
      (ex.unit ? ' ' + ex.unit : ''));
    if (ex.reading) add(s5, 'p', 'fc-p fc-muted', ex.reading);
    (ex.extra_checks || []).forEach(function (c) {
      add(s5, 'p', 'fc-note fc-extra',
        (c.expr ? c.expr + ' = ' : '') + c.value + (c.unit ? ' ' + c.unit : '') +
        (c.note ? ' · ' + c.note : ''));
    });

    /* 6 量纲 */
    var s6 = section(bodyEl, '6', '量纲');
    var dimWrap = add(s6, 'div', 'fc-dim');
    dimWrap.setAttribute('data-eq-field', 'dimension');
    var dim = card.dimension || {};
    if (dim.check) dimWrap.appendChild(texEl(dim.check, true));
    var dimStat = add(dimWrap, 'p', 'fc-dim-stat');
    add(dimStat, 'span', 'fc-stat ' + (dim.ok ? 'is-ok' : 'is-bad'), dim.ok ? '量纲通过' : '量纲未通过');
    if (dim.note) add(dimWrap, 'p', 'fc-note', dim.note);

    /* 7 怎么读 */
    var s7 = section(bodyEl, '7', '怎么读');
    var readWrap = add(s7, 'div', 'fc-read');
    readWrap.setAttribute('data-eq-field', 'reading');
    if (card.reading) add(readWrap, 'p', 'fc-p', card.reading);
    if (ex.reading && ex.reading !== card.reading) {
      add(readWrap, 'p', 'fc-p fc-muted', '算例：' + ex.reading);
    }

    /* 8 常见错法 */
    var s8 = section(bodyEl, '8', '常见错法');
    var pitWrap = add(s8, 'div', 'fc-pits');
    pitWrap.setAttribute('data-eq-field', 'pitfalls');
    (card.pitfalls || []).forEach(function (p) {
      var row = add(pitWrap, 'div', 'fc-pit');
      var wrong = add(row, 'p', 'fc-wrong');
      add(wrong, 'b', null, '错法');
      add(wrong, 'span', null, p.wrong);
      var why = add(row, 'p', 'fc-why');
      add(why, 'b', null, '为什么');
      add(why, 'span', null, p.why);
    });

    /* 末尾：来源 + 验算 */
    var foot = add(bodyEl, 'footer', 'fc-foot');
    var p1 = add(foot, 'p');
    p1.setAttribute('data-eq-field', 'source');
    add(p1, 'b', null, '来源');
    add(p1, 'span', null, sourceText(card.source));
    var v = card.verify || {};
    var checkN = (ex.calc || []).length + (ex.extra_checks || []).length;
    var p2 = add(foot, 'p');
    p2.setAttribute('data-eq-field', 'verify');
    add(p2, 'b', null, '验算');
    var parts = ['算例 ' + checkN + ' 项'];
    if (dim.check) parts.push('量纲 1 项');
    add(p2, 'span', null, parts.join(' + ') + ' · ' + (v.pass ? '全部通过' : '未通过'));
    add(p2, 'span', 'fc-stat ' + (v.pass ? 'is-ok' : 'is-bad'), v.pass ? '通过' : '未通过');
    if (v.script) {
      var p3 = add(foot, 'p', 'fc-mono-line');
      add(p3, 'span', null, v.script + (v.run_at ? ' · ' + v.run_at : ''));
    }
  }

  /* ---------- 模态：窄屏把背景设为 inert，Tab 只在面板内循环 ---------- */
  var inerted = [];

  function lockBackground() {
    if (!isMobile() || inerted.length) return;
    var kids = document.body.children;
    for (var i = 0; i < kids.length; i++) {
      var el = kids[i];
      if (el === panel || el === scrim) continue;
      var tag = el.tagName;
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'LINK' || tag === 'META') continue;
      if (el.hasAttribute('inert')) el.setAttribute('data-fc-inert', '1');
      el.setAttribute('inert', '');
      inerted.push(el);
    }
  }

  function unlockBackground() {
    for (var i = inerted.length - 1; i >= 0; i--) {
      var el = inerted[i];
      if (el.getAttribute('data-fc-inert') === '1') el.removeAttribute('data-fc-inert');
      else el.removeAttribute('inert');
    }
    inerted.length = 0;
  }

  function panelFocusables() {
    if (!panel) return [];
    var list = panel.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    return Array.prototype.filter.call(list, function (el) {
      return !el.disabled && el.offsetWidth > 0 && el.offsetHeight > 0;
    });
  }

  function trapTab(e) {
    if (!open || !isMobile() || !panel) return;
    var list = panelFocusables();
    if (!list.length) { e.preventDefault(); return; }
    var first = list[0], last = list[list.length - 1], a = document.activeElement;
    if (e.shiftKey) {
      if (a === first || !panel.contains(a)) { e.preventDefault(); last.focus(); }
    } else if (a === last || !panel.contains(a)) {
      e.preventDefault(); first.focus();
    }
  }

  function openCard(card, trigger) {
    if (!card) return;
    buildPanel();
    /* 与词条面板互斥 */
    if (html.classList.contains('gloss-open')) {
      var gc = document.querySelector('.gloss-close');
      if (gc) { try { gc.click(); } catch (e) {} }
    }
    lastFocus = trigger || null;
    render(card);
    panel.setAttribute('aria-hidden', 'false');
    panel.setAttribute('aria-modal', isMobile() ? 'true' : 'false');
    if (bodyEl) bodyEl.scrollTop = 0;
    html.classList.add('fc-open');
    open = true;
    if (isMobile()) {
      revealTrigger(trigger);
      lockBackground();
    }
    try { closeBtn.focus({ preventScroll: true }); } catch (e) {}
    try {
      window.dispatchEvent(new CustomEvent('eqopen', { detail: { id: card.id } }));
    } catch (e2) {}
  }

  function closePanel(restoreFocus) {
    if (!open) return;
    open = false;
    html.classList.remove('fc-open');
    if (panel) {
      panel.setAttribute('aria-hidden', 'true');
      panel.setAttribute('aria-modal', 'false');
      panel.style.transform = '';
      panel.style.transition = '';
    }
    unlockBackground();
    if (restoreFocus && lastFocus && document.contains(lastFocus)) {
      try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
    }
    lastFocus = null;
  }

  /* ---------- 行内公式定位：与词条回填同一套“源码文本”单位 ---------- */
  function hasExclClass(el) {
    var c = el.classList;
    if (!c) return false;
    for (var k in EXCL_CLASS) if (c.contains(k)) return true;
    return false;
  }

  function sourceUnits(block) {
    var units = [];
    function walk(node, display) {
      for (var n = node.firstChild; n; n = n.nextSibling) {
        if (n.nodeType === 3) {
          units.push({ text: n.nodeValue, node: n, katex: false });
          continue;
        }
        if (n.nodeType !== 1) continue;
        var tag = n.tagName ? n.tagName.toLowerCase() : '';
        if (tag === 'script' || tag === 'style') continue;
        if (hasExclClass(n)) continue;
        var cl = n.classList;
        var isDisplay = !!display || (!!cl && cl.contains('katex-display'));
        var isKatex = !!cl && (cl.contains('katex') || cl.contains('katex-display'));
        if (isKatex) {
          var ann = n.querySelector ? n.querySelector('annotation[encoding="application/x-tex"]') : null;
          var tex = ann ? ann.textContent : (n.textContent || '');
          units.push({
            text: (isDisplay ? '\\[' : '\\(') + tex + (isDisplay ? '\\]' : '\\)'),
            node: n,
            katex: true,
            display: isDisplay
          });
          continue;
        }
        walk(n, isDisplay);
      }
    }
    walk(block, false);
    return units;
  }

  function inlineTex(unit) {
    var t = unit.text;
    if (t.slice(0, 2) !== '\\(' || t.slice(-2) !== '\\)') return '';
    return t.slice(2, -2);
  }

  function locateInline(block, start, end, snippet) {
    var units = sourceUnits(block);
    var acc = 0;
    var best = null;
    for (var i = 0; i < units.length; i++) {
      var u = units[i];
      var len = u.text.length;
      var us = acc;
      if (u.katex && !u.display && u.node) {
        if (start >= us && end <= us + len && u.text.slice(start - us, end - us) === snippet) {
          return u.node;
        }
        if (inlineTex(u) === snippet) {
          var d = Math.abs(us - start);
          if (!best || d < best.d) best = { node: u.node, d: d };
        }
      }
      acc += len;
    }
    return best ? best.node : null;
  }

  function articleBlocks() {
    var art = document.querySelector('article.lesson');
    return art ? Array.prototype.slice.call(art.children) : [];
  }

  function markInline(card) {
    var p = card.position || {};
    var blocks = articleBlocks();
    var block = blocks[(p.block || 0) - 1];
    if (!block || !p.snippet) return null;
    return locateInline(block, p.start, p.end, p.snippet);
  }

  function markAll() {
    marked.display = 0;
    marked.inline = 0;
    unmatched = [];

    /* 显示式：div.eq 以 id 为主键 */
    var eqs = document.querySelectorAll('.eq');
    for (var i = 0; i < eqs.length; i++) {
      var el = eqs[i];
      var card = null;
      for (var j = 0; j < CARDS.length; j++) {
        if (CARDS[j].kind === 'display' &&
            (CARDS[j].eq_id === el.id || (CARDS[j].position && CARDS[j].position.anchor_id === el.id))) {
          card = CARDS[j];
          break;
        }
      }
      if (!card) continue;
      el.classList.add('fc-eq');
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      el.setAttribute('data-eq-card', card.id);
      el.setAttribute('aria-label', '展开式 ' + (card.eq_id || card.title) + ' 的推导');
      marked.display += 1;
    }

    /* 行内式：按 JSON 的块序号 + 段内字符区间定位 */
    CARDS.forEach(function (c) {
      if (c.kind !== 'inline') return;
      var node = markInline(c);
      if (!node) { unmatched.push(c.id); return; }
      node.classList.add('fc-inline');
      node.setAttribute('role', 'button');
      node.setAttribute('tabindex', '0');
      node.setAttribute('data-eq-card', c.id);
      node.setAttribute('aria-label', '展开行内公式「' + (c.title || c.id) + '」的推导');
      marked.inline += 1;
    });

    window.LANDAU_FORMULAS = {
      version: 1,
      cards: CARDS.length,
      marked: marked,
      unmatched: unmatched.slice(),
      katexErrors: function () { return katexErrors; },
      isOpen: function () { return open; },
      close: function () { closePanel(false); }
    };
  }

  /* ---------- 手机下滑关闭 ---------- */
  function bindDrag() {
    var handle = panel.querySelector('.fc-handle');
    if (!handle) return;
    var drag = null;
    handle.addEventListener('pointerdown', function (e) {
      if (!isMobile()) return;
      drag = { y: e.clientY, dy: 0 };
      panel.style.transition = 'none';
      try { handle.setPointerCapture(e.pointerId); } catch (err) {}
      e.preventDefault();
    });
    handle.addEventListener('pointermove', function (e) {
      if (!drag) return;
      drag.dy = Math.max(0, e.clientY - drag.y);
      panel.style.transform = 'translateY(' + drag.dy + 'px)';
    });
    function end() {
      if (!drag) return;
      var dy = drag.dy;
      drag = null;
      panel.style.transition = '';
      panel.style.transform = '';
      if (dy > 80) closePanel(true);
    }
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
  }

  /* ---------- 事件 ---------- */
  function triggerCard(t) {
    var id = t.getAttribute('data-eq-card');
    return id ? byId[id] : null;
  }

  function onDocClick(e) {
    var t = e.target.closest ? e.target.closest('.fc-eq, .fc-inline') : null;
    if (t) {
      var card = triggerCard(t);
      if (card) {
        e.preventDefault();
        openCard(card, t);
        return;
      }
    }
    if (open && panel && !panel.contains(e.target)) closePanel(true);
  }

  function onKeydown(e) {
    if (e.key === 'Escape' && open) {
      e.preventDefault();
      closePanel(true);
      return;
    }
    if (e.key === 'Tab' && open) {
      trapTab(e);
      return;
    }
    if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar') return;
    var t = e.target;
    if (t && t.getAttribute && t.getAttribute('data-eq-card')) {
      var card = triggerCard(t);
      if (card) {
        e.preventDefault();
        openCard(card, t);
      }
    }
  }

  function init() {
    markAll();
    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onKeydown);
    /* 词条面板打开时收起公式面板，避免两层叠加 */
    window.addEventListener('glossopen', function () { if (open) closePanel(false); });
    if (mq.addEventListener) {
      mq.addEventListener('change', function () {
        if (!open) return;
        if (!isMobile()) {
          panel.style.transform = '';
          panel.setAttribute('aria-modal', 'false');
          unlockBackground();
        } else {
          panel.setAttribute('aria-modal', 'true');
          lockBackground();
        }
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
