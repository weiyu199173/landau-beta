/* Supplemental geometry where the relation is clearer in a different projection. */
(function(root){
'use strict';
const tau=2*Math.PI,ns='http://www.w3.org/2000/svg',n=v=>Number(v.toFixed(3)).toString();
function shells(r,yaw){
 const pitch=.25,cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 const raw=(a,b,f=1)=>[f*Math.cos(b)*Math.cos(a),f*Math.sin(b),f*Math.cos(b)*Math.sin(a)];
 const proj=([x,y,z])=>[290+38*(cy*x+sy*z),118+38*(-cp*y+sp*(cy*z-sy*x))];
 const path=(points)=>points.map(([x,y],i)=>(i?'L':'M')+n(x)+' '+n(y)).join(' ');
 let g='';
 for(const size of [.65,r*.65]) {
  for(const u of [-.75,0,.75]){
   const line=Array.from({length:65},(_,i)=>proj(raw(i*tau/64,u,size)));
   g+=`<path d="${path(line)}" fill="none" stroke="#96adc8" stroke-width="1.15" opacity=".66"/>`;
  }
  for(const a of [0,.65,1.3,1.95,2.6]){
   const line=Array.from({length:65},(_,i)=>proj(raw(a,i*tau/64,size)));
   g+=`<path d="${path(line)}" fill="none" stroke="#96adc8" stroke-width="1.15" opacity=".66"/>`;
  }
 }
 const fill=radius=>{const p=[[-.22,-.18],[.22,-.18],[.22,.18],[-.22,.18],[-.22,-.18]].map(([a,b])=>proj(raw(a,b,radius)));return path(p)+'Z'};
 const tip=proj(raw(.22,.18,r*.65));
 return `<circle cx="290" cy="118" r="5" fill="#fff3be"/>
 <path d="${path([[290,118],tip])}" stroke="#a9956b" stroke-width="2" stroke-dasharray="4 3"/>
 <path d="${fill(r*.65)}" fill="#97d9ce88" stroke="#9decda" stroke-width="2"/>
 <path d="${fill(.65)}" fill="#edbc817a" stroke="#f9c789" stroke-width="2"/>`;
}
const conics=[
 {name:'椭圆',points:[[5,0],[0,4],[-5,0]],foci:[[-3,0],[3,0]],trace:i=>[5*Math.cos(i*tau),4*Math.sin(i*tau)], T:'A+B', title:'到两焦点的距离之和',read:(x,y)=>Math.hypot(x+3,y)+Math.hypot(x-3,y)},
 {name:'抛物线',points:[[0,0],[1,2],[4,4]],foci:[[1,0]],trace:i=>{const y=i*10-5;return [y*y/4,y]},T:'F=D',title:'点到焦点与准线的距离',read:(x,y)=>[Math.hypot(x-1,y),Math.abs(x+1)]},
 {name:'双曲线',points:[[3,0],[5,16/3],[-3,0]],foci:[[-5,0],[5,0]],trace:i=>{const t=i*2.6-1.3;return [3*Math.cosh(t),4*Math.sinh(t)]},T:'|A−B|',title:'到两焦点的距离之差的绝对值',read:(x,y)=>Math.abs(Math.hypot(x+5,y)-Math.hypot(x-5,y))}
];
function chart(d,i){
 const point=d.points[i],p=([x,y])=>[290+x*19,112-y*19];
 const loc=pu=>p(pu).map(n).join(' ');
 const poly=k=>Array.from({length:75},(_,j)=>{const [x,y]=d.trace(j/74);return loc([k*x,y])}).join(',');
 const mark=(v,col,r=4)=>{const [x,y]=p(v);return `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" fill="${col}"/>`};
 const dashed=v=>`<path d="M${loc(v)}L${loc(point)}" stroke="#f4c287" stroke-width="2" stroke-dasharray="6 4"/>`;
 return `<path d="M20 112h540 M290 11v211" stroke="#7d9bb4" stroke-width="1.1"/>
 <polyline points="${poly(1)}" fill="none" stroke="#a5e5e3" stroke-width="2.7"/>
 ${d===conics[2]?`<polyline points="${poly(-1)}" fill="none" stroke="#a5e5e3" stroke-width="2.7"/>`:''}
 ${d===conics[1]?'<path d="M271 15v194" stroke="#8dbad8" stroke-width="2" stroke-dasharray="5 5"/>'+dashed([-1,point[1]]):''}
 ${d.foci.map(f=>dashed(f)+mark(f,'#f4c287')).join('')}${mark(point,'#f7f8fb',5)}`;
}
function mount(key,holder){
 if(!['L0-10','L0-18'].includes(key)||!holder)return;
 const doc=holder.ownerDocument,block=doc.createElement('section');block.className='v5ExtraLab';
 const make=(parent,tag,value)=>{const el=doc.createElement(tag);if(value)el.textContent=value;parent.append(el);return el};
 const sphere=key==='L0-10';
 make(block,'h4',sphere?'从平面曲线换到球面':'把“和、等、差”放在同一把尺上');
 make(block,'p',sphere?'同一小束光占据同一个立体角。旋转观察，比较距离改变前后受光球面的一小块。球面为投影示意，计算使用真实距离。':'选择距离规则，再换取样点。虚线表示正在比较的距离；读数使用等单位的数学坐标。');
 const buttons=make(block,'div');buttons.className='v5ClassMoves';
 const svg=doc.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 580 236');svg.setAttribute('aria-hidden','true');block.append(svg);
 const read=make(block,'output');read.setAttribute('aria-live','polite');
 let k=sphere?2:0,i=0;
 const labels=sphere?['1 m','2 m','4 m']:conics.map(c=>c.name);
 const render=()=>{
  if(sphere){svg.innerHTML=shells(k,i*Math.PI/5);read.textContent='检测距离 '+k+' m · 同立体角的面积为 1 m 处的 '+k*k+' 倍 · 法向照度 '+400/(k*k)+' lx。更换视角不改变读数。'}
  else{const d=conics[k],pt=d.points[i],v=d.read(...pt);
   svg.innerHTML=chart(d,i);
   read.textContent=d.name+' · 取样点 ('+pt.map(n).join(', ')+') · '+d.title+'：'+(Array.isArray(v)?v.map(n).join(' 与 '):n(v))+'。'}
 };
 for(const [j,label] of labels.entries()){
  const b=make(buttons,'button',label);b.type='button';b.setAttribute('aria-pressed',String(sphere?j===1:j===0));
  b.onclick=()=>{k=sphere?[1,2,4][j]:j;i=0;Array.from(buttons.children).slice(0,3).forEach((el,v)=>el.setAttribute('aria-pressed',String(v===j)));render()};
 }
 const next=make(buttons,'button',sphere?'旋转视角':'换一个取样点');next.type='button';next.onclick=()=>{i=(i+1)%(sphere?10:3);render()};
 render();holder.after(block);
}
root.LandauClassroomExtra=Object.freeze({mount});
})(globalThis);
