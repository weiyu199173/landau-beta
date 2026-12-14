/* 第四版 · 诊断题引擎（N1）
   挂载：<div class="ld-quiz" data-quiz="vol01/L0-01"></div>
   数据：data/quiz/volNN.js → LD_QUIZ['L0-01'] = {lesson, items:[{id, stem, options[4], answer, why{0..3}, hints[3], ref}]}
   进度：localStorage['v4.quiz.<lesson>']，刷新后仍在。零外部请求。 */
(function (w, d) {
  'use strict';
  var KEY = 'v4.quiz.';
  var booted = false;

  function q(s, r) { return (r || d).querySelector(s); }
  function qa(s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function store(lesson) {
    try { return JSON.parse(w.localStorage.getItem(KEY + lesson) || '{}') || {}; } catch (e) { return {}; }
  }
  function save(lesson, data) {
    try { w.localStorage.setItem(KEY + lesson, JSON.stringify(data)); } catch (e) {}
  }
  var SELF = (d.currentScript && d.currentScript.src) || '';
  function srcRoot() {
    var url = SELF || (q('script[src$="quiz.js"]') || {}).src || '';
    return url.replace(/assets\/v4\/quiz\.js.*$/, '') || (location.pathname.replace(/[^/]*$/, ''));
  }
  function tex(box) {
    if (!box || !w.renderMathInElement) return;
    try {
      w.renderMathInElement(box, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '\\[', right: '\\]', display: true },
          { left: '\\(', right: '\\)', display: false },
          { left: '$', right: '$', display: false }
        ],
        throwOnError: false,
        ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code']
      });
    } catch (e) {}
  }
  function volOf(mount) {
    var raw = mount.getAttribute('data-quiz') || '';
    var m = /^([a-z0-9]+)\/([LR]\d-\d+)$/i.exec(raw.trim());
    return m ? { vol: m[1], lesson: m[2] } : null;
  }

  function cardHTML(item, n) {
    var opts = item.options.map(function (o, i) {
      return '<button type="button" class="ld-opt" data-i="' + i + '">' +
        '<span class="ld-opt-k">' + 'ABCD'[i] + '</span><span class="ld-opt-t">' + esc(o) + '</span></button>';
    }).join('');
    return '<article class="ld-q" data-id="' + esc(item.id) + '">' +
      '<div class="ld-q-head"><span class="ld-q-no">Q' + n + '</span><span class="ld-q-id">' + esc(item.id) + '</span></div>' +
      '<div class="ld-q-stem">' + item.stem + '</div>' +
      '<div class="ld-opts" role="group" aria-label="选项">' + opts + '</div>' +
      '<div class="ld-why" hidden></div>' +
      '<div class="ld-hints" hidden></div>' +
      '<div class="ld-q-foot">' +
      (item.hints && item.hints.length ? '<button type="button" class="ld-btn ld-hint">看提示 <span class="ld-hint-n">0/' + item.hints.length + '</span></button>' : '') +
      (item.ref ? '<a class="ld-ref" href="' + esc(item.ref) + '">回看本节 →</a>' : '') +
      '</div></article>';
  }

  function render(mount, lesson, items) {
    var data = store(lesson);
    data.choices = data.choices || {};
    data.hints = data.hints || {};
    mount.innerHTML = '<div class="ld-quiz-head"><span class="ld-quiz-k">诊断</span>' +
      '<b>' + items.length + ' 题</b><span class="ld-quiz-note">选完立刻判，可逐级看提示</span></div>' +
      items.map(function (item, i) { return cardHTML(item, i + 1); }).join('');

    qa('.ld-q', mount).forEach(function (card) {
      var id = card.getAttribute('data-id');
      var item = items.filter(function (x) { return x.id === id; })[0];
      if (!item) return;
      var why = q('.ld-why', card);
      var hints = q('.ld-hints', card);
      var hintBtn = q('.ld-hint', card);
      var hintN = q('.ld-hint-n', card);

      function apply(answer) {
        qa('.ld-opt', card).forEach(function (b) {
          var i = Number(b.getAttribute('data-i'));
          b.classList.toggle('is-right', i === item.answer);
          b.classList.toggle('is-wrong', i === answer && i !== item.answer);
          b.setAttribute('aria-pressed', i === answer ? 'true' : 'false');
          b.disabled = true;
        });
        why.hidden = false;
        if (answer === item.answer) {
          why.className = 'ld-why is-ok';
          why.innerHTML = '<b>答对。</b>' + (item.ok || '这一步可以用本节的判据复算。');
        } else {
          why.className = 'ld-why is-no';
          why.innerHTML = '<b>再看一眼。</b>' + esc((item.why && item.why[answer]) || '这个选项对不上本节的判据。') +
            '<span class="ld-why-ok">正确选项：' + 'ABCD'[item.answer] + '. ' + esc(item.options[item.answer]) + '</span>';
        }
        data.choices[id] = answer;
        save(lesson, data);
        tex(card);
      }

      qa('.ld-opt', card).forEach(function (b) {
        b.addEventListener('click', function () { apply(Number(b.getAttribute('data-i'))); });
      });

      function paintHints() {
        var used = Math.min(data.hints[id] || 0, (item.hints || []).length);
        if (!used) { hints.hidden = true; hintN.textContent = '0/' + (item.hints || []).length; return; }
        hints.hidden = false;
        hints.innerHTML = item.hints.slice(0, used).map(function (h, i) {
          return '<p class="ld-hint-line"><i>' + (i + 1) + '</i>' + esc(h) + '</p>';
        }).join('');
        hintN.textContent = used + '/' + item.hints.length;
        tex(hints);
        if (used >= item.hints.length) hintBtn.disabled = true;
      }
      if (hintBtn) {
        hintBtn.addEventListener('click', function () {
          data.hints[id] = Math.min((data.hints[id] || 0) + 1, item.hints.length);
          save(lesson, data);
          paintHints();
        });
      }
      if (data.choices[id] != null) apply(data.choices[id]);
      if (data.hints[id]) paintHints();
    });

    tex(mount);
  }

  function init() {
    if (booted) return;
    booted = true;
    var mounts = qa('[data-quiz]');
    if (!mounts.length) return;
    var groups = {};
    mounts.forEach(function (m) {
      var p = volOf(m);
      if (!p) return;
      (groups[p.vol] = groups[p.vol] || []).push({ mount: m, lesson: p.lesson });
    });
    var vols = Object.keys(groups);
    vols.forEach(function (vol) {
      var s = d.createElement('script');
      s.src = srcRoot() + 'data/quiz/' + vol + '.js';
      s.onload = s.onerror = function () {
        groups[vol].forEach(function (g) {
          var data = (w.LD_QUIZ || {})[g.lesson];
          if (!data) {
            g.mount.innerHTML = '<div class="ld-quiz-head"><span class="ld-quiz-k">诊断</span><b>待接入</b></div>' +
              '<p class="ld-quiz-empty">本节的诊断题尚未写入 <code>data/quiz/' + vol + '.js</code>。</p>';
            return;
          }
          render(g.mount, g.lesson, data.items);
        });
      };
      d.body.appendChild(s);
    });
  }

  d.addEventListener('DOMContentLoaded', init);
  w.LD_QUIZ = w.LD_QUIZ || {};
})(window, document);
