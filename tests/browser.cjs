'use strict';
const {fs,path,assert,out,save,url,context,done,ok,click,fill,view,download,shot,data,raster,image,suite,failed}=require('./base.cjs');
const {pathToFileURL}=require('node:url');
const {PNG}=require('pngjs');
async function run(b,name){
  const {p,c,violations}=await context(b);
  const expected={},log=[],say=msg=>{log.push(msg);console.log(msg)};
  const select=(k,v)=>p.locator('#'+k).selectOption(String(v));
  const press=q=>click(p,q);
  const style=async k=>{await press('[data-style="'+k+'"]');await ok(p)};
  const saveQR=async(tag,format='png',value)=>{
    await select('format',format);await ok(p);
    const canonical=await data(p);
    if(value!==undefined)assert.equal(canonical,value);else assert.ok(canonical.length>0);
    const key=name+'-'+tag+'.'+format;
    let target;
    try{target=await download(p,'#download',key)}
    catch(e){throw Error(key+' '+(await p.locator('#notice').textContent())+' '+e.message)}
    expected[key]=canonical;
    if(format==='png'&&(tag==='transparent'||tag==='giro'||tag==='rf')){
      const {width,height,data}=PNG.sync.read(fs.readFileSync(target));
      assert.equal(width,1024);assert.equal(height,1024);
      if(tag==='transparent')assert.equal(data[3],0);
      else{
        for(let i=0;i<data.length;i+=4){
          if(![0,255].includes(data[i])||data[i]!==data[i+1]||data[i]!==data[i+2]||data[i+3]!==255)
            assert.fail('GiroCode enthält unerwartete Farbpixel bei '+i/4);
        }
      }
    }
    if(format==='svg')await raster(p,target,key+'.png');
    save(name+'-expected.json',expected);
    say(key+' · '+Buffer.byteLength(canonical)+' Bytes');
    return target;
  };
  async function entry(typ,d){
    await view(p,typ);
    for(const [k,v] of Object.entries(d)){
      if(typeof v==='boolean')await p.locator('#f-'+k).setChecked(v);
      else if(await p.locator('#f-'+k).evaluate(el=>el.tagName)==='SELECT')await select('f-'+k,v);
      else await fill(p,k,v);
    }
    await ok(p);
  }
  async function reject(k,v){
    await fill(p,k,v);assert.equal(await done(p),'failed');
    assert.ok(await p.locator('#download').isDisabled());
    assert.equal(await p.locator('#preview').isVisible(),false);
    assert.ok(await p.locator('#error').textContent());
  }
  async function upload(button,file){
    const [chooser]=await Promise.all([p.waitForEvent('filechooser'),press(button)]);
    await chooser.setFiles(file);
  }
  async function setRange(id,v){
    const r=p.locator('#'+id);await r.focus();await r.press('Home');
    await r.evaluate((el,v)=>{el.value=String(v);el.dispatchEvent(new Event('input',{bubbles:true}))},v);
  }
  try{
    await ok(p);
    assert.equal(await p.locator('a[aria-label*="GitHub"]').getAttribute('href'),'https://github.com/GodModeAI2025/qr-studio');
    if(url.startsWith('file:'))await c.setOffline(true);
    await shot(p,name+'-start');
    const sample='https://example.org/';
    assert.equal(await p.locator('#imageTitle').textContent(),'Papageitaucher');
    const embedded=await p.locator('#sampleImage').getAttribute('src');
    assert.equal(embedded,'data:image/jpeg;base64,'+fs.readFileSync(image).toString('base64'));
    const first=await saveQR('papageitaucher','png',sample);
    await press('#read');await upload('#pickRead',first);
    await p.locator('#found').waitFor();
    assert.equal(await p.locator('#raw').textContent(),sample);
    await press('#transfer');await ok(p);
    assert.equal(await p.locator('#f-text').inputValue(),sample);
    await view(p,'link');await style('photo');
    const link='https://example.org/test?one=1&two=2';
    await reject('url','javascript:alert(1)');
    await fill(p,'url',link);await ok(p);
    await saveQR('photo','svg',link);
    await saveQR('photo','pdf',link);
    await saveQR('photo','jpg',link);
    if(await p.evaluate(()=>document.createElement('canvas').toDataURL('image/webp').startsWith('data:image/webp')))await saveQR('photo','webp',link);
    await upload('#choose',image);await p.locator('#imageTitle').filter({hasText:'papageitaucher.jpg'}).waitFor();
    await ok(p);await press('#editImage');await press('#right');await setRange('zoom',135);
    await setRange('x',22);await setRange('y',-17);await press('#apply');await ok(p);
    await setRange('strength',95);await ok(p);
    await saveQR('upload');
    await press('#save');const project=await download(p,'#ok',name+'-project.json');
    const j=JSON.parse(fs.readFileSync(project,'utf8'));
    assert.equal(j.felder.url,link);assert.ok(j.bild?.startsWith('data:image/png;base64,'));
    assert.equal(j.stil.angle,90);assert.equal(j.stil.zoom,135);
    await press('#reset');await press('#cancel');assert.equal(await data(p),link);
    await press('#reset');await press('#ok');await done(p);
    assert.equal(await p.locator('#f-url').inputValue(),'');
    await press('#menu');await upload('[data-tool="0"]',project);await press('#ok');await ok(p);
    assert.equal(await data(p),link);assert.equal(await p.locator('#imageTitle').textContent(),'Projektbild');
    await saveQR('project','png',link);
    await press('#editImage');await press('#samplePic');await ok(p);
    assert.equal(await p.locator('#imageTitle').textContent(),'Papageitaucher');
    await style('logo');await setRange('logo',20);await ok(p);
    await saveQR('logo','png',link);await saveQR('logo','svg',link);
    await style('classic');
    await press('#colors summary');await press('[data-palette="3"]');await select('shape','soft');await select('eyes','soft');await ok(p);
    await press('#framing summary');await select('frame','bottom');
    await p.locator('#caption').fill('Scannen & lesen <jetzt>');
    await ok(p);await saveQR('rahmen','svg',link);
    await select('shape','dots');await select('frame','top');await select('quiet','6');
    await ok(p);await saveQR('punkte','png',link);
    await p.locator('#transparent').check();await select('frame','none');await ok(p);await saveQR('transparent','png',link);
    await press('#engine summary');await select('ecc','Q');await select('version','8');await select('mask','7');await ok(p);
    await select('encoding','numeric');assert.equal(await done(p),'failed');
    await select('encoding','auto');await ok(p);await press('#status');
    assert.match(await p.locator('#modalBody .facts').textContent(),/Maske7/);await press('#close');
    await press('#restore');await ok(p);
    await entry('text',{text:'Grüße aus dem Studio 🦊\nZeile 2'});
    await saveQR('text','png','Grüße aus dem Studio 🦊\nZeile 2');
    await entry('wlan',{ssid:'WLAN;42',passwort:'Test,Alpha; 42',versteckt:true});
    await saveQR('wlan','png','WIFI:T:WPA;S:WLAN\\;42;P:Test\\,Alpha\\; 42;H:true;;');
    await press('button[aria-label="Passwort zeigen"]');assert.equal(await p.locator('#f-passwort').getAttribute('type'),'text');
    await select('f-sicherheit','nopass');await ok(p);
    assert.equal(await data(p),'WIFI:T:nopass;S:WLAN\\;42;H:true;;');
    await select('f-sicherheit','WPA');await ok(p);
    await entry('kontakt',{vorname:'Marie',nachname:'Muster',email:'kontakt@example.org',mobil:'+49 123 555123'});
    assert.match(await data(p),/^BEGIN:VCARD\r\nVERSION:3.0/);await saveQR('kontakt');
    await press('#moreFields summary');await select('f-format','mecard');await ok(p);await saveQR('mecard');
    await entry('mail',{email:'test@example.org',betreff:'Treffen',text:'Heute? & morgen!'});
    await saveQR('mail','png','mailto:test@example.org?subject=Treffen&body=Heute%3F%20%26%20morgen%21');
    const nummer='+49 123 456789';
    await entry('telefon',{nummer});await saveQR('telefon','png','tel:+49123456789');
    await entry('sms',{nummer,text:'Komme!'});await saveQR('sms','png','sms:+49123456789?body=Komme%21');
    await entry('whatsapp',{nummer,text:'Hallo'});await saveQR('whatsapp','png','https://wa.me/49123456789?text=Hallo');
    await entry('standort',{breite:'48,01',laenge:'-23,5'});await saveQR('standort','png','geo:48.01,-23.5');
    await entry('termin',{titel:'Leseabend',beginn:'2028-07-14T20:30',ende:'2028-07-14T21:45'});
    assert.ok((await data(p)).includes('DTSTART:20280714T183000Z\r\nDTEND:20280714T194500Z'));
    await saveQR('termin');
    await press('#f-ganztag');await fill(p,'ersterTag','2028-02-28');await fill(p,'letzterTag','2028-02-29');await ok(p);
    assert.match(await data(p),/DTEND;VALUE=DATE:20280301/);await saveQR('tage');
    await style('photo');
    await entry('girocode',{name:'Franz Mustermänn',iban:'DE71 1102 2033 0123 4567 89',betrag:'12,30',zweck:'Rechnung 12'});
    assert.equal(await p.locator('#designs').isVisible(),false);
    assert.match(await p.locator('#paymentData').textContent(),/12,30 €/);
    const giro='BCD\n002\n1\nSCT\n\nFranz Mustermänn\nDE71110220330123456789\nEUR12.30\n\n\nRechnung 12';
    await shot(p,name+'-giro-screen');
    await saveQR('giro','png',giro);await saveQR('giro','pdf',giro);await saveQR('giro','svg',giro);
    await reject('betrag','12.309');await fill(p,'betrag','12,30');
    await reject('iban','DE71110220330123456788');await fill(p,'iban','DE71110220330123456789');
    await select('f-art','rf');await reject('referenz','RF18539007547033');await fill(p,'referenz','RF18 5390 0754 7034');
    await press('#moreFields summary');await select('f-version','001');assert.equal(await done(p),'failed');
    await fill(p,'bic','BHBLDEHHXXX');await fill(p,'code','GDDS');await ok(p);
    await saveQR('rf','png','BCD\n001\n1\nSCT\nBHBLDEHHXXX\nFranz Mustermänn\nDE71110220330123456789\nEUR12.30\nGDDS\nRF18539007547034');
    const html=await download(p,'#offline',name+'-offline.html');
    assert.doesNotMatch(fs.readFileSync(html,'utf8'),/Test,Alpha|DE71110220330123456789|Franz Mustermänn|RF18 5390/);
    const fresh=await c.newPage();await fresh.goto(pathToFileURL(html).href);await ok(fresh);assert.equal(await data(fresh),sample);await fresh.close();
    say('Eigenständige HTML-Datei ohne Nutzereingaben');
    await view(p,'link');await ok(p);assert.equal(await p.locator('[data-style="photo"]').getAttribute('aria-pressed'),'true');
    await press('#browserTest');await p.waitForFunction(()=>document.querySelector('#testing').textContent.includes('abgeschlossen'));
    const checks=await p.locator('#modalBody .facts').textContent();console.log(checks);
    assert.match(checks,/QR-Code und LesetestBestandenFoto-QRBestanden/);
    await p.keyboard.press('Escape');
    await press('#about');await press('#modalBody summary');assert.match(await p.locator('#licenses').textContent(),/Papageitaucher/);await press('#close');
    await press('#large');assert.ok(await p.locator('.big-code').isVisible());await p.keyboard.press('Escape');
    await press('#menu');await press('[data-tool="5"]');assert.match(await p.locator('#modalBody').textContent(),/GiroCode/);await press('#close');
    await press('#webmcp');say('WebMCP normal · '+await p.locator('#mcpStatus').textContent());await press('#close');
    assert.deepEqual(violations,[]);
    const storage=await p.evaluate(async()=>({ls:localStorage.length,session:sessionStorage.length,db:typeof indexedDB.databases==='function'?(await indexedDB.databases()).length:0}));
    assert.deepEqual(storage,{ls:0,session:0,db:0});
    save(name+'-result.json',{name,version:b.version(),expected:Object.keys(expected),log,checks,storage,violations});
    say('Bedienung und Downloads bestanden');
  }catch(e){
    await shot(p,name+'-failure');
    console.error('Status',await p.locator('#status').textContent(),await p.locator('#emptyText').textContent(),await p.locator('#notice').textContent());
    console.error(violations);
    throw e;
  }finally{await c.close()}
}
suite(run).catch(failed);
