/* Landau V5 homepage observation instrument. All experiment data comes from L5-01.
 * Camera, clipping, labels and tempo are presentation; they never change physical values. */
(function(root){
'use strict';
if(root.LandauHomeObservatory)return;
const DOC=root.document, MODEL='L5-01', NS='http://www.w3.org/2000/svg';
const VIEWS=Object.freeze([
 Object.freeze({id:'orbit',label:'斜上方',yaw:-33,pitch:19,zoom:1.32,mode:'perspective'}),
 Object.freeze({id:'front',label:'正面',yaw:0,pitch:0,zoom:1.32,mode:'front'}),
 Object.freeze({id:'side',label:'另一角度',yaw:56,pitch:16,zoom:1.32,mode:'perspective'})
]);
const mounted=new WeakMap();
let current=null;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const number=(value,fallback)=>value!=null&&value!==''&&Number.isFinite(+value)?+value:fallback;
const vector=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const sec=n=>Number.isFinite(n)?n.toFixed(2)+' s':'—';
const dist=n=>Number.isFinite(n)?n.toFixed(1)+' 光秒':'—';
const text=(node,value)=>{if(node&&node.textContent!==value)node.textContent=value};
function buttonText(btn,value){
 if(!btn)return;
 const span=btn.querySelector('[data-hobs-button-label]');
 if(span)text(span,value);
 else if(!btn.firstElementChild)text(btn,value);
 else{
  const word=[...btn.childNodes].reverse().find(node=>node.nodeType===3&&node.textContent.trim());
  if(word)text(word,' '+value);
 }
 btn.setAttribute('aria-label',value);
}
function sample(model,t,distance){
 const out=model.sample(t,{distance});
 return {
  lines:Array.isArray(out?.lines)?out.lines:[],
  points:Array.isArray(out?.points)?out.points:[],
  metrics:Array.isArray(out?.metrics)?out.metrics:[],
  events:Array.isArray(out?.events)?out.events.map(String):[]
 };
}
function arrival(metrics){return metrics.find(entry=>entry?.label==='乙首次收光时刻')?.value;}
function fitFor(model){
 const b=model.bounds;if(root.LandauSpacetime?.bounds)return root.LandauSpacetime.bounds(null,b);
 if(!vector(b?.min)||!vector(b?.max))return {center:[0,0,0],radius:2.9};
 return {center:b.min.map((n,i)=>(n+b.max[i])/2),radius:Math.max(.01,Math.hypot(...b.max.map((n,i)=>(n-b.min[i])/2)))};
}
function position(at,view,fit,width,height){
 if(root.LandauSpacetime?.project)return root.LandauSpacetime.project(at,view,fit,width,height);
 // Dependency-failure fallback: front projection, not a second physics implementation.
 const k=Math.min(width,height)*.39/fit.radius;
 return [width/2+(at[0]-fit.center[0])*k,height/2-(at[1]-fit.center[1])*k,at[2]];
}
function smallName(value){
 const s=String(value??'');
 if(s.startsWith('原点'))return '发射器';
 if(s.startsWith('探测器甲'))return '探测器甲';
 if(s.startsWith('探测器乙'))return '探测器乙';
 return ''; // Pulse drawing uses points and segments; avoid duplicating the static detector labels.
}
function mount(host){
 if(!host?.ownerDocument)return null;
 if(mounted.has(host))return mounted.get(host);
 const doc=host.ownerDocument,w=doc.defaultView??root,model=w.LandauSpacetimeModels?.[MODEL];
 const node=name=>host.querySelector('[data-hobs-'+name+']');
 const canvas=node('canvas'),distanceInput=node('distance'),timeInput=node('time');
 const play=node('play'),step=node('step'),reset=node('reset'),viewButton=node('view');
 const event=node('event'),history=node('history'),status=node('status'),bar=node('progress'),receiptA=node('a-status'),receiptB=node('b-status');
 const distanceOut=node('distance-out'),timeOut=node('time-out'),arrivalOut=node('arrival');
 const quick=doc.querySelector('[data-hobs-quick]'),quickDist=doc.querySelector('[data-hobs-quick-out]'),quickArrival=doc.querySelector('[data-hobs-quick-arrival]');
 if(!canvas||!distanceInput||!timeInput)return null;
 if(!model||typeof model.sample!=='function'){
  text(event,'模型未载入，可以直接打开完整课堂。');
  return null;
 }
 const physical=model.params?.find(p=>p.id==='distance'),min=physical?.min??0.5,max=physical?.max??3;
 const end=Math.min(number(model.duration,4),Math.max(0.05,number(timeInput.getAttribute('max'),4)));
 const dt=number(timeInput.getAttribute('step'),0.05);
 const startDistance=clamp(number(distanceInput.getAttribute('value'),physical?.value??2),min,max);
 const fit=fitFor(model),pref=w.matchMedia?.('(prefers-reduced-motion: reduce)');
 const raf=w.requestAnimationFrame?.bind(w)??(cb=>w.setTimeout(()=>cb(w.performance.now()),17));
 const cancel=w.cancelAnimationFrame?.bind(w)??w.clearTimeout.bind(w);
 const clean=[];
 function listen(target,type,fn,opts){if(!target)return;target.addEventListener(type,fn,opts);clean.push(()=>target.removeEventListener(type,fn,opts));}
 const svg=doc.createElementNS?.(NS,'svg')??null;
 if(svg){svg.setAttribute('viewBox','0 0 760 410');svg.setAttribute('data-hobs-fallback','');
  svg.setAttribute('width','760');svg.setAttribute('height','410');svg.setAttribute('aria-hidden','true');svg.hidden=true;canvas.after(svg);}
 canvas.setAttribute('aria-hidden','true');
 for(const out of [distanceOut,timeOut,arrivalOut,quickDist,quickArrival,event])out?.setAttribute('aria-live','off');
 status?.setAttribute('aria-live','polite');
 let distance=startDistance,t=0,index=0,drawMode='canvas',context=null;
 let frame=null,arrivalTime=undefined,visible=true,playing=false,dead=false;
 let ticker=0,repaint=0,last=0,resize=null,intersection=null,modelError=false,eventsSeen=null;
 try{context=canvas.getContext('2d',{alpha:true})}catch{}
 function fallback(){
  drawMode=context?'canvas':svg?'svg':'data';
  canvas.hidden=drawMode!=='canvas';if(svg)svg.hidden=drawMode!=='svg';
  host.setAttribute('data-hobs-render',drawMode);
 }
 if(!context||pref?.matches)index=1;
 fallback();
 function read(){
  try{frame=sample(model,t,distance);arrivalTime=arrival(frame.metrics);modelError=false}
  catch{frame={lines:[],points:[],metrics:[],events:[]};arrivalTime=undefined;modelError=true}
 }
 const currentView=()=>root.LandauSpacetime?.project?VIEWS[index]:VIEWS[1];
 function sync(){
  const actual=!modelError&&Number.isFinite(arrivalTime)&&t>=arrivalTime;
  const first=frame.metrics.find(entry=>entry?.label==='甲首次收光时刻')?.value;
  const reachedA=Number.isFinite(first)&&t>=first;
  text(receiptA,'甲站 · '+(reachedA?'已收光':'等待收光'));
  text(receiptB,'乙站 · '+(actual?'已收光':'等待收光'));
  if(receiptA)receiptA.dataset.arrived=String(reachedA);
  if(receiptB)receiptB.dataset.arrived=String(actual);
  host.setAttribute('data-hobs-angle',currentView().id);
  host.setAttribute('data-hobs-arrived',String(actual));
  host.setAttribute('data-hobs-playing',String(playing));
  host.setAttribute('data-hobs-time',String(t));
  distanceInput.value=distance;if(quick)quick.value=distance;
  timeInput.value=t;
  distanceInput.setAttribute('aria-valuetext',dist(distance));
  quick?.setAttribute('aria-valuetext',dist(distance));
  timeInput.setAttribute('aria-valuetext',sec(t));
  text(distanceOut,dist(distance));text(quickDist,dist(distance));
  text(timeOut,sec(t));
  text(arrivalOut,sec(arrivalTime));text(quickArrival,sec(arrivalTime));
  text(event,modelError?'当前参数没有可读数据。请复位，或打开完整课堂。':frame.events.at(-1)??'等待实验开始。');
  if(history){
   const changed=frame.events.join('\n');
   if(changed!==eventsSeen){eventsSeen=changed;history.replaceChildren(...frame.events.map(line=>{const row=doc.createElement('li');row.textContent=line;return row;}))}
  }
  const fraction=t/end;bar?.style?.setProperty('--hobs-progress',fraction*100+'%');bar?.style?.setProperty('--hobs-fraction',String(fraction));
  if(bar?.tagName==='PROGRESS'){bar.max=end;bar.value=t;}
  buttonText(play,playing?'暂停':'播放');
  play?.setAttribute('aria-pressed',String(playing));
  if(play){play.disabled=!!pref?.matches||modelError;if(pref?.matches)play.title='低动态模式可以单步或拖动时间轴';else play.removeAttribute('title');}
  if(viewButton){
   buttonText(viewButton,'镜头：'+currentView().label);
   viewButton.disabled=!root.LandauSpacetime?.project;
  }
 }
 function announce(message){text(status,message)}
 function announceTime(){
  const reached=Number.isFinite(arrivalTime)&&t>=arrivalTime;
  announce('模型时间 '+sec(t)+'。探测器乙'+(reached?'已收光。':'尚未收光。'));
 }
 function projection(width,height){
  const camera=currentView(),p=(at)=>position(at,camera,fit,width,height);
  const segments=[],marks=[];
  const axes=[[.5,0,0],[0,.5,0],[0,0,.5]];
  const origin=p([0,0,0]);
  for(const [i,a] of axes.entries())segments.push({a:origin,b:p(a),width:1,color:['#6d94b0','#749b9d','#9186ae'][i],dashed:true,axis:true});
  for(const l of frame.lines){
   if(!Array.isArray(l?.points))continue;
   for(let i=1;i<l.points.length;i++){
    const a=l.points[i-1],b=l.points[i];if(!vector(a)||!vector(b))continue;
    segments.push({a:p(a),b:p(b),color:l.color??'#adc9e2',width:clamp(number(l.width,1.4),.7,7),dashed:l.dashed});
   }
  }
  segments.sort((u,v)=>u.a[2]+u.b[2]-v.a[2]-v.b[2]);
  for(const q of frame.points)if(vector(q?.at))marks.push({...q,p:p(q.at),name:smallName(q.label)});
  marks.sort((u,v)=>u.p[2]-v.p[2]);
  return {segments,marks};
 }
 function paper(){
  const w0=760,h0=410,{segments,marks}=projection(w0,h0);
  const frag=doc.createDocumentFragment();
  for(const {a,b,color,width,dashed,axis} of segments){
   const l=doc.createElementNS(NS,'line');
   for(const [name,x] of Object.entries({x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:color,'stroke-width':width,opacity:axis ? .47 : 1}))l.setAttribute(name,x);
   if(dashed)l.setAttribute('stroke-dasharray','6 5');frag.append(l);
  }
  for(const m of marks){
   const [x,y]=m.p,c=doc.createElementNS(NS,'circle'); c.setAttribute('cx',x);c.setAttribute('cy',y);
   c.setAttribute('r',clamp(number(m.radius,4),2,9));c.setAttribute('fill',m.color??'#edf8ff');frag.append(c);
   if(m.name){
    const s=doc.createElementNS(NS,'text');s.setAttribute('x',clamp(x+12,7,w0-98));s.setAttribute('y',clamp(y-12,18,h0-10));
    s.setAttribute('fill','#e8f4ff');s.setAttribute('font-size','16');s.textContent=m.name;frag.append(s);
   }
  }
  svg.replaceChildren(frag);
 }
 function picture(){
  repaint=0;
  if(dead||!frame||!visible||doc.hidden||host.closest('[hidden]'))return;
  if(!context){if(drawMode==='svg')try{paper()}catch{drawMode='data';if(svg)svg.hidden=true;host.setAttribute('data-hobs-render',drawMode)}return}
  const box=canvas.getBoundingClientRect();if(!box.width||!box.height)return;
  const width=box.width,height=box.height,dpr=clamp(w.devicePixelRatio??1,1,2),pw=Math.round(width*dpr),ph=Math.round(height*dpr);
  if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
  const ctx=context;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);
  ctx.lineCap='round';ctx.lineJoin='round';
  const {segments,marks}=projection(width,height);
  for(const {a,b,color,width,dashed,axis} of segments){
   ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=width;
   ctx.globalAlpha=axis ? .46 : 1;ctx.setLineDash(dashed?[6,5]:[]);
   ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();
  }
  ctx.setLineDash([]);ctx.globalAlpha=1;ctx.font='600 '+(width<360?'12':'13')+'px system-ui';
  for(const m of marks){
   const [x,y]=m.p,r=clamp(number(m.radius,4),2,7);
   ctx.strokeStyle=m.color??'#ecf5ff';ctx.globalAlpha=.34;ctx.lineWidth=1.2;
   if(m.name){ctx.beginPath();ctx.arc(x,y,r+4,0,Math.PI*2);ctx.stroke()}
   ctx.globalAlpha=1;ctx.fillStyle=m.color??'#ecf5ff';ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
   if(m.name){
    const w1=ctx.measureText(m.name).width,u=clamp(x+10,3,Math.max(3,width-w1-5)),v=clamp(y-10,16,height-6);
    ctx.lineWidth=4;ctx.strokeStyle='#091724';ctx.fillStyle='#effaff';ctx.strokeText(m.name,u,v);ctx.fillText(m.name,u,v);
   }
  }
 }
 function redraw(){if(!dead&&!doc.hidden&&visible&&!playing&&!repaint)repaint=raf(picture)}
 function refresh(){read();sync();redraw();}
 function onTick(now){
  ticker=0;
  if(dead||!playing||!visible||doc.hidden||host.closest('[hidden]')){pause();return}
  if(last)t=clamp(t+clamp((now-last)/1000,0,.09),0,end);
  last=now;read();sync();picture();
  if(t>=end||modelError){pause();announce(modelError?'模型停止。':'播放结束。模型时间 '+sec(t));return}
  ticker=raf(onTick);
 }
 function pause(){
  playing=false;last=0;if(ticker)cancel(ticker);ticker=0;
  if(frame)sync();redraw();
 }
 function stop(){
  if(ticker)cancel(ticker);if(repaint)cancel(repaint);ticker=repaint=0;
  playing=false;last=0;
 }
 function seek(value,spoken){
  pause();t=clamp(number(value,t),0,end);refresh();if(spoken)announceTime();
 }
 function setDistance(value,spoken){
  pause();distance=clamp(number(value,distance),min,max);refresh();
  if(spoken)announce('探测器乙距离 '+dist(distance)+'，预计首次收光 '+sec(arrivalTime)+'。');
 }
 for(const range of [distanceInput,quick]){
  listen(range,'input',()=>setDistance(+range.value,false));
  listen(range,'change',()=>setDistance(+range.value,true));
 }
 listen(timeInput,'input',()=>seek(+timeInput.value,false));
 listen(timeInput,'change',announceTime);
 listen(play,'click',()=>{
  if(playing){pause();announce('已暂停。模型时间 '+sec(t));return}
  if(pref?.matches||dead||modelError)return;
  if(t>=end){t=0;refresh()}
  if(repaint)cancel(repaint);repaint=0;playing=true;last=0;sync();ticker=raf(onTick);announce('开始播放。');
 });
 listen(step,'click',()=>seek(Number((t+dt).toFixed(9)),true));
 listen(reset,'click',()=>{pause();t=0;distance=startDistance;index=context&&!pref?.matches?0:1;refresh();announce('实验已复位。')});
 listen(viewButton,'click',()=>{
  index=(index+1)%VIEWS.length;sync();if(playing)picture();else redraw();
  announce('镜头切换为'+currentView().label+'。距离、时间和预计到达时间都不变。');
 });
 listen(canvas,'contextlost',ev=>{ev.preventDefault();context=null;fallback();redraw();announce('已切换为静态图形。实验读数不变。')});
 listen(canvas,'contextrestored',()=>{try{context=canvas.getContext('2d',{alpha:true})}catch{}fallback();redraw()});
 listen(doc,'visibilitychange',()=>{if(doc.hidden)pause();else redraw()});
 listen(w,'pagehide',pause);
 if(pref?.addEventListener)listen(pref,'change',()=>{if(pref.matches){pause();index=1;}sync();redraw()});
 if(typeof w.ResizeObserver==='function'){resize=new w.ResizeObserver(redraw);resize.observe(canvas.parentElement??canvas);}
 else listen(w,'resize',redraw,{passive:true});
 if(typeof w.IntersectionObserver==='function'){
  intersection=new w.IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting??true;if(!visible){pause()}else redraw()});
  intersection.observe(host);
 }
 for(const c of [distanceInput,timeInput,quick,step,reset,viewButton])if(c)c.disabled=false;
 const dispose=()=>{
  if(dead)return;dead=true;stop();resize?.disconnect();intersection?.disconnect();clean.forEach(off=>off());
  svg?.remove();mounted.delete(host);if(current===dispose)current=null;
 };
 dispose.pause=pause;
 dispose.getState=()=>({
  t,distance,angle:currentView().label,angleId:currentView().id,playing,arrival:arrivalTime,
  arrived:Number.isFinite(arrivalTime)&&t>=arrivalTime,events:frame.events.slice(),metrics:frame.metrics.map(v=>({...v})),renderMode:drawMode
 });
 mounted.set(host,dispose);current=dispose;refresh();return dispose;
}
const api={mount,getState:()=>current?.getState()??null,pause:()=>current?.pause()};
root.LandauHomeObservatory=Object.freeze(api);
const boot=()=>{const host=DOC?.getElementById('homeObservatory');if(host)mount(host)};
if(DOC?.readyState==='loading')DOC.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})(globalThis);
