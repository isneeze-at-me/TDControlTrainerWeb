const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
class Element {
  constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.listeners={};this.style={};this.textContent='';this.disabled=false;if(tag==='video'){this.paused=true;this.play=()=>{this.paused=false;};this.pause=()=>{this.paused=true;};this.load=()=>{this.released=true;};}}
  append(...nodes){this.children.push(...nodes);}
  replaceChildren(...nodes){this.children=nodes;}
  cloneNode(deep=false){const n=new Element(this.tag);n.className=this.className;n.attrs={...this.attrs};n.style={...this.style};n.textContent=this.textContent;if(deep)n.children=this.children.map(c=>c.cloneNode(true));return n;}
  replaceChild(node,old){const i=this.children.indexOf(old);if(i<0)throw new Error("Missing child");this.children[i]=node;return old;}
  removeChild(node){const i=this.children.indexOf(node);if(i<0)throw new Error("Missing child");this.children.splice(i,1);return node;}
  removeAttribute(k){delete this.attrs[k];}
  addEventListener(event,handler){this.listeners[event]=handler;}
  setAttribute(k,v){this.attrs[k]=v;}
  focus(){this.focused=true;}
  showModal(){this.open=true;}
  close(){this.open=false;}
  querySelector(sel){return this.all().find(e=>sel.split(',').includes(e.tag));}
  all(){return [this,...this.children.flatMap(e=>e.all())];}
  click(){if(!this.disabled)this.listeners.click?.();}
}
const key='td-control-trainer-web-v1',choiceKey='td-control-trainer-storage-choice-v1';
function boot(storage=new Map([[choiceKey,'on']]),navigator={},extraChapters=0,layoutMode=null,voices=[{lang:'en-US',localService:true}],speechOptions={}){
  const ids=Object.fromEntries(['main','speech','save-progress','announcement'].map(id=>[id,new Element('div')]));
  const documentEvents={};
  const document={querySelector:s=>ids[s.slice(1)],createElement:t=>new Element(t),hidden:false,addEventListener:(name,fn)=>{documentEvents[name]=fn;}};
  const spoken=[],events={},cancelled=[],utterances=[],voiceListeners={};
  let voiceReads=0;
  const synthesis={cancel(){cancelled.push(true)},getVoices(){voiceReads++;if(speechOptions.throwVoices)throw new Error('unavailable');return voices;},speak(u){utterances.push(u);spoken.push(u.text);}};
  if(!speechOptions.noEvents){synthesis.addEventListener=(name,fn)=>{voiceListeners[name]=fn};synthesis.onvoiceschanged=null;}
  const window={navigator,speechSynthesis:speechOptions.noSynthesis?undefined:synthesis,addEventListener(name,fn){events[name]=fn},scrollTo(){}};
  let now=0,nextTimer=1;
  const timers=new Map();
  window.setTimeout=(fn,delay)=>{const id=nextTimer++;timers.set(id,{fn,at:now+delay});return id;};
  window.clearTimeout=id=>timers.delete(id);
  const tick=ms=>{
    const end=now+ms;
    while(true){
      const next=[...timers].filter(([,t])=>t.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];
      if(!next)break;
      now=next[1].at;timers.delete(next[0]);next[1].fn();
    }
    now=end;
  };
  const setHidden=hidden=>{document.hidden=hidden;documentEvents.visibilitychange?.();};
  if(layoutMode){
    window.matchMedia=query=>({get matches(){return query.includes('prefers-reduced-motion')?!!layoutMode.reduced:layoutMode.narrow}});
    window.innerHeight=800;
    const create=document.createElement;
    document.createElement=tag=>{const e=create(tag);e.getBoundingClientRect=()=>({top:0,bottom:0,width:e.className==='desktop'?layoutMode.desktopWidth:undefined});e.clientHeight=100;e.scrollHeight=layoutMode.overflow?200:100;return e;};
  }
  const context=vm.createContext({window,document,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},SpeechSynthesisUtterance:class{constructor(text){this.text=text;}}});
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..','public','lessons.js'),'utf8'),context);
  for(let i=0;i<extraChapters;i++)window.TRAINER_CHAPTERS.push({id:12+i,title:'Test Chapter '+(12+i),summary:'Pagination fixture',pages:[{title:'Test',body:'Test',scene:'practice'}]});
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..','public','app.js'),'utf8'),context);
  const nodes=()=>ids.main.all();
  return {document,ids,spoken,cancelled,utterances,tick,setHidden,timerCount:()=>timers.size,voiceReads:()=>voiceReads,setVoices(list,emit=true){voices=list;if(emit)voiceListeners.voiceschanged?.();},storage,nodes,events,button:label=>nodes().find(e=>e.tag==='button'&&e.textContent===label),chapter:()=>nodes().find(e=>e.className==='chapter'&&!e.disabled),has:text=>nodes().some(e=>e.textContent===text),progress:()=>nodes().find(e=>e.className==='progress')?.attrs['aria-valuetext'],highlight:()=>nodes().filter(e=>e.className==='tool highlight')};
}
test('guided nine-page lesson, resume, narration and replay',()=>{
  let app=boot();
  assert.equal(app.nodes().filter(e=>e.className==='chapter').length,8);
  assert.equal(app.nodes().filter(e=>e.className==='chapter'&&e.disabled).length,0);
  app.chapter().click();
  assert.equal(app.progress(),'Page 1 of 9');
  assert(app.nodes().some(e=>e.className==='desktop'));
  const coach=app.nodes().find(e=>e.className==='coach');
  assert.equal(coach.children[0].className,'chapter-heading');
  assert.equal(coach.children[0].textContent,'Chapter 1: Off-Screen Menu');
  assert.equal(coach.children.at(-1).className,'progress');
  assert.equal(app.nodes().filter(e=>e.className==='coach-copy-page coach-measure').length,8);
  assert(app.nodes().filter(e=>e.className==='coach-copy-page coach-measure').every(e=>e.attrs['aria-hidden']==='true'));
  assert.equal(app.nodes().filter(e=>e.tag==='h1').length,1);
  assert(!app.has('Page 1 of 9'));
  assert.equal(app.nodes().filter(e=>e.className==='desktop-shortcut').length,4);
  assert(app.button('Restart Lesson'));
  assert(app.nodes().some(e=>e.className==='lesson-controls'));
  assert.equal(app.button('Next').disabled,true);
  app.button('Next').click();
  assert.equal(app.progress(),'Page 1 of 9');
  assert.match(app.spoken.at(-1),/Find the Off-Screen Menu\./);
  app.button('↓  Look Below the Screen').click();
  assert.equal(app.progress(),'Page 2 of 9');
  const icons=app.nodes().filter(e=>e.tag==='img'&&e.className==='glyph');
  assert.deepEqual(icons.map(e=>e.attrs.src),['help','keyboard','switcher','dashboard','pause','continuous'].map(id=>'assets/tdcontrol/'+id+'.svg?v=1'));
  for(const icon of icons){assert.equal(icon.attrs.alt,'');assert(fs.existsSync(path.join(__dirname,'..','public',icon.attrs.src.split('?')[0])));}
  app.button('Next').click();
  assert.equal(app.progress(),'Page 3 of 9');
  assert.equal(app.highlight()[0].attrs['aria-label'],'Help, highlighted');
  assert(app.nodes().some(e=>e.className==='taskbar'));
  app.button('Menu').click();
  app=boot(app.storage);
  app.chapter().click();
  assert.equal(app.progress(),'Page 3 of 9');
  app.button('Previous').click();
  assert.equal(app.progress(),'Page 2 of 9');
  app.button('Previous').click();
  assert.equal(app.button('Next').disabled,true);
  app.button('↓  Look Below the Screen').click();
  for(const [i,label] of ['Help','Keyboard','Switcher','Dashboard','Pause Gaze','Continuous Mode'].entries()){
    app.button('Next').click();
    assert.equal(app.progress(),'Page '+(i+3)+' of 9');
    assert.equal(app.highlight()[0].attrs['aria-label'],label+', highlighted');
  }
  app.button('Next').click();
  assert.equal(app.progress(),'Page 9 of 9');
  assert(app.has('When you’re done practicing, select Next to return to the main menu.'));
  assert.equal(app.nodes().filter(e=>e.className?.startsWith('tool')).length,0);
  app.button('Next').click();
  assert(app.has('Choose a chapter'));
  assert(app.has('Complete'));
  app=boot(app.storage);
  assert(app.has('Complete'));
  app.chapter().click();
  assert.equal(app.progress(),'Page 1 of 9');
  app.ids.speech.click();
  const count=app.spoken.length;
  app.button('↓  Look Below the Screen').click();
  assert.equal(app.spoken.length,count);
  app=boot(app.storage);
  assert.equal(app.ids.speech.textContent,'Speak: Off');
});
test('invalid saved checkpoint is ignored',()=>{
  const app=boot(new Map([[choiceKey,'on'],['td-control-trainer-web-v1','{"checkpoint":{"chapter":1,"page":999},"completed":[2,1,"1"]}']]));
  assert.equal(app.button('Continue · Off-Screen Menu'),undefined);
  assert(app.has('Complete'));
  assert.equal(app.chapter().attrs['data-complete'],'true');
});

test('mobile OS receives a notice, Windows tablet remains supported',()=>{
  for(const device of [
    {userAgent:'Mozilla/5.0 (Linux; Android 14)'},
    {userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)'},
    {userAgent:'Mozilla/5.0 (Macintosh; Intel Mac OS X)',platform:'MacIntel',maxTouchPoints:5}
  ]){
    const app=boot(new Map(),device);
    assert(app.has('Use a Windows computer or tablet'));
    assert.equal(app.chapter(),undefined);
    assert.equal(app.ids.speech.hidden,true);
  }
  assert(boot(new Map(),{userAgent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',platform:'Win32',maxTouchPoints:10}).chapter());
});

test('single expanded layout places all five navigation controls after the simulator',()=>{
  let app=boot(new Map([[choiceKey,'on'],['td-control-trainer-web-v1','{"speak":false,"maximized":false,"checkpoint":{"chapter":1,"page":1}}']]));
  app.chapter().click();
  assert.equal(app.ids.main.className,'lesson-view');
  assert.equal(app.progress(),'Page 2 of 9');
  const layout=app.nodes().find(e=>e.className==='lesson-grid');
  assert.deepEqual(layout.children.map(e=>e.className),['lesson-content','lesson-controls']);
  const nav=app.nodes().find(e=>e.className==='navigation');
  assert.deepEqual(nav.children.map(e=>e.textContent),['Previous','Next','Restart Lesson','Menu','Speak: Off']);
  assert.equal(app.button('Maximize Simulator'),undefined);
  assert.equal(app.button('Restore Layout'),undefined);
  app.button('Next').click();
  assert.equal(app.progress(),'Page 3 of 9');
  app.button('Menu').click();
  app=boot(app.storage);
  app.chapter().click();
  assert.equal(app.progress(),'Page 3 of 9');
  assert.equal(app.ids.main.className,'lesson-view');
});

test('chapter menu shows eight chapters per page with stable navigation and no Continue button',()=>{
  let app=boot();
  assert(app.has('Page 1 of 2'));
  assert(app.button('Previous').disabled);
  assert.equal(app.button('Next').disabled,false);
  assert.equal(app.nodes().filter(e=>e.className==='chapter').length,8);
  app.button('Next').click();
  assert.equal(app.nodes().filter(e=>e.className==='chapter').length,3);
  assert(app.has('Page 2 of 2'));
  assert(app.button('Next').disabled);
  app=boot(new Map([[choiceKey,'on']]),{},14);
  const cards=()=>app.nodes().filter(e=>e.className==='chapter');
  const labels=()=>cards().map(e=>e.children[0].children[1].textContent);
  assert.equal(cards().length,8);
  assert(app.has('Page 1 of 4'));
  assert(app.button('Previous').disabled);
  app.button('Next').click();
  assert.equal(cards().length,8);
  assert.equal(labels()[0],'9. Interaction Menu Details');
  assert(app.has('Page 2 of 4'));
  app.button('Next').click();
  assert.equal(cards().length,8);
  assert.equal(labels()[0],'17. Test Chapter 17');
  app.button('Next').click();
  assert.equal(cards().length,1);
  assert.equal(labels()[0],'25. Test Chapter 25');
  assert(app.has('Page 4 of 4'));
  assert(app.button('Next').disabled);
  app.button('Previous').click();
  cards()[0].click();
  assert(app.has('Chapter 17: Test Chapter 17'));
  app.button('Menu').click();
  assert(app.has('Page 3 of 4'));
  app=boot(app.storage,{},14);
  assert(app.has('Page 3 of 4'));
  assert.equal(app.button('Continue · Test Chapter 17'),undefined);
  app.chapter().click();
  assert(app.has('Chapter 17: Test Chapter 17'));
  app.button('Next').click();
  assert(app.has('Complete'));
  assert.equal(app.chapter().attrs['data-complete'],'true');
});

test('every chapter has one decorative icon, including later menu pages',()=>{
  const app=boot();
  const sources=[];
  for(let page=0;page<2;page++){
    for(const card of app.nodes().filter(e=>e.className==='chapter')){
      const icons=card.all().filter(e=>e.className==='chapter-icon');
      assert.equal(icons.length,1);
      assert.equal(icons[0].attrs.alt,'');
      assert.equal(icons[0].attrs['aria-hidden'],'true');
      const src=icons[0].attrs.src;
      assert(src.startsWith('data:image/svg+xml,') || fs.existsSync(path.join(__dirname,'..','public',src.split('?')[0])));
      sources.push(src);
    }
    if(page===0)app.button('Next').click();
  }
  assert.equal(new Set(sources).size,11);
});


test('Chapter 2 starts with two guided simulation actions before Dashboard review',()=>{
  let app=boot();
  const openChapter=()=>app.nodes().find(e=>e.className==='chapter'&&e.children[0].children[1].textContent==='2. Dashboard').click();
  openChapter();
  assert.equal(app.progress(),'Page 1 of 14');
  assert.equal(app.button('Next').disabled,true);
  assert.equal(app.nodes().filter(e=>e.className==='tool').length,0);
  app.button('Next').click();
  assert.equal(app.progress(),'Page 1 of 14');
  app.button('↓  Look Below the Screen').click();
  assert.equal(app.progress(),'Page 2 of 14');
  assert.equal(app.button('Next').disabled,true);
  const action=app.nodes().find(e=>e.className==='tool tool-action action');
  assert.equal(action.attrs['aria-label'],'Dashboard');
  assert.equal(app.nodes().filter(e=>e.className?.startsWith('tool')&&e.tag==='button').length,1);
  app.button('Next').click();
  assert.equal(app.progress(),'Page 2 of 14');
  action.click();
  assert.equal(app.progress(),'Page 3 of 14');
  assert.equal(app.nodes().filter(e=>e.className==='dashboard-tool').length,10);
  assert.equal(app.nodes().filter(e=>e.className==='dashboard-tool highlight').length,0);
  for (const icon of app.nodes().filter(e=>e.className==='glyph')) {
    assert(fs.existsSync(path.join(__dirname,'..','public',icon.attrs.src.split('?')[0])));
    assert.equal(icon.attrs.alt,'');
  }
  const names=['Copy','Cut','Paste','Quick Calibration','Notepad','Settings','Sleep','Help','Exit or Restart','Close'];
  for (const [i,name] of names.entries()){
    app.button('Next').click();
    assert.equal(app.progress(),'Page '+(i+4)+' of 14');
    const selected=app.nodes().filter(e=>e.className==='dashboard-tool highlight');
    assert.equal(selected.length,1);
    assert.equal(selected[0].attrs['aria-label'],name+', highlighted');
    const heading=app.nodes().find(e=>e.tag==='h1');
    assert.equal(heading.attrs['data-warning'],['Sleep','Exit or Restart'].includes(name)?'true':undefined);
    if(['Sleep','Exit or Restart'].includes(name)){
      assert.equal(heading.attrs['aria-label'],name);
      assert.equal(heading.children[0].className,'warning-icon');
      assert.equal(heading.children[0].attrs['aria-hidden'],'true');
      assert(app.spoken.at(-1).startsWith(name+'.'));
    }
    assert.equal(app.nodes().filter(e=>e.className?.startsWith('dashboard-tool')&&e.tag==='button').length,0);
  }
  app.button('Previous').click();
  assert.equal(app.progress(),'Page 12 of 14');
  app.button('Menu').click();
  app=boot(app.storage);
  openChapter();
  assert.equal(app.progress(),'Page 12 of 14');
  app.button('Next').click();
  app.button('Next').click();
  assert.equal(app.progress(),'Page 14 of 14');
  assert(app.has('When you’re done practicing, select Next to return to the main menu.'));
  assert.equal(app.nodes().filter(e=>e.className==='dashboard-review').length,0);
  assert.match(app.spoken.at(-1),/select Next to return to the main menu/);
  assert.doesNotMatch(app.spoken.at(-1),/use Close, not Exit or Restart/);
  app.button('Next').click();
  assert(app.has('Choose a chapter'));
  const chapter=app.nodes().find(e=>e.className==='chapter'&&e.children[0].children[1].textContent==='2. Dashboard');
  assert.equal(chapter.attrs['data-complete'],'true');
  chapter.click();
  assert.equal(app.progress(),'Page 1 of 14');
  assert.equal(app.button('Next').disabled,true);
});


test('saving defaults to on and turning it off persists across reloads',()=>{
  const storage=new Map([['unrelated','keep']]);
  let app=boot(storage);
  const toggle=()=>app.ids['save-progress'];
  assert.equal(toggle().textContent,'Save Progress: On');
  assert.equal(toggle().attrs['aria-pressed'],'true');
  app.ids.speech.click();
  app.chapter().click();
  app.button('↓  Look Below the Screen').click();
  app.button('Menu').click();
  assert.equal(JSON.parse(storage.get(key)).checkpoint.page,1);
  app=boot(storage);
  assert(app.has('In progress'));
  assert.equal(app.ids.speech.textContent,'Speak: Off');
  toggle().click();
  assert.equal(toggle().textContent,'Save Progress: Off');
  assert.equal(toggle().attrs['aria-pressed'],'false');
  assert(!storage.has(key));
  assert.equal(storage.get(choiceKey),'off');
  assert.equal(storage.get('unrelated'),'keep');
  assert(app.has('In progress'));
  app.chapter().click();
  assert.equal(app.progress(),'Page 2 of 9');
  app.button('Menu').click();
  assert(!storage.has(key));
  app=boot(storage);
  assert.equal(toggle().textContent,'Save Progress: Off');
  assert(!app.has('In progress'));
  assert.equal(app.ids.speech.textContent,'Speak: On');
  app.chapter().click();
  app.button('↓  Look Below the Screen').click();
  app.button('Menu').click();
  toggle().click();
  assert.equal(toggle().textContent,'Save Progress: On');
  assert.equal(storage.get(choiceKey),'on');
  assert.equal(JSON.parse(storage.get(key)).checkpoint.page,1);
});

test('off preference prevents reading old data and privacy reset prevents recreating saved progress',()=>{
  const legacy=JSON.stringify({speak:false,checkpoint:{chapter:1,page:2},completed:[]});
  const storage=new Map([[key,legacy],[choiceKey,'off']]);
  const get=storage.get.bind(storage);
  const reads=[];
  storage.get=k=>{reads.push(k);return get(k)};
  let app=boot(storage);
  assert(!app.has('In progress'));
  assert(!reads.includes(key));
  app.ids['save-progress'].click();
  assert.equal(get(choiceKey),'on');
  storage.set(choiceKey,'off');storage.delete(key);
  app.chapter().click();
  assert(!storage.has(key));
  assert.equal(get(choiceKey),'off');
  assert.equal(app.ids['save-progress'].textContent,'Save Progress: Off');
});


test('narrow layout exposes large practice alternatives; returning to wide restores fixed layout',()=>{
  const mode={narrow:true};
  const app=boot(new Map(),{},0,mode);
  app.nodes().find(e=>e.className==='chapter'&&e.children[0].children[1].textContent==='2. Dashboard').click();
  assert.equal(app.ids.main.className,'lesson-view scroll-layout');
  app.button('Reveal Off-Screen Menu').click();
  assert.equal(app.progress(),'Page 2 of 14');
  app.button('Select Dashboard').click();
  assert.equal(app.progress(),'Page 3 of 14');
  assert.equal(app.nodes().filter(e=>e.className==='reflow-tools').length,1);
  mode.narrow=false;
  app.events.resize();
  assert.equal(app.ids.main.className,'lesson-view');
});

test('overflow triggers scrolling even on a wide viewport',()=>{
  const app=boot(new Map(),{},0,{narrow:false,overflow:true});
  app.chapter().click();
  assert.equal(app.ids.main.className,'lesson-view scroll-layout');
});


test('screen reader context, stable names, and lesson titles follow navigation',()=>{
  const app=boot();
  assert.equal(app.document.title,'TD Control Trainer');
  assert.equal(app.ids.speech.attrs['aria-label'],'Speak');
  assert.equal(app.ids['save-progress'].attrs['aria-label'],'Save Progress');
  app.chapter().click();
  const byId=id=>app.nodes().find(e=>e.attrs.id===id);
  assert.equal(byId('lesson-position').textContent,'Chapter 1: Off-Screen Menu. Page 1 of 9.');
  assert.equal(byId('lesson-title').attrs['aria-describedby'],'lesson-position lesson-action-instruction');
  assert.equal(app.button('Next').attrs['aria-describedby'],'lesson-action-instruction');
  assert(byId('lesson-title').focused);
  assert.equal(app.document.title,'Find the Off-Screen Menu | Chapter 1: Off-Screen Menu | TD Control Trainer');
  app.button('↓  Look Below the Screen').click();
  assert.equal(byId('lesson-position').textContent,'Chapter 1: Off-Screen Menu. Page 2 of 9.');
  assert.equal(byId('lesson-title').attrs['aria-describedby'],'lesson-position');
  app.button('Menu').click();
  assert.equal(app.document.title,'TD Control Trainer');
  assert(app.nodes().find(e=>e.tag==='h1').focused);
});

test('Escape stops narration, saves off preference, respects modified shortcuts and keeps lesson focus',()=>{
  const app=boot();
  app.chapter().click();
  const before=app.cancelled.length, spoken=app.spoken.length;
  let prevented=false;
  app.events.keydown({key:'Escape',ctrlKey:true,preventDefault(){prevented=true}});
  assert(!prevented);assert.equal(app.ids.speech.attrs['aria-pressed'],'true');
  app.events.keydown({key:'Escape',preventDefault(){prevented=true}});
  assert(prevented);assert(app.cancelled.length>before);
  assert.equal(app.ids.speech.attrs['aria-pressed'],'false');
  assert.equal(app.button('Speak: Off').attrs['aria-label'],'Speak');
  assert.equal(app.ids.announcement.textContent,'Lesson narration off.');
  assert.equal(JSON.parse(app.storage.get(key)).speak,false);
  assert.equal(app.progress(),'Page 1 of 9');
  app.button('↓  Look Below the Screen').click();
  assert.equal(app.spoken.length,spoken);
  assert.equal(app.ids.announcement.textContent,'');
  app.button('Menu').click();
  assert.equal(boot(app.storage).ids.speech.textContent,'Speak: Off');
});

test('missing local voice status clears on menu and does not use remote voice',()=>{
  const app=boot(new Map(),{},0,null,[{lang:'en-US',localService:false}]);
  app.chapter().click();
  assert.match(app.ids.announcement.textContent,/Local speech voice unavailable/);
  assert.equal(app.spoken.length,0);
  app.button('Menu').click();
  assert.equal(app.ids.announcement.textContent,'');
});


test('selection and review cues identify highlighted tools without affecting accessible names or narration',()=>{
  const app=boot();
  const cue=()=>app.nodes().find(e=>e.className==='simulation-cue');
  app.chapter().click();
  assert.equal(cue().textContent,'Select: Look Below the Screen');
  assert.equal(cue().attrs['aria-hidden'],'true');
  app.button('↓  Look Below the Screen').click();
  assert.equal(cue(),undefined);
  app.button('Next').click();
  assert.equal(cue().textContent,'Review: Help');
  assert.equal(app.highlight()[0].attrs['aria-label'],'Help, highlighted');
  assert.doesNotMatch(app.spoken.at(-1),/Review: Help/);
  app.button('Menu').click();
  app.nodes().find(e=>e.className==='chapter'&&e.children[0].children[1].textContent==='2. Dashboard').click();
  app.button('↓  Look Below the Screen').click();
  assert(app.has('Select: Dashboard'));
  app.nodes().find(e=>e.className==='tool tool-action action').click();
  assert.equal(cue(),undefined);
  app.button('Next').click();
  assert.equal(cue().textContent,'Review: Copy');
});

test('cramped simulator actions switch to the large equivalent even outside the narrow breakpoint',()=>{
  const app=boot(new Map(),{},0,{narrow:false,desktopWidth:340});
  app.chapter().click();
  assert.equal(app.ids.main.className,'lesson-view scroll-layout');
  assert(app.button('Reveal Off-Screen Menu'));
});


test('chapter shell, measurement panels, navigation and review icons are reused without stale lesson state',()=>{
  const app=boot();
  const find=cls=>app.nodes().find(e=>e.className===cls);
  const heading=()=>app.nodes().find(e=>e.tag==='h1');
  app.chapter().click();
  const shell=find('lesson-grid'),coach=find('coach'),nav=find('navigation'),copy=find('coach-copy');
  const hidden=copy.children[2],prev=app.button('Previous'),next=app.button('Next'),firstHeading=heading();
  const detachedAction=app.button('↓  Look Below the Screen');
  detachedAction.click();
  assert.equal(find('lesson-grid'),shell);
  assert.equal(find('coach'),coach);
  assert.equal(find('navigation'),nav);
  assert.equal(copy.children[2],hidden);
  assert.equal(app.button('Next'),next);
  assert.equal(app.button('Previous'),prev);
  assert.notEqual(heading(),firstHeading);
  assert(heading().focused);
  assert.equal(next.disabled,false);
  assert.equal(next.attrs['aria-describedby'],undefined);
  const desktop=find('desktop'),strip=find('tool-strip'),help=strip.children[0],keyboard=strip.children[1];
  next.click();
  assert.equal(find('desktop'),desktop);
  assert.equal(find('tool-strip'),strip);
  assert.equal(strip.children[0],help);
  assert.equal(help.className,'tool highlight');
  next.click();
  assert.equal(help.className,'tool');
  assert.equal(keyboard.className,'tool highlight');
  assert.equal(keyboard.attrs['aria-label'],'Keyboard, highlighted');
  prev.click();prev.click();
  assert.equal(find('desktop'),desktop);
  assert.equal(help.className,'tool');
  assert.equal(help.attrs['aria-label'],'Help');
  assert.equal(find('simulation-cue'),undefined);
  app.button('Restart Lesson').click();
  assert.equal(find('lesson-grid'),shell);
  assert.equal(app.progress(),'Page 1 of 9');
  assert.equal(next.disabled,true);
  assert.equal(next.attrs['aria-describedby'],'lesson-action-instruction');
  detachedAction.click(); // action from a discarded scene must not advance
  assert.equal(app.progress(),'Page 1 of 9');
  app.button('↓  Look Below the Screen').click();
  app.button('Menu').click();
  app.nodes().find(e=>e.className==='chapter'&&e.children[0].children[1].textContent==='2. Dashboard').click();
  assert.notEqual(find('lesson-grid'),shell);
  detachedAction.click();
  assert.equal(app.progress(),'Page 1 of 14');
});

test('dashboard preserves ten icon nodes through forward/backward review and clears highlights',()=>{
  const app=boot();
  app.nodes().find(e=>e.className==='chapter'&&e.children[0].children[1].textContent==='2. Dashboard').click();
  app.button('↓  Look Below the Screen').click();
  const action=app.nodes().find(e=>e.className==='tool tool-action action');
  action.click();
  const dashboard=app.nodes().find(e=>e.className==='dashboard-review');
  const tools=dashboard.children[0].children.slice();
  for(let i=0;i<10;i++){
    app.button('Next').click();
    assert.equal(app.nodes().find(e=>e.className==='dashboard-review'),dashboard);
    assert.deepEqual(dashboard.children[0].children,tools);
    assert.equal(tools.filter(e=>e.className==='dashboard-tool highlight').length,1);
  }
  for(let i=0;i<10;i++)app.button('Previous').click();
  assert.equal(app.progress(),'Page 3 of 14');
  assert.equal(tools.filter(e=>e.className==='dashboard-tool highlight').length,0);
  assert.equal(app.nodes().find(e=>e.className==='simulation-cue'),undefined);
  app.button('Previous').click();
  assert.equal(app.progress(),'Page 2 of 14');
  action.click();
  assert.equal(app.progress(),'Page 2 of 14');
});


test('delayed local English voices narrate only the latest pending page and cache selection',()=>{
  const app=boot(new Map(),{},0,null,[]);
  app.chapter().click();
  assert.equal(app.spoken.length,0);
  assert.match(app.ids.announcement.textContent,/Local speech voice unavailable/);
  app.button('↓  Look Below the Screen').click();
  assert.equal(app.progress(),'Page 2 of 9');
  const remote={lang:'en-US',localService:false},british={lang:'en-GB',localService:true},american={lang:'en-US',localService:true};
  app.setVoices([remote,british,american]);
  assert.equal(app.spoken.length,1);
  assert.match(app.spoken[0],/^Off-Screen Menu overview\./);
  assert.equal(app.utterances[0].voice,american);
  assert.equal(app.ids.announcement.textContent,'');
  const reads=app.voiceReads();
  app.button('Next').click();
  assert.equal(app.voiceReads(),reads);
  assert.equal(app.utterances.at(-1).voice,american);
  const count=app.spoken.length;
  app.setVoices([remote,british]);
  assert.equal(app.spoken.length,count);
  app.button('Next').click();
  assert.equal(app.utterances.at(-1).voice,british);
  assert.equal(app.voiceReads(),reads+1);
});

test('pending speech is canceled by Off, Escape, Menu, and pagehide',()=>{
  const local={lang:'en-US',localService:true};
  for(const stop of ['off','escape','menu','pagehide']){
    const app=boot(new Map(),{},0,null,[]);
    app.chapter().click();
    if(stop==='off')app.button('Speak: On').click();
    if(stop==='escape')app.events.keydown({key:'Escape',preventDefault(){}});
    if(stop==='menu')app.button('Menu').click();
    if(stop==='pagehide')app.events.pagehide();
    app.setVoices([local]);
    assert.equal(app.spoken.length,0,stop);
  }
});

test('voice changes do not retry remote, non-English or non-boolean-local voices',()=>{
  const app=boot(new Map(),{},0,null,[]);
  app.chapter().click();
  app.setVoices([{lang:'en-US',localService:false},{lang:'es-ES',localService:true},{lang:'en-US',localService:'true'}]);
  assert.equal(app.spoken.length,0);
  const eligible={lang:'en',localService:true};
  app.setVoices([eligible]);
  assert.equal(app.spoken.length,1);
  app.setVoices([eligible]);
  assert.equal(app.spoken.length,1);
});

test('voice errors invalidate cache, stale errors are ignored, and written lessons still work',()=>{
  const app=boot();
  app.chapter().click();
  const old=app.utterances.at(-1);
  app.button('↓  Look Below the Screen').click();
  const current=app.utterances.at(-1);
  old.onerror();
  assert.equal(app.ids.announcement.textContent,'');
  current.onerror();
  assert.match(app.ids.announcement.textContent,/Speech unavailable/);
  const reads=app.voiceReads();
  app.button('Next').click();
  assert.equal(app.voiceReads(),reads+1);
  assert(app.spoken.at(-1).startsWith('Help.'));
});

test('engines without voice-list events retry per lesson; unavailable API fails safely',()=>{
  const voice={lang:'en-CA',localService:true};
  const app=boot(new Map(),{},0,null,[],{noEvents:true});
  app.chapter().click();
  assert.equal(app.spoken.length,0);
  app.setVoices([voice]);
  assert.equal(app.spoken.length,0);
  app.button('↓  Look Below the Screen').click();
  assert.equal(app.utterances.at(-1).voice,voice);
  app.button('Next').click();
  assert.equal(app.voiceReads(),3);
  const absent=boot(new Map(),{},0,null,[],{noSynthesis:true});
  absent.chapter().click();
  assert.match(absent.ids.announcement.textContent,/Local speech voice unavailable/);
  absent.button('↓  Look Below the Screen').click();
  assert.equal(absent.progress(),'Page 2 of 9');
  const broken=boot(new Map(),{},0,null,[],{throwVoices:true});
  broken.chapter().click();
  assert.match(broken.ids.announcement.textContent,/Speech unavailable/);
});

test('Chapter 3 calibration lesson guides all 18 pages and requires four distinct corner targets',()=>{
  const app=boot();
  const open=()=>app.nodes().find(e=>e.className==='chapter'&&e.children[0].children[1].textContent==='3. Quick Calibrate').click();
  const next=()=>app.button('Next').click();
  open();assert.equal(app.progress(),'Page 1 of 18');
  next();assert(app.button('Next').disabled);
  app.nodes().find(e=>e.className==='tool tool-action action').click();
  assert.equal(app.progress(),'Page 3 of 18');
  assert(app.button('Next').disabled);
  app.nodes().find(e=>e.className==='dashboard-tool dashboard-action action').click();
  assert.equal(app.progress(),'Page 4 of 18');
  next();
  assert(app.has('Simulated: Too high.'));
  assert(!app.button('Show next example'));
  app.tick(2999);assert(app.has('Simulated: Too high.'));
  app.tick(1);assert(app.has('Simulated: Changing position…'));
  app.tick(800);assert(app.has('Simulated: Too low.'));
  next();assert(app.has('Simulated: Too close.'));
  app.tick(3800);assert(app.has('Simulated: Too far.'));
  next();next();next();next();
  assert(app.has('Simulated indicator: outside target 1 of 8.'));
  const field=app.nodes().find(e=>e.className==='accuracy-field');
  const controls=field.children.find(e=>e.className==='calibration-controls');
  assert(controls);
  assert.equal(field.attrs['aria-hidden'],undefined);
  assert.equal(controls.children[0].textContent,'Close');
  assert.equal(controls.children[1].className,'mini-track-status');
  assert.equal(controls.children[2].textContent,'Calibrate');
  assert(!app.button('Show next target'));
  app.tick(2000);assert(app.has('Simulated indicator: outside target 2 of 8.'));
  next();next();
  assert.equal(app.progress(),'Page 12 of 18');assert(app.button('Next').disabled);
  app.button('Calibrate').click();assert.equal(app.progress(),'Page 13 of 18');
  app.nodes().find(e=>e.className==='calibration-target action').click();
  assert.equal(app.progress(),'Page 14 of 18');
  const targets=app.nodes().filter(e=>e.className==='calibration-target action');
  assert.equal(targets.length,4);
  targets[2].click();targets[2].click();
  assert(app.has('1 of 4 targets selected.'));
  assert(targets[2].hidden);
  app.button('Select top left target').click();assert(targets[0].hidden);
  targets[3].click();next();assert.equal(app.progress(),'Page 14 of 18');
  targets[1].click();assert.equal(app.progress(),'Page 15 of 18');
  app.button('Previous').click();assert(app.has('0 of 4 targets selected.'));
  for(const node of app.nodes().filter(e=>e.className==='calibration-target action'))node.click();
  next();next();assert.equal(app.progress(),'Page 17 of 18');
  app.button('Close').click();assert.equal(app.progress(),'Page 18 of 18');
  next();assert(JSON.parse(app.storage.get(key)).completed.includes(3));
  open();assert.equal(app.progress(),'Page 1 of 18');
});

test('calibration autoplay pauses, resumes, loops, stops on hide/navigation and respects reduced motion',()=>{
  const app=boot();
  app.nodes().find(e=>e.className==='chapter'&&e.children[0].children[1].textContent==='3. Quick Calibrate').click();
  const next=()=>app.button('Next').click();
  next();app.nodes().find(e=>e.className==='tool tool-action action').click();
  app.nodes().find(e=>e.className==='dashboard-tool dashboard-action action').click();
  assert.equal(app.timerCount(),0);
  next();assert.equal(app.timerCount(),1);
  app.tick(3800);assert(app.has('Simulated: Too low.'));
  app.button('Pause').click();assert.equal(app.timerCount(),0);
  app.tick(20000);assert(app.has('Simulated: Too low.'));
  app.button('Play').click();app.tick(3800);assert(app.has('Simulated: Too far left.'));
  app.setHidden(true);assert.equal(app.timerCount(),0);
  app.tick(20000);assert(app.has('Simulated: Too far left.'));
  app.setHidden(false);app.tick(3800);assert(app.has('Simulated: Too far right.'));
  app.tick(3000);assert(app.has('Simulated: Good position.'));
  app.tick(3000);assert(app.has('Simulated: Too high.'));
  next();assert.equal(app.timerCount(),1);
  app.button('Menu').click();assert.equal(app.timerCount(),0);
  app.tick(20000);
  const reduced=boot(new Map(),{},0,{narrow:false,desktopWidth:800,reduced:true});
  reduced.nodes().find(e=>e.className==='chapter'&&e.children[0].children[1].textContent==='3. Quick Calibrate').click();
  reduced.button('Next').click();
  reduced.nodes().find(e=>e.className==='tool tool-action action').click();
  reduced.nodes().find(e=>e.className==='dashboard-tool dashboard-action action').click();
  reduced.button('Next').click();
  assert.equal(reduced.timerCount(),0);
  assert(reduced.button('Play'));
  reduced.button('Play').click();assert.equal(reduced.timerCount(),1);
  reduced.events.pagehide();assert.equal(reduced.timerCount(),0);
});

test('Chapter 4 guides pause, persistent simulated status, resume and completion with original assets',()=>{
  let app=boot();
  const open=()=>app.nodes().find(e=>e.className==='chapter'&&e.children[0].children[1].textContent==='4. Pause Gaze').click();
  const next=()=>app.button('Next').click();
  const line=()=>app.nodes().find(e=>e.className==='paused-gaze-line');
  open();assert.equal(app.progress(),'Page 1 of 9');assert(!line());
  next();next();assert.equal(app.progress(),'Page 3 of 9');
  assert(app.button('Next').disabled);
  next();assert.equal(app.progress(),'Page 3 of 9');
  app.button('↓  Look Below the Screen').click();
  assert.equal(app.progress(),'Page 4 of 9');
  const pause=app.nodes().find(e=>e.className==='tool tool-action action');
  assert.equal(pause.attrs['aria-label'],'Pause Gaze');
  assert.equal(pause.children[0].attrs.src,'assets/tdcontrol/pause.svg?v=1');
  assert(!line());assert(app.button('Next').disabled);
  pause.click();assert.equal(app.progress(),'Page 5 of 9');assert(line());
  assert.equal(line().attrs['aria-label'],'Orange bottom line: gaze is paused in the simulation');
  const flash=app.nodes().find(e=>e.className==='pause-flash');
  assert.equal(flash.attrs.src,'assets/tdcontrol/pause-accent.svg?v=1');
  assert.equal(flash.attrs['aria-hidden'],'true');
  assert.equal(app.timerCount(),0);
  next();assert.equal(app.progress(),'Page 6 of 9');assert(line());
  assert(!app.nodes().find(e=>e.className==='pause-flash'));
  assert(app.button('Next').disabled);
  // A stale pause control cannot bypass the required reveal.
  pause.click();assert.equal(app.progress(),'Page 6 of 9');
  app.button('Reveal Off-Screen Menu').click();
  assert.equal(app.progress(),'Page 7 of 9');assert(line());
  assert(app.button('Next').disabled);
  const resume=app.nodes().find(e=>e.className==='tool tool-action action resume-tool');
  assert.equal(resume.attrs['aria-label'],'Resume Gaze');
  assert.equal(resume.children[0].attrs.src,'assets/tdcontrol/resume.svg?v=1');
  for(const src of [flash.attrs.src,resume.children[0].attrs.src])assert(fs.existsSync(path.join(__dirname,'..','public',src.split('?')[0])));
  app=boot(app.storage);open();assert.equal(app.progress(),'Page 7 of 9');assert(line());
  app.button('Select Resume Gaze').click();assert.equal(app.progress(),'Page 8 of 9');assert(!line());
  const tipHeading=app.nodes().find(e=>e.attrs.id==='lesson-title');
  assert.equal(tipHeading.attrs['aria-label'],'Helpful Tip');
  assert.equal(tipHeading.children[0].className,'tip-icon');
  assert.equal(tipHeading.children[0].attrs['aria-hidden'],'true');
  assert.match(app.spoken.at(-1),/^Helpful Tip\. Want your battery to last longer\?/);
  app.button('Previous').click();assert(line());
  app.nodes().find(e=>e.className==='tool tool-action action resume-tool').click();assert(!line());
  next();assert.equal(app.progress(),'Page 9 of 9');assert(!line());
  next();assert(JSON.parse(app.storage.get(key)).completed.includes(4));assert(!line());
  open();assert.equal(app.progress(),'Page 1 of 9');assert(!line());
});

test('Chapter 4 keeps one local silent video through all pages and releases it on exit',()=>{
  const app=boot();
  const chapter=app.nodes().find(e=>e.className==='chapter'&&e.children[0].children[1].textContent==='4. Pause Gaze');
  chapter.click();
  const video=app.nodes().find(e=>e.tag==='video');
  const desktop=app.nodes().find(e=>e.className==='desktop');
  const player=app.nodes().find(e=>e.className==='cat-video-window');
  assert(video&&desktop.all().includes(video)&&player.all().includes(video));
  assert.equal(video.attrs.src,'assets/cat-demo.mp4?v=1');
  assert.equal(video.attrs.poster,'assets/cat-demo.webp?v=1');
  assert(video.muted&&video.loop&&video.playsInline);
  assert(!video.paused);
  assert.equal(app.timerCount(),0);
  for(const name of [video.attrs.src,video.attrs.poster])assert(fs.existsSync(path.join(__dirname,'..','public',name.split('?')[0])));
  const sameVideo=()=>{
    assert.equal(app.nodes().find(e=>e.tag==='video'),video);
    assert.equal(app.nodes().find(e=>e.className==='desktop'),desktop);
    assert.equal(app.nodes().find(e=>e.className==='cat-video-window'),player);
    assert(!video.released);
  };
  const next=()=>app.button('Next').click();
  const toggle=()=>app.nodes().find(e=>e.className==='cat-video-toggle').click();
  next();sameVideo();assert.equal(app.progress(),'Page 2 of 9');
  toggle();assert(video.paused);
  next();sameVideo();assert(video.paused);
  toggle();assert(!video.paused);
  app.setHidden(true);assert(video.paused);
  app.setHidden(false);assert(!video.paused);
  const reveal=app.button('↓  Look Below the Screen');
  reveal.click();sameVideo();
  app.nodes().find(e=>e.className==='tool tool-action action').click();sameVideo();assert(!video.paused);
  assert(app.nodes().find(e=>e.className==='paused-gaze-line'));
  next();sameVideo();assert.equal(app.progress(),'Page 6 of 9');
  reveal.click();assert.equal(app.progress(),'Page 6 of 9'); // stale action
  app.button('↓  Look Below the Screen').click();sameVideo();
  app.nodes().find(e=>e.className==='tool tool-action action resume-tool').click();sameVideo();
  assert(!app.nodes().find(e=>e.className==='paused-gaze-line'));assert(!video.paused);
  app.button('Previous').click();sameVideo();
  app.nodes().find(e=>e.className==='tool tool-action action resume-tool').click();sameVideo();
  next();sameVideo();assert.equal(app.progress(),'Page 9 of 9');
  next();assert(video.paused&&video.released);assert.equal(video.attrs.src,undefined);
  assert(!app.nodes().find(e=>e.tag==='video'));
  const reduced=boot(new Map(),{},0,{narrow:false,desktopWidth:800,reduced:true});
  reduced.nodes().find(e=>e.className==='chapter'&&e.children[0].children[1].textContent==='4. Pause Gaze').click();
  const reducedVideo=reduced.nodes().find(e=>e.tag==='video');
  assert(reducedVideo.paused);
  reduced.button('Next').click();
  assert.equal(reduced.nodes().find(e=>e.tag==='video'),reducedVideo);
  assert.equal(reduced.nodes().find(e=>e.className==='cat-video-toggle').attrs['aria-label'],'Play sample video');
  reduced.button('Menu').click();assert(reducedVideo.released);
});

test('Chapter 5 guides simulated sleep and wake without triggering a real power state',()=>{
  let app=boot();
  const open=()=>app.nodes().find(e=>e.className==='chapter'&&e.children[0].children[1].textContent==='5. Device Sleep').click();
  const next=()=>app.button('Next').click();
  const heading=()=>app.nodes().find(e=>e.attrs.id==='lesson-title');
  const screen=()=>app.nodes().find(e=>e.className==='sleep-screen');
  open();assert.equal(app.progress(),'Page 1 of 12');
  next();next();assert.equal(app.progress(),'Page 3 of 12');
  assert.equal(heading().children[0].className,'warning-icon');
  assert.equal(heading().children[0].attrs['aria-hidden'],'true');
  assert.match(app.spoken.at(-1),/^Important Information\./);
  assert.doesNotMatch(app.spoken.at(-1),/^Warning/);
  next();assert(app.button('Next').disabled);
  app.button('↓  Look Below the Screen').click();
  assert.equal(app.progress(),'Page 5 of 12');
  app.nodes().find(e=>e.className==='tool tool-action action').click();
  assert.equal(app.progress(),'Page 6 of 12');
  const moon=app.nodes().find(e=>e.className==='dashboard-tool dashboard-action action');
  assert.equal(moon.attrs['aria-label'],'Sleep');
  assert.equal(moon.children[0].children[0].attrs.src,'assets/tdcontrol/sleep.svg?v=1');
  assert(app.button('Next').disabled);
  moon.click();assert.equal(app.progress(),'Page 7 of 12');
  const modal=app.nodes().find(e=>e.className==='sleep-dialog');
  assert(modal);assert.equal(modal.attrs['aria-label'],'Simulated Sleep confirmation');
  const behind=app.nodes().find(e=>e.className==='dashboard-review');
  assert.equal(behind.attrs['aria-hidden'],'true');
  assert.equal(behind.attrs.inert,'');
  assert(app.button('Sleep').disabled&&app.button('Cancel').disabled);
  app.button('Cancel').click();app.button('Sleep').click();assert.equal(app.progress(),'Page 7 of 12');
  next();assert.equal(app.progress(),'Page 8 of 12');
  assert(app.button('Next').disabled&&app.button('Cancel').disabled);
  app.button('Cancel').click();next();moon.click();assert.equal(app.progress(),'Page 8 of 12');
  app.button('Sleep').click();assert.equal(app.progress(),'Page 9 of 12');
  assert.equal(screen().attrs.role,'img');
  assert.equal(screen().children.length,0);
  assert.equal(app.timerCount(),0);
  next();assert.equal(app.progress(),'Page 10 of 12');assert(app.button('Next').disabled);
  app=boot(app.storage);open();assert.equal(app.progress(),'Page 10 of 12');
  const wake=app.nodes().find(e=>e.className==='wake-button action');
  assert.equal(wake.attrs['aria-label'],'Simulated power button');
  app.button('Select simulated power button').click();
  assert.equal(app.progress(),'Page 11 of 12');assert(!screen());
  assert.equal(heading().children[0].className,'tip-icon');
  next();assert.equal(app.progress(),'Page 12 of 12');assert.equal(heading().children[0].className,'warning-icon');
  assert.match(app.spoken.at(-1),/Choose Cancel, not Sleep/);
  assert.match(app.spoken.at(-1),/skip this practice/);
  next();assert(JSON.parse(app.storage.get(key)).completed.includes(5));
  open();assert.equal(app.progress(),'Page 1 of 12');
});

test('Chapter 6 has 26 guided keyboard pages, local practice and completion',()=>{
  const app=boot();
  app.nodes().find(e=>e.className==='chapter'&&e.children[0].children[1].textContent==='6. Keyboard').click();
  assert.equal(app.progress(),'Page 1 of 26');
  const next=()=>app.button('Next').click();
  const expected=()=>app.nodes().find(e=>(e.className||'').split(' ').includes('keyboard-expected'));
  const output=()=>app.nodes().find(e=>e.className==='keyboard-text');
  const select=key=>{assert.equal(expected().attrs['aria-label'],key);expected().click();};
  const layout=()=>app.nodes().find(e=>e.className==='keyboard-board');
  const panel=()=>app.nodes().find(e=>e.className==='keyboard-practice');
  const keyRows=()=>layout().children.map(row=>row.children.map(e=>e.attrs['data-key']||'Spacer'));
  next();app.button('↓  Look Below the Screen').click();
  app.nodes().find(e=>e.className==='tool tool-action action').click();
  assert.equal(app.progress(),'Page 4 of 26');
  assert.deepEqual(keyRows(),[
    ['Tab','Spacer','Delete Word','Prediction1','Prediction2','Prediction3','Backspace','Symbols','Numbers'],
    ['Caps Lock',...'qwertyuiop?'],['Shift',...'asdfghjkl.,'],
    ['Ctrl',...'zxcv','Space',...'bnm','Enter']
  ]);
  for (const row of layout().children) assert.equal(row.children.reduce((sum,n)=>sum+Number(n.style.gridColumn.split(' ')[1]),0),12);
  assert(!app.nodes().some(e=>e.className==='keyboard-context'));
  next();assert.equal(app.progress(),'Page 5 of 26');
  next();assert.equal(app.progress(),'Page 5 of 26');
  select('c');assert.match(output().textContent,/^c▏$/);
  assert(app.button('Next').disabled);
  select('a');select('t');assert.equal(output().textContent,'cat▏');
  assert(!app.button('Next').disabled);next();
  select('Space');assert.equal(output().textContent,'hello ▏');
  select('Enter');assert.equal(output().textContent,'hello \n▏');next();
  select('Backspace');assert.equal(output().textContent,'cat▏');next();
  select('Delete Word');assert.equal(output().textContent,'Hello ▏');next();
  select('Shift');select('A');select('Caps Lock');select('B');select('Caps Lock');assert.equal(output().textContent,'AB▏');next();
  assert.equal(app.nodes().find(e=>e.attrs['data-key']==='Prediction3').attrs['aria-label'],'hey');
  next();select('h');select('e');select('hey');assert.equal(output().textContent,'hey ▏');next();
  select('123.!');assert.equal(layout().attrs['aria-label'],'numbers keyboard');
  select('1');select('2');select('3');assert.equal(output().textContent,'123▏');next();
  select('Additional characters');assert.equal(layout().attrs['aria-label'],'symbols keyboard');
  select('F1..F12');assert.equal(layout().attrs['aria-label'],'function keyboard');
  for(const row of layout().children)assert.equal(row.children.reduce((sum,n)=>sum+Number(n.style.gridColumn.split(' ')[1]),0),12);
  select('ABC');select('Look Below the Screen');
  assert.equal(app.nodes().find(e=>e.attrs['data-key']==='Help').attrs['data-review'],'true');next();
  assert.equal(panel().attrs['data-trace'],'true');select('Hide/Show Trace');assert.equal(panel().attrs['data-trace'],'false');next();
  assert.equal(app.nodes().find(e=>e.attrs['data-key']==='Notepad').attrs['data-review'],'true');next();
  select('Switch Side');assert.equal(panel().attrs['data-moved'],'true');next();
  select('Resize');assert.equal(panel().attrs['data-resized'],'true');next();
  select('Pause Gaze');assert.equal(panel().attrs['data-paused'],'true');
  assert.equal(app.nodes().find(e=>e.className==='keyboard-context').attrs.hidden,'');
  select('Resume Gaze');next();
  assert.equal(app.nodes().find(e=>e.attrs['data-key']==='Change Language').attrs['data-review'],'true');next();
  select('Close Keyboard');assert.equal(panel().attrs.hidden,'');next();
  assert.equal(app.progress(),'Page 26 of 26');
  assert(!app.nodes().some(e=>e.className==='keyboard-practice'));
  next();const saved=JSON.parse(app.storage.get(key));
  assert(saved.completed.includes(6));assert(!JSON.stringify(saved).includes('Hello'));assert(!JSON.stringify(saved).includes('cat'));
});

test('Chapter 6 resumes an exercise without saving typed text, and adapts to small screens',()=>{
  const app=boot(undefined,{},0,{narrow:false,desktopWidth:500});
  app.nodes().find(e=>e.className==='chapter'&&e.children[0].children[1].textContent==='6. Keyboard').click();
  app.button('Next').click();app.button('↓  Look Below the Screen').click();
  app.button('Select Keyboard').click();app.button('Next').click();
  assert(app.ids.main.className.includes('scroll-layout'));
  app.button('Select C').click();assert(app.button('Select A'));
  assert(!app.storage.get(key).includes('practiceText'));
  app.button('Menu').click();
  const resumed=boot(app.storage);
  resumed.nodes().find(e=>e.className==='chapter'&&e.children[0].children[1].textContent==='6. Keyboard').click();
  assert.equal(resumed.progress(),'Page 5 of 26');assert.equal(resumed.nodes().find(e=>e.className==='keyboard-text').textContent,'▏');
  assert(resumed.button('Select C'));
});

test('Chapter 6 migrates the prior web order once without losing completed chapters',()=>{
  const store=new Map([[choiceKey,'on'],[key,JSON.stringify({speak:false,checkpoint:{chapter:6,page:17},completed:[1,2,3]})]]);
  const app=boot(store);
  app.nodes().find(e=>e.className==='chapter'&&e.children[0].children[1].textContent==='6. Keyboard').click();
  assert.equal(app.progress(),'Page 16 of 26');
  assert.equal(app.nodes().find(e=>e.tag==='h1').textContent,'Return to Letters');
  assert.deepEqual(JSON.parse(store.get(key)).checkpoint,{chapter:6,page:15,revision:2});
  const migrated=boot(store);
  migrated.nodes().find(e=>e.className==='chapter'&&e.children[0].children[1].textContent==='6. Keyboard').click();
  assert.equal(migrated.progress(),'Page 16 of 26');
  assert.deepEqual(JSON.parse(store.get(key)).completed,[1,2,3]);
});

test('every playable chapter finishes directly at the menu without a completion notification',()=>{
  const lessonContext=vm.createContext({window:{}});
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..','public','lessons.js'),'utf8'),lessonContext);
  for(const chapter of lessonContext.window.TRAINER_CHAPTERS.filter(c=>c.pages)){
    for(const speak of [true,false]){
      const store=new Map([[choiceKey,'on'],[key,JSON.stringify({speak,checkpoint:{chapter:chapter.id,page:chapter.pages.length-1,revision:2},completed:[]})]]);
      const app=boot(store);
      const card=app.nodes().find(e=>e.className==='chapter'&&e.children[0].children[1].textContent===chapter.id+'. '+chapter.title);
      card.click();
      assert.equal(app.progress(),'Page '+chapter.pages.length+' of '+chapter.pages.length);
      const count=app.spoken.length;
      app.button('Next').click();
      assert.equal(app.ids.main.className,'menu-view');
      assert(app.has('Choose a chapter'));
      assert.equal(app.ids.announcement.textContent,'');
      assert.equal(app.spoken.length,count);
      assert(!app.nodes().some(e=>e.tag==='dialog'||e.attrs.role==='alertdialog'));
      const finished=app.nodes().find(e=>e.className==='chapter'&&e.children[0].children[1].textContent===chapter.id+'. '+chapter.title);
      assert.equal(finished.attrs['data-complete'],'true');
      assert.deepEqual(JSON.parse(store.get(key)).completed,[chapter.id]);
      assert.equal(JSON.parse(store.get(key)).checkpoint,null);
    }
  }
});

test('Chapter 7 follows the desktop Switcher lesson, window stacking and favorite-edit sequence',()=>{
  let app=boot();
  const start=()=>app.nodes().find(e=>e.className==='chapter'&&e.children[0].children[1].textContent==='7. Switcher').click();
  const next=()=>app.button('Next').click();
  const reveal=()=>app.button('↓  Look Below the Screen').click();
  const menu=()=>app.nodes().find(e=>e.className==='tool tool-action action').click();
  const targets=()=>app.nodes().filter(e=>(e.className||'').split(' ').includes('switcher-action'));
  const select=label=>{
    assert.equal(targets().length,1);assert.equal(targets()[0].attrs['aria-label'],label);
    assert(app.button('Next').disabled);targets()[0].click();
  };
  const windows=()=>app.nodes().filter(e=>(e.className||'').split(' ').includes('switcher-window')).map(n=>[n.attrs['data-app'],n.attrs['data-front']]);
  const apps=()=>app.nodes().filter(e=>e.className==='switcher-app').map(n=>n.attrs['data-app']);
  const empty=()=>app.nodes().filter(e=>e.attrs['data-position']);
  const favorites=['TD Control','TD Talk','TD Phone','TD Browse','Communicator 5','TD Snap','Snap Scene'];
  start();assert.equal(app.progress(),'Page 1 of 22');
  assert.deepEqual(windows(),[['File Explorer','true']]);
  next();reveal();menu();
  assert.equal(app.progress(),'Page 4 of 22');assert.deepEqual(apps(),favorites);
  select('TD Talk');assert.deepEqual(windows(),[['File Explorer','false'],['TD Talk','true']]);
  next();reveal();menu();select('Open');
  assert.deepEqual(apps(),['TD Talk','Microsoft Edge','File Explorer']);
  select('File Explorer');assert.deepEqual(windows(),[['TD Talk','false'],['File Explorer','true']]);
  reveal();menu();select('Edit');
  assert.equal(empty().length,8);assert.equal(empty()[0].attrs['data-position'],'8');
  assert.equal(empty()[0].children[0].attrs.src,'assets/tdcontrol/switcher-plus.svg?v=1');
  select('Add favorite at position 8');
  assert.equal(app.progress(),'Page 14 of 22');
  assert.equal(app.nodes().filter(e=>e.className?.startsWith('switcher-tab')).length,0);
  assert.deepEqual(apps(),[...favorites,'Microsoft Edge','File Explorer']);
  next();select('File Explorer');
  assert.deepEqual(apps(),[...favorites,'File Explorer']);assert.equal(empty().length,7);
  select('Done');select('Edit');
  const remove=targets()[0];assert.equal(remove.children[0].attrs.src,'assets/tdcontrol/switcher-minus.svg?v=1');
  select('Remove File Explorer from Favorites');
  assert.equal(app.progress(),'Page 19 of 22');
  assert.equal(app.nodes().find(e=>e.className==='switcher-panel-content').attrs.inert,'');
  assert.equal(app.nodes().find(e=>e.className==='switcher-panel-content').attrs['aria-hidden'],'true');
  remove.click();assert.equal(app.progress(),'Page 19 of 22');
  // Reload and go back: the exercise state is derived from its page.
  app.button('Menu').click();app=boot(app.storage);start();
  assert.equal(app.progress(),'Page 19 of 22');
  app.button('Previous').click();assert.equal(app.progress(),'Page 18 of 22');assert.deepEqual(apps(),[...favorites,'File Explorer']);
  select('Remove File Explorer from Favorites');select('Remove');
  assert.deepEqual(apps(),favorites);assert.equal(empty().length,8);
  select('Done');select('Close');
  assert.equal(app.progress(),'Page 22 of 22');assert.deepEqual(windows(),[['TD Talk','false'],['File Explorer','true']]);
  next();assert.equal(app.ids.main.className,'menu-view');assert.equal(app.ids.announcement.textContent,'');
  assert(JSON.parse(app.storage.get(key)).completed.includes(7));
  assert(!JSON.stringify(JSON.parse(app.storage.get(key))).includes('File Explorer'));
});

test('Switcher exposes a large reflow action on a compact screen and ignores stale controls',()=>{
  const app=boot(undefined,{},0,{narrow:false,desktopWidth:500});
  app.nodes().find(e=>e.className==='chapter'&&e.children[0].children[1].textContent==='7. Switcher').click();
  app.button('Next').click();app.button('↓  Look Below the Screen').click();app.button('Select Switcher').click();
  assert(app.ids.main.className.includes('scroll-layout'));
  const tile=app.nodes().find(e=>e.className?.includes('switcher-action'));
  app.button('Select TD Talk').click();
  assert.equal(app.progress(),'Page 5 of 22');
  tile.click();assert.equal(app.progress(),'Page 5 of 22');
});

test('Chapter 8 ports all eleven desktop mode lessons with automatic source-timed stages',()=>{
  const app=boot();
  app.ids.speech.click();
  app.nodes().find(e=>e.className==='chapter'&&e.children[0].children[1].textContent==='8. Interaction Modes').click();
  const next=()=>app.button('Next').click();
  const caption=()=>app.nodes().find(e=>e.className==='mode-caption').textContent;
  const icon=id=>app.nodes().find(e=>e.attrs['data-icon']===id);
  const find=cls=>app.nodes().find(e=>e.className===cls);
  const demo=()=>find('mode-demo');
  assert.equal(app.progress(),'Page 1 of 11');assert.equal(app.nodes().filter(e=>e.className==='mode-overview-row').length,6);
  next();assert(app.has('Example: only Continuous Mode enabled'));assert.equal(app.highlight().length,1);assert.equal(app.highlight()[0].attrs['aria-label'],'Continuous Mode, highlighted');
  next();assert.equal(demo().attrs['data-mode'],'interaction');
  assert.match(caption(),/Step 1/);assert.equal(app.timerCount(),1);
  assert(icon('mode-activator').hidden);
  const trace=find('mode-trace mode-gold-trace'),initialX=trace.style.left;
  app.tick(800);assert.notEqual(trace.style.left,initialX);
  app.tick(1900);assert.match(caption(),/Step 2/);assert(!icon('mode-activator').hidden);
  app.tick(2400);assert.match(caption(),/Step 3/);assert(!find('mode-interaction-menu').hidden);
  assert.equal(find('mode-background').attrs['data-blur'],'true');
  assert(app.nodes().some(e=>e.attrs['data-icon']==='mode-fine-tune'));
  app.tick(3000);assert.equal(icon('mode-double-click').attrs['data-selected'],'true');
  app.tick(2100);assert.match(caption(),/performed/);
  app.tick(2100);assert.match(caption(),/Step 1/);
  assert.equal(app.timerCount(),1);
  next();assert.equal(demo().attrs['data-mode'],'continuous');assert(icon('mode-left-click').hidden);
  app.tick(2100);assert(!icon('mode-left-click').hidden);
  app.tick(2500);assert(icon('mode-left-click').hidden);assert(!find('mode-file-selection').hidden);
  next();assert.equal(demo().attrs['data-mode'],'repeat');
  assert(!app.nodes().some(e=>e.className==='mode-icon'));app.tick(2700);assert(find('mode-trace').hidden);
  app.tick(5600);assert.match(caption(),/dwell-interactive/);assert(!find('mode-trace').hidden);
  next();assert.equal(demo().attrs['data-mode'],'drawing');
  app.tick(4200);assert(!find('mode-draw-ring').hidden);assert(!find('mode-draw-ring mode-inner-ring').hidden);
  assert(!icon('close').hidden);
  app.tick(2000);assert(parseFloat(find('mode-drawn-line').style.width)>0);
  app.tick(4900);assert(icon('close').hidden);assert.match(caption(),/line is complete/);
  next();assert.equal(demo().attrs['data-mode'],'gamepad');
  assert.equal(app.nodes().filter(e=>e.className==='mode-gamepad-icon').length,18);
  app.tick(5500);assert.equal(icon('mode-xbox-dpad-up').attrs['data-selected'],'true');
  app.tick(4000);assert.equal(icon('mode-xbox-a').attrs['data-selected'],'true');
  next();assert.equal(app.timerCount(),0);assert(find('mode-overlays-overview'));
  assert.equal(app.nodes().filter(e=>e.className==='mode-overlays-row').length,3);
  assert(app.has('Available on TD I-Series devices only'));assert(app.has('Illustration only — not the actual overlay.'));
  const steps=app.nodes().filter(e=>e.className==='mode-overlays-row');
  assert.deepEqual(steps.map(e=>e.children[0].textContent),['1','2','3']);
  assert.deepEqual(steps.map(e=>e.children[1].textContent),['Open an app','Choose its overlay','Look at a hotspot']);
  assert(app.has('Other examples: full-screen YouTube and Tetr.io.'));
  next();assert(!demo());next();next();assert.equal(app.progress(),'Page 11 of 11');
  next();assert.equal(app.ids.main.className,'menu-view');assert.equal(app.ids.announcement.textContent,'');
  assert(JSON.parse(app.storage.get(key)).completed.includes(8));
});

test('Mode animation pauses, honors reduced motion, suspends hidden tabs and releases stale timers',()=>{
  const open=app=>{app.nodes().find(e=>e.className==='chapter'&&e.children[0].children[1].textContent==='8. Interaction Modes').click();app.button('Next').click();app.button('Next').click();};
  const app=boot();open(app);
  const caption=()=>app.nodes().find(e=>e.className==='mode-caption').textContent;
  const initial=caption();app.button('Pause').click();assert.equal(app.timerCount(),0);app.tick(6000);assert.equal(caption(),initial);
  app.button('Play').click();assert.equal(app.timerCount(),1);app.tick(2800);assert.match(caption(),/Step 2/);
  app.setHidden(true);assert.equal(app.timerCount(),0);app.tick(5000);assert.match(caption(),/Step 2/);
  app.setHidden(false);assert.equal(app.timerCount(),1);
  app.button('Next').click();assert.equal(app.timerCount(),1);app.button('Menu').click();assert.equal(app.timerCount(),0);
  const reduced=boot(undefined,{},0,{reduced:true,narrow:false,desktopWidth:800});
  open(reduced);assert.equal(reduced.timerCount(),0);assert(reduced.button('Play'));reduced.button('Play').click();assert.equal(reduced.timerCount(),1);
});

test('Mode captions use local narration only during the first loop and mute immediately',()=>{
  const app=boot();
  app.nodes().find(e=>e.className==='chapter'&&e.children[0].children[1].textContent==='8. Interaction Modes').click();
  app.button('Next').click();app.button('Next').click();
  app.tick(13000);
  assert.equal(app.spoken.filter(s=>s.startsWith('Step 1:')).length,1);
  assert.equal(app.spoken.filter(s=>s.startsWith('Step 2:')).length,1);
  assert.equal(app.spoken.filter(s=>s.startsWith('Step 3:')).length,1);
  const count=app.spoken.length;app.tick(12000);assert.equal(app.spoken.length,count);
  app.button('Next').click();app.tick(100);
  app.ids.speech.click();const muted=app.spoken.length;app.tick(12000);assert.equal(app.spoken.length,muted);
});

test('Chapter 8 introduction speaks each mode in plain English and highlights only while speaking',()=>{
  const app=boot();
  app.nodes().find(e=>e.className==='chapter'&&e.children[0].children[1].textContent==='8. Interaction Modes').click();
  const rows=app.nodes().filter(e=>e.className==='mode-overview-row');
  const highlighted=()=>rows.filter(e=>e.attrs['data-speaking']==='true');
  assert.equal(rows.length,6);assert.equal(highlighted().length,0);
  assert.equal(app.utterances.length,1);
  app.utterances[0].onend();
  const descriptions=[/everyday computer tasks/,/again and again/,/hold your gaze/,/guide a drawing/,/play Xbox games/,/calculator button/];
  for(let i=0;i<rows.length;i++){
    const utterance=app.utterances[i+1];
    assert(utterance.text.startsWith(rows[i].children[0].textContent+'. '));
    assert.match(utterance.text,descriptions[i]);
    assert.equal(utterance.voice.localService,true);
    assert.equal(highlighted().length,0);
    utterance.onstart();assert.deepEqual(highlighted(),[rows[i]]);
    assert.equal(rows[i].attrs['aria-current'],'true');
    utterance.onend();assert.equal(highlighted().length,0);
    assert.equal(rows[i].attrs['aria-current'],undefined);
    utterance.onstart();assert.equal(highlighted().length,0);
  }
  assert.equal(app.utterances.length,7);assert.equal(app.timerCount(),0);
  app.ids.speech.click();app.ids.speech.click();
  app.utterances.at(-1).onend();
  const current=app.utterances.at(-1);current.onstart();assert.equal(highlighted().length,1);
  app.ids.speech.click();assert.equal(highlighted().length,0);
  const muted=app.utterances.length;current.onstart();current.onend();assert.equal(app.utterances.length,muted);assert.equal(highlighted().length,0);
  app.ids.speech.click();app.utterances.at(-1).onend();
  const leaving=app.utterances.at(-1);leaving.onstart();
  app.button('Next').click();assert.equal(highlighted().length,0);
  const count=app.utterances.length;leaving.onend();assert.equal(app.utterances.length,count);
});

test('Chapter 8 mode narration clears highlighting on speech failure and ignores stale events',()=>{
  const app=boot();
  app.nodes().find(e=>e.className==='chapter'&&e.children[0].children[1].textContent==='8. Interaction Modes').click();
  const rows=app.nodes().filter(e=>e.className==='mode-overview-row');
  app.utterances.at(-1).onend();
  const first=app.utterances.at(-1);first.onstart();first.onerror();
  assert.equal(rows[0].attrs['data-speaking'],undefined);
  assert.match(app.ids.announcement.textContent,/Speech unavailable/);
  const count=app.utterances.length;first.onend();assert.equal(app.utterances.length,count);
});

test('Repeat Click demo centers the trace on each key and types exactly once per selection',()=>{
  const app=boot();app.ids.speech.click();
  app.nodes().find(e=>e.className==='chapter'&&e.children[0].children[1].textContent==='8. Interaction Modes').click();
  for(let i=0;i<4;i++)app.button('Next').click();
  const find=cls=>app.nodes().find(e=>e.className===cls);
  const trace=find('mode-trace'),message=find('switcher-window-label switcher-talk-text');
  const keys=app.nodes().filter(n=>n.className==='switcher-window-label switcher-talk-key');
  const centered=letter=>{
    const key=keys.find(n=>n.textContent===letter);
    for(const [pos,size] of [['left','width'],['top','height']]){
      const center=n=>parseFloat(n.style[pos])+parseFloat(n.style[size])/2;
      assert(Math.abs(center(trace)-center(key))<1e-8,letter+' '+pos);
    }
  };
  assert.equal(message.textContent,'');centered('Y');
  app.tick(2550);assert.equal(message.textContent,'');
  app.tick(100);assert.equal(message.textContent,'Y');centered('Y');assert(trace.hidden);
  app.tick(800);assert.equal(message.textContent,'Y');
  app.tick(2500);centered('E');assert.equal(message.textContent,'Y');
  app.tick(800);assert.equal(message.textContent,'YE');centered('E');
  app.tick(3000);centered('S');assert.equal(message.textContent,'YE');
  app.tick(1000);assert.equal(message.textContent,'YES');centered('S');assert(!trace.hidden);
  app.tick(1600);assert.equal(message.textContent,'');centered('Y');
});

test('Continuous Mode overview repeats single Left Click without advanced menus or adjustments',()=>{
  const app=boot();app.ids.speech.click();
  app.nodes().find(e=>e.className==='chapter'&&e.children[0].children[1].textContent==='8. Interaction Modes').click();
  for(let i=0;i<3;i++)app.button('Next').click();
  const actions=app.nodes().filter(e=>e.className==='mode-icon');
  assert.deepEqual(actions.map(e=>e.attrs['data-icon']),['mode-left-click']);
  assert(!app.nodes().some(e=>['mode-continuous-menu','mode-zoom mode-adjust-target'].includes(e.className)));
  const [left]=actions,selection=app.nodes().filter(e=>e.className==='mode-file-selection');
  assert.equal(selection.length,2);
  assert(left.hidden&&selection.every(n=>n.hidden));
  app.tick(2100);assert(!left.hidden);const first=left.style.left;
  app.tick(2500);assert(left.hidden&&!selection[0].hidden&&selection[1].hidden);
  app.tick(3500);assert(!left.hidden);assert.notEqual(left.style.left,first);
  app.tick(2500);assert(left.hidden&&selection[0].hidden&&!selection[1].hidden);
  app.tick(1500);assert(left.hidden&&selection.every(n=>n.hidden));
  assert.equal(app.nodes().find(e=>e.className==='mode-caption').textContent,'Look at a file and hold your gaze.');
});

test('Chapter 9 follows all 51 desktop lesson pages with guided actions and fixed-anchor scrolling',()=>{
  const app=boot();app.ids.speech.click();app.button('Next').click();
  const chapter=app.nodes().find(e=>e.className==='chapter'&&e.children[0].children[1].textContent==='9. Interaction Menu Details');
  assert(!chapter.disabled);chapter.click();
  const find=cls=>app.nodes().find(e=>e.className===cls);
  const required=()=>app.nodes().filter(e=>e.attrs['data-details-action']);
  const next=()=>app.button('Next').click();
  assert.equal(app.progress(),'Page 1 of 51');
  assert.equal(app.timerCount(),1);
  app.tick(1600);
  assert.equal(app.nodes().find(e=>e.attrs['data-icon']==='mode-double-click').attrs['data-review'],'true');
  app.tick(7500);
  assert.equal(app.nodes().find(e=>e.attrs['data-icon']==='mode-fine-tune').attrs['data-review'],'true');
  assert.equal(find('mode-caption').textContent,'Adjust Target');
  assert.equal(app.nodes().filter(e=>e.attrs['data-review']==='true').length,1);
  next();assert.equal(app.timerCount(),1);assert(find('details-pointer'));
  next();assert.equal(app.timerCount(),1);assert(find('details-menu').hidden);
  app.tick(6100);assert(!find('details-menu').hidden);
  next();assert.equal(find('mode-zoom details-zoom').attrs['data-review'],'true');
  next();assert.equal(app.timerCount(),0);
  const overview=['mode-left-click','mode-double-click','mode-right-click','mode-scroll','mode-drag-drop','keyboard','mode-fine-tune','mode-shift','mode-control','mode-alt','help','close'];
  for(const asset of overview){
    assert.equal(app.nodes().filter(e=>e.className==='details-icon').length,12);
    assert.equal(app.nodes().find(e=>e.attrs['data-icon']===asset).attrs['data-review'],'true');
    assert.equal(required().length,0);next();
  }
  const actions={17:'target',18:'RadialMenu',19:'LeftClick',21:'target',22:'RadialMenu',23:'DoubleClick',25:'target',26:'RadialMenu',27:'RightClick',29:'target',30:'RadialMenu',31:'Scroll',32:'down',33:'up',35:'Close',36:'target',37:'RadialMenu',38:'DragDrop',39:'destination',40:'Drop',41:'precision',43:'target',44:'RadialMenu',45:'FineTune',46:'precision',47:'LeftClick',48:'target',49:'RadialMenu',50:'Close'};
  for(let p=17;p<=51;p++){
    assert.equal(app.progress(),'Page '+p+' of 51');
    if(p===20)assert(find('details-folder-selected'));
    if(p===24)assert(app.nodes().some(e=>e.attrs['data-app']==='Documents — File Explorer'));
    if(p===28)assert(find('details-context-menu'));
    if(p===32||p===33||p===34||p===35){
      assert(find('details-anchor'));assert(find('details-document-sheet'));
      if(p===33)assert.equal(find('details-document-sheet').attrs['data-offset'],'260');
    }
    if(p===34){const anchor=find('details-anchor'),top=anchor.style.top;app.tick(5500);assert.equal(anchor.style.top,top);assert(Number(find('details-document-sheet').attrs['data-offset'])>0);assert(find('details-eyes'));}
    if(p===39||p===40)assert(find('details-drag-line'));
    if(p===40)assert.equal(required()[0].children[0].attrs.src,'assets/tdcontrol/mode-drop.svg?v=1');
    if(p===41||p===46)assert.equal(parseFloat(find('mode-zoom details-zoom').style.width),400/12.8);
    if(p===42)assert(app.has('Archive (1 file)'));
    if(actions[p]){
      assert(app.button('Next').disabled);assert.equal(required().length,1);assert.equal(required()[0].attrs['data-details-action'],actions[p]);
      const instruction=app.nodes().find(e=>e.attrs.id==='lesson-action-instruction');
      assert(instruction&&instruction.className==='instruction'&&instruction.textContent.startsWith('Select '));
      assert.equal(app.button('Next').attrs['aria-describedby'],'lesson-action-instruction');
      assert(required()[0].className.includes(' action'));
      next();assert.equal(app.progress(),'Page '+p+' of 51');
      required()[0].click();
      if(p===32||p===33){
        app.tick(800);assert.equal(app.progress(),'Page '+p+' of 51');
        assert(Number(find('details-document-sheet').attrs['data-offset'])>0);
        app.tick(800);
      }
    }else{assert(!app.button('Next').disabled);next();}
  }
  assert.equal(app.ids.main.className,'menu-view');
  assert.deepEqual(JSON.parse(app.storage.get(key)).completed,[9]);assert.equal(app.timerCount(),0);
  assert.equal(app.nodes().find(e=>e.className==='chapter'&&e.children[0].children[1].textContent==='9. Interaction Menu Details').attrs['data-complete'],'true');
});

test('Chapter 9 resumes scrolling exercise, supports reduced motion and prevents stale action callbacks',()=>{
  const storage=new Map([[choiceKey,'on'],[key,JSON.stringify({speak:false,checkpoint:{chapter:9,page:31},completed:[]})]]);
  const app=boot(storage,{},0,{reduced:true,narrow:true,desktopWidth:320});
  app.chapter().click();assert.equal(app.progress(),'Page 32 of 51');
  const down=app.nodes().find(e=>e.className==='reflow-action action');
  down.click();assert.equal(app.progress(),'Page 33 of 51');
  down.click();assert.equal(app.progress(),'Page 33 of 51');
  const up=app.nodes().find(e=>e.className==='reflow-action action');
  up.click();assert.equal(app.progress(),'Page 34 of 51');
  assert.equal(app.timerCount(),0);
  app.button('Play').click();assert.equal(app.timerCount(),1);
  app.setHidden(true);assert.equal(app.timerCount(),0);
  app.setHidden(false);assert.equal(app.timerCount(),1);
  app.button('Menu').click();assert.equal(app.timerCount(),0);
});

test('shared narration skips unchanged subtitles on adjacent pages and announces changed or resumed titles',()=>{
  const storage=new Map([[choiceKey,'on'],[key,JSON.stringify({speak:true,checkpoint:{chapter:9,page:16},completed:[]})]]);
  const app=boot(storage);
  app.chapter().click();
  const last=()=>app.spoken.at(-1);
  const action=()=>app.nodes().find(e=>e.attrs['data-details-action']).click();
  assert.match(last(),/^Left Click\./);
  action();
  assert.doesNotMatch(last(),/^Left Click\./);
  assert.match(last(),/The Trace marks the chosen location\. Select the highlighted Activator\./);
  action();
  assert.doesNotMatch(last(),/^Left Click\./);
  assert.match(last(),/Select the highlighted Left Click button\./);
  app.button('Previous').click();assert.doesNotMatch(last(),/^Left Click\./);
  action();action();
  assert.doesNotMatch(last(),/^Left Click\./);
  app.button('Next').click();assert.match(last(),/^Double Click\./);
  app.button('Menu').click();app.chapter().click();assert.match(last(),/^Double Click\./);
  app.button('Restart Lesson').click();assert.match(last(),/^Interaction Menu Overview\./);
  app.button('Next').click();assert.doesNotMatch(last(),/^Interaction Menu Overview\./);
});

test('delayed local voice still skips a repeated subtitle and reads new instructions',()=>{
  const storage=new Map([[choiceKey,'on'],[key,JSON.stringify({speak:true,checkpoint:{chapter:9,page:16},completed:[]})]]);
  const app=boot(storage,{},0,null,[]);
  app.chapter().click();assert.equal(app.spoken.length,0);
  app.nodes().find(e=>e.attrs['data-details-action']).click();
  app.setVoices([{lang:'en-US',localService:true}]);
  assert.equal(app.spoken.length,1);
  assert.doesNotMatch(app.spoken[0],/^Left Click\./);
  assert.match(app.spoken[0],/Select the highlighted Activator/);
});

test('Chapter 10 guides all 27 Continuous Mode pages, including precise targets and automatic fixation',()=>{
  const app=boot();app.ids.speech.click();app.button('Next').click();
  const chapter=app.nodes().find(e=>e.className==='chapter'&&e.children[0].children[1].textContent==='10. Continuous Mode');
  assert(!chapter.disabled);chapter.click();
  const find=cls=>app.nodes().find(e=>e.className===cls);
  const required=()=>app.nodes().filter(e=>e.attrs['data-continuous-action']);
  const actions={4:'below',5:'left',6:'target',7:'left',8:'target',9:'left',11:'below',12:'double',13:'target',14:'double',16:'below',17:'adjust',18:'target',19:'precision',20:'double',25:'below',26:'close'};
  for(let p=1;p<=27;p++){
    assert.equal(app.progress(),'Page '+p+' of 27');
    if(p===2){assert(app.button('Next').disabled);app.button('↓  Look Below the Screen').click();continue;}
    if(p===3){assert(app.button('Next').disabled);app.nodes().find(e=>e.className==='tool tool-action action').click();continue;}
    if(p===12||p===17||p===26){
      const selected=app.nodes().filter(e=>e.attrs['data-active']==='true');
      assert.deepEqual(selected.map(e=>e.attrs['data-icon']),p===12?['mode-left-click-dark']:p===17?['mode-double-click-dark']:['mode-fine-tune-dark','mode-double-click-dark']);
    }
    if(p===8||p===10){const selections=app.nodes().filter(e=>e.className==='mode-file-selection');assert.equal(selections[p===8?0:1].hidden,false);}
    if([15,21].includes(p))assert(app.nodes().some(e=>e.attrs['data-app']==='Archive — File Explorer'));
    if(p===19||p===20){
      const lens=find('mode-zoom mode-adjust-target details-zoom');assert.equal(parseFloat(lens.style.width),420/12.8);
      assert.equal(find('mode-background details-background').attrs['data-blur'],'true');
      assert(!find('mode-background details-zoom-surface').attrs['data-blur']);
    }
    if(p===22){
      assert.equal(required().length,0);assert.equal(app.timerCount(),1);
      assert(!app.nodes().some(e=>e.attrs['data-icon']==='mode-left-click'));
      app.tick(2650);assert.equal(app.nodes().filter(e=>e.className==='mode-file-selection')[0].hidden,false);
      app.tick(4100);assert.equal(app.nodes().filter(e=>e.className==='mode-file-selection')[1].hidden,false);
      app.button('Pause').click();assert.equal(app.timerCount(),0);
      app.button('Play').click();assert.equal(app.timerCount(),1);
    }
    if(actions[p]){
      assert(app.button('Next').disabled);assert.equal(required().length,1);
      assert.equal(required()[0].attrs['data-continuous-action'],actions[p]);
      assert(app.nodes().some(e=>e.attrs.id==='lesson-action-instruction'&&e.className==='instruction'));
      for(const img of required()[0].children.filter(e=>e.tag==='img'))assert(fs.existsSync(path.join(__dirname,'..','public',img.attrs.src.split('?')[0])));
      required()[0].click();
    }else{assert(!app.button('Next').disabled);app.button('Next').click();}
  }
  assert.deepEqual(JSON.parse(app.storage.get(key)).completed,[10]);assert.equal(app.timerCount(),0);
  assert.equal(app.ids.main.className,'menu-view');
});
