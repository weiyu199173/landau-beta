/* Mount optional, fully local spacetime labs in real Landau classroom routes. */
(() => {
 'use strict';
 const release = new URL(document.currentScript?.src || document.baseURI).searchParams.get('release');
 const asset = file => 'v5/spacetime/media/'+file+(release?'?release='+encodeURIComponent(release):'');
 const KEY = /^#(L[0-7]-\d{2})(?:[/]|$)/;
 const holder = document.getElementById('paper');
 const desk = document.getElementById('desk');
 if (!holder || !desk) return;
 const films = {
  'L5-01': {
   title:'两座探测站，多久收到光？',
   note:'静止发射源在模型时刻 0 s 发出脉冲。探测站 A、B 分别距光源 1 与 2 光秒，先后在 1 s 和 2 s 收光。片中慢放便于观察，不改变这些读数。',
   video:'retarded-light.webm', poster:'retarded-light-poster.webp', track:'retarded-light.vtt'
  }
 };
 const tasks = {
  'L5-01':{
   prompt:'迁移：不改发射时刻，把一座静止探测站移到离发射源 2.5 光秒处。忽略反射，它什么时候收到光？',
   value:2.5, unit:'s',
   explanation:'2.5 s。光秒是距离单位：真空中光在 1 s 传播 1 光秒。这是探测站收到光的模型时刻，不是镜头里的观测延迟。'
  },
  'L6-05':{
   prompt:'迁移：半径为 4 km、中心夹角为 60°，两点之间直穿球体的弦长是多少？',
   value:4, unit:'km',
   explanation:'4 km。把两条半径与弦连成三角形：顶角 60° 的等腰三角形是等边三角形。弧依然比直穿更长。'
  },
  'L4-15':{
   prompt:'迁移：在实验室同一时刻，若电荷团和固定观察区沿运动方向的重叠长度减半，而截面积和实验室系电荷密度不变，观察区里面的电荷变为原来的百分之多少？',
   value:50, unit:'%',
   explanation:'50%。盒内电荷是实验室系密度 × 重叠体积。盒内的电荷可以变，不代表整个电荷团的总电荷变了。'
  }
 };
 let state = null;
 const el = (tag, text, cls) => {
  const part = document.createElement(tag);
  if (text) part.textContent = text;
  if (cls) part.className = cls;
  return part;
 };
 function media(spec, shell) {
  const details=el('details',null,'stFilm');
  details.append(el('summary','观看课程短片 · '+spec.title));
  const video=el('video');
  video.controls=true;video.playsInline=true;video.preload='none';video.disablePictureInPicture=true;
  video.poster=asset(spec.poster);
  video.setAttribute('aria-label',spec.title);
  const source=el('source');source.type='video/webm';source.src=asset(spec.video);
  const track=el('track');track.kind='captions';track.srclang='zh';track.label='简体中文';track.default=true;track.src=asset(spec.track);
  const transcript=el('p',spec.note,'stTranscript');
  video.append(source,track,el('p','此浏览器不支持播放这段影片，下面有文字解说。'));
  details.append(video,transcript);
  details.addEventListener('toggle',()=>{if(!details.open)video.pause()});
  shell.append(details);
  return video;
 }
 function task(spec, shell) {
  const details=el('details',null,'stTransfer');details.append(el('summary','用同一规律解决新问题'));
  const form=el('form'),prompt=el('p',spec.prompt);form.append(prompt);
  const input=el('input'),label=el('label','你的读数（'+spec.unit+'）');
  input.type='number';input.step='any';input.required=true;input.inputMode='decimal';label.append(input);
  const check=el('button','核对');check.type='submit';
  const answer=el('p');answer.setAttribute('role','status');
  form.append(label,check,answer);details.append(form);shell.append(details);
  form.addEventListener('submit',event=>{
   event.preventDefault();
   if (!Number.isFinite(input.valueAsNumber)) return;
   const right=Math.abs(input.valueAsNumber-spec.value)<1e-6;
   answer.textContent=right?'答对了。'+spec.explanation:'再试一次。先固定参考系，再看距离或重叠长度改变了哪一个读数。';
   answer.dataset.result=right?'correct':'retry';
  });
 }
 function teardown() {
  if (!state) return;
  const old=state;state=null;
  old.video?.pause();
  if(typeof old.player==='function')old.player();
  else old.player?.destroy?.();
  old.shell.remove();
 }
 function show() {
  const key=location.hash.match(KEY)?.[1];
  if (!key || desk.hidden) {teardown();return;}
  if (state?.key===key && state.shell.isConnected) return;
  teardown();
  const model=globalThis.LandauSpacetimeModels?.[key];
  const start=holder.querySelector('#s1');
  const engine=globalThis.LandauSpacetime;
  if (!model || !start || typeof engine?.mount!=='function') return;
  const shell=el('section',null,'stClassroom');
  shell.dataset.spacetimeCourse=key;
  const title=el('h4','在时空中做一次测量');title.id='st-course-title';shell.setAttribute('aria-labelledby',title.id);
  shell.append(el('div','观测实验室 · '+key,'stEyebrow'),title,
   el('p','先做预测，再改变一个物理量。移动镜头可以换角度，但不会改变读数。','stLead'));
  const video=films[key]?media(films[key],shell):null;
  const playerHost=el('div',null,'stPlayerHost');shell.append(playerHost);
  if(tasks[key])task(tasks[key],shell);
  const lead=start.nextElementSibling;
  (lead?.tagName==='P'?lead:start).after(shell);
  try{
   const player=engine.mount(playerHost,model);
   state={key,shell,player,video};
  }catch(error){
   shell.remove();
   // A missing enhanced renderer must never block the regular lab.
   console.warn('Landau spacetime lab unavailable for '+key,error);
  }
 }
 let pending=false;
 const enqueue=()=>{if(!pending){pending=true;queueMicrotask(()=>{pending=false;show()})}};
 if(typeof MutationObserver==='function')new MutationObserver(enqueue).observe(holder,{childList:true});
 window.addEventListener('hashchange',enqueue);
 window.addEventListener('pagehide',()=>{state?.video?.pause();state?.player?.pause?.()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){state?.video?.pause();state?.player?.pause?.()}});
 enqueue();
})();
