/* Landau V5 deep-space visual layer.
 * Native links and static posters work before this script; the glow never receives pointer events. */
(function(root){
'use strict';
const doc=root.document;if(!doc||root.LandauSceneSystem)return;
const CARD='[data-v5-card],#home .card,#home .reel,#home .cineShot,#home .atlasView,#home .v5Wave,#results .result,#me .nextUp,#me .meRow,#me .week,#me .trail a,#paper .lab,#paper .objective,#paper .coursePlate,#paper .v5-worksheet,#paper .v5-sectionCheck,#right .insight,.cover .toc-item,.cover .toc-ch';
const SCENE='[data-v5-scene],.cover .premiere,.premiere';
const PALETTE=['moon','amber','coral','nebula','orbit','aurora','gold','violet'];
const quietSelector='#paper .objective,#paper .v5-worksheet,#paper .v5-sectionCheck,#right .insight,#me .trail a,.cover .toc-ch';
const gliding='#home .card,#home .reel,#home .cineShot,#home .atlasView,#me .nextUp';
const mm=q=>root.matchMedia?.(q)||{matches:true};
const normal=mm('(prefers-reduced-motion: no-preference)'),fine=mm('(hover: hover) and (pointer: fine)');
const cards=new WeakSet(),scenes=new WeakSet(),activeScenes=new Set(),frames=new Set();
const valid=['orbit','amber','nebula','quiet','deep'];
let glide=null,point=null,raf=0,scrollDirty=false,observer=null,mutations=null;
function mood(card){
 if(card.matches(quietSelector))return 'quiet';
 const f=card.getAttribute('data-film')??card.closest('[data-film]')?.getAttribute('data-film');
 if(f!=null&&/^[0-7]$/.test(f))return PALETTE[Number(f)];
 return valid.includes(card.getAttribute('data-v5-card'))?card.getAttribute('data-v5-card'):'orbit';
}
function ornament(node,kind){
 const el=doc.createElement('span');el.className='v5Scene'+kind;
 el.setAttribute('aria-hidden','true');node.append(el);return el;
}
function decorate(node){
 if(cards.has(node))return;cards.add(node);
 if(!node.hasAttribute('data-v5-card'))node.setAttribute('data-v5-card',mood(node));
 node.setAttribute('data-v5-tone',mood(node));
 if(node.matches(gliding)&&!node.hasAttribute('data-v5-glide'))node.setAttribute('data-v5-glide','');
 // Treat text-only/frequent rows as real first-class surfaces, not tiny GPU scenes.
 if(node.getAttribute('data-v5-tone')!=='quiet')ornament(node,'Sheen');
}
function scene(node){
 if(scenes.has(node))return;scenes.add(node);
 if(!node.hasAttribute('data-v5-scene'))node.setAttribute('data-v5-scene','deep');
 if(node.matches('.premiere')){
  const n=doc.body.getAttribute('data-v5-volume');
  if(n!=null&&/^[0-7]$/.test(n))node.setAttribute('data-film',n);
  if(!node.hasAttribute('data-v5-depth'))node.setAttribute('data-v5-depth','');
 }
 if(node.hasAttribute('data-v5-depth')&&node!==doc.body){
  ornament(node,'Depth');
  if(observer)observer.observe(node);
  frames.add(node);
 }
}
function find(node){
 if(node?.nodeType!==1||node.matches?.('canvas,svg,.katex,.v5SceneSheen,.v5SceneDepth'))return;
 if(node.matches(SCENE))scene(node);
 if(node.matches(CARD))decorate(node);
 node.querySelectorAll(SCENE).forEach(scene);
 node.querySelectorAll(CARD).forEach(decorate);
}
function canMotion(){return normal.matches&&!doc.hidden&&!doc.body.classList.contains('pauseSpace')}
function stopGlide(){
 if(glide){glide.style.removeProperty('--v5-glide-x');glide.style.removeProperty('--v5-glide-y');glide.removeAttribute('data-v5-hover')}
 glide=null;point=null;
}
function schedule(){
 if(!raf&&!doc.hidden&&root.requestAnimationFrame)raf=root.requestAnimationFrame(paint);
}
function paint(){
 raf=0;
 if(!canMotion())return;
 if(glide&&point&&glide.isConnected){
  const rect=glide.getBoundingClientRect();
  if(rect.width&&rect.height){
   const ratio=(v)=>Math.max(-.5,Math.min(.5,v-.5));
   glide.style.setProperty('--v5-glide-x',Math.round(ratio((point[0]-rect.left)/rect.width)*14)+'px');
   glide.style.setProperty('--v5-glide-y',Math.round(ratio((point[1]-rect.top)/rect.height)*10)+'px');
  }
  point=null;
 }
 if(scrollDirty){
  scrollDirty=false;
  const vh=Math.max(1,root.innerHeight);
  for(const node of activeScenes){
   if(!node.isConnected){activeScenes.delete(node);observer?.unobserve(node);frames.delete(node);continue}
   const rect=node.getBoundingClientRect(),center=rect.top+rect.height/2;
   const offset=Math.round(Math.max(-1,Math.min(1,(vh/2-center)/vh))*18);
   node.style.setProperty('--v5-depth-y',offset+'px');
  }
 }
}
function pendingDepth(){
 if(activeScenes.size&&canMotion()){scrollDirty=true;schedule()}
}
function stopMotion(){
 stopGlide();
 if(raf){root.cancelAnimationFrame?.(raf);raf=0}
 for(const node of activeScenes)node.style.removeProperty('--v5-depth-y');
}
function mount(){
 if(typeof root.IntersectionObserver==='function')observer=new root.IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
   if(isIntersecting)activeScenes.add(target);
   else{activeScenes.delete(target);target.style.removeProperty('--v5-depth-y')}
  }
  pendingDepth();
 },{rootMargin:'40px'});
 find(doc.body);
 if(typeof root.MutationObserver==='function'){
  mutations=new root.MutationObserver(records=>{
   for(const rec of records){
    for(const node of rec.addedNodes)find(node);
    // Off-route scene nodes can be replaced at any time. Release any strong reference.
    if(rec.removedNodes.length)for(const frame of frames)if(!frame.isConnected){observer?.unobserve(frame);activeScenes.delete(frame);frames.delete(frame)}
   }
  });
  mutations.observe(doc.body,{childList:true,subtree:true});
 }
 doc.addEventListener('pointermove',event=>{
  if(!fine.matches||event.pointerType==='touch'||!canMotion())return;
  const card=event.target.closest?.('[data-v5-glide][data-v5-card]');
  if(card!==glide){stopGlide();glide=card||null;glide?.setAttribute('data-v5-hover','')}
  if(glide){point=[event.clientX,event.clientY];schedule()}
 },{passive:true});
 doc.addEventListener('pointerout',event=>{if(glide&&!glide.contains(event.relatedTarget))stopGlide()},{passive:true});
 root.addEventListener('scroll',pendingDepth,{passive:true});
 root.addEventListener('resize',pendingDepth,{passive:true});
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)stopMotion();else pendingDepth()});
 normal.addEventListener?.('change',()=>{if(!normal.matches)stopMotion();else pendingDepth()});
 fine.addEventListener?.('change',()=>{if(!fine.matches)stopGlide()});
 root.addEventListener('pagehide',stopMotion);
}
root.LandauSceneSystem=Object.freeze({refresh:(node=doc.body)=>{if(node)find(node)}});
if(doc.body)mount();else doc.addEventListener('DOMContentLoaded',mount,{once:true});
})(globalThis);
