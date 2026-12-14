/* 第四版共享层 · 公式卡
   数据：window.V4_FORMULAS（按 .v4-eq[id] 索引）
   交互：点击 / Enter / Space 打开；Esc、遮罩、关闭钮关闭；焦点回到触发公式。
   展示：桌面右侧 468px 浮层，手机底部 sheet（由 V4UI 统一定位）。 */
(function (w, d) {
  'use strict';
  var CARDS = w.V4_FORMULAS || {};
  var UI = w.V4UI;

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function display(t) { return t ? '<div class="v4-f-tex">\\[' + esc(t) + '\\]</div>' : ''; }
  function inline(t) { return t ? '<span class="v4-f-tex">\\(' + esc(t) + '\\)</span>' : ''; }
  function sec(no, title, inner) {
    return '<section class="v4-f-sec"><h3 class="v4-f-h">' +
      '<span class="v4-f-n">' + no + '</span>' + title + '</h3>' + inner + '</section>';
  }
  function list(items) {
    return '<ul class="v4-f-ul">' + (items || []).map(function (t) {
      return '<li>' + esc(t) + '</li>';
    }).join('') + '</ul>';
  }

  function cardHTML(card, id) {
    if (!card) {
      return '<div class="v4-f-eq"><span class="v4-f-no">' + esc(id) + '</span>' +
        '<p class="v4-f-p">本页只带 3 张示例公式卡；此公式暂未接入数据，公式本体与编号保留。</p></div>' +
        '<div class="v4-f-empty">共享层已就位：接入 <code>window.V4_FORMULAS[eq_id]</code> 后即出现推导、算例与来源。</div>';
    }
    var h = '<div class="v4-f-eq"><span class="v4-f-no">' + esc(id) + '</span>' + display(card.tex) + '</div>';

    var s1 = '';
    if (card.question) s1 += '<p class="v4-f-p">' + esc(card.question) + '</p>';
    if (card.given || card.asking) {
      s1 += '<dl class="v4-f-dl">';
      if (card.given) s1 += '<dt>已知</dt><dd>' + list(card.given) + '</dd>';
      if (card.asking) s1 += '<dt>待求</dt><dd>' + list(card.asking) + '</dd>';
      s1 += '</dl>';
    }
    if (s1) h += sec('01', '问题', s1);

    if (card.symbols && card.symbols.length) {
      h += sec('02', '符号', card.symbols.map(function (s) {
        return '<div class="v4-f-sym"><div><div class="v4-f-sym-s">' + inline(s.sym) + '</div>' +
          (s.read ? '<span class="v4-f-sym-r">' + esc(s.read) + '</span>' : '') + '</div>' +
          '<div class="v4-f-sym-mean">' + esc(s.meaning) +
          (s.unit ? '<span class="v4-f-sym-u">单位：' + esc(s.unit) + '</span>' : '') + '</div></div>';
      }).join(''));
    }

    if (card.steps && card.steps.length) {
      var s3 = card.steps.map(function (st) {
        return '<div class="v4-f-step"><div class="v4-f-step-head">' +
          '<span class="v4-f-step-no">' + esc(st.no || '') + '</span>' +
          (st.basis ? '<span class="v4-f-basis">' + esc(st.basis) + '</span>' : '') + '</div>' +
          display(st.tex) + (st.note ? '<p class="v4-f-note">' + esc(st.note) + '</p>' : '') + '</div>';
      }).join('');
      if (card.result) {
        s3 += '<div class="v4-f-result"><p class="v4-f-result-label">结论</p>' + display(card.result) + '</div>';
      }
      h += sec('03', '推导', s3);
    }

    var ex = card.example;
    if (ex) {
      var s4 = '';
      if (ex.scenario) s4 += '<p class="v4-f-p">' + esc(ex.scenario) + '</p>';
      var keys = ex.inputs ? Object.keys(ex.inputs) : [];
      if (keys.length) {
        s4 += '<div class="v4-f-inputs">' + keys.map(function (k) {
          return '<span class="v4-f-input">' + esc(k) + ' = ' + esc(ex.inputs[k]) + '</span>';
        }).join('') + '</div>';
      }
      if (ex.calc && ex.calc.length) {
        s4 += '<table class="v4-f-calc"><thead><tr><th>步</th><th>结果</th><th>说明</th></tr></thead><tbody>' +
          ex.calc.map(function (c) {
            return '<tr><td>' + esc(c.no || '') + '</td><td>' + esc(c.display != null ? c.display : c.value) +
              (c.unit && c.unit !== '1' ? ' ' + esc(c.unit) : '') + '</td><td>' + esc(c.note || c.expr || '') + '</td></tr>';
          }).join('') + '</tbody></table>';
      }
      if (ex.expected != null) {
        s4 += '<p class="v4-f-answer">结果：' + esc(ex.expected) + (ex.unit ? ' ' + esc(ex.unit) : '') + '</p>';
      }
      if (ex.reading) s4 += '<p class="v4-f-p">' + esc(ex.reading) + '</p>';
      h += sec('04', '算例', s4);
    }

    if (card.pitfalls && card.pitfalls.length) {
      h += sec('05', '易错', card.pitfalls.map(function (p) {
        return '<div class="v4-f-wrong"><b>' + esc(p.wrong || '') + '</b><span>' + esc(p.why || '') + '</span></div>';
      }).join(''));
    }

    var src = card.source || {};
    var label = { contest: '真题', mock: '模拟题', real: '真实数据', self: '自编' }[src.type] || '自编';
    var text = label + (src.ref && src.ref !== label ? ' · ' + src.ref : '') + (src.note ? '。' + src.note : '');
    h += sec('06', '来源', '<p class="v4-f-src">' + esc(text) + '</p>');
    return h;
  }

  function openEq(eq, trigger) {
    if (!eq || !UI) return;
    var card = CARDS[eq.id];
    eq.setAttribute('aria-expanded', 'true');
    UI.open({
      kind: 'formula',
      kicker: 'FORMULA · 推导卡',
      title: card ? card.title : '公式卡待补',
      html: cardHTML(card, eq.id),
      trigger: trigger || eq
    });
  }

  function bind() {
    Array.prototype.forEach.call(d.querySelectorAll('.v4-eq[id]'), function (eq) {
      var card = CARDS[eq.id];
      eq.classList.add('v4-eq-hit');
      eq.tabIndex = 0;
      eq.setAttribute('role', 'button');
      eq.setAttribute('aria-haspopup', 'dialog');
      eq.setAttribute('aria-controls', 'v4Panel');
      eq.setAttribute('aria-expanded', 'false');
      eq.dataset.v4Card = card ? 'ready' : 'missing';
      eq.setAttribute('aria-label', (card ? '打开公式卡：' + card.title : '打开公式卡（待补）：' + eq.id));
      eq.title = card ? '点击查看推导与算例' : '公式卡待补';
      if (!eq.querySelector('.v4-fc-hint')) {
        var hint = d.createElement('span');
        hint.className = 'v4-fc-hint';
        hint.setAttribute('aria-hidden', 'true');
        hint.textContent = card ? '推导 ↗' : '待补';
        eq.appendChild(hint);
      }
      eq.addEventListener('click', function (e) {
        if (e.target.closest('a')) return;
        try { eq.focus({ preventScroll: true }); } catch (err) {}
        openEq(eq, eq);
      });
      eq.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
          e.preventDefault();
          openEq(eq, eq);
        }
      });
    });

    d.addEventListener('click', function (e) {
      var b = e.target.closest('[data-v4-eq-open]');
      if (!b) return;
      e.preventDefault();
      var eq = d.getElementById(b.getAttribute('data-v4-eq-open'));
      if (eq) openEq(eq, b);
    });

    d.addEventListener('click', function (e) {
      var b = e.target.closest('[data-v4-formula-open]');
      if (!b) return;
      e.preventDefault();
      var eq = d.querySelector('.v4-eq[id]');
      if (!eq) return;
      if (!UI.isMobile()) eq.scrollIntoView({ block: 'center', behavior: UI.reduced() ? 'auto' : 'smooth' });
      openEq(eq, b);
    });

    d.addEventListener('v4:close', function () {
      Array.prototype.forEach.call(d.querySelectorAll('.v4-eq[aria-expanded="true"]'), function (eq) {
        eq.setAttribute('aria-expanded', 'false');
      });
    });
  }

  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', bind);
  else bind();

  w.V4Formula = { open: openEq, data: CARDS };
})(window, document);
