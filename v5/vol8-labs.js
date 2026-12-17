/* Vol VIII: gauge contributions, fixed-box energy, dipole far-field error, finite slit. */
(function(root){
'use strict';
const mint='#9de8d6',gold='#ffce79',axis='#819fbd',violet='#c6abff';
const fmt=x=>String(Number(x.toFixed(4))),xy=p=>p.map(fmt).join(' ');
const line=(a,b,c=axis,w=1)=>'<path d="M '+xy(a)+' L '+xy(b)+'" fill="none" stroke="'+c+'" stroke-width="'+w+'"/>';
const curve=(pts,c)=>'<polyline points="'+pts.map(xy).join(' ')+'" fill="none" stroke="'+c+'" stroke-width="2"/>';
const dot=(p,c)=>'<circle cx="'+fmt(p[0])+'" cy="'+fmt(p[1])+'" r="5" fill="'+c+'"/>';
const points=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const add=(p,tag,t)=>{const e=p.ownerDocument.createElement(tag);if(t)e.textContent=t;p.append(e);return e;};
function panel(host,title,help){
 const e=host.ownerDocument.createElement('section');e.className='v5ExtraLab v5Vol2Extra v5Vol8Extra';e.setAttribute('aria-label',title);
 add(e,'h4',title);add(e,'p',help);const ctr=add(e,'div');ctr.className='v5ClassMoves';
 const svg=e.ownerDocument.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 520 230');svg.setAttribute('aria-hidden','true');e.append(svg);
 const out=add(e,'output');out.dataset.plainMath='';out.setAttribute('aria-live','polite');host.after(e);return {ctr,svg,out};
}
function slider(ctr,label,min,max,value,f){
 const e=add(add(ctr,'label',label),'input');Object.assign(e,{type:'range',min,max,value,step:1});e.addEventListener('input',()=>f(+e.value));return e;
}
function button(ctr,label,f){const e=add(ctr,'button',label);e.type='button';e.addEventListener('click',f);return e;}
const electric=a=>({scalar:3+a,vector:1-a,total:4});
const flux=(p,w)=>({p,w,change:-p-w});
function dipole(r){
 const exact=2/(r*r-1),far=2/(r*r);return {exact,far,error:1/(r*r)};
}
function slit(a,t){
 const p=Math.PI*a*Math.sin(t);return Math.abs(p)<1e-12?1:(Math.sin(p)/p)**2;
}
const labs={
 'L7-04':host=>{
  const {ctr,svg,out}=panel(host,'分开看两项，再看规范不变的总场','金色是标势贡献，青色是矢势贡献；紫色总场须把带号数值相加。对照课堂主模型只画出的那个分量。');
  let a=2;
  function paint(){
   const v=electric(a),X=x=>213+42*x;
   svg.innerHTML=line([X(-3.4),201],[X(6.5),201])+line([X(0),22],[X(0),201])+line([X(0),47],[X(v.scalar),47],gold,10)+line([X(0),106],[X(v.vector),106],mint,10)+line([X(0),164],[X(v.total),164],violet,10);
   out.textContent='标势贡献 '+fmt(v.scalar)+' · 矢势贡献 '+fmt(v.vector)+' · 总场 '+fmt(v.total)+'。';
  }
  slider(ctr,'规范参数（十分之一）',-30,30,20,u=>{a=u/10;paint()});paint();
 },
 'L7-05':host=>{
  const {ctr,svg,out}=panel(host,'用一个固定盒同时记边界能流和物质做功','虚线盒在同一位置，左侧箭头按向外为正，金色表示物质吸收或返还功率；只看同一时刻的收支，不把变化率当储能。');
  let p=-2,w=1;
  function paint(){
   const m=flux(p,w),O=[260,120],xsign=Math.sign(p)||1;
   svg.innerHTML='<rect x="168" y="46" width="185" height="140" rx="18" fill="none" stroke="'+axis+'" stroke-dasharray="6 5"/>'+line(O,[260+(m.change*12),120],violet,5)+dot([260+m.change*12,120],violet)+(p?line([168+18*xsign,94],[168-21*p,94],mint,4)+dot([168-21*p,94],mint):'')+line([305,157],[305,157-(21*w)],gold,4)+dot([305,157-21*w],gold);
   out.textContent='净流出 '+fmt(m.p)+' · 场对物质做功 '+fmt(m.w)+' · 盒内场储能变化率 '+fmt(m.change)+'。';
  }
  slider(ctr,'边界净流出（十分之一功率单位）',-40,40,-20,u=>{p=u/10;paint()});slider(ctr,'场做功（十分之一功率单位）',-30,30,10,u=>{w=u/10;paint()});paint();
 },
 'L7-06':host=>{
  const {ctr,svg,out}=panel(host,'沿偶极轴移动尺子，直接看首项误差','正负单位电荷置于轴上 ±a；金色观测点只在正轴 r>a。图中下半部分横坐标是 r/a，势以 q/(4πa) 为单位；比较蓝绿精确势与紫色近似势。');
  let r=4;
  function paint(){
   const X=t=>56+38*t,Y=v=>196-Math.min(v,3)*37, V=dipole(r),Q=X(r);
   svg.innerHTML=line([19,36],[503,36])+dot([24,36],violet)+dot([X(1),36],mint)+dot([Q,36],gold)+line([X(1),196],[495,196])+curve(points(131,i=>{const x=1.22+10*i/130;return [X(x),Y(dipole(x).exact)];}),mint)+curve(points(131,i=>{const x=1.22+10*i/130;return [X(x),Y(dipole(x).far)];}),violet)+line([Q,81],[Q,196],axis)+dot([Q,Y(V.exact)],gold);
   out.textContent='距离 '+fmt(r)+'a · 精确势 '+fmt(V.exact)+' · 偶极势 '+fmt(V.far)+' · 相对误差 '+fmt(100*V.error)+'%（以精确势为分母）。';
  }
  slider(ctr,'距离（十分之一半间距）',20,110,40,u=>{r=u/10;paint()});paint();
 },
 'L7-07':host=>{
  const {ctr,svg,out}=panel(host,'把单缝从宽变窄，观测屏上的暗纹怎样移动？','远场单缝模型：a 是缝宽，λ 是波长。横轴是观测角的正弦；金线标第一暗纹（sin θ=λ/a），不是圆孔的 Airy 系数。');
  let a=8;
  function paint(){
   const X=s=>261+811*s,Y=v=>179-122*v,d=1/a;
   const f=points(301,i=>{const x=-.27+.54*i/300;return [X(x),Y(slit(a,Math.asin(x)))];});
   const knots=[-d,d].filter(x=>Math.abs(x)<=.27).map(x=>line([X(x),41],[X(x),183],gold)+dot([X(x),Y(0)],gold)).join('');
   svg.innerHTML=line([42,179],[480,179])+line([261,42],[261,194])+curve(f,mint)+knots;
   out.textContent='缝宽 '+a+'λ · 第一暗纹 sin θ='+fmt(d)+' · θ='+fmt(Math.asin(d)*180/Math.PI)+'°。'+(d>.27?'此档暗纹在当前放大窗之外。':'图中金线显示第一对暗纹。');
  }
  slider(ctr,'单缝宽度（波长倍数）',3,40,8,v=>{a=v;paint()});paint();
 }
};
root.LandauVol8Lab=Object.freeze({mount:(key,host)=>labs[key]?.(host),electric,flux,dipole,slit});
})(globalThis);
