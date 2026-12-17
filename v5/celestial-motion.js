/* Decorative astronomy. The journey remains the sole owner of scene selection, opacity and scrolling. */
(function(root){
'use strict';
if(root.LandauCelestialMotion)return;
const CUES={
 'black-hole':['accretion',18,0], moon:['lunar-limb',9,0], comet:['twin-tails',8,1],
 rings:['ring-plane',9,0], binary:['barycentre',25,0], 'neutron-star':['opposed-beams',12,1],
 pillars:['stellar-depth',5,0], lens:['arc-pairs',22,1], galaxy:['spiral-sheen',17,1]
};
const CUTS=['bend','fragments','skim','split','beacon','veil','arc','retreat'];
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
let running=null;
function mount(home){
 if(!home?.ownerDocument)return null;
 if(running?.home===home)return running.dispose;
 running?.dispose();
 const doc=home.ownerDocument,w=doc.defaultView??root,sky=home.querySelector('.journey-sky');
 if(!sky)return null;
 const layers=[...sky.querySelectorAll('.journey-layer[data-journey-scene]')].filter(layer=>CUES[layer.getAttribute('data-journey-scene')]);
 if(!layers.length)return null;
 const media=w.matchMedia?.('(prefers-reduced-motion: reduce)'),forced=w.matchMedia?.('(forced-colors: active)');
 const off=[],memo=new WeakMap();let queued=0,dead=false,visible=true,io,mo,last=null;
 const add=(node,name,fn,opts)=>{node?.addEventListener?.(name,fn,opts);off.push(()=>node?.removeEventListener?.(name,fn,opts));};
 const attr=(node,key,value)=>{value=String(value);if(node.getAttribute(key)!==value)node.setAttribute(key,value);};
 const css=(node,key,value)=>{let map=memo.get(node);if(!map){map={};memo.set(node,map)}if(map[key]!==value){map[key]=value;node.style.setProperty(key,value);}};
 const art=layers.map((node)=>{
  const id=node.getAttribute('data-journey-scene'),[cue,arc,left]=CUES[id],effect=doc.createElement('span');
  effect.className='celestial-effect';effect.setAttribute('aria-hidden','true');
  for(const part of ['wake','tracer','companion']){const x=doc.createElement('i');x.className='celestial-'+part;effect.append(x)}
  node.append(effect);attr(node,'data-celestial-cue',cue);return {node,id,cue,arc,left,effect};
 });
 const wash=doc.createElement('span');wash.className='celestial-dissolve';wash.setAttribute('aria-hidden','true');sky.append(wash);
 function paint(){
  queued=0;if(dead)return;
  const state=w.LandauHomeJourney?.getState?.(),mode=state?.mode??home.getAttribute('data-journey-mode');
  const readOnly=!state||mode!=='continuous'||!!media?.matches||!!forced?.matches||doc.hidden||home.hidden||!visible;
  const id=state?.scene??'black-hole',ids=state?.scenes??art.map(a=>a.id),weights=state?.weights??ids.map(x=>x===id?1:0);
  const phase=Number.isFinite(state?.phase)?state.phase:0;
  let left=0;let highest=0;
  for(const a of art){
   const index=ids.indexOf(a.id),weight=weights[index]??0;left+=weight*a.left;highest=Math.max(highest,weight);
   const turn=readOnly?0:clamp((phase-index)*1.25,-1,1),dominant=id===a.id;
   attr(a.node,'data-celestial-dominant',dominant);
   css(a.node,'--cel-turn',(turn*a.arc).toFixed(3)+'deg');
   css(a.node,'--cel-flow',(turn*17).toFixed(3)+'%');
   css(a.node,'--cel-rise',(turn*7).toFixed(3)+'%');
   css(a.node,'--cel-force',(.52+weight*.48).toFixed(4));
  }
  left=clamp(left);const bridge=readOnly?0:clamp((1-highest)*.46,0,.23);
  const step=Math.floor(phase),cut=CUTS[step]??'retreat',fraction=phase-step;
  attr(sky,'data-celestial-cut',cut);
  css(home,'--cel-cut-travel',((fraction-.5)*36).toFixed(2)+'%');
  css(home,'--cel-cut-angle',((fraction-.5)*28).toFixed(2)+'deg');
  attr(home,'data-celestial-motion',readOnly?'static':'continuous');attr(home,'data-celestial-active',id);
  css(home,'--cel-matte-left',(.76-.61*left).toFixed(4));css(home,'--cel-matte-left-mid',(.51-.38*left).toFixed(4));
  css(home,'--cel-matte-right',(.19+.53*left).toFixed(4));css(home,'--cel-matte-right-mid',(.12+.34*left).toFixed(4));
  css(home,'--cel-dissolve',bridge.toFixed(4));css(home,'--cel-center',(66-28*left).toFixed(2)+'%');
  last={scene:id,cue:CUES[id]?.[0]??null,mode:readOnly?'static':'continuous',leftWeight:left,bridge,cut};
 }
 function schedule(){if(!queued&&!dead)queued=w.requestAnimationFrame(paint)}
 add(w,'scroll',schedule,{passive:true});add(w,'resize',schedule,{passive:true});add(w,'hashchange',schedule);
 add(w,'pageshow',schedule);add(doc,'visibilitychange',schedule);add(media,'change',schedule);add(forced,'change',schedule);
 if(typeof w.IntersectionObserver==='function'){
  io=new w.IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting??true;schedule()});io.observe(home);
 }
 if(typeof w.MutationObserver==='function'){
  mo=new w.MutationObserver(schedule);
  mo.observe(home,{attributes:true,attributeFilter:['data-journey-mode','data-journey-scene','data-journey-ready','hidden']});
  mo.observe(sky,{attributes:true,attributeFilter:['data-journey-chapter','style']});
 }
 function dispose(){
  if(dead)return;dead=true;if(queued)w.cancelAnimationFrame(queued);off.forEach(fn=>fn());io?.disconnect();mo?.disconnect();
  for(const a of art){a.effect.remove();a.node.removeAttribute('data-celestial-cue');a.node.removeAttribute('data-celestial-dominant')}
  wash.remove();sky.removeAttribute('data-celestial-cut');home.removeAttribute('data-celestial-motion');home.removeAttribute('data-celestial-active');
  if(running?.home===home)running=null;
 }
 running={home,dispose,getState:()=>last?{...last}:null};schedule();return dispose;
}
root.LandauCelestialMotion=Object.freeze({mount,getState:()=>running?.getState()??null});
const start=()=>mount(root.document?.getElementById('home'));
if(root.document?.readyState==='loading')root.document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})(globalThis);
