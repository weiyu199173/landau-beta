/* L0-08 · 图 2-04：斜率管方向，截距管起点
   state = {t, m, b}；b 固定 1，m 由滑杆给出，t 只推着线上的探针点走。
   可调的线 y=mx+1（青实线），参考 y=2x+1（金虚线）、y=2x−1（灰虚线）。 */
LD_LAB.register('line-slope', function (ctx) {
  'use strict';
  var svg = ctx.svg;
  var lines = ctx.q('#fig-line-lines') || ctx.el('g', {}, svg);
  var legend = ctx.q('#fig-line-legend');
  var X0 = 308, Y0 = 180, UX = 58, UY = 37.5;
  var B = 1, DEF = 2, SPAN = 2.2;
  var state = { t: 0, m: DEF, b: B };
  var bar = null, input = null, onInput = null;

  function X(x) { return X0 + x * UX; }
  function Y(y) { return Y0 - y * UY; }
  function num(v, d) { return ctx.num(v, d); }

  bar = document.createElement('div');
  bar.className = 'lab-controls';
  bar.innerHTML =
    '<div class="ctrl"><label for="s-m">斜率 <i>m</i>（截距 <i>b</i> 固定 = 1） <output id="o-m">2</output></label>' +
    '<input id="s-m" type="range" min="0.5" max="3" step="0.1" value="2" aria-describedby="line-read"></div>' +
    '<div class="readout" id="line-read" data-readout></div>';
  var foot = ctx.q('.v4-lab-foot') || ctx.q('.lab-foot');
  if (foot && foot.parentNode === ctx.root) ctx.root.insertBefore(bar, foot);
  else ctx.root.appendChild(bar);
  input = ctx.q('#s-m');

  /* 把 y=mx+b 裁进 x,y ∈ [−4,4] 的方框 */
  function clip(m, b) {
    var lo = -4, hi = 4;
    if (m > 0) { lo = Math.max(lo, (-4 - b) / m); hi = Math.min(hi, (4 - b) / m); }
    if (hi <= lo) return null;
    return { x1: X(lo), y1: Y(m * lo + b), x2: X(hi), y2: Y(m * hi + b), lo: lo, hi: hi };
  }

  function seg(m, b, attr) {
    var s = clip(m, b);
    if (!s) return null;
    var a = { x1: s.x1, y1: s.y1, x2: s.x2, y2: s.y2 };
    for (var key in attr) if (attr.hasOwnProperty(key)) a[key] = attr[key];
    return ctx.el('line', a, lines);
  }

  function txt(x, y, s, fill, anchor) {
    return ctx.el('text', {
      x: x, y: y, 'text-anchor': anchor || 'start', class: 'lbl',
      'font-size': 11, fill: fill, text: s
    }, lines);
  }

  function draw() {
    var m = state.m, b = state.b, p = (state.t % SPAN) / SPAN;
    ctx.clear(lines);

    /* 先画可调线，再把两条参考线叠上去：m=2 时金虚线正好压在青线上，读作“重合” */
    seg(m, b, { stroke: 'var(--v4-accent)', 'stroke-width': 2.6, 'stroke-linecap': 'round' });
    seg(2, -1, { stroke: 'var(--v4-text-3)', 'stroke-width': 1.6, 'stroke-dasharray': '6 4' });
    seg(2, 1, { stroke: 'var(--v4-gold)', 'stroke-width': 1.8, 'stroke-dasharray': '6 4' });

    /* 横走 1 格、竖升 m 格的小三角形（挂在可调线上，x 从 −1.5 走到 −0.5） */
    var ax = -1.5, ay = m * ax + b, by = ay + m;
    var px1 = X(ax), py1 = Y(ay), px2 = X(ax + 1);
    ctx.el('line', { x1: px1, y1: py1, x2: px2, y2: py1, stroke: 'var(--v4-gold)', 'stroke-width': 1.3 }, lines);
    ctx.el('line', { x1: px2, y1: py1, x2: px2, y2: Y(by), stroke: 'var(--v4-gold)', 'stroke-width': 1.3 }, lines);
    txt((px1 + px2) / 2, py1 - 6, '1', 'var(--v4-gold)', 'middle');
    txt(px2 + 8, (py1 + Y(by)) / 2 + 5, num(m, 1), 'var(--v4-gold)', 'start');

    /* 截距：纵轴上的交点 */
    ctx.el('circle', { cx: X(0), cy: Y(b), r: 5, fill: 'var(--v4-accent)' }, lines);
    txt(X(0) - 8, Y(b) - 18, 'b = ' + num(b, 0), 'var(--v4-accent)', 'end');

    /* 探针：沿可调线滑，看得见“每格涨多少” */
    var s = clip(m, b);
    if (s) {
      var xp = s.lo + (s.hi - s.lo) * p;
      ctx.el('circle', { cx: X(xp), cy: Y(m * xp + b), r: 4, fill: 'var(--v4-gold)', opacity: '.9' }, lines);
    }

    if (legend) {
      ctx.clear(legend);
      ctx.el('line', {
        x1: 556, y1: 60, x2: 580, y2: 60,
        stroke: 'var(--v4-accent)', 'stroke-width': 2.6, 'stroke-linecap': 'round'
      }, legend);
      ctx.el('text', {
        x: 588, y: 64, 'font-size': 11, fill: 'var(--v4-accent)',
        text: 'y = ' + num(m, 1) + 'x + 1'
      }, legend);
      ctx.el('line', {
        x1: 556, y1: 86, x2: 580, y2: 86,
        stroke: 'var(--v4-text-3)', 'stroke-width': 1.8, 'stroke-dasharray': '6 4'
      }, legend);
      ctx.el('text', {
        x: 588, y: 90, 'font-size': 11, fill: 'var(--v4-text-3)', text: 'y = 2x − 1'
      }, legend);
      ctx.el('line', {
        x1: 556, y1: 112, x2: 580, y2: 112,
        stroke: 'var(--v4-gold)', 'stroke-width': 1.8, 'stroke-dasharray': '6 4'
      }, legend);
      ctx.el('text', {
        x: 588, y: 116, 'font-size': 11, fill: 'var(--v4-gold)', text: 'y = 2x + 1'
      }, legend);
    }

    ctx.read('横走 1 格、竖升 <b>' + num(m, 1) + '</b> 格 ⇒ 斜率 ' + num(m, 1) +
      '（每格的涨价速度）· <b>b = 1</b> 不动');
    var out = ctx.q('#o-m');
    if (out) out.textContent = num(m, 1);
    ctx.say('m = ' + num(m, 1) + ' · 横走 1 格竖升 ' + num(m, 1) + ' 格 · b = 1');
  }

  onInput = function () {
    state.m = parseFloat(input.value);
    draw();
  };
  if (input) {
    input.addEventListener('input', onInput);
    state.m = parseFloat(input.value);
  }
  state.b = B;
  draw();

  return {
    state: state,
    start: function () { draw(); },
    pause: function () { draw(); },
    step: function (dt) { state.t = state.t + dt; draw(); },
    reset: function () {
      state.t = 0;
      state.m = DEF;
      state.b = B;
      if (input) input.value = String(DEF);
      draw();
    },
    destroy: function () {
      if (input && onInput) input.removeEventListener('input', onInput);
      ctx.clear(lines);
      if (legend) ctx.clear(legend);
      if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
    }
  };
});
