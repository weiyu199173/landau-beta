/* 第四版共享壳 · 首帧状态（同步，放在 head 中，防闪烁）
   读取：localStorage['v4.mode'] / ['v4.nav']
   写入：<html data-v4-mode="night|day" data-v4-nav="expanded|collapsed">
   约定：无效值一律回落到默认（深色 + 目录展开），不抛错。 */
(function (w, d) {
  'use strict';
  var r = d.documentElement;
  function read(key, allow, fallback) {
    try {
      var v = localStorage.getItem(key);
      return allow.indexOf(v) > -1 ? v : fallback;
    } catch (e) { return fallback; }
  }
  r.setAttribute('data-v4-mode', read('v4.mode', ['night', 'day'], 'night'));
  r.setAttribute('data-v4-nav', read('v4.nav', ['expanded', 'collapsed'], 'expanded'));
  try {
    if (w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      r.setAttribute('data-v4-reduced', 'true');
    }
  } catch (e) {}
})(window, document);
