#!/usr/bin/env python3
"""landau-v3 每小时打磨轮：网页模拟审计。

对指定页面在 chromium/firefox/webkit 三引擎、1280/390 两宽度下采集：
console error / pageerror / 请求失败 / 外链、横向溢出、对比度、焦点可见性、
Tab 顺序、标题层级、图片 alt、打印媒体可见性，并落 PNG 截图。

用法：
  python3 scripts/audit/round-audit.py --base http://127.0.0.1:8899 \
      --out reports/audit-20261218-02 [--browsers chromium,firefox,webkit]
"""
from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

PAGES = [
    ("home", "index.html"),
    ("lesson-1", "sample/L0-01.html"),
    ("lesson-4", "vol4/L3-08.html"),
    ("lesson-8", "vol8/L7-07.html"),
    ("tool-search", "search.html"),
    ("tool-symbols", "symbols.html"),
    ("tool-progress", "progress.html"),
]
VIEWPORTS = [("1280", 1280, 900), ("390", 390, 844)]

AUDIT_JS = r"""
() => {
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;

  // 横向溢出：文档级 + 元素级
  const docOverflow = Math.max(
    document.documentElement.scrollWidth,
    document.body ? document.body.scrollWidth : 0
  ) - vw;

  const offenders = [];
  const all = document.body ? document.body.querySelectorAll('*') : [];
  for (const el of all) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) continue;
    if (cs.position === 'fixed') continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    const over = Math.round(Math.max(r.right - vw, -r.left));
    if (over > 2) {
      offenders.push({
        tag: el.tagName.toLowerCase(),
        cls: (el.className && String(el.className).slice(0, 80)) || '',
        id: el.id || '',
        over,
        text: (el.textContent || '').trim().slice(0, 40),
      });
    }
  }
  offenders.sort((a, b) => b.over - a.over);

  // 文本对比度：取叶子文本元素的 color 与最近不透明祖先背景
  function parseColor(s) {
    const m = s.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(/[,\s/]+/).filter(Boolean).map(Number);
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  }
  function blend(fg, bg) {
    const a = fg.a;
    return {
      r: fg.r * a + bg.r * (1 - a),
      g: fg.g * a + bg.g * (1 - a),
      b: fg.b * a + bg.b * (1 - a),
      a: 1,
    };
  }
  function lum(c) {
    const f = (v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  }
  function ratio(a, b) {
    const l1 = lum(a), l2 = lum(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }
  function bgOf(el) {
    let node = el, acc = null;
    while (node && node !== document.documentElement) {
      const cs = getComputedStyle(node);
      if (cs.backgroundImage && cs.backgroundImage !== 'none') return null; // 背景图无法稳定估算
      const c = parseColor(cs.backgroundColor);
      if (c && c.a > 0) {
        acc = acc ? blend(acc, c) : c;
        if (acc.a >= 0.99) return acc;
      }
      node = node.parentElement;
    }
    const bodyBg = parseColor(getComputedStyle(document.body).backgroundColor);
    const base = { r: 0, g: 0, b: 0, a: 1 };
    if (acc) return blend(acc, base);
    if (bodyBg && bodyBg.a > 0) return bodyBg.a >= 0.99 ? bodyBg : blend(bodyBg, base);
    return base;
  }
  const contrasts = [];
  const seen = new Set();
  const faded = (el) => {
    let n = el;
    while (n && n !== document.documentElement) {
      if (parseFloat(getComputedStyle(n).opacity) === 0) return true;
      n = n.parentElement;
    }
    return false;
  };
  for (const el of all) {
    if (seen.has(el)) continue;
    seen.add(el);
    if (!el.childNodes.length) continue;
    let hasText = false;
    for (const n of el.childNodes) if (n.nodeType === 3 && n.textContent.trim()) hasText = true;
    if (!hasText) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    if (faded(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) continue;
    const fg = parseColor(cs.color);
    if (!fg) continue;
    const bg = bgOf(el);
    if (!bg) continue;
    const eff = fg.a < 1 ? blend(fg, bg) : fg;
    const cr = ratio(eff, bg);
    const size = parseFloat(cs.fontSize);
    const bold = parseInt(cs.fontWeight, 10) >= 700;
    const large = size >= 24 || (size >= 18.66 && bold);
    const need = large ? 3 : 4.5;
    contrasts.push({
      ratio: Math.round(cr * 100) / 100,
      need,
      pass: cr >= need,
      tag: el.tagName.toLowerCase(),
      cls: (el.className && String(el.className).slice(0, 60)) || '',
      text: (el.textContent || '').trim().slice(0, 40),
      color: cs.color,
      bg: `rgb(${Math.round(bg.r)},${Math.round(bg.g)},${Math.round(bg.b)})`,
      size,
    });
  }
  contrasts.sort((a, b) => a.ratio - b.ratio);

  // 标题层级
  const heads = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')]
    .filter((h) => getComputedStyle(h).display !== 'none')
    .map((h) => ({ level: +h.tagName[1], text: h.textContent.trim().slice(0, 40) }));
  let jumps = [];
  for (let i = 1; i < heads.length; i++) {
    if (heads[i].level - heads[i - 1].level > 1) {
      jumps.push(`${heads[i - 1].level}->${heads[i].level}: ${heads[i].text}`);
    }
  }

  // 图片 alt
  const imgs = [...document.images];
  const missingAlt = imgs
    .filter((i) => !i.hasAttribute('alt'))
    .map((i) => (i.currentSrc || i.src || '').split('/').slice(-1)[0]);

  // 可聚焦元素
  const focusables = [...document.querySelectorAll(
    'a[href],button,input,select,textarea,summary,[tabindex]:not([tabindex="-1"]),audio[controls],video[controls]'
  )].filter((el) => {
    const cs = getComputedStyle(el);
    return cs.display !== 'none' && cs.visibility !== 'hidden' && el.getBoundingClientRect().width > 1;
  });

  return {
    vw, vh,
    docOverflow,
    offenders: offenders.slice(0, 12),
    overflowCount: offenders.length,
    contrasts,
    contrastMin: contrasts.length ? contrasts[0].ratio : null,
    contrastFails: contrasts.filter((c) => !c.pass).length,
    contrastSamples: contrasts.length,
    heads,
    headingJumps: jumps,
    imgs: imgs.length,
    missingAlt,
    focusableCount: focusables.length,
    title: document.title,
    lang: document.documentElement.lang,
  };
}
"""

FOCUS_JS = r"""
() => {
  const el = document.activeElement;
  if (!el || el === document.body) return null;
  const cs = getComputedStyle(el);
  const within = el.parentElement ? el.parentElement.closest(':focus-within') : null;
  const withinShadow = within ? getComputedStyle(within).boxShadow : 'none';
  const own =
    (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) ||
    (cs.boxShadow && cs.boxShadow !== 'none');
  const group = !!(withinShadow && withinShadow !== 'none');
  return {
    tag: el.tagName.toLowerCase(),
    cls: (el.className && String(el.className).slice(0, 60)) || '',
    text: (el.textContent || '').trim().slice(0, 40),
    outline: `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor}`,
    boxShadow: cs.boxShadow,
    visible: own || group,
    via: own ? 'self' : (group ? 'focus-within' : 'none'),
  };
}
"""

FOCUS_LAST_JS = r"""
() => {
  const list = [...document.querySelectorAll(
    'a[href],button,input,select,textarea,summary,[tabindex]:not([tabindex="-1"]),audio[controls],video[controls]'
  )].filter((el) => {
    const cs = getComputedStyle(el);
    return cs.display !== 'none' && cs.visibility !== 'hidden' && el.getBoundingClientRect().width > 1;
  });
  return list.length > 0 && list[list.length - 1] === document.activeElement;
}
"""

PRINT_JS = r"""
() => {
  const pick = (sel) => [...document.querySelectorAll(sel)].map((el) => {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return { sel, display: cs.display, visibility: cs.visibility, h: Math.round(r.height) };
  });
  return {
    article: pick('article'),
    main: pick('main'),
    topbar: pick('.topbar'),
    nav: pick('nav'),
    forms: pick('form,input[type=search]'),
  };
}
"""


def run(browser_name, base, outdir, pages, viewports):
    results = []
    with sync_playwright() as p:
        btype = getattr(p, browser_name)
        kwargs = {"args": ["--no-sandbox"]} if browser_name == "chromium" else {}
        if browser_name == "chromium":
            # 沙箱只装了完整 chrome，没有 chromium_headless_shell
            kwargs["executable_path"] = btype.executable_path
        try:
            browser = btype.launch(**kwargs)
        except Exception as e:  # noqa: BLE001
            return [{"browser": browser_name, "blocked": str(e).splitlines()[0][:300]}]
        for vname, w, h in viewports:
            ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=1)
            for slug, path in pages:
                page = ctx.new_page()
                console_errors, page_errors, failed, external = [], [], [], []
                page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
                page.on("pageerror", lambda e: page_errors.append(str(e)))
                page.on("requestfailed", lambda r: failed.append(f"{r.url} :: {r.failure}"))
                page.on("request", lambda r: external.append(r.url)
                        if not (r.url.startswith(base) or r.url.startswith("data:") or r.url.startswith("blob:")) else None)
                url = f"{base}/{path}"
                try:
                    page.goto(url, wait_until="load", timeout=45000)
                except Exception as e:  # noqa: BLE001
                    results.append({"browser": browser_name, "viewport": vname, "page": path,
                                    "fatal": f"goto: {e}"})
                    page.close()
                    continue
                try:
                    page.wait_for_load_state("networkidle", timeout=15000)
                except Exception:  # noqa: BLE001
                    pass
                page.wait_for_timeout(900)

                data = page.evaluate(AUDIT_JS)

                # 先截屏，再做 Tab 与打印，避免焦点/媒体切换改变画面
                shot = outdir / f"{slug}-{vname}-{browser_name}.png"
                try:
                    page.screenshot(path=str(shot), full_page=False)
                except Exception:  # noqa: BLE001
                    pass

                # Tab 顺序与焦点可见性（前 12 个）
                tabs = []
                try:
                    page.evaluate("() => { document.body.focus(); }")
                    page.keyboard.press("Tab")
                    for _ in range(12):
                        info = page.evaluate(FOCUS_JS)
                        if info and info["tag"] not in ("html", "body"):
                            tabs.append(info)
                        # 已是页内最后一个可聚焦元素：下一次 Tab 交给浏览器 UI，
                        # headless 下焦点会原地不动，不能记为「焦点不可见」
                        if page.evaluate(FOCUS_LAST_JS):
                            break
                        page.keyboard.press("Tab")
                except Exception as e:  # noqa: BLE001
                    tabs.append({"error": str(e)})

                # 打印媒体
                print_info = {}
                pdf_ok = None
                try:
                    page.emulate_media(media="print")
                    page.wait_for_timeout(200)
                    print_info = page.evaluate(PRINT_JS)
                    shot = outdir / f"{slug}-{vname}-{browser_name}-print.png"
                    page.screenshot(path=str(shot), full_page=False)
                    if browser_name == "chromium":
                        page.pdf(path=str(outdir / f"{slug}-{vname}-{browser_name}.pdf"),
                                 format="A4", print_background=True)
                        pdf_ok = True
                    page.emulate_media(media="screen")
                except Exception as e:  # noqa: BLE001
                    print_info = {"error": str(e)}

                data.update({
                    "browser": browser_name,
                    "viewport": vname,
                    "page": path,
                    "url": url,
                    "consoleErrors": console_errors,
                    "pageErrors": page_errors,
                    "requestFailed": failed,
                    "externalRequests": external,
                    "tabs": tabs,
                    "tabFocusVisible": sum(1 for t in tabs if t.get("visible")),
                    "tabCount": len([t for t in tabs if "tag" in t]),
                    "print": print_info,
                    "pdf": bool(pdf_ok),
                    "screenshot": str(shot),
                })
                results.append(data)
                page.close()
            ctx.close()
        browser.close()
    return results


def summarize(results):
    rows = []
    for r in results:
        if "fatal" in r:
            rows.append({**r, "summary": {"fatal": True}})
            continue
        worst = [c for c in r["contrasts"][:5]]
        rows.append({
            "browser": r["browser"],
            "viewport": r["viewport"],
            "page": r["page"],
            "title": r.get("title"),
            "docOverflow": r["docOverflow"],
            "overflowCount": r["overflowCount"],
            "overflowTop": r["offenders"][:3],
            "consoleErrors": len(r["consoleErrors"]),
            "consoleErrorList": r["consoleErrors"][:5],
            "pageErrors": len(r["pageErrors"]),
            "pageErrorList": r["pageErrors"][:3],
            "requestFailed": len(r["requestFailed"]),
            "requestFailedList": r["requestFailed"][:3],
            "externalRequests": len(r["externalRequests"]),
            "externalList": r["externalRequests"][:5],
            "contrastMin": r["contrastMin"],
            "contrastFails": r["contrastFails"],
            "contrastSamples": r["contrastSamples"],
            "worstContrast": worst,
            "h1": sum(1 for h in r["heads"] if h["level"] == 1),
            "headingJumps": r["headingJumps"],
            "imgs": r["imgs"],
            "missingAlt": r["missingAlt"],
            "focusable": r["focusableCount"],
            "tabCount": r["tabCount"],
            "tabFocusVisible": r["tabFocusVisible"],
            "tabMissingVisible": [t for t in r["tabs"] if t.get("tag") and not t.get("visible")][:3],
            "print": r["print"],
            "screenshot": r["screenshot"],
        })
    return rows


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="http://127.0.0.1:8899")
    ap.add_argument("--out", default="reports/audit")
    ap.add_argument("--browsers", default="chromium,firefox,webkit")
    ap.add_argument("--pages", default="")
    args = ap.parse_args()

    outdir = Path(args.out)
    outdir.mkdir(parents=True, exist_ok=True)
    pages = PAGES
    if args.pages:
        wanted = set(args.pages.split(","))
        pages = [p for p in PAGES if p[0] in wanted or p[1] in wanted]

    all_results = []
    for b in args.browsers.split(","):
        print(f"[audit] {b} ...", flush=True)
        all_results.extend(run(b, args.base, outdir, pages, VIEWPORTS))

    (outdir / "raw.json").write_text(json.dumps(all_results, ensure_ascii=False, indent=1))
    rows = summarize(all_results)
    (outdir / "summary.json").write_text(json.dumps(rows, ensure_ascii=False, indent=1))

    # 控制台汇总
    print("\n=== 逐条 ===")
    print("engine   vw    page                 overflow  consoles  externals  contrast(min/fails)  h1  alt  tab(vis/all)")
    for r in rows:
        if r.get("summary", {}).get("fatal"):
            print(f"{r['browser']:8} {r['viewport']:4}  {r['page']:20} FATAL {r['fatal']}")
            continue
        tab = f"{r['tabFocusVisible']}/{r['tabCount']}"
        print(f"{r['browser']:8} {r['viewport']:4}  {r['page']:20} "
              f"{r['docOverflow']:>8} {r['consoleErrors']:>9} {r['externalRequests']:>10} "
              f"{str(r['contrastMin']):>8}/{r['contrastFails']:<12} {r['h1']:>3} {len(r['missingAlt']):>4} {tab:>10}")

    total_console = sum(r.get("consoleErrors", 0) for r in rows)
    total_ext = sum(r.get("externalRequests", 0) for r in rows)
    total_over = sum(1 for r in rows if r.get("docOverflow", 0) > 1)
    print(f"\n合计：console error {total_console}；外链请求 {total_ext}；文档横向溢出组合 {total_over}；组合数 {len(rows)}")
    return 0 if total_console == 0 and total_ext == 0 and total_over == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
