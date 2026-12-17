#!/usr/bin/env python3
"""20261218-03 轮验收：5 项修复 + 3 个回归修复的 1280 / 390 复测。

覆盖：
  A. 390 静态图：横滑、按溢出量渐隐、每节 1 条提示、不推图注
  B. 390 显示公式：≥32px 才提示、每节 1 条、提示不压编号、点提示不开卡
  C. 符号表：88 行可键盘开卡、含义列净化、上下标位移、空态
  D. 390 顶栏：scrollWidth ≤ clientWidth、工具面板可达、触控 ≥24px
  E. 公式面板遮罩关闭回焦
  F. 失败路径：禁用 JS、无数据、DOM 缺失
  G. --full：178 页全站提示重叠/点击扫描

用法：
  python3 scripts/audit/round-20261218-03.py --base http://127.0.0.1:8899
  python3 scripts/audit/round-20261218-03.py --base http://127.0.0.1:8899 --full
"""
from __future__ import annotations

import argparse
import glob
import json
import sys

from playwright.sync_api import sync_playwright

LESSONS = ["sample/L0-01.html", "vol4/L3-08.html", "vol8/L7-07.html"]
NAV_PAGES = LESSONS + ["progress.html", "symbols.html", "vol5/index.html"]
TOUCH_PAGES = LESSONS + ["progress.html", "symbols.html", "search.html", "vol5/index.html"]
HINT_TEXT = "左右滑动查看"

RESULTS = []


def check(name, cond, detail=""):
    ok = bool(cond)
    RESULTS.append((name, ok, detail))
    print(("PASS " if ok else "FAIL ") + name + ((" :: " + str(detail)) if detail else ""), flush=True)
    return ok


def open_page(ctx, base, path, wait=700):
    page = ctx.new_page()
    errs = []
    page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errs.append("PAGEERROR " + str(e)))
    page.goto(f"{base}/{path}", wait_until="load", timeout=45000)
    page.wait_for_timeout(wait)
    return page, errs


FIG_JS = r"""
() => [...document.querySelectorAll('article.lesson figure.lab')].map((f, i) => {
  const st = f.querySelector('.lab-stage');
  const svg = st && st.querySelector('svg');
  if (!st || !svg) return { i, guard: true };
  const hint = f.querySelector('.fig-swipe');
  const texts = [...svg.querySelectorAll('text')].map(t => parseFloat(getComputedStyle(t).fontSize)).filter(Boolean);
  const cs = hint ? getComputedStyle(hint) : null;
  return {
    i,
    client: st.clientWidth,
    scroll: st.scrollWidth,
    hidden: st.scrollWidth - st.clientWidth,
    state: st.getAttribute('data-scrollx'),
    tab: st.getAttribute('tabindex'),
    mask: getComputedStyle(st).maskImage,
    fade: parseFloat(st.style.getPropertyValue('--swipe-fade')) || 0,
    hint: !!hint,
    hintDisplay: cs ? cs.display : null,
    hintText: hint ? hint.textContent.trim() : '',
    hintPos: cs ? cs.position : null,
    hintFs: cs ? parseFloat(cs.fontSize) : 0,
    hintColor: cs ? cs.color : null,
    scrollbar: st.offsetHeight - st.clientHeight,
    scrollLeft: Math.round(st.scrollLeft),
    maxScroll: st.scrollWidth - st.clientWidth,
    minFont: texts.length ? Math.min(...texts) : null,
    isStatic: f.getAttribute('data-ld-static') === '1',
    hasControls: !!f.querySelector('.lab-controls, input, button, canvas, select, textarea'),
    sec: st.__ldSec || null,
  };
})
"""

EQ_JS = r"""
() => [...document.querySelectorAll('article.lesson .katex-display')]
  .filter(k => k.scrollWidth - k.clientWidth > 1)
  .map((k, i) => {
    const wrap = k.closest('.eq-wrap');
    const hint = wrap ? wrap.querySelector(':scope > .eq-swipe') : null;
    const eq = k.closest('.eq');
    const no = eq ? eq.querySelector('.no') : null;
    let overlap = 0, detail = null;
    if (hint && no) {
      const r = hint.getBoundingClientRect(), n = no.getBoundingClientRect();
      const w = Math.max(0, Math.min(r.right, n.right) - Math.max(r.left, n.left));
      const h = Math.max(0, Math.min(r.bottom, n.bottom) - Math.max(r.top, n.top));
      overlap = w * h;
      if (overlap > 0) detail = { id: eq.id, w: Math.round(w), h: Math.round(h), area: Math.round(overlap) };
    }
    const cs = hint ? getComputedStyle(hint) : null;
    return {
      i,
      id: eq ? eq.id : null,
      hidden: k.scrollWidth - k.clientWidth,
      state: k.getAttribute('data-scrollx'),
      tab: k.getAttribute('tabindex'),
      mask: getComputedStyle(k).maskImage,
      fade: parseFloat(k.style.getPropertyValue('--swipe-fade')) || 0,
      hint: !!hint,
      hintDisplay: cs ? cs.display : null,
      hintText: hint ? hint.textContent.trim() : '',
      hintPos: cs ? cs.position : null,
      hintFs: cs ? parseFloat(cs.fontSize) : 0,
      outsideEq: hint ? !eq.contains(hint) : null,
      overlap,
      overlapDetail: detail,
      sec: k.__ldSec || null,
      inEq: !!eq,
    };
  })
"""

SUP_JS = r"""
() => {
  function textRect(el) {
    for (const n of el.childNodes) {
      if (n.nodeType === 3 && n.nodeValue.trim()) {
        const r = document.createRange();
        r.selectNodeContents(n);
        return r.getBoundingClientRect();
      }
    }
    return null;
  }
  const rows = [];
  for (const el of document.querySelectorAll('.sym-glyph')) {
    const sup = [...el.querySelectorAll('sup')].map(x => x.getBoundingClientRect());
    const sub = [...el.querySelectorAll('sub')].map(x => x.getBoundingClientRect());
    if (!sup.length && !sub.length) continue;
    const b = textRect(el);
    const br = el.getBoundingClientRect();
    rows.push({
      key: el.getAttribute('data-sym'),
      text: el.textContent.replace(/\s+/g, ''),
      btnW: Math.round(br.width),
      btnH: Math.round(br.height),
      supDelta: b && sup.length ? Math.round((sup[0].top - b.top) * 10) / 10 : null,
      subDelta: b && sub.length ? Math.round((sub[0].top - b.top) * 10) / 10 : null,
      gap: sup.length && sub.length ? Math.round((sub[0].top - sup[0].top) * 10) / 10 : null,
    });
  }
  return rows;
}
"""

SYM_JS = r"""
() => {
  const gs = [...document.querySelectorAll('.sym-glyph')];
  const tds = [...document.querySelectorAll('.symbol-table td')];
  return {
    glyphs: gs.length,
    buttons: gs.filter(g => g.tagName === 'BUTTON').length,
    focusable: gs.filter(g => g.tabIndex >= 0).length,
    dataSym: gs.filter(g => g.hasAttribute('data-sym') && g.hasAttribute('data-vol')).length,
    bare: tds.filter(td => /&lt;|&gt;|<sup>|<sub>/.test(td.textContent)).length,
    sup: document.querySelectorAll('.symbol-table sup').length,
    sub: document.querySelectorAll('.symbol-table sub').length,
  };
}
"""


def section_figures(browser, base):
    print("\n== A. 390 静态图（渐隐/提示/每节 1 条） ==")
    ctx = browser.new_context(viewport={"width": 390, "height": 844})
    for path in LESSONS:
        page, errs = open_page(ctx, base, path)
        figs = page.evaluate(FIG_JS)
        check(f"A {path} 图数 > 0", len(figs) > 0, f"{len(figs)} 张")
        check(f"A {path} 无 console error", not errs, errs[:2])
        by_sec = {}
        for f in figs:
            if f.get("guard"):
                continue
            if not f["isStatic"]:
                check(f"A {path} 图{f['i']} demo 不加渐隐", f["mask"] == "none" and f["hintDisplay"] in (None, "none"),
                      f"controls={f['hasControls']} mask={f['mask'][:16]} hint={f['hintDisplay']}")
                check(f"A {path} 图{f['i']} demo 保持原滚动", f["hidden"] > 1 and not f["isStatic"], f"hidden={f['hidden']}")
                continue
            by_sec[f["sec"]] = by_sec.get(f["sec"], 0) + (1 if f["hint"] else 0)
            check(f"A {path} 图{f['i']} 可横滑", f["hidden"] > 1, f"隐藏 {f['hidden']}px")
            check(f"A {path} 图{f['i']} 渐隐宽度按溢出量", abs(f["fade"] - min(36, f["hidden"])) <= 0.6,
                  f"fade={f['fade']} hidden={f['hidden']}")
            check(f"A {path} 图{f['i']} 渐隐保留 20–25%", "0.25" in f["mask"], f["mask"][:60])
            check(f"A {path} 图{f['i']} 滚动条隐藏", f["scrollbar"] <= 0, f"占位 {f['scrollbar']}px")
            check(f"A {path} 图{f['i']} 最小字号 ≥11", (f["minFont"] or 0) >= 11, f"{f['minFont']}px")
            check(f"A {path} 图{f['i']} 可键盘滚动", f["tab"] == "0", f"tabindex={f['tab']}")
            if f["hint"]:
                check(f"A {path} 图{f['i']} 提示规格", f["hintDisplay"] == "block" and f["hintText"] == HINT_TEXT
                      and f["hintPos"] == "absolute" and f["hintFs"] >= 11.5,
                      f"{f['hintDisplay']}|{f['hintText']}|{f['hintPos']}|{f['hintFs']}px")
        for sec, n in by_sec.items():
            check(f"A {path} 节 {sec} 最多 1 条图提示", n <= 1, n)
        if by_sec:
            check(f"A {path} 每个溢出节都有 1 条图提示", all(n == 1 for n in by_sec.values()), by_sec)
        for i in range(len(figs)):
            page.evaluate("(i) => { const st = document.querySelectorAll('article.lesson figure.lab .lab-stage')[i]; st.scrollLeft = st.scrollWidth; }", i)
            page.wait_for_timeout(90)
        ends = page.evaluate(FIG_JS)
        for f in ends:
            if f.get("guard") or not f["isStatic"]:
                continue
            check(f"A {path} 图{f['i']} 滑到底撤渐隐", f["state"] == "end" and f["mask"] == "none", f"{f['state']}|{f['mask'][:16]}")
            if f["hint"]:
                check(f"A {path} 图{f['i']} 滑到底撤提示", f["hintDisplay"] == "none", f["hintDisplay"])
        page.close()
    ctx.close()

    ctx = browser.new_context(viewport={"width": 1280, "height": 900})
    for path in LESSONS:
        page, errs = open_page(ctx, base, path)
        for f in page.evaluate(FIG_JS):
            if f.get("guard") or not f["isStatic"]:
                continue
            check(f"1280 {path} 图{f['i']} 无横滑/无提示",
                  f["scroll"] == f["client"] and f["hintDisplay"] in (None, "none") and f["mask"] == "none",
                  f"scroll={f['scroll']} client={f['client']}")
        check(f"1280 {path} 无 console error", not errs, errs[:2])
        page.close()
    ctx.close()


def section_equations(browser, base):
    print("\n== B. 390 显示公式（阈值/每节 1 条/避让编号） ==")
    ctx = browser.new_context(viewport={"width": 390, "height": 844})
    for path in LESSONS:
        page, errs = open_page(ctx, base, path)
        wide = page.evaluate(EQ_JS)
        check(f"B {path} 有超宽公式", len(wide) > 0, f"{len(wide)} 条")
        by_sec = {}
        for e in wide:
            check(f"B {path} 公式{e['i']} 渐隐宽度按溢出量", abs(e["fade"] - min(28, e["hidden"])) <= 0.6,
                  f"fade={e['fade']} hidden={e['hidden']}")
            check(f"B {path} 公式{e['i']} 渐隐保留 20–25%", "0.25" in e["mask"], e["mask"][:60])
            check(f"B {path} 公式{e['i']} 键盘可滚", e["tab"] == "0", f"tabindex={e['tab']}")
            if e["hint"]:
                check(f"B {path} 公式{e['i']} 提示只在 ≥32px", e["hidden"] >= 32, e["hidden"])
                check(f"B {path} 公式{e['i']} 提示不压编号", e["overlap"] == 0, e["overlapDetail"])
                check(f"B {path} 公式{e['i']} 提示规格", e["hintDisplay"] == "block" and e["hintText"] == HINT_TEXT
                      and e["hintPos"] == "absolute" and e["hintFs"] >= 11.5,
                      f"{e['hintDisplay']}|{e['hintText']}|{e['hintPos']}|{e['hintFs']}px")
                check(f"B {path} 公式{e['i']} 提示在 .eq 之外", e["outsideEq"] is True, e["outsideEq"])
            if e["inEq"]:
                by_sec[e["sec"]] = by_sec.get(e["sec"], 0) + (1 if e["hint"] else 0)
                if e["hidden"] >= 32:
                    check(f"B {path} 公式{e['i']} 所在节有提示", any(x["hint"] and x["sec"] == e["sec"] for x in wide),
                          e["sec"])
        for sec, n in by_sec.items():
            check(f"B {path} 节 {sec} 最多 1 条公式提示", n <= 1, n)
        for i in range(len(wide)):
            page.evaluate("(i) => { const k = [...document.querySelectorAll('article.lesson .katex-display')].filter(x => x.scrollWidth - x.clientWidth > 1)[i]; k.scrollLeft = k.scrollWidth; }", i)
            page.wait_for_timeout(70)
        ends = page.evaluate(EQ_JS)
        for e in ends:
            check(f"B {path} 公式{e['i']} 滑到底撤渐隐", e["state"] == "end" and e["mask"] == "none", f"{e['state']}|{e['mask'][:16]}")
            if e["hint"]:
                check(f"B {path} 公式{e['i']} 滑到底撤提示", e["hintDisplay"] == "none", e["hintDisplay"])
        check(f"B {path} 无 console error", not errs, errs[:2])
        page.close()
    ctx.close()

    # 点提示不开卡（L6-13 编号公式所在节）
    ctx = browser.new_context(viewport={"width": 390, "height": 844})
    page, _ = open_page(ctx, base, "vol7/L6-13.html")
    clicked = page.evaluate("""() => {
      const h = [...document.querySelectorAll('.eq-swipe')].find(x => getComputedStyle(x).display !== 'none');
      if (!h) return null;
      const before = document.documentElement.classList.contains('fc-open');
      h.click();
      return { before, after: document.documentElement.classList.contains('fc-open'), text: h.textContent.trim() };
    }""")
    check("B 点提示不触发 .fc-open", clicked and clicked["before"] is False and clicked["after"] is False, clicked)
    page.close()
    ctx.close()

    ctx = browser.new_context(viewport={"width": 1280, "height": 900})
    for path in LESSONS:
        page, _ = open_page(ctx, base, path)
        shown = page.evaluate("""() => [...document.querySelectorAll('article.lesson .eq-swipe')]
          .filter(h => getComputedStyle(h).display !== 'none').length""")
        check(f"1280 {path} 不出现公式提示", shown == 0, f"{shown} 条")
        page.close()
    ctx.close()


def section_symbols(browser, base):
    print("\n== C. 符号表（可交互/净化/上下标位移） ==")
    ctx = browser.new_context(viewport={"width": 390, "height": 844})
    page, errs = open_page(ctx, base, "symbols.html")
    s = page.evaluate(SYM_JS)
    check("C 符号行 88", s["glyphs"] == 88, s["glyphs"])
    check("C 88 行均为按钮", s["buttons"] == 88 and s["dataSym"] == 88, f"button={s['buttons']} data={s['dataSym']}")
    check("C 88 行可聚焦", s["focusable"] == 88, s["focusable"])
    check("C 含义列无裸标签", s["bare"] == 0, f"{s['bare']} 处")
    check("C sup/sub 已渲染", s["sup"] >= 1 and s["sub"] >= 1, f"sup={s['sup']} sub={s['sub']}")
    check("C 无 console error", not errs, errs[:2])

    rows = page.evaluate(SUP_JS)
    check("C 18 个符号带上下标", len(rows) == 18, len(rows))
    check("C 全部 sup 明显抬升", all((r["supDelta"] is None) or r["supDelta"] <= -3 for r in rows),
          [(r["key"], r["supDelta"]) for r in rows if r["supDelta"] is not None][:5])
    check("C 全部 sub 明显下沉", all((r["subDelta"] is None) or r["subDelta"] >= 5 for r in rows),
          [(r["key"], r["subDelta"]) for r in rows if r["subDelta"] is not None][:5])
    both = [r for r in rows if r["gap"] is not None]
    check("C 同时有上下标时不同高", all(r["gap"] >= 8 for r in both), [(r["key"], r["gap"]) for r in both])
    check("C 符号按钮 ≥24×24", all(r["btnW"] >= 24 and r["btnH"] >= 24 for r in rows),
          min((r["btnW"], r["btnH"]) for r in rows))
    tbl = page.evaluate("() => { const t = document.querySelector('.symbol-table'); return [t.clientWidth, t.scrollWidth]; }")
    check("C 390 符号表不横溢", tbl[0] == tbl[1], tbl)

    glyphs = page.query_selector_all(".sym-glyph")
    opened = back = 0
    for g in glyphs:
        g.focus()
        page.keyboard.press("Enter")
        page.wait_for_timeout(30)
        if page.evaluate("() => !!document.querySelector('.sym-card')"):
            opened += 1
        page.keyboard.press("Escape")
        page.wait_for_timeout(30)
        if page.evaluate("(el) => document.activeElement === el", g):
            back += 1
    check("C 88/88 Enter 开卡", opened == 88, opened)
    check("C 88/88 Esc 回原行", back == 88, back)

    page.eval_on_selector('.sym-glyph[data-sym="dmu"]', "el => el.click()")
    page.wait_for_timeout(120)
    card = page.evaluate("""() => { const c = document.querySelector('.sym-card');
      return c ? { text: c.textContent.replace(/\\s+/g, ' ').trim().slice(0, 80), sup: c.querySelectorAll('sup').length } : null; }""")
    check("C dmu 卡片含义上标渲染", card and card["sup"] >= 1, card)
    page.keyboard.press("Escape")

    page.fill("#sym-search", "nabla")
    page.wait_for_timeout(220)
    f = page.evaluate("""() => ({ vols: [...document.querySelectorAll('.sym-vol-title')].map(h => h.textContent),
      glyphs: document.querySelectorAll('.sym-glyph').length,
      empty: document.querySelectorAll('.sym-empty').length,
      tables: document.querySelectorAll('.symbol-table').length,
      count: document.getElementById('sym-count').textContent })""")
    check("C nabla 只留第 2 卷", f["vols"] == ["第 2 卷"], f["vols"])
    check("C nabla 命中 1 条", f["glyphs"] == 1, f["glyphs"])
    check("C nabla 无空表", f["empty"] == 0 and f["tables"] == 1, f"empty={f['empty']} tables={f['tables']}")
    check("C nabla 计数正确", f["count"] == "匹配 1 条", f["count"])

    page.fill("#sym-search", "zzzz-nope")
    page.wait_for_timeout(220)
    n = page.evaluate("""() => ({ vols: document.querySelectorAll('.sym-vol-title').length,
      empty: document.querySelectorAll('.sym-empty').length,
      tables: document.querySelectorAll('.symbol-table').length,
      count: document.getElementById('sym-count').textContent })""")
    check("C 无命中只给一个空态", n["empty"] == 1 and n["tables"] == 1 and n["vols"] == 0, n)
    check("C 无命中计数 0", n["count"] == "匹配 0 条", n["count"])

    san = page.evaluate("""() => {
      const d = window.SymbolData;
      d.all.push({ vol: 8, key: 'zz-test', disp: '<img src=x onerror=alert(1)>∇', read: 'r', hand: 'h',
        meaning: '恶意<sup>2</sup><script>alert(1)<\\/script><b>粗体</b><img src=x onerror=1>', first: 'L7-07' });
      const box = document.createElement('div');
      d.renderAll(box, '恶意');
      const out = { imgs: box.querySelectorAll('img').length, scripts: box.querySelectorAll('script').length,
        sup: box.querySelectorAll('sup').length, b: box.querySelectorAll('b').length,
        text: box.textContent.replace(/\\s+/g, ' ').trim() };
      d.all.pop();
      return out;
    }""")
    check("C 含义列净化 img/script", san["imgs"] == 0 and san["scripts"] == 0, san)
    check("C 净化保留 sup/b", san["sup"] == 1 and san["b"] == 1, san)
    check("C 净化后文字可读", "粗体" in san["text"], san["text"][:60])

    empty = page.evaluate("""() => {
      const d = window.SymbolData, saved = d.all.slice();
      d.all.length = 0;
      const box = document.createElement('div');
      d.renderAll(box, '');
      const out = { tables: box.querySelectorAll('.symbol-table').length,
        empty: box.querySelectorAll('.sym-empty').length, vols: box.querySelectorAll('.sym-vol-title').length };
      for (const x of saved) d.all.push(x);
      d.renderAll(document.getElementById('sym-all'), document.getElementById('sym-search').value);
      return out;
    }""")
    check("C 空数据只给一个空态", empty["tables"] == 1 and empty["empty"] == 1 and empty["vols"] == 0, empty)
    page.close()

    # 1280：表格不横溢、按钮命中、键盘 Enter/Esc
    c = browser.new_context(viewport={"width": 1280, "height": 900})
    p2, _ = open_page(c, base, "symbols.html")
    t2 = p2.evaluate("() => { const t = document.querySelector('.symbol-table'); return [t.clientWidth, t.scrollWidth]; }")
    check("C 1280 符号表不横溢", t2[0] == t2[1], t2)
    gs = p2.query_selector_all(".sym-glyph")[:3]
    ok_open = ok_back = 0
    for g in gs:
        g.focus()
        p2.keyboard.press("Enter")
        p2.wait_for_timeout(120)
        if p2.evaluate("() => !!document.querySelector('.sym-card')"):
            ok_open += 1
        p2.keyboard.press("Escape")
        p2.wait_for_timeout(120)
        if p2.evaluate("(el) => document.activeElement === el", g):
            ok_back += 1
    check("C 1280 键盘 Enter 开卡", ok_open == 3, ok_open)
    check("C 1280 键盘 Esc 回焦", ok_back == 3, ok_back)
    p2.close()
    c.close()
    ctx.close()


def section_nav(browser, base):
    print("\n== D. 390 顶栏 / 触控 ==")
    expected = {
        "sample/L0-01.html": ["搜索", "符号", "笔记", "目录", "总目录"],
        "progress.html": ["搜索", "符号", "笔记", "总目录"],
        "symbols.html": ["搜索", "笔记", "总目录"],
        "vol5/index.html": ["搜索", "符号", "笔记", "总目录"],
    }
    ctx = browser.new_context(viewport={"width": 390, "height": 844})
    for path in NAV_PAGES:
        page, errs = open_page(ctx, base, path)
        info = page.evaluate("""() => {
          const nav = document.querySelector('.topnav');
          const t = document.querySelector('.top-tools');
          const links = [...nav.querySelectorAll('a')];
          return {
            cw: nav.clientWidth, sw: nav.scrollWidth,
            allIn: links.every(a => { const r = a.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; }),
            items: links.map(a => a.textContent.trim()),
            tools: !!t,
            summary: t ? (() => { const r = t.querySelector('summary').getBoundingClientRect();
              return [Math.round(r.left), Math.round(r.right), Math.round(r.top), Math.round(r.bottom)]; })() : null,
            panel: t ? [...t.querySelectorAll('.top-tools-panel a')].map(a => a.textContent.trim()) : [],
          };
        }""")
        check(f"D {path} 顶栏不横溢", info["sw"] <= info["cw"], f"{info['sw']}/{info['cw']}")
        check(f"D {path} 主航项全部在视口内", info["allIn"], info["items"])
        check(f"D {path} 有工具入口", info["tools"] and info["summary"] and info["summary"][1] <= 390, info["summary"])
        if path in expected:
            check(f"D {path} 工具面板项正确", info["panel"] == expected[path], info["panel"])
        if path == "symbols.html":
            check("D symbols 工具面板无自链", "符号" not in info["panel"], info["panel"])
        if info["tools"]:
            page.click(".top-tools > summary")
            page.wait_for_timeout(120)
            hits = page.evaluate("""() => [...document.querySelectorAll('.top-tools-panel a')].map(a => {
              const r = a.getBoundingClientRect();
              const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
              return { t: a.textContent.trim(), inView: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight,
                self: h === a || a.contains(h) };
            })""")
            check(f"D {path} 工具项全可见且命中自身", all(h["inView"] and h["self"] for h in hits), hits)
            page.keyboard.press("Escape")
        check(f"D {path} 无 console error", not errs, errs[:2])
        page.close()
    ctx.close()

    ctx = browser.new_context(viewport={"width": 1280, "height": 900})
    for path in NAV_PAGES:
        page, _ = open_page(ctx, base, path)
        d = page.evaluate("""() => {
          const nav = document.querySelector('.topnav');
          const texts = [...nav.querySelectorAll('a')].map(a => a.textContent.trim());
          const dir = [...nav.querySelectorAll('a')].find(a => a.textContent.trim() === '目录');
          const all = [...nav.querySelectorAll('a')].find(a => a.textContent.trim() === '总目录');
          return { tools: !!document.querySelector('.top-tools'), cw: nav.clientWidth, sw: nav.scrollWidth,
            search: texts.filter(t => t === '搜索').length,
            symbols: texts.filter(t => t === '符号').length,
            notes: texts.filter(t => t === '笔记').length,
            dirLabel: dir ? dir.getAttribute('aria-label') : null,
            allLabel: all ? all.getAttribute('aria-label') : null };
        }""")
        check(f"1280 {path} 无工具按钮", not d["tools"])
        check(f"1280 {path} 顶栏不横溢", d["sw"] <= d["cw"], f"{d['sw']}/{d['cw']}")
        check(f"1280 {path} 三入口各一份", d["search"] == 1 and d["symbols"] == 1 and d["notes"] == 1, d)
        if d["dirLabel"] is not None:
            check(f"1280 {path} 目录/总目录可区分", d["dirLabel"] == "本卷目录" and d["allLabel"] == "全站总目录", d)
        page.close()
    ctx.close()

    for path in TOUCH_PAGES:
        for w, h in ((390, 844), (1280, 900)):
            c = browser.new_context(viewport={"width": w, "height": h})
            pg = c.new_page()
            pg.goto(f"{base}/{path}", wait_until="load")
            pg.wait_for_timeout(400)
            small = pg.evaluate("""() => [...document.querySelectorAll('a[href],button,input,summary')].filter(el => {
              const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
              if (cs.display === 'none' || cs.visibility === 'hidden' || r.width < 1 || r.height < 1) return false;
              if (r.height >= 24 && r.width >= 24) return false;
              if (el.closest('article.lesson p, article.lesson li, article.lesson dd, article.lesson td, main.cover')) return false;
              if (el.classList.contains('v51Skip')) return false;
              return true;
            }).map(el => ({ tag: el.tagName.toLowerCase(), cls: String(el.className).slice(0, 30),
              w: Math.round(el.getBoundingClientRect().width), h: Math.round(el.getBoundingClientRect().height) }))""")
            check(f"触控 {w} {path} 0 条", not small, small[:3])
            c.close()

    c = browser.new_context(viewport={"width": 390, "height": 844})
    page, _ = open_page(c, base, "progress.html")
    sizes = page.evaluate("""() => {
      const brand = document.querySelector('.brand').getBoundingClientRect();
      const p = document.querySelector('.ptitle').getBoundingClientRect();
      return { brand: [Math.round(brand.width), Math.round(brand.height)], ptitle: Math.round(p.height) };
    }""")
    check("D 390 品牌链接 ≥24", sizes["brand"][0] >= 24 and sizes["brand"][1] >= 24, sizes["brand"])
    check("D 390 课节链接 ≥24", sizes["ptitle"] >= 24, sizes["ptitle"])
    page.close()
    c.close()
    c = browser.new_context(viewport={"width": 390, "height": 844})
    page, _ = open_page(c, base, "symbols.html")
    check("D 390 符号输入框 ≥24", page.evaluate("() => Math.round(document.querySelector('#sym-search').getBoundingClientRect().height)") >= 24)
    page.close()
    c.close()


def section_focus(browser, base):
    print("\n== E. 公式面板回焦 ==")
    for w, h in ((390, 844), (1280, 900)):
        c = browser.new_context(viewport={"width": w, "height": h})
        for path in LESSONS:
            page, errs = open_page(c, base, path, wait=600)
            eq = page.query_selector(".eq[data-eq-card]")
            eq.focus()
            page.keyboard.press("Enter")
            page.wait_for_timeout(280)
            opened = page.evaluate("() => document.documentElement.classList.contains('fc-open')")
            if w <= 899:
                page.mouse.click(4, 4)
            else:
                page.mouse.click(640, 120)
            page.wait_for_timeout(320)
            res = page.evaluate("(el) => ({ open: document.documentElement.classList.contains('fc-open'), same: document.activeElement === el })", eq)
            check(f"E {w} {path} 打开→关闭回焦 .eq", opened and not res["open"] and res["same"], res)
            page.close()
        c.close()


def section_failures(browser, base):
    print("\n== F. 失败路径 ==")
    c = browser.new_context(viewport={"width": 390, "height": 844}, java_script_enabled=False)
    for path, min_text in (("sample/L0-01.html", 2000), ("symbols.html", 80)):
        pg = c.new_page()
        pg.goto(f"{base}/{path}", wait_until="load")
        info = {
            "text": len(pg.inner_text("body")),
            "nav": pg.eval_on_selector_all(".topnav a", "els => els.length"),
            "h1": pg.eval_on_selector_all("h1", "els => els.length"),
            "noscript": pg.eval_on_selector_all("noscript", "els => els.length"),
            "overflow": pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth"),
        }
        check(f"F 禁用 JS {path} 内容可读", info["text"] >= min_text and info["h1"] == 1, info)
        check(f"F 禁用 JS {path} 链接可用", info["nav"] >= 3, info)
        check(f"F 禁用 JS {path} 无文档横溢", info["overflow"] <= 0, info)
        if path.startswith("symbols"):
            check("F 禁用 JS 符号页有 noscript 说明", info["noscript"] == 1, info)
            check("F 禁用 JS 符号表不渲染", pg.eval_on_selector_all(".symbol-table", "els => els.length") == 0)
        pg.close()
    c.close()

    c = browser.new_context(viewport={"width": 390, "height": 844})
    pg = c.new_page()
    errs = []
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append("PAGEERROR " + str(e)))
    pg.goto(f"{base}/sample/L0-01.html", wait_until="load")
    pg.wait_for_timeout(600)
    pg.evaluate("""() => {
      document.querySelectorAll('figure.lab .lab-stage svg').forEach(s => s.remove());
      document.querySelectorAll('.katex-display').forEach(k => k.remove());
      window.dispatchEvent(new Event('resize'));
    }""")
    pg.wait_for_timeout(450)
    check("F 图/公式节点缺失不崩", not errs, errs[:2])
    check("F 图缺失后正文仍在", pg.eval_on_selector_all("article.lesson p", "els => els.length") > 10)
    pg.close()

    pg = c.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.add_init_script("document.addEventListener('DOMContentLoaded', () => { const n = document.querySelector('.topbar .topnav'); if (n) n.remove(); });")
    pg.goto(f"{base}/sample/L0-01.html", wait_until="load")
    pg.wait_for_timeout(700)
    check("F 顶栏缺失不崩", not errs, errs[:2])
    check("F 顶栏缺失不建工具", pg.evaluate("() => !document.querySelector('.top-tools')"))
    pg.close()
    c.close()


def section_full_scan(browser, base):
    print("\n== G. 全站 178 课提示扫描 ==")
    pages = sorted(glob.glob("sample/L*.html") + glob.glob("vol*/L*.html"))
    ctx = browser.new_context(viewport={"width": 390, "height": 844})
    total_hints = pages_with_hints = overlaps = clicks_open = outside = 0
    texts = set()
    multi = []
    errs_pages = []
    for path in pages:
        page, errs = open_page(ctx, base, path, wait=180)
        d = page.evaluate("""() => {
          const out = { hints: 0, overlaps: 0, clicksOpen: 0, texts: [], perSec: {}, outside: 0 };
          for (const h of document.querySelectorAll('.eq-swipe')) {
            out.hints++;
            const wrap = h.closest('.eq-wrap');
            const k = wrap && wrap.querySelector('.katex-display');
            const sec = (k && k.__ldSec) || '?';
            out.perSec[sec] = (out.perSec[sec] || 0) + 1;
            if (!h.closest('.eq')) out.outside++;
            out.texts.push(h.textContent.trim());
            const eq = wrap && wrap.querySelector('.eq');
            const no = eq && eq.querySelector('.no');
            if (no) {
              const r = h.getBoundingClientRect(), n = no.getBoundingClientRect();
              const w = Math.max(0, Math.min(r.right, n.right) - Math.max(r.left, n.left));
              const hh = Math.max(0, Math.min(r.bottom, n.bottom) - Math.max(r.top, n.top));
              if (w * hh > 0) out.overlaps++;
            }
            h.click();
            if (document.documentElement.classList.contains('fc-open')) out.clicksOpen++;
          }
          out.multi = Object.keys(out.perSec).filter(k => out.perSec[k] > 1);
          return out;
        }""")
        if d["hints"]:
            pages_with_hints += 1
            total_hints += d["hints"]
        overlaps += d["overlaps"]
        clicks_open += d["clicksOpen"]
        outside += d["outside"]
        texts.update(d["texts"])
        if d["multi"]:
            multi.append(path)
        if errs:
            errs_pages.append((path, errs[:1]))
        page.close()
    ctx.close()
    check("G 全站提示与编号 0 重叠", overlaps == 0, f"{overlaps} / {total_hints} 条")
    check("G 全站点提示 0 开卡", clicks_open == 0, clicks_open)
    check("G 全站提示均在 .eq 外", outside == total_hints, f"{outside}/{total_hints}")
    check("G 全站提示文案唯一", texts == {HINT_TEXT}, texts)
    check("G 全站每节最多 1 条", not multi, multi[:3])
    check("G 全站扫描无 console error", not errs_pages, errs_pages[:2])
    print(f"   扫描 {len(pages)} 页 / 有提示 {pages_with_hints} 页 / 提示 {total_hints} 条")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="http://127.0.0.1:8899")
    ap.add_argument("--full", action="store_true", help="追加 178 课全站提示扫描")
    args = ap.parse_args()
    base = args.base.rstrip("/")
    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--no-sandbox"])
        section_figures(browser, base)
        section_equations(browser, base)
        section_symbols(browser, base)
        section_nav(browser, base)
        section_focus(browser, base)
        section_failures(browser, base)
        if args.full:
            section_full_scan(browser, base)
        browser.close()

    fails = [r for r in RESULTS if not r[1]]
    print(f"\n合计 {len(RESULTS)} 条断言：PASS {len(RESULTS) - len(fails)} / FAIL {len(fails)}")
    for name, _, detail in fails[:20]:
        print("  FAIL", name, detail)
    return 0 if not fails else 1


if __name__ == "__main__":
    sys.exit(main())
