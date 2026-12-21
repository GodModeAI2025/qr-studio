'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');
const test=require('node:test');
const src=fs.readFileSync('src/style.css','utf8');
const colors=[...src.matchAll(/:root\{([^}]+)\}/g)].slice(0,2).map(([,rules])=>Object.fromEntries([...rules.matchAll(/--([\w-]+):(#[0-9a-f]{3,6})\b/gi)].map(m=>[m[1],m[2]])));
function light(hex){
  const c=(hex.length===4?hex.slice(1).split('').map(v=>v+v):hex.slice(1).match(/../g)).map(x=>parseInt(x,16)/255);
  const a=c.map(v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4));
  return .2126*a[0]+.7152*a[1]+.0722*a[2];
}
for(const [n,p] of colors.entries()){
  test('Textkontrast im '+['hellen','dunklen'][n]+' Modus',()=>{
    const pairs={label:['bg-cell','bg-inset','bg-grouped'],'label-2':['bg-cell','bg-inset','bg-grouped','studio'],
      placeholder:['bg-cell'],'accent-text':['bg-cell','bg-grouped','bg-inset','tint','tint-2'],'on-accent':['accent-fill'],error:['error-bg','bg-cell'],warn:['warm']};
    const values=[];
    for(const [a,targets] of Object.entries(pairs))for(const b of targets){
      const x=light(p[a]),y=light(p[b]),ratio=(Math.max(x,y)+.05)/(Math.min(x,y)+.05);
      assert.ok(ratio>=4.5,[a,b,ratio].join(' '));values.push(ratio);
    }
    console.log(values.length+' Paare · Minimum '+Math.min(...values).toFixed(2));
  });
}
assert.equal(colors.length,2);
