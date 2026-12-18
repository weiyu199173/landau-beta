#!/usr/bin/env python3
"""20261218-09 轮（视觉方向）验收脚本。

覆盖 E1 字阶、E2 顶栏分组、E3 间距栅格、E4 材质、E5 金色收敛，
以及四条失败路径（空状态、错误态、禁用 JS、390 窄屏）与交互回归。

运行：python3 scripts/verify/round-20261218-09.py
依赖：playwright + chromium；脚本自行在 127.0.0.1:8896 起静态服务。
"""
from __future__ import annotations

import functools
import http.server
import json
import re
import statistics
import threading
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PORT = 8896
BASE = f"http://127.0.0.1:{PORT}/"
RESULTS: list[tuple[str, str, bool, str]] = []

PAGES = [
    "index.html",
    "sample/L0-01.html",
    "vol4/L3-08.html",
    "vol8/L7-07.html",
    "search.html",
    "symbols.html",
    "progress.html",
    "notes/manage.html",
]
LESSONS = ["sample/L0-01.html", "vol4/L3-08.html", "vol8/L7-07.html"]
WIDTHS = [(1280, 900), (390, 844)]


def check(item: str, name: str, ok: bool, detail: str = "") -> None:
    RESULTS.append((item, name, bool(ok), detail))
    print(("PASS " if ok else "FAIL ") + f"[{item}] {name}" + (f"  {detail}" if detail else ""))


def serve() -> http.server.ThreadingHTTPServer:
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass

    handler = functools.partial(Quiet, directory=str(ROOT))
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    time.sleep(0.2)
    return srv


def new_page(browser, width: int, height: int, no_js: bool = False):
    ctx = browser.new_context(viewport={"width": width, "height": height}, java_script_enabled=not no_js)
    pg = ctx.new_page()
    external: list[str] = []
    errors: list[str] = []

    def route(r):
        u = r.request.url
        if not (u.startswith(BASE) or u.startswith("data:") or u.startswith("blob:")):
            external.append(u)
            r.abort()
            return
        r.continue_()

    ctx.route("**/*", route)
    pg.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errors.append(str(e)))
    return ctx, pg, external, errors


MEASURE = r"""
() => {
  const art = document.querySelector('article.lesson');
  const main = document.querySelector('main');
  const root = document.documentElement;
  const cs = (el, pseudo) => el ? getComputedStyle(el, pseudo || null) : null;
  const px = v => parseFloat(v) || 0;
  const grab = el => {
    if (!el) return null;
    const c = cs(el);
    return { fs: px(c.fontSize), r: c.borderRadius, sh: c.boxShadow, color: c.color };
  };
  const sizes = new Set();
  if (art) {
    art.querySelectorAll('*').forEach(el => {
      const c = cs(el);
      if (!c || c.display === 'none' || c.visibility === 'hidden') return;
      if (el.closest('svg, .katex, .katex-display, .katex-mathml')) return;
      if (!el.textContent || !el.textContent.trim()) return;
      sizes.add(c.fontSize);
    });
  }
  const radii = new Set(), shadows = new Set(), black = [];
  const addRad = el => {
    for (const ps of [null, '::before', '::after']) {
      const c = cs(el, ps);
      if (!c || c.display === 'none') continue;
      if (c.borderRadius && c.borderRadius !== '0px') radii.add(c.borderRadius);
    }
  };
  if (art) { art.querySelectorAll('*').forEach(addRad); addRad(art); }
  document.querySelectorAll('body *').forEach(el => {
    if (el.closest('svg')) return;
    const c = cs(el);
    if (!c || c.display === 'none' || c.visibility === 'hidden') return;
    if (c.boxShadow && c.boxShadow !== 'none') {
      shadows.add(c.boxShadow);
      if (/#000(000)?\b|rgb\(0, 0, 0\)/.test(c.boxShadow)) {
        black.push((typeof el.className === 'string' ? el.className : el.tagName) + '|' + c.boxShadow.slice(0, 48));
      }
    }
  });
  if (art) {
    art.querySelectorAll('*').forEach(el => {
      for (const ps of ['::before', '::after']) {
        const c = cs(el, ps);
        if (!c || c.display === 'none') continue;
        if (c.boxShadow && c.boxShadow !== 'none') shadows.add(c.boxShadow);
      }
    });
  }
  const fig = art && art.querySelector('figure.lab');
  const h2 = art && art.querySelector('h2[id]');
  const eq = art && art.querySelector('.eq');
  const lab = fig;
  const p = art && [...art.querySelectorAll(':scope > p')][2];
  const bodyFs = art ? px(cs(art).fontSize) : null;
  const paper = cs(root).getPropertyValue('--paper').trim();
  const ink = art ? cs(art).color : cs(document.body).color;
  const lede = art && art.querySelector('.lede');
  const golds = [], goldKeys = new Set();
  document.querySelectorAll('.topbar *, article.lesson *').forEach(el => {
    const c = cs(el);
    if (!c || c.display === 'none' || c.visibility === 'hidden') return;
    const m = c.color.match(/rgb\((\d+), (\d+), (\d+)\)/);
    if (!m) return;
    const [r, g, b] = [+m[1], +m[2], +m[3]];
    if (r > 190 && g > 185 && b < 190 && r - b > 50) {
      const rc = el.getBoundingClientRect();
      if (!rc.width && !rc.height) return;
      const cls = typeof el.className === 'string' ? el.className.trim() : '';
      goldKeys.add(cls || el.tagName.toLowerCase());
      if (rc.top < innerHeight && rc.bottom > 0) golds.push(cls || el.tagName.toLowerCase());
    }
  });
  const off = document.querySelector('.topbar .topnav .ld-lesson-off');
  const nav = document.querySelector('.topbar .topnav');
  const sep = nav && nav.querySelector('.ld-nav-sep');
  const tools = document.querySelector('.topbar .top-tools');
  const lessonItems = nav ? [...nav.querySelectorAll('.ld-nav-lesson')] : [];
  const toolItems = nav ? [...nav.querySelectorAll('a.ld-nav-tool')] : [];
  const lessonLink = nav && (nav.querySelector('a.ld-nav-lesson:not([aria-current])') || nav.querySelector('.ld-nav-lesson:not([aria-current])'));
  const cur = nav && nav.querySelector('[aria-current="page"]');
  return {
    bodyFs,
    sizes: [...sizes].sort((a, b) => parseFloat(a) - parseFloat(b)),
    figH3: fig ? px(cs(fig.querySelector('.lab-head h3')).fontSize) : null,
    figCaption: fig ? px(cs(fig.querySelector('.lab-foot')).fontSize) : null,
    h1: art && art.querySelector('h1') ? px(cs(art.querySelector('h1')).fontSize) : null,
    h2: h2 ? { fs: px(cs(h2).fontSize), mt: px(cs(h2).marginTop), mb: px(cs(h2).marginBottom), pt: px(cs(h2).paddingTop) } : null,
    pMb: p ? px(cs(p).marginBottom) : null,
    eq: eq ? { mt: px(cs(eq).marginTop), mb: px(cs(eq).marginBottom) } : null,
    lab: lab ? { mt: px(cs(lab).marginTop), mb: px(cs(lab).marginBottom) } : null,
    radii: [...radii],
    shadows: [...shadows],
    black,
    paper, ink,
    dropCap: lede ? cs(lede, '::first-letter').color : null,
    goldFirst: golds.length,
    goldKeys: [...goldKeys],
    pcode: [...document.querySelectorAll('.pcode')].map(e => cs(e).color),
    pcodeN: document.querySelectorAll('.pcode').length,
    offColor: off ? cs(off).color : null,
    sep: sep ? { n: nav.querySelectorAll('.ld-nav-sep').length, disp: cs(sep).display } : { n: 0, disp: null },
    lessonItems: lessonItems.length,
    toolItems: toolItems.length,
    toolColor: toolItems[0] ? cs(toolItems[0]).color : null,
    lessonColor: lessonLink ? cs(lessonLink).color : null,
    cur: cur ? { n: nav.querySelectorAll('[aria-current="page"]').length, text: (cur.textContent || '').trim() } : { n: 0, text: '' },
    toolsPanel: !!tools && cs(tools).display !== 'none',
    navW: nav ? nav.scrollWidth : null,
    navC: nav ? nav.clientWidth : null,
    artW: art ? Math.round(art.getBoundingClientRect().width) : null,
    artH: art ? art.scrollHeight : null,
    scene: art && art.querySelector('.lesson-head') ? cs(art.querySelector('.lesson-head'), '::before').height : null,
    navLabel: nav ? nav.getAttribute('aria-label') : null,
    figR: fig ? px(cs(fig).borderTopRightRadius) : null,
    panelR: art ? px(cs(art).borderTopRightRadius) : null,
    sceneR: art && art.querySelector('.lesson-head') ? px(cs(art.querySelector('.lesson-head'), '::before').borderTopRightRadius) : null,
    firstLetter: lede ? { fs: px(cs(lede, '::first-letter').fontSize), fl: cs(lede, '::first-letter').float, color: cs(lede, '::first-letter').color } : null,
    tableFs: document.querySelector('.symbol-table') ? px(cs(document.querySelector('.symbol-table')).fontSize) : null,
    tableSW: document.querySelector('.symbol-table') ? document.querySelector('.symbol-table').scrollWidth : null,
    tableCW: document.querySelector('.symbol-table') ? document.querySelector('.symbol-table').clientWidth : null,
    allFrac: (() => { const out = {}; document.querySelectorAll('body *').forEach(el => {
      if (el.closest('svg, .katex, .katex-display, .katex-mathml')) return;
      const c = cs(el);
      if (!c || c.display === 'none' || c.visibility === 'hidden') return;
      if (!el.textContent || !el.textContent.trim()) return;
      const f = c.fontSize, n = parseFloat(f);
      if (Math.abs(n - Math.round(n)) > 1e-6) out[f] = (out[f] || 0) + 1;
    }); return out; })(),
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    textLen: Math.max(...[...document.querySelectorAll("main")].map(m => m.innerText.trim().length), 0),
  };
}
"""


def rgb(s: str) -> tuple[int, int, int]:
    m = re.search(r"rgb\((\d+), (\d+), (\d+)\)", s or "")
    if m:
        return (int(m.group(1)), int(m.group(2)), int(m.group(3)))
    h = re.search(r"#([0-9a-fA-F]{6})", s or "")
    if h:
        v = h.group(1)
        return (int(v[0:2], 16), int(v[2:4], 16), int(v[4:6], 16))
    return (0, 0, 0)


def lum(c: tuple[int, int, int]) -> float:
    f = lambda v: (v / 255) / 12.92 if v / 255 <= 0.03928 else (((v / 255) + 0.055) / 1.055) ** 2.4
    r, g, b = c
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)


def contrast(a: tuple[int, int, int], b: tuple[int, int, int]) -> float:
    x, y = sorted((lum(a), lum(b)), reverse=True)
    return (x + 0.05) / (y + 0.05)


def main() -> None:
    serve()
    with sync_playwright() as p:
        browser = p.chromium.launch()

        # ---------- A. 16 组合门禁 ----------
        data = {}
        for w, h in WIDTHS:
            for page in PAGES:
                ctx, pg, external, errors = new_page(browser, w, h)
                pg.goto(BASE + page, wait_until="load")
                pg.wait_for_timeout(700)
                d = pg.evaluate(MEASURE)
                data[(page, w)] = d
                tag = f"{page}@{w}"
                check("A", f"{tag} console error = 0", not errors, str(errors[:2]))
                check("A", f"{tag} 外链请求 = 0", not external, str(external[:2]))
                check("A", f"{tag} 文档横溢 = 0", d["overflow"] <= 0, f"{d['overflow']}px")
                paper = d["paper"] or ("#05080e" if not pg.evaluate("document.documentElement.getAttribute('data-mode')==='light'") else "#f7f2e7")
                ratio = contrast(rgb(d["ink"]), rgb(paper if paper.startswith("#") else "#05080e"))
                base = 4.76 if pg.evaluate("document.documentElement.getAttribute('data-mode')==='light'") else 9.83
                check("A", f"{tag} 正文对比度 ≥ {base}", ratio >= base, f"{ratio:.2f}")
                pg.evaluate("window.scrollTo(0,0)")
                for _ in range(3):
                    pg.keyboard.press("Tab")
                focus = pg.evaluate("""() => {
                  const e = document.activeElement, c = getComputedStyle(e);
                  return { tag: e.tagName, fv: e.matches(':focus-visible'), ow: parseFloat(c.outlineWidth) || 0, os: c.outlineStyle };
                }""")
                if page != "index.html":
                    check("V", f"{tag} 顶栏 aria-label=站内导航", d["navLabel"] == "站内导航", str(d["navLabel"]))
                check("A", f"{tag} Tab 焦点可见", focus["fv"] and focus["ow"] > 0 and focus["os"] != "none",
                      f"{focus['tag']} {focus['ow']}px {focus['os']}")
                ctx.close()

        # ---------- A1. 浅色正文对比度（07 基线 4.76） ----------
        for page in [x for x in PAGES if x != "index.html"]:
            ctx, pg, external, errors = new_page(browser, 1280, 900)
            pg.goto(BASE + page, wait_until="load")
            pg.wait_for_timeout(300)
            pg.evaluate("document.documentElement.setAttribute('data-mode','light')")
            pg.wait_for_timeout(800)
            d = pg.evaluate(MEASURE)
            ratio = contrast(rgb(d["ink"]), (247, 242, 231))
            check("A", f"{page}@light 正文对比度 ≥ 4.76", ratio >= 4.76, f"{ratio:.2f}")
            check("A", f"{page}@light 文档横溢 = 0", d["overflow"] <= 0, f"{d['overflow']}px")
            ctx.close()

        # ---------- A2. 禁用 JS ----------
        for w, h in WIDTHS:
            for page in PAGES:
                ctx, pg, external, errors = new_page(browser, w, h, no_js=True)
                pg.goto(BASE + page, wait_until="load")
                pg.wait_for_timeout(300)
                d = pg.evaluate(MEASURE)
                tag = f"{page}@{w}"
                check("A", f"{tag} 禁用 JS 静态正文可读", d["textLen"] >= 120, f"text={d['textLen']}")
                check("A", f"{tag} 禁用 JS 无横溢", d["overflow"] <= 0, f"{d['overflow']}px")
                check("A", f"{tag} 禁用 JS console error = 0", not errors, str(errors[:2]))
                ctx.close()

        # ---------- B. E1 字阶 ----------
        for page in LESSONS:
            for w, h in WIDTHS:
                d = data[(page, w)]
                tag = f"{page}@{w}"
                body = d["bodyFs"]
                check("E1", f"{tag} 图题 ≥ 正文+2", d["figH3"] is not None and d["figH3"] >= body + 2, f'{d["figH3"]} vs {body}')
                check("E1", f"{tag} 图题−图注 ≥ 4", d["figH3"] - d["figCaption"] >= 4, f'{d["figH3"]}−{d["figCaption"]}={d["figH3"]-d["figCaption"]}')
                tiers = d["sizes"]
                check("E1", f"{tag} 非公式字号档 ≤ 8", len(tiers) <= 8, f"{len(tiers)} 档 {tiers}")
                if w == 390:
                    frac = [s for s in tiers if abs(float(s.rstrip("px")) - round(float(s.rstrip("px")))) > 1e-6]
                    check("E1", f"{tag} 390 字号全为整数 px", not frac, str(frac))
                check("E1", f"{tag} h1→h2 ≥ 16", d["h1"] - d["h2"]["fs"] >= 16, f'{d["h1"]}→{d["h2"]["fs"]}')
                check("E1", f"{tag} h2→图题 ≤ 8", abs(d["h2"]["fs"] - d["figH3"]) <= 8, f'{d["h2"]["fs"]}→{d["figH3"]}')

        # ---------- B2. V4 工具页字阶 ----------
        for w, h in WIDTHS:
            ctx, pg, external, errors = new_page(browser, w, h)
            pg.goto(BASE + "symbols.html", wait_until="load")
            pg.wait_for_timeout(700)
            d = pg.evaluate(MEASURE)
            want = 12 if w == 390 else 16
            check("V", f"symbols@{w} 表格字号 {want}px", d["tableFs"] == want, str(d["tableFs"]))
            check("V", f"symbols@{w} 五列不横滚（{d['tableSW']}/{d['tableCW']}）", d["tableSW"] <= d["tableCW"], "")
            ctx.close()
            ctx, pg, external, errors = new_page(browser, w, h)
            pg.goto(BASE + "progress.html", wait_until="load")
            pg.wait_for_timeout(900)
            pcs = pg.evaluate("() => getComputedStyle(document.querySelector('.pcode')).fontSize")
            check("V", f"progress@{w} 课号 12px", pcs == "12px", pcs)
            ctx.close()
            ctx, pg, external, errors = new_page(browser, w, h)
            pg.goto(BASE + "search.html", wait_until="load")
            pg.wait_for_timeout(500)
            mfs = pg.evaluate("() => getComputedStyle(document.querySelector('.sr-meta')).fontSize")
            check("V", f"search@{w} 元信息 12px", mfs == "12px", mfs)
            ctx.close()

        # ---------- B3. E1 工具页 1280 字号档 ≤8 且整数 ----------
        for page in ("symbols.html", "progress.html", "search.html"):
            ctx, pg, external, errors = new_page(browser, 1280, 900)
            pg.goto(BASE + page, wait_until="load")
            pg.wait_for_timeout(700)
            sizes = pg.evaluate("""() => { const s = new Set();
              document.querySelectorAll('body *').forEach(e => { const c = getComputedStyle(e);
                if (c.display === 'none' || c.visibility === 'hidden') return;
                if (e.closest('svg, .katex, .katex-display, .katex-mathml')) return;
                if (!e.textContent || !e.textContent.trim()) return;
                s.add(parseFloat(c.fontSize)); });
              return [...s].sort((a, b) => a - b); }""")
            frac = [x for x in sizes if abs(x - round(x)) > 1e-6]
            check("E1", f"{page}@1280 字号档 ≤8", len(sizes) <= 8, str(sizes))
            check("E1", f"{page}@1280 字号无小数", not frac, str(frac))
            ctx.close()

        # ---------- C. E2 顶栏分组 ----------
        for w, h in WIDTHS:
            d = data[("sample/L0-01.html", w)]
            tag = f"L0-01@{w}"
            if w == 1280:
                check("E2", f"{tag} 课节 5 + 工具 4", d["lessonItems"] == 5 and d["toolItems"] == 4,
                      f'{d["lessonItems"]}/{d["toolItems"]}')
                check("E2", f"{tag} 组间恰 1 处可见分隔", d["sep"]["n"] == 1 and d["sep"]["disp"] != "none", str(d["sep"]))
                check("E2", f"{tag} 工具项降一档色阶", d["toolColor"] != d["lessonColor"], f'{d["toolColor"]} vs {d["lessonColor"]}')
                check("E2", f"{tag} 当前课 aria-current=1 且文本为课号", d["cur"]["n"] == 1 and d["cur"]["text"] == "L0-01", str(d["cur"]))
                check("E2", f"{tag} 顶栏不横溢", d["navW"] <= d["navC"], f'{d["navW"]}/{d["navC"]}')
                check("E2", f"{tag} 正文测宽未变（1180）", d["artW"] == 1180, str(d["artW"]))
                check("E2", f"{tag} 场景带高度未变（192）", d["scene"] == "192px", str(d["scene"]))
            else:
                check("E2", f"{tag} 工具入口存在", d["toolsPanel"], str(d["toolsPanel"]))
                check("E2", f"{tag} 窄屏分隔隐藏", d["sep"]["disp"] in (None, "none"), str(d["sep"]))
                check("E2", f"{tag} 顶栏不横溢", d["navW"] <= d["navC"], f'{d["navW"]}/{d["navC"]}')
                check("E2", f"{tag} 正文测宽未变（366）", d["artW"] == 366, str(d["artW"]))
                check("E2", f"{tag} 场景带高度未变（106）", d["scene"] == "106px", str(d["scene"]))

        # ---------- D. E3 间距栅格 ----------
        for w, h in WIDTHS:
            d = data[("sample/L0-01.html", w)]
            tag = f"L0-01@{w}"
            vals = [d["pMb"], d["h2"]["mt"], d["h2"]["mb"], d["h2"]["pt"], d["eq"]["mt"], d["eq"]["mb"], d["lab"]["mt"], d["lab"]["mb"]]
            check("E3", f"{tag} 竖向间距全为整数 px", all(abs(v - round(v)) < 1e-6 for v in vals), str(vals))
            check("E3", f"{tag} 竖向间距落 4px 栅格", all(abs(v / 4 - round(v / 4)) < 1e-6 for v in vals), str(vals))
            block = {d["pMb"], d["h2"]["mt"], d["h2"]["mb"], d["eq"]["mt"], d["eq"]["mb"], d["lab"]["mt"], d["lab"]["mb"]}
            check("E3", f"{tag} 块间距只留 16/24/32/64（24 仅公式卡下沿）", block <= {16, 24, 32, 64}, str(sorted(block)))
            check("E3", f"{tag} 公式卡上:下 = 1:1.4–1:1.6", 1.4 <= d["eq"]["mb"] / d["eq"]["mt"] <= 1.6,
                  f'{d["eq"]["mt"]}:{d["eq"]["mb"]} = 1:{d["eq"]["mb"]/d["eq"]["mt"]:.2f}')
            top = d["h2"]["mt"] + d["h2"]["pt"]
            check("E3", f"{tag} h2 上 ≥ 1.8×下", top >= 1.8 * d["h2"]["mb"], f'{top} vs {d["h2"]["mb"]}')

        # ---------- E. E4 材质 ----------
        for page in LESSONS:
            for w, h in WIDTHS:
                d = data[(page, w)]
                tag = f"{page}@{w}"
                check("E4", f"{tag} 内页圆角 ≤ 3 个值（含伪元素）", len(d["radii"]) <= 3, str(d["radii"]))
                check("E4", f"{tag} 同页阴影 ≤ 2 种（含伪元素）", len(d["shadows"]) <= 2, str([s[:28] for s in d["shadows"]]))
                check("E4", f"{tag} 图卡圆角不超外层面板", d["figR"] <= d["panelR"], f'{d["figR"]} / {d["panelR"]}')
        for page in LESSONS:
            ctx, pg, external, errors = new_page(browser, 1280, 900)
            pg.goto(BASE + page, wait_until="load")
            pg.wait_for_timeout(300)
            pg.evaluate("document.documentElement.setAttribute('data-mode','light')")
            pg.wait_for_timeout(900)
            d = pg.evaluate(MEASURE)
            check("E4", f"{page} 浅色纯黑阴影 = 0", not d["black"], str(d["black"][:2]))
            check("E4", f"{page} 浅色同页阴影 ≤ 2", len(d["shadows"]) <= 2, str([s[:24] for s in d["shadows"]]))
            ctx.close()

        # 内嵌卡 1px 边框
        ctx, pg, external, errors = new_page(browser, 1280, 900)
        pg.goto(BASE + "sample/L0-01.html", wait_until="load")
        pg.wait_for_timeout(400)
        borders = pg.evaluate("""() => [...document.querySelectorAll('article.lesson :is(.eq,.lab,.def,.note,.wrong,.takeaway,.note-card)')]
          .map(e => { const c = getComputedStyle(e); return [c.borderTopWidth, c.borderLeftWidth]; })""")
        flat = [x for pair in borders for x in pair]
        check("E4", "内嵌卡边框统一 1px", all(x == "1px" for x in flat), str(sorted(set(flat))))
        ctx.close()

        # 空态 / 错误态
        empties = {}
        for page, sel, q in (("search.html", "#q", "zzzzqqq"), ("symbols.html", "#sym-search", "zzzzqqq")):
            for w, h in WIDTHS:
                ctx, pg, external, errors = new_page(browser, w, h)
                pg.goto(BASE + page, wait_until="load")
                pg.wait_for_timeout(400)
                pg.fill(sel, q)
                pg.wait_for_timeout(900)
                d = pg.evaluate("""() => {
                  const m = document.querySelector('main');
                  const e = document.querySelector('.sr-empty, .sym-empty');
                  const acts = [...m.querySelectorAll('.ld-empty-action, .sr-retry, .prog-retry')];
                  const mb = m.getBoundingClientRect();
                  return {
                    fs: getComputedStyle(e).fontSize, color: getComputedStyle(e).color,
                    acts: acts.length, last: acts.length ? acts[acts.length-1].getBoundingClientRect().bottom : e.getBoundingClientRect().bottom,
                    panelBottom: mb.bottom,
                  };
                }""")
                empties[(page, w)] = d
                tag = f"{page}@{w}"
                check("E4", f"{tag} 空态 1 个主行动", d["acts"] == 1, str(d["acts"]))
                check("E4", f"{tag} 空态字号 14px", d["fs"] == "14px", d["fs"])
                check("E4", f"{tag} 空态底部留白 ≤24", d["panelBottom"] - d["last"] <= 24, f'{d["panelBottom"]-d["last"]:.0f}px')
                ctx.close()

        for w, h in WIDTHS:
            a = empties[("search.html", w)]
            b = empties[("symbols.html", w)]
            check("E4", f"搜索/符号空态同色值@{w}", a["color"] == b["color"], f'{a["color"]} / {b["color"]}')
            check("E4", f"搜索/符号空态同字号@{w}", a["fs"] == b["fs"] == "14px", f'{a["fs"]} / {b["fs"]}')

        for w, h in WIDTHS:
            ctx, pg, external, errors = new_page(browser, w, h)
            pg.route("**/notes/data/manifest.js", lambda r: r.abort())
            pg.goto(BASE + "progress.html", wait_until="load")
            pg.wait_for_timeout(900)
            d = pg.evaluate("""() => {
              const panel = document.querySelector('article.lesson');
              const e = panel.querySelector('.prog-empty[role="alert"]');
              const acts = [...panel.querySelectorAll('.sr-retry, .prog-retry, .ld-empty-action')];
              const pb = panel.getBoundingClientRect();
              return { fs: e ? getComputedStyle(e).fontSize : null, color: e ? getComputedStyle(e).color : null,
                acts: acts.length, gap: acts.length ? pb.bottom - acts[acts.length-1].getBoundingClientRect().bottom : null };
            }""")
            tag = f"progress@{w}"
            check("E4", f"{tag} 错误态 1 个主行动", d["acts"] == 1, str(d["acts"]))
            check("E4", f"{tag} 错误态字号 14px", d["fs"] == "14px", str(d["fs"]))
            check("E4", f"{tag} 错误态色值与空态一致", d["color"] == empties[("search.html", w)]["color"], f'{d["color"]}')
            check("E4", f"{tag} 错误态底部留白 ≤24", d["gap"] is not None and d["gap"] <= 24, f'{d["gap"]}')
            ctx.close()

        # ---------- F. E5 金色 ----------
        for w, h in WIDTHS:
            d = data[("sample/L0-01.html", w)]
            tag = f"L0-01@{w}"
            check("E5", f"{tag} 首屏金色元素 ≤ 3", d["goldFirst"] <= 3, f'{d["goldFirst"]} {d["goldKeys"]}')
            allowed = {"", "kicker", "fig-no", "no", "span", "div", "a"}
            bad = [k for k in d["goldKeys"] if k.split()[0] not in allowed and not k.startswith("term")]
            check("E5", f"{tag} 金色只落在位置/编号/节序", not bad, str(bad))
            check("E5", f"{tag} 首字下沉非金色", d["dropCap"] and rgb(d["dropCap"]) != rgb("rgb(234, 205, 158)"), str(d["dropCap"]))
            ctx, pg, external, errors = new_page(browser, w, h)
            pg.goto(BASE + "progress.html", wait_until="load")
            pg.wait_for_timeout(900)
            pcols = pg.evaluate("() => [...document.querySelectorAll('.pcode')].map(e => getComputedStyle(e).color)")
            gold = [c for c in pcols if (lambda m: m and int(m.group(1)) > 190 and int(m.group(2)) > 185 and int(m.group(3)) < 190)(re.search(r"rgb\((\d+), (\d+), (\d+)\)", c))]
            check("E5", f"progress@{w} 全部课号非金色（178 条）", len(pcols) >= 178 and not gold, f"{len(pcols)} 条，金色 {len(gold)}")
            ctx.close()

        # 浅色金色对比度与禁用文字
        ctx, pg, external, errors = new_page(browser, 1280, 900)
        pg.goto(BASE + "sample/L0-01.html", wait_until="load")
        pg.wait_for_timeout(300)
        pg.evaluate("document.documentElement.setAttribute('data-mode','light')")
        pg.wait_for_timeout(700)
        d = pg.evaluate("""() => {
          const g = (sel) => { const e = document.querySelector(sel); return e ? getComputedStyle(e).color : null; };
          return { kicker: g('.lesson-head .kicker'), fig: g('.fig-no'), dir: g('.lesson-nav .dir'), off: g('.ld-lesson-off') };
        }""")
        light_paper = (247, 242, 231)
        for key in ("kicker", "fig", "dir"):
            if d[key]:
                cr = contrast(rgb(d[key]), light_paper)
                check("E5", f"浅色金色文字 ≥4.5（{key}）", cr >= 4.5, f"{cr:.2f}")
        if d["off"]:
            cr = contrast(rgb(d["off"]), (255, 253, 248))
            check("E5", "浅色禁用文字 ≥4.5", cr >= 4.5, f"{cr:.2f}")
        ctx.close()

        # ---------- V. V1–V9 视觉审校必修 ----------
        def is_gold(c):
            r, g, b = rgb(c)
            return r > 190 and g > 185 and b < 190 and r - b > 50

        # V1 symbols 390 空态不被裁
        ctx, pg, external, errors = new_page(browser, 390, 844)
        pg.goto(BASE + "symbols.html", wait_until="load")
        pg.wait_for_timeout(300)
        pg.fill("#sym-search", "zzzzqqq")
        pg.wait_for_timeout(800)
        sym = pg.evaluate("""() => {
          const e = document.querySelector('.sym-empty'), t = e.closest('table'), m = document.querySelector('main');
          const btn = e.querySelector('.ld-empty-action'), c = getComputedStyle(e);
          return { ws: c.whiteSpace, ox: c.overflowX, sw: t.scrollWidth, cw: t.clientWidth,
            padL: c.paddingLeft, btn: !!btn, acts: m.querySelectorAll('.ld-empty-action').length,
            gap: Math.round(m.getBoundingClientRect().bottom - (btn || e).getBoundingClientRect().bottom),
            text: e.textContent.trim() };
        }""")
        check("V", "V1 symbols@390 空态正常换行", sym["ws"] == "normal", sym["ws"])
        check("V", "V1 symbols@390 空态无横向滚动", sym["ox"] != "auto" and sym["sw"] <= sym["cw"], f'{sym["sw"]}/{sym["cw"]}')
        check("V", "V1 symbols@390 无额外左缩进", sym["padL"] == "0px", sym["padL"])
        check("V", "V1 symbols@390 保留唯一行动", sym["btn"] and sym["acts"] == 1, str(sym["acts"]))
        check("V", "V1 symbols@390 底距 ≤24", sym["gap"] <= 24, f'{sym["gap"]}px')
        check("V", "C1 symbols 空态文案平行", sym["text"].startswith("没有找到匹配的符号。换个词试试。") and "清空搜索框" not in sym["text"], sym["text"])
        ctx.close()

        # V2 首字下沉取消
        for page in ("sample/L0-01.html", "vol8/L7-07.html"):
            for w, h in WIDTHS:
                ctx, pg, external, errors = new_page(browser, w, h)
                pg.goto(BASE + page, wait_until="load")
                pg.wait_for_timeout(500)
                d = pg.evaluate(MEASURE)
                fl = d["firstLetter"]
                check("V", f"V2 {page}@{w} 首字不再放大", fl and abs(fl["fs"] - d["bodyFs"]) < 0.01, f'{fl["fs"]} vs {d["bodyFs"]}')
                check("V", f"V2 {page}@{w} 首字不浮动", fl and fl["fl"] == "none", str(fl["fl"]))
                check("V", f"V2 {page}@{w} 首字非金色", fl and not is_gold(fl["color"]), str(fl["color"]))
                ctx.close()

        # V3/V8/V9 浅色对比度
        for mode in ("night", "light"):
            ctx, pg, external, errors = new_page(browser, 1280, 900)
            pg.goto(BASE + "sample/L0-01.html", wait_until="load")
            pg.wait_for_timeout(300)
            if mode == "light":
                pg.evaluate("document.documentElement.setAttribute('data-mode','light')")
                pg.wait_for_timeout(800)
            c = pg.evaluate("""() => {
              const root = getComputedStyle(document.documentElement);
              const a = document.querySelector('.topnav a.ld-nav-tool');
              return { tool: a ? getComputedStyle(a).color : null,
                divider: root.getPropertyValue('--v51-divider').trim(),
                paper: root.getPropertyValue('--paper').trim() };
            }""")
            bg = (13, 23, 38) if mode == "night" else (251, 246, 236)
            if c["tool"]:
                cr = contrast(rgb(c["tool"]), bg)
                check("V", f"V3 {mode} 工具项 ≥4.5", cr >= 4.5, f"{cr:.2f}")
            dcr = contrast(rgb(c["divider"]), bg)
            check("V", f"V8 {mode} 分隔线 ≥3", dcr >= 3, f"{dcr:.2f} {c['divider']}")
            ctx.close()
            ctx, pg, external, errors = new_page(browser, 1280, 900)
            pg.goto(BASE + "search.html", wait_until="load")
            pg.wait_for_timeout(400)
            if mode == "light":
                pg.evaluate("document.documentElement.setAttribute('data-mode','light')")
                pg.wait_for_timeout(600)
            pg.fill("#q", "zzzzqqq")
            pg.wait_for_timeout(700)
            bcol = pg.evaluate("document.querySelector('.ld-empty-action') ? getComputedStyle(document.querySelector('.ld-empty-action')).borderColor : ''")
            bcr = contrast(rgb(bcol), (255, 253, 248) if mode == "light" else bg)
            check("V", f"V9 {mode} 空态按钮实际边框 ≥3", bcr >= 3, f"{bcr:.2f} {bcol}")
            ctx.close()

        # V4 390 全整数（课页与工具页）
        for page in [x for x in PAGES if x != "index.html"]:
            ctx, pg, external, errors = new_page(browser, 390, 844)
            pg.goto(BASE + page, wait_until="load")
            pg.wait_for_timeout(700)
            d = pg.evaluate(MEASURE)
            check("V", f"V4 {page}@390 文本字号全整数", not d["allFrac"], str(d["allFrac"]))
            ctx.close()

        # V5 空态/错误态同一按钮
        ctx, pg, external, errors = new_page(browser, 1280, 900)
        pg.route("**/notes/data/manifest.js", lambda r: r.abort())
        pg.goto(BASE + "progress.html", wait_until="load")
        pg.wait_for_timeout(900)
        retry = pg.evaluate("""() => { const e = document.querySelector('.sr-retry'), c = getComputedStyle(e);
          return { fs: c.fontSize, br: c.borderRadius, h: e.getBoundingClientRect().height,
            color: c.color, bg: c.backgroundColor, border: c.borderColor }; }""")
        check("V", "V5 progress 重试 12px", retry["fs"] == "12px", retry["fs"])
        check("V", "V5 progress 重试 36px 高", abs(retry["h"] - 36) < 1, f'{retry["h"]:.0f}')
        check("V", "V5 progress 重试 3px 圆角", retry["br"] == "3px", retry["br"])
        check("V", "V7 progress 重试去金", not is_gold(retry["color"]) and not is_gold(retry["bg"]), f'{retry["color"]} / {retry["bg"]}')
        ctx.close()
        ctx, pg, external, errors = new_page(browser, 390, 844)
        pg.route("**/notes/data/manifest.js", lambda r: r.abort())
        pg.goto(BASE + "progress.html", wait_until="load")
        pg.wait_for_timeout(900)
        rh = pg.evaluate("() => document.querySelector('.prog-retry').getBoundingClientRect().height")
        check("V", "V5 progress@390 重试 44px 触控", abs(rh - 44) < 1, f"{rh:.0f}")
        ctx.close()

        # V6 390 圆角/阴影（含伪元素）
        for w, h in WIDTHS:
            d = data[("sample/L0-01.html", w)]
            check("V", f"V6 L0-01@{w} 圆角 ≤3（含伪元素）", len(d["radii"]) <= 3, str(d["radii"]))
            check("V", f"V6 L0-01@{w} 阴影 ≤2（含伪元素）", len(d["shadows"]) <= 2, str([x[:24] for x in d["shadows"]]))
            check("V", f"V6 L0-01@{w} 图卡不超外层面板", d["figR"] <= d["panelR"], f'{d["figR"]}/{d["panelR"]}')
            check("V", f"V6 L0-01@{w} 场景圆角与面板一致", d["sceneR"] == d["panelR"], f'{d["sceneR"]}/{d["panelR"]}')

        # V7 金色泄漏（dir / sol::before / 重试）
        ctx, pg, external, errors = new_page(browser, 1280, 900)
        pg.goto(BASE + "vol2/L1-02.html", wait_until="load")
        pg.wait_for_timeout(600)
        leaks = pg.evaluate("""() => { const d = document.querySelector('.lesson-nav .dir');
          const s = document.querySelector('details.sol summary');
          return { dir: d ? getComputedStyle(d).color : null,
            sol: s ? getComputedStyle(s, '::before').color : null }; }""")
        check("V", "V7 上下课方向去金", leaks["dir"] and not is_gold(leaks["dir"]), str(leaks["dir"]))
        check("V", "V7 解答展开号去金", leaks["sol"] and not is_gold(leaks["sol"]), str(leaks["sol"]))
        ctx.close()

        # C2/C5 顶栏 aria 与占位语
        ctx, pg, external, errors = new_page(browser, 390, 844)
        pg.goto(BASE + "sample/L0-01.html", wait_until="load")
        pg.wait_for_timeout(600)
        labels = pg.evaluate("""() => {
          const t = document.querySelector('.top-tools summary');
          const o = document.querySelector('.topnav .ld-lesson-off');
          const sr = o && o.querySelector('.v51-sr-only');
          return { tools: t ? t.getAttribute('aria-label') : null,
            off: o ? o.textContent.trim() : null };
        }""")
        # 07 轮把占位名从 aria-label 改成 v51-sr-only 真实文本（span 映射 generic，ARIA 1.2 不取 aria-label）。
        # 门禁不看实现载体，改看「可访问名里必须有这句」，比只看属性更严。
        off_name = pg.locator(".topnav").aria_snapshot()
        check("V", "C5 工具菜单 aria 简化", labels["tools"] == "工具菜单", str(labels["tools"]))
        check("V", "C5 无上一课占位语（可访问名）",
              "本页没有上一课" in (labels["off"] or "") and "本页没有上一课" in off_name,
              f'{labels["off"]} / snapshot={off_name.splitlines()[-1] if off_name else ""}')
        ctx.close()

        # C3 静态 meta 与脚本 IDLE_META
        ctx, pg, external, errors = new_page(browser, 1280, 900, no_js=True)
        pg.goto(BASE + "search.html", wait_until="load")
        static_meta = pg.inner_text("#meta")
        check("V", "C3 禁用 JS 静态 meta 只留事实", static_meta.strip() == "全书 178 节课，索引收录 1280 个小节", static_meta)
        ctx.close()
        ctx, pg, external, errors = new_page(browser, 1280, 900)
        pg.goto(BASE + "search.html", wait_until="load")
        pg.wait_for_timeout(700)
        js_meta = pg.inner_text("#meta")
        check("V", "C3 脚本补检索提示", "输入关键词后开始检索" in js_meta, js_meta)
        pg.fill("#q", "的")
        pg.wait_for_timeout(900)
        hit_meta = pg.inner_text("#meta")
        check("V", "C5 搜索结果用「条」", re.search(r"找到 \d+ 条", hit_meta) is not None, hit_meta)
        ph = pg.get_attribute("#q", "placeholder")
        check("V", "C5 示例省略号六点", ph.rstrip().endswith("……"), ph)
        ctx.close()

        # C1/C4 文案
        ctx, pg, external, errors = new_page(browser, 1280, 900)
        pg.goto(BASE + "search.html", wait_until="load")
        pg.wait_for_timeout(500)
        pg.fill("#q", "zzzzqqq")
        pg.wait_for_timeout(800)
        stext = pg.inner_text(".sr-empty")
        check("V", "C1 search 空态去掉清空提示", stext.startswith("没有找到匹配的小节。换个词试试。") and "清空搜索框" not in stext, stext)
        ctx.close()
        ctx, pg, external, errors = new_page(browser, 1280, 900)
        pg.goto(BASE + "spec.html", wait_until="load")
        pg.wait_for_timeout(400)
        spec = pg.evaluate("""() => { const p = [...document.querySelectorAll('p')].find(x => x.textContent.includes('顶部课节导航')); return p ? p.textContent.trim() : ''; }""")
        check("V", "C4 spec 顶栏说明已更新", "三件一组" in spec and "aria-current" in spec, spec)
        check("V", "C4 spec 删除旧表述", not any(x in spec for x in ("两位数字", "当前课反白", "六节")), spec)
        ctx.close()

        # ---------- G. 交互回归 ----------
        for w, h in WIDTHS:
            ctx, pg, external, errors = new_page(browser, w, h)
            pg.goto(BASE + "sample/L0-01.html", wait_until="load")
            pg.wait_for_timeout(800)
            pg.evaluate("document.documentElement.style.scrollBehavior='auto'")
            pg.evaluate("""() => { const ts = document.querySelectorAll('.term'); const t = ts[Math.min(8, ts.length-1)]; window.scrollTo(0, Math.max(0, t.getBoundingClientRect().top + scrollY - 200)); }""")
            pg.wait_for_timeout(300)
            before = pg.evaluate("() => { const a = document.querySelector('article.lesson'); return { w: Math.round(a.getBoundingClientRect().width), h: a.scrollHeight, y: Math.round(scrollY) }; }")
            pg.evaluate("() => document.querySelectorAll('.term')[Math.min(8, document.querySelectorAll('.term').length-1)].click()")
            pg.wait_for_timeout(500)
            mid = pg.evaluate("() => { const a = document.querySelector('article.lesson'); const p = document.querySelector('.gloss-panel'); return { w: Math.round(a.getBoundingClientRect().width), h: a.scrollHeight, y: Math.round(scrollY), open: !!p && getComputedStyle(p).display !== 'none' }; }")
            check("G", f"L0-01@{w} 词条开卡宽高不变", before["w"] == mid["w"] and before["h"] == mid["h"], f'{before["w"]}x{before["h"]} → {mid["w"]}x{mid["h"]}')
            check("G", f"L0-01@{w} 词条开卡 scrollY 不变", before["y"] == mid["y"], f'{before["y"]} → {mid["y"]}')
            check("G", f"L0-01@{w} 词条浮层已打开", mid["open"], str(mid["open"]))
            pg.keyboard.press("Escape")
            pg.wait_for_timeout(350)
            after = pg.evaluate("() => { const a = document.querySelector('article.lesson'); return { w: Math.round(a.getBoundingClientRect().width), h: a.scrollHeight, y: Math.round(scrollY), focus: document.activeElement.className }; }")
            check("G", f"L0-01@{w} 词条关闭回位", after["y"] == before["y"] and "term" in after["focus"], f'y {before["y"]}→{after["y"]}, focus {after["focus"]}')
            pg.evaluate("document.documentElement.style.scrollBehavior='auto'")
            pg.evaluate("() => { document.querySelectorAll('.eq')[2].scrollIntoView({block:'center', behavior:'instant'}); }")
            pg.wait_for_timeout(300)
            fb = pg.evaluate("() => { const a = document.querySelector('article.lesson'); const r = document.querySelectorAll('.eq')[2].getBoundingClientRect(); return { w: Math.round(a.getBoundingClientRect().width), h: a.scrollHeight, y: Math.round(scrollY), eqb: Math.round(r.bottom), vh: innerHeight }; }")
            pg.evaluate("() => document.querySelectorAll('.eq')[2].click()")
            pg.wait_for_timeout(500)
            fm = pg.evaluate("() => { const a = document.querySelector('article.lesson'); const p = document.querySelector('.fc-panel'); const r = document.querySelectorAll('.eq')[2].getBoundingClientRect(); return { w: Math.round(a.getBoundingClientRect().width), h: a.scrollHeight, y: Math.round(scrollY), open: !!p && getComputedStyle(p).display !== 'none', eqb: Math.round(r.bottom), sheetTop: p ? Math.round(p.getBoundingClientRect().top) : null }; }")
            check("G", f"L0-01@{w} 公式卡开卡宽高不变", fb["w"] == fm["w"] and fb["h"] == fm["h"], f'{fb["w"]}x{fb["h"]} → {fm["w"]}x{fm["h"]}')
            # 07 轮起手机端弹层会主动抬升被遮住的公式（revealTrigger），故 390 不再要求 scrollY 不变；
            # 改为更严的几何门：只许向上滚，且开卡后公式底边距弹层顶 ≥10px、≤24px（不多滚）。
            if w >= 1000:
                check("G", f"L0-01@{w} 公式卡开卡 scrollY 不变", fb["y"] == fm["y"], f'{fb["y"]} → {fm["y"]}')
            else:
                gap = fm["sheetTop"] - fm["eqb"] if fm["sheetTop"] is not None else None
                check("G", f"L0-01@{w} 公式卡开卡只向上抬升",
                      fm["y"] >= fb["y"], f'y {fb["y"]} → {fm["y"]}（Δ{fm["y"] - fb["y"]}）')
                check("G", f"L0-01@{w} 公式底边在弹层上方 ≥10px",
                      gap is not None and 10 <= gap <= 24, f'gap={gap}（公式底 {fm["eqb"]} / 弹层顶 {fm["sheetTop"]}）')
            check("G", f"L0-01@{w} 公式浮层已打开", fm["open"], str(fm["open"]))
            pg.keyboard.press("Escape")
            pg.wait_for_timeout(300)
            ctx.close()

        browser.close()

    total = len(RESULTS)
    failed = [r for r in RESULTS if not r[2]]
    print("\n" + "=" * 60)
    print(f"断言 {total} 条，失败 {len(failed)} 条")
    if failed:
        print("失败项：")
        for item, name, _, detail in failed:
            print(f"  [{item}] {name}  {detail}")
    else:
        print("全部通过")


if __name__ == "__main__":
    main()
