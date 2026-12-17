/* Stateless SVG models for classroom and catalogue. */
(function(root){
'use strict';
const mint='#81e8cf',gold='#ffbf77';
function path(fn,color,width=3,max=600){let pts='';for(let x=0;x<=max;x+=2)pts+=x+','+fn(x).toFixed(2)+' ';return '<polyline fill="none" stroke="'+color+'" stroke-width="'+width+'" points="'+pts+'"/>'}
const dot=(x,y,c)=>'<circle cx="'+x+'" cy="'+y+'" r="7" fill="'+c+'"/>',txt=(x,y,s)=>'<text x="'+x+'" y="'+y+'" font-size="21" fill="#d5ebef" text-anchor="middle">'+s+'</text>',line=(x,y,u,v,c)=>'<path d="M'+x+' '+y+'L'+u+' '+v+'" stroke="'+c+'" stroke-width="3"/>';
// Volume I: deterministic, accessible diagrams with a numeric observable.
const fmt=v=>String(+v.toFixed(4));
function result(value,svg,read){return ['<g data-value="'+value+'">'+svg+'</g>',read]}
function trace(fn,start,end,color=mint){
 const pts=Array.from({length:141},(_,i)=>fn(start+(end-start)*i/140).map(fmt).join(','));
 return '<polyline fill="none" stroke-width="3" stroke="'+color+'" points="'+pts.join(' ')+'"/>';
}
function plot(x,lo,hi,bottom,top,fn,label,extra=''){
 const X=t=>72+458*(t-lo)/(hi-lo),Y=v=>202-154*(v-bottom)/(top-bottom);
 const tick=txt(38,54,fmt(top))+txt(38,208,fmt(bottom))+txt(72,232,fmt(lo))+txt(530,232,fmt(hi));
 const axes=line(72,48,72,202,'#8096af')+line(72,202,530,202,'#8096af');
 return txt(300,25,label)+axes+tick+trace(t=>[X(t),Y(fn(t))],lo,hi)+
  (extra?extra(X,Y):'')+line(X(x),202,X(x),Y(fn(x)),'#b19a68')+dot(X(x),Y(fn(x)),gold);
}
const circle=(x,y,r)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" stroke="#69849d" stroke-width="2" fill="none"/>';
function wheel(a,b=0){
 const X=t=>300+90*Math.cos(t),Y=t=>122-90*Math.sin(t);
 return circle(300,122,90)+line(170,122,430,122,axisColor)+line(300,18,300,225,axisColor)+
  line(300,122,X(b),Y(b),mint)+trace(t=>[300+40*Math.cos(t),122-40*Math.sin(t)],b,a,mint)+
  line(300,122,X(a),Y(a),gold)+line(X(a),Y(a),X(a),122,'#936938')+dot(X(a),Y(a),gold)+txt(455,129,'x')+txt(328,26,'y');
}
const axisColor='#708694';
// Volume II. Use fixed scales, with a movable marker for the current parameter.
function chart2(lo,hi,min,max,label,draw){
 const X=x=>68+470*(x-lo)/(hi-lo),Y=y=>204-154*(y-min)/(max-min);
 const grid=line(68,50,68,204,axisColor)+line(68,204,538,204,axisColor)+
 (min<0&&max>0?line(68,Y(0),538,Y(0),axisColor):'')+
 (lo<0&&hi>0?line(X(0),50,X(0),204,axisColor):'');
 const curve=(f,c=mint,a=lo,b=hi)=>trace(t=>[X(t),Y(f(t))],a,b,c);
 const mark=(x,y,c=gold)=>dot(X(x),Y(y),c);
 return txt(300,26,label)+grid+txt(33,56,fmt(max))+txt(33,210,fmt(min))+txt(68,234,fmt(lo))+txt(538,234,fmt(hi))+draw(X,Y,curve,mark);
}
function render(model,n){
 const rad=n*Math.PI/180,axis='#708694';
 if(model==='intersect'){
  const k=n/10,d=1-k,x=d?1/d:null;
  const grid=line(90,125,510,125,axis)+line(300,15,300,235,axis);
  const f=(a,b,col)=>{const m=a?Math.max(-6,(-6-b)/a):-6,M=a?Math.min(6,(6-b)/a):6;return line(300+17*m,125-17*(a*m+b),300+17*M,125-17*(a*M+b),col)};
  return result(d,grid+f(1,0,mint)+f(k,1,gold)+txt(95,28,'纵轴 y')+txt(539,132,'x')+(d&&Math.abs(x)<=6?dot(300+17*x,125-17*x,'white'):''),d?'交点 ('+fmt(x)+', '+fmt(x)+')'+(Math.abs(x)>6?' · 窗口外':''):'平行 · 无交点');
 }
 if(model==='fare'){
  const d=n/10,cost=t=>10+2.4*Math.max(0,t-3);
  return result(cost(d),plot(d,0,15,0,40,cost,'路程 (km) → 车费 (元)',(X,Y)=>dot(X(3),Y(10),'white')),'计费增量 '+fmt(Math.max(0,d-3))+' km · '+fmt(cost(d))+' 元');
 }
 if(model==='windowMax'){
  const end=n/10,t=Math.min(2,end),h=x=>20-5*(x-2)**2;
  return result(h(t),plot(t,0,4,0,20,h,'时间 (s) → 高度 (m)',(X,Y)=>trace(x=>[X(x),Y(h(x))],0,end,gold)+dot(X(end),Y(h(end)),'white')),'最高 '+fmt(h(t))+' m · 结束时 '+fmt(h(end))+' m');
 }
 if(model==='lux'){
  const r=n/10,E=x=>400/x**2;
  return result(E(r),plot(r,1,6,0,400,E,'距离 (m) → 照度 (lx)'),fmt(E(r))+' lx · 照度乘距离平方 '+fmt(E(r)*r*r)+' lx·m²');
 }
 if(model==='powerRace'){
  let svg=txt(300,25,'轮次 x · 青色平方 · 金色指数');
  for(let j=0;j<=10;j+=2)svg+=line(76,204-16*j,550,204-16*j,axis)+txt(39,211-16*j,2**j);
  for(let j=1;j<=n;j++)svg+=dot(42+48*j,204-32*Math.log2(j),mint)+dot(56+48*j,204-16*j,gold)+txt(49+48*j,235,j);
  return result(2**n/n**2,svg,'平方 '+n*n+' · 指数 '+2**n+' · 比值 '+fmt(2**n/n**2));
 }
 if(model==='shadow'){
  const L=n/10,H=L*2/1.5,tri=(x,l,h,c)=>line(x,207,x,207-11*h,c)+line(x,207-11*h,x+11*l,207,c)+line(x,207,x+11*l,207,c);
  return result(H,tri(85,1.5,2,mint)+tri(290,L,H,gold)+txt(95,236,'标杆 2 m')+txt(360,236,'树影 '+L+' m')+txt(182,29,'树高 '+fmt(H)+' m'),'树高 '+fmt(H)+' m · 放大 '+fmt(L/1.5)+' 倍');
 }
 if(model==='quadrant'){
  return result(Math.cos(rad),wheel(rad),'横坐标 '+fmt(Math.cos(rad)).replace('-','−')+' · 纵坐标 '+fmt(Math.sin(rad)));
 }
 if(model==='sumAngle'){
  const t=rad+Math.PI/4;
  return result(Math.sin(t),wheel(t,Math.PI/4),'总转角 '+(45+n)+'° · 高度 '+fmt(Math.sin(t)));
 }
 if(model==='phasors'){
  const x=252+128*Math.cos(rad),y=190-128*Math.sin(rad),A=Math.hypot(x-156,y-190)/32;
  return result(A,line(156,190,252,190,mint)+line(252,190,x,y,gold)+line(156,190,x,y,'#f0f5ff')+dot(x,y,gold)+txt(305,32,'青 3 格 · 金 4 格 · 白色合成')+txt(300,228,'合振幅 '+fmt(A)+' 格'),'合振幅 '+fmt(A)+' 格');
 }
 if(model==='hinge'){
  const x=235+144*Math.cos(rad),y=199-144*Math.sin(rad),s=(427-x)**2/2304+(199-y)**2/2304;
  return result(s,line(235,199,427,199,mint)+line(235,199,x,y,gold)+line(x,y,427,199,'white')+dot(235,199,mint)+txt(330,230,'4 m')+txt(300,28,'金色 3 m · 白色对边'),'对边 '+fmt(Math.sqrt(s))+' m · 平方 '+fmt(s)+' m²');
 }
 if(model==='distance'){
  const x=n/10,u=300+34*x,d=Math.hypot(x,4);
  return result(d,line(62,198,538,198,axis)+line(300,26,300,215,axis)+line(300,198,u,198,mint)+line(u,198,u,62,mint)+line(300,198,u,62,gold)+dot(u,62,gold)+txt(u,44,'('+x+', 4)')+txt(300,240,'原点 · 单位 m'),'直线 '+fmt(d)+' m · 沿直角边 '+fmt(Math.abs(x)+4)+' m');
 }
 if(model==='ellipse'){
  const p=t=>[300+120*Math.cos(t),123-96*Math.sin(t)], [x,y]=p(rad),a=Math.hypot(x-228,y-123)/24,b=Math.hypot(x-372,y-123)/24;
  return result(a,trace(p,0,2*Math.PI,'#9eacd4')+line(228,123,x,y,mint)+line(372,123,x,y,gold)+dot(228,123,mint)+dot(372,123,gold)+dot(x,y,'white')+txt(112,130,'左焦点')+txt(486,130,'右焦点'),'左 '+fmt(a)+' cm · 右 '+fmt(b)+' cm · 总和 '+fmt(a+b)+' cm');
 }
 if(model==='polar'){
  const x=6*Math.cos(rad),y=6*Math.sin(rad);
  return result(y,wheel(rad)+txt(79,126,'西')+txt(514,126,'东'),'东向 '+fmt(x)+' km · 北向 '+fmt(y)+' km');
 }
 if(model==='forceParts'){
  const x=100*Math.cos(rad),y=100*Math.sin(rad),u=205+1.68*x,v=204-1.68*y;
  return result(x,line(95,204,510,204,axis)+line(205,204,u,204,mint)+line(u,204,u,v,mint)+line(205,204,u,v,gold)+dot(u,v,gold)+txt(300,236,'水平向右')+txt(108,44,'100 N'),'水平 '+fmt(x)+' N · 竖直 '+fmt(y)+' N');
 }
 if(model==='rotateAxes'){
  const u=Math.cos(rad),v=Math.sin(rad),x=3*u+4*v,y=4*u-3*v;
  const axisAt=(a,b,col)=>line(300-100*a,125+100*b,300+100*a,125-100*b,col);
  return result(x,txt(94,60,'金色 · 固定')+txt(495,206,'青点 · 新横轴')+axisAt(u,v,mint)+axisAt(-v,u,axis)+dot(300+100*u,125-100*v,mint)+line(300,125,354,53,gold)+dot(354,53,gold)+'<path d="M354 53 L'+(300+18*x*u)+' '+(125-18*x*v)+'" stroke="white" stroke-dasharray="5 4" fill="none"/>','新分量 ('+fmt(x)+', '+fmt(y)+') · 长度 '+fmt(Math.hypot(x,y)));
 }
 if(model==='workAngle'){
  const x=155*Math.cos(rad),y=155*Math.sin(rad),w=1000*Math.cos(rad);
  return result(w,line(300,195,544,195,mint)+line(300,195,300+x,195-y,gold)+dot(300+x,195-y,gold)+line(300,211,300+x,211,'white')+txt(491,235,'向右 20 m')+txt(89,43,'力 50 N'),'沿程分量 '+fmt(w/20)+' N · 功 '+fmt(w)+' J');
 }
 if(model==='returnTrip'){
  const t=n/10,f=s=>8-2*Math.abs(s-4);
  return result(f(t)/t,plot(t,0,8,0,8,f,'时间 (s) → 位置 (m)'),'位置 '+fmt(f(t))+' m · 路程 '+fmt(t*2)+' m · 平均速度 '+fmt(f(t)/t)+' m/s');
 }
 if(model==='elevator'){
  const F=60*(10+n/10);
  return result(F,txt(92,85,'重力')+txt(92,163,'支持力')+line(160,78,400,78,mint)+line(160,156,160+.4*F,156,gold)+txt(300,220,'线长表示力的大小 · 单位 N'),'重力 600 N · 支持力 '+F.toFixed(0)+' N');
 }
 if(model==='energyDrop'){
  const k=2*n,v=Math.sqrt(k);
  return result(v,txt(300,55,'机械能 100 J')+line(60,120,540,120,mint)+line(60,120,60+4.8*k,120,gold)+dot(60+4.8*k,120,gold)+txt(300,184,'动能 '+k+' J · 势能 '+(100-k)+' J'),'动能 '+k+' J · 势能 '+(100-k)+' J · 速率 '+fmt(v)+' m/s');
 }
 if(model==='stick'){
  const u=n/10,v=(4+u)/3,b=4+u*u/2,a=1.5*v*v;
  return result(v,txt(300,40,'总动量 '+fmt(4+u)+' kg·m/s')+txt(83,107,'碰前')+txt(83,171,'碰后')+line(140,100,140+33*b,100,mint)+line(140,164,140+33*a,164,gold)+txt(300,226,'动能 (J) · 同一比例'),'共同速度 '+fmt(v)+' m/s · 动能 '+fmt(b)+' → '+fmt(a)+' J');
 }
 if(model==='centripetal'){
  const v=n/10,a=v*v/8;
  return result(a,circle(272,128,94)+dot(272,128,'white')+line(366,128,366,128-10*v,mint)+line(366,128,366-7*a,128,gold)+dot(366,128,'#fcf9ee')+txt(482,50,'切向速度')+txt(480,166,'径向加速度'),'向心加速度 '+fmt(a)+' m/s² · 角速度 '+fmt(v/8)+' rad/s');
 }
 if(model==='harmonic'){
  const t=n/100,b=Math.PI*t/2,x=2*Math.cos(b),u=300+48*x,v=122-96*Math.sin(b);
  return result(x,circle(300,122,96)+line(180,122,420,122,axis)+line(u,122,u,v,mint)+dot(u,v,mint)+dot(u,122,gold)+txt(140,130,'−2 m')+txt(462,130,'2 m'),'位置 '+fmt(x)+' m · 水平速度 '+fmt(-Math.PI*Math.sin(b))+' m/s');
 }
 if(model==='wavelength'){
  const L=12/n;
  return result(L,line(48,124,552,124,axis)+trace(x=>[48+42*x,124-64*Math.cos(2*Math.PI*x/L)],0,12)+dot(48,60,gold)+dot(48+42*L,60,gold)+txt(300,28,'相邻波峰间距 '+fmt(L)+' m')+txt(48,225,'0')+txt(300,225,'位置 (m)')+txt(552,225,'12'),'波长 '+fmt(L)+' m · 波速 12 m/s');
 }
 if(model==='pendulumScale'){
  const scale=Math.sqrt(n/1000),T=2*Math.PI*scale;
  return result(T,txt(85,80,'尺度')+txt(85,160,'周期')+line(145,74,145+100*scale,74,mint)+line(145,154,145+100*T,154,gold)+txt(300,219,'同一标度 · 每格 1 秒')+[0,1,2,3,4].map(i=>txt(145+i*100,44,i)).join(''),'尺度 '+fmt(scale)+' s · 周期 '+fmt(T)+' s · 比值 '+fmt(T/scale));
 }
 if(model==='patchPoint'){
  const h=n/10;
  return result(Math.abs(h-2),chart2(0,2,-1,4,'输入 x → 函数值',(X,Y,c,m)=>c(t=>1+t)+circle(X(1),Y(2),10)+m(1,h)),'极限 2 · 补入 '+h+' · '+(n===20?'连续':'未接上'));
 }
 if(model==='productRule'){
  const t=n/10,w=1+2*t,l=2+t;
  return result(w+2*l,chart2(0,4,0,22,'时间 (s) → 面积增长率 (m²/s)',(X,Y,c,m)=>c(s=>1+2*s)+c(s=>4+2*s,gold)+c(s=>5+4*s,'white')+m(t,w+2*l,'white')),'青 '+fmt(w)+' · 金 '+fmt(2*l)+' · 合计 '+fmt(w+2*l)+' m²/s');
 }
 if(model==='bend'){
  const x=n/10,k=3*x*x;
  return result(6*x,chart2(-2,2,-9,9,'立方函数与局部切线',(X,Y,c,m)=>c(t=>t**3)+c(t=>x**3+k*(t-x),gold,Math.max(-2,x-.5),Math.min(2,x+.5))+m(x,x**3)),'斜率 '+fmt(k)+' · 二阶 '+fmt(6*x).replace('-','−'));
 }
 if(model==='stationary'){
  const x=n/10;
  return result(4*x*x*x,chart2(-2,2,-8,16,'青色三次方 · 金色四次方',(X,Y,c,m)=>c(t=>t**3)+c(t=>t**4,gold)+m(x,x**3,mint)+m(x,x**4)),'青线斜率 '+fmt(3*x*x)+' · 金线斜率 '+fmt(4*x**3));
 }
 if(model==='taylorExp'){
  function P(x){let s=1,t=1;for(let k=1;k<=n;k++){t*=x/k;s+=t}return s}
  return result(P(1),chart2(-1,1,0,3,'指数函数与零点展开',(X,Y,c,m)=>c(Math.exp)+c(P,gold)+m(1,P(1))),'近似 '+fmt(P(1))+' · 绝对误差 '+(Math.E-P(1)).toExponential(3));
 }
 if(model==='smallAngle'){
  return result(rad-Math.sin(rad),chart2(0,Math.PI/2,0,1.6,'弧度 → 正弦与一次近似',(X,Y,c,m)=>c(Math.sin)+c(t=>t,gold)+line(X(rad),Y(rad),X(rad),Y(Math.sin(rad)),'white')+m(rad,Math.sin(rad),mint)+m(rad,rad)),'绝对误差 '+(rad-Math.sin(rad)).toFixed(6));
 }
 if(model==='geoTail'){
  let s=0;for(let k=1;k<=n;k++)s+=.5**k;
  return result(s,txt(300,54,'已取与剩余 · 总长 1')+line(50,112,550,112,gold)+line(50,112,50+500*s,112,mint)+dot(50+500*s,112,mint)+txt(300,177,'余量 '+(1-s).toExponential(4)),'部分和 '+Number(s.toFixed(8))+' · 余量 '+(1-s).toExponential(4));
 }
 if(model==='radiusTest'){
  const x=n/10,s=[];let v=0;for(let i=0;i<12;i++){v+=x**i;s.push(v)}
  return result(v,chart2(1,12,Math.floor(Math.min(0,...s)),Math.ceil(Math.max(2,...s)),'项数 → 部分和',(X,Y,c,m)=>s.map((y,i)=>m(i+1,y,i%2?gold:mint)).join('')),(n===-10?'交替':Math.abs(n)<10?'收敛':'发散')+' · 第 12 个部分和 '+fmt(v));
 }
 if(model==='primitive'){
  const a=n/10;
  return result(4+a,chart2(0,3,-3,12,'时间 (s) → 位置 (m)',(X,Y,c,m)=>c(t=>t*t)+c(t=>t*t+a,gold)+m(2,4+a)),'第 2 秒末 '+fmt(4+a)+' m · 速度 4 m/s');
 }
 if(model==='riemann'){
  let s=0;
  const svg=chart2(0,1,0,1,'右端点矩形与平方曲线',(X,Y,c)=>{let r='';for(let k=1;k<=n;k++){const h=(k/n)**2;s+=h/n;r+='<rect x="'+X((k-1)/n)+'" y="'+Y(h)+'" width="'+458/n+'" height="'+154*h+'" fill="#ffbf7733" stroke="#ffbf77"/>'}return r+c(t=>t*t)});
  return result(s,svg,'右端点和 '+fmt(s)+' · 高估 '+fmt(s-1/3));
 }
 if(model==='substitute'){
  const b=n/100,u=b*b,v=Math.sin(u);
  return result(v,chart2(0,4,-1,1,'新变量 u → cos(u)',(X,Y,c,m)=>Array.from({length:100},(_,j)=>{const t=u*(j+.5)/100,h=Math.cos(t);return line(X(t),Y(0),X(t),Y(h),h>=0?'#28675f':'#9c6838')}).join('')+c(Math.cos)+m(u,Math.cos(u))),'新上限 '+fmt(u)+' · 积分 '+fmt(v));
 }
 if(model==='parts'){
  const b=n/10,A=t=>t*Math.exp(t),B=t=>A(t)-Math.expm1(t);
  return result(B(b),chart2(0,2,0,15,'上限 b → 边界项与积分',(X,Y,c,m)=>c(A)+c(B,gold)+line(X(b),Y(A(b)),X(b),Y(B(b)),'white')+m(b,B(b))),'边界 '+fmt(A(b))+' · 扣除 '+fmt(Math.expm1(b))+' · 积分 '+fmt(B(b)));
 }
 if(model==='areaGap'){
  const b=n/100,A=b*b/2-b**3/3;
  return result(A,chart2(0,1,0,1,'横轴 x · 直线与平方曲线',(X,Y,c,m)=>trace(t=>[X(t),Y(t)],0,b,'#47888e')+Array.from({length:65},(_,i)=>{const x=b*i/64;return line(X(x),Y(x),X(x),Y(x*x),'#346071')}).join('')+c(t=>t)+c(t=>t*t,gold)+line(X(b),Y(b),X(b),Y(b*b),'white')),'面积 '+fmt(A)+' · 高度差 '+fmt(b-b*b));
 }
 if(model==='tailArea'){
  const a=1-1/n;
  return result(a,chart2(1,20,0,1,'横轴 x · 平方倒数',(X,Y,c,m)=>c(x=>1/(x*x))+line(X(n),Y(0),X(n),Y(1/n**2),gold)+m(n,1/n**2,gold)),'已积 '+fmt(a)+' · 尾部 '+fmt(1/n));
 }
 if(model==='gradientWalk'){
  const a=n*Math.PI/180,v=3*Math.cos(a)+4*Math.sin(a);
  return result(v,wheel(a,Math.atan2(4,3)),'坡度 '+fmt(v)+' · 最大值 5');
 }
 if(model==='chainPath'){
  const a=n/10,p=a*a,v=p+2*a*a;
  return result(v,chart2(-2,2,0,12,'时间 t · 第一项与总变化率',(X,Y,c,m)=>c(t=>t*t)+c(t=>3*t*t,gold)+line(X(a),Y(p),X(a),Y(v),'white')+m(a,p,mint)+m(a,v)),'总变化率 '+fmt(v)+' · 分项 '+fmt(p)+' + '+fmt(2*p));
 }
 if(model==='annulusBand'){
  const r=n/10,a=Math.PI*(2*r+1);
  return result(a,txt(105,125,'环宽 1 m')+circle(300,124,105)+'<circle cx="300" cy="124" r="'+(21*r+10.5)+'" fill="none" stroke="'+gold+'" stroke-width="21"/>'+line(300,124,300+21*r,124,mint)+dot(300,124,mint),'面积 '+fmt(a)+' m² · 外半径 '+fmt(r+1)+' m');
 }
 if(model==='pathWork'){
  const a=n/100,y=205-164*a;
  return result(a,txt(300,25,'单位正方形 · 左下到右上')+line(218,205,382,41,mint)+line(218,205,218,y,gold)+line(218,y,382,y,gold)+line(382,y,382,41,gold)+dot(218,205,mint)+dot(382,41,mint)+txt(300,237,'水平位移 1'),'折线功 '+fmt(a)+' · 对角线功 0.5');
 }
 if(model==='normalFlux'){
  const t=n*Math.PI/180,x=Math.cos(t),y=Math.sin(t),v=3*x*2;
  return result(v,line(70,124,185,124,mint)+line(169,114,185,124,mint)+line(169,134,185,124,mint)+txt(127,160,'风向')+line(300-92*y,124-92*x,300+92*y,124+92*x,'white')+line(300,124,300+80*x,124-80*y,gold)+dot(300+80*x,124-80*y,gold)+txt(483,130,'金色 · 法向'),'通量 '+fmt(v)+' m³/s');
 }
 if(model==='movingBound'){
  const a=n/10,v=a+2*a;
  return result(v,chart2(0,3,0,6,'位置 x · 高度 a + x',(X,Y,c,m)=>Array.from({length:80},(_,i)=>{const x=a*i/80;return line(X(x),Y(0),X(x),Y(a+x),'#305469')}).join('')+c(t=>t+a,mint,0,a)+line(X(a),Y(0),X(a),Y(2*a),gold)+m(a,2*a)),'变化率 '+fmt(v)+' · 内部 '+fmt(a)+' · 边界 '+fmt(2*a));
 }
 if(model==='decayFamily'){
  const f=t=>n/10*Math.exp(-t);
  return result(f(1),chart2(0,4,-3,3,'时间 t · 偏差 y',(X,Y,c,m)=>c(f)+m(1,f(1))),'一个时间单位后 '+fmt(f(1))+' · 初值 '+fmt(f(0)));
 }
 if(model==='forcedLinear'){
  const f=t=>2+(n/10-2)*Math.exp(-t);
  return result(f(1),chart2(0,5,-1,5,'时间 t · 储量 y',(X,Y,c,m)=>c(()=>2,gold)+c(f)+m(1,f(1))),'一个时间单位后 '+fmt(f(1))+' · 平衡值 2');
 }
 if(model==='initialSpeed'){
  const v=n/10,f=t=>Math.cos(t)+v*Math.sin(t),a=Math.hypot(1,v);
  return result(a,chart2(0,6.3,-2.5,2.5,'时间 t · 振动位移',(X,Y,c,m)=>c(Math.cos)+c(f,gold)+m(Math.PI/2,v)),'振幅 '+fmt(a)+' · 四分之一周期位移 '+fmt(v));
 }
 if(model==='responsePeak'){
  const f=w=>1/Math.hypot(1-w*w,.4*w),w=n/100;
  return result(f(w),chart2(0,2,0,3,'驱动角频率 · 稳态位移振幅',(X,Y,c,m)=>line(X(1),Y(0),X(1),Y(3),axisColor)+c(f)+m(w,f(w))),'振幅 '+fmt(f(w))+' · 固有角频率 1');
 }
 if(model==='complexOrbit'){
  const a=n*Math.PI/180,x=Math.cos(a),y=Math.sin(a),X=t=>262+48*t,Y=t=>121-77*t;
  return result(x,circle(119,121,77)+line(23,121,214,121,axisColor)+line(119,26,119,216,axisColor)+line(119,121,119+77*x,Y(y),gold)+dot(119+77*x,Y(y),gold)+line(262,121,X(2*Math.PI),121,axisColor)+line(X(a),39,X(a),203,'white')+trace(t=>[X(t),Y(Math.cos(t))],0,2*Math.PI)+trace(t=>[X(t),Y(Math.sin(t))],0,2*Math.PI,gold)+dot(X(a),Y(x),mint)+dot(X(a),Y(y),gold)+txt(119,239,'复平面')+txt(410,239,'0° 到 360°'),'实部 '+fmt(x)+' · 虚部 '+fmt(y)+' · 模长 1');
 }
 if(model==='solutionAudit'){
  const a=n/10,f=t=>a*Math.exp(-t),b=a-2;
  return result(b,chart2(0,4,-2,4,'时间 t · 目标解与候选解',(X,Y,c,m)=>c(t=>2*Math.exp(-t))+c(f,gold)+m(0,2,mint)+m(0,a)),'方程残差 0 · 初值偏差 '+fmt(b)+' · 极限 0');
 }
 if(model==='movingRail'){

  const v=n/10,u=2+v;
  const arrow=(y,s,c,label)=>{
   const end=275+45*s,d=Math.sign(s)*9;
   return txt(85,y+7,label)+line(275,y,end,y,c)+(s?line(end-d,y-7,end,y,c)+line(end-d,y+7,end,y,c):dot(end,y,c));
  };
  return result(u,line(275,18,275,232,axisColor)+arrow(48,2,mint,'杆速')+arrow(125,v,gold,'相对速度')+arrow(202,u,'white','地面速度'),'地面速度 '+fmt(u)+' m/s');

 }
 if(model==='pendulumSign'){

  const t=n/100,a=Math.cos(t),b=Math.cosh(t);
  return result(a,chart2(0,2,-1,4,'归一化时间 · 摆角 (°)',(X,Y,c,m)=>c(Math.cos)+c(Math.cosh,gold)+m(t,a,mint)+m(t,b)),'回复 '+fmt(a)+'° · 反号 '+fmt(b)+'°');

 }
 if(model==='springEL'){
  const x=n/10,a=-4*x/2;
  return result(a,chart2(-2,2,-8,8,'位移 (m) · 合力 (N)',(X,Y,c,m)=>c(t=>-4*t)+m(x,2*a)),'加速度 '+fmt(a)+' m/s² · 合力 '+fmt(2*a)+' N');
 }
 if(model==='spinningHoop'){
  const r=n/10,a=r>1?Math.acos(1/r**2)*180/Math.PI:0,f=x=>1-Math.cos(x*Math.PI/180)-r*r*Math.sin(x*Math.PI/180)**2/2;
  return result(a,chart2(-180,180,-4,2,'角度 (°) · 有效势',(X,Y,c,m)=>c(f)+m(a,f(a))+m(-a,f(-a))),'稳定角 '+(a?'±':'')+fmt(a)+'°');
 }
 if(model==='varyPath'){
  const a=n/10,f=t=>t+a*Math.sin(Math.PI*t);
  return result(f(.5)-.5,chart2(0,1,-1,2,'时间 · 位置',(X,Y,c,m)=>c(t=>t)+c(f,gold)+line(X(.5),Y(.5),X(.5),Y(f(.5)),'white')+m(.5,f(.5))),'中点位置差 '+fmt(a));
 }
 if(model==='actionSign'){
  const f=t=>(Math.PI**2/t-t)/4,t=n/10;
  return result(f(t),chart2(1,8,-2,2.5,'历时 · 作用量差',(X,Y,c,m)=>c(f)+m(t,f(t))),'作用量差 '+fmt(f(t)));
 }
 if(model==='testDirection'){
  const a=n/10,r=t=>2*t-1,h=t=>t*(1-t)*(1+a*r(t)),v=a/30;
  return result(v,chart2(0,1,-1,1,'时间 · 残差与扰动',(X,Y,c,m)=>c(r)+c(h,gold)),'加权积分 '+fmt(v));
 }
 if(model==='energyDrift'){
  const k=n/10,f=x=>x*2**2/2;
  return result(f(k),chart2(-2,2,-4,4,'刚度变化率 · 功率 (W)',(X,Y,c,m)=>c(f)+m(k,f(k))),'功率 '+fmt(f(k))+' W');
 }
 if(model==='areaRate'){
  const r=n/10,f=x=>4/x,v=f(r);
  return result(v,chart2(.5,4,0,8,'距离 (m) · 横向速度 (m/s)',(X,Y,c,m)=>c(f)+m(r,v)),'横向速度 '+fmt(v)+' m/s · 面积速度 '+fmt(r*v/2)+' m²/s');
 }
 if(model==='tensionBottom'){
  const v=n/10,f=x=>10+x*x/2;
  return result(f(v),chart2(0,6,0,30,'速率 (m/s) · 张力 (N)',(X,Y,c,m)=>c(()=>10,axisColor)+c(f)+m(v,f(v))),'张力 '+fmt(f(v))+' N · 径向合力 '+fmt(f(v)-10)+' N');
 }
 if(model==='rollingDetour'){
  const h=n/10,y=199-50*h,v=(4+2*h)/.5-8;
  return result(v,txt(300,26,'俯视 · 同一起点和终点')+line(200,199,400,199,mint)+line(200,199,200,y,gold)+line(200,y,400,y,gold)+line(400,y,400,199,gold)+dot(200,199,mint)+dot(400,199,mint)+txt(300,235,'直行 4 m'),'多转 '+fmt(v)+' rad · '+fmt(v/(2*Math.PI))+' 圈');
 }
 if(model==='spinAxes'){
  const t=n*Math.PI/180,x=300+80*Math.cos(t),y=160-80*Math.sin(t),v=Math.hypot(1+Math.cos(t),Math.sin(t));
  return result(v,txt(300,32,'进动 + 自转 · 白线为合向量')+line(220,160,x,y,'white')+line(220,160,300,160,mint)+line(300,160,x,y,gold)+dot(220,160,mint)+dot(x,y,gold)+txt(300,220,'每段长度代表 1 rad/s'),'总角速度 '+fmt(v)+' rad/s');
 }
 if(model==='inertiaAxes'){
  const t=n*Math.PI/180,x=Math.cos(t),y=Math.sin(t),a=(Math.atan2(2*y,x)-t)*180/Math.PI;
  return result(a,txt(300,25,'水平轴 I₁ = 1 · 竖直轴 I₂ = 2')+line(235,210,430,210,axisColor)+line(235,210,235,40,axisColor)+line(235,210,235+80*x,210-80*y,mint)+line(235,210,235+80*x,210-160*y,gold)+dot(235+80*x,210-80*y,mint)+dot(235+80*x,210-160*y,gold),'方向差 '+fmt(a)+'°');
 }
 if(model==='legendreLine'){
  const p=n/10,v=p/2,h=p*v-v*v;
  return result(h,chart2(-2,2,-4,4,'速度 · 拉格朗日量与切线',(X,Y,c,m)=>c(x=>x*x)+c(x=>p*x-h,gold,...(p>0?[Math.max(-2,(h-4)/p),2]:p<0?[-2,Math.min(2,(h-4)/p)]:[-2,2]))+m(v,v*v)+m(0,-h)),'哈密顿量 '+fmt(h)+' · 切点速度 '+fmt(v));
 }
 if(model==='phaseTurn'){
  const t=n*Math.PI/180,q=Math.cos(t),p=-Math.sin(t);
  return result(p,line(180,125,420,125,axisColor)+line(300,15,300,235,axisColor)+trace(u=>[300+88*Math.cos(u),125+88*Math.sin(u)],0,2*Math.PI)+dot(300+88*q,125-88*p,gold)+txt(454,132,'位置')+txt(230,30,'动量'),'动量 '+fmt(p)+' · 位置 '+fmt(q)+' · 能量 0.5');
 }
 if(model==='wireEnergy'){
  const u=n/10,e=x=>2+x*x/2,h=x=>2-x*x/2;
  return result(e(u)-h(u),chart2(-3,3,-3,7,'竖直速度 · 能量 (J)',(X,Y,c,m)=>c(e)+c(h,gold)+line(X(u),Y(e(u)),X(u),Y(h(u)),'white')+m(u,e(u),mint)+m(u,h(u))),'差值 '+fmt(e(u)-h(u))+' J · E '+fmt(e(u))+' · H '+fmt(h(u)));
 }
 if(model==='phaseShear'){
  const t=n/10,box=(s,c)=>{const x=100+96*s;return line(100,180,196,180,c)+line(196,180,x+96,84,c)+line(x+96,84,x,84,c)+line(x,84,100,180,c)},a=(1+t)-t;
  return result(a,txt(300,31,'横轴位置 · 纵轴动量')+box(0,mint)+box(t,gold)+txt(300,226,'底 1 · 高 1'),'面积 '+fmt(a)+' · 水平跨度 '+fmt(1+t));
 }
 if(model==='orbitAction'){
  const e=n/10,b=Math.sqrt(2*e),a=b/2,area=Math.PI*a*b,ellipse=(r,c)=>trace(t=>[300+17*r*Math.cos(t),128-34*r*Math.sin(t)],0,2*Math.PI,c);
  return result(area/(2*Math.PI),txt(300,22,'相平面 · 固定角频率 2')+line(160,128,440,128,axisColor)+line(300,30,300,232,axisColor)+ellipse(Math.SQRT2,mint)+ellipse(b,gold)+dot(300+34*a,128,'white')+txt(460,135,'q')+txt(328,51,'p'),'作用量 '+fmt(area/(2*Math.PI))+' · 面积 '+fmt(area));
 }
 if(model==='complexArc'){
  const a=n/10,v=-2*a/6;
  return result(v,chart2(0,1,-.1,.6,'复平面 · 从 0 到 1',(X,Y,c,m)=>c(()=>0)+c(x=>a*x*(1-x),gold)+m(.5,a/4)),'实部 0.5 · 虚部 '+fmt(v));
 }
 if(model==='laurentRing'){
  const r=n/10,v=r>1?1/r:r;
  return result(v,txt(300,24,'复平面 · 单位圆与取样点')+line(175,174,425,174,axisColor)+line(300,40,300,229,axisColor)+trace(t=>[300+43*Math.cos(t),174-43*Math.sin(t)],0,Math.PI*2)+dot(343,174,'white')+dot(300,174-43*r,gold)+txt(377,182,'1'),(r===1?'边界 · 都发散':r>1?'负幂':'正幂')+' · 模比 '+fmt(v));
 }
 if(model==='poleCount'){
  const r=n/10,v=2*Number(r>.45)-Number(r>1.15);
  return result(v,line(128,125,472,125,axisColor)+trace(t=>[300+68*r*Math.cos(t),125-68*r*Math.sin(t)],0,2*Math.PI)+dot(269.4,125,gold)+dot(378.2,125,gold)+txt(269,102,'+2')+txt(378,102,'−1'),'留数和 '+v);
 }
 if(model==='cayleyMap'){
  const y=n/10,w=(y-1)/(y+1);
  return result(w,line(65,204,225,204,axisColor)+line(145,35,145,204,mint)+dot(145,204-40*y,gold)+trace(t=>[435+80*Math.cos(t),122-80*Math.sin(t)],0,2*Math.PI)+line(345,122,525,122,axisColor)+dot(435+80*w,122,gold)+txt(145,235,'正虚轴')+txt(435,235,'单位圆'),'像的实部 '+fmt(w)+' · 模 '+fmt(Math.abs(w)));
 }
 if(model==='squareSeries'){
  const f=x=>{let s=0;for(let j=1;j<2*n;j+=2)s+=Math.sin(j*x)/j;return 4*s/Math.PI},x=Math.PI/(2*n);
  return result(f(x),chart2(-1.6,1.6,-1.5,1.5,'相位 · 方波与部分和',(X,Y,c,m)=>c(()=>-1,mint,-1.6,0)+c(()=>1,mint,0,1.6)+c(f,gold)+m(0,0,'white')+m(x,f(x))),'第一峰值 '+fmt(f(x))+' · 位置 '+fmt(x));
 }
 if(model==='rectSpectrum'){
  const a=n/10,w=Math.PI/a,f=x=>x===0?1:Math.sin(a*x)/(a*x);
  return result(w,chart2(-8,8,-.4,1.1,'角频率 · 归一化频谱',(X,Y,c,m)=>c(f)+m(-w,0)+m(w,0)),'正首零点 '+fmt(w)+' rad/s · 原零频值 '+fmt(2*a));
 }
 if(model==='boxOverlap'){
  const t=n/10,l=Math.max(-1,t-1),r=Math.min(1,t+1),v=Math.max(0,r-l);
  return result(v,chart2(-4,4,0,1.5,'积分变量 · 重叠区域',(X,Y,c,m)=>{const box=(x,k)=>line(X(x-1),Y(0),X(x-1),Y(1),k)+line(X(x-1),Y(1),X(x+1),Y(1),k)+line(X(x+1),Y(1),X(x+1),Y(0),k);return '<rect x="'+X(l)+'" y="'+Y(1)+'" width="'+(X(l+v)-X(l))+'" height="'+(Y(0)-Y(1))+'" fill="#448699"/>'+box(0,mint)+box(t,gold)}),'卷积值 '+fmt(v));
 }
 if(model==='laplaceDecay'){
  const s=n/10,f=t=>Math.exp((1-s)*t),v=1/(s-1);
  return result(v,chart2(0,8,0,1,'时间 · 加权信号',(X,Y,c,m)=>c(f)+m(5,f(5))),'总面积 '+fmt(v)+' · 时刻 5 高度 '+fmt(f(5)));
 }
 if(model==='heatMode'){
  const f=t=>Math.exp(-n*n*t);
  return result(f(.25),chart2(0,1,0,1,'时间 · 模式幅度',(X,Y,c,m)=>c(t=>Math.exp(-t))+c(f,gold)+m(.25,f(.25))),'幅度 '+fmt(f(.25))+' · 半衰时间 '+fmt(Math.LN2/n**2));
 }
 if(model==='aliasWave'){
  const a=Math.abs(n-8*Math.round(n/8)),f=k=>t=>Math.cos(2*Math.PI*k*t);
  return result(a,chart2(0,1,-1.2,1.2,'时间 (s) · 采样与折叠',(X,Y,c,m)=>c(f(n))+c(f(a),gold)+Array.from({length:9},(_,i)=>m(i/8,f(n)(i/8),'white')).join('')),'折回 '+a+' Hz · 采样率 8 Hz');
 }
 if(model==='pdeKind'){
  const a=n/10,d=-a,s=Math.sqrt(Math.max(d,0));
  return result(d,chart2(-2,2,-2,6,'特征斜率 · 特征多项式',(X,Y,c,m)=>c(t=>t*t+a)+(d<0?'':m(s,0)+m(-s,0))),(d>0?'双曲型':d<0?'椭圆型':'抛物型')+' · 判别式 '+fmt(d));
 }
 if(model==='splitWave'){
  const t=n/10,f=x=>Math.max(0,1-Math.abs(x))/2,l=x=>f(x+t),r=x=>f(x-t),u=x=>l(x)+r(x);
  return result(u(0),chart2(-4,4,0,1.1,'位置 · 弦位移',(X,Y,c,m)=>c(l,mint,-t-1,1-t)+c(r,gold,t-1,t+1)+'<g stroke-dasharray="6 5">'+c(u,'white')+'</g>'+m(-t,u(-t),mint)+m(t,u(t))),'中心 '+fmt(u(0))+' · 两分量中心间距 '+fmt(2*t));
 }
 if(model==='rodCooling'){
  const t=n/10,f=x=>Math.exp(-t)*Math.sin(Math.PI*x),u=x=>f(x)+.5*Math.exp(-9*t)*Math.sin(3*Math.PI*x);
  return result(u(.5),chart2(0,1,0,1.3,'相对位置 · 温度',(X,Y,c,m)=>c(f)+c(u,gold)+m(.5,u(.5),'white')),'中心温度 '+fmt(u(.5)));
 }
 if(model==='diskMode'){
  const f=r=>r**n;
  return result(f(.5),chart2(0,1,0,1,'半径 · 温差',(X,Y,c,m)=>c(r=>r)+c(f,gold)+m(.5,f(.5),'white')),'中间半径温差 '+fmt(f(.5)));
 }
 if(model==='orthogonalModes'){
  const f=x=>Math.sin(Math.PI*x),g=x=>f(n*x),v=Array.from({length:256},(_,i)=>f(i/256)*g(i/256)).reduce((a,b)=>a+b,0)*Math.PI/256;
  return result(v,chart2(0,1,-1.1,1.1,'相对位置 · 模式与乘积',(X,Y,c,m)=>c(f)+c(g,gold)+'<g stroke-dasharray="5 4">'+c(x=>f(x)*g(x),'white')+'</g>'),'内积 '+fmt(v)+(n===1?' · 同阶':' · 正交'));
 }
 if(model==='greenPoint'){
  const a=n/100,h=a*(1-a);
  return result(h,chart2(0,1,0,.3,'位置 · 点源响应',(X,Y,c,m)=>c(x=>x*(1-a),mint,0,a)+c(x=>a*(1-x),mint,a,1)+m(a,h)),'峰值 '+fmt(h)+' · 斜率跳跃 −1');
 }
 if(model==='legendreParity'){
  const f=x=>{let a=1,b=x;for(let j=1;j<n;j++)[a,b]=[b,((2*j+1)*x*b-j*a)/(j+1)];return n?b:a};
  return result(f(0),chart2(-1,1,-1,1,'余纬余弦 · 勒让德模式',(X,Y,c,m)=>c(f)+m(0,f(0))),'赤道值 '+fmt(f(0))+' · 南极值 '+fmt(f(-1)));
 }
 if(model==='hermiteNodes'){
  const f=x=>{let a=Math.exp(-x*x/2)/Math.PI**.25,b=Math.SQRT2*x*a;for(let k=1;k<n;k++)[a,b]=[b,Math.sqrt(2/(k+1))*x*b-Math.sqrt(k/(k+1))*a];return n?b:a};
  const roots=[];for(let j=-100;j<100;j++){let l=j/20,r=(j+1)/20;if(f(l)===0)roots.push(l);else if(f(l)*f(r)<0){for(let k=0;k<20;k++){const u=(l+r)/2;if(f(l)*f(u)<=0)r=u;else l=u}roots.push((l+r)/2)}}
  return result(roots.length,chart2(-5,5,-.8,.8,'位置 · 波函数',(X,Y,c,m)=>c(f)+roots.map(x=>m(x,0)).join('')),'节点数 '+roots.length+' · 中心值 '+fmt(f(0)));
 }
 if(model==='peakWidth'){
  const w=1/Math.sqrt(n),f=x=>Math.exp(-n*x*x),g=x=>f(x)*Math.exp(-n*x**4);
  return result(w,chart2(-1.5,1.5,0,1.1,'位置 · 精确峰与高斯近似',(X,Y,c,m)=>c(f)+c(g,gold)+m(w,f(w),'white')+m(w,g(w))),'半宽 '+fmt(w)+' · 高度差 '+fmt(f(w)-g(w)));
 }
 if(model==='ritzBound'){
  const a=n/10,f=x=>Math.sin(Math.PI*x),g=x=>f(x)+a*f(2*x),v=(1+4*a*a)/(1+a*a);
  return result(v,chart2(0,1,-3,3,'相对位置 · 试探曲线',(X,Y,c,m)=>c(f)+c(g,gold)),'上界 '+fmt(v)+' · 超出 '+fmt(v-1));
 }
 if(model==='stringEnergy'){
  const k=x=>Math.sin(x*Math.PI/180)**2,u=x=>Math.cos(x*Math.PI/180)**2;
  return result(k(n),chart2(0,360,0,1.1,'相位 (°) · 全弦能量占比',(X,Y,c,m)=>c(()=>1,'white')+c(k)+c(u,gold)+line(X(n),Y(0),X(n),Y(1),axisColor)+m(n,k(n),mint)+m(n,u(n))),'动能 '+fmt(100*k(n))+'% · 势能 '+fmt(100*u(n))+'% · 合计 '+fmt(100*(k(n)+u(n)))+'%');
 }
 if(model==='flashOrder'){
  const b=n/10,f=x=>-x/Math.sqrt(1-x*x);
  return result(f(b),chart2(-.8,.8,-1.5,1.5,'速度比 · 右减左时差 (s)',(X,Y,c,m)=>c(f)+m(b,f(b))),'时差 '+fmt(f(b))+' s · '+(b>0?'右侧先':b<0?'左侧先':'同时'));
 }
 if(model==='lightClock'){
  const b=n/100,t=1/Math.sqrt(1-b*b),d=t*b,s=Math.min(144,350/(d||1)),x=135+s*d;
  return result(t,txt(300,28,'实验室 · 单程光路')+line(135,198,x,198,mint)+line(x,198,x,198-s,'white')+line(135,198,x,198-s,gold)+dot(x,198-s,gold)+txt(300,235,'横移 '+fmt(d)+' 光秒'),'单程 '+fmt(t)+' s · 往返 '+fmt(2*t)+' s');
 }
 if(model==='rodMeasure'){
  const b=n/100,l=10*Math.sqrt(1-b*b);
  return result(l,txt(300,38,'静止长度 · 10 m')+line(90,75,510,75,mint)+line(90,162,90+42*l,162,gold)+dot(90,162,gold)+dot(90+42*l,162,gold)+txt(300,215,'实验室同时标记两端'),'测得长度 '+fmt(l)+' m');
 }
 if(model==='boostEvent'){
  const b=n/10,X=t=>(3-5*t)/Math.sqrt(1-t*t),T=t=>(5-3*t)/Math.sqrt(1-t*t),x=X(b),y=T(b);
  return result(x,chart2(-2,12,0,13,'位置与时间坐标 (光秒)',(A,B,c,m)=>trace(t=>[A(X(t)),B(T(t))],-.8,.8)+m(x,y)),'位置 '+fmt(x)+' 光秒 · 时刻 '+fmt(y)+' s · 平方差 '+fmt(y*y-x*x));
 }
 if(model==='speedSum'){
  const b=n/10,f=x=>(x+.6)/(1+.6*x);
  return result(f(b),chart2(-1,1,-1.2,1.7,'车内速度比 · 地面速度比',(X,Y,c,m)=>c(x=>x+.6)+c(f,gold)+m(b,f(b))),'地面速度比 '+fmt(f(b))+' · 直接相加 '+fmt(b+.6));
 }
 if(model==='causalCone'){
  const a=n/10,v=4-a*a;
  return result(v,txt(300,23,'位置 · 光速乘时间')+line(75,210,525,210,axisColor)+line(300,210,300,38,axisColor)+line(140,50,460,50,'#50637b')+line(300,210,140,50,mint)+line(300,210,460,50,mint)+line(95,130,505,130,axisColor)+dot(300,210,'white')+dot(300+40*a,130,gold)+txt(300,240,'原点 · 第一事件'),(v>0?'类时':v<0?'类空':'类光')+' · 间隔平方 '+fmt(v));
 }
 if(model==='lowerIndex'){
  const x=n/10,f=t=>9-t*t;
  return result(f(x),chart2(-5,5,-16,35,'空间分量 · 两种平方和',(X,Y,c,m)=>c(f)+c(t=>9+t*t,gold)+m(x,f(x),mint)+m(x,9+x*x)),'自内积 '+fmt(f(x))+' · 下标分量 '+fmt(-x));
 }
 if(model==='properVelocity'){
  const b=n/100,g=x=>1/Math.sqrt(1-x*x),u=x=>g(x)*x;
  return result(u(b),chart2(-.95,.95,-3.5,3.5,'速度比 · 四维速度分量',(X,Y,c,m)=>c(g)+c(u,gold)+m(b,g(b),mint)+m(b,u(b))),'空间 '+fmt(u(b))+' · 时间 '+fmt(g(b))+' · 平方差 '+fmt(g(b)**2-u(b)**2));
 }
 if(model==='energyShell'){
  const p=n/10,f=x=>Math.hypot(1,x),e=f(p);
  return result(e,chart2(-4,4,0,4.5,'归一化动量 · 能量',(X,Y,c,m)=>c(f)+c(Math.abs,gold)+m(p,e,mint)),'总能 '+fmt(e)+' · 动能 '+fmt(e-1));
 }
 if(model==='photonBalance'){
  const a=n/100,x=205*a;
  return result(1-a,txt(300,55,'初始静能 = 1')+line(95,126,505,126,gold)+line(95+x,126,505-x,126,mint)+dot(95+x,126,mint)+dot(505-x,126,mint)+txt(300,190,'两束光各占 '+fmt(a/2)),'剩余质量 '+fmt(1-a)+' · 辐射总能 '+fmt(a));
 }
 if(model==='mergeMass'){
  const b=n/100,f=x=>2/Math.sqrt(1-x*x);
  return result(f(b),chart2(0,.9,0,5,'速率比 · 合体质量',(X,Y,c,m)=>c(()=>2,axisColor)+c(f)+m(b,f(b))),'合体质量 '+fmt(f(b))+' · 增量 '+fmt(f(b)-2));
 }
 if(model==='properAccel'){
  const u=n/10,f=x=>x/Math.hypot(1,x);
  return result(f(u),chart2(0,5,0,1.2,'实验室时间 · 速度比',(X,Y,c,m)=>c(()=>1,'white')+c(x=>x,gold,0,1.2)+c(f)+m(u,f(u),mint)),'速度比 '+fmt(f(u))+' · 距光速 '+fmt(1-f(u)));
 }
 if(model==='fieldMix'){
  const b=n/100,g=x=>1/Math.sqrt(1-x*x),e=x=>-x*g(x);
  return result(e(b),chart2(-.9,.9,-2.5,2.5,'速度比 · 归一化场分量',(X,Y,c,m)=>c(g)+c(e,gold)+m(b,g(b),mint)+m(b,e(b))),'电场 '+fmt(e(b))+' · 磁场 '+fmt(g(b))+' · 平方差 '+fmt(g(b)**2-e(b)**2));
 }
 if(model==='chargeVolume'){
  const b=n/100,v=x=>Math.sqrt(1-x*x),d=x=>1/v(x);
  return result(d(b),chart2(0,.95,0,3.5,'速度比 · 密度与体积比',(X,Y,c,m)=>c(d)+c(v,gold)+c(()=>1,'white')+m(b,d(b),mint)+m(b,v(b))),'密度比 '+fmt(d(b))+' · 体积比 '+fmt(v(b))+' · 总量比 '+fmt(d(b)*v(b)));
 }
 if(model==='gaugeShift'){
  const a=n/10,f=x=>1+x,g=x=>-x;
  return result(g(a),chart2(-2,2,-2,3,'规范参数 · 电场分项',(X,Y,c,m)=>c(f)+c(g,gold)+c(()=>1,'white')+m(a,f(a),mint)+m(a,g(a))),'矢势项 '+fmt(g(a))+' · 标势项 '+fmt(f(a))+' · 总场 '+fmt(f(a)+g(a)));
 }
 if(model==='fieldClass'){
  const r=n/10,f=x=>1-x*x;
  return result(f(r),chart2(0,2,-3,1,'场强比 · 归一化不变量',(X,Y,c,m)=>c(f)+m(r,f(r))),(r===1?'零型 · 无消场系':r<1?'磁型 · 消电速度比 '+fmt(r):'电型 · 消磁速度比 '+fmt(1/r))+' · 不变量比 '+fmt(f(r)));
 }
 if(model==='chargeFlux'){
  const i=n/10,f=x=>1-x;
  return result(f(i),chart2(-3,3,-2,4,'右端电流 (A) · 电荷变化率',(X,Y,c,m)=>c(f)+m(i,f(i))),'变化率 '+fmt(f(i))+' C/s · 左端 1 A');
 }
 if(model==='slowAction'){
  const b=n/100,f=x=>1-Math.sqrt(1-x*x),g=x=>x*x/2;
  return result(f(b),chart2(0,.95,0,.75,'速度比 · 移去常数后的量',(X,Y,c,m)=>c(f)+c(g,gold)+m(b,f(b),mint)+m(b,g(b))),'精确 '+fmt(f(b))+' · 近似 '+fmt(g(b))+' · 差 '+fmt(f(b)-g(b)));
 }
 if(model==='fluidBoost'){
  const b=n/100,g=x=>1/(1-x*x),f=x=>4*g(x)/3-1/3;
  return result(f(b),chart2(-.8,.8,0,3.6,'速度比 · 实验室能量密度',(X,Y,c,m)=>c(f)+c(g,gold)+m(b,f(b),mint)+m(b,g(b))),'能量密度 '+fmt(f(b))+' · 无压 '+fmt(g(b)));
 }
 if(model==='larmorRatio'){
  const a=n/10,f=x=>x*x;
  return result(f(a),chart2(-3,3,0,9,'加速度比 · 总辐射功率比',(X,Y,c,m)=>c(f)+m(a,f(a))),'功率比 '+fmt(f(a))+' · 加速度比 '+fmt(a));
 }
 if(model==='pressureInertia'){
  const r=n/10,f=x=>1/(1+x);
  return result(f(r),chart2(0,1,0,2,'压强比 · 加速度比与惯性比',(X,Y,c,m)=>c(f,gold)+c(x=>1+x)+m(r,f(r))+m(r,1+r,mint)),'加速度比 '+fmt(f(r))+' · 惯性比 '+fmt(1+r));
 }
 if(model==='massReview'){
  const b=n/10,e=x=>(5-3*x)/Math.sqrt(1-x*x),p=x=>(3-5*x)/Math.sqrt(1-x*x),mass=Math.sqrt(e(b)**2-p(b)**2);
  return result(mass,chart2(-.8,.8,-2,13,'速度比 · 总能量、动量与质量',(X,Y,c,m)=>c(()=>4,'white')+c(e)+c(p,gold)+m(b,e(b),mint)+m(b,p(b))),'系统质量 '+fmt(mass)+' · 总能 '+fmt(e(b))+' · 总动量 '+fmt(p(b)));
 }
 if(model==='esuForce'){
  const r=n/10,f=x=>1/(x*x);
  return result(f(r),chart2(.5,4,0,4,'距离 (cm) · 斥力 (dyn)',(X,Y,c,m)=>c(f)+m(r,f(r))),'斥力 '+fmt(f(r))+' dyn · 乘距离平方 '+fmt(f(r)*r*r));
 }
 if(model==='fieldPair'){
  const q=n/10,arrow=(y,v,c,s)=>{const x=300+68*v,d=9*Math.sign(v);return txt(88,y+6,s)+line(300,y,x,y,c)+(v?line(x-d,y-6,x,y,c)+line(x-d,y+6,x,y,c):dot(x,y,c))};
  return result(1-q,line(300,18,300,230,axisColor)+arrow(46,1,mint,'左源')+arrow(124,-q,gold,'右源')+arrow(202,1-q,'white','合场'),'合场 '+fmt(1-q)+' · 右源贡献 '+fmt(-q));
 }
 if(model==='gaussSphere'){
  const r=n/10,e=x=>1/(x*x),a=x=>x*x,v=4*Math.PI*a(r)*e(r);
  return result(v,chart2(.5,4,0,16,'半径 · 场强与面积因子',(X,Y,c,m)=>c(e)+c(a,gold)+c(()=>1,'white')+m(r,e(r),mint)+m(r,a(r))),'通量 '+fmt(v)+' · 场强 '+fmt(e(r))+' · 面积因子 '+fmt(a(r)));
 }
 if(model==='magneticTilt'){
  const t=n*Math.PI/180,x=Math.cos(t),y=Math.sin(t);
  return result(x,line(75,127,165,127,mint)+line(152,118,165,127,mint)+line(152,136,165,127,mint)+txt(120,165,'磁场')+line(310-97*y,127-97*x,310+97*y,127+97*x,'white')+line(310,127,310+82*x,127-82*y,gold)+dot(310+82*x,127-82*y,gold)+txt(485,135,'正法线'),'磁通 '+fmt(x)+' · 夹角 '+n+'°');
 }
 if(model==='displacementDisk'){
  const r=n/10,f=x=>Math.min(1,x)**2;
  return result(f(r),chart2(0,2,0,1.1,'半径比 · 位移电流占比',(X,Y,c,m)=>c(f)+m(r,f(r))),'占比 '+fmt(f(r))+' · 覆盖 '+fmt(100*f(r))+'%');
 }
 if(model==='inducedLoop'){
  const f=x=>Math.cos(x*Math.PI/180),g=x=>Math.sin(x*Math.PI/180);
  return result(g(n),chart2(0,360,-1.1,1.1,'相位 (°) · 磁通与电动势',(X,Y,c,m)=>c(f)+c(g,gold)+m(n,f(n),mint)+m(n,g(n))),'电动势 '+fmt(g(n))+' · 磁通 '+fmt(f(n)));
 }
 if(model==='continuityCheck'){
  const x=n/10,f=t=>1+t;
  return result(f(x),chart2(-3,3,-2,4,'密度变化率 · 守恒残差',(X,Y,c,m)=>c(f)+m(x,f(x))),'残差 '+fmt(f(x))+(n===-10?' · 相容':' · 不相容'));
 }
 if(model==='planeFields'){
  const a=Math.cos(n*Math.PI/180),s=86*a,d=Math.sign(s)*9;
  return result(a*a,line(180,125,420,125,axisColor)+line(300,18,300,232,axisColor)+line(300,125,300+s,125,mint)+line(300,125,300,125-s,gold)+(Math.abs(s)>10?line(300+s-d,119,300+s,125,mint)+line(300+s-d,131,300+s,125,mint)+line(294,125-s+d,300,125-s,gold)+line(306,125-s+d,300,125-s,gold):dot(300+s,125,mint)+dot(300,125-s,gold))+txt(485,132,'电场 x')+txt(220,38,'磁场 y'),'能流比 '+fmt(a*a)+' · 两场分量 '+fmt(a));
 }
 if(model==='poyntingScale'){
  const a=n/10,f=x=>x*x;
  return result(f(a),chart2(0,3,0,9,'振幅比 · 平均能流比',(X,Y,c,m)=>'<g stroke-dasharray="6 5">'+c(x=>x,axisColor)+'</g>'+c(f)+m(a,f(a))),'能流比 '+fmt(f(a))+' · 平均能量密度比 '+fmt(a*a));
 }
 if(model==='gaussianGauge'){
  const a=n/10,f=x=>1+a*x,g=x=>-a*x;
  return result(f(1),chart2(-1,1,-2,3,'位置 · 电场两项与总和',(X,Y,c,m)=>c(f)+c(g,gold)+c(()=>1,'white')+m(1,f(1),mint)+m(1,g(1))),'右端标势项 '+fmt(f(1))+' · 矢势项 '+fmt(g(1))+' · 总场 1');
 }
 if(model==='lorenzBalance'){
  const a=n/10,f=x=>x+1;
  return result(f(a),chart2(-2,2,-2,3,'矢势散度 · 规范条件左端',(X,Y,c,m)=>c(f)+c(x=>x,gold)+m(a,f(a),mint)+m(a,a)),'洛伦兹残差 '+fmt(f(a))+' · 库仑残差 '+fmt(a));
 }
 if(model==='driftSpeed'){
  const a=n/10,f=x=>1/x;
  return result(f(a),chart2(.5,4,0,2,'截面积比 · 漂移速率比',(X,Y,c,m)=>c(f)+m(a,f(a))),'漂移速率比 '+fmt(f(a))+' · 电流比 '+fmt(a*f(a)));
 }
 if(model==='loopAxis'){
  const a=n/10,f=x=>1/(1+x*x)**1.5;
  return result(f(a),chart2(-3,3,0,1.1,'轴向距离比 · 磁场比',(X,Y,c,m)=>c(f)+m(a,f(a))),'磁场比 '+fmt(f(a)));
 }
 if(model==='wireProfile'){
  const a=n/10,f=x=>x<=1?x:1/x;
  return result(f(a),chart2(0,3,0,1.1,'径向距离比 · 场强比',(X,Y,c,m)=>c(f,mint,0,1)+c(f,gold,1,3)+m(a,f(a))),'场强比 '+fmt(f(a))+' · 电流占比 '+fmt(Math.min(1,a*a)));
 }
 if(model==='coilEnergy'){
  const a=n/10,f=x=>x*x;
  return result(f(a),chart2(-3,3,0,9,'电流比 · 储能比',(X,Y,c,m)=>c(f)+m(a,f(a))),'储能比 '+fmt(f(a)));
 }
 if(model==='sourceDelay'){
  const a=5-n/10,f=x=>Math.exp(-2*(x-2)**2);
  return result(a,chart2(0,5,0,1.1,'源时间 / s · 源强',(X,Y,c,m)=>c(f)+line(X(a),Y(0),X(a),Y(f(a)),gold)+m(a,f(a))),'源时刻 '+fmt(a)+' s · 源强 '+fmt(f(a)));
 }
 if(model==='dipoleLobes'){
  const a=n*Math.PI/180,f=t=>Math.sin(t)**2,p=t=>[300+150*f(t)*Math.sin(t),135-150*f(t)*Math.cos(t)];
  return result(f(a),txt(300,25,'偶极轴 · 方向功率比')+line(300,38,300,238,axisColor)+trace(p,0,2*Math.PI)+line(300,135,...p(a),gold)+dot(...p(a),gold),'功率比 '+fmt(f(a)));
 }
 if(model==='boostPureE'){
  const a=n/10,e=x=>1/Math.sqrt(1-x*x),b=x=>-x*e(x);
  return result(b(a),chart2(-.9,.9,-2.4,2.4,'速度比 · 场分量',(X,Y,c,m)=>c(e)+c(b,gold)+m(a,e(a),mint)+m(a,b(a))),'磁场分量 '+String(fmt(b(a))).replace('-','−')+' · 电场 '+fmt(e(a))+' · 平方差 '+fmt(e(a)**2-b(a)**2));
 }
 if(model==='fieldAction'){
  const a=n/10,f=x=>1-x*x,u=x=>1+x*x;
  return result(f(a),chart2(0,2,-3,5,'磁电比 · 两种密度',(X,Y,c,m)=>c(f)+c(u,gold)+m(a,f(a),mint)+m(a,u(a))),'场项 '+fmt(f(a))+' · 能量密度 '+fmt(u(a)));
 }
 if(model==='counterFlux'){
  const a=n/10,f=x=>(1-x*x)/(1+x*x);
  return result(f(a),chart2(0,2,-1,1,'反向波振幅比 · 能流比',(X,Y,c,m)=>c(f)+m(a,f(a))),'能流比 '+fmt(f(a))+' · 总能量密度比 '+fmt(1+a*a));
 }
 if(model==='larmorHarmonic'){
  const a=n/10,f=x=>x**4,g=x=>x*x;
  return result(f(a),chart2(.5,2,0,16,'频率比 · 功率与加速度振幅比',(X,Y,c,m)=>c(f)+c(g,gold)+m(a,f(a),mint)+m(a,g(a))),'功率比 '+fmt(f(a))+' · 加速度振幅比 '+fmt(g(a)));
 }
 if(model==='beamingWidth'){
  const a=1/n,y=420*Math.tan(a);
  return result(a,txt(300,25,'瞬时速度方向与特征半角')+line(82,135,502,135,mint)+line(82,135,502,135-y,gold)+line(82,135,502,135+y,gold)+dot(82,135,mint),'半角约 '+fmt(a)+' rad · 全角约 '+fmt(2*a)+' rad');
 }
 if(model==='polarArc'){
  const a=n/10,f=x=>x*.2,lo=1/10,hi=50/10,ys=Array.from({length:201},(_,i)=>f(lo+(hi-lo)*i/200)),bottom=Math.min(0,...ys),top=Math.max(0,...ys);
  return result(f(a),chart2(lo,hi,bottom-.05*(top-bottom),top+.05*(top-bottom),'半径（米） · 弧长（米）',(X,Y,c,m)=>c(f)+m(a,f(a))),'弧长（米） '+fmt(f(a))+' · 半径（米） '+fmt(a));
 }
 if(model==='dualScale'){
  const a=n/10,f=x=>6/x,lo=5/10,hi=40/10,ys=Array.from({length:201},(_,i)=>f(lo+(hi-lo)*i/200)),bottom=Math.min(0,...ys),top=Math.max(0,...ys);
  return result(f(a),chart2(lo,hi,bottom-.05*(top-bottom),top+.05*(top-bottom),'基矢伸长倍数 · 矢量分量',(X,Y,c,m)=>c(f)+m(a,f(a))),'矢量分量 '+fmt(f(a))+' · 基矢伸长倍数 '+fmt(a));
 }
 if(model==='polarConnection'){
  const a=n/10,f=x=>1/x,lo=5/10,hi=40/10,ys=Array.from({length:201},(_,i)=>f(lo+(hi-lo)*i/200)),bottom=Math.min(0,...ys),top=Math.max(0,...ys);
  return result(f(a),chart2(lo,hi,bottom-.05*(top-bottom),top+.05*(top-bottom),'半径 · 联络系数',(X,Y,c,m)=>c(f)+m(a,f(a))),'联络系数 '+fmt(f(a))+' · 半径 '+fmt(a));
 }
 if(model==='greatCircle'){
  const a=n/1,f=x=>x*Math.PI/180-2*Math.sin(x*Math.PI/360),lo=0/1,hi=90/1,ys=Array.from({length:201},(_,i)=>f(lo+(hi-lo)*i/200)),bottom=Math.min(0,...ys),top=Math.max(0,...ys);
  return result(f(a),chart2(lo,hi,bottom-.05*(top-bottom),top+.05*(top-bottom),'圆心角（度） · 弧弦差',(X,Y,c,m)=>c(f)+m(a,f(a))),'弧弦差 '+fmt(f(a))+' · 圆心角（度） '+fmt(a));
 }
 if(model==='sphereTransport'){
  const a=n/10,f=x=>x/4,lo=0/10,hi=30/10,ys=Array.from({length:201},(_,i)=>f(lo+(hi-lo)*i/200)),bottom=Math.min(0,...ys),top=Math.max(0,...ys);
  return result(f(a),chart2(lo,hi,bottom-.05*(top-bottom),top+.05*(top-bottom),'围成面积 · 转角（弧度）',(X,Y,c,m)=>c(f)+m(a,f(a))),'转角（弧度） '+fmt(f(a))+' · 围成面积 '+fmt(a));
 }
 if(model==='curvatureCount'){
  const a=n/1,f=x=>Math.round(x*x*(x*x-1)/12),lo=2/1,hi=8/1,ys=Array.from({length:201},(_,i)=>f(lo+(hi-lo)*i/200)),bottom=Math.min(0,...ys),top=Math.max(0,...ys);
  return result(f(a),chart2(lo,hi,bottom-.05*(top-bottom),top+.05*(top-bottom),'空间维数 · 独立分量',(X,Y,c,m)=>c(f)+m(a,f(a))),'独立分量 '+fmt(f(a))+' · 空间维数 '+fmt(a));
 }
 if(model==='sphereScalar'){
  const a=n/10,f=x=>2/x**2,lo=5/10,hi=40/10,ys=Array.from({length:201},(_,i)=>f(lo+(hi-lo)*i/200)),bottom=Math.min(0,...ys),top=Math.max(0,...ys);
  return result(f(a),chart2(lo,hi,bottom-.05*(top-bottom),top+.05*(top-bottom),'球半径 · 标量曲率',(X,Y,c,m)=>c(f)+m(a,f(a))),'标量曲率 '+fmt(f(a))+' · 球半径 '+fmt(a));
 }
 if(model==='bianchiCancel'){
  const a=n/10,f=x=>.5-x,lo=0/10,hi=20/10,ys=Array.from({length:201},(_,i)=>f(lo+(hi-lo)*i/200)),bottom=Math.min(0,...ys),top=Math.max(0,...ys);
  return result(f(a),chart2(lo,hi,bottom-.05*(top-bottom),top+.05*(top-bottom),'迹项系数 · 散度系数',(X,Y,c,m)=>c(f)+m(a,f(a))),'散度系数 '+fmt(f(a))+' · 迹项系数 '+fmt(a));
 }
 if(model==='einsteinMatch'){
  const a=n/1,f=x=>x/8,lo=0/1,hi=16/1,ys=Array.from({length:201},(_,i)=>f(lo+(hi-lo)*i/200)),bottom=Math.min(0,...ys),top=Math.max(0,...ys);
  return result(f(a),chart2(lo,hi,bottom-.05*(top-bottom),top+.05*(top-bottom),'耦合系数倍数 · 牛顿源项倍数',(X,Y,c,m)=>c(f)+m(a,f(a))),'牛顿源项倍数 '+fmt(f(a))+' · 耦合系数倍数 '+fmt(a));
 }
 if(model==='schwarzFactor'){
  const a=n/10,f=x=>1-1/x,lo=10/10,hi=100/10,ys=Array.from({length:201},(_,i)=>f(lo+(hi-lo)*i/200)),bottom=Math.min(0,...ys),top=Math.max(0,...ys);
  return result(f(a),chart2(lo,hi,bottom-.05*(top-bottom),top+.05*(top-bottom),'半径与视界半径比 · 时间项因子',(X,Y,c,m)=>c(f)+m(a,f(a))),'时间项因子 '+fmt(f(a))+' · 半径与视界半径比 '+fmt(a));
 }
 if(model==='weakBending'){
  const a=n/1,f=x=>20/x,lo=10/1,hi=100/1,ys=Array.from({length:201},(_,i)=>f(lo+(hi-lo)*i/200)),bottom=Math.min(0,...ys),top=Math.max(0,...ys);
  return result(f(a),chart2(lo,hi,bottom-.05*(top-bottom),top+.05*(top-bottom),'碰撞参数比 · 偏折角（毫弧度）',(X,Y,c,m)=>c(f)+m(a,f(a))),'偏折角（毫弧度） '+fmt(f(a))+' · 碰撞参数比 '+fmt(a));
 }
 if(model==='staticClock'){
  const a=n/10,f=x=>Math.sqrt(1-1/x),lo=11/10,hi=100/10,ys=Array.from({length:201},(_,i)=>f(lo+(hi-lo)*i/200)),bottom=Math.min(0,...ys),top=Math.max(0,...ys);
  return result(f(a),chart2(lo,hi,bottom-.05*(top-bottom),top+.05*(top-bottom),'发射半径比 · 远方频率比',(X,Y,c,m)=>c(f)+m(a,f(a))),'远方频率比 '+fmt(f(a))+' · 发射半径比 '+fmt(a));
 }
 if(model==='photonPeak'){
  const a=n/10,f=x=>6.75*(x-1)/x**3,lo=10/10,hi=50/10,ys=Array.from({length:201},(_,i)=>f(lo+(hi-lo)*i/200)),bottom=Math.min(0,...ys),top=Math.max(0,...ys);
  return result(f(a),chart2(lo,hi,bottom-.05*(top-bottom),top+.05*(top-bottom),'半径比 · 归一化势',(X,Y,c,m)=>c(f)+m(a,f(a))),'归一化势 '+fmt(f(a))+' · 半径比 '+fmt(a));
 }
 if(model==='horizonScalar'){
  const a=n/10,f=x=>x**(-6),lo=8/10,hi=30/10,ys=Array.from({length:201},(_,i)=>f(lo+(hi-lo)*i/200)),bottom=Math.min(0,...ys),top=Math.max(0,...ys);
  return result(f(a),chart2(lo,hi,bottom-.05*(top-bottom),top+.05*(top-bottom),'半径比 · 曲率平方比',(X,Y,c,m)=>c(f)+m(a,f(a))),'曲率平方比 '+fmt(f(a))+' · 半径比 '+fmt(a));
 }
 if(model==='horizonEntropy'){
  const a=n/10,f=x=>x*x,lo=5/10,hi=40/10,ys=Array.from({length:201},(_,i)=>f(lo+(hi-lo)*i/200)),bottom=Math.min(0,...ys),top=Math.max(0,...ys);
  return result(f(a),chart2(lo,hi,bottom-.05*(top-bottom),top+.05*(top-bottom),'质量比 · 熵比',(X,Y,c,m)=>c(f)+m(a,f(a))),'熵比 '+fmt(f(a))+' · 质量比 '+fmt(a));
 }
 if(model==='cosmicStretch'){
  const a=n/10,f=x=>1/x-1,lo=2/10,hi=20/10,ys=Array.from({length:201},(_,i)=>f(lo+(hi-lo)*i/200)),bottom=Math.min(0,...ys),top=Math.max(0,...ys);
  return result(f(a),chart2(lo,hi,bottom-.05*(top-bottom),top+.05*(top-bottom),'发射尺度因子 · 红移量',(X,Y,c,m)=>c(f)+m(a,f(a))),'红移量 '+fmt(f(a))+' · 发射尺度因子 '+fmt(a));
 }
 if(model==='radiationMatter'){
  const a=n/10,f=x=>1/x,lo=2/10,hi=40/10,ys=Array.from({length:201},(_,i)=>f(lo+(hi-lo)*i/200)),bottom=Math.min(0,...ys),top=Math.max(0,...ys);
  return result(f(a),chart2(lo,hi,bottom-.05*(top-bottom),top+.05*(top-bottom),'相对尺度因子 · 辐射物质密度比',(X,Y,c,m)=>c(f)+m(a,f(a))),'辐射物质密度比 '+fmt(f(a))+' · 相对尺度因子 '+fmt(a));
 }
 if(model==='cosmicQ'){
  const a=n/10,f=x=>(1+3*x)/2,lo=-15/10,hi=10/10,ys=Array.from({length:201},(_,i)=>f(lo+(hi-lo)*i/200)),bottom=Math.min(0,...ys),top=Math.max(0,...ys);
  return result(f(a),chart2(lo,hi,bottom-.05*(top-bottom),top+.05*(top-bottom),'状态参数 · 减速参数',(X,Y,c,m)=>c(f)+m(a,f(a))),'减速参数 '+fmt(f(a))+' · 状态参数 '+fmt(a));
 }
 if(model==='strainArms'){
  const a=n/10,f=x=>.004*x,lo=-20/10,hi=20/10,ys=Array.from({length:201},(_,i)=>f(lo+(hi-lo)*i/200)),bottom=Math.min(0,...ys),top=Math.max(0,...ys);
  return result(f(a),chart2(lo,hi,bottom-.05*(top-bottom),top+.05*(top-bottom),'应变（十的负21次方） · 臂差（飞米）',(X,Y,c,m)=>c(f)+m(a,f(a))),'臂差（飞米） '+fmt(f(a))+' · 应变（十的负21次方） '+fmt(a));
 }
 if(model==='octantReview'){
  const a=n/10,f=x=>Math.PI*x*x/2,lo=5/10,hi=40/10,ys=Array.from({length:201},(_,i)=>f(lo+(hi-lo)*i/200)),bottom=Math.min(0,...ys),top=Math.max(0,...ys);
  return result(f(a),chart2(lo,hi,bottom-.05*(top-bottom),top+.05*(top-bottom),'球半径 · 三角形面积',(X,Y,c,m)=>c(f)+m(a,f(a))),'三角形面积 '+fmt(f(a))+' · 球半径 '+fmt(a));
 }
 if(model==='intervalClass'){
  const a=n/10,f=x=>4-x*x,lo=0/10,hi=40/10,ys=Array.from({length:201},(_,i)=>f(lo+(hi-lo)*i/200)),bottom=Math.min(0,...ys),top=Math.max(0,...ys);
  return result(f(a),chart2(lo,hi,bottom-.05*(top-bottom),top+.05*(top-bottom),'空间间距 · 间隔平方',(X,Y,c,m)=>c(f)+m(a,f(a))),'间隔平方 '+fmt(f(a))+' · 空间间距 '+fmt(a));
 }
 if(model==='kgPacket'){
  const a=n/10,f=x=>x/Math.hypot(2,x),lo=0/10,hi=50/10,ys=Array.from({length:201},(_,i)=>f(lo+(hi-lo)*i/200)),bottom=Math.min(0,...ys),top=Math.max(0,...ys);
  return result(f(a),chart2(lo,hi,bottom-.05*(top-bottom),top+.05*(top-bottom),'波数 · 群速度',(X,Y,c,m)=>c(f)+m(a,f(a))),'群速度 '+fmt(f(a))+' · 波数 '+fmt(a));
 }
 if(model==='gaugePieces'){
  const a=n/10,f=x=>3+x,lo=-30/10,hi=30/10,ys=Array.from({length:201},(_,i)=>f(lo+(hi-lo)*i/200)),bottom=Math.min(0,...ys),top=Math.max(0,...ys);
  return result(f(a),chart2(lo,hi,bottom-.05*(top-bottom),top+.05*(top-bottom),'规范参数 · 标势贡献',(X,Y,c,m)=>c(f)+m(a,f(a))),'标势贡献 '+fmt(f(a))+' · 规范参数 '+fmt(a));
 }
 if(model==='poyntingBudget'){
  const a=n/10,f=x=>-1-x,lo=-20/10,hi=40/10,ys=Array.from({length:201},(_,i)=>f(lo+(hi-lo)*i/200)),bottom=Math.min(0,...ys),top=Math.max(0,...ys);
  return result(f(a),chart2(lo,hi,bottom-.05*(top-bottom),top+.05*(top-bottom),'净流出功率 · 储能变化率',(X,Y,c,m)=>c(f)+m(a,f(a))),'储能变化率 '+fmt(f(a))+' · 净流出功率 '+fmt(a));
 }
 if(model==='dipoleError'){
  const a=n/1,f=x=>100/x**2,lo=2/1,hi=30/1,ys=Array.from({length:201},(_,i)=>f(lo+(hi-lo)*i/200)),bottom=Math.min(0,...ys),top=Math.max(0,...ys);
  return result(f(a),chart2(lo,hi,bottom-.05*(top-bottom),top+.05*(top-bottom),'距离与半间距比 · 相对误差（百分数）',(X,Y,c,m)=>c(f)+m(a,f(a))),'相对误差（百分数） '+fmt(f(a))+' · 距离与半间距比 '+fmt(a));
 }
 if(model==='opticalScale'){
  const a=n/1,f=x=>1/x,lo=1/1,hi=40/1,ys=Array.from({length:201},(_,i)=>f(lo+(hi-lo)*i/200)),bottom=Math.min(0,...ys),top=Math.max(0,...ys);
  return result(f(a),chart2(lo,hi,bottom-.05*(top-bottom),top+.05*(top-bottom),'尺度与波长比 · 波长尺度比',(X,Y,c,m)=>c(f)+m(a,f(a))),'波长尺度比 '+fmt(f(a))+' · 尺度与波长比 '+fmt(a));
 }
 if(model==='actionScale'){
  const a=n/10,f=x=>x*x,lo=5/10,hi=30/10,ys=Array.from({length:201},(_,i)=>f(lo+(hi-lo)*i/200)),bottom=Math.min(0,...ys),top=Math.max(0,...ys);
  return result(f(a),chart2(lo,hi,bottom-.05*(top-bottom),top+.05*(top-bottom),'长度缩放倍数 · 体作用量比',(X,Y,c,m)=>c(f)+m(a,f(a))),'体作用量比 '+fmt(f(a))+' · 长度缩放倍数 '+fmt(a));
 }
 if(model==='twoClocks'){
  const a=n/10,f=x=>Math.sqrt(.5/(1-1/x)),lo=20/10,hi=100/10,ys=Array.from({length:201},(_,i)=>f(lo+(hi-lo)*i/200)),bottom=Math.min(0,...ys),top=Math.max(0,...ys);
  return result(f(a),chart2(lo,hi,bottom-.05*(top-bottom),top+.05*(top-bottom),'接收半径比 · 接收频率比',(X,Y,c,m)=>c(f)+m(a,f(a))),'接收频率比 '+fmt(f(a))+' · 接收半径比 '+fmt(a));
 }
 if(model==='binaryDecay'){
  const a=n/10,f=x=>x**(-5),lo=5/10,hi=30/10,ys=Array.from({length:201},(_,i)=>f(lo+(hi-lo)*i/200)),bottom=Math.min(0,...ys),top=Math.max(0,...ys);
  return result(f(a),chart2(lo,hi,bottom-.05*(top-bottom),top+.05*(top-bottom),'轨道间距比 · 辐射功率比',(X,Y,c,m)=>c(f)+m(a,f(a))),'辐射功率比 '+fmt(f(a))+' · 轨道间距比 '+fmt(a));
 }
 if(model==='doubling'){
  // Vertical distance is measured in doublings, not in point counts.
  const x=i=>116+43*i,y=i=>211-17*i;
  let svg=txt(135,22,'光点数 · 对数刻度')+txt(365,22,'横轴为轮次');
  for(let i=0;i<=10;i++){
   svg+=line(107,y(i),557,y(i),'#253c50');
   if(i%2===0)svg+=txt(56,y(i)+6,100*2**i)+txt(x(i),239,i);
  }
  for(let i=0;i<=n;i++)svg+=dot(x(i),y(i),i===n?gold:mint);
  return [svg,'第 '+n+' 轮　·　'+(100*2**n)+' 个光点　·　初始数量的 '+2**n+' 倍'];
 }
 if(model==='hole'){
  const x=n/100,value=(n*n+100*n+10000)/10000;
  const u=t=>210+160*t,v=t=>211-26*t;
  const svg=line(42,211,550,211,axis)+line(210,211,210,18,axis)+
   txt(572,219,'x')+txt(178,22,'商')+[-1,0,1,2].map(t=>txt(u(t),239,t)).join('')+
   [1,3,5,7].map(t=>txt(185,v(t)+6,t)).join('')+
   '<path d="M50 185 Q290 224 530 29" fill="none" stroke="'+mint+'" stroke-width="4"/>'+
   line(u(x),211,u(x),v(value),'#99835b')+
   '<circle cx="370" cy="133" r="10" stroke="'+mint+'" stroke-width="3" fill="#0a1525"/>'+
   (n===100?txt(434,111,'(1, 3)'):dot(u(x),v(value),gold));
  return [svg,'输入 '+x+'　·　原式'+(n===100?'无定义':' '+value)+'　·　多项式 '+value];
 }
 if(model==='flight'){
  const x=t=>60+120*t,y=h=>210-7*h;
  const delta=Math.sqrt(Math.max(0,(20-n)/5));
  const times=n>20?[]:n===20?[2]:[2-delta,2+delta];
  const curve='<path d="M60 210 Q300 -70 540 210" fill="none" stroke="'+mint+'" stroke-width="4"/>';
  const marks=times.map(t=>line(x(t),y(n),x(t),210,'#8cabc1')+dot(x(t),y(n),gold)).join('');
  const ticks=[0,1,2,3,4].map(t=>txt(x(t),238,t)).join('');
  const svg=line(60,210,551,210,axis)+line(60,210,60,24,axis)+txt(54,19,'高度 / m')+txt(577,238,'t/s')+ticks+curve+
    line(60,y(n),540,y(n),gold)+txt(31,y(n)+7,n)+marks;
  return [svg,'目标 '+n+' m　·　'+(times.length?times.length+' 个时刻　'+times.map(t=>+t.toFixed(3)+' s').join('、'):'无交点，最高只有 20 m')];
 }
 if(model==='tolerance'){
  // All comparisons use tenths of a millimetre, including both endpoints.
  const d=n-5000,ok=Math.abs(d)<=10,x=300+12*d;
  const ticks=[498,499,500,501,502].map(l=>{
   const u=300+120*(l-500);
   return line(u,128,u,151,axis)+txt(u,179,l);
  }).join('');
  const svg=txt(300,32,'允许范围 499 – 501 mm')+
   '<rect x="180" y="63" width="240" height="80" rx="4" fill="#16434c"/>'+
   line(45,139,555,139,axis)+ticks+line(180,139,420,139,mint)+dot(180,139,mint)+dot(420,139,mint)+
   line(300,85,x,85,gold)+line(x,85,x,130,gold)+dot(x,85,gold)+txt(x,70,(n/10).toFixed(1))+txt(300,225,'实测长度 / mm');
  return [svg,'偏差 '+(d>0?'+':'')+d/10+' mm　·　距离 '+Math.abs(d)/10+' mm　·　'+(ok?'合格':'超差')];
 }
 if(model==='pendulum'){
  const x=Math.sin(rad),y=Math.cos(rad);
  return ['<path d="M100 26a200 200 0 0 0 400 0" fill="none" stroke="'+axis+'"/>'+line(300,26,300,226,axis)+line(300,26,300+x*200,26+y*200,mint)+dot(300,26,gold)+dot(300+x*200,26+y*200,gold)+txt(470,222,'ℓ = 1 m'),
   'x = '+x.toFixed(3)+' m　·　y = '+y.toFixed(3)+' m'];
 }
 if(model==='conjugate'){
  const x=300+100*Math.cos(rad),y=100*Math.sin(rad),fmt=k=>Number(k.toFixed(3));
  return [line(98,125,502,125,axis)+line(300,10,300,240,axis)+line(300,125,x,125-y,gold)+line(300,125,x,125+y,mint)+dot(x,125-y,gold)+dot(x,125+y,mint)+txt(105,50,'增量')+txt(105,210,'共轭'),
   '差商（实部, 虚部）= ('+fmt(Math.cos(2*rad))+', '+fmt(-Math.sin(2*rad))+')'];
 }
 if(model==='delay'){
  const x=60+n*.4;
  const ticks=[0,1,2,3,4].map(i=>line(60+i*120,113,60+i*120,137,axis)+txt(60+i*120,40,i+' μs')).join('');
  const pulse=n?'<path d="M'+(x-10)+' 100q20 25 0 50" fill="none" stroke="'+gold+'" stroke-width="2"/>':'';
  return [ticks+pulse+line(60,125,540,125,axis)+line(60,125,x,125,mint)+dot(60,125,mint)+dot(x,125,gold)+txt(60,86,'发射')+txt(x,174,'接收')+txt(300,223,'每 300 m 约需 1 μs'),
   '单程约 '+(n/300).toFixed(3)+' μs'];
 }
 if(model==='sphere'){
  const x=300+100*Math.cos(rad),y=125-100*Math.sin(rad);
  return ['<circle cx="300" cy="125" r="100" fill="none" stroke="'+axis+'"/><path d="M400 125 A100 100 0 0 0 '+x+' '+y+'" fill="none" stroke="'+gold+'" stroke-width="6"/>'+line(300,125,400,125,mint)+line(300,125,x,y,mint)+dot(300,125,gold)+txt(300,160,'北极')+txt(476,130,'赤道'),
   '内角和 '+(180+n)+'°　·　角盈 '+n+'°'];
 }
 if(model==='gravity'){
  const y=r=>198-168/(r*r);
  const planet='<g transform="translate(482 53)"><circle r="29" fill="#336783"/><circle cx="7" cy="4" r="25" fill="#142b49"/><path d="M-26 -13Q-20 -27 2 -29" fill="none" stroke="#a9e2fc" stroke-width="2"/></g>';
  return [planet+line(60,198,550,198,axis)+line(60,198,60,14,axis)+'<g transform="translate(60 0)">'+path(x=>y(1+x/52),mint,3,468)+'</g>'+dot(60+52*(n-1),y(n),gold)+txt(28,35,'1')+txt(60,230,'R')+txt(528,230,'10R')+txt(320,40,'g / g₀'),
   '加速度大小 '+(1/(n*n)).toFixed(4)+' g₀'];
 }
 if(model==='string'){
  const y=x=>190-148*Math.sin(Math.PI*x/500),w=500/n;
  let svg=line(50,190,550,190,axis)+'<g transform="translate(50 0)">'+path(y,mint,3,500);
  for(let i=0;i<n;i++){
   const x=w*(i+.5);
   svg+=line(i*w,y(x),(i+1)*w,y(x),gold)+dot(x,y(x),gold);
  }
  return [svg+'</g>'+txt(300,230,'弦长 1 m　·　总质量 1 kg'),'每段质量 '+(1/n).toFixed(4)+' kg'];
 }
 if(model==='shift'){
  const a=n/10,axes=line(30,204,575,204,'#8092a2')+line(300,12,300,220,'#8092a2');
  const curve=(d,color)=>path(x=>204-30*((x-300)/60-d)**2,color,4);
  const labels=[-4,-2,0,2,4].map(t=>txt(300+t*60,236,t)).join('');
  return [axes+labels+curve(0,mint)+curve(a,gold)+dot(300,204,mint)+dot(300+60*a,204,gold)+txt(575,193,'x')+txt(45,36,'y'),
   '最低点 ('+a+', 0)　·　'+(n===0?'两线重合':(n>0?'向右':'向左')+Math.abs(a)+' 个单位')];
 }
 if(model==='epsilon'){
  // Compare integers so 1/10 is never treated as strictly inside a 0.10 band.
  const edge=208-n*3.6,x=k=>k*22+22,first=Math.floor(100/n)+1;
  let svg='<rect x="45" y="'+edge+'" width="525" height="'+(208-edge)+'" fill="#81e8cf19"/>';
  svg+=line(45,208,570,208,'#8092a2')+line(45,15,45,208,'#8092a2')+line(45,edge,570,edge,gold);
  for(let k=2;k<=24;k++){
   svg+=dot(x(k),208-360/k,n*k>100?mint:gold);
   if(k===2||k%4===0)svg+=txt(x(k),235,k);
  }
  return [svg+txt(26,edge+4,'ε')+txt(581,235,'n')+txt(295,23,'aₙ = 1/n'),
    'N = '+(first-1)+'　·　从第 '+first+' 项起，全部严格落入误差带'];
 }
 if(model==='rotate'){
  const rad=n*Math.PI/180,a=Math.cos(rad),b=Math.sin(rad);
  const fmt=x=>Math.abs(x)<.0005?'0':String(+x.toFixed(3));
  const X=300+96*a,Y=125-96*b;
  // A full revolution needs a circle: SVG arcs with coincident ends are empty.
  const orbit='stroke="'+mint+'" stroke-width="3" fill="none"';
  const phase=n===0?'':n===360?'<circle data-phase="360" cx="300" cy="125" r="96" '+orbit+'/>':
   '<path data-phase="'+n+'" d="M396 125 A96 96 0 '+(n>180?1:0)+' 0 '+X+' '+Y+'" '+orbit+'/>';
  const svg=line(138,125,462,125,'#8092a2')+line(300,10,300,240,'#8092a2')+
    '<circle cx="300" cy="125" r="96" stroke="#85aab6" fill="none" stroke-dasharray="4 4"/>'+
    phase+'<circle cx="'+X+'" cy="'+Y+'" r="14" fill="'+mint+'" opacity=".2"/>'+
    txt(70,55,n+'°')+line(300,125,396,125,gold)+line(300,125,X,Y,mint)+dot(396,125,gold)+dot(X,Y,mint)+
    txt(417,119,1)+txt(180,119,'−1')+txt(317,23,'i')+txt(320,239,'−i')+txt(500,132,'实轴')+txt(253,25,'虚轴');
  return [svg,'坐标 ('+fmt(a)+', '+fmt(b)+')　·　模 1（坐标保留至三位小数）'];
 }

 if(model==="braking"){
 let s=n*n/10,x=300+1.55*Math.sign(n)*s;
 return [line(52,134,548,134,'#708694')+line(300,58,300,160,'#708694')+line(300,134,x,134,mint)+dot(x,134,gold)+txt(x,95,'停车')+[-160,-80,0,80,160].map(a=>txt(300+1.55*a,182,a)).join('')+txt(300,226,'位置 x（m）'),'距离 '+s+' m　·　位移 '+Math.sign(n)*s+' m'];
 }
 if(model==="secant"){
 const h=n/100,y=x=>216-46*x,f=x=>(x-50)/230;
 return [line(50,216,580,216,'#678295')+line(50,216,50,12,'#678295')+path(x=>y(f(x)**2),mint,4)+path(x=>y(2*f(x)-1),'white',2)+path(x=>y(1+(2+h)*(f(x)-1)),gold)+dot(280,y(1),mint)+dot(280+230*h,y((1+h)**2),gold)+txt(280,242,'1 s')+txt(510,242,'2 s')+txt(120,32,'位置（m）')+txt(26,y(4),4)+txt(26,y(1),1),'割线斜率 '+(2+h).toFixed(2)+' m/s　·　切线斜率 2 m/s']
 }
 if(model!=="light")throw Error("Unknown experiment "+model);
 const v=n/100;
 return [line(60,202,560,202,'#708694')+line(60,202,60,12,'#708694')+line(60,110,560,18,gold)+line(60,110,560,110,mint)+line(60+n*5,202,60+n*5,110-v*92,'#aac4cc')+dot(60+n*5,110-v*92,gold)+dot(60+n*5,110,mint)+txt(30,116,'c')+txt(30,25,'2c')+txt(60,233,0)+txt(310,233,'v / c')+txt(560,233,1)+txt(178,44,'光的预测速度'),'经典 '+(1+v).toFixed(2)+'c　·　相对论 '+((1+v)/(1+v)).toFixed(2)+'c']
}

root.LandauExperiments={render,path,mint,gold};
})(globalThis);
