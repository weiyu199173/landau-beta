/* L0-10 · 图 2-08：双对数坐标下，幂律 log y = log C − n log r 变成直线
   state = {t, n}；n 是滑杆设的主参数，t 只推着曲线上的探针点走。
   横轴每格 ×10、纵轴每格 ×10，“横走一格、竖降 n 格”就是斜率 −n。 */
LD_LAB.register('loglog-slope', function (ctx) {
  'use strict';
  var svg = ctx.svg;
  var line = ctx.q('#fig-loglog-line') || ctx.el('g', {}, svg);
  var LX0 = 239.1, PERX = 382.6, LY0 = 312, PERY = 95.4, C = 400;
  var LC = Math.log(C) / Math.LN10;
  var RXMIN = -0.4, RXMAX = 1.1, EYMIN = 0, EYMAX = 3, DEF = 2, SPAN = 3;
  var state = { t: 0, n: DEF };
  var bar = null, input = null, onInput = null;

  function X(lr) { return LX0 + lr * PERX; }
  function Y(le) { return LY0 - le * PERY; }
  function num(v, d) { return ctx.num(v, d); }

  bar = document.createElement('div');
  bar.className = 'lab-controls';
  bar.innerHTML =
    '<div class="ctrl"><label for="s-n">幂次 <i>n</i>（E = 400 r<sup>−n</sup>） <output id="o-n">2</output></label>' +
    '<input id="s-n" type="range" min="0.5" max="3" step="0.1" value="2" aria-describedby="log-read"></div>' +
    '<div class="readout" id="log-read" data-readout></div>';
  var foot = ctx.q('.v4-lab-foot') || ctx.q('.lab-foot');
  if (foot && foot.parentNode === ctx.root) ctx.root.insertBefore(bar, foot);
  else ctx.root.appendChild(bar);
  input = ctx.q('#s-n');

  function txt(x, y, s, fill, anchor, size) {
    return ctx.el('text', {
      x: x, y: y, 'text-anchor': anchor || 'start', class: 'lbl',
      'font-size': size || 11, fill: fill, text: s
    }, line);
  }

  function draw() {
    var n = state.n, p = (state.t % SPAN) / SPAN;
    ctx.clear(line);

    /* 直线：log E = log 400 − n log r，只画在图框里 */
    var l1 = Math.max(RXMIN, (LC - EYMAX) / n), l2 = Math.min(RXMAX, LC / n);
    if (l2 > l1) {
      ctx.el('line', {
        x1: X(l1), y1: Y(LC - n * l1), x2: X(l2), y2: Y(LC - n * l2),
        stroke: 'var(--v4-accent)', 'stroke-width': 2.4, 'stroke-linecap': 'round'
      }, line);
    }

    /* 金色直角三角形：横边一个数量级，竖边 n 个数量级 */
    var t1 = Math.min(Math.max(RXMIN, (LC - EYMAX) / n), 0.1);
    var e1 = LC - n * t1, e2 = e1 - n;
    var px1 = X(t1), py1 = Y(e1), px2 = X(t1 + 1), py2 = Y(e1), py3 = Y(e2);
    ctx.el('polyline', {
      points: px1.toFixed(1) + ',' + py1.toFixed(1) + ' ' + px2.toFixed(1) + ',' + py2.toFixed(1) +
        ' ' + px2.toFixed(1) + ',' + py3.toFixed(1),
      fill: 'none', stroke: 'var(--v4-gold)', 'stroke-width': 1.4
    }, line);
    txt((px1 + px2) / 2, py1 - 8, '横走 ×10', 'var(--v4-gold)', 'middle');
    txt(px2 + 7, (py2 + py3) / 2 + 4, '竖降 ' + num(n, 1) + ' 格', 'var(--v4-gold)', 'start');

    /* 1 米处那一点：400 lx */
    ctx.el('circle', { cx: X(0), cy: Y(LC), r: 4, fill: 'var(--v4-gold)' }, line);
    txt(X(0) + 8, Y(LC) - 8, '1 m · 400 lx', 'var(--v4-text-2)', 'start', 10.5);

    /* 探针：沿直线滑，读数给出该点的照度 */
    if (l2 > l1) {
      var lp = l1 + (l2 - l1) * p, r = Math.pow(10, lp), e = LC - n * lp;
      ctx.el('circle', { cx: X(lp), cy: Y(e), r: 4, fill: 'var(--v4-seal)' }, line);
      txt(X(lp) + 7, Y(e) + 15, 'r = ' + num(r, 1) + ' m', 'var(--v4-seal)', 'middle', 10);
    }

    var e10 = C / Math.pow(10, n);
    ctx.read('横走一格、竖降 <b>' + num(n, 1) + '</b> 格，斜率 −' + num(n, 1) +
      ' · 1 m 时 400 lx，10 m 时 <b>' + num(e10, 2) + '</b> lx');
    var out = ctx.q('#o-n');
    if (out) out.textContent = num(n, 1);
    ctx.say('n = ' + num(n, 1) + ' · 双对数斜率 −' + num(n, 1) + ' · 横走一格竖降 ' + num(n, 1) + ' 格');
  }

  onInput = function () {
    state.n = parseFloat(input.value);
    draw();
  };
  if (input) {
    input.addEventListener('input', onInput);
    state.n = parseFloat(input.value);
  }
  draw();

  return {
    state: state,
    start: function () { draw(); },
    pause: function () { draw(); },
    step: function (dt) { state.t = state.t + dt; draw(); },
    reset: function () {
      state.t = 0;
      state.n = DEF;
      if (input) input.value = String(DEF);
      draw();
    },
    destroy: function () {
      if (input && onInput) input.removeEventListener('input', onInput);
      ctx.clear(line);
      if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
    }
  };
});
