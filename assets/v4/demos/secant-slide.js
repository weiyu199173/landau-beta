/* L1-03 · 图 1-06：h 缩一寸，割线就贴一寸（曲线仍是页面的 y=1/x，定点 a=2）
   state = {t, h, ksec, ktan}；h 由滑杆给出，t 只推着第二点附近的探针走。
   差商 ksec = (f(2+h)−f(2))/h = −1/(4+2h)，切线斜率 ktan = f′(2) = −1/4。 */
LD_LAB.register('secant-slide', function (ctx) {
  'use strict';
  var n = ctx.num, svg = ctx.svg;
  var stat = ctx.q('g.scene') || ctx.q('g.plot');
  if (stat) stat.setAttribute('display', 'none');
  var layer = ctx.el('g', {}, svg);
  var L0 = 70, R = 690, T = 30, B = 300;
  var x0 = 0.6, x1 = 4.2, y0 = 0, y1 = 1.5;
  var A = 2, KT = -0.25, SPAN = 2.4;
  var state = { t: 0, h: 1, ksec: -1 / 6, ktan: KT };
  var inH, oH, bar, onH;

  function X(v) { return L0 + (v - x0) / (x1 - x0) * (R - L0); }
  function Y(v) { return B - (v - y0) / (y1 - y0) * (B - T); }
  function f(x) { return 1 / x; }
  function tx(px, py, s, c, an) {
    ctx.el('text', {
      x: px, y: py, text: s, fill: c || 'var(--v4-text-2)', 'font-size': 11,
      'font-family': 'var(--v4-font-sans)', 'text-anchor': an || 'start'
    }, layer);
  }
  function ln(a, b, c, d, col, w, da, op) {
    var o = { x1: a, y1: b, x2: c, y2: d, stroke: col, 'stroke-width': w || 1 };
    if (da) o['stroke-dasharray'] = da;
    if (op) o['stroke-opacity'] = op;
    ctx.el('line', o, layer);
  }

  function draw() {
    var h = state.h, i, j, k, xb, yb, p, xm, d;
    k = (f(A + h) - f(A)) / h;
    state.ksec = k;
    state.ktan = KT;
    ctx.clear(layer);

    for (i = 1; i <= 4; i++) {
      ln(X(i), T, X(i), B, 'var(--v4-text-3)', 1, null, '.18');
      tx(X(i), B + 16, String(i), 'var(--v4-text-3)', 'middle');
    }
    for (j = 0; j <= 1.4; j += 0.35) {
      ln(L0, Y(j), R, Y(j), 'var(--v4-text-3)', 1, null, '.14');
      tx(L0 - 8, Y(j) + 4, n(j, 2), 'var(--v4-text-3)', 'end');
    }
    ln(L0, B, R, B, 'var(--v4-text-3)', 1);
    ln(L0, T, L0, B, 'var(--v4-text-3)', 1);
    tx(R, B + 30, 'x', 'var(--v4-text-3)', 'end');
    tx(L0 - 8, T - 6, 'y', 'var(--v4-text-3)');

    /* 曲线 y = 1/x */
    d = '';
    for (i = 0; i <= 200; i++) {
      var px = x0 + (x1 - x0) * i / 200;
      d += (i ? 'L ' : 'M ') + X(px).toFixed(1) + ' ' + Y(f(px)).toFixed(1);
    }
    ctx.el('path', { d: d, fill: 'none', stroke: 'var(--v4-accent)', 'stroke-width': 2.2 }, layer);
    tx(X(3.15), Y(0.62), 'y = 1/x', 'var(--v4-accent)');

    /* 参考层：图注点名的三条割线（h=1、0.1、0.01，另一端在 x=3、2.1、2.01） */
    var REF = [1, 0.1, 0.01], ri, rk, rx;
    for (ri = 0; ri < 3; ri++) {
      rk = (f(A + REF[ri]) - f(A)) / REF[ri];
      rx = A + REF[ri];
      ln(X(1.0), Y(0.5 + rk * (1.0 - A)), X(3.9), Y(0.5 + rk * (3.9 - A)),
        'var(--v4-seal)', 1, ri === 2 ? '2 3' : (ri ? '6 4' : '4 4'), '.55');
      ctx.el('circle', {
        cx: X(rx), cy: Y(f(rx)), r: 3.2, fill: 'var(--v4-seal)', 'fill-opacity': '.55'
      }, layer);
    }

    /* 切线 y = 1 − x/4 */
    ln(X(0.9), Y(1 - 0.9 / 4), X(3.9), Y(1 - 3.9 / 4), 'var(--v4-gold)', 1.4, '6 4');
    tx(X(3.62), Y(1 - 3.62 / 4) + 17, '切线 f′(2) = −0.25', 'var(--v4-gold)', 'end');

    /* 参考层图例：三条割线的斜率与另一端，数字由公式现算 */
    var lx = 402, ly = 46, rows = [
      { c: 'var(--v4-gold)', s: '切线 y = 1−x/4：k = ' + n(KT, 4), d: '6 4' },
      { c: 'var(--v4-seal)', s: 'h = 1（x = 3）：k = ' + n((f(3) - 0.5) / 1, 4), d: '4 4' },
      { c: 'var(--v4-seal)', s: 'h = 0.1（x = 2.1）：k = ' + n((f(2.1) - 0.5) / 0.1, 4), d: '6 4' },
      { c: 'var(--v4-seal)', s: 'h = 0.01（x = 2.01）：k = ' + n((f(2.01) - 0.5) / 0.01, 4), d: '2 3' }
    ];
    for (ri = 0; ri < 4; ri++) {
      ln(lx, ly + ri * 18 - 4, lx + 20, ly + ri * 18 - 4, rows[ri].c, 1.4, rows[ri].d, '.8');
      tx(lx + 26, ly + ri * 18, rows[ri].s, 'var(--v4-text-2)');
    }

    /* 割线：过 (2, 0.5) 与 (2+h, f(2+h)) */
    xb = A + h;
    yb = f(xb);
    ln(X(1.0), Y(0.5 + k * (1.0 - A)), X(3.9), Y(0.5 + k * (3.9 - A)), 'var(--v4-seal)', 2);
    ctx.el('circle', { cx: X(A), cy: Y(0.5), r: 5, fill: 'var(--v4-accent)' }, layer);
    ctx.el('circle', { cx: X(xb), cy: Y(yb), r: 4.6, fill: 'var(--v4-seal)' }, layer);
    tx(X(A) - 8, Y(0.5) + 18, '(2, 0.5)', 'var(--v4-text-2)', 'end');
    tx(X(xb) + 7, Y(yb) - 6, '(' + n(xb, 2) + ', ' + n(yb, 3) + ')', 'var(--v4-seal)');
    tx(X(2.45), Y(0.5 + k * 0.45) - 12, '割线 k = ' + n(k, 4), 'var(--v4-seal)');

    /* 探针：第二点附近沿着曲线走一遍 */
    p = (state.t % SPAN) / SPAN;
    xm = A + h * p;
    ln(X(xm), B, X(xm), Y(f(xm)), 'var(--v4-seal)', 1, '3 3', '.6');
    tx(X(xm), B - 6, 'x = ' + n(xm, 3), 'var(--v4-seal)', 'middle');

    ctx.read('割线斜率 k = (f(2+h)−f(2))/h = <b>' + n(k, 4) + '</b> · 切线斜率 f′(2) = <b>' +
      n(KT, 2) + '</b> · 差值 <b>' + n(k - KT, 4) + '</b>（h 再小也不为 0）');
    ctx.say('h = ' + n(h, 2) + ' · 割线 k = ' + n(k, 4) + ' · 切线 −0.25');
    if (oH) oH.textContent = n(h, 2);
  }

  bar = document.createElement('div');
  bar.className = 'lab-controls';
  bar.innerHTML =
    '<div class="ctrl"><label for="s-hs">第二点的间距 <i>h</i> <output id="o-hs">1</output></label>' +
    '<input id="s-hs" type="range" min="0.05" max="2" step="0.05" value="1"></div>' +
    '<div class="readout" data-readout></div>';
  var foot = ctx.q('.v4-lab-foot') || ctx.q('.lab-foot');
  if (foot && foot.parentNode === ctx.root) ctx.root.insertBefore(bar, foot);
  else ctx.root.appendChild(bar);
  inH = ctx.q('#s-hs');
  oH = ctx.q('#o-hs');

  onH = function () { state.h = parseFloat(inH.value); draw(); };
  if (inH) { inH.addEventListener('input', onH); state.h = parseFloat(inH.value); }
  draw();

  return {
    state: state,
    start: function () { draw(); },
    pause: function () { draw(); },
    step: function (dt) { state.t = state.t + dt; draw(); },
    reset: function () {
      state.t = 0; state.h = 1;
      if (inH) inH.value = '1';
      draw();
    },
    destroy: function () {
      if (inH && onH) inH.removeEventListener('input', onH);
      ctx.clear(layer);
      if (stat) stat.removeAttribute('display');
      if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
    }
  };
});
