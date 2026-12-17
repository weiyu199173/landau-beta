/* One set of native destinations for the chapter rail and the experiment picker. */
(() => {
  'use strict';
  const home = document.getElementById('home');
  if (!home) return;
  const frames = [...home.querySelectorAll(':scope > [data-frame]')];
  const header = document.querySelector('.v5Header');
  const library = document.querySelector('.nineAppendix');
  const links = header.querySelectorAll(':scope > nav a');
  const rail = document.createElement('nav');
  rail.className = 'cineRail';
  rail.setAttribute('aria-label', '首页九幕导航');

  const picker = document.createElement('dialog');
  picker.id = 'scenePicker';
  picker.setAttribute('aria-labelledby','pickerTitle');
  picker.innerHTML = '<div class="pickerTitle"><h2 id="pickerTitle">八幕实验</h2>' +
    '<button type="button" aria-label="关闭八幕实验">×</button></div><div class="sceneChoices"></div>';
  const choices = picker.querySelector('.sceneChoices');
  const railLinks = frames.map((frame,i) => {
    const name = i ? frame.querySelector('.nineMode').textContent : '事件视界';
    const title = (i ? '0' + i : '序章') + ' · ' + name;
    const a = document.createElement('a');
    a.href = '#' + (i ? frame.id : 'home');
    a.setAttribute('aria-label',title);
    const caption = document.createElement('span');
    caption.textContent = title;
    a.append(caption);
    rail.append(a);
    if (i) {
      const item = a.cloneNode(true);
      item.className = 'sceneChoice';
      item.removeAttribute('aria-label');
      const question = document.createElement('strong');
      question.textContent = frame.querySelector('h2').textContent;
      item.append(question);
      choices.append(item);
    }
    return a;
  });
  home.append(rail,picker);

  // Keep #lessons as a working destination in browsers without modal dialogs.
  if (picker.showModal) {
    header.querySelectorAll('[data-picker]').forEach(link => {
      link.setAttribute('aria-haspopup','dialog');
      link.addEventListener('click',event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || home.hidden) return;
        event.preventDefault();
        picker.showModal();
        picker.scrollTop = 0;
      });
    });
    picker.querySelector('button').onclick = () => picker.close();
    picker.addEventListener('click',event => {
      if (event.target.closest('a')) picker.close();
      if (event.target !== picker) return;
      const {left,right,top,bottom} = picker.getBoundingClientRect();
      if (event.clientX < left || event.clientX > right ||
          event.clientY < top || event.clientY > bottom) picker.close();
    });
    window.addEventListener('hashchange',() => {
      if (picker.open) picker.close();
    });
  }

  const menu = header.querySelector('.v5Nav');
  document.addEventListener('click',e => {
    if (menu.open && !menu.contains(e.target)) menu.open = false;
  });
  function mark(a,isCurrent) {
    if (isCurrent) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  }
  let previous = -1;
  function sync() {
    if (home.hidden) {
      links.forEach(a => mark(a,a.hash==='#me'));
      previous = -1;
      return;
    }
    const index = Number(home.dataset.apertureStage || '01') - 1;
    const inLibrary = index === frames.length - 1 && library.getBoundingClientRect().top < innerHeight * .48;
    const active = inLibrary ? frames.length : index;
    header.toggleAttribute('data-raised',scrollY > 60);
    if (active === previous) return;
    previous = active;
    const hash = inLibrary ? '#volumes' : index ? '#lessons' : '#home';
    links.forEach(a => mark(a,a.hash===hash));
    railLinks.forEach((a,i) => mark(a,i===index));
  }
  new MutationObserver(sync).observe(home,{attributes:true,attributeFilter:['hidden','data-aperture-stage']});
  let queued = false;
  function schedule() {
    if (queued || home.hidden) return;
    queued = true;
    requestAnimationFrame(() => {queued=false;sync()});
  }
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule);
  sync();
})();
