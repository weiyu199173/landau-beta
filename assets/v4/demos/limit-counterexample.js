/* L1-01 · 反例：aₙ = 2（n 是完全平方数）否则 1/n —— 精度带锁不住
   这里没有现成 figure，自建 .lab-stage + svg(720×260) 与 .lab-controls。
   state = {t, n}；n 是滑杆显示的项数，播放时点逐个出现。 */
LD_LAB.register('limit-counterexample', function (ctx) {
  'use strict';
  var root = ctx.root;
  var state = { t: 0, n: 60 };
  var EPS = 0.5, X0 = 70, X1 = 660, Y0 = 214, Y1 = 40, VMAX = 2.2;

  var stage = document.createElement('div');
  stage.className = 'v4-lab-stage';
  var svg = ctx.el('svg', {
    viewBox: '0 0 720 260', role: 'img',
    'aria-label': '数列 a n 等于 2（n 为完全平方数）否则 1/n 的点列与 0 附近的精度带'
  });
  stage.appendChild(svg);
  root.appendChild(stage);

  var bar = document.createElement('div');
  bar.className = 'lab-controls';
  bar.innerHTML = '<div class="ctrl"><label for="ce-s">显示到第几项 <i>n</i> <output id="ce-o">60</output></label>' +
    '<input id="ce-s" type="range" min="1" max="120" step="1" value="60"></div>' +
    '<div class="readout" data-readout></div>';
  root.appendChild(bar);

  var layer = ctx.el('g', {}, svg);
  var cut = 60;
  var input = ctx.q('#ce-s'), out = ctx.q('#ce-o'), onIn = null;

  function X(n) { return X0 + (n - 1) / 119 * (X1 - X0); }
  function Y(v) { return Y0 - v / VMAX * (Y0 - Y1); }
  function isSq(n) { var r = Math.round(Math.sqrt(n)); return r * r === n; }
  function a(n) { return isSq(n) ? 2 : 1 / n; }
  function mix(o, a2) { for (var k in a2) o[k] = a2[k]; return o; }
  function tx(x, y, s, a2) {
    return ctx.el('text', mix({ x: x, y: y, text: s, 'font-size': 11, fill: 'var(--v4-text-3)' }, a2), layer);
  }

  function draw() {
    ctx.clear(layer);
    var i, n;
    /* ε 带：L = 0 上下 0.5 */
    ctx.el('rect', { x: X0, y: Y(EPS), width: X1 - X0, height: Y0 - Y(EPS), fill: 'var(--v4-accent-soft)' }, layer);
    ctx.el('line', {
      x1: X0, y1: Y(EPS), x2: X1, y2: Y(EPS),
      stroke: 'var(--v4-accent)', 'stroke-width': 1, 'stroke-dasharray': '4 4'
    }, layer);
    tx(X1 - 4, Y(EPS) - 6, 'ε = 0.5（L = 0 的精度带）', { 'text-anchor': 'end', fill: 'var(--v4-accent)' });

    ctx.el('line', { x1: X0, y1: Y0, x2: X1, y2: Y0, stroke: 'var(--v4-text-3)', 'stroke-width': 1 }, layer);
    ctx.el('line', { x1: X0, y1: Y0, x2: X0, y2: Y1, stroke: 'var(--v4-text-3)', 'stroke-width': 1 }, layer);
    for (i = 0; i <= 2; i++) {
      tx(X0 - 8, Y(i) + 4, String(i), { 'text-anchor': 'end' });
      if (i) ctx.el('line', { x1: X0, y1: Y(i), x2: X1, y2: Y(i), stroke: 'var(--v4-panel-3)', 'stroke-width': 1 }, layer);
    }
    for (i = 1; i <= 120; i += 30) tx(X(i), Y0 + 16, String(i), { 'text-anchor': 'middle' });
    tx(X1, Y0 + 16, 'n', { 'text-anchor': 'end', fill: 'var(--v4-text-2)' });

    /* 点列：cut 之后的项还没出现 */
    for (n = 1; n <= Math.min(cut, state.n); n++) {
      if (isSq(n)) {
        ctx.el('circle', { cx: X(n), cy: Y(2), r: 4, fill: 'var(--v4-seal)' }, layer);
        ctx.el('line', { x1: X(n), y1: Y(0), x2: X(n), y2: Y(2), stroke: 'var(--v4-seal)', 'stroke-width': 1, opacity: '.35' }, layer);
      } else {
        ctx.el('circle', { cx: X(n), cy: Y(a(n)), r: 2.4, fill: 'var(--v4-accent)' }, layer);
      }
    }
    tx(X0 + 6, Y(2) - 10, '平方数处 aₙ = 2，永远在带外', { fill: 'var(--v4-seal)' });

    var sq = Math.floor(Math.sqrt(Math.min(cut, state.n)));
    if (out) out.textContent = String(state.n);
    ctx.read('<span>n = <b>' + Math.min(cut, state.n) + '</b>（滑杆到 ' + state.n + '）· 平方数 ' + sq +
      ' 个：aₙ = 2，离 0 差 2 ≫ ε = 0.5 · 平方数有无穷多个，任取 N 后面还有 → <b>不收敛</b></span>');
    ctx.say('n = ' + Math.min(cut, state.n) + ' · 平方数 ' + sq + ' 个 · 不收敛');
  }

  if (input) {
    onIn = function () {
      state.n = parseInt(input.value, 10);
      cut = state.n;
      draw();
    };
    input.addEventListener('input', onIn);
    state.n = parseInt(input.value, 10) || 60;
    cut = state.n;
  }

  draw();

  return {
    state: state,
    start: function () { cut = 0; draw(); },
    pause: function () { draw(); },
    step: function (dt) {
      state.t = state.t + dt;
      cut = cut + 2;
      if (cut > state.n) cut = 1;
      draw();
    },
    reset: function () { state.t = 0; cut = state.n; draw(); },
    destroy: function () {
      if (input && onIn) input.removeEventListener('input', onIn);
      ctx.clear(layer);
    }
  };
});
