const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const key='td-control-trainer-web-v1',choiceKey='td-control-trainer-storage-choice-v1';
const source=fs.readFileSync(path.join(__dirname,'..','public','privacy.js'),'utf8');
function boot({blocked=false}={}){
  const nodes=Object.fromEntries(['privacy-clear','privacy-confirm','privacy-cancel','privacy-confirm-clear','privacy-status'].map(id=>[id,{hidden:true,textContent:'',listeners:{},addEventListener(e,fn){this.listeners[e]=fn},focus(){this.focused=true},click(){this.listeners.click?.()}}]));
  const storage=new Map([[choiceKey,'on'],[key,JSON.stringify({speak:false,completed:[1],checkpoint:null})],['unrelated-key','preserve']]);
  let reads=0,removals=0;
  vm.runInNewContext(source,{document:{querySelector:s=>nodes[s.slice(1)]},localStorage:{getItem(k){reads++;if(blocked)throw new Error('blocked');return storage.get(k)??null},setItem(k,v){if(blocked)throw new Error('blocked');storage.set(k,v)},removeItem(k){removals++;if(blocked)throw new Error('blocked');storage.delete(k)}}});
  return {nodes,storage,reads:()=>reads,removals:()=>removals};
}
test('privacy page does not read or clear storage until user explicitly confirms',()=>{
  const {nodes,storage,reads,removals}=boot();
  assert.equal(reads(),0);assert.equal(removals(),0);
  assert.equal(nodes['privacy-clear'].hidden,false);
  nodes['privacy-clear'].click();
  assert.equal(nodes['privacy-confirm'].hidden,false);
  assert.equal(nodes['privacy-cancel'].focused,true);
  assert(storage.has(key));assert.equal(reads(),0);
  nodes['privacy-cancel'].click();
  assert(storage.has(key));assert.equal(removals(),0);
  assert.equal(nodes['privacy-status'].textContent,'No saved data was changed.');
  nodes['privacy-clear'].click();
  nodes['privacy-confirm-clear'].click();
  assert(!storage.has(key));assert.equal(storage.get(choiceKey),'off');assert.equal(storage.get('unrelated-key'),'preserve');
  assert.equal(removals(),1);assert.equal(reads(),2);
  assert.equal(nodes['privacy-clear'].focused,true);
  assert.equal(nodes['privacy-status'].textContent,'Saved trainer data cleared from this browser.');
});
test('blocked browser storage reports a truthful result',()=>{
  const {nodes,storage}=boot({blocked:true});
  nodes['privacy-clear'].click();nodes['privacy-confirm-clear'].click();
  assert(storage.has(key));assert.match(nodes['privacy-status'].textContent,/Browser storage is unavailable/);
});
test('static privacy notice is linked without JavaScript and discloses the saved key',()=>{
  const read=name=>fs.readFileSync(path.join(__dirname,'..','public',name),'utf8');
  assert.match(read('index.html'),/href="privacy.html">Privacy<\/a>/);
  assert.match(read('index.html'),/id="speech"[^>]*>Speak: On<\/button>\s*<button[^>]*id="save-progress"[^>]*>Save Progress: On<\/button>/);
  const html=read('privacy.html');
  assert.match(html,/<h1>Privacy Policy<\/h1>/);
  assert(html.includes(key));assert(html.includes(choiceKey));assert(html.includes('up to seven days'));
  assert(html.includes('not been independently verified'));
  assert(!/<(?:iframe|form)\b/i.test(html));
  assert(!/<script[^>]*src="https?:/i.test(html));
});

