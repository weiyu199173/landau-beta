/* A time-and-distance instrument. It never autoplays or alters the frequency-only core model. */
(function(root){
'use strict';
const L=.60,V=120,A=10,TAU=2*Math.PI,ns='http://www.w3.org/2000/svg';
const limit=(v,a,b)=>Math.min(b,Math.max(a,v));
const fnum=(v,d=3)=>String(Number(v.toFixed(d)));
function sample(mode,n,cycle,x){
 n=limit(Math.round(+n||1),1,3);cycle=limit(+cycle||0,0,1);x=limit(+x||0,0,L);
 const freq=n*V/(2*L),wavelength=V/freq,k=TAU/wavelength,phase=TAU*cycle,standing=mode==='standing';
 const yAt=standing?loc=>2*A*Math.sin(k*loc)*Math.cos(phase):loc=>A*Math.cos(k*loc-phase);
 const nodes=standing?Array.from({length:n+1},(_,i)=>i*L/n):[];
 const peaks=standing?[]:Array.from({length:n+2},(_,i)=>(i-1+cycle)*wavelength).filter(v=>v>=-1e-9&&v<=L+1e-9);
 return {freq,wavelength,time:cycle/freq,x,y:yAt(x),yAt,nodes,peaks};
}
function mount(key,lab){
 if(key!=='L0-29'||!lab||lab.parentElement?.querySelector('[data-wave-sequencer]'))return;
 const doc=lab.ownerDocument,block=doc.createElement('section');block.className='v5ExtraLab';block.dataset.waveSequencer='';
 block.setAttribute('aria-label','推进时间：行波与驻波');
 const add=(parent,tag,text)=>{const e=doc.createElement(tag);if(text)e.textContent=text;parent.append(e);return e};
 const btn=(p,text)=>{const e=add(p,'button',text);e.type='button';return e};
 add(block,'h4','推进时间：看波峰走、看波节停');
 add(block,'p','青线是位移。金点只在选定的 x 处上下振动；行波的白点标波峰，驻波的白刻度标固定波节。');
 const moves=add(block,'div');moves.className='v5ClassMoves';
 const travel=btn(moves,'向右行波'),standing=btn(moves,'两端固定驻波');
 const controls=add(block,'div');controls.className='vol1WaveSliders';
 function range(name,min,max,value){
  const label=add(controls,'label',name),e=add(label,'input');
  Object.assign(e,{type:'range',min,max,value,step:1});return e;
 }
 const harmonic=range('频率档（驻波阶数）',1,3,2),timeline=range('时间（一个周期内）',0,100,0),probe=range('测点位置（厘米）',0,60,30);
 const timeButtons=add(block,'div');timeButtons.className='v5ClassMoves';
 const play=btn(timeButtons,'慢放一个周期'),step=btn(timeButtons,'下一帧 +T/8'),reset=btn(timeButtons,'回到 t=0');
 const svg=doc.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 580 220');svg.setAttribute('aria-hidden','true');block.append(svg);
 const table=add(block,'p');table.dataset.waveMeasurements='';table.dataset.plainMath='';
 const status=add(block,'p');status.className='v5SrOnly';status.dataset.plainMath='';status.setAttribute('role','status');
 add(block,'p','理想绳速 120 m/s，观察窗口 0.60 m。行波是开放截面；驻波由反向等幅波和固定两端形成。时标是模型毫秒，慢放只改变观察节奏。');
 const X=x=>44+492*x/L,Y=y=>108-3.6*y;
 let mode='travel',fraction=0,frame=0,start=0;
 const less=()=>root.matchMedia?.('(prefers-reduced-motion: reduce)').matches||doc.querySelector('#home[data-journey-mode="reduced"]');
 function paint(speak){
  const s=sample(mode,harmonic.value,fraction,+probe.value/100);
  const pts=Array.from({length:121},(_,i)=>{const x=i*L/120;return fnum(X(x))+','+fnum(Y(s.yAt(x)))}).join(' ');
  const marks=s.nodes.length?s.nodes.map(x=>`<path d="M${X(x)} 97v22" stroke="#f3f6ff" stroke-width="3"/>`).join(''):s.peaks.map(x=>`<circle cx="${X(x)}" cy="${Y(A)}" r="4" fill="#f3f6ff"/>`).join('');
  svg.innerHTML=`<path d="M44 108H536 M44 26V190 M536 26V190" fill="none" stroke="#8fa8c6"/>
   <path d="M${X(s.x)} 36V176" stroke="#f3c482" stroke-dasharray="5 5"/>
   <polyline points="${pts}" fill="none" stroke="#9ce5db" stroke-width="3"/>${marks}
   <circle cx="${X(s.x)}" cy="${Y(s.y)}" r="5" fill="#f3c482"/>
   <text x="44" y="209" fill="#e0eaf9" text-anchor="middle">0 m</text><text x="536" y="209" fill="#e0eaf9" text-anchor="middle">0.60 m</text>`;
  travel.setAttribute('aria-pressed',String(mode==='travel'));
  standing.setAttribute('aria-pressed',String(mode==='standing'));
  harmonic.setAttribute('aria-valuetext',s.freq+' 赫兹');
  timeline.setAttribute('aria-valuetext',fnum(s.time*1000)+' 毫秒');
  probe.setAttribute('aria-valuetext',fnum(s.x)+' 米');
  const positions=(s.nodes.length?s.nodes:s.peaks).map(v=>fnum(v)).join('、');
  const msg=`t=${fnum(s.time*1000)} ms；测点 x=${fnum(s.x)} m，位移 ${fnum(s.y)} mm；f=${s.freq} Hz，λ=${fnum(s.wavelength)} m。`
   +(s.nodes.length?' 波节：':' 波峰：')+(positions?positions+' m。':'当前无。');
  table.textContent=msg;if(speak)status.textContent=msg;
 }
 function pause(){if(frame)root.cancelAnimationFrame(frame);frame=0;play.textContent='慢放一个周期'}
 function set(t,speak=true){fraction=t;timeline.value=String(Math.round(t*100));paint(speak)}
 function switchTo(next){pause();mode=next;set(0)}
 travel.onclick=()=>switchTo('travel');standing.onclick=()=>switchTo('standing');
 harmonic.oninput=probe.oninput=()=>{pause();paint(true)};
 timeline.oninput=()=>{pause();set(+timeline.value/100)};
 step.onclick=()=>{pause();set(fraction>=1?0:Math.min(1,fraction+1/8))};
 reset.onclick=()=>{pause();set(0)};
 function tick(now){
  if(!block.isConnected||doc.hidden||less()){pause();return}
  if(!start)start=now;
  const t=Math.min(1,(now-start)/2600);
  set(t,t===1);if(t===1)pause();else frame=root.requestAnimationFrame(tick);
 }
 play.onclick=()=>{
  if(frame){pause();paint(true);return}
  if(less()){status.textContent='当前为低动态模式，请使用时间滑块或下一帧。';return}
  set(0,false);start=0;play.textContent='暂停慢放';frame=root.requestAnimationFrame(tick);
 };
 lab.after(block);paint(false);
}
root.LandauVol1WaveSequencer=Object.freeze({mount,sample});
})(globalThis);
