/* Vol II media differ by question: two-sided limit, spatial slope, closed flux, driven response. */
(function(root){
'use strict';
const TAU=2*Math.PI,ns='http://www.w3.org/2000/svg';
const fmt=v=>String(Number(v.toFixed(4)));
const theta=v=>v*Math.PI/180;
const slope=(h,cusp=false)=>h===0?null:cusp?Math.sign(h):2+h;
const gradient=angle=>3*Math.cos(theta(angle))+4*Math.sin(theta(angle));
const boxFlux=s=>[...Array(3)].flatMap(()=>[0,s**3]);
function response(w,g){
 const d=Math.hypot(1-w*w,2*g*w);
 return d===0?{amp:null,speed:null}:{amp:1/d,speed:w/d};
}
const add=(p,tag,text)=>{const e=p.ownerDocument.createElement(tag);if(text)e.textContent=text;p.append(e);return e};
const chart=(b)=>{const svg=b.ownerDocument.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 580 250');svg.setAttribute('aria-hidden','true');b.append(svg);return svg};
const line=([x,y],[u,v],c='#9ce5db',width=2)=>`<path d="M${fmt(x)} ${fmt(y)}L${fmt(u)} ${fmt(v)}" fill="none" stroke="${c}" stroke-width="${width}"/>`;
const mark=([x,y],c='#ffd079')=>`<circle cx="${fmt(x)}" cy="${fmt(y)}" r="5" fill="${c}"/>`;
const trace=(points,c)=>
 `<polyline points="${points.map(([x,y])=>fmt(x)+','+fmt(y)).join(' ')}" fill="none" stroke="${c}" stroke-width="3"/>`;
function lab(host,title,prompt){
 const b=host.ownerDocument.createElement('section');b.className='v5ExtraLab v5Vol2Extra';b.setAttribute('aria-label',title);
 add(b,'h4',title);add(b,'p',prompt);
 const ctrl=add(b,'div');ctrl.className='v5ClassMoves';
 const graph=chart(b),reading=add(b,'output');reading.setAttribute('aria-live','polite');reading.dataset.plainMath='';
 host.after(b);return {ctrl,graph,reading};
}
function button(ctrl,name,act){const e=add(ctrl,'button',name);e.type='button';e.addEventListener('click',act);return e}
function slider(ctrl,label,lo,hi,v,act){
 const e=add(add(ctrl,'label',label),'input');Object.assign(e,{type:'range',min:lo,max:hi,value:v,step:1});
 e.addEventListener('input',()=>act(+e.value));return e;
}
const mountMap={
 'L1-03':host=>{
  const {ctrl,graph,reading}=lab(host,'左右差商对照','同一个绝对值步长，分别从左侧与右侧取点。交换平滑曲线和尖角，判断两个方向是否接成同一条切线。');
  let step=.2,cusp=false;
  function paint(){
   const fn=x=>cusp?Math.abs(x-1):x*x-1,p=(x,y)=>[284+204*(x-1),158-46*y];
   const points=Array.from({length:81},(_,i)=>p(i*.025,fn(i*.025)));
   graph.innerHTML=line([40,158],[540,158],'#7e98b7')+line([284,18],[284,229],'#7e98b7')+trace(points,'#91e5d6')+
    [-1,1].map((j,i)=>line(p(1,0),p(1+j*step,fn(1+j*step)),i?'#ffc77c':'#b9a7fe',3)+mark(p(1+j*step,fn(1+j*step)),i?'#ffc77c':'#b9a7fe')).join('');
   reading.textContent='步长 '+fmt(step)+'；左差商 '+fmt(slope(-step,cusp))+'，右差商 '+fmt(slope(step,cusp))+'。'+(cusp?'左右极限不同，尖角没有通常切线斜率。':'步长趋零时，两个读数都趋向 2。');
  }
  const smooth=button(ctrl,'抛物线（平滑）',()=>choose(false)),corner=button(ctrl,'绝对值（尖角）',()=>choose(true));
  function choose(next){cusp=next;smooth.setAttribute('aria-pressed',String(!cusp));corner.setAttribute('aria-pressed',String(cusp));paint()}
  slider(ctrl,'绝对步长（百分之一）',1,100,20,n=>{step=n/100;paint()});choose(false);
 },
 'L1-17':host=>{
  const {ctrl,graph,reading}=lab(host,'转动三维坡面，再选行走方向','金色箭头沿坡面走同样的水平长度。改变行走方向会改变升高率；旋转视角不改变读数。绘图高度压为十分之一，读数按 z=3x+4y。');
  let angle=0,cam=-.4;
  function paint(){
   const p=(x,y,z)=>[287+80*(x*Math.cos(cam)-y*Math.sin(cam)),136+36*(x*Math.sin(cam)+y*Math.cos(cam))-28*z];
   const z=(x,y)=>.3*x+.4*y,at=(x,y)=>p(x,y,z(x,y)),d=theta(angle);
   let art='<title>有度量方向的斜坡</title>';
   for(const k of [-2,-1,0,1,2]){art+=line(at(-2,k),at(2,k),'#6e9ba7',1.2)+line(at(k,-2),at(k,2),'#6e9ba7',1.2)}
   art+=line(p(0,0,0),p(1.41*Math.cos(d),1.41*Math.sin(d),0),'#7e94c9')+line(at(0,0),at(1.41*Math.cos(d),1.41*Math.sin(d)),'#ffd180',4)+mark(at(1.41*Math.cos(d),1.41*Math.sin(d)));
   graph.innerHTML=art;reading.textContent='方向 '+angle+'° · 单位水平路程的升高率 '+fmt(gradient(angle))+'。理论最大值 5，朝 (3,4) 方向。';
  }
  slider(ctrl,'行走方向（度）',0,360,0,n=>{angle=n;paint()});
  button(ctrl,'旋转视角',()=>{cam+=TAU/12;paint()});paint();
 },
 'L1-21':host=>{
  const {ctrl,graph,reading}=lab(host,'封住六个面：通量才等于体内散度积分','盒子从原点延伸到 (a,a,a)，理想场 F=(x,y,z) 的系数均为 1 s⁻¹。三个坐标平面没有向外流量。');
  let edge=1,cam=-.52;
  function paint(){
   const sign=boxFlux(edge),s=64;
   const p=(x,y,z)=>[288+s*(x*Math.cos(cam)-y*Math.sin(cam)),168+.5*s*(x*Math.sin(cam)+y*Math.cos(cam))-s*z];
   const verts=Array.from({length:8},(_,i)=>[!!(i&1),!!(i&2),!!(i&4)].map(v=>v?edge/2:0));
   let paths='';
   for(let i=0;i<8;i++)for(const a of [1,2,4])if(!(i&a))paths+=line(p(...verts[i]),p(...verts[i|a]),'#9bbed4');
   for(let j=0;j<3;j++){const at=Array(3).fill(edge/4);at[j]=edge/2;const dest=at.slice();dest[j]+=edge/6;paths+=line(p(...at),p(...dest),'#ffd082',3)+mark(p(...dest))}
   graph.innerHTML=paths;reading.textContent='每个正向外侧面 '+fmt(sign[1])+' m³/s；三个坐标面为零。总外通量 '+fmt(sign.reduce((a,b)=>a+b,0))+' m³/s；体积 '+fmt(edge**3)+' m³，散度 3 s⁻¹。';
  }
  button(ctrl,'边长 1 m',()=>{edge=1;paint()});button(ctrl,'边长 2 m',()=>{edge=2;paint()});
  button(ctrl,'换个视角',()=>{cam+=TAU/12;paint()});paint();
 },
 'L1-26':host=>{
  const {ctrl,graph,reading}=lab(host,'同一张频响图：位移峰与速度峰','驱动幅度和固有频率均归一化为 1。改阻尼，观察两条归一化频响；无阻尼共振不硬画成有限稳态。');
  let g=.2,w=1;
  function paint(){
   const X=t=>45+232*t,Y=a=>211-22*Math.min(a,8);
   let curves='';
   for(const [key,color] of [['amp','#9ce5db'],['speed','#ffc77f']]){
    let pts=[];for(let i=0;i<=200;i++){const x=i/100,v=response(x,g)[key];if(v==null){curves+=trace(pts,color);pts=[]}else pts.push([X(x),Y(v)])}curves+=trace(pts,color);
   }
   graph.innerHTML=line([45,211],[535,211],'#7e98b7')+line([45,30],[45,211],'#7e98b7')+curves+line([X(w),34],[X(w),211],'#a4abc7',1);
   const v=response(w,g),peak=g<Math.SQRT1_2?Math.sqrt(1-2*g*g):0;
   reading.textContent=v.amp==null?'无阻尼共振：不存在有限同频稳态振幅。':
    '频率 '+fmt(w)+' · 位移振幅 '+fmt(v.amp)+' · 速度振幅 '+fmt(v.speed)+'。'+
    (!g?'无阻尼共振点不能用稳态公式给出有限值。':(peak?'位移峰 '+fmt(peak):'位移最大在零频')+'，速度峰 1。')+' 纵轴只画到 8。';
  }
  slider(ctrl,'阻尼（百分之一）',0,100,20,n=>{g=n/100;paint()});
  slider(ctrl,'归一化驱动角频率（百分之一）',0,200,100,n=>{w=n/100;paint()});paint();
 }
};
root.LandauVol2Lab=Object.freeze({mount:(key,host)=>mountMap[key]?.(host),slope,gradient,boxFlux,response});
})(globalThis);
