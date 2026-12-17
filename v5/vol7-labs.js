/* Vol VII: clocks, light turning points, horizon-regular charts, comoving separation. */
(function(root){
'use strict';
const mint='#9fe8d9',gold='#ffd281',axis='#88a3c0',violet='#c5acff';
const fmt=n=>String(Number(n.toFixed(4))),xy=p=>p.map(fmt).join(' ');
const line=(a,b,c=axis,w=1)=>'<path d="M '+xy(a)+' L '+xy(b)+'" fill="none" stroke="'+c+'" stroke-width="'+w+'"/>';
const trace=(p,c,w=2)=>'<polyline points="'+p.map(xy).join(' ')+'" fill="none" stroke="'+c+'" stroke-width="'+w+'"/>';
const star=(p,c,r=5)=>'<circle cx="'+fmt(p[0])+'" cy="'+fmt(p[1])+'" r="'+r+'" fill="'+c+'"/>';
const range=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const add=(p,tag,label)=>{const e=p.ownerDocument.createElement(tag);if(label)e.textContent=label;p.append(e);return e;};
function panel(host,title,caption){
 const e=host.ownerDocument.createElement('section');e.className='v5ExtraLab v5Vol2Extra v5Vol7Extra';e.setAttribute('aria-label',title);
 add(e,'h4',title);add(e,'p',caption);const ctrl=add(e,'div');ctrl.className='v5ClassMoves';
 const svg=e.ownerDocument.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 520 230');svg.setAttribute('aria-hidden','true');e.append(svg);
 const out=add(e,'output');out.dataset.plainMath='';out.setAttribute('aria-live','polite');host.after(e);return {ctrl,svg,out};
}
function slider(p,name,min,max,value,fn){
 const e=add(add(p,'label',name),'input');Object.assign(e,{type:'range',min,max,value,step:1});e.addEventListener('input',()=>fn(+e.value));return e;
}
function button(p,name,fn){const e=add(p,'button',name);e.type='button';e.addEventListener('click',fn);return e;}
const lapse=r=>Math.sqrt(1-1/r);
const red=(emitter,observer)=>lapse(emitter)/lapse(observer);
const V=r=>(1-2/r)/(r*r),limit=3*Math.sqrt(3);
function turning(b){
 if(b<=limit+1e-10)return b<limit-1e-10?null:3;
 let a=3,z=Math.max(10,b);
 for(let i=0;i<58;i++){const m=(a+z)/2;if(V(m)>1/(b*b))a=m;else z=m;}
 return (a+z)/2;
}
function drop(r){
 const s=1/Math.sqrt(r);
 return {reg:1/(1+s),fall:-s,old:r>1?1/(1-1/r):null,K:r**-6};
}
const separation=(a,chi1,chi2)=>a*Math.abs(chi2-chi1);
const mounts={
 'L6-14':host=>{
  const {ctrl,svg,out}=panel(host,'互换发射与接收两只静止钟','只取视界外的静止观察者。金色是发射钟、青色是接收钟；频率比要把这个次序写在分子与分母上。');
  let e=2,o=4,er,or;
  function paint(){
   const X=r=>62+105*(r-1),Y=a=>180-124*a;
   svg.innerHTML=line([62,180],[493,180])+line([62,45],[62,187])+trace(range(120,i=>{const r=1+4*i/119;return [X(r),Y(lapse(r))];}),violet)+line([X(e),180],[X(e),Y(lapse(e))],gold,3)+star([X(e),Y(lapse(e))],gold)+line([X(o),180],[X(o),Y(lapse(o))],mint,3)+star([X(o),Y(lapse(o))],mint);
   const q=red(e,o);out.textContent='发射 '+fmt(e)+'rₛ · 接收 '+fmt(o)+'rₛ · ν接收/ν发射='+fmt(q)+'。'+(q<1-1e-10?'红移。':q>1+1e-10?'蓝移。':'无引力频移。');
  }
  er=slider(ctrl,'发射半径（以十分之一个视界半径计）',11,50,20,u=>{e=u/10;paint()});
  or=slider(ctrl,'接收半径（以十分之一个视界半径计）',11,50,40,u=>{o=u/10;paint()});
  button(ctrl,'互换发射与接收',()=>{[e,o]=[o,e];er.value=e*10;or.value=o*10;paint()});paint();
 },
 'L6-15':host=>{
  const {ctrl,svg,out}=panel(host,'让一束光在势垒前转向，或越过势峰','用 M 作长度单位，假定光从无穷远入射。这里画的是径向能量条件，不把这条图线假装成天空中的光路。');
  let b=6,bx;
  function paint(){
   const X=r=>44+55*(r-2),Y=v=>181-3030*v;
   const level=1/(b*b),point=turning(b),peak=Y(1/27);
   svg.innerHTML=line([44,181],[478,181])+line([44,26],[44,185])+trace(range(130,i=>{const r=2+7.6*i/129;return [X(r),Y(V(r))];}),mint,3)+line([X(3),peak],[X(3),181],violet)+line([44,Math.max(20,Y(level))],[477,Math.max(20,Y(level))],gold,2)+(point?star([X(point),Y(level)],gold):'');
   out.textContent='冲击参数 b='+fmt(b)+'M · '+(point==null?'无外部转折：光可被捕获。':point===3?'临界：可渐近接近 3M 的不稳定光子圆轨道。':'外侧转折半径 '+fmt(point)+'M，随后可散射。');
  }
  bx=slider(ctrl,'冲击参数（十分之一 M）',40,90,60,v=>{b=v/10;bx.removeAttribute('aria-valuetext');paint()});
  button(ctrl,'对准临界 3√3M',()=>{b=limit;bx.value=52;bx.setAttribute('aria-valuetext','3√3M，精确临界');paint()});paint();
 },
 'L6-16':host=>{
  const {ctrl,svg,out}=panel(host,'一条坠落线，两套时间标签','从静止无穷远径向下落；只比较同一探针在每个事件的时间导数和曲率。旧 Schwarzschild t 的外部公式不能作为内部静钟。');
  let r=1;
  function paint(){
   const X=s=>46+179*(s-.65),y=v=>192-37*Math.min(v,4.3);
   const q=drop(r),R=X(r);
   svg.innerHTML=line([46,192],[481,192])+line([X(1),29],[X(1),194],violet,2)+trace(range(151,i=>{const s=.65+2.3*i/150;return [X(s),y(drop(s).reg)];}),mint,3)+trace(range(115,i=>{const s=1.02+1.93*i/114;return [X(s),y(drop(s).old)];}),gold,2)+line([R,34],[R,196],axis)+star([R,y(q.reg)],mint)+(q.old==null?'':star([R,y(q.old)],gold));
   out.textContent='r='+fmt(r)+'rₛ · 入射坐标 dv/dτ='+fmt(q.reg)+' · 曲率平方比 '+fmt(q.K)+'。'+(q.old==null?'旧外部时间公式不适用该档。':'外部 dt/dτ='+fmt(q.old)+'（纵轴高值会截到图顶）。');
  }
  slider(ctrl,'探针面积半径（百分之一个视界半径）',65,290,100,raw=>{r=raw/100;paint()});paint();
 },
 'L6-18':host=>{
  const {ctrl,svg,out}=panel(host,'坐标网格没动，星系之间的尺为什么变长？','在平坦 FRW 上只看同一宇宙时刻的切片。星系的共动网格标签不变，尺度因子改变观测到的同片固有距离。');
  let a=1,d=2,cam=-.45;
  function paint(){
   const P=(x,y)=>[252+31*(x*Math.cos(cam)-y*Math.sin(cam)),108+15*(x*Math.sin(cam)+y*Math.cos(cam))];
   let sheet='';for(let i=-3;i<=3;i++)sheet+=line(P(a*i,-3*a),P(a*i,3*a))+line(P(-3*a,a*i),P(3*a,a*i));
   const l=P(-d*a/2,0),r=P(d*a/2,0);
   svg.innerHTML=sheet+line(l,r,violet,3)+star(l,mint)+star(r,gold);
   out.textContent='尺度因子 '+fmt(a)+' · 共动距离 '+d+' · 同片固有距离 '+fmt(separation(a,0,d))+'。此图不把两端的同时读数当作望远镜的接收时间。';
  }
  slider(ctrl,'尺度因子（十分之一）',5,20,10,v=>{a=v/10;paint()});
  slider(ctrl,'两星系的共动间距',1,5,2,v=>{d=v;paint()});
  button(ctrl,'旋转视角',()=>{cam+=Math.PI/10;paint()});paint();
 }
};
root.LandauVol7Lab=Object.freeze({mount:(key,host)=>mounts[key]?.(host),red,turning,drop,separation,V});
})(globalThis);
