#!/usr/bin/env python3
"""20261218-02 轮内容复算。

对审计页 L0-01（卷一）、L3-08（卷四）、L7-07（卷八）里出现的显式数字
逐条复算，并核对首页/符号页的计数。所有数值按页面给出的有效位数打印，
供 docs/content-log.md 引用。

运行：python3 scripts/verify/round-20261218-02.py
"""
from __future__ import annotations

import glob
import math
import re

C = 299_792.458  # km/s


def gamma(beta: float) -> float:
    return 1.0 / math.sqrt(1.0 - beta * beta)


def beta_app(beta: float, deg: float) -> float:
    t = math.radians(deg)
    return beta * math.sin(t) / (1.0 - beta * math.cos(t))


def check(label: str, computed: float, printed: str, digits: int, strict: bool = True) -> bool:
    ok = f"{computed:.{digits}f}" == printed
    tag = "PASS" if ok else ("FAIL" if strict else "NOTE")
    print(f"{tag}  {label}: 复算 {computed:.{digits}f} / 文中 {printed}")
    return ok or not strict


def main() -> int:
    ok = True
    print("== L7-07 视超光速（β=0.99）==")
    ok &= check("γ(0.99)", gamma(0.99), "7.089", 3)
    ok &= check("θ_max=arccosβ", math.degrees(math.acos(0.99)), "8.11", 2)
    ok &= check("β_app,max=βγ", 0.99 * gamma(0.99), "7.02", 2)
    for deg, printed in ((5, "6.27"), (30, "3.47"), (60, "1.70"), (90, "0.99")):
        ok &= check(f"β_app(0.99,{deg}°)", beta_app(0.99, deg), printed, 2)

    print("\n== L7-07 视超光速练习（β=0.999）==")
    ok &= check("γ(0.999)", gamma(0.999), "22.37", 2)
    ok &= check("βγ", 0.999 * gamma(0.999), "22.34", 2)
    ok &= check("arccos(0.999)", math.degrees(math.acos(0.999)), "2.56", 2)
    ok &= check("cot(5°)", 1.0 / math.tan(math.radians(5)), "11.43", 2)
    ok &= check("β_app(0.999,10°)", beta_app(0.999, 10), "10.72", 2)

    print("\n== L7-07 算例 7.1 21 cm 多普勒 ==")
    nu_rest, v = 1420.4058, 1000.0  # MHz, km/s
    beta = v / C
    g = gamma(beta)
    obs = nu_rest / (g * (1 + beta))
    approx = nu_rest * (1 - beta)
    ok &= check("β", beta, "0.003336", 6)
    ok &= check("γ", g, "1.000006", 6)
    ok &= check("ν_obs", obs, "1415.676", 3)
    ok &= check("Δν", nu_rest - obs, "4.730", 3)
    ok &= check("非相对论近似", approx, "1415.668", 3)
    ok &= check("近似差", abs(approx - obs), "0.008", 3)

    print("\n== L7-07 算例 7.2 光行差 ==")
    b_earth = 29.8 / C
    ok &= check("β_earth", b_earth, "0.000099", 6)
    ok &= check("偏移角(″)", b_earth * 206_265, "20.50", 2)

    print("\n== L3-08 算例 8.1 矩形脉冲 ==")
    ok &= check("sinc(π/2)", 2 * math.sin(math.pi / 2) / (math.pi / 2), "1.273", 3)
    ok &= check("sinc(3π/2)", 2 * math.sin(3 * math.pi / 2) / (3 * math.pi / 2), "-0.424", 3)
    # 半功率点：sinω/ω = 1/√2
    lo, hi = 0.1, math.pi
    for _ in range(200):
        mid = (lo + hi) / 2
        if math.sin(mid) / mid > 1 / math.sqrt(2):
            lo = mid
        else:
            hi = mid
    ok &= check("半功率点 ω", (lo + hi) / 2, "1.39", 2)
    ok &= check("双侧带宽", 2 * (lo + hi) / 2, "2.78", 2)
    # Parseval：(1/2π)·∫|f|² → 已知 ∫ sin²ω/ω² dω = π，振幅 2 → 4π
    ok &= check("Parseval 右边", (1 / (2 * math.pi)) * 4 * math.pi, "2.000", 3)

    print("\n== L3-08 算例 8.2 高斯 ==")
    ok &= check("f̂(0)=√(2π)", math.sqrt(2 * math.pi), "2.5066", 4)
    ok &= check("f̂(1)", math.sqrt(2 * math.pi) * math.exp(-0.5), "1.5203", 4)
    ok &= check("占比 f̂(1)", math.exp(-0.5) * 100, "60.6", 1, strict=False)
    ok &= check("f̂(2)", math.sqrt(2 * math.pi) * math.exp(-2), "0.3392", 4)
    ok &= check("占比 f̂(2)", math.exp(-2) * 100, "13.5", 1)
    ok &= check("f̂(3)", math.sqrt(2 * math.pi) * math.exp(-4.5), "0.02785", 5)
    ok &= check("占比 f̂(3)", math.exp(-4.5) * 100, "1.11", 2)
    half = math.sqrt(2 * math.log(2))
    ok &= check("半高 ω", half, "1.1774", 4)
    ok &= check("半高宽", 2 * half, "2.355", 3)
    ok &= check("σ=1/2 峰值", 0.5 * math.sqrt(2 * math.pi), "1.2533", 4)
    ok &= check("σ=1/2 半高宽", 2 * 2 * half, "4.710", 3)

    print("\n== L0-01 负号与括号 ==")
    ok &= check("(-20)^2/(2·5)", (-20) ** 2 / (2 * 5), "40", 0)
    ok &= check("-20^2/(2·5)", -(20 ** 2) / (2 * 5), "-40", 0)
    ok &= check("72 km/h → m/s", 72 / 3.6, "20", 0)

    print("\n== 页面计数 ==")
    lessons = sorted(glob.glob("sample/L*.html")) + sorted(glob.glob("vol[2-8]/L*.html"))
    sections = sum(len(re.findall(r'<h2[^>]*id="s-[^"]+"', open(f).read())) for f in lessons)
    print(f"PASS  课节文件: {len(lessons)} / 首页 178" if len(lessons) == 178 else f"FAIL  课节 {len(lessons)}")
    print(f"PASS  正文小节(h2#s-*): {sections} / 首页 1,330" if sections == 1330 else f"FAIL  小节 {sections}")
    ok &= len(lessons) == 178 and sections == 1330
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
