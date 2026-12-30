const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const css=fs.readFileSync(path.join(__dirname,'..','public','styles.css'),'utf8');
function luminance(hex){
  const values=hex.match(/.{2}/g).map(s=>parseInt(s,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
  return values[0]*.2126+values[1]*.7152+values[2]*.0722;
}
function contrast(a,b){
  const x=luminance(a),y=luminance(b);
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}
test('primary button hover white text exceeds WCAG AA normal-text contrast',()=>{
  const hover=css.match(/button\.primary:hover:not\(:disabled\)\{[^}]*background:#([0-9a-f]{6})/i);
  assert(hover);
  assert(contrast('ffffff',hover[1])>=4.5);
});

test('trainer button borders and focus colors meet contrast for sampled backgrounds',()=>{
  const line=css.match(/--line:#([0-9a-f]{6})/i)[1];
  for(const background of ['233a58','2e4b6e','14283f','1b3150']){
    assert(contrast(line,background)>=3,background);
    assert(contrast('90d8ff',background)>=3,background);
  }
  const warning=css.match(/\.warning-icon\{[^}]*background:#([0-9a-f]{6})/)[1];
  assert(contrast('ffffff',warning)>=4.5);
  assert(contrast('ffffff','14283f')>=4.5);
  for(const ring of ['50d9ff','ffc94f']) assert(contrast(ring,'244c72')>=3);
});
test('transparent practice target expansion and forced colors are defined',()=>{
  assert.match(css,/\.tool\.tool-action::before\{[^}]*44px[^}]*pointer-events:auto/);
  assert.match(css,/\.desktop \.reveal\.action::before\{[^}]*44px[^}]*pointer-events:auto/);
  assert.match(css,/@media\(forced-colors:active\)/);
  assert.match(css,/\.tool\.tool-action::after,\.desktop \.reveal\.action::after\{border:3px dashed Highlight/);
});
