/* Inclusive, local-only homepage wave stage. Keeps the public state separate from learning data. */
(function(root){
'use strict';
const MODEL='wave-overlap', COURSE='L0-15', VERSION=1, TAU=2*Math.PI;
const valid=(phase,ratio)=>Number.isInteger(phase)&&phase>=0&&phase<=360&&Number.isInteger(ratio)&&ratio>=0&&ratio<=100;
function decode(hash,kind){
 const pattern=kind==='course'?/^#L0-15\/wave-v1-(\d{1,3})-(\d{1,3})$/:/^#waves\/v1-(\d{1,3})-(\d{1,3})$/;
 const m=String(hash).match(pattern);
 return m&&valid(+m[1],+m[2])?{phase:+m[1],ratio:+m[2]}:null;
}
function encode(state,kind){
 const {phase,ratio}=state;
 if(!valid(phase,ratio))throw new RangeError('Wave state out of bounds');
 return (kind==='course'?'#'+COURSE+'/wave-v':'#waves/v')+VERSION+'-'+phase+'-'+ratio;
}
function amplitude(phase,ratio){
 const r=ratio/100,p=phase*Math.PI/180;
 return Math.hypot(1+r*Math.cos(p),r*Math.sin(p));
}
function draw(svg,state,t=0){
 const rad=state.phase*Math.PI/180,r=state.ratio/100;
 const points=[[],[],[]];
 for(let i=0;i<=112;i++){
  const x=900*i/112,angle=3.1*TAU*i/112-t;
  const a=Math.sin(angle),b=r*Math.sin(angle+rad);
  [a,b,a+b].forEach((y,j)=>points[j].push((i?'L':'M')+x.toFixed(1)+' '+(93-35*y).toFixed(2)));
 }
 svg.querySelectorAll('[data-wave]').forEach((p,j)=>p.setAttribute('d',points[j].join(' ')));
}
const read=(state)=>amplitude(state.phase,state.ratio).toFixed(2)+' A';
function result(state){
 if(state.ratio===100&&state.phase===180)return '完全相消：每个波峰都与同样深的波谷重合。';
 if(state.phase===180)return '方向相反，但振幅不等；合成后仍有 '+read(state)+'。';
 if(state.phase%360===0)return '同相：相加后的振幅是 '+read(state)+'。';
 return '合成振幅是 '+read(state)+'；试着把相位差调到 180°。';
}
function docMenu(){return document.querySelector('.v5Nav')}
function mount(){
 const id=s=>document.getElementById(s),stage=id('waveStage');
 if(!stage)return;
 const svg=id('wave'),phase=id('phase'),amp=id('secondAmplitude'),link=id('waveEnter'),origin=link.getAttribute('href');
 const initial={phase:90,ratio:100};
 const presets=Array.from(stage.querySelectorAll('[data-p]')),half=id('halfWave'),waveAnnouncement=id('waveResultAnnouncement');
 let state={...initial},t=0,playing=false,visible=true,frame=0,stamp=0;
 const motion=root.matchMedia('(prefers-reduced-motion: reduce)');
 const motionButton=id('motion'),report=id('why'),shareValue=id('waveShareValue'),shareStatus=id('waveShareStatus');
 const disclose=id('waveSharePanel');
 const anchor=document.getElementById('waveComparison')||document.getElementById('waves');
 function carry(){
  link.href=root.LandauCourseRuntimeReady?encode(state,'course'):origin;
 }
 function render(announce=true){
  draw(svg,state,t);
  id('angle').textContent=state.phase+'°';
  id('ratio').textContent=(state.ratio/100).toFixed(2)+' A';
  id('amp').textContent=read(state);
  phase.setAttribute('aria-valuetext',state.phase+' 度');
  amp.setAttribute('aria-valuetext',state.ratio+'% 的第一列波振幅');
  carry();
  const message=result(state);
  if(report.textContent!==message)report.textContent=message;
  presets.forEach(button=>button.setAttribute('aria-pressed',String(state.phase===+button.dataset.p)));
  half.setAttribute('aria-pressed',String(state.ratio===50));
  if(announce&&waveAnnouncement)waveAnnouncement.textContent=message;
  if(disclose.open)updateShare();
 }
 function updateShare(){
  const url=new URL(root.location.href);
  url.search='';
  url.hash=encode(state,'share');
  shareValue.value=url.href;
 }
 function runnable(){return playing&&visible&&!document.hidden&&!motion.matches}
 function tick(now){
  frame=0;
  if(!runnable()){stamp=0;return}
  if(stamp)t+=(Math.min(48,now-stamp)/1000)*2.2;
  stamp=now;draw(svg,state,t);frame=root.requestAnimationFrame(tick);
 }
 function schedule(){
  if(frame){root.cancelAnimationFrame(frame);frame=0}
  stamp=0;
  if(runnable())frame=root.requestAnimationFrame(tick);
  motionButton.setAttribute('aria-pressed',String(playing&&!motion.matches));
  motionButton.textContent=motion.matches?'低动态模式':playing?'暂停':'播放波形';
  motionButton.disabled=motion.matches;
 }
 function set(next){
  state=next;phase.value=next.phase;amp.value=next.ratio;render();
 }
 function restore(){
  const code=root.location.hash,parsed=decode(code,'share');
  if(parsed){
   set(parsed);id('waveReplayNotice').textContent='已复现分享中的相位与振幅；不会改写学习记录。';
   root.requestAnimationFrame(()=>{if(root.location.hash===code)anchor.scrollIntoView({block:'start'})});
  }else if(code.startsWith('#waves/')){
   id('waveReplayNotice').textContent='无法读取这个实验状态，已使用默认值。';set({...initial});
  }else id('waveReplayNotice').textContent='';
 }
 phase.disabled=amp.disabled=false;
 stage.querySelectorAll('button[disabled]').forEach(b=>{b.disabled=false});
 id('waveShare').hidden=false;
 phase.addEventListener('input',()=>{state.phase=+phase.value;render(false)});
 amp.addEventListener('input',()=>{state.ratio=+amp.value;render(false)});
 [phase,amp].forEach(el=>el.addEventListener('change',()=>render()));
 presets.forEach(b=>b.addEventListener('click',()=>set({...state,phase:+b.dataset.p})));
 id('halfWave').addEventListener('click',()=>set({...state,ratio:50}));
 id('resetWave').addEventListener('click',()=>{t=0;playing=false;schedule();set({...initial});
  if(root.location.hash.startsWith('#waves/'))root.history.replaceState(root.history.state,'','#waves');
  id('waveReplayNotice').textContent='';
 });
 motionButton.addEventListener('click',()=>{playing=!playing;schedule()});
 id('stepWave').addEventListener('click',()=>{playing=false;schedule();t+=Math.PI/8;draw(svg,state,t)});
 disclose.addEventListener('toggle',()=>{if(disclose.open)updateShare()});
 id('waveCopy').addEventListener('click',async()=>{
  updateShare();
  try{await navigator.clipboard.writeText(shareValue.value);shareStatus.textContent='实验链接已复制。'}
  catch{shareValue.focus();shareValue.select();shareStatus.textContent='请复制已选中的链接。'}
 });
 const menu=docMenu();
 if(menu)menu.addEventListener('click',event=>{
  if(event.target.closest('a[href]')&&menu.open){menu.open=false;menu.querySelector('summary')?.focus({preventScroll:true})}
 });
 root.addEventListener('hashchange',restore);
 root.addEventListener('landau-course-ready',carry);
 if('IntersectionObserver' in root)new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()}).observe(stage);
 document.addEventListener('visibilitychange',schedule);
 motion.addEventListener('change',()=>{if(motion.matches)playing=false;schedule()});
 schedule();render();restore();
}
function mountContinuation(key,part,applyPhase){
 // Imported/edited preview parameters remain separate from the saved course's 3:4 phasor model.
 const raw='#'+key+'/'+part,initial=decode(raw,'course'),doc=root.document;
 if(key!==COURSE||!part?.startsWith('wave-')||!doc)return false;
 const make=(tag,text)=>{const e=doc.createElement(tag);if(text)e.textContent=text;return e};
 const paper=doc.getElementById('paper'),section=make('section');
 section.className='waveBridge';section.setAttribute('aria-label','从首页带来的实验状态');
 const h=make('h3',initial?'继续刚才的波形实验':'这个预告状态暂时不可用');
 const text=make('p',initial?'你带来的条件：相位差 '+initial.phase+'°，第二列振幅是第一列的 '+initial.ratio+'%。':'可能来自旧版或参数越界。你仍可照常阅读教材和完成导学。');
 section.append(h,text);
 if(initial){
  const state={...initial},svg=doc.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 900 186');svg.setAttribute('class','v5BridgePlot');svg.setAttribute('aria-hidden','true');
  for(const [i,className] of ['v5First','v5Second','v5Sum'].entries()){
   const path=doc.createElementNS(svg.namespaceURI,'path');path.setAttribute('data-wave',String(i));path.setAttribute('class',className);svg.append(path);
  }
  const question=make('p','相位差保持 180° 时，为什么一列波减半以后，合振幅反而不为零？先预测，再用两个条件对照。');
  const controls=make('div');controls.className='v5BridgeControls';
  const reading=make('output');reading.id='waveClassReadout';reading.setAttribute('aria-live','polite');
  const line=make('p','下面的主实验用固定 3 格与 4 格，是另一组条件。这里调整的相位和振幅不会写入主实验或学习记录。');
  const apply=()=>{draw(svg,state);reading.textContent='相位差 '+state.phase+'° · 第二列 '+state.ratio+'% · 合振幅 '+read(state)+'。'+result(state)};
  for(const [name,assign] of [['等幅反相',()=>Object.assign(state,{phase:180,ratio:100})],['第二列减半',()=>Object.assign(state,{phase:180,ratio:50})],['恢复从首页带来的设置',()=>Object.assign(state,initial)]]){
   const b=make('button',name);b.type='button';b.addEventListener('click',()=>{assign();apply()});controls.append(b);
  }
  const a=make('a','回首页复现带来的两个参数 ↗');a.href=encode(initial,'share');section.append(question,svg,controls,reading,line,a);
  if(typeof applyPhase==='function'){
   const b=make('button','将等效相位用于下方 3:4 导学'),p=Math.min(initial.phase,360-initial.phase);
   b.type='button';b.onclick=()=>{applyPhase(p);b.textContent='已将 '+p+'° 用于下方 3:4 导学'};section.append(b);
  }
  apply();
 }
 paper.firstElementChild?.prepend(section);
 return !!initial;
}
root.LandauExperience=Object.freeze({MODEL,COURSE,VERSION,encode,decode,amplitude,draw,mountContinuation});
if(root.document)mount();
})(globalThis);
