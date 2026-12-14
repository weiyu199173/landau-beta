/* 第四版 · 演示运行时（N1）
   契约：LD_LAB.register(name, factory)，页面用 <figure data-demo="name"> 挂载；
   factory(ctx) 返回 { start, pause, step(dt), reset, destroy, state }。
   ctx = {root, svg, el, clear, num, q, qa, bindRange, read, say}
   时钟：全场共用一条 rAF；固定步长 0.05 s；离屏 / 隐藏 / 暂停时 rAF 归零；默认不自动播放。 */
(function (w, d) {
  'use strict';
  var STEP = 0.05;
  var SVGNS = 'http://www.w3.org/2000/svg';
  var REG = {}, ALL = [];
  var raf = 0, last = 0, acc = 0, visible = true, hidden = false;
  var stats = { raf: 0, playing: 0 };

  function q(s, r) { return (r || d).querySelector(s); }
  function qa(s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); }
  function el(tag, attrs, parent) {
    var n = d.createElementNS(SVGNS, tag);
    for (var k in attrs) {
      if (k === 'text') n.textContent = attrs[k];
      else n.setAttribute(k, attrs[k]);
    }
    if (parent) parent.appendChild(n);
    return n;
  }
  function clear(n) { if (n) while (n.firstChild) n.removeChild(n.firstChild); }
  function num(v, dp) {
    var s = Number(v).toFixed(dp == null ? 2 : dp);
    if (s.indexOf('.') > -1) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return (s === '-0' ? '0' : s).replace('-', '−');
  }

  /* ---------- 时钟 ---------- */
  function loop(ts) {
    raf = w.requestAnimationFrame(loop);
    stats.raf++;
    var dt = last ? Math.min(0.25, (ts - last) / 1000) : 0;
    last = ts;
    acc += dt;
    var n = 0;
    while (acc >= STEP) {
      ALL.forEach(function (it) { if (it.__on) { it.step(STEP); n++; } });
      acc -= STEP;
    }
    if (!n) acc = Math.min(acc, STEP);
    stats.playing = ALL.filter(function (it) { return it.__on; }).length;
  }
  function run() {
    if (raf || hidden || !visible || !stats.playing) return;
    last = 0; acc = 0;
    raf = w.requestAnimationFrame(loop);
  }
  function stop() {
    if (!raf) return;
    w.cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
  }
  function resumeIfNeeded() {
    if (!hidden && visible && stats.playing) run();
    else stop();
  }

  /* ---------- 挂载 ---------- */
  function mount(root, name) {
    var factory = REG[name];
    if (!factory) return null;
    var svg = q('svg', root);
    var ctx = {
      root: root,
      svg: svg,
      el: el,
      clear: clear,
      num: num,
      q: function (s) { return q(s, root); },
      qa: function (s) { return qa(s, root); },
      bindRange: function (sel, fn) {
        var input = q(sel, root);
        if (!input) return null;
        input.addEventListener('input', function () { fn(parseFloat(input.value)); });
        return input;
      },
      read: function (html) { var r = q('[data-readout]', root) || q('#toss-read', root); if (r) r.innerHTML = html; },
      say: function (text) { var s = q('.ld-status', root); if (s) s.textContent = text; }
    };

    var inst;
    try { inst = factory(ctx); } catch (e) { return null; }
    if (!inst) return null;
    inst.name = name;
    inst.root = root;
    inst.__on = false;
    inst.state = inst.state || { t: 0 };

    var bar = d.createElement('div');
    bar.className = 'ld-bar';
    bar.innerHTML =
      '<button type="button" class="ld-btn ld-play" aria-pressed="false">播放</button>' +
      '<button type="button" class="ld-btn ld-step">单步 0.05 s</button>' +
      '<button type="button" class="ld-btn ld-reset">重置</button>' +
      '<span class="ld-status" role="status" aria-live="polite"></span>';
    var controls = q('.lab-controls', root) || q('.v4-lab-foot', root);
    if (controls) root.insertBefore(bar, controls);
    else root.appendChild(bar);

    var playBtn = q('.ld-play', bar);
    function paint() {
      playBtn.textContent = inst.__on ? '暂停' : '播放';
      playBtn.setAttribute('aria-pressed', inst.__on ? 'true' : 'false');
      root.setAttribute('data-demo-state', inst.__on ? 'playing' : 'paused');
    }
    playBtn.addEventListener('click', function () {
      if (inst.__on) LD.pause(inst);
      else LD.play(inst);
      paint();
    });
    q('.ld-step', bar).addEventListener('click', function () {
      LD.pause(inst);
      inst.step(STEP);
      paint();
    });
    q('.ld-reset', bar).addEventListener('click', function () {
      LD.pause(inst);
      if (inst.reset) inst.reset();
      else inst.step(0);
      paint();
    });

    ALL.push(inst);
    if (root.id) { root.setAttribute('data-demo-ready', '1'); }
    paint();
    return inst;
  }

  var LD = {
    STEP: STEP,
    register: function (name, factory) { REG[name] = factory; },
    get: function (name) {
      var hit = null;
      ALL.forEach(function (it) { if (it.name === name && !hit) hit = it; });
      return hit;
    },
    all: function () { return ALL.slice(); },
    stats: stats,
    play: function (inst) {
      if (inst.__on) return;
      inst.__on = true;
      stats.playing = ALL.filter(function (it) { return it.__on; }).length;
      inst.start && inst.start();
      resumeIfNeeded();
    },
    pause: function (inst) {
      if (!inst.__on) return;
      inst.__on = false;
      stats.playing = ALL.filter(function (it) { return it.__on; }).length;
      inst.pause && inst.pause();
      if (!stats.playing) stop();
    },
    pauseAll: function () { ALL.forEach(function (it) { LD.pause(it); }); },
    destroy: function (name) {
      ALL.slice().forEach(function (it) {
        if (name && it.name !== name) return;
        LD.pause(it);
        it.destroy && it.destroy();
        ALL.splice(ALL.indexOf(it), 1);
      });
    },
    ready: false
  };
  w.LD_LAB = LD;

  function init() {
    qa('[data-demo]').forEach(function (root) {
      var name = root.getAttribute('data-demo');
      if (root.getAttribute('data-demo-ready')) return;
      mount(root, name);
    });
    LD.ready = true;
  }

  d.addEventListener('DOMContentLoaded', function () {
    init();
    if (!w.IntersectionObserver) return;
    var io = new w.IntersectionObserver(function (entries) {
      var any = false;
      entries.forEach(function (e) { e.target.__ldVisible = e.isIntersecting; });
      ALL.forEach(function (it) { if (it.root && it.root.__ldVisible) any = true; });
      visible = any;
      resumeIfNeeded();
    }, { rootMargin: '60px' });
    ALL.forEach(function (it) { if (it.root) { it.root.__ldVisible = false; io.observe(it.root); } });
    LD.__io = io;
  });

  d.addEventListener('visibilitychange', function () {
    hidden = d.hidden;
    resumeIfNeeded();
  });
})(window, document);
