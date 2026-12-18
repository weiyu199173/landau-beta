/* symbols.js · 符号对照表与“点符号弹定义”的唯一数据源 */
(function () {
  'use strict';

  /* 数据可能在首次加载时缺席（被拦截或未部署）：DATA 保持可替换，
     页面据此区分「错误态」与「真实 0 命中」。 */
  var DATA = Array.isArray(window.SYMBOLS_DATA) ? window.SYMBOLS_DATA : [];

  function dataReady() { return DATA.length > 0; }

  var VOL_NAME = {
    1: '第 1 卷', 2: '第 2 卷', 3: '第 3 卷', 4: '第 4 卷',
    5: '第 5 卷', 6: '第 6 卷', 7: '第 7 卷', 8: '第 8 卷'
  };

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* 数据里的含义列带少量排版标签（sup/sub/b）。渲染端只放行这三种，
     其余字符一律转义；表格与卡片共用这一个函数。 */
  var RICH_TAG = /<\/?(?:sup|sub|b)>/gi;
  function rich(s) {
    var held = [];
    var t = String(s == null ? '' : s).replace(RICH_TAG, function (m) {
      held.push(m.toLowerCase());
      return '\u0000' + (held.length - 1) + '\u0000';
    });
    return esc(t).replace(/\u0000(\d+)\u0000/g, function (_, i) { return held[+i]; });
  }

  function plain(s) {
    return String(s == null ? '' : s).replace(/<[^>]*>/g, '');
  }

  function rowsOf(vol, query) {
    var q = (query || '').trim().toLowerCase();
    return DATA.filter(function (d) {
      if (vol && d.vol !== vol) return false;
      if (!q) return true;
      return (d.disp + ' ' + d.read + ' ' + d.meaning + ' ' + d.first).toLowerCase().indexOf(q) >= 0;
    });
  }

  function emptyTable() {
    var t = document.createElement('table');
    t.className = 'symbol-table';
    t.innerHTML = '<tbody><tr><td colspan="5" class="sym-empty">没有找到匹配的符号。换个词试试。</td></tr></tbody>';
    return t;
  }

  function buildTable(vol, query, opts) {
    var rows = rowsOf(vol, query);
    if (!rows.length) return (opts && opts.empty) ? emptyTable() : null;
    var t = document.createElement('table');
    t.className = 'symbol-table';
    t.innerHTML = '<thead><tr><th>符号</th><th>读法</th><th>手写要点</th><th>在本卷的含义</th><th>首次出现</th></tr></thead>';
    var tb = document.createElement('tbody');
    rows.forEach(function (d) {
      var tr = document.createElement('tr');
      tr.innerHTML = '<td class="sym-cell"><button type="button" class="sym-glyph" data-sym="' +
        esc(d.key) + '" data-vol="' + esc(d.vol) + '" aria-expanded="false" aria-label="符号 ' +
        esc(plain(d.disp)) + ' 的说明">' + rich(d.disp) + '</button></td>' +
        '<td>' + esc(d.read) + '</td>' +
        '<td>' + esc(d.hand) + '</td>' +
        '<td>' + rich(d.meaning) + '</td>' +
        '<td class="sym-first">' + esc(d.first) + '</td>';
      tb.appendChild(tr);
    });
    t.appendChild(tb);
    return t;
  }

  function volumeOfPage() {
    var m = location.pathname.match(/\/sample\/index\.html$/);
    if (m) return 1;
    m = location.pathname.match(/\/vol(\d)\/index\.html$/);
    return m ? parseInt(m[1], 10) : 0;
  }

  function injectVolumeTable() {
    var vol = volumeOfPage();
    if (!vol) return;
    /* 数据缺席时不挂一张假空表：宁可不显示本卷符号区 */
    if (!dataReady()) return;
    var main = document.querySelector('main');
    if (!main || document.getElementById('symbols')) return;

    var sec = document.createElement('section');
    sec.id = 'symbols';
    sec.className = 'symbols-block';

    var head = document.createElement('div');
    head.className = 'symbols-head';
    head.innerHTML = '<h2>本卷符号对照</h2><a href="../symbols.html">全站符号汇总 →</a>';
    sec.appendChild(head);

    var note = document.createElement('p');
    note.className = 'symbols-note';
    note.textContent = '符号、读法、手写要点与在本卷的含义放在一处。正文里带下划虚线的符号可以直接点开同一张卡片。';
    sec.appendChild(note);

    sec.appendChild(buildTable(vol, '', { empty: true }));

    var anchor = main.querySelector('.section-title') || main.querySelector('.toc');
    if (anchor) main.insertBefore(sec, anchor);
    else main.appendChild(sec);
  }

  /* ---------- 点符号弹卡片 ---------- */
  var card = null, trigger = null;
  function closeCard(restoreFocus) {
    if (!card) return;
    card.remove();
    card = null;
    if (trigger) {
      trigger.setAttribute('aria-expanded', 'false');
      if (restoreFocus && document.contains(trigger)) {
        try { trigger.focus({ preventScroll: true }); } catch (e) {}
      }
      trigger = null;
    }
  }
  function findEntry(key, vol) {
    var pool = DATA.filter(function (d) { return d.key === key; });
    if (!pool.length) return null;
    if (vol) {
      for (var i = 0; i < pool.length; i++) if (pool[i].vol === vol) return pool[i];
    }
    return pool[0];
  }
  function openCard(el, entry) {
    closeCard(false);
    trigger = el;
    card = document.createElement('div');
    card.className = 'sym-card';
    card.id = 'sym-card';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-label', '符号说明');
    card.innerHTML = '<button type="button" class="sym-close" aria-label="关闭">×</button>' +
      '<div class="sym-card-glyph">' + rich(entry.disp) + '</div>' +
      '<dl>' +
      '<dt>读法</dt><dd>' + esc(entry.read) + '</dd>' +
      '<dt>手写要点</dt><dd>' + esc(entry.hand) + '</dd>' +
      '<dt>含义</dt><dd>' + rich(entry.meaning) + '</dd>' +
      '<dt>首次出现</dt><dd>' + VOL_NAME[entry.vol] + ' · ' + esc(entry.first) + '</dd>' +
      '</dl>';
    document.body.appendChild(card);
    var r = el.getBoundingClientRect();
    var top = window.scrollY + r.bottom + 8;
    var left = window.scrollX + Math.min(r.left, window.innerWidth - 300);
    card.style.top = top + 'px';
    card.style.left = Math.max(12, left) + 'px';
    el.setAttribute('aria-expanded', 'true');
    card.querySelector('.sym-close').addEventListener('click', function () { closeCard(true); });
    try { card.querySelector('.sym-close').focus({ preventScroll: true }); } catch (e) {}
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-sym]');
    if (t) {
      var entry = findEntry(t.getAttribute('data-sym'), parseInt(t.getAttribute('data-vol') || '0', 10));
      if (entry) { e.preventDefault(); openCard(t, entry); }
      return;
    }
    if (card && !e.target.closest('.sym-card')) closeCard(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && card) { e.preventDefault(); closeCard(true); }
  });

  window.SymbolData = {
    all: DATA,
    hash: window.SYMBOLS_HASH || '',
    table: buildTable,
    ready: dataReady,
    /* 重试成功后替换数据源；页面随后自行重渲染 */
    setData: function (list) {
      DATA = Array.isArray(list) ? list : [];
      window.SymbolData.all = DATA;
      window.SymbolData.hash = window.SYMBOLS_HASH || '';
      return dataReady();
    },
    renderAll: function (container, query) {
      closeCard(false);
      container.innerHTML = '';
      var vols = [1, 2, 3, 4, 5, 6, 7, 8];
      var shown = 0;
      vols.forEach(function (v) {
        var t = buildTable(v, query);
        if (!t) return;
        var h = document.createElement('h2');
        h.className = 'sym-vol-title';
        h.textContent = VOL_NAME[v];
        container.appendChild(h);
        container.appendChild(t);
        shown += 1;
      });
      /* 一条都没命中时只给一个空态，不再给每个卷挂空表 */
      if (!shown) container.appendChild(emptyTable());
    },
    open: function (key, el) {
      var entry = findEntry(key);
      if (entry && el) openCard(el, entry);
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', injectVolumeTable);
  else injectVolumeTable();
})();
