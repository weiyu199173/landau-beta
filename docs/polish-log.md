# 打磨轮次台账（样式 / 外壳）

站点：`weiyu199173/landau-v3` → https://weiyu199173.github.io/landau-v3/
节奏：每小时一轮。每轮从最新 `main` 开 `polish/<日期>-<时刻>`，全绿后普通 merge 回 `main`（分支保留、不强推）。
范围：首页 + 3 课页 + 3 工具页，1280 / 390 双宽，chromium / firefox / webkit 三引擎（引擎不可用须写明原因）。
只改样式、外壳与无障碍属性；内容改动另记 `docs/content-log.md`。

| 轮次 | 计划时刻 | 分支 | 引擎 × 宽度 | 组合 | console error | 外链 | 文档横溢 | 对比度最低 | 修复项 | 合并 | 备注 |
|---|---|---|---|---|---|---|---:|---:|---|---|---:|---|
| 20261218-02 | 2026-12-18 02:00 | `polish/20261218-02` | chromium+firefox × 1280/390 | 28 | 0 | 0 | 0 | 9.83:1 | 5 | `4f0d1c4`（普通 merge） | webkit 缺系统库，未能启动 |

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
