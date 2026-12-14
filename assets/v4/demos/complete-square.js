/* L0-02 · 配方的面积构造：拖动 b，看两条细条与角落小方块怎么长出来
   state = {t, b}；b/2 是细条宽度，角落那块是 (b/2)²。 */
LD_LAB.register('complete-square', function (ctx) {
  'use strict';
  var svg = ctx.svg;
  var parts = ctx.q('#fig-complete-square-parts');
  var outline = ctx.q('#fig-complete-square-outline');
  var U = 44, OX = 190, OY = 52, X0 = 4;
  var state = { t: 0, b: 4, target: 4 };

  /* 控件：一条滑杆 + 一行读数，复用 demo 组件的版式 */
  var bar = ctx.root.querySelector('.lab-controls');
  if (!bar) {
    bar = document.createElement('div');
    bar.className = 'lab-controls';
    bar.innerHTML = '<div class="ctrl"><label for="s-b">一次项系数 <i>b</i> <output id="o-b">4</output></label>' +
      '<input id="s-b" type="range" min="0" max="6" step="0.5" value="4"></div>' +
      '<div class="readout" id="cs-read"></div>';
    var foot = ctx.q('.v4-lab-foot') || ctx.q('.lab-foot');
    if (foot) ctx.root.insertBefore(bar, foot); else ctx.root.appendChild(bar);
  }
  var input = ctx.q('#s-b');

  function label(x, y, text, fill, size, extra) {
    var a = { x: x, y: y, 'text-anchor': 'middle', class: 'mathlabel', fill: fill, 'font-size': size, text: text };
    for (var k in extra || {}) a[k] = extra[k];
    return ctx.el('text', a, parts);
  }

  function draw() {
    var b = state.b, h = b / 2 * U, side = X0 * U;
    ctx.clear(parts);
    ctx.clear(outline);

    ctx.el('rect', { x: OX, y: OY, width: side, height: side, fill: 'var(--v4-accent-soft)', stroke: 'var(--v4-accent)' }, parts);
    label(OX + side / 2, OY + side / 2 + 6, 'x² = 16', 'var(--v4-accent)', 18);

    if (h > 0.5) {
      ctx.el('rect', { x: OX + side, y: OY, width: h, height: side, fill: 'var(--v4-panel-3)', stroke: 'var(--v4-gold)' }, parts);
      ctx.el('rect', { x: OX, y: OY + side, width: side, height: h, fill: 'var(--v4-panel-3)', stroke: 'var(--v4-gold)' }, parts);
      ctx.el('rect', { x: OX + side, y: OY + side, width: h, height: h, fill: 'rgba(255,122,107,.16)', stroke: 'var(--v4-seal)' }, parts);
      if (h > 46) {
        label(OX + side + h / 2, OY + side / 2 + 4, 'b/2·x = ' + ctx.num(X0 * b / 2, 1), 'var(--v4-gold)', 12,
          { transform: 'rotate(-90 ' + (OX + side + h / 2) + ' ' + (OY + side / 2) + ')' });
        label(OX + side / 2, OY + side + h / 2 + 4, 'b/2·x = ' + ctx.num(X0 * b / 2, 1), 'var(--v4-gold)', 12);
        label(OX + side + h / 2, OY + side + h / 2 + 5, '(b/2)² = ' + ctx.num(b * b / 4, 2), 'var(--v4-seal)', 11);
      }
    }

    var outer = side + h;
    ctx.el('rect', {
      x: OX, y: OY, width: outer, height: outer, fill: 'none',
      stroke: 'var(--v4-ink, var(--v4-text))', 'stroke-width': 1.2, 'stroke-dasharray': '4 5', opacity: '.55'
    }, outline);
    ctx.el('text', {
      x: OX + outer / 2, y: OY - 14, 'text-anchor': 'middle', class: 'mathlabel',
      fill: 'var(--v4-text-2)', 'font-size': 13,
      text: 'x + b/2 = ' + ctx.num(X0 + b / 2, 1)
    }, outline);
    ctx.el('line', { x1: OX, y1: OY + 272, x2: OX + outer, y2: OY + 272, stroke: 'var(--v4-text-3)', 'stroke-width': 1 }, outline);
    ctx.el('text', {
      x: OX + outer / 2, y: OY + 268, 'text-anchor': 'middle', class: 'lbl',
      fill: 'var(--v4-text-3)', 'font-size': 12,
      text: '16 + ' + ctx.num(X0 * b, 1) + ' = ' + ctx.num(X0 * X0 + X0 * b, 1)
    }, outline);

    var read = ctx.q('#cs-read');
    if (read) {
      read.innerHTML = '<i>x</i>²+<i>bx</i> = 16 + ' + ctx.num(X0 * b, 1) +
        ' = <b>' + ctx.num(X0 * X0 + X0 * b, 1) + '</b> = (' + ctx.num(X0 + b / 2, 1) + ')² − ' +
        ctx.num(b * b / 4, 2);
    }
    var out = ctx.q('#o-b');
    if (out) out.textContent = ctx.num(b, 1);
    ctx.say('b/2 = ' + ctx.num(b / 2, 1) + ' · 角落 (b/2)² = ' + ctx.num(b * b / 4, 2));
  }

  if (input) {
    input.addEventListener('input', function () {
      state.target = parseFloat(input.value);
      state.t = 9;
      state.b = state.target;
      draw();
    });
    state.target = parseFloat(input.value);
  }
  state.b = state.target;
  draw();

  return {
    state: state,
    start: function () { state.t = 0; state.b = 0; draw(); },
    pause: function () { draw(); },
    step: function (dt) {
      state.t = state.t + dt;
      var k = Math.min(1, state.t / 1.2);
      state.b = state.target * k;
      draw();
    },
    reset: function () { state.t = 0; state.b = 0; draw(); },
    destroy: function () { ctx.clear(parts); ctx.clear(outline); }
  };
});
