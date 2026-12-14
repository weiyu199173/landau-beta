/* L1-05 · 图 1-10：斜率在增，还是斜率在减（左格 y=x²、右格 y=−x²，与页面同一套双格）
   state = {t, x0, fp, fpp}；x0 由滑杆给出（切点），t 让一条重影切线在切点两侧来回走。
   左格 f′ = 2x0、f″ = 2 > 0；右格 f′ = −2x0、f″ = −2 < 0。 */
LD_LAB.register('concavity-sign', function (ctx) {
  'use strict';
  var n = ctx.num, svg = ctx.svg;
  var stat = ctx.q('g.scene') || ctx.q('g.plot');
  if (stat) stat.setAttribute('display', 'none');
  var layer = ctx.el('g', {}, svg);
  var T = 46, B = 244, YH = 2.75;
  var panels = [
    { l: 46, r: 336, s: 1, tag: 'f″ = 2 > 0', note: '斜率在增' },
    { l: 384, r: 674, s: -1, tag: 'f″ = −2 < 0', note: '斜率在减' }
  ];
  var state = { t: 0, x0: -0.8, fp: -1.6, fpp: 2 };
  var inX, oX, bar, onX;

  function X(p, v) { return p.l + (v + 1.6) / 3.2 * (p.r - p.l); }
  function Y(v) { return B - (v + YH) / (2 * YH) * (B - T); }
  function tx(px, py, s, c, an) {
    ctx.el('text', {
      x: px, y: py, text: s, fill: c || 'var(--v4-text-2)', 'font-size': 11,
      'font-family': 'var(--v4-font-sans)', 'text-anchor': an || 'start'
    }, layer);
  }
  function ln(a, b, c, d, col, w, da, op) {
    var o = { x1: a, y1: b, x2: c, y2: d, stroke: col, 'stroke-width': w || 1 };
    if (da) o['stroke-dasharray'] = da;
    if (op) o['stroke-opacity'] = op;
    ctx.el('line', o, layer);
  }
  /* 切线画多长：既不越出本格上下边，也不伸出本格左右边 */
  function half(x0, y0, k, want) {
    var lim = Math.min(want, Math.max(0.2, 1.55 - Math.abs(x0)));
    if (Math.abs(k) > 1e-6) lim = Math.min(lim, (YH - 0.12 - Math.abs(y0)) / Math.abs(k));
    return Math.max(0.12, lim);
  }
  function tangent(p, x0, k, y0, want, col, w, da, op) {
    var l = half(x0, y0, k, want);
    ln(X(p, x0 - l), Y(y0 - k * l), X(p, x0 + l), Y(y0 + k * l), col, w, da, op);
  }

  function draw() {
    var x0 = state.x0, i, j, p, q, k, xg, yg, d, px, py, open;
    state.fp = 2 * x0;
    state.fpp = 2;
    ctx.clear(layer);

    for (i = 0; i < 2; i++) {
      p = panels[i];
      q = p.s;
      ln(X(p, -1.6), Y(0), X(p, 1.6), Y(0), 'var(--v4-text-3)', 1);
      ln(X(p, 0), T, X(p, 0), B, 'var(--v4-text-3)', 1);

      /* 曲线 y = ±x²：越出上下边界的段就断开，不画到框外 */
      d = '';
      open = false;
      for (j = 0; j <= 120; j++) {
        px = -1.6 + 3.2 * j / 120;
        py = Y(q * px * px);
        if (py >= T && py <= B) {
          d += (open ? 'L ' : 'M ') + X(p, px).toFixed(1) + ' ' + py.toFixed(1);
          open = true;
        } else { open = false; }
      }
      ctx.el('path', { d: d, fill: 'none', stroke: 'var(--v4-accent)', 'stroke-width': 2.2 }, layer);

      /* 切点处的切线；f′ 的值沿法向推开，不压在线上 */
      k = 2 * q * x0;
      tangent(p, x0, k, q * x0 * x0, 1.05, 'var(--v4-gold)', 1.6, '6 4');
      ctx.el('circle', { cx: X(p, x0), cy: Y(q * x0 * x0), r: 4.6, fill: 'var(--v4-seal)' }, layer);
      var ddx = X(p, x0 + 1) - X(p, x0), ddy = Y(q * x0 * x0 + k) - Y(q * x0 * x0);
      var dl = Math.sqrt(ddx * ddx + ddy * ddy) || 1, sg = q > 0 ? 1 : -1;
      tx(X(p, x0) - sg * ddy / dl * 16, Y(q * x0 * x0) + sg * ddx / dl * 16 + 4,
        'f′ = ' + n(k, 2), 'var(--v4-gold)', 'middle');

      /* 重影切线：随 t 在切点两侧来回走，看斜率往大变还是往小变 */
      xg = x0 + 0.5 * Math.sin(state.t * 1.3);
      if (xg > 1.42) xg = 1.42;
      if (xg < -1.42) xg = -1.42;
      k = 2 * q * xg;
      yg = q * xg * xg;
      tangent(p, xg, k, yg, 0.32, 'var(--v4-accent)', 1.2, '2 3', '.6');
      ctx.el('circle', { cx: X(p, xg), cy: Y(yg), r: 3, fill: 'var(--v4-accent)', 'fill-opacity': '.65' }, layer);

      tx((p.l + p.r) / 2, 30, p.tag, 'var(--v4-gold)', 'middle');
      tx(p.l + 4, B + 22, p.note, 'var(--v4-seal)');
      tx(p.r - 4, B + 22, q > 0 ? '向上弯（下凸）' : '向下弯（上凸）', 'var(--v4-text-3)', 'end');
      tx(p.l + 4, B - 8, 'y = ' + (q > 0 ? '' : '−') + 'x²', 'var(--v4-accent)');
      tx(p.r - 4, T - 4, 'x₀ = ' + n(x0, 1), 'var(--v4-text-2)', 'end');
    }

    ctx.read('x₀=<b>' + n(x0, 1) + '</b> f′=<b>' + n(2 * x0, 2) + '</b> f″=<b>2 &gt; 0</b>' +
      ' → 左格 y=x² 在这点附近<b>下凸</b>（向上弯）；右格 f″=−2&lt;0，同一位置附近上凸');
    ctx.say('x₀ = ' + n(x0, 1) + ' · 左格 f′ = ' + n(2 * x0, 2) + ' · f″ = 2');
    if (oX) oX.textContent = n(x0, 1);
  }

  bar = document.createElement('div');
  bar.className = 'lab-controls';
  bar.innerHTML =
    '<div class="ctrl"><label for="s-x0">切点位置 <i>x₀</i> <output id="o-x0">−0.8</output></label>' +
    '<input id="s-x0" type="range" min="-1.4" max="1.4" step="0.1" value="-0.8"></div>' +
    '<div class="readout" data-readout></div>';
  var foot = ctx.q('.v4-lab-foot') || ctx.q('.lab-foot');
  if (foot && foot.parentNode === ctx.root) ctx.root.insertBefore(bar, foot);
  else ctx.root.appendChild(bar);
  inX = ctx.q('#s-x0');
  oX = ctx.q('#o-x0');

  onX = function () { state.x0 = parseFloat(inX.value); draw(); };
  if (inX) { inX.addEventListener('input', onX); state.x0 = parseFloat(inX.value); }
  draw();

  return {
    state: state,
    start: function () { draw(); },
    pause: function () { draw(); },
    step: function (dt) { state.t = state.t + dt; draw(); },
    reset: function () {
      state.t = 0; state.x0 = -0.8;
      if (inX) inX.value = '-0.8';
      draw();
    },
    destroy: function () {
      if (inX && onX) inX.removeEventListener('input', onX);
      ctx.clear(layer);
      if (stat) stat.removeAttribute('display');
      if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
    }
  };
});
