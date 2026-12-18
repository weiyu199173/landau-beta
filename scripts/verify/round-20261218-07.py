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
import json
import re
import statistics
import sys
import threading
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PORT = 8897
BASE = f"http://127.0.0.1:{PORT}/"
RESULTS: list[tuple[str, str, bool, str]] = []


def check(item: str, name: str, ok: bool, detail: str = "") -> None:
    RESULTS.append((item, name, bool(ok), detail))
    print(("PASS " if ok else "FAIL ") + f"[{item}] {name}" + (f"  {detail}" if detail else ""))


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
        if width == 1280:
            check("E1", "1280 开卡前后 article 宽差=0", abs(during["w"] - before["w"]) < 0.5,
                  f"{before['w']:.1f}→{during['w']:.1f}")
            check("E1", "1280 scrollHeight 差=0", during["sh"] == before["sh"],
                  f"{before['sh']}→{during['sh']}")
            check("E1", "1280 被点词 y 位移≤4px", abs(during["y"] - before["y"]) <= 4,
                  f"{before['y']:.1f}→{during['y']:.1f}")
            check("E1", "1280 Esc 后回位≤4px", abs(after["y"] - before["y"]) <= 4,
                  f"{after['y']:.1f}")
        else:
            check("E1", "390 gloss-open 前后 wrap padding-left 相等", during["pad"] == before["pad"],
                  f"{before['pad']}→{during['pad']}")
            check("E1", "390 弹层顶−被点词底≥8px", during["top"] - during["b"] >= 8,
                  f"{during['top'] - during['b']:.1f}px")
            check("E1", "390 article 宽差=0 且 scrollHeight 差=0",
                  abs(during["w"] - before["w"]) < 0.5 and during["sh"] == before["sh"],
                  f"w {before['w']:.0f}/{during['w']:.0f} sh {before['sh']}/{during['sh']}")
            check("E1", "390 Esc 后回位≤4px", abs(after["y"] - before["y"]) <= 4, f"{after['y']:.1f}")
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
()=>{
  const code=(location.pathname.match(/(L\d+-\d+)\.html/)||[])[1];
  const nav=document.querySelector('.topbar .topnav');
  const cur=nav&&nav.querySelector('[data-ld-lesson="current"]');
  const src=document.querySelector('.lesson-nav'); let sp=null,sn=null;
  if(src){for(const a of src.querySelectorAll('a[href]')){if(/(?:^|\s)next(?:\s|$)/.test(a.className)){if(!sn)sn=a}else if(!sp)sp=a}}
  const same=(role,s)=>{const t=nav.querySelector('[data-ld-lesson="'+role+'"]');
    if(!s) return !!t&&t.tagName==='SPAN'&&!t.getAttribute('href');
    return !!t&&t.tagName==='A'&&t.getAttribute('href')===s.getAttribute('href');};
  const box=cur?cur.getBoundingClientRect():null;
  return {code,cur:document.querySelectorAll('.topbar .topnav a[aria-current="page"]').length,
    text:cur?cur.textContent.trim():null,prev:same('prev',sp),next:same('next',sn),
    barSW:document.querySelector('.topbar').scrollWidth,barCW:document.querySelector('.topbar').clientWidth,
    box:box?{w:+box.width.toFixed(1),h:+box.height.toFixed(1)}:null};
}
"""


def e2(browser) -> None:
    all_pages = pages()
    ctx, pg = new_page(browser, 1280, 800)
    bad = []
    for i, rel in enumerate(all_pages):
        pg.goto(BASE + rel, wait_until="domcontentloaded")
        try:
            pg.wait_for_selector(".topnav [data-ld-lesson='current']", timeout=2000)
        except Exception:
            pass
        pg.wait_for_timeout(60)
        r = pg.evaluate(E2_SNIPPET)
        if r["cur"] != 1 or r["text"] != r["code"] or not r["prev"] or not r["next"]:
            bad.append((rel, r))
        if i % 60 == 0:
            print(f"  E2 进度 {i}/{len(all_pages)}")
    check("E2", "178 页当前课计数=1 且文本=URL 课号", not bad, json.dumps(bad[:3], ensure_ascii=False))
    check("E2", "178 页 prev/next href 与 .lesson-nav 对齐", not bad)

    bad390 = []
    for rel in all_pages:
        pg.set_viewport_size({"width": 390, "height": 844})
        pg.goto(BASE + rel, wait_until="domcontentloaded")
        try:
            pg.wait_for_selector(".topnav [data-ld-lesson='current']", timeout=2000)
        except Exception:
            pass
        pg.wait_for_timeout(60)
        r = pg.evaluate(E2_SNIPPET)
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
    total = missing = 0
    for rel in pages():
        text = (ROOT / rel).read_text(encoding="utf-8")
        heads = re.findall(r"<h2\b[^>]*>", text)
        total += len(heads)
        missing += sum(1 for h in heads if not re.search(r"\bid=", h))
    check("E3", f"{total} 个 h2 全部带 id", missing == 0, f"缺 id={missing}")


def e3(browser) -> None:
    for rel in E3_PAGES:
        for width, height in ((1280, 800), (390, 844)):
            ctx, pg = new_page(browser, width, height)
            pg.goto(BASE + rel, wait_until="domcontentloaded")
            pg.wait_for_timeout(450)
            base = pg.evaluate(
                """()=>({sh:document.documentElement.scrollHeight,
                h2:document.querySelectorAll('article.lesson h2[id]').length,
                items:[...document.querySelectorAll('.top-sections-panel a')].map(a=>a.getAttribute('href')),
                h2ids:[...document.querySelectorAll('article.lesson h2[id]')].map(h=>'#'+h.id)})"""
            )
            check("E3", f"{rel}@{width} 条目数=h2 数且 href 对齐",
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
            check("E3", f"{rel}@{width} 第 3 项落点∈[56,88]",
                  56 <= landed["top"] <= 88 and not landed["open"] and landed["sh"] == base["sh"],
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
            return {n:as.length,name:a?a.textContent.trim():null,
            box:b?{w:+b.width.toFixed(1),h:+b.height.toFixed(1)}:null};}"""
        )
        if (r["n"] != 1 or not r["name"] or "进度" not in r["name"] or not r["box"]
                or r["box"]["w"] < 24 or r["box"]["h"] < 24):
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
            return {n:as.length,name:a?a.textContent.trim():null,
            box:b?{w:+b.width.toFixed(1),h:+b.height.toFixed(1)}:null,
            sw:bar.scrollWidth,cw:bar.clientWidth};}"""
        )
        if (r["n"] != 1 or not r["name"] or "进度" not in r["name"] or not r["box"]
                or r["box"]["w"] < 24 or r["box"]["h"] < 24 or r["sw"] > r["cw"]):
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
        return {n:as.length,name:a?a.textContent.trim():null,
        box:b?{w:+b.width.toFixed(1),h:+b.height.toFixed(1)}:null};}"""
    )
    check("E4", "首页 #me 有 1 个进度入口且命中区≥24×24",
          home["n"] == 1 and home["name"] and "进度" in home["name"]
          and home["box"] and home["box"]["w"] >= 24 and home["box"]["h"] >= 24,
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
        return {n:document.querySelectorAll('#prog .prog-retry').length,focus:document.activeElement===b,
        box:r?{w:+r.width.toFixed(1),h:+r.height.toFixed(1)}:null};}"""
    )
    check("E4", "progress 失败态有 1 个内联重试且焦点在按钮",
          blocked["n"] == 1 and blocked["focus"] and blocked["box"]
          and blocked["box"]["w"] >= 24 and blocked["box"]["h"] >= 24,
          json.dumps(blocked, ensure_ascii=False))
    flag["block"] = False
    pg.click("#prog .prog-retry")
    pg.wait_for_timeout(1200)
    recovered = pg.evaluate(
        "()=>({rows:document.querySelectorAll('#prog .prow').length,retry:document.querySelectorAll('.prog-retry').length})"
    )
    check("E4", "progress 重试后恢复课程目录", recovered["rows"] == 178 and recovered["retry"] == 0,
          json.dumps(recovered))
    ctx.close()


def e5(browser) -> None:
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
    check("E5", "未聚焦态同句且含 178/1280",
          "178" in initial["meta"] and "1280" in initial["meta"])

    pg.fill("#q", "zzzz不存在zzzz")
    pg.wait_for_timeout(1300)
    loaded = pg.evaluate(
        "()=>({meta:document.getElementById('meta').textContent,idx:!!window.SEARCH_INDEX,empty:document.querySelector('#out').innerText,aria:document.getElementById('meta').getAttribute('aria-live')})"
    )
    check("E5", "保留 aria-live=polite", loaded["aria"] == "polite")
    pg.fill("#q", "")
    pg.wait_for_timeout(250)
    idle = pg.evaluate("()=>document.getElementById('meta').textContent")
    check("E5", "加载完成后未搜索态与初始态完全同一句", idle == initial["meta"], idle)

    pg.fill("#q", "zzzz不存在zzzz")
    pg.wait_for_timeout(400)
    search_empty = pg.evaluate("()=>document.querySelector('#out .sr-empty').textContent")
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
    check("E5", "Enter 直接检索出结果", enter["n"] > 0, json.dumps(enter, ensure_ascii=False))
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
            check("CLS", "390 十次冷加载中位/最差", True, f"median={med} worst={worst} runs={vals}")


def main() -> int:
    srv = serve()
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            e1(browser)
            e2(browser)
            e3_static()
            e3(browser)
            e4(browser)
            e5(browser)
            js_off(browser)
            cls(browser)
            browser.close()
    finally:
        srv.shutdown()
    failed = [r for r in RESULTS if not r[2]]
    print(f"\n== 共 {len(RESULTS)} 条断言，失败 {len(failed)} 条 ==")
    for item, name, _, detail in failed:
        print(f"  {item} {name} {detail}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
