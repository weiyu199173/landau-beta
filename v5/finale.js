/* One foreground study rhythm and opt-in sound. The journey player still owns the actual camera. */
(function(){
 'use strict';
 const home=document.getElementById('home');
 if(!home?.classList.contains('final-aperture'))return;
 const scrollScenes=[...home.querySelectorAll(':scope>[data-frame]')];
 const opening=scrollScenes[0],film=document.getElementById('apertureHeroVideo');
 const sound=document.getElementById('apertureSound');
 const prefs=matchMedia('(prefers-reduced-motion: reduce)'), narrow=matchMedia('(max-width: 700px)');
 const save=!!navigator.connection?.saveData;
 const rev=document.querySelector('meta[name=landau-release]')?.content;
 const version=path=>new URL(path.split('?')[0]+(rev?'?release='+rev:''),document.baseURI).href;
 let music=null,desired=false,busy=false,current=null;
 const label=()=>desired?'关闭配乐':'开启配乐';
 function soundState(){sound?.setAttribute('aria-pressed',String(desired));sound?.setAttribute('aria-label',label());if(sound)sound.title=label();}
 function silence({clear=true}={}){busy=false;if(music)music.pause();if(clear)desired=false;soundState();}
 sound?.addEventListener('click',async()=>{
  if(busy||desired){silence();return;}
  if(!music){
   music=new Audio();music.loop=true;music.preload='none';music.volume=.34;
   music.src=version(music.canPlayType('audio/ogg; codecs="opus"')?'v5/finale/aperture.ogg':'v5/finale/aperture.m4a');
   music.addEventListener('error',()=>silence());
  }
  busy=true;
  try{await music.play();if(!busy||home.hidden||document.hidden){silence();return;}desired=true;}
  catch{desired=false;}
  finally{busy=false;soundState();}
 });
 // The user can pause the sky and still listen to the score.
 function updateFilm(){
  if(!film)return;
  const active=!home.hidden&&!document.hidden&&current===opening&&!prefs.matches&&home.dataset.journeyMode==='continuous';
  if(!active){if(!film.paused)film.pause();return;}
  // Still on mobile/Data Saver. Do not load media on first paint or when scrolling past.
  if(save||narrow.matches){film.pause();return;}
  if(!film.src)film.src=version(film.dataset.filmSrc);
  if(film.paused)film.play().catch(()=>{});
 }
 film?.addEventListener('playing',()=>film.dataset.playing='true');
 film?.addEventListener('pause',()=>delete film.dataset.playing);
 let queued=false;
 function refresh(){
  if(queued)return;queued=true;
  requestAnimationFrame(()=>{
   queued=false;
   if(home.hidden||document.hidden){silence();updateFilm();return;}
   let nearest=scrollScenes[0],distance=Infinity;
   const mid=innerHeight*.50;
   for(const s of scrollScenes){
    const rect=s.getBoundingClientRect();
    const d=Math.abs(rect.top+Math.min(rect.height,innerHeight)*.50-mid);
    if(d<distance){distance=d;nearest=s;}
   }
   if(current!==nearest){
    current?.removeAttribute('data-aperture-on');current=nearest;current.dataset.apertureOn='true';
    home.dataset.apertureStage=current.dataset.frame;
   }
   updateFilm();
  });
 }
 const delayed=()=>{
  if('requestIdleCallback' in window)requestIdleCallback(refresh,{timeout:2000});
  else setTimeout(refresh,300);
 };
 new MutationObserver(refresh).observe(home,{attributes:true,attributeFilter:['hidden','data-journey-mode']});
 addEventListener('scroll',refresh,{passive:true});addEventListener('resize',refresh,{passive:true});addEventListener('hashchange',refresh);
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){silence();film?.pause();}
  else refresh();
 });
 addEventListener('pagehide',()=>{silence();film?.pause();});
 prefs.addEventListener('change',refresh);
 document.addEventListener('play',e=>{if(e.target instanceof HTMLVideoElement&&e.target!==film)silence();},true);
 // Eagerly activated home entry leaves navigation, all experiments and controls in the original DOM.
 delayed();
})();
