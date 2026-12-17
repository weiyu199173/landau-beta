/* Continuous, scroll-coupled home scene. Never moves the scroll position, changes geometry or owns the foreground. */
(function(root){
'use strict';
if(root.LandauHomeJourney)return;
const SCENES=Object.freeze(['black-hole','moon','comet','rings','binary','neutron-star','pillars','lens','galaxy']);
const LEGACY=Object.freeze(['black-hole','neutron-star','pillars','rings','galaxy','afterglow']);
const NINE_SHOTS=[
 // [start/end overscan, start/end x in vw, start/end y in vh]
 [1,1.19,0,-2.2,0,-1.2],    // approach the black-hole rim
 [1.204,1.103,2.9,1.0,3.5,-1.7],    // rise and pull back from the Moon
 [1.096,1.143,-3.4,3.35,-2.0,1.9],  // cross diagonally with the comet
 [1.106,1.222,3.55,-3.4,.6,-1.7],   // skim across the ring plane
 [1.152,1.191,1.7,-1.8,2.7,-2.3],   // open the vertical separation
 [1.11,1.169,-2.6,1.0,-1.9,1.7],    // bend into the light beam
 [1.1,1.237,2.05,-2.1,.6,-.3],      // push into stellar dust
 [1.19,1.14,-2.9,1.75,.8,-1.45],    // follow the curved edge
 [1.237,1.105,1.5,-1.25,-.7,1.35]   // pull back to the final wide shot
];
const NINE_WINDOWS=[[.20,.79],[.28,.79],[.19,.76],[.25,.84],[.19,.80],[.21,.83],[.20,.78],[.16,.85]];
const EPS=.0001,clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),mix=(a,b,k)=>a+(b-a)*k;
const smooth=(n,a,b)=>{const x=clamp((n-a)/(b-a));return x*x*(3-2*x)};
const LEGACY_CAMERAS=[
 // Each control is [chapter phase, zoom, horizontal viewport %, vertical viewport %].
 [[0,1.035,0,0],[1.15,1.13,-1.4,-.7],[2.27,1.245,-4.4,-2.2]],
 [[.6,1.19,4.4,1.1],[1.98,1.095,1.1,.15],[2.84,1.14,-1.45,-.72],[4.28,1.235,-3.25,-1.9]],
 [[1.38,1.19,4.55,1.5],[2.39,1.105,1.65,.3],[3.76,1.17,-.5,-.55],[5,1.225,-1.8,-1.3]],
 [[2.30,1.186,4.1,1.05],[3.13,1.102,1.02,.12],[4.45,1.19,-2.7,-1.22]],
 [[3.32,1.19,3.9,1.1],[4.23,1.112,1.12,.35],[5,1.18,-1.4,-1.18]],
 [[4.24,1.13,2.7,.92],[5,1.205,-.66,-.39]]
];
function interpolate(anchors,y){
 if(!anchors.length)return 0;
 if(y<=anchors[0].y)return anchors[0].phase;
 for(let i=1;i<anchors.length;i++){
  const a=anchors[i-1],b=anchors[i];
  if(y<=b.y)return mix(a.phase,b.phase,clamp((y-a.y)/Math.max(1,b.y-a.y)));
 }
 return anchors.at(-1).phase;
}
function desired(phase,reduced=false,count=SCENES.length){
 // A chapter owns its arrival, then two neighboring plates overlap for 60% of the leg.
 // Exact chapter phases 0…8 are pure holds, independent of chapter height.
 const timing=count===SCENES.length?NINE_WINDOWS.map(([a,b],i)=>[i+a,i+b]):count<=3?[[.74,2.18],[2.48,4.28]]:[[.24,1.18],[1.25,2.20],[2.29,3.23],[3.29,4.24],[4.31,5]];
 const w=[1];
 for(let i=0;i<count-1;i++){
  const k=smooth(phase,...timing[i]);for(let j=0;j<w.length;j++)w[j]*=1-k;w.push(k);
 }
 if(!reduced)return w;
 const top=w.indexOf(Math.max(...w));return w.map((_,i)=>i===top?1:0);
}
function camera(index,phase,edition=SCENES.length){
 if(edition===SCENES.length){
  const [z0,z1,x0,x1,y0,y1]=NINE_SHOTS[index]??NINE_SHOTS[0];
  const k=smooth(phase,Math.max(0,index-1),index+1);
  // Overscan from 1.045+ covers a ~3.7vw move even on a narrow viewport.
  return {zoom:mix(z0,z1,k),x:mix(x0,x1,k),y:mix(y0,y1,k)};
 }
 const table=LEGACY_CAMERAS[index]??LEGACY_CAMERAS[0];let a=table[0],b=table[0];
 if(phase>=table.at(-1)[0])a=b=table.at(-1);
 else for(let i=1;i<table.length;i++){if(phase<=table[i][0]){a=table[i-1];b=table[i];break}}
 const k=a===b?0:smooth(phase,a[0],b[0]);
 return {zoom:mix(a[1],b[1],k),x:mix(a[2],b[2],k),y:mix(a[3],b[3],k)};
}
function allocate(w,ready,admit){
 const result=w.map(()=>0);
 for(let i=0;i<w.length;i++){
  if(!w[i])continue;
  const self=ready[i]?admit[i]:0;
  result[i]+=w[i]*self;
  if(self>=1)continue;
  // Prefer a completed preceding shot while an image warms or fails. Never fill the gap with black.
  let other=-1;
  for(let j=i-1;j>=0;j--)if(ready[j]&&admit[j]>0){other=j;break}
  if(other<0)for(let j=i+1;j<ready.length;j++)if(ready[j]&&admit[j]>0){other=j;break}
  if(other<0&&ready[i])other=i;
  if(other>=0)result[other]+=w[i]*(1-self);
 }
 const sum=result.reduce((a,b)=>a+b,0);
 return sum>EPS?result.map(x=>x/sum):result;
}
function alphas(weights){
 const a=weights.map(()=>0);let remaining=1;
 // CSS paints front-to-back in reverse order. An opaque lower layer avoids the midpoint loss of two half-opacity images.
 for(let i=weights.length-1;i>=0;i--){
  a[i]=remaining>1e-12?clamp(weights[i]/remaining):0;
  remaining=Math.max(0,remaining-weights[i]);
 }
 return a;
}
let mounted=null;
function mount(home){
 if(!home?.ownerDocument)return null;
 if(mounted?.home===home)return mounted.dispose;
 mounted?.dispose();
 const doc=home.ownerDocument,w=doc.defaultView??root;
 const sky=home.querySelector('.journey-sky');if(!sky)return null;
 const toggle=home.querySelector('#filmMotion'),dock=doc.getElementById('filmMotionDock');
 const storeKey='landau.v5.stillSky';let stillMode=false;
 try{stillMode=w.sessionStorage?.getItem(storeKey)==='true'}catch{}
 const find=id=>sky.querySelector('[data-journey-scene="'+id+'"]');
 const frameNodes=[...home.querySelectorAll('[data-frame]')];
 const nine=frameNodes.some(el=>el.getAttribute('data-frame')==='09')||!!find('moon');
 const order=nine?SCENES:LEGACY,layers=order.map(find);
 if(nine&&layers.filter(Boolean).length<2)return null;
 if(!nine){while(layers.length>3&&!layers.at(-1))layers.pop();if(!layers.slice(0,3).every(Boolean))return null}
 const scenes=order.slice(0,layers.length),endPhase=scenes.length-1,opening=()=>scenes.map((_,i)=>i===0?1:0);
 const seen=new Set();
 const frames=frameNodes.map(el=>({el,phase:Number(el.getAttribute('data-frame'))-1})).filter(o=>{
  if(!Number.isInteger(o.phase)||o.phase<0||o.phase>endPhase||seen.has(o.phase))return false;
  seen.add(o.phase);return true;
 }).sort((a,b)=>a.phase-b.phase);
 if(frames.length<2)return null;
 const media=w.matchMedia?.('(prefers-reduced-motion: reduce)'),forced=w.matchMedia?.('(forced-colors: active)');
 const now=()=>w.performance?.now?.()??Date.now();
 const request=w.requestAnimationFrame?.bind(w)??(cb=>w.setTimeout(()=>cb(now()),16));
 const cancel=w.cancelAnimationFrame?.bind(w)??w.clearTimeout.bind(w);
 const off=[],states=layers.map(layer=>({ready:false,failed:!layer,since:0}));
 const older=new WeakMap();
 const release=doc.querySelector('meta[name=landau-release]')?.content;
 function usePoster(layer){
  const img=layer?.querySelector('img[data-aperture-src]');
  if(!img||img.hasAttribute('src'))return;
  const url=path=>path.split('?')[0]+(release?'?release='+release:'');
  const source=layer.querySelector('source[data-aperture-srcset]');
  if(source)source.srcset=url(source.dataset.apertureSrcset);
  img.src=url(img.dataset.apertureSrc);
 }

 let disposed=false,raf=0,dirty=true,observer=null,visibility=null,anchors=[],viewport=0,nativeHeight=0,nativeWidth=0,inView=true;
 let value={phase:0,progress:0,chapter:'01',weights:opening(),scene:scenes[0],mode:'static'};
 const listen=(el,type,callback,opts)=>{if(!el)return;el.addEventListener(type,callback,opts);off.push(()=>el.removeEventListener(type,callback,opts));};
 const attr=(el,k,v)=>{const s=String(v);if(el.getAttribute(k)!==s)el.setAttribute(k,s)};
 function css(el,key,val){
  let p=older.get(el);if(!p){p={};older.set(el,p)}
  if(p[key]!==val){el.style.setProperty(key,val);p[key]=val}
 }
 function size(force=false){
  const vw=doc.documentElement.clientWidth||w.innerWidth,vh=doc.documentElement.clientHeight||w.innerHeight;
  if(force||!viewport||Math.abs(vw-nativeWidth)>1||Math.abs(vh-nativeHeight)>82){
   nativeWidth=vw;nativeHeight=vh;viewport=vh;dirty=true;
  }
 }
 function measure(scroll){
  size();
  const homeRect=home.getBoundingClientRect(),top=scroll+homeRect.top,bottom=scroll+homeRect.bottom;
  anchors=frames.map(({el,phase},i)=>{
   const r=el.getBoundingClientRect();
   let y=scroll+r.top+(nine?Math.min(r.height*.48,viewport*.56):(i===0?Math.min(r.height*.27,viewport*.34):Math.min(r.height*.42,viewport*.62)));
   if(i===0)y=nine?top+viewport*.54:Math.min(y,top+viewport*.49);
   // The last shot must be reachable even when the closer is shorter than one viewport.
   if(nine&&i===frames.length-1&&Number.isFinite(bottom))y=Math.min(y,Math.max(top,bottom-viewport)+viewport*.54);
   return {phase,y};
  });
  for(let i=1;i<anchors.length;i++)anchors[i].y=Math.max(anchors[i-1].y+1,anchors[i].y);
  dirty=false;
 }
 function schedule(){
  if(!raf&&!disposed&&!doc.hidden&&inView&&!home.hidden)raf=request(paint);
 }
 function paint(time){
  raf=0;if(disposed||doc.hidden||home.hidden||!inView)return;
  const scroll=w.scrollY||doc.documentElement.scrollTop||0;
  if(dirty)measure(scroll);
  const phase=clamp(interpolate(anchors,scroll+viewport*.54),0,endPhase),reduced=!!media?.matches||stillMode;
  if(phase>.32){
   const a=Math.floor(phase),b=Math.ceil(phase);
   for(let i=Math.max(0,a-1);i<=Math.min(endPhase,b+1);i++)usePoster(layers[i]);
  }
  const target=desired(phase,reduced,scenes.length),ready=states.map(x=>x.ready);
  const stamp=Number.isFinite(time)?time:now();
  const admit=states.map(x=>!x.ready?0:reduced||x.since===0?1:smooth(stamp-x.since,0,220));
  // Until the opening poster can render, leave the underlying V5 intro intact.
  const usable=!forced?.matches&&(ready[0]||(states[0].failed&&phase>=(nine ? .80 : 1.14)&&ready.some(Boolean)));
  const weights=usable?allocate(target,ready,admit):opening();
  const opacity=alphas(weights),dominant=weights.indexOf(Math.max(...weights));
  const chapter=String(Math.min(scenes.length,Math.floor(phase+.5)+1)).padStart(2,'0');
  const mode=usable?(reduced?'reduced':'continuous'):'static';
  value={phase,progress:phase/endPhase,chapter,weights,scene:scenes[dominant],mode};
  const label=media?.matches?'系统低动态已开启':stillMode?'恢复流动镜头':'改用静态观览';
  if(toggle){
   if(toggle.textContent!==label)toggle.textContent=label;
   attr(toggle,"title",label);
   attr(toggle,'aria-pressed',reduced);if(toggle.disabled!==!!media?.matches)toggle.disabled=!!media?.matches;
  }
  if(dock){
   const hide=phase<.55||!usable||!!media?.matches;
   if(dock.hidden!==hide&&!(hide&&doc.activeElement===dock))dock.hidden=hide;
   attr(dock,'aria-label',label);attr(dock,'title',label);attr(dock,'aria-pressed',reduced);
   if(dock.disabled!==!!media?.matches)dock.disabled=!!media?.matches;
  }
  attr(home,'data-journey-mode',mode);attr(home,'data-journey-ready',usable);
  attr(home,'data-journey-scene',value.scene);
  attr(sky,'data-journey-chapter',chapter);
  css(sky,'--journey-progress',(phase/endPhase).toFixed(5));
  if(usable)css(home,'--journey-hero-alpha',reduced?'0':(1-smooth(phase,.01,.82)).toFixed(4));
  else css(home,'--journey-hero-alpha','1');
  for(const [i,layer] of layers.entries()){
   if(!layer)continue;
   const cam=reduced?{zoom:1.07,x:0,y:0}:camera(i,phase,scenes.length);
   css(layer,'--journey-stack',String(i));
   css(layer,'--journey-opacity',(ready[i]?opacity[i]:0).toFixed(4));
   css(layer,'--journey-zoom',cam.zoom.toFixed(5));
   css(layer,'--journey-x',cam.x.toFixed(4)+'vw');
   css(layer,'--journey-y',cam.y.toFixed(4)+'vh');
   attr(layer,'data-journey-visible',usable&&ready[i]&&opacity[i]>EPS);
  }
  if(usable&&!reduced&&target.some((weight,i)=>weight>EPS&&ready[i]&&admit[i]<1))schedule();
 }
 function updateGeometry(){dirty=true;schedule()}
 for(const [i,layer] of layers.entries()){
  if(!layer)continue;
  const image=layer.matches('img')?layer:layer.querySelector('img');
  if(!image){states[i].ready=true;continue} // CSS poster or a root-authored native SVG.
  if(image.complete&&image.naturalWidth>0)states[i].ready=true;
  // A picture's selected portrait/landscape source can change even after the first load.
  listen(image,'load',()=>{
   states[i].since=states[i].ready?0:now();states[i].ready=true;states[i].failed=false;
   layer.removeAttribute('data-journey-image-error');schedule();
  });
  listen(image,'error',()=>{states[i].ready=false;states[i].failed=true;attr(layer,'data-journey-image-error','true');schedule()});
  if(image.complete&&image.getAttribute('src')&&!image.naturalWidth)states[i].failed=true;
 }
 const toggleMotion=()=>{stillMode=!stillMode;try{w.sessionStorage?.setItem(storeKey,String(stillMode))}catch{}updateGeometry()};
 listen(toggle,'click',toggleMotion);
 listen(dock,'click',toggleMotion);
 listen(dock,'blur',schedule);
 listen(w,'scroll',schedule,{passive:true});
 listen(w,'resize',()=>{size();schedule()},{passive:true});
 listen(w,'orientationchange',()=>{size(true);schedule()},{passive:true});
 listen(w,'hashchange',updateGeometry);
 listen(w,'pageshow',updateGeometry);
 listen(doc,'visibilitychange',()=>{if(doc.hidden&&raf){cancel(raf);raf=0}else updateGeometry()});
 if(media?.addEventListener)listen(media,'change',updateGeometry);
 if(forced?.addEventListener)listen(forced,'change',updateGeometry);
 if(typeof w.ResizeObserver==='function'){observer=new w.ResizeObserver(updateGeometry);for(const {el} of frames)observer.observe(el);}
 if(typeof w.IntersectionObserver==='function'){
  visibility=new w.IntersectionObserver(entries=>{inView=entries[0]?.isIntersecting??true;
   if(inView)updateGeometry();else if(raf){cancel(raf);raf=0}
  });
  visibility.observe(home);
 }
 const getState=()=>({...value,scenes:scenes.slice(),weights:value.weights.slice(),ready:states.map(s=>s.ready)});
 const dispose=()=>{
  if(disposed)return;disposed=true;if(raf)cancel(raf);observer?.disconnect();visibility?.disconnect();off.forEach(fn=>fn());
  home.removeAttribute('data-journey-mode');home.removeAttribute('data-journey-scene');home.removeAttribute('data-journey-ready');if(dock)dock.hidden=true;
  if(mounted?.home===home)mounted=null;
 };
 mounted={home,dispose,getState};size(true);schedule();return dispose;
}
root.LandauHomeJourney=Object.freeze({mount,getState:()=>mounted?.getState()??null,interpolate,desired,camera,alphas,allocate});
const boot=()=>mount(root.document?.getElementById('home'));
if(root.document?.readyState==='loading')root.document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})(globalThis);
