/* Landau V5: a local, data-driven spatiotemporal player. Physics state never depends on projection or input device. */
(function(root){
'use strict';
const mounted=new WeakMap(),NS='http://www.w3.org/2000/svg',D=Math.PI/180;
let uid=0;
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const finite=(x)=>typeof x==='number'&&Number.isFinite(x);
const vector=x=>Array.isArray(x)&&x.length===3&&x.every(finite);
const checked=(x,fallback)=>finite(+x)&&String(x).trim()!==''?+x:fallback;
function describe(model){
 if(!model||typeof model.sample!=='function')throw new TypeError('缺少时空模型');
 const duration=model.duration,step=model.step;
 if(!finite(duration)||!finite(step)||duration<=0||step<=0||step>duration)throw new RangeError('模型时间范围无效');
 const found=new Set(),params=[];
 for(const p of model.params??[]){
  if(!/^[A-Za-z][\w-]*$/.test(p.id)||found.has(p.id)||![p.min,p.max,p.step,p.value].every(finite)||p.min>=p.max||p.step<=0||p.value<p.min||p.value>p.max)throw new RangeError('物理参数范围无效');
  found.add(p.id);params.push(p);
 }
 return {duration,step,params};
}
function sceneParts(input){
 if(!input||!Array.isArray(input.metrics))throw new TypeError('模型没有可读数据');
 const lines=(Array.isArray(input.lines)?input.lines:[]).slice(0,1000).filter(o=>Array.isArray(o?.points)).map(line=>({...line,points:line.points.slice(0,1600).filter(vector)})).filter(line=>line.points.length>1);
 const points=(Array.isArray(input.points)?input.points:[]).slice(0,1000).filter(o=>vector(o?.at));
 const faces=(Array.isArray(input.faces)?input.faces:[]).slice(0,120).filter(o=>Array.isArray(o?.points)).map(o=>({...o,points:o.points.slice(0,16).filter(vector)})).filter(o=>o.points.length>=3);
 return {lines,points,faces,metrics:input.metrics.slice(0,80),events:(Array.isArray(input.events)?input.events:[]).slice(0,24).map(String)};
}
function bounds(frame,known){
 let min,max;
 if(known&&vector(known.min)&&vector(known.max)&&known.min.every((n,i)=>n<=known.max[i])){
  min=known.min;max=known.max;
 }else{
  min=[Infinity,Infinity,Infinity];max=[-Infinity,-Infinity,-Infinity];
  const include=p=>p.forEach((v,i)=>{min[i]=Math.min(min[i],v);max[i]=Math.max(max[i],v)});
  for(const l of frame?.lines??[])for(const p of l.points)include(p);
  for(const p of frame?.points??[])include(p.at);
  if(!vector(min)){min=[-1,-1,-1];max=[1,1,1]}
 }
 const center=min.map((n,i)=>n/2+max[i]/2),radius=Math.max(.01,Math.hypot(...max.map((n,i)=>(n-min[i])/2)));
 return {center,radius:finite(radius)?radius:1};
}
function project(at,view,fit,width,height){
 const q=at.map((n,i)=>(n-fit.center[i])/fit.radius);
 const yaw=checked(view.yaw,0)*D,pitch=checked(view.pitch,0)*D;
 const cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(pitch),sx=Math.sin(pitch);
 const x=q[0]*cy-q[2]*sy,z=q[0]*sy+q[2]*cy;
 const y=q[1]*cx-z*sx,depth=q[1]*sx+z*cx;
 const scale=Math.min(width,height)*.39*clamp(checked(view.zoom,1),.4,2.5);
 const perspective=view.mode==='front'?1:4/Math.max(.55,4-depth);
 return [width/2+x*scale*perspective,height/2-y*scale*perspective,depth];
}
function number(n,max=6){
 if(typeof n==='string')return n;
 if(!finite(n))return '—';
 if(n===0)return '0';
 return String(Number(n.toPrecision(max))).replace('e+','e');
}
function mount(host,input){
 if(!host?.ownerDocument)throw new TypeError('需要实验容器');
 const model=typeof input==='string'?root.LandauSpacetimeModels?.[input]:input;
 const {duration,step,params}=describe(model);
 const timeScale=finite(model.timeDisplayScale)&&model.timeDisplayScale>0?model.timeDisplayScale:1;
 const timeUnit=String(model.timeDisplayUnit??'s'),playback=finite(model.playbackDuration)&&model.playbackDuration>0?model.playbackDuration:duration;
 const displayTime=n=>number(n*timeScale)+' '+timeUnit;
 mounted.get(host)?.();
 const d=host.ownerDocument,w=d.defaultView??root,pref=w.matchMedia?.('(prefers-reduced-motion: reduce)');
 const token='landau-stp-'+(++uid)+'-',cleaners=[];
 const element=(tag,text='',className='')=>{const e=d.createElement(tag);if(text)e.textContent=text;if(className)e.className=className;return e};
 const listen=(el,event,fn,opts)=>{el.addEventListener(event,fn,opts);cleaners.push(()=>el.removeEventListener(event,fn,opts));};
 const label=(title,target)=>{const l=element('label',title);l.htmlFor=target.id;return l};
 const button=(text,fn,style='')=>{const b=element('button',text,style);b.type='button';listen(b,'click',fn);return b};
 const range=(name,min,max,step,value)=>{const i=element('input');i.type='range';i.id=token+name;i.min=min;i.max=max;i.step=step;i.value=value;return i};
 const select=(name,choices)=>{const s=element('select');s.id=token+name;for(const [value,title] of choices){const o=element('option',title);o.value=value;s.append(o)}return s};
 const heading=element('h3',model.title??'时空实验');heading.id=token+'title';
 const region=element('section','','stp');region.setAttribute('aria-labelledby',heading.id);
 const intro=element('div','','stpIntro');intro.append(heading);
 if(model.hypothesis)intro.append(element('p',model.hypothesis));
 if(model.prediction){const prompt=element('p','','stpPrompt');prompt.append(element('b','先猜一猜　'),d.createTextNode(String(model.prediction)));intro.append(prompt)}
 const board=element('div','','stpBoard');board.id=token+'board';
 const art=element('div','','stpArt');art.setAttribute('aria-hidden','true');
 const canvas=element('canvas');art.append(canvas);
 const svg=d.createElementNS(NS,'svg');svg.setAttribute('class','stpSVG');svg.setAttribute('viewBox','0 0 680 380');svg.hidden=true;art.append(svg);board.append(art);
 const badge=element('span','','stpBadge');badge.setAttribute('aria-hidden','true');board.append(badge);
 const modeLabel=element('p','','stpModeNote');
 const summary=element('p','','stpSummary'),live=element('div','','stpSrOnly');live.setAttribute('role','status');
 const controls=element('div','','stpControls'),clock=element('fieldset','','stpClock');
 clock.append(element('legend','模型时间'));
 const commands=element('div','','stpCommands');
 const firstView={yaw:clamp(checked(model.initialView?.yaw,31),-180,180),pitch:clamp(checked(model.initialView?.pitch,20),-80,80),zoom:clamp(checked(model.initialView?.zoom,1),.4,2.5)};
 const state={time:0,rate:1,params:Object.create(null),camera:{...firstView,mode:'perspective'}};
 const paramRows=[];
 let disposed=false,playing=false,visible=true,last=0,playFrame=0,viewFrame=0,frame,fit,context=null,resize,vision,drag=null,modelError='',eventStamp='',reference=null;
 params.forEach(p=>{state.params[p.id]=p.value});
 try{context=canvas.getContext('2d',{alpha:true})}catch{}
 if(pref?.matches||!context)state.camera.mode='front';
 const makeMetric=(metricData)=>[String(metricData?.label??'读数'),number(metricData?.value),String(metricData?.unit??'')];
 function announce(text){live.textContent=text}
 function evaluate(){
  try{frame=sceneParts(model.sample(state.time,Object.freeze({...state.params})));modelError=''}
  catch{frame={lines:[],points:[],faces:[],metrics:[],events:[]};modelError='当前参数下模型没有可读结果。请试试时间归零或恢复物理量。'}
 }
 evaluate();fit=bounds(frame,model.bounds);
 const play=button('播放',()=>{
  if(playing){pause(true);return}
  if(pref?.matches){announce('低动态模式下，请使用单步或时间滑条。');return}
  if(state.time>=duration)seek(0,false);
  playing=true;refreshClock();requestTick();announce('开始播放。')
 },'stpPrimary');
 const prev=button('后退一步',()=>seek(state.time-step)),next=button('前进一步',()=>seek(state.time+step));
 const zero=button('时间归零',()=>seek(0));
 commands.append(play,prev,next,zero);
 const cursor=range('time',0,duration*timeScale,'any',0),time=element('output');time.htmlFor=cursor.id;time.setAttribute('aria-live','off');
 const timeLabel=label('时间轴（'+timeUnit+'）',cursor);timeLabel.append(time);
 const speed=select('rate',[['0.25','0.25×'],['0.5','0.5×'],['1','1×'],['2','2×']]);speed.value='1';
 const exact=element('input');exact.type='number';exact.inputMode='decimal';exact.id=token+'exact';exact.min=0;exact.max=duration*timeScale;exact.step='any';exact.value=0;
 const timeRow=element('div','','stpTimeRow');timeRow.append(label('跳到时刻（'+timeUnit+'）',exact),exact,label('播放倍率',speed),speed);
 clock.append(commands,timeLabel,cursor,timeRow);
 if(playback!==duration)clock.append(element('p','为便于观察，1× 用约 '+number(playback)+' 秒播放全程；时间轴显示物理时间。','stpScale'));
 const modelBox=element('fieldset','','stpModel');modelBox.append(element('legend','物理量'));
 for(const p of params){
  const row=element('div','','stpParameter'),i=range('p-'+p.id,p.min,p.max,p.step,p.value),n=element('output');
  n.htmlFor=i.id;n.setAttribute('aria-live','off');
  const l=label(String(p.label??p.id)+(p.unit?'（'+p.unit+'）':''),i);l.append(n);
  row.append(l,i);modelBox.append(row);paramRows.push({p,i,n});
  listen(i,'input',()=>{pause();state.params[p.id]=clamp(checked(i.value,p.value),p.min,p.max);update()});
  listen(i,'change',()=>announce(l.firstChild.textContent+' '+n.textContent));
 }
 if(params.length)modelBox.append(button('恢复物理量',()=>{
  pause();for(const p of params)state.params[p.id]=p.value;update();announce('已恢复物理量；模型时间和视角没有改变。');
 }));
 else modelBox.append(element('p','这是固定条件的模型，可以观察不同时间。'));
 const cameras=element('fieldset','','stpCamera');cameras.append(element('legend','视角（不改变物理量）'));
 const mode=select('mode',[['perspective','三维透视'],['front','正视图'],['data','只看读数']]);mode.value=state.camera.mode;
 if(!context)mode.options[0].disabled=true;
 const modes=element('div','','stpViewModes');modes.append(label('显示方式',mode),mode);
 const orientation=element('div','','stpOrientation');
 const cameraRows=[
  {key:'yaw',title:'水平旋转',unit:'°',input:range('yaw',-180,180,1,31)},
  {key:'pitch',title:'仰俯角',unit:'°',input:range('pitch',-80,80,1,20)},
  {key:'zoom',title:'画面缩放',unit:'×',input:range('zoom',.4,2.5,.05,1)}
 ];
 for(const c of cameraRows){const row=element('div'),l=label(c.title,c.input);c.output=element('output');c.output.htmlFor=c.input.id;c.output.setAttribute('aria-live','off');l.append(c.output);row.append(l,c.input);orientation.append(row);
  listen(c.input,'input',()=>{state.camera[c.key]=+c.input.value;changedView()});
 }
 modes.append(button('恢复视角',()=>{
  Object.assign(state.camera,firstView);changedView();announce('已恢复视角，模型参数没有改变。');
 }));
 cameras.append(modes,orientation);
 const read=element('div','','stpRead'),readTitle=element('h4','实时读数');read.append(readTitle);
 const metricList=element('dl','','stpMetrics'),events=element('ul','','stpEvents');read.append(metricList,events,summary);
 const compare=element('div','','stpCompare'),refOutput=element('p','','stpRef'),refMetrics=element('dl','','stpMetrics');
 const capture=button('定格当前读数用于对照',()=>{reference={t:state.time,values:frame.metrics.map(makeMetric),params:{...state.params}};showReference();announce('已定格 '+displayTime(reference.t)+' 的读数。')});
 const remove=button('清除定格',()=>{reference=null;showReference();capture.focus();announce('已清除定格读数。')});
 compare.append(capture,remove,refOutput,refMetrics);read.append(compare);
 function showReference(){
  remove.hidden=!reference;refOutput.hidden=!reference;refMetrics.hidden=!reference;
  if(!reference){refOutput.textContent='';refMetrics.replaceChildren();return}
  refOutput.textContent='定格时刻：'+displayTime(reference.t)+(params.length?'；'+params.map(p=>String(p.label??p.id)+' '+number(reference.params[p.id])+(p.unit?' '+p.unit:'')).join('，'):'');
  refMetrics.replaceChildren(...reference.values.map(([name,value,unit])=>{const row=element('div');row.append(element('dt',name),element('dd',value+(unit?' '+unit:'')));return row}));
 }
 const tab=element('details','','stpCoordinates'),tabTitle=element('summary','三维坐标表');tab.append(tabTitle);
 const t=element('table'),head=element('thead'),tr=element('tr'),body=element('tbody');
 ['可测位置',...(Array.isArray(model.axisLabels)&&model.axisLabels.length===3?model.axisLabels:['x','y','z'])].forEach((a,i)=>{const h=element('th',String(a)+(i&&model.spaceUnit?' ('+model.spaceUnit+')':''));h.scope='col';tr.append(h)});
 head.append(tr);t.append(head,body);tab.append(t);read.append(tab);
 if(model.limits){const note=element('details','','stpLimits');note.append(element('summary','模型假设与适用边界'),element('p',model.limits));read.append(note)}
 controls.append(clock,modelBox,cameras);region.append(intro,board,modeLabel,controls,read,live);host.append(region);
 function refreshClock(){
  play.textContent=playing?'暂停':'播放';play.setAttribute('aria-pressed',String(playing));play.disabled=!!pref?.matches;
  if(pref?.matches)play.title='系统已减少动态效果；单步和时间轴可用。';else play.removeAttribute('title');
  cursor.value=state.time*timeScale;cursor.setAttribute('aria-valuetext',displayTime(state.time));time.textContent=displayTime(state.time)+' / '+displayTime(duration);
  if(d.activeElement!==exact)exact.value=Number((state.time*timeScale).toPrecision(9));speed.disabled=!!pref?.matches;
  prev.disabled=state.time<=step*1e-8;next.disabled=state.time>=duration-step*1e-8;
 }
 function syncParameters(){for(const {p,i,n} of paramRows){const value=state.params[p.id];i.value=value;n.textContent=number(value)+(p.unit?' '+p.unit:'');i.setAttribute('aria-valuetext',n.textContent)}}
 function rect(){
  const r=board.getBoundingClientRect(),width=Math.max(1,r.width||680),height=Math.max(1,r.height||380);
  return [width,height];
 }
 function pictureItems(width,height){
  const c=state.camera,view=c.mode==='front'?{...c,yaw:0,pitch:0,zoom:1,mode:'front'}:c;
  const pos=(at)=>project(at,view,fit,width,height);
  const edges=[];
  for(const line of frame.lines){
   for(let n=1;n<line.points.length;n++){
    if(edges.length>=3600)break;
    const a=pos(line.points[n-1]),b=pos(line.points[n]);
    if(a.every(finite)&&b.every(finite))edges.push({a,b,depth:(a[2]+b[2])/2,style:line});
   }
  }
  edges.sort((a,b)=>a.depth-b.depth);
  const faces=frame.faces.map(f=>({color:f.color,xy:f.points.map(pos)})).filter(f=>f.xy.every(q=>q.every(finite)));
  faces.sort((a,b)=>a.xy.reduce((n,p)=>n+p[2],0)/a.xy.length-b.xy.reduce((n,p)=>n+p[2],0)/b.xy.length);
  return {edges,faces,points:frame.points.map(p=>({...p,xy:pos(p.at)})).filter(p=>p.xy.every(finite)).sort((a,b)=>a.xy[2]-b.xy[2])};
 }
 function svgPicture(){
  const {edges,faces,points}=pictureItems(680,380),fragment=d.createDocumentFragment();
  for(const {xy,color} of faces){
   const shape=d.createElementNS(NS,'polygon');shape.setAttribute('points',xy.map(p=>p.slice(0,2).join(',')).join(' '));shape.setAttribute('fill',color??'#84a6cc1a');fragment.append(shape);
  }
  for(const {a,b,style} of edges){
   const l=d.createElementNS(NS,'line');l.setAttribute('x1',a[0]);l.setAttribute('y1',a[1]);l.setAttribute('x2',b[0]);l.setAttribute('y2',b[1]);
   l.setAttribute('stroke',style.color??'#83e8df');l.setAttribute('stroke-width',clamp(checked(style.width,2),1,6));if(style.dashed)l.setAttribute('stroke-dasharray','6 5');fragment.append(l);
  }
  for(const {xy,color,radius,label} of points){
   const c=d.createElementNS(NS,'circle');c.setAttribute('cx',xy[0]);c.setAttribute('cy',xy[1]);c.setAttribute('r',clamp(checked(radius,4),2,9));c.setAttribute('fill',color??'#ffda97');fragment.append(c);
   if(label){const x=d.createElementNS(NS,'text');x.setAttribute('x',xy[0]+8);x.setAttribute('y',xy[1]-8);x.setAttribute('fill','#effbff');x.setAttribute('font-size','15');x.textContent=label;fragment.append(x)}
  }
  svg.replaceChildren(fragment);
 }
 function paint(){
  viewFrame=0;
  if(disposed||!frame||state.camera.mode==='data'||modelError)return;
  if(!context){svgPicture();return}
  const [width,height]=rect(),dpr=clamp(w.devicePixelRatio||1,1,2);
  const px=Math.round(width*dpr),py=Math.round(height*dpr);
  if(canvas.width!==px||canvas.height!==py){canvas.width=px;canvas.height=py}
  const ctx=context;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);
  ctx.lineCap='round';ctx.lineJoin='round';
  const {edges,faces,points}=pictureItems(width,height);
  for(const {xy,color} of faces){
   ctx.fillStyle=color??'#84a6cc1a';ctx.beginPath();
   xy.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();
  }
  for(const {a,b,style,depth} of edges){
   ctx.strokeStyle=style.color??'#83e8df';
   ctx.globalAlpha=state.camera.mode==='front'?1:clamp(.78+depth*.13,.46,1);
   ctx.lineWidth=clamp(checked(style.width,2.1),.7,7);ctx.setLineDash(style.dashed?[6,5]:[]);
   ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();
  }
  ctx.setLineDash([]);ctx.globalAlpha=1;
  ctx.font='600 '+(width<380?12:13)+'px system-ui';
  const labels=[];
  for(const {xy,color,radius,label} of points){
   const [x,y]=xy;ctx.fillStyle=color??'#ffda97';ctx.beginPath();ctx.arc(x,y,clamp(checked(radius,4.2),1.5,11),0,Math.PI*2);ctx.fill();
   if(label&&x>=0&&y>=0&&x<=width&&y<=height){const s=String(label),measure=ctx.measureText(s).width,left=clamp(x+9,3,Math.max(3,width-measure-3));
    const possible=[-10,20,-28,40,-49,60].map(p=>clamp(y+p,16,height-5));
    const top=possible.find(py=>!labels.some(b=>Math.abs(b.top-py)<15&&left<b.right&&left+measure>b.left));
    if(top==null)continue;
    labels.push({left,right:left+measure,top});
    if(Math.abs(top-y)>18){ctx.strokeStyle=color??'#7cd6e7';ctx.globalAlpha=.65;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(left-2,top-5);ctx.stroke();ctx.globalAlpha=1}
    ctx.strokeStyle='#061623';ctx.lineWidth=3;ctx.strokeText(s,left,top);ctx.fillStyle='#f0fbff';ctx.fillText(s,left,top);}
  }
 }
 function requestPaint(){
  if(!viewFrame&&!disposed&&!playing&&!d.hidden&&visible)viewFrame=w.requestAnimationFrame(paint);
 }
 function updateRows(){
  const data=frame.metrics.map(makeMetric);
  if(metricList.children.length!==data.length)metricList.replaceChildren(...data.map(()=>{const row=element('div');row.append(element('dt'),element('dd'));return row}));
  data.forEach(([name,v,u],i)=>{
   const [dt,dd]=metricList.children[i].children,s=v+(u?' '+u:'');
   if(dt.textContent!==name)dt.textContent=name;if(dd.textContent!==s)dd.textContent=s;
  });
  const key=frame.events.join('\n');if(key!==eventStamp){eventStamp=key;events.replaceChildren(...frame.events.map(s=>element('li',s)))}
  events.hidden=!frame.events.length;
  const details=modelError||(!context&&state.camera.mode==='front'?'三维画布不可用，已使用静态正视图；读数不变。':pref?.matches?'已开启低动态模式。可拖动时间轴或单步核对。':'');
  if(summary.textContent!==details)summary.textContent=details;
  if(tab.open){
   const coordinates=frame.points.filter(p=>p.label).slice(0,18);
   body.replaceChildren(...coordinates.map(p=>{const line=element('tr');line.append(element('td',String(p.label)),...p.at.map(x=>element('td',number(x))));return line}));
  }
 }
 function changedView(){
  const value=state.camera.mode;board.hidden=value==='data';
  canvas.hidden=value==='data'||!context;svg.hidden=value==='data'||!!context;
  mode.options[0].disabled=!context;
  orientation.hidden=value!=='perspective';
  mode.value=value;
  badge.textContent=value==='perspective'?'透视投影　/　X·Y·Z':'正视投影　/　X·Y';
  modeLabel.textContent=(value==='perspective'?'转动视角观察三维关系；物理坐标、距离和时间不受影响。':value==='front'?'正视图沿 z 轴观察，使用和三维视角相同的模型状态。':'画面已隐藏；模型计时、物理量和读数仍可使用。')+(model.coordinateNote?' '+model.coordinateNote:'');
  for(const c of cameraRows){c.input.value=state.camera[c.key];c.output.textContent=number(state.camera[c.key])+c.unit;c.input.setAttribute('aria-valuetext',c.output.textContent)}
  updateRows();requestPaint();
 }
 function update(){evaluate();refreshClock();syncParameters();updateRows();requestPaint();}
 function seek(value,message=true){
  pause();state.time=clamp(checked(value,state.time),0,duration);update();
  if(message)announce('模型时间 '+displayTime(state.time)+(frame.metrics.length?'，'+makeMetric(frame.metrics[0]).filter(Boolean).join(' '):'。'));
 }
 function tick(now){
  playFrame=0;
  if(!playing||disposed||!visible||d.hidden){last=0;return}
  if(last)state.time=clamp(state.time+clamp((now-last)/1000,0,.075)*state.rate*duration/playback,0,duration);
  last=now;evaluate();refreshClock();updateRows();paint();
  if(modelError||state.time>=duration){pause();announce(modelError||'播放结束，模型时间 '+displayTime(state.time));return}
  requestTick();
 }
 function requestTick(){if(playing&&!playFrame&&visible&&!d.hidden&&!disposed)playFrame=w.requestAnimationFrame(tick)}
 function pause(message=false){
  playing=false;last=0;if(playFrame)w.cancelAnimationFrame(playFrame);playFrame=0;refreshClock();
  if(message)announce('已暂停，模型时间 '+displayTime(state.time));
 }
 listen(cursor,'input',()=>seek(+cursor.value/timeScale,false));listen(cursor,'change',()=>announce('模型时间 '+displayTime(state.time)));
 const seekExact=()=>{const value=checked(exact.value,state.time*timeScale);seek(value/timeScale);exact.value=Number((state.time*timeScale).toPrecision(9))};
 listen(exact,'change',seekExact);listen(exact,'keydown',e=>{if(e.key==='Enter')seekExact()});
 listen(speed,'change',()=>{state.rate=+speed.value;last=0});
 listen(mode,'change',()=>{state.camera.mode=mode.value;changedView()});
 listen(tab,'toggle',updateRows);
 listen(canvas,'contextlost',event=>{event.preventDefault();context=null;if(state.camera.mode==='perspective')state.camera.mode='front';changedView();announce('画布暂不可用，已保留正视图和读数。')});
 listen(canvas,'contextrestored',()=>{try{context=canvas.getContext('2d')}catch{}changedView()});
 listen(board,'pointerdown',e=>{
  if(e.pointerType==='touch'||state.camera.mode!=='perspective'||e.button!==0)return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:state.camera.yaw,pitch:state.camera.pitch};
  board.setPointerCapture?.(e.pointerId);
 });
 listen(board,'pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const wrap=a=>((a+180)%360+360)%360-180;
  state.camera.yaw=wrap(drag.yaw+(e.clientX-drag.x)*.45);
  state.camera.pitch=clamp(drag.pitch+(e.clientY-drag.y)*.4,-80,80);changedView();
 });
 const endDrag=()=>{drag=null};
 for(const evt of ['pointerup','pointercancel','lostpointercapture'])listen(board,evt,endDrag);
 listen(d,'visibilitychange',()=>{if(d.hidden){pause();if(viewFrame)w.cancelAnimationFrame(viewFrame);viewFrame=0}else requestPaint()});
 if(pref?.addEventListener)listen(pref,'change',()=>{if(pref.matches){pause();if(state.camera.mode==='perspective')state.camera.mode='front'}changedView();refreshClock()});
 if(typeof w.ResizeObserver==='function'){resize=new w.ResizeObserver(requestPaint);resize.observe(board)}else listen(w,'resize',requestPaint);
 if(typeof w.IntersectionObserver==='function'){
  vision=new w.IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting??true;if(!visible){pause();if(viewFrame)w.cancelAnimationFrame(viewFrame);viewFrame=0}else requestPaint()});vision.observe(host);
 }
 function dispose(){
  if(disposed)return;pause();disposed=true;if(viewFrame)w.cancelAnimationFrame(viewFrame);resize?.disconnect();vision?.disconnect();
  for(const off of cleaners)off();region.remove();if(mounted.get(host)===dispose)mounted.delete(host);
 }
 dispose.pause=()=>pause();
 dispose.getState=()=>({time:state.time,playing,params:{...state.params},camera:{...state.camera},metrics:frame.metrics.map(m=>({...m}))});
 mounted.set(host,dispose);showReference();update();changedView();
 return dispose;
}
root.LandauSpacetime=Object.freeze({mount,project,bounds,describe,sceneParts});
})(globalThis);
