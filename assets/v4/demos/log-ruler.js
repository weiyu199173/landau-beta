/* L0-11 · 图 2-10：同一把尺子的两种标法
   state = {t, v}；v 由滑杆（指数位置）给出，t 只让标记点闪一下。
   上排对数：每格 ×10；下排线性：同一个 1…10⁶ 按实际数值铺开。 */
LD_LAB.register('log-ruler', function (ctx) {
  'use strict';
  var svg = ctx.svg;
  var gLog = ctx.q('#fig-ruler-log') || ctx.el('g', {}, svg);
  var gLin = ctx.q('#fig-ruler-linear') || ctx.el('g', {}, svg);
  var LX = 70, LSTEP = 100, LY = 84, NY = 214, NW = 600;
  var DEF = 3, SPAN = 1.4;
  var state = { t: 0, v: 1000 };
  var bar = null, input = null, onInput = null;
  var SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '.': '·' };

  function num(v, d) { return ctx.num(v, d); }
  function sup(s) {
    var out = '', i, ch;
    s = String(s);
    for (i = 0; i < s.length; i++) { ch = SUP[s.charAt(i)]; out += ch || s.charAt(i); }
    return out;
  }
  function tex(el, x, y, s, fill, anchor, size) {
    return ctx.el('text', {
      x: x, y: y, 'text-anchor': anchor || 'start', class: 'lbl',
      'font-size': size || 10, fill: fill, text: s
    }, el);
  }

  bar = document.createElement('div');
  bar.className = 'lab-controls';
  bar.innerHTML =
    '<div class="ctrl"><label for="s-v">标尺上的位置 <i>v</i> = 10<sup>e</sup> <output id="o-v">10³</output></label>' +
    '<input id="s-v" type="range" min="0" max="6" step="0.1" value="3" aria-describedby="ruler-read"></div>' +
    '<div class="readout" id="ruler-read" data-readout></div>';
  var foot = ctx.q('.v4-lab-foot') || ctx.q('.lab-foot');
  if (foot && foot.parentNode === ctx.root) ctx.root.insertBefore(bar, foot);
  else ctx.root.appendChild(bar);
  input = ctx.q('#s-v');

  function draw() {
    var e = Math.log(state.v) / Math.LN10, p = (state.t % SPAN) / SPAN, i, x;
    var xm = LX + e * LSTEP, xn = LX + state.v / 1e6 * NW;

    /* 上排：对数刻度 */
    ctx.clear(gLog);
    tex(gLog, 70, 30, '对数刻度：每格乘 10', 'var(--v4-text-2)', 'start', 12);
    ctx.el('line', { x1: 70, y1: LY, x2: 670, y2: LY, class: 'axis' }, gLog);
    for (i = 0; i <= 6; i++) {
      x = LX + i * LSTEP;
      ctx.el('line', { x1: x, y1: 77, x2: x, y2: 91, class: 'axis' }, gLog);
      tex(gLog, x, 68, i === 0 ? '1' : '10' + sup(i), 'var(--v4-text-3)', 'middle', 10);
      tex(gLog, x, 106, String(i * 10) + (i === 6 ? ' dB' : ''), 'var(--v4-text-3)', 'middle', 10);
    }
    ctx.el('line', {
      x1: xm, y1: 52, x2: xm, y2: 96,
      stroke: 'var(--v4-gold)', 'stroke-width': 1.2, 'stroke-dasharray': '4 4'
    }, gLog);
    ctx.el('circle', { cx: xm, cy: LY, r: 5, fill: 'var(--v4-gold)' }, gLog);
    ctx.el('circle', {
      cx: xm, cy: LY, r: 5 + 4 * p, fill: 'none',
      stroke: 'var(--v4-gold)', 'stroke-width': 1
    }, gLog);
    tex(gLog, xm, 48, 'v = 10' + sup(num(e, 1)), 'var(--v4-gold)', 'middle', 11);

    /* 下排：线性刻度 */
    ctx.clear(gLin);
    tex(gLin, 70, 164, '线性刻度：同样的数值范围', 'var(--v4-text-2)', 'start', 12);
    ctx.el('line', { x1: 70, y1: NY, x2: 670, y2: NY, class: 'axis' }, gLin);
    ctx.el('line', { x1: 70, y1: 207, x2: 70, y2: 221, class: 'axis' }, gLin);
    ctx.el('line', { x1: 130, y1: 207, x2: 130, y2: 221, class: 'axis' }, gLin);
    ctx.el('line', { x1: 670, y1: 207, x2: 670, y2: 221, class: 'axis' }, gLin);
    tex(gLin, 70, 236, '1', 'var(--v4-text-3)', 'middle', 10);
    tex(gLin, 130, 236, '10' + sup(5), 'var(--v4-text-3)', 'middle', 10);
    tex(gLin, 670, 236, '10' + sup(6), 'var(--v4-text-3)', 'middle', 10);
    tex(gLin, 150, 264, '从 1 到 10' + sup(5) + '，只占了六十个像素', 'var(--v4-text-2)', 'start', 11.5);
    ctx.el('line', {
      x1: xn, y1: 194, x2: xn, y2: 226,
      stroke: 'var(--v4-gold)', 'stroke-width': 1.2, 'stroke-dasharray': '4 4'
    }, gLin);
    ctx.el('circle', { cx: xn, cy: NY, r: 4.5, fill: 'var(--v4-gold)' }, gLin);
    ctx.el('circle', {
      cx: xn, cy: NY, r: 4.5 + 4 * p, fill: 'none',
      stroke: 'var(--v4-gold)', 'stroke-width': 1
    }, gLin);
    tex(gLin, xn > 620 ? xn - 8 : xn + 8, 186, 'v = 10' + sup(num(e, 1)),
      'var(--v4-gold)', xn > 620 ? 'end' : 'start', 11);

    var pct = state.v / 1e6 * 100;
    ctx.read('v = <b>' + num(state.v, 0) + '</b>（10' + sup(num(e, 1)) + '）· 对数位置 = log₁₀ v = <b>' +
      num(e, 2) + '</b> 格 · 线性位置只有 <b>' + num(pct, 2) + '%</b>');
    var out = ctx.q('#o-v');
    if (out) out.textContent = '10' + sup(num(e, 1));
    ctx.say('log₁₀ v = ' + num(e, 2) + ' · v = ' + num(state.v, 0) + ' · 线性位置 ' + num(pct, 2) + '%');
  }

  onInput = function () {
    state.v = Math.pow(10, parseFloat(input.value));
    draw();
  };
  if (input) {
    input.addEventListener('input', onInput);
    state.v = Math.pow(10, parseFloat(input.value));
  }
  draw();

  return {
    state: state,
    start: function () { draw(); },
    pause: function () { draw(); },
    step: function (dt) { state.t = state.t + dt; draw(); },
    reset: function () {
      state.t = 0;
      state.v = Math.pow(10, DEF);
      if (input) input.value = String(DEF);
      draw();
    },
    destroy: function () {
      if (input && onInput) input.removeEventListener('input', onInput);
      ctx.clear(gLog);
      ctx.clear(gLin);
      if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
    }
  };
});
