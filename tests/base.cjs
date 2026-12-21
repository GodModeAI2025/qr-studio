'use strict';
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const {pathToFileURL}=require('node:url');
const out=path.resolve(process.env.PROOF||'test-results');
fs.mkdirSync(out,{recursive:true});
const save=(name,value)=>fs.writeFileSync(path.join(out,name),typeof value==='string'?value:JSON.stringify(value,null,2));
const url=process.env.QR_URL||pathToFileURL(path.resolve('index.html')).href;
const engines=(process.env.ENGINES||'chromium,webkit').split(',');
const image=path.resolve('assets/papageitaucher.jpg');
async function launch(name,experimental=false){
  if(name==='webkit')return webkit.launch();
  return chromium.launch({
    ...(name==='chrome'?{executablePath:process.env.CHROME}:{}),
    args:experimental?['--enable-experimental-web-platform-features']:[]
  });
}
async function context(browser,{width=1430,height=960,colorScheme='light',...extra}={}){
  const c=await browser.newContext({viewport:{width,height},colorScheme,locale:'de-DE',timezoneId:'Europe/Berlin',
    reducedMotion:'reduce',acceptDownloads:true,...extra});
  const violations=[];
  c.on('request',req=>{
    if(!['file:','data:','blob:'].includes(new URL(req.url()).protocol)&&req.url()!==url)violations.push(req.url());
  });
  const p=await c.newPage();
  p.setDefaultTimeout(7500);
  p.on('pageerror',e=>{violations.push(e.message);console.error(e.message)});
  p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))});
  await p.goto(url);
  return {c,p,violations};
}
async function done(p){
  await p.waitForFunction(()=>['ok','failed','idle'].includes(document.querySelector('#status')?.dataset.state));
  return p.locator('#status').getAttribute('data-state');
}
async function ok(p){
  const state=await done(p);
  assert.equal(state,'ok',await p.locator('#emptyText').innerText());
  assert.equal(await p.locator('#preview').isVisible(),true);
  assert.equal(await p.locator('#download').isEnabled(),true);
}
async function click(p,q){await p.locator(q).click()}
async function fill(p,id,v){await p.locator('#f-'+id).fill(String(v))}
async function view(p,id){
  const first=['link','text','wlan','kontakt','girocode'].includes(id);
  if(!first){await click(p,'[data-type=more]');await click(p,'[data-more='+id+']')}
  else await click(p,'[data-type='+id+']');
  await done(p);
}
async function download(p,id,filename){
  const [d]=await Promise.all([p.waitForEvent('download',{timeout:20000}),click(p,id)]);
  const target=path.join(out,filename);
  await d.saveAs(target);assert.ok(fs.statSync(target).size>90);
  return target;
}
async function shot(p,filename){await p.screenshot({path:path.join(out,filename+'.png'),fullPage:true,animations:'disabled'})}
async function data(p){
  await click(p,'#inspect');
  const val=await p.locator('#raw').textContent();
  await p.keyboard.press('Escape');
  return val;
}
async function raster(p,file,target){
  const svg=fs.readFileSync(file,'base64');
  const png=await p.evaluate(async bytes=>{
    const i=new Image();i.src='data:image/svg+xml;base64,'+bytes;await i.decode();
    const c=document.createElement('canvas');c.width=i.naturalWidth;c.height=i.naturalHeight;
    const g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,c.width,c.height);g.drawImage(i,0,0);
    return c.toDataURL().split(',')[1];
  },svg);
  fs.writeFileSync(path.join(out,target),Buffer.from(png,'base64'));
}
async function suite(fn,selected=engines,experimental=false){
  for(const name of selected){
    const browser=await launch(name,experimental);
    console.log(name,browser.version());
    try{await fn(browser,name)}finally{await browser.close()}
  }
}
function failed(e){console.error(e);process.exitCode=1}
module.exports={fs,path,assert,out,save,url,engines,launch,context,done,ok,click,fill,view,download,shot,data,raster,image,suite,failed};
