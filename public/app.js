'use strict';
(() => {
  const chapters = window.TRAINER_CHAPTERS;
  const tools = window.TRAINER_MENU;
  const key = 'td-control-trainer-web-v1';
  const main = document.querySelector('#main');
  const speechButton = document.querySelector('#speech');
  const status = document.querySelector('#announcement');
  const synth = window.speechSynthesis;
  const defaults = () => ({speak:true, checkpoint:null, completed:[]});
  let saved = defaults();
  try {
    const parsed = JSON.parse(localStorage.getItem(key));
    if (parsed && typeof parsed === 'object') {
      saved.speak = parsed.speak !== false;
      saved.completed = Array.isArray(parsed.completed) ? parsed.completed.filter(id => chapters.some(c => c.id === id && c.pages)) : [];
      const chapter = chapters.find(c => c.id === parsed.checkpoint?.chapter && c.pages);
      if (chapter && Number.isInteger(parsed.checkpoint.page) && parsed.checkpoint.page >= 0 && parsed.checkpoint.page < chapter.pages.length) saved.checkpoint = parsed.checkpoint;
    }
  } catch { /* Storage may be blocked. Training still works. */ }
  let active = null, index = 0, speechVersion = 0;
  const save = () => { try { localStorage.setItem(key, JSON.stringify(saved)); } catch { /* No storage, no data loss beyond this session. */ } };
  const el = (tag, cls, content) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (content !== undefined) node.textContent = content;
    return node;
  };
  const btn = (label, handler, cls='', disabled=false) => {
    const node = el('button', cls, label);
    node.type='button'; node.disabled=disabled;
    if (handler) node.addEventListener('click',handler);
    return node;
  };
  const announce = message => {status.textContent = message;};
  const focusHeading = () => {
    const heading=main.querySelector('h1,h2');
    if (heading) {heading.tabIndex=-1;heading.focus({preventScroll:true});}
  };
  function stopSpeech(){speechVersion++; if(synth) synth.cancel();}
  function narrate(page) {
    stopSpeech();
    if (!saved.speak || !synth || !page) return;
    const voice = synth.getVoices().find(v=>v.localService && /^en[-_]US$/i.test(v.lang)) ||
      synth.getVoices().find(v=>v.localService && /^en/i.test(v.lang));
    if (!voice) {announce('Local speech voice unavailable. Written instructions are always available.');return;}
    const version=speechVersion;
    const pieces=[page.title.replace(/[.!?]$/, '')+'.',page.body,page.instruction,page.caption].filter(Boolean);
    const utterance=new SpeechSynthesisUtterance(pieces.join(' '));
    utterance.voice=voice;utterance.lang=voice.lang;utterance.rate=.95;
    utterance.onerror=()=>{if(version===speechVersion) announce('Speech unavailable. Continue with the written instructions.');};
    synth.speak(utterance);
  }
  function updateSpeech() {
    speechButton.textContent='Speak: '+(saved.speak?'On':'Off');
    speechButton.setAttribute('aria-pressed',String(saved.speak));
  }
  speechButton.addEventListener('click',()=>{
    saved.speak=!saved.speak;save();updateSpeech();
    if(saved.speak && active) narrate(active.pages[index]);else stopSpeech();
  });
  updateSpeech();
  const dialog = document.querySelector('#privacy-dialog');
  document.querySelector('#privacy').addEventListener('click',()=>{stopSpeech();dialog.showModal();});
  document.querySelector('#close-privacy').addEventListener('click',()=>dialog.close());
  window.addEventListener('pagehide',stopSpeech);
  function showMenu(moveFocus=true) {
    stopSpeech(); active=null;main.replaceChildren();
    const header=el('div','menu-heading');
    const heading=el('div');heading.append(el('h1','','Choose a chapter'),el('p','','Learn one skill at a time, at your own pace.'));
    header.append(heading);
    if(saved.checkpoint) {
      const c=chapters.find(ch=>ch.id===saved.checkpoint.chapter);
      const page=saved.checkpoint.page;
      header.append(btn('Continue · '+c.title,()=>start(c,page),'primary'));
    }
    main.append(header);
    const grid=el('div','chapter-grid');
    for(const chapter of chapters){
      const available=!!chapter.pages;
      const card=btn('',available?()=>start(chapter,0):null,'chapter',!available);
      card.append(el('span','chapter-title',chapter.id+'. '+chapter.title),el('span','chapter-description',chapter.summary),
        el('span','chapter-status',available?(saved.completed.includes(chapter.id)?'Completed · replay':'Start lesson'):'Coming soon'));
      grid.append(card);
    }
    main.append(grid);
    main.append(el('p','menu-note','This trainer uses simulated controls. Your real TD Control settings are not changed.'));
    if(moveFocus) focusHeading();
  }
  function start(chapter,page=0){active=chapter;index=page;renderLesson();}
  function advance(source) {
    if(!active) return;
    const page=active.pages[index];
    if(page.action && source!==page.action) return;
    if(index+1<active.pages.length){index++;renderLesson();}
    else complete();
  }
  function previous(){if(active && index>0){index--;renderLesson();}}
  function renderScene(page) {
    const scene=el('section','scene');scene.setAttribute('aria-label','Interactive practice area');
    scene.append(el('div','scene-label','Training simulation'));
    const work=el('div','work-area');
    const sample=el('div','sample-window');sample.setAttribute('aria-hidden','true');
    const lines=el('div','sample-lines');
    for(let i=0;i<4;i++) lines.append(el('i'));
    sample.append(el('div','sample-title','Example workspace'),lines);
    work.append(sample);scene.append(work);
    if(page.scene==='reveal'){
      scene.append(btn('↓  Look Below the Screen',()=>advance('reveal'),'reveal action'));
      scene.append(el('p','scene-caption','Select the highlighted button to reveal the simulated menu.'));
    }else if(page.scene==='menu'){
      const strip=el('div','tool-strip');strip.setAttribute('role','list');strip.setAttribute('aria-label','Off-Screen Menu tools');
      for(const tool of tools){
        const item=el('div','tool'+(tool.id===page.highlight?' highlight':''));
        item.setAttribute('role','listitem');
        const glyph=el('span','glyph',tool.glyph);glyph.setAttribute('aria-hidden','true');
        item.append(glyph,el('span','',tool.label));
        if(tool.id===page.highlight) item.setAttribute('aria-label',tool.label+', highlighted');
        strip.append(item);
      }
      scene.append(strip,el('p','scene-caption',page.highlight?'Highlighted for review. Select Next to continue.':'These are the tools you can open from the menu.'));
    }else{
      scene.append(el('div','practice-spacer'),el('p','scene-caption','Practice with your real TD Control when you are ready.'));
    }
    return scene;
  }
  function renderLesson() {
    const page=active.pages[index];
    saved.checkpoint={chapter:active.id,page:index}; save();
    main.replaceChildren();
    const header=el('div','lesson-heading');
    header.append(el('h1','',active.id+'. '+active.title),el('span','step-label','Page '+(index+1)+' of '+active.pages.length));
    main.append(header);
    const progress=el('div','progress');progress.setAttribute('role','progressbar');
    progress.setAttribute('aria-label','Chapter progress');
    progress.setAttribute('aria-valuemin','0');progress.setAttribute('aria-valuemax',String(active.pages.length));progress.setAttribute('aria-valuenow',String(index+1));
    const fill=el('div');fill.style.width=((index+1)/active.pages.length*100)+'%';progress.append(fill);main.append(progress);
    const layout=el('div','lesson-grid');
    const coach=el('section','coach');
    const heading=el('h2','',page.title);heading.tabIndex=-1;
    coach.append(heading,el('p','',page.body));
    if(page.instruction) coach.append(el('p','instruction',page.instruction));
    const nav=el('nav','navigation');nav.setAttribute('aria-label','Lesson navigation');
    nav.append(btn('Next',()=>advance('next'),'primary'+(page.action?'':' action'),!!page.action),
      btn('Previous',previous,'',index===0),btn('Menu',()=>showMenu()));
    coach.append(nav);
    layout.append(coach,renderScene(page));main.append(layout);
    heading.focus({preventScroll:true});window.scrollTo(0,0);narrate(page);
  }
  function complete(){
    const chapter=active;stopSpeech();
    if(!saved.completed.includes(chapter.id))saved.completed.push(chapter.id);
    saved.checkpoint=null;save();active=null;main.replaceChildren();
    const box=el('section','done');const check=el('span','check','✓');check.setAttribute('aria-hidden','true');
    box.append(check,el('h1','','Chapter complete'),el('p','',chapter.title+' is complete. You can review this chapter anytime.'),
      btn('Return to chapters',()=>showMenu(),'primary'),btn('Replay chapter',()=>start(chapter)));
    main.append(box);focusHeading();
  }
  showMenu(false);
})();
