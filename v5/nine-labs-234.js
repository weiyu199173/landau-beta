/* Landau V · 首页卷二、三、四微实验。原生控件 + 离线矢量图，无动画依赖。 */
(function () {
  'use strict';
  const TAU = 2 * Math.PI;
  const W = 640;
  const H = 254;
  const C = { ink: '#081325', grid: '#526787', faint: '#9fb1c8',
    bright: '#f1f6ff', blue: '#71ddff', gold: '#ffd396', lilac: '#d1b8ff' };

  function secant(h) {
    return { a: 1, b: 1 + h, y0: 1, y1: (1 + h) ** 2, slope: h === 0 ? null : 2 + h, tangent: 2 };
  }

  function eccentricAnomaly(mean, e) {
    let estimate = mean;
    for (let i = 0; i < 12; i += 1) {
      const change = (estimate - e * Math.sin(estimate) - mean) / (1 - e * Math.cos(estimate));
      estimate -= change;
      if (Math.abs(change) < 1e-13) break;
    }
    return estimate;
  }

  function orbitPoint(mean, e) {
    const eccentric = eccentricAnomaly(mean, e);
    const b = Math.sqrt(1 - e * e);
    const x = Math.cos(eccentric) - e;
    const y = b * Math.sin(eccentric);
    return { x, y, angle: Math.atan2(y, x) };
  }

  function sweptOrbit(fraction) {
    const e = 0.60;
    const b = Math.sqrt(1 - e * e);
    const arc = (center) => {
      const sample = Array.from({ length: 97 }, (_, i) => orbitPoint(center + TAU * fraction * (i / 96 - 0.5), e));
      const raw = sample[sample.length - 1].angle - sample[0].angle;
      const angularSweep = (raw + TAU) % TAU;
      return { sample, angularSweep, area: Math.PI * b * fraction };
    };
    return { e, b, near: arc(0), far: arc(Math.PI) };
  }

  function partialSquare(x, n) {
    let sum = 0;
    for (let i = 0; i < n; i += 1) {
      const harmonic = 2 * i + 1;
      sum += Math.sin(harmonic * x) / harmonic;
    }
    return 4 * sum / Math.PI;
  }
  function squareStats(n) {
    const last = 2 * n - 1;
    const firstPeakAt = Math.PI / (2 * n);
    const peak = partialSquare(firstPeakAt, n);
    return { last, peak, firstPeakAt, overshootOfJump: (peak - 1) / 2 };
  }

  const fmt = (x, d = 2) => x.toFixed(d).replace(/^-/, '−');
  const signed = (x, d = 2) => (x > 0 ? '+' : '') + fmt(x, d);
  const pct = (x, d = 1) => fmt(100 * x, d) + '%';
  const path = (points) => points.map(([x, y], i) => (i ? 'L' : 'M') + fmtSvg(x) + ' ' + fmtSvg(y)).join(' ');
  const fmtSvg = (x) => Number(x.toFixed(2));
  const line = (x1, y1, x2, y2, color, size = 1, extra = '') =>
    '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 +
    '" stroke="' + color + '" stroke-width="' + size + '" ' + extra + '/>';
  const dot = (x, y, color, r = 6) => '<circle cx="' + x + '" cy="' + y +
    '" r="' + r + '" fill="' + color + '" stroke="' + C.ink + '" stroke-width="2"/>';
  const label = (x, y, words, color = C.bright, anchor = 'middle') =>
    '<text x="' + x + '" y="' + y + '" fill="' + color + '" text-anchor="' + anchor +
    '" font-size="21" font-family="system-ui,sans-serif" paint-order="stroke" stroke="' + C.ink +
    '" stroke-width="3">' + words + '</text>';
  const drawPath = (d, color, width = 2, more = '') => '<path d="' + d + '" fill="none" stroke="' + color +
    '" stroke-width="' + width + '" stroke-linecap="round" stroke-linejoin="round" ' + more + '/>';
  const frame = (d) => '<rect x="1" y="1" width="638" height="252" rx="16" fill="' + C.ink +
    '" fill-opacity=".82" stroke="' + C.grid + '" stroke-opacity=".6"/>' + d;
  const make = (tag, className, words) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (words) el.textContent = words;
    return el;
  };
  const svgPlot = () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.setAttribute('width', '640');
    svg.setAttribute('height', '254');
    svg.style.width = '100%';
    svg.style.height = 'auto';
    svg.style.display = 'block';
    return svg;
  };

  function shell(host, prefix, spec) {
    const intro = make('p', 'nineLabNote', spec.intro);
    const svg = svgPlot();
    const bar = make('div', 'nineLabControls');
    const inputId = prefix + '-input';
    const hintId = prefix + '-hint';
    const descr = make('label', '', spec.control);
    descr.htmlFor = inputId;
    const input = make('input');
    input.type = 'range';
    input.id = inputId;
    input.min = String(spec.range[0]);
    input.max = String(spec.range[1]);
    input.step = String(spec.range[2]);
    input.value = String(spec.range[3]);
    input.setAttribute('aria-describedby', hintId);
    const read = make('p', 'nineLabRead');
    const note = make('p', 'nineLabNote', spec.note);
    note.id = hintId;
    bar.append(descr, input);
    host.append(intro, svg, bar, read, note);
    const update = () => {
      const view = spec.view(Number(input.value));
      svg.innerHTML = view.svg;
      read.textContent = view.read;
      input.setAttribute('aria-valuetext', view.access);
    };
    input.addEventListener('input', update);
    input.addEventListener('change', update);
    update();

    const choices = make('fieldset');
    choices.append(make('legend', '', spec.question));
    const response = make('p', 'nineLabNote');
    response.setAttribute('role', 'status');
    response.setAttribute('aria-atomic', 'true');
    const items = spec.options.map((choice, index) => {
      const button = make('button', '', choice);
      button.type = 'button';
      button.setAttribute('aria-pressed', 'false');
      button.addEventListener('click', () => {
        items.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
        response.textContent = spec.feedback[index];
      });
      choices.append(button);
      return button;
    });
    host.append(choices, response);
  }

  function viewSecant(h) {
    const data = secant(h);
    const x = (v) => 70 + (v + 0.58) * 165;
    const y = (v) => 215 - v * 30;
    const xx = x(1), yy = y(1), bx = x(data.b), by = y(data.y1);
    let d = line(x(-0.55), y(0), x(2.75), y(0), C.faint) +
      line(x(0), y(-0.72), x(0), y(6.45), C.faint);
    [1, 2, 4, 6].forEach((v) => {
      d += line(x(-0.55), y(v), x(2.75), y(v), C.grid, 1, 'stroke-dasharray="3 5"');
    });
    d += label(x(2.91), y(-0.39), 'x') + label(x(0.05), y(6.48), 'y', C.faint, 'start');
    const xs = Array.from({ length: 90 }, (_, i) => -0.5 + i * 3.0 / 89);
    d += drawPath(path(xs.map((v) => [x(v), y(v * v)])), C.blue, 4);
    d += drawPath(path([[-0.5, -2], [2.7, 4.4]].map(([u, v]) => [x(u), y(v)])), C.lilac, 2, 'stroke-dasharray="7 6"');
    if (h !== 0) {
      const points = [Math.min(1, data.b) - 0.15, Math.max(1, data.b) + 0.15];
      d += drawPath(path(points.map((v) => [x(v), y(1 + data.slope * (v - 1))])), C.gold, 3);
      d += dot(bx, by, C.gold) + label(bx + (h > 0 ? 12 : -9), by - 12, 'B', C.gold, h > 0 ? 'start' : 'end');
    }
    d += dot(xx, yy, C.blue) + label(xx - 10, yy + 24, h === 0 ? 'A＝B' : 'A', C.blue, 'end');
    d += label(604, 34, 'y = x²', C.blue, 'end');
    return {
      svg: frame('<svg x="1" y="1" width="638" height="252" overflow="hidden">' + d + '</svg>'),
      read: h === 0 ? 'h = 0：A 与 B 重合，割线斜率无定义；切线斜率 = 2。' :
        'h = ' + signed(h) + '｜B = (' + fmt(data.b) + ', ' + fmt(data.y1) + ')｜割线斜率 = ' + fmt(data.slope) + '｜切线斜率 = 2',
      access: h === 0 ? '零，两点重合，割线斜率无定义，切线斜率二' :
        signed(h) + '，割线斜率 ' + fmt(data.slope) + '，切线斜率二'
    };
  }

  function viewOrbit(percentage) {
    const fraction = percentage / 100;
    const data = sweptOrbit(fraction);
    // Projection is orthographic with one common scale in both axes: areas compare visually 1:1.
    const x = (v) => 400 + v * 124;
    const y = (v) => 127 - v * 124;
    const asScreen = (p) => [x(p.x), y(p.y)];
    function wedge(arc, color) {
      const points = arc.sample.map(asScreen);
      const poly = path([[x(0), y(0)], ...points]) + ' Z';
      return '<path d="' + poly + '" fill="' + color + '" fill-opacity=".19" stroke="' + color +
        '" stroke-width="2" stroke-dasharray="6 4"/>' + drawPath(path(points), color, 3) +
        dot(...points[0], color, 5) + dot(...points[points.length - 1], color, 5);
    }
    let d = line(185, y(0), 470, y(0), C.grid, 1, 'stroke-dasharray="5 6"');
    d += '<ellipse cx="' + x(-data.e) + '" cy="' + y(0) + '" rx="124" ry="' + 124 * data.b +
      '" fill="none" stroke="' + C.faint + '" stroke-width="2"/>';
    d += wedge(data.far, C.blue) + wedge(data.near, C.gold);
    d += dot(x(0), y(0), C.bright, 7) + label(x(0) - 13, y(0) + 35, '力心', C.bright, 'end');
    d += label(40, 80, '远日点', C.blue, 'start') + label(600, 78, '近日点', C.gold, 'end');
    const a1 = fmt(data.near.angularSweep * 180 / Math.PI, 1);
    const a2 = fmt(data.far.angularSweep * 180 / Math.PI, 1);
    const ar = fmt(data.near.area, 3);
    return {
      svg: frame(d),
      read: '两段各经历 ' + percentage + '% 周期｜近端扫角 ' + a1 + '°，远端 ' + a2 + '°｜面积各 ' + ar + ' a²',
      access: '两段各 ' + percentage + '% 周期，近端扫角 ' + a1 + ' 度，远端 ' + a2 +
        ' 度，面积各 ' + ar + ' 倍半长轴平方'
    };
  }

  function viewFourier(terms) {
    const data = squareStats(terms);
    const x = (v) => 320 + v * 87.0;
    const y = (v) => 127 - v * 73;
    const left = x(-Math.PI), right = x(Math.PI);
    let d = line(left, y(0), right, y(0), C.faint) + line(x(0), 24, x(0), 225, C.grid, 1, 'stroke-dasharray="4 5"');
    d += drawPath(path([[left, y(-1)], [x(0), y(-1)], [x(0), y(1)], [right, y(1)]]), C.faint, 2, 'stroke-dasharray="7 5"');
    const values = Array.from({ length: 455 }, (_, i) => -Math.PI + TAU * i / 454);
    d += drawPath(path(values.map((v) => [x(v), y(partialSquare(v, terms))])), C.blue, 4);
    d += dot(x(data.firstPeakAt), y(data.peak), C.gold, 6);
    d += label(left + 7, 239, '−π', C.faint) + label(x(0), 239, '0', C.faint) + label(right - 5, 239, 'π', C.faint);
    d += label(W - 22, y(1) - 12, '+1', C.faint, 'end') + label(W - 22, y(-1) - 12, '−1', C.faint, 'end');
    return {
      svg: frame(d),
      read: terms + ' 项奇次谐波｜最高频率是基频的 ' + data.last + ' 倍｜右侧第一峰 ' + fmt(data.peak, 3) +
        '（超出平台的高度占整个跃变的 ' + pct(data.overshootOfJump) + '）',
      access: terms + ' 项，最高频率为基频 ' + data.last + ' 倍，第一峰 ' + fmt(data.peak, 3) + '，超出平台的高度占整个跃变 ' +
        pct(data.overshootOfJump)
    };
  }

  const specs = {
    2: {
      intro: '把抛物线上两点拉近，找出在 A 点的斜率。',
      control: '调整两点横坐标差 h',
      range: [-1.5, 1.5, 0.05, 1.0],
      note: '蓝曲线是 y = x²，金实线是割线，紫虚线是 A 点切线。h = 0 时只剩切线，不把 0 ÷ 0 当作斜率。',
      view: viewSecant,
      question: 'B 从 A 的左侧靠近时，割线斜率始终比 2 怎样？',
      options: ['小于 2', '等于 2', '大于 2'],
      feedback: ['对。把 h 调到负值：割线斜率是 2 + h，小于 2，并且在靠近时趋向 2。',
        '不等于。两点不重合时 h < 0，故 2 + h 小于 2。', '左侧意味着 h < 0，所以 2 + h 小于 2；从右侧靠近才大于 2。']
    },
    3: {
      intro: '比较同一颗行星在近日点和远日点附近扫过的区域。两段时间永远一样长。',
      control: '每段时间占一个轨道周期的比例',
      range: [3, 24, 1, 10],
      note: '理想中心引力椭圆，偏心率 0.60。白点是力心，a 是轨道半长轴；两个扇区使用同一比例尺。',
      view: viewOrbit,
      question: '经过相同时间，哪一段扫过的面积更大？',
      options: ['近日点段', '两段一样', '远日点段'],
      feedback: ['近日点扫角更大，不代表面积更大：半径较短，刚好补偿。',
        '对。角动量守恒，同一轨道的面积速度不变；拖动时间看两段面积始终相等。',
        '远日点半径更长，但同一时间扫角更小。比较面积，会发现两段一样。']
    },
    4: {
      intro: '只叠加奇数倍频率的正弦波，也能逼近方波。试着把谐波一项项加进去。',
      control: '参与叠加的奇次谐波项数',
      range: [1, 20, 1, 3],
      note: '虚线是理想方波，蓝实线是部分和，金点是跃变右侧的第一峰。两平台间的跃变高度是 2。',
      view: viewFourier,
      question: '项数越来越多，跃变旁第一峰会怎样？',
      options: ['峰值降到平台', '移近跃变，仍高于平台', '峰值无限升高'],
      feedback: ['平台附近更多位置被逼近，但跃变旁第一峰仍略高于平台。',
        '对。偏离的区域变窄，但第一峰超出的高度仍趋近跃变高度的约 9%，这叫吉布斯现象。',
        '不会无限升高；峰值趋向约 1.179，超出 +1 的高度趋向约 0.179。']
    }
  };

  function mount() {
    let index = 0;
    Object.entries(specs).forEach(([key, spec]) => {
      document.querySelectorAll('[data-nine-lab="' + key + '"]').forEach((host) => {
        if (host.dataset.nine234Mounted === 'true') return;
        host.dataset.nine234Mounted = 'true';
        shell(host, 'landau-lab-' + key + '-' + (++index), spec);
      });
    });
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = { secant, eccentricAnomaly, orbitPoint, sweptOrbit, partialSquare, squareStats };
  } else if (typeof document === 'object') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
    else mount();
  }
}());
