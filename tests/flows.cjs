'use strict';
const {fs,path,assert,context,done,ok,click,view,fill,shot,save,download,data,suite,failed,out}=require('./base.cjs');
const {execFileSync}=require('node:child_process');
async function run(b,name){
  const {p,c,violations}=await context(b);
  const target='https://godmodeai2025.github.io/qr-studio/',expected={},log=[];
  const press=q=>click(p,q);
  await ok(p);await fill(p,'url',target);await ok(p);
  assert.equal(await data(p),target);
  await press('#menu');await press('[data-tool="7"]');
  await p.locator('#batchText').fill('example.org\njavascript:123');
  await press('#batchGo');await p.locator('#batchState.error').waitFor();
  assert.match(await p.locator('#batchState').textContent(),/Zeile 2/);
  await p.locator('#batchText').fill('x\n'.repeat(26));await press('#batchGo');
  assert.match(await p.locator('#batchState').textContent(),/25 Zeilen/);
  const urls=[target,'https://example.org/2','https://example.org/3?q=test'];
  await p.locator('#batchStyle').selectOption('reuse');
  await p.locator('#batchText').fill(urls.join('\n\n'));
  const zip=await download(p,'#batchGo',name+'-motive.zip');
  execFileSync('unzip',['-t',zip]);
  for(let i=0;i<urls.length;i++){
    const file='QR-0'+(i+1)+'.png',entry=name+'-'+file;
    fs.writeFileSync(path.join(out,entry),execFileSync('unzip',['-p',zip,file],{maxBuffer:12*1024*1024}));
    expected[entry]=urls[i];
  }
  await p.locator('#batchStyle').selectOption('classic');
  await p.locator('#batchType').selectOption('text');
  await p.locator('#batchFormat').selectOption('svg');
  await p.locator('#batchText').fill('Text & Ümlaut\n🎶');
  const svgzip=await download(p,'#batchGo',name+'-text.zip');execFileSync('unzip',['-t',svgzip]);
  assert.match(execFileSync('unzip',['-p',svgzip,'QR-02.svg'],{encoding:'utf8'}),/^<svg/);
  log.push('ZIP, zwei Formate, zwei Richtungen und Sperren');
  let strayDownload=false;p.on('download',()=>{strayDownload=true});
  await p.locator('#batchText').fill('Ausgabe\n'.repeat(25));
  await press('#batchGo');await press('#batchCancel');
  await ok(p);assert.equal(await data(p),target);
  await p.locator('#menu').focus();await p.keyboard.press('Enter');await p.keyboard.press('Escape');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'menu');
  await press('#read');await p.keyboard.press('Escape');await p.locator('#f-url').focus();
  await p.keyboard.press(name==='webkit'?'Alt+Tab':'Tab');assert.equal(await p.evaluate(()=>document.activeElement.getAttribute('aria-label')),'Webadresse löschen');
  await p.keyboard.press('Enter');assert.equal(await done(p),'failed');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'f-url');
  await fill(p,'url',target);
  await ok(p);assert.equal(strayDownload,false);
  log.push('Dialogabbruch, Tastatur und Fokus');
  const logo=await p.evaluate(()=>{
    const canvas=document.createElement('canvas');canvas.width=192;canvas.height=192;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#ff5128';ctx.fillRect(10,10,172,172);
    ctx.fillStyle='white';ctx.fillRect(72,35,48,122);ctx.fillRect(35,72,122,48);
    return canvas.toDataURL();
  });
  const ingest=async(selector,kind,content,type='image/png')=>p.evaluate(({selector,kind,content,type})=>{
    const f=new File([Uint8Array.from(atob(content.split(',')[1]),c=>c.charCodeAt(0))],'upload.png',{type});
    const t=new DataTransfer();t.items.add(f);
    const e=new Event(kind,{bubbles:true,cancelable:true});
    Object.defineProperty(e,kind==='paste'?'clipboardData':'dataTransfer',{value:t});
    document.querySelector(selector).dispatchEvent(e);
    return e.defaultPrevented;
  },{selector,kind,content,type});
  assert.ok(await ingest('#drop','drop',logo));await p.locator('#imageTitle').filter({hasText:'upload.png'}).waitFor();
  await ok(p);await press('[data-style=logo]');await ok(p);
  assert.equal(await data(p),target);
  const before=await p.locator('#preview').getAttribute('src');
  await ingest('#drop','drop','data:image/png;base64,PHN2Zy8+');
  await p.locator('#notice').filter({hasText:'Rasterbild'}).waitFor();
  assert.equal(await p.locator('#preview').getAttribute('src'),before);
  await press('#editImage');await press('#samplePic');await ok(p);
  assert.ok(await ingest('body','paste',logo));await p.locator('#imageTitle').filter({hasText:'upload.png'}).waitFor();await ok(p);
  log.push('Abgelegte und eingefügte Bilddaten, umbenannte SVG abgewiesen');
  // Capture what would reach the clipboard without modifying the operating system clipboard.
  const clip=await p.evaluate(()=>{
    if(!navigator.clipboard?.write||!window.ClipboardItem)return false;
    Object.defineProperty(navigator.clipboard,'write',{value:async items=>{
      const blob=await items[0].getType('image/png');
      const reader=new FileReader();reader.onload=()=>window.captured=reader.result;reader.readAsDataURL(blob);
    }});return true;
  });
  if(clip){
    await press('#copy');
    await p.waitForFunction(()=>!!window.captured);
    const saved=await p.evaluate(()=>window.captured);
    const key=name+'-clip.png';fs.writeFileSync(path.join(out,key),Buffer.from(saved.split(',')[1],'base64'));expected[key]=target;
    await press('#read');assert.ok(await ingest('#dropRead','paste',saved));
    await p.locator('#found').waitFor();assert.equal(await p.locator('#raw').textContent(),target);
    await press('#close');log.push('ClipboardItem mit abgefangenem Schreibaufruf');
  }
  await view(p,'girocode');
  await fill(p,'name','Musterkonto');await fill(p,'iban','DE71110220330123456789');await fill(p,'betrag','12,30');await fill(p,'zweck','Muster-42');
  await ok(p);
  await p.evaluate(()=>{window.print=()=>window.requested=true});
  await press('#print');assert.ok(await p.evaluate(()=>window.requested));
  await p.emulateMedia({media:'print'});
  assert.equal(await p.locator('#printing').isVisible(),true);assert.equal(await p.locator('#inhalt').isVisible(),false);
  assert.match(await p.locator('#printing').textContent(),/Musterkonto.*DE71 1102 2033 0123 4567 89.*12,30 €.*Muster-42/);
  await shot(p,name+'-druck');
  if(name!=='webkit'){
    const pdf=path.join(out,name+'-druck.pdf');await p.pdf({path:pdf,format:'A4',printBackground:true});
    const text=execFileSync('pdftotext',['-layout',pdf,'-'],{encoding:'utf8'});
    assert.match(text,/Musterkonto/);assert.match(text,/12,30 €/);assert.match(text,/Muster-42/);
    const info=execFileSync('pdfinfo',[pdf],{encoding:'utf8'});assert.match(info,/Pages:\s*1\n/);
    expected[name+'-druck.pdf']='BCD\n002\n1\nSCT\n\nMusterkonto\nDE71110220330123456789\nEUR12.30\n\n\nMuster-42';
  }
  await p.emulateMedia({media:'screen'});await view(p,'link');await ok(p);
  assert.doesNotMatch(await p.locator('#printing').textContent(),/Musterkonto/);
  log.push('Druckansicht und isolierter Druckbefehl');
  assert.deepEqual(violations,[]);
  save(name+'-flows-expected.json',expected);save(name+'-flows.json',{name,version:b.version(),log,violations});
  console.log(name,log);
  await c.close();
}
suite(run).catch(failed);
