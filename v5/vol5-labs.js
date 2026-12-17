/* Vol V: elapsed proper time, two light rays, field mixing and delayed signals. */
(function(root){
'use strict';
const tau=2*Math.PI,mint='#9ee6da',gold='#ffce77',axis='#809cbc',violet='#bda9ff';
const fmt=x=>String(Number(x.toFixed(4))),xy=p=>p.map(fmt).join(' ');
const rad=a=>a*Math.PI/180;
const count=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const line=(a,b,c=axis,w=1)=>'<path d="M '+xy(a)+' L '+xy(b)+'" stroke="'+c+'" stroke-width="'+w+'" fill="none"/>';
const trace=(pts,c)=>'<polyline points="'+pts.map(xy).join(' ')+'" fill="none" stroke="'+c+'" stroke-width="2"/>';
const dot=(a,c)=>'<circle cx="'+fmt(a[0])+'" cy="'+fmt(a[1])+'" r="4.5" fill="'+c+'"/>';
const add=(p,tag,t)=>{const e=p.ownerDocument.createElement(tag);if(t)e.textContent=t;p.append(e);return e;};
function panel(host,name,help){
 const v=host.ownerDocument.createElement('section');v.className='v5ExtraLab v5Vol2Extra v5Vol5Extra';v.setAttribute('aria-label',name);
 add(v,'h4',name);add(v,'p',help);const ctl=add(v,'div');ctl.className='v5ClassMoves';
 const svg=v.ownerDocument.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 520 232');svg.setAttribute('aria-hidden','true');v.append(svg);
 const out=add(v,'output');out.dataset.plainMath='';out.setAttribute('aria-live','polite');host.after(v);return {ctl,svg,out};
}
function slider(ctl,label,min,max,value,fn){
 const e=add(add(ctl,'label',label),'input');Object.assign(e,{type:'range',min,max,value,step:1});e.addEventListener('input',()=>fn(+e.value));return e;
}
function button(ctl,label,fn){const e=add(ctl,'button',label);e.type='button';e.addEventListener('click',fn);return e;}
const gamma=b=>1/Math.sqrt(1-b*b);
function twins(b,t){return {earth:t,traveler:t/gamma(b),far:b*t/2};}
function photons(e1,e2,a){
 const p=[e1+e2*Math.cos(a),e2*Math.sin(a)];
 return {p,energy:e1+e2,mass:2*Math.sqrt(e1*e2)*Math.abs(Math.sin(a/2))};
}
function mix(e,b,v){
 const g=gamma(v);return {e:g*(e-v*b),b:g*(b-v*e),I:b*b-e*e};
}
function retard(t,r){return {emission:t-r,arrival:t,lag:r};}
const lessons={
 'L4-09':host=>{
  const {ctl,svg,out}=panel(host,'共享起终事件，两条世界线各累积多少？','坐标取 c=1，以地面同步钟计时。金色飞船中途瞬时转向，两段速度大小相等；所示时间来自轨迹积分，不靠互相收到光来校钟。图的横纵尺度不同，不能用倾角直接读速度。');
  let b=.8,t=10;
  function paint(){
   const w=twins(b,t),P=(x,t)=>[109+42*x,195-8.2*t];
   const S=P(0,0),T=P(0,t),R=P(w.far,t/2); let art=line([35,195],[488,195])+line([109,21],[109,204]);
   art+=line(S,T,mint,4)+line(S,R,gold,3)+line(R,T,gold,3)+dot(S,violet)+dot(T,violet)+dot(R,gold);
   for(let n=1;n<6;n++){const a=t*n/6,x=b*Math.min(a,t-a);art+=dot(P(0,a),mint)+dot(P(x,a),gold);}
   svg.innerHTML=art;out.textContent='地面 '+fmt(w.earth)+' s · 飞船 '+fmt(w.traveler)+' s · 最远 '+fmt(w.far)+' 光秒。共同的返回事件让两钟可在同处直接比较。';
  }
  slider(ctl,'飞船速度（光速的百分比）',0,95,80,v=>{b=v/100;paint()});
  slider(ctl,'地面去回总时间（秒）',2,20,10,v=>{t=v;paint()});paint();
 },
 'L4-12':host=>{
  const {ctl,svg,out}=panel(host,'两束无质量的光，合起来有没有质量？','取 c=1，只计算自由光子组成的系统；改变夹角或第二束能量。中间箭头是总动量，不是第三束光。');
  let a=180,e2=1,cam=.26;
  function paint(){
   const q=photons(1,e2,rad(a)),O=[260,117],P=(x,y,z=0)=>[260+57*(x*Math.cos(cam)-y*Math.sin(cam)),117+36*(x*Math.sin(cam)+y*Math.cos(cam))-30*z];
   let grid='';
   for(let i=-3;i<=3;i++)grid+=line(P(i,-2.5),P(i,2.5),axis,.7)+line(P(-3,i/1.2),P(3,i/1.2),axis,.7);
   svg.innerHTML=grid+line(O,P(1,0),mint,4)+dot(P(1,0),mint)+line(O,P(e2*Math.cos(rad(a)),e2*Math.sin(rad(a))),gold,4)+dot(P(e2*Math.cos(rad(a)),e2*Math.sin(rad(a))),gold)+line(O,P(...q.p),violet,3)+dot(P(...q.p),violet);
   out.textContent='夹角 '+a+'° · 总能量 '+fmt(q.energy)+' · 总动量模 '+fmt(Math.hypot(...q.p))+' · 系统质量 '+fmt(q.mass)+'。每一个光子的静质量仍然是零。';
  }
  slider(ctl,'两束光夹角（度）',0,180,a,v=>{a=v;paint()});
  slider(ctl,'第二束能量（十分之一）',2,20,10,v=>{e2=v/10;paint()});
  button(ctl,'旋转观测视角',()=>{cam+=tau/12;paint()});paint();
 },
 'L4-14':host=>{
  const {ctl,svg,out}=panel(host,'让横向场混合，但不让场型改变','坐标为 +x 标准换系，归一化 c=1；只放 Eᵧ 与 B𝓏，互相垂直。电、磁同单位标度后才可画在同一张图。');
  let v=.6,e=0,b=1;
  function paint(){
   const m=mix(e,b,v),O=[259,117];
   const E=x=>[259+x*63,117],B=x=>[259,117-x*37];
   svg.innerHTML=line([35,117],[486,117])+line([259,22],[259,211])+line(O,E(m.e),gold,5)+dot(E(m.e),gold)+line(O,B(m.b),mint,5)+dot(B(m.b),mint);
   out.textContent='Eᵧ′ '+fmt(m.e)+' · B𝓏′ '+fmt(m.b)+' · 不变量 B²−E²='+fmt(m.I)+'。'+(m.I===0?'这是非零零型场；有限换系不能消掉任一种场。':m.I>0?'磁型。':'电型。');
  }
  slider(ctl,'换系速度（光速的百分比）',-80,80,60,u=>{v=u/100;paint()});
  button(ctl,'纯磁初态',()=>{e=0;b=1;paint()});
  button(ctl,'纯电初态',()=>{e=1;b=0;paint()});
  button(ctl,'等幅交叉初态',()=>{e=1;b=1;paint()});paint();
 },
 'L4-16':host=>{
  const {ctl,svg,out}=panel(host,'拨探测器位置，追出它此刻收到的旧信号','源在 x=0，光速取 1 光秒/秒。两条平行信号曲线用同一坐标时轴；感应曲线延后，不是改用另一只钟。');
  let t=10,r=4;
  function paint(){
   const q=retard(t,r),P=(t,y)=>[30+38*(t+1)/1.3, y],phase=x=>Math.sin(Math.PI*x/4);
   const curves=count(96,i=>-1+i*16/95);
   const S=P(q.emission,71-25*phase(q.emission)),T=P(t,166-25*phase(q.emission));
   svg.innerHTML=line(P(-1,71),P(15,71))+line(P(-1,166),P(15,166))+trace(curves.map(u=>P(u,71-25*phase(u))),mint)+trace(curves.map(u=>P(u,166-25*phase(u-r))),gold)+line(S,T,violet,2)+dot(S,mint)+dot(T,gold);
   out.textContent='探测时刻 '+fmt(q.arrival)+' s · 距离 '+fmt(r)+' 光秒 · 发出时刻 '+fmt(q.emission)+' s · 延迟 '+fmt(q.lag)+' s。';
  }
  slider(ctl,'探测时刻（秒）',6,13,10,v=>{t=v;paint()});slider(ctl,'源到探测器（光秒）',0,6,4,v=>{r=v;paint()});paint();
 }
};
root.LandauVol5Lab=Object.freeze({mount:(key,host)=>lessons[key]?.(host),twins,photons,mix,retard});
})(globalThis);
