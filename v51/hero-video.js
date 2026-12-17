/* Landau V5.1 · 首屏背景影片实验
   只有桌面、非省流、非系统低动态时才给 video 设 src 并自动播放；
   窄屏、省流、低动态一律停在静态图，连视频字节都不下载。
   滚动只决定“播/停”，不做逐帧 scrub。 */
(function () {
  'use strict';
  var home = document.getElementById('home');
  if (!home) return;
  var videos = [].slice.call(home.querySelectorAll('video.v51Loop'));
  if (!videos.length) return;

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var narrow = window.matchMedia('(max-width: 767.98px)');
  var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  var saveData = !!(conn && conn.saveData);
  var meta = document.querySelector('meta[name=landau-release]');
  var release = meta ? meta.content : '';
  var items = [], queued = false;

  /* 编解码守卫：给不认 H.264 的内核（部分 WebKit 构建）设 src 会直接崩溃，
     这类内核继续停在静态海报上，表现与低动态降级一致。 */
  var canH264 = (function () {
    try {
      var probe = document.createElement('video');
      if (!probe.canPlayType) return true;
      return probe.canPlayType('video/mp4; codecs="avc1.42E01E"') !== '';
    } catch (e) { return true; }
  })();

  function version(path) { return path.split('?')[0] + (release ? '?release=' + release : ''); }
  function allowed() {
    return canH264 && !reduced.matches && !narrow.matches && !saveData && !document.hidden && !home.hidden;
  }
  /* 提前四分之一屏起播：交叉淡入时进入的那一层已经是影片，而不是“图片忽然活过来”。 */
  function inView(el) {
    if (!el) return false;
    var r = el.getBoundingClientRect(), h = window.innerHeight;
    return r.top < h * 1.25 && r.bottom > -h * 0.25;
  }
  /* poster 优先用影片首帧导出的 webp（与本条 mp4 首帧逐像素同源），
     没有配才退回图层里 <img> 的同一张原图（命中缓存、不新增字节）。
     两者都只在真正要播时才写进 DOM，窄屏 / 省流 / 低动态一个字节都不下。 */
  function arm(item) {
    if (item.armed) return;
    item.armed = true;
    var layer = item.video.parentElement;
    var img = layer && layer.querySelector('img');
    var poster = item.video.dataset.loopPoster
      ? version(item.video.dataset.loopPoster)
      : (img ? (img.currentSrc || img.src) : '');
    if (poster) item.video.poster = poster;
    item.video.src = version(item.video.dataset.loopSrc);
  }

  videos.forEach(function (video) {
    video.addEventListener('playing', function () { video.dataset.playing = 'true'; });
    video.addEventListener('pause', function () { delete video.dataset.playing; });
    video.addEventListener('error', function () {
      delete video.dataset.playing;
      /* 深空素材解码失败时退回旧程序化循环；再失败就静止图，绝不黑屏。 */
      var fb = video.dataset.loopFallback;
      if (fb && video.dataset.loopFallbackUsed !== 'true') {
        video.dataset.loopFallbackUsed = 'true';
        video.src = version(fb);
        var p = video.play();
        if (p && p.catch) p.catch(function () {});
      }
    });
    items.push({
      video: video,
      section: document.getElementById(video.dataset.loopFor || ''),
      armed: false
    });
  });

  function tick() {
    queued = false;
    var enabled = allowed();
    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      var layer = item.video.parentElement;
      var shown = !layer || layer.getAttribute('data-journey-visible') !== 'false';
      if (enabled && shown && inView(item.section)) {
        arm(item);
        if (item.video.paused) {
          var p = item.video.play();
          if (p && p.catch) p.catch(function () {});
        }
      } else if (!item.video.paused) {
        item.video.pause();
      }
    }
  }
  function schedule() {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(tick);
  }
  /* 滚动停稳后再判一次：journey 会在自己的 rAF 里才写 data-journey-visible，
     只跟 scroll 事件会漏掉“一次性跳转 / hash 直达”这种没有后续事件的情形。 */
  var settle = 0;
  function onScroll() {
    schedule();
    window.clearTimeout(settle);
    settle = window.setTimeout(schedule, 260);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('hashchange', onScroll);
  window.addEventListener('pageshow', onScroll);
  document.addEventListener('visibilitychange', schedule);
  if (reduced.addEventListener) reduced.addEventListener('change', schedule);
  if (narrow.addEventListener) narrow.addEventListener('change', schedule);
  if (conn && conn.addEventListener) conn.addEventListener('change', function () { saveData = !!conn.saveData; schedule(); });

  /* 首屏静帧先出：等 load 之后再让影片入场，不抢 LCP。 */
  if (document.readyState === 'complete') onScroll();
  else window.addEventListener('load', onScroll, { once: true });
})();
