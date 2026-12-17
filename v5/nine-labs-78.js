/* Landau V5 homepage: Vol. 7 geometry and Vol. 8 TT polarizations.
 * The SVGs are diagrams; the numerical readouts come from the analytic models.
 */
(function (root) {
  'use strict';
  const RAD = Math.PI / 180;
  const NS = 'http://www.w3.org/2000/svg';
  const INK = '#edf6ff', CYAN = '#80e9ed', GOLD = '#ffd29a', DIM = '#7892ad';
  const normalizeZero = x => Math.abs(x) < 1e-12 ? 0 : x;
  const bounded = (x, min, max, fallback) => Number.isFinite(x) ? Math.max(min, Math.min(max, x)) : fallback;
  const range = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));

  // Identical ideal-sphere assumptions and analytic arc/chord used in L6-05.
  function sphere(radius, degrees) {
    const R = bounded(radius, 1, 8, 4), theta = bounded(degrees, 20, 160, 60) * RAD;
    const point = angle => [Math.sin(angle), 0, Math.cos(angle)];
    return {
      radius: R, degrees: theta / RAD, arc: R * theta, chord: 2 * R * Math.sin(theta / 2),
      innerClearance: R * (1 - Math.cos(theta / 2)),
      path: range(54, u => point(theta * (u - .5)))
    };
  }

  // Normalize h_{+}, h_{×} by an arbitrary small h₀. At fixed z, choose φ = ω(t−z/c).
  // Local detector-frame displacements / h₀ at leading order: δr = (h^TT/2) r₀.
  function tt(mode, degrees) {
    const phase = bounded(degrees, 0, 360, 0);
    const cross = mode === 'cross', w = normalizeZero(Math.cos(phase * RAD));
    const p = cross ? 0 : w, c = cross ? w : 0;
    const along = axis => normalizeZero(.5 * (p * Math.cos(2 * axis * RAD) + c * Math.sin(2 * axis * RAD)));
    const delta = ([x, y]) => [.5 * (p * x + c * y), .5 * (c * x - p * y), 0];
    return {
      mode: cross ? 'cross' : 'plus', phase, plus: p, cross: c, delta,
      x: along(0), y: along(90), diagonal1: along(45), diagonal2: along(-45), z: 0
    };
  }

  const html = (doc, tag, text, className) => {
    const element = doc.createElement(tag);
    if (text) element.textContent = text;
    if (className) element.className = className;
    return element;
  };
  const S = (doc, tag, properties = {}, content) => {
    const el = doc.createElementNS(NS, tag);
    for (const [name, value] of Object.entries(properties)) el.setAttribute(name, String(value));
    if (content) el.textContent = content;
    return el;
  };
  const seg = (doc, a, b, stroke = DIM, width = 1, dash = '') => S(doc, 'line', {
    x1:a[0], y1:a[1], x2:b[0], y2:b[1], stroke, 'stroke-width':width, 'stroke-dasharray':dash, 'stroke-linecap':'round'
  });
  const dot = (doc, at, fill, r = 3) => S(doc, 'circle', {cx:at[0], cy:at[1], r, fill});
  const word = (doc, text, at, fill = INK, anchor = 'middle') => S(doc, 'text', {
    x:at[0], y:at[1], fill, 'text-anchor':anchor, 'font-size':13, 'font-family':'system-ui, sans-serif'
  }, text);
  const trace = (doc, points, stroke, width, dash = '', fill = 'none') => S(doc, 'polyline', {
    points:points.map(p => p.map(v => v.toFixed(2)).join(',')).join(' '),
    fill, stroke, 'stroke-width':width, 'stroke-dasharray':dash, 'stroke-linecap':'round', 'stroke-linejoin':'round'
  });
  const controls = doc => html(doc, 'div', '', 'nineLabControls');
  function svg(doc) {
    return S(doc,'svg',{viewBox:'0 0 340 170','aria-hidden':'true',focusable:'false',class:'nineLabPlot nine78Plot'});
  }
  function button(doc, title, action, pressed) {
    const el = html(doc, 'button', title);
    el.type = 'button';
    if (typeof pressed === 'boolean') el.setAttribute('aria-pressed', String(pressed));
    el.addEventListener('click', action);
    return el;
  }
  function slider(doc, title, min, max, step, initial, unit, apply, announce) {
    const label = html(doc, 'label');
    const input = html(doc, 'input');
    input.type = 'range'; input.min = min; input.max = max; input.step = step; input.value = initial;
    const describe = () => input.setAttribute('aria-valuetext', input.value + unit);
    input.addEventListener('input', () => {describe();apply(Number(input.value));});
    input.addEventListener('change', () => {describe();announce();});
    label.append(html(doc, 'span', title), input); describe();
    return { label, input, describe };
  }
  function measurements(doc, names) {
    const box = html(doc, 'div', '', 'nineLabRead');
    const numbers = names.map(name => {
      const item = html(doc, 'div'), output = html(doc, 'output');
      output.setAttribute('aria-live','off');
      item.append(html(doc, 'span', name), output); box.append(item); return output;
    });
    return {box, numbers};
  }
  function quietStatus(doc) {
    const node = html(doc, 'span', '', 'v5SrOnly');
    node.setAttribute('role', 'status'); return node;
  }

  function sphereDraw(doc, stage, data, oblique) {
    const X0 = 170, Y0 = 89, R = 66;
    const angle = oblique ? 46 * RAD : 0;
    const at = ([x, y, z]) => [X0 + R * x, Y0 - R * (z * Math.cos(angle) - y * Math.sin(angle))];
    const center = [X0, Y0], A = at(data.path[0]), B = at(data.path.at(-1));
    const rim = S(doc, 'circle', {cx:X0,cy:Y0,r:R,fill:'#142a4166',stroke:'#7892ad','stroke-width':1.2});
    const grid = [rim];
    for (const latitude of [-45,0,45]) {
      const f = latitude * RAD;
      grid.push(trace(doc, range(44,u => at([
        Math.cos(f) * Math.cos(2*Math.PI*u), Math.cos(f) * Math.sin(2*Math.PI*u), Math.sin(f)
      ])), '#5e77966f', .9, '2 4'));
    }
    const middle = at([0,0,1]);
    stage.replaceChildren(...grid,
      seg(doc, center, A, '#7892ad', 1, '2 5'),
      seg(doc, center, B, '#7892ad', 1, '2 5'),
      trace(doc, data.path.map(at), CYAN, 3),
      seg(doc, A, B, GOLD, 2.4, '5 4'),
      dot(doc, center, DIM, 2), dot(doc, A, INK), dot(doc, B, INK), dot(doc, middle, CYAN, 2.7),
      word(doc, 'A', [A[0]-9, A[1]-6]), word(doc, 'B', [B[0]+9, B[1]-6]),
      word(doc, '球面实线', [5,23], CYAN, 'start'), word(doc, '弦：穿过内部', [5,42], GOLD, 'start'));
  }
  function mountSphere(host) {
    const doc = host.ownerDocument, stage = svg(doc), measures = measurements(doc,['沿球面的短弧','直穿球体的弦','弧比弦长']);
    const quiet = quietStatus(doc);
    let R = 4, theta = 60, oblique = false, read;
    const announce = () => {quiet.textContent = '短弧 '+read[0]+'；弦 '+read[1]+'；弧比弦长 '+read[2]+'。';};
    const twice = n => n.toFixed(2) + ' km';
    const update = () => {
      const result = sphere(R, theta);
      const difference = result.arc - result.chord;
      read = [twice(result.arc), twice(result.chord), difference >= .1 ? twice(difference) : (difference * 1000).toFixed(1) + ' m'];
      measures.numbers.forEach((out,i) => {out.textContent = read[i];});
      sphereDraw(doc, stage, result, oblique);
    };
    const sliders = controls(doc);
    const a = slider(doc,'两端圆心角',20,160,5,theta,'°',v => {theta=v;update();},announce);
    const r = slider(doc,'球面半径',1,8,1,R,' 公里',v => {R=v;update();},announce);
    sliders.append(a.label,r.label);
    const toolbar = controls(doc);
    const view = button(doc,'斜看球面',() => {oblique=!oblique;view.setAttribute('aria-pressed',String(oblique));update();announce();},false);
    toolbar.append(view,button(doc,'回到 60°、4 km',() => {R=4;theta=60;r.input.value=4;a.input.value=60;r.describe();a.describe();update();announce();}));
    const note = html(doc,'p','示意图按半径 R 归一化。斜看不改变距离；这是理想球面，不是自由落体或时空测地线的模拟。','nineLabNote');
    host.replaceChildren(stage,measures.box,sliders,toolbar,note,quiet);
    update();
  }

  function ttDraw(doc, stage, state) {
    const X0 = 170, Y0 = 86, R = 56, GAIN = .55;
    const at = ([x,y]) => [X0+R*x, Y0-R*y];
    const origin = [X0,Y0], ring = range(52, u => [Math.cos(2*Math.PI*u),Math.sin(2*Math.PI*u)]);
    const deformation = ([x,y]) => {
      const [dx,dy] = state.delta([x,y]);return at([x+GAIN*dx,y+GAIN*dy]);
    };
    const axes = [
      seg(doc,at([-1.45,0]),at([1.45,0]),DIM,1,'2 4'),
      seg(doc,at([0,-1.4]),at([0,1.36]),DIM,1,'2 4')
    ];
    const ext = state.mode === 'cross' ? Math.SQRT1_2 : 1;
    const thick = state.mode === 'cross' ? [[ext,ext],[-ext,ext]] : [[1,0],[0,1]];
    const guides = thick.map(([x,y])=>seg(doc,at([-x,-y]),at([x,y]),GOLD,1.1,'3 6'));
    const markers = range(12,u=>[Math.cos(2*Math.PI*u),Math.sin(2*Math.PI*u)]).slice(0,-1);
    stage.replaceChildren(...axes,...guides,trace(doc,ring.map(at),DIM,1.25,'3 4'),
      trace(doc,ring.map(deformation),CYAN,2.8,'','#509ebb26'),
      ...markers.map(p=>dot(doc,deformation(p),INK,2.5)),
      dot(doc,origin,DIM,2),word(doc,'x',at([1.56,-.04])),word(doc,'y',at([.08,1.31])),
      word(doc,'虚线：未受扰动', [5,20], DIM, 'start'),word(doc,'波沿 +z', [334,20], INK, 'end'),
      word(doc,'朝向你', [334,37], DIM, 'end'));
  }
  const strain = value => (value > 0 ? '+' : value < 0 ? '−' : '') + Math.abs(value).toFixed(2);
  function mountTT(host) {
    const doc=host.ownerDocument, stage=svg(doc), measures=measurements(doc,['x / y','+45° / −45°','纵向 z']);
    const quiet=quietStatus(doc), switches=controls(doc), phases=controls(doc);
    let mode='plus', phase=0, read;
    const announce = () => {
      quiet.textContent = (mode==='plus'?'加型':'叉型')+'。x 与 y：'+read[0]+'；两个斜轴：'+read[1]+'；以参考应变 h₀ 为单位。纵向：不变。';
    };
    const update = () => {
      const state=tt(mode,phase);
      read=[strain(state.x)+' / '+strain(state.y),strain(state.diagonal1)+' / '+strain(state.diagonal2),'不变（0）'];
      measures.numbers.forEach((out,i) => {out.textContent=read[i];});
      ttDraw(doc,stage,state);
    };
    const plus=button(doc,'＋ 偏振',()=>set('plus'),true), cross=button(doc,'× 偏振',()=>set('cross'),false);
    function set(next) {mode=next;plus.setAttribute('aria-pressed',String(mode==='plus'));cross.setAttribute('aria-pressed',String(mode==='cross'));update();announce();}
    switches.setAttribute('role','group');switches.setAttribute('aria-label','选择偏振');
    switches.append(plus,cross);
    const shift=slider(doc,'同一截面上的波相位',0,360,5,0,'°',v=>{phase=v;update();},announce);
    phases.append(shift.label,button(doc,'看半周期',()=>{phase=(phase+180)%360;shift.input.value=phase;shift.describe();update();announce();}));
    const note=html(doc,'p','固定 z 的自由落体点环。读数是长度的相对变化，以参考应变 h₀ 为单位。图把形变夸大；这是弱场、远离波源的小环近似，不是天体运动轨迹。','nineLabNote');
    host.replaceChildren(stage,measures.box,switches,phases,note,quiet);
    update();
  }

  const mounted = new WeakSet();
  function mount(doc = root.document) {
    if (!doc) return;
    for (const [number, draw] of [[7,mountSphere],[8,mountTT]]) {
      for (const host of doc.querySelectorAll('[data-nine-lab="'+number+'"]')) {
        if (mounted.has(host)) continue;
        draw(host); mounted.add(host);
        host.setAttribute('data-nine-lab-ready','true');
      }
    }
  }
  const api = Object.freeze({sphere, tt, mount});
  root.LandauNineLabs78 = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root.document?.readyState === 'loading') root.document.addEventListener('DOMContentLoaded',() => mount(),{once:true});
  else mount();
})(globalThis);
