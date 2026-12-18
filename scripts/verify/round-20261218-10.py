#!/usr/bin/env python3
"""20261218-10 轮（功能方向）验收脚本。

覆盖 U1–U5：
- U1 符号页错误态 / 真 0 命中空态 / 无 JS / 390 不横溢；
- U2 390 词条与公式面板按模态处理（aria-modal、背景 inert、Tab 循环、四路关闭回焦）；
- U3 进度状态按钮三态可访问名、role=status 回执、390 触控高度、无 JS 降级；
- U4 可横滚图容器 role=group + 非空名称、无溢出不进 tab 序、同对象单一 tab stop；
- U5 浅色小字对比度实测（条件项）。

运行：python3 scripts/verify/round-20261218-10.py
依赖：playwright + chromium（firefox 可跑则跑）；脚本自行在本机起 127.0.0.1:8896 静态服务。
"""
from __future__ import annotations

import functools
import glob
import http.server
import io
import json
import re
import sys
import threading
import time
from collections import Counter
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PORT = 8896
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


def measured_contrast(pg, selector: str):
    """读计算色 + 截取元素区域出现最多的像素当背景；元素不存在返回 None。"""
    pg.evaluate(
        """(sel)=>{const e=document.querySelector(sel);
        if(e) e.scrollIntoView({block:'center', behavior:'instant'});}""",
        selector,
    )
    pg.wait_for_timeout(120)
    info = pg.evaluate(
        """(sel)=>{const e=document.querySelector(sel); if(!e) return null;
        const c=getComputedStyle(e); const r=e.getBoundingClientRect();
        if(r.width<2||r.height<2) return null;
        return {color:c.color, rect:{x:r.x,y:r.y,width:r.width,height:r.height},
        vw:innerWidth, vh:innerHeight};}""",
        selector,
    )
    if not info:
        return None
    rect = info["rect"]
    x = max(0, min(rect["x"], info["vw"] - 2))
    y = max(0, min(rect["y"], info["vh"] - 2))
    w = max(1, min(rect["width"], info["vw"] - x))
    h = max(1, min(rect["height"], info["vh"] - y))
    try:
        shot = pg.screenshot(clip={"x": x, "y": y, "width": w, "height": h})
    except Exception:
        return None
    img = Image.open(io.BytesIO(shot)).convert("RGB")
    bg = Counter(img.getdata()).most_common(1)[0][0]
    return ratio(parse_rgb(info["color"]), bg)


def serve() -> http.server.ThreadingHTTPServer:
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    time.sleep(0.3)
    return srv


def quiet_route(route):
    if route.request.resource_type in ("image", "media", "font"):
        route.abort()
    else:
        route.continue_()


class Watch:
    """console error / pageerror / 外链请求 三件套。"""

    def __init__(self, pg):
        self.errors: list[str] = []
        self.external: list[str] = []
        pg.on("console", self._console)
        pg.on("pageerror", lambda e: self.errors.append("pageerror: " + str(e)))
        pg.on("request", self._request)

    def _console(self, msg):
        if msg.type != "error":
            return
        t = msg.text or ""
        # 被路由拦掉的图片/字体/Firefox 的 NS_BINDING_ABORTED 不算脚本错误
        if "Failed to load resource" in t or "NS_BINDING_ABORTED" in t:
            return
        self.errors.append(t)

    def _request(self, req):
        u = req.url
        if u.startswith(BASE) or u.startswith("data:") or u.startswith("blob:") or u.startswith("about:"):
            return
        self.external.append(u)


def new_page(browser, width: int, height: int, no_js: bool = False, watch: bool = True):
    ctx = browser.new_context(
        viewport={"width": width, "height": height},
        java_script_enabled=not no_js,
    )
    ctx.route("**/*", quiet_route)
    pg = ctx.new_page()
    w = Watch(pg) if watch else None
    return ctx, pg, w


def settle(pg, ms: int = 500):
    pg.wait_for_timeout(ms)
    try:
        pg.evaluate("()=>document.fonts&&document.fonts.ready")
    except Exception:
        pass


# ---------------------------------------------------------------- U1
def u1(browser) -> None:
    item = "U1"
    for width, height in ((1280, 800), (390, 844)):
        ctx, pg, w = new_page(browser, width, height)
        pg.route("**/symbols-data.js*", lambda r: r.abort())
        pg.goto(BASE + "symbols.html", wait_until="load")
        settle(pg, 600)
        st = pg.evaluate(
            """()=>{const e=document.querySelector('.sym-error');
            const btn=document.querySelector('.sym-error button');
            return {count:(document.getElementById('sym-count')||{}).textContent||'',
              hasError:!!e, role:e?e.getAttribute('role'):null,
              empty:!!document.querySelector('.sym-empty'),
              errorText:e?e.textContent.trim():'',
              btnH:btn?btn.getBoundingClientRect().height:0,
              btnW:btn?btn.getBoundingClientRect().width:0,
              focused:document.activeElement===btn,
              scrollW:document.documentElement.scrollWidth,
              clientW:document.documentElement.clientWidth};}"""
        )
        check(item, f"{width} 拦截数据后出现 .sym-error 且 role=alert",
              st["hasError"] and st["role"] == "alert", f"error={st['hasError']} role={st['role']}")
        check(item, f"{width} 错误态不再显示「共 0 条」", "共 0 条" not in st["count"], f"count={st['count']!r}")
        check(item, f"{width} 错误态不冒充空态（无 .sym-empty）", not st["empty"])
        check(item, f"{width} 重试按钮 ≥44×44 且自动聚焦",
              st["btnH"] >= 44 and st["btnW"] >= 44 and st["focused"],
              f"h={st['btnH']:.1f} w={st['btnW']:.1f} focused={st['focused']}")
        if width == 390:
            check(item, "390 错误态无文档横溢", st["scrollW"] <= st["clientW"] + 1,
                  f"{st['scrollW']} vs {st['clientW']}")
        # 重试仍然失败：不崩、错误态保留、按钮又可点
        pg.click(".sym-error button")
        settle(pg, 700)
        st2 = pg.evaluate(
            """()=>({err:!!document.querySelector('.sym-error'),
            btn:!!document.querySelector('.sym-error button'),
            msg:(document.querySelector('.sym-error-t')||{}).textContent||''})"""
        )
        check(item, f"{width} 重试仍失败时错误态保留且可再次重试",
              st2["err"] and st2["btn"], f"{st2['msg']!r}")
        check(item, f"{width} 错误态无脚本异常", not w.errors, "; ".join(w.errors[:2]))
        ctx.close()

    # 正常加载 + 真实 0 命中
    for width, height in ((1280, 800), (390, 844)):
        ctx, pg, w = new_page(browser, width, height)
        pg.goto(BASE + "symbols.html", wait_until="load")
        settle(pg, 700)
        st = pg.evaluate(
            """()=>({count:(document.getElementById('sym-count')||{}).textContent||'',
            rows:document.querySelectorAll('.sym-glyph').length,
            err:!!document.querySelector('.sym-error')})"""
        )
        check(item, f"{width} 正常加载无错误态且计数正确",
              (not st["err"]) and st["rows"] > 0 and "共 " in st["count"],
              f"rows={st['rows']} count={st['count']!r}")
        pg.fill("#sym-search", "zzzzqqq")
        settle(pg, 400)
        st = pg.evaluate(
            """()=>({count:(document.getElementById('sym-count')||{}).textContent||'',
            empty:(document.querySelector('.sym-empty')||{}).textContent||'',
            err:!!document.querySelector('.sym-error')})"""
        )
        check(item, f"{width} 真实 0 命中仍走空态（不弹错误态）",
              st["empty"].startswith("没有找到匹配的符号") and not st["err"],
              f"empty={st['empty'][:20]!r} err={st['err']}")
        ctx.close()

    # 禁用 JS
    for width, height in ((1280, 800), (390, 844)):
        ctx, pg, w = new_page(browser, width, height, no_js=True)
        pg.goto(BASE + "symbols.html", wait_until="load")
        st = pg.evaluate(
            """()=>{const n=document.querySelector('.sym-noscript');
            return {noscript:!!n, visible:n?getComputedStyle(n).display!=='none':false,
            text:n?n.textContent.trim():'' ,
            all:(document.getElementById('sym-all')||{}).childElementCount||0,
            count:(document.getElementById('sym-count')||{}).textContent||'',
            scrollW:document.documentElement.scrollWidth,
            clientW:document.documentElement.clientWidth};}"""
        )
        check(item, f"{width} 禁用 JS：noscript 可见且不出现假空态/假错误",
              st["noscript"] and st["visible"] and st["all"] == 0 and st["count"] == ""
              and "JavaScript" in st["text"],
              f"visible={st['visible']} children={st['all']} count={st['count']!r}")
        check(item, f"{width} 禁用 JS 无文档横溢", st["scrollW"] <= st["clientW"] + 1,
              f"{st['scrollW']} vs {st['clientW']}")
        ctx.close()


# ---------------------------------------------------------------- U2
def open_gloss(pg, idx: int = 3) -> str:
    pg.evaluate(
        "(i)=>{const t=document.querySelectorAll('.term')[i];"
        "t.scrollIntoView({block:'center',behavior:'instant'});}",
        idx,
    )
    pg.wait_for_timeout(150)
    pg.evaluate("(i)=>document.querySelectorAll('.term')[i].click()", idx)
    pg.wait_for_timeout(400)
    return pg.evaluate("(i)=>document.querySelectorAll('.term')[i].getAttribute('data-term')", idx)


def focus_desc(pg) -> dict:
    return pg.evaluate(
        """()=>{const a=document.activeElement||document.body;
        return {tag:a.tagName, cls:a.className||'', term:a.getAttribute&&a.getAttribute('data-term'),
        inPanel:!!(a.closest&&a.closest('.gloss-panel, .fc-panel'))};}"""
    )


def u2(browser) -> None:
    item = "U2"
    url = BASE + "sample/L0-01.html"

    # ---- 390 词条面板 ----
    ctx, pg, w = new_page(browser, 390, 844)
    pg.goto(url, wait_until="load")
    settle(pg, 700)
    tid = open_gloss(pg)
    st = pg.evaluate(
        """()=>{const p=document.querySelector('.gloss-panel');const m=document.querySelector('main');
        return {modal:p.getAttribute('aria-modal'), inert:!!(m&&m.hasAttribute('inert')),
        skipInert:!!(document.querySelector('.v51Skip')&&document.querySelector('.v51Skip').hasAttribute('inert')),
        focus:document.activeElement.className};}"""
    )
    check(item, "390 词条面板 aria-modal=true", st["modal"] == "true", f"aria-modal={st['modal']}")
    check(item, "390 词条面板打开时背景 main 为 inert", st["inert"], f"inert={st['inert']}")
    check(item, "390 跳转链接同步不可聚焦", st["skipInert"], f"skipInert={st['skipInert']}")

    seq = []
    for _ in range(16):
        pg.keyboard.press("Tab")
        seq.append(focus_desc(pg))
    escapes = [s for s in seq if not s["inPanel"]]
    check(item, "390 词条面板 Tab 循环不逃逸（16 次全在面板内）", not escapes,
          f"escapes={[(e['tag'], e['cls'][:18]) for e in escapes][:3]}")
    pg.keyboard.press("Shift+Tab")
    check(item, "390 词条面板 Shift+Tab 也在面板内", focus_desc(pg)["inPanel"])

    # Esc 关闭
    pg.keyboard.press("Escape")
    pg.wait_for_timeout(450)
    f = focus_desc(pg)
    check(item, "390 Esc 关闭后焦点回到原 .term", f["term"] == tid, f"focus={f['tag']}.{f['cls'][:16]} term={f['term']}")
    check(item, "390 关闭后解除背景 inert",
          not pg.evaluate("()=>document.querySelector('main').hasAttribute('inert')"))

    # × 关闭
    open_gloss(pg)
    pg.click(".gloss-close")
    pg.wait_for_timeout(450)
    check(item, "390 × 关闭后焦点回到原 .term", focus_desc(pg)["term"] == tid)

    # 遮罩关闭
    open_gloss(pg)
    pg.evaluate("()=>document.querySelector('.gloss-scrim').click()")
    pg.wait_for_timeout(450)
    f = focus_desc(pg)
    check(item, "390 点遮罩关闭后焦点回到原 .term", f["term"] == tid,
          f"focus={f['tag']}.{f['cls'][:16]}")

    # 下滑 >80px 关闭
    open_gloss(pg)
    box = pg.evaluate(
        """()=>{const h=document.querySelector('.gloss-handle');const r=h.getBoundingClientRect();
        return {x:r.x+r.width/2,y:r.y+r.height/2};}"""
    )
    pg.mouse.move(box["x"], box["y"])
    pg.mouse.down()
    pg.mouse.move(box["x"], box["y"] + 120, steps=8)
    pg.mouse.up()
    pg.wait_for_timeout(500)
    f = focus_desc(pg)
    check(item, "390 下滑 >80px 关闭后焦点回到原 .term", f["term"] == tid,
          f"focus={f['tag']}.{f['cls'][:16]}")

    # ---- 390 公式面板 ----
    eid = pg.evaluate(
        """()=>{const e=document.querySelector('.eq[data-eq-card]');
        e.scrollIntoView({block:'center',behavior:'instant'});return e.getAttribute('data-eq-card');}"""
    )
    pg.wait_for_timeout(200)

    def open_fc():
        pg.evaluate("()=>document.querySelector('.eq[data-eq-card]').click()")
        pg.wait_for_timeout(420)

    def fc_focus_ok() -> bool:
        return pg.evaluate(
            "(id)=>{const a=document.activeElement;"
            "return !!a && a.getAttribute && a.getAttribute('data-eq-card')===id;}", eid)

    open_fc()
    st = pg.evaluate(
        """()=>{const p=document.querySelector('.fc-panel');
        return {modal:p.getAttribute('aria-modal'), inert:!!document.querySelector('main').hasAttribute('inert')};}"""
    )
    check(item, "390 公式面板 aria-modal=true", st["modal"] == "true", f"aria-modal={st['modal']}")
    check(item, "390 公式面板打开时背景 main 为 inert", st["inert"])
    seq = []
    for _ in range(16):
        pg.keyboard.press("Tab")
        seq.append(focus_desc(pg))
    escapes = [s for s in seq if not s["inPanel"]]
    check(item, "390 公式面板 Tab 循环不逃逸（16 次全在面板内）", not escapes,
          f"escapes={[(e['tag'], e['cls'][:18]) for e in escapes][:3]}")
    pg.keyboard.press("Escape")
    pg.wait_for_timeout(450)
    check(item, "390 公式 Esc 关闭后焦点回到原 .eq", fc_focus_ok())
    open_fc()
    pg.click(".fc-close")
    pg.wait_for_timeout(450)
    check(item, "390 公式 × 关闭后焦点回到原 .eq", fc_focus_ok())
    open_fc()
    pg.evaluate("()=>document.querySelector('.fc-scrim').click()")
    pg.wait_for_timeout(450)
    check(item, "390 公式 遮罩关闭后焦点回到原 .eq", fc_focus_ok())
    open_fc()
    box = pg.evaluate(
        """()=>{const h=document.querySelector('.fc-handle');const r=h.getBoundingClientRect();
        return {x:r.x+r.width/2,y:r.y+r.height/2};}"""
    )
    pg.mouse.move(box["x"], box["y"])
    pg.mouse.down()
    pg.mouse.move(box["x"], box["y"] + 120, steps=8)
    pg.mouse.up()
    pg.wait_for_timeout(500)
    check(item, "390 公式 下滑 >80px 关闭后焦点回到原 .eq", fc_focus_ok())
    check(item, "390 面板交互无脚本异常", not w.errors, "; ".join(w.errors[:2]))
    ctx.close()

    # ---- 1280 桌面侧栏行为不变 ----
    ctx, pg, w = new_page(browser, 1280, 800)
    pg.goto(url, wait_until="load")
    settle(pg, 700)
    open_gloss(pg)
    st = pg.evaluate(
        """()=>{const p=document.querySelector('.gloss-panel');const m=document.querySelector('main');
        return {modal:p.getAttribute('aria-modal'), inert:!!m.hasAttribute('inert'),
        left:p.getBoundingClientRect().left};}"""
    )
    check(item, "1280 词条侧栏保持非模态（aria-modal=false 且无 inert）",
          st["modal"] == "false" and not st["inert"], json.dumps(st, ensure_ascii=False))
    check(item, "1280 侧栏贴左显示", abs(st["left"]) < 1, f"left={st['left']}")
    pg.evaluate("()=>document.querySelector('.gloss-scrim').click()")
    pg.wait_for_timeout(400)
    check(item, "1280 侧栏可关闭",
          not pg.evaluate("()=>document.documentElement.classList.contains('gloss-open')"))
    pg.evaluate("()=>document.querySelector('.eq[data-eq-card]').click()")
    pg.wait_for_timeout(400)
    st = pg.evaluate("()=>document.querySelector('.fc-panel').getAttribute('aria-modal')")
    check(item, "1280 公式侧栏保持非模态", st == "false", f"aria-modal={st}")
    ctx.close()

    # 空状态：页面没有词条区，不注入面板
    ctx, pg, w = new_page(browser, 390, 844)
    pg.goto(BASE + "search.html", wait_until="load")
    settle(pg, 500)
    st = pg.evaluate("()=>({block:!!document.querySelector('.glossary-block'), panel:!!document.querySelector('.gloss-panel')})")
    check(item, "空状态：无词条区不注入面板", (not st["block"]) and (not st["panel"]), json.dumps(st))
    check(item, "空状态无脚本异常", not w.errors, "; ".join(w.errors[:2]))
    ctx.close()

    # 错误态：词条条目缺失时用占位，不崩
    ctx, pg, w = new_page(browser, 390, 844)
    pg.goto(url, wait_until="load")
    settle(pg, 700)
    tid2 = pg.evaluate(
        """()=>{const t=document.querySelectorAll('.term')[4];const id=t.getAttribute('data-term');
        const it=document.querySelector('.gloss-item[data-term="'+id+'"]'); if(it) it.remove();
        t.scrollIntoView({block:'center',behavior:'instant'}); t.click(); return id;}"""
    )
    pg.wait_for_timeout(400)
    st = pg.evaluate(
        """()=>({open:document.documentElement.classList.contains('gloss-open'),
        pending:!!document.querySelector('.gloss-panel .is-pending'),
        title:(document.getElementById('gloss-panel-title')||{}).textContent||''})"""
    )
    check(item, "错误态：词条条目缺失显示占位且不崩",
          st["open"] and st["pending"] and bool(st["title"]) and not w.errors,
          json.dumps(st, ensure_ascii=False) + " " + "; ".join(w.errors[:1]))
    ctx.close()

    # 禁用 JS：面板不存在，静态词条块可展开
    ctx, pg, w = new_page(browser, 390, 844, no_js=True)
    pg.goto(url, wait_until="load")
    st = pg.evaluate(
        """()=>({panel:!!document.querySelector('.gloss-panel'),
        items:document.querySelectorAll('.gloss-item summary').length,
        details:document.querySelectorAll('details.gloss-item').length})"""
    )
    check(item, "禁用 JS：无动画面板，静态词条块仍在",
          (not st["panel"]) and st["items"] > 0, json.dumps(st))
    ctx.close()


# ---------------------------------------------------------------- U3
def u3(browser) -> None:
    item = "U3"
    for width, height in ((1280, 800), (390, 844)):
        ctx, pg, w = new_page(browser, width, height)
        pg.goto(BASE + "progress.html", wait_until="load")
        settle(pg, 900)
        st = pg.evaluate(
            """()=>{const bs=[...document.querySelectorAll('.pstat')];const b=bs[0];
            const r=b.getBoundingClientRect();
            return {n:bs.length, label:b.getAttribute('aria-label'),
            text:b.textContent.trim(), h:r.height, w:r.width,
            summaryLive:document.getElementById('prog-summary').getAttribute('aria-live'),
            statusRole:document.getElementById('prog-status').getAttribute('role')};}"""
        )
        check(item, f"{width} 178 个状态按钮齐全", st["n"] == 178, f"n={st['n']}")
        check(item, f"{width} 状态按钮有随态可访问名（含课号与状态）",
              bool(st["label"]) and "L0-01" in st["label"] and st["text"] in st["label"],
              f"label={st['label']!r}")
        check(item, f"{width} #prog-status 为 role=status", st["statusRole"] == "status",
              f"role={st['statusRole']}")
        check(item, f"{width} 空状态：无本地记录时首课默认「未读」", st["text"] == "未读",
              f"text={st['text']!r}")
        if width == 390:
            check(item, "390 状态按钮高度 ≥44px", st["h"] >= 44, f"h={st['h']:.1f} w={st['w']:.1f}")

        # 三态轮转：名称可区分
        labels = [st["label"]]
        for _ in range(2):
            pg.evaluate("()=>document.querySelectorAll('.pstat')[0].click()")
            pg.wait_for_timeout(150)
            labels.append(pg.evaluate("()=>document.querySelectorAll('.pstat')[0].getAttribute('aria-label')"))
        check(item, f"{width} 三态可访问名互不相同", len(set(labels)) == 3,
              " | ".join(labels))

        # 回执 + 汇总同步
        before_sum = pg.evaluate("()=>document.getElementById('prog-summary').textContent")
        pg.evaluate("()=>document.querySelectorAll('.pstat')[0].click()")
        pg.wait_for_timeout(200)
        s1 = pg.evaluate("()=>({status:document.getElementById('prog-status').textContent, text:document.querySelectorAll('.pstat')[0].textContent.trim(), sum:document.getElementById('prog-summary').textContent})")
        check(item, f"{width} 切换后有 role=status 回执并含课号与新状态",
              "L0-01" in s1["status"] and "已标为" in s1["status"] and s1["text"] in s1["status"],
              f"status={s1['status']!r} text={s1['text']!r}")
        check(item, f"{width} 切换后 #prog-summary 计数同步更新", s1["sum"] != before_sum,
              f"before={before_sum[:24]!r} after={s1['sum'][:24]!r}")
        check(item, f"{width} 进度页无脚本异常", not w.errors, "; ".join(w.errors[:2]))
        ctx.close()

    # 错误态：笔记数据被拦
    ctx, pg, w = new_page(browser, 390, 844)
    pg.route("**/notes/data/vol1.js", lambda r: r.abort())
    pg.goto(BASE + "progress.html", wait_until="load")
    settle(pg, 900)
    st = pg.evaluate(
        """()=>{const a=document.querySelector('#prog [role="alert"]');
        const b=document.querySelector('.prog-retry');
        return {alert:!!a, text:a?a.textContent.slice(0,16):'', retry:!!b,
        focused:document.activeElement===b};}"""
    )
    check(item, "错误态有 role=alert 与重试按钮", st["alert"] and st["retry"],
          f"{st['text']!r} focused={st['focused']}")
    ctx.close()

    # 禁用 JS
    for width, height in ((1280, 800), (390, 844)):
        ctx, pg, w = new_page(browser, width, height, no_js=True)
        pg.goto(BASE + "progress.html", wait_until="load")
        st = pg.evaluate(
            """()=>{const n=[...document.querySelectorAll('noscript p')].find(p=>p.textContent.includes('JavaScript'));
            const l=document.querySelector('.prog-loading');const s=document.querySelector('.prog-skel');
            return {noscript:!!n, visible:n?getComputedStyle(n).display!=='none':false,
            loading:l?getComputedStyle(l).display:'none',
            skel:s?getComputedStyle(s).display:'none',
            scrollW:document.documentElement.scrollWidth, clientW:document.documentElement.clientWidth};}"""
        )
        check(item, f"{width} 禁用 JS：noscript 可见且不显示假加载",
              st["noscript"] and st["visible"] and st["loading"] == "none" and st["skel"] == "none",
              f"visible={st['visible']} loading={st['loading']}")
        check(item, f"{width} 禁用 JS 无文档横溢", st["scrollW"] <= st["clientW"] + 1,
              f"{st['scrollW']} vs {st['clientW']}")
        ctx.close()


# ---------------------------------------------------------------- U4
def u4(browser) -> None:
    item = "U4"
    for width, height in ((390, 844), (1280, 800)):
        ctx, pg, w = new_page(browser, width, height)
        pg.goto(BASE + "sample/L0-01.html", wait_until="load")
        settle(pg, 900)
        st = pg.evaluate(
            """()=>{const sts=[...document.querySelectorAll('.lab-stage')];
            const over=sts.filter(s=>s.scrollWidth-s.clientWidth>2);
            const notOver=sts.filter(s=>s.scrollWidth-s.clientWidth<=2);
            const nested=[...document.querySelectorAll('[tabindex="0"]')].filter(e=>{
              let p=e.parentElement; while(p){ if(p.getAttribute&&p.getAttribute('tabindex')==='0') return true; p=p.parentElement;} return false;});
            return {stages:sts.length, over:over.length,
              overOk:over.every(s=>s.getAttribute('role')==='group'&&(s.getAttribute('aria-label')||'').includes('横向滚动')&&s.getAttribute('tabindex')==='0'),
              overNames:over.map(s=>s.getAttribute('aria-label')),
              notOverTabs:notOver.filter(s=>s.hasAttribute('tabindex')).length,
              kdGroup:[...document.querySelectorAll('.katex-display')].filter(k=>k.scrollWidth-k.clientWidth>2)
                .every(k=>(k.getAttribute('role')==='group')||!!k.closest('.eq[data-eq-card]')),
              nested:nested.length,
              hints:[...document.querySelectorAll('.fig-swipe, .eq-swipe')].map(e=>({t:e.textContent.trim(),hidden:e.getAttribute('aria-hidden')})),
              scrollW:document.documentElement.scrollWidth, clientW:document.documentElement.clientWidth};}"""
        )
        if width == 390:
            check(item, "390 溢出图容器有 role=group + 含「横向滚动」的名称",
                  st["over"] > 0 and st["overOk"],
                  f"over={st['over']} names={st['overNames'][:2]}")
            check(item, "390 无溢出的图容器不进 tab 序", st["notOverTabs"] == 0,
                  f"notOver with tabindex={st['notOverTabs']}")
            check(item, "390 同一对象只留一个 tab stop（无嵌套 tabindex=0）", st["nested"] == 0,
                  f"nested={st['nested']}")
            check(item, "390 公式溢出侧 role=group 或已由公式卡承载", st["kdGroup"])
            check(item, "390 横滚提示对读屏可读（非 aria-hidden 且有文字）",
                  all((not h["hidden"]) and h["t"] for h in st["hints"]),
                  f"hints={st['hints'][:2]}")
            check(item, "390 文档无横溢", st["scrollW"] <= st["clientW"] + 1,
                  f"{st['scrollW']} vs {st['clientW']}")
        else:
            check(item, "1280 图容器不进 tab 序（无溢出）",
                  st["notOverTabs"] == 0 and all(not s for s in st["hints"]),
                  f"stages={st['stages']} over={st['over']}")
            check(item, "1280 无嵌套 tabindex", st["nested"] == 0, f"nested={st['nested']}")
        check(item, f"{width} 图/公式交互无脚本异常", not w.errors, "; ".join(w.errors[:2]))
        ctx.close()

    # L7-07 1280 可聚焦数=0
    ctx, pg, w = new_page(browser, 1280, 800)
    pg.goto(BASE + "vol8/L7-07.html", wait_until="load")
    settle(pg, 900)
    n = pg.evaluate(
        """()=>[...document.querySelectorAll('.lab-stage, .katex-display')]
        .filter(e=>e.getAttribute('tabindex')==='0').length"""
    )
    check(item, "L7-07 1280 图/公式可聚焦数=0", n == 0, f"n={n}")
    check(item, "L7-07 无脚本异常", not w.errors, "; ".join(w.errors[:2]))
    ctx.close()

    # 空状态：页面没有图容器
    ctx, pg, w = new_page(browser, 390, 844)
    pg.goto(BASE + "search.html", wait_until="load")
    settle(pg, 500)
    st = pg.evaluate(
        """()=>({stages:document.querySelectorAll('.lab-stage').length,
        tabs:document.querySelectorAll('.lab-stage[tabindex]').length})"""
    )
    check(item, "空状态：无图容器页面不注入 tabindex", st["stages"] == 0 and st["tabs"] == 0, json.dumps(st))
    check(item, "空状态无脚本异常", not w.errors, "; ".join(w.errors[:2]))
    ctx.close()

    # 错误态：图缺少标题时名称仍有保底文本
    ctx, pg, w = new_page(browser, 390, 844)
    pg.goto(BASE + "sample/L0-01.html", wait_until="load")
    settle(pg, 800)
    pg.evaluate(
        """()=>{document.querySelectorAll('figure.lab .lab-head h3, figure.lab .fig-no').forEach(e=>e.remove());
        window.dispatchEvent(new Event('resize'));}"""
    )
    pg.wait_for_timeout(600)
    st = pg.evaluate(
        """()=>{const sts=[...document.querySelectorAll('.lab-stage')].filter(s=>s.scrollWidth-s.clientWidth>2);
        return {n:sts.length, names:sts.map(s=>s.getAttribute('aria-label')),
        ok:sts.every(s=>(s.getAttribute('aria-label')||'').includes('横向滚动'))};}"""
    )
    check(item, "错误态：缺图注时名称仍有保底且含「横向滚动」", st["n"] > 0 and st["ok"],
          json.dumps(st, ensure_ascii=False))
    ctx.close()

    # 禁用 JS：不注入 tabindex/role，保留原生滚动
    ctx, pg, w = new_page(browser, 390, 844, no_js=True)
    pg.goto(BASE + "sample/L0-01.html", wait_until="load")
    st = pg.evaluate(
        """()=>({tabs:document.querySelectorAll('.lab-stage[tabindex], .katex-display[tabindex]').length,
        roles:document.querySelectorAll('.lab-stage[role]').length,
        sw:document.documentElement.scrollWidth, cw:document.documentElement.clientWidth})"""
    )
    check(item, "禁用 JS：不注入 tabindex/role 且不横溢",
          st["tabs"] == 0 and st["roles"] == 0 and st["sw"] <= st["cw"] + 1, json.dumps(st))
    ctx.close()


# ---------------------------------------------------------------- U5
U5_TARGETS = [
    ("sample/L0-01.html", "article small", "正文 small"),
    ("sample/L0-01.html", "main small", "main small"),
    ("symbols.html", "main th", "表头 th"),
    ("search.html", "#meta", "搜索 #meta"),
    ("sample/L0-01.html", ".topnav a", "顶栏链接"),
]


def u5(browser) -> None:
    item = "U5"
    for width, height in ((1280, 800), (390, 844)):
        for mode in ("night", "light"):
            for page, sel, label in U5_TARGETS:
                ctx, pg, w = new_page(browser, width, height)
                pg.goto(BASE + page, wait_until="load")
                settle(pg, 600)
                if mode == "light":
                    pg.evaluate("()=>document.documentElement.setAttribute('data-mode','light')")
                    pg.wait_for_timeout(200)
                val = measured_contrast(pg, sel)
                if val is None:
                    print(f"SKIP [{item}] {width}/{mode} {label}：页面上无 {sel}")
                else:
                    check(item, f"{width}/{mode} {label} ≥4.5:1", val >= 4.5, f"{val:.2f}:1")
                ctx.close()


# ---------------------------------------------------------------- 回归
PAGES = [
    "sample/L0-01.html",
    "vol4/L3-08.html",
    "vol8/L7-07.html",
    "index.html",
    "search.html",
    "symbols.html",
    "progress.html",
]


def regression(browser) -> None:
    item = "R"
    for width, height in ((1280, 800), (390, 844)):
        for page in PAGES:
            ctx, pg, w = new_page(browser, width, height)
            pg.goto(BASE + page, wait_until="load")
            settle(pg, 500)
            st = pg.evaluate(
                """()=>({sw:document.documentElement.scrollWidth,
                cw:document.documentElement.clientWidth})"""
            )
            check(item, f"{width} {page} 无文档横溢",
                  st["sw"] <= st["cw"] + 1, f"{st['sw']} vs {st['cw']}")
            check(item, f"{width} {page} console error 0", not w.errors, "; ".join(w.errors[:2]))
            check(item, f"{width} {page} 外链请求 0", not w.external, "; ".join(w.external[:2]))
            ctx.close()


def firefox_pass(pw) -> None:
    item = "FF"
    try:
        browser = pw.firefox.launch()
    except Exception as e:  # noqa: BLE001
        print(f"SKIP [{item}] firefox 不可用：{str(e).splitlines()[0][:100]}")
        return
    # U1 错误态
    ctx = browser.new_context(viewport={"width": 390, "height": 844})
    ctx.route("**/*", quiet_route)
    pg = ctx.new_page()
    w = Watch(pg)
    pg.route("**/assets/symbols-data.js", lambda r: r.abort())
    pg.goto(BASE + "symbols.html", wait_until="load")
    settle(pg, 600)
    st = pg.evaluate(
        """()=>({err:!!document.querySelector('.sym-error'),
        role:(document.querySelector('.sym-error')||{getAttribute:()=>null}).getAttribute('role'),
        count:(document.getElementById('sym-count')||{}).textContent||''})"""
    )
    check(item, "FF 390 符号错误态 role=alert 且无假计数",
          st["err"] and st["role"] == "alert" and "共 0 条" not in st["count"], json.dumps(st, ensure_ascii=False))
    ctx.close()

    # U2 模态 + U4 图容器
    ctx = browser.new_context(viewport={"width": 390, "height": 844})
    ctx.route("**/*", quiet_route)
    pg = ctx.new_page()
    w = Watch(pg)
    pg.goto(BASE + "sample/L0-01.html", wait_until="load")
    settle(pg, 900)
    tid = open_gloss(pg)
    st = pg.evaluate(
        """()=>{const p=document.querySelector('.gloss-panel');
        return {modal:p.getAttribute('aria-modal'), inert:!!document.querySelector('main').hasAttribute('inert')};}"""
    )
    check(item, "FF 390 词条面板 aria-modal + 背景 inert", st["modal"] == "true" and st["inert"],
          json.dumps(st, ensure_ascii=False))
    pg.keyboard.press("Escape")
    pg.wait_for_timeout(450)
    check(item, "FF 390 Esc 回焦原 .term", focus_desc(pg)["term"] == tid)
    st = pg.evaluate(
        """()=>{const sts=[...document.querySelectorAll('.lab-stage')].filter(s=>s.scrollWidth-s.clientWidth>2);
        return {n:sts.length, ok:sts.every(s=>s.getAttribute('role')==='group'&&(s.getAttribute('aria-label')||'').includes('横向滚动')),
        nested:[...document.querySelectorAll('[tabindex="0"]')].filter(e=>{
          let p=e.parentElement; while(p){ if(p.getAttribute&&p.getAttribute('tabindex')==='0') return true; p=p.parentElement;} return false;}).length};}"""
    )
    check(item, "FF 390 图容器 role/名称与单一 tab stop",
          st["n"] > 0 and st["ok"] and st["nested"] == 0, json.dumps(st, ensure_ascii=False))
    check(item, "FF 390 无脚本异常", not w.errors, "; ".join(w.errors[:2]))
    ctx.close()

    # U3
    ctx = browser.new_context(viewport={"width": 390, "height": 844})
    ctx.route("**/*", quiet_route)
    pg = ctx.new_page()
    pg.goto(BASE + "progress.html", wait_until="load")
    settle(pg, 900)
    pg.evaluate("()=>document.querySelectorAll('.pstat')[0].click()")
    pg.wait_for_timeout(200)
    st = pg.evaluate(
        """()=>({status:document.getElementById('prog-status').textContent,
        h:document.querySelectorAll('.pstat')[0].getBoundingClientRect().height})"""
    )
    check(item, "FF 390 状态回执与按钮高度",
          "L0-01" in st["status"] and "已标为" in st["status"] and st["h"] >= 44,
          json.dumps(st, ensure_ascii=False))
    ctx.close()
    browser.close()


def main() -> int:
    srv = serve()
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch()
            u1(browser)
            u2(browser)
            u3(browser)
            u4(browser)
            u5(browser)
            regression(browser)
            browser.close()
            firefox_pass(pw)
    finally:
        srv.shutdown()

    fails = [r for r in RESULTS if not r[2]]
    print("\n=== 汇总 ===")
    by_item = Counter(r[0] for r in RESULTS)
    for k in sorted(by_item):
        bad = sum(1 for r in RESULTS if r[0] == k and not r[2])
        print(f"{k}: {by_item[k]} 条，失败 {bad}")
    print(f"断言总数 {len(RESULTS)}，失败 {len(fails)}")
    for f in fails:
        print(f"  FAIL [{f[0]}] {f[1]}  {f[3]}")
    return 0 if not fails else 1


if __name__ == "__main__":
    sys.exit(main())
