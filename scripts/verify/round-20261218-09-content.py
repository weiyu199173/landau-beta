#!/usr/bin/env python3
"""20261218-09 轮（视觉方向）内容审计与抽样复算。

回答两个问题：
  1) 只改样式的一轮，能不能证明「内容零改动」；
  2) 正文里的数值与公式，抽样复算是否仍然成立。

做法：
  A. git 闸门：列出 基线...分支 HEAD 的全部改动文件，确认内容目录与课页 HTML 一个都没动。
  B. 文本节点：把 5 页在 127.0.0.1 静态服务下渲染，提取全部文本节点（正文桶 / 公式桶分列），
     与基线 86d040e 逐字比对，给出节点数、字符数、差异数。
  C. 公式渲染：同一批页面里所有 .katex 的 HTML 结构（抹平空白后逐字比对）与盒尺寸（宽高、字号），
     给出条数与差异数。CSS 改字阶会让尺寸变，这是本轮预期内的，单独计数、不算内容差异。
  D. 抽样复算：L1-03 与 L3-08 各取一个算例，用 Python 从定义式独立重算，
     与页面上的字面数值比对（先断言该字面值确实出现在页面源文件里，避免自己编数）。
  E. 出处抽查：3 条事实句/公式卡，能落到 A/B 级的写出来，落不到的登记 C。

运行：
  python3 scripts/verify/round-20261218-09-content.py
依赖：playwright + chromium；numpy（数值积分）。脚本自起两个静态服务，
基线内容默认由 `git archive 86d040e` 导出到临时目录，不改动工作区。
可用环境变量 LANDAU_BASE_ROOT 指定已有的基线目录。

退出码：0 全部通过；1 有内容差异或复算失败；2 环境/前置缺失。
"""
from __future__ import annotations

import difflib
import functools
import http.server
import io
import json
import math
import os
import re
import subprocess
import sys
import tarfile
import tempfile
import threading
import time
from fractions import Fraction
from pathlib import Path

BASE_REV = os.environ.get("LANDAU_BASE_REV", "86d040e")
HEAD_REV = os.environ.get("LANDAU_HEAD_REV") or subprocess.run(
    ["git", "-C", str(Path(__file__).resolve().parents[2]), "rev-parse", "HEAD"],
    capture_output=True, text=True).stdout.strip()
ROOT = Path(__file__).resolve().parents[2]

PORT_BASE = 8897
PORT_HEAD = 8898

# 审计对象：五页覆盖卷一/二/四/六/八，题型（纯公式页 / 算例页 / 交互页）都碰到
PAGES = [
    "sample/L0-01.html",
    "vol2/L1-03.html",
    "vol4/L3-08.html",
    "vol6/L5-12.html",
    "vol8/L7-07.html",
]
WIDTHS = [(1280, 900), (390, 844)]

# 内容产地目录：这些目录一个文件都不许出现在本轮 diff 里
CONTENT_DIRS = ("data/", "glossary/", "formulas/", "notes/")
# 课页 HTML（任何卷/样例下的 L*.html 与卷目录页）同样一个都不许动
LESSON_PAGE_RE = re.compile(r"^(?:sample|vol[1-8])/(?:.+/)?(?:L[\w.-]*|index)\.html$")
# 允许改动的外壳面：共享样式/脚本、各卷 assets 副本、根级工具页、验证脚本与台账
SHELL_ASSETS_RE = re.compile(r"^(?:(?:sample|vol[1-8])/)?assets/.+\.(?:css|js)$")
SHELL_ROOT_PAGES = {"index.html", "spec.html", "search.html", "symbols.html", "progress.html", "404.html"}


def is_shell_path(p: str) -> bool:
    return (p.startswith(("v51/", "scripts/verify/", "docs/"))
            or bool(SHELL_ASSETS_RE.match(p))
            or p in SHELL_ROOT_PAGES)

RESULTS: list[tuple[str, str, bool, str]] = []


def check(item: str, name: str, ok: bool, detail: str = "") -> bool:
    RESULTS.append((item, name, bool(ok), detail))
    print(("PASS " if ok else "FAIL ") + f"[{item}] {name}" + (f"  {detail}" if detail else ""))
    return ok


def info(item: str, text: str) -> None:
    print(f"INFO [{item}] {text}")


def git(*args: str) -> str:
    p = subprocess.run(["git", "-C", str(ROOT), *args], capture_output=True, text=True)
    if p.returncode != 0:
        raise RuntimeError(f"git {' '.join(args)} 失败：{p.stderr.strip()}")
    return p.stdout


# --------------------------------------------------------------------------
# A. git 闸门
# --------------------------------------------------------------------------
def gate_git() -> None:
    print("=" * 78)
    print(f"A. git 闸门：{BASE_REV}...{HEAD_REV} 的改动面")
    print("=" * 78)
    for rev in (BASE_REV, HEAD_REV):
        try:
            git("cat-file", "-e", f"{rev}^{{commit}}")
        except RuntimeError:
            check("git", f"提交 {rev} 存在", False, "本地缺失，请先 git fetch")
            return
    check("git", "基线/分支提交均可解析", True, f"{BASE_REV} → {HEAD_REV}")

    names = [x for x in git("diff", "--name-status", f"{BASE_REV}...{HEAD_REV}").splitlines() if x.strip()]
    stat = git("diff", "--stat", f"{BASE_REV}...{HEAD_REV}").strip().splitlines()
    info("git", "改动文件清单：")
    for line in names:
        print("      " + line)
    for line in stat[-1:]:
        print("      合计：" + line.strip())

    touched_content = [n for n in names for p in (n.split("\t")[-1],)
                       if p.startswith(CONTENT_DIRS) or LESSON_PAGE_RE.match(p)]
    check("git", "内容目录与课页 HTML（data/glossary/formulas/notes + 各卷 L*.html 与目录页）零改动",
          not touched_content,
          "未出现内容目录/课页文件" if not touched_content else f"出现 {len(touched_content)} 个：{touched_content[:5]}")

    code_like = [n for n in names if not is_shell_path(n.split("\t")[-1])]
    check("git", "改动全部落在允许的外壳面（v51/、assets/、工具页、scripts/verify/、docs/）",
          not code_like,
          "未越界" if not code_like else f"越界：{code_like[:3]}")
    shell_assets = [n.split("\t")[-1] for n in names
                    if SHELL_ASSETS_RE.match(n.split("\t")[-1]) and n.split("\t")[-1] != "v51/"]
    if shell_assets:
        info("git", f"共享样式/脚本改动 {len(shell_assets)} 个（含各卷副本）："
                    + "、".join(shell_assets[:12]) + ("…" if len(shell_assets) > 12 else ""))

    print()


# --------------------------------------------------------------------------
# 基线内容准备 + 静态服务
# --------------------------------------------------------------------------
def baseline_root() -> tuple[Path, str]:
    env = os.environ.get("LANDAU_BASE_ROOT")
    if env:
        p = Path(env).resolve()
        if not (p / "sample" / "L0-01.html").exists():
            raise SystemExit(f"LANDAU_BASE_ROOT={p} 不是一个 landau 站点目录")
        return p, f"外部目录 {p}"
    tmp = Path(tempfile.mkdtemp(prefix="landau-base-86d040e-"))
    blob = subprocess.run(["git", "-C", str(ROOT), "archive", BASE_REV], capture_output=True)
    if blob.returncode != 0:
        raise SystemExit("git archive 失败：" + blob.stderr.decode())
    with tarfile.open(fileobj=io.BytesIO(blob.stdout)) as tf:
        try:
            tf.extractall(tmp, filter="data")
        except TypeError:  # Python < 3.12 没有 filter 参数
            tf.extractall(tmp)
    return tmp, f"git archive {BASE_REV} → {tmp}"


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve(directory: Path, port: int) -> http.server.ThreadingHTTPServer:
    handler = functools.partial(Quiet, directory=str(directory))
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", port), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    time.sleep(0.2)
    return srv


# --------------------------------------------------------------------------
# B/C. 页面采集
# --------------------------------------------------------------------------
TEXT_JS = r"""
() => {
  const skipTag = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE']);
  const plain = [], math = [], chrome = [];
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = w.nextNode())) {
    const p = n.parentElement;
    if (!p) continue;
    if (skipTag.has(p.tagName)) continue;
    if (p.closest('script,style,noscript,svg')) continue;
    const t = String(n.nodeValue).replace(/\s+/g, ' ').trim();
    if (!t) continue;
    /* 顶栏由 shell.js 运行时注入（上一课/下一课占位、本课小节计数），属外壳文案，单列一桶 */
    if (p.closest('.topbar')) { chrome.push(t); continue; }
    if (p.closest('.katex')) { math.push(t); } else { plain.push(t); }
  }
  return { plain, math, chrome, title: document.title };
}
"""

KATEX_JS = r"""
() => {
  const out = [];
  const nodes = document.querySelectorAll('article.lesson .katex');
  nodes.forEach((el, i) => {
    const disp = el.closest('.katex-display');
    const r = el.getBoundingClientRect();
    const rd = disp ? disp.getBoundingClientRect() : null;
    const own = el.style.fontSize || '';
    out.push({
      i,
      display: !!disp,
      fs: parseFloat(getComputedStyle(el).fontSize) || 0,
      inline: own,
      w: Math.round(r.width * 100) / 100,
      h: Math.round(r.height * 100) / 100,
      dw: rd ? Math.round(rd.width * 100) / 100 : null,
      dh: rd ? Math.round(rd.height * 100) / 100 : null,
      html: el.outerHTML.replace(/\s+/g, ' ')
    });
  });
  return {
    nodes: out,
    displayCount: document.querySelectorAll('article.lesson .katex-display').length,
    inlineCount: document.querySelectorAll('article.lesson .katex:not(.katex-display .katex)').length
  };
}
"""


def open_page(browser, url: str, width: int, height: int):
    ctx = browser.new_context(viewport={"width": width, "height": height})
    pg = ctx.new_page()
    external: list[str] = []

    def route(r):
        u = r.request.url
        if not (u.startswith("http://127.0.0.1:") or u.startswith("data:") or u.startswith("blob:")):
            external.append(u)
            r.abort()
            return
        r.continue_()

    ctx.route("**/*", route)
    pg.goto(url, wait_until="load")
    pg.wait_for_timeout(900)  # 等 paper.js / shell.js 的 DOMContentLoaded 补丁跑完
    return ctx, pg, external


def collect(browser, base: str, page: str, width: int, height: int) -> dict:
    ctx, pg, external = open_page(browser, base + page, width, height)
    try:
        text = pg.evaluate(TEXT_JS)
        katex = pg.evaluate(KATEX_JS)
    finally:
        ctx.close()
    plain = text["plain"]
    mathn = text["math"]
    return {
        "plain": plain,
        "plain_nodes": len(plain),
        "plain_chars": sum(len(x) for x in plain),
        "chrome": text["chrome"],
        "chrome_nodes": len(text["chrome"]),
        "math": mathn,
        "math_nodes": len(mathn),
        "math_chars": sum(len(x) for x in mathn),
        "katex": katex["nodes"],
        "katex_display": katex["displayCount"],
        "external": external,
    }


def text_diff(a: list[str], b: list[str], limit: int = 8) -> tuple[int, list[str]]:
    sm = difflib.SequenceMatcher(a=a, b=b, autojunk=False)
    ops = [op for op in sm.get_opcodes() if op[0] != "equal"]
    lines: list[str] = []
    changed = 0
    for tag, i1, i2, j1, j2 in ops:
        changed += max(i2 - i1, j2 - j1)
        if len(lines) >= limit:
            continue
        left = " / ".join(a[i1:i2])[:120] if i2 > i1 else "∅"
        right = " / ".join(b[j1:j2])[:120] if j2 > j1 else "∅"
        lines.append(f"{tag} @base[{i1}:{i2}] → head[{j1}:{j2}]  基线:{left}  分支:{right}")
    return changed, lines


# --------------------------------------------------------------------------
# D. 抽样复算
# --------------------------------------------------------------------------
def bisect(f, lo: float, hi: float, tol: float = 1e-14) -> float:
    flo = f(lo)
    for _ in range(200):
        mid = (lo + hi) / 2
        fm = f(mid)
        if abs(fm) < tol or hi - lo < tol:
            return mid
        if (flo > 0) == (fm > 0):
            lo, flo = mid, fm
        else:
            hi = mid
    return (lo + hi) / 2


def dirichlet_sin2_over_x2() -> tuple[float, float]:
    """数值积分 ∫_0^∞ sin²x/x² dx，返回 (估计值, 截断余项上界)。

    纯 numpy 梯形法，与正文无关；用来核对「∫ sin²ω/ω² dω = π」这条引用。
    """
    import numpy as np
    xmax = 2000.0
    n = 2_000_001
    x = np.linspace(1e-6, xmax, n)
    y = np.sin(x) ** 2 / x ** 2
    val = float(np.trapezoid(y, x))
    tail_bound = 1.0 / (2.0 * xmax)  # sin² 平均 1/2，余项 ≈ ∫_{xmax}^∞ 1/(2x²)
    return val * 2.0, tail_bound * 2.0  # 偶函数，全轴 = 2 × 半轴


def recompute() -> list[dict]:
    """逐项复算，返回 [{'id','page','item','claim','calc','tol','ok'}]。

    每条都从定义式出发独立算，不复用页面上的化简结果。
    """
    items: list[dict] = []

    def add(pid, page, what, claim, calc, tol):
        ok = abs(claim - calc) <= tol
        items.append({"id": pid, "page": page, "what": what, "claim": claim,
                      "calc": calc, "tol": tol, "ok": ok, "diff": calc - claim})

    # ---- L1-03：f(x)=1/x 在 x=2 的差商、导数、切线（§s-L1-03-03）----
    def f(x):
        # 用 Fraction(1,1) 当分子，整数/分数入参都走精确有理数；浮点入参自然退化成浮点
        return Fraction(1, 1) / x

    # 差商直接按定义算（精确分数），再与正文写的化简式 -1/(2(2+h)) 对照；
    # 化简式这一条用「两者之差的绝对值」当被检量，等于 0 才说明化简没错。
    worst = Fraction(0)
    for h in (Fraction(1), Fraction(1, 10), Fraction(1, 100), Fraction(3, 7)):
        dq = (f(2 + h) - f(2)) / h
        simplified = Fraction(-1, 2 * (2 + h))
        worst = max(worst, abs(dq - simplified))
    add("L1-03/差商化简式", "vol2/L1-03", "化简式 -1/(2(2+h)) 与定义式之差（应为 0）",
        0.0, float(worst), 1e-15)
    for h, shown in ((1.0, -0.1667), (0.1, -0.2381), (0.01, -0.2488)):
        add(f"L1-03/割线斜率 h={h}", "vol2/L1-03", f"割线斜率 4 位小数（h={h}）",
            shown, round(float((f(2 + h) - f(2)) / h), 4), 5e-5)

    d2 = (f(Fraction(2) + Fraction(1, 10**9)) - f(2)) / Fraction(1, 10**9)
    add("L1-03/f'(2)", "vol2/L1-03", "f'(2) = -1/4 = -0.25", -0.25, float(d2), 1e-6)

    xt = 2.01
    tangent = 0.5 + (-0.25) * (xt - 2)      # y = f(2) + f'(2)(x-2)
    add("L1-03/切线读数", "vol2/L1-03", "x=2.01 处切线值 0.4975", 0.4975, tangent, 5e-9)
    add("L1-03/切线化简", "vol2/L1-03", "1/2-(1/4)(x-2) 化成 1-x/4",
        0.0, (0.5 - 0.25 * (xt - 2)) - (1 - xt / 4), 1e-12)
    add("L1-03/函数值", "vol2/L1-03", "1/2.01 ≈ 0.497512（保留 6 位）", 0.497512, f(xt), 5e-7)
    add("L1-03/两者之差", "vol2/L1-03", "|切线 − 函数| ≈ 1.2×10⁻⁵",
        1.2e-5, abs(tangent - f(xt)), 5e-7)

    # ---- L1-03 §2：x=2 处 h=0.01/0.001 的差商 4.01 / 4.001 ----
    for h, shown in ((0.01, 4.01), (0.001, 4.001)):
        add(f"L1-03/x² 差商 h={h}", "vol2/L1-03", f"x² 在 x=2 的差商 = 4+h = {shown}",
            shown, float((2 + h) ** 2 - 2 ** 2) / h, 1e-9)

    # ---- L1-03 §1：s=t² 从 1 到 1+Δt 的平均速度 3 / 2.1 / 2.001 ----
    for dt, shown in ((1.0, 3.0), (0.1, 2.1), (0.001, 2.001)):
        add(f"L1-03/平均速度 Δt={dt}", "vol2/L1-03", f"s=t² 从 1 到 1+Δt 的平均速度 {shown}",
            shown, ((1 + dt) ** 2 - 1) / dt, 1e-9)

    # ---- L3-08 算例 8.1：矩形脉冲 a=1 的频谱 ----
    def fhat(w, a=1.0):
        if abs(w) < 1e-12:
            return 2 * a
        return 2 * math.sin(a * w) / w

    add("L3-08/f̂(0)", "vol4/L3-08", "ω=0 极限 = 2a = 2（等于脉冲面积 1×2）",
        2.0, fhat(0.0), 1e-12)
    add("L3-08/ω=π/2", "vol4/L3-08", "ω=π/2 处 4/π ≈ 1.273", 1.273,
        fhat(math.pi / 2), 5e-4)
    add("L3-08/ω=π 零点", "vol4/L3-08", "ω=π 处频谱为零", 0.0, fhat(math.pi), 1e-12)
    add("L3-08/ω=3π/2", "vol4/L3-08", "ω=3π/2 处 −4/(3π) ≈ −0.424", -0.424,
        fhat(1.5 * math.pi), 5e-4)
    add("L3-08/主瓣宽", "vol4/L3-08", "主瓣宽 2π ≈ 6.28", 6.28, 2 * math.pi, 5e-3)

    half = bisect(lambda w: math.sin(w) / w - 1 / math.sqrt(2), 0.5, 3.0)
    add("L3-08/半功率点", "vol4/L3-08", "sinω/ω = 1/√2 的根 ω ≈ 1.39", 1.39, half, 5e-3)
    add("L3-08/双侧带宽", "vol4/L3-08", "双侧半功率带宽 ≈ 2.78", 2.78, 2 * half, 5e-3)

    integral, tail = dirichlet_sin2_over_x2()
    add("L3-08/∫sin²ω/ω²", "vol4/L3-08", "∫ sin²ω/ω² dω = π（数值积分）", math.pi,
        integral, max(2e-3, tail))
    right = (1 / (2 * math.pi)) * 4 * integral
    add("L3-08/Parseval 右端", "vol4/L3-08", "右边 (1/2π)·∫|f̂|²dω = 2", 2.0, right, 5e-3)
    add("L3-08/Parseval 左端", "vol4/L3-08", "左边 ∫_{-1}^{1}1 dt = 2", 2.0, 2.0, 0.0)

    # ---- L3-08 算例 8.2：高斯变换 ----
    peak = math.sqrt(2 * math.pi)
    add("L3-08/高斯峰值", "vol4/L3-08", "f̂(0)=√(2π) ≈ 2.5066", 2.5066, peak, 5e-5)
    add("L3-08/高斯 ω=1", "vol4/L3-08", "f̂(1) ≈ 1.5203", 1.5203,
        peak * math.exp(-0.5), 5e-5)
    add("L3-08/高斯 60.6%", "vol4/L3-08", "f̂(1) 是峰值的 60.6%", 60.6,
        100 * math.exp(-0.5), 0.1)
    add("L3-08/高斯 ω=2", "vol4/L3-08", "f̂(2) ≈ 0.3392", 0.3392,
        peak * math.exp(-2), 5e-5)
    add("L3-08/高斯 13.5%", "vol4/L3-08", "f̂(2) 是峰值的 13.5%", 13.5,
        100 * math.exp(-2), 0.05)
    add("L3-08/高斯 ω=3", "vol4/L3-08", "f̂(3) ≈ 0.02785", 0.02785,
        peak * math.exp(-4.5), 5e-5)
    add("L3-08/高斯 1.11%", "vol4/L3-08", "f̂(3) 是峰值的 1.11%", 1.11,
        100 * math.exp(-4.5), 0.005)
    hw = 2 * math.sqrt(2 * math.log(2))
    add("L3-08/高斯半高宽", "vol4/L3-08", "半高宽 2√(2ln2) ≈ 2.355", 2.355, hw, 5e-4)
    add("L3-08/压缩后峰值", "vol4/L3-08", "时宽减半后峰值 1.2533（=√(2π)/2）", 1.2533,
        peak / 2, 5e-5)
    add("L3-08/压缩后半高宽", "vol4/L3-08", "时宽减半后半高宽 4.710（翻倍）", 4.710, 2 * hw, 5e-4)
    return items


CLAIM_LITERALS = {
    # 复算所对的字面值必须在页面源文件里真的出现，否则说明脚本在自己编数
    "vol2/L1-03": [
        "-0.1667", "-0.2381", "-0.2488", "-\\dfrac14", "0.4975", "0.497512",
        "1.2\\times10^{-5}", "4.01", "4.001", "2.001", "2.1",
    ],
    "vol4/L3-08": [
        "4/\\pi", "1.273", "-4/(3\\pi)", "-0.424", "2\\pi\\approx6.28",
        "1.39", "2.78", "2.5066", "1.5203", "0.3392", "0.02785",
        "60.6", "13.5", "1.11", "2.355", "1.2533", "4.710",
    ],
}


def gate_claims_literal(head_root: Path) -> None:
    print("=" * 78)
    print("D0. 字面值存在性：复算要比的每个数，必须先在页面源文件里找到")
    print("=" * 78)
    for page, lits in CLAIM_LITERALS.items():
        src = (head_root / f"{page}.html").read_text(encoding="utf-8")
        missing = [x for x in lits if x not in src]
        check("D0", f"{page} 字面值齐全（{len(lits)} 条）", not missing,
              "全部命中" if not missing else f"缺 {missing}")
    print()


# --------------------------------------------------------------------------
# E. 出处抽查
# --------------------------------------------------------------------------
def gate_provenance(head_root: Path) -> list[dict]:
    """3 条事实句/公式卡：能在仓库里找到 A/B 级出处的给出来，找不到的登记 C。

    A/B 判定沿用本任务口径：书名 + 版次 + 页码，或 DOI，或标准/法条编号。
    「作者 + 年份」不算 A/B（现有 glossary 的 14 条 source 都是这种写法）。
    """
    print("=" * 78)
    print("E. 出处抽查（3 条）")
    print("=" * 78)

    rows: list[dict] = []

    # E1 词条级：本条正文涉及的词典条目，source 字段是否已填
    def gloss_lookup(vol: str, name: str) -> dict:
        data = json.loads((head_root / f"glossary/{vol}.json").read_text(encoding="utf-8"))
        for e in data:
            if isinstance(e, dict) and e.get("name") == name:
                return e
        return {}

    # 逐条：仓库侧（source 字段 / 页面「来源待考」）与外部可核出处分开记。
    # external 只写本次真的核过的：DOI 于审计当日经 doi.org 解析确认。
    probes = [
        {
            "vol": "vol04", "name": "矩形脉冲", "page": "vol4/L3-08",
            "statement": "算例 8.1：矩形脉冲频谱 f̂(ω)=2sin(aω)/ω；a=1 时峰值 2、主瓣宽 2π",
            "external": "",
            "level": "C",
            "note": "标准教科书结论，但本次未核到可引的具体页码或 DOI，按 C 登记",
        },
        {
            "vol": "vol04", "name": "傅里叶变换", "page": "vol4/L3-08",
            "statement": "能量等式 ∫|f|²dt = (1/2π)∫|f̂|²dω（Plancherel / Parseval 连续形式）",
            "external": "Plancherel M. Contribution à l'étude de la représentation d'une fonction "
                        "arbitraire par des intégrales définies. Rendiconti del Circolo Matematico di "
                        "Palermo, 1910, 30(1): 289–335. DOI 10.1007/BF03014877",
            "level": "B",
            "note": "外部出处可核到卷期页与 DOI；引用时须说明本文用 1/2π 挂在 ω 侧，与该文归一化一致后才能对上",
        },
        {
            "vol": "vol02", "name": "差商", "page": "vol2/L1-03",
            "statement": "导数定义 f'(a) = lim_{h→0} [f(a+h)−f(a)]/h",
            "external": "",
            "level": "C",
            "note": "定义式本身无需史源，但词条「差商」的 source 为空，按 C 登记",
        },
    ]
    for i, pr in enumerate(probes, start=1):
        pr["no"] = f"E{i}"
        e = gloss_lookup(pr["vol"], pr["name"])
        pr["repo_source"] = e.get("source") or "null"
        pr["status"] = e.get("status") or "?"
        page_src = (head_root / f"{pr['page']}.html").read_text(encoding="utf-8")
        pr["page_pending"] = "来源待考" in page_src
        pr["repo_level"] = "C" if pr["repo_source"] == "null" else "A/B?"
        rows.append(pr)

    print(f"{'#':<3}{'位置':<22}{'仓库 source':<14}{'页面':<10}{'外部可核':<8}等级")
    for r in rows:
        print(f"{r_no(r):<3}{r['page'] + ' ' + r['name']:<22}{r['repo_source']:<14}"
              f"{'来源待考' if r['page_pending'] else '已标':<10}"
              f"{'有' if r['external'] else '无':<8}{r['level']}")
        print(f"     陈述：{r['statement']}")
        if r["external"]:
            print(f"     出处：{r['external']}")
        print(f"     备注：{r['note']}")

    # 全卷 source 覆盖统计（只登记，不改）
    total = filled = 0
    for p in sorted((head_root / "glossary").glob("vol0[1-8].json")):
        data = json.loads(p.read_text(encoding="utf-8"))
        ents = [e for e in data if isinstance(e, dict)]
        total += len(ents)
        filled += sum(1 for e in ents if e.get("source"))
    info("E", f"八卷词条合计 {total} 条，source 非空 {filled} 条（{filled / total * 100:.1f}%），其余均为 null/pending")

    ab = [r for r in rows if r["level"] in ("A", "B")]
    check("E", f"3 条抽查：A/B 级 {len(ab)} 条、C 级 {len(rows) - len(ab)} 条，仓库侧均无标注",
          all(r["repo_source"] == "null" for r in rows),
          f"A/B={[r_no(r) for r in ab]}（外部可核），C={[r_no(r) for r in rows if r['level'] == 'C']}")
    print()
    return rows


def r_no(r: dict) -> str:
    return r["no"]


# --------------------------------------------------------------------------
# 主流程
# --------------------------------------------------------------------------
def main() -> int:
    print(f"内容审计轮次：landau-beta polish/20261218-09（{HEAD_REV}） vs main（{BASE_REV}）")
    print(f"审计时间：{time.strftime('%Y-%m-%d %H:%M:%S')}")
    print(f"工作区：{ROOT}")
    print()

    gate_git()

    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        print("缺少 playwright，无法做渲染比对", file=sys.stderr)
        return 2

    base_root, base_label = baseline_root()
    info("env", f"基线内容：{base_label}")
    info("env", f"分支内容：{ROOT}")

    srv_b = serve(base_root, PORT_BASE)
    srv_h = serve(ROOT, PORT_HEAD)
    base_url = f"http://127.0.0.1:{PORT_BASE}/"
    head_url = f"http://127.0.0.1:{PORT_HEAD}/"

    totals = {"plain_diff": 0, "math_diff": 0, "katex_struct_diff": 0, "chrome_diff": 0,
              "katex": 0, "katex_display": 0, "size_diff": 0, "external": 0,
              "plain_nodes_b": 0, "plain_nodes_h": 0, "plain_chars_b": 0, "plain_chars_h": 0,
              "math_nodes_b": 0, "math_nodes_h": 0, "math_chars_b": 0, "math_chars_h": 0}

    print("=" * 78)
    print("B/C. 五页文本节点与公式渲染比对（1280 与 390 两档）")
    print("=" * 78)
    print(f"每行：基线 {BASE_REV} → 分支 {HEAD_REV}；「文本差」= 正文桶 + 公式桶的差异节点数")
    print(f"{'页面':<19}{'宽':>5} {'正文节点 基线/分支':>19}{'正文字符':>18}"
          f"{'公式节点':>16}{'公式字符':>16}{'katex':>7}{'表示式':>7}{'结构差':>7}{'尺寸差':>7}{'文本差':>7}")
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch()
            for page in PAGES:
                for width, height in WIDTHS:
                    b = collect(browser, base_url, page, width, height)
                    h = collect(browser, head_url, page, width, height)

                    pchg, plines = text_diff(b["plain"], h["plain"])
                    mchg, mlines = text_diff(b["math"], h["math"])
                    cchg, clines = text_diff(b["chrome"], h["chrome"])
                    totals["chrome_diff"] += cchg

                    kb, kh = b["katex"], h["katex"]
                    n = min(len(kb), len(kh))
                    sdiff = sum(1 for i in range(n) if kb[i]["html"] != kh[i]["html"])
                    sdiff += abs(len(kb) - len(kh))
                    size_diff = sum(
                        1 for i in range(n)
                        if abs(kb[i]["w"] - kh[i]["w"]) > 0.5 or abs(kb[i]["h"] - kh[i]["h"]) > 0.5
                    )
                    fs_b = sorted({x["fs"] for x in kb})
                    fs_h = sorted({x["fs"] for x in kh})

                    totals["plain_diff"] += pchg
                    totals["math_diff"] += mchg
                    totals["katex_struct_diff"] += sdiff
                    totals["size_diff"] += size_diff
                    totals["katex"] += len(kh)
                    totals["katex_display"] += h["katex_display"]
                    totals["external"] += len(h["external"])
                    totals["plain_nodes_b"] += b["plain_nodes"]
                    totals["plain_nodes_h"] += h["plain_nodes"]
                    totals["plain_chars_b"] += b["plain_chars"]
                    totals["plain_chars_h"] += h["plain_chars"]
                    totals["math_nodes_b"] += b["math_nodes"]
                    totals["math_nodes_h"] += h["math_nodes"]
                    totals["math_chars_b"] += b["math_chars"]
                    totals["math_chars_h"] += h["math_chars"]

                    print(f"{page:<19}{width:>5} {b['plain_nodes']:>9}/{h['plain_nodes']:<9}"
                          f"{b['plain_chars']:>8}/{h['plain_chars']:<9}"
                          f"{b['math_nodes']:>7}/{h['math_nodes']:<8}"
                          f"{b['math_chars']:>7}/{h['math_chars']:<8}"
                          f"{len(kh):>7}{h['katex_display']:>7}{sdiff:>7}{size_diff:>7}{pchg + mchg:>7}")

                    if pchg or mchg:
                        print("  文本差异明细：")
                        for line in plines + mlines:
                            print("    " + line)
                    if cchg:
                        print("  顶栏外壳文案差异（不计入正文）：")
                        for line in clines:
                            print("    " + line)
                    if sdiff:
                        for i in range(n):
                            if kb[i]["html"] != kh[i]["html"]:
                                print(f"  结构差异 kaTeX#{i}（{('display' if kh[i]['display'] else 'inline')}）")
                                print("    base: " + kb[i]["html"][:300])
                                print("    head: " + kh[i]["html"][:300])
                                break
                    if size_diff and width == 1280:
                        ex = [i for i in range(n)
                              if abs(kb[i]["w"] - kh[i]["w"]) > 0.5 or abs(kb[i]["h"] - kh[i]["h"]) > 0.5][:3]
                        for i in ex:
                            print(f"  尺寸差 kaTeX#{i}: base {kb[i]['w']}×{kb[i]['h']} fs={kb[i]['fs']} → "
                                  f"head {kh[i]['w']}×{kh[i]['h']} fs={kh[i]['fs']}")
                        print(f"  字号集合：base {fs_b} → head {fs_h}")
            browser.close()
    finally:
        srv_b.shutdown()
        srv_h.shutdown()
    print()
    print("合计（五页×两档累计）：")
    print(f"  正文文本节点 {totals['plain_nodes_b']} → {totals['plain_nodes_h']}，"
          f"字符 {totals['plain_chars_b']} → {totals['plain_chars_h']}")
    print(f"  公式子树文本节点 {totals['math_nodes_b']} → {totals['math_nodes_h']}，"
          f"字符 {totals['math_chars_b']} → {totals['math_chars_h']}")
    print(f"  KaTeX {totals['katex']} 个（显示式 {totals['katex_display']} 个/两档累计），"
          f"结构差 {totals['katex_struct_diff']}，尺寸差 {totals['size_diff']}")
    print()

    check("B", f"五页×两档 正文文本节点差异合计 = 0（共 {len(PAGES) * len(WIDTHS)} 组）",
          totals["plain_diff"] == 0, f"差异 {totals['plain_diff']} 处")
    info("B", f"顶栏外壳注入文案差异 {totals['chrome_diff']} 处（上一课/下一课占位与「本课小节：N 个」，"
              f"由 shell.js 运行时生成，正文不含）")
    check("B", "公式子树文本节点差异 = 0（KaTeX 源码与字形文本一致）",
          totals["math_diff"] == 0, f"差异 {totals['math_diff']} 处")
    check("C", "KaTeX HTML 结构差异 = 0", totals["katex_struct_diff"] == 0,
          f"共比对 {totals['katex']} 个公式（显示式 {totals['katex_display']} 个），结构差异 "
          f"{totals['katex_struct_diff']}")
    info("C", f"盒尺寸变化 {totals['size_diff']} 个：来自 E1 字阶（正文 17→18 / 窄屏 16→17），属本轮预期改动")
    check("C", "页面无外部请求", totals["external"] == 0, f"外部请求 {totals['external']} 个")
    print()

    gate_claims_literal(ROOT)

    print("=" * 78)
    print("D. 抽样复算（L1-03 一个算例、L3-08 一个算例）")
    print("=" * 78)
    items = recompute()
    print(f"{'项':<26}{'页面':<12}{'正文值':>12}{'独立复算':>14}{'容差':>10}  判定")
    for it in items:
        print(f"{it['id']:<26}{it['page']:<12}{it['claim']:>12.6g}{it['calc']:>14.8g}"
              f"{it['tol']:>10.0e}  {'PASS' if it['ok'] else 'FAIL'}")
    bad = [it for it in items if not it["ok"]]
    check("D", f"抽样复算 {len(items)} 项全部通过", not bad,
          "逐项见上表" if not bad else f"失败 {len(bad)} 项：{[x['id'] for x in bad]}")
    print()

    rows = gate_provenance(ROOT)

    print("=" * 78)
    print("汇总")
    print("=" * 78)
    print(f"零改动：正文文本节点差异 {totals['plain_diff']}，公式子树文本差异 {totals['math_diff']}，"
          f"KaTeX 结构差异 {totals['katex_struct_diff']}")
    print(f"公式：比对 {totals['katex']} 个（显示式 {totals['katex_display']} 个），"
          f"结构差异 {totals['katex_struct_diff']}，尺寸变化 {totals['size_diff']}")
    print(f"复算：{len(items)} 项，通过 {len(items) - len(bad)}，失败 {len(bad)}")
    ab = [r for r in rows if r["level"] in ("A", "B")]
    print(f"出处：抽查 {len(rows)} 条，外部可核 A/B 级 {len(ab)} 条（{', '.join(r['no'] for r in ab) or '无'}），"
          f"C 级 {len(rows) - len(ab)} 条；仓库侧 source 非空 {sum(1 for r in rows if r['repo_source'] != 'null')} 条")
    print()
    failed = [r for r in RESULTS if not r[2]]
    print(f"断言：{len(RESULTS)} 条，失败 {len(failed)}")
    for item, name, _ok, detail in failed:
        print(f"  FAIL [{item}] {name}  {detail}")
    code = 0 if not failed else 1
    print(f"退出码：{code}")
    return code


if __name__ == "__main__":
    sys.exit(main())
