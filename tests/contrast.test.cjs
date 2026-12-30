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
