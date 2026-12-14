/* L1-01 · 割线往切线靠：Δt 越小，割线斜率 2+Δt 越贴近切线斜率 2
   state = {t, dt}；dt 由自建对数滑杆给出（0.01–1），默认 0.1。 */
LD_LAB.register('limit-table', function (ctx) {
  'use strict';
  var svg = ctx.svg;
  var layer = ctx.el('g', {}, svg);
  var X0 = 80, X1 = 660, Y0 = 288, Y1 = 40, TM = 2.2, SM = 4.84;
  var state = { t: 0, dt: 0.1 };
  var input = null, out = null, onIn = null;

  function X(t) { return X0 + t / TM * (X1 - X0); }
  function Y(s) { return Y0 - s / SM * (Y0 - Y1); }
  function mix(o, a) { for (var k in a) o[k] = a[k]; return o; }
  function ln(x1, y1, x2, y2, a) {
    return ctx.el('line', mix({ x1: x1, y1: y1, x2: x2, y2: y2 }, a), layer);
  }
  function tx(x, y, s, a) {
    return ctx.el('text', mix({ x: x, y: y, text: s, 'font-size': 11, fill: 'var(--v4-text-3)' }, a), layer);
  }
  /* 过 (1,1)、斜率 m 的割线，裁在画布内 */
  function sec(m, a) {
    var t0 = Math.max(0, 1 - 1 / m), t1 = Math.min(TM, 1 + (SM - 1) / m);
    ln(X(t0), Y(0), X(t1), Y(1 + m * (t1 - 1)), a);
  }

  function draw() {
    ctx.clear(layer);
    var m = 2 + state.dt, i, off;
    for (i = 1; i <= 4; i++) ln(X0, Y(i), X1, Y(i), { stroke: 'var(--v4-panel-3)', 'stroke-width': 1 });
    for (i = 1; i <= 2; i++) ln(X(i), Y(0), X(i), Y1, { stroke: 'var(--v4-panel-3)', 'stroke-width': 1 });
    ln(X0, Y(0), X1, Y(0), { stroke: 'var(--v4-text-3)', 'stroke-width': 1 });
    ln(X0, Y(0), X0, Y1, { stroke: 'var(--v4-text-3)', 'stroke-width': 1 });
    for (i = 1; i <= 4; i++) tx(X0 - 8, Y(i) + 4, String(i), { 'text-anchor': 'end' });
    tx(X(1), Y(0) + 18, '1', { 'text-anchor': 'middle' });
    tx(X(2), Y(0) + 18, '2', { 'text-anchor': 'middle' });
    tx(X1, Y(0) + 18, 't / s', { 'text-anchor': 'end', fill: 'var(--v4-text-2)' });
    tx(X0 - 34, Y1 - 6, 's / m', { fill: 'var(--v4-text-2)' });

    /* 三条固定割线：Δt = 1 / 0.1 / 0.01 */
    sec(3, { stroke: 'var(--v4-seal)', 'stroke-width': 1.4, 'stroke-dasharray': '6 5', opacity: '.5' });
    sec(2.1, { stroke: 'var(--v4-seal)', 'stroke-width': 1.4, 'stroke-dasharray': '5 5', opacity: '.7' });
    sec(2.01, { stroke: 'var(--v4-seal)', 'stroke-width': 1.4, 'stroke-dasharray': '2 4', opacity: '.9' });
    /* 切线 */
    ln(X(0.5), Y(0), X1, Y(2 * TM - 1), { stroke: 'var(--v4-gold)', 'stroke-width': 1.8, 'stroke-dasharray': '8 5' });
    tx(X1 - 6, Y(2 * TM - 1) - 9, '切线 斜率 2', { 'text-anchor': 'end', fill: 'var(--v4-gold)' });

    /* 曲线 s = t² */
    var d = '', t, s;
    for (i = 0; i <= 44; i++) {
      t = TM * i / 44; s = t * t;
      d += (i ? 'L' : 'M') + X(t).toFixed(1) + ' ' + Y(s).toFixed(1);
    }
    ctx.el('path', { d: d, fill: 'none', stroke: 'var(--v4-accent)', 'stroke-width': 2.2, 'stroke-linejoin': 'round' }, layer);

    /* 当前滑杆对应的割线（虚线行军，作呼吸） */
    off = (state.t * 26) % 15;
    sec(m, { stroke: 'var(--v4-seal)', 'stroke-width': 2.6, 'stroke-dasharray': '9 7', 'stroke-dashoffset': -off });
    /* A(1,1) 与 B(1+Δt, (1+Δt)²) */
    ctx.el('circle', { cx: X(1), cy: Y(1), r: 4.6, fill: 'var(--v4-accent)' }, layer);
    tx(X(1) - 8, Y(1) + 18, 'A(1, 1)', { 'text-anchor': 'end', fill: 'var(--v4-accent)' });
    var tb = 1 + state.dt;
    ctx.el('circle', { cx: X(tb), cy: Y(tb * tb), r: 5, fill: 'var(--v4-seal)' }, layer);

    /* 图例兼当前值 */
    tx(X0 + 22, 74, '当前：Δt = ' + ctx.num(state.dt, 3) + '  →  斜率 ' + ctx.num(m, 3),
      { fill: 'var(--v4-seal)', 'font-size': 12 });
    tx(X0 + 22, 100, 'Δt = 1  →  斜率 3', {});
    tx(X0 + 22, 118, 'Δt = 0.1  →  2.1', {});
    tx(X0 + 22, 136, 'Δt = 0.01  →  2.001', {});
    tx(X0 + 22, 154, '切线  →  2', { fill: 'var(--v4-gold)' });

    if (out) out.textContent = state.dt.toFixed(3);
    ctx.read('<span>Δ<i>t</i> = ' + ctx.num(state.dt, 3) + ' · 割线斜率 = 2 + Δ<i>t</i> = <b>' + ctx.num(m, 3) +
      '</b> · 与切线差 ' + ctx.num(state.dt, 3) + '（切线斜率 2，永远差一个 Δ<i>t</i>）</span>');
    ctx.say('Δ<i>t</i> = ' + ctx.num(state.dt, 3) + ' · 斜率 ' + ctx.num(m, 3));
  }

  var bar = ctx.q('.lab-controls');
  if (!bar) {
    bar = document.createElement('div');
    bar.className = 'lab-controls';
    bar.innerHTML = '<div class="ctrl"><label for="lt-s">时间间隔 Δ<i>t</i>（对数刻度） <output id="lt-o">0.1</output></label>' +
      '<input id="lt-s" type="range" min="0" max="1" step="0.005" value="0.5"></div>' +
      '<div class="readout" data-readout></div>';
    var foot = ctx.q('.v4-lab-foot') || ctx.q('.lab-foot');
    if (foot) ctx.root.insertBefore(bar, foot); else ctx.root.appendChild(bar);
  }

  input = ctx.q('#lt-s');
  out = ctx.q('#lt-o');
  if (input) {
    onIn = function () {
      state.dt = Math.pow(10, -2 + 2 * parseFloat(input.value));
      draw();
    };
    input.addEventListener('input', onIn);
    state.dt = Math.pow(10, -2 + 2 * parseFloat(input.value));
  }

  draw();

  return {
    state: state,
    start: function () { draw(); },
    pause: function () { draw(); },
    step: function (dt) { state.t = state.t + dt; draw(); },
    reset: function () { state.t = 0; draw(); },
    destroy: function () {
      if (input && onIn) input.removeEventListener('input', onIn);
      ctx.clear(layer);
    }
  };
});
