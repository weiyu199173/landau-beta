/* Landau V5.1 Beta · 内页外壳脚本
   默认进入深空夜读、把主题按钮的“去属性=浅色”翻译成显式 light、
   补一个键盘跳转链接、补窄屏品牌可访问名、补平图注标题层级。
   不改正文、公式或交互实验。 */
(function () {
  'use strict';
  var root = document.documentElement;
  var KEY = 'ld-mode';
  function read(k) {
    try { return localStorage.getItem(k); } catch (e) { return null; }
  }
  /* 1. 首帧前定色：默认夜读，只有主动选过日读才走浅色 */
  var saved = read(KEY);
  root.setAttribute('data-mode', saved === 'light' ? 'light' : 'night');

  /* 2. 旧主题按钮用“移除属性”表示浅色；这里补成显式 light，避免闪烁与状态错位 */
  if (window.MutationObserver) {
    new MutationObserver(function () {
      if (!root.hasAttribute('data-mode')) root.setAttribute('data-mode', 'light');
    }).observe(root, { attributes: true, attributeFilter: ['data-mode'] });
  }

  /* 3. 键盘跳转：首个可聚焦元素直达正文 */
  function skip() {
    var main = document.querySelector('main.wrap, main');
    if (!main || document.querySelector('.v51Skip')) return;
    if (!main.id) main.id = 'main';
    var a = document.createElement('a');
    a.className = 'v51Skip';
    a.href = '#' + main.id;
    a.textContent = '跳到正文';
    document.body.insertBefore(a, document.body.firstChild);
  }

  /* 4. 窄屏品牌文字被隐藏，补一个等价的可访问名（不新增可见文字） */
  function brandName() {
    var brand = document.querySelector('.topbar .brand');
    if (!brand || brand.getAttribute('aria-label')) return;
    var name = (brand.textContent || '').replace(/\s+/g, ' ').trim();
    if (name) brand.setAttribute('aria-label', name);
  }

  /* 5. 图注标题是图的标题而不是章节标题：按二级标题暴露，补平 h1→h3 的层级跳级 */
  function figureHeads() {
    var heads = document.querySelectorAll('.lab-head h3');
    for (var i = 0; i < heads.length; i++) {
      if (heads[i].getAttribute('role') === 'heading') continue;
      heads[i].setAttribute('role', 'heading');
      heads[i].setAttribute('aria-level', '2');
    }
  }

  function enhance() {
    skip();
    brandName();
    figureHeads();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', enhance, { once: true });
  } else {
    enhance();
  }
})();
