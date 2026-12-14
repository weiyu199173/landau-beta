/* L1-04 · 图 1-08：两条长条，一个小方块（仍是页面的 f=g=x 在 x=2：u=v=2）
   state = {t, du, dv, main, second}；Δu、Δv 由两条滑杆给出，t 只负责轮着高亮三块面积。
   主项 = vΔu + uΔv，二阶小量 = ΔuΔv；总增量 = 主项 + 二阶小量。 */
LD_LAB.register('product-area', function (ctx) {
  'use strict';
  var n = ctx.num, svg = ctx.svg;
  var stat = ctx.q('g.scene') || ctx.q('g.plot');
  if (stat) stat.setAttribute('display', 'none');
  var layer = ctx.el('g', {}, svg);
  var OX = 170, OY = 302, U = 88, SIDE = 176, V = 2, SPAN = 1.6;
  var state = { t: 0, du: 0.4, dv: 0.4, main: 1.6, second: 0.16 };
  var inU, inV, oU, oV, bar, onU, onV;

  function f(x) { return x; }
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

  function draw() {
    var du = state.du, dv = state.dv, main, second, tot, y0, w, hh, cyc;
    main = V * du + V * dv;
    second = du * dv;
    tot = main + second;
    state.main = main;
    state.second = second;
    /* 轮着高亮：0 右条 vΔu、1 上条 uΔv、2 角块 ΔuΔv */
    cyc = Math.floor(state.t / SPAN) % 3;
    ctx.clear(layer);

    w = dv * U;
    hh = du * U;
    y0 = OY - SIDE;
    ctx.el('rect', { x: OX, y: y0, width: SIDE, height: SIDE, fill: 'var(--v4-panel-3)', 'fill-opacity': '.5' }, layer);
    ctx.el('rect', { x: OX, y: y0, width: SIDE, height: SIDE, fill: 'none', stroke: 'var(--v4-text)', 'stroke-width': 1.8 }, layer);
    ctx.el('rect', {
      x: OX + SIDE, y: y0, width: Math.max(w, 0.5), height: SIDE,
      fill: 'var(--v4-accent)', 'fill-opacity': cyc === 0 ? '.45' : '.18',
      stroke: 'var(--v4-accent)', 'stroke-width': cyc === 0 ? 2.4 : 1
    }, layer);
    ctx.el('rect', {
      x: OX, y: y0 - hh, width: SIDE, height: Math.max(hh, 0.5),
      fill: 'var(--v4-seal)', 'fill-opacity': cyc === 1 ? '.4' : '.16',
      stroke: 'var(--v4-seal)', 'stroke-width': cyc === 1 ? 2.4 : 1
    }, layer);
    ctx.el('rect', {
      x: OX + SIDE, y: y0 - hh, width: Math.max(w, 0.5), height: Math.max(hh, 0.5),
      fill: 'var(--v4-gold)', 'fill-opacity': cyc === 2 ? '.75' : '.35',
      stroke: 'var(--v4-gold)', 'stroke-width': cyc === 2 ? 2.4 : 1
    }, layer);

    /* 两条边的刻度：u = 2 加 Δu，v = 2 加 Δv */
    ln(OX, OY + 30, OX + SIDE, OY + 30, 'var(--v4-text-2)', 1.6);
    ln(OX + SIDE, OY + 30, OX + SIDE + w, OY + 30, 'var(--v4-accent)', 3);
    tx(OX + SIDE + w / 2, OY + 48, 'Δu = ' + n(du, 2), 'var(--v4-accent)', 'middle');
    tx(OX + SIDE / 2, OY + 48, 'u = 2', 'var(--v4-text-2)', 'middle');
    ln(OX - 20, y0, OX - 20, OY, 'var(--v4-text-2)', 1.6);
    ln(OX - 20, y0, OX - 20, y0 - hh, 'var(--v4-seal)', 3);
    tx(OX - 26, y0 + SIDE / 2, 'v = 2', 'var(--v4-text-2)', 'end');
    tx(OX - 26, y0 - hh / 2 + 4, 'Δv = ' + n(dv, 2), 'var(--v4-seal)', 'end');

    /* 右侧账本 */
    ctx.el('text', {
      x: 404, y: 128, text: '面积增量 Δ(uv) = ' + n(tot, 3),
      fill: 'var(--v4-text)', 'font-size': 12, 'font-family': 'var(--v4-font-sans)'
    }, layer);
    tx(404, 156, '主项 vΔu = ' + n(V * du, 3), 'var(--v4-accent)');
    tx(404, 180, '主项 uΔv = ' + n(V * dv, 3), 'var(--v4-seal)');
    tx(404, 204, '二阶小量 ΔuΔv = ' + n(second, 3), 'var(--v4-gold)');
    tx(404, 232, '主项合计 = ' + n(main, 3), 'var(--v4-text-2)');
    tx(404, 258, '角块占 ' + n(100 * second / (tot || 1), 1) + '%', 'var(--v4-gold)');
    tx(404, 284, cyc === 0 ? '正在数：vΔu 长条'
      : (cyc === 1 ? '正在数：uΔv 长条' : '正在数：角落那一块'), 'var(--v4-text-3)');

    /* 角块引线 */
    ln(OX + SIDE + w, y0 - hh + hh / 2, 396, y0 - hh + hh / 2, 'var(--v4-gold)', 1, '3 3');

    ctx.read('主项 uΔv+vΔu = <b>' + n(main, 3) + '</b>，二阶小量 ΔuΔv = <b>' + n(second, 3) +
      '</b> · 角块只占总增量的 ' + n(100 * second / (tot || 1), 1) + '%：增量越大它越碍眼');
    ctx.say('Δu = ' + n(du, 2) + ' · Δv = ' + n(dv, 2) + ' · 主项 ' + n(main, 3) + ' + 角块 ' + n(second, 3));
    if (oU) oU.textContent = n(du, 2);
    if (oV) oV.textContent = n(dv, 2);
  }

  bar = document.createElement('div');
  bar.className = 'lab-controls';
  bar.innerHTML =
    '<div class="ctrl"><label for="s-du">横向增量 <i>Δu</i> <output id="o-du">0.4</output></label>' +
    '<input id="s-du" type="range" min="0" max="0.5" step="0.05" value="0.4"></div>' +
    '<div class="ctrl"><label for="s-dv">纵向增量 <i>Δv</i> <output id="o-dv">0.4</output></label>' +
    '<input id="s-dv" type="range" min="0" max="0.5" step="0.05" value="0.4"></div>' +
    '<div class="readout" data-readout></div>';
  var foot = ctx.q('.v4-lab-foot') || ctx.q('.lab-foot');
  if (foot && foot.parentNode === ctx.root) ctx.root.insertBefore(bar, foot);
  else ctx.root.appendChild(bar);
  inU = ctx.q('#s-du');
  inV = ctx.q('#s-dv');
  oU = ctx.q('#o-du');
  oV = ctx.q('#o-dv');

  onU = function () { state.du = parseFloat(inU.value); draw(); };
  onV = function () { state.dv = parseFloat(inV.value); draw(); };
  if (inU) { inU.addEventListener('input', onU); state.du = parseFloat(inU.value); }
  if (inV) { inV.addEventListener('input', onV); state.dv = parseFloat(inV.value); }
  draw();

  return {
    state: state,
    start: function () { draw(); },
    pause: function () { draw(); },
    step: function (dt) { state.t = state.t + dt; draw(); },
    reset: function () {
      state.t = 0; state.du = 0.4; state.dv = 0.4;
      if (inU) inU.value = '0.4';
      if (inV) inV.value = '0.4';
      draw();
    },
    destroy: function () {
      if (inU && onU) inU.removeEventListener('input', onU);
      if (inV && onV) inV.removeEventListener('input', onV);
      ctx.clear(layer);
      if (stat) stat.removeAttribute('display');
      if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
    }
  };
});
