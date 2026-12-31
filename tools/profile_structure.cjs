/**
 * Instrumented mock-DOM profile of the trainer's source code.
 * This counts operations, not real browser RAM, CPU, layout or paint time.
 * Run: node tools/profile_structure.cjs [number of stress cycles]
 */
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {performance}=require('node:perf_hooks');
const root=path.resolve(__dirname,'..','public');
const cycles=Number(process.argv[2]??100);
if(!Number.isInteger(cycles)||cycles<1||cycles>1000)throw new Error('Use 1–1000 stress cycles');
const metrics=Object.fromEntries(['elements','listeners','geometryReads','sizeReads','observerCreates','observedTargets','observerDisconnects','storageReads','storageWrites','voiceLists','speechStarts','speechCancels'].map(x=>[x,0]));
let observerCount=0,observedCount=0,peakObserved=0,windowListeners=0;
class Element{
  constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.listeners={};this.style={};this.textContent='';this.className='';this.disabled=false;}
  append(...nodes){this.children.push(...nodes);}
  replaceChildren(...nodes){this.children=nodes;}
  replaceChild(node,old){const i=this.children.indexOf(old);if(i<0)throw new Error("Missing child");this.children[i]=node;return old;}
  removeChild(node){const i=this.children.indexOf(node);if(i<0)throw new Error("Missing child");this.children.splice(i,1);return node;}
  removeAttribute(k){delete this.attrs[k];}
  setAttribute(k,v){this.attrs[k]=v;}
  addEventListener(k,fn){metrics.listeners++;this.listeners[k]=fn;}
  all(){return [this,...this.children.flatMap(n=>n.all())];}
  querySelector(sel){return this.all().find(n=>sel.split(',').includes(n.tag));}
  getBoundingClientRect(){metrics.geometryReads++;return {top:this.className==='lesson-controls'?800:0,bottom:this.className==='lesson-controls'?856:780,width:800};}
  get scrollHeight(){metrics.sizeReads++;return 100;}
  get clientHeight(){metrics.sizeReads++;return 100;}
  get scrollWidth(){metrics.sizeReads++;return 800;}
  get clientWidth(){metrics.sizeReads++;return 800;}
  focus(){}
  click(){if(!this.disabled)this.listeners.click?.();}
}
class MockObserver{
  constructor(fn){this.fn=fn;this.targets=new Set;observerCount++;metrics.observerCreates++;}
  observe(node){if(!this.targets.has(node)){this.targets.add(node);metrics.observedTargets++;observedCount++;peakObserved=Math.max(peakObserved,observedCount);}}
  disconnect(){observedCount-=this.targets.size;this.targets.clear();observerCount--;metrics.observerDisconnects++;}
}
const ids=Object.fromEntries(['main','speech','save-progress','announcement'].map(id=>[id,new Element('div')]));
const document={querySelector:s=>ids[s.slice(1)],createElement:t=>{metrics.elements++;return new Element(t)}};
const storage=new Map();
const window={navigator:{},innerHeight:900,matchMedia:()=>({matches:false}),ResizeObserver:MockObserver,
  addEventListener(){windowListeners++;},scrollTo(){},setTimeout(){return 1;},clearTimeout(){},speechSynthesis:{
    onvoiceschanged:null,addEventListener(){},cancel(){metrics.speechCancels++;},getVoices(){metrics.voiceLists++;return [{lang:'en-US',localService:true}];},speak(){metrics.speechStarts++;}
  }};
const ctx=vm.createContext({window,document,localStorage:{
  getItem(k){metrics.storageReads++;return storage.get(k)??null;},setItem(k,v){metrics.storageWrites++;storage.set(k,v);},removeItem(k){storage.delete(k);}
},SpeechSynthesisUtterance:class{}});
const snapshot=()=>({...metrics});
const diff=(a,b)=>Object.fromEntries(Object.keys(a).map(k=>[k,b[k]-a[k]]));
function nodes(){return ids.main.all();}
function button(label){const b=nodes().find(n=>n.tag==='button'&&n.textContent===label);if(!b||b.disabled)throw new Error('Unavailable button: '+label);return b;}
function chapterButton(chapter){return nodes().find(n=>n.className==='chapter'&&n.children[0].children[1].textContent===chapter.id+'. '+chapter.title);}
function countTree(cls){return nodes().filter(n=>n.className.split(' ').includes(cls)).reduce((sum,n)=>sum+n.all().length,0);}
function layoutStats(){
  return {liveElements:nodes().length-1,
    hiddenInstructionElements:countTree('coach-measure'),
    hiddenResponsiveElements:countTree('reflow-tools')+countTree('reflow-action'),
    observedTargets:observedCount,activeObservers:observerCount};
}
const initial=snapshot();
vm.runInContext(fs.readFileSync(path.join(root,'lessons.js'),'utf8'),ctx);
vm.runInContext(fs.readFileSync(path.join(root,'app.js'),'utf8'),ctx);
const startup={...diff(initial,snapshot()),...layoutStats()};
const playable=window.TRAINER_CHAPTERS.filter(c=>c.pages);
let rows=[];
function runChapter(chapter,record){
  let begin=snapshot();
  chapterButton(chapter).click();
  for(let i=0;i<chapter.pages.length;i++){
    if(record)rows.push({chapter:chapter.id,page:i+1,scene:chapter.pages[i].scene,...diff(begin,snapshot()),...layoutStats()});
    begin=snapshot();
    const a=chapter.pages[i].action;
    if(a==='reveal')button('↓  Look Below the Screen').click();
    else if(a==='dashboard'||a==='pause'||a==='keyboard'||a==='switcher')nodes().find(n=>n.className==='tool tool-action action').click();
    else if(a==='resume')nodes().find(n=>n.className==='tool tool-action action resume-tool').click();
    else if(a==='calibrate'||a==='sleep')nodes().find(n=>n.className==='dashboard-tool dashboard-action action').click();
    else if(a==='confirm-sleep')button('Sleep').click();
    else if(a==='wake-device')button('⏻  Power button').click();
    else if(a==='start-calibration')button('Calibrate').click();
    else if(a==='close-calibration')button('Close').click();
    else if(a==='center-target'||a==='corner-targets')for(const target of nodes().filter(n=>n.className==='calibration-target action'))target.click();
    else if(a==='keyboard-exercise'){for(const key of chapter.pages[i].keys)nodes().find(n=>(n.className||'').split(' ').includes('keyboard-expected')).click();if(!chapter.pages[i].auto)button('Next').click();}
    else if(a?.startsWith('switcher-'))nodes().find(n=>(n.className||'').split(' ').includes('switcher-action')).click();
    else if(!a)button('Next').click();
    else throw new Error('Add a benchmark driver for the new action: '+a);
  }
}
for(const c of playable)runChapter(c,true);
const baselineMenu=layoutStats();
const baselineCounters=snapshot();
const t=performance.now();
for(let i=0;i<cycles;i++)for(const c of playable)runChapter(c,false);
const ms=performance.now()-t;
const stress=diff(baselineCounters,snapshot());
const finalMenu=layoutStats();
const summary=Object.fromEntries(playable.map(c=>{
  const r=rows.filter(p=>p.chapter===c.id);
  const sum=k=>r.reduce((a,x)=>a+x[k],0);
  const minmax=k=>[Math.min(...r.map(p=>p[k])),Math.max(...r.map(p=>p[k]))];
  return [c.id,{pages:r.length,elementsCreated:sum('elements'),elementsPerPage:minmax('elements'),hiddenInstructionElements:minmax('hiddenInstructionElements'),hiddenResponsiveElements:minmax('hiddenResponsiveElements'),observedTargets:minmax('observedTargets'),storageWrites:sum('storageWrites'),voiceLists:sum('voiceLists'),geometryReads:sum('geometryReads'),sizeReads:sum('sizeReads')}];
}));
console.log(JSON.stringify({method:'Mock DOM: operation counts only; no browser rendering or RAM measurement',startup,summary,rows,stress:{cycles,elapsedMockMilliseconds:Math.round(ms),...stress,peakObserved,windowListeners,baselineMenu,finalMenu,storageBytes:Buffer.byteLength(storage.get('td-control-trainer-web-v1')??'') }},null,2));
if(observerCount!==0||observedCount!==0)throw new Error('Observer remained active after returning to menu');
