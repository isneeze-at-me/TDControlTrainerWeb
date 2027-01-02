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
        if (chapter && Number.isInteger(parsed.checkpoint.page) && parsed.checkpoint.page >= 0 && parsed.checkpoint.page < chapter.pages.length) {
          const old=parsed.checkpoint;
          const keyboardPageMap=[0,1,2,3,4,5,5,6,7,8,8,9,10,11,12,13,14,15,16,18,20,21,22,23,24,25];
          data.checkpoint=chapter.id===6?{chapter:6,page:old.revision===2?old.page:keyboardPageMap[old.page],revision:2}:{chapter:chapter.id,page:old.page};
        }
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
  const chapterToolIcons={2:'dashboard',3:'calibrate',4:'pause',5:'sleep',6:'keyboard',7:'switcher',10:'continuous'};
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
  let cachedVoice=null, pendingNarration=null, voiceEvents=false, canCacheVoice=false;
  const isLocalEnglish=voice=>voice?.localService===true&&/^en(?:[-_]|$)/i.test(voice.lang||'');
  function selectLocalVoice(){
    // Only reuse a voice when this browser can notify us of list changes.
    // Otherwise recheck once per user-requested narration.
    if(canCacheVoice&&isLocalEnglish(cachedVoice))return cachedVoice;
    const voices=Array.from(synth.getVoices()||[]);
    cachedVoice=voices.find(v=>isLocalEnglish(v)&&/^en[-_]US$/i.test(v.lang))||
      voices.find(isLocalEnglish)||null;
    return cachedVoice;
  }
  let overviewNarration=null;
  function clearOverviewNarration(){
    const session=overviewNarration;
    overviewNarration=null;
    session?.rows.forEach(({row})=>{
      row.removeAttribute('data-speaking');row.removeAttribute('aria-current');
    });
  }
  function stopSpeech(){
    speechVersion++;
    clearOverviewNarration();
    pendingNarration=null;
    try {synth?.cancel();} catch { /* Written instructions remain available. */ }
  }
  function speakCurrent(page,version,omitTitle=false){
    // A delayed voice list must never read an old page or speak after Menu,
    // Escape, Speak Off or pagehide.
    if(version!==speechVersion||!saved.speak||active?.pages[index]!==page)return;
    if(!synth||typeof synth.getVoices!=='function'){
      announce(voiceMessage);return;
    }
    try {
      const voice=selectLocalVoice();
      if(!isLocalEnglish(voice)){
        pendingNarration=voiceEvents?{page,version,omitTitle}:null;
        announce(voiceMessage);return;
      }
      pendingNarration=null;
      if(status.textContent===voiceMessage||status.textContent===speechError)announce('');
      const pieces=[omitTitle?'':page.title.replace(/[.!?]$/, '')+'.',page.body,page.instruction,page.caption].filter(Boolean);
      const utterance=new SpeechSynthesisUtterance(pieces.join(' '));
      // Never submit an utterance without an explicitly selected local voice.
      utterance.voice=voice;utterance.lang=voice.lang;utterance.rate=.95;
      const scene=lessonView?.scene;
      if(page.modeNarration&&scene?.modeOverviewRows?.length){
        const session={rows:scene.modeOverviewRows,utterance};
        overviewNarration=session;
        const current=u=>overviewNarration===session&&session.utterance===u&&
          version===speechVersion&&saved.speak&&active?.pages[index]===page&&lessonView?.scene===scene;
        const fail=u=>{
          if(!current(u))return;
          clearOverviewNarration();cachedVoice=null;announce(speechError);
        };
        function speakMode(i){
          if(i===session.rows.length){clearOverviewNarration();return;}
          const {row,text}=session.rows[i];
          const u=new SpeechSynthesisUtterance(text);
          u.voice=voice;u.lang=voice.lang;u.rate=.95;
          session.utterance=u;
          u.onstart=()=>{
            if(!current(u))return;
            row.setAttribute('data-speaking','true');row.setAttribute('aria-current','true');
          };
          u.onend=()=>{
            if(!current(u))return;
            row.removeAttribute('data-speaking');row.removeAttribute('aria-current');
            try{speakMode(i+1);}catch{clearOverviewNarration();cachedVoice=null;announce(speechError);}
          };
          u.onerror=()=>fail(u);
          synth.speak(u);
        }
        utterance.onend=()=>{
          if(current(utterance)){
            try{speakMode(0);}catch{clearOverviewNarration();cachedVoice=null;announce(speechError);}
          }
        };
        utterance.onerror=()=>fail(utterance);
      }else{
        utterance.onerror=()=>{
          if(version===speechVersion){cachedVoice=null;announce(speechError);}
        };
      }
      synth.speak(utterance);
    }catch{
      clearOverviewNarration();cachedVoice=null;pendingNarration=null;announce(speechError);
    }
  }
  function narrate(page,omitTitle=false){
    stopSpeech();
    if(saved.speak&&page)speakCurrent(page,speechVersion,omitTitle);
  }
  function voicesChanged(){
    cachedVoice=null;canCacheVoice=true;
    // No polling or automatic repeat of an already spoken instruction.
    const pending=pendingNarration;
    if(pending)speakCurrent(pending.page,pending.version,pending.omitTitle);
  }
  // Some engines populate their list asynchronously; subscribe once. Where
  // list-change events are unsupported, each new lesson retries discovery.
  try{
    if(typeof synth?.addEventListener==='function'){
      synth.addEventListener('voiceschanged',voicesChanged);
      voiceEvents=true;
      // An EventTarget alone does not establish list-change support. Cache
      // only when the event property is exposed or an event actually arrives.
      canCacheVoice='onvoiceschanged' in synth;
    }else if(synth&&'onvoiceschanged' in synth&&synth.onvoiceschanged==null){
      synth.onvoiceschanged=voicesChanged;
      voiceEvents=true;canCacheVoice=true;
    }
  }catch{ /* Event subscription is optional. */ }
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
    if(!saved.speak){stopSpeech();lessonView?.scene.demo?.mute?.();}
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
  window.addEventListener('pagehide',()=>{stopSpeech();lessonView?.scene.demo?.suspend();});
  // When the browser restores a trainer page from its back/forward cache,
  // reload to obtain the current saved state, rather than resurrecting data
  // that the user may have cleared on the privacy page.
  window.addEventListener('pageshow',event=>{if(event.persisted)window.location.reload();});
  let lessonLayoutObserver=null, resizeLesson=null, lessonView=null;
  window.addEventListener('resize',()=>resizeLesson?.());
  document.addEventListener?.('visibilitychange',()=>{
    const demo=lessonView?.scene.demo;
    if(document.hidden)demo?.suspend();else demo?.resume();
  });
  function stopLessonLayout(){lessonView?.scene.demo?.dispose();lessonLayoutObserver?.disconnect();lessonLayoutObserver=null;resizeLesson=null;}
  function showMenu(moveFocus=true) {
    stopLessonLayout();lessonView=null;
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
  function start(chapter,page=0){menuPage=Math.floor(Math.max(0,chapters.indexOf(chapter))/chaptersPerPage);active=chapter;index=page;renderLesson(true);}
  function advance(source) {
    if(!active) return;
    const page=active.pages[index];
    if(source!==(page.action||'next') && !(source==='next'&&page.action==='keyboard-exercise'&&lessonView?.scene.keyboardDone)) return;
    if(index+1<active.pages.length){index++;renderLesson();}
    else complete();
  }
  function previous(){if(active && index>0){index--;renderLesson();}}
  function appendReflowTools(scene, items, page){
    const list=el('ul','reflow-tools');
    // The diagram already exposes the tool names and highlight to assistive
    // technology. This is a larger visual equivalent, not a second AT list.
    list.setAttribute('aria-hidden','true');
    const refs=[];
    for(const tool of items){
      const item=el('li',page.highlight===tool.id?'highlighted':'');
      const img=el('img');img.setAttribute('src','assets/tdcontrol/'+tool.id+'.svg?v=1');img.setAttribute('alt','');
      const label=el('span','',tool.label+(page.highlight===tool.id?' (highlighted)':''));
      item.append(img,label);
      refs.push({tool,item,label});list.append(item);
    }
    scene.append(list);return refs;
  }
  function simulationCue(text){
    const cue=el('span','simulation-cue',text);
    // The current lesson's heading/instructions and diagram already describe
    // the highlighted control. This extra text is for visual disambiguation.
    cue.setAttribute('aria-hidden','true');
    return cue;
  }
  function renderScene(page,persistentScene=null) {
    const scene=persistentScene||el('section','scene');scene.setAttribute('aria-label','Interactive desktop practice area');
    const desktop=persistentScene?scene.children[0]:el('div','desktop');
    const hasCatVideo=!!active?.catVideo;
    // Keep the mounted video and its playback state; replace only the
    // simulated desktop decorations and current lesson controls.
    if(persistentScene){
      for(const node of Array.from(desktop.children))if(node!==scene.catVideoWindow)desktop.removeChild(node);
      for(const node of Array.from(scene.children))if(node!==desktop&&node!==scene.catVideoReflow)scene.removeChild(node);
    }
    const token=Symbol();
    scene.renderToken=token;
    const perform=id=>{if(lessonView?.scene===scene&&scene.renderToken===token)advance(id);};
    scene.reviewItems=[];scene.reflowItems=[];scene.reviewCue=null;
    if(page.scene==='track-status'||page.scene==='calibration-test'||page.scene==='calibration-targets'){
      scene.append(desktop);
      renderCalibration(page,scene,desktop,perform);
      return scene;
    }
    if(['sleep-confirmation','device-sleeping','wake-device'].includes(page.scene)){
      scene.append(desktop);renderSleepScene(page,scene,desktop,perform);return scene;
    }
    if(page.scene==='mode-overview'||page.scene==='mode-overlays'){scene.append(desktop);renderModeOverview(page,desktop,scene);return scene;}
    if(page.scene==='switcher-panel'){scene.append(desktop);renderSwitcherPanel(page,scene,desktop,perform);return scene;}
    if(page.scene==='dashboard'){
      desktop.append(renderDashboard(page,scene.reviewItems,perform));
      const reviewed=dashboardTools.find(tool=>tool.id===page.highlight);
      if(reviewed){scene.reviewCue=simulationCue((page.action?'Select: ':'Review: ')+reviewed.label);desktop.append(scene.reviewCue);}
      scene.append(desktop);
      if(page.action==='calibrate')scene.append(btn('Select Quick Calibration',()=>perform('calibrate'),'reflow-action action'));
      else if(page.action==='sleep')scene.append(btn('Select Sleep',()=>perform('sleep'),'reflow-action action'));
      else scene.reflowItems=appendReflowTools(scene,dashboardTools,page);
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
    if(Number.isInteger(page.switcherStep))renderSwitcherWindows(page.switcherStep,desktop);
    const reviewed=page.scene==='menu'&&!page.action&&tools.find(tool=>tool.id===page.highlight);
    if(page.action==='reveal')desktop.append(simulationCue('Select: Look Below the Screen'));
    else if(reviewed){scene.reviewCue=simulationCue('Review: '+reviewed.label);desktop.append(scene.reviewCue);}
    else if(!page.modesExample&&page.scene!=='mode-demo'&&page.scene!=='interaction-details'&&page.scene!=='continuous-detail'&&!Number.isInteger(page.switcherStep)&&page.scene!=='keyboard'&&!page.action&&(!hasCatVideo||page.paused)){scene.reviewCue=el('div','scene-label',page.paused?'Gaze paused (simulated)':'Practice desktop');desktop.append(scene.reviewCue);}
    const taskbar=el('div','taskbar');taskbar.setAttribute('aria-hidden','true');
    const taskItems=el('div','task-items');
    for(const [kind,label] of [['launch','▦'],['search','⌕  Search'],['folder',''],['browser',''],['mail','✉']]){
      taskItems.append(el('span','task-item task-'+kind,label));
    }
    taskbar.append(taskItems,el('span','tray','◈  ▰  2:30 PM'));
    desktop.append(taskbar);
    if(page.scene==='mode-demo'){scene.append(desktop);renderModeDemo(page,scene,desktop);return scene;}
    if(page.scene==='continuous-detail'){scene.append(desktop);renderContinuousLesson(page,scene,desktop,perform);return scene;}
    if(page.scene==='interaction-details'){scene.append(desktop);renderInteractionDetails(page,scene,desktop,perform);return scene;}
    if(page.modesExample)desktop.append(switcherPlace(el('div','mode-menu-example','Example: only Continuous Mode enabled'),200,100,880,54));
    if(page.scene==='keyboard'){scene.append(desktop);renderKeyboard(page,scene,desktop,perform);return scene;}
    if(hasCatVideo&&!scene.catVideoWindow)renderCatVideo(scene,desktop);
    if(page.paused){
      const line=el('div','paused-gaze-line');line.setAttribute('role','img');
      line.setAttribute('aria-label','Orange bottom line: gaze is paused in the simulation');
      desktop.append(line);
      if(page.flashPause){
        const icon=el('img','pause-flash');
        icon.setAttribute('src','assets/tdcontrol/pause-accent.svg?v=1');
        icon.setAttribute('alt','');icon.setAttribute('aria-hidden','true');
        desktop.append(icon);
      }
    }
    if(page.scene==='reveal'){
      desktop.append(btn('↓  Look Below the Screen',()=>perform('reveal'),'reveal action'));
    }else if(page.scene==='menu'){
      const strip=el('div','tool-strip');strip.setAttribute('role',page.action?'group':'list');strip.setAttribute('aria-label','Off-Screen Menu tools');
      for(const tool of tools){
        const actionable=page.action===tool.id;
        const item=actionable?btn('',()=>perform(tool.id),'tool tool-action action'):
          el('div','tool'+(tool.id===page.highlight?' highlight':''));
        if(!actionable)item.setAttribute('role',page.action?'img':'listitem');
        const glyph=el('img','glyph');
        glyph.setAttribute('src','assets/tdcontrol/'+tool.id+'.svg?v=1');
        glyph.setAttribute('alt','');
        glyph.setAttribute('aria-hidden','true');
        item.append(glyph,el('span','sr-only',tool.label));
        item.setAttribute('aria-label',tool.label+(!actionable&&tool.id===page.highlight?', highlighted':''));
        item.setAttribute('title',tool.label);
        if(!page.action)scene.reviewItems.push({tool,item});
        strip.append(item);
      }
      if(['dashboard','pause','keyboard','switcher','continuous'].includes(page.action)){
        const label=el('span','menu-action-label','Select: '+(tools.find(tool=>tool.id===page.action).label));
        label.setAttribute('aria-hidden','true');
        strip.append(label);
      }
      desktop.append(strip);
    }else if(page.scene==='resume'){
      const strip=el('div','tool-strip resume-strip');
      strip.setAttribute('role','group');strip.setAttribute('aria-label','Resume gaze control');
      const control=btn('',()=>perform('resume'),'tool tool-action action resume-tool');
      control.setAttribute('aria-label','Resume Gaze');control.setAttribute('title','Resume Gaze');
      const glyph=el('img','glyph');glyph.setAttribute('src','assets/tdcontrol/resume.svg?v=1');
      glyph.setAttribute('alt','');glyph.setAttribute('aria-hidden','true');
      control.append(glyph,el('span','sr-only','Resume Gaze'));
      const label=el('span','menu-action-label','Select: Resume Gaze');label.setAttribute('aria-hidden','true');
      strip.append(control,label);desktop.append(strip);
    }
    if(!persistentScene){
      scene.append(desktop);
      if(hasCatVideo)scene.append(scene.catVideoReflow);
    }
    if(page.action==='reveal')scene.append(btn('Reveal Off-Screen Menu',()=>perform('reveal'),'reflow-action action'));
    if(page.action==='continuous')scene.append(btn('Select Continuous Mode',()=>perform('continuous'),'reflow-action action'));
    if(page.action==='dashboard')scene.append(btn('Select Dashboard',()=>perform('dashboard'),'reflow-action action'));
    if(page.action==='switcher')scene.append(btn('Select Switcher',()=>perform('switcher'),'reflow-action action'));
    if(page.action==='keyboard')scene.append(btn('Select Keyboard',()=>perform('keyboard'),'reflow-action action'));
    if(page.action==='pause')scene.append(btn('Select Pause Gaze',()=>perform('pause'),'reflow-action action'));
    if(page.action==='resume')scene.append(btn('Select Resume Gaze',()=>perform('resume'),'reflow-action action'));
    if(page.scene==='menu'&&!page.action)scene.reflowItems=appendReflowTools(scene,tools,page);
    return scene;
  }
  // Chapter 7 ports MainWindow.SwitcherLesson.cs from the Windows trainer.
  // All examples are deterministic, local diagrams. No processes, app lists,
  // installed applications, folders or actual favorites are accessed.
  function switcherPlace(node,x,y,w,h){
    for(const [prop,value] of [['left',x],['top',y],['width',w],['height',h]])node.style[prop]=(value/12.8)+'cqw';
    return node;
  }
  function switcherWindowRenderer(desktop){
    function windowFrame(title,x,y,w,h,front){
      const win=switcherPlace(el('section','switcher-window'+(front?' switcher-front':'')),x,y,w,h);
      win.setAttribute('role','img');win.setAttribute('aria-label',title+', simulated '+(front?'foreground':'background')+' window');
      win.setAttribute('data-app',title);win.setAttribute('data-front',String(front));
      const body=el('div','switcher-window-visual');body.setAttribute('aria-hidden','true');
      const caption=el('div','switcher-caption');
      caption.append(el('span','',title),el('span','switcher-caption-controls','—     □     ×'));
      body.append(caption);win.append(body);desktop.append(win);body.windowFrame=win;return body;
    }
    function label(parent,text,x,y,w,h,size,cls=''){
      const n=switcherPlace(el('div','switcher-window-label '+cls,text),x,y,w,h);
      n.style.fontSize=(size/12.8)+'cqw';parent.append(n);return n;
    }
    function block(parent,x,y,w,h,cls){const n=switcherPlace(el('div',cls),x,y,w,h);parent.append(n);return n;}
    function talk(x,y,front,initialText='Hello!'){
      const win=windowFrame('TD Talk',x,y,760,402,front);
      block(win,1,39,758,362,'switcher-talk-surface');block(win,22,60,716,112,'switcher-talk-message');
      const message=label(win,initialText,39,71,682,60,35,'switcher-talk-text');
      const keys=new Map();
      label(win,'Simulated TD Talk',25,180,710,29,16,'switcher-talk-subtitle');
      ['QWERTYUIOP','ASDFGHJKL','ZXCVBNM'].forEach((row,i)=>{
        const left=(760-(row.length*63-6))/2;
        Array.from(row).forEach((letter,j)=>{
          const x=left+j*63,y=218+i*46;
          const key=label(win,letter,x,y,57,40,20,'switcher-talk-key');
          keys.set(letter,{key,x:x+57/2,y:y+40/2});
        });
      });
      label(win,'Space',220,356,320,35,16,'switcher-talk-key');return {frame:win.windowFrame,body:win,message,keys};
    }
    function explorer(x,y,front){
      const win=windowFrame('File Explorer',x,y,680,382,front);
      label(win,'Documents',20,40,154,33,16);
      label(win,'×   +',175,40,76,33,16);
      block(win,1,73,678,42,'switcher-explorer-toolbar');
      label(win,'←    →    ↑    ↻',9,75,150,37,17);
      label(win,'This PC  ›  Documents',161,78,298,31,14,'switcher-explorer-field');
      label(win,'Search Documents',468,78,200,31,13,'switcher-explorer-field');
      label(win,'+ New     Cut     Copy     Paste     Sort     View     …',15,116,650,35,14);
      block(win,1,151,678,1,'switcher-explorer-divider');block(win,1,152,172,205,'switcher-explorer-sidebar');
      for(const [i,name] of ['Home','Desktop','Downloads','Documents','Pictures','This PC'].entries())
        label(win,name,7,157+i*31,160,29,14,'switcher-location'+(i===3?' switcher-location-selected':''));
      block(win,173,152,1,205,'switcher-explorer-divider');
      for(const [i,name] of ['Personal','Projects','Practice','Shared'].entries()){
        const fx=200+i*115;
        block(win,fx+24,183,56,56,'switcher-folder-art');
        label(win,name,fx,245,104,30,14,'switcher-folder-label');
      }
      block(win,1,357,678,24,'switcher-explorer-toolbar');label(win,'4 items',12,357,120,24,12);return win.windowFrame;
    }
    return {windowFrame,label,block,talk,explorer};
  }
  function renderSwitcherWindows(step,desktop){
    const {talk,explorer}=switcherWindowRenderer(desktop);
    if(step<9)explorer(470,185,step<4);
    if(step>=4)talk(155,70,step<9);
    if(step>=9)explorer(420,160,true);
  }
  function renderSwitcherPanel(page,scene,desktop,perform){
    const step=page.switcherStep;
    scene.switcherPractice=true;
    const panel=el('section','switcher-panel');panel.setAttribute('aria-label','Simulated Switcher');
    const picker=step===13||step===14,open=step===8,editing=[12,15,17,18,19].includes(step),added=step>=15&&step<=18;
    panel.setAttribute('data-picker',String(picker));panel.setAttribute('data-editing',String(editing));
    const content=el('div','switcher-panel-content');panel.append(content);desktop.append(panel);
    let actionLabel='';
    function control(parent,label,id,x,y,w,h,cls,icon=null,required=false,text=''){
      const canAct=required&&page.action===id;
      const node=canAct?btn('',()=>perform(id),cls+' switcher-action action'):el('div',cls);
      switcherPlace(node,x,y,w,h);
      if(canAct)actionLabel=label;
      node.setAttribute('aria-label',label);
      if(!canAct)node.setAttribute('role','img');
      if(icon){
        const img=el('img');img.setAttribute('src','assets/tdcontrol/'+icon+'.svg?v=1');img.setAttribute('alt','');node.append(img);
      }else if(text)node.append(el('span','',text));
      parent.append(node);return node;
    }
    if(!picker&&!open)control(content,editing?'Done':'Edit',editing?'switcher-done':'switcher-edit',39,25,66,66,'switcher-circle',editing?'switcher-done':'switcher-edit',[11,15,16,19].includes(step));
    if(!picker){
      const favorites=control(content,'Favorites','',418,27,210,61,'switcher-tab',null,false,'Favorites');
      const openTab=control(content,'Open','switcher-open-tab',698,27,210,61,'switcher-tab',null,step===7,'Open');
      (open?openTab:favorites).setAttribute('data-selected','true');
    }
    control(content,'Close','switcher-close',1175,25,66,66,'switcher-circle','close',step===20);
    let apps=open?['TD Talk','Microsoft Edge','File Explorer']:['TD Control','TD Talk','TD Phone','TD Browse','Communicator 5','TD Snap','Snap Scene'];
    if(picker)apps.push('Microsoft Edge','File Explorer');
    if(added&&!open)apps.push('File Explorer');
    const grid=el('div','switcher-grid');grid.setAttribute('role','group');grid.setAttribute('aria-label',picker?'Available applications':open?'Open applications':'Favorite applications');content.append(grid);
    const tilePosition=i=>[198+(i%5)*218,182+Math.floor(i/5)*186];
    for(const [i,name] of apps.entries()){
      const [cx,cy]=tilePosition(i),group=el('div','switcher-app');
      group.setAttribute('data-app',name);
      const id=name==='TD Talk'?'switcher-talk':name==='File Explorer'?(picker?'switcher-add-explorer':'switcher-explorer'):'';
      const required=step===3&&name==='TD Talk'||[8,14].includes(step)&&name==='File Explorer';
      const artwork=name==='File Explorer'?'folder':name==='Microsoft Edge'?'browser':null;
      const tile=control(group,name,id,cx-46,cy-46,92,92,'switcher-tile',null,required,artwork?'':name);
      if(artwork)tile.append(el('span','desktop-icon icon-'+artwork));
      const label=switcherPlace(el('div','switcher-app-label',name),cx-100,cy+51,200,34);
      label.setAttribute('aria-hidden','true');group.append(label);
      if(editing)control(group,'Remove '+name+' from Favorites','switcher-remove',cx+50-21.5,cy-44-21.5,43,43,'switcher-circle switcher-remove','switcher-minus',step===17&&name==='File Explorer');
      grid.append(group);
    }
    if(editing&&!picker&&!open){
      for(let i=apps.length;i<15;i++){
        const [cx,cy]=tilePosition(i);
        const empty=control(grid,'Add favorite at position '+(i+1),'switcher-add-slot',cx-46,cy-46,92,92,'switcher-tile switcher-empty','switcher-plus',step===12&&i===apps.length);
        empty.setAttribute('data-position',String(i+1));
      }
    }
    if(step===18){
      content.setAttribute('aria-hidden','true');content.setAttribute('inert','');
      const shade=el('div','switcher-confirm-shade');
      const confirm=switcherPlace(el('section','switcher-confirm'),330,225,620,270);
      confirm.setAttribute('aria-label','Simulated removal confirmation');
      const prompt=switcherPlace(el('p','switcher-confirm-question','Remove File Explorer from Favorites?'),20,35,580,75);
      confirm.append(prompt);
      control(confirm,'Remove','switcher-confirm-remove',70,160,220,65,'switcher-confirm-button',null,true,'Remove');
      control(confirm,'Cancel','',330,160,220,65,'switcher-confirm-button',null,false,'Cancel');
      shade.append(confirm);panel.append(shade);
    }
    if(page.action&&actionLabel)scene.append(btn('Select '+actionLabel,()=>perform(page.action),'reflow-action action'));
  }
  // Chapter 8 follows MainWindow.ModesLesson.cs. Simulated pictures only;
  // never inspect the user's desktop, eye tracker, games or installed apps.
  function renderModeOverview(page,desktop,scene){
    const overlay=page.scene==='mode-overlays';
    const panel=el('section',overlay?'mode-overlays-overview':'mode-overview');
    panel.setAttribute('aria-label',overlay?'Overlays Mode overview':'Interaction modes and their uses');
    desktop.append(panel);
    function line(text,x,y,w,h,cls){
      const n=switcherPlace(el('div',cls,text),x,y,w,h);panel.append(n);return n;
    }
    if(overlay){
      // A conceptual walkthrough, not an imitation of an unverified overlay.
      const icon=switcherPlace(el('img','mode-overlays-icon'),600,23,80,80);
      icon.setAttribute('src','assets/tdcontrol/mode-overlays.svg?v=1');icon.setAttribute('alt','');panel.append(icon);
      line('Overlays Mode',120,110,1040,52,'mode-overlays-title');
      line('Available on TD I-Series devices only',120,164,1040,40,'mode-overlays-hardware');
      line('A hotspot is an area you activate by looking at it.',125,215,1030,48,'mode-overlays-copy');
      const rows=[
        ['Open an app','For example, Windows Calculator.'],
        ['Choose its overlay','Select the matching overlay in TD Control.'],
        ['Look at a hotspot','The action happens, such as entering a number.']
      ];
      rows.forEach(([action,example],i)=>{
        const row=switcherPlace(el('div','mode-overlays-row'),120,278+i*100,1040,90);
        row.append(el('span','mode-overlay-step-number',String(i+1)),el('strong','',action),el('span','',example));
        panel.append(row);
      });
      line('Other examples: full-screen YouTube and Tetr.io.',135,590,1010,48,'mode-overlays-copy');
      line('Illustration only — not the actual overlay.',135,649,1010,36,'mode-overlays-note');return;
    }
    const box=switcherPlace(el('div','mode-overview-box'),95,48,1090,620);panel.append(box);
    const rows=[
      ['Interaction Menu','Different mouse actions','Use this for everyday computer tasks, like opening a folder, right-clicking, or scrolling.'],
      ['Continuous Mode','Repeat a chosen mouse action','Choose a mouse action once and use it again and again without opening the menu each time.'],
      ['Repeat Click Mode','Direct clicks or app-controlled dwell','Look at an item and hold your gaze to click it, or let an app with its own gaze selection handle the click.'],
      ['Drawing Mode','Precise drawing and dragging','Use your eyes to guide a drawing or drag something with more control.'],
      ['Gamepad Mode','Xbox controller inputs','With compatible equipment, you can play Xbox games using your eyes instead of holding a controller.'],
      ['Overlays Mode','Application-specific hotspots','On TD I-Series devices, look at special areas in an app to perform an action, like pressing a calculator button.']
    ];
    if(page.modeNarration)scene.modeOverviewRows=[];
    rows.forEach(([name,use,description],i)=>{
      const row=switcherPlace(el('div','mode-overview-row'),120,70+i*96,1040,84);
      row.append(el('strong','',name),el('span','',use));panel.append(row);
      if(page.modeNarration)scene.modeOverviewRows.push({row,text:name+'. '+description});
    });
  }
  // Automatic loops, with stable visual nodes and a maximum 12.5 Hz
  // update rate, rather than rebuilding the desktop at every animation tick.
  function renderModeDemo(page,scene,desktop){
    const mode=page.mode,panel=el('section','mode-demo');
    panel.setAttribute('data-mode',mode);panel.setAttribute('aria-label',page.title+' simulated demonstration');
    const background=el('div','mode-background');
    background.setAttribute('aria-hidden','true');
    for(const node of Array.from(desktop.children)){desktop.removeChild(node);background.append(node);}
    desktop.append(background,panel);
    const visual=el('div','mode-visual');visual.setAttribute('aria-hidden','true');panel.append(visual);
    const caption=switcherPlace(el('div','mode-caption'),135,565,1010,88);
    caption.setAttribute('aria-live','off');panel.append(caption);
    const largeCaption=el('p','mode-caption-reflow');largeCaption.setAttribute('aria-hidden','true');scene.append(largeCaption);
    const dots=el('div','mode-phase-dots');dots.setAttribute('aria-hidden','true');
    if(!['interaction','gamepad'].includes(mode))for(let i=0;i<(mode==='continuous'?2:3);i++)dots.append(el('span'));
    panel.append(dots);
    function node(cls,x,y,w,h,parent=visual){
      const n=switcherPlace(el('div',cls),x,y,w,h);parent.append(n);return n;
    }
    const circle=(cls,x,y,d,parent=visual)=>node(cls,x-d/2,y-d/2,d,d,parent);
    const move=(n,x,y,w,h=w)=>{const left=((x-w/2)/12.8)+'cqw',top=((y-h/2)/12.8)+'cqw';if(n.style.left!==left)n.style.left=left;if(n.style.top!==top)n.style.top=top;};
    function visible(n,show){
      if(n.hidden===!show)return;
      n.hidden=!show;
      if(show)n.removeAttribute('hidden');else n.setAttribute('hidden','');
    }
    function mark(n,on){if(n.modeSelected!==on){n.modeSelected=on;n.setAttribute('data-selected',String(on));}}
    function icon(asset,x,y,d,cls='mode-icon',parent=visual){
      const n=circle(cls,x,y,d,parent);
      n.setAttribute('data-icon',asset);
      const img=el('img');img.setAttribute('src','assets/tdcontrol/'+asset+'.svg?v=1');img.setAttribute('alt','');n.append(img);return n;
    }
    let currentCaption='',frame,phase=-1;
    const windows=switcherWindowRenderer(visual);
    if(mode==='interaction'){
      const trace=circle('mode-trace mode-gold-trace',270,430,190);
      const activator=icon('mode-activator',211,303,64);
      const menu=el('div','mode-interaction-menu');visual.append(menu);
      const zoom=circle('mode-zoom',640,360,196,menu);
      zoom.append(el('div','mode-zoom-folder'),el('span','mode-crosshair'));
      const positions=[['mode-scroll',640,194],['mode-right-click',772,257],['mode-drag-drop',804,396],['keyboard',712,512],['mode-fine-tune',568,512],['mode-double-click',476,396],['mode-left-click',508,257],['mode-shift',57,205],['mode-control',57,360],['mode-alt',57,515],['help',1223,287],['close',1223,433]];
      let doubleClick;
      for(const [asset,x,y] of positions){const n=icon(asset,x,y,62,'mode-icon',menu);if(asset==='mode-double-click')doubleClick=n;}
      const explorer=windows.explorer(350,145,true);
      frame=t=>{
        const fix=t>=2.6,showMenu=t>=5&&t<10;
        visible(trace,t<5);visible(activator,fix&&t<5);visible(menu,showMenu);visible(explorer,t>=10);
        background.setAttribute('data-blur',String(showMenu));
        const f=Math.min(1,t/1.3);move(trace,270+(73-270)*f,430+(285-430)*f,190);
        trace.style.opacity=fix?'1':'.45';mark(activator,t>=3.7);mark(doubleClick,t>=8);
        return t<2.6?'Step 1: Look at the Documents folder and hold your gaze.':t<5?'Step 2: Look at the Activator to open the Interaction Menu.':t<8?'Step 3: The center circle magnifies the target. Choose an action.':t<10?'Select Double-click to open the Documents folder.':'The selected action is performed and the Interaction Menu closes.';
      };
    }else if(mode==='continuous'){
      // Introductory example: repeat a preselected Left Click, with Click
      // on Fixation disabled. Menu changes and Adjust Target belong in Chapter 10.
      switcherPlace(caption,135,12,1010,88);
      const files=windows.windowFrame('Documents — File Explorer',260,120,840,460,true);
      windows.block(files,2,40,836,418,'mode-continuous-desktop');
      windows.label(files,'Home  ›  Documents',25,47,750,45,23);
      const selections=[];
      for(let i=0;i<2;i++){
        const x=210+i*180;
        selections.push(windows.block(files,x-70,130,140,154,'mode-file-selection'));
        windows.block(files,x-34,155,68,88,'mode-file-paper');
        windows.label(files,['Notes.txt','Ideas.txt'][i],x-75,245,150,32,20,'switcher-folder-label');
      }
      windows.block(files,527,160,86,70,'switcher-folder-art');
      windows.label(files,'Archive',495,245,150,32,20,'switcher-folder-label');
      const trace=circle('mode-trace',325,320,120);
      const left=icon('mode-left-click',595,285,64);
      frame=t=>{
        const item=t<6?0:1,local=t-item*6;
        const target=470+item*180,start=item===0?325:470;
        move(trace,start+(target-start)*Math.min(1,local),320,120);
        move(left,target+125,285,64);
        visible(left,local>=2&&local<4.5);
        mark(left,local>=3.8&&local<4.5);
        selections.forEach((n,i)=>visible(n,(i===0&&t>=4.5&&t<10.5)||(i===1&&t>=10.5)));
        return local<2?(item===0?'Look at a file and hold your gaze.':'Look at another file and repeat.'):local<4.5?'Look at the Left Click button.':'The file is selected.';
      };
    }else if(mode==='repeat'){
      const talk=windows.talk(260,155,true,'');
      const word='YES',targets=Array.from(word,letter=>talk.keys.get(letter));
      // The trace shares the keyboard's coordinate system, so its center
      // stays exactly on the selected key at every responsive screen size.
      const trace=circle('mode-trace',targets[0].x,targets[0].y,36,talk.body);
      frame=t=>{
        const p=Math.min(2,Math.floor(t/4)),local=t%4,f=Math.min(1,local/1.6);
        const target=targets[p],previous=targets[Math.max(0,p-1)];
        const clicked=local>=2.6;
        move(trace,previous.x+(target.x-previous.x)*f,previous.y+(target.y-previous.y)*f,36);
        const text=word.slice(0,p+(clicked?1:0));
        if(talk.message.textContent!==text)talk.message.textContent=text;
        // Direct clicks blink the trace. The final selection is made by the
        // simulated dwell-interactive app itself, without a TD Control click.
        visible(trace,!(p<2&&clicked&&local<3.2)||Math.floor((local-2.6)/.15)%2===1);
        targets.forEach(({key},i)=>mark(key,i===p&&clicked&&local<3.2));
        return p===0?'Hold your gaze on Y. The cursor overlay blinks when the left-click occurs.':p===1?'Look at E to click again. No action buttons appear.':'With clicking disabled, a dwell-interactive app controls its own selections.';
      };
    }else if(mode==='drawing'){
      const paint=windows.windowFrame('Paint — example',20,25,1240,535,true);
      windows.block(paint,2,39,1236,53,'mode-paint-toolbar');
      windows.label(paint,'Home     Brushes     Shapes     Size     Colors',20,41,1000,48,22);
      windows.block(paint,2,92,1236,441,'mode-paint-background');windows.block(paint,10,95,790,430,'mode-paint-paper');
      const initial=circle('mode-trace mode-gold-trace',250,330,190);
      const start=icon('mode-left-click',395,295,76);
      const line=node('mode-drawn-line',250,321,0,18);
      const outer=circle('mode-draw-ring',250,330,380),inner=circle('mode-draw-ring mode-inner-ring',250,330,50);
      const outerArc=circle('mode-direction',250,330,380),innerArc=circle('mode-direction mode-direction-inner',250,330,50);
      const point=circle('mode-draw-point',250,330,18),gaze=circle('mode-draw-gaze',250,330,48);
      const close=icon('close',1185,360,76);
      frame=t=>{
        const progress=Math.max(0,Math.min(1,(t-4)/3)),cx=250+300*progress,cy=330;
        let x=250,y=330;
        if(t<2){const p=Math.min(1,t/.8);x=120+130*p;y=255+75*p;}
        else if(t>=4){let lead=95;if(t>=7&&t<8.5)lead+=125*Math.sin((t-7)/1.5*Math.PI);x=cx+lead;y=cy;
          if(t>=8.5){const p=Math.min(1,(t-8.5));x+=(1185-x)*p;y+=(360-y)*p;}}
        move(initial,x,y,190);visible(initial,t<4);visible(start,t>=2&&t<4);mark(start,t>=3);
        line.style.width=(300*progress/12.8)+'cqw';visible(line,t>=4);
        const drawing=t>=4&&t<11;
        for(const n of [outer,inner,outerArc,innerArc,point,gaze,close])visible(n,drawing);
        move(outer,cx,cy,380);move(outerArc,cx,cy,380);move(inner,cx,cy,50);move(innerArc,cx,cy,50);move(point,cx,cy,18);move(gaze,x,y,48);
        const a=Math.atan2(y-cy,x-cx)*180/Math.PI+45;
        outerArc.style.background=innerArc.style.background='conic-gradient(from '+a+'deg, #f4cc65bf 0deg 90deg, transparent 90deg 360deg)';
        mark(close,t>=9.5);
        return t<2?'Look at the starting point and hold your gaze.':t<4?'Select the Left Click button to start drawing.':t<7?'Look between the two circles. The drawing point and circles slowly follow your gaze.':t<8.5?'Looking outside the outer circle does not extend the drawing.':t<11?'Look at the single X button to finish drawing.':'The line is complete. Fixate on a new starting point to draw again.';
      };
    }else{
      panel.setAttribute('data-gamepad','true');
      const controls=[
        ['mode-xbox-left-trigger',166,72],['mode-xbox-left-bumper',166,201],['mode-xbox-right-trigger',1114,72],['mode-xbox-right-bumper',1114,201],
        ['mode-xbox-dpad-up',448,86],['mode-xbox-dpad-left',354,180],['mode-xbox-dpad-right',542,180],['mode-xbox-dpad-down',448,274],
        ['help',640,51],['mode-lock',640,274],['mode-xbox-y',832,86],['mode-xbox-x',738,180],['mode-xbox-b',926,180],['mode-xbox-a',832,274],['mode-xbox-view',550,648],['mode-xbox-menu',730,648]
      ];
      let up,a;
      for(const [asset,x,y] of controls){const n=icon(asset,x,y,68,'mode-gamepad-icon');if(asset==='mode-xbox-dpad-up')up=n;if(asset==='mode-xbox-a')a=n;}
      function stick(cx,key){
        const cy=503;
        circle('mode-stick-outer',cx,cy,462);circle('mode-stick-inner',cx,cy,306);circle('mode-stick-hub',cx,cy,158);
        const sector=circle('mode-stick-sector',cx,cy,462),rim=circle('mode-stick-rim',cx,cy,462);
        for(let i=0;i<8;i++){
          const angle=-Math.PI/2+i*Math.PI/4,dx=Math.cos(angle),dy=Math.sin(angle);
          for(let ring=0;ring<2;ring++){
            const r=ring===0?112:190;
            for(let k=0;k<(ring===0?1:2);k++){
              const shift=(k-(ring===0?0:.5))*11;
              const marker=circle('mode-stick-marker',cx+dx*(r+shift),cy+dy*(r+shift),16);
              marker.style.transform='rotate('+(i*45-135)+'deg)';
            }
          }
        }
        icon(key,cx,cy,65,'mode-gamepad-icon');return {sector,rim};
      }
      const left=stick(256,'mode-xbox-left-stick-press'),right=stick(1024,'mode-xbox-right-stick-press');
      visible(right.sector,false);visible(right.rim,false);
      frame=t=>{
        const moveActive=t>=1.1&&t<3.5;visible(left.sector,moveActive);visible(left.rim,moveActive);
        mark(up,t>=5.1&&t<7.5);mark(a,t>=9.1&&t<11.5);
        return t<4?'Look at a stick direction to move or look around in the game.':t<8?'Use the directional pad for games that need separate direction buttons.':'Look at a controller button, such as A, to perform its action in the game.';
      };
    }
    let timer=null,elapsed=0,disposed=false,paused=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches===true;
    let firstLoop=true,captionNarration=saved.speak,spokenCaption='',captionVoice=false;
    const buttons=[];
    const duration=12;
    const boundaries=mode==='interaction'?[0,2.6,5,8,10,12]:mode==='continuous'?[0,2,4.5,6,8,10.5,12]:mode==='drawing'?[0,2,4,7,8.5,11,12]:[0,4,8,12];
    function paint(){
      const message=frame(elapsed),p=mode==='continuous'?(elapsed<6?0:1):Math.min(2,Math.floor(elapsed/4));
      if(message!==currentCaption){caption.textContent=largeCaption.textContent=currentCaption=message;}
      if(p!==phase){phase=p;Array.from(dots.children).forEach((n,i)=>n.setAttribute('data-current',String(i===p)));}
    }
    function readCaption(){
      if(!firstLoop||!captionNarration||!saved.speak||!currentCaption||spokenCaption===currentCaption||synth?.speaking||synth?.pending)return;
      spokenCaption=currentCaption;
      try{
        const voice=selectLocalVoice();if(!isLocalEnglish(voice))return;
        const u=new SpeechSynthesisUtterance(currentCaption);u.voice=voice;u.lang=voice.lang;u.rate=.95;captionVoice=true;
        u.onend=u.onerror=()=>{captionVoice=false;};synth.speak(u);
      }catch{captionVoice=false;}
    }
    const eligible=()=>!disposed&&!paused&&!document.hidden&&lessonView?.scene===scene;
    const updateButtons=()=>{for(const b of buttons){b.textContent=paused?'Play':'Pause';b.setAttribute('aria-label',(paused?'Play':'Pause')+' demonstration');}};
    function suspend(){if(timer!==null)window.clearTimeout(timer);timer=null;panel.setAttribute('data-playing','false');if(captionVoice){captionVoice=false;stopSpeech();}}
    function resume(){
      if(!eligible()||timer!==null)return;
      panel.setAttribute('data-playing','true');
      timer=window.setTimeout(function tick(){
        timer=null;if(!eligible())return;
        if(!saved.speak)captionNarration=false;
        if(elapsed===0&&firstLoop&&captionNarration&&(synth?.speaking||synth?.pending)){resume();return;}
        readCaption();
        let next=elapsed+.08;
        const boundary=boundaries.find(b=>b>elapsed)??duration;
        if(firstLoop&&captionNarration&&saved.speak&&(synth?.speaking||synth?.pending)&&next>=boundary)next=Math.max(elapsed,boundary-.001);
        if(next>=duration){firstLoop=false;next%=duration;}
        elapsed=next;paint();resume();
      },80);
    }
    function toggle(){paused=!paused;updateButtons();if(paused)suspend();else resume();}
    buttons.push(btn('',toggle,'mode-playback'),btn('',toggle,'mode-playback-reflow'));
    panel.append(buttons[0]);scene.append(buttons[1]);updateButtons();paint();
    scene.demo={resume,suspend,mute(){captionNarration=false;captionVoice=false;},dispose(){disposed=true;suspend();}};
  }
  // Chapter 9 follows the independent desktop trainer's InteractionDetails
  // lesson. All targets, file selections and scroll positions are simulated.
  const detailsTools=[
    ['LeftClick','Left Click','mode-left-click',508,257],['DoubleClick','Double Click','mode-double-click',476,396],
    ['RightClick','Right Click','mode-right-click',772,257],['Scroll','Scroll','mode-scroll',640,194],
    ['DragDrop','Click & Drag','mode-drag-drop',804,396],['Keyboard','Keyboard','keyboard',712,512],
    ['FineTune','Adjust Target','mode-fine-tune',568,512],['ModifierShift','Shift','mode-shift',57,205],
    ['ModifierControl','Ctrl','mode-control',57,360],['ModifierAlt','Alt','mode-alt',57,515],
    ['Info','Help','help',1223,287],['Close','Close','close',1223,433]
  ];
  // Original Windows trainer Continuous lesson, with a manual-based guided
  // Adjust Target extension. This is a local, simulated file window only.
  function renderContinuousLesson(page,scene,desktop,perform){
    const step=page.continuousPage,action=page.action?.replace('continuous-','')||'';
    const bg=el('div','mode-background details-background'),panel=el('section','details-panel continuous-panel');
    bg.setAttribute('aria-hidden','true');panel.setAttribute('aria-label','Continuous Mode practice diagram');
    for(const child of Array.from(desktop.children)){desktop.removeChild(child);bg.append(child);}
    desktop.append(bg,panel);
    const windows=switcherWindowRenderer(bg);
    const node=(parent,cls,x,y,w,h)=>{const n=switcherPlace(el('div',cls),x,y,w,h);parent.append(n);return n;};
    const circle=(parent,cls,x,y,d)=>node(parent,cls,x-d/2,y-d/2,d,d);
    function required(cls,id,label,x,y,w,h=w){
      const b=switcherPlace(btn('',()=>perform(page.action),cls+' action'),x-w/2,y-h/2,w,h);
      b.setAttribute('aria-label',label);b.setAttribute('data-continuous-action',id);panel.append(b);
      scene.append(btn(label,()=>perform(page.action),'reflow-action action'));return b;
    }
    function icon(id,label,asset,x,y,selected=false,active=false){
      const b=active?required('details-icon mode-continuous-tool',id,'Select '+label,x,y,64):circle(panel,'details-icon mode-continuous-tool',x,y,64);
      b.setAttribute('data-icon',asset);b.setAttribute('aria-label',label);
      b.setAttribute('data-active',String(selected));
      const img=el('img');img.setAttribute('src','assets/tdcontrol/'+asset+'.svg?v=1');img.setAttribute('alt','');b.append(img);return b;
    }
    function menu(selected='',adjust=false){
      node(panel,'mode-continuous-bar',300,601,680,88);
      node(panel,'mode-continuous-divider',402,613,2,64);node(panel,'mode-continuous-divider',878,613,2,64);
      for(const [id,label,asset,x,on] of [
        ['help','Help','help',170,false],['adjust','Adjust Target','mode-fine-tune',344,adjust],
        ['left','Left Click','mode-left-click',464,selected==='left'],
        ['drag','Click & Drag','mode-drag-drop',584,false],['hold','Hold & Drag','mode-hold-drag',704,false],
        ['double','Double Click','mode-double-click',824,selected==='double'],
        ['pause','Pause Gaze','pause',936,false],['close','Close','close',1110,false]
      ])icon(id,label,asset+(on?'-dark':''),x,645,on,action===id);
    }
    function below(){
      const b=btn('↓  Look Below the Screen',()=>perform(page.action),'reveal action');
      b.setAttribute('data-continuous-action','below');desktop.append(b);
      scene.append(btn('Reveal Off-Screen Menu',()=>perform(page.action),'reflow-action action'));
    }
    function ring(x,y,label,d=190){return required('details-target',action,label,x,y,d);}
    function trace(x,y){return circle(panel,'mode-trace mode-gold-trace',x,y,190);}
    function zoom(tx,ty){
      const d=420,lens=circle(panel,'mode-zoom mode-adjust-target details-zoom',830,320,d);
      const copy=bg.cloneNode(true);copy.className='mode-background details-zoom-surface';
      copy.removeAttribute('data-blur');copy.setAttribute('aria-hidden','true');
      const scale=d/92;switcherPlace(copy,d/2-tx*scale,d/2-ty*scale,1280,720);
      copy.style.transform='scale('+scale+')';lens.append(copy,el('span','mode-crosshair'));
      bg.setAttribute('data-blur','true');
    }
    const archive=[15,16,17,21,25,26].includes(step),selected=step>=8&&step<=9?0:step>=10&&step<=12?1:-1;
    const selections=[];
    if(step>=4&&step!==27){
      const win=windows.windowFrame((archive?'Archive':'Documents')+' — File Explorer',260,120,840,460,true);
      windows.block(win,2,40,836,418,'mode-continuous-desktop');
      windows.label(win,'Home  ›  Documents'+(archive?'  ›  Archive':''),25,47,750,45,23);
      if(archive)windows.label(win,'This folder is empty.',160,165,520,60,23);
      else {
        for(const [i,label] of ['Notes.txt','Ideas.txt','Archive'].entries()){
          const x=210+i*180;
          if(i<2){const selection=windows.block(win,x-70,130,140,154,'mode-file-selection');selections.push(selection);selection.hidden=selected!==i;if(selection.hidden)selection.setAttribute('hidden','');}
          windows.block(win,x-(i===2?43:34),i===2?160:155,i===2?86:68,i===2?70:88,i===2?'switcher-folder-art':'mode-file-paper');
          windows.label(win,label,x-75,245,150,32,20,'switcher-folder-label');
        }
      }
    }
    if(action==='below'){below();return;}
    if([5,12,17,24,26].includes(step)){menu(step===5||step===24?'':step===12?'left':'double',step===26);return;}
    if(step===6||step===8||step===13||step===18){
      const x=step===6?470:step===8?650:step===18?807:830;
      ring(x,step===18?309:320,step===6?'Select Notes.txt':step===8?'Select Ideas.txt':'Select Archive folder');return;
    }
    if([7,9,14].includes(step)){
      const x=step===7?470:step===9?650:830;trace(x,320);
      icon(action,action==='left'?'Left Click':'Double Click',action==='left'?'mode-left-click':'mode-double-click',x+125,285,false,true);return;
    }
    if(step===19){zoom(807,309);ring(935,370,'Refine target inside enlarged view',82);return;}
    if(step===20){zoom(830,320);icon('double','Double Click','mode-double-click',1100,285,false,true);return;}
    if(step===22){
      const marker=trace(370,320);
      detailsPlayback(scene,panel,[0,2.5,4,6.5,8],(t)=>{
        const second=t>=4,local=second?t-4:t,x=second?650:470;
        marker.style.left=(x-100+100*Math.min(1,local)-95)/12.8+'cqw';
        selections.forEach((n,i)=>{n.hidden=!(i===0&&t>=2.5&&t<6.5||i===1&&t>=6.5);if(n.hidden)n.setAttribute('hidden','');else n.removeAttribute('hidden');});
        return local<2.5?(second?'Hold your gaze on Ideas.txt.':'Hold your gaze on Notes.txt.'):'The file is automatically selected.';
      });
    }
  }
  function renderInteractionDetails(page,scene,desktop,perform){
    const step=page.detailsPage,action=page.action?.replace('details-','')||'';
    const bg=el('div','mode-background details-background'),panel=el('section','details-panel');
    panel.setAttribute('aria-label','Interaction Menu practice diagram');
    bg.setAttribute('aria-hidden','true');
    for(const child of Array.from(desktop.children)){desktop.removeChild(child);bg.append(child);}
    desktop.append(bg,panel);
    const windows=switcherWindowRenderer(bg);
    const node=(parent,cls,x,y,w,h,content)=>{const n=switcherPlace(el('div',cls,content),x,y,w,h);parent.append(n);return n;};
    const centered=(parent,cls,x,y,d)=>node(parent,cls,x-d/2,y-d/2,d,d);
    const position=(n,x,y,w,h=w)=>{n.style.left=(x-w/2)/12.8+'cqw';n.style.top=(y-h/2)/12.8+'cqw';};
    const show=(n,on)=>{n.hidden=!on;if(on)n.removeAttribute('hidden');else n.setAttribute('hidden','');};
    let busy=false,alternative=null,required=null;
    function choose(id){if(busy||id!==action)return;if(id==='down'||id==='up'){animateScroll(id==='down');return;}perform(page.action);}
    function actionButton(parent,cls,id,label,x,y,d,asset){
      const b=switcherPlace(btn('',()=>choose(id),cls+' action'),x-d/2,y-d/2,d,d);
      b.setAttribute('aria-label',label);b.setAttribute('data-details-action',id);
      if(asset){const image=el('img');image.setAttribute('src','assets/tdcontrol/'+asset+'.svg?v=1');image.setAttribute('alt','');b.append(image);}
      else b.append(el('span','sr-only',label));
      parent.append(b);required=b;
      alternative=btn(label,()=>choose(id),'reflow-action action');scene.append(alternative);
      return b;
    }
    function icon(parent,id,label,asset,x,y,active=false,review=false){
      const b=active?actionButton(parent,'details-icon',id,'Select '+label,x,y,64,asset):centered(parent,'details-icon',x,y,64);
      b.setAttribute('data-icon',asset);b.setAttribute('aria-label',label);
      if(!active){const image=el('img');image.setAttribute('src','assets/tdcontrol/'+asset+'.svg?v=1');image.setAttribute('alt','');b.append(image);}
      if(review)b.setAttribute('data-review','true');
      return b;
    }
    function ring(x,y,d=190,label='Select highlighted target'){
      return actionButton(panel,'details-target',action,label,x,y,d);
    }
    function trace(x,y,d=190){return centered(panel,'mode-trace mode-gold-trace',x,y,d);}
    function folder(moved=false,search=false){
      const win=windows.windowFrame('Documents — File Explorer',280,100,860,520,true);
      windows.block(win,2,40,856,55,'switcher-explorer-toolbar');
      windows.label(win,'Home  ›  Documents',30,44,530,44,21);
      windows.block(win,2,95,856,423,'mode-continuous-desktop');
      if(!moved){windows.block(win,150,190,76,90,'mode-file-paper');windows.label(win,'Sample.txt',120,288,140,35,20,'switcher-folder-label');}
      windows.block(win,485,208,90,65,'switcher-folder-art');windows.label(win,moved?'Archive (1 file)':'Archive',450,288,160,35,20,'switcher-folder-label');
      if(search){windows.block(win,570,48,220,38,'details-search');windows.label(win,'Search Documents',580,50,205,34,17);}
    }
    let sheet=null;
    function documentPage(offset=0){
      const win=windows.windowFrame('Sample document',260,80,840,550,true);
      windows.block(win,2,40,836,508,'mode-continuous-desktop');
      const viewport=node(win,'details-document-viewport',25,55,790,480);
      sheet=node(viewport,'details-document-sheet',0,0,790,780);
      const paragraphs=['A day at the park','Take your time and enjoy the fresh air.','Find a quiet place to relax.','Watch the clouds or listen to the birds.','Bring a book or enjoy some music.','Take a moment to notice your surroundings.','Planning your next outing','Choose a comfortable spot in the shade.','Bring water and anything you might need.','Enjoy the afternoon at your own pace.','You can always come back another day.'];
      paragraphs.forEach((text,i)=>{const n=node(sheet,'details-document-line'+(i===0||i===6?' details-document-heading':''),15,15+i*65,760,30,text);});
      scrollToOffset(offset);
    }
    function scrollToOffset(offset){if(sheet){sheet.style.transform='translateY('+(-offset/12.8)+'cqw)';sheet.setAttribute('data-offset',String(Math.round(offset)));}}
    function anchor(label=true){centered(panel,'details-anchor',640,355,48);if(label)node(panel,'details-anchor-label',679,338,180,34,'Scroll anchor');}
    function zoom(tx,ty,d=196,blue=false){
      const lens=centered(panel,'mode-zoom details-zoom',640,360,d);
      if(blue)lens.setAttribute('data-review','true');
      const copy=bg.cloneNode(true);copy.className='mode-background details-zoom-surface';
      copy.removeAttribute('data-blur');copy.setAttribute('aria-hidden','true');
      const scale=d/92;
      switcherPlace(copy,d/2-tx*scale,d/2-ty*scale,1280,720);
      copy.style.transform='scale('+scale+')';lens.append(copy,el('span','mode-crosshair'));
      return lens;
    }
    function menu(tx,ty,active='',review='',precision=false,blue=false){
      const group=node(panel,'details-menu',0,0,1280,720);
      const lens=zoom(tx,ty,precision?400:196,blue);panel.removeChild(lens);group.append(lens);
      const items=new Map();
      if(!precision)for(const [id,label,asset,x,y] of detailsTools)items.set(id,icon(group,id,label,asset,x,y,id===active,id===review));
      return {group,items,lens};
    }
    let blurred=null;
    const blur=on=>{if(blurred!==on){blurred=on;bg.setAttribute('data-blur',String(on));}};
    function scrollArrow(down){
      const b=actionButton(panel,'details-scroll-arrow',down?'down':'up',down?'Simulate looking down':'Simulate looking up',640,down?495:260,108);
      b.append(el('span','',down?'↓':'↑'));return b;
    }
    function animateScroll(down){
      busy=true;required.disabled=alternative.disabled=true;show(required,false);
      if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){scrollToOffset(down?260:0);perform(page.action);return;}
      let ticks=0,timer=null,disposed=false;
      const suspend=()=>{if(timer!==null)window.clearTimeout(timer);timer=null;};
      const resume=()=>{if(disposed||timer!==null||document.hidden||lessonView?.scene!==scene)return;
        timer=window.setTimeout(()=>{timer=null;if(disposed||lessonView?.scene!==scene)return;
          const p=Math.min(1,++ticks/19),e=p*p*(3-2*p);
          scrollToOffset(260*(down?e:1-e));if(p===1){perform(page.action);return;}resume();
        },80);
      };
      scene.demo={resume,suspend,dispose(){disposed=true;suspend();}};resume();
    }
    if(step<=4){
      const captions=[
        ['Left Click','Double Click','Right Click','Scroll','Click & Drag','Keyboard','Adjust Target'],
        ['The Trace follows your gaze, but the mouse pointer stays put.','After you hold your gaze steady, the mouse pointer moves to your target.'],
        ['Look at the folder for a moment.','The Activator appears.','Look at the Activator.','The Interaction Menu opens.'],
        ['The close-up shows exactly where your action will happen.']
      ][step-1];
      const boundaries=[[0,1.5,3,4.5,6,7.5,9,10.5],[0,3.8,8],[0,3.8,5,6,8],[0,8]][step-1];
      let m=null,tr=null,activator=null,pointer=null;
      if(step===1||step===3||step===4)m=menu(73,285,'','',false,step===4);
      if(step===2||step===3){tr=trace(420,430);if(step===2)pointer=node(panel,'details-pointer',420,430,32,40);else activator=icon(panel,'RadialMenu','Activator','mode-activator',211,303);}
      detailsPlayback(scene,panel,boundaries,(t,i)=>{
        if(step===1){blur(true);const selected=['LeftClick','DoubleClick','RightClick','Scroll','DragDrop','Keyboard','FineTune'][i];for(const [id,b] of m.items)b.setAttribute('data-review',String(id===selected));}
        else if(step===4)blur(true);
        else{
          const f=Math.min(1,t/2),fixed=t>=3.8,opened=step===3&&t>=6;
          position(tr,420+(73-420)*f,430+(285-430)*f+(step===2?65*Math.sin(f*Math.PI):0),190);
          tr.style.opacity=fixed?'1':'.45';show(tr,!opened);blur(opened);
          if(pointer){pointer.style.left=(fixed?73:420)/12.8+'cqw';pointer.style.top=(fixed?285:430)/12.8+'cqw';}
          if(activator){show(activator,fixed&&!opened);activator.setAttribute('data-review',String(t>=5));show(m.group,opened);}
        }
        return captions[i];
      },step!==1);
      return;
    }
    if(step>=5&&step<=16){blur(true);menu(73,285,'',page.detailsHighlight);return;}
    if(step===51)return;
    let tx=73,ty=285;
    if(step>=24&&step<=28||step>=36&&step<=42){folder(step===42);tx=468;ty=335;}
    if(step>=29&&step<=35){documentPage(step===33?260:0);tx=640;ty=355;}
    if(step>=43&&step<=47){folder(false,true);tx=step>=46?955:845;ty=166;}
    if(step>=20&&step<=22)node(bg,'details-folder-selected',25,240,96,96);
    if(step===28)node(bg,'details-context-menu',468,335,220,170,'Open\n\nRename\n\nProperties');
    if(step===34){
      node(panel,'details-reading-guide',300,341,740,30);anchor(false);
      const gaze=node(panel,'details-eyes',310,341,46,32,'👀');
      const captions=['Read at the anchor height. The page stays still.','Look just below the anchor to bring the next line up.','Return to the anchor and read the next line.','Look down briefly again.','Return to the anchor and keep reading.'];
      const bounds=[0,4,7,11,14,18];
      detailsPlayback(scene,panel,bounds,(t,i)=>{
        const local=t-bounds[i],moving=i===1||i===3;
        const p=Math.min(1,local/2.6),offset=i===0?0:i===2?65:i===4?130:(i===1?0:65)+65*Math.max(0,Math.min(1,(p-.18)/.64));
        scrollToOffset(offset);
        position(gaze,moving?640:325+590*Math.min(1,local/3.4),moving?355+82*Math.sin(Math.PI*p):355,46,32);
        return captions[i];
      });return;
    }
    if(step===32||step===33||step===35){anchor();icon(panel,'Close','Close','close',1223,360,action==='Close');if(step!==35)scrollArrow(step===32);return;}
    if(step===39||step===40){
      node(panel,'details-drag-line',468,333,342,3);
      if(step===39)ring(810,335,190,'Select Archive folder');
      else{trace(810,335);icon(panel,'Drop','Drop','mode-drop',950,335,true);}return;
    }
    if(action==='precision'){
      blur(true);menu(step===41?810:955,step===41?335:166,'','',true);
      ring(640,360,76,step===41?'Select Archive in enlarged view':'Select corrected target');return;
    }
    if(action==='target'){
      ring(tx,ty,190,step===29?'Select scroll anchor':step===43?'Select search field':step===25||step===36?'Select sample file':'Select Documents folder');return;
    }
    if(action==='RadialMenu'){
      trace(tx,ty);icon(panel,'RadialMenu','Activator','mode-activator',tx<640?tx+140:tx-140,ty<210?ty+35:ty,true);return;
    }
    if(action){blur(true);menu(tx,ty,action);return;}
    if(step===42)node(bg,'details-result-label',750,425,155,36,'Sample.txt moved');
  }
  // Playback shares the lesson lifecycle: bounded updates, local first-loop
  // speech, reduced-motion opt-in, and cancellation on navigation/hidden tabs.
  function detailsPlayback(scene,panel,boundaries,frame,narrateCaptions=true){
    const caption= switcherPlace(el('div','mode-caption'),135,575,1010,78);
    const reflow=el('p','mode-caption-reflow');panel.append(caption);scene.append(reflow);
    let elapsed=0,timer=null,disposed=false,paused=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches===true;
    let first=true,spoken='',message='',canNarrate=saved.speak&&narrateCaptions,captionVoice=false;
    const duration=boundaries[boundaries.length-1],buttons=[];
    const stage=()=>Math.min(boundaries.length-2,boundaries.findIndex((b,i)=>i>0&&elapsed<b)-1);
    function paint(){const i=Math.max(0,stage()),next=frame(elapsed,i);if(next!==message){caption.textContent=reflow.textContent=message=next;}}
    function read(){if(!first||!canNarrate||!saved.speak||!message||message===spoken||synth?.speaking||synth?.pending)return;
      spoken=message;try{const voice=selectLocalVoice();if(!isLocalEnglish(voice))return;const u=new SpeechSynthesisUtterance(message);u.voice=voice;u.lang=voice.lang;u.rate=.95;captionVoice=true;u.onend=u.onerror=()=>{captionVoice=false;};synth.speak(u);}catch{captionVoice=false;}}
    const eligible=()=>!disposed&&!paused&&!document.hidden&&lessonView?.scene===scene;
    function suspend(){if(timer!==null)window.clearTimeout(timer);timer=null;panel.setAttribute('data-playing','false');if(captionVoice){captionVoice=false;stopSpeech();}}
    function resume(){if(!eligible()||timer!==null)return;panel.setAttribute('data-playing','true');
      timer=window.setTimeout(()=>{timer=null;if(!eligible())return;
        if(!saved.speak)canNarrate=false;
        if(elapsed===0&&first&&canNarrate&&(synth?.speaking||synth?.pending)){resume();return;}
        read();let next=elapsed+.08,boundary=boundaries.find(b=>b>elapsed)??duration;
        if(first&&canNarrate&&(synth?.speaking||synth?.pending)&&next>=boundary)next=Math.max(elapsed,boundary-.001);
        if(next>=duration){first=false;next%=duration;}elapsed=next;paint();resume();
      },80);}
    function update(){for(const b of buttons){b.textContent=paused?'Play':'Pause';b.setAttribute('aria-label',(paused?'Play':'Pause')+' demonstration');}}
    function toggle(){paused=!paused;update();if(paused)suspend();else resume();}
    buttons.push(btn('',toggle,'mode-playback'),btn('',toggle,'mode-playback-reflow'));panel.append(buttons[0]);scene.append(buttons[1]);update();paint();
    scene.demo={resume,suspend,mute(){canNarrate=false;captionVoice=false;},dispose(){disposed=true;suspend();}};
  }
  // Port of the independent Windows trainer's MainWindow.KeyboardLesson.cs:
  // its 12-column layout, 4 rows, document, menu and original resource artwork.
  function renderKeyboard(page,scene,desktop,perform){
    scene.keyboardPractice=true;
    const panel=el('section','keyboard-practice');
    panel.setAttribute('aria-label','Simulated keyboard practice');
    const editor=el('div','keyboard-editor');
    editor.append(el('div','keyboard-editor-label','Practice document — simulated input'));
    const output=el('div','keyboard-text');
    output.setAttribute('role','status');output.setAttribute('aria-live','polite');
    let text=page.initial||'',step=0,shifted=false,locked=false,paused=false,trace=!!page.trace,moved=!!page.moved,small=!!page.resized;
    const sequence=page.keys||[],layout=page.layout||'letters',refs=[];
    const updateText=()=>{output.textContent=text+'▏';output.setAttribute('aria-label',text?'Practice text: '+text.replace(/\n/g,' New line '):'Practice text is empty');};
    updateText();editor.append(output);panel.append(editor);
    const board=el('div','keyboard-board');
    board.setAttribute('aria-label',layout+' keyboard');
    // Each tuple gives identity, displayed caption, and number of columns.
    const letters=chars=>Array.from(chars,c=>[c,c,1]);
    const key=(id,label=id,units=1)=>[id,label,units];
    const spacer=units=>key('Spacer','',units);
    const row0=[key('Tab'),layout==='letters'?spacer(1):layout==='function'?key('ReturnPage'):key('Functions','F1..F12'),
      key('Delete Word'),key('Prediction1','',2),key('Prediction2','',2),key('Prediction3','',2),key('Backspace'),
      ['symbols','function'].includes(layout)?key('Numbers','123.!'):key('Symbols','[(/'),
      layout==='letters'?key('Numbers','123.!'):key('ABC')];
    const caps=key('Caps Lock','Caps\nLock'),shift=key('Shift'),space=key('Space','',2);
    const rows=layout==='numbers'?[
      row0,[caps,...letters('1234567890!')],[shift,...letters('+−*÷=%":;.,')],
      [key('Esc'),...letters('$£€¥'),space,...letters("#@&'"),key('Enter')]]:
      layout==='symbols'?[
      row0,[caps,...letters('(){}/\\[]<>^')],[shift,...letters('±~π…°•'),key('PgUp'),key('Up'),key('PgDn'),key('_'),key('|')],
      [key('Esc'),key('Home'),key('End'),key('Search','Sear...'),key('Delete'),space,key('Left'),key('Down'),key('Right'),key('Enter','Enter',2)]]:
      layout==='function'?[
      row0,[caps,...Array.from({length:11},(_,i)=>key('F'+(i+1)))],[shift,spacer(10),key('F12')],
      [key('Esc'),key('Alt'),key('Win'),spacer(2),space,spacer(3),key('Enter','Enter',2)]]:
      [row0,[caps,...letters('qwertyuiop?')],[shift,...letters('asdfghjkl.,')],
      [key('Ctrl'),...letters('zxcv'),space,...letters('bnm'),key('Enter','Enter',2)]];
    const icons={'Help':'help','Notepad':'notepad','Pause Gaze':'pause','Resume Gaze':'resume','Close Keyboard':'close',
      'Shift':'key-shift','Space':'key-space','Backspace':'key-backspace','Delete Word':'key-delete-word','Tab':'key-tab',
      'ReturnPage':'key-back','Up':'key-up','Down':'key-down','Left':'key-left','Right':'key-right',
      'Hide/Show Trace':'keyboard-trace','Switch Side':'keyboard-move-up','Resize':'keyboard-resize','Change Language':'keyboard-language'};
    const names={Numbers:'123.!',Symbols:'Additional characters',Functions:'F1..F12','ReturnPage':'Return to previous keyboard'};
    let alternative=null,menu=null,close=null,resume=null,traceRing=null;
    function addKey(container,[id,caption,units],control=false){
      if(id==='Spacer'){
        const blank=el('span','keyboard-spacer');blank.style.gridColumn='span '+units;blank.setAttribute('aria-hidden','true');container.append(blank);return;
      }
      const interactive=sequence.includes(id),node=interactive?btn('',()=>choose(id),'keyboard-key'):el('span','keyboard-key');
      const label=el('span','keyboard-key-label',caption);
      node.setAttribute('data-key',id);node.style.gridColumn='span '+units;
      if(control)node.setAttribute('data-control','true');
      if(page.highlight===id)node.setAttribute('data-review','true');
      if(id.startsWith('Prediction'))node.setAttribute('data-kind','prediction');
      else if((layout==='numbers'&&/^\d$/.test(id))||(layout==='function'&&/^F\d+$/.test(id))||(layout==='symbols'&&['PgUp','PgDn','Up','Down','Left','Right'].includes(id)))node.setAttribute('data-kind','number');
      else if(id.length>1)node.setAttribute('data-kind','special');
      let img=null;
      if(icons[id]){
        node.setAttribute('data-icon','true');
        img=el('img');img.setAttribute('src','assets/tdcontrol/'+icons[id]+'.svg?v=1');img.setAttribute('alt','');node.append(img);
        label.className='sr-only';
      }
      node.append(label);node.setAttribute('aria-label',names[id]||id);
      if(control){node.setAttribute('title',id);if(!interactive)node.setAttribute('role','img');}
      refs.push({node,label,id,interactive,img});container.append(node);return node;
    }
    for(const keys of rows){
      const row=el('div','keyboard-row');
      for(const entry of keys)addKey(row,entry);
      board.append(row);
    }
    panel.append(board);
    if(page.context){
      menu=el('div','keyboard-context');menu.setAttribute('aria-label','Keyboard off-screen menu');
      const controls=['Help','Hide/Show Trace','Notepad','Switch Side','Resize','Pause Gaze','Change Language'];
      const centers=[218,369,508,596,684,772,940];
      controls.forEach((id,i)=>{const node=addKey(menu,key(id),true);node.style.left=(centers[i]/1280*100)+'%';});
      panel.append(menu);
      resume=addKey(panel,key('Resume Gaze'),true);resume.setAttribute('data-resume','true');
    }
    close=addKey(panel,key('Close Keyboard'),true);close.setAttribute('data-close','true');
    if(page.menuReveal){
      const reveal=btn('↓  Look Below the Screen',()=>choose('Look Below the Screen'),'keyboard-reveal keyboard-key keyboard-expected');
      reveal.setAttribute('data-key','Look Below the Screen');reveal.setAttribute('aria-label','Look Below the Screen');
      panel.append(reveal);refs.push({node:reveal,label:reveal,id:'Look Below the Screen',interactive:true});
    }
    if(page.trace){traceRing=el('div','keyboard-trace-ring');traceRing.setAttribute('aria-hidden','true');panel.append(traceRing);}
    const pauseLine=el('div','paused-gaze-line');pauseLine.setAttribute('aria-hidden','true');panel.append(pauseLine);
    desktop.append(panel);
    if(sequence.length){alternative=btn('',()=>choose(sequence[step]),'reflow-action action keyboard-alternative');scene.append(alternative);}
    function hide(node,value){if(!node)return;node.hidden=value;if(value)node.setAttribute('hidden','');else node.removeAttribute('hidden');}
    function refresh(){
      const predictions=text.toLowerCase().endsWith('he')?['he','her','hey']:['','',''];
      for(const ref of refs){
        const expected=sequence[step]===ref.id;
        if(ref.id.length===1&&/[a-z]/.test(ref.id)){ref.label.textContent=shifted!==locked?ref.id.toUpperCase():ref.id;ref.node.setAttribute('aria-label',ref.label.textContent);}
        if(ref.id.startsWith('Prediction')){
          const word=predictions[Number(ref.id.at(-1))-1];ref.label.textContent=word;ref.node.setAttribute('aria-label',word||'Empty prediction');
        }
        if(ref.id==='Switch Side')ref.img.setAttribute('src','assets/tdcontrol/keyboard-move-'+(moved?'down':'up')+'.svg?v=1');
        if(ref.interactive){ref.node.disabled=!expected;ref.node.className=(ref.id==='Look Below the Screen'?'keyboard-reveal ':'')+'keyboard-key'+(expected?' keyboard-expected':'');}
        if(ref.interactive&&['Shift','Caps Lock'].includes(ref.id))ref.node.setAttribute('aria-pressed',String(ref.id==='Shift'?shifted:locked));
      }
      hide(menu,paused);hide(resume,!paused);hide(close,paused);hide(traceRing,!trace);hide(pauseLine,!paused);
      if(alternative&&step<sequence.length){
        const id=sequence[step];alternative.textContent='Select '+(id==='Prediction3'?'hey':names[id]||(id.length===1?id.toUpperCase():id));
      }
      panel.setAttribute('data-trace',String(trace));panel.setAttribute('data-paused',String(paused));
      panel.setAttribute('data-moved',String(moved));panel.setAttribute('data-resized',String(small));scene.keyboardSmall=small;
      panel.setAttribute('data-context',String(!!(page.context||page.menuReveal)));
    }
    function choose(id){
      if(lessonView?.scene!==scene||sequence[step]!==id)return;
      text=page.samples?.[step]??text;
      if(id==='Shift')shifted=!shifted;else if(id==='Caps Lock')locked=!locked;else if(id.length===1)shifted=false;
      if(id==='Hide/Show Trace')trace=!trace;
      if(id==='Switch Side')moved=!moved;
      if(id==='Resize')small=!small;
      if(id==='Pause Gaze')paused=true;else if(id==='Resume Gaze')paused=false;
      step++;updateText();
      if(step===sequence.length&&page.auto){perform(page.action);return;}
      refresh();
      if(step===sequence.length){
        scene.keyboardDone=true;
        if(id==='Close Keyboard'){hide(panel,true);hide(board,true);}
        if(id==='Resize')lessonView?.checkLayout?.();
        if(alternative){alternative.disabled=true;alternative.textContent='Exercise complete';}
        const nextButton=lessonView?.nextButton;
        if(nextButton){nextButton.disabled=false;nextButton.className='primary action';nextButton.removeAttribute('aria-describedby');nextButton.focus();}
        announce('Exercise complete. Select Next to continue.');return;
      }
      const next=refs.find(ref=>ref.id===sequence[step]);
      if(main.className.includes('scroll-layout'))alternative?.focus();else next?.node.focus();
    }
    refresh();
  }
  // A local silent video in an illustrative browser window. No embed, external
  // player, audio, network API or playback state persists beyond this scene.
  function renderCatVideo(scene,desktop){
    const win=el('section','cat-video-window');win.setAttribute('aria-label','Simulated browser video player');
    const bar=el('div','cat-window-title');
    bar.append(el('span','cat-window-tab','◉  Web Browser'));
    const chrome=el('span','cat-window-chrome','—  □  ×');chrome.setAttribute('aria-hidden','true');bar.append(chrome);
    const appbar=el('div','cat-video-site');
    const mark=el('span','cat-video-mark','▶');mark.setAttribute('aria-hidden','true');
    appbar.append(mark,el('span','', 'Videos'));
    const video=el('video','cat-video-media');
    video.setAttribute('src','assets/cat-demo.mp4?v=1');
    video.setAttribute('poster','assets/cat-demo.webp?v=1');
    video.setAttribute('preload','none');video.setAttribute('playsinline','');
    video.setAttribute('muted','');video.setAttribute('loop','');
    video.muted=true;video.loop=true;video.playsInline=true;
    video.setAttribute('aria-label','Silent video example: an orange tabby cat plays with a blue toy ball.');
    const caption=el('div','cat-video-caption');
    caption.append(el('span','cat-video-name','Playful orange tabby'));
    let wanted=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches!==true,disposed=false;
    let generation=0;
    const buttons=[];
    const eligible=()=>!disposed&&wanted&&!document.hidden&&lessonView?.scene===scene;
    const syncButtons=()=>{
      const playing=wanted&&!document.hidden&&!disposed;
      for(const button of buttons){
        button.textContent=playing?'Ⅱ Pause':'▶ Play';
        button.setAttribute('aria-label',playing?'Pause sample video':'Play sample video');
      }
    };
    const suspend=()=>{generation++;video.pause?.();};
    const resume=()=>{
      if(!eligible()||video.paused===false)return;
      const request=++generation;
      try{
        const result=video.play?.();
        result?.then(()=>{if(!eligible())video.pause?.();},()=>{
          if(request===generation&&eligible()){wanted=false;syncButtons();}
        });
      }catch{wanted=false;syncButtons();}
    };
    const toggle=()=>{wanted=!wanted;syncButtons();if(wanted)resume();else suspend();};
    buttons.push(btn('',toggle,'cat-video-toggle'),btn('',toggle,'cat-video-toggle-reflow'));
    caption.append(buttons[0]);win.append(bar,appbar,video,caption);desktop.append(win);
    scene.catVideoWindow=win;scene.catVideoReflow=buttons[1];syncButtons();
    scene.demo={resume,suspend,dispose(){disposed=true;suspend();video.removeAttribute('src');video.removeAttribute('poster');video.load?.();}};
  }
  function renderDashboard(page,refs,perform){
    const panel=el('div','dashboard-review');
    const layout=el('div','dashboard-tools');
    layout.setAttribute('role',page.action?'group':'list');
    layout.setAttribute('aria-label','Dashboard tools');
    for(const tool of dashboardTools){
      const highlighted=page.highlight===tool.id;
      const actionable=page.action===tool.id;
      const item=actionable?btn('',()=>perform(tool.id),'dashboard-tool dashboard-action action'):el('div','dashboard-tool'+(highlighted?' highlight':''));
      if(!actionable)item.setAttribute('role',page.action?'img':'listitem');
      item.setAttribute('data-tool',tool.id);
      item.setAttribute('aria-label',tool.label+(highlighted&&!actionable?', highlighted':''));
      const icon=el('span','dashboard-icon');
      const glyph=el('img','glyph');
      glyph.setAttribute('src','assets/tdcontrol/'+tool.id+'.svg?v=1');
      glyph.setAttribute('alt','');
      glyph.setAttribute('aria-hidden','true');
      icon.append(glyph);
      item.append(icon,el('span','dashboard-label',tool.label));
      refs.push({tool,item});layout.append(item);
    }
    panel.append(layout);
    return panel;
  }
  // Sleep and wake are lesson transitions only. No power-management API,
  // screen lock, wake lock, eye tracker setting, or real device input is used.
  function renderSleepScene(page,scene,desktop,perform){
    if(page.scene==='sleep-confirmation'){
      const behind=renderDashboard({},[],()=>{});
      behind.setAttribute('aria-hidden','true');behind.setAttribute('inert','');
      desktop.append(behind);
      const shade=el('div','sleep-dialog-shade');
      const panel=el('section','sleep-dialog');panel.setAttribute('aria-label','Simulated Sleep confirmation');
      panel.append(el('div','sleep-dialog-title','Sleep'),el('p','sleep-dialog-question','Put the device to sleep?'));
      const row=el('div','sleep-dialog-buttons');
      const actionable=page.action==='confirm-sleep';
      const sleep=btn('Sleep',actionable?()=>perform('confirm-sleep'):null,'sleep-dialog-button'+(actionable?' action':''),!actionable);
      row.append(sleep,btn('Cancel',null,'sleep-dialog-button',true));
      panel.append(row);shade.append(panel);desktop.append(shade);
      if(actionable)scene.append(btn('Select Sleep (simulation)',()=>perform('confirm-sleep'),'reflow-action action'));
      return;
    }
    const screen=el('div','sleep-screen');
    desktop.append(screen);
    if(page.scene==='device-sleeping'){
      screen.setAttribute('role','img');screen.setAttribute('aria-label','Black simulated sleeping display. Your real device is still awake.');
      return;
    }
    screen.setAttribute('role','group');screen.setAttribute('aria-label','Simulated wake control');
    screen.append(el('p','wake-label','Simulated physical wake control'));
    const wake=btn('⏻  Power button',()=>perform('wake-device'),'wake-button action');
    wake.setAttribute('aria-label','Simulated power button');
    screen.append(wake);
    scene.append(btn('Select simulated power button',()=>perform('wake-device'),'reflow-action action'));
  }
  // Match the desktop trainer's looping examples without a 20 Hz JS tick.
  // Only the currently visible scene may schedule work. The browser paints
  // the short position transition; a second timer updates its settled caption.
  function calibrationPlayback(scene,heading,interval,step,settle){
    let timer=null,phaseTimer=null,disposed=false;
    let paused=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches===true;
    const buttons=[];
    const updateButtons=()=>{for(const button of buttons){
      button.textContent=paused?'Play':'Pause';
      button.setAttribute('aria-label',(paused?'Play':'Pause')+' demonstration');
    }};
    const eligible=()=>!disposed&&!paused&&!document.hidden&&lessonView?.scene===scene;
    const suspend=()=>{
      if(timer!==null)window.clearTimeout(timer);
      if(phaseTimer!==null){window.clearTimeout(phaseTimer);settle?.();}
      timer=phaseTimer=null;
      heading.setAttribute('data-playing','false');
    };
    const resume=()=>{
      if(!eligible()||timer!==null)return;
      heading.setAttribute('data-playing','true');
      timer=window.setTimeout(function tick(){
        timer=null;
        if(!eligible())return;
        step(!!settle);
        if(settle)phaseTimer=window.setTimeout(()=>{phaseTimer=null;if(eligible())settle();},800);
        resume();
      },interval);
    };
    const toggle=()=>{paused=!paused;updateButtons();if(paused)suspend();else resume();};
    buttons.push(btn('',toggle,'calibration-playback'),btn('',toggle,'calibration-playback-reflow'));
    heading.append(buttons[0]);scene.append(buttons[1]);
    updateButtons();
    scene.demo={resume,suspend,dispose(){disposed=true;suspend();}};
  }
  function renderCalibration(page,scene,desktop,perform){
    const panel=el('div','calibration-demo');
    desktop.append(panel);
    const title=el('div','calibration-title',page.scene==='track-status'?'Track Status':page.scene==='calibration-test'?'Test Calibration':'Calibration practice');
    const heading=el('div','calibration-heading');heading.append(title);panel.append(heading);
    if(page.scene==='track-status'){
      const diagram=el('div','track-diagram');
      diagram.setAttribute('aria-hidden','true');
      const eyes=el('div','track-eyes'),pair=el('div','track-pair');
      pair.append(el('span','eye-dot'),el('span','eye-dot'));eyes.append(pair);
      const distance=el('div','track-distance');
      const arrow=el('span','track-arrow','◀');distance.append(arrow);
      diagram.append(eyes,distance);panel.append(diagram);
      const feedback=el('p','calibration-feedback');
      panel.append(feedback);
      const largeFeedback=el('p','calibration-reflow-feedback');largeFeedback.setAttribute('aria-hidden','true');scene.append(largeFeedback);
      const examples=page.example==='eyes'?[
        [50,22,50,'Too high',false],[50,78,50,'Too low',false],[26,50,50,'Too far left',false],[74,50,50,'Too far right',false],[50,50,50,'Good position',true]
      ]:page.example==='distance'?[
        [50,50,12,'Too close',false],[50,50,88,'Too far',false],[50,50,50,'Perfect distance',true]
      ]:page.example==='optimal'?[
        [50,78,50,'Too low — move higher',false],[50,50,12,'Too close',false],[50,50,88,'Too far',false],[50,50,50,'Good position • Perfect distance',true]
      ]:[[50,50,50,'Good position • Perfect distance',true]];
      let current=0;
      const caption=(changing=false)=>{
        const [,,,label,good]=examples[current];
        feedback.textContent='Simulated: '+(changing?'Changing position…':label)+ (changing?'':'.');
        feedback.setAttribute('data-good',String(!changing&&good));
        largeFeedback.textContent=feedback.textContent;
        largeFeedback.setAttribute('data-good',String(!changing&&good));
      };
      const paint=(changing=false)=>{const [x,y,d]=examples[current];pair.style.left=x+'%';pair.style.top=y+'%';arrow.style.top=d+'%';caption(changing);};
      paint();
      if(examples.length>1){
        calibrationPlayback(scene,heading,3000,changing=>{current=(current+1)%examples.length;paint(changing);},()=>caption());
      }
      return;
    }
    if(page.scene==='calibration-test'){
      const field=el('div','accuracy-field');
      const positions=[[12,20],[50,20],[88,20],[12,50],[50,50],[88,50],[12,80],[88,80]];
      const poor=page.example==='poor';
      for(const [x,y] of positions){
        const target=el('span','accuracy-target');target.setAttribute('aria-hidden','true');target.style.left=x+'%';target.style.top=y+'%';target.append(el('span','accuracy-center'));field.append(target);
      }
      const gaze=el('span','accuracy-gaze');gaze.setAttribute('aria-hidden','true');field.append(gaze);panel.append(field);
      const feedback=el('p','calibration-feedback');panel.append(feedback);
      const largeFeedback=el('p','calibration-reflow-feedback');largeFeedback.setAttribute('aria-hidden','true');scene.append(largeFeedback);
      let current=0;
      const update=()=>{const [x,y]=positions[current];gaze.style.left=(x+(poor?5.5:page.title==='Test Calibration'?1.6:.7))+'%';gaze.style.top=(y+(poor?-6:1))+'%';feedback.textContent='Simulated indicator: '+(poor?'outside':'inside')+' target '+(current+1)+' of '+positions.length+'.';largeFeedback.textContent=feedback.textContent;};
      update();
      calibrationPlayback(scene,heading,2000,()=>{current=(current+1)%positions.length;update();});
      const controls=el('div','calibration-controls');field.append(controls);
      const statusPreview=el('div','mini-track-status');statusPreview.setAttribute('role','img');
      statusPreview.setAttribute('aria-label','Simulated track status: eyes centered, suitable distance');
      const miniEyes=el('span','mini-track-eyes');
      miniEyes.append(el('i'),el('i'));
      statusPreview.append(miniEyes,el('span','mini-distance'));
      for(const [label,action] of [['Close','close-calibration'],['Calibrate','start-calibration']]){
        if(label==='Calibrate')controls.append(statusPreview);
        if(page.action===action){
          controls.append(btn(label,()=>perform(action),'calibration-control action'));
          scene.append(btn('Select '+label,()=>perform(action),'reflow-action action'));
        }else{
          const review=el('span','calibration-review'+(page.review===label?' reviewed':''),label);
          controls.append(review);
        }
      }
      return;
    }
    const corner=page.action==='corner-targets';
    const positions=corner?[[14,24,'Top left'],[86,24,'Top right'],[14,76,'Bottom left'],[86,76,'Bottom right']]:[[50,50,'Center']];
    const field=el('div','calibration-target-field');panel.append(field);
    const feedback=el('p','calibration-feedback');feedback.setAttribute('role','status');panel.append(feedback);
    const largeFeedback=el('p','calibration-reflow-feedback');largeFeedback.setAttribute('aria-hidden','true');scene.append(largeFeedback);
    const alternatives=el('div','calibration-alternatives');scene.append(alternatives);
    const remaining=new Set(positions.map((_,i)=>i)),pairs=[];
    const update=()=>{feedback.textContent=(positions.length-remaining.size)+' of '+positions.length+' targets selected.';largeFeedback.textContent=feedback.textContent;};
    update();
    const select=(i,large)=>{
      if(!remaining.delete(i))return;
      pairs[i].forEach(button=>{button.hidden=true;});
      update();
      if(!remaining.size){perform(page.action);return;}
      pairs[remaining.values().next().value][large?1:0].focus({preventScroll:true});
    };
    positions.forEach(([x,y,label],i)=>{
      const target=btn('',()=>select(i,false),'calibration-target action');
      target.setAttribute('aria-label',label+' target');target.style.left=x+'%';target.style.top=y+'%';
      target.append(el('span','calibration-dot'));
      const large=btn('Select '+label.toLowerCase()+' target',()=>select(i,true),'reflow-action action');
      pairs.push([target,large]);field.append(target);alternatives.append(large);
    });
  }
  // Reuse the review diagram while its structure stays the same. Only
  // change the highlight, accessible label and corresponding visual cue.
  function updateReviewScene(scene,page){
    const desktop=scene.children[0];
    const base=page.scene==='dashboard'?'dashboard-tool':'tool';
    let reviewed;
    for(const {tool,item} of scene.reviewItems){
      const highlighted=page.highlight===tool.id;
      if(highlighted)reviewed=tool;
      item.className=base+(highlighted?' highlight':'');
      item.setAttribute('aria-label',tool.label+(highlighted?', highlighted':''));
    }
    for(const {tool,item,label} of scene.reflowItems){
      const highlighted=page.highlight===tool.id;
      item.className=highlighted?'highlighted':'';
      label.textContent=tool.label+(highlighted?' (highlighted)':'');
    }
    if(reviewed){
      if(!scene.reviewCue){
        scene.reviewCue=simulationCue('Review: '+reviewed.label);
        desktop.append(scene.reviewCue);
      }else if(scene.reviewCue.className!=='simulation-cue'){
        const cue=simulationCue('Review: '+reviewed.label);
        desktop.replaceChild(cue,scene.reviewCue);scene.reviewCue=cue;
      }else scene.reviewCue.textContent='Review: '+reviewed.label;
    }else if(page.scene==='menu'){
      if(scene.reviewCue?.className!=='scene-label'){
        const label=el('div','scene-label','Practice desktop');
        if(scene.reviewCue)desktop.replaceChild(label,scene.reviewCue);else desktop.append(label);
        scene.reviewCue=label;
      }
    }else if(scene.reviewCue){
      desktop.removeChild(scene.reviewCue);scene.reviewCue=null;
    }
  }
  function watchLessonLayout(view){
    const {coach,copy,controls}=view;
    if(!window.matchMedia || !coach.getBoundingClientRect)return;
    const narrow=window.matchMedia('(max-width:47.5em), (max-height:28em)');
    const overflows=node=>node.scrollHeight>node.clientHeight+2 || node.scrollWidth>node.clientWidth+2;
    function check(){
      if(lessonView!==view || main.className.includes('scroll-layout'))return;
      const controlBounds=controls.getBoundingClientRect();
      const coachBounds=coach.getBoundingClientRect();
      const sceneBounds=view.scene.getBoundingClientRect();
      const desktopWidth=view.scene.children[0]?.getBoundingClientRect()?.width;
      const crampedAction=view.hasActions && desktopWidth>0 && desktopWidth<(view.scene.keyboardPractice?(view.scene.keyboardSmall?900:760):view.scene.switcherPractice?640:400);
      if(narrow.matches || crampedAction || overflows(coach) || overflows(copy) || overflows(controls) ||
         coachBounds.bottom>controlBounds.top+2 || sceneBounds.bottom>controlBounds.top+2 ||
         controlBounds.bottom>window.innerHeight+2){
        main.className='lesson-view scroll-layout';
      }
    }
    view.checkLayout=check;
    resizeLesson=()=>{
      if(lessonView!==view)return;
      main.className='lesson-view';
      check();
    };
    resizeLesson();
    // The stable panels stay observed for the life of this chapter. A
    // detached measurement panel is reattached when that page stops being current.
    if(window.ResizeObserver){
      lessonLayoutObserver=new window.ResizeObserver(check);
      for(const node of [coach,copy,controls,view.currentPanel,...view.measurements])lessonLayoutObserver.observe(node);
    }
  }
  function instructionPanel(panel,lesson,current){
    const title=el(current?'h1':'div','lesson-title',lesson.warning||lesson.tip?'':lesson.title);
    if(lesson.warning){
      title.setAttribute('data-warning','true');
      const icon=el('span','warning-icon','!');
      icon.setAttribute('aria-hidden','true');
      title.append(icon,el('span','',lesson.title));
      if(current)title.setAttribute('aria-label',lesson.title);
    }else if(lesson.tip){
      const icon=el('span','tip-icon','💡');
      icon.setAttribute('aria-hidden','true');
      title.append(icon,el('span','',lesson.title));
      if(current)title.setAttribute('aria-label',lesson.title);
    }
    if(current){
      title.tabIndex=-1;title.setAttribute('id','lesson-title');
      title.setAttribute('aria-describedby','lesson-position'+(lesson.action&&lesson.instruction?' lesson-action-instruction':''));
    }
    const children=[title,el('p','',lesson.body)];
    if(lesson.instruction){
      const instruction=el('p','instruction',lesson.instruction);
      if(current&&lesson.action)instruction.setAttribute('id','lesson-action-instruction');
      children.push(instruction);
    }
    panel.replaceChildren(...children);
    return title;
  }
  function createLessonView(page){
    const layout=el('div','lesson-grid'), controls=el('aside','lesson-controls');
    const nav=el('nav','navigation');nav.setAttribute('aria-label','Lesson navigation');
    lessonSpeechButton=btn('',toggleSpeech,'lesson-speech');
    const prevButton=btn('Previous',previous);
    const nextButton=btn('Next',()=>advance('next'));
    nav.append(prevButton,nextButton,btn('Restart Lesson',()=>start(active,0)),btn('Menu',()=>showMenu()),lessonSpeechButton);
    controls.append(nav);updateSpeech();
    const content=el('div','lesson-content'),coach=el('section','coach');
    coach.setAttribute('aria-labelledby','lesson-title');
    const progress=el('div','progress');progress.setAttribute('role','progressbar');
    progress.setAttribute('aria-label','Chapter progress');
    progress.setAttribute('aria-valuemin','0');progress.setAttribute('aria-valuemax',String(active.pages.length));
    const fill=el('div');progress.append(fill);
    const copy=el('div','coach-copy'),currentPanel=el('div','coach-copy-page');
    // Hidden sizing panels are made once, never duplicated across pages.
    const measurements=active.pages.map(lesson=>{
      const panel=el('div','coach-copy-page coach-measure');
      panel.setAttribute('aria-hidden','true');instructionPanel(panel,lesson,false);return panel;
    });
    copy.append(...measurements.map((panel,i)=>i===index?currentPanel:panel));
    const position=el('span','sr-only');position.setAttribute('id','lesson-position');
    coach.append(el('p','chapter-heading','Chapter '+active.id+': '+active.title),position,copy,progress);
    const scene=renderScene(page);
    content.append(coach,scene);layout.append(content,controls);
    return {chapter:active,layout,content,coach,copy,controls,progress,position,fill,prevButton,nextButton,measurements,currentPanel,currentIndex:index,scene,page,hasActions:active.pages.some(p=>p.action)};
  }
  function renderLesson(initial=false) {
    announce('');
    const page=active.pages[index];
    // A fresh chapter, resume or explicit restart always introduces the title.
    // Within the same lesson, read only the new content when the subtitle stays the same.
    const previousPage=!initial&&lessonView?.chapter===active?lessonView.page:null;
    const omitTitle=!!previousPage&&previousPage!==page&&previousPage.title===page.title;
    document.title=page.title+' | Chapter '+active.id+': '+active.title+' | TD Control Trainer';
    saved.checkpoint={chapter:active.id,page:index,...(active.id===6?{revision:2}:{})};save();
    const fresh=!lessonView||lessonView.chapter!==active;
    if(fresh){
      stopLessonLayout();
      main.className='lesson-view';main.replaceChildren();
      lessonView=createLessonView(page);
    }
    const view=lessonView;
    if(view.currentIndex!==index){
      view.copy.replaceChild(view.measurements[view.currentIndex],view.currentPanel);
      view.copy.replaceChild(view.currentPanel,view.measurements[index]);
      view.currentIndex=index;
    }
    const heading=instructionPanel(view.currentPanel,page,true);
    view.prevButton.disabled=index===0;
    view.nextButton.disabled=!!page.action;
    view.nextButton.className='primary'+(page.action?'':' action');
    if(page.action&&page.instruction)view.nextButton.setAttribute('aria-describedby','lesson-action-instruction');
    else view.nextButton.removeAttribute('aria-describedby');
    view.progress.setAttribute('aria-valuenow',String(index+1));
    view.progress.setAttribute('aria-valuetext','Page '+(index+1)+' of '+active.pages.length);
    view.fill.style.width=((index+1)/active.pages.length*100)+'%';
    view.position.textContent='Chapter '+active.id+': '+active.title+'. Page '+(index+1)+' of '+active.pages.length+'.';
    if(fresh){
      main.append(view.layout);watchLessonLayout(view);
    }else{
      if(!page.action&&!view.page.action&&page.scene===view.page.scene&&['menu','dashboard'].includes(page.scene)){
        updateReviewScene(view.scene,page);
      }else if(page!==view.page){
        if(active.catVideo&&view.scene.catVideoWindow){
          renderScene(page,view.scene);
        }else{
          view.scene.demo?.dispose();
          const scene=renderScene(page);view.content.replaceChild(scene,view.scene);view.scene=scene;
        }
      }
      view.page=page;view.checkLayout?.();
    }
    view.scene.demo?.resume();
    window.scrollTo(0,0);heading.focus();narrate(page,omitTitle);
  }
  function complete(){
    const chapter=active;
    if(!saved.completed.includes(chapter.id))saved.completed.push(chapter.id);
    saved.checkpoint=null;
    // Every chapter returns directly to selection. The card's Complete
    // label is the confirmation; no separate completion notification.
    showMenu();save();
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


