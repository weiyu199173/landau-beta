(function (root) {
  'use strict';

  // Pure models: t is elapsed model time in SI seconds, not frame time.
  const C = 299792458; // exact, m/s
  const ink = Object.freeze({
    grid: '#536c84', teal: '#5de3f5', blue: '#8cadff', amber: '#ffc778',
    rose: '#ff94c2', white: '#eef5ff', mint: '#7ee4b1', violet: '#cfb1ff'
  });
  const O = Object.freeze([0, 0, 0]);
  const X = Object.freeze([1, 0, 0]);
  const RAY = Object.freeze([0.6, 0.48, 0.64]); // norm 1, visible in a front projection
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const finite = (n, fallback) => Number.isFinite(n) ? n : fallback;
  const vector = (direction, r) => direction.map(c => c * r);
  const metric = (label, value, unit) => ({ label, value, unit });
  const line = (a, b, color, width = 1, dashed = false) => ({
    points: [a, b], color, width, dashed
  });
  const point = (at, label, color, radius = 4) => ({ at, label, color, radius });
  const seconds = (t, duration) => clamp(finite(t, 0), 0, duration);
  const timed = (events, t) => events.slice().sort((a, b) => a[0] - b[0])
    .filter(([eventTime]) => eventTime <= t).map(([, label]) => label);
  const fmt = (n, digits = 2) => n.toFixed(digits);

  const LIGHT_DURATION = 6.25;
  const LIGHT_WIDTH = 0.2; // emission duration in s
  function pulseSegment(lines, points, t, distance, direction, label, color) {
    // Diagram uses light-seconds, so in vacuum a pulse travels one axis unit/s.
    const add = (lo, hi, reflected) => {
      if (hi > lo) lines.push(line(
        vector(direction, lo), vector(direction, hi), color, reflected ? 3 : 5, reflected
      ));
    };
    add(Math.max(0, t - LIGHT_WIDTH), Math.min(distance, t), false);
    add(Math.max(0, 2 * distance - t), Math.min(distance, 2 * distance - t + LIGHT_WIDTH), true);
    if (t >= 0 && t < distance) points.push(point(vector(direction, t), label + '·去程前缘', color, 3));
    if (t >= distance && t < 2 * distance) points.push(point(
      vector(direction, 2 * distance - t), label + '·回波前缘', color, 3
    ));
  }

  const light = {
    title: '真空光脉冲：先收光，后收到回波',
    hypothesis: '真空中，发射器和两台探测器在同一个惯性系静止。光在 t=0 沿两个方向发出，在探测器处理想地立即反射。',
    prediction: '甲固定在 1 光秒处。先猜乙移到 2 光秒时，乙什么时候首次收光，原点什么时候首次收到乙的回波？再转镜头，看看读数会不会变。',
    limits: '空间坐标以光秒计，发射历时 0.2 s。两条直线是理想相互独立的光路；实线彩段为去程，虚线彩段为回程。点和线宽放大以便看清，不代表仪器尺寸、光束宽度、光强或波形。改距离会重算实验。',
    duration: LIGHT_DURATION,
    step: 0.05,
    spaceUnit: '光秒',
    axisLabels: ['x / 光秒', 'y / 光秒', 'z / 光秒'],
    bounds: { min: [-0.25, -0.25, -0.25], max: [1.96, 1.68, 2.08] },
    params: [
      { id: 'distance', label: '乙与发射器的实际距离', unit: '光秒', min: 0.5, max: 3, step: 0.05, value: 2 }
    ],
    sample(time, params = {}) {
      const t = seconds(time, LIGHT_DURATION);
      const d = clamp(finite(params && params.distance, 2), 0.5, 3);
      const paths = [
        { distance: 1, direction: X, label: '甲', color: ink.teal },
        { distance: d, direction: RAY, label: '乙', color: ink.amber }
      ];
      const lines = [], points = [point(O.slice(), '原点·发射与收回波', ink.white, 5)];
      const milestones = [[0, '0 s · 原点开始发射两个光脉冲']];
      for (const path of paths) {
        const { distance, direction, label, color } = path;
        const target = vector(direction, distance);
        lines.push(line(O.slice(), target, ink.grid));
        points.push(point(target, '探测器' + label + (t >= distance ? ' · 已收光' : ' · 等待收光'), color));
        pulseSegment(lines, points, t, distance, direction, label, color);
        milestones.push([distance, fmt(distance) + ' s · ' + label + '首次收光并立即反射']);
        milestones.push([2 * distance, fmt(2 * distance) + ' s · 原点首次收到来自' + label + '的回波']);
      }

      return {
        lines, points, events: timed(milestones, t),
        metrics: [
          metric('甲距发射器', 1, '光秒'), metric('乙距发射器', d, '光秒'),
          metric('甲首次收光时刻', 1, 's'), metric('乙首次收光时刻', d, 's'),
          metric('原点首次收到甲的回波', 2, 's'), metric('原点首次收到乙的回波', 2 * d, 's')
        ]
      };
    }
  };

  const Q_DENSITY = 2; // C/m³ in the packet rest frame
  const L0 = 10; // proper length in m
  const AREA = 1; // square cross-section m², transverse to motion
  const Q_TOTAL = Q_DENSITY * L0 * AREA;
  const LEFT_START = -12; // x of rear face at t=0 in lab
  const BOX_IN = 0, BOX_OUT = 4; // lab x, in m
  const NANO = 1e9;
  const CHARGE_DURATION = 280e-9;
  const xyz = (x, y, z) => [x, y, z];

  function prism(lines, l, r, color, dashed, width = 1, closeRight = true) {
    const ring = x => [xyz(x, -.5, -.5), xyz(x, .5, -.5), xyz(x, .5, .5), xyz(x, -.5, .5)];
    const a = ring(l), b = ring(r);
    lines.push({ points: [...a, a[0]], color, width, dashed });
    if (l !== r) {
      if (closeRight) lines.push({ points: [...b, b[0]], color, width, dashed });
      for (let i = 0; i < 4; i += 1) lines.push(line(a[i], b[i], color, width, dashed));
    }
  }

  function planes(l,r,color) {
    if (r <= l) return [];
    const face = x => [[x,-.5,-.5],[x,.5,-.5],[x,.5,.5],[x,-.5,.5]];
    const a=face(l), b=face(r), surfaces=[a,b];
    for(let i=0;i<4;i++) surfaces.push([a[i],a[(i+1)%4],b[(i+1)%4],b[i]]);
    return surfaces.map(points=>({points,color}));
  }

  const charge = {
    title: '运动电荷团：整团守恒，不等于盒内不变',
    hypothesis: '同号电荷团在固有系静止、均匀，固有长度 10 m，固有密度 2 C/m³，横截面 1 m²。在实验室它以 +x 匀速穿过 x=0 至 4 m 的固定盒。几何图是实验室同一 t 的截面。',
    prediction: '速度设为 0.60c。先猜电荷团左端依次在 −6、−2、+2 m 时，固定盒内有多少电荷？再对照整团电量、流入和流出，说明为什么盒内变化不违反守恒。',
    limits: '理想连续电荷与平直匀速运动，略去团自身的电场、力、辐射和相互作用。盒是虚拟观察区域，不是障碍物。按实验室时间算固定盒的电量；固有系的读数在各自同时截面获得，不把该盒当作在固有系也固定。速度改动重算另一次匀速实验。边界取通过后瞬间的电流。离开画框不等于电荷消失。',
    duration: CHARGE_DURATION,
    step: 1e-9,
    timeDisplayScale: NANO,
    timeDisplayUnit: 'ns',
    playbackDuration: 14,
    spaceUnit: 'm',
    initialView:{yaw:17,pitch:29,zoom:1.75},
    axisLabels: ['x', 'y', 'z'],
    coordinateNote:'青色入口、粉色出口，琥珀色是电荷团，绿色亮区是盒内重叠。',
    bounds: { min: [-13, -1, -1], max: [17, 1, 1] },
    params: [
      { id: 'beta', label: '电荷团速度 v/c', unit: '', min: 0.2, max: 0.9, step: 0.05, value: 0.6 }
    ],
    sample(time, params = {}) {
      const t = seconds(time, CHARGE_DURATION);
      const beta = clamp(finite(params && params.beta, 0.6), 0.2, 0.9);
      const gamma = 1 / Math.sqrt(1 - beta * beta);
      const velocity = beta * C;
      const labLength = L0 / gamma;
      const labDensity = gamma * Q_DENSITY;
      const left = LEFT_START + velocity * t;
      const right = left + labLength;
      const overlapL = Math.max(left, BOX_IN), overlapR = Math.min(right, BOX_OUT);
      const qBox = labDensity * AREA * Math.max(0, overlapR - overlapL);

      const front0 = LEFT_START + labLength;
      const enterStart = (BOX_IN - front0) / velocity, enterEnd = (BOX_IN - LEFT_START) / velocity;
      const exitStart = (BOX_OUT - front0) / velocity, exitEnd = (BOX_OUT - LEFT_START) / velocity;
      const qRate = labDensity * velocity * AREA / NANO; // C/ns
      const inflow = t >= enterStart && t < enterEnd ? qRate : 0;
      const outflow = t >= exitStart && t < exitEnd ? qRate : 0;
      const entered = labDensity * AREA * clamp(right - BOX_IN, 0, labLength);
      const escaped = labDensity * AREA * clamp(right - BOX_OUT, 0, labLength);

      const lines = [line(xyz(-12, 0, 0), xyz(16, 0, 0), ink.grid, 1, true)];
      const points = [
        point(xyz(BOX_IN, -.5, 0), '固定盒入口 · 0 m', ink.teal, 3),
        point(xyz(BOX_OUT, -.5, 0), '固定盒出口 · 4 m', ink.rose, 3)
      ];
      const faces=planes(BOX_IN,BOX_OUT,'rgba(148,190,255,.09)');
      prism(lines, BOX_IN, BOX_OUT, ink.blue, true);
      // The viewport is a lab window. Keeping its extent fixed makes distance comparisons meaningful.
      // At high beta, once the charge visibly clears the box it can leave this window; its measured coordinates remain actual.
      if (left < 16) {
        const visibleRight = Math.min(right, 16);
        prism(lines, left, visibleRight, ink.amber, false, 2, right <= 16);
        faces.push(...planes(left,visibleRight,'rgba(255,181,91,.16)'));
        points.push(point(xyz(left, .5, 0), '电荷团左端', ink.amber, 3));
        if (right <= 16) points.push(point(xyz(right, .5, 0), '电荷团右端', ink.amber, 3));
      }
      if (overlapR > overlapL) {
        prism(lines, overlapL, overlapR, ink.mint, false, 3);
        faces.push(...planes(overlapL,overlapR,'rgba(103,246,193,.18)'));
      }
      if (inflow) lines.push(line(xyz(-.6, 0, 0), xyz(.6, 0, 0), ink.teal, 4));
      if (outflow) lines.push(line(xyz(3.4, 0, 0), xyz(4.6, 0, 0), ink.rose, 4));

      return {
        lines, points, faces,
        events: timed([
          [enterStart, fmt(enterStart * NANO) + ' ns · 前缘到入口，开始流入'],
          [exitStart, fmt(exitStart * NANO) + ' ns · 前缘到出口，开始流出'],
          [enterEnd, fmt(enterEnd * NANO) + ' ns · 后缘离开入口，流入结束'],
          [exitEnd, fmt(exitEnd * NANO) + ' ns · 后缘离开出口，盒内清空']
        ], t),
        metrics: [
          metric('实验室：电荷团左端 x', left, 'm'), metric('实验室：电荷团右端 x', right, 'm'),
          metric('实验室：固定盒内电量', qBox, 'C'),
          metric('实验室：入口流入率（向内为正）', inflow, 'C/ns'),
          metric('实验室：出口流出率（向外为正）', outflow, 'C/ns'),
          metric('实验室：盒内电量变化率（流入−流出）', inflow - outflow, 'C/ns'),
          metric('实验室：累计流入电荷', entered, 'C'), metric('实验室：累计流出电荷', escaped, 'C'),
          metric('洛伦兹因子 γ', gamma, ''),
          metric('实验室同一 t：整团长度', labLength, 'm'),
          metric('实验室同一 t：整团密度', labDensity, 'C/m³'),
          metric('实验室同一 t：整团电量', labDensity * labLength * AREA, 'C'),
          metric('固有系同一 t′：整团长度', L0, 'm'),
          metric('固有系同一 t′：整团密度', Q_DENSITY, 'C/m³'),
          metric('固有系同一 t′：整团电量', Q_TOTAL, 'C'),
          // For the two lab-simultaneous endpoint events, Δt' = -γ v Δx/c².
          metric('实验室同时测的两端事件：固有系 t′右−t′左', -gamma * beta * labLength / C * NANO, 'ns')
        ]
      };
    }
  };

  const models = Object.freeze({ 'L5-01': light, 'L4-15': charge });
  root.LandauSpacetimeModels = Object.assign(root.LandauSpacetimeModels || {}, models);
  if (typeof module === 'object' && module.exports) module.exports = models;
})(typeof window === 'object' ? window : globalThis);
