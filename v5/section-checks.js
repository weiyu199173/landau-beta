/* Landau V5: grade independently authored section tasks without exposing answers before an attempt. */
(function(root){
'use strict';
const store=new Set();
function numberValue(value){
  if(typeof value==='number')return Number.isFinite(value)?value:null;
  if(typeof value!=='string')return null;
  const s=value.trim().replace(/−/g,'-').replace(/．/g,'.').replace(/[０-９]/g,ch=>String(ch.charCodeAt(0)-65296));
  if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(s))return null;
  const n=Number(s); return Number.isFinite(n)?n:null;
}
function grade(check,response){
  switch(check.kind){
    case 'number':{
      const n=numberValue(response);
      if(n===null)return 'incomplete';
      return Math.abs(n-check.answer)<=check.tolerance?'correct':'wrong';
    }
    case 'choice':
      return !Number.isInteger(response)||response<0||response>=check.options.length
        ? 'incomplete':response===check.answer?'correct':'wrong';
    case 'multiple':
    case 'order':{
      if(!Array.isArray(response)||!response.length||
        response.some(i=>!Number.isInteger(i)||i<0||i>=check.options.length)||
        new Set(response).size!==response.length||
        (check.kind==='order'&&response.length!==check.options.length))return 'incomplete';
      const correct=check.kind==='order'
        ?check.answer.every((i,j)=>response[j]===i)
        :response.length===check.answer.length&&response.every(i=>check.answer.includes(i));
      return correct?'correct':'wrong';
    }
    default:return 'incomplete';
  }
}
function mount(key,host,record,navigate){
  host.querySelector('.v5-sectionChecks')?.remove();
  host.querySelector('.v5-sectionLink')?.remove();
  const lesson=root.LandauV5Authored?.[key];
  if(!lesson||!record)return;
  const anchors=new Map(record[2]);
  const create=(tag,content)=>{
    const el=host.ownerDocument.createElement(tag);
    if(content!==undefined)el.textContent=content;
    return el;
  };
  const block=create('section');block.className='v5-sectionChecks';
  const title=create('h2','逐节互动练习');title.id='v5-authored-'+key;block.setAttribute('aria-labelledby',title.id);
  const intro=create('p',lesson.method);
  const progress=create('p');progress.setAttribute('role','status');
  const update=()=>{progress.textContent='本次打开已通过 '+lesson.targets.filter(t=>store.has(t.check.id)).length+'/'+lesson.targets.length+' 道。此处是练习记录，不代表验收。';};
  update();block.append(title,intro,progress);
  for(const t of lesson.targets){
    if(!anchors.has(t.anchor))continue;
    const check=t.check, section=create('details');
    section.dataset.authoredAnchor=t.anchor;
    const summary=create('summary',t.target);
    const link=create('a','查看教材：'+anchors.get(t.anchor));link.href=record[0]+'#'+t.anchor;
    link.addEventListener('click',event=>{
      if(event.defaultPrevented||event.button!==0||event.shiftKey||event.metaKey||event.ctrlKey||event.altKey)return;
      if(navigate?.(key,t.anchor))event.preventDefault();
    });
    section.append(summary,link);
    const form=create('form');form.noValidate=true;
    const fields=create('fieldset');const legend=create('legend',check.prompt);fields.append(legend);
    let response;
    if(check.kind==='number'){
      const label=create('label',check.unit?'输入数值（'+check.unit+'）':'输入数值');
      const input=create('input');input.type='text';input.inputMode='decimal';input.maxLength=40;input.autocomplete='off';
      label.append(input);fields.append(label);response=()=>input.value;
    }else if(check.kind==='order'){
      const picks=check.options.map((_,i)=>{
        const label=create('label','第 '+(i+1)+' 步');
        const select=create('select');
        const empty=create('option','请选择');empty.value='';select.append(empty);
        check.options.forEach((value,j)=>{const node=create('option',value);node.value=String(j);select.append(node);});
        label.append(select);fields.append(label);return select;
      });
      response=()=>picks.map(el=>el.value===''?undefined:Number(el.value));
    }else{
      if(check.kind==='multiple')fields.append(create('p','可选择多项。'));
      const picks=check.options.map((option,i)=>{
        const label=create('label');const input=create('input');input.type=check.kind==='choice'?'radio':'checkbox';input.name=check.id;input.value=String(i);
        label.append(input,create('span',option));fields.append(label);return input;
      });
      response=()=>check.kind==='multiple'?picks.flatMap((item,i)=>item.checked?[i]:[]):picks.findIndex(item=>item.checked);
    }
    const submit=create('button','核对作答');submit.type='submit';
    const status=create('p');status.setAttribute('role','status');
    const reveal=create('details');reveal.hidden=true;
    reveal.append(create('summary','查看解释'),create('p',check.rationale));
    form.append(fields,submit,status,reveal);section.append(form);block.append(section);
    form.addEventListener('submit',event=>{
      event.preventDefault();const outcome=grade(check,response());
      if(outcome==='incomplete'){status.textContent=check.kind==='order'?'请为每一步选一个不同的选项。':'请先输入有效数值或选择答案。';return;}
      if(outcome==='correct'){store.add(check.id);update();status.textContent='答对了。可以展开解释核对自己的理由。';}
      else status.textContent='还没算对。你可以调整答案，也可以展开解释。';
      reveal.hidden=false;
    });
  }
  host.append(block);
  const shortcut=create('button','逐节互动练习 · '+lesson.targets.length+' 道');
  shortcut.className='v5-sectionLink';shortcut.type='button';shortcut.setAttribute('aria-controls',title.id);
  shortcut.addEventListener('click',()=>{title.tabIndex=-1;title.focus({preventScroll:true});title.scrollIntoView({block:'start'});});
  const near=host.querySelector('.objective')||host.querySelector('h2:not(.v5-sectionChecks h2)');
  if(near)near.after(shortcut);else host.prepend(shortcut);
  return block;
}
const api={grade,mount,numberValue};
if(typeof module==='object'&&module.exports)module.exports=api;
if(root.document)root.LandauV5SectionChecks=api;
})(globalThis);
