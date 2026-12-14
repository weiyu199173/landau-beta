/* L0-02 · 目标高度与上抛曲线的交点（复用页面已有 #s-h 滑杆与 #toss-read 读数）
   state = {t, H}；时钟只用 LD_LAB，固定步长 0.05 s。 */
LD_LAB.register('toss-heights', function (ctx) {
  'use strict';
  var svg = ctx.svg;
  var layer = ctx.q('#fig-toss-heights-dynamic') || ctx.el('g', {}, svg);
  var x0 = 70, x1 = 660, y0 = 280, y1 = 40, TMAX = 4.4, HMAX = 25;
  var state = { t: 0, H: 15 };

  function X(t) { return x0 + t / TMAX * (x1 - x0); }
  function Y(h) { return y0 - h / HMAX * (y0 - y1); }
  function disc() { return 400 - 20 * state.H; }

  function draw() {
    ctx.clear(layer);
    var y = Y(state.H);
    ctx.el('line', {
      x1: x0, y1: y, x2: x1, y2: y,
      stroke: 'var(--v4-gold)', 'stroke-width': 1.4, 'stroke-dasharray': '7 5'
    }, layer);
    ctx.el('text', {
      x: x0 + 6, y: y - 8, class: 'mathlabel', fill: 'var(--v4-gold)',
      text: 'H = ' + ctx.num(state.H, 1) + ' m'
    }, layer);

    var d = disc();
    var read = ctx.q('#toss-read');
    if (d > 1e-9) {
      var r = Math.sqrt(d);
      var t1 = (20 - r) / 10, t2 = (20 + r) / 10;
      ctx.el('circle', { cx: X(t1), cy: y, r: 5, class: 'dot2' }, layer);
      ctx.el('circle', { cx: X(t2), cy: y, r: 5, class: 'dot2' }, layer);
      ctx.el('text', {
        x: X(t1), y: y + 20, 'text-anchor': 'middle', class: 'mathlabel',
        fill: 'var(--v4-seal)', text: 't = ' + ctx.num(t1, 2) + ' s'
      }, layer);
      ctx.el('text', {
        x: X(t2), y: y - 12, 'text-anchor': 'middle', class: 'mathlabel',
        fill: 'var(--v4-seal)', text: 't = ' + ctx.num(t2, 2) + ' s'
      }, layer);
      if (read) {
        read.innerHTML = 'Δ = <b>' + ctx.num(d, 0) + '</b> · ' +
          (state.H < 1e-9 ? 't = 0 出手、t = 4 s 落地'
            : '两个时刻 t = ' + ctx.num(t1, 2) + ' s、' + ctx.num(t2, 2) + ' s');
      }
    } else if (Math.abs(d) <= 1e-9) {
      ctx.el('circle', { cx: X(2), cy: y, r: 5, class: 'dot2' }, layer);
      ctx.el('text', {
        x: X(2), y: y - 12, 'text-anchor': 'middle', class: 'mathlabel',
        fill: 'var(--v4-seal)', text: 't = 2 s（顶点）'
      }, layer);
      if (read) read.innerHTML = 'Δ = <b>0</b> · 只有一个时刻 t = 2 s';
    } else {
      ctx.el('text', {
        x: (x0 + x1) / 2, y: y - 10, 'text-anchor': 'middle', class: 'lbl',
        fill: 'var(--v4-seal)', text: '目标线悬空，无交点'
      }, layer);
      if (read) read.innerHTML = 'Δ = <b>' + ctx.num(d, 0) + '</b> · 无实根：球最高 20 m';
    }

    /* 小球：沿同一条曲线走，停在哪一刻就画在哪 */
    var tb = Math.min(state.t, 4);
    var hb = 20 * tb - 5 * tb * tb;
    ctx.el('circle', { cx: X(tb), cy: Y(hb), r: 6, fill: 'var(--v4-accent)' }, layer);
    ctx.el('text', {
      x: X(tb), y: Y(hb) - 12, 'text-anchor': 'middle', class: 'mathlabel',
      fill: 'var(--v4-accent)', text: ctx.num(tb, 2) + ' s · ' + ctx.num(hb, 1) + ' m'
    }, layer);
    ctx.say('t = ' + ctx.num(state.t, 2) + ' s · H = ' + ctx.num(state.H, 1) + ' m');
  }

  var input = ctx.q('#s-h');
  if (input) {
    input.addEventListener('input', function () {
      state.H = parseFloat(input.value);
      var out = ctx.q('#o-h');
      if (out) out.textContent = ctx.num(state.H, 1);
      draw();
    });
    state.H = parseFloat(input.value) || 15;
  }
  draw();

  return {
    state: state,
    start: function () { draw(); },
    pause: function () { draw(); },
    step: function (dt) {
      state.t = state.t + dt;
      if (state.t > 4 + 1e-9) state.t = 0;
      draw();
    },
    reset: function () { state.t = 0; draw(); },
    destroy: function () { ctx.clear(layer); }
  };
});
