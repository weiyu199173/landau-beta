/* Vol III: meaningful controls for variational modes, ordered spatial rotation and phase. */
(function(root){
'use strict';
const rad=d=>Math.PI*d/180,format=x=>String(Number(x.toFixed(4))),axis='#82a2c3',mint='#9ee7d6',gold='#ffd180',rose='#ff9c9c';
const mode=(t,n)=>((Math.PI*n)**2/t-t)/4;
function rot([x,y,z],axis,a){
 const c=Math.cos(a),s=Math.sin(a);
 return axis==='x'?[x,c*y-s*z,s*y+c*z]:[c*x-s*y,s*x+c*y,z];
}
function rotateOrders(v,a,b){return [rot(rot(v,'x',a),'z',b),rot(rot(v,'z',b),'x',a)]}
function phase(e,a){return {q:Math.sqrt(e/2)*Math.sin(a),p:Math.sqrt(2*e)*Math.cos(a),J:e/2};}
function add(p,tag,label){const e=p.ownerDocument.createElement(tag); if(label)e.textContent=label;p.append(e);return e;}
function lab(host,title,help){
 const view=host.ownerDocument.createElement('section');view.className='v5ExtraLab v5Vol2Extra v5Vol3Extra';view.setAttribute('aria-label',title);
 add(view,'h4',title);add(view,'p',help);
 const ctrl=add(view,'div');ctrl.className='v5ClassMoves';
 const svg=view.ownerDocument.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 520 220');svg.setAttribute('aria-hidden','true');view.append(svg);
 const read=add(view,'output');read.dataset.plainMath='';read.setAttribute('aria-live','polite');
 host.after(view);return {ctrl,svg,read};
}
const xy=p=>p.map(format).join(' ');
const line=(a,b,c=axis,w=1)=>'<path d="M '+xy(a)+' L '+xy(b)+'" fill="none" stroke="'+c+'" stroke-width="'+w+'"/>';
const dot=(a,c)=>'<circle cx="'+format(a[0])+'" cy="'+format(a[1])+'" r="5" fill="'+c+'"/>';
const surround=(list,c)=>'<polygon points="'+list.map(xy).join(' ')+'" fill="'+c+'" fill-opacity=".11" stroke="'+c+'" stroke-width="1.5"/>';
function slider(ctrl,name,min,max,value,change){const e=add(add(ctrl,'label',name),'input');Object.assign(e,{type:'range',min,max,value,step:1});e.addEventListener('input',()=>change(+e.value));return e;}
function button(ctrl,name,change){const e=add(ctrl,'button',name);e.type='button';e.addEventListener('click',change);return e;}
const byLesson={
 'L2-07':host=>{
   const {ctrl,svg,read}=lab(host,'同时调两种变分方向','这一次把 n=1 与较高模式并排画。改历时只改变当前比较区间；同一次比较中所有试路径固定两端位置。');
   let t=4,n=2,exact=false;
   function paint(){
     const f=mode(t,1),g=mode(t,n),Y=x=>106-Math.max(-1,Math.min(1,x/6))*53;
     const samples=Array.from({length:81},(_,i)=>i/80);
     const trace=(k,c,y)=>'<polyline points="'+samples.map(u=>xy([30+355*u,y-24*Math.sin(Math.PI*k*u)])).join(' ')+'" fill="none" stroke="'+c+'" stroke-width="2"/>';
     svg.innerHTML=line([30,58],[387,58])+line([30,161],[387,161])+trace(1,gold,58)+trace(n,mint,161)+line([411,106],[506,106])+line([441,106],[441,Y(f)],gold,5)+line([477,106],[477,Y(g)],mint,5);
     const verdict=Math.abs(t-Math.PI)<1e-12?'第一模平坦：非严格极小。':t<Math.PI?'所有模式系数为正：严格极小。':'总体为鞍点；若图中两模式都为负，选更高模式可找到正方向。';
     read.textContent='历时 '+(exact?'π':format(t))+' · 第一模差 '+format(f)+' · 模 '+n+' 差 '+format(g)+'。'+verdict;
   }
   const time=slider(ctrl,'历时（十分之一）',10,80,40,v=>{exact=false;t=v/10;time.removeAttribute('aria-valuetext');critical.setAttribute('aria-pressed','false');paint()});
   slider(ctrl,'第二个模式号',2,6,2,v=>{n=v;paint()});
   const critical=button(ctrl,'精确取到 π',()=>{exact=true;t=Math.PI;time.value=31;time.setAttribute('aria-valuetext','π，精确临界值');critical.setAttribute('aria-pressed','true');paint()});critical.setAttribute('aria-pressed','false');paint();
 },
 'L2-13':host=>{
   const {ctrl,svg,read}=lab(host,'把两个有限转动交换顺序','两套方框用同一初态和同一旋转角，围绕固定空间轴转动。比较金色标记的最终位置，不是给同一姿态换个照相角度。');
   let a=90,b=90;
   function paint(){
     const starts=Array.from({length:8},(_,i)=>[i&1?1:-1,i&2?1:-1,i&4?1:-1]);
     const art=[0,1].map(i=>{
       const cx=132+i*251;
       const project=([x,y,z])=>[cx+42*x+24*y,114-18*x+17*y-43*z];
       const f=v=>project(rotateOrders(v,rad(a),rad(b))[i]);
       const o=project([0,0,0]);
       let p=line(o,project([2,0,0]))+line(o,project([0,2,0]))+line(o,project([0,0,2]));
       p+=surround([0,1,3,2].map(j=>f(starts[j])),mint);
       starts.forEach((u,j)=>[1,2,4].forEach(k=>{if(!(j&k))p+=line(f(u),f(starts[j|k]),mint,1.6);}));
       return p+line(o,f([1,.5,0]),gold,3)+dot(f([1,.5,0]),gold);
     }).join('');
     svg.innerHTML=art;
     const v=rotateOrders([1,.5,0],rad(a),rad(b)).map(x=>'('+x.map(format).join(', ')+')');
     read.textContent='先 x 后 z：'+v[0]+'；先 z 后 x：'+v[1]+'。'+(v[0]===v[1]?'此标记在当前档位重合。':'旋转顺序改变了标记终点。');
   }
   slider(ctrl,'固定 x 轴转角（度）',-180,180,a,v=>{a=v;paint()});slider(ctrl,'固定 z 轴转角（度）',-180,180,b,v=>{b=v;paint()});paint();
 },
 'L2-19':host=>{
   const {ctrl,svg,read}=lab(host,'用两根控制杆分开能量和相位','能量控制轨道大小，角变量选择轨道上的位置；点进一小段物理时间只更新角，不能改变面积。');
   let e=2,a=90;let ang;
   function paint(){
     const p=(q,p)=>[260+91*q,112-32*p];
     const states=Array.from({length:101},(_,i)=>phase(e,i*Math.PI/50));
     const point=phase(e,rad(a));
     const ellipse=surround(states.map(st=>p(st.q,st.p)),mint);
     const P=p(point.q,point.p);
     svg.innerHTML=line([32,112],[485,112])+line([260,12],[260,206])+ellipse+line([260,112],P,gold)+dot(P,gold);
     read.textContent='E '+format(e)+' · J '+format(point.J)+' · 角 '+a+'° · (q,p)=('+format(point.q)+', '+format(point.p)+')。面积 '+format(Math.PI*e)+'。';
   }
   slider(ctrl,'能量（十分之一）',5,40,20,v=>{e=v/10;paint()});
   ang=slider(ctrl,'角变量（度）',0,359,a,v=>{a=v;paint()});
   button(ctrl,'前进八分之一周期',()=>{a=(a+45)%360;ang.value=a;paint()});paint();
 }
};
root.LandauVol3Lab=Object.freeze({mount:(key,host)=>byLesson[key]?.(host),mode,rotateOrders,phase});
})(globalThis);
