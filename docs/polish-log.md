# 打磨轮次台账（样式 / 外壳）

站点：`weiyu199173/landau-v3` → https://weiyu199173.github.io/landau-v3/
节奏：每小时一轮。每轮从最新 `main` 开 `polish/<日期>-<时刻>`，全绿后普通 merge 回 `main`（分支保留、不强推）。
范围：首页 + 3 课页 + 3 工具页，1280 / 390 双宽，chromium / firefox / webkit 三引擎（引擎不可用须写明原因）。
只改样式、外壳与无障碍属性；内容改动另记 `docs/content-log.md`。

| 轮次 | 计划时刻 | 分支 | 引擎 × 宽度 | 组合 | console error | 外链 | 文档横溢 | 对比度最低 | 修复项 | 合并 | 备注 |
|---|---|---|---|---|---|---|---:|---:|---|---|---:|---|
| 20261218-02 | 2026-12-18 02:00 | `polish/20261218-02` | chromium+firefox × 1280/390 | 28 | 0 | 0 | 0 | 9.83:1 | 5 | `4f0d1c4`（普通 merge） | webkit 缺系统库，未能启动 |
| 20261218-03 | 2026-12-18 03:00 | `polish/20261218-03` | chromium × 1280/390 | 12 | 0 | 0（沿用 02 轮） | 0（沿用 02 轮） | 10.66:1（沿用 02 轮审计） | 6 | `8f8851f`（含台账提交；代码终态 `ef99720`，未合并 main） | 起点 `69cda6f`；未含首页；356 条断言 0 失败；webkit 未跑 |
| 20261218-05 | 2026-12-18 05:00 | `polish/20261218-05` | chromium × 1280/390 | 14 | 0 | 0 | 0 | 8.78:1（夜）/ 4.49:1（日，存量） | 3 | `f5c7611`（普通 merge） | 起点 `7d6c14b`；性能方向；CLS 中位 0.0097、最差 0.0678（P2 残留）；content-visibility 实验撤除；webkit 未跑 |
| 20261218-07 | 2026-12-18 07:00 | `polish/20261218-07` | chromium × 1280/390 | 16 | 0 | 0 | 0 | 未复测（沿用 05 轮夜 8.78:1） | 5+2+文案/视觉 | 未合并（分支已推送，待团队助理普通 merge） | 起点 `9273399`；体验方向 E1–E5 + 文案审校 8 条 + 视觉 1P1/3P2；125 条断言 0 失败（含 chromium/firefox 双引擎 12 条）；CLS 1280 中位 0.0001、最差 0.0013；webkit 未跑 |
| 20261218-10 | 2026-12-18 10:00 | `polish/20261218-10` | chromium+firefox × 1280/390 | 14 页组合 + 20 对比度组合 | 0 | 0 | 0 | 4.83:1（浅色正文 small，已达标） | 4（U1–U4）+ U5 跳过 | 未合并（待团队助理普通 merge；SHA 待定稿） | 起点 `abad873`（09 已合并）；功能方向；153 条断言 0 失败；U5 实测全 ≥4.5:1 故不改；webkit 未跑 |

> **台账补记（非本流程轮次）**：`2026-12-18 02:37` 的 `v5.3-polish`（`45de80c`，合并提交 `69cda6f`）不属于每小时打磨轮，是按独立修复流程直接提交并合并的，未经本流程的分支与审计环节，故不占上表轮次行。其 6 项改动为：课页与工具页打印（公式收纳与可见性、白底黑字、分页避断）、深色自测卡对比度、窄屏品牌可访问名、图注标题层级、WebKit/H.264 视频守卫、符号表 390 五列修复。本轮 `polish/20261218-03` 以 `69cda6f` 为起点。

---

## 20261218-02

**起点**：`main` @ `a944c4c`（2026-12-18 01:32，上一动作是 v5.2 深空循环 merge；此前无 polish 分支、无 `docs/polish-log.md` 与 `docs/content-log.md`，故本轮为第 1 轮，从 main 新开分支）。

**审计范围**

| 类型 | 页面 |
|---|---|
| 首页 | `index.html` |
| 课页 | `sample/L0-01.html`（卷一）、`vol4/L3-08.html`（卷四）、`vol8/L7-07.html`（卷八） |
| 工具页 | `search.html`、`symbols.html`、`progress.html` |

**基线（修复前）**

- 28 组合：console error 0、外链请求 0、文档横向溢出 0、`h1` 均为 1、标题层级跳跃 0、缺 `alt` 0。
- 对比度：DOM 采样最低 9.83:1（首页）、10.66:1（课页）、11.09:1（工具页），不达标 0 条。
- 锚点遮挡：3 课页 × 8 个节锚点 × 2 宽 = 48 次，被 sticky 顶栏遮挡 0。
- 打印：课页出现两类问题（见 F1/F2），首页打印为深底浅字（见 F3）。
- 焦点：除搜索框外全部有可见焦点环；搜索框靠 `.sr-box:focus-within` 外框环，属显式设计，非缺失。
- 触控目标：`summary` 21px、`input[type=range]` 22px，低于 24px 下限。
- 横向滚动容器：390 下 `topnav`、`.lab-stage`、`.katex-display`、`.symbol-table` 为设计内滚动；其中符号表五列仅 4 列可见。

**修复清单（5 项，均为样式/外壳）**

| 编号 | 问题 | 处理 | 文件 |
|---|---|---|---|
| F1 | 课页打印：`跳到正文` 跳过链接被印在页首 | 打印媒体 `display:none` | [v51/shell.css](file:///workspace/landau-v3/v51/shell.css#L670-L674) |
| F2 | 课页打印：`.note/.def/.wrong/.takeaway/.note-card` 深底浅字，关背景打印时整段消失 | 打印媒体统一白底、黑字、灰边框 | [v51/shell.css](file:///workspace/landau-v3/v51/shell.css#L676-L686) |
| F3 | 首页打印：黑底浅字，只出首屏影像，九幕正文不可读 | 打印媒体摊平九幕、隐藏影像/画布/交互台、去灰带，白底黑字 | [v5/nine-home.css](file:///workspace/landau-v3/v5/nine-home.css#L147-L169) |
| F4 | 390 符号表五列宽 420px，`首次出现` 列整列在屏外且无滚动提示 | ≤480 改回 `display:table`、12.5px、列内边距 4px，五列进 332px | [v51/tools.css](file:///workspace/landau-v3/v51/tools.css#L556-L566) |
| F5 | 触控目标不足 24px；390 工具页顶栏末项被「日读」切掉 | `summary`/`range` 命中区 ≥24px；≤480 导航内边距 7→5px | [v51/shell.css](file:///workspace/landau-v3/v51/shell.css#L661-L672)、[v5/nine-home.css](file:///workspace/landau-v3/v5/nine-home.css#L151-L153) |

**验收（修复后）**

- 28 组合：console error 0、外链请求 0、文档横向溢出 0、`h1`=1、标题跳跃 0、缺 `alt` 0。
- 对比度：DOM 采样最低 9.83:1，不达标 0；像素采样（含图片/视频背景）不达标 0。
- 焦点：chromium 12/12（课页、首页、进度）、8/8（搜索）、10/10（符号）；firefox 搜索页最后可聚焦元素为输入框，1/1。
- 打印：7 页全部白底（`rgb(255,255,255)`），课页首屏无跳过链接，首页 3 张 A4 内可读。
- reduced-motion：运行中动画 27 → 0，背景影片不加载。
- 锚点遮挡 48 次全通过；词条/公式卡 Enter 打开、Esc 关闭并把焦点还给原元素（4/4）。
- 复测符号表 390：五列全见，`scrollWidth - clientWidth = 3px`（单个不可断词），可忽略。
- 360 秒内无新增 404；`data/`、`assets/` 未改动。

**阻碍**

- webkit 无法启动：宿主缺 `libevent-2.1.so.7`、`libgstgl-1.0.so.0`、`libgstcodecparsers-1.0.so.0`、`libavif.so.16`、`libmanette-0.2.so.0`、`libwoff2dec.so.1.0.2`，apt 源无候选包。本轮以 chromium + firefox 覆盖，webkit 记 0 组合，不伪造通过。

**产物**

- 审计脚本：`scripts/audit/round-audit.py`（主审计）、`scripts/audit/deep-probe.py`（锚点/对比度/打印/动效）。
- 本轮原始数据：`reports/audit-final/`、`reports/deep-final/`（本地，不入库）。

**合并与线上**

- 合并：`4f0d1c4`（`--no-ff`，分支 `polish/20261218-02` 保留并已推送）。
- 远端提示仓库已改名为 `weiyu199173/landau-beta`；推送经重定向成功，旧地址 `landau-v3` 本地 remote 不变。
- Pages：线上 <https://weiyu199173.github.io/landau-beta/> 返回 200；抽查 `v51/shell.css` 含「12b. 触控目标下限」、`v5/nine-home.css` 含「九幕摊平」，构建已生效。
- 线上实测：390 符号表 `clientWidth=scrollWidth=332`、`display=table`，顶栏 `dx=0`；课页打印 `v51Skip=none`、`.note` 背景 `rgb(255,255,255)` 文字 `rgb(17,17,17)`；console error 0。

---

## 20261218-03

**起点**：`main` @ `69cda6f`（2026-12-18 02:44，v5.3-polish merge 之后）。

**修复**

- 符号上下标：`.sym-glyph` 由 `inline-flex` 改回 `inline-block`，sup −4.7px、sub +8.0px，`Γ^λ_μν` 的 λ 与 μν 相差 12.7px，按钮保持 24×24 命中区。
- 公式提示移出点击区并避开编号：提示挂在 `.eq-wrap` 左下，全站 178 页 530 条提示 0 重叠、点提示 0 开卡。
- 390 顶栏：目录/总目录并入「工具」面板，工具 32px、课节序号 24px；3 课 + progress + symbols + 卷目录页 `scrollWidth ≤ clientWidth`。
- 提示阈值：公式仅实际溢出 ≥32px 才提示，图/公式每节最多 1 条，其余只保留渐隐；提示无箭头、11.5px、muted、绝对定位。
- 渐隐按实际溢出：公式 `min(28px, 溢出量)`、图 `min(36px, 溢出量)`，终点保留 25% 不透明度。
- 文案 5 处：符号页 noscript、图/公式提示统一「左右滑动查看」、符号空态、符号 aria-label、v5.3-polish 台账 6 项口径。

**遗留项**

- 图侧无 `aria-label`；`assets/core.js` 旧句「← 左右拖动看图 →」仍有 9 份副本。
- 搜索空态措辞不统一；首页无浅色变体。
- `vol3/L2-09` 与 `vol6/L5-12` 编号跳序（既有，需内容负责人核定）。
- `vol5/L4-08` 与 vol4 若干页术语高亮插进公式导致裸 TeX（既有，另立项）。

---

## 20261218-05

**起点**：`main` @ `7d6c14b`（2026-12-18 05:11，20261218-03 merge 之后）。

**目标与基线**

- 性能方向：进度页 CLS 基线 1280 中位 0.4330（10 次中 8 次 0.41–0.43）、390 0.48–0.49；搜索首屏加载完整 `search-index.js`（365.4 KB gzip）；长课页首屏以下全部排版。

**落地（3 项）**

- 进度页骨架：3 卷 × 5 行，行高与真实 `.prow` 对齐（51/51、106/106.38），摘要区预留 30/68px；`aria-busy` 渲染后移除，noscript 与缺失/失败文案可用。
- 搜索索引延迟加载：首屏不再请求 `search-index.js`（0 次；首屏 155.5 KB vs 1169.6 KB），聚焦 46ms 触发；失败态「重新加载索引」可重试、焦点回 `#q`，补 `aria-live` 与 noscript。
- 文案与可访问性：progress noscript 改为「公式会显示成 LaTeX 源码」；搜索失败去掉错误的 file:// 归因、统一「加载」与六点省略号；重试按钮 390 高 44px。

**撤回的实验**

- `content-visibility:auto` 正文分块延迟渲染：实现后实测文档总高误差最大 −34.8%（L7-07@390 13232 vs 20283）、End 键首次差 4134px、锚点跳转回弹 −173px、平滑滚动 34 帧中 8 帧近空白；视觉、体验、物理三路均判阻断，整段删除，`v51/shell.css` 与 `v51/shell.js` 回到 main。

**复验**

- 质量：14 组合（7 页 × 1280/390）console error 0、外链 0、文档横溢 0、对比度夜 8.78:1 / 日 4.49:1（与 main 一致）、24 次 Tab ×14 无隐藏焦点；progress CLS 1280 中位 0.0097（最差 0.0678，3/10 >0.02，位移源为顶栏同帧插入）、390 全 0；锚点 56/56 落点正确，End 一次到底 6/6，平滑滚动 40 帧 ×6 视口空白帧 0；打印 PDF 无空白/裁切。
- 视觉：4/4 放行（骨架首行 0/0.25px、浅色 390 修正、按钮顺序与焦点、无 content-visibility 残留）。
- 体验：5 条口径全 PASS（FCP 496/396ms、搜索首条 366/383ms、深链 70/68px、回读漂移 −64/−49px）。
- 文案：放行（2 条准确性 + 术语修正已复核）。
- 物理：内容零改动 PASS（5 页 5172 个文本节点 81865 字符逐字一致，178 页字节零改动）；公式渲染 PASS（45/45 KaTeX 与 main 同构同尺寸，打印 PDF 文本 md5 逐字相同）。

**合并与线上**

- 合并：`f5c7611`（`--no-ff`，分支 `polish/20261218-05` 保留并已推送，未强推）。
- Pages：线上首页、`progress.html`、`search.html`、`v51/shell.css` 均 200；`progress.html` 含骨架节点，`search.html` 含「重新加载索引」，`v51/shell.css` 已无 `content-visibility`。

**遗留**

- P2：progress CLS 1280 最差 0.0678（3/10），位移源为顶栏脚本同帧插入，非骨架本身；中位 0.0097。下一轮若要压到 ≤0.02，需处理 shell 首帧顶栏注入。
- P1（既有，非本轮引入）：`progress.html` 全站 0 入链；进度失败态无内联重试。
- P2（既有）：搜索 Enter 无动作；「178 节 / 1280 小节」口径不一；搜索初始焦点为 BODY（Tab 8 次）。
- 内容侧既有：50 页 / 126 处行内公式内嵌 `<span class="term">` 导致裸 TeX；`vol6/L5-12` 编号 6.2.15→6.2.18→6.2.16→6.2.17 乱序。
- WebKit 缺系统库未验证；Firefox 未跑最终 SHA（课页字节与 main 相同）。

---

## 20261218-07

**起点**：`main` @ `9273399`；分支 `polish/20261218-07`（保留，未合并、未强推）。

**范围**：只动样式/外壳/无障碍/交互细节与 `search.html`、`progress.html` 文案；不新增页面，不改课节正文，不动 `data/`、`glossary/`、`formulas/`、`notes/`，不引入外链/CDN。

### E1（P0）词条卡挤压正文与丢位置

- 根因：`html.gloss-open{overflow-anchor:none}` 关闭滚动锚定，`main.wrap` 同时加 `padding-left:var(--gloss-w)+28px`（≤899 仍加 28px），开卡触发整页重排。
- 处理：删除正文让位与 `overflow-anchor:none`，面板改为与公式卡一致的覆盖式浮层；390 开卡后只滚动页面，把被点词抬到弹层上方（不改变正文宽高），关闭时按开卡前 `scrollY` 立即回位。
- 前后对照（本机 chromium，L0-01，第 9 个词条）：

| 断言 | 修前 | 修后 |
|---|---|---|
| 1280 `article.lesson` 宽 | 1180 → 772（−408） | 1180 → 1180（0） |
| 1280 `article.scrollHeight` | 9210 → 9835（+625） | 9210 → 9210（0） |
| 1280 被点词视口 y | 420.8 → 498.3（+77.5） | 420.8 → 420.8（0）；Esc 后 420.8 |
| 390 `main.wrap` padding-left | 0 → 28px | 0 → 0 |
| 390 `article` 宽 / scrollHeight | 366 → 338 / +615 | 366 → 366 / 11398 → 11398 |
| 390 弹层顶 − 被点词底 | 324 − 705 = −381（整词被盖） | +10.2px（首词 9.8、末词 9.6） |

- 失败路径：空状态（无 `.glossary-block` 直接返回，不注入面板）；错误态（词条缺字段显示占位，不重排）；禁用 JS（面板不存在，静态词条块可展开）；390（上述间距与回位）。

### E2（P1）顶栏当前课

- 处理：从页面已有 `.lesson-nav` 取 prev/next，当前课号取 URL，顶栏统一为「上一课 / 当前课 / 下一课」；旧 01–06 硬编码课号移除；当前项 `aria-current="page"`，文本即 URL 课号；prev/next/当前课 `aria-label` 补课号与课名；源链接缺失时用中性占位「这一页没有上一课/下一课链接」并带同名 `aria-label`，不伪造 href；390 仍复用原「工具」面板收纳；顶栏断点 760→860。
- 前后对照：修前 73/178 页只有 01–06 硬编码课号、无当前课；修后 178/178 页 `aria-current="page"` 计数 = 1，当前项文本 = URL 课号，prev/next href 与 `.lesson-nav` 逐条一致。占位 25 个「上一课」、21 个「下一课」，全部为中性文案 + `aria-label`，且只落在本章边界（8 个卷首/6 个卷末之外分别 17/15 处）。390 全部 178 页顶栏 `scrollWidth ≤ clientWidth`，当前课项 32.4×44px（≥24×44），顶栏高 64/56 不变；761/768/815 顶栏无裁切，「笔记」「进度」在工具面板内。
- 失败路径：空状态（无 `.lesson-nav` 的工具页不改造）；错误态（源链接缺失 → 中性占位）；禁用 JS（保留原顶栏与链接，无 aria-current，不报错）；390（工具面板收纳逻辑保留）。

### E3（P1）本课小节与进度条

- 处理：顶栏新增「本课小节」`details` 浮层，条目只取 `article.lesson h2[id]` 并排除 `.glossary-block`（词条区），`href="#"+id`；KaTeX 标题先克隆并删除 `.katex-mathml` 再取 `textContent`，避免 MathML 残片；点条目用 `scrollIntoView` 复用 `scroll-padding-top` 定位；Enter 打开、Esc 关闭并把焦点还给 summary，点面板外也关闭；面板绝对定位（≤860 改 `fixed`、`left/right:12px`、锚 `--topbar-h`），开合不改文档高；`foundation.html` 不挂入口；`.readbar` 2px，外壳 scroll 时更新宽比。
- 前后对照：总 h2 1508 个全部带 id，排除 178 个词条区 h2 后为 1330 个小节；6 页 × 2 宽抽检条目数 = 非词条 h2 数、href 全对齐（L0-01 由 10 改为 9）；28 页 / 37 处 KaTeX 标题的 3 份重复文本降为 1 份（如 `1/r1/r1/r`→`1/r`）；落点 67.8–70.4px（目标区间 56–88）；开合 `scrollHeight` 差 0；Esc 回焦 12/12；进度条高 2.0px，滚 50% 时宽比 0.498–0.500；390 面板 left/right 12/378、top 62、readbar 底 56，链接溢出 0，深浅色背景不同。
- 失败路径：空状态（无 `h2[id]` 不生成入口，顶栏不变）；错误态（缺 id 的标题不进列表）；禁用 JS（无浮层，原有 URL 锚点仍可用）；390（落点 67.8–68.2，顶栏不横溢）。

### E4（P1）进度入口 + progress 页内联重试

- 处理：`v51/shell.js` 的 `isToolLink`、`assets/landau-pack.js` 的 `LINK_DEF` 加入 `progress.html`，三处入口统一 `aria-label="学习进度"`；首页 `#me` 增「学习进度」并把两个链接包进 `.meLinks` flex 组；`progress.html` 在 `notes/data/manifest.js` 或 NoteStore 失败时渲染「重新加载本页」按钮（`location.reload()`），失败段 `role="alert"`，失败即聚焦按钮；成功渲染后写「已读取 178 节的学习状态，下面按卷列出。」到 `role="status"` 回执行，并用等高占位避免 CLS。
- 前后对照：修前 `progress.html` 全站 0 入链、失败态 0 重试、按钮「重新加载课程目录」与实际动作不符；修后指向 `progress.html` 的 href 覆盖 182 页（178 课页 + search/symbols/notes-manage + index#me），181 页顶栏每页计数 = 1、`aria-label` 全为「学习进度」、命中区 ≥24×24；390 抽检 6/6 在工具面板（或本页顶栏）计数 = 1；首页入口 83.6×28，两个链接相邻（x=986 / 1119.6，未再分居两端）；失败按钮 101.8×36、文案「重新加载本页」、`role=alert` 文本以「课程目录没加载出来」开头，放开后恢复 178 行并出现 `role=status` 回执。
- 失败路径：空状态（首页无顶栏，入口在 `#me`）；错误态（manifest 被拦截 → 重试按钮，实测恢复）；禁用 JS（`progress.html` 顶栏静态入口仍可用，其余页无注入）；390（工具面板入口计数 1、顶栏不横溢）。
- 说明：`progress.html` 顶栏静态写入 搜索/符号/笔记/进度 四项，既作为无 JS 兜底，也让顶栏在首帧即定型；`progress` 的 CLS 因此从「顶栏同帧注入」降为近乎 0。

### E5（P2）搜索空态与操作

- 处理：`#meta` 初始 HTML 与加载完成后的空闲态共用同一句「全书 178 节课，索引收录 1280 个小节；输入关键词后开始检索」（数值不动，只把 1280 的归属改成索引收录）；无结果句改为「没有找到匹配的小节。换个词试试，或清空搜索框重新开始。」，与 `symbols.html` 空态共享「没有找到匹配的」前缀并同时含「换」「清空」；Enter 直接触发检索；首屏聚焦输入框但不提前下载索引。
- 前后对照：修前未聚焦「共 178 节」/加载后「共 1280 个小节」两套口径、初始焦点 BODY、Enter 无动作；修后两态逐字相同、初始焦点 `#q`、索引请求 0 次（输入后才 1 次）、Enter 得到 62 条结果；空态公共前缀 7 字；`aria-live="polite"` 保留。
- 失败路径：空状态（清空后回到同一句）；错误态（索引被拦截仍走既有「重新加载索引」，焦点回 `#q`）；禁用 JS（静态同一句 + noscript）；390（无横溢）。

### 回归与门禁

- 16 组合（8 页 × 1280/390）：console error 0、外链请求 0、文档横溢 0。
- 非课页不回退：`index/search/symbols/progress/notes-manage` 在 1280/390 均无横溢，顶栏/工具面板计数正常；`progress.html` 修复 30px 段落塌陷（`#prog{display:flow-root}`）；`foundation.html` 不挂「本课小节」。
- 断点与浮层：761/768/815 顶栏 `scrollWidth = clientWidth`，「笔记/进度」在工具面板内；390 小节浮层 `left/right=12/378`、`top=62`、readbar 底 56、链接横向溢出 0，夜/浅色背景不同。
- progress CLS 10 次冷加载：1280 中位 0.0001、最差 0.0013；390 中位 0、最差 0.0037（基线 1280 中位 0.0095/0.0097、最差 0.0678）。
- 复验脚本：`scripts/verify/round-20261218-07.py`（自带 8897 静态服务，125 条断言 0 失败）。
### 04752ea 之后的文案 / 视觉复验

- 占位可访问名：`span.ld-lesson-off` 不再依赖 `aria-label`，改为行内 `.v51-sr-only`「（这一页没有上一课链接/下一课链接）」；Chromium 与 Firefox 的 aria snapshot 均读「上一课 （这一页没有上一课链接）」。占位仍为 25 上一 / 21 下一，其中 17 / 15 个落在非卷首卷末的章边界（共 32）。
- 占位对比度：去掉 `opacity:.55`，夜 `#c3d2e2` 实测 **12.53:1**，浅 `#3b4b5d` 实测 **8.50:1**（均 ≥4.5:1）。
- 浅色进度条：填充 `#8a6a30` 对 `#fffdf7` **4.93:1**（≥3:1），轨道 `#e6dcc4`，填充/轨道均 **2px**，无 1px 台阶。
- 390 符号空态：`.sym-empty` 允许换行，`scrollWidth` **330 = clientWidth 330**，文档 **390 = 390**，右侧 360.5 未出屏。
- 390 公式卡：与词条卡同策略，sheet 顶 − 被点公式底 **11.72px**（≥10px），Esc 可关；E1 词条断言未变。
- 小节 summary：可见串即名称「本课小节：9 个」（1280/390 相同），无 `aria-label`；Chromium/Firefox 均读到同一串。
- 搜索：结果态「找到 62 个小节」「找到 1272 个小节，显示前 80 个」；0 命中 `#meta` 留空，空态句由 `#out[aria-live=polite]` 播报。
- 脚本加严：E2 以 `data/curriculum.json` 的 8 卷 / 32 章 / 178 课推导 prev/next 与章边界；E3 落点下限 66（实测 67.8–70.4）；E1 容差 0.5px 并验 Esc 回焦；390 CLS 由恒真改为中位 ≤0.0095 / 最差 ≤0.0678（实测 0 / 0.0037）。
- 分支关系：`main` 已由另一轮合到 `be18266`（合的是 `2161ce6`）；本分支保持 `2161ce6 → 04752ea → 本提交`，未 rebase、未强推。

- 未测：webkit（宿主缺库，沿用 02 轮记录）；对比度已复测上述两处，其余颜色未变。
**合并与线上**（补记）：`56aa16b` 以 `--no-ff` 合并到 `main` `b705051`（父 `86d040e` / `56aa16b`），分支 `polish/20261218-07` 保留，未 rebase、未强推。此前 `2161ce6`、`04752ea` 已由其他轮先后合为 `be18266`、`86d040e`，本轮以 `b705051` 收口。Pages 抽查：`/`、`/index.html`、`/sample/L0-01.html`、`/search.html`、`/progress.html`、`/symbols.html`、`/vol4/L3-08.html` 全部 200；线上 `v51/shell.css` 含 `#8a6a30`、`search.html` 含「索引收录 1280 个小节」、`v51/shell.js` 含「本课小节」。

---

## 20261218-10

**起点**：`main` @ `abad873`（20261218-09 视觉轮已合并）。按等待协议每 60 秒查一次远端，第 34 分钟确认 `origin/polish/20261218-09` 已是 `origin/main` 的祖先，随后 `git checkout -b polish/20261218-10 origin/main`；未读取、未改写 09 分支。

**范围**：功能方向 U1–U4 与条件项 U5。课节正文、数值、结论、`glossary/`、`formulas/`、`data/`、`notes/` 零改动（本轮不写 `docs/content-log.md`）。

### U1（P0）符号页假空态

- 处理：`assets/symbols.js` 把数据源改为可替换（`ready()`/`setData()`），数据缺席时不再渲染空表，卷首页也跳过 `.symbols-block`；`symbols.html` 内联脚本区分「错误态」与「真实 0 命中」：错误态渲染独立 `.sym-error[role=alert]`（标题「符号表没加载出来」+ 说明 + 「重新加载符号表」按钮，≥44px、插入后自动聚焦），重试用带缓存戳的 `<script>` 补一次数据脚本，成功原地重渲染、失败保留错误态并可再试；`.sym-count` 在错误态不再报「共 0 条」。样式写在页内 `<style>`，不新增外链。
- 前后对照（chromium，拦截 `assets/symbols-data.js`）：

| 断言 | 修前 | 修后 |
|---|---|---|
| `#sym-count` | 「共 0 条，按卷分组」 | 空串（不报数） |
| 空态 | `.sym-empty`「没有找到匹配的符号…」 | 无 `.sym-empty` |
| 错误块 | 无 | `.sym-error`，`role=alert` |
| 重试按钮 | 无 | 1280 44×136 / 390 44×296，自动聚焦 |
| 重试仍失败 | — | 错误态保留、可再点，文案「符号表没加载出来」 |
| 真实 0 命中 | 「匹配 0 条」+ 空态 | 不变 |
| 390 文档宽 | 390 = 390 | 390 = 390 |

- 失败路径：空状态（真实 0 命中仍走 `.sym-empty`，计数「匹配 0 条」）；错误态（拦截后 `.sym-error` + 重试，重试仍被拦不崩）；禁用 JS（`.sym-noscript` 可见，`#sym-all` 0 子元素、计数为空，不出现假空态/假错误）；390（错误块不横溢，重试按钮铺满 296px）。

### U2（P1）390 词条 / 公式面板按模态处理

- 处理：`assets/glossary.js` 与 `assets/formula-card.js` 在 ≤899px 打开面板时置 `aria-modal="true"`，把 `body` 下除面板/遮罩外的子节点（顶栏、`main`、页脚、`.v51Skip`、`noscript`）设为 `inert`（原本已 inert 的记 `data-gloss-inert`/`data-fc-inert` 以便恢复），并在 keydown 里做 Tab/Shift+Tab 循环；四路关闭（Esc、×、遮罩、下滑 >80px）统一回焦原 `.term`/`.eq`，关闭顺序为「解除 inert → 恢复滚动 → 回焦」；桌面侧栏仍是 `aria-modal="false"`、无 inert、点外部关闭。
- 前后对照（390，L0-01）：

| 断言 | 修前 | 修后 |
|---|---|---|
| 词条面板 `aria-modal` | `false` | `true` |
| 背景 `main[inert]` | 无 | 有（含 `.v51Skip`） |
| 16 次 Tab 逃逸（词条） | 8 次（BODY、A×4、SUMMARY×2、BUTTON） | 0 |
| 16 次 Tab 逃逸（公式） | 15 次 | 0 |
| 遮罩关闭焦点 | `BODY` | `SPAN.term` |
| 下滑 >80px 关闭焦点 | `BODY` | `SPAN.term` |
| Esc / × 关闭焦点 | `.term` | `.term`（不变） |
| 公式四路关闭焦点 | `.eq` | `.eq`（不变，补上 inert 与 Tab 循环） |
| 1280 `aria-modal` / inert | `false` / 无 | `false` / 无（不变） |

- 失败路径：空状态（页面无 `.glossary-block` 时不注入面板）；错误态（词条条目缺失 → 面板显示「来源待考」占位、不抛错）；禁用 JS（`.gloss-panel` 不存在，16 个静态 `<details>` 词条块仍在）；390（上述模态与四路回焦）。

### U3（P1）进度状态按钮

- 处理：`progress.html` 的 `.pstat` 改为随态可访问名「L0-01 阅读状态：未读。按下标为在读」，三态各一份；点击后同帧更新名称、`#prog-summary` 计数与 `#prog-status`（`role=status`）文字「L0-01 已标为在读」；`#prog-summary` 补 `aria-live="polite"`；页内 `<style>` 在 ≤560px 把按钮抬到 44px。三态是循环而非开关，二元 `aria-pressed` 无法表达，故未加 `aria-pressed`，改用「当前态 + 下一步」名称 + 状态回执。
- 前后对照（1280 / 390 同值）：

| 断言 | 修前 | 修后 |
|---|---|---|
| `.pstat` 数量 | 178 | 178 |
| 可访问名唯一值 | 1（全是「切换 L0-01 的阅读状态」） | 3（未读/在读/已掌握各一） |
| 切换后 `#prog-status` | 停在「已读取 178 节…」 | 「L0-01 已标为未读」等 |
| `#prog-summary` | 无 `aria-live` | `aria-live="polite"`，计数同步变 |
| 390 按钮高 | 32px | 44px |
| 禁用 JS | noscript 可见、假加载已隐藏 | 不变 |

- 失败路径：空状态（无本地记录时 178 行全「未读」、首课名含「未读」）；错误态（拦截 `notes/data/vol1.js` → `role=alert` + 「重新加载本页」并聚焦）；禁用 JS（noscript 可见、`.prog-loading`/`.prog-skel` 均 `display:none`）；390（44px、无横溢）。

### U4（P1）可横滚图容器

- 处理：`v51/shell.js` 的 `markScroll` 在溢出时给 `.lab-stage` 补 `role="group"` 与名称「图 1-01：减去 b，就是朝反方向走 b 格。图较宽，可横向滚动查看」（图号 + 图注，图注先去 MathML 残片；缺图注时保底「插图」）；父级已是 tab stop（如公式卡 `.eq`）时不再给内层 `.katex-display` 挂 `tabindex`，并回撤首轮误挂的；无溢出时同时撤 `tabindex`/`role`/名称；横滚提示去掉 `aria-hidden`，对读屏可读。
- 前后对照（L0-01 390 / 1280）：

| 断言 | 修前 | 修后 |
|---|---|---|
| 390 溢出图 `role` | 3/3 为 null | 3/3 `group` |
| 390 溢出图名称 | 3/3 为空 | 含「横向滚动」，如「图 1-01：…」 |
| 390 嵌套 `tabindex="0"` | 2（eq-1-1-1-03/04） | 0 |
| 横滚提示 `aria-hidden` | true（4 处） | 无（4 处可读） |
| 1280 图/公式可聚焦 | 0 | 0 |
| L7-07 1280 可聚焦 | 0 | 0 |
| 390 文档宽 | 390 = 390 | 390 = 390 |

- 失败路径：空状态（无 `.lab-stage` 的页面不注入任何 tabindex）；错误态（删掉图注与图号后名称仍有保底「插图。图较宽，可横向滚动查看」）；禁用 JS（不注入 `tabindex`/`role`，保留原生滚动，390 不横溢）；390（role/名称齐全、单一 tab stop）。

### U5（条件项）浅色小字对比度

- 结论：09 合并后无需改动，实测全部 ≥4.5:1（截图取背景像素 + 计算前景色）。

| 选择器 | 1280 夜 / 浅 | 390 夜 / 浅 |
|---|---|---|
| `article small` | 8.59 / 4.87 | 8.64 / 4.83 |
| `main small` | 8.59 / 4.87 | 8.64 / 4.83 |
| `main th`（符号页） | 7.63 / 5.07 | 7.63 / 5.07 |
| 搜索 `#meta` | 8.46 / 4.90 | 8.46 / 4.87 |
| `.topnav a` | 11.96 / 4.94 | 11.96 / 4.94 |

### 回归与门禁

- 7 页 × 1280/390 = 14 组合：console error 0、外链请求 0、文档横溢 0。
- Firefox 151 抽检 6 条（符号错误态、390 模态与 inert、Esc 回焦、图容器 role/单一 tab stop、状态回执与 44px）全过。
- 复验脚本：`scripts/verify/round-20261218-10.py`（自带 8896 静态服务，153 条断言 0 失败；含每项四条失败路径）。
- 边界：未改课节正文/数值/结论与 `glossary/`、`formulas/`、`data/`、`notes/`；未新增页面、未引外链、未动 KaTeX 引入顺序；未 merge 到 `main`、未强推。
- 未测：webkit（宿主缺系统库，沿用 02 轮记录）。

**合并**：待定稿（本轮只普通提交并 push 到 `polish/20261218-10`）。

