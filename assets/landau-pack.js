/* landau-pack.js · 功能包挂载层 v1.0
   统一挂：主题（配色/夜读）、顶栏入口（搜索/符号/笔记）、符号层、笔记层。
   幂等；无 .topbar / .topnav 时自然降级，只提供 window.LandauPack API。
   配置：window.LANDAU_PACK = { root, links:{search,symbols,notes}, theme, symbols, notes, paths:{...} }
*/
(function () {
  'use strict';

  var SELF = (document.currentScript && document.currentScript.src) || '';
  var ASSET_DIR = SELF.replace(/[^/]*$/, '');                 // 例：https://x/assets/
  var GUESS_ROOT = ASSET_DIR.replace(/(^|\/)(?:assets|pack)\/$/, '$1') || ASSET_DIR;
  var CFG = window.LANDAU_PACK || {};
  var ROOT = CFG.root || GUESS_ROOT;
  var P = CFG.paths || {};

  var html = document.documentElement;
  if (html.getAttribute('data-landau-pack')) return;
  html.setAttribute('data-landau-pack', '1');

  var KEY_MODE = 'ld-mode';
  var KEY_PAL = 'ld-palette';

  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function write(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  /* ---------- 1. 主题：尽早生效，避免闪烁 ---------- */
  var themeOn = CFG.theme !== false;
  if (themeOn) {
    if (!html.getAttribute('data-palette')) {
      var pal = read(KEY_PAL);
      if (pal === 'a' || pal === 'b') html.setAttribute('data-palette', pal);
    }
    if (read(KEY_MODE) === 'night') html.setAttribute('data-mode', 'night');
  }

  function css(href, flag) {
    if (!href || document.querySelector('link[' + flag + ']')) return;
    var l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = href;
    l.setAttribute(flag, '');
    document.head.appendChild(l);
  }

  function scriptSeq(list, done) {
    if (!list.length) { if (done) done(); return; }
    var src = list.shift();
    if (document.querySelector('script[src="' + src + '"]')) { scriptSeq(list, done); return; }
    var s = document.createElement('script');
    s.src = src;
    s.onload = function () { scriptSeq(list, done); };
    s.onerror = function () { scriptSeq(list, done); };
    document.head.appendChild(s);
  }

  /* ---------- 2. 顶栏：入口与开关 ---------- */
  var linksCfg = CFG.links || {};
  var LINK_DEF = [
    ['search', '搜索', P.search || (ROOT + 'search.html')],
    ['symbols', '符号', P.symbols || (ROOT + 'symbols.html')],
    ['notes', '笔记', P.notes || (ROOT + 'notes/manage.html')],
    ['progress', '进度', P.progress || (ROOT + 'progress.html'), '学习进度']
  ];

  function hasHref(nav, href) {
    var as = nav.querySelectorAll('a');
    for (var i = 0; i < as.length; i++) {
      var cur = as[i].getAttribute('href') || '';
      try {
        if (new URL(cur, location.href).pathname === new URL(href, location.href).pathname) return true;
      } catch (e) {
        if (cur === href) return true;
      }
    }
    return false;
  }

  function mountNav() {
    var bar = document.querySelector('.topbar');
    if (!bar) return null;
    var nav = bar.querySelector('.topnav');

    if (nav) {
      LINK_DEF.forEach(function (it) {
        if (linksCfg[it[0]] === false) return;
        if (hasHref(nav, it[2])) return;
        var a = document.createElement('a');
        a.href = it[2];
        a.textContent = it[1];
        a.setAttribute('data-ld-nav', it[0]);
        if (it[3]) a.setAttribute('aria-label', it[3]);
        nav.appendChild(a);
      });
    }

    if (themeOn && !bar.querySelector('.theme-toggle')) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tool theme-toggle';
      syncToggle(btn);
      btn.addEventListener('click', function () {
        var night = html.getAttribute('data-mode') === 'night';
        if (night) html.removeAttribute('data-mode');
        else html.setAttribute('data-mode', 'night');
        write(KEY_MODE, night ? 'light' : 'night');
        syncToggle(btn);
        window.dispatchEvent(new CustomEvent('ld-themechange', {
          detail: { mode: night ? 'light' : 'night', palette: html.getAttribute('data-palette') || 'a' }
        }));
      });
      bar.appendChild(btn);
    }
    return bar;
  }

  function syncToggle(btn) {
    var night = html.getAttribute('data-mode') === 'night';
    btn.textContent = night ? '日读' : '夜读';
    btn.setAttribute('aria-pressed', night ? 'true' : 'false');
    btn.setAttribute('aria-label', night ? '切换到浅色纸感模式' : '切换到夜读模式');
  }

  /* ---------- 3. 样式与符号层 ---------- */
  function mountAssets() {
    if (themeOn) {
      css(P.paperCss || (ASSET_DIR + 'paper.css'), 'data-ld-paper');
      css(ASSET_DIR + 'landau-pack.css', 'data-ld-pack-css');
    }
    if (CFG.symbols === false) return;
    css(P.symbolsCss || (ASSET_DIR + 'symbols.css'), 'data-ld-symbols-css');
    if (window.SymbolData) return;
    var data = P.symbolsData || (ASSET_DIR + 'symbols-data.js');
    var js = P.symbolsJs || (ASSET_DIR + 'symbols.js');
    scriptSeq([data, js]);
  }

  /* ---------- 4. 笔记层 ---------- */
  var NOTES_RE = CFG.notesPattern || (CFG.notesConfig && CFG.notesConfig.lessonPattern) ||
    /\/(?:sample|vol\d+)\/L\d+-\d+\.html$/;

  function mountNotes() {
    if (CFG.notes === false) return;
    if (!NOTES_RE.test(location.pathname)) return;
    if (!document.querySelector('article.lesson, main .lesson')) return;
    if (window.Notes || document.querySelector('script[src*="notes/notes.js"]')) return;
    var src = P.notesJs || (ROOT + 'notes/notes.js');
    var s = document.createElement('script');
    s.src = src;
    s.async = true;
    document.head.appendChild(s);
  }

  /* ---------- 5. 挂载 ---------- */
  function mount() {
    mountNav();
    mountAssets();
    mountNotes();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();

  window.LandauPack = {
    version: '1.0',
    mount: mount,
    setMode: function (m) {
      if (m === 'night') html.setAttribute('data-mode', 'night');
      else html.removeAttribute('data-mode');
      write(KEY_MODE, m === 'night' ? 'night' : 'light');
      var b = document.querySelector('.theme-toggle');
      if (b) syncToggle(b);
    },
    setPalette: function (p) {
      if (p !== 'a' && p !== 'b') return;
      html.setAttribute('data-palette', p);
      write(KEY_PAL, p);
    }
  };
})();
