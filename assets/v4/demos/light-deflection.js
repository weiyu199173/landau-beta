/* L6-13 · 光线偏折：α = 4GM/(c²b)，b = R☉ 时 1.751″，牛顿值恰为一半 0.876″
   state = {t, bRatio, alphaArcsec}；滑杆调 b/R☉（1–10）。 */
LD_LAB.register('light-deflection', function (ctx) {
  'use strict';
  var svg = ctx.svg;
  var X0 = 90, X1 = 660, Y0 = 300, Y1 = 44, YMAX = 1.9, A1 = 1.75119;
  var state = { t: 0, bRatio: 1, alphaArcsec: 1.751 };
  var input = null, out = null, onIn = null;

  function X(b) { return X0 + (b - 1) / 9 * (X1 - X0); }
  function Y(a) { return Y0 - a / YMAX * (Y0 - Y1); }
  function alpha(b) { return A1 / b; }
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
      tx(X0 - 8, Y(i * 0.4) + 4, ctx.num(i * 0.4, 1), { 'text-anchor': 'end' });
      if (i) ctx.el('line', { x1: X0, y1: Y(i * 0.4), x2: X1, y2: Y(i * 0.4), stroke: 'var(--v4-panel-3)', 'stroke-width': 1 }, layer);
    }
    for (i = 1; i <= 10; i += 3) {
      tx(X(i), Y0 + 16, String(i), { 'text-anchor': 'middle' });
      ctx.el('line', { x1: X(i), y1: Y1, x2: X(i), y2: Y0, stroke: 'var(--v4-panel-3)', 'stroke-width': 1 }, layer);
    }
    ctx.el('line', { x1: X0, y1: Y0, x2: X1, y2: Y0, stroke: 'var(--v4-text-3)', 'stroke-width': 1 }, layer);
    ctx.el('line', { x1: X0, y1: Y0, x2: X0, y2: Y1, stroke: 'var(--v4-text-3)', 'stroke-width': 1 }, layer);
    tx(X1, Y0 + 16, 'b / R☉', { 'text-anchor': 'end', fill: 'var(--v4-text-2)' });
    tx(X0 - 52, Y1 - 10, 'α / 角秒', { fill: 'var(--v4-text-2)' });

    /* 牛顿值 */
    ctx.el('line', {
      x1: X0, y1: Y(0.876), x2: X1, y2: Y(0.876),
      stroke: 'var(--v4-gold)', 'stroke-width': 1.3, 'stroke-dasharray': '7 5'
    }, layer);
    tx(X1 - 4, Y(0.876) - 7, '牛顿值 0.876″', { 'text-anchor': 'end', fill: 'var(--v4-gold)' });

    /* 曲线 */
    for (i = 0; i <= 90; i++) {
      b = 1 + 9 * i / 90;
      d += (i ? 'L' : 'M') + X(b).toFixed(1) + ' ' + Y(alpha(b)).toFixed(1);
    }
    ctx.el('path', { d: d, fill: 'none', stroke: 'var(--v4-accent)', 'stroke-width': 2.2, 'stroke-linejoin': 'round' }, layer);

    /* 工作点 */
    var bb = state.bRatio, al = alpha(bb), px = X(bb), py = Y(al);
    ctx.el('line', { x1: px, y1: Y0, x2: px, y2: py, stroke: 'var(--v4-text-3)', 'stroke-width': 1, 'stroke-dasharray': '4 4' }, layer);
    ctx.el('line', { x1: X0, y1: py, x2: px, y2: py, stroke: 'var(--v4-text-3)', 'stroke-width': 1, 'stroke-dasharray': '4 4' }, layer);
    ctx.el('circle', { cx: px, cy: py, r: 5, fill: 'var(--v4-accent)' }, layer);
    ctx.el('circle', { cx: px, cy: py, r: 9 + 3 * Math.sin(state.t * 3), fill: 'none', stroke: 'var(--v4-accent)', 'stroke-width': 1, opacity: '.45' }, layer);
    tx(Math.min(px + 10, X1 - 96), py - 10, 'α = ' + ctx.num(al, 3) + '″',
      { fill: 'var(--v4-accent)', 'font-size': 12 });
    tx(px, Y0 - 8, 'b = ' + bb.toFixed(2), { 'text-anchor': 'middle', fill: 'var(--v4-text-2)' });

    if (out) out.textContent = bb.toFixed(2);
    ctx.read('<span>b = ' + bb.toFixed(2) + ' R☉ · α = 4GM/(c²b) = <b>' + ctx.num(al, 3) +
      '″</b> · 牛顿值 0.876″ 恰好是 b = R☉ 处的一半 · b = 2R☉ 时 GR 值也等于 0.876″</span>');
    ctx.say('b = ' + bb.toFixed(2) + ' R☉ · α = ' + ctx.num(al, 3) + '″');
  }

  var bar = ctx.q('.lab-controls');
  if (!bar) {
    var foot = ctx.q('.v4-lab-foot') || ctx.q('.lab-foot');
    bar = document.createElement('div');
    bar.className = 'lab-controls';
    bar.innerHTML = '<div class="ctrl"><label for="ld-s">冲击参数 <i>b</i> / R☉ <output id="ld-o">1.00</output></label>' +
      '<input id="ld-s" type="range" min="1" max="10" step="0.05" value="1"></div>' +
      '<div class="readout" data-readout></div>';
    if (foot) ctx.root.insertBefore(bar, foot); else ctx.root.appendChild(bar);
  }
  input = ctx.q('#ld-s');
  out = ctx.q('#ld-o');
  function set(b) {
    state.bRatio = b;
    state.alphaArcsec = Math.round(alpha(b) * 1000) / 1000;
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
