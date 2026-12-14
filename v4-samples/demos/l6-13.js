/* L6-13 demo · 进动逐圈 + 光线偏折读数（无自动播放） */
(function () {
  'use strict';
  var V4 = window.V4;
  V4.ready(function () {
    /* ---------- 水星进动：单步 / 播放 ---------- */
    var pc = V4.q('[data-demo="precession"]');
    var psvg = V4.q('#fig-mercury svg');
    var rot = psvg && psvg.querySelector('g[transform]');
    var pcRead = V4.q('#pc-read');
    var stepBtn = pc && V4.q('[data-pc="play"]', pc);
    var orbit = 0, angle = 0, timer = 0, playing = false;
    var DEG = 1.4387;         /* 每圈显示角：0.1035″ × 5e4 */
    var PER = 0.1035;         /* 每圈角秒 */
    function paintPc() {
      if (rot) rot.setAttribute('transform', 'rotate(' + angle.toFixed(4) + ' 360 190)');
      if (pcRead) pcRead.innerHTML = '第 <b>' + orbit + '</b> 圈　累计 <b>' + (orbit * PER).toFixed(2) + '″</b>　一世纪 <b>43.0″</b>　显示放大 5×10⁴';
      if (stepBtn) { stepBtn.textContent = playing ? '暂停' : '播放'; stepBtn.setAttribute('aria-pressed', playing ? 'true' : 'false'); }
    }
    function step() { orbit++; angle = (angle + DEG) % 360; paintPc(); }
    function stop() { playing = false; clearInterval(timer); paintPc(); }
    if (pc) {
      V4.on(V4.q('[data-pc="play"]', pc), 'click', function () {
        if (V4.reduced) { step(); return; }
        if (playing) { stop(); return; }
        playing = true; paintPc();
        timer = setInterval(step, 560);
      });
      V4.on(V4.q('[data-pc="step"]', pc), 'click', function () { stop(); step(); });
      V4.on(V4.q('[data-pc="reset"]', pc), 'click', function () { stop(); orbit = 0; angle = 0; paintPc(); });
      paintPc();
    }

    /* ---------- 光线偏折：冲击参数 ---------- */
    var df = V4.q('[data-demo="deflect"]');
    var dsvg = V4.q('#fig-deflect svg');
    var mk = dsvg && dsvg.querySelector('circle');
    var bIn = V4.q('#s-b'), bOut = V4.q('#o-b'), dRead = V4.q('#df-read');
    function paintDf() {
      var b = parseFloat(bIn ? bIn.value : 1);
      var a = 1.751 / b;
      var x = 90 + (b - 1) * (570 / 9);
      var y = V4.clamp(300 - a * 137.5, 40, 300);
      if (mk) { mk.setAttribute('cx', x.toFixed(1)); mk.setAttribute('cy', y.toFixed(1)); }
      if (bOut) bOut.textContent = b.toFixed(1);
      if (dRead) dRead.innerHTML = 'b = <b>' + b.toFixed(1) + ' R☉</b>　α = <b>' + a.toFixed(3) + '″</b>　牛顿值 0.876″　GR / 牛顿 = <b>' + (a / 0.876).toFixed(2) + '</b>';
    }
    if (df) {
      V4.on(bIn, 'input', paintDf);
      paintDf();
    }
  });
})();
