/* L7-03 · 正则 T⁰⁰ 与改进 T⁰⁰ + ⅙∇²(φ²)：总量一样，形状不同（w = 1、m = 1、A = 1）
   正则：中心 0.500、|x| = 1 处 0.368；改进：中心 0.167、两侧 0.491；两条曲线下面积都等于 1.329。
   state = {t, peak}；peak 是改进后的中心值。 */
LD_LAB.register('kg-energy', function (ctx) {
  'use strict';
  var svg = ctx.svg;
  var X0 = 70, X1 = 650, Y0 = 240, Y1 = 54, XMAX = 3, YMAX = 0.56;
  var state = { t: 0, peak: 0.167 };
  var readEl = null;

  function X(x) { return 360 + x / XMAX * 290; }
  function Y(v) { return Y0 - v / YMAX * (Y0 - Y1); }
  function g(x) { return Math.exp(-x * x); }              /* φ² */
  function Tc(x) { return 0.5 * (x * x + 1) * g(x); }     /* ½(∂φ)² + ½m²φ² */
  function Ti(x) { return Tc(x) + (4 * x * x - 2) * g(x) / 6; } /* + ⅙∂²(φ²) */
  function area(f) {
    var s = 0, i, dx = 16 / 400;
    for (i = 0; i <= 400; i++) s += f(-8 + i * dx) * dx;
    return s;
  }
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
  function path(f, p, attrs) {
    var d = '', i, x;
    for (i = 0; i <= 120; i++) {
      x = -XMAX + 2 * XMAX * i / 120;
      d += (i ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(f(x)).toFixed(1);
    }
    return ctx.el('path', mix({ d: d, fill: 'none', 'stroke-linejoin': 'round' }, attrs), p);
  }

  function draw() {
    wipe();
    var layer = LAY = ctx.el('g', {}, svg);
    ctx.el('line', { x1: X(0), y1: Y(0), x2: X1 + 12, y2: Y(0), stroke: 'var(--v4-text-3)', 'stroke-width': 1 }, layer);
    ctx.el('line', { x1: 360, y1: Y(0), x2: 360, y2: Y1 - 6, stroke: 'var(--v4-panel-3)', 'stroke-width': 1 }, layer);
    tx(360, Y(0) + 18, '0', { 'text-anchor': 'middle' });
    tx(X(1), Y(0) + 18, '1', { 'text-anchor': 'middle' });
    tx(X(-1), Y(0) + 18, '−1', { 'text-anchor': 'middle' });
    tx(X1 + 16, Y(0) + 18, 'x', { fill: 'var(--v4-text-2)' });
    tx(X0, Y1 - 14, 'T⁰⁰', { fill: 'var(--v4-text-2)' });

    path(Tc, layer, { stroke: 'var(--v4-accent)', 'stroke-width': 2.4 });
    path(Ti, layer, { stroke: 'var(--v4-seal)', 'stroke-width': 2, 'stroke-dasharray': '6 4' });

    /* 中心与 |x| = 1 处的读数 */
    ctx.el('circle', { cx: X(0), cy: Y(Tc(0)), r: 3.6, fill: 'var(--v4-accent)' }, layer);
    ctx.el('circle', { cx: X(0), cy: Y(Ti(0)), r: 3.6, fill: 'var(--v4-seal)' }, layer);
    tx(X(0) + 8, Y(Tc(0)) - 8, '0.500', { fill: 'var(--v4-accent)' });
    tx(X(0) + 8, Y(Ti(0)) + 16, '0.167', { fill: 'var(--v4-seal)' });
    [-1, 1].forEach(function (s) {
      ctx.el('circle', { cx: X(s), cy: Y(Ti(s)), r: 3.4, fill: 'var(--v4-seal)' }, layer);
      ctx.el('circle', { cx: X(s), cy: Y(Tc(s)), r: 3, fill: 'var(--v4-accent)' }, layer);
    });
    tx(X(1) + 6, Y(Ti(1)) - 8, '0.491', { fill: 'var(--v4-seal)' });
    tx(X(1) + 6, Y(Tc(1)) + 14, '0.368', { fill: 'var(--v4-accent)' });

    /* 扫描线：逐个位置看能量怎么搬家 */
    var xs = -XMAX + (state.t * 0.5 % (2 * XMAX)), spx = X(xs);
    ctx.el('line', { x1: spx, y1: Y(0), x2: spx, y2: Y1 - 6, stroke: 'var(--v4-text-3)', 'stroke-width': 1, opacity: '.4' }, layer);
    ctx.el('circle', { cx: spx, cy: Y(Tc(xs)), r: 3, fill: 'var(--v4-accent)' }, layer);
    ctx.el('circle', { cx: spx, cy: Y(Ti(xs)), r: 3, fill: 'var(--v4-seal)' }, layer);
    tx(spx, Y(0) + 34, 'x = ' + ctx.num(xs, 2), { 'text-anchor': 'middle' });

    state.peak = Math.round(Ti(0) * 1000) / 1000;
    if (readEl) {
      readEl.innerHTML = '<span>正则 T⁰⁰：中心 <b>0.500</b>、|x| = 1 处 0.368 · 改进 T⁰⁰：中心 <b>' +
        ctx.num(Ti(0), 3) + '</b>、两侧 ' + ctx.num(Ti(1), 3) + ' · 面积 ∫T⁰⁰dx = ' +
        ctx.num(area(Tc), 3) + '（两条相同）· 超势只把能量从中间搬到外面</span>';
    }
    ctx.say('改进中心 ' + ctx.num(Ti(0), 3) + ' · 两侧 ' + ctx.num(Ti(1), 3) + ' · 总量 ' + ctx.num(area(Tc), 3));
  }

  var bar = ctx.q('.lab-controls');
  if (!bar) {
    var foot = ctx.q('.v4-lab-foot') || ctx.q('.lab-foot');
    bar = document.createElement('div');
    bar.className = 'lab-controls';
    bar.innerHTML = '<div class="readout" data-readout></div>';
    if (foot) ctx.root.insertBefore(bar, foot); else ctx.root.appendChild(bar);
  }
  readEl = ctx.q('[data-readout]');

  draw();

  return {
    state: state,
    start: function () { draw(); },
    pause: function () { draw(); },
    step: function (dt) { state.t = state.t + dt; draw(); },
    reset: function () { state.t = 0; draw(); },
    destroy: function () { wipe(); }
  };
});
