'use strict';
(() => {
  const chapters = window.TRAINER_CHAPTERS;
  const tools = window.TRAINER_MENU;
  const dashboardTools = window.TRAINER_DASHBOARD;
  const key = 'td-control-trainer-web-v1';
  const choiceKey = 'td-control-trainer-storage-choice-v1';
  const main = document.querySelector('#main');
  const speechButton = document.querySelector('#speech');
  const rememberButton = document.querySelector('#save-progress');
  const status = document.querySelector('#announcement');
  const synth = window.speechSynthesis;
  const defaults = () => ({speak:true, checkpoint:null, completed:[]});
  let saved = defaults(), remember = false;
  function readSaved() {
    const data = defaults();
    try {
      const parsed = JSON.parse(localStorage.getItem(key));
      if (parsed && typeof parsed === 'object') {
        data.speak = parsed.speak !== false;
        data.completed = Array.isArray(parsed.completed) ? parsed.completed.filter(id => chapters.some(c => c.id === id && c.pages)) : [];
        const chapter = chapters.find(c => c.id === parsed.checkpoint?.chapter && c.pages);
        if (chapter && Number.isInteger(parsed.checkpoint.page) && parsed.checkpoint.page >= 0 && parsed.checkpoint.page < chapter.pages.length) data.checkpoint = parsed.checkpoint;
      }
    } catch { /* Missing, invalid or blocked storage. */ }
    return data;
  }
  try {
    remember = localStorage.getItem(choiceKey) !== 'off';
    if (remember) saved = readSaved();
  } catch { /* Storage may be blocked. Training still works. */ }
  const chaptersPerPage=8;
  const checkpointMenuPage=()=>Math.floor(Math.max(0,chapters.findIndex(c=>c.id===saved.checkpoint?.chapter))/chaptersPerPage);
  let menuPage=checkpointMenuPage();
  let active = null, index = 0, speechVersion = 0, lessonSpeechButton = null;
  function updateRemember() {
    if (!rememberButton) return;
    rememberButton.textContent='Save Progress: '+(remember?'On':'Off');
    rememberButton.setAttribute('aria-pressed',String(remember));
    rememberButton.setAttribute('aria-label','Save Progress');
  }
  function save() {
    if (!remember) return;
    try {
      // A privacy reset or withdrawal in another tab must not recreate data.
      if (localStorage.getItem(choiceKey) === 'off') {
        remember=false;updateRemember();return;
      }
      localStorage.setItem(key, JSON.stringify(saved));
    } catch {
      remember=false;updateRemember();
      announce('Could not save progress to this browser. Training continues for this visit.');
    }
  }
  function toggleRemember() {
    let message;
    if (remember) {
      remember=false;
      try {
        localStorage.setItem(choiceKey,'off');
        localStorage.removeItem(key);
        if (localStorage.getItem(choiceKey)!=='off' || localStorage.getItem(key)!==null) throw new Error('Storage not cleared');
        message='Saving is off. Saved data was removed. Progress is kept only for this visit.';
      } catch {
        message='Saving is off for this visit, but stored data could not be confirmed cleared. Use your browser’s site-data settings.';
      }
    } else {
      // Keep current in-memory progress when re-enabling saving.
      try {
        localStorage.setItem(key, JSON.stringify(saved));
        localStorage.setItem(choiceKey, 'on');
        remember=true;
        message='Saving is on. Progress and your speech preference will be remembered on this device.';
      } catch {
        try {localStorage.setItem(choiceKey,'off');localStorage.removeItem(key);} catch {}
        remember=false;
        message='Browser storage could not be enabled. Training still works for this visit.';
      }
    }
    updateRemember();
    announce(message);
  }
  rememberButton.addEventListener('click',toggleRemember);
  updateRemember();
  window.addEventListener('storage', event=>{
    if ((event.key===choiceKey && event.newValue!=='on') || event.key===null) {
      remember=false;updateRemember();
    }
  });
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
  // Use the existing TD Control artwork where a chapter corresponds to a
  // tool; other chapters use descriptive, trainer-only pictograms.
  const chapterToolIcons={2:'dashboard',4:'pause',6:'keyboard',7:'switcher',10:'continuous'};
  const chapterPictograms={
    1:'<rect x="3" y="3" width="18" height="13" rx="2"/><path d="M8 20h8 M12 16v4"/><path stroke="#FFD267" d="m9 10 3 3 3-3"/>',
    3:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2" stroke="#FFD267"/><path d="M12 1v4 M12 19v4 M1 12h4 M19 12h4"/>',
    5:'<path d="M20 15A8.5 8.5 0 0 1 9 4a8.5 8.5 0 1 0 11 11Z"/><path stroke="#FFD267" d="M16 3v4 M14 5h4 M21 7v4 M19 9h4"/>',
    8:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1" stroke="#FFD267"/>',
    9:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3" stroke="#FFD267"/><path d="M12 3v3 M12 18v3 M3 12h3 M18 12h3"/>',
    11:'<rect x="7" y="4" width="10" height="16" rx="5"/><path d="M12 4v6 M7 10h10"/><path stroke="#FFD267" d="M3 5l2 2 M21 5l-2 2 M3 12h2 M21 12h-2"/>'
  };
  function chapterIcon(chapter){
    const image=el('img','chapter-icon');
    image.setAttribute('alt','');
    image.setAttribute('aria-hidden','true');
    const tool=chapterToolIcons[chapter.id];
    const drawing=chapterPictograms[chapter.id]||'<path d="M5 4h7a3 3 0 0 1 3 3v13H8a3 3 0 0 0-3 1z M15 7h4v14h-4"/>';
    image.setAttribute('src',tool?'assets/tdcontrol/'+tool+'.svg?v=1':
      'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#FAFAFA" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+drawing+'</svg>'));
    return image;
  }
  const announce = message => {status.textContent = message;};
  const focusHeading = () => {
    const heading=main.querySelector('h1,h2');
    if (heading) {window.scrollTo(0,0);heading.tabIndex=-1;heading.focus();}
  };
  const voiceMessage='Local speech voice unavailable. Written instructions are always available.';
  const speechError='Speech unavailable. Continue with the written instructions.';
  function stopSpeech(){
    speechVersion++;
    try {synth?.cancel();} catch { /* Written instructions remain available. */ }
  }
  function narrate(page) {
    stopSpeech();
    if (!saved.speak || !page) return;
    if (!synth) {announce(voiceMessage);return;}
    try {
      const voice = synth.getVoices().find(v=>v.localService && /^en[-_]US$/i.test(v.lang)) ||
        synth.getVoices().find(v=>v.localService && /^en/i.test(v.lang));
      if (!voice) {announce(voiceMessage);return;}
      const version=speechVersion;
      const pieces=[page.title.replace(/[.!?]$/, '')+'.',page.body,page.instruction,page.caption].filter(Boolean);
      const utterance=new SpeechSynthesisUtterance(pieces.join(' '));
      utterance.voice=voice;utterance.lang=voice.lang;utterance.rate=.95;
      utterance.onerror=()=>{if(version===speechVersion) announce(speechError);};
      synth.speak(utterance);
    } catch {announce(speechError);}
  }
  function updateSpeech() {
    for(const button of [speechButton,lessonSpeechButton].filter(Boolean)){
      button.textContent='Speak: '+(saved.speak?'On':'Off');
      button.setAttribute('aria-label','Speak');
      button.setAttribute('aria-pressed',String(saved.speak));
      button.setAttribute('aria-describedby','speech-help');
      if(button===lessonSpeechButton)button.setAttribute('aria-keyshortcuts','Escape');
      button.setAttribute('title',saved.speak?(button===lessonSpeechButton?'Turn narration off (Escape)':'Turn lesson narration off'):'Turn narration on');
    }
  }
  function toggleSpeech(){
    if(status.textContent===voiceMessage||status.textContent===speechError)announce('');
    saved.speak=!saved.speak;
    // Stop narration before writing preferences or updating the interface.
    if(!saved.speak)stopSpeech();
    save();updateSpeech();
    if(saved.speak && active) narrate(active.pages[index]);
  }
  window.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||!active||!saved.speak||event.defaultPrevented||event.isComposing||
       event.ctrlKey||event.altKey||event.metaKey||event.shiftKey)return;
    event.preventDefault();
    announce('');toggleSpeech();
    const storageMessage=status.textContent;
    announce('Lesson narration off.'+(storageMessage?' '+storageMessage:''));
  });
  speechButton.addEventListener('click',toggleSpeech);
  updateSpeech();
  window.addEventListener('pagehide',stopSpeech);
  // When the browser restores a trainer page from its back/forward cache,
  // reload to obtain the current saved state, rather than resurrecting data
  // that the user may have cleared on the privacy page.
  window.addEventListener('pageshow',event=>{if(event.persisted)window.location.reload();});
  let lessonLayoutObserver=null, resizeLesson=null;
  window.addEventListener('resize',()=>resizeLesson?.());
  function stopLessonLayout(){lessonLayoutObserver?.disconnect();lessonLayoutObserver=null;resizeLesson=null;}
  function showMenu(moveFocus=true) {
    stopLessonLayout();
    announce('');document.title='TD Control Trainer';
    stopSpeech(); active=null;lessonSpeechButton=null;main.className='menu-view';main.replaceChildren();
    const header=el('div','menu-heading');
    const heading=el('div');heading.append(el('h1','','Choose a chapter'),el('p','','This trainer uses simulated controls. Your real TD Control settings are not changed.'));
    header.append(heading);
    main.append(header);
    const grid=el('div','chapter-grid');
    grid.setAttribute('id','chapter-grid');
    const pagination=el('nav','chapter-pagination');
    pagination.setAttribute('aria-label','Chapter pages');
    const pageLabel=el('span','chapter-page-label');
    pageLabel.setAttribute('role','status');
    const previousPage=btn('Previous',()=>changeMenuPage(-1));
    const nextPage=btn('Next',()=>changeMenuPage(1));
    for(const control of [previousPage,nextPage]) control.setAttribute('aria-controls','chapter-grid');
    pagination.append(previousPage,pageLabel,nextPage);
    const totalPages=Math.max(1,Math.ceil(chapters.length/chaptersPerPage));
    function renderMenuPage(){
      menuPage=Math.max(0,Math.min(menuPage,totalPages-1));
      grid.replaceChildren();
      for(const chapter of chapters.slice(menuPage*chaptersPerPage,(menuPage+1)*chaptersPerPage)){
        const available=!!chapter.pages;
        const complete=available&&saved.completed.includes(chapter.id);
        const inProgress=available&&!complete&&saved.checkpoint?.chapter===chapter.id;
        // Selecting the unfinished chapter resumes it; completed chapters
        // remain replayable from their first page without a separate Continue.
        const card=btn('',available?()=>start(chapter,inProgress?saved.checkpoint.page:0):null,'chapter',!available);
        if(complete)card.setAttribute('data-complete','true');
        const titleRow=el('span','chapter-title-row');
        titleRow.append(chapterIcon(chapter),el('span','chapter-title',chapter.id+'. '+chapter.title));
        card.append(titleRow,el('span','chapter-description',chapter.summary),
          el('span','chapter-status',available?(complete?'Complete':inProgress?'In progress':'Start lesson'):'Coming soon'));
        grid.append(card);
      }
      pageLabel.textContent='Page '+(menuPage+1)+' of '+totalPages;
      previousPage.disabled=menuPage===0;
      nextPage.disabled=menuPage>=totalPages-1;
    }
    function changeMenuPage(delta){
      if(menuPage+delta<0||menuPage+delta>=totalPages)return;
      menuPage+=delta;
      renderMenuPage();
      // Keep navigation in place and keyboard focus available at either end.
      if(delta>0&&nextPage.disabled)previousPage.focus({preventScroll:true});
      else if(delta<0&&previousPage.disabled)nextPage.focus({preventScroll:true});
    }
    main.append(grid,pagination);
    renderMenuPage();
    if(moveFocus) focusHeading();
  }
  function start(chapter,page=0){menuPage=Math.floor(Math.max(0,chapters.indexOf(chapter))/chaptersPerPage);active=chapter;index=page;renderLesson();}
  function advance(source) {
    if(!active) return;
    const page=active.pages[index];
    if(page.action && source!==page.action) return;
    if(index+1<active.pages.length){index++;renderLesson();}
    else complete();
  }
  function previous(){if(active && index>0){index--;renderLesson();}}
  function appendReflowTools(scene, items, page){
    const list=el('ul','reflow-tools');
    // The diagram already exposes the tool names and highlight to assistive
    // technology. This is a larger visual equivalent, not a second AT list.
    list.setAttribute('aria-hidden','true');
    for(const tool of items){
      const item=el('li',page.highlight===tool.id?'highlighted':'');
      const img=el('img');img.setAttribute('src','assets/tdcontrol/'+tool.id+'.svg?v=1');img.setAttribute('alt','');
      item.append(img,el('span','',tool.label+(page.highlight===tool.id?' (highlighted)':'')));
      list.append(item);
    }
    scene.append(list);
  }
  function simulationCue(text){
    const cue=el('span','simulation-cue',text);
    // The current lesson's heading/instructions and diagram already describe
    // the highlighted control. This extra text is for visual disambiguation.
    cue.setAttribute('aria-hidden','true');
    return cue;
  }
  function renderScene(page) {
    const scene=el('section','scene');scene.setAttribute('aria-label','Interactive desktop practice area');
    const desktop=el('div','desktop');
    if(page.scene==='dashboard'){
      desktop.append(renderDashboard(page));
      const reviewed=dashboardTools.find(tool=>tool.id===page.highlight);
      if(reviewed)desktop.append(simulationCue('Review: '+reviewed.label));
      scene.append(desktop);
      appendReflowTools(scene,dashboardTools,page);
      return scene;
    }
    const wallpaper=el('div','desktop-wallpaper');wallpaper.setAttribute('aria-hidden','true');
    for(let i=0;i<3;i++) wallpaper.append(el('i'));
    desktop.append(wallpaper);
    const shortcuts=el('div','desktop-shortcuts');shortcuts.setAttribute('aria-hidden','true');
    for(const [kind,label] of [['bin','Recycle Bin'],['computer','This PC'],['folder','Documents'],['browser','Web Browser']]){
      const item=el('div','desktop-shortcut');
      item.append(el('i','desktop-icon icon-'+kind),el('span','',label));
      shortcuts.append(item);
    }
    desktop.append(shortcuts);
    const reviewed=page.scene==='menu'&&!page.action&&tools.find(tool=>tool.id===page.highlight);
    if(page.action==='reveal')desktop.append(simulationCue('Select: Look Below the Screen'));
    else if(reviewed)desktop.append(simulationCue('Review: '+reviewed.label));
    else if(!page.action)desktop.append(el('div','scene-label','Practice desktop'));
    const taskbar=el('div','taskbar');taskbar.setAttribute('aria-hidden','true');
    const taskItems=el('div','task-items');
    for(const [kind,label] of [['launch','▦'],['search','⌕  Search'],['folder',''],['browser',''],['mail','✉']]){
      taskItems.append(el('span','task-item task-'+kind,label));
    }
    taskbar.append(taskItems,el('span','tray','◈  ▰  2:30 PM'));
    desktop.append(taskbar);
    if(page.scene==='reveal'){
      desktop.append(btn('↓  Look Below the Screen',()=>advance('reveal'),'reveal action'));
    }else if(page.scene==='menu'){
      const strip=el('div','tool-strip');strip.setAttribute('role',page.action?'group':'list');strip.setAttribute('aria-label','Off-Screen Menu tools');
      for(const tool of tools){
        const actionable=page.action===tool.id;
        const item=actionable?btn('',()=>advance(tool.id),'tool tool-action action'):
          el('div','tool'+(tool.id===page.highlight?' highlight':''));
        if(!actionable)item.setAttribute('role',page.action?'img':'listitem');
        const glyph=el('img','glyph');
        glyph.setAttribute('src','assets/tdcontrol/'+tool.id+'.svg?v=1');
        glyph.setAttribute('alt','');
        glyph.setAttribute('aria-hidden','true');
        item.append(glyph,el('span','sr-only',tool.label));
        item.setAttribute('aria-label',tool.label+(!actionable&&tool.id===page.highlight?', highlighted':''));
        item.setAttribute('title',tool.label);
        strip.append(item);
      }
      if(page.action==='dashboard'){
        const label=el('span','menu-action-label','Select: Dashboard');
        label.setAttribute('aria-hidden','true');
        strip.append(label);
      }
      desktop.append(strip);
    }
    scene.append(desktop);
    if(page.action==='reveal')scene.append(btn('Reveal Off-Screen Menu',()=>advance('reveal'),'reflow-action action'));
    if(page.action==='dashboard')scene.append(btn('Select Dashboard',()=>advance('dashboard'),'reflow-action action'));
    if(page.scene==='menu'&&!page.action)appendReflowTools(scene,tools,page);
    return scene;
  }
  function renderDashboard(page){
    const panel=el('div','dashboard-review');
    const layout=el('div','dashboard-tools');
    layout.setAttribute('role','list');
    layout.setAttribute('aria-label','Dashboard tools');
    for(const tool of dashboardTools){
      const highlighted=page.highlight===tool.id;
      const item=el('div','dashboard-tool'+(highlighted?' highlight':''));
      item.setAttribute('role','listitem');
      item.setAttribute('data-tool',tool.id);
      item.setAttribute('aria-label',tool.label+(highlighted?', highlighted':''));
      const icon=el('span','dashboard-icon');
      const glyph=el('img','glyph');
      glyph.setAttribute('src','assets/tdcontrol/'+tool.id+'.svg?v=1');
      glyph.setAttribute('alt','');
      glyph.setAttribute('aria-hidden','true');
      icon.append(glyph);
      item.append(icon,el('span','dashboard-label',tool.label));
      layout.append(item);
    }
    panel.append(layout);
    return panel;
  }
  function watchLessonLayout(coach,copy,controls,scene){
    if(!window.matchMedia || !coach.getBoundingClientRect)return;
    const narrow=window.matchMedia('(max-width:47.5em), (max-height:28em)');
    const overflows=node=>node.scrollHeight>node.clientHeight+2 || node.scrollWidth>node.clientWidth+2;
    function check(){
      if(main.className.includes('scroll-layout'))return;
      const controlBounds=controls.getBoundingClientRect();
      const coachBounds=coach.getBoundingClientRect();
      const sceneBounds=scene.getBoundingClientRect();
      const desktopWidth=scene.children[0]?.getBoundingClientRect()?.width;
      // If a short viewport leaves too little real space between simulated
      // controls, use the scrolling layout with its large alternative action.
      const crampedAction=active?.pages.some(lesson=>lesson.action) && desktopWidth>0 && desktopWidth<400;
      if(narrow.matches || crampedAction || overflows(coach) || overflows(copy) || overflows(controls) ||
         coachBounds.bottom>controlBounds.top+2 || sceneBounds.bottom>controlBounds.top+2 ||
         controlBounds.bottom>window.innerHeight+2){
        main.className='lesson-view scroll-layout';
      }
    }
    resizeLesson=()=>{
      main.className='lesson-view';
      check();
    };
    resizeLesson();
    // Font and user stylesheet changes can expand content without a viewport
    // resize. Observe the natural text panels as well as their containers.
    if(window.ResizeObserver){
      lessonLayoutObserver=new window.ResizeObserver(check);
      for(const node of [coach,copy,controls,...copy.children])lessonLayoutObserver.observe(node);
    }
  }
  function renderLesson() {
    stopLessonLayout();
    announce('');
    const page=active.pages[index];
    document.title=page.title+' | Chapter '+active.id+': '+active.title+' | TD Control Trainer';
    saved.checkpoint={chapter:active.id,page:index}; save();
    main.className='lesson-view';main.replaceChildren();
    const layout=el('div','lesson-grid');
    const controls=el('aside','lesson-controls');
    const nav=el('nav','navigation');nav.setAttribute('aria-label','Lesson navigation');
    lessonSpeechButton=btn('',toggleSpeech,'lesson-speech');
    const nextButton=btn('Next',()=>advance('next'),'primary'+(page.action?'':' action'),!!page.action);
    if(page.action)nextButton.setAttribute('aria-describedby','lesson-action-instruction');
    nav.append(btn('Previous',previous,'',index===0),
      nextButton,
      btn('Restart Lesson',()=>start(active,0)),
      btn('Menu',()=>showMenu()),
      lessonSpeechButton);
    controls.append(nav);updateSpeech();
    const content=el('div','lesson-content');
    const coach=el('section','coach');coach.setAttribute('aria-labelledby','lesson-title');
    const progress=el('div','progress');progress.setAttribute('role','progressbar');
    progress.setAttribute('aria-label','Chapter progress');
    progress.setAttribute('aria-valuemin','0');progress.setAttribute('aria-valuemax',String(active.pages.length));progress.setAttribute('aria-valuenow',String(index+1));
    progress.setAttribute('aria-valuetext','Page '+(index+1)+' of '+active.pages.length);
    const fill=el('div');fill.style.width=((index+1)/active.pages.length*100)+'%';progress.append(fill);
    // All instruction panels share a grid cell: the longest page sets the
    // chapter's height at the current width and text size. Hidden panels are
    // excluded from accessibility and narration, and reserve only layout space.
    const copy=el('div','coach-copy');
    let heading;
    for(const [i,lesson] of active.pages.entries()){
      const current=i===index;
      const panel=el('div','coach-copy-page'+(current?'':' coach-measure'));
      if(!current) panel.setAttribute('aria-hidden','true');
      const title=el(current?'h1':'div','lesson-title',lesson.warning?'':lesson.title);
      if(lesson.warning){
        title.setAttribute('data-warning','true');
        const icon=el('span','warning-icon','!');
        icon.setAttribute('aria-hidden','true');
        title.append(icon,el('span','',lesson.title));
        if(current)title.setAttribute('aria-label',lesson.title);
      }
      if(current){
        heading=title;heading.tabIndex=-1;
        title.setAttribute('id','lesson-title');
        title.setAttribute('aria-describedby','lesson-position'+(page.action&&page.instruction?' lesson-action-instruction':''));
      }
      panel.append(title,el('p','',lesson.body));
      if(lesson.instruction){
        const instruction=el('p','instruction',lesson.instruction);
        if(current&&page.action)instruction.setAttribute('id','lesson-action-instruction');
        panel.append(instruction);
      }
      copy.append(panel);
    }
    const position=el('span','sr-only','Chapter '+active.id+': '+active.title+'. Page '+(index+1)+' of '+active.pages.length+'.');
    position.setAttribute('id','lesson-position');
    coach.append(el('p','chapter-heading','Chapter '+active.id+': '+active.title),position,copy,progress);
    const scene=renderScene(page);
    content.append(coach,scene);
    layout.append(content,controls);main.append(layout);
    watchLessonLayout(coach,copy,controls,scene);
    window.scrollTo(0,0);heading.focus();narrate(page);
  }
  function complete(){
    const chapter=active;
    if(!saved.completed.includes(chapter.id))saved.completed.push(chapter.id);
    saved.checkpoint=null;
    showMenu();save();
    const storageMessage=status.textContent;
    announce(chapter.title+' is complete. You can review this chapter anytime.'+(storageMessage?' '+storageMessage:''));
  }
  const device=window.navigator;
  const mobileOS=/Android|iPhone|iPad|iPod|Windows Phone/i.test(device?.userAgent||'') ||
    (device?.platform==='MacIntel' && device.maxTouchPoints>1);
  if(mobileOS){
    document.title='Supported devices | TD Control Trainer';
    speechButton.hidden=true;
    rememberButton.hidden=true;
    main.className='menu-view';
    const notice=el('section','done');
    notice.append(el('h1','','Use a Windows computer or tablet'),
      el('p','','TD Control training is designed for a Windows computer or Windows tablet with eye-gaze access. This trainer is not available on mobile devices.'));
    main.replaceChildren(notice);
  }else {
    speechButton.disabled=false;rememberButton.disabled=false;
    showMenu(false);
  }
})();


