# N1 §0.1 接口登记（按沙箱实测填写）

预检结果：`assets/v4/` 复制自 N0 壳（`boot.js` `toc.js` `formula.js` `term.js` `tokens.css` `shell.css`）。
§0 清单里的 `shell.js`、`lab.js`、`quiz.js`、`lab.css` 在 N0 壳中**不存在**，其中后三个由 N1 新建；
`shell.js` 不补空壳，改由 `lesson.js` 承担「把第二版课页原地套进 v4 骨架」的职责。

| 项 | 实际值 |
|---|---|
| CSS 入口 | `assets/v4/tokens.css`、`assets/v4/shell.css`、`assets/v4/lab.css`（3 个） |
| JS 入口 | `assets/v4/lesson.js`（套壳）、`lab.js`（demo 运行时）、`quiz.js`（诊断题）、`toc.js` / `formula.js` / `term.js`（N0 壳） |
| 首帧脚本 | `assets/v4/boot.js`，只写 `data-v4-mode` / `data-v4-nav`，不含 demo/quiz 钩子 |
| 套壳方式 | `lesson.js` 在 body 末尾同步执行：收起旧顶栏/页脚、`article.lesson` → `.v4-doc`，产出 mast / rail / toc / inspector / statusbar / bottom-bar |
| demo 属性 | `data-demo="<name>"` |
| demo 文件映射 | `assets/v4/demos/<name>.js`（文件名 = 属性值） |
| demo 注册 | `LD_LAB.register(name, factory)`，`factory(ctx)` 返回 `{start,pause,step,reset,destroy,state}` |
| demo 控件 | 运行时统一注入 `.ld-bar`（播放 / 单步 0.05 s / 重置 + `.ld-status`）；页面自带的 `.lab-controls` 原样复用 |
| quiz 属性 | `data-quiz="<volNN>/<Lx-yy>"`，如 `vol01/L0-02` |
| quiz 文件映射 | `data/quiz/<volNN>.js`，键 `LD_QUIZ['L0-02']`，由 `quiz.js` 按自身脚本地址推导仓库根后动态加载 |
| 公式绑定 | N0 自动绑定 `.v4-eq[id]`（**不是** `.eq`），数据 `window.V4_FORMULAS[eq_id]` |
| 术语绑定 | N0 自动绑定 `.v4-term[data-v4-term]`（**不是** `.term[data-term]`），数据 `window.V4_TERMS` |
| 外壳就绪标记 | `html.ld-ready`（`lesson.js` 收尾写入） |
| 挂载点位置 | 全部在 `<!-- glossary:start -->` 之前 |

## 与清单原文的三处偏离（页面按本表统一）

1. **head 是 4 行不是 2 行**：`boot.js` + `tokens.css` + `shell.css` + `lab.css`。
   `lab.css` 承载 demo/quiz 组件（§2.1 本来就要新建它），必须与壳样式同批进 head，否则首帧跳版。
2. **body 末尾是一组脚本而不是单个 `boot.js`**：`lab.js` → 各 `demos/*.js` → `quiz.js` → `lesson.js` → `toc.js` → `formula.js` → `term.js`。
   `lesson.js` 必须先于 `toc/formula/term` 执行：N0 的 `formula.js` / `term.js` 在**脚本加载时**读取
   `window.V4_FORMULAS` / `window.V4_TERMS`，而这两份数据正是 `lesson.js` 从旧页面的
   `LANDAU_FORMULA_CARDS` 与本节词条块里整理出来的；顺序反了会全部显示「公式卡待补」。
3. **旧交互文件保留但不抢事件**：`formula-card.js` 只认 `.eq`、`glossary.js` 只认 `.term[data-term]` 与
   `.gloss-item[data-term]`，套壳时这三处类名/属性被换掉（正文文字与结构不动），因此同一页不会出现两套面板。
