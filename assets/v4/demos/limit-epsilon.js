/* L1-01 · ε-N 精度带与起点：带子一收，N 就往右退
   复用页面已有 #q1/#q2/#q3 模式按钮、#s-eps 滑杆、#o-eps 输出、#eps-read 读数。
   state = {t, eps, N, mode}；N = ⌈1/ε⌉，mode ∈ inv | osc | alt。 */
LD_LAB.register('limit-epsilon', function (ctx) {
  'use strict';
  var svg = ctx.svg;
  var layer = ctx.el('g', {}, svg);
  var X0 = 96, X1 = 656, Y0 = 236, Y1 = 44, V0 = -1.25, V1 = 2, NMAX = 40;
  var state = { t: 0, eps: 0.1, N: 10, mode: 'inv' };
  var input = null, out = null, readEl = null, btns = [], onEps = null, MODE = { q1: 'inv', q2: 'osc', q3: 'alt' };

  function X(n) { return X0 + (n - 1) / (NMAX - 1) * (X1 - X0); }
  function Y(v) { return Y0 - (v - V0) / (V1 - V0) * (Y0 - Y1); }
  function mix(o, a) { for (var k in a) o[k] = a[k]; return o; }
  function ln(x1, y1, x2, y2, a) {
    return ctx.el('line', mix({ x1: x1, y1: y1, x2: x2, y2: y2 }, a), layer);
  }
  function tx(x, y, s, a) {
    return ctx.el('text', mix({ x: x, y: y, text: s, 'font-size': 11, fill: 'var(--v4-text-3)' }, a), layer);
  }
  function L() { return state.mode === 'osc' ? 1 : 0; }
  function a(n) {
    if (state.mode === 'inv') return 1 / n;
    if (state.mode === 'osc') return 1 + (n % 2 ? -1 : 1) / n;
    return n % 2 ? -1 : 1;
  }

  function draw() {
    ctx.clear(layer);
    var eps = state.eps, N = state.N, l = L(), n, v, yA = Y(l + eps), yB = Y(l - eps);
    /* 精度带 */
    ctx.el('rect', { x: X0, y: yA, width: X1 - X0, height: yB - yA, fill: 'var(--v4-accent-soft)' }, layer);
    ln(X0, yA, X1, yA, { stroke: 'var(--v4-accent)', 'stroke-width': 1, 'stroke-dasharray': '4 4' });
    ln(X0, yB, X1, yB, { stroke: 'var(--v4-accent)', 'stroke-width': 1, 'stroke-dasharray': '4 4' });
    /* 轴 */
    ln(X0, Y0, X1, Y0, { stroke: 'var(--v4-text-3)', 'stroke-width': 1 });
    ln(X0, Y0, X0, Y1, { stroke: 'var(--v4-text-3)', 'stroke-width': 1 });
    for (n = 1; n <= NMAX; n += 10) tx(X(n), Y0 + 16, String(n), { 'text-anchor': 'middle' });
    tx(X1, Y0 + 16, 'n', { 'text-anchor': 'end', fill: 'var(--v4-text-2)' });
    tx(X0 - 8, Y(l) + 4, ctx.num(l, 0), { 'text-anchor': 'end', fill: 'var(--v4-accent)' });
    tx(X1 - 4, yA - 6, 'L + ε', { 'text-anchor': 'end', fill: 'var(--v4-accent)' });
    tx(X1 - 4, yB + 14, 'L − ε', { 'text-anchor': 'end', fill: 'var(--v4-accent)' });

    /* 起点 N */
    var xn = X(Math.min(N, NMAX));
    ln(xn, Y1, xn, Y0, { stroke: 'var(--v4-gold)', 'stroke-width': 1.6, 'stroke-dasharray': '6 4' });
    tx(xn + 5, Y1 + 12, 'N = ' + N, { fill: 'var(--v4-gold)', 'font-size': 11.5 });

    /* 点列 */
    for (n = 1; n <= NMAX; n++) {
      v = a(n);
      ctx.el('circle', {
        cx: X(n), cy: Y(v), r: 2.6,
        fill: Math.abs(v - l) < eps ? 'var(--v4-accent)' : 'var(--v4-seal)'
      }, layer);
    }
    /* 扫描环：看得见“逐项看”的动作 */
    var nc = 1 + Math.floor(state.t * 6 % NMAX);
    ctx.el('circle', { cx: X(nc), cy: Y(a(nc)), r: 6.4, fill: 'none', stroke: 'var(--v4-gold)', 'stroke-width': 1.2 }, layer);

    var cnt = 0;
    for (n = N + 1; n <= NMAX; n++) if (Math.abs(a(n) - l) < eps) cnt++;
    var head = 'ε = ' + eps.toFixed(2) + ' · N = ⌈1/ε⌉ = ' + N + ' · ';
    if (readEl) {
      if (state.mode === 'alt') {
        readEl.innerHTML = '<span>' + head + '<b>无极限</b>：任取 N 仍有项在带外（带内 ' + cnt + ' 项）——(−1)ⁿ 只在 ±1 之间跳</span>';
      } else {
        readEl.innerHTML = '<span>' + head + '带内项数 <b>' + cnt + '</b>（n > N 全部落在带内，L = ' + ctx.num(l, 0) + '）</span>';
      }
    }
    if (out) out.textContent = eps.toFixed(2);
    ctx.say('ε = ' + eps.toFixed(2) + ' · N = ' + N + ' · ' + (state.mode === 'alt' ? '无极限' : '带内 ' + cnt + ' 项'));
  }

  function setMode(m) {
    state.mode = m;
    btns.forEach(function (b) {
      var on = MODE[b.id] === m;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      /* 页面兼容层里 --page 被映射成 transparent，按下态的字会看不见，这里补回对比度 */
      b.style.color = on ? 'var(--v4-accent-ink)' : 'var(--v4-text-2)';
      b.style.background = on ? 'var(--v4-accent)' : 'transparent';
    });
    draw();
  }

  btns = ctx.qa('#q1, #q2, #q3');
  if (btns.length) {
    var seg = btns[0].parentNode;
    seg.style.display = 'inline-flex';
    seg.style.alignItems = 'stretch';
    seg.style.alignSelf = 'center';
    seg.style.flex = '0 0 auto';
    seg.style.borderRadius = 'var(--v4-r-ctl)';
    seg.style.overflow = 'hidden';
  }
  btns.forEach(function (b) {
    b.style.whiteSpace = 'nowrap';
    b.style.padding = '7px 11px';
    b.style.fontSize = '12px';
    b.__lt = function () { setMode(MODE[b.id]); };
    b.addEventListener('click', b.__lt);
  });
  if (!btns.length) state.mode = 'inv';

  input = ctx.q('#s-eps');
  out = ctx.q('#o-eps');
  readEl = ctx.q('#eps-read');
  if (input) {
    onEps = function () {
      state.eps = parseFloat(input.value);
      state.N = Math.ceil(1 / state.eps - 1e-9);
      draw();
    };
    input.addEventListener('input', onEps);
    state.eps = parseFloat(input.value) || 0.1;
    state.N = Math.ceil(1 / state.eps - 1e-9);
  }

  setMode(state.mode);

  return {
    state: state,
    start: function () { draw(); },
    pause: function () { draw(); },
    step: function (dt) { state.t = state.t + dt; draw(); },
    reset: function () { state.t = 0; draw(); },
    destroy: function () {
      if (input && onEps) input.removeEventListener('input', onEps);
      btns.forEach(function (b) { if (b.__lt) b.removeEventListener('click', b.__lt); });
      ctx.clear(layer);
    }
  };
});
