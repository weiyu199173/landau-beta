#!/usr/bin/env node
/* N1 浏览器巡检 · 零依赖（Node 18+ / Chrome DevTools Protocol）
   用法：
     node probe/v4/n1.spec.mjs --lessons=sample/L0-01.html,sample/L0-02.html \
       --widths=390,1280 --assert=shell,formula,term,demo,quiz [--goldens=probe/v4/goldens.json] [--shots=probe/v4/shots]
   说明：走 file:// 打开仓库内页面；只连本机 Chrome，不访问外网；退出码 0 全过、1 有失败。 */
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, basename } from 'node:path';

const args = {};
process.argv.slice(2).forEach((a) => {
  const m = /^--([^=]+)=(.*)$/.exec(a);
  if (m) args[m[1]] = m[2];
});
const lessons = (args.lessons || 'sample/L0-01.html').split(',').filter(Boolean);
const widths = (args.widths || '390,1280').split(',').map(Number);
const asserts = (args.assert || 'shell,formula,term,demo,quiz').split(',').filter(Boolean);
const shots = args.shots || '';
const CHROME = process.env.CHROME_PATH || '/opt/google/chrome/chrome';
const PORT = Number(args.port || 9333);
const USER_DIR = mkdtempSync(join(tmpdir(), 'n1-'));

if (shots) mkdirSync(shots, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.handlers = new Map();
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { ok, fail } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        msg.error ? fail(new Error(msg.error.message)) : ok(msg.result);
      } else if (msg.method && this.handlers.has(msg.method)) {
        this.handlers.get(msg.method).forEach((fn) => fn(msg.params));
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((ok, fail) => {
      this.pending.set(id, { ok, fail });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  on(method, fn) {
    if (!this.handlers.has(method)) this.handlers.set(method, []);
    this.handlers.get(method).push(fn);
  }
}

async function waitJson(url, tries = 80) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url);
      if (r.ok) return r.json();
    } catch (e) {}
    await sleep(150);
  }
  throw new Error('Chrome 未就绪：' + url);
}

async function openTarget(url) {
  const created = await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(url)}`, { method: 'PUT' })
    .then((r) => r.json());
  const ws = new WebSocket(created.webSocketDebuggerUrl);
  await new Promise((ok, fail) => { ws.addEventListener('open', ok); ws.addEventListener('error', fail); });
  return { cdp: new CDP(ws), id: created.id, ws };
}

async function closeTarget(t) {
  try { await fetch(`http://127.0.0.1:${PORT}/json/close/${t.id}`); } catch (e) {}
  try { t.ws.close(); } catch (e) {}
}

/* ---------- 单页巡检 ---------- */
async function runLesson(cdp, fileUrl, width) {
  const errors = [];
  cdp.on('Runtime.exceptionThrown', (p) => errors.push(p.exceptionDetails.text || 'exception'));
  cdp.on('Log.entryAdded', (p) => { if (p.entry.level === 'error') errors.push(p.entry.text); });

  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Log.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width, height: width <= 480 ? 844 : 900, deviceScaleFactor: 1, mobile: width <= 480
  });
  await cdp.send('Page.navigate', { url: fileUrl });
  await sleep(300);
  for (let i = 0; i < 60; i++) {
    const r = await cdp.send('Runtime.evaluate', { expression: 'document.readyState', returnByValue: true });
    if (r.result.value === 'complete') break;
    await sleep(120);
  }
  await sleep(700);

  const ev = async (expression, awaitPromise = false) => {
    const r = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise, userGesture: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + ' :: ' + expression);
    return r.result.value;
  };

  /* 诊断题要验「刷新后进度在」，所以先清掉本机进度再重载一次 */
  if (asserts.includes('quiz')) {
    await ev(`(function(){try{Object.keys(localStorage).forEach(function(k){if(k.indexOf('v4.quiz.')===0)localStorage.removeItem(k)})}catch(e){}return 1})()`);
    await cdp.send('Page.reload');
    await sleep(1400);
  }

  const out = { url: fileUrl, width, checks: [], errors };
  const add = (name, pass, detail) => out.checks.push({ name, pass: !!pass, detail });

  /* 结构 / 壳 */
  if (asserts.includes('shell')) {
    const s = await ev(`(function(){
      var r = document.documentElement;
      return {
        ready: r.classList.contains('ld-ready'),
        mode: r.getAttribute('data-v4-mode'),
        bench: !!document.querySelector('.v4-workbench'),
        toc: document.querySelectorAll('#v4Toc .v4-toc-list a').length,
        insp: !!document.querySelector('.v4-inspector'),
        status: !!document.querySelector('.v4-statusbar'),
        body: document.body.classList.contains('v4-body'),
        legacyBar: getComputedStyle(document.querySelector('.topbar') || document.createElement('i')).display
      };
    })()`);
    add('N1-01 壳就绪', s.ready && s.bench && s.toc > 0 && s.insp && s.body, JSON.stringify(s));
    const nav = await ev(`(function(){
      var b = document.querySelector('[data-v4-nav-toggle]');
      if(!b) return {missing:true};
      b.click();
      var a = document.documentElement.getAttribute('data-v4-nav');
      b.click();
      var c = document.documentElement.getAttribute('data-v4-nav');
      return {collapsed:a, expanded:c};
    })()`);
    add('N1-01 左栏收起', nav.collapsed === 'collapsed' && nav.expanded === 'expanded', JSON.stringify(nav));
    const sw = await ev(`({scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth})`);
    add('N1-10 无横向滚动', sw.scrollWidth <= sw.innerWidth + 1, JSON.stringify(sw));
  }

  /* 公式 */
  if (asserts.includes('formula')) {
    const f = await ev(`(function(){
      var eq = document.querySelector('.v4-eq[id]');
      if(!eq) return {none:true};
      var card = (window.V4_FORMULAS||{})[eq.id];
      eq.click();
      var panel = document.getElementById('v4Panel');
      var opened = !!(panel && panel.classList.contains('on'));
      var expanded = eq.getAttribute('aria-expanded');
      var title = panel ? panel.querySelector('.v4-panel-title').textContent : '';
      var secs = panel ? panel.querySelectorAll('.v4-f-sec').length : 0;
      document.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape', bubbles:true}));
      var closed = !(panel && panel.classList.contains('on'));
      var focusBack = document.activeElement === eq;
      return {id:eq.id, hasCard:!!card, opened:opened, expanded:expanded, closed:closed, focusBack:focusBack, title:title, secs:secs,
              hint: !!eq.querySelector('.v4-fc-hint')};
    })()`);
    add('N1-03 公式卡', f.opened && f.closed && f.focusBack && f.hasCard && f.secs >= 3,
      JSON.stringify(f));
  }

  /* 术语 */
  if (asserts.includes('term')) {
    const t = await ev(`(function(){
      var el = document.querySelector('.v4-term[data-v4-term]');
      if(!el) return {none:true};
      var labels = Array.prototype.map.call(document.querySelectorAll('.v4-term[data-v4-term]'), function(x){return x.textContent.trim()});
      el.click();
      var panel = document.getElementById('v4Panel');
      var on = !!(panel && panel.classList.contains('on'));
      var body = panel ? panel.querySelector('.v4-panel-body').textContent.length : 0;
      document.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape', bubbles:true}));
      var off = !(panel && panel.classList.contains('on'));
      var bar = Array.prototype.filter.call(document.querySelectorAll('.v4-bottom-bar button'), function(b){return b.offsetParent !== null})[0];
      var rect = bar ? bar.getBoundingClientRect() : {width:0,height:0};
      var rail = document.querySelector('.v4-rail-btn');
      var r2 = rail ? rail.getBoundingClientRect() : {width:0,height:0};
      return {count:labels.length, sample:labels.slice(0,6), on:on, bodyLen:body, off:off,
              barHit:[Math.round(rect.width), Math.round(rect.height)],
              railHit:[Math.round(r2.width), Math.round(r2.height)]};
    })()`);
    const hitOK = width <= 480 ? (t.barHit[1] >= 44 || t.railHit[1] >= 32) : t.railHit[1] >= 32;
    add('N1-04 词条卡', t.on && t.off && t.bodyLen > 20 && t.count > 0, JSON.stringify(t));
    out.checks.push({ name: 'N1-04 热区', pass: hitOK, detail: `bar=${t.barHit} rail=${t.railHit}` });
  }

  /* demo */
  if (asserts.includes('demo')) {
    const n = await ev(`window.LD_LAB ? LD_LAB.all().length : -1`);
    if (n <= 0) {
      add('N1-05 demo 挂载', n === 0, '本页按清单不挂 demo，demo 断言跳过');
    } else {
    const d = await ev(`(function(){
      var roots = Array.prototype.slice.call(document.querySelectorAll('[data-demo]'));
      var names = roots.map(function(r){return r.getAttribute('data-demo')});
      var bars = roots.map(function(r){return !!r.querySelector('.ld-bar')});
      var out = {names:names, bars:bars, inst:[]};
      (window.LD_LAB ? LD_LAB.all() : []).forEach(function(it){ out.inst.push({name:it.name, t:it.state && it.state.t}) });
      return out;
    })()`);
    add('N1-05 demo 挂载', d.names.length > 0 && d.bars.every(Boolean) && d.inst.length === d.names.length,
      JSON.stringify(d));

    const pause = await ev(`(async function(){
      var inst = LD_LAB.all()[0];
      if(!inst) return {none:true};
      inst.root.scrollIntoView({block:'center'});
      await new Promise(function(r){setTimeout(r, 400)});
      LD_LAB.play(inst);
      await new Promise(function(r){setTimeout(r, 500)});
      var moved = inst.state.t;
      LD_LAB.pause(inst);
      var t1 = inst.state.t;
      await new Promise(function(r){setTimeout(r, 1000)});
      var t2 = inst.state.t;
      return {moved:moved, t1:t1, t2:t2, delta:Math.abs(t2-t1)};
    })()`, true);
    add('N1-06 暂停后 t 不变', !pause.none && pause.moved > 0 && pause.delta <= 0.001, JSON.stringify(pause));

    const step = await ev(`(function(){
      var inst = LD_LAB.all()[0];
      if(!inst) return {none:true};
      var t0 = inst.state.t;
      inst.step(0.05);
      return {t0:t0, t1:inst.state.t, d:inst.state.t - t0};
    })()`);
    add('N1-07 单步 0.05', !step.none && Math.abs(step.d - 0.05) <= 0.001, JSON.stringify(step));

    const off = await ev(`(async function(){
      var inst = LD_LAB.all()[0];
      if(!inst) return {none:true};
      inst.root.scrollIntoView({block:'center'});
      await new Promise(function(r){setTimeout(r, 400)});
      LD_LAB.play(inst);
      await new Promise(function(r){setTimeout(r, 400)});
      var tBefore = inst.state.t;
      var before = LD_LAB.stats.raf;
      var host = document.querySelector('#v4Doc') || document.scrollingElement;
      inst.root.__ldVisible = false;
      host.scrollTop = 0;
      window.scrollTo(0, 0);
      await new Promise(function(r){setTimeout(r, 500)});
      var a = LD_LAB.stats.raf;
      await new Promise(function(r){setTimeout(r, 600)});
      var b = LD_LAB.stats.raf;
      var tAway = inst.state.t;
      LD_LAB.pauseAll();
      return {before:before, a:a, b:b, rafDelta:b-a, tBefore:tBefore, tAway:tAway};
    })()`, true);
    add('N1-08 离屏 rAF 归零', !off.none && off.rafDelta === 0, JSON.stringify(off));
    }
  }

  /* quiz */
  if (asserts.includes('quiz')) {
    const qz = await ev(`(function(){
      var mount = document.querySelector('[data-quiz]');
      if(!mount) return {none:true};
      var card = mount.querySelector('.ld-q');
      var opts = card ? card.querySelectorAll('.ld-opt') : [];
      var hints = card ? card.querySelector('.ld-hint') : null;
      if(!opts.length || !hints) return {empty:true, html:mount.innerHTML.length};
      var wrong = -1;
      for (var i=0;i<opts.length;i++) if (opts[i].getAttribute('data-i') !== null) { wrong = i === 0 ? 1 : 0; break; }
      opts[wrong].click();
      var why = card.querySelector('.ld-why');
      var whyText = why ? why.textContent.trim() : '';
      hints.click();
      var lines = card.querySelectorAll('.ld-hint-line').length;
      hints.click();
      var lines2 = card.querySelectorAll('.ld-hint-line').length;
      return {opts:opts.length, hints:2, whyLen:whyText.length, whyHidden: why ? why.hidden : true,
              lines:lines, lines2:lines2, ref:(card.querySelector('.ld-ref')||{}).getAttribute('href'),
              stored: Object.keys(localStorage).filter(function(k){return k.indexOf('v4.quiz.')===0}).length};
    })()`);
    add('N1-12 诊断题', qz.opts === 4 && qz.whyLen > 4 && qz.whyHidden === false && qz.lines === 1 && qz.lines2 === 2,
      JSON.stringify(qz));

    const persist = await ev(`(async function(){
      var mount = document.querySelector('[data-quiz]');
      var key = mount.getAttribute('data-quiz').split('/')[1];
      var raw = localStorage.getItem('v4.quiz.' + key);
      return {key:key, raw: raw ? raw.length : 0};
    })()`, true);
    add('N1-12 进度落盘', persist.raw > 4, JSON.stringify(persist));

    await cdp.send('Page.reload');
    await sleep(1400);
    const restored = await ev(`(function(){
      var card = document.querySelector('.ld-q');
      var right = card ? card.querySelector('.ld-opt.is-right') : null;
      var why = card ? card.querySelector('.ld-why') : null;
      var hints = card ? card.querySelectorAll('.ld-hint-line').length : 0;
      return {right: !!right, whyShown: why ? !why.hidden : false, hints: hints,
              whyText: why ? why.textContent.trim().slice(0, 24) : ''};
    })()`);
    add('N1-12 刷新后进度在', restored.right && restored.whyShown && restored.hints >= 2, JSON.stringify(restored));
  }

  /* 基准 */
  if (asserts.includes('golden')) {
    const g = JSON.parse(readFileSync(args.goldens || 'probe/v4/goldens.json', 'utf8'));
    const epsList = JSON.stringify((g['limit-epsilon'] || {}).eps || [0.1, 0.05, 0.03]);
    const got = await ev(`(function(){
      var out = {};
      var tides = LD_LAB.get('toss-heights');
      if (tides) {
        var input = document.getElementById('s-h');
        function probe(H){
          input.value = H;
          input.dispatchEvent(new Event('input', {bubbles:true}));
          return (document.getElementById('toss-read')||{}).textContent || '';
        }
        out.H15 = probe(15); out.H20 = probe(20); out.H25 = probe(25);
      }
      var eps = LD_LAB.get('limit-epsilon');
      if (eps) {
        var slider = document.getElementById('s-eps');
        out.eps = [];
        ${epsList}.forEach(function(v){
          if (slider) { slider.value = v; slider.dispatchEvent(new Event('input', {bubbles:true})); }
          out.eps.push({set:v, eps:eps.state.eps, N:eps.state.N, mode:eps.state.mode});
        });
      }
      var prec = LD_LAB.get('precession'); if (prec) out.precession = prec.state;
      var defl = LD_LAB.get('light-deflection'); if (defl) out.deflection = defl.state;
      var delay = LD_LAB.get('radar-delay'); if (delay) out.delay = delay.state;
      var disp = LD_LAB.get('kg-dispersion');
      if (disp) {
        out.dispersion = disp.state;
        var k = disp.state.k, h = 1e-3;
        var w1 = Math.sqrt((k+h)*(k+h)+1), w0 = Math.sqrt((k-h)*(k-h)+1);
        out.numericVg = (w1-w0)/(2*h);
      }
      var pack = LD_LAB.get('kg-wavepacket'); if (pack) out.packet = pack.state;
      var en = LD_LAB.get('kg-energy'); if (en) out.energy = en.state;
      return out;
    })()`);

    const notes = [];
    let ok = true;
    const fail = (m) => { ok = false; notes.push('✗ ' + m); };
    if (g['toss-heights']) {
      for (const [key, list] of Object.entries(g['toss-heights'])) {
        if (got[key] == null) continue;
        const miss = list.filter((t) => String(got[key]).indexOf(t) < 0);
        miss.length ? fail(`${key} 缺「${miss.join('/')}」`) : notes.push(`${key}✓`);
      }
    }
    if (g['limit-epsilon'] && got.eps) {
      let prev = 0;
      got.eps.forEach((e) => {
        const want = Math.ceil(1 / e.set);
        if (Math.abs(e.N - want) > 1 || e.N < prev) fail(`ε=${e.set} 时 N=${e.N}（应=${want}）`);
        prev = e.N;
      });
      notes.push('ε-N ' + got.eps.map((e) => e.N).join('→'));
    }
    const num = (key, field, spec, label) => {
      if (!got[key]) return; /* 本页没有这个 demo，跳过 */
      if (got[key][field] == null) return fail(`${key}.${field} 缺失`);
      const v = got[key][field];
      Math.abs(v - spec.value) <= spec.tol ? notes.push(`${label}=${v}`) : fail(`${label}=${v}（应 ${spec.value}±${spec.tol}）`);
    };
    if (g.precession) num('precession', g.precession.field, g.precession, '进动');
    if (g['light-deflection']) num('deflection', g['light-deflection'].field, g['light-deflection'], '偏折');
    if (g['radar-delay']) {
      num('delay', g['radar-delay'].field, g['radar-delay'], '单程延迟');
      const d = got.delay || {};
      if (d.roundTripUs != null) {
        Math.abs(d.roundTripUs - g['radar-delay'].roundTrip) <= 2 ? notes.push(`往返=${d.roundTripUs}`) : fail(`往返=${d.roundTripUs}`);
      }
    }
    if (g['kg-dispersion'] && got.dispersion) {
      const rel = Math.abs(got.numericVg - got.dispersion.vg) / Math.max(1e-9, got.dispersion.vg);
      rel <= g['kg-dispersion'].vgRel ? notes.push(`vg=${got.dispersion.vg}（数值 ${got.numericVg.toFixed(4)}）`) : fail(`vg 相对误差 ${(rel * 100).toFixed(2)}%`);
    }
    out.golden = got;
    add('N1-13 基准', ok, notes.join(' · '));
  }

  if (errors.length) add('控制台零错误', false, errors.slice(0, 4).join(' | '));

  /* 截图 */
  if (shots) {
    const tag = `${basename(fileUrl, '.html')}-${width}`;
    const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(shots, `${tag}.png`), Buffer.from(shot.data, 'base64'));
    const has = await ev(`!!document.querySelector('[data-demo]')`);
    if (!has && await ev(`!!document.querySelector('figure.v4-lab')`)) {
      await ev(`document.querySelector('figure.v4-lab').scrollIntoView({block:'center',behavior:'instant'})`);
      await sleep(500);
      const shotF = await cdp.send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(join(shots, `${tag}-fig.png`), Buffer.from(shotF.data, 'base64'));
    }
    if (has) {
      await ev(`document.querySelector('[data-demo]').scrollIntoView({block:'center',behavior:'instant'})`);
      await sleep(600);
      const shot2 = await cdp.send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(join(shots, `${tag}-demo.png`), Buffer.from(shot2.data, 'base64'));
    }
    if (await ev(`!!document.querySelector('.ld-quiz')`)) {
      await ev(`document.querySelector('.ld-quiz').scrollIntoView({block:'center',behavior:'instant'})`);
      await sleep(900);
      const shot3 = await cdp.send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(join(shots, `${tag}-quiz.png`), Buffer.from(shot3.data, 'base64'));
    }
    if (await ev(`!!document.querySelector('.v4-eq[id]')`)) {
      await ev(`(function(){var eq=document.querySelector('.v4-eq[id]');eq.scrollIntoView({block:'center',behavior:'instant'});eq.click();return 1})()`);
      await sleep(700);
      const shot4 = await cdp.send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(join(shots, `${tag}-panel.png`), Buffer.from(shot4.data, 'base64'));
      await ev(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))`);
    }
  }

  return out;
}

/* ---------- 主流程 ---------- */
const chrome = spawn(CHROME, [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
  '--hide-scrollbars', '--allow-file-access-from-files', '--mute-audio',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${USER_DIR}`, 'about:blank'
], { stdio: 'ignore' });

let failed = 0;
const report = [];
try {
  await waitJson(`http://127.0.0.1:${PORT}/json/version`);
  for (const lesson of lessons) {
    const abs = 'file://' + resolve(lesson);
    for (const width of widths) {
      const target = await openTarget('about:blank');
      try {
        const res = await runLesson(target.cdp, abs, width);
        report.push(res);
        console.log(`\n## ${lesson} @${width}`);
        res.checks.forEach((c) => {
          if (!c.pass) failed++;
          console.log(`  ${c.pass ? 'PASS' : 'FAIL'}  ${c.name}  ${c.detail || ''}`);
        });
      } catch (e) {
        failed++;
        console.log(`\n## ${lesson} @${width}\n  FAIL  巡检中断：${e.message}`);
        report.push({ url: abs, width, error: e.message });
      } finally {
        await closeTarget(target);
      }
    }
  }
} catch (e) {
  console.error('巡检异常：', e.message);
  failed++;
} finally {
  chrome.kill('SIGKILL');
}

if (existsSync('probe/v4')) {
  writeFileSync('probe/v4/last-run.json', JSON.stringify(report, null, 2));
}
console.log(`\n结果：${failed === 0 ? '全部通过' : failed + ' 项未过'}`);
process.exit(failed === 0 ? 0 : 1);
