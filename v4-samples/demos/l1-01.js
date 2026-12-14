/* L1-01 demo · 割线逼近 + ε-N 精度带（无自动播放） */
(function () {
  'use strict';
  var V4 = window.V4;
  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) if (attrs[k] != null) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function clear(g) { while (g.firstChild) g.removeChild(g.firstChild); }
  function colors() {
    var s = getComputedStyle(document.documentElement);
    return {
      accent: s.getPropertyValue('--accent').trim(),
      red: s.getPropertyValue('--seal').trim(),
      gold: s.getPropertyValue('--gold').trim(),
      ink: s.getPropertyValue('--ink').trim(),
      muted: s.getPropertyValue('--ink-3').trim(),
      rule: s.getPropertyValue('--rule').trim(),
      surface: s.getPropertyValue('--surface').trim()
    };
  }

  function drawSecant(svg) {
    if (!svg) return;
    var C = colors(), L0 = 70, R = 690, T = 30, B = 300;
    var xmin = 0, xmax = 3.2, ymin = 0, ymax = 10.5;
    function X(v) { return L0 + (v - xmin) / (xmax - xmin) * (R - L0); }
    function Y(v) { return B - (v - ymin) / (ymax - ymin) * (B - T); }
    clear(svg);
    var i, j;
    for (i = 1; i <= 6; i++) {
      el('line', { x1: X(i * .5), y1: T, x2: X(i * .5), y2: B, class: 'grid' }, svg);
      el('text', { x: X(i * .5), y: B + 16, class: 'lbl', 'text-anchor': 'middle' }, svg).textContent = (i * .5).toFixed(1);
    }
    for (j = 2; j <= 10; j += 2) {
      el('line', { x1: L0, y1: Y(j), x2: R, y2: Y(j), class: 'grid' }, svg);
      el('text', { x: L0 - 10, y: Y(j) + 4, class: 'lbl', 'text-anchor': 'end' }, svg).textContent = j;
    }
    el('line', { x1: L0, y1: B, x2: R, y2: B, class: 'axis' }, svg);
    el('line', { x1: L0, y1: T, x2: L0, y2: B, class: 'axis' }, svg);
    el('text', { x: R, y: B + 26, class: 'lbl', 'text-anchor': 'end' }, svg).textContent = 't (s)';
    el('text', { x: L0 - 8, y: T - 6, class: 'lbl' }, svg).textContent = 's (m)';
    var d = '', px, t;
    for (px = L0; px <= R; px += 4) { t = xmin + (px - L0) / (R - L0) * (xmax - xmin); d += (px === L0 ? 'M' : 'L') + px.toFixed(1) + ' ' + Y(t * t).toFixed(1) + ' '; }
    el('path', { d: d, fill: 'none', stroke: C.accent, 'stroke-width': 2.2 }, svg);
    el('text', { x: X(2.66), y: Y(7.1), class: 'lbl', style: 'fill:' + C.accent }, svg).textContent = 's = t²';
    el('line', { x1: X(.25), y1: Y(2 * .25 - 1), x2: X(2.9), y2: Y(2 * 2.9 - 1), style: 'stroke:' + C.gold + ';stroke-width:1.3;stroke-dasharray:6 4' }, svg);
    el('text', { x: X(2.42), y: Y(4.0), class: 'lbl', style: 'fill:' + C.gold }, svg).textContent = '切线 k = 2';
    var cuts = [
      { k: 3, dash: '', w: 2, t0: .55, t1: 1.95, txt: 'Δt = 1：k = 3' },
      { k: 2.1, dash: '6 4', w: 1.8, t0: .45, t1: 2.25, txt: 'Δt = 0.1：k = 2.1' },
      { k: 2.001, dash: '2 3', w: 1.6, t0: .35, t1: 2.6, txt: 'Δt = 0.01：k = 2.001' }
    ];
    cuts.forEach(function (c) {
      el('line', { x1: X(c.t0), y1: Y(1 + c.k * (c.t0 - 1)), x2: X(c.t1), y2: Y(1 + c.k * (c.t1 - 1)), style: 'stroke:' + C.red + ';stroke-width:' + c.w + ';stroke-dasharray:' + c.dash }, svg);
    });
    el('circle', { cx: X(1), cy: Y(1), r: 5, fill: C.ink }, svg);
    el('text', { x: X(1) - 9, y: Y(1) + 19, class: 'lbl', 'text-anchor': 'end' }, svg).textContent = '(1, 1)';
  }

  var state = { mode: 'inv', eps: .1, NMAX: 40 };
  var seqs = {
    inv: { L: 0, f: function (n) { return 1 / n; } },
    osc: { L: 1, f: function (n) { return 1 + Math.pow(-1, n) / n; } },
    alt: { L: null, f: function (n) { return Math.pow(-1, n); } }
  };
  var dyn, svgEps, read, out, slider;

  function X(n) { return 64 + (n - 1) / state.NMAX * (690 - 64); }
  function Y(v) { return 246 - (v + 1.6) / 3.4 * (246 - 34); }

  function drawEps() {
    if (!svgEps) return;
    var C = colors(), S = seqs[state.mode], eps = state.eps;
    var N = S.L == null ? null : Math.floor(1 / eps + 1e-9);
    if (out) out.textContent = eps.toFixed(2);
    if (read) {
      if (N == null) read.innerHTML = 'ε = <b>' + eps.toFixed(2) + '</b>　无极限：任意 N 都有点落在带外';
      else {
        var inside = 0, outside = 0, n;
        for (n = 1; n <= state.NMAX; n++) {
          if (Math.abs(S.f(n) - S.L) < eps) { if (n > N) inside++; } else if (n > N) outside++;
        }
        read.innerHTML = 'ε = <b>' + eps.toFixed(2) + '</b>　N = <b>' + N + '</b>　N 后带内 ' + inside + ' 项　N 后带外 ' + outside + ' 项';
      }
    }
    if (!dyn) return;
    clear(dyn);
    /* 带 */
    if (S.L != null) {
      el('rect', { x: 64, y: Y(S.L + eps), width: 626, height: Math.max(1, Y(S.L - eps) - Y(S.L + eps)), fill: C.accent, opacity: .13 }, dyn);
      [S.L + eps, S.L - eps].forEach(function (v) {
        el('line', { x1: 64, y1: Y(v), x2: 690, y2: Y(v), stroke: C.accent, 'stroke-width': 1, 'stroke-dasharray': '3 3', opacity: .7 }, dyn);
      });
      el('line', { x1: 64, y1: Y(S.L), x2: 690, y2: Y(S.L), stroke: C.accent, 'stroke-width': 1, opacity: .35 }, dyn);
    }
    /* 点 */
    for (var n = 1; n <= state.NMAX; n++) {
      var v = S.f(n), inBand = S.L != null && Math.abs(v - S.L) < eps;
      el('circle', { cx: X(n), cy: Y(v), r: 2.7, fill: inBand ? C.accent : C.red, opacity: inBand ? .95 : .8 }, dyn);
    }
    /* N 线 */
    if (N != null) {
      el('line', { x1: X(N), y1: 34, x2: X(N), y2: 246, stroke: C.gold, 'stroke-width': 1.4, 'stroke-dasharray': '5 4' }, dyn);
      el('text', { x: X(N) + 5, y: 46, class: 'lbl', style: 'fill:' + C.gold }, dyn).textContent = 'N = ' + N;
    }
  }

  V4.ready(function () {
    var fig = V4.q('[data-demo="epsn"]');
    if (!fig) return;
    svgEps = V4.q('svg', fig);
    var sec = V4.q('#fig-secant svg');
    drawSecant(sec);
    /* 底图 */
    var C = colors(), i;
    for (i = 10; i <= 40; i += 10) {
      el('line', { x1: X(i), y1: 34, x2: X(i), y2: 246, class: 'grid' }, svgEps);
      el('text', { x: X(i), y: 262, class: 'lbl', 'text-anchor': 'middle' }, svgEps).textContent = i;
    }
    el('line', { x1: 64, y1: 246, x2: 690, y2: 246, class: 'axis' }, svgEps);
    el('line', { x1: 64, y1: 34, x2: 64, y2: 246, class: 'axis' }, svgEps);
    el('text', { x: 690, y: 274, class: 'lbl', 'text-anchor': 'end' }, svgEps).textContent = 'n';
    el('text', { x: 56, y: 26, class: 'lbl' }, svgEps).textContent = 'aₙ';
    el('text', { x: 56, y: Y(0) + 4, class: 'lbl', 'text-anchor': 'end' }, svgEps).textContent = '0';
    dyn = el('g', {}, svgEps);

    read = V4.q('#eps-read');
    out = V4.q('#o-eps');
    slider = V4.q('#s-eps');
    V4.on(slider, 'input', function () { state.eps = parseFloat(slider.value); drawEps(); });
    V4.qa('.seg [data-q]', fig).forEach(function (b) {
      V4.on(b, 'click', function () {
        state.mode = b.getAttribute('data-q');
        V4.qa('.seg [data-q]', fig).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        drawEps();
      });
    });
    drawEps();
    document.addEventListener('v4:theme', function () { drawSecant(sec); drawEps(); });
  });
})();
