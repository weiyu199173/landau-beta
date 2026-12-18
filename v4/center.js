/* The center reads local records only. No analytics or external requests. */
(function(root){
'use strict';
const day=86400000;
const steps=['先做预测','动手验证','逐步推导','独立练习'];
const sections={recent:'最近学习',review:'错题与复习',notes:'我的笔记',formulas:'公式收藏',backup:'数据备份'};
function summary(courses,data,now=Date.now()){
 const today=new Date(now);
 const monday=new Date(today.getFullYear(),today.getMonth(),today.getDate()-(today.getDay()+6)%7);
 const days=new Set();
 let attempts=0,correct=0,retries=0;
 const rows=courses.filter(c=>data.lessons[c.key]).map(c=>{
  const r=data.lessons[c.key],events=r.events||[];
  const posts=events.filter(e=>e.kind==='post');
  for(const e of events){
   if(e.at<+monday||e.at>now)continue;
   days.add((new Date(e.at).getDay()+6)%7);
   if(e.kind==='post'){
    if(e.review)retries++;
    else {attempts++;if(e.choice===c.right)correct++}
   }
  }
  const mistakes=posts.filter(e=>e.choice!==c.right);
  const passed=r.post===c.right;
  const wrong=r.post!=null&&!passed;
  const last=posts.at(-1);
  const delayed=posts.some((e,i)=>e.review&&e.choice===c.right&&i>0&&e.at-posts[i-1].at>=day);
  const due=wrong||!!(last&&now-last.at>=(delayed?7:1)*day);
  return {c,r,wrong,passed,delayed,due,mistakes:mistakes.length||(wrong?1:0),last,
    activity:Math.max(r.updated||0,r.visited||0,last?.at||0)};
 }).sort((a,b)=>b.activity-a.activity||Number(b.c.key===data.last)-Number(a.c.key===data.last));
 return {rows,attempts,correct,retries,days,monday,due:rows.filter(x=>x.due).length};
}
function render({courses,learning,route,reportSave}){
 const el=id=>document.getElementById(id);
 const tab=Object.hasOwn(sections,route)?route:'recent';
 const data=learning.data(),stats=summary(courses,data),rows=stats.rows;
 const recent=rows[0];
 const id=recent?.c.key||courses[0].key;
 const nextQuestion=recent?(recent.r.pre==null?recent.c.ask:!recent.passed?recent.c.quiz:recent.c.objective):'';
 const sameRun=recent&&Number.isInteger(recent.r.n)?'上次参数：'+recent.c.label+' '+recent.r.n/recent.c.scale+recent.c.unit:'';
 const when=at=>at?new Date(at).toLocaleDateString('zh-CN',{month:'short',day:'numeric'}):'旧版记录';
 const badges={review:stats.due,notes:rows.filter(x=>x.r.note?.trim()).length,formulas:rows.filter(x=>x.r.favorite).length};
 const actions=Object.entries(sections).map(([key,title])=>'<a '+(key===tab?'aria-current="page"':'')+' href="#me/'+key+'">'+title+(badges[key]?' · '+badges[key]:'')+'</a>').join('');
 const days=Array.from('一二三四五六日',(d,i)=>'<span class="'+(stats.days.has(i)?'lit':'')+'">'+d+'<b>'+(stats.days.has(i)?'✓':'·')+'</b></span>').join('');
 el('me').innerHTML='<div class="eyebrow">个人学习中心　 /　LANDAU V</div><div class="line"><h1>我的学习</h1><span class="meLinks"><a href="#lessons">浏览互动课程 ↗</a><a href="progress.html" aria-label="学习进度">学习进度 ↗</a></span></div>'+
 '<div class="meHero"><div class="nextUp"><img class="orbitImage" alt="" src="v4/scenes/'+(Number(id[1])+1)+'.svg"><small>'+(recent?recent.c.book+'　/　'+id+'　·　'+steps[recent.r.step||0]:'第一卷　/　L0-01')+'</small><h2>'+(recent?recent.c.title:courses[0].title)+'</h2><p>'+(recent?nextQuestion:'从第一节互动短课开始。进度会保存在这台设备上。')+'</p>'+(sameRun?'<p>'+sameRun+'</p>':'')+'<a class="cta" href="#'+id+'">'+(recent?'继续学习':'开始第一课')+'　↗</a></div>'+
 '<div class="week"><div class="line"><b>本周答题　'+stats.days.size+' / '+data.goal+' 天</b><label>目标 <select id="goal" aria-label="每周答题目标">'+Array.from({length:7},(_,i)=>'<option value="'+(i+1)+'" '+(data.goal===i+1?'selected':'')+'>'+(i+1)+' 天</option>').join('')+'</select></label></div>'+
 '<div class="days">'+days+'</div><div class="line"><span>独立练习　'+(stats.attempts?stats.correct+' / '+stats.attempts+' 次正确':'暂无作答')+'</span><span>重练　'+stats.retries+' 次</span></div>'+
 '<small>周一开始，按本机日期统计。预测计入天数，不计入练习正确率。</small></div></div>'+
 '<div class="meTabs">'+actions+'</div><div id="meBody"></div><div class="meFoot" id="centerStatus"></div>';
 const body=el('meBody');
 function status(){el('centerStatus').textContent=learning.status().message;reportSave()}
 status();
 el('goal').onchange=e=>{learning.goal(+e.target.value);render({courses,learning,route,reportSave});el('goal').focus({preventScroll:true})};
 function block(){
  const node=document.createElement('div');node.className='meRow';body.append(node);return node
 }
 function empty(text){
  const div=block();div.innerHTML='<p>'+text+'</p><a href="#lessons">浏览互动短课 →</a>'
 }
 function label(x){return '<small>'+x.c.key+'　·　'+when(x.activity)+'</small><h3>'+x.c.title+'</h3>'}
 if(tab==='recent'){
  const todo=rows.find(x=>x.due);
  const pick=rows.find(x=>!x.passed)||null;
  const fresh=courses.find(c=>!data.lessons[c.key]);
  const task=todo?['#me/review','复习《'+todo.c.title+'》']:pick?['#'+pick.c.key,'完成《'+pick.c.title+'》的独立练习']:fresh?['#'+fresh.key,'探索《'+fresh.title+'》']:['#books','浏览下一卷原文'];
  body.innerHTML='<div class="daily">今日建议　<a href="'+task[0]+'">'+task[1]+' →</a></div>';

  const journey=document.createElement('details');journey.className='journey';
  journey.innerHTML='<summary>学习星图　·　'+rows.filter(x=>x.passed).length+' / '+courses.length+' 节练习答对</summary><div class="trail">'+courses.map(c=>{
   const x=rows.find(row=>row.c.key===c.key);
   const [state,icon,title]=!x?['new','○','未开始']:x.due?['review','◇','待复习']:x.passed?['passed','✦','已答对']:['visited','◐','学习中'];
   const current=data.last===c.key;
   return '<a data-state="'+state+'" '+(current?'aria-current="step" ':'')+'aria-label="'+c.key+' '+c.title+' '+title+(current?' 上次位置':'')+'" href="#'+c.key+'"><b aria-hidden="true">'+icon+'</b>'+c.key+'<small>'+title+'</small></a>';
  }).join('')+'</div>';
  const allRecent=document.createElement('details');allRecent.className='v5Journey';
  const moreRecent=document.createElement('summary');moreRecent.textContent='更早的学习记录';allRecent.append(moreRecent);
  if(!rows.length)empty('完成一次短课体验后，这里会显示你的学习记录。');
  for(const [i,x] of rows.entries()){
   const row=block(),{c,r}=x;
   if(i>=3)allRecent.append(row);
   row.innerHTML='<div class="line"><a href="#'+c.key+'">'+label(x)+'</a><a href="#'+c.key+'">'+steps[r.step||0]+' →</a></div>'+
    '<div class="line"><span>'+(r.pre==null?'未预测':'已预测')+'　·　'+(x.passed?'练习已通过':x.wrong?'建议重练':'未完成独立练习')+'　·　'+(x.delayed?'曾通过间隔复测':'未通过间隔复测')+'</span>'+
    '<label>自评 <select aria-label="'+c.title+'自评"><option value="">未自评</option>'+['初识','理解','能独立应用'].map(t=>'<option '+(r.self===t?'selected':'')+'>'+t+'</option>').join('')+'</select></label></div>';
   const select=row.querySelector('select');select.options[0].disabled=true;
   select.onchange=()=>{learning.update(c.key,{self:select.value});status()};
  }
  if(rows.length>3)body.append(allRecent);
  body.append(journey);
 }
 if(tab==='review'){
  const items=rows.filter(x=>x.mistakes||x.last||x.passed).sort((x,y)=>Number(y.due)-Number(x.due));
  body.innerHTML='<p>今天待复习 '+stats.due+' 题。答错后可以立即重练，答对后间隔 24 小时再试。通过间隔复测后，复习间隔延长至 7 天。</p>';
  if(!items.length)empty('完成课末独立练习后，这里会安排复习。预测题不计入错题。');
  for(const x of items){
   const row=block(),{c}=x;
   row.innerHTML='<div class="line"><div>'+label(x)+'</div><span>'+(x.wrong?'待订正':x.due?'今天复习':x.delayed?'已通过复测':'已答对')+' · 历史错误 '+x.mistakes+' 次</span></div><p>'+c.quiz+'</p>'+
    '<button class="retry">独立重练</button>　<a href="#'+c.key+'">回到原课 ↗</a><div class="retryArea"></div>';
   if(typeof c.reviewContext==='string'&&c.reviewContext.trim()){
    const context=document.createElement('p');context.className='v5ReviewContext';context.textContent=c.reviewContext;
    row.querySelector('.line').after(context);
   }
   const area=row.querySelector('.retryArea'),trigger=row.querySelector('.retry');
   trigger.onclick=()=>{
    trigger.hidden=true;
    area.innerHTML='<div class="choices">'+c.answers.map(t=>'<button>'+t+'</button>').join('')+'</div><p role="status"></p>';
    const opts=area.querySelectorAll('button');opts[0].focus();
    opts.forEach((btn,i)=>btn.onclick=()=>{
     learning.answer(c.key,'post',i,true);
     render({courses,learning,route,reportSave});
     const target=el('retry-'+c.key);
     target.querySelector('.retryArea').innerHTML='<p role="status">'+(i===c.right?'回答正确。':'再想一步。')+c.hints[i]+'</p>';
     target.querySelector('button').focus({preventScroll:true});
     target.scrollIntoView({block:'nearest'});
    });
   };
   row.id='retry-'+c.key;
  }
 }
 if(tab==='notes'){
  const notes=rows.filter(x=>x.r.note?.trim());
  if(!notes.length)empty('在课堂工具栏点击「笔记」，写下第一条想法。');
  else{
   body.innerHTML='<input id="noteSearch" type="search" aria-label="搜索笔记" placeholder="搜索课程、课号或笔记正文"><p id="noteCount" role="status"></p>';
   const entries=notes.map(x=>{
    const row=block();
    row.innerHTML=label(x)+'<p class="myText"></p><a href="#'+x.c.key+'/note">回到笔记位置 ↗</a>';
    row.querySelector('.myText').textContent=x.r.note;
    if(x.r.noteAnchor){
     const quote=document.createElement('blockquote');quote.textContent=x.r.noteAnchor.quote;
     row.querySelector('.myText').before(quote)
    }
    return {row,text:[x.c.key,x.c.title,x.r.note,x.r.noteAnchor?.quote].join(' ').toLowerCase()}
   });
   el('noteSearch').oninput=e=>{
    const q=e.target.value.trim().toLowerCase();
    entries.forEach(x=>x.row.hidden=!x.text.includes(q));
    el('noteCount').textContent='匹配 '+entries.filter(x=>!x.row.hidden).length+' 条笔记';
   };
  }
 }
 if(tab==='formulas'){
  const favorites=rows.filter(x=>x.r.favorite);
  if(!favorites.length)empty('在课堂「解释」中收藏核心公式，这里就能再次查看。');
  for(const x of favorites){
   const row=block();row.innerHTML=label(x)+'<p class="formulaText">'+x.c.eq+'</p><a href="#'+x.c.key+'/formula">查看推导 ↗</a>　<button>移除收藏</button>';
   let enabled=true;
   row.querySelector('button').onclick=e=>{
    enabled=!enabled;learning.update(x.c.key,{favorite:enabled});status();
    e.target.textContent=enabled?'移除收藏':'撤销移除';
    row.classList.toggle('removed',!enabled);
    const total=Object.values(learning.data().lessons).filter(r=>r.favorite).length;
    el('me').querySelector('a[href="#me/formulas"]').textContent='公式收藏'+(total?' · '+total:'');
   }
  }
 }
 if(tab==='backup'){
  const box=block();
  box.innerHTML='<h3>备份与恢复</h3><p>备份包含本机互动课的答案、笔记、收藏与进度。文件仅在此设备处理，请妥善保管。V4 的原件不会改动；导入前会先预览并确认。</p>'+
   '<button id="downloadData">导出 JSON</button> <button id="chooseData">选择备份文件</button> <button id="readLegacy">读取本机 V4 记录</button> <button id="downloadRaw" hidden>下载未识别的原始记录</button> <button id="restoreLast">撤销上次替换</button>'+
   '<input id="loadData" hidden type="file" accept=".json,application/json"><p id="backupResult" role="status"></p><div id="backupActions" hidden><button id="acceptData">确认替换本机记录</button> <button id="rejectData">取消</button></div>';
  const msg=el('backupResult'),actions=el('backupActions'),file=el('loadData');
  let candidate=null;
  el('restoreLast').disabled=!learning.canUndo();
  function download(text,name){
   const link=document.createElement('a'),url=URL.createObjectURL(new Blob([text],{type:'application/json'}));
   link.download=name+'-'+Date.now()+'.json';link.href=url;link.click();
   setTimeout(()=>URL.revokeObjectURL(url),15000);
   if(actions.hidden)msg.textContent='已生成备份，请确认文件已保存。';
  }
  const original=learning.unreadableText?.();
  if(original!==null&&original!==undefined){
   el('downloadRaw').hidden=false;
   el('downloadRaw').onclick=()=>download(original,'landau-v5-original');
  }
  el('downloadData').onclick=()=>download(learning.exportText(),'landau-v5');
  function cancel(){candidate=null;actions.hidden=true;file.value='';msg.textContent='已取消，本机记录未改变。'}
  function preview(text,source='备份文件'){
   if(!text){msg.textContent='没有可读取的本机 V4 记录，也可从文件导入。';return}
   const info=learning.preview(text);candidate=text;
   msg.textContent=source+'：导入 '+info.count+' 节，覆盖 '+info.conflicts+' 节，移除 '+info.removed+' 节。将替换全部 V5 互动课记录和目标，并保留一次恢复点。V4 原件不会改动。';
   actions.hidden=false;
  }
  el('chooseData').onclick=()=>{cancel();file.click()};
  el('readLegacy').onclick=()=>{
   cancel();
   try{preview(learning.legacyText(),'本机 V4 记录')}
   catch{msg.textContent='无法读取本机 V4 记录。可尝试从 V4 导出的文件导入。'}
  };
  file.onchange=async()=>{
   const selected=file.files[0];if(!selected)return;
   try{
    const text=await selected.text();if(selected!==file.files[0])return;
    preview(text);
   }catch{cancel();msg.textContent='备份格式、版本或课号无效。本机记录未改变。'}
  };
  el('rejectData').onclick=cancel;
  el('restoreLast').onclick=()=>{file.value='';candidate='undo';actions.hidden=false;msg.textContent='即将用上一次替换前的记录覆盖当前全部互动课数据，包括之后的修改。请先导出当前备份。'};
  el('acceptData').onclick=()=>{
   try{
    if(candidate==='undo')learning.undo();else learning.replace(candidate);
    status();render({courses,learning,route,reportSave});el('backupResult').textContent='替换完成。可在这里撤销上一次替换。';
   }catch{msg.textContent='未能替换。请检查可用空间、存储权限和其他页面的更新。'}
  }
 }
}
root.LandauCenter={render,summary};
})(globalThis);
