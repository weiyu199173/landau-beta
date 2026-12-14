# N1 §0.1 接口登记（已追认 · 批量复制以本表为准）

**状态**：父 Agent 已追认。head 4 行、body 脚本里 `lesson.js` 先于 `formula.js` / `term.js`。
**预检事实**：N0 壳没有 `shell.js`、`lab.js`、`quiz.js`、`lab.css`。后三个由 N1 新建；`shell.js` 不补空壳，
套壳职责由 `assets/v4/lesson.js` 承担。

| 项 | 实际值 |
|---|---|
| CSS 入口 | `assets/v4/tokens.css`、`assets/v4/shell.css`、`assets/v4/lab.css` |
| JS 入口 | `assets/v4/lesson.js`（套壳）、`lab.js`（demo 运行时）、`quiz.js`（诊断题）、`toc.js` / `formula.js` / `term.js`（N0 壳） |
| 首帧脚本 | `assets/v4/boot.js`，只写 `data-v4-mode` / `data-v4-nav`，不含 demo/quiz 钩子 |
| 套壳方式 | `lesson.js` 在 body 末尾同步执行：收起 `.topbar` / `footer.foot` / `main.wrap`，`article.lesson` → `.v4-doc`，产出 mast / rail / toc / inspector / statusbar / bottom-bar；`.eq`→`.v4-eq`、`.term`→`button.v4-term`、`figure.lab`→`.v4-lab`（保留 `lab` 给 SVG 内部样式） |
| demo 属性 | `data-demo="<name>"` |
| demo 文件映射 | `assets/v4/demos/<name>.js`（文件名 = 属性值） |
| demo 注册 | `LD_LAB.register(name, factory)`；`factory(ctx)` 返回 `{start,pause,step,reset,destroy,state}` |
| demo 控件 | 运行时注入 `.ld-bar`（播放 / 单步 0.05 s / 重置 + `.ld-status`）；页面自带 `.lab-controls` 原样复用 |
| quiz 属性 | `data-quiz="<volNN>/<Lx-yy>"` |
| quiz 文件映射 | `data/quiz/<volNN>.js`，键 `LD_QUIZ['L0-02']`；`quiz.js` 由自身脚本地址推导仓库根后动态加载 |
| 公式绑定 | N0 自动绑 `.v4-eq[id]`，数据 `window.V4_FORMULAS[eq_id]`（由 `LANDAU_FORMULA_CARDS` 自动转换） |
| 术语绑定 | N0 自动绑 `.v4-term[data-v4-term]`，数据 `window.V4_TERMS`（由本节 `gloss-item` 块自动抽取） |
| 外壳就绪标记 | `html.ld-ready` |
| 挂载点位置 | demo 挂在 figure 上；quiz 挂在 `<!-- glossary:start -->` 之前 |

## 每页 13 行接入配方（`sample/*`、`volN/*` 同构）

head 末尾（`../assets/v4/` 按目录深度调整，`proposal-v4/prototype/lessons/` 用 `../../../assets/v4/`）：

```html
<!-- v4:css -->
<script src="../assets/v4/boot.js"></script>
<link rel="stylesheet" href="../assets/v4/tokens.css">
<link rel="stylesheet" href="../assets/v4/shell.css">
<link rel="stylesheet" href="../assets/v4/lab.css">
```

body 末尾：

```html
<!-- v4:js -->
<script src="../assets/v4/lab.js"></script>
<script src="../assets/v4/demos/<name>.js"></script>   <!-- 仅有 demo 的页；无 demo 删这一行 -->
<script src="../assets/v4/quiz.js"></script>
<script src="../assets/v4/lesson.js"></script>
<script src="../assets/v4/toc.js"></script>
<script src="../assets/v4/formula.js"></script>
<script src="../assets/v4/term.js"></script>
```

正文里加两处标记：

```html
<figure class="lab" id="fig-xxx" data-demo="<name>">
...
<div class="ld-quiz" data-quiz="vol01/L0-0X"></div>
<!-- glossary:start -->
```

## 顺序为什么不能换

`formula.js` / `term.js` 在**脚本加载时**读 `window.V4_FORMULAS` / `window.V4_TERMS`，
这两份数据由 `lesson.js` 从旧页的 `LANDAU_FORMULA_CARDS` 与本页词条块整理出来。顺序反了会全页显示「公式卡待补」。

## 旧交互文件为何还在

`formula-card.js` 只认 `.eq`、`glossary.js` 只认 `.term[data-term]` 与 `.gloss-item[data-term]`；
套壳时这三处类名/属性被换掉（正文文字与结构不动），因此同一页不会出现两套面板，旧脚本保留也不会抢事件。

## 跑得通的验收命令

```bash
node probe/v4/n1.spec.mjs \
  --lessons=sample/L0-01.html,sample/L0-02.html \
  --widths=390,1280 --assert=shell,formula,term,demo,quiz --shots=probe/v4/shots
node probe/v4/n1.spec.mjs \
  --lessons=proposal-v4/prototype/lessons/L1-01.html,proposal-v4/prototype/lessons/L6-13.html,proposal-v4/prototype/lessons/L7-03.html \
  --goldens=probe/v4/goldens.json --assert=demo,golden,quiz
```
