/* L7-03 demo · KG 色散工作点 + 高斯波包演化（无自动播放） */
(function () {
  'use strict';
  var V4 = window.V4;
  function css(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }

  V4.ready(function () {
    /* ---------- 色散图：k 滑块 ---------- */
    var kg = V4.q('[data-demo="kg"]');
    var dyn = V4.q('#kg-dyn');
    var kIn = V4.q('#s-k'), kOut = V4.q('#o-k'), kgRead = V4.q('#kg-read');
    function X(k) { return 84 + (648 - 84) * k / 3; }
    function Y(w) { return 272 - 214 * w / 3.6; }
    function paintKg() {
      if (!kg || !dyn) return;
      var k = parseFloat(kIn.value), w = Math.sqrt(k * k + 1);
      while (dyn.firstChild) dyn.removeChild(dyn.firstChild);
      var g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      dyn.appendChild(g);
      function add(tag, attrs) { var n = document.createElementNS('http://www.w3.org/2000/svg', tag); for (var a in attrs) n.setAttribute(a, attrs[a]); g.appendChild(n); return n; }
      var d = '', j, kk, ww;
      for (j = 0; j <= 120; j++) { kk = 3 * j / 120; ww = Math.sqrt(kk * kk + 1); d += (j ? 'L' : 'M') + X(kk).toFixed(1) + ' ' + Y(ww).toFixed(1) + ' '; }
      add('path', { d: d, fill: 'none', stroke: css('--accent'), 'stroke-width': 2.2 });
      add('line', { x1: 84, y1: 272, x2: 648, y2: Y(3), stroke: css('--gold'), 'stroke-width': 1.3, 'stroke-dasharray': '6 4' });
      add('line', { x1: X(k), y1: 272, x2: X(k), y2: Y(w), stroke: css('--seal'), 'stroke-width': 1, 'stroke-dasharray': '3 3' });
      add('line', { x1: 84, y1: Y(w), x2: X(k), y2: Y(w), stroke: css('--seal'), 'stroke-width': 1, 'stroke-dasharray': '3 3' });
      add('circle', { cx: X(k), cy: Y(w), r: 5, fill: css('--seal') });
      add('text', { x: V4.clamp(X(k) + 8, 90, 600), y: V4.clamp(Y(w) - 10, 50, 268), fill: css('--ink-3'), 'font-size': 10, 'font-family': 'var(--mono)' }).textContent = 'k = ' + k.toFixed(2);
      if (kOut) kOut.textContent = k.toFixed(2);
      if (kgRead) kgRead.innerHTML = 'm = 1.00　k = <b>' + k.toFixed(2) + '</b>　ω = <b>' + w.toFixed(3) + '</b>　v_ph = ' + (k > .01 ? (w / k).toFixed(3) : '∞') + '　v_g = <b>' + (k / w).toFixed(3) + '</b>';
    }
    if (kg) { V4.on(kIn, 'input', paintKg); paintKg(); }

    /* ---------- 波包：播放 / 暂停 / 单步 ---------- */
    var cv = V4.q('#pkt');
    if (!cv) return;
    var ctx = cv.getContext('2d'), W = 720, H = 300, DPR = Math.min(2, window.devicePixelRatio || 1);
    cv.width = W * DPR; cv.height = H * DPR;
    ctx.scale(DPR, DPR);
    var state = { t: 0, m: 1, k0: 2.2, s0: 1.6, playing: false };
    var read = V4.q('#pk-read'), playBtn = V4.q('[data-pk="play"]'), mIn = V4.q('#s-m'), mOut = V4.q('#o-m');
    var ticker = V4.ticker(function (dt) { state.t += dt * 2.2; paint(); });
    var colors = function () { return { ink: css('--ink'), accent: css('--accent'), gold: css('--gold'), rule: css('--rule'), muted: css('--ink-3') }; };

    function pack(k) {
      var w = Math.sqrt(k * k + state.m * state.m);
      return { w: w, vg: k / w, vp: w / k, sig: state.s0 * Math.sqrt(1 + Math.pow(state.t / (2 * state.m * state.s0 * state.s0), 2)) };
    }
    function paint() {
      var C = colors(), mid = 158, amp = 74, xmin = -14, xmax = 14, pad = 52, i, x, px;
      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = C.rule; ctx.lineWidth = 1;
      for (i = 0; i <= 7; i++) { px = pad + (W - pad - 18) * i / 7; ctx.beginPath(); ctx.moveTo(px, 40); ctx.lineTo(px, 250); ctx.stroke(); }
      ctx.strokeStyle = C.muted; ctx.beginPath(); ctx.moveTo(pad, mid); ctx.lineTo(W - 18, mid); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(pad, 40); ctx.lineTo(pad, 250); ctx.stroke();
      var p = pack(state.k0);
      /* 近似包络 */
      ctx.setLineDash([5, 4]); ctx.strokeStyle = C.accent; ctx.lineWidth = 1.2;
      [-1, 1].forEach(function (sgn) {
        ctx.beginPath();
        for (i = 0; i <= 160; i++) {
          x = xmin + (xmax - xmin) * i / 160; px = pad + (W - pad - 18) * i / 160;
          var env = Math.exp(-Math.pow(x - p.vg * state.t, 2) / (4 * p.sig * p.sig));
          var yy = mid + sgn * amp * env;
          if (i) ctx.lineTo(px, yy); else ctx.moveTo(px, yy);
        }
        ctx.stroke();
      });
      ctx.setLineDash([]);
      /* 场 */
      ctx.beginPath();
      for (i = 0; i <= 320; i++) {
        x = xmin + (xmax - xmin) * i / 320; px = pad + (W - pad - 18) * i / 320;
        var e2 = Math.exp(-Math.pow(x - p.vg * state.t, 2) / (4 * p.sig * p.sig));
        var psi = e2 * Math.cos(state.k0 * x - p.w * state.t);
        var y2 = mid - amp * psi;
        if (i) ctx.lineTo(px, y2); else ctx.moveTo(px, y2);
      }
      ctx.strokeStyle = C.ink; ctx.lineWidth = 1.8; ctx.stroke();
      /* 群速度标记 */
      var cx = pad + (W - pad - 18) * (p.vg * state.t - xmin) / (xmax - xmin);
      if (cx > pad && cx < W - 18) {
        ctx.beginPath(); ctx.moveTo(cx, 40); ctx.lineTo(cx, 250);
        ctx.setLineDash([2, 5]); ctx.strokeStyle = C.gold; ctx.lineWidth = 1; ctx.stroke(); ctx.setLineDash([]);
      }
      if (read) read.innerHTML = 't = <b>' + state.t.toFixed(1) + '</b>　m = <b>' + state.m.toFixed(1) + '</b>　v_g = <b>' + p.vg.toFixed(3) + '</b>　v_ph = ' + p.vp.toFixed(3) + '　包络宽度 ' + (2 * p.sig).toFixed(1);
      if (mOut) mOut.textContent = state.m.toFixed(1);
      if (playBtn) { playBtn.textContent = state.playing ? '暂停' : '播放'; playBtn.setAttribute('aria-pressed', state.playing ? 'true' : 'false'); }
    }
    function start() { if (V4.reduced) { state.t += .4; paint(); return; } state.playing = true; ticker.start(); paint(); }
    function stop() { state.playing = false; ticker.stop(); paint(); }
    V4.on(playBtn, 'click', function () { if (state.playing) stop(); else start(); });
    V4.on(V4.q('[data-pk="step"]'), 'click', function () { stop(); state.t += .5; paint(); });
    V4.on(V4.q('[data-pk="reset"]'), 'click', function () { stop(); state.t = 0; paint(); });
    V4.on(mIn, 'input', function () { state.m = parseFloat(mIn.value); paint(); });
    document.addEventListener('v4:theme', function () { paintKg && paintKg(); paint(); });
    paint();
  });
})();
