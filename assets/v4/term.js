/* 第四版共享层 · 词条卡
   数据：window.V4_TERMS（名称 → {cat, what, where, who, related}）
   交互：正文 .v4-term / [data-v4-term] 打开；面板内相关词条原地切换；
   焦点回到触发词条；Esc、遮罩、关闭钮关闭。 */
(function (w, d) {
  'use strict';
  var TERMS = w.V4_TERMS || {};
  var UI = w.V4UI;

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function detailHTML(name) {
    var t = TERMS[name];
    if (!t) {
      return '<div class="v4-f-empty">词条「' + esc(name) + '」尚未接入。' +
        '完整数据将由 <code>glossary/volNN.json</code> 提供，版式与交互已就位。</div>';
    }
    var h = '<dl class="v4-t-dl">';
    h += '<dt>这是什么</dt><dd>' + esc(t.what) + '</dd>';
    if (t.where) h += '<dt>用在哪里</dt><dd>' + esc(t.where) + '</dd>';
    if (t.who) h += '<dt>谁提出</dt><dd>' + esc(t.who) + '</dd>';
    h += '</dl>';
    var rel = t.related && t.related.length
      ? t.related.filter(function (n) { return !!TERMS[n]; })
      : Object.keys(TERMS).filter(function (n) { return n !== name; }).slice(0, 4);
    if (rel.length) {
      h += '<div class="v4-t-rel">' + rel.map(function (n) {
        return '<button type="button" data-v4-term="' + esc(n) + '">' + esc(n) + '</button>';
      }).join('') + '</div>';
    }
    return h;
  }

  function listHTML() {
    var names = Object.keys(TERMS);
    if (!names.length) return '<div class="v4-f-empty">本页词条未接入。</div>';
    return '<ul class="v4-t-list">' + names.map(function (n) {
      return '<li><button type="button" data-v4-term="' + esc(n) + '">' +
        '<span style="color:var(--v4-text)">' + esc(n) + '</span>' +
        '<span>' + esc(TERMS[n].cat || '词条') + '</span></button></li>';
    }).join('') + '</ul>';
  }

  function openTerm(name, trigger) {
    if (UI.isOpen()) {
      UI.update({ kind: 'term', kicker: 'GLOSSARY · 词条', title: name, html: detailHTML(name) });
    } else {
      UI.open({ kind: 'term', kicker: 'GLOSSARY · 词条', title: name, html: detailHTML(name), trigger: trigger });
    }
  }

  function bind() {
    Array.prototype.forEach.call(d.querySelectorAll('.v4-term[data-v4-term]'), function (el) {
      el.setAttribute('aria-haspopup', 'dialog');
      el.setAttribute('aria-controls', 'v4Panel');
      el.setAttribute('aria-expanded', 'false');
    });

    d.addEventListener('click', function (e) {
      var t = e.target.closest('[data-v4-term]');
      if (t) {
        e.preventDefault();
        openTerm(t.getAttribute('data-v4-term'), t);
        if (t.classList.contains('v4-term')) t.setAttribute('aria-expanded', 'true');
        return;
      }
      var b = e.target.closest('[data-v4-terms-open]');
      if (b) {
        e.preventDefault();
        UI.open({
          kind: 'term',
          kicker: 'GLOSSARY · 本节词条',
          title: '词条 · ' + Object.keys(TERMS).length + ' 条',
          html: listHTML(),
          trigger: b
        });
      }
    });

    d.addEventListener('v4:close', function () {
      Array.prototype.forEach.call(d.querySelectorAll('.v4-term[aria-expanded="true"]'), function (el) {
        el.setAttribute('aria-expanded', 'false');
      });
    });
  }

  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', bind);
  else bind();

  w.V4Term = { open: openTerm, data: TERMS };
})(window, document);
