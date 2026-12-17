/* Vol VI: field direction, energy bookkeeping, circular geometry and charging-gap surfaces. */
(function(root){
'use strict';
const PI=Math.PI,tau=2*PI,axis='#839db9',mint='#95ebd5',gold='#ffd080',violet='#c0a6ff';
const fmt=x=>String(Number(x.toFixed(4))),pt=a=>a.map(fmt).join(' ');
const line=(a,b,c=axis,w=1)=>'<path d="M '+pt(a)+' L '+pt(b)+'" fill="none" stroke="'+c+'" stroke-width="'+w+'"/>';
const stem=(O,a,c)=>line(O,a,c,4)+'<circle cx="'+fmt(a[0])+'" cy="'+fmt(a[1])+'" r="4.5" fill="'+c+'"/>';
const trace=(p,c,w=2)=>'<polyline points="'+p.map(pt).join(' ')+'" fill="none" stroke="'+c+'" stroke-width="'+w+'"/>';
const steps=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const add=(p,tag,s)=>{const e=p.ownerDocument.createElement(tag);if(s)e.textContent=s;p.append(e);return e;};
function lab(host,title,help){
 const e=host.ownerDocument.createElement('section');e.className='v5ExtraLab v5Vol2Extra v5Vol6Extra';e.setAttribute('aria-label',title);
 add(e,'h4',title);add(e,'p',help);const ctrl=add(e,'div');ctrl.className='v5ClassMoves';
 const svg=e.ownerDocument.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 520 230');svg.setAttribute('aria-hidden','true');e.append(svg);
 const out=add(e,'output');out.dataset.plainMath='';out.setAttribute('aria-live','polite');host.after(e);return {ctrl,svg,out};
}
function slider(ctrl,label,min,max,value,fn){
 const e=add(add(ctrl,'label',label),'input');Object.assign(e,{type:'range',min,max,value,step:1});e.addEventListener('input',()=>fn(+e.value));return e;
}
function button(ctrl,label,fn){const e=add(ctrl,'button',label);e.type='button';e.addEventListener('click',fn);return e;}
const polar=(a,delta,p)=>{
 const y=Math.cos(p),z=a*Math.cos(p+delta);
 return {E:[y,z],B:[-z,y],S:y*y+z*z};
};
const budget=(a,R)=>({intensity:a*a,absorbed:(1-R)*a*a,momentum:(1+R)*a*a});
const ring=u=>(1+u*u)**(-1.5);
const gap=(I,throughWire)=>({conducted:throughWire?I:0,displacement:throughWire?0:I,total:I});
const mounts={
 'L5-09':host=>{
  const {ctrl,svg,out}=lab(host,'波在传播，横截面里的箭头怎样旋转？','看向沿 +x 传播的真空波，图面是 y–z 横截面。同一事件的电场为金色，磁场为青色；在高斯制等幅同尺度。');
  let a=1,d=-90,p=0;
  function paint(){
   const P=(y,z)=>[258+75*y,113-75*z],O=P(0,0),w=polar(a,d*PI/180,p*PI/180);
   const envelope=steps(97,i=>P(...polar(a,d*PI/180,tau*i/96).E));
   svg.innerHTML=line([41,113],[480,113])+line([258,13],[258,213])+trace(envelope,violet)+stem(O,P(...w.E),gold)+stem(O,P(...w.B),mint);
   const phase=Math.abs(d)%180,kind=a===0||phase===0?'线偏振':a===1&&phase===90?'圆偏振':'椭圆偏振';
   out.textContent=kind+' · E=(' + w.E.map(fmt).join(', ')+') · B=('+w.B.map(fmt).join(', ')+') · 归一瞬时能流 '+fmt(w.S)+'，沿 +x 或恰为零。';
  }
  slider(ctrl,'横截面 z/y 振幅比（十分之一）',0,12,10,v=>{a=v/10;paint()});
  slider(ctrl,'两分量相差（度）',-180,180,-90,v=>{d=v;paint()});
  slider(ctrl,'当前波相位（度）',0,360,0,v=>{p=v;paint()});paint();
 },
 'L5-10':host=>{
  const {ctrl,svg,out}=lab(host,'只改反射面，分开吸收功率与受力','垂直入射、不透射的理想面。压力单位取参考强度除以 c；吸收功率用单位面积上的参考强度。');
  let a=1,R=.5;
  function paint(){
   const g=budget(a,R),P=(x,y)=>[x,188-Math.min(170,y*25)];
   svg.innerHTML=line([52,188],[475,188])+line([94,188],P(94,g.intensity),mint,28)+line([259,188],P(259,g.absorbed),gold,28)+line([420,188],P(420,g.momentum),violet,28);
   out.textContent='入射强度 '+fmt(g.intensity)+' · 吸收功率密度 '+fmt(g.absorbed)+' · 压力 '+fmt(g.momentum)+'。横向次序：入射、吸收、压力。';
  }
  slider(ctrl,'场振幅（十分之一）',0,18,10,v=>{a=v/10;paint()});slider(ctrl,'反射率（百分比）',0,100,50,v=>{R=v/100;paint()});paint();
 },
 'L5-14':host=>{
  const {ctrl,svg,out}=lab(host,'绕到圆环的侧面，看轴上磁场为何相加','青色圆环在垂直轴线上。金色标记取轴上点，紫色短箭头表示轴向磁场；转动镜头只改变投影。');
  let u=1,cam=.2;
  function paint(){
   const P=(x,y,z)=>[257+55*(x*Math.cos(cam)-y*Math.sin(cam)),113+19*(x*Math.sin(cam)+y*Math.cos(cam))-47*z];
   const circle=steps(101,i=>P(0,Math.cos(tau*i/100),Math.sin(tau*i/100)));
   const point=P(u,0,0),gain=ring(u);
   let art=line(P(-3.4,0,0),P(3.4,0,0))+trace(circle,mint,3);
   for(const t of [PI/2,-PI/2])art+=line(P(0,Math.cos(t),Math.sin(t)),point,gold,1);
   svg.innerHTML=art+stem(point,P(u+.9*gain,0,0),violet);
   out.textContent='轴向位置 z/R='+fmt(u)+' · 磁场对圆心比 '+fmt(gain)+'。两侧轴向符号相同；反转环流会使实际场全部反向。';
  }
  slider(ctrl,'轴向位置（半径的十分之一）',-30,30,10,v=>{u=v/10;paint()});
  button(ctrl,'旋转圆环视角',()=>{cam+=tau/12;paint()});paint();
 },
 'L5-15':host=>{
  const {ctrl,svg,out}=lab(host,'同一个环路，换一张跨面，磁场账会跑掉吗？','理想平行板电容缓慢充电；固定虚线环，紫线显示跨面剖面；换成截断导线或鼓进板间的曲面。数字为归一的带符号电流。');
  let I=1,wire=true;
  function paint(){
   const m=gap(I,wire),colors=I<0?violet:gold;
   const shape=wire?[[135,152],[167,125],[215,116],[271,130],[313,157]]:[[135,152],[176,170],[229,177],[257,158],[262,116],[270,118],[273,157],[301,169],[313,157]];
   svg.innerHTML=line([29,146],[255,146],mint,3)+line([275,146],[488,146],mint,3)+line([255,71],[255,197],axis,4)+line([275,71],[275,197],axis,4)+trace(shape,violet,3)+stem([85,146],[85+25*I,146],colors)+'<ellipse cx="224" cy="154.5" rx="89" ry="38" transform="rotate(1.6 224 154.5)" fill="none" stroke="#9db5ce" stroke-dasharray="5 5"/>';
   out.textContent=(wire?'穿导线的面':'鼓进间隙的面')+' · 传导 '+fmt(m.conducted)+' · 位移 '+fmt(m.displacement)+' · 总有效电流 '+fmt(m.total)+'。取向反转时两项同号翻转。';
  }
  slider(ctrl,'充电电流（十分之一）',-20,20,10,v=>{I=v/10;paint()});
  button(ctrl,'曲面切过导线',()=>{wire=true;paint()});button(ctrl,'曲面鼓进板间',()=>{wire=false;paint()});paint();
 }
};
root.LandauVol6Lab=Object.freeze({mount:(key,host)=>mounts[key]?.(host),polar,budget,ring,gap});
})(globalThis);
