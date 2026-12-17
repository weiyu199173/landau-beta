// Keep the actual textbook alive while switching views. No copy of its HTML or state.
window.LandauReading = function(c){
 const desk=document.getElementById('desk'), host=document.getElementById('original');
 const url=c.url+'/'+c.key+'.html', fullText=document.getElementById('fullText');
 let anchor=c.anchor;
 const controls=[...desk.querySelectorAll('[data-read]')];
 const compact=window.matchMedia?.('(max-width: 600px), (max-height: 440px)') ?? {matches:false};
 const locateMode=()=>desk.dataset.view==='text'||(compact.matches&&desk.dataset.view!=='pair')?'text':'pair';
 if(!c.ready)desk.querySelector("[data-read=guide]").textContent="互动导学";
 let frame, loaded=false, position=null, revision=0;
 const status=document.createElement('div');
 status.className='readerStatus';
 status.setAttribute('role','status');
 status.textContent='正在载入教材原文…';
 // Keep a paragraph rather than an absolute pixel offset when columns reflow.
 function remember(){
  if(!loaded||!frame.clientHeight)return;
  try{
   const doc=frame.contentDocument;
   if(!doc)return;
   const node=doc.elementFromPoint(doc.documentElement.clientWidth/2,20)?.closest('p,h2,h3,li,figure,blockquote,pre');
   const target=node||doc.getElementById(anchor);
   if(target)position={node:target,top:target.getBoundingClientRect().top};
  }catch{} // Cross-origin file preview still uses native fragment navigation.
 }
 function align(){
  const token=++revision;
  if(!loaded||desk.dataset.view==='guide'||!frame.isConnected)return;
  let doc;
  try{doc=frame.contentDocument}catch{return}
  if(!doc)return;
  const node=position?.node||doc.getElementById(anchor);
  if(!node){
   status.textContent='未找到原文段落，可用上方「独立阅读」打开教材。';
   host.append(status);return;
  }
  status.remove();
  const top=position?.top??16;
  const place=()=>{
   if(token!==revision||!frame.isConnected||!frame.clientHeight||!node.isConnected)return;
   const win=frame.contentWindow;
   win.scrollTo({top:Math.max(0,win.scrollY+node.getBoundingClientRect().top-top),behavior:'instant'});
  };
  place();
  requestAnimationFrame(()=>{
   if(token!==revision||!frame.isConnected)return;
   place();
   doc.fonts?.ready.then(()=>requestAnimationFrame(place));
  });
 }
 host.replaceChildren();
 function view(mode,locate=false,nextAnchor){
  if(nextAnchor){anchor=nextAnchor;fullText.href=url+'#'+anchor;}
  if(desk.dataset.view!=='guide')remember();
  if(locate)position=null;
  ++revision;
  desk.dataset.view=mode;
  controls.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.read===mode)));
  if(mode==='guide')return;
  if(!frame){
   frame=document.createElement('iframe');
   frame.title=c.title+' · 教材原文';
   frame.src=url+'?iv=embed'+(window.location?.protocol==='file:'?'#'+anchor:'');
   // In WebKit the embedded document can be readable before its slow subresources
   // settle. Observe the correct document, never the about:blank placeholder.
   function ready(onLoad){
    if(loaded||!frame.isConnected)return loaded;
    let doc;
    try{doc=frame.contentDocument}catch{}
    if(doc?.URL==='about:blank')return false;
    if(!doc&&(!onLoad||window.location?.protocol!=='file:'))return false;
    if(doc?.URL&&window.location?.href){
     const expected=new URL(frame.src,window.location.href), actual=new URL(doc.URL);
     if(actual.origin!==expected.origin||actual.pathname!==expected.pathname||actual.search!==expected.search)return false;
    }
    if(doc?.querySelector&&!doc.querySelector('article.lesson'))return false;
    if(!onLoad&&(!doc||doc.readyState==='loading'||!doc.getElementById(anchor)))return false;
    frame.removeAttribute('aria-busy');
    loaded=true;
    status.remove();
    if(doc){
     for(const type of ['wheel','touchstart','pointerdown','keydown']){
      doc.addEventListener(type,()=>{++revision},{capture:true,passive:true});
     }
    }
    align();
    if(c.ready)c.ready(frame,view);
    return true;
   }
   frame.onload=()=>ready(true);
   frame.setAttribute('aria-busy','true');
   host.append(frame,status);
   if(typeof window.setTimeout==='function'){
    const deadline=Date.now()+10000;
    const watch=()=>{
     if(!frame.isConnected||ready(false))return;
     if(Date.now()>=deadline){
      frame.removeAttribute('aria-busy');
      status.textContent='教材原文载入超时，可用上方「独立阅读」打开。';
      return;
     }
     window.setTimeout(watch,120);
    };
    window.setTimeout(watch,120);
   }
  }else align();
 }
 controls.forEach(b=>b.onclick=()=>view(b.dataset.read));
 fullText.href=url+'#'+anchor;
 document.getElementById('pinText').onclick=()=>view(locateMode(),true);
 desk.onclick=e=>{
  const link=e.target.closest('a');
  if(!e.defaultPrevented&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&
     link&&link!==fullText&&link.id!=='fullText'&&link.target!=='_blank'&&link.getAttribute('href')===url+'#'+anchor){
   e.preventDefault();view(locateMode(),true);
  }else if(e.target.closest('#term,#derive,#notes'))view('guide');
 };
 // Current-course anchor navigation without rewriting the shareable course route.
 window.LandauReaderNavigate=(id,nextAnchor)=>{
  if(id!==c.key||desk.hidden||typeof nextAnchor!=='string'||!/^s-L[0-7]-\d{2}-\d{2}$/.test(nextAnchor)||!nextAnchor.startsWith('s-'+c.key+'-'))return false;
  view(locateMode(),true,nextAnchor);
  return true;
 };
 view(c.ready?(compact.matches?'text':'pair'):'guide');
};

// Read headings from the same document the student sees. No synthetic quiz scores.
window.LandauOutline=function([key,i,title,tags,path],book){
 const paper=document.getElementById('paper'),desk=document.getElementById('desk');
 const lesson={key,title,url:path.split('/')[0],anchor:'s-'+key+'-01'};
 document.title=title+' · 全书课堂';
 document.getElementById('crumb').textContent=book+'　/　'+key;
 desk.querySelector('[data-read=guide]').textContent='章节导读';
 paper.innerHTML='<div><div class="trailer" aria-hidden="true"></div><div class="eyebrow"></div><h2></h2><p class="topics"></p><h3>本节阅读路线</h3><div class="outlineSteps">选择「教材原文」阅读本节，或打开独立阅读。</div><div class="continueLinks"></div></div>';
 paper.scrollTop=0;
 const cover=paper.querySelector('.trailer');
 cover.dataset.film=String(i);cover.dataset.take=key.slice(-2);
 paper.querySelector('.eyebrow').textContent=book+'　/　'+key;
 paper.querySelector('h2').textContent=title;
 paper.querySelector('.topics').textContent=tags;
 const list=paper.querySelector('.outlineSteps');
 const rows=window.landauIndex,pos=rows.findIndex(r=>r[0]===key);
 for(const step of [-1,1]){
  const row=rows[pos+step];if(!row||row[1]!==i)continue;
  const a=document.createElement('a');a.href='#'+row[0];a.textContent=(step<0?'← 上一节 · ':'下一节 · ')+row[2];
  paper.querySelector('.continueLinks').append(a);
 }
 lesson.ready=(frame,view)=>{
  let doc;
  try{doc=frame.contentDocument}catch{return}
  if(!doc)return;
  const headings=[...doc.querySelectorAll('h2[id]')].filter(el=>el.id.startsWith('s-'+key+'-'));
  if(!headings.length)return;
  list.replaceChildren();
  headings.forEach((el,j)=>{
   const button=document.createElement('button');
   const copy=el.cloneNode(true);
   copy.querySelectorAll('.katex-mathml,button,.anchor').forEach(n=>n.remove());
   button.textContent=String(j+1).padStart(2,'0')+'　'+copy.textContent.trim();
   button.setAttribute('aria-pressed',String(!j));
   button.onclick=()=>{
    list.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    view('pair',true,el.id);
   };
   list.append(button);
  });
 };
 window.LandauReading(lesson);
};
