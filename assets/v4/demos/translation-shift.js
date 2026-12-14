/* L0-07 · 图 2-02：括号里减 k，旧图整条往右搬 k 格（竖向不变）
   state = {t, k}；k 是滑杆设的主参数，t 只推着金色“搬家”标记点走。
   旧图 y=f(x) 灰虚线，新图 y=f(x−k) 青实线，金线量 (2,f(2)) → (2+k,f(2))。 */
LD_LAB.register('translation-shift', function (ctx) {
  'use strict';
  var svg = ctx.svg;
  var curves = ctx.q('#fig-shift-curves') || ctx.el('g', {}, svg);
  var legend = ctx.q('#fig-shift-legend');
  var X0 = 306.9, Y0 = 253.6, UX = 56.25, UY = 46.43;
  var XMIN = -3.5, XMAX = 4.5, DEF = 1, SPAN = 1.6;
  var state = { t: 0, k: DEF };
  var bar = null, input = null, onInput = null;

  function X(x) { return X0 + x * UX; }
  function Y(y) { return Y0 - y * UY; }
  function f(x) { return x * x / 4; }
  function num(v, d) { return ctx.num(v, d); }

  /* 控件：一条滑杆 + 一行读数，插在图注之前 */
  bar = document.createElement('div');
  bar.className = 'lab-controls';
  bar.innerHTML =
    '<div class="ctrl"><label for="s-k">横移量 <i>k</i> <output id="o-k">1</output></label>' +
    '<input id="s-k" type="range" min="-2" max="2" step="0.5" value="1" aria-describedby="shift-read"></div>' +
    '<div class="readout" id="shift-read" data-readout></div>';
  var foot = ctx.q('.v4-lab-foot') || ctx.q('.lab-foot');
  if (foot && foot.parentNode === ctx.root) ctx.root.insertBefore(bar, foot);
  else ctx.root.appendChild(bar);
  input = ctx.q('#s-k');

  function pathOf(c, attr) {
    var lo = Math.max(XMIN, c - 4.22), hi = Math.min(XMAX, c + 4.22);
    var d = '', x, first = true;
    for (x = lo; x <= hi + 1e-9; x += 0.08) {
      d += (first ? 'M ' : 'L ') + X(x).toFixed(1) + ' ' + Y(f(x - c)).toFixed(1);
      first = false;
    }
    var a = { d: d, fill: 'none' };
    for (var key in attr) if (attr.hasOwnProperty(key)) a[key] = attr[key];
    return ctx.el('path', a, curves);
  }

  function txt(x, y, s, fill, anchor) {
    return ctx.el('text', {
      x: x, y: y, 'text-anchor': anchor || 'start', class: 'lbl',
      'font-size': 11, fill: fill, text: s
    }, curves);
  }

  function expr(k) {
    if (k === 0) return 'y = f(x)';
    return k > 0 ? 'y = f(x−' + num(k, 1) + ')' : 'y = f(x+' + num(-k, 1) + ')';
  }

  function draw() {
    var k = state.k, p = (state.t % SPAN) / SPAN, x0 = 2, yv = f(x0);
    ctx.clear(curves);

    pathOf(0, { stroke: 'var(--v4-text-3)', 'stroke-width': 1.8, 'stroke-dasharray': '6 4' });
    pathOf(k, { stroke: 'var(--v4-accent)', 'stroke-width': 2.2, 'stroke-linecap': 'round' });

    /* 金色折线：同一个高度上，横坐标从 2 搬到 2+k */
    var ya = Y(yv), xa = X(x0), xb = X(x0 + k);
    ctx.el('line', {
      x1: xa, y1: ya, x2: xb, y2: ya,
      stroke: 'var(--v4-gold)', 'stroke-width': 1.4, 'stroke-dasharray': '5 4'
    }, curves);
    ctx.el('circle', { cx: xa, cy: ya, r: 4.5, fill: 'var(--v4-text-3)' }, curves);
    ctx.el('circle', { cx: xb, cy: ya, r: 4.5, fill: 'var(--v4-gold)' }, curves);
    ctx.el('circle', { cx: X(x0 + k * p), cy: ya, r: 3.2, fill: 'var(--v4-gold)' }, curves);
    txt(xa - 8, ya + 18, '旧点 (2, ' + num(yv, 0) + ')', 'var(--v4-text-2)', 'end');
    txt(k >= 0 ? xb + 8 : xb - 8, ya - 10,
      '新点 (' + num(x0 + k, 1) + ', ' + num(yv, 0) + ')', 'var(--v4-gold)', k >= 0 ? 'start' : 'end');

    if (legend) {
      ctx.clear(legend);
      ctx.el('line', {
        x1: 578, y1: 50, x2: 602, y2: 50,
        stroke: 'var(--v4-accent)', 'stroke-width': 2.4, 'stroke-linecap': 'round'
      }, legend);
      ctx.el('text', {
        x: 610, y: 54, 'font-size': 11, fill: 'var(--v4-accent)', text: expr(k)
      }, legend);
      ctx.el('line', {
        x1: 578, y1: 74, x2: 602, y2: 74,
        stroke: 'var(--v4-text-3)', 'stroke-width': 1.8, 'stroke-dasharray': '6 4'
      }, legend);
      ctx.el('text', {
        x: 610, y: 78, 'font-size': 11, fill: 'var(--v4-text-3)', text: 'y = f(x)'
      }, legend);
    }

    ctx.read('横移 <b>' + num(k, 1) + '</b> 格，竖向不变 · 旧点 (2, ' + num(yv, 0) +
      ') → 新点 (' + num(x0 + k, 1) + ', ' + num(yv, 0) + ')');
    var out = ctx.q('#o-k');
    if (out) out.textContent = num(k, 1);
    ctx.say('k = ' + num(k, 1) + ' · 括号里减 k，新图往正方向走');
  }

  onInput = function () {
    state.k = parseFloat(input.value);
    draw();
  };
  if (input) {
    input.addEventListener('input', onInput);
    state.k = parseFloat(input.value);
  }
  draw();

  return {
    state: state,
    start: function () { draw(); },
    pause: function () { draw(); },
    step: function (dt) { state.t = state.t + dt; draw(); },
    reset: function () {
      state.t = 0;
      state.k = DEF;
      if (input) input.value = String(DEF);
      draw();
    },
    destroy: function () {
      if (input && onInput) input.removeEventListener('input', onInput);
      ctx.clear(curves);
      if (legend) ctx.clear(legend);
      if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
    }
  };
});
