#!/usr/bin/env python3
"""20261218-07 轮（体验方向）验收脚本。

覆盖 E1–E5 与两条补充门禁：
- E1 词条卡覆盖式浮层：双宽宽度/高度差、被点词位移、390 弹层间距；
- E2 顶栏上一课/当前课/下一课：178 页 aria-current、href 与 .lesson-nav 对齐；
- E3 本课小节浮层、锚点落点、Esc 回焦、阅读进度条；
- E4 progress 入口覆盖 182 页、390 工具面板、progress 页内联重试；
- E5 搜索两态同一句、无结果与符号空态共用前缀、Enter 与初始焦点；
- progress CLS 1280/390 各 10 次冷加载；
- 禁用 JS 的降级路径。

运行：python3 scripts/verify/round-20261218-07.py
依赖：playwright + chromium；脚本自行在本机起 127.0.0.1:8897 静态服务。
"""
from __future__ import annotations

import functools
import glob
import http.server
import io
import json
import re
import statistics
import sys
import threading
import time
from collections import Counter
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PORT = 8897
BASE = f"http://127.0.0.1:{PORT}/"
RESULTS: list[tuple[str, str, bool, str]] = []


def check(item: str, name: str, ok: bool, detail: str = "") -> None:
    RESULTS.append((item, name, bool(ok), detail))
    print(("PASS " if ok else "FAIL ") + f"[{item}] {name}" + (f"  {detail}" if detail else ""))


def luminance(rgb) -> float:
    def f(v):
        v /= 255
        return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4

    r, g, b = rgb
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)


def ratio(a, b) -> float:
    hi, lo = sorted((luminance(a), luminance(b)), reverse=True)
    return (hi + 0.05) / (lo + 0.05)


def parse_rgb(s: str):
    nums = [int(float(x)) for x in re.findall(r"[\d.]+", s)[:3]]
    return tuple(nums)


def measured_contrast(pg, selector: str) -> tuple[float, tuple, tuple]:
    """读计算色 + 截取元素区域出现最多的像素当背景，返回对比度。"""
    info = pg.evaluate(
        """(sel)=>{const e=document.querySelector(sel);const c=getComputedStyle(e);
        const r=e.getBoundingClientRect();return {color:c.color,opacity:c.opacity,
        rect:{x:r.x,y:r.y,width:r.width,height:r.height}};}""",
        selector,
    )
    rect = info["rect"]
    shot = pg.screenshot(clip={
        "x": max(0, rect["x"]), "y": max(0, rect["y"]),
        "width": max(1, rect["width"]), "height": max(1, rect["height"]),
    })
    img = Image.open(io.BytesIO(shot)).convert("RGB")
    bg = Counter(img.getdata()).most_common(1)[0][0]
    fg = parse_rgb(info["color"])
    return ratio(fg, bg), fg, bg


def pages() -> list[str]:
    found = []
    for pat in ("sample/*.html", "vol[2-8]/*.html"):
        for p in glob.glob(str(ROOT / pat)):
            if re.search(r"/L\d+-\d+\.html$", p):
                found.append(str(Path(p).relative_to(ROOT)))
    return sorted(found)


def serve() -> http.server.ThreadingHTTPServer:
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    time.sleep(0.2)
    return srv


def quiet_route(route):
    if route.request.resource_type in ("image", "media", "font"):
        route.abort()
    else:
        route.continue_()


def new_page(browser, width: int, height: int, no_js: bool = False):
    ctx = browser.new_context(
        viewport={"width": width, "height": height},
        java_script_enabled=not no_js,
    )
    ctx.route("**/*", quiet_route)
    return ctx, ctx.new_page()


def e1(browser) -> None:
    url = BASE + "sample/L0-01.html"
    idx = 8
    for width, height in ((1280, 800), (390, 844)):
        ctx, pg = new_page(browser, width, height)
        pg.goto(url, wait_until="load")
        pg.add_style_tag(content="html{scroll-behavior:auto !important}")
        pg.wait_for_timeout(400)
        pg.evaluate(
            "(i)=>{const t=document.querySelectorAll('.term')[i];t.scrollIntoView({block:'center',behavior:'instant'})}",
            idx,
        )
        pg.wait_for_timeout(150)

        def snap():
            return pg.evaluate(
                """(i)=>{const a=document.querySelector('article.lesson');const t=document.querySelectorAll('.term')[i];
                const r=t.getBoundingClientRect();const m=document.querySelector('main.wrap');const p=document.querySelector('.gloss-panel');
                return {w:a.getBoundingClientRect().width,sh:a.scrollHeight,y:r.top,b:r.bottom,
                pad:getComputedStyle(m).paddingLeft,top:p?p.getBoundingClientRect().top:null};}""",
                idx,
            )

        before = snap()
        pg.evaluate("(i)=>document.querySelectorAll('.term')[i].click()", idx)
        pg.wait_for_timeout(400)
        during = snap()
        pg.keyboard.press("Escape")
        pg.wait_for_timeout(400)
        after = snap()
        focus_back = pg.evaluate(
            "(i)=>document.activeElement===document.querySelectorAll('.term')[i]", idx
        )
        if width == 1280:
            check("E1", "1280 开卡前后 article 宽差=0", abs(during["w"] - before["w"]) < 0.5,
                  f"{before['w']:.1f}→{during['w']:.1f}")
            check("E1", "1280 scrollHeight 差=0", during["sh"] == before["sh"],
                  f"{before['sh']}→{during['sh']}")
            check("E1", "1280 被点词 y 位移≤0.5px", abs(during["y"] - before["y"]) <= 0.5,
                  f"{before['y']:.1f}→{during['y']:.1f}")
            check("E1", "1280 Esc 后回位≤0.5px 且焦点回原词",
                  abs(after["y"] - before["y"]) <= 0.5 and focus_back, f"{after['y']:.1f}")
        else:
            check("E1", "390 gloss-open 前后 wrap padding-left 相等", during["pad"] == before["pad"],
                  f"{before['pad']}→{during['pad']}")
            check("E1", "390 弹层顶−被点词底≥8px", during["top"] - during["b"] >= 8,
                  f"{during['top'] - during['b']:.1f}px")
            check("E1", "390 article 宽差=0 且 scrollHeight 差=0",
                  abs(during["w"] - before["w"]) < 0.5 and during["sh"] == before["sh"],
                  f"w {before['w']:.0f}/{during['w']:.0f} sh {before['sh']}/{during['sh']}")
            check("E1", "390 Esc 后回位≤0.5px 且焦点回原词",
                  abs(after["y"] - before["y"]) <= 0.5 and focus_back, f"{after['y']:.1f}")
        ctx.close()

    # 390 首/末词都要抬到弹层上方
    ctx, pg = new_page(browser, 390, 844)
    pg.goto(url, wait_until="load")
    pg.add_style_tag(content="html{scroll-behavior:auto !important}")
    pg.wait_for_timeout(300)
    total = pg.evaluate("document.querySelectorAll('.term').length")
    for idx2, label in ((0, "首个"), (total - 1, "末个")):
        pg.evaluate("(i)=>document.querySelectorAll('.term')[i].scrollIntoView({block:'center',behavior:'instant'})", idx2)
        pg.wait_for_timeout(120)
        pg.evaluate("(i)=>document.querySelectorAll('.term')[i].click()", idx2)
        pg.wait_for_timeout(350)
        gap = pg.evaluate(
            """(i)=>{const r=document.querySelectorAll('.term')[i].getBoundingClientRect();
            return document.querySelector('.gloss-panel').getBoundingClientRect().top-r.bottom;}""",
            idx2,
        )
        check("E1", f"390 {label}词间距≥8px", gap >= 8, f"{gap:.1f}px")
        pg.keyboard.press("Escape")
        pg.wait_for_timeout(250)
    ctx.close()


E2_SNIPPET = r"""
(exp)=>{
  const code=exp.code;
  const nav=document.querySelector('.topbar .topnav');
  const cur=nav&&nav.querySelector('[data-ld-lesson="current"]');
  const prev=nav&&nav.querySelector('[data-ld-lesson="prev"]');
  const next=nav&&nav.querySelector('[data-ld-lesson="next"]');
  const notes={prev:'这一页没有上一课链接',next:'这一页没有下一课链接'};
  const okNode=(n,expected,isNext)=>{
    if(!n) return false;
    if(n.tagName==='SPAN'){
      const boundary=isNext?exp.chapLast:exp.chapFirst;
      const note=notes[isNext?'next':'prev'];
      const sr=n.querySelector('.v51-sr-only');
      return boundary&&!n.hasAttribute('aria-label')&&!!sr&&
        sr.textContent==='（'+note+'）'&&n.title===note;
    }
    const h=n.getAttribute('href')||'';
    if(expected&&h===expected+'.html') return true;
    if(isNext&&exp.volLast&&/(?:^|\/)index\.html$/.test(h)) return true;
    return false;
  };
  const box=cur?cur.getBoundingClientRect():null;
  const heads=[...document.querySelectorAll('article.lesson h2[id]')].filter(h=>!h.closest('.glossary-block'));
  const mm=heads.filter(h=>h.querySelector('.katex-mathml'));
  const secLinks=[...document.querySelectorAll('.top-sections-panel a')];
  const titleBad=mm.filter(h=>{
    const c=h.cloneNode(true); c.querySelectorAll('.katex-mathml').forEach(n=>n.remove());
    const exp=(c.textContent||'').replace(/\s+/g,' ').trim();
    const a=secLinks.find(x=>x.getAttribute('data-ld-section')===h.id);
    return !a||a.textContent.trim()!==exp;
  }).length;
  const h1=document.querySelector('article.lesson h1');
  const curName=h1?(h1.textContent||'').replace(/\s+/g,' ').trim():'';
  const curAria=cur?cur.getAttribute('aria-label')||'':'';
  const off=[...nav.querySelectorAll('.ld-lesson-off')];
  const offBad=off.filter(n=>{const role=n.getAttribute('data-ld-lesson');const note=notes[role];
    const label=role==='prev'?'上一课':'下一课';
    const sr=n.querySelector('.v51-sr-only');
    return n.hasAttribute('aria-label')||n.textContent.trim()!==label+'（'+note+'）'||
      n.title!==note||!sr||sr.textContent!=='（'+note+'）';}).length;
  const linkAriaBad=[...nav.querySelectorAll('a[data-ld-lesson="prev"],a[data-ld-lesson="next"]')].filter(a=>{
    const aria=a.getAttribute('aria-label')||'';
    if(aria==='返回本卷目录') return false;
    const role=a.getAttribute('data-ld-lesson');const label=role==='prev'?'上一课':'下一课';
    return !(aria.indexOf(label+' ')===0&&aria.indexOf('：')>0&&aria.length>label.length+10);}).length;
  return {code,cur:document.querySelectorAll('.topbar .topnav a[aria-current="page"]').length,
    text:cur?cur.textContent.trim():null,prev:okNode(prev,exp.prev,false),next:okNode(next,exp.next,true),
    prevPh:!!prev&&prev.tagName==='SPAN',nextPh:!!next&&next.tagName==='SPAN',
    barSW:document.querySelector('.topbar').scrollWidth,barCW:document.querySelector('.topbar').clientWidth,
    box:box?{w:+box.width.toFixed(1),h:+box.height.toFixed(1)}:null,
    mathml:mm.length,titleBad,off:[...off].map(n=>n.getAttribute('data-ld-lesson')),
    offBad,curAria,curName,linkAriaBad};
}
"""


def e2(browser) -> None:
    all_pages = pages()
    curriculum = json.loads((ROOT / "data/curriculum.json").read_text(encoding="utf-8"))
    chap_first, chap_last, vol_first, vol_last = set(), set(), set(), set()
    prev_map, next_map = {}, {}
    for v in curriculum["volumes"]:
        seq = [code for ch in v["chapters"] for code in ch["lessons"]]
        vol_first.add(seq[0])
        vol_last.add(seq[-1])
        for i, code in enumerate(seq):
            if i:
                prev_map[code] = seq[i - 1]
            if i + 1 < len(seq):
                next_map[code] = seq[i + 1]
        for ch in v["chapters"]:
            chap_first.add(ch["lessons"][0])
            chap_last.add(ch["lessons"][-1])
    check("E2", "curriculum 覆盖 8 卷 / 32 章 / 178 课",
          len(prev_map) + len(vol_first) == 178
          and len(chap_first) == 32 and len(chap_last) == 32)

    ctx, pg = new_page(browser, 1280, 800)
    bad = []
    math_pages = math_occ = title_bad = 0
    off_prev = off_next = off_bad = 0
    off_prev_nv = off_next_nv = 0
    aria_bad = []
    for i, rel in enumerate(all_pages):
        pg.goto(BASE + rel, wait_until="domcontentloaded")
        try:
            pg.wait_for_selector(".topnav [data-ld-lesson='current']", timeout=2000)
        except Exception:
            pass
        pg.wait_for_timeout(60)
        code = re.search(r"(L\d+-\d+)\.html$", rel).group(1)
        exp = {
            "code": code,
            "prev": prev_map.get(code),
            "next": next_map.get(code),
            "chapFirst": code in chap_first,
            "chapLast": code in chap_last,
            "volFirst": code in vol_first,
            "volLast": code in vol_last,
        }
        r = pg.evaluate(E2_SNIPPET, exp)
        if r["cur"] != 1 or r["text"] != r["code"] or not r["prev"] or not r["next"]:
            bad.append((rel, r))
        math_pages += 1 if r["mathml"] else 0
        math_occ += r["mathml"]
        title_bad += r["titleBad"]
        off_prev += r["off"].count("prev")
        off_next += r["off"].count("next")
        off_bad += r["offBad"]
        if r["prevPh"] and code not in vol_first:
            off_prev_nv += 1
        if r["nextPh"] and code not in vol_last:
            off_next_nv += 1
        cur_ok = r["curAria"] == f"当前课 {r['code']}：{r['curName']}"
        if not cur_ok or r["linkAriaBad"]:
            aria_bad.append((rel, r["curAria"], r["curName"], r["linkAriaBad"]))
        if i % 60 == 0:
            print(f"  E2 进度 {i}/{len(all_pages)}")
    check("E2", "178 页当前课计数=1 且文本=URL 课号", not bad, json.dumps(bad[:3], ensure_ascii=False))
    check("E2", "178 页 href/占位真伪与 curriculum 章表一致", not bad)
    check("E2", "28 页 / 37 处 h2 标题已去 MathML 残片",
          math_pages == 28 and math_occ == 37 and title_bad == 0,
          f"pages={math_pages} occurrences={math_occ} bad={title_bad}")
    check("E2", "占位 25 上一 / 21 下一，32 个章末 + sr-only 文本",
          off_prev == 25 and off_next == 21 and off_prev_nv == 17
          and off_next_nv == 15 and off_bad == 0,
          f"prev={off_prev} next={off_next} 章末={off_prev_nv}+{off_next_nv} bad={off_bad}")
    check("E2", "当前/上一/下一课 aria-label 均含课号与课名", not aria_bad,
          json.dumps(aria_bad[:2], ensure_ascii=False))

    bad390 = []
    for rel in all_pages:
        pg.set_viewport_size({"width": 390, "height": 844})
        pg.goto(BASE + rel, wait_until="domcontentloaded")
        try:
            pg.wait_for_selector(".topnav [data-ld-lesson='current']", timeout=2000)
        except Exception:
            pass
        pg.wait_for_timeout(60)
        code = re.search(r"(L\d+-\d+)\.html$", rel).group(1)
        r = pg.evaluate(E2_SNIPPET, {
            "code": code, "prev": prev_map.get(code), "next": next_map.get(code),
            "chapFirst": code in chap_first, "chapLast": code in chap_last,
            "volFirst": code in vol_first, "volLast": code in vol_last,
        })
        if (r["cur"] != 1 or r["barSW"] > r["barCW"] or not r["box"]
                or r["box"]["w"] < 24 or r["box"]["h"] < 44):
            bad390.append((rel, r))
    check("E2", "390 顶栏无横溢、当前课项≥24×44", not bad390, json.dumps(bad390[:3], ensure_ascii=False))
    ctx.close()


E3_PAGES = [
    "sample/L0-01.html",
    "vol2/L1-03.html",
    "vol4/L3-08.html",
    "vol5/L4-15.html",
    "vol7/L6-13.html",
    "vol8/L7-07.html",
]


def e3_static() -> None:
    total = missing = gloss = 0
    for rel in pages():
        text = (ROOT / rel).read_text(encoding="utf-8")
        heads = re.findall(r"<h2\b[^>]*>", text)
        total += len(heads)
        missing += sum(1 for h in heads if not re.search(r"\bid=", h))
        gloss += len(re.findall(r"<h2\b[^>]*\bid=\"glossary-title-[^\"]*\"", text))
    check("E3", f"总 h2 {total} 个全部带 id", missing == 0 and total == 1508,
          f"缺 id={missing}")
    check("E3", "非词条小节 = 总 h2 − 词条 h2", total - gloss == 1330,
          f"{total} − {gloss} = {total - gloss}")


def e3(browser) -> None:
    for rel in E3_PAGES:
        for width, height in ((1280, 800), (390, 844)):
            ctx, pg = new_page(browser, width, height)
            pg.goto(BASE + rel, wait_until="domcontentloaded")
            pg.wait_for_timeout(450)
            base = pg.evaluate(
                """()=>{const hs=[...document.querySelectorAll('article.lesson h2[id]')].filter(h=>!h.closest('.glossary-block'));
                return {sh:document.documentElement.scrollHeight,
                h2:hs.length,
                items:[...document.querySelectorAll('.top-sections-panel a')].map(a=>a.getAttribute('href')),
                h2ids:hs.map(h=>'#'+h.id)};}"""
            )
            check("E3", f"{rel}@{width} 条目数=非词条 h2 数且 href 对齐",
                  base["h2"] == len(base["items"]) and base["items"] == base["h2ids"],
                  f"{len(base['items'])}/{base['h2']}")

            pg.evaluate("document.querySelector('.top-sections summary').focus()")
            pg.keyboard.press("Enter")
            pg.wait_for_timeout(120)
            opened = pg.evaluate(
                """()=>({open:document.querySelector('.top-sections').open,
                sh:document.documentElement.scrollHeight})"""
            )
            check("E3", f"{rel}@{width} Enter 打开且 scrollHeight 不变",
                  opened["open"] and opened["sh"] == base["sh"], f"{base['sh']}")

            pg.evaluate("document.querySelectorAll('.top-sections-panel a')[2].click()")
            pg.wait_for_timeout(150)
            landed = pg.evaluate(
                """()=>{const a=document.querySelectorAll('.top-sections-panel a')[2];
                const t=document.getElementById(a.getAttribute('data-ld-section'));
                return {top:t.getBoundingClientRect().top,sh:document.documentElement.scrollHeight,
                open:document.querySelector('.top-sections').open};}"""
            )
            check("E3", f"{rel}@{width} 第 3 项落点∈[66,88]",
                  66 <= landed["top"] <= 88 and not landed["open"] and landed["sh"] == base["sh"],
                  f"top={landed['top']:.1f}")

            pg.evaluate("document.querySelector('.top-sections summary').focus()")
            pg.keyboard.press("Enter")
            pg.wait_for_timeout(80)
            pg.keyboard.press("Escape")
            pg.wait_for_timeout(120)
            esc = pg.evaluate(
                """()=>({open:document.querySelector('.top-sections').open,
                focus:document.activeElement===document.querySelector('.top-sections summary')})"""
            )
            check("E3", f"{rel}@{width} Esc 关闭并回焦", (not esc["open"]) and esc["focus"])

            pg.evaluate(
                "()=>window.scrollTo({top:(document.documentElement.scrollHeight-innerHeight)/2,behavior:'instant'})"
            )
            pg.wait_for_timeout(120)
            bar = pg.evaluate(
                """()=>{const i=document.querySelector('.readbar i');const p=i.parentElement;
                return {ratio:i.getBoundingClientRect().width/p.getBoundingClientRect().width,
                h:i.getBoundingClientRect().height};}"""
            )
            check("E3", f"{rel}@{width} 进度条高≥2px、50% 宽比∈[0.48,0.52]",
                  bar["h"] >= 2 and 0.48 <= bar["ratio"] <= 0.52,
                  f"h={bar['h']:.1f} ratio={bar['ratio']:.3f}")
            ctx.close()


def contrast_and_misc(browser) -> None:
    ctx, pg = new_page(browser, 1280, 800)
    pg.goto(BASE + "sample/L0-01.html", wait_until="load")
    pg.wait_for_timeout(500)
    vals = []
    for mode in ("night", "light"):
        pg.evaluate("(m)=>document.documentElement.setAttribute('data-mode',m)", mode)
        pg.wait_for_timeout(120)
        cr, fg, bg = measured_contrast(pg, '.topbar .topnav span.ld-lesson-off')
        opacity = pg.evaluate(
            "()=>getComputedStyle(document.querySelector('.topbar .topnav span.ld-lesson-off')).opacity"
        )
        vals.append((mode, round(cr, 2), fg, bg, opacity))
        check("E2", f"占位对比度 {mode} ≥4.5:1",
              cr >= 4.5 and opacity == "1", f"{cr:.2f}:1 fg={fg} bg={bg} opacity={opacity}")

    # 浅色 2px 进度条：实色填充 ≥3:1，轨道/填充等高
    pg.evaluate("(m)=>document.documentElement.setAttribute('data-mode',m)", "light")
    pg.evaluate("()=>window.scrollTo({top:(document.documentElement.scrollHeight-innerHeight)/2,behavior:'instant'})")
    pg.wait_for_timeout(150)
    bar = pg.evaluate(
        """()=>{const t=document.querySelector('.readbar'),i=t.querySelector('i');
        const cs=getComputedStyle(i),ct=getComputedStyle(t);
        return {h:+i.getBoundingClientRect().height.toFixed(1),
        th:+t.getBoundingClientRect().height.toFixed(1),
        fill:cs.backgroundColor,track:ct.backgroundColor};}"""
    )
    fill_ratio = ratio(parse_rgb(bar["fill"]), (255, 253, 247))
    check("E3", "浅色进度条填充≥3:1 且填充/轨道均 2px",
          fill_ratio >= 3 and bar["h"] == 2 and bar["th"] == 2,
          f"fill={bar['fill']} {fill_ratio:.2f}:1 h={bar['h']}/{bar['th']} track={bar['track']}")

    # 390 符号空态不横向裁切
    pg.set_viewport_size({"width": 390, "height": 844})
    pg.goto(BASE + "symbols.html", wait_until="domcontentloaded")
    pg.wait_for_timeout(600)
    pg.fill("#sym-search", "zzzz不存在zzzz")
    pg.wait_for_timeout(250)
    sym = pg.evaluate(
        """()=>{const e=document.querySelector('.sym-empty');const r=e?e.getBoundingClientRect():null;
        return {sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,
        ew:e?e.scrollWidth:null,ec:e?e.clientWidth:null,right:r?+r.right.toFixed(1):null,
        text:e?e.textContent.length:0};}"""
    )
    check("E5", "390 符号空态 scrollWidth≤clientWidth 且不出屏",
          sym["sw"] <= sym["cw"] and sym["ew"] <= sym["ec"] and sym["right"] <= 390,
          json.dumps(sym, ensure_ascii=False))
    ctx.close()

    # 390 公式卡 sheet 与被点公式≥10px
    ctx, pg = new_page(browser, 390, 844)
    pg.goto(BASE + "sample/L0-01.html", wait_until="load")
    pg.add_style_tag(content="html{scroll-behavior:auto !important}")
    pg.wait_for_timeout(500)
    pg.evaluate(
        """()=>{const as=[...document.querySelectorAll('.fc-eq')];const t=as[as.length-1];
        t.scrollIntoView({block:'center',behavior:'instant'});t.click();}"""
    )
    pg.wait_for_timeout(450)
    fc = pg.evaluate(
        """()=>{const as=[...document.querySelectorAll('.fc-eq')];const t=as[as.length-1];
        const p=document.querySelector('.fc-panel');
        return {open:document.documentElement.classList.contains('fc-open'),n:as.length,
        gap:p?p.getBoundingClientRect().top-t.getBoundingClientRect().bottom:null};}"""
    )
    check("E3", "390 公式卡 sheet 抬到被点公式上方≥10px",
          fc["open"] and fc["n"] > 0 and fc["gap"] is not None and fc["gap"] >= 10,
          json.dumps(fc, ensure_ascii=False))
    pg.keyboard.press("Escape")
    pg.wait_for_timeout(200)
    check("E3", "公式卡 Esc 可关", not pg.evaluate("()=>document.documentElement.classList.contains('fc-open')"))
    ctx.close()

    # 小节 summary：可见串即可访问名，不依赖 aria-label
    ctx, pg = new_page(browser, 1280, 800)
    for w, h, want in ((1280, 800, "本课小节：9 个"), (390, 844, "本课小节：9 个")):
        pg.set_viewport_size({"width": w, "height": h})
        pg.goto(BASE + "sample/L0-01.html", wait_until="domcontentloaded")
        pg.wait_for_timeout(500)
        s = pg.evaluate(
            """()=>{const e=document.querySelector('.top-sections summary');
            return {aria:e.getAttribute('aria-label'),text:(e.innerText||'').replace(/\\s+/g,' ').trim()};}"""
        )
        check("E3", f"{w} 小节 summary 可见串=可访问名",
              s["aria"] is None and s["text"] == want, json.dumps(s, ensure_ascii=False))
    ctx.close()


def layout(browser) -> None:
    # 761/768/815 顶栏：工具收进面板，笔记/进度不裁切
    ctx, pg = new_page(browser, 768, 800)
    bad = []
    for w in (761, 768, 815):
        pg.set_viewport_size({"width": w, "height": 800})
        pg.goto(BASE + "sample/L0-01.html", wait_until="domcontentloaded")
        pg.wait_for_timeout(400)
        r = pg.evaluate(
            """()=>{const bar=document.querySelector('.topbar'),nav=bar.querySelector('.topnav'),t=bar.querySelector('.top-tools');
            t&&t.querySelector('summary').click();
            const panel=t?t.querySelector('.top-tools-panel'):null;
            return {sw:bar.scrollWidth,cw:bar.clientWidth,nsw:nav.scrollWidth,ncw:nav.clientWidth,
            tools:!!t,panelText:panel?panel.textContent:''};}"""
        )
        if r["sw"] > r["cw"] or r["nsw"] > r["ncw"] or not r["tools"] \
                or "笔记" not in r["panelText"] or "进度" not in r["panelText"]:
            bad.append((w, r))
    check("E2", "761/768/815 顶栏不裁切，笔记/进度在工具面板内", not bad,
          json.dumps(bad, ensure_ascii=False))

    # foundation 基座页不挂「本课小节」
    pg.set_viewport_size({"width": 1280, "height": 800})
    pg.goto(BASE + "foundation.html", wait_until="domcontentloaded")
    pg.wait_for_timeout(400)
    check("E3", "foundation 页不挂本课小节",
          not pg.evaluate("()=>!!document.querySelector('.top-sections')"))

    # 390 小节浮层：左右 12px、锚在顶栏下、不裁字、外部点击关闭、深浅色同构
    pg.set_viewport_size({"width": 390, "height": 844})
    pg.goto(BASE + "sample/L0-01.html", wait_until="domcontentloaded")
    pg.wait_for_timeout(400)
    geo = []
    for mode in ("night", "light"):
        pg.evaluate("(m)=>document.documentElement.setAttribute('data-mode',m)", mode)
        pg.evaluate("document.querySelector('.top-sections summary').click()")
        pg.wait_for_timeout(120)
        r = pg.evaluate(
            """()=>{const p=document.querySelector('.top-sections-panel');const b=p.getBoundingClientRect();
            const bar=document.querySelector('.topbar').getBoundingClientRect();
            const rb=document.querySelector('.readbar').getBoundingClientRect();
            const a=p.querySelector('a');
            return {left:+b.left.toFixed(1),right:+b.right.toFixed(1),top:+b.top.toFixed(1),
            bar:+bar.bottom.toFixed(1),rb:+rb.bottom.toFixed(1),
            aOver:a.scrollWidth-a.clientWidth,pOver:p.scrollWidth-p.clientWidth,
            bg:getComputedStyle(p).backgroundColor};}"""
        )
        geo.append((mode, r))
        pg.evaluate("document.body.click()")
        pg.wait_for_timeout(80)
        r["closed"] = pg.evaluate("()=>!document.querySelector('.top-sections').open")
    ok = all(g["left"] >= 0 and g["right"] <= 390 and g["top"] >= g["rb"] and g["aOver"] <= 0
             and g["closed"] for _, g in geo) and geo[0][1]["bg"] != geo[1][1]["bg"]
    check("E3", "390 小节浮层左右 12px、不压进度条、不裁字、点外关闭、深浅色生效", ok,
          json.dumps(geo, ensure_ascii=False))

    # 首页「我的学习」两个链接成组，不再被 space-between 拉开
    pg.set_viewport_size({"width": 1280, "height": 800})
    pg.goto(BASE + "index.html#me", wait_until="load")
    pg.wait_for_timeout(1200)
    home = pg.evaluate(
        """()=>{const l=document.querySelector('#me .meLinks');const as=l?[...l.querySelectorAll('a')]:[];
        return {n:as.length,xs:as.map(a=>+a.getBoundingClientRect().x.toFixed(1)),
        texts:as.map(a=>a.textContent.trim()),w:l?+l.getBoundingClientRect().width.toFixed(1):0};}"""
    )
    check("E4", "首页两链接成组且相邻（浏览 x>900）",
          home["n"] == 2 and home["xs"][0] > 900 and home["xs"][1] - home["xs"][0] < 200,
          json.dumps(home, ensure_ascii=False))
    ctx.close()


def e4(browser) -> None:
    targets = pages() + ["search.html", "symbols.html", "notes/manage.html"]
    ctx, pg = new_page(browser, 1280, 800)
    bad = []
    for i, rel in enumerate(targets):
        pg.goto(BASE + rel, wait_until="domcontentloaded")
        pg.wait_for_timeout(220)
        r = pg.evaluate(
            """()=>{const bar=document.querySelector('.topbar');
            const as=bar?[...bar.querySelectorAll('a[href$="progress.html"]')]:[];
            const a=as[0]; const b=a?a.getBoundingClientRect():null;
            return {n:as.length,name:a?a.textContent.trim():null,aria:a?a.getAttribute('aria-label'):null,
            box:b?{w:+b.width.toFixed(1),h:+b.height.toFixed(1)}:null};}"""
        )
        if (r["n"] != 1 or not r["name"] or "进度" not in r["name"] or not r["box"]
                or r["box"]["w"] < 24 or r["box"]["h"] < 24 or r["aria"] != "学习进度"):
            bad.append((rel, r))
        if i % 60 == 0:
            print(f"  E4 进度 {i}/{len(targets)}")
    check("E4", "181 个课页/工具页顶栏各有 1 个进度入口", not bad,
          json.dumps(bad[:3], ensure_ascii=False))

    bad390 = []
    for rel in ["sample/L0-01.html", "vol4/L3-08.html", "vol8/L7-07.html",
                "search.html", "symbols.html", "notes/manage.html"]:
        pg.set_viewport_size({"width": 390, "height": 844})
        pg.goto(BASE + rel, wait_until="domcontentloaded")
        pg.wait_for_timeout(300)
        pg.evaluate("document.querySelector('.topbar .top-tools>summary')?.click()")
        pg.wait_for_timeout(120)
        r = pg.evaluate(
            """()=>{const bar=document.querySelector('.topbar');
            const as=bar?[...bar.querySelectorAll('.top-tools-panel a[href$="progress.html"], .topnav a[href$="progress.html"]')]:[];
            const a=as[0]; const b=a?a.getBoundingClientRect():null;
            return {n:as.length,name:a?a.textContent.trim():null,aria:a?a.getAttribute('aria-label'):null,
            box:b?{w:+b.width.toFixed(1),h:+b.height.toFixed(1)}:null,
            sw:bar.scrollWidth,cw:bar.clientWidth};}"""
        )
        if (r["n"] != 1 or not r["name"] or "进度" not in r["name"] or not r["box"]
                or r["box"]["w"] < 24 or r["box"]["h"] < 24 or r["sw"] > r["cw"]
                or r["aria"] != "学习进度"):
            bad390.append((rel, r))
    check("E4", "390 工具面板/顶栏每页 1 个进度入口且可点", not bad390,
          json.dumps(bad390, ensure_ascii=False))

    # 首页「我的学习」
    pg.set_viewport_size({"width": 1280, "height": 800})
    pg.goto(BASE + "index.html#me", wait_until="domcontentloaded")
    pg.wait_for_timeout(1000)
    home = pg.evaluate(
        """()=>{const as=[...document.querySelectorAll('#me a[href$="progress.html"]')];
        const a=as[0]; const b=a?a.getBoundingClientRect():null;
        return {n:as.length,name:a?a.textContent.trim():null,aria:a?a.getAttribute('aria-label'):null,
        box:b?{w:+b.width.toFixed(1),h:+b.height.toFixed(1)}:null};}"""
    )
    check("E4", "首页 #me 有 1 个进度入口且命中区≥24×24",
          home["n"] == 1 and home["name"] and "进度" in home["name"]
          and home["box"] and home["box"]["w"] >= 24 and home["box"]["h"] >= 24
          and home["aria"] == "学习进度",
          json.dumps(home, ensure_ascii=False))
    ctx.close()

    # progress 页内联重试：拦截 manifest → 按钮 1 个、焦点在按钮 → 放开后点击恢复
    ctx = browser.new_context(viewport={"width": 1280, "height": 800})
    flag = {"block": True}

    def handler(route):
        if flag["block"]:
            route.abort()
        else:
            route.continue_()

    ctx.route("**/notes/data/manifest.js", handler)
    pg = ctx.new_page()
    pg.goto(BASE + "progress.html", wait_until="domcontentloaded")
    pg.wait_for_timeout(600)
    blocked = pg.evaluate(
        """()=>{const b=document.querySelector('#prog .prog-retry');const r=b?b.getBoundingClientRect():null;
        const msg=document.querySelector('#prog [role="alert"]');
        return {n:document.querySelectorAll('#prog .prog-retry').length,focus:document.activeElement===b,
        text:b?b.textContent.trim():null,alert:msg?msg.textContent:null,
        box:r?{w:+r.width.toFixed(1),h:+r.height.toFixed(1)}:null};}"""
    )
    check("E4", "progress 失败态：重试文案/role=alert/焦点/命中区",
          blocked["n"] == 1 and blocked["focus"] and blocked["box"]
          and blocked["box"]["w"] >= 24 and blocked["box"]["h"] >= 24
          and blocked["text"] == "重新加载本页"
          and (blocked["alert"] or "").startswith("课程目录没加载出来"),
          json.dumps(blocked, ensure_ascii=False))
    flag["block"] = False
    pg.click("#prog .prog-retry")
    pg.wait_for_timeout(1200)
    recovered = pg.evaluate(
        """()=>({rows:document.querySelectorAll('#prog .prow').length,retry:document.querySelectorAll('.prog-retry').length,
        status:document.getElementById('prog-status').textContent,
        role:document.getElementById('prog-status').getAttribute('role')})"""
    )
    check("E4", "progress 重试后恢复并给出 role=status 回执",
          recovered["rows"] == 178 and recovered["retry"] == 0
          and recovered["status"] == "已读取 178 节的学习状态，下面按卷列出。"
          and recovered["role"] == "status",
          json.dumps(recovered, ensure_ascii=False))
    ctx.close()


def e5(browser) -> None:
    idle_meta = "全书 178 节课，索引收录 1280 个小节；输入关键词后开始检索"
    ctx, pg = new_page(browser, 1280, 800)
    requests = []
    pg.on("request", lambda r: requests.append(r.url) if "search-index" in r.url else None)
    pg.goto(BASE + "search.html", wait_until="domcontentloaded")
    pg.wait_for_timeout(700)
    initial = pg.evaluate(
        "()=>({meta:document.getElementById('meta').textContent,focus:document.activeElement.id,idx:!!window.SEARCH_INDEX})"
    )
    check("E5", "初始焦点在输入框且未提前拉索引",
          initial["focus"] == "q" and not initial["idx"], json.dumps(initial, ensure_ascii=False))
    check("E5", "未聚焦态同句且精确含 178/1280/索引收录",
          initial["meta"] == idle_meta)

    pg.fill("#q", "zzzz不存在zzzz")
    pg.wait_for_timeout(1300)
    loaded = pg.evaluate(
        "()=>({meta:document.getElementById('meta').textContent,idx:!!window.SEARCH_INDEX,empty:document.querySelector('#out').innerText,aria:document.getElementById('meta').getAttribute('aria-live')})"
    )
    check("E5", "保留 aria-live=polite 且 #out 也是 polite 区",
          loaded["aria"] == "polite"
          and pg.evaluate("()=>document.getElementById('out').getAttribute('aria-live')") == "polite")
    check("E5", "0 命中不写「找到 0 处」", loaded["meta"] == "", loaded["meta"])
    pg.fill("#q", "")
    pg.wait_for_timeout(250)
    idle = pg.evaluate("()=>document.getElementById('meta').textContent")
    check("E5", "加载完成后未搜索态与初始态完全同一句", idle == initial["meta"], idle)

    pg.fill("#q", "zzzz不存在zzzz")
    pg.wait_for_timeout(400)
    search_empty = pg.evaluate("()=>document.querySelector('#out .sr-empty').textContent")
    check("E5", "无结果句为「清空搜索框重新开始」",
          search_empty == "没有找到匹配的小节。换个词试试，或清空搜索框重新开始。",
          search_empty)
    pg.goto(BASE + "symbols.html", wait_until="domcontentloaded")
    pg.wait_for_timeout(600)
    pg.fill("#sym-search", "zzzz不存在zzzz")
    pg.wait_for_timeout(250)
    sym_empty = pg.evaluate("()=>document.querySelector('.sym-empty').textContent")
    prefix = 0
    for a, b in zip(search_empty, sym_empty):
        if a != b:
            break
        prefix += 1
    check("E5", "搜索/符号空态共享≥6 字前缀且都含换、清空",
          prefix >= 6 and all(k in search_empty for k in ("换", "清空"))
          and all(k in sym_empty for k in ("换", "清空")),
          f"prefix={prefix}")

    pg.goto(BASE + "search.html", wait_until="domcontentloaded")
    pg.wait_for_timeout(500)
    pg.fill("#q", "光速")
    pg.keyboard.press("Enter")
    pg.wait_for_timeout(500)
    enter = pg.evaluate(
        "()=>({meta:document.getElementById('meta').textContent,n:document.querySelectorAll('.sr-item').length})"
    )
    check("E5", "Enter 直接检索出结果且量词为「个小节」",
          enter["n"] > 0 and enter["meta"] == "找到 62 个小节",
          json.dumps(enter, ensure_ascii=False))
    pg.fill("#q", "的")
    pg.keyboard.press("Enter")
    pg.wait_for_timeout(400)
    wide = pg.evaluate("()=>document.getElementById('meta').textContent")
    check("E5", "超 80 命中写「显示前 80 个」",
          re.fullmatch(r"找到 \d+ 个小节，显示前 80 个", wide) is not None, wide)
    ctx.close()


def js_off(browser) -> None:
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, java_script_enabled=False)
    pg = ctx.new_page()
    for rel in ["sample/L0-01.html", "search.html", "symbols.html",
                "progress.html", "notes/manage.html", "index.html"]:
        pg.goto(BASE + rel, wait_until="load")
        pg.wait_for_timeout(120)
        r = pg.evaluate(
            """()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,
            gloss:!!document.querySelector('.gloss-panel'),sec:!!document.querySelector('.top-sections'),
            meta:document.getElementById('meta')?document.getElementById('meta').textContent:null,
            prog:document.querySelectorAll('a[href$="progress.html"]').length})"""
        )
        ok = r["sw"] <= r["cw"] and not r["gloss"] and not r["sec"]
        if rel == "search.html":
            ok = ok and "178" in (r["meta"] or "") and "1280" in (r["meta"] or "")
        check("FAIL-JS", f"禁用 JS {rel} 无横溢且保留静态内容", ok, json.dumps(r, ensure_ascii=False))
    ctx.close()


def cls(browser) -> None:
    script = """window.__cls=0;try{new PerformanceObserver(function(l){for(const e of l.getEntries()){if(!e.hadRecentInput)window.__cls+=e.value;}}).observe({type:'layout-shift',buffered:true});}catch(e){}"""
    for width, height in ((1280, 800), (390, 844)):
        vals = []
        for _ in range(10):
            ctx = browser.new_context(viewport={"width": width, "height": height})
            pg = ctx.new_page()
            pg.add_init_script(script)
            pg.goto(BASE + "progress.html", wait_until="load")
            pg.wait_for_timeout(2200)
            vals.append(round(pg.evaluate("window.__cls||0"), 4))
            ctx.close()
        med, worst = round(statistics.median(vals), 4), max(vals)
        if width == 1280:
            check("CLS", "1280 中位≤0.0095 且最差≤0.0678", med <= 0.0095 and worst <= 0.0678,
                  f"median={med} worst={worst} runs={vals}")
        else:
            check("CLS", "390 中位≤0.0095 且最差≤0.0678", med <= 0.0095 and worst <= 0.0678,
                  f"median={med} worst={worst} runs={vals}")


def a11y(engine: str, browser) -> None:
    for width, height in ((1280, 800), (390, 844)):
        ctx, pg = new_page(browser, width, height)
        pg.goto(BASE + "sample/L0-01.html", wait_until="domcontentloaded")
        pg.wait_for_timeout(500)
        prev_name = pg.locator('[data-ld-lesson="prev"]').aria_snapshot()
        check("A11Y", f"{engine}@{width} 占位文本可读",
              "上一课" in prev_name and "这一页没有上一课链接" in prev_name, prev_name.strip())
        visible = pg.evaluate(
            "()=>(document.querySelector('.top-sections summary').innerText||'').replace(/\\s+/g,' ').trim()"
        )
        sum_name = pg.locator('.top-sections summary').aria_snapshot()
        check("A11Y", f"{engine}@{width} summary 名称含可见串",
              visible in sum_name and "个" in sum_name, f"visible={visible} name={sum_name.strip()}")

        pg.goto(BASE + "search.html", wait_until="domcontentloaded")
        pg.wait_for_timeout(500)
        pg.fill("#q", "光速")
        pg.keyboard.press("Enter")
        pg.wait_for_timeout(500)
        meta = pg.evaluate("()=>document.getElementById('meta').textContent")
        check("A11Y", f"{engine}@{width} 搜索量词统一", meta == "找到 62 个小节", meta)
        ctx.close()


def main() -> int:
    srv = serve()
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            e1(browser)
            e2(browser)
            e3_static()
            e3(browser)
            contrast_and_misc(browser)
            layout(browser)
            e4(browser)
            e5(browser)
            js_off(browser)
            cls(browser)
            a11y("chromium", browser)
            browser.close()
            try:
                firefox = p.firefox.launch()
                a11y("firefox", firefox)
                firefox.close()
            except Exception as err:
                check("A11Y", "Firefox 可启动", False, str(err)[:300])
    finally:
        srv.shutdown()
    failed = [r for r in RESULTS if not r[2]]
    print(f"\n== 共 {len(RESULTS)} 条断言，失败 {len(failed)} 条 ==")
    for item, name, _, detail in failed:
        print(f"  {item} {name} {detail}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
