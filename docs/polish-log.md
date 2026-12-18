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
| 20261218-07 | 2026-12-18 07:00 | `polish/20261218-07` | chromium × 1280/390 | 16 | 0 | 0 | 0 | 未复测（沿用 05 轮夜 8.78:1） | 5+2 | 未合并（分支已推送，待团队助理普通 merge） | 起点 `9273399`；体验方向 E1–E5 + progress 重试 + CLS；92 条断言 0 失败；CLS 1280 中位 0.0001、最差 0.0013；webkit/firefox 未跑 |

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

- 处理：从页面已有 `.lesson-nav` 取 prev/next，当前课号取 URL，顶栏统一为「上一课 / 当前课 / 下一课」；旧 01–06 硬编码课号移除；当前项 `aria-current="page"`，文本即 URL 课号；源链接缺失时用禁用占位，不伪造 href；390 仍复用原「工具」面板收纳。
- 前后对照：修前 73/178 页只有 01–06 硬编码课号、无当前课；修后 178/178 页 `aria-current="page"` 计数 = 1，当前项文本 = URL 课号，prev/next href 与 `.lesson-nav` 逐条一致（源缺失页为无 href 占位）。390 全部 178 页顶栏 `scrollWidth ≤ clientWidth`，当前课项 32.4×44px（≥24×44），顶栏高 64/56 不变。
- 失败路径：空状态（无 `.lesson-nav` 的工具页不改造）；错误态（源链接缺失 → 禁用占位）；禁用 JS（保留原顶栏与链接，无 aria-current，不报错）；390（工具面板收纳逻辑保留）。

### E3（P1）本课小节与进度条

- 处理：顶栏新增「本课小节」`details` 浮层，条目直接来自 `article.lesson h2[id]`，`href="#"+id`；点条目用 `scrollIntoView` 复用 `scroll-padding-top` 定位；Enter 打开、Esc 关闭并把焦点还给 summary；面板绝对定位，开合不改文档高；`.readbar` 2px，外壳 scroll 时更新宽比。
- 前后对照：1508 个 h2 全部带 id；6 页 × 2 宽抽检条目数 = h2 数、href 全对齐；落点 67.8–70.4px（目标区间 56–88）；开合 `scrollHeight` 差 0；Esc 回焦 12/12；进度条高 2.0px，滚 50% 时宽比 0.498–0.500。
- 失败路径：空状态（无 `h2[id]` 不生成入口，顶栏不变）；错误态（缺 id 的标题不进列表）；禁用 JS（无浮层，原有 URL 锚点仍可用）；390（落点 67.8–68.2，顶栏不横溢）。

### E4（P1）进度入口 + progress 页内联重试

- 处理：`v51/shell.js` 的 `isToolLink`、`assets/landau-pack.js` 的 `LINK_DEF` 加入 `progress.html`；首页 `#me` 增「学习进度」；`progress.html` 在 `notes/data/manifest.js` 或 NoteStore 失败时渲染「重新加载课程目录」按钮（`location.reload()`），失败即聚焦按钮。
- 前后对照：修前 `progress.html` 全站 0 入链、失败态 0 重试；修后指向 `progress.html` 的 href 覆盖 182 页（178 课页 + search/symbols/notes-manage + index#me），181 页顶栏每页计数 = 1、可访问名含「进度」、命中区 ≥24×24；390 抽检 6/6 在工具面板（或本页顶栏）计数 = 1；首页入口 83.6×28；重试按钮 125.7×36，拦截 manifest 时计数 = 1 且自动聚焦，放开后点击恢复 178 行。
- 失败路径：空状态（首页无顶栏，入口在 `#me`）；错误态（manifest 被拦截 → 重试按钮，实测恢复）；禁用 JS（`progress.html` 顶栏静态入口仍可用，其余页无注入）；390（工具面板入口计数 1、顶栏不横溢）。
- 说明：`progress.html` 顶栏静态写入 搜索/符号/笔记/进度 四项，既作为无 JS 兜底，也让顶栏在首帧即定型；`progress` 的 CLS 因此从「顶栏同帧注入」降为近乎 0。

### E5（P2）搜索空态与操作

- 处理：`#meta` 初始 HTML 与加载完成后的空闲态共用同一句「全书 178 节课，共 1280 个小节；输入关键词后开始检索」；无结果句与 `symbols.html` 空态共享「没有找到匹配的」前缀并同时含「换」「清空」；Enter 直接触发检索；首屏聚焦输入框但不提前下载索引。
- 前后对照：修前未聚焦「共 178 节」/加载后「共 1280 个小节」两套口径、初始焦点 BODY、Enter 无动作；修后两态逐字相同、初始焦点 `#q`、索引请求 0 次（输入后才 1 次）、Enter 得到 62 条结果；空态公共前缀 7 字；`aria-live="polite"` 保留。
- 失败路径：空状态（清空后回到同一句）；错误态（索引被拦截仍走既有「重新加载索引」，焦点回 `#q`）；禁用 JS（静态同一句 + noscript）；390（无横溢）。

### 回归与门禁

- 16 组合（8 页 × 1280/390）：console error 0、外链请求 0、文档横溢 0。
- 非课页不回退：`index/search/symbols/progress/notes-manage` 在 1280/390 均无横溢，顶栏/工具面板计数正常；`progress.html` 修复 30px 段落塌陷（`#prog{display:flow-root}`）。
- progress CLS 10 次冷加载：1280 中位 0.0001、最差 0.0013；390 中位 0、最差 0.0039（基线 1280 中位 0.0095/0.0097、最差 0.0678）。
- 复验脚本：`scripts/verify/round-20261218-07.py`（自带 8897 静态服务，92 条断言 0 失败）。
- 未测：webkit（宿主缺库，沿用 02 轮记录）、firefox 本轮未跑；对比度未复测（无颜色改动，沿用 05 轮夜 8.78:1）。
