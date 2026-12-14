/* L1-06 · 图 1-13：弦的斜率，总有一点接得住（函数仍是页面的 f=x³−3x）
   state = {t, a, b, c, slope}；a、b 由两条滑杆给出（保证 b−a ≥ 0.4），t 让一条切线沿曲线游走。
   弦斜率 m = (f(b)−f(a))/(b−a)；平行切点 c 由 f′(c)=3c²−3=m 解出，取落在 (a,b) 里的那个。 */
LD_LAB.register('mvt-chord', function (ctx) {
  'use strict';
  var n = ctx.num, svg = ctx.svg;
  var stat = ctx.q('g.scene') || ctx.q('g.plot');
  if (stat) stat.setAttribute('display', 'none');
  var layer = ctx.el('g', {}, svg);
  var L0 = 64, R = 680, T = 30, B = 286;
  var x0 = -2.2, x1 = 2.2, y0 = -3.6, y1 = 3.6;
  var DEF_A = -1.6, DEF_B = 1.6, MIN = 0.4;
  var state = { t: 0, a: DEF_A, b: DEF_B, c: 0.92, slope: 0 };
  var inA, inB, oA, oB, bar, onA, onB;

  function X(v) { return L0 + (v - x0) / (x1 - x0) * (R - L0); }
  function Y(v) { return B - (v - y0) / (y1 - y0) * (B - T); }
  function f(x) { return x * x * x - 3 * x; }
  function df(x) { return 3 * x * x - 3; }
  function tx(px, py, s, c, an) {
    ctx.el('text', {
      x: px, y: py, text: s, fill: c || 'var(--v4-text-2)', 'font-size': 11,
      'font-family': 'var(--v4-font-sans)', 'text-anchor': an || 'start'
    }, layer);
  }
  function ln(a, b, c, e, col, w, da, op) {
    var o = { x1: a, y1: b, x2: c, y2: e, stroke: col, 'stroke-width': w || 1 };
    if (da) o['stroke-dasharray'] = da;
    if (op) o['stroke-opacity'] = op;
    ctx.el('line', o, layer);
  }

  function draw() {
    var a = state.a, b = state.b, m, c, cc, i, j, d2, px, py, open, xt, p, kt;
    m = (f(b) - f(a)) / (b - a);
    state.slope = m;
    /* f′(c)=3c²−3=m → c=±√((m+3)/3)，取落在开区间里的那个 */
    c = Math.sqrt(Math.max(0, (m + 3) / 3));
    cc = (c > a && c < b) ? c : -c;
    if (!(cc > a && cc < b)) cc = (a + b) / 2;
    state.c = cc;
    ctx.clear(layer);

    for (i = -2; i <= 2; i++) {
      if (i === 0) continue;
      ln(X(i), T, X(i), B, 'var(--v4-text-3)', 1, null, '.18');
      tx(X(i), B + 17, String(i < 0 ? '−' + (-i) : i), 'var(--v4-text-3)', 'middle');
    }
    for (i = -3; i <= 3; i++) {
      if (i === 0) continue;
      ln(L0, Y(i), R, Y(i), 'var(--v4-text-3)', 1, null, '.14');
      tx(L0 - 8, Y(i) + 4, String(i < 0 ? '−' + (-i) : i), 'var(--v4-text-3)', 'end');
    }
    ln(L0, Y(0), R, Y(0), 'var(--v4-text-3)', 1);
    ln(X(0), T, X(0), B, 'var(--v4-text-3)', 1);
    tx(R, Y(0) + 18, 'x', 'var(--v4-text-3)', 'end');
    tx(X(0) + 7, T + 6, 'y', 'var(--v4-text-3)');

    /* 曲线 f = x³ − 3x */
    d2 = '';
    open = false;
    for (j = 0; j <= 240; j++) {
      px = x0 + (x1 - x0) * j / 240;
      py = Y(f(px));
      if (py >= T - 2 && py <= B + 2) {
        d2 += (open ? 'L ' : 'M ') + X(px).toFixed(1) + ' ' + py.toFixed(1);
        open = true;
      } else { open = false; }
    }
    ctx.el('path', { d: d2, fill: 'none', stroke: 'var(--v4-accent)', 'stroke-width': 2.2 }, layer);
    tx(X(-2.12), Y(3.2), 'f = x³ − 3x', 'var(--v4-accent)');

    /* 弦 */
    ln(X(a), Y(f(a)), X(b), Y(f(b)), 'var(--v4-seal)', 2.2);
    ctx.el('circle', { cx: X(a), cy: Y(f(a)), r: 4.4, fill: 'var(--v4-seal)' }, layer);
    ctx.el('circle', { cx: X(b), cy: Y(f(b)), r: 4.4, fill: 'var(--v4-seal)' }, layer);
    tx(X(a), Y(f(a)) + 18, 'a = ' + n(a, 1), 'var(--v4-seal)', 'middle');
    tx(X(b), Y(f(b)) - 10, 'b = ' + n(b, 1), 'var(--v4-seal)', 'middle');
    tx((X(a) + X(b)) / 2, (Y(f(a)) + Y(f(b))) / 2 - 14, '弦 k = ' + n(m, 3), 'var(--v4-seal)', 'middle');

    /* 与弦平行的切线：切点 c */
    p = 1.0;
    ln(X(cc - p), Y(f(cc) - m * p), X(cc + p), Y(f(cc) + m * p), 'var(--v4-gold)', 1.8, '6 4');
    ctx.el('circle', { cx: X(cc), cy: Y(f(cc)), r: 5, fill: 'var(--v4-gold)' }, layer);
    tx(X(cc) + 8, Y(f(cc)) - 8, 'c = ' + n(cc, 2), 'var(--v4-gold)');

    /* 游走切线：随 t 在 (a,b) 里扫，说明“至少有一点”不是“中点” */
    xt = a + (b - a) * (0.5 + 0.42 * Math.sin(state.t * 0.9));
    kt = df(xt);
    ln(X(xt - 0.35), Y(f(xt) - kt * 0.35), X(xt + 0.35), Y(f(xt) + kt * 0.35),
      'var(--v4-text-3)', 1.2, '2 3', '.8');

    ctx.read('c=<b>' + n(cc, 2) + '</b> 弦斜率=<b>' + n(m, 3) + '</b> f′(c)=<b>' +
      n(3 * cc * cc - 3, 3) + '</b>（差 ' + n(3 * cc * cc - 3 - m, 6) + '）');
    ctx.say('a = ' + n(a, 1) + ' · b = ' + n(b, 1) + ' · 弦 k = ' + n(m, 3) + ' · c = ' + n(cc, 2));
    if (oA) oA.textContent = n(a, 1);
    if (oB) oB.textContent = n(b, 1);
  }

  bar = document.createElement('div');
  bar.className = 'lab-controls';
  bar.innerHTML =
    '<div class="ctrl"><label for="s-ma">左端 <i>a</i> <output id="o-ma">−1.6</output></label>' +
    '<input id="s-ma" type="range" min="-2" max="1.6" step="0.1" value="-1.6"></div>' +
    '<div class="ctrl"><label for="s-mb">右端 <i>b</i> <output id="o-mb">1.6</output></label>' +
    '<input id="s-mb" type="range" min="-1.6" max="2" step="0.1" value="1.6"></div>' +
    '<div class="readout" data-readout></div>';
  var foot = ctx.q('.v4-lab-foot') || ctx.q('.lab-foot');
  if (foot && foot.parentNode === ctx.root) ctx.root.insertBefore(bar, foot);
  else ctx.root.appendChild(bar);
  inA = ctx.q('#s-ma');
  inB = ctx.q('#s-mb');
  oA = ctx.q('#o-ma');
  oB = ctx.q('#o-mb');

  onA = function () {
    state.a = parseFloat(inA.value);
    if (state.b - state.a < MIN) {
      state.b = Math.min(2, state.a + MIN);
      if (inB) inB.value = String(state.b);
    }
    draw();
  };
  onB = function () {
    state.b = parseFloat(inB.value);
    if (state.b - state.a < MIN) {
      state.a = Math.max(-2, state.b - MIN);
      if (inA) inA.value = String(state.a);
    }
    draw();
  };
  if (inA) { inA.addEventListener('input', onA); state.a = parseFloat(inA.value); }
  if (inB) { inB.addEventListener('input', onB); state.b = parseFloat(inB.value); }
  draw();

  return {
    state: state,
    start: function () { draw(); },
    pause: function () { draw(); },
    step: function (dt) { state.t = state.t + dt; draw(); },
    reset: function () {
      state.t = 0; state.a = DEF_A; state.b = DEF_B;
      if (inA) inA.value = String(DEF_A);
      if (inB) inB.value = String(DEF_B);
      draw();
    },
    destroy: function () {
      if (inA && onA) inA.removeEventListener('input', onA);
      if (inB && onB) inB.removeEventListener('input', onB);
      ctx.clear(layer);
      if (stat) stat.removeAttribute('display');
      if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
    }
  };
});
