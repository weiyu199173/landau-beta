/* L1-07 · 图 1-15：项数一多，贴得就远（函数仍是页面的 sin x，在 a=0 处展开）
   state = {t, n, err}；阶数 n 由滑杆给出（1…6），t 让一条探针在窗口里扫误差。
   Pₙ(x) = Σ_{k≤n, k 奇} (−1)^((k−1)/2) xᵏ/k!；读数按页面的口径报 x=1 处的误差 sin1−Pₙ(1)。 */
LD_LAB.register('taylor-order', function (ctx) {
  'use strict';
  var n = ctx.num, svg = ctx.svg;
  var stat = ctx.q('g.scene') || ctx.q('g.plot');
  if (stat) stat.setAttribute('display', 'none');
  var layer = ctx.el('g', {}, svg);
  var L0 = 68, R = 688, T = 26, B = 288;
  var x0 = -7, x1 = 7, y0 = -2.2, y1 = 2.2;
  var SPAN = 6;
  var state = { t: 0, n: 1, err: 0 };
  var inN, oN, bar, onN;

  function X(v) { return L0 + (v - x0) / (x1 - x0) * (R - L0); }
  function Y(v) { return B - (v - y0) / (y1 - y0) * (B - T); }
  /* 麦克劳林部分和：偶次项系数为零，n 与 n−1 常常给出同一条曲线 */
  function P(x, k) {
    var s = 0, t = x, i, f = 1;
    for (i = 1; i <= k; i += 2) {
      if (i > 1) { t = t * x * x; f = f * i * (i - 1); }
      s += (((i - 1) / 2) % 2 ? -1 : 1) * t / f;
    }
    return s;
  }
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
  /* 多项式会飞出窗口：越界的段断开，不画到框外 */
  function plot(fn) {
    var d = '', open = false, i, px, py;
    for (i = 0; i <= 480; i++) {
      px = L0 + (R - L0) * i / 480;
      py = Y(fn(x0 + (px - L0) / (R - L0) * (x1 - x0)));
      if (py >= T && py <= B) {
        d += (open ? 'L ' : 'M ') + px.toFixed(1) + ' ' + py.toFixed(1);
        open = true;
      } else { open = false; }
    }
    return d;
  }
  function sci(v) {
    if (Math.abs(v) < 1e-12) return '0';
    var e = Math.floor(Math.log(Math.abs(v)) / Math.LN10);
    if (e > -3 && e < 4) return n(v, 4);
    return n(v / Math.pow(10, e), 2) + '×10^' + (e < 0 ? '−' : '') + Math.abs(e);
  }

  function draw() {
    var k = state.n, i, err, xp, p, ys, yp, d;
    err = Math.sin(1) - P(1, k);
    state.err = err;
    ctx.clear(layer);

    for (i = -6; i <= 6; i += 2) {
      if (i === 0) continue;
      ln(X(i), T, X(i), B, 'var(--v4-text-3)', 1, null, '.18');
      tx(X(i), B + 17, String(i < 0 ? '−' + (-i) : i), 'var(--v4-text-3)', 'middle');
    }
    for (i = -2; i <= 2; i++) {
      if (i === 0) continue;
      ln(L0, Y(i), R, Y(i), 'var(--v4-text-3)', 1, null, '.14');
      tx(L0 - 8, Y(i) + 4, String(i < 0 ? '−' + (-i) : i), 'var(--v4-text-3)', 'end');
    }
    ln(L0, Y(0), R, Y(0), 'var(--v4-text-3)', 1);
    ln(X(0), T, X(0), B, 'var(--v4-text-3)', 1);
    tx(R, Y(0) + 18, 'x', 'var(--v4-text-3)', 'end');
    tx(X(0) + 7, T + 6, 'y', 'var(--v4-text-3)');

    ctx.el('path', { d: plot(function(v) { return Math.sin(v); }), fill: 'none', stroke: 'var(--v4-accent)', 'stroke-width': 2.2 }, layer);
    ctx.el('path', { d: plot(function(v) { return P(v, k); }), fill: 'none', stroke: 'var(--v4-gold)', 'stroke-width': 1.8, 'stroke-dasharray': '6 4' }, layer);
    tx(X(-5.6), Y(1.02), 'sin x', 'var(--v4-accent)');
    tx(X(3.2), Y(2.05), 'P' + k + '(x)', 'var(--v4-gold)');

    /* x=1 处两条曲线的高：读数就是这两条之差 */
    ln(X(1), Y(Math.sin(1)), X(1), Y(P(1, k)), 'var(--v4-seal)', 2.4);
    ctx.el('circle', { cx: X(1), cy: Y(Math.sin(1)), r: 3.6, fill: 'var(--v4-accent)' }, layer);
    ctx.el('circle', { cx: X(1), cy: Y(P(1, k)), r: 3.6, fill: 'var(--v4-gold)' }, layer);
    tx(X(1) + 9, Y(P(1, k)) - 10, 'x = 1：误差 ' + sci(err), 'var(--v4-seal)');

    /* 探针：沿横轴扫，竖条的长短就是这一点的误差（越界的端头夹回框内） */
    p = (state.t % SPAN) / SPAN;
    xp = x0 + 3.5 + (x1 - x0 - 7) * p;
    ys = Math.sin(xp);
    yp = P(xp, k);
    var ya = Math.min(B, Math.max(T, Y(ys)));
    var yb = Math.min(B, Math.max(T, Y(yp)));
    d = 'M ' + X(xp).toFixed(1) + ' ' + ya.toFixed(1) + ' L ' + X(xp).toFixed(1) + ' ' + yb.toFixed(1);
    ctx.el('path', { d: d, fill: 'none', stroke: 'var(--v4-text-3)', 'stroke-width': 3.4, 'stroke-opacity': '.5' }, layer);
    tx(X(xp), B - 4, 'x = ' + n(xp, 2), 'var(--v4-text-3)', 'middle');

    ctx.read('n=<b>' + k + '</b> 误差=<b>' + sci(err) + '</b>（x=1 处 sin1−P' + k +
      '(1)；再添一项要等阶数跨到 ' + (k + 2) + ' 才生效）');
    ctx.say('n = ' + k + ' · P' + k + '(1) = ' + n(P(1, k), 6) + ' · 误差 ' + sci(err));
    if (oN) oN.textContent = String(k);
  }

  bar = document.createElement('div');
  bar.className = 'lab-controls';
  bar.innerHTML =
    '<div class="ctrl"><label for="s-tn">阶数 <i>n</i> <output id="o-tn">1</output></label>' +
    '<input id="s-tn" type="range" min="1" max="6" step="1" value="1"></div>' +
    '<div class="readout" data-readout></div>';
  var foot = ctx.q('.v4-lab-foot') || ctx.q('.lab-foot');
  if (foot && foot.parentNode === ctx.root) ctx.root.insertBefore(bar, foot);
  else ctx.root.appendChild(bar);
  inN = ctx.q('#s-tn');
  oN = ctx.q('#o-tn');

  onN = function () { state.n = parseInt(inN.value, 10); draw(); };
  if (inN) { inN.addEventListener('input', onN); state.n = parseInt(inN.value, 10); }
  draw();

  return {
    state: state,
    start: function () { draw(); },
    pause: function () { draw(); },
    step: function (dt) { state.t = state.t + dt; draw(); },
    reset: function () {
      state.t = 0; state.n = 1;
      if (inN) inN.value = '1';
      draw();
    },
    destroy: function () {
      if (inN && onN) inN.removeEventListener('input', onN);
      ctx.clear(layer);
      if (stat) stat.removeAttribute('display');
      if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
    }
  };
});
