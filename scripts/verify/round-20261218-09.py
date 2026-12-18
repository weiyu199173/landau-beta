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
  if (art) {
    art.querySelectorAll('*').forEach(el => {
      const c = cs(el);
      if (!c || c.display === 'none') return;
      if (c.borderRadius && c.borderRadius !== '0px') radii.add(c.borderRadius);
    });
  }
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
  const lessonItems = nav ? [...nav.querySelectorAll('a.ld-nav-lesson')] : [];
  const toolItems = nav ? [...nav.querySelectorAll('a.ld-nav-tool')] : [];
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
    lessonColor: lessonItems[0] ? cs(lessonItems[0]).color : null,
    cur: cur ? { n: nav.querySelectorAll('[aria-current="page"]').length, text: (cur.textContent || '').trim() } : { n: 0, text: '' },
    toolsPanel: !!tools && cs(tools).display !== 'none',
    navW: nav ? nav.scrollWidth : null,
    navC: nav ? nav.clientWidth : null,
    artW: art ? Math.round(art.getBoundingClientRect().width) : null,
    artH: art ? art.scrollHeight : null,
    scene: art && art.querySelector('.lesson-head') ? cs(art.querySelector('.lesson-head'), '::before').height : null,
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    textLen: Math.max(...[...document.querySelectorAll("main")].map(m => m.innerText.trim().length), 0),
  };
}
"""


def rgb(s: str) -> tuple[int, int, int]:
    m = re.search(r"rgb\((\d+), (\d+), (\d+)\)", s or "")
    return (int(m.group(1)), int(m.group(2)), int(m.group(3))) if m else (0, 0, 0)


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

        # ---------- C. E2 顶栏分组 ----------
        for w, h in WIDTHS:
            d = data[("sample/L0-01.html", w)]
            tag = f"L0-01@{w}"
            if w == 1280:
                check("E2", f"{tag} 课节组与工具组各 ≥1 项", d["lessonItems"] >= 1 and d["toolItems"] >= 1,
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
                check("E4", f"{tag} 内页圆角 ≤ 3 个值", len(d["radii"]) <= 3, str(d["radii"]))
                check("E4", f"{tag} 同页阴影 ≤ 2 种", len(d["shadows"]) <= 2, str([s[:28] for s in d["shadows"]]))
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
            allowed = {"", "kicker", "fig-no", "dir", "no", "span", "div", "a"}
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
            check("E5", "浅色禁用文字 ≥3", cr >= 3, f"{cr:.2f}")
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
            fb = pg.evaluate("() => { const a = document.querySelector('article.lesson'); return { w: Math.round(a.getBoundingClientRect().width), h: a.scrollHeight, y: Math.round(scrollY) }; }")
            pg.evaluate("() => document.querySelectorAll('.eq')[2].click()")
            pg.wait_for_timeout(500)
            fm = pg.evaluate("() => { const a = document.querySelector('article.lesson'); const p = document.querySelector('.fc-panel'); return { w: Math.round(a.getBoundingClientRect().width), h: a.scrollHeight, y: Math.round(scrollY), open: !!p && getComputedStyle(p).display !== 'none' }; }")
            check("G", f"L0-01@{w} 公式卡开卡宽高不变", fb["w"] == fm["w"] and fb["h"] == fm["h"], f'{fb["w"]}x{fb["h"]} → {fm["w"]}x{fm["h"]}')
            check("G", f"L0-01@{w} 公式卡开卡 scrollY 不变", fb["y"] == fm["y"], f'{fb["y"]} → {fm["y"]}')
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
