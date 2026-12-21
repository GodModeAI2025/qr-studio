'use strict';
const {fs,path,assert,out,save,context,ok,click,fill,download,image,suite,failed}=require('./base.cjs');
const {pathToFileURL}=require('node:url');
const {createHash}=require('node:crypto');
const goal='https://godmodeai2025.github.io/qr-studio/';
async function run(browser,name){
  const {p,c,violations}=await context(browser);
  const bytes=fs.readFileSync(image);
  const expected={},checks=[];
  await c.setOffline(true);
  for(const [w,h] of [[320,648],[390,844],[1380,960]]){
    await p.setViewportSize({width:w,height:h});
    await ok(p);
    assert.equal(await p.locator('#imageTitle').textContent(),'Papageitaucher');
    const box=await p.locator('#imageTitle').evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth,height:el.clientHeight,overflow:document.documentElement.scrollWidth>innerWidth}));
    assert.ok(box.width>0&&box.height>0&&box.scroll<=box.width+1&&!box.overflow,JSON.stringify(box));
    checks.push({viewport:w,...box});
  }
  await fill(p,'url',goal);await ok(p);
  const file=name+'-studio.png';
  await download(p,'#download',file);expected[file]=goal;
  const copy=await download(p,'#offline',name+'-portable.html');
  const offline=await c.newPage();await offline.goto(pathToFileURL(copy).href);await ok(offline);
  assert.equal(await offline.locator('#imageTitle').textContent(),'Papageitaucher');
  assert.equal(await offline.locator('#sampleImage').getAttribute('src'),'data:image/jpeg;base64,'+bytes.toString('base64'));
  assert.equal(await offline.locator('#f-url').inputValue(),'https://example.org/');
  assert.deepEqual(violations,[]);
  save(name+'-motiv.json',{checks,sha256:createHash('sha256').update(bytes).digest('hex'),offline:true});
  save(name+'-motiv-expected.json',expected);
  await c.close();
}
suite(run).catch(failed);
