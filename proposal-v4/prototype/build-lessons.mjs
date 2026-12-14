#!/usr/bin/env node
/* 生成 proposal-v4/prototype/lessons 三份样例副本：
   1) 从 vol2/vol7/vol8 复制真实课页（N1 只改副本，不动真实页）；
   2) 相对路径改写到仓库根；
   3) 接 v4 壳（head 4 行 / body 4 行）、挂 demo 与 quiz、删旧内联 IIFE。
   一次性脚本，可复现：node proposal-v4/prototype/build-lessons.mjs */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const OUT = 'proposal-v4/prototype/lessons';
mkdirSync(OUT, { recursive: true });

const jobs = [
  {
    src: 'vol2/L1-01.html', out: `${OUT}/L1-01.html`, dir: 'vol2',
    demos: ['limit-table', 'limit-epsilon', 'limit-counterexample'],
    quiz: 'vol02/L1-01',
    figDemo: { 'fig-secant': 'limit-table', 'fig-epsn': 'limit-epsilon' },
    insertBefore: { '<h2 id="s-L1-01-05"': '<div data-demo="limit-counterexample"></div>\n' }
  },
  {
    src: 'vol7/L6-13.html', out: `${OUT}/L6-13.html`, dir: 'vol7',
    demos: ['precession', 'light-deflection', 'radar-delay', 'redshift'],
    quiz: 'vol07/L6-13',
    figDemo: { 'fig-mercury': 'precession', 'fig-deflect': 'light-deflection', 'fig-shapiro': 'radar-delay', 'fig-redshift': 'redshift' },
    captionFix: { '0.42\\times10^{-6}': '0.21\\times10^{-6}' }
  },
  {
    src: 'vol8/L7-03.html', out: `${OUT}/L7-03.html`, dir: 'vol8',
    demos: ['kg-dispersion', 'kg-wavepacket', 'kg-energy'],
    quiz: 'vol08/L7-03',
    figDemo: { 'fig-kg': 'kg-dispersion', 'fig-prof': 'kg-wavepacket', 'fig-imp': 'kg-energy' },
    captionFix: { '峰高 \\(0.723\\)': '峰高 \\(0.732\\)' }
  }
];

const v4head = `<!-- v4:css -->
<script src="../../../assets/v4/boot.js"></script>
<link rel="stylesheet" href="../../../assets/v4/tokens.css">
<link rel="stylesheet" href="../../../assets/v4/shell.css">
<link rel="stylesheet" href="../../../assets/v4/lab.css">
`;

for (const job of jobs) {
  let s = readFileSync(job.src, 'utf8');

  /* 1. 资源路径改到仓库根 */
  s = s.replace(/(href|src)="assets\//g, '$1="../../../sample/assets/');
  s = s.replace(/(href|src)="\.\.\/assets\//g, '$1="../../../assets/');
  s = s.replace(/src="\.\.\/data\//g, 'src="../../../data/');
  s = s.replace(/href="\.\.\/index\.html"/g, 'href="../../../index.html"');
  s = s.replace(/href="(L\d-\d+\.html|index\.html)"/g, `href="../../../${job.dir}/$1"`);

  /* 2. 删旧内联演示脚本（同一套图改由 assets/v4/demos 接管，避免双份监听） */
  s = s.replace(/<script>\s*\n\(function\(\)\{[\s\S]*?<\/script>\n/g, '');

  for (const [a, b] of Object.entries(job.captionFix || {})) s = s.split(a).join(b);

  /* 3. demo 挂载 */
  for (const [id, name] of Object.entries(job.figDemo)) {
    const re = new RegExp(`(<figure class="lab" id="${id}")`);
    if (!re.test(s)) { console.error('缺图：', id); process.exitCode = 1; }
    s = s.replace(re, `$1 data-demo="${name}"`);
  }
  for (const [anchor, html] of Object.entries(job.insertBefore || {})) {
    if (!s.includes(anchor)) { console.error('缺锚点：', anchor); process.exitCode = 1; }
    s = s.replace(anchor, html + anchor);
  }

  /* 4. quiz 挂载点（glossary:start 前） */
  s = s.replace('<!-- glossary:start -->', `<div class="ld-quiz" data-quiz="${job.quiz}"></div>\n<!-- glossary:start -->`);

  /* 5. head / body 接入 */
  s = s.replace('</head>', v4head + '</head>');
  s = s.replace('</body>', [
    '<!-- v4:js -->',
    '<script src="../../../assets/v4/lab.js"></script>',
    ...job.demos.map((d) => `<script src="../../../assets/v4/demos/${d}.js"></script>`),
    '<script src="../../../assets/v4/quiz.js"></script>',
    '<script src="../../../assets/v4/lesson.js"></script>',
    '<script src="../../../assets/v4/toc.js"></script>',
    '<script src="../../../assets/v4/formula.js"></script>',
    '<script src="../../../assets/v4/term.js"></script>',
    '</body>'
  ].join('\n'));

  writeFileSync(job.out, s);
  console.log('写出', job.out, s.length, 'bytes');
}
