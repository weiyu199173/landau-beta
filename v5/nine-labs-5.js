/* L4-02: change the inertial coordinates, not when a camera receives a flash. */
((root)=>{
'use strict';
const betaSafe=n=>Number.isFinite(n)?Math.max(-.8,Math.min(.8,n)):0;
const sample=(beta)=>{
 const b=betaSafe(beta),g=1/Math.sqrt(1-b*b);
 return {b,g,left:3*g*b,right:-3*g*b,order:b>0?'右侧先发生':b<0?'左侧先发生':'两次同时'};
};
if(typeof module==='object'&&module.exports){module.exports={sample};return}
const doc=root.document,host=doc?.querySelector('[data-nine-lab="5"]');if(!host)return;
host.innerHTML='<div class="nineRelPicture"><svg viewBox="0 0 380 164" role="img" aria-label="位置与时间坐标：两次闪光在地面时钟中同时发生，运动参考系的同时线随速度转动"><path d="M22 82H358 M190 8v145" stroke="#a3bad0" stroke-opacity=".55" fill="none"/><path data-nine-rel-slice stroke="#acdfff" stroke-width="2" fill="none"/><path d="M75 82H305" stroke="#f3cf9b" stroke-width="1.3" stroke-dasharray="4 6"/><circle cx="91" cy="82" r="5" fill="#ffe8ad"/><circle cx="289" cy="82" r="5" fill="#ffe8ad"/><g fill="#eaf2fd" font-size="12" font-family="system-ui"><text x="26" y="104">左侧 −3 光秒</text><text x="260" y="105">右侧 +3 光秒</text><text x="201" y="16">t</text><text x="349" y="75">x</text><text x="30" y="145" fill="#b3daef">蓝线：运动参考系的同时线</text></g></svg></div><div class="nineLabControls"><label for="rel-beta">参考系速度 / 光速 <output data-rel-beta for="rel-beta">0.00</output></label><input id="rel-beta" type="range" min="-.8" max=".8" step=".05" value="0"><div class="nineRelPresets"><button type="button" data-rel="-0.6">向左 0.6c</button><button type="button" data-rel="0">地面系</button><button type="button" data-rel="0.6">向右 0.6c</button></div></div><div class="nineLabRead"><span>左侧 <output data-rel-left>0.00 s</output></span><span>右侧 <output data-rel-right>0.00 s</output></span><strong data-rel-order>两次同时</strong></div><p class="nineLabNote">这里比较同一对事件的坐标时刻，不是探测器收到两束光的时刻。</p>';
const slider=host.querySelector('input'),q=x=>host.querySelector(x),set=(s,v)=>{q(s).textContent=v};
const sec=n=>(Math.abs(n)<1e-9?'0.00':n.toFixed(2).replace('-','−'))+' s';
function render(){
 const r=sample(+slider.value);
 set('[data-rel-beta]',r.b.toFixed(2).replace('-','−'));
 q('[data-nine-rel-slice]').setAttribute('d','M32 '+(82+48*r.b)+'L348 '+(82-48*r.b));
 set('[data-rel-left]',sec(r.left));set('[data-rel-right]',sec(r.right));set('[data-rel-order]',r.order);
 for(const b of host.querySelectorAll('[data-rel]'))b.setAttribute('aria-pressed',String(+b.dataset.rel===r.b));
}
slider.addEventListener('input',render);
for(const b of host.querySelectorAll('[data-rel]'))b.addEventListener('click',()=>{slider.value=b.dataset.rel;render()});
host.dataset.nineLabReady='true';render();
})(globalThis);
