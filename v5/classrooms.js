/* Authored volume modules are loaded only on a matching classroom route. */
(function(root){
'use strict';
const tables=new Map();
const editions=Object.freeze({0:['vol1-a','vol1-b','vol1-c'],1:['vol2-a','vol2-b','vol2-c'],2:['vol3-a','vol3-b','vol3-c'],3:['vol4-a','vol4-b','vol4-c'],4:['vol5-a','vol5-b','vol5-c'],5:['vol6-a','vol6-b','vol6-c'],6:['vol7-a','vol7-b','vol7-c'],7:['vol8-a','vol8-b','vol8-c']});
const make=(doc,tag,text)=>{const el=doc.createElement(tag);if(text)el.textContent=text;return el};
const add=(parent,tag,text)=>{const el=make(parent.ownerDocument,tag,text);parent.append(el);return el};
function getTable(volume,doc){
 if(!editions[volume])return Promise.resolve(null);
 if(!tables.has(volume)){
  const release=doc.querySelector('meta[name="landau-release"]')?.content;
  const suffix=/^[0-9a-f]{12}$/.test(release??'')?'?release='+release:'';
  const paths=editions[volume].map(name=>new URL('v5/classrooms/'+name+'.json'+suffix,doc.baseURI));
  const request=Promise.all(paths.map(url=>root.fetch(url).then(r=>{if(!r.ok)throw Error('lesson material unavailable');return r.json()})))
    .then(files=>Object.assign(Object.create(null),...files))
    .catch(()=>{tables.delete(volume);return null});
  tables.set(volume,request);
 }
 return tables.get(volume);
}
function field(outer,label,value){
 const row=add(outer,'div');add(row,'dt',label);add(row,'dd',value);
}
function assessment(outer,item,label){
 const q=add(outer,'fieldset');q.className='v5ClassCheck';
 add(q,'legend',item.prompt);
 const buttons=add(q,'div');buttons.className='v5ClassChoices';
 const feedback=make(q.ownerDocument,'p');feedback.setAttribute('role','status');feedback.dataset.plainMath='';
 for(const [i,choice] of item.choices.entries()){
  const button=add(buttons,'button',choice);button.type='button';button.setAttribute('aria-pressed','false');
  button.addEventListener('click',()=>{
   Array.from(buttons.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
   feedback.dataset.correct=String(item.correct===i);
   feedback.dataset.explanation=item.rationale;
   feedback.textContent=(item.correct===i?'判断正确。':'再核对一次。')+item.rationale;
  });
 }
 q.append(feedback);if(label)q.setAttribute('aria-label',label);
 return q;
}
function modelHost(doc,m,apply,getReading){
 const host=make(doc,'section');host.className='v5ClassBench';host.setAttribute('aria-label','本课关键实验');
 const prompts=add(host,'div');prompts.className='v5ClassInstrumentCopy';
 add(prompts,'h4','观测任务');add(prompts,'p',m.prompt);
 const buttons=add(prompts,'div');buttons.className='v5ClassMoves';
 const result=make(doc,'p');result.setAttribute('role','status');result.dataset.plainMath='';
 const pick=make(doc,'details');add(pick,'summary','怎样解释差异？');add(pick,'p',m.interpret);
 const history=new Map();
 const readings=make(doc,'ul');readings.className='v5ClassReadings';readings.dataset.plainMath='';readings.hidden=true;
 for(const move of m.moves){
  const button=add(buttons,'button',move.label);button.type='button';button.dataset.classroomValue=move.value;button.setAttribute('aria-pressed','false');
  button.addEventListener('click',()=>{
   apply(move.value);
   for(const b of buttons.children)b.setAttribute('aria-pressed',String(b===button));
   const actual=getReading();
   history.set(move.value,[move.label,actual]);
   readings.replaceChildren(...Array.from(history.values(),([label,read])=>make(doc,'li',label+'：'+read)));
   readings.hidden=history.size<2;
   result.dataset.expectedReadout=move.expect;
   result.textContent=actual+'。'+move.expect;
  });
 }
 host.append(result,readings,pick);return host;
}
function mount({paper,course,apply,getReading}){
 if(!paper||!course||!editions[Number(course.key[1])])return;
 const doc=paper.ownerDocument,original=paper.firstElementChild;
 getTable(Number(course.key[1]),doc).then((entries)=>{
  const d=entries?.[course.key];
  if(!d||paper.firstElementChild!==original||original.dataset.fullClassroom)return;
  const lab=original.querySelector('.lab'),anchor=original.querySelector('#s3'),h=original.querySelector('h2');
  if(!lab||!anchor||!h)return;
  original.dataset.fullClassroom=course.key;
  const eyebrow=original.querySelector('.eyebrow');if(eyebrow)eyebrow.textContent=course.book+'　/　'+course.key+'　·　完整互动课堂';
  const hook=make(doc,'section');hook.className='v5ClassHook';
  add(hook,'span','本课要解决的问题');
  const question=add(hook,'h3',d.question);question.id=course.key+'-opening-question';
  hook.setAttribute('aria-labelledby',question.id);add(hook,'p',d.why);
  h.after(hook);
  lab.before(modelHost(doc,d.model,apply,getReading));
  root.LandauClassroomExtra?.mount(course.key,lab);
  root.LandauVol1WaveSequencer?.mount(course.key,lab);
  root.LandauVol2Lab?.mount(course.key,lab);
  root.LandauVol3Lab?.mount(course.key,lab);
  root.LandauVol4Lab?.mount(course.key,lab);
  root.LandauVol5Lab?.mount(course.key,lab);
  root.LandauVol6Lab?.mount(course.key,lab);
  root.LandauVol7Lab?.mount(course.key,lab);
  root.LandauVol8Lab?.mount(course.key,lab);
  const route=make(doc,'section');route.className='v5ClassJourney';route.setAttribute('aria-label','教材小节导学');
  add(route,'h3','逐小节做一遍');add(route,'p','先做每节指定的事，再打开证据核对。可随时读对应原文。');
  const sections=add(route,'div');sections.className='v5ClassChapters';
  for(const [i,s] of d.sections.entries()){
   const item=add(sections,'details');item.dataset.sourceSection=s.anchor;
   const title=root.LandauV5LessonMap?.[course.key]?.[2]?.[i]?.[1]??'原文小节';
   add(item,'summary',String(i+1).padStart(2,'0')+'　'+title);
   const dl=add(item,'dl');field(dl,'本节目标',s.goal);field(dl,'动手或推导',s.action);
   const answer=add(item,'details');add(answer,'summary','核对证据');add(answer,'p',s.evidence);
   if(s.check)assessment(item,s.check,'本小节检验');
   const link=add(item,'a','读本小节原文 ↗');link.href=course.url+'/'+course.key+'.html#'+s.anchor;
   if(/^fig-[a-z0-9-]+$/i.test(s.media??'')){
    const key=course.key;
    const controlled=key[1]==='7'?({'L7-01':'fig-disp','L7-02':'fig-lz','L7-03':'fig-kg','L7-07':'fig-superlum','L7-10':'fig-frw'}[key]===s.media):key[1]!=='6'||key==='L6-02'||(
     {'L6-06':['fig-deviation'],'L6-12':['fig-rs'],'L6-15':['fig-vmass','fig-photon'],'L6-19':['fig-age'],'L6-20':['fig-wacc']}[key]??[]).includes(s.media);
    const figure=add(item,'a',controlled?'打开教材交互图 ↗':'打开教材参考图 ↗');
    figure.href=course.url+'/'+key+'.html#'+s.media;
   }
  }
  const transfer=add(route,'div');transfer.className='v5ClassTransfer';add(transfer,'h4','换个情境再验证');
  assessment(transfer,d.transfer,'迁移检验');
  anchor.before(route);
 });
}
root.LandauClassroomJourney=Object.freeze({mount});
})(globalThis);
