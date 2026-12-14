/* L7-03 · Klein–Gordon 色散：ω = √(k²+m²)（m = 1），v_ph = ω/k、v_g = k/ω
   复用页面已有 #s-k 滑杆、#o-k 输出、#kg-read 读数与 #kg-dyn 动态层。
   state = {t, k, omega, vp, vg}；v_g = k/ω 恒成立，v_ph·v_g = 1。 */
LD_LAB.register('kg-dispersion', function (ctx) {
  'use strict';
  var layer = ctx.q('#kg-dyn') || ctx.el('g', {}, ctx.svg);
  var state = { t: 0, k: 1.5, omega: 0, vp: 0, vg: 0 };
  var input = ctx.q('#s-k'), out = ctx.q('#o-k'), readEl = ctx.q('#kg-read'), onIn = null;

  function X(k) { return 84 + 188 * k; }
  function Y(w) { return 272 - 59.4 * w; }
  function mix(o, a) { for (var k in a) o[k] = a[k]; return o; }
  var LAY = layer;
  function tx(x, y, s, a, p) {
    return ctx.el('text', mix({ x: x, y: y, text: s, 'font-size': 11, fill: 'var(--v4-text-3)' }, a), p || LAY);
  }

  function draw() {
    ctx.clear(layer);
    var k = state.k, w = Math.sqrt(k * k + 1), vp = w / k, vg = k / w, i, d = '';
    /* 零质量光锥 ω = k */
    ctx.el('line', {
      x1: X(0), y1: Y(0), x2: X(3), y2: Y(3),
      stroke: 'var(--v4-gold)', 'stroke-width': 1.4, 'stroke-dasharray': '7 5'
    }, layer);
    /* 双曲线（画到 ω ≤ 3.16，落在画布内） */
    for (i = 0; i <= 90; i++) {
      var kk = 3 * i / 90;
      d += (i ? 'L' : 'M') + X(kk).toFixed(1) + ' ' + Y(Math.sqrt(kk * kk + 1)).toFixed(1);
    }
    ctx.el('path', { d: d, fill: 'none', stroke: 'var(--v4-accent)', 'stroke-width': 2.4, 'stroke-linejoin': 'round' }, layer);

    /* 工作点与准线 */
    var px = X(k), py = Y(w);
    ctx.el('line', { x1: px, y1: Y(0), x2: px, y2: py, stroke: 'var(--v4-text-3)', 'stroke-width': 1, 'stroke-dasharray': '4 4' }, layer);
    ctx.el('line', { x1: 84, y1: py, x2: px, y2: py, stroke: 'var(--v4-text-3)', 'stroke-width': 1, 'stroke-dasharray': '4 4' }, layer);
    /* 切线：斜率 dω/dk = k/ω = v_g */
    var sl = vg * 59.4 / 188, dx = 46;
    ctx.el('line', {
      x1: px - dx, y1: py + dx * sl, x2: px + dx, y2: py - dx * sl,
      stroke: 'var(--v4-seal)', 'stroke-width': 1.6
    }, layer);
    tx(px + dx - 4, py - dx * sl - 8, '斜率 = v_g', { 'text-anchor': 'end', fill: 'var(--v4-seal)' });
    /* 相速度：原点到工作点的连线斜率 */
    ctx.el('line', { x1: X(0), y1: Y(0), x2: px, y2: py, stroke: 'var(--v4-accent)', 'stroke-width': 1, opacity: '.45' }, layer);
    ctx.el('circle', { cx: px, cy: py, r: 5, fill: 'var(--v4-seal)' }, layer);
    ctx.el('circle', { cx: px, cy: py, r: 9 + 3 * Math.sin(state.t * 3), fill: 'none', stroke: 'var(--v4-seal)', 'stroke-width': 1, opacity: '.4' }, layer);

    state.omega = w;
    state.vp = vp;
    state.vg = vg;
    state.k = k;
    if (out) out.textContent = k.toFixed(2);
    if (readEl) {
      readEl.innerHTML = '<span><i>k</i> = ' + k.toFixed(2) + ' · ω = √(k²+1) = <b>' + w.toFixed(3) +
        '</b> · v<sub>ph</sub> = ω/k = ' + vp.toFixed(3) + '（&gt;1，不是信号速度）· v<sub>g</sub> = k/ω = <b>' +
        vg.toFixed(3) + '</b>（&lt;1）· v<sub>ph</sub>·v<sub>g</sub> = ' + (vp * vg).toFixed(3) + '</span>';
    }
    ctx.say('k = ' + ctx.num(k, 2) + ' · ω = ' + ctx.num(w, 3) + ' · v_ph = ' + ctx.num(vp, 3) + ' · v_g = ' + ctx.num(vg, 3));
  }

  function set(k) {
    if (!(k > 0.02)) k = 0.02;
    state.k = k;
    draw();
  }

  if (input) {
    onIn = function () { set(parseFloat(input.value)); };
    input.addEventListener('input', onIn);
    set(parseFloat(input.value));
  } else {
    set(1.5);
  }

  return {
    state: state,
    start: function () { draw(); },
    pause: function () { draw(); },
    step: function (dt) { state.t = state.t + dt; draw(); },
    reset: function () {
      state.t = 0;
      if (input) input.value = '1.5';
      set(input ? parseFloat(input.value) : 1.5);
    },
    destroy: function () {
      if (input && onIn) input.removeEventListener('input', onIn);
      ctx.clear(layer);
    }
  };
});
