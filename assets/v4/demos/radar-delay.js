/* L6-13 · Shapiro 延迟：Δt = (2GM/c³)·ln(4r₁r₂/b²)，r₁ = r₂ = 1 AU、M = 太阳
   b = R☉ 时单程 119 μs、往返 239 μs。state = {t, bRatio, delayUs, roundTripUs}。 */
LD_LAB.register('radar-delay', function (ctx) {
  'use strict';
  var svg = ctx.svg;
  var X0 = 90, X1 = 660, Y0 = 300, Y1 = 44, DMIN = 55, DMAX = 125;
  var COEF = 9.8509819, LOG0 = 12.1278695; /* 2GM☉/c³ 与 ln(4r₁r₂/R☉²) */
  var state = { t: 0, bRatio: 1, delayUs: 119, roundTripUs: 239 };
  var input = null, out = null, onIn = null;

  function X(b) { return X0 + (b - 1) / 9 * (X1 - X0); }
  function Y(d) { return Y0 - (d - DMIN) / (DMAX - DMIN) * (Y0 - Y1); }
  function delay(b) { return COEF * (LOG0 - 2 * Math.log(b)); }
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

  function draw() {
    wipe();
    var layer = LAY = ctx.el('g', {}, svg), i, b, d = '';
    for (i = 0; i <= 4; i++) {
      var dv = 60 + i * 15;
      tx(X0 - 8, Y(dv) + 4, String(dv), { 'text-anchor': 'end' });
      if (i) ctx.el('line', { x1: X0, y1: Y(dv), x2: X1, y2: Y(dv), stroke: 'var(--v4-panel-3)', 'stroke-width': 1 }, layer);
    }
    for (i = 1; i <= 10; i += 3) {
      tx(X(i), Y0 + 16, String(i), { 'text-anchor': 'middle' });
      ctx.el('line', { x1: X(i), y1: Y1, x2: X(i), y2: Y0, stroke: 'var(--v4-panel-3)', 'stroke-width': 1 }, layer);
    }
    ctx.el('line', { x1: X0, y1: Y0, x2: X1, y2: Y0, stroke: 'var(--v4-text-3)', 'stroke-width': 1 }, layer);
    ctx.el('line', { x1: X0, y1: Y0, x2: X0, y2: Y1, stroke: 'var(--v4-text-3)', 'stroke-width': 1 }, layer);
    tx(X1, Y0 + 16, 'b / R☉', { 'text-anchor': 'end', fill: 'var(--v4-text-2)' });
    tx(X0 - 62, Y1 - 10, '单程延迟 / μs', { fill: 'var(--v4-text-2)' });

    /* 曲线：对数下降，降得极慢 */
    for (i = 0; i <= 90; i++) {
      b = 1 + 9 * i / 90;
      d += (i ? 'L' : 'M') + X(b).toFixed(1) + ' ' + Y(delay(b)).toFixed(1);
    }
    ctx.el('path', { d: d, fill: 'none', stroke: 'var(--v4-accent)', 'stroke-width': 2.2, 'stroke-linejoin': 'round' }, layer);
    /* b = 10R☉ 的端点参考 */
    ctx.el('circle', { cx: X(10), cy: Y(delay(10)), r: 3, fill: 'var(--v4-accent)', opacity: '.6' }, layer);
    tx(X(10) - 6, Y(delay(10)) - 8, '74 μs', { 'text-anchor': 'end', fill: 'var(--v4-text-2)' });

    var bb = state.bRatio, dt1 = delay(bb), px = X(bb), py = Y(dt1);
    ctx.el('line', { x1: px, y1: Y0, x2: px, y2: py, stroke: 'var(--v4-text-3)', 'stroke-width': 1, 'stroke-dasharray': '4 4' }, layer);
    ctx.el('line', { x1: X0, y1: py, x2: px, y2: py, stroke: 'var(--v4-text-3)', 'stroke-width': 1, 'stroke-dasharray': '4 4' }, layer);
    ctx.el('circle', { cx: px, cy: py, r: 5, fill: 'var(--v4-seal)' }, layer);
    ctx.el('circle', { cx: px, cy: py, r: 9 + 3 * Math.sin(state.t * 3), fill: 'none', stroke: 'var(--v4-seal)', 'stroke-width': 1, opacity: '.45' }, layer);
    tx(Math.min(px + 10, X1 - 110), py - 10, 'Δt = ' + state.delayUs + ' μs',
      { fill: 'var(--v4-seal)', 'font-size': 12 });
    tx(px, Y0 - 8, 'b = ' + bb.toFixed(2), { 'text-anchor': 'middle', fill: 'var(--v4-text-2)' });

    if (out) out.textContent = bb.toFixed(2);
    ctx.read('<span>b = ' + bb.toFixed(2) + ' R☉ · 单程 <b>' + state.delayUs + ' μs</b> · 往返 <b>' + state.roundTripUs +
      ' μs</b> · 对数因子 ln(4r₁r₂/b²) = ' + ctx.num(LOG0 - 2 * Math.log(bb), 2) +
      ' · 系数 2GM☉/c³ = 9.85 μs 只由太阳质量决定</span>');
    ctx.say('b = ' + bb.toFixed(2) + ' R☉ · 单程 ' + state.delayUs + ' μs · 往返 ' + state.roundTripUs + ' μs');
  }

  var bar = ctx.q('.lab-controls');
  if (!bar) {
    var foot = ctx.q('.v4-lab-foot') || ctx.q('.lab-foot');
    bar = document.createElement('div');
    bar.className = 'lab-controls';
    bar.innerHTML = '<div class="ctrl"><label for="rd-s">冲击参数 <i>b</i> / R☉ <output id="rd-o">1.00</output></label>' +
      '<input id="rd-s" type="range" min="1" max="10" step="0.05" value="1"></div>' +
      '<div class="readout" data-readout></div>';
    if (foot) ctx.root.insertBefore(bar, foot); else ctx.root.appendChild(bar);
  }
  input = ctx.q('#rd-s');
  out = ctx.q('#rd-o');
  function set(b) {
    state.bRatio = b;
    state.delayUs = Math.round(delay(b));
    state.roundTripUs = Math.round(2 * delay(b));
    draw();
  }
  if (input) {
    onIn = function () { set(parseFloat(input.value)); };
    input.addEventListener('input', onIn);
  }

  set(parseFloat(input ? input.value : 1));
  draw();

  return {
    state: state,
    start: function () { draw(); },
    pause: function () { draw(); },
    step: function (dt) { state.t = state.t + dt; draw(); },
    reset: function () {
      state.t = 0;
      if (input) input.value = '1';
      set(1);
    },
    destroy: function () {
      if (input && onIn) input.removeEventListener('input', onIn);
      wipe();
    }
  };
});
