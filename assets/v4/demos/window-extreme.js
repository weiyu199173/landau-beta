/* L0-09 · 图 2-06：窗口一换，最高点就搬家
   state = {t, a, b, max}；窗口 [a,b] 由两条滑杆给出，t 只推着扫描线走。
   曲线仍是页面那条 h=20t−5t²，顶点在 t=2、20 m。 */
LD_LAB.register('window-extreme', function (ctx) {
  'use strict';
  var svg = ctx.svg;
  var bands = ctx.q('#fig-window-bands') || ctx.el('g', {}, svg);
  var curve = ctx.q('#fig-window-curve') || ctx.el('g', {}, svg);
  var X0 = 121.7, Y0 = 290, UX = 129.15, UY = 11;
  var DEF_A = 0, DEF_B = 1, SPAN = 2.4, VT = 2, VH = 20;
  var state = { t: 0, a: DEF_A, b: DEF_B, max: 15 };
  var bar = null, inA = null, inB = null, onA = null, onB = null;

  function X(t) { return X0 + t * UX; }
  function Y(h) { return Y0 - h * UY; }
  function hOf(t) { return 20 * t - 5 * t * t; }
  function num(v, d) { return ctx.num(v, d); }

  bar = document.createElement('div');
  bar.className = 'lab-controls';
  bar.innerHTML =
    '<div class="ctrl"><label for="s-a">窗口左端 <i>a</i> <output id="o-a">0</output></label>' +
    '<input id="s-a" type="range" min="0" max="4" step="0.5" value="0" aria-describedby="win-read"></div>' +
    '<div class="ctrl"><label for="s-b">窗口右端 <i>b</i> <output id="o-b">1</output></label>' +
    '<input id="s-b" type="range" min="0" max="4" step="0.5" value="1" aria-describedby="win-read"></div>' +
    '<div class="readout" id="win-read" data-readout></div>';
  var foot = ctx.q('.v4-lab-foot') || ctx.q('.lab-foot');
  if (foot && foot.parentNode === ctx.root) ctx.root.insertBefore(bar, foot);
  else ctx.root.appendChild(bar);
  inA = ctx.q('#s-a');
  inB = ctx.q('#s-b');

  /* 判据只有一条：先算顶点，再看顶点在不在窗口里 */
  function maxOf(a, b) {
    if (a <= VT + 1e-9 && VT <= b + 1e-9) return { t: VT, v: VH, inWin: true };
    var va = hOf(a), vb = hOf(b);
    return va >= vb ? { t: a, v: va, inWin: false } : { t: b, v: vb, inWin: false };
  }

  function draw() {
    var a = state.a, b = state.b, res = maxOf(a, b), p = (state.t % SPAN) / SPAN;
    state.max = res.v;
    ctx.clear(bands);
    ctx.clear(curve);

    /* 金色带子：这就是“手里那一秒” */
    ctx.el('rect', {
      x: X(a), y: 26, width: Math.max(1, X(b) - X(a)), height: 264,
      fill: 'var(--v4-gold)', 'fill-opacity': '.13'
    }, bands);
    ctx.el('line', { x1: X(a), y1: 26, x2: X(a), y2: 290, stroke: 'var(--v4-gold)', 'stroke-width': 1.4 }, bands);
    ctx.el('line', { x1: X(b), y1: 26, x2: X(b), y2: 290, stroke: 'var(--v4-gold)', 'stroke-width': 1.4 }, bands);

    /* 曲线 h = 20t − 5t² */
    var d = '', t, first = true;
    for (t = 0; t <= 4 + 1e-9; t += 0.04) {
      d += (first ? 'M ' : 'L ') + X(t).toFixed(1) + ' ' + Y(hOf(t)).toFixed(1);
      first = false;
    }
    ctx.el('path', { d: d, fill: 'none', class: 'curve' }, curve);

    /* 顶点：空心圈，提醒它可能不在窗口里 */
    ctx.el('circle', { cx: X(VT), cy: Y(VH), r: 4.5, fill: 'none', stroke: 'var(--v4-gold)', 'stroke-width': 1.6 }, curve);
    ctx.el('text', {
      x: X(VT), y: 34, 'text-anchor': 'middle', class: 'lbl',
      'font-size': 10.5, fill: 'var(--v4-gold)', text: '顶点 t = 2、20 m'
    }, curve);

    /* 窗口内的最大值：顶点在内取顶点，否则比两个端点 */
    ctx.el('circle', { cx: X(res.t), cy: Y(res.v), r: 5.5, fill: 'var(--v4-seal)' }, curve);
    ctx.el('text', {
      x: X(res.t), y: Y(res.v) - 12, 'text-anchor': 'middle', class: 'lbl',
      'font-size': 11, fill: 'var(--v4-seal)', text: '最高 ' + num(res.v, 1) + ' m'
    }, curve);

    /* 扫描线：把窗口里每一刻的值念一遍 */
    var ts = a + (b - a) * p;
    ctx.el('line', {
      x1: X(ts), y1: Y(0), x2: X(ts), y2: Y(hOf(ts)),
      stroke: 'var(--v4-accent)', 'stroke-width': 1.2, 'stroke-dasharray': '4 4'
    }, curve);
    ctx.el('circle', { cx: X(ts), cy: Y(hOf(ts)), r: 3.4, fill: 'var(--v4-accent)' }, curve);
    ctx.el('text', {
      x: X(ts), y: 284, 'text-anchor': 'middle', class: 'lbl',
      'font-size': 10.5, fill: 'var(--v4-accent)', text: 't = ' + num(ts, 2)
    }, curve);

    var head = '窗口 [' + num(a, 1) + ', ' + num(b, 1) + ']：最大值 <b>' + num(res.v, 1) + '</b> m，在';
    ctx.read(res.inWin
      ? head + '<b>顶点 t = 2</b>（顶点落在窗口内，不必比端点）'
      : head + '<b>端点 t = ' + num(res.t, 1) + '</b>（顶点 t = 2 在窗口外，只比两个端点）');
    var oa = ctx.q('#o-a'), ob = ctx.q('#o-b');
    if (oa) oa.textContent = num(a, 1);
    if (ob) ob.textContent = num(b, 1);
    ctx.say('窗口 [' + num(a, 1) + ', ' + num(b, 1) + '] · 最大 ' + num(res.v, 1) + ' m · ' +
      (res.inWin ? '在顶点' : '在端点 t = ' + num(res.t, 1)));
  }

  onA = function () {
    state.a = parseFloat(inA.value);
    if (state.b - state.a < 0.5) {
      state.b = Math.min(4, state.a + 0.5);
      if (inB) inB.value = String(state.b);
    }
    draw();
  };
  onB = function () {
    state.b = parseFloat(inB.value);
    if (state.b - state.a < 0.5) {
      state.a = Math.max(0, state.b - 0.5);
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
      state.t = 0;
      state.a = DEF_A;
      state.b = DEF_B;
      if (inA) inA.value = String(DEF_A);
      if (inB) inB.value = String(DEF_B);
      draw();
    },
    destroy: function () {
      if (inA && onA) inA.removeEventListener('input', onA);
      if (inB && onB) inB.removeEventListener('input', onB);
      ctx.clear(bands);
      ctx.clear(curve);
      if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
    }
  };
});
