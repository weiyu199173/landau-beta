/* L1-02 · 图 1-03：ε 是输出容差，δ 是输入窗口（曲线仍是页面的 y=3x−1，a=2，L=5）
   state = {t, eps, delta, ok}；ε、δ 由两条滑杆给出，t 只推着窗口里的探针走，不改滑杆。
   判据：窗口内 |f(x)−5| 的最大值出现在两端，等于 3δ；所以“整段全落进带内”等价于 δ ≤ ε/3。 */
LD_LAB.register('eps-delta', function (ctx) {
  'use strict';
  var n = ctx.num, svg = ctx.svg;
  var stat = ctx.q('g.scene') || ctx.q('g.plot');
  if (stat) stat.setAttribute('display', 'none');   /* 静态版让位给交互版 */
  var layer = ctx.el('g', {}, svg);
  var L0 = 64, R = 690, T = 26, B = 288;
  var x0 = 0, x1 = 3.2, y0 = -2, y1 = 12;
  var A = 2, L = 5, K = 3, SPAN = 2.5;
  var state = { t: 0, eps: 1, delta: 0.33, ok: true };
  var inE, inD, oE, oD, bar, onE, onD;

  function X(v) { return L0 + (v - x0) / (x1 - x0) * (R - L0); }
  function Y(v) { return B - (v - y0) / (y1 - y0) * (B - T); }
  function f(x) { return K * x - 1; }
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
    var d = state.delta, e = state.eps, i, p, xp, yp, ok;
    state.ok = K * d <= e + 1e-9;
    ok = state.ok;
    ctx.clear(layer);

    /* 网格与坐标轴：沿用页面静态图的刻度 */
    for (i = 1; i <= 3; i++) {
      ln(X(i), T, X(i), B, 'var(--v4-text-3)', 1, null, '.18');
      tx(X(i), B + 16, String(i), 'var(--v4-text-3)', 'middle');
    }
    for (i = 2; i <= 12; i += 2) {
      ln(L0, Y(i), R, Y(i), 'var(--v4-text-3)', 1, null, '.14');
      tx(L0 - 8, Y(i) + 4, String(i), 'var(--v4-text-3)', 'end');
    }
    ln(L0, Y(0), R, Y(0), 'var(--v4-text-3)', 1);
    ln(L0, T, L0, B, 'var(--v4-text-3)', 1);
    tx(L0 - 8, T - 8, 'y', 'var(--v4-text-3)');
    tx(R, Y(0) + 16, 'x', 'var(--v4-text-3)', 'end');

    /* 纵向容差带 |y−5|<ε 与横向窗口 0<|x−2|<δ */
    ctx.el('rect', {
      x: L0, y: Y(L + e), width: R - L0, height: Y(L - e) - Y(L + e),
      fill: 'var(--v4-accent-soft)'
    }, layer);

    /* 参考层：图注那一档 δ=ε/3 的临界窗口（静置不动，滑杆在它上面演化） */
    var cd = e / K;
    ctx.el('rect', {
      x: X(A - cd), y: T, width: X(A + cd) - X(A - cd), height: B - T,
      fill: 'var(--v4-gold)', 'fill-opacity': '.1'
    }, layer);
    ln(X(A - cd), T, X(A - cd), B, 'var(--v4-gold)', 1, '2 4', '.75');
    ln(X(A + cd), T, X(A + cd), B, 'var(--v4-gold)', 1, '2 4', '.75');
    tx(X(A + cd) + 4, B - 7, '临界 δ=ε/3', 'var(--v4-gold)');

    /* 可调层：滑杆给的 2±δ 窗口 */
    ctx.el('rect', {
      x: X(A - d), y: T, width: X(A + d) - X(A - d), height: B - T,
      fill: 'var(--v4-accent-soft)', 'fill-opacity': '.75'
    }, layer);
    ln(X(A - d), T, X(A - d), B, 'var(--v4-gold)', 1.2, '4 3');
    ln(X(A + d), T, X(A + d), B, 'var(--v4-gold)', 1.2, '4 3');
    ln(L0, Y(L + e), R, Y(L + e), 'var(--v4-gold)', 1.2, '6 4');
    ln(L0, Y(L - e), R, Y(L - e), 'var(--v4-gold)', 1.2, '6 4');
    tx(X(A - d) - 7, T + 13, '2−δ', 'var(--v4-gold)', 'end');
    tx(X(A + d) + 7, T + 13, '2+δ', 'var(--v4-gold)', 'start');
    tx(R - 8, Y(L + e) - 5, '5+ε', 'var(--v4-gold)', 'end');
    tx(R - 8, Y(L - e) + 14, '5−ε', 'var(--v4-gold)', 'end');

    /* 直线 y = 3x−1：先画暗底，再把窗口里那一段单独上色 */
    ln(X(x0), Y(f(x0)), X(x1), Y(f(x1)), 'var(--v4-text-3)', 1.6);
    ln(X(A - d), Y(f(A - d)), X(A + d), Y(f(A + d)),
      ok ? 'var(--v4-accent)' : 'var(--v4-seal)', 3.2);
    ctx.el('circle', { cx: X(A), cy: Y(L), r: 5, fill: 'none', stroke: 'var(--v4-accent)', 'stroke-width': 2 }, layer);
    tx(X(A) + 17, Y(L) - 19, '(2, 5)');

    /* 窗口两端各点一次：越不越界，看这两个数（标签挂在带子上沿，避开探针） */
    var yl = f(A - d), yr = f(A + d);
    ctx.el('circle', { cx: X(A - d), cy: Y(yl), r: 4, fill: ok ? 'var(--v4-accent)' : 'var(--v4-seal)' }, layer);
    ctx.el('circle', { cx: X(A + d), cy: Y(yr), r: 4, fill: ok ? 'var(--v4-accent)' : 'var(--v4-seal)' }, layer);
    tx(X(A - d) - 6, T + 27, n(Math.abs(yl - L), 2), ok ? 'var(--v4-text-2)' : 'var(--v4-seal)', 'end');
    tx(X(A + d) + 6, T + 27, n(Math.abs(yr - L), 2), ok ? 'var(--v4-text-2)' : 'var(--v4-seal)', 'start');

    /* 探针：只沿窗口走，量出这一刻的输出误差 */
    p = (state.t % SPAN) / SPAN;
    xp = A - d + 2 * d * p;
    yp = f(xp);
    ln(X(xp), Y(yp), X(xp), Y(L), 'var(--v4-seal)', 1, '3 3', '.7');
    ctx.el('circle', { cx: X(xp), cy: Y(yp), r: 4.5, fill: 'var(--v4-seal)' }, layer);
    tx(X(xp), Y(yp) + (yp > L ? -10 : 17), 'x=' + n(xp, 3), 'var(--v4-seal)', 'middle');

    /* 图注口径的参照说明：斜率 3 定出 δ=ε/3，斜率换成 6 就只剩一半 */
    tx(L0 + 8, T + 18, '图注基准：斜率 3 ⇒ δ = ε/3 = ' + n(cd, 3), 'var(--v4-text-3)');
    tx(L0 + 8, T + 34, '（换成斜率 6，窗口减半：δ = ε/6 = ' + n(e / 6, 3) + '）', 'var(--v4-text-3)');

    ctx.read('ε=<b>' + n(e, 2) + '</b> δ=<b>' + n(d, 2) + '</b> 带内是否全部满足：<b>' +
      (ok ? '是' : '否') + '</b> · δ 的上界从斜率来：窗口两端差 3δ，要 3δ ≤ ε，即 δ ≤ ε/3 = ' + n(e / K, 3));
    ctx.say('ε = ' + n(e, 2) + ' · δ = ' + n(d, 2) + ' · ' + (ok ? '整段在带内' : '窗口两端已在带外'));
    if (oE) oE.textContent = n(e, 2);
    if (oD) oD.textContent = n(d, 2);
  }

  bar = document.createElement('div');
  bar.className = 'lab-controls';
  bar.innerHTML =
    '<div class="ctrl"><label for="s-eps">输出容差 <i>ε</i> <output id="o-eps">1</output></label>' +
    '<input id="s-eps" type="range" min="0.2" max="2" step="0.1" value="1"></div>' +
    '<div class="ctrl"><label for="s-dl">输入窗口 <i>δ</i> <output id="o-dl">0.33</output></label>' +
    '<input id="s-dl" type="range" min="0.02" max="1" step="0.01" value="0.33"></div>' +
    '<div class="readout" data-readout></div>';
  var foot = ctx.q('.v4-lab-foot') || ctx.q('.lab-foot');
  if (foot && foot.parentNode === ctx.root) ctx.root.insertBefore(bar, foot);
  else ctx.root.appendChild(bar);
  inE = ctx.q('#s-eps');
  inD = ctx.q('#s-dl');
  oE = ctx.q('#o-eps');
  oD = ctx.q('#o-dl');

  onE = function () { state.eps = parseFloat(inE.value); draw(); };
  onD = function () { state.delta = parseFloat(inD.value); draw(); };
  if (inE) { inE.addEventListener('input', onE); state.eps = parseFloat(inE.value); }
  if (inD) { inD.addEventListener('input', onD); state.delta = parseFloat(inD.value); }
  draw();

  return {
    state: state,
    start: function () { draw(); },
    pause: function () { draw(); },
    step: function (dt) { state.t = state.t + dt; draw(); },
    reset: function () {
      state.t = 0; state.eps = 1; state.delta = 0.33;
      if (inE) inE.value = '1';
      if (inD) inD.value = '0.33';
      draw();
    },
    destroy: function () {
      if (inE && onE) inE.removeEventListener('input', onE);
      if (inD && onD) inD.removeEventListener('input', onD);
      ctx.clear(layer);
      if (stat) stat.removeAttribute('display');
      if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
    }
  };
});
