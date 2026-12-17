#!/usr/bin/env python3
"""补充审计：锚点遮挡、reduced-motion、键盘面板、触控目标、打印溢出、
画布可访问名、横向滚动容器、以及基于像素采样的真实对比度。

用法：python3 scripts/audit/deep-probe.py --base http://127.0.0.1:8899 --out reports/deep-baseline
"""
from __future__ import annotations

import argparse
import json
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

ANCHOR_JS = r"""
() => {
  const tb = document.querySelector('.topbar');
  const h = tb ? tb.getBoundingClientRect().height : 0;
  const targets = [...document.querySelectorAll('section[id],h2[id],h3[id],div[id^="s-"]')].slice(0, 8);
  return targets.map((el) => {
    el.scrollIntoView();
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return { id: el.id, top: Math.round(r.top), topbar: Math.round(h),
             scrollMargin: cs.scrollMarginTop, hidden: r.top < h - 1 };
  });
}
"""

MOTION_JS = r"""
() => {
  const anims = document.getAnimations ? document.getAnimations() : [];
  const running = anims.filter((a) => a.playState === 'running');
  const videos = [...document.querySelectorAll('video')].map((v) => ({
    src: (v.currentSrc || v.src || '').split('/').slice(-1)[0],
    paused: v.paused, autoplay: v.autoplay, loop: v.loop
  }));
  return {
    animations: anims.length,
    running: running.length,
    names: running.slice(0, 8).map((a) => (a.animationName || a.constructor.name)),
    videos,
  };
}
"""

TAP_JS = r"""
() => {
  const els = [...document.querySelectorAll('a[href],button,input,select,textarea,summary,[role="button"]')];
  const small = [];
  for (const el of els) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    if (r.width < 24 || r.height < 24) {
      small.push({ tag: el.tagName.toLowerCase(), text: (el.textContent || '').trim().slice(0, 24),
                   w: Math.round(r.width), h: Math.round(r.height),
                   cls: (el.className && String(el.className).slice(0, 40)) || '' });
    }
  }
  return { total: els.length, small };
}
"""

PRINT_JS = r"""
() => ({
  scrollWidth: document.documentElement.scrollWidth,
  clientWidth: document.documentElement.clientWidth,
  bodyBg: getComputedStyle(document.body).backgroundColor,
  color: getComputedStyle(document.body).color,
})
"""

CANVAS_JS = r"""
() => {
  const out = [];
  for (const c of document.querySelectorAll('canvas,svg')) {
    if (c.tagName === 'svg' && c.closest('a,button')) continue;
    const r = c.getBoundingClientRect();
    if (r.width < 40 || r.height < 40) continue;
    out.push({
      tag: c.tagName.toLowerCase(),
      w: Math.round(r.width), h: Math.round(r.height),
      role: c.getAttribute('role'),
      label: c.getAttribute('aria-label'),
      hidden: c.getAttribute('aria-hidden'),
      title: c.querySelector(':scope > title') ? c.querySelector(':scope > title').textContent : null,
    });
  }
  return out;
}
"""

SCROLLBOX_JS = r"""
() => {
  const out = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (!/(auto|scroll)/.test(cs.overflowX + cs.overflowY)) continue;
    const dx = el.scrollWidth - el.clientWidth;
    const dy = el.scrollHeight - el.clientHeight;
    if (dx > 2) out.push({
      tag: el.tagName.toLowerCase(), cls: (el.className && String(el.className).slice(0, 50)) || '',
      id: el.id || '', dx, clientW: el.clientWidth, scrollW: el.scrollWidth,
      overflowX: cs.overflowX,
      text: (el.textContent || '').trim().slice(0, 40),
    });
  }
  return out.slice(0, 20);
}
"""

# 像素采样对比度：把文字设为透明后截取元素区域，取背景亮度分布
SAMPLE_JS = r"""
() => {
  function parseColor(s) {
    const m = s.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(/[,\s/]+/).filter(Boolean).map(Number);
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  }
  const cands = [];
  const faded = (el) => {
    let n = el;
    while (n && n !== document.documentElement) {
      if (parseFloat(getComputedStyle(n).opacity) === 0) return true;
      n = n.parentElement;
    }
    return false;
  };
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    if (faded(el)) continue;
    if (cs.backgroundImage !== 'none') continue;
    let hasText = false;
    for (const n of el.childNodes) if (n.nodeType === 3 && n.textContent.trim().length > 3) hasText = true;
    if (!hasText) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 24 || r.height < 10) continue;
    if (r.bottom < 0 || r.top > innerHeight) continue;
    const fg = parseColor(cs.color);
    if (!fg) continue;
    cands.push({
      el, idx: cands.length,
      text: (el.textContent || '').trim().slice(0, 40),
      color: fg, size: parseFloat(cs.fontSize),
      bold: parseInt(cs.fontWeight, 10) >= 700,
      rect: { x: r.x, y: r.y, w: r.width, h: Math.min(r.height, 40) },
    });
    if (cands.length >= 26) break;
  }
  cands.forEach((c, i) => c.el.setAttribute('data-ctr', String(i)));
  return cands.map((c) => ({
    i: c.idx, text: c.text, color: c.color, size: c.size, bold: c.bold, rect: c.rect,
  }));
}
"""


def lum(rgb):
    def f(v):
        v /= 255.0
        return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2])


def ratio(a, b):
    la, lb = lum(a), lum(b)
    return (max(la, lb) + 0.05) / (min(la, lb) + 0.05)


def pixel_contrast(page, shot_dir: Path, slug, vw, samples):
    from PIL import Image

    results = []
    if not samples:
        return results
    page.add_style_tag(content="""
      body *{color:transparent!important;text-shadow:none!important;-webkit-text-fill-color:transparent!important}
      body *{caret-color:transparent!important}
    """)
    page.evaluate("() => document.querySelectorAll('video').forEach(v => { try { v.pause(); } catch(e) {} })")
    page.wait_for_timeout(250)
    shot = shot_dir / f"bg-{slug}-{vw}.png"
    page.screenshot(path=str(shot), full_page=False)
    img = Image.open(shot).convert("RGB")
    W, H = img.size
    for s in samples:
        r = s["rect"]
        x0 = max(0, int(r["x"]))
        y0 = max(0, int(r["y"]))
        x1 = min(W, int(r["x"] + r["w"]))
        y1 = min(H, int(r["y"] + r["h"]))
        if x1 - x0 < 2 or y1 - y0 < 2:
            continue
        px = list(img.crop((x0, y0, x1, y1)).getdata())
        # 文本是浅色时用最亮背景，深色时用最暗背景
        fg = (s["color"]["r"], s["color"]["g"], s["color"]["b"])
        light_text = lum(fg) > 0.35
        px.sort(key=lum)
        bg = px[int(len(px) * 0.9)] if light_text else px[int(len(px) * 0.1)]
        cr = ratio(fg, bg)
        large = s["size"] >= 24 or (s["size"] >= 18.66 and s["bold"])
        need = 3.0 if large else 4.5
        results.append({
            "text": s["text"], "ratio": round(cr, 2), "need": need, "pass": cr >= need,
            "fg": fg, "bg": bg, "size": s["size"],
        })
    return results


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="http://127.0.0.1:8899")
    ap.add_argument("--out", default="reports/deep")
    args = ap.parse_args()
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)

    report = []
    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--no-sandbox"], executable_path=p.chromium.executable_path)

        # 1) 锚点遮挡 + 横向滚动容器 + 画布 + 触控目标 + 对比度
        for vw, vh, tag in [(1280, 900, "d"), (390, 844, "m")]:
            ctx = browser.new_context(viewport={"width": vw, "height": vh})
            for slug, path in PAGES:
                page = ctx.new_page()
                page.goto(f"{args.base}/{path}", wait_until="load", timeout=45000)
                page.wait_for_timeout(900)
                anchors = page.evaluate(ANCHOR_JS) if slug.startswith("lesson") else []
                # 复位滚动
                page.evaluate("() => window.scrollTo(0,0)")
                page.wait_for_timeout(200)
                scrollboxes = page.evaluate(SCROLLBOX_JS)
                tap = page.evaluate(TAP_JS)
                canvases = page.evaluate(CANVAS_JS)
                samples = page.evaluate(SAMPLE_JS)
                ctr = pixel_contrast(page, out, slug, vw, samples)
                ctr.sort(key=lambda x: x["ratio"])
                report.append({
                    "vw": vw, "page": path, "anchors": anchors,
                    "scrollboxes": scrollboxes,
                    "tapSmall": tap["small"][:10], "tapTotal": tap["total"],
                    "canvases": canvases,
                    "contrastPixel": ctr[:8],
                    "contrastFails": [c for c in ctr if not c["pass"]],
                })
                page.close()
            ctx.close()

        # 2) reduced-motion
        for reduce in ("no-preference", "reduce"):
            ctx = browser.new_context(viewport={"width": 1280, "height": 900},
                                      reduced_motion=reduce)
            page = ctx.new_page()
            page.goto(f"{args.base}/index.html", wait_until="load")
            page.wait_for_timeout(1500)
            m = page.evaluate(MOTION_JS)
            page.screenshot(path=str(out / f"motion-{reduce}.png"))
            report.append({"motion": reduce, **m})
            page.close()
            ctx.close()

        # 3) 打印
        for slug, path in PAGES:
            page = browser.new_page(viewport={"width": 1280, "height": 900})
            page.goto(f"{args.base}/{path}", wait_until="load")
            page.wait_for_timeout(700)
            page.emulate_media(media="print")
            page.wait_for_timeout(200)
            info = page.evaluate(PRINT_JS)
            page.screenshot(path=str(out / f"print-{slug}.png"), full_page=False)
            report.append({"print": path, **info})
            page.close()

        # 4) 公式卡 / 词条键盘交互（课页）
        page = browser.new_page(viewport={"width": 1280, "height": 900})
        page.goto(f"{args.base}/vol8/L7-07.html", wait_until="load")
        page.wait_for_timeout(1200)
        kb = {}
        term = page.locator(".term").first
        term.focus()
        page.keyboard.press("Enter")
        page.wait_for_timeout(500)
        kb["termAfterEnter"] = page.evaluate("""() => {
          const p = document.querySelector('.gloss-panel,.gloss-panel[open],.gc-panel');
          return { panel: !!p, visible: p ? getComputedStyle(p).display !== 'none' : false,
                   focus: document.activeElement ? (document.activeElement.className || document.activeElement.tagName) : null };
        }""")
        page.keyboard.press("Escape")
        page.wait_for_timeout(400)
        kb["afterEscape"] = page.evaluate("""() => ({
          focus: document.activeElement ? (document.activeElement.className || document.activeElement.tagName) : null })""")
        eq = page.locator(".eq").first
        if eq.count():
            eq.focus()
            page.keyboard.press("Enter")
            page.wait_for_timeout(500)
            kb["eqAfterEnter"] = page.evaluate("""() => {
              const p = document.querySelector('.fc-panel');
              return { panel: !!p, focus: document.activeElement ? (document.activeElement.className || document.activeElement.tagName) : null };
            }""")
            page.keyboard.press("Escape")
            page.wait_for_timeout(300)
            kb["eqAfterEscape"] = page.evaluate("""() => ({
              focus: document.activeElement ? (document.activeElement.className || document.activeElement.tagName) : null })""")
        report.append({"keyboard": "vol8/L7-07.html", **kb})
        page.close()
        browser.close()

    (out / "deep.json").write_text(json.dumps(report, ensure_ascii=False, indent=1))

    print("== 锚点遮挡 ==")
    for r in report:
        if "anchors" in r and r["anchors"]:
            bad = [a for a in r["anchors"] if a["hidden"]]
            print(f"  {r['vw']} {r['page']}: 检查 {len(r['anchors'])}，被顶栏遮挡 {len(bad)}",
                  [(a["id"], a["top"], a["topbar"], a["scrollMargin"]) for a in bad][:3])
    print("== 横向滚动容器 ==")
    for r in report:
        if "scrollboxes" in r and r["scrollboxes"]:
            print(f"  {r['vw']} {r['page']}: {len(r['scrollboxes'])} 个",
                  [(s["tag"], s["cls"][:18], s["dx"], s["overflowX"]) for s in r["scrollboxes"][:4]])
    print("== 触控目标 <24px ==")
    for r in report:
        if "tapSmall" in r and r["tapSmall"]:
            print(f"  {r['vw']} {r['page']}: {len(r['tapSmall'])}/{r['tapTotal']}",
                  [(t["tag"], t["text"][:10], t["w"], t["h"]) for t in r["tapSmall"][:4]])
    print("== 像素对比度不达标 ==")
    for r in report:
        if "contrastFails" in r and r["contrastFails"]:
            print(f"  {r['vw']} {r['page']}: {len(r['contrastFails'])} 条",
                  [(c["ratio"], c["text"][:18]) for c in r["contrastFails"][:4]])
    print("== reduced-motion ==")
    for r in report:
        if "motion" in r:
            print(" ", r["motion"], "animations", r["animations"], "running", r["running"], "videos", r["videos"])
    print("== 打印 ==")
    for r in report:
        if "print" in r:
            print(f"  {r['print']}: scrollW={r['scrollWidth']} clientW={r['clientWidth']} bg={r['bodyBg']} color={r['color']}")
    print("== 键盘 ==")
    for r in report:
        if "keyboard" in r:
            print(" ", {k: v for k, v in r.items() if k != "keyboard"})


if __name__ == "__main__":
    main()
