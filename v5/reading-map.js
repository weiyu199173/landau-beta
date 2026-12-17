(() => {
  'use strict';
  const atlas = globalThis.LandauV5LessonMap;
  if (!atlas) return;
  const routes = [
    {
      title:'换一个观察者，什么不变？',
      question:'从相对运动到几何测量，区分随观察者变化的读数和物理规律。',
      stops:[
        ['L4-01','打破经典速度直接相加的直觉。'],
        ['L4-05','把参考系切换写成可计算的变换。'],
        ['L4-15','比较同一电荷团与固定空间边界。'],
        ['L6-02','把坐标差与实际几何距离分开。']
      ]
    },
    {
      title:'从叠加的波形到传播的场',
      question:'先看到相消和拍，再解释局部扰动为什么可以传播。',
      stops:[
        ['L0-15','区分振幅、频率和相位的作用。'],
        ['L0-29','从某一点的振动走到随位置变化的波形。'],
        ['L3-14','将传播规律写成方程并读出两支行波。'],
        ['L7-01','将不断细分的离散系统过渡到连续场。']
      ]
    },
    {
      title:'一个斜率怎样变成运动方程？',
      question:'把局部变化率、允许运动和连续模型连起来。',
      stops:[
        ['L1-03','从一段变化的平均值提取局部斜率。'],
        ['L2-01','认出哪些变化被约束，哪些可以独立发生。'],
        ['L6-11','用梯度把势的空间变化转成运动方向。'],
        ['L7-01','把局部变化和约束放进连续场的描述。']
      ]
    }
  ];
  const make = (tag, text, cls) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  };
  function current() {
    const key = /^#(L[0-7]-\d{2})(?:\/|$)/.exec(location.hash)?.[1];
    return key && Object.hasOwn(atlas, key) ? key : null;
  }
  function preserveNavigation(event) {
    return event.defaultPrevented || event.button !== 0 || event.metaKey ||
      event.ctrlKey || event.shiftKey || event.altKey;
  }
  function mountWorksheet(key) {
    const paper = document.getElementById('paper');
    if (!paper) return;
    paper.querySelector('.v5-worksheet')?.remove();
    paper.querySelector('.v5-practiceLink')?.remove();
    const record = atlas[key];
    const exercise = record && record[2].slice().reverse().find(([,label]) => /练习|习题|自测|小试/.test(label));
    if (exercise) {
      const shortcut = make('a', '在课堂打开教材练习 ↗', 'v5-practiceLink');
      shortcut.href = record[0] + '#' + exercise[0];
      shortcut.addEventListener('click',event => {
        if (!preserveNavigation(event) && globalThis.LandauReaderNavigate?.(key,exercise[0])) event.preventDefault();
      });
      const after = paper.querySelector('.objective') || paper.querySelector('h2');
      if (after) after.after(shortcut);
      else paper.prepend(shortcut);
    }
    const source = globalThis.LandauV5Worksheets?.[key];
    const valid = new Map((atlas[key]?.[2] || []).map(([anchor, name]) => [anchor, name]));
    if (!source || !Array.isArray(source.checks)) return;
    const checks = source.checks.filter(item =>
      valid.has(item.anchor) && typeof item.prompt === 'string' &&
      typeof item.answer === 'string');
    if (!checks.length) return;
    const group = make('details', null, 'v5-worksheet');
    const heading = make('summary', source.title || '与原文小节对应的独立核查');
    group.append(heading,make('p','先独立写出理由，再展开参考核对。以下任务不代替整课学科验收。'));
    const rows = make('ol');
    for (const check of checks) {
      const row = make('li');
      const sourceLink = make('a', valid.get(check.anchor));
      sourceLink.href = atlas[key][0] + '#' + check.anchor;
      sourceLink.addEventListener('click', event => {
        if (!preserveNavigation(event) && globalThis.LandauReaderNavigate?.(key,check.anchor)) event.preventDefault();
      });
      const reveal = make('details');
      reveal.append(make('summary','展开参考核对'), make('p',check.answer));
      row.append(sourceLink,make('p',check.prompt),reveal);
      rows.append(row);
    }
    group.append(rows);
    const near = paper.querySelector('.objective') || paper.querySelector('h2');
    if (near) near.after(group);
    else paper.append(group);
  }

  const desk = document.getElementById('desk');
  const modes = desk?.querySelector('.readingModes');
  if (modes) {
    const toggle = make('button', '原文小节', 'v5-mapToggle');
    toggle.id = 'v5MapToggle';
    toggle.type = 'button';
    toggle.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-controls', 'v5MapPanel');
    modes.append(toggle);
    const panel = make('section', null, 'v5-mapPanel');
    panel.id = 'v5MapPanel';
    panel.hidden = true;
    panel.setAttribute('aria-label','本课教材小节');
    const label = make('h2', '本课教材小节');
    const caption = make('p', '选择小节，在本课堂打开原文。原文导航不代表该小节已通过互动教学验收。');
    const closeButton = make('button', '关闭', 'v5-mapClose');
    closeButton.type = 'button';
    const head = make('div', null, 'v5-mapHeading');
    head.append(label, closeButton);
    const list = make('ol', null, 'v5-mapList');
    panel.append(head, caption, list);
    desk.append(panel);
    function close(refocus = false) {
      panel.hidden = true;
      toggle.setAttribute('aria-expanded', 'false');
      if (refocus && !toggle.hidden) toggle.focus({preventScroll:true});
    }
    function position() {
      const box = toggle.getBoundingClientRect();
      panel.style.setProperty('--v5-map-top', Math.max(0, Math.ceil(box.bottom) + 6) + 'px');
    }
    function update() {
      close();
      const key = current();
      mountWorksheet(key);
      const paper = document.getElementById('paper');
      if (paper) globalThis.LandauV5SectionChecks?.mount(key,paper,atlas[key],globalThis.LandauReaderNavigate);
      toggle.hidden = !key;
      modes.classList.toggle('v5-mapAvailable', Boolean(key));
      if (!key) { list.replaceChildren(); return; }
      const [path, title, sections] = atlas[key];
      label.textContent = key + ' · 教材小节';
      panel.setAttribute('aria-label',title + ' · 教材小节');
      const items = sections.map(([anchor, name], index) => {
        const li = make('li');
        const link = make('a', name);
        link.href = path + '#' + anchor;
        link.dataset.sectionAnchor = anchor;
        const ord = make('span', String(index + 1).padStart(2,'0'), 'v5-mapNumber');
        ord.setAttribute('aria-hidden','true');
        link.prepend(ord);
        link.addEventListener('click', event => {
          if (preserveNavigation(event)) return;
          const jump = globalThis.LandauReaderNavigate;
          if (typeof jump === 'function' && jump(key, anchor)) {
            event.preventDefault();
            close(true);
          }
        });
        li.append(link);
        return li;
      });
      list.replaceChildren(...items);
    }
    toggle.addEventListener('click', () => {
      if (!panel.hidden) return close(true);
      if (!current()) return;
      position();
      panel.hidden = false;
      toggle.setAttribute('aria-expanded', 'true');
      panel.scrollTop = 0;
      closeButton.focus({preventScroll:true});
    });
    closeButton.addEventListener('click', () => close(true));
    document.addEventListener('pointerdown', event => {
      if (!panel.hidden && !panel.contains(event.target) && !toggle.contains(event.target)) close();
    });
    document.addEventListener('keydown', event => {
      if (panel.hidden || event.key !== 'Escape') return;
      event.preventDefault();
      event.stopImmediatePropagation();
      close(true);
    }, true);
    globalThis.addEventListener('resize', () => { if (!panel.hidden) position(); });
    globalThis.addEventListener('hashchange', update);
    update();
  }

  const books = document.getElementById('books');
  if (!books) return;
  const pathways = make('section', null,'v5-pathways');
  pathways.id = 'v5Pathways';
  const title = make('h3','按问题串起八卷');
  title.id = 'v5PathwaysHeading';
  pathways.setAttribute('aria-labelledby',title.id);
  pathways.append(title, make('p','这三条是可跳过的学习建议，不是先修或解锁要求。'));
  const grid = make('div', null,'v5-pathGrid');
  for (const route of routes) {
    const detail = make('details',null,'v5-path');
    const summary = make('summary',route.title);
    const list = make('ol');
    for (const [key, reason] of route.stops) {
      if (!Object.hasOwn(atlas,key)) continue;
      const item = make('li');
      const link = make('a',atlas[key][1]);
      link.href = '#' + key;
      item.append(link, make('p',reason));
      list.append(item);
    }
    detail.append(summary, make('p',route.question), list);
    grid.append(detail);
  }
  pathways.append(grid);
  const target = books.querySelector('#volumes');
  if (target) target.before(pathways);
  else books.append(pathways);
})();
