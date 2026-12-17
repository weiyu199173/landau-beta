'use strict';
// Leave native textbook links usable when core classroom assets do not load.
if(Array.isArray(globalThis.LandauCourses)&&globalThis.LandauCourses.length&&globalThis.LandauExperiments&&globalThis.LandauLearning&&globalThis.LandauCenter){
const $=id=>document.getElementById(id),all=s=>document.querySelectorAll(s),on=(id,fn)=>$(id).onclick=fn;
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches,active=-1,frame,resizeTimer;
const experience=globalThis.LandauExperience;
const sky=$('sky'),plate=document.createElement('canvas'),homeJourney=$('home')?.classList?.contains?.('journey-home'),filmMotion=homeJourney?null:$('filmMotion');
let ctx;try{if(!homeJourney)ctx=sky.getContext('2d')}catch{}
if(!ctx)sky.classList.add('skyFallback');
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)cancelAnimationFrame(frame);
 else if(active===-1)start();
});
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',event=>{
 if(event.matches){paused=true;start()}
});
function paint(){
 if(!ctx)return;
 const w=plate.width=sky.width=Math.min(2000,Math.round(sky.clientWidth*1.35)),h=plate.height=sky.height=Math.round(w*sky.clientHeight/sky.clientWidth),m=innerWidth<=720;
 const c=plate.getContext('2d');if(!c||!(w>0&&h>0))return;const img=c.createImageData(w,h),a=img.data,R=m?w*.245:Math.min(w*.149,h*.265),cx=w*(m?.57:.745),cy=h*(m?.30:.47);
 let seed=734;function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}
 const n=Float32Array.from({length:65536},rand);
 function noise(x,y){let i=Math.floor(x),j=Math.floor(y),t=x-i,u=y-j,k=(i+256*j)&65535;t=t*t*(3-2*t);u=u*u*(3-2*u);return (n[k]*(1-t)+n[(k+1)&65535]*t)*(1-u)+(n[(k+256)&65535]*(1-t)+n[(k+257)&65535]*t)*u}
 const exp=Math.exp,abs=Math.abs;
 for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++){
 const X=(i-cx)/R,Y=(j-cy)/R,x=X*.96-Y*.28,y=Y*.96+X*.28,r=Math.sqrt(x*x+y*y),d=abs(r-1);
 let dust=noise(x*2,y*3)*.54+noise(x*6,y*7)*.27+noise(x*15,y*20)*.13+noise(x*60,y*77)*.06;
 let neb=exp(-abs(y-.18*x+.25+dust*.6)*1.5)*dust*dust*exp(-d*.38)*145;
 let streak=Math.sqrt(x*x+y*y*43);
 let disk=exp(-abs(y)*4.6/(.4+abs(x)))*exp(-abs(x)*.55)*Math.min(1,Math.max(0,(streak-1.06)*5));
 let ring=exp(-d*6)*.77+exp(-d*45)*1.8+exp(-d*200)*3.5;
 let band=(y>0?.48:1)*exp(-d*2.9)*(r>1?1:.02);
 let v=(noise(streak*46,x*3)*.6+noise(streak*140,y*5)*.4);
 let glow=(disk*(.3+v*v*3+exp(-abs(y)*48)*3.8)+ring+band*(noise(r*60,x*2)+noise(r*150,x*4)))*(.89-.32*Math.tanh(x));
 if(r<1&&y<0)glow=ring;
 if(r<1){neb=0;glow*=Math.max(0,1-d*8)}
 const grain=rand()*5;
 a[k++]=4+grain+neb*.34+glow*207;a[k++]=8+grain+neb*.97+glow*(101+glow*20);a[k++]=15+grain+neb*1.24+glow*(46+glow*22);a[k++]=255;
 }
 c.putImageData(img,0,0);
 for(let i=0;i<w*h/450;i++){let x=rand()*w,y=rand()*h;if(Math.hypot(x-cx,y-cy)<R*1.06)continue;let z=rand()**8;c.fillStyle='rgba(227,246,255,'+(.15+z*.78)+')';c.beginPath();c.arc(x,y,.38+z*1.18,0,7);c.fill();if(z>.99){c.fillRect(x-5,y,10,.6);c.fillRect(x,y-5,.6,10)}}
}
function animate(t){
 if(active!==-1||!ctx||document.hidden)return;
 let p=paused?0:Math.min(1,scrollY/(innerHeight*.55)),w=sky.width,h=sky.height;
 if(scrollY<$('film').offsetHeight){
 const z=1+p*(innerWidth<=720?.38:.76)+(paused?0:.014*(1+Math.sin(t/3700)));
 ctx.drawImage(plate,-w*(z-1)*.78,-h*(z-1)*.48,w*z,h*z);
 if(!paused){ctx.globalCompositeOperation='lighter';for(let i=0;i<125;i++){let x=(i*397+t*.007*(1+i%4))%w,y=(i*217+h-Math.sin(i)*t*.002+h*100)%h;ctx.fillStyle='rgba(255,222,170,'+(.32+.29*Math.sin(t*.001+i))+')';ctx.fillRect(x,y,2,2)}ctx.globalCompositeOperation='source-over'}
 // The opening art parallax is independent from the accessible instrument and copy.
 }
 if(!paused && scrollY < $('film').offsetHeight)frame=requestAnimationFrame(animate)
}
function start(){
 document.body.classList.toggle('pauseSpace',paused);cancelAnimationFrame(frame);
 const control=filmMotion||(!experience?$('motion'):null);
 if(!ctx){if(control)control.hidden=true;return}
 if(control){control.textContent=paused?'开启开场动效':'暂停开场动效';control.setAttribute('aria-pressed',String(paused))}
 animate(performance.now());
}
window.addEventListener('scroll',()=>{if(active===-1&&!paused&&scrollY<$('film').offsetHeight)start()},{passive:true});
if(filmMotion)filmMotion.onclick=()=>{paused=!paused;start()};
else if(!experience)on('motion',()=>{paused=!paused;start()});
const {mint,gold,path}=LandauExperiments;
function wave(){
 const v=+$('phase').value,p=v*Math.PI/180,f=x=>Math.sin(x*.019),g=x=>Math.sin(x*.019+p);
 $('wave').innerHTML=path(x=>125-52*f(x),mint,2,900)+path(x=>125-52*g(x),gold,2,900)+path(x=>125-52*(f(x)+g(x)),'white',4,900);
 $('angle').textContent=v+'°';$('amp').textContent=(2*Math.abs(Math.cos(p/2))).toFixed(2)+' A';
 $('why').textContent=(v===180?'正好相消。一个波的波峰遇到另一个波的波谷。':v%360===0?'同相叠加，合成振幅达到单列波的两倍。':'试试 180°，看看合成波有什么变化。')+'　合成振幅 = 2A |cos(Δφ / 2)|，A 为单列波的振幅。'
}
if(!experience){$('phase').oninput=wave;all('[data-p]').forEach(b=>b.onclick=()=>{$('phase').value=b.dataset.p;wave()});wave()}
// The home page keeps its three featured samples. Reading order follows book / lesson.
const featured=globalThis.LandauCourses;
// Carry the classroom release through the atlas and chapter return link.
const volumeRelease=document.currentScript?.src?.match(/[?](?:v=\d+|release=[a-f0-9]{12})$/)?.[0]||'';
const volumeHome=dir=>dir+'/index.html'+volumeRelease;
const courses=[...featured].sort((a,b)=>a.key.localeCompare(b.key));
const books=['从数轴到波','从极限到方程','从约束到相空间','从复平面到特殊函数','从光速到四维时空','从场到电磁波','从等效原理到弯曲时空','从作用量到场方程'];

const places=['月面波纹','环行星','双星轨道','相位星轨','光锥','极光','引力透镜','连续场'];
const homeArt=Boolean($('home')?.classList?.contains?.('journey-home'));
const homePlaces=['行星环','脉冲星远景','事件视界','创生之柱','旋臂','脉冲星的光','环面','星系余光'];
function sceneImage(i,homepage=false){
 const path=homepage&&homeArt?'v5/sky/volume-'+(i+1)+'.webp'+volumeRelease:'v4/scenes/'+(i+1)+'.svg';
 return '<img class="orbitImage" loading="lazy" decoding="async" alt="" src="'+path+'">';

}
function mountAtlas(){

 if($('finder').hidden)return;
 const host=$('atlas');
 host.innerHTML='<div class="atlasView" id="atlasView"></div><div class="atlasKeys" role="group" aria-label="选择卷册">'+books.map((name,i)=>'<button type="button" aria-controls="atlasView"><span>0'+(i+1)+'</span>'+name+'</button>').join('')+'</div>';
 const keys=Array.from(host.querySelectorAll('button'));
 let shown=-1;
 function choose(i){
  if(i===shown)return;
  shown=i;
  const entry=courses.find(c=>Number(c.key[1])===i);
  const dir=i?'vol'+(i+1):'sample';
  keys.forEach((key,j)=>key.setAttribute('aria-pressed',String(i===j)));
  $('atlasView').dataset.film=String(i);
  $('atlasView').innerHTML=sceneImage(i,true)+'<small>第 '+(i+1)+' 卷　/　'+ (homeArt?homePlaces:places)[i]+'</small><h3>'+books[i]+'</h3><div>'+
   (entry?'<a href="#'+entry.key+'">体验短课 ↗</a>':'')+'<a href="'+volumeHome(dir)+'">分卷开场 ↗</a><a href="#finder" id="filterBook">本卷课程 ↓</a></div>';
  $('filterBook').onclick=()=>{
   $('volume').value=String(i);$('query').value='';$('only').setAttribute('aria-pressed','false');
   $('volume').dispatchEvent(new Event('change'));$('query').focus({preventScroll:true});
  };
 }
 keys.forEach((key,i)=>{
  key.onclick=key.onfocus=()=>choose(i);
  key.onkeydown=e=>{
   const j={ArrowUp:i+7,ArrowLeft:i+7,ArrowDown:i+1,ArrowRight:i+1,Home:0,End:7}[e.key];
   if(j!=null){e.preventDefault();keys[j%8].focus()}
  };
 });
 $('volume').addEventListener('change',()=>{if($('volume').value!=='')choose(+$('volume').value)});
 choose(0);host.hidden=false;
}
function graph(course,n){return LandauExperiments.render(course.model,n)}
const learning=LandauLearning.create(courses);
const get=id=>learning.get(id);
function reportSave(){
 const status=learning.status();
 if($('saved'))$('saved').textContent=status.message;
 $('saveAlert').hidden=status.saved&&!status.notice;
 $('saveAlert').textContent=$('saveAlert').hidden?'':status.message
}
let expanded=false;
function cards(){
 $('cards').innerHTML=featured.slice(0,expanded?featured.length:3).map(c=>'<a class="card" href="#'+c.key+'"><small>'+c.book+'　/　'+c.key+'</small><div class="trailer" aria-hidden="true" data-film="'+Number(c.key[1])+'" data-take="'+Number(c.key.slice(-2))+'">'+sceneImage(Number(c.key[1]),true)+'</div><h3>'+c.title+'</h3><p>'+c.q+'</p><span>'+(get(c.key)?.post===c.right?'已通过 · 回顾':get(c.key)?'继续学习':'进入课程')+'　→</span></a>').join('');
 const more=$('moreLessons');
 if(more){
  more.hidden=courses.length<=3;
  more.textContent=expanded?'收起其他短课 ↑':'查看全部 '+courses.length+' 节互动短课 ↓';
  more.setAttribute('aria-expanded',expanded);
  more.onclick=()=>{expanded=!expanded;cards();
   if(expanded)$('cards').children[3]?.focus();else $('lessons').scrollIntoView()
  };
 }
 $('resume').href='#L0-01';$('resume').textContent='开始学习 ↗';const c=courses.find(c=>get('last')===c.key);if(c){$('resume').href='#'+c.key;$('resume').textContent='继续学习 ↗'}
}
let c,s,tool='解释',compact=matchMedia('(max-width:1050px)');
const panelHidden={L:true,R:true};
let toolOrigin='tools';
const panel=(side,hide)=>{
 panelHidden[side]=hide;$('desk').classList.toggle('hide'+side,hide);
 $(side==='L'?'toc':'tools').setAttribute('aria-expanded',String(!hide));
 if(side==='R')for(const id of ['term','derive','notes'])$(id)?.setAttribute('aria-expanded',String(!hide&&id===toolOrigin));
};
const closeTool=()=>{panel('R',true);($(toolOrigin)||$('tools')).focus({preventScroll:true})};
let scrollTimer;
function save(){
 clearTimeout(scrollTimer);scrollTimer=null;
 learning.update(c.key,s);reportSave()
}
function flushScroll(){if(scrollTimer)save()}
window.addEventListener('pagehide',flushScroll);
document.addEventListener('visibilitychange',()=>{if(document.hidden)flushScroll()});
// Keep note anchors independent from transient hints and live chart readouts.
function sentences(){
 const rows=[];
 let step=0;
 for(const node of $('paper').querySelectorAll('h3, [data-readable]')){
  if(node.tagName==='H3'){if(/^s[0-3]$/.test(node.id))step=Number(node.id[1]);continue}
  for(const match of (node.dataset?.source??node.textContent).matchAll(/[^。！？]+[。！？]?/gu)){
   rows.push({node,step,quote:match[0],start:match.index});
  }
 }
 return rows
}
function resolveNote(rows,anchor){
 if(!anchor)return -1;
 if(rows[anchor.index]?.quote===anchor.quote)return anchor.index;
 const matches=rows.map((r,i)=>r.quote===anchor.quote?i:-1).filter(i=>i>=0);
 return matches.length===1?matches[0]:-1
}
function showAnchor(){
 for(const old of $('paper').querySelectorAll('[data-readable] mark'))old.replaceWith(...old.childNodes);
 const rows=sentences(),r=rows[resolveNote(rows,s.noteAnchor)];
 if(!r)return;
 const section=r.node.closest('details');
 if(section)section.open=true;
 const before=(r.node.dataset?.source??r.node.textContent).slice(0,r.start),after=(r.node.dataset?.source??r.node.textContent).slice(r.start+r.quote.length);
 const mark=document.createElement('mark');mark.textContent=r.quote;
 r.node.replaceChildren(before,mark,after);window.LandauMath?.(r.node);
 const paper=$('paper');
 paper.scrollTop+=mark.getBoundingClientRect().top-paper.getBoundingClientRect().top-80;
}
function noteEditor(){
 const rows=sentences(),index=resolveNote(rows,s.noteAnchor);
 const select=document.createElement('select');
 select.id='noteAnchor';select.setAttribute('aria-label','笔记关联原句');
 select.add(new Option(s.noteAnchor&&index<0?'原句已变化，按步骤定位':'跟随当前学习步骤',''));
 rows.forEach((r,i)=>select.add(new Option((i+1)+' · '+r.quote,i)));
 if(index>=0)select.value=String(index);
 const label=document.createElement('label');label.htmlFor='noteAnchor';label.textContent='关联原句';
 const note=$('note');
 note.after(label,select);
 note.value=s.note||'';
 function record(){
  const row=select.value===''?null:rows[Number(select.value)];
  s.note=note.value;s.noteStep=row?.step??s.step;
  s.noteAnchor=row&&s.note.trim()?{index:Number(select.value),quote:row.quote}:null;
  s.updated=Date.now();save();
 }
 note.oninput=record;select.onchange=()=>{record();showAnchor()};
}
function side(name){
 tool=name;
 const scene=places[Number(c.key[1])];
 const tabs=['解释','推导','笔记'].map(t=>'<button data-tab="'+t+'" aria-pressed="'+(t===name)+'" class="'+(t===name?'active':'')+'">'+t+'</button>').join('');
 // Keep the classroom usable when a previous cached course bundle loads.
 const g=c.guide||null;
 const related=g&&window.landauIndex?.find(row=>row[0]===g.related);
 const linked=related?'<a class="readMore" href="'+related[4]+'">延伸 · '+related[2]+' ↗</a>':'';
 const basic='<h3>'+c.term+'</h3><p>'+c.def+'</p><p>'+c.eq+'</p><button id="favorite"></button>';
 const content=name==='解释'?!g?basic:
  '<section class="insight"><small>本节概念　/　'+c.key+'</small><h3>'+c.term+'</h3><span lang="en">'+g.english+'</span><p>'+c.def+'</p><details><summary>看个例子</summary><p>'+g.example+'</p></details><a class="readMore" href="'+c.url+'/'+c.key+'.html#'+c.anchor+'" data-action="compare">同屏对照原文</a></section>'+
  '<section class="insight equation"><small>关键公式</small><p>'+c.eq+'</p><details><summary>符号和单位</summary><p>'+g.symbols+'</p></details><details><summary>适用条件</summary><p>'+g.condition+'</p></details><details><summary>容易混淆的地方</summary><p>'+g.pitfall+'</p></details><button id="favorite"></button><button id="seeSteps">查看三步推导 →</button>'+linked+'</section>':
  name==='推导'?'<h3>'+c.title+'</h3>'+c.steps.map((t,i)=>'<section class="insight"><small>0'+(i+1)+'　'+c.stepsTitle[i]+'</small><p>'+t+'</p></section>').join(''):
   '<label for="note">我的笔记 · '+c.key+'</label><textarea id="note" placeholder="记下你的推导或疑问…"></textarea>';
 $('right').innerHTML='<div class="line toolTabs" role="group" aria-label="课堂工具">'+tabs+'</div>'+
  '<div class="volumeSign"><i aria-hidden="true"></i>'+c.book+'　/　'+scene+'</div>'+content+
  '<small id="saved"></small><button id="close">收起工具栏 →</button>';
 if($('seeSteps'))on('seeSteps',()=>{side('推导');$('right').scrollTop=0;$('right').querySelector('.active').focus({preventScroll:true})});
 if($('favorite')){
  const favorite=$('favorite');
  function drawStar(){
   const enabled=!!get(c.key)?.favorite;
   favorite.setAttribute('aria-pressed',enabled);
   favorite.textContent=enabled?'★ 已收藏 · 取消':'☆ 收藏公式';
  }
  favorite.onclick=()=>{learning.update(c.key,{favorite:!get(c.key)?.favorite});drawStar();reportSave()};
  drawStar()
 }
 if($('note'))noteEditor()
 all('[data-tab]').forEach(b=>b.onclick=()=>{
  side(b.dataset.tab);
  $('right').querySelector('.active').focus({preventScroll:true});
 });on('close',closeTool);save()
}
function showTool(name,origin='tools'){
 toolOrigin=origin;panel('R',false);if(compact.matches)panel('L',true);
 side(name);$('right').scrollTop=0;
 if(compact.matches)$('right').querySelector('.active').focus({preventScroll:true});
}
function controls(){
 const field=$('exactValue'), compare=$('compareReadout');
 const adjust=n=>{
  if(!Number.isInteger(n)||n<c.min||n>c.max)return;
  s.n=n;chart()
 };
 field.min=c.min/c.scale;field.max=c.max/c.scale;field.step=1/c.scale;
 field.setAttribute('aria-label',c.label+(c.unit?'，单位'+c.unit.trim():''));
 function commit(){
  const raw=field.valueAsNumber*c.scale;
  if(!Number.isFinite(raw)||Math.abs(raw-Math.round(raw))>1e-7||raw<c.min||raw>c.max){
   $('labNotice').textContent='请输入 '+field.min+' 到 '+field.max+' 之间的数，间隔 '+field.step+'。';
   field.value=s.n/c.scale;return
  }
  adjust(Math.round(raw))
 }
 field.onchange=commit;
 field.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();commit()}};
 on('stepLess',()=>adjust(s.n-1));on('stepMore',()=>adjust(s.n+1));
 on('holdValue',()=>{
  compare.textContent='已固定　'+s.n/c.scale+c.unit+'　·　'+$('reading').textContent;
  compare.hidden=false;$('clearValue').hidden=false;
 });
 on('clearValue',()=>{
  compare.hidden=true;compare.textContent='';$('clearValue').hidden=true;$('holdValue').focus();
 });
}
function chart(){
 $('exactValue').value=s.n/c.scale;
 $('stepLess').disabled=s.n===c.min;$('stepMore').disabled=s.n===c.max;
 $('labNotice').textContent='';
 $('slider').setAttribute('aria-valuetext',s.n/c.scale+c.unit);
 const [svg,read]=graph(c,s.n);
 $('plot').innerHTML=svg;$('plot').setAttribute('aria-label',read);$('reading').textContent=read;
 $('number').textContent=(s.n/c.scale)+c.unit;$('slider').value=s.n;save()
}
function choices(field){
 const pre=field==='pre',opts=pre?c.opts:c.answers,tips=pre?c.tips:c.hints,answer=pre?c.correct:c.right;
 $(field).innerHTML=opts.map((v,i)=>'<button aria-pressed="'+(s[field]===i)+'" class="'+(s[field]===i?'selected':'')+'">'+String.fromCharCode(65+i)+'　'+v+'</button>').join('');
 const k=s[field];$(field+'Msg').textContent=k==null?'':(k===answer?'判断正确。':'再想一步。')+tips[k];
 Array.from($(field).children).forEach((b,i)=>b.onclick=()=>{learning.answer(c.key,field,i);s[field]=i;choices(field);$(field).children[i].focus({preventScroll:true});save()});
 $('finish').hidden=s.post!==c.right;
}
function lesson(i){
 c=courses[i];window.LandauReading?.(c);const old=get(c.key);
 s={n:c.init,step:0};
 if(old&&typeof old==='object'){
  if(Number.isInteger(old.n)&&old.n>=c.min&&old.n<=c.max)s.n=old.n;
  for(const k of ['pre','post'])if([0,1,2].includes(old[k]))s[k]=old[k];
  if(typeof old.note==='string')s.note=old.note;
  if(old.noteAnchor)s.noteAnchor=old.noteAnchor;
  if(old.noteStep!=null)s.noteStep=old.noteStep;
  if([0,1,2,3].includes(old.step))s.step=old.step;
  if(Number.isFinite(old.scroll)&&old.scroll>=0)s.scroll=old.scroll;
 }
 learning.visit(c.key);cards();document.title=c.title+' · LANDAU V';
 const steps=['先做预测','动手验证','逐步推导','独立练习'];
 $('crumb').textContent=c.book+'　/　'+c.title;
 $('left').innerHTML='<small>本课步骤</small>'+steps.map((v,j)=>'<button data-step="'+j+'">0'+(j+1)+'　'+v+'</button>').join('')+'<small>按卷探索</small>'+books.map((title,k)=>'<details class="v5CourseTree"'+(k===+c.key[1]?' open':'')+'><summary>第 '+(k+1)+' 卷　'+title+'</summary>'+courses.filter(d=>+d.key[1]===k).map(d=>'<a '+(c.key===d.key?'class="active" aria-current="page" ':'')+'href="#'+d.key+'"><span>'+d.key+'</span>'+d.title+'</a>').join('')+'</details>').join('')+'<a href="#books">原版八卷目录 ↗</a>';
 $('desk').classList.remove('focusReading');
 const volumeIndex=Number(c.key[1]);
 const cues={doubling:'每个点代表一次完整的计数。金点对应当前轮次，纵轴每升一格，总量乘以 2。',hole:'青色空心圆始终表示缺失的点。金色实心点表示当前的商，分母为零时实心点消失。',flight:'青线表示高度随时间的变化。金色水平线是目标高度，交点标出到达时刻。',tolerance:'青色线段包含两个实心端点。金色标记表示实测值。',rotate:"青色弧线标出转过的角度。比较 0° 和 360°，坐标相同时，轨迹有什么不同？",delay:"上方刻度表示光到达各位置所需的时间。"};
 $('paper').innerHTML='<div><div class="coursePlate" data-film="'+volumeIndex+'" data-take="'+c.key.slice(-2)+'" aria-hidden="true">'+sceneImage(volumeIndex)+'<small>'+places[volumeIndex]+'　/　概念影像</small></div><div class="eyebrow">'+c.book+'　/　'+c.key+'　·　互动短课</div><h2>'+c.q+'</h2><p data-readable>'+c.intro+'</p><details class="objective"><summary>学习目标与前置知识</summary><p>'+c.objective+'</p><p>建议先掌握：'+c.skill+'</p>'+c.requires.map(key=>'<a href="'+(key.startsWith('L0-')?'sample':'vol'+(+key[1]+1))+'/'+key+'.html">'+key+' ↗</a>　').join('')+'<a href="'+c.url+'/'+c.key+'.html#'+c.anchor+'">同屏对照原文</a></details><div class="line"><button id="term" aria-controls="right">'+c.term+'　＋</button><a href="'+c.url+'/'+c.key+'.html">阅读原版全文 ↗</a></div>'+
 '<h3 id="s0">01　先做预测</h3><p data-readable>'+c.ask+'</p><div id="pre" class="choices"></div><p role="status" class="reply" id="preMsg"></p>'+
 '<h3 id="s1">02　动手验证</h3><p data-readable>'+c.task+'</p><div class="lab"><div class="line"><label for="slider">'+c.label+'　<b id="number"></b></label><button id="reset">恢复初值</button></div><svg id="plot" role="img" class="graph" viewBox="0 0 600 250"></svg><input id="slider" aria-describedby="reading" type="range" min="'+c.min+'" max="'+c.max+'"><div class="fineTune"><button id="stepLess" aria-label="减小一格">−</button><input id="exactValue" type="number" inputmode="decimal"><span>'+c.unit+'</span><button id="stepMore" aria-label="增加一格">＋</button><button id="holdValue">固定读数</button></div><div id="labNotice" role="status"></div><div id="compareReadout" role="status" hidden></div><button id="clearValue" hidden>移除对照</button><b id="reading" aria-live="polite"></b>'+(cues[c.model]?'<p class="cue">'+cues[c.model]+'</p>':'')+'</div>'+
 '<h3 id="s2">03　逐步推导</h3><div class="eq">'+c.eq+'</div>'+c.steps.map((v,j)=>'<details '+(j===0?'open':'')+'><summary>第 '+(j+1)+' 步　'+c.stepsTitle[j]+'</summary><p data-readable>'+v+'</p></details>').join('')+'<button id="derive" aria-controls="right">对照全部推导</button> <button id="notes" aria-controls="right">写笔记</button>'+
 '<h3 id="s3">04　独立练习</h3><p data-readable>'+c.quiz+'</p><div id="post" class="choices"></div><p role="status" class="reply" id="postMsg"></p><div id="finish" hidden><h3>本节练习已通过</h3><p>'+c.summary+'</p><div class="continueLinks">'+(i?'<a href="#'+courses[i-1].key+'">← 上节短课 · '+courses[i-1].title+'</a>':'')+'<a href="#'+(courses[i+1]?.key||'me')+'">'+(i+1<courses.length?'下节短课 · '+courses[i+1].title:'回到学习星图')+' →</a></div></div></div>';
 panel('L',compact.matches);panel('R',compact.matches);side('解释');choices('pre');choices('post');controls();chart();
 on('term',()=>showTool('解释','term'));on('notes',()=>showTool('笔记','notes'));on('derive',()=>showTool('推导','derive'));on('reset',()=>{s.n=c.init;chart()});
 $('slider').oninput=e=>{s.n=+e.target.value;chart()};
 const paper=$('paper');
 window.LandauClassroomJourney?.mount({paper,course:c,apply:value=>{
  if(Number.isInteger(value)&&value>=c.min&&value<=c.max){s.n=value;chart()}
 },getReading:()=>$('reading')?.textContent??''});
 function highlight(){all('[data-step]').forEach((b,j)=>{const active=s.step===j;b.classList.toggle('active',active);b.setAttribute('aria-current',active?'step':'false')})}
 function jump(j){paper.scrollTop=j?$('s'+j).getBoundingClientRect().top-paper.getBoundingClientRect().top+paper.scrollTop-22:0;if(compact.matches){panel('L',true);$('s'+j).tabIndex=-1;$('s'+j).focus({preventScroll:true})}}
 all('[data-step]').forEach((b,j)=>b.onclick=()=>jump(j));paper.onscroll=null;paper.scrollTop=s.scroll||0;highlight();
 paper.onscroll=()=>{if(active<0||!paper.clientHeight)return;s.scroll=Math.max(0,paper.scrollTop);s.step=steps.reduce((k,_,j)=>$('s'+j).getBoundingClientRect().top<paper.getBoundingClientRect().top+90?j:k,0);if(paper.scrollTop+paper.clientHeight>=paper.scrollHeight-2)s.step=3;highlight();clearTimeout(scrollTimer);scrollTimer=setTimeout(save,180)};
 $('focusMode').textContent='专注';$('focusMode').setAttribute('aria-pressed','false');$('left').scrollTop=0;$('right').scrollTop=0;

 // Keep the current lesson steps at the top of the sidebar.
}
let lastPane='R';
function togglePane(side){
 const open=panelHidden[side];if(side==='R')toolOrigin='tools';panel(side,!open);lastPane=side;
 if(open&&compact.matches){panel(side==='L'?'R':'L',true);$(side==='L'?'left':'right').querySelector('button, a[href], summary')?.focus({preventScroll:true})}
}
on('toc',()=>togglePane('L'));
on('tools',()=>togglePane('R'));
on('focusMode',()=>{
 const hide=$('focusMode').textContent==='专注';
 const paper=$('paper'),top=paper.scrollTop;
 const before=$('s0').getBoundingClientRect().top;
 $('desk').classList.toggle('focusReading',hide);
 panel('L',hide||compact.matches);panel('R',hide||compact.matches);
 $('focusMode').textContent=hide?'恢复':'专注';
 $('focusMode').setAttribute('aria-pressed',String(hide));
 if(top>0)paper.scrollTop=Math.max(0,top+$('s0').getBoundingClientRect().top-before);
});
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.key!=='Escape')return;
 const nav=document.querySelector?.('.v5Nav[open]');
 if(nav){nav.open=false;nav.querySelector('summary')?.focus();return}
 if(active<0)return;
 const inLeft=e.target?.closest?.('#left,#toc'),inRight=e.target?.closest?.('#right,#tools');
 const leftOpen=!panelHidden.L,rightOpen=!panelHidden.R;
 const side=inLeft&&leftOpen?'L':inRight&&rightOpen?'R':lastPane==='L'&&leftOpen?'L':rightOpen?'R':leftOpen?'L':null;
 if(side==='R')closeTool();else if(side==='L'){panel('L',true);$('toc').focus()}
});
// Keep the entry point through side-panel course changes. Never leave the site
// on a direct course link, even when session storage is disabled.
const backLabels={'volume-2':'第二卷','volume-3':'第三卷','volume-4':'第四卷','volume-5':'第五卷','volume-7':'第七卷',home:'首页',lessons:'课程',books:'选卷',finder:'检索',volumes:'卷目录',waves:'实验室',me:'我的学习',v5Cross:'观察方式',waveComparison:'二维实验','cine-end':'片尾'};
let source=null,pendingSource=null,restoreSource=null;
const validSource=x=>x&&typeof x.hash==='string'&&/^#(?:home|lessons|books|finder|volumes|waves|volume-[23457]|v5Cross|waveComparison|cine-end|me(?:\/(?:recent|notes|review|formulas|backup))?)$/.test(x.hash);
function entryFor(a){
 const section=a.closest('#me')?location.hash:a.closest('#results')?'#finder':a.closest('#volumes')?'#volumes':
  a.closest('#waveComparison')?'#waveComparison':a.closest('.nineChapter[id]')?'#'+a.closest('.nineChapter[id]').id:a.closest('#books')?'#books':a.closest('#lessons')?'#lessons':a.closest('#waves')?'#waves':a.closest('#v5Cross')?'#v5Cross':a.closest('#cine-end')?'#cine-end':'#home';
 return {hash:section,y:window.scrollY,expanded,q:$('query').value,volume:$('volume').value,
  only:$('only').getAttribute('aria-pressed')==='true',limit:$('results').children.length,
  scene:Array.from($('atlas').querySelectorAll('button')).findIndex(b=>b.getAttribute('aria-pressed')==='true')};
}
function setCourseBack(){
 const link=$('courseBack');
 const old=window.history?.state?.landauSource;
 source=pendingSource||(validSource(old)?old:source)||{hash:'#lessons'};
 pendingSource=null;
 if(!validSource(source))source={hash:'#lessons'};
 link.href=source.hash;
 link.textContent='← 返回'+backLabels[source.hash.slice(1).split('/')[0]];
 try{history.replaceState({...history.state,landauSource:source},'')}catch{}
 link.onclick=()=>{restoreSource=source};
}
function restoreList(s){
 if(!validSource(s)||s.hash!==location.hash)return;
 if(typeof s.expanded==='boolean'&&expanded!==s.expanded){expanded=s.expanded;cards()}
 if(s.hash==='#books'||s.hash==='#finder'||s.hash==='#volumes'){
  $('query').value=s.q||'';$('volume').value=s.volume||'';
  $('only').setAttribute('aria-pressed',String(!!s.only));
  $('volume').dispatchEvent(new Event('change'));
  for(let i=8;i<Math.min(178,s.limit)&&!$('more').hidden;i+=12)$('more').click();
  $('atlas').querySelectorAll('button')[s.scene]?.click();
 }
 if(Number.isFinite(s.y)){
  const hash=s.hash;
  requestAnimationFrame(()=>{if(location.hash===hash)window.scrollTo(0,s.y)});
 }
}
document.addEventListener('click',e=>{
 const a=e.target.closest?.('a[href]');
 if(e.defaultPrevented||!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||a.target==='_blank'||a.id==='courseBack')return;
 const dest=a.getAttribute('href');
 if(/^#L[0-7]-\d{2}/.test(dest)){
  pendingSource=active>=0||active===-3?source:entryFor(a);
  return;
 }
 if(!/^(?:vol[2-8]|sample)\/(?:L[0-7]-\d{2}|index)\.html|^(?:search|symbols|spec)\.html/.test(dest))return;
 const target=new URL(dest,document.baseURI);
 const state=active>=0||active===-3?{hash:location.hash,source}:entryFor(a);
 state.path=target.pathname;
 try{sessionStorage.setItem('landau.v5.reader.entry',JSON.stringify(state))}catch{}
},true);
function takeReaderReturn(){
 if(window.self!==window.top)return;
 try{
  const key='landau.v5.reader.return',s=JSON.parse(sessionStorage.getItem(key));
  sessionStorage.removeItem(key);
  if(s&&s.hash===location.hash){
   if(validSource(s.source))pendingSource=s.source;
   else if(validSource(s))restoreSource=s;
  }
 }catch{}
}
takeReaderReturn();

function route(){
 flushScroll();
 const [key,part]=(location.hash.slice(1)||'home').split('/');
 const nav=document.querySelector?.('.v5Nav[open]');if(nav){nav.open=false;nav.querySelector('summary')?.focus({preventScroll:true})}
 active=key==='me'?-2:courses.findIndex(c=>c.key===key);
 const row=active===-1&&window.landauIndex?.find(r=>r[0]===key);
 if(row)active=-3;
 $('desk').classList.toggle('outlineMode',!!row);
 $('me').hidden=active!==-2;
 $('home').hidden=active!==-1;$('desk').hidden=active<0&&!row;document.body.classList.toggle('study',active>=0||!!row);cancelAnimationFrame(frame);
 if(row||active>=0){
  setCourseBack();window.scrollTo(0,0);
  const from=part?.match(/^ch([0-9]+)$/);
  if(from){
   const back=$('courseBack');
   back.href=volumeHome(key[1]==='0'?'sample':'vol'+(+key[1]+1))+'#'+part;
   back.textContent='← 返回本卷';back.onclick=null;
  }
 }
 if(row){
  $('paper').onscroll=null;
  $('desk').classList.remove('focusReading');
  $('left').innerHTML=$('right').innerHTML='';
  window.LandauOutline(row,books[row[1]]);
 }else if(active===-2){
  document.title='我的学习 · LANDAU V';cards();
  LandauCenter.render({courses,learning,route:part,reportSave:()=>{reportSave();cards()}});
  window.scrollTo(0,0);
 }else if(active>=0){
  toolOrigin='tools';lesson(active);
  if(experience?.mountContinuation(key,part,value=>{s.n=Math.round(value*c.scale);chart()})&& !get(c.key)?.scroll){$('paper').scrollTop=0}
  if(part==='note'||part==='formula'){
   const step=part==='formula'?2:get(c.key)?.noteStep??s.step;
   const paper=$('paper');
   paper.scrollTop=step?$('s'+step).getBoundingClientRect().top-paper.getBoundingClientRect().top+paper.scrollTop-22:0;
   showTool(part==='note'?'笔记':'推导');
   if(part==='note'){
    showAnchor();
    if(!compact.matches)$('note').focus({preventScroll:true});
   }
  }
 }
 else{document.title='LANDAU V · 数理炼气篇';cards();if(!plate.dataset.ready){paint();plate.dataset.ready='1'}start();if(['finder','volumes','atlas','nineIndex'].includes(key)){const deck=$('nineIndex');if(deck)deck.open=true}if(['home','books','waves','lessons','finder','volumes','atlas','nineIndex','v5Cross','waveComparison','cine-end'].includes(key)||/^volume-[23457]$/.test(key))$(key)?.scrollIntoView()}
 if(active<0&&!row){
  const previous=restoreSource||source;
  source=null;restoreSource=null;pendingSource=null;
  if(previous)restoreList(previous);
 }
}
window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(active===-1){paint();start()}else delete plate.dataset.ready},200)});
compact.addEventListener('change',()=>{panel('L',compact.matches);panel('R',compact.matches)});
window.addEventListener('hashchange',route);
window.addEventListener('storage',event=>{
 if(event.key===LandauLearning.KEY||event.key===null){
  $('saveAlert').hidden=false;
  $('saveAlert').textContent='其他页面的学习记录已变化。请先复制未保存的笔记，再刷新。'
 }
});
// Safe local search. Keep original volume links even when the index cannot load.
function mountCatalog(rows){
 if(!Array.isArray(rows)||!rows.length||!$('finder'))return;
 const q=$('query'),volume=$('volume'),only=$('only'),list=$('results');
 const fold=text=>text.normalize('NFKC').toLowerCase().replace(/\s+/g,'');
 const index=rows.map(([id,i,title,tags,path])=>{
  const short=courses.find(d=>d.key===id);
  return {id,i,title,tags,path,short,search:fold([id,title,tags,books[i],short?.title,short?.q,short?.term].join(' '))};
 });
 only.hidden=index.every(d=>d.short);
 books.forEach((title,i)=>volume.add(new Option('卷 '+(i+1)+' · '+title,i)));
 let limit=8;
 function render(reset=true){
  if(reset)limit=8;
  const terms=q.value.trim().split(/\s+/).map(fold);
  const found=index.filter(d=>(!volume.value||d.i===+volume.value)&&
    (only.getAttribute('aria-pressed')!=='true'||d.short)&&terms.every(t=>d.search.includes(t)));
  const count=Math.min(limit,found.length);
  $('matches').textContent=count?'共 '+found.length+' 节 · 已显示 '+count+' 节':'没有匹配的课程。请换个关键词或清空筛选。';
  $('more').hidden=count===found.length;
  const fragment=document.createDocumentFragment();
  for(const d of found.slice(0,count)){
   const row=document.createElement('div');row.className='result';
   const code=document.createElement('em');code.textContent=d.id;
   const title=document.createElement('div');title.className='resultTitle';title.textContent=d.title;
   row.dataset.film=String(d.i);row.dataset.take=d.id.slice(-2);
   const desc=document.createElement('small');desc.textContent=(d.short?'互动导学':'章节导读')+' · '+d.tags;title.append(desc);
   row.append(code,title);
   const a=document.createElement('a');a.href='#'+d.id;a.className='short';a.textContent=d.short?'互动导学 →':'章节导读 →';a.setAttribute('aria-label',d.title+' · '+a.textContent);row.append(a);
   const original=document.createElement('a');original.href=d.path;original.textContent='教材原文 ↗';original.setAttribute('aria-label',d.title+' · 教材原文');row.append(original);
   fragment.append(row)
  }
  list.replaceChildren(fragment);
 }
 q.oninput=volume.onchange=()=>render();
 only.onclick=()=>{only.setAttribute('aria-pressed',only.getAttribute('aria-pressed')!=='true');render()};
 on('clear',()=>{q.value=volume.value='';only.setAttribute('aria-pressed','false');render();q.focus()});
 on('more',()=>{const prev=limit;limit+=12;render(false);list.children[prev]?.querySelector('a').focus({preventScroll:true})});
 render();$('finder').hidden=false;
}
mountCatalog(window.landauIndex);
mountAtlas();
route();
reportSave();
if(experience){
 window.LandauCourseRuntimeReady=courses.some(c=>c.key===experience.COURSE);
 all('[data-v5-class]').forEach(link=>{if(courses.some(c=>c.key===link.dataset.v5Class))link.href='#'+link.dataset.v5Class});
 window.dispatchEvent(new Event('landau-course-ready'));
}
}
