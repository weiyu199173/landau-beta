/* glossary.js · 词条面板与跳转高亮
   数据源：页面内 <!-- glossary:start --> … <!-- glossary:end --> 的静态块。
   面板只做增强；无 JS 时静态 <details> 仍可读。 */
(function () {
  'use strict';

  var CAT_LABEL = { C: '概念', T: '定理·法则', P: '人物·史实', S: '符号' };
  var STATUS_LABEL = { verified: '已核验', partial: '部分待考', pending: '来源待考' };
  var BLOCK_TAG = { p: 1, li: 1, figcaption: 1, h2: 1, h3: 1 };
  var EXCL_TAG = { svg: 1, code: 1, pre: 1, script: 1, style: 1 };
  var EXCL_CLASS = { eq: 1, 'lab-controls': 1, 'glossary-block': 1, 'fig-swipe': 1, 'notes-fallback': 1, 'note-card': 1 };

  var html = document.documentElement;
  var panel = null, scrim = null, closeBtn = null, titleEl = null, bodyEl = null;
  var open = false, lastFocus = null;
  var savedScroll = null;
  var mq = window.matchMedia ? window.matchMedia('(max-width:899px)') : { matches: false };

  function isMobile() { return !!mq.matches; }
  function txt(el) { return el ? String(el.textContent || '').trim() : ''; }

  function findItem(id) {
    var items = document.querySelectorAll('.gloss-item[data-term]');
    for (var i = 0; i < items.length; i++) {
      if (items[i].getAttribute('data-term') === id) return items[i];
    }
    return null;
  }

  function buildPanel() {
    if (panel) return;
    scrim = document.createElement('div');
    scrim.className = 'gloss-scrim';
    scrim.setAttribute('aria-hidden', 'true');

    panel = document.createElement('aside');
    panel.className = 'gloss-panel';
    panel.id = 'gloss-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'false');
    panel.setAttribute('aria-labelledby', 'gloss-panel-title');
    panel.setAttribute('aria-hidden', 'true');
    panel.innerHTML =
      '<div class="gloss-handle" aria-hidden="true"><span></span></div>' +
      '<div class="gloss-panel-head">' +
        '<div class="gloss-badges">' +
          '<span class="gloss-badge" data-kind="cat"></span>' +
          '<span class="gloss-badge" data-kind="status"></span>' +
        '</div>' +
        '<button type="button" class="gloss-close" aria-label="关闭词条卡">×</button>' +
      '</div>' +
      '<h2 class="gloss-panel-title" id="gloss-panel-title"></h2>' +
      '<div class="gloss-panel-body">' +
        '<dl class="gloss-card">' +
          '<dt>这是什么</dt><dd data-field="what"></dd>' +
          '<dt>谁提出</dt><dd data-field="who"></dd>' +
          '<dt>什么时候</dt><dd data-field="when"></dd>' +
          '<dt>用在哪里</dt><dd data-field="where"></dd>' +
        '</dl>' +
        '<p class="gloss-src"><b>出处</b><span data-field="source"></span></p>' +
        '<div class="gloss-more"><p class="gloss-more-title">本节其他出现</p><ul></ul></div>' +
      '</div>';

    document.body.appendChild(scrim);
    document.body.appendChild(panel);

    closeBtn = panel.querySelector('.gloss-close');
    titleEl = panel.querySelector('.gloss-panel-title');
    bodyEl = panel.querySelector('.gloss-panel-body');

    closeBtn.addEventListener('click', function () { closePanel(true); });
    /* 遮罩与下滑关闭同样把焦点还给原 .term，避免落到 BODY */
    scrim.addEventListener('click', function () { closePanel(true); });
    panel.addEventListener('click', onPanelClick);
    bindDrag();
  }

  function fieldValue(item, sel) {
    var el = item ? item.querySelector(sel) : null;
    if (!el) return '';
    if (el.classList && el.classList.contains('is-pending')) return '';
    return txt(el);
  }

  function setField(name, value) {
    var dd = panel.querySelector('[data-field="' + name + '"]');
    if (!dd) return;
    var v = value == null ? '' : String(value).trim();
    if (!v) {
      dd.textContent = '来源待考';
      dd.classList.add('is-pending');
    } else {
      dd.textContent = v;
      dd.classList.remove('is-pending');
    }
  }

  function fillPanel(item, trigger) {
    var cat = (item && item.getAttribute('data-cat')) || (trigger && trigger.getAttribute('data-cat')) || '';
    var status = (item && item.getAttribute('data-status')) || 'pending';
    var name = (item && item.getAttribute('data-name')) || txt(trigger);

    titleEl.textContent = name;

    var catBadge = panel.querySelector('.gloss-badge[data-kind="cat"]');
    catBadge.textContent = CAT_LABEL[cat] || '词条';
    catBadge.setAttribute('data-value', cat);
    var stBadge = panel.querySelector('.gloss-badge[data-kind="status"]');
    stBadge.textContent = STATUS_LABEL[status] || STATUS_LABEL.pending;
    stBadge.setAttribute('data-value', status);

    if (!item) {
      setField('what', '');
      setField('who', '');
      setField('when', '');
      setField('where', '');
      setField('source', '');
    } else {
      setField('what', fieldValue(item, '.gloss-what'));
      setField('who', fieldValue(item, '.gloss-who'));
      setField('when', fieldValue(item, '.gloss-when'));
      setField('where', fieldValue(item, '.gloss-where'));
      setField('source', fieldValue(item, '.gloss-source'));
    }

    var list = panel.querySelector('.gloss-more ul');
    var more = panel.querySelector('.gloss-more');
    list.innerHTML = '';
    var clickedBlock = trigger ? trigger.getAttribute('data-block') : null;
    var clickedStart = trigger ? trigger.getAttribute('data-start') : null;
    var occs = item ? item.querySelectorAll('.gloss-occ') : [];
    for (var i = 0; i < occs.length; i++) {
      var b = occs[i];
      if (b.getAttribute('data-block') === clickedBlock && b.getAttribute('data-start') === clickedStart) continue;
      var li = document.createElement('li');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gloss-jump';
      btn.setAttribute('data-block', b.getAttribute('data-block'));
      btn.setAttribute('data-start', b.getAttribute('data-start'));
      btn.setAttribute('data-end', b.getAttribute('data-end'));
      btn.setAttribute('data-snippet', b.getAttribute('data-snippet') || '');
      btn.textContent = txt(b);
      li.appendChild(btn);
      list.appendChild(li);
    }
    more.style.display = list.children.length ? '' : 'none';
  }

  /* 立即滚动，不受 html{scroll-behavior:smooth} 影响 */
  function scrollToY(y) {
    var prev = html.style.scrollBehavior;
    html.style.scrollBehavior = 'auto';
    window.scrollTo(0, y);
    html.style.scrollBehavior = prev;
  }

  /* 手机底部弹层会盖住屏幕下半段：把被点的词抬到弹层上方（验收线 8px，
     目标留 10px）。面板是覆盖式浮层，这一步只滚动页面，不改变正文排版。 */
  function revealTerm(trigger) {
    if (!panel) return;
    var sheetTop = window.innerHeight - panel.offsetHeight;
    var r = trigger.getBoundingClientRect();
    var gap = sheetTop - r.bottom;
    /* 目标留 10px，吸收滚动取整与小数像素 */
    if (gap >= 10) return;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var y = (window.scrollY || window.pageYOffset || 0) + (10 - gap);
    scrollToY(Math.max(0, Math.min(max, y)));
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
      if (el.hasAttribute('inert')) el.setAttribute('data-gloss-inert', '1');
      el.setAttribute('inert', '');
      inerted.push(el);
    }
  }

  function unlockBackground() {
    for (var i = inerted.length - 1; i >= 0; i--) {
      var el = inerted[i];
      if (el.getAttribute('data-gloss-inert') === '1') el.removeAttribute('data-gloss-inert');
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

  function openTerm(trigger) {
    if (!trigger) return;
    buildPanel();
    lastFocus = trigger;
    fillPanel(findItem(trigger.getAttribute('data-term')), trigger);
    panel.setAttribute('aria-hidden', 'false');
    panel.setAttribute('aria-modal', isMobile() ? 'true' : 'false');
    html.classList.add('gloss-open');
    try {
      window.dispatchEvent(new CustomEvent('glossopen', {
        detail: { term: trigger.getAttribute('data-term') }
      }));
    } catch (e) {}
    if (isMobile()) {
      savedScroll = window.scrollY || window.pageYOffset || 0;
      revealTerm(trigger);
      html.classList.add('gloss-lock');
      lockBackground();
    }
    open = true;
    updateHash(trigger.getAttribute('data-term'));
    window.requestAnimationFrame(function () {
      try { closeBtn.focus({ preventScroll: true }); } catch (e) { closeBtn.focus(); }
    });
  }

  function closePanel(restoreFocus) {
    if (!open) return;
    open = false;
    html.classList.remove('gloss-open');
    html.classList.remove('gloss-lock');
    panel.setAttribute('aria-hidden', 'true');
    panel.setAttribute('aria-modal', 'false');
    panel.style.transform = '';
    panel.style.transition = '';
    unlockBackground();
    if (isMobile() && savedScroll != null) {
      scrollToY(savedScroll);
      savedScroll = null;
    }
    clearHash();
    if (restoreFocus && lastFocus && document.contains(lastFocus)) {
      try { lastFocus.focus({ preventScroll: true }); } catch (e) { lastFocus.focus(); }
    }
    lastFocus = null;
  }

  function updateHash(id) {
    if (!id) return;
    try { history.replaceState(null, '', '#t-' + encodeURIComponent(id)); } catch (e) {}
  }

  function clearHash() {
    if (location.hash.indexOf('#t-') !== 0) return;
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  }

  function onPanelClick(e) {
    var jump = e.target.closest ? e.target.closest('.gloss-jump') : null;
    if (!jump) return;
    e.preventDefault();
    var block = parseInt(jump.getAttribute('data-block'), 10);
    var start = parseInt(jump.getAttribute('data-start'), 10);
    var end = parseInt(jump.getAttribute('data-end'), 10);
    var snippet = jump.getAttribute('data-snippet') || '';
    closePanel(true);
    window.setTimeout(function () { jumpTo(block, start, end, snippet); }, 330);
  }

  /* ---------- 运行时定位：与回填脚本同一套块枚举规则 ---------- */
  function hasExclClass(el) {
    var c = el.classList;
    if (!c) return false;
    for (var k in EXCL_CLASS) if (c.contains(k)) return true;
    return false;
  }

  function collectBlocks() {
    var art = document.querySelector('article.lesson');
    var out = [];
    if (!art) return out;
    function walk(node, inBlock, excl) {
      var ch = node.children;
      for (var i = 0; i < ch.length; i++) {
        var el = ch[i];
        var tag = el.tagName ? el.tagName.toLowerCase() : '';
        var e = excl || !!EXCL_TAG[tag] || hasExclClass(el);
        if (BLOCK_TAG[tag] && !e && !inBlock) {
          out.push(el);
          walk(el, true, e);
        } else {
          walk(el, inBlock, e);
        }
      }
    }
    walk(art, false, false);
    return out;
  }

  /* 按“源码文本”重建块的文本：KaTeX 元素换回 \(...\) / \[...\]，
     这样偏移与词典索引（基于源码）保持一致。 */
  function sourceUnits(block) {
    var units = [];
    function walk(node, display) {
      for (var n = node.firstChild; n; n = n.nextSibling) {
        if (n.nodeType === 3) {
          units.push({ text: n.nodeValue, node: n });
          continue;
        }
        if (n.nodeType !== 1) continue;
        var tag = n.tagName ? n.tagName.toLowerCase() : '';
        if (tag === 'script' || tag === 'style') continue;
        var cl = n.classList;
        if (cl && (cl.contains('note-no') || cl.contains('note-selbar') ||
                   cl.contains('note-card') || cl.contains('notes-fallback'))) continue;
        var isDisplay = !!display || (!!cl && cl.contains('katex-display'));
        var isKatex = !!cl && (cl.contains('katex') || cl.contains('katex-display'));
        if (isKatex) {
          var ann = n.querySelector ? n.querySelector('annotation[encoding="application/x-tex"]') : null;
          var tex = ann ? ann.textContent : (n.textContent || '');
          units.push({ text: (isDisplay ? '\\[' : '\\(') + tex + (isDisplay ? '\\]' : '\\)'), node: null });
          continue;
        }
        walk(n, isDisplay);
      }
    }
    walk(block, false);
    return units;
  }

  function locateExact(units, start, end, snippet) {
    var acc = 0;
    for (var i = 0; i < units.length; i++) {
      var u = units[i], len = u.text.length;
      if (start >= acc && end <= acc + len) {
        if (!u.node) return null;
        if (snippet && u.text.slice(start - acc, end - acc) !== snippet) return null;
        return { unit: u, s: start - acc, e: end - acc };
      }
      acc += len;
    }
    return null;
  }

  /* 动态标注（笔记角标等）可能让偏移轻微漂移；按原文片段就近找回。 */
  function locateNearest(units, start, snippet) {
    if (!snippet) return null;
    var full = '', spans = [];
    for (var i = 0; i < units.length; i++) {
      spans.push([full.length, full.length + units[i].text.length, units[i]]);
      full += units[i].text;
    }
    var best = null, from = 0;
    while (true) {
      var idx = full.indexOf(snippet, from);
      if (idx < 0) break;
      for (var j = 0; j < spans.length; j++) {
        var a = spans[j][0], b = spans[j][1], u = spans[j][2];
        if (idx >= a && idx + snippet.length <= b) {
          if (u.node) {
            var d = Math.abs(idx - start);
            if (!best || d < best.d) {
              best = { unit: u, s: idx - a, e: idx - a + snippet.length, d: d };
            }
          }
          break;
        }
      }
      from = idx + 1;
    }
    return best;
  }

  function jumpTo(blockNo, start, end, snippet) {
    if (!isFinite(blockNo) || !isFinite(start) || !isFinite(end)) return;
    var blocks = collectBlocks();
    var block = blocks[blockNo - 1];
    if (!block) return;
    var units = sourceUnits(block);
    var found = locateExact(units, start, end, snippet) || locateNearest(units, start, snippet);
    if (!found) return;

    var range = document.createRange();
    try {
      range.setStart(found.unit.node, found.s);
      range.setEnd(found.unit.node, found.e);
    } catch (e) { return; }

    var wrap = document.createElement('span');
    wrap.className = 'gloss-flash';
    try { range.surroundContents(wrap); } catch (e2) { return; }

    var top = wrap.getBoundingClientRect().top + (window.scrollY || 0);
    var topbar = parseFloat(getComputedStyle(html).getPropertyValue('--topbar-h')) || 58;
    var behavior = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    window.scrollTo({ top: Math.max(0, top - topbar - 26), behavior: behavior });

    window.setTimeout(function () {
      if (!wrap.parentNode) return;
      var parent = wrap.parentNode;
      while (wrap.firstChild) parent.insertBefore(wrap.firstChild, wrap);
      parent.removeChild(wrap);
      if (parent.normalize) parent.normalize();
    }, 1500);
  }

  /* ---------- 手机下滑关闭 ---------- */
  function bindDrag() {
    var handle = panel.querySelector('.gloss-handle');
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
  function onDocClick(e) {
    var trigger = e.target.closest ? e.target.closest('.term') : null;
    if (trigger) {
      e.preventDefault();
      openTerm(trigger);
      return;
    }
    if (open && panel && !panel.contains(e.target)) closePanel(isMobile());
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
    var t = e.target;
    if ((e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') &&
        t && t.classList && t.classList.contains('term')) {
      e.preventDefault();
      openTerm(t);
    }
  }

  function openFromHash() {
    var m = /^#t-(.+)$/.exec(location.hash || '');
    if (!m) return;
    var id;
    try { id = decodeURIComponent(m[1]); } catch (e) { id = m[1]; }
    var spans = document.querySelectorAll('.term[data-term]');
    for (var i = 0; i < spans.length; i++) {
      if (spans[i].getAttribute('data-term') === id) {
        openTerm(spans[i]);
        break;
      }
    }
  }

  function init() {
    if (!document.querySelector('.glossary-block')) return;
    buildPanel();
    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onKeydown);
    if (mq.addEventListener) {
      mq.addEventListener('change', function () {
        if (!open) return;
        if (!isMobile()) {
          html.classList.remove('gloss-lock');
          panel.style.transform = '';
          panel.setAttribute('aria-modal', 'false');
          unlockBackground();
        } else {
          panel.setAttribute('aria-modal', 'true');
          lockBackground();
        }
      });
    }
    openFromHash();
    window.addEventListener('hashchange', function () {
      if (!open) openFromHash();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
