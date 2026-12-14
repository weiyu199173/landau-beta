/* L6-13 · 水星近日点的进动：Δϖ = 6πGM/[a(1−e²)c²] 每圈
   图上把角度放大 5×10⁴ 倍才看得见；a 可调（0.2–1.5 AU），e 固定 0.206。
   state = {t, arcsecPerCentury, dvarpi}；默认 a = 0.387 AU → 43.0″/世纪。 */
LD_LAB.register('precession', function (ctx) {
  'use strict';
  var svg = ctx.svg;
  var CX = 360, CY = 206, A = 140, E = 0.206, B = A * Math.sqrt(1 - E * E);
  var GM = 1476.6, AU = 1.495978707e11, ARCSEC = 206264.81, ORB = 415.2, AMP = 5e4;
  var state = { t: 0, arcsecPerCentury: 43, dvarpi: 5.0207e-7 };
  var input = null, out = null, onIn = null;

  function calc(aAU) {
    var per = 6 * Math.PI * GM / (aAU * AU * (1 - E * E));
    state.dvarpi = per;
    /* 一世纪圈数也随 a 走：T ∝ a^{3/2}，故整体 ∝ a^{−5/2} */
    state.arcsecPerCentury = Math.round(6 * Math.PI * GM / (aAU * AU * (1 - E * E)) *
      ORB * Math.pow(0.387 / aAU, 1.5) * ARCSEC * 10) / 10;
    return per;
  }

  function wipe() {
    var k = svg.childNodes, i;
    for (i = k.length - 1; i >= 0; i--) {
      if (k[i].nodeName !== 'title' && k[i].nodeName !== 'desc') svg.removeChild(k[i]);
    }
  }
  function mix(o, a) { for (var k in a) o[k] = a[k]; return o; }
  var LAY = null;
  function tx(x, y, s, a, p) {
    return ctx.el('text', mix({ x: x, y: y, text: s, 'font-size': 11, fill: 'var(--v4-text-3)' }, a), p || LAY);
  }

  function draw() {
    wipe();
    var per = state.dvarpi, deg = per * AMP * 180 / Math.PI, rad = per * AMP;
    var layer = LAY = ctx.el('g', {}, svg);

    /* 上一圈的长轴方向 */
    ctx.el('line', {
      x1: CX - A - 26, y1: CY, x2: CX + A + 26, y2: CY,
      stroke: 'var(--v4-gold)', 'stroke-width': 1, 'stroke-dasharray': '6 5'
    }, layer);
    tx(CX - A - 12, CY - 9, '上一圈长轴', { 'text-anchor': 'end', fill: 'var(--v4-gold)' });

    /* 推开的楔形：Δϖ（放大后） */
    ctx.el('path', {
      d: 'M' + CX + ' ' + CY + 'L' + (CX - A) + ' ' + CY + 'A' + A + ' ' + A + ' 0 0 0 ' +
        (CX - A * Math.cos(rad)).toFixed(2) + ' ' + (CY - A * Math.sin(rad)).toFixed(2) + 'Z',
      fill: 'var(--v4-seal)', opacity: '.18'
    }, layer);

    /* 本圈轨道（整体转 Δϖ×5×10⁴） */
    var g = ctx.el('g', { transform: 'rotate(' + deg.toFixed(4) + ' ' + CX + ' ' + CY + ')' }, layer);
    ctx.el('ellipse', { cx: CX, cy: CY, rx: A, ry: B, fill: 'none', stroke: 'var(--v4-accent)', 'stroke-width': 2 }, g);
    ctx.el('line', { x1: CX - A, y1: CY, x2: CX + A, y2: CY, stroke: 'var(--v4-gold)', 'stroke-width': 1.2 }, g);
    ctx.el('circle', { cx: CX + A * E, cy: CY, r: 9, fill: 'var(--v4-gold)' }, g);
    tx(CX + A * E + 14, CY + 4, '太阳', { fill: 'var(--v4-gold)' }, g);
    ctx.el('circle', { cx: CX - A, cy: CY, r: 5, fill: 'var(--v4-seal)' }, g);
    tx(CX - A - 8, CY + 16, '近日点', { 'text-anchor': 'end', fill: 'var(--v4-seal)' }, g);

    tx(360, 32, '近日点方向每圈转过 Δϖ = ' + ctx.num(per * ARCSEC, 3) + '″',
      { 'text-anchor': 'middle', 'font-size': 12, fill: 'var(--v4-text-2)' }, layer);
    tx(360, 50, '图上把角度放大 5×10⁴ 倍才看得见：' + ctx.num(deg, 2) + '°；一世纪累积 ' +
      state.arcsecPerCentury.toFixed(1) + '″', { 'text-anchor': 'middle' }, layer);
    tx(360, 366, 'a = ' + ctx.num(parseFloat(input ? input.value : 0.387), 3) + ' AU、e = 0.206（轨道按比例缩放）',
      { 'text-anchor': 'middle' }, layer);

    if (out) out.textContent = ctx.num(parseFloat(input ? input.value : 0.387), 3);
    ctx.read('<span>每圈 Δϖ = <b>' + ctx.num(per * ARCSEC, 3) + '″</b>（' + ctx.num(per * 1e7, 2) + '×10⁻⁷ rad）· 一世纪 <b>' +
      state.arcsecPerCentury.toFixed(1) + '″</b> · 图上放大 5×10⁴ 倍</span>');
    ctx.say('Δϖ = ' + ctx.num(per * ARCSEC, 3) + '″/圈 · ' + state.arcsecPerCentury.toFixed(1) + '″/世纪');
  }

  var bar = ctx.q('.lab-controls');
  if (!bar) {
    var foot = ctx.q('.v4-lab-foot') || ctx.q('.lab-foot');
    bar = document.createElement('div');
    bar.className = 'lab-controls';
    bar.innerHTML = '<div class="ctrl"><label for="mp-s">半长轴 <i>a</i> / AU（e = 0.206） <output id="mp-o">0.387</output></label>' +
      '<input id="mp-s" type="range" min="0.2" max="1.5" step="0.001" value="0.387"></div>' +
      '<div class="readout" data-readout></div>';
    if (foot) ctx.root.insertBefore(bar, foot); else ctx.root.appendChild(bar);
  }
  input = ctx.q('#mp-s');
  out = ctx.q('#mp-o');
  if (input) {
    onIn = function () { calc(parseFloat(input.value)); draw(); };
    input.addEventListener('input', onIn);
  }

  calc(parseFloat(input ? input.value : 0.387));
  draw();

  return {
    state: state,
    start: function () { draw(); },
    pause: function () { draw(); },
    step: function (dt) { state.t = state.t + dt; draw(); },
    reset: function () {
      state.t = 0;
      if (input) { input.value = '0.387'; }
      calc(0.387);
      draw();
    },
    destroy: function () {
      if (input && onIn) input.removeEventListener('input', onIn);
      wipe();
    }
  };
});
