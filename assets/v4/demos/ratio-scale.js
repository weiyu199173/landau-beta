/* L0-12 · 图 3-03：三角形放大缩小，三个比值一动不动
   state = {t, s}；s 由滑杆给出，t 只推着斜边上的探针点走。
   边长 3s / 4s / 5s 随 s 变，读数 0.6 / 0.8 / 0.75 恒定——它们量的是角，不是边。 */
LD_LAB.register('ratio-scale', function (ctx) {
  'use strict';
  var svg = ctx.svg;
  var tri = ctx.q('#fig-three-ratios-triangle') || ctx.el('g', {}, svg);
  var bars = ctx.q('#fig-three-ratios-bars') || ctx.el('g', {}, svg);
  var BX = 360, BY = 290, U = 40, DEF = 1, SPAN = 1.6;
  var state = { t: 0, s: DEF };
  var bar = null, input = null, onInput = null;

  function num(v, d) { return ctx.num(v, d); }
  function tex(el, x, y, s, fill, anchor, size) {
    return ctx.el('text', {
      x: x, y: y, 'text-anchor': anchor || 'start', class: 'lbl',
      'font-size': size || 11, fill: fill, text: s
    }, el);
  }

  bar = document.createElement('div');
  bar.className = 'lab-controls';
  bar.innerHTML =
    '<div class="ctrl"><label for="s-scale">整体放大倍数 <i>s</i> <output id="o-scale">1</output></label>' +
    '<input id="s-scale" type="range" min="0.5" max="2" step="0.1" value="1" aria-describedby="ratio-read"></div>' +
    '<div class="readout" id="ratio-read" data-readout></div>';
  var foot = ctx.q('.v4-lab-foot') || ctx.q('.lab-foot');
  if (foot && foot.parentNode === ctx.root) ctx.root.insertBefore(bar, foot);
  else ctx.root.appendChild(bar);
  input = ctx.q('#s-scale');

  /* 一根横条：定长 160 px 的底槽 + 按比值填充的那一段 */
  function barRow(y, name, val, fill) {
    tex(bars, 424, y, name, fill, 'start', 11);
    ctx.el('rect', { x: 424, y: y + 8, width: 160, height: 8, fill: 'var(--v4-panel-3)' }, bars);
    ctx.el('rect', { x: 424, y: y + 8, width: 160 * val, height: 8, fill: fill }, bars);
    tex(bars, 596, y + 17, num(val, 3), fill, 'start', 11);
  }

  function draw() {
    var s = state.s, p = (state.t % SPAN) / SPAN;
    var ax = BX - 4 * s * U, cy = BY - 3 * s * U, r = 52 * s;

    /* 三角形：直角在右下，邻边 4s、对边 3s、斜边 5s */
    ctx.clear(tri);
    ctx.el('path', {
      d: 'M' + ax + ' ' + BY + ' L' + BX + ' ' + BY + ' L' + BX + ' ' + cy + ' Z',
      fill: 'var(--v4-accent-soft)', stroke: 'var(--v4-accent)', 'stroke-width': 1.8
    }, tri);
    ctx.el('path', {
      d: 'M' + (BX - 12) + ' ' + BY + ' L' + (BX - 12) + ' ' + (BY - 12) + ' L' + BX + ' ' + (BY - 12),
      fill: 'none', stroke: 'var(--v4-text-3)', 'stroke-width': 1
    }, tri);
    ctx.el('path', {
      d: 'M' + (ax + r) + ' ' + BY + ' A' + r + ' ' + r + ' 0 0 0 ' + (ax + 0.8 * r) + ' ' + (BY - 0.6 * r),
      fill: 'none', stroke: 'var(--v4-gold)', 'stroke-width': 1.6
    }, tri);
    tex(tri, ax + r * 1.4, BY - r * 0.5 + 5, 'θ ≈ 37°', 'var(--v4-gold)', 'start', 11);
    tex(tri, (ax + BX) / 2, 312, '邻边 ' + num(4 * s, 1), 'var(--v4-text-2)', 'middle', 11);
    tex(tri, BX + 8, (BY + cy) / 2 + 4, '对边 ' + num(3 * s, 1), 'var(--v4-text-2)', 'start', 11);
    tex(tri, (ax + BX) / 2, (BY + cy) / 2 - 14, '斜边 ' + num(5 * s, 1), 'var(--v4-text-2)', 'middle', 11);
    tex(tri, (ax + BX) / 2, 332, '三条边同乘 s = ' + num(s, 1), 'var(--v4-text-3)', 'middle', 10.5);

    /* 斜边上的探针：走到哪儿都还是同一条边 */
    ctx.el('circle', {
      cx: ax + (BX - ax) * p, cy: BY - (BY - cy) * p,
      r: 3.6, fill: 'var(--v4-gold)'
    }, tri);

    /* 三个读数：条长定死，跟 s 无关 */
    ctx.clear(bars);
    barRow(92, 'sin θ = 3/5', 0.6, 'var(--v4-accent)');
    barRow(152, 'cos θ = 4/5', 0.8, 'var(--v4-text-2)');
    barRow(212, 'tan θ = 3/4', 0.75, 'var(--v4-gold)');
    tex(bars, 424, 274, '三角形放大缩小', 'var(--v4-text-2)', 'start', 11);
    tex(bars, 424, 296, '这三个数一个也不变', 'var(--v4-text-2)', 'start', 11);

    ctx.read('三条边的读数 <b>0.6 / 0.8 / 0.75</b> 不变 · 边长 ' + num(3 * s, 1) + ' / ' +
      num(4 * s, 1) + ' / ' + num(5 * s, 1) + '（s = ' + num(s, 1) + '）');
    var out = ctx.q('#o-scale');
    if (out) out.textContent = num(s, 1);
    ctx.say('s = ' + num(s, 1) + ' · 边长 ' + num(3 * s, 1) + '/' + num(4 * s, 1) + '/' +
      num(5 * s, 1) + ' · 比值仍是 0.6 / 0.8 / 0.75');
  }

  onInput = function () {
    state.s = parseFloat(input.value);
    draw();
  };
  if (input) {
    input.addEventListener('input', onInput);
    state.s = parseFloat(input.value);
  }
  draw();

  return {
    state: state,
    start: function () { draw(); },
    pause: function () { draw(); },
    step: function (dt) { state.t = state.t + dt; draw(); },
    reset: function () {
      state.t = 0;
      state.s = DEF;
      if (input) input.value = String(DEF);
      draw();
    },
    destroy: function () {
      if (input && onInput) input.removeEventListener('input', onInput);
      ctx.clear(tri);
      ctx.clear(bars);
      if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
    }
  };
});
