const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..','public');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
for(const page of ['index.html','privacy.html','accessibility.html']){
  test(page+' has accessible static markup, valid local links and no remote active resources',()=>{
    const html=read(page);
    assert.match(html,/<html lang="en">/);
    assert.match(html,/<title>[^<]+<\/title>/);
    assert.match(html,/<img class="brand-logo" src="assets\/TDControlTrainerLogo\.webp\?v=1" alt="TD Control Trainer" width="1983" height="793">/);
    assert(!html.includes('class="brand-mark"'));
    assert.match(html,/<a class="skip" href="#main">Skip to content<\/a>/);
    assert.match(html,/<main id="main"[^>]*tabindex="-1"/);
    assert.equal((html.match(/<h1[ >]/g)||[]).length,1);
    const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
    assert.equal(ids.length,new Set(ids).size);
    for(const [,references] of html.matchAll(/\saria-(?:describedby|labelledby)="([^"]+)"/g)){
      for(const id of references.split(/\s+/))assert(ids.includes(id),id);
    }
    for(const [,url] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)){
      if(url.startsWith('#'))assert(ids.includes(url.slice(1)),url);
      else if(!/^(?:https?:|mailto:)/i.test(url)){
        const pathname=url.split(/[?#]/)[0];
        assert(fs.existsSync(path.resolve(root,pathname)),url);
      }
    }
    assert(!/<(?:iframe|object|embed|form)\b/i.test(html));
    assert(!/<(?:script|img)[^>]+src="https?:/i.test(html));
    assert(!/<link[^>]+href="https?:/i.test(html));
  });
}
test('accessibility guidance is public and does not claim conformance',()=>{
  assert.match(read('index.html'),/href="accessibility.html">Accessibility<\/a>/);
  assert.match(read('privacy.html'),/href="accessibility.html">Accessibility<\/a>/);
  const html=read('accessibility.html');
  assert.match(html,/WCAG 2\.2 Level AA/);
  assert.match(html,/Full conformance has not been established/);
  assert.match(html,/mailto:alsresources@outlook\.com/);
  assert.match(html,/href="privacy.html"/);
  assert(!/<script\b/.test(html));
});
test('no-script fallback and privacy confirmation describe available actions',()=>{
  const index=read('index.html'),privacy=read('privacy.html');
  assert.match(index,/<noscript>[\s\S]*JavaScript is needed for training/);
  assert.match(index,/id="speech"[^>]*disabled/);
  assert.match(index,/id="save-progress"[^>]*disabled/);
  assert.match(privacy,/<noscript>[\s\S]*site-data settings/);
  assert.match(privacy,/id="privacy-confirm"[^>]*aria-labelledby="privacy-confirm-message"/);
  assert.match(privacy,/id="privacy-confirm-clear"[^>]*aria-describedby="privacy-confirm-message"/);
  assert(!privacy.includes('consent to optional browser storage'));
});
