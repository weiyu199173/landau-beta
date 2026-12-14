/* L6-13 · 图 3-06：太阳表面外的引力红移 z(r)×10⁶
   state = {t, rRatio, zPPM}；r/R☉ 由滑杆给出，t 只让标记点闪一下。
   精确式 z = (1−r_s/r)^(−1/2) − 1，一阶近似 z ≈ GM/(rc²)。红移按 1/r 掉，不是 1/r²。 */
LD_LAB.register('redshift', function (ctx) {
  'use strict';
  var svg = ctx.svg;
  var layer = ctx.el('g', {}, svg);
  var X0 = 90, SPANX = 570, Y0 = 300, UZ = 100;
  var RS = 4.246e-6;   /* r_s / R☉ = 2GM/(R☉c²) */
  var MR = 2.123e-6;   /* GM/(R☉c²)，一阶近似的系数 */
  var DEF = 1;
  var state = { t: 0, rRatio: DEF, zPPM: 0 };
  var bar = null, input = null, onInput = null;

  function X(r) { return X0 + (r - 1) / 9 * SPANX; }
  function Y(zp) { return Y0 - zp * UZ; }
  function num(v, d) { return ctx.num(v, d); }
  function exact(r) { return Math.pow(1 - RS / r, -0.5) - 1; }

  bar = document.createElement('div');
  bar.className = 'lab-controls';
  bar.innerHTML =
    '<div class="ctrl"><label for="s-rr">观测半径 <i>r</i> / R<sub>☉</sub> <output id="o-rr">1</output></label>' +
    '<input id="s-rr" type="range" min="1" max="10" step="0.1" value="1" aria-describedby="red-read"></div>' +
    '<div class="readout" id="red-read" data-readout></div>';
  var foot = ctx.q('.v4-lab-foot') || ctx.q('.lab-foot');
  if (foot && foot.parentNode === ctx.root) ctx.root.insertBefore(bar, foot);
  else ctx.root.appendChild(bar);
  input = ctx.q('#s-rr');

  function draw() {
    var r = state.rRatio, p = (state.t % 1.4) / 1.4;
    var zp = exact(r) * 1e6, za = MR / r * 1e6;
    state.zPPM = zp;
    ctx.clear(layer);

    var x = X(r), y = Y(zp);
    /* 两条引线：横着读纵轴，竖着读横轴 */
    ctx.el('line', {
      x1: x, y1: Y0, x2: x, y2: y,
      stroke: 'var(--v4-gold)', 'stroke-width': 1.2, 'stroke-dasharray': '4 4'
    }, layer);
    ctx.el('line', {
      x1: X0, y1: y, x2: x, y2: y,
      stroke: 'var(--v4-gold)', 'stroke-width': 1.2, 'stroke-dasharray': '4 4'
    }, layer);
    ctx.el('circle', { cx: x, cy: y, r: 5, fill: 'var(--v4-accent)' }, layer);
    ctx.el('circle', {
      cx: x, cy: y, r: 5 + 4 * p, fill: 'none',
      stroke: 'var(--v4-accent)', 'stroke-width': 1
    }, layer);
    ctx.el('text', {
      x: x > 560 ? x - 9 : x + 9, y: y - 10,
      'text-anchor': x > 560 ? 'end' : 'start', class: 'lbl',
      'font-size': 11, fill: 'var(--v4-accent)', text: 'z × 10⁶ = ' + num(zp, 2)
    }, layer);
    ctx.el('text', {
      x: x, y: 318, 'text-anchor': 'middle', class: 'lbl',
      'font-size': 10.5, fill: 'var(--v4-gold)', text: 'r = ' + num(r, 1) + ' R☉'
    }, layer);

    ctx.read('r = <b>' + num(r, 1) + '</b> R☉ · z × 10⁶ = <b>' + num(zp, 2) +
      '</b>（精确式）· 一阶近似 ' + num(za, 2) + ' · 比值 z ∝ 1/r');
    var out = ctx.q('#o-rr');
    if (out) out.textContent = num(r, 1);
    ctx.say('r = ' + num(r, 1) + ' R☉ · z × 10⁶ = ' + num(zp, 2) + ' · 一阶 ' + num(za, 2));
  }

  onInput = function () {
    state.rRatio = parseFloat(input.value);
    draw();
  };
  if (input) {
    input.addEventListener('input', onInput);
    state.rRatio = parseFloat(input.value);
  }
  draw();

  return {
    state: state,
    start: function () { draw(); },
    pause: function () { draw(); },
    step: function (dt) { state.t = state.t + dt; draw(); },
    reset: function () {
      state.t = 0;
      state.rRatio = DEF;
      if (input) input.value = String(DEF);
      draw();
    },
    destroy: function () {
      if (input && onInput) input.removeEventListener('input', onInput);
      if (layer && layer.parentNode) layer.parentNode.removeChild(layer);
      if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
    }
  };
});
