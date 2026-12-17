#!/usr/bin/env python3
"""20261218-03 轮验收：5 项修复的 1280 / 390 复测与失败路径。

覆盖：
  A. 390 静态图（figure.lab）横滑、渐隐、提示、字号、无可见滚动条
  B. 390 显示公式（.katex-display）横滑、渐隐、提示
  C. 符号表 88 行可键盘开卡并回焦、含义列净化、筛选空态
  D. 390 顶栏「工具」入口可达、触控目标 ≥24px、1280 导航单份
  E. 公式面板遮罩关闭回焦
  F. 失败路径：禁用 JS、无数据、DOM 缺失

用法：
  python3 scripts/audit/round-20261218-03.py --base http://127.0.0.1:8899
"""
from __future__ import annotations

import argparse
import sys

from playwright.sync_api import sync_playwright

LESSONS = ["sample/L0-01.html", "vol4/L3-08.html", "vol8/L7-07.html"]
NAV_PAGES = LESSONS + ["progress.html", "symbols.html"]
TOUCH_PAGES = LESSONS + ["progress.html", "symbols.html", "search.html"]

RESULTS = []


def check(name, cond, detail=""):
    ok = bool(cond)
    RESULTS.append((name, ok, detail))
    print(("PASS " if ok else "FAIL ") + name + ((" :: " + str(detail)) if detail else ""), flush=True)
    return ok




def open_page(ctx, base, path, wait=800):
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
  return {
    i,
    client: st.clientWidth,
    scroll: st.scrollWidth,
    hidden: st.scrollWidth - st.clientWidth,
    state: st.getAttribute('data-scrollx'),
    tab: st.getAttribute('tabindex'),
    mask: getComputedStyle(st).maskImage,
    hintDisplay: hint ? getComputedStyle(hint).display : null,
    hintText: hint ? hint.textContent.trim() : '',
    scrollbar: st.offsetHeight - st.clientHeight,
    scrollLeft: Math.round(st.scrollLeft),
    maxScroll: st.scrollWidth - st.clientWidth,
    minFont: texts.length ? Math.min(...texts) : null,
    isStatic: f.getAttribute('data-ld-static') === '1',
    hasControls: !!f.querySelector('.lab-controls, input, button, canvas, select, textarea'),
  };
})
"""

EQ_JS = r"""
() => [...document.querySelectorAll('article.lesson .katex-display')]
  .filter(k => k.scrollWidth - k.clientWidth > 1)
  .map((k, i) => {
    const hint = k.nextElementSibling && k.nextElementSibling.classList.contains('eq-swipe')
      ? k.nextElementSibling : null;
    return {
      i,
      hidden: k.scrollWidth - k.clientWidth,
      state: k.getAttribute('data-scrollx'),
      tab: k.getAttribute('tabindex'),
      mask: getComputedStyle(k).maskImage,
      hintDisplay: hint ? getComputedStyle(hint).display : null,
      hintText: hint ? hint.textContent.trim() : '',
    };
  })
"""


def section_figures(browser, base):
    print("\n== A. 390 静态图 ==")
    ctx = browser.new_context(viewport={"width": 390, "height": 844})
    for path in LESSONS:
        page, errs = open_page(ctx, base, path)
        figs = page.evaluate(FIG_JS)
        check(f"A {path} 图数 > 0", len(figs) > 0, f"{len(figs)} 张")
        check(f"A {path} 无 console error", not errs, errs[:2])
        for f in figs:
            if f.get("guard"):
                check(f"A {path} 图{f['i']} 无 svg 时跳过", True)
                continue
            if not f["isStatic"]:
                check(f"A {path} 图{f['i']} demo 不加渐隐（保持原滚动）", f["mask"] == "none" and f["hintDisplay"] == "none",
                      f"controls={f['hasControls']} mask={f['mask'][:20]} hint={f['hintDisplay']}")
                check(f"A {path} 图{f['i']} demo 仍在滚动容器内", f["hidden"] > 1 and not f["isStatic"],
                      f"hidden={f['hidden']} controls={f['hasControls']}")
                continue
            check(f"A {path} 图{f['i']} 可横滑", f["hidden"] > 1, f"隐藏 {f['hidden']}px")
            check(f"A {path} 图{f['i']} 提示可见", f["hintDisplay"] == "block" and "滑动" in f["hintText"],
                  f"{f['hintDisplay']}|{f['hintText']}")
            check(f"A {path} 图{f['i']} 右缘渐隐", f["mask"] not in ("none", ""), f["mask"][:36])
            check(f"A {path} 图{f['i']} 滚动条隐藏", f["scrollbar"] <= 0, f"占位 {f['scrollbar']}px")
            check(f"A {path} 图{f['i']} 最小字号 ≥11", (f["minFont"] or 0) >= 11, f"{f['minFont']}px")
            check(f"A {path} 图{f['i']} 可键盘滚动", f["tab"] == "0", f"tabindex={f['tab']}")
        # 逐张滑到底，渐隐应撤掉
        n = len(figs)
        for i in range(n):
            page.evaluate("(i) => { const st = document.querySelectorAll('article.lesson figure.lab .lab-stage')[i]; st.scrollLeft = st.scrollWidth; }", i)
            page.wait_for_timeout(120)
        ends = page.evaluate(FIG_JS)
        for f in ends:
            if f.get("guard"):
                continue
            if not f["isStatic"]:
                check(f"A {path} 图{f['i']} demo 可滑到底", f["scrollLeft"] == f["maxScroll"],
                      f"{f['scrollLeft']}/{f['maxScroll']}")
                continue
            check(f"A {path} 图{f['i']} 滑到底", f["state"] == "end", f"state={f['state']}")
            check(f"A {path} 图{f['i']} 到底撤渐隐", f["mask"] == "none", f["mask"][:30])
        page.close()

    ctx.close()

    # 1280 不回归
    ctx = browser.new_context(viewport={"width": 1280, "height": 900})
    for path in LESSONS:
        page, errs = open_page(ctx, base, path)
        figs = page.evaluate(FIG_JS)
        for f in figs:
            if f.get("guard") or not f["isStatic"]:
                continue
            check(f"1280 {path} 图{f['i']} 无横滑/无提示",
                  f["scroll"] == f["client"] and f["hintDisplay"] == "none" and f["mask"] == "none",
                  f"scroll={f['scroll']} client={f['client']} hint={f['hintDisplay']}")
        check(f"1280 {path} 无 console error", not errs, errs[:2])
        page.close()
    ctx.close()


def section_equations(browser, base):
    print("\n== B. 390 显示公式 ==")
    ctx = browser.new_context(viewport={"width": 390, "height": 844})
    for path in LESSONS:
        page, errs = open_page(ctx, base, path)
        wide = page.evaluate(EQ_JS)
        check(f"B {path} 有超宽公式", len(wide) > 0, f"{len(wide)} 条")
        for e in wide:
            check(f"B {path} 公式{e['i']} 提示可见", e["hintDisplay"] == "block" and "滑动" in e["hintText"],
                  f"{e['hintDisplay']}|{e['hintText']}")
            check(f"B {path} 公式{e['i']} 右缘渐隐", e["mask"] not in ("none", ""), e["mask"][:36])
            check(f"B {path} 公式{e['i']} 键盘可滚", e["tab"] == "0", f"tabindex={e['tab']}")
        n = len(wide)
        for i in range(n):
            page.evaluate("(i) => { const k = [...document.querySelectorAll('article.lesson .katex-display')].filter(x => x.scrollWidth - x.clientWidth > 1)[i]; k.scrollLeft = k.scrollWidth; }", i)
            page.wait_for_timeout(80)
        ends = page.evaluate(EQ_JS)
        for e in ends:
            check(f"B {path} 公式{e['i']} 滑到底", e["state"] == "end", f"state={e['state']}")
            check(f"B {path} 公式{e['i']} 到底收起提示", e["hintDisplay"] == "none", e["hintDisplay"])
        check(f"B {path} 无 console error", not errs, errs[:2])
        page.close()
    ctx.close()

    ctx = browser.new_context(viewport={"width": 1280, "height": 900})
    for path in LESSONS:
        page, _ = open_page(ctx, base, path)
        shown = page.evaluate("""() => [...document.querySelectorAll('article.lesson .katex-display ~ .eq-swipe')]
          .filter(h => getComputedStyle(h).display !== 'none').length""")
        check(f"1280 {path} 不出现公式提示", shown == 0, f"{shown} 条")
        page.close()


SYM_JS = r"""
() => {
  const gs = [...document.querySelectorAll('.sym-glyph')];
  const tds = [...document.querySelectorAll('.symbol-table td')];
  const card = document.querySelector('.sym-card');
  return {
    glyphs: gs.length,
    buttons: gs.filter(g => g.tagName === 'BUTTON').length,
    focusable: gs.filter(g => g.tabIndex >= 0).length,
    dataSym: gs.filter(g => g.hasAttribute('data-sym') && g.hasAttribute('data-vol')).length,
    bare: tds.filter(td => /&lt;|&gt;|<sup>|<sub>/.test(td.textContent)).length,
    sup: document.querySelectorAll('.symbol-table sup').length,
    sub: document.querySelectorAll('.symbol-table sub').length,
    cardSup: card ? card.querySelectorAll('dd sup').length : null,
  };
}
"""


def section_symbols(browser, base):
    print("\n== C. 符号表 ==")
    ctx = browser.new_context(viewport={"width": 390, "height": 844})
    page, errs = open_page(ctx, base, "symbols.html")
    s = page.evaluate(SYM_JS)
    check("C 符号行 88", s["glyphs"] == 88, s["glyphs"])
    check("C 88 行均为按钮", s["buttons"] == 88 and s["dataSym"] == 88, f"button={s['buttons']} data={s['dataSym']}")
    check("C 88 行可聚焦", s["focusable"] == 88, s["focusable"])
    check("C 含义列无裸标签", s["bare"] == 0, f"{s['bare']} 处")
    check("C sup/sub 已渲染", s["sup"] >= 1 and s["sub"] >= 1, f"sup={s['sup']} sub={s['sub']}")
    check("C 无 console error", not errs, errs[:2])

    # 88/88 键盘开卡并 Esc 回焦
    glyphs = page.query_selector_all(".sym-glyph")
    opened = back = 0
    for i, g in enumerate(glyphs):
        g.focus()
        page.keyboard.press("Enter")
        page.wait_for_timeout(35)
        if page.evaluate("() => !!document.querySelector('.sym-card')"):
            opened += 1
        page.keyboard.press("Escape")
        page.wait_for_timeout(35)
        if page.evaluate("(el) => document.activeElement === el", g):
            back += 1
    check("C 88/88 Enter 开卡", opened == 88, opened)
    check("C 88/88 Esc 回原行", back == 88, back)

    # 第 8 卷两行含义：卡片里也是渲染后的 sup/sub
    page.eval_on_selector('.sym-glyph[data-sym="dmu"]', "el => el.click()")
    page.wait_for_timeout(150)
    card = page.evaluate("""() => { const c = document.querySelector('.sym-card');
      return c ? { text: c.textContent.replace(/\\s+/g, ' ').trim().slice(0, 80), sup: c.querySelectorAll('sup').length } : null; }""")
    check("C dmu 卡片含义上标渲染", card and card["sup"] >= 1, card)
    page.keyboard.press("Escape")

    page.fill("#sym-search", "nabla")
    page.wait_for_timeout(250)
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
    page.wait_for_timeout(250)
    n = page.evaluate("""() => ({ vols: document.querySelectorAll('.sym-vol-title').length,
      empty: document.querySelectorAll('.sym-empty').length,
      tables: document.querySelectorAll('.symbol-table').length,
      count: document.getElementById('sym-count').textContent })""")
    check("C 无命中只给一个空态", n["empty"] == 1 and n["tables"] == 1 and n["vols"] == 0, n)
    check("C 无命中计数 0", n["count"] == "匹配 0 条", n["count"])

    # 净化：只放行 sup/sub/b，脚本与图片一律转义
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
    check("C 净化后文字可读", "粗体" in san["text"], san["text"])

    # 空数据：不崩，只给一个空态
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
    ctx.close()


def section_nav(browser, base):
    print("\n== D. 390 顶栏 / 触控 ==")
    ctx = browser.new_context(viewport={"width": 390, "height": 844})
    for path in NAV_PAGES:
        page, errs = open_page(ctx, base, path)
        info = page.evaluate("""() => {
          const t = document.querySelector('.top-tools');
          if (!t) return { tools: false };
          const s = t.querySelector('summary').getBoundingClientRect();
          return { tools: true, display: getComputedStyle(t).display,
            summary: [Math.round(s.left), Math.round(s.right), Math.round(s.top), Math.round(s.bottom)],
            inNav: document.querySelectorAll('.topnav a[data-ld-nav], .topnav a[data-global-nav]').length };
        }""")
        check(f"D {path} 有可见工具入口", info.get("tools") and info["display"] == "block", info)
        if info.get("tools"):
            check(f"D {path} 工具入口在首屏", info["summary"][0] >= 0 and info["summary"][1] <= 390
                  and info["summary"][2] >= 0 and info["summary"][3] <= 844, info["summary"])
            check(f"D {path} 三入口不再留在横滚导航", info["inNav"] == 0, info["inNav"])
            page.click(".top-tools > summary")
            page.wait_for_timeout(150)
            hits = page.evaluate("""() => [...document.querySelectorAll('.top-tools-panel a')].map(a => {
              const r = a.getBoundingClientRect();
              const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
              return { t: a.textContent.trim(), inView: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight,
                self: h === a || a.contains(h), hit: h ? h.tagName + ':' + h.textContent.trim() : null };
            })""")
            check(f"D {path} 工具内三项齐全", [h["t"] for h in hits] == ["搜索", "符号", "笔记"], hits)
            check(f"D {path} 三项全可见且命中自身", all(h["inView"] and h["self"] for h in hits), hits)
            page.keyboard.press("Escape")
            check(f"D {path} Esc 收起工具", page.evaluate("() => !document.querySelector('.top-tools').open"))
        check(f"D {path} 无 console error", not errs, errs[:2])
        page.close()

    ctx.close()

    # 1280：单份入口 + 近义名称可区分
    c1280 = browser.new_context(viewport={"width": 1280, "height": 900})
    for path in NAV_PAGES:
        page, _ = open_page(c1280, base, path)
        d = page.evaluate("""() => {
          const nav = document.querySelector('.topnav');
          const texts = [...nav.querySelectorAll('a')].map(a => a.textContent.trim());
          const dir = [...nav.querySelectorAll('a')].find(a => a.textContent.trim() === '目录');
          const all = [...nav.querySelectorAll('a')].find(a => a.textContent.trim() === '总目录');
          return { tools: !!document.querySelector('.top-tools'), texts,
            search: texts.filter(t => t === '搜索').length,
            symbols: texts.filter(t => t === '符号').length,
            notes: texts.filter(t => t === '笔记').length,
            dirLabel: dir ? dir.getAttribute('aria-label') : null,
            allLabel: all ? all.getAttribute('aria-label') : null };
        }""")
        check(f"1280 {path} 无工具按钮", not d["tools"])
        check(f"1280 {path} 三入口各一份", d["search"] == 1 and d["symbols"] == 1 and d["notes"] == 1, d)
        if d["dirLabel"] is not None:
            check(f"1280 {path} 目录/总目录可区分", d["dirLabel"] == "本卷目录" and d["allLabel"] == "全站总目录", d)
        page.close()
    c1280.close()
    ctx = browser.new_context(viewport={"width": 390, "height": 844})

    # 触控目标：行内文本例外，其余 0 条
    for path in TOUCH_PAGES:
        for w, h in ((390, 844), (1280, 900)):
            pg = ctx.browser.new_context(viewport={"width": w, "height": h}).new_page()
            pg.goto(f"{base}/{path}", wait_until="load")
            pg.wait_for_timeout(500)
            small = pg.evaluate("""() => [...document.querySelectorAll('a[href],button,input,summary')].filter(el => {
              const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
              if (cs.display === 'none' || cs.visibility === 'hidden' || r.width < 1 || r.height < 1) return false;
              if (r.height >= 24 && r.width >= 24) return false;
              if (el.closest('article.lesson p, article.lesson li, article.lesson dd, article.lesson td')) return false;
              if (el.classList.contains('v51Skip')) return false;
              return true;
            }).map(el => ({ tag: el.tagName.toLowerCase(), cls: String(el.className).slice(0, 30),
              w: Math.round(el.getBoundingClientRect().width), h: Math.round(el.getBoundingClientRect().height) }))""")
            check(f"触控 {w} {path} 0 条", not small, small[:3])
            pg.context.close()

    # 指定元件尺寸
    page, _ = open_page(ctx, base, "progress.html")
    sizes = page.evaluate("""() => {
      const brand = document.querySelector('.brand').getBoundingClientRect();
      const p = document.querySelector('.ptitle').getBoundingClientRect();
      return { brand: [Math.round(brand.width), Math.round(brand.height)], ptitle: Math.round(p.height) };
    }""")
    check("D 390 品牌链接 ≥24", sizes["brand"][0] >= 24 and sizes["brand"][1] >= 24, sizes["brand"])
    check("D 390 课节链接 ≥24", sizes["ptitle"] >= 24, sizes["ptitle"])
    page.close()
    page, _ = open_page(ctx, base, "symbols.html")
    check("D 390 符号输入框 ≥24", page.evaluate("() => Math.round(document.querySelector('#sym-search').getBoundingClientRect().height)") >= 24)
    page.close()
    ctx.close()


def section_focus(browser, base):
    print("\n== E. 公式面板回焦 ==")
    for w, h in ((390, 844), (1280, 900)):
        c = browser.new_context(viewport={"width": w, "height": h})
        for path in LESSONS:
            page, errs = open_page(c, base, path, wait=700)
            eq = page.query_selector(".eq[data-eq-card]")
            eq.focus()
            page.keyboard.press("Enter")
            page.wait_for_timeout(300)
            opened = page.evaluate("() => document.documentElement.classList.contains('fc-open')")
            if w <= 899:
                page.mouse.click(4, 4)      # 遮罩
            else:
                page.mouse.click(640, 120)  # 桌面点面板外
            page.wait_for_timeout(350)
            res = page.evaluate("(el) => ({ open: document.documentElement.classList.contains('fc-open'), same: document.activeElement === el, active: document.activeElement.tagName + '.' + document.activeElement.className })", eq)
            check(f"E {w} {path} 打开→关闭回焦 .eq", opened and not res["open"] and res["same"], res)
            page.close()
        c.close()


def section_failures(browser, base):
    print("\n== F. 失败路径 ==")
    # 禁用 JS：正文可读、链接可用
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
        pg.close()
    c.close()

    # DOM 缺失 / 空数据：不崩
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
    pg.wait_for_timeout(500)
    check("F 图/公式节点缺失不崩", not errs, errs[:2])
    check("F 图缺失后正文仍在", pg.eval_on_selector_all("article.lesson p", "els => els.length") > 10)
    pg.close()

    pg = c.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.add_init_script("document.addEventListener('DOMContentLoaded', () => { const n = document.querySelector('.topbar .topnav'); if (n) n.remove(); });")
    pg.goto(f"{base}/sample/L0-01.html", wait_until="load")
    pg.wait_for_timeout(800)
    check("F 顶栏缺失不崩", not errs, errs[:2])
    check("F 顶栏缺失不建工具", pg.evaluate("() => !document.querySelector('.top-tools')"))
    pg.close()
    c.close()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="http://127.0.0.1:8899")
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
        browser.close()

    fails = [r for r in RESULTS if not r[1]]
    print(f"\n合计 {len(RESULTS)} 条断言：PASS {len(RESULTS) - len(fails)} / FAIL {len(fails)}")
    if fails:
        for name, _, detail in fails[:20]:
            print("  FAIL", name, detail)
    return 0 if not fails else 1


if __name__ == "__main__":
    sys.exit(main())
