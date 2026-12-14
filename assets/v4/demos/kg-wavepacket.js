/* L7-03 · 高斯鼓包 φ = A·exp(−x²/2w²) 与能量密度 T⁰⁰ = ½(∂φ)² + ½m²φ²（A = 1、m = 1）
   梯度项在中心为零 → T⁰⁰ 中心下凹、两侧各一个峰（w < 1/m 时）。
   state = {t, w}；滑杆调 w（0.3–1.2），默认 0.6。 */
LD_LAB.register('kg-wavepacket', function (ctx) {
  'use strict';
  var svg = ctx.svg;
  var X0 = 70, X1 = 650, Y0 = 240, Y1 = 54, XMAX = 2.6, YM = 2.4;
  var state = { t: 0, w: 0.6 };
  var input = null, out = null, onIn = null;

  function X(x) { return 360 + x / XMAX * 290; }
  function Y(v) { return Y0 - v / YM * (Y0 - Y1); }
  function phi(x, w) { return Math.exp(-x * x / (2 * w * w)); }
  function T(x, w) { return 0.5 * Math.exp(-x * x / (w * w)) * (x * x / (w * w * w * w) + 1); }
  function wipe() {
    var k = svg.childNodes, i;
    for (i = k.length - 1; i >= 0; i--) {
      if (k[i].nodeName !== 'title' && k[i].nodeName !== 'desc') svg.removeChild(k[i]);
    }
  }
  function mix(o, a) { for (var k in a) o[k] = a[k]; return o; }
  var LAY = null;
  function tx(x, y, s, a, p) {
    return ctx.el('text', mix({ x: x, y: y, text: s, 'font-size': 11, fill: 'var(--v4-text-3)' }, a), p || LAY);
  }
  function path(f, w, p, attrs) {
    var d = '', i, x;
    for (i = 0; i <= 100; i++) {
      x = -XMAX + 2 * XMAX * i / 100;
      d += (i ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(f(x, w)).toFixed(1);
    }
    return ctx.el('path', mix({ d: d, fill: 'none', 'stroke-linejoin': 'round' }, attrs), p);
  }

  function draw() {
    wipe();
    var layer = LAY = ctx.el('g', {}, svg), w = state.w, xp = w * Math.sqrt(Math.max(0, 1 - w * w));
    var hi = T(xp, w), cen = T(0, w);
    YM = Math.max(1.15, Math.max(hi, 1) * 1.12);
    /* 轴与刻度 */
    ctx.el('line', { x1: X0, y1: Y(0), x2: X1, y2: Y(0), stroke: 'var(--v4-text-3)', 'stroke-width': 1 }, layer);
    ctx.el('line', { x1: 360, y1: Y(0), x2: 360, y2: Y1 - 6, stroke: 'var(--v4-panel-3)', 'stroke-width': 1 }, layer);
    tx(360, Y(0) + 18, '0', { 'text-anchor': 'middle' });
    tx(X(-2), Y(0) + 18, '−2', { 'text-anchor': 'middle' });
    tx(X(2), Y(0) + 18, '2', { 'text-anchor': 'middle' });
    tx(X1 + 6, Y(0) + 18, 'x', { fill: 'var(--v4-text-2)' });
    tx(X0, Y1 - 14, 'φ, T⁰⁰', { fill: 'var(--v4-text-2)' });

    path(T, w, layer, { stroke: 'var(--v4-seal)', 'stroke-width': 2, 'stroke-dasharray': '6 4' });
    path(phi, w, layer, { stroke: 'var(--v4-accent)', 'stroke-width': 2.4 });
    tx(360 + 8, Y(phi(0.35, w)) - 8, 'φ(x)', { fill: 'var(--v4-accent)' });

    /* 峰与中心 */
    if (xp > 0.02) {
      [-1, 1].forEach(function (s) {
        var px = X(s * xp), py = Y(hi);
        ctx.el('circle', { cx: px, cy: py, r: 3.4, fill: 'var(--v4-seal)' }, layer);
        tx(px, py - 8, hi.toFixed(3), { 'text-anchor': 'middle', fill: 'var(--v4-seal)' });
      });
      tx(X(0), Y(cen) - 8, cen.toFixed(3), { 'text-anchor': 'middle', fill: 'var(--v4-text-2)' });
      tx(X(0), Y(cen) + 16, '中心下凹', { 'text-anchor': 'middle', fill: 'var(--v4-text-3)' });
    } else {
      tx(X(0), Y(cen) - 10, '单峰（w ≥ 1/m）', { 'text-anchor': 'middle', fill: 'var(--v4-seal)' });
    }

    /* 扫描线：场在动，形状参数 w 不变 */
    var xs = -XMAX + (state.t * 0.55 % (2 * XMAX)), spx = X(xs);
    ctx.el('line', { x1: spx, y1: Y(0), x2: spx, y2: Y1 - 6, stroke: 'var(--v4-text-3)', 'stroke-width': 1, opacity: '.4' }, layer);
    ctx.el('circle', { cx: spx, cy: Y(T(xs, w)), r: 3, fill: 'var(--v4-seal)' }, layer);
    ctx.el('circle', { cx: spx, cy: Y(phi(xs, w)), r: 3, fill: 'var(--v4-accent)' }, layer);

    if (out) out.textContent = w.toFixed(2);
    ctx.read('<span>w = ' + w.toFixed(2) + ' · 峰位 x = ' + (xp > 0.02 ? '±' + ctx.num(xp, 2) : '无（单峰）') +
      ' · 峰高 <b>' + hi.toFixed(3) + '</b> · 中心 T⁰⁰(0) = ' + cen.toFixed(3) +
      ' · 总能量 E(w) = √π(1/4w + w/2) = ' + (Math.sqrt(Math.PI) * (1 / (4 * w) + w / 2)).toFixed(3) + '</span>');
    ctx.say('w = ' + w.toFixed(2) + ' · 峰高 ' + hi.toFixed(3) + ' · 中心 ' + cen.toFixed(3));
  }

  var bar = ctx.q('.lab-controls');
  if (!bar) {
    var foot = ctx.q('.v4-lab-foot') || ctx.q('.lab-foot');
    bar = document.createElement('div');
    bar.className = 'lab-controls';
    bar.innerHTML = '<div class="ctrl"><label for="kw-s">鼓包宽度 <i>w</i>（A = 1、m = 1） <output id="kw-o">0.60</output></label>' +
      '<input id="kw-s" type="range" min="0.3" max="1.2" step="0.01" value="0.6"></div>' +
      '<div class="readout" data-readout></div>';
    if (foot) ctx.root.insertBefore(bar, foot); else ctx.root.appendChild(bar);
  }
  input = ctx.q('#kw-s');
  out = ctx.q('#kw-o');
  if (input) {
    onIn = function () { state.w = parseFloat(input.value); draw(); };
    input.addEventListener('input', onIn);
    state.w = parseFloat(input.value);
  }

  draw();

  return {
    state: state,
    start: function () { draw(); },
    pause: function () { draw(); },
    step: function (dt) { state.t = state.t + dt; draw(); },
    reset: function () {
      state.t = 0;
      if (input) input.value = '0.6';
      state.w = input ? parseFloat(input.value) : 0.6;
      draw();
    },
    destroy: function () {
      if (input && onIn) input.removeEventListener('input', onIn);
      wipe();
    }
  };
});
