/* Vol IV: asymmetric convolution, stroboscopic sampling, spacetime and spatial harmonics. */
(function(root){
 'use strict';
 const tau=2*Math.PI,axis='#7f9eba',mint='#9ce7d6',gold='#ffd180',rose='#ff9c9d';
 const fmt=x=>String(Number(x.toFixed(4))), point=v=>v.map(fmt).join(' ');
 const line=(a,b,c=axis,w=1)=>'<path d="M '+point(a)+' L '+point(b)+'" fill="none" stroke="'+c+'" stroke-width="'+w+'"/>';
 const mark=(p,c)=>'<circle cx="'+fmt(p[0])+'" cy="'+fmt(p[1])+'" r="4.5" fill="'+c+'"/>';
 const trace=(p,c,w=2)=>'<polyline points="'+p.map(point).join(' ')+'" fill="none" stroke="'+c+'" stroke-width="'+w+'"/>';
 const fill=(p,c)=>'<polygon points="'+p.map(point).join(' ')+'" fill="'+c+'" fill-opacity=".13" stroke="'+c+'"/>';
 const nodes=(count,f)=>Array.from({length:count},(_,i)=>f(i));
 function append(p,tag,text){const e=p.ownerDocument.createElement(tag);if(text)e.textContent=text;p.append(e);return e;}
 function panel(host,title,help){
  const e=host.ownerDocument.createElement('section');e.className='v5ExtraLab v5Vol2Extra v5Vol4Extra';e.setAttribute('aria-label',title);
  append(e,'h4',title);append(e,'p',help);
  const controls=append(e,'div');controls.className='v5ClassMoves';
  const view=e.ownerDocument.createElementNS('http://www.w3.org/2000/svg','svg');
  view.setAttribute('viewBox','0 0 520 230');view.setAttribute('aria-hidden','true');e.append(view);
  const out=append(e,'output');out.dataset.plainMath='';out.setAttribute('aria-live','polite');
  host.after(e);return {controls,view,out};
 }
 function range(p,label,min,max,value,fn){
  const e=append(append(p,'label',label),'input');Object.assign(e,{type:'range',min,max,value,step:1});e.addEventListener('input',()=>fn(+e.value));return e;
 }
 function toggle(p,label,fn){
  const e=append(p,'button',label);e.type='button';e.setAttribute('aria-pressed','false');
  e.addEventListener('click',()=>{const on=e.getAttribute('aria-pressed')==='false';e.setAttribute('aria-pressed',String(on));fn(on)});return e;
 }
 const fold=(f,s)=>Math.abs(f-s*Math.round(f/s));
 const tent=x=>Math.max(0,1-Math.abs(x));
 const wave=(x,t,c=1,impulse=true)=>{
  const l=x-c*t,r=x+c*t;
  const displacement=(tent(l)+tent(r))/2, integral=Math.max(0,Math.min(r,1)-Math.max(l,-1))/(2*c);
  return {l,r,displacement,integral:impulse?integral:0,u:displacement+(impulse?integral:0)};
 };
 const harmonic=(n,r,a)=>r**n*Math.cos(n*a);
 const overlap=(t,flip=true)=>{
  const [l,r]=flip?[Math.max(0,t-1),Math.min(1,t)]:[Math.max(0,t),Math.min(1,t+1)];
  if(l>=r)return {l,r,sum:0};
  return {l,r,sum:flip?t*(r-l)-(r*r-l*l)/2:(r*r-l*l)/2-t*(r-l)};
 };
 const mountMap={
  'L3-09':host=>{
   const {controls,view,out}=panel(host,'把不对称脉冲真正翻过去','青线是 f(τ)=1（0≤τ≤1）；金线是支撑 [0,1] 的斜坡 g。切换故意省略翻转的错误做法，比较重叠加权面积。');
   let t=.6,flip=true;
   function paint(){
    const X=x=>190+110*x, y=171, shifted=v=>flip?t-v:t+v;
    const {l,r,sum}=overlap(t,flip);
    const art=line([25,y],[501,y])+line([X(0),31],[X(0),195])+trace([[X(0),y],[X(0),68],[X(1),68],[X(1),y]],mint);
    const g=(x)=>flip?t-x:x-t;
    view.innerHTML=art+trace([[X(shifted(0)),y],[X(shifted(1)),68],[X(shifted(1)),y]],gold,3)+(r>l?fill([[X(l),y],[X(l),y-103*g(l)],[X(r),y-103*g(r)],[X(r),y]],rose):'');
    out.textContent='平移 '+fmt(t)+' · '+(flip?'卷积（先翻转）':'对照（未翻转，不是卷积）')+' · 加权面积 '+fmt(sum)+'。'+(r>l?'重叠积分区间 ['+fmt(l)+', '+fmt(r)+']。':'没有正长度重叠。');
   }
   range(controls,'平移量（十分之一）',-10,20,6,v=>{t=v/10;paint()});
   toggle(controls,'省略翻转作对照',on=>{flip=!on;paint()});paint();
  },
  'L3-12':host=>{
   const {controls,view,out}=panel(host,'移动采样节拍，看两条曲线何时折成同一点','青、金两条零相位余弦的真实频率都可改变。若金、青点在每一个采样时刻都叠在一起，仅凭样本读不出哪条连续线是真的。');
   let f=7,s=8,g=1;
   function paint(){
    const X=t=>36+449*t,Y=v=>108-68*v;
    const curve=(freq,c)=>trace(nodes(401,i=>[X(i/400),Y(Math.cos(tau*freq*i/400))]),c);
    const samples=nodes(s+1,i=>{const t=i/s;return line([X(t),173],[X(t),183],axis)+mark([X(t),Y(Math.cos(tau*f*t))],mint)+mark([X(t),Y(Math.cos(tau*g*t))],gold);}).join('');
    view.innerHTML=line([36,108],[486,108])+line([36,25],[36,195])+curve(f,mint)+curve(g,gold)+samples;
    const same=fold(f,s)===fold(g,s);
    out.textContent='采样率 '+s+' Hz；青 '+f+' Hz 折回 '+fold(f,s)+' Hz，金 '+g+' Hz 折回 '+fold(g,s)+' Hz。'+(same?'采样点完全重合。':'两列采样点可区分。');
   }
   range(controls,'每秒样本数',4,16,s,v=>{s=v;paint()});range(controls,'青色频率（赫兹）',0,16,f,v=>{f=v;paint()});range(controls,'金色频率（赫兹）',0,16,g,v=>{g=v;paint()});paint();
  },
  'L3-14':host=>{
   const {controls,view,out}=panel(host,'沿时空三角形回看一段初始数据','下方是 t=0 初始线，金点是待观测的 (x,t)。两边是理想弦的特征线，表示弦波传播而非光。可开关初速度平台，区分两端位移和整段速度贡献。');
   let x=0,t=1,impulse=true;
   function paint(){
    const p=(a,b)=>[260+55*a,177-63*b];
    const w=wave(x,t,1,impulse),a=p(w.l,0),b=p(w.r,0),c=p(x,t);
    view.innerHTML=line(p(-4.3,0),p(4.3,0))+line(p(0,0),p(0,2.35))+fill([a,b,c],mint)+line(a,b,mint,4)+line(p(-1,0),p(1,0),impulse?gold:axis,7)+mark(a,mint)+mark(b,mint)+mark(c,gold)+trace(nodes(31,i=>p(-1+i/15,-.39*tent(-1+i/15))),rose);
    out.textContent='观测 ('+fmt(x)+', '+fmt(t)+') · 初始影响区 ['+fmt(w.l)+', '+fmt(w.r)+'] · 位移端点贡献 '+fmt(w.displacement)+' · 速度积分贡献 '+fmt(w.integral)+' · u='+fmt(w.u)+'。';
   }
   range(controls,'观测位置（十分之一）',-20,20,0,v=>{x=v/10;paint()});
   range(controls,'观测时刻（十分之一）',0,22,10,v=>{t=v/10;paint()});
   toggle(controls,'关闭初速度平台',on=>{impulse=!on;paint()});paint();
  },
  'L3-16':host=>{
   const {controls,view,out}=panel(host,'沿半径走进谐波曲面','线网的高度是圆盘内的归一化稳态值，不是实际圆盘厚度。改边界阶数和取样极坐标，转动视角不会改变当前温差读数。');
   let n=3,r=.5,a=0,cam=-.48;
   function paint(){
    const P=(b,t,z)=>[258+165*b*Math.cos(t-cam),112+66*b*Math.sin(t-cam)-47*z];
    let s='';
    for(let j=1;j<=10;j++)s+=trace(nodes(97,i=>P(j/10,tau*i/96,harmonic(n,j/10,tau*i/96))),j===10?gold:mint,j===10?2.2:1);
    for(let j=0;j<24;j++)s+=trace(nodes(14,i=>P(i/13,tau*j/24,harmonic(n,i/13,tau*j/24))),axis,.7);
    view.innerHTML=s+line(P(r,a,0),P(r,a,harmonic(n,r,a)),rose,2)+mark(P(r,a,harmonic(n,r,a)),rose);
    out.textContent='阶数 '+n+' · 半径 '+fmt(r)+' · 极角 '+fmt(a*180/Math.PI)+'° · 空间读数 '+fmt(harmonic(n,r,a))+'。';
   }
   range(controls,'边界阶数',1,8,3,v=>{n=v;paint()});
   range(controls,'半径（百分之一）',0,100,50,v=>{r=v/100;paint()});
   range(controls,'极角（度）',0,360,0,v=>{a=v*Math.PI/180;paint()});
   const button=append(controls,'button','旋转圆盘视角');button.type='button';button.addEventListener('click',()=>{cam+=tau/12;paint()});paint();
  }
 };
 root.LandauVol4Lab=Object.freeze({mount:(key,host)=>mountMap[key]?.(host),fold,wave,harmonic,overlap});
})(globalThis);
