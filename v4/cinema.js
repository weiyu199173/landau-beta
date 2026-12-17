// One procedural plate per volume, reused at different focal lengths.
// Render only on approach. Scroll and motion run on compositor layers.
(()=>{
 const cache=new Map();
 const colours=[[100,180,250],[248,162,81],[249,103,69],[114,137,252],[93,221,255],[47,215,175],[249,149,67],[187,124,244]];
 function scene(index){
  if(cache.has(index))return cache.get(index);
  const plate=document.createElement('canvas'),w=plate.width=960,h=plate.height=440;
  const ctx=plate.getContext('2d');if(!ctx)return;
  const pixels=ctx.createImageData(w,h),out=pixels.data;
  let seed=6701+index*997;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const grain=Float32Array.from({length:65536},random);
  function noise(x,y){
   let i=Math.floor(x),j=Math.floor(y),k=(i+j*256)&65535,u=x-i,v=y-j;
   u=u*u*(3-2*u);v=v*v*(3-2*v);
   return (1-v)*((1-u)*grain[k]+u*grain[k+1&65535])+v*((1-u)*grain[k+256&65535]+u*grain[k+257&65535]);
  }
  const rgb=colours[index],{sqrt,exp,abs,max,min}=Math;
  const radius=[299,121,142,122,217,327,102,162][index];
  const cx=[639,625,628,601,727,680,607,626][index],cy=[396,214,211,200,267,395,203,223][index];
  const tilt=[.18,-.24,.29,.42,-.32,.1,-.18,-.44][index];
  for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++){
   const x=(i-cx)/radius,y=(j-cy)/radius,r=sqrt(x*x+y*y),d=abs(r-1);
   const a=x-y*tilt,b=y+x*tilt;
   const cloud=noise(i*.005,j*.007)*.48+noise(i*.017,j*.017)*.28+noise(i*.048,j*.047)*.16+noise(i*.14,j*.13)*.08;
   let dust=cloud**3*exp(-abs((j-200+(i-480)*tilt)/111+cloud*2-1))*1.7;
   let light=exp(-d*5)*.27+exp(-d*42)*.63+exp(-d*210)*1.9;
   let hot=0;
   if(r<1){
    const z=sqrt(1-r*r),sun=max(0,-x*.55-y*.74-z*.56);
    const clouds=noise(x*9+cloud*3,b*44+z*4+cloud*6);
    dust=(.05+sun*(.28+clouds*.4+cloud*cloud))*(index===6?0:1);
    light*=exp(-d*14);
   }
   light*=max(.08,.6-.47*x-.65*y);
   if([1,3,6,7].includes(index)){
    const ring=sqrt(a*a+b*b*(index===6?45:15));
    if(r>=1||b>0){
     const arc=exp(-abs(ring-1.7)*3.7)*(.12+noise(ring*115,index)**3)*min(1,max(0,(ring-1.19)*20));
     light+=arc*(index===6?2.4:1.25);
     hot+=arc*.35;
    }
    if(index===6)light+=exp(-d*19)*1.3+exp(-abs(b)*49)*exp(-abs(a)*.86)*(r>=1?1:0);
   }
   const dx=x+.6,dy=y+.8;
   hot+=.014/(dx*dx+dy*dy+.005)+exp(-abs(dy)*240-abs(dx)*1.2)*.6;
   const speck=random()*4;
   for(let channel=0;channel<3;channel++)out[k++]=[4,9,19][channel]+speck+rgb[channel]*(dust+light)+hot*[255,219,163][channel]+light*light*32;
   out[k++]=255;
  }
  ctx.putImageData(pixels,0,0);
  for(let n=0;n<1050;n++){
   let x=w*random(),y=h*random();if(Math.hypot(x-cx,y-cy)<radius)continue;
   const power=random()**9;
   ctx.fillStyle='rgba(225,242,255,'+(.24+.76*power)+')';
   ctx.beginPath();ctx.arc(x,y,.44+power*1.1,0,7);ctx.fill();
   if(power>.91){ctx.fillRect(x-5,y,10,.65);ctx.fillRect(x,y-5,.65,10)}
  }
  cache.set(index,plate);return plate;
 }
 function draw(el){
  const i=Number(el.dataset.film);
  if(!el.isConnected||!colours[i]||el.closest('#home.journey-home'))return;
  const source=scene(i);if(!source)return;
  const small=el.matches('.toc-item,.result');
  const canvas=document.createElement('canvas');
  canvas.className='filmPlate';canvas.setAttribute('aria-hidden','true');
  const take=Number(el.dataset.take||0);
  canvas.width=small?320:960;canvas.height=small?148:440;
  const ctx=canvas.getContext('2d'),zoom=1+(take%5)*.061;if(!ctx)return;
  const w=960/zoom,h=440/zoom;
  ctx.drawImage(source,(960-w)*.66,(440-h)*(take%4)/4,w,h,0,0,canvas.width,canvas.height);
  el.querySelector('.filmPlate')?.remove();el.prepend(canvas);
 }
 // Individual plates are static; bound CPU work instead of rendering a whole scroll group at once.
 if(typeof IntersectionObserver!=='function'||typeof MutationObserver!=='function')return;
 const still=matchMedia('(prefers-reduced-motion: reduce)'),queue=new Set();
 let scheduled=false;
 function pump(){
  if(scheduled||document.hidden||!queue.size)return;
  scheduled=true;
  const later=window.requestIdleCallback?fn=>window.requestIdleCallback(fn,{timeout:260}):fn=>setTimeout(fn,48);
  later(()=>{
   scheduled=false;
   if(document.hidden)return;
   const el=queue.values().next().value;
   if(el){queue.delete(el);if(!still.matches||!el.matches('.reel,.trailer,.backdrop'))draw(el);}
   pump();
  });
 }
 const observer=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
   if(isIntersecting){queue.add(target);observer.unobserve(target)}
  }
  pump();
 },{rootMargin:'120px'});
 document.addEventListener('visibilitychange',pump);
 function find(node){
  if(node.nodeType!==1||node.matches('canvas,svg,.katex'))return;
  if(node.matches('[data-film]')&&!node.closest('#home.journey-home'))observer.observe(node);
  node.querySelectorAll('[data-film]').forEach(e=>{if(!e.closest('#home.journey-home'))observer.observe(e);});
 }
 find(document.body);
 new MutationObserver(records=>{
  for(const r of records){
   if(r.type==='attributes'){if(!r.target.closest('#home.journey-home'))observer.observe(r.target);}
   else for(const node of r.addedNodes)find(node);
  }
 }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-film']});
})();
