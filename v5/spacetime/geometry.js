/* Landau V5 · L6-05 — geometry on an ideal sphere, not a flight simulation. */
(function (root) {
 'use strict';
 const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
 const bound=(value,min,max,fallback)=>Number.isFinite(Number(value))?clamp(Number(value),min,max):fallback;
 const rad=d=>d*Math.PI/180;
 const ticks=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
 const point=(az,lat,r=1)=>[r*Math.cos(lat)*Math.cos(az),r*Math.sin(lat),r*Math.cos(lat)*Math.sin(az)];
 const line=(points,color,width=1,dashed=false)=>({points,color,width,dashed});
 const mesh=[];
 for(const latitude of [-60,-30,0,30,60]){
  mesh.push(line(ticks(64,f=>point(2*Math.PI*f,rad(latitude))),latitude===0?'#568aa3':'#34566a'));
 }
 for(let lon=0;lon<360;lon+=30){
  mesh.push(line(ticks(40,f=>point(rad(lon),Math.PI*(f-.5))),'#314e67'));
 }
 function sample(t,params={}){
  const R=bound(params.radius,1,8000,1);
  const degrees=bound(params.separation,20,160,90);
  const markTime=bound(t,0,12,0);
  const travelled=Math.min(degrees,markTime*15);
  // Model position is an orthonormal combination in an inclined great-circle plane.
  // Scene coordinates are in radii; converting screen depth to kilometers is invalid.
  const incline=rad(30),spin=rad(-32);
  const P=(angle)=>[
   Math.cos(spin)*Math.cos(angle)-Math.sin(spin)*Math.sin(incline)*Math.sin(angle),
   Math.cos(incline)*Math.sin(angle),
   Math.sin(spin)*Math.cos(angle)+Math.cos(spin)*Math.sin(incline)*Math.sin(angle)
  ];
  const a=P(0),b=P(rad(degrees)),mark=P(rad(travelled));
  return {
   lines:[...mesh,
    line([a,b],'#edbc7a',2,true),
    line(ticks(46,f=>P(rad(degrees*f))),'#77e9f8',2.7),
    line(ticks(32,f=>P(rad(travelled*f))),'#e9fdff',3.6)
   ],
   points:[{at:a,label:'A',color:'#6be1f4',radius:5},{at:b,label:'B',color:'#f6c985',radius:5},
    {at:mark,label:'标记',color:'#f3ffff',radius:4}],
   metrics:[
    {label:'半径 R',value:R,unit:'km'},
    {label:'中心夹角',value:degrees,unit:'°'},
    {label:'大圆短弧 AB',value:R*rad(degrees),unit:'km'},
    {label:'直穿球体的弦 AB',value:2*R*Math.sin(rad(degrees)/2),unit:'km'},
    {label:'标记沿曲面已走',value:R*rad(travelled),unit:'km'}
   ],
   events:travelled===degrees?['标记已经到达 B。弧和弦的全长不随标记移动改变。']:[]
  };
 }
 const record=Object.freeze({
  title:'两条路抵达同一个点：大圆弧与弦',
  hypothesis:'先猜哪条长。青线沿理想球面，金色虚线穿过球体。实际距离按所填半径换算；球体画成 1 个半径，不是按千米绘图。标记以 15°/s 推进，这是几何演示，不是飞行模型。',
  limits:'这是理想球面的内蕴测地距离，与外部三维欧氏弦长比较；不是时空测地线或自由落体模拟。坐标表以一个球面半径 R 为单位。',
  initialView:{yaw:30,pitch:22,zoom:1.35},spaceUnit:'R',duration:12,step:.25,
  params:[
   {id:'radius',label:'理想球面半径',unit:'km',min:1,max:8000,step:1,value:1},
   {id:'separation',label:'A、B 的中心夹角',unit:'°',min:20,max:160,step:1,value:90}
  ],
  sample
 });
 if(typeof module==='object'&&module.exports)module.exports=record;
 else root.LandauSpacetimeModels={...root.LandauSpacetimeModels,'L6-05':record};
})(globalThis);
