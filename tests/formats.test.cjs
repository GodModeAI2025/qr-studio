'use strict';
const fs=require('node:fs'),vm=require('node:vm');
const crypto=require('node:crypto').webcrypto;
const assert=require('node:assert/strict');
const test=require('node:test');
const src=['vendor/qrcodegen.js','src/formats.js','src/codec.js','src/render.js','src/files.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n');
const {Formats:F,Codec:C,Render:R,Files:O}=vm.runInNewContext(src+'\n;({Formats,Codec,Render,Files})',{crypto,URL,TextEncoder,Blob});
const fail=(fn,field)=>assert.throws(fn,e=>e.field===field);
const payload=(id,fields)=>F.payload(id,fields,undefined,true);
const qr=(value,s)=>C.encode('text',value,{style:'classic',...s});
const bank={name:'Franz Mustermänn',iban:'DE71110220330123456789'};
const rf='RF18539007547034';
const bic='BHBLDEHHXXX';
const pay=extras=>payload('girocode',{...bank,...extras});
test('EPC-Beispiel mit RF, BIC, UTF-8 und Zweckcode',()=>{
  const text=pay({version:'001',bic,art:'rf',referenz:rf,code:'GDDS',betrag:'12,30'});
  assert.equal(text,['BCD','001','1','SCT',bic,bank.name,bank.iban,'EUR12.30','GDDS',rf].join('\n'));
  assert.equal(F.bytes(text).length,text.length+1);
  const c=C.encode('girocode',text,{style:'logo',version:40,ecc:'L',mask:2,frame:'bottom',transparent:true});
  assert.equal(c.s.style,'classic');assert.equal(c.s.encoding,'byte');assert.equal(c.s.ecc,'M');
  assert.equal(c.s.quiet,4);assert.equal(c.s.ink,'#000000');assert.equal(c.s.paper,'#ffffff');
  assert.equal(c.s.frame,'none');assert.equal(c.s.transparent,false);assert.ok(c.qr.version<=13);
  assert.doesNotMatch(R.svg(c),/<image|<text|xlink:href=/);
});
test('EPC 002 frei oder ohne Betrag, keine leere Schlusszeile, kein Rundungsverlust',()=>{
  const head='BCD\n002\n1\nSCT\n\n'+bank.name+'\n'+bank.iban;
  assert.equal(pay({}),head);
  assert.equal(pay({betrag:'0.01'}),head+'\nEUR0.01');
  assert.equal(pay({iban:'de71 1102 2033 0123 4567 89',betrag:'999999999,99',zweck:'R-207'}),head+'\nEUR999999999.99\n\n\nR-207');
  assert.equal(pay({zweck:'Öl 4',info:'Info'}),head+'\n\n\n\nÖl 4\nInfo');
  assert.equal(pay({art:'rf',referenz:'rf18 5390 0754 7034'}),head+'\n\n\n'+rf);
  for(const amount of ['0','00,00','-1','1,0,1','1.345,25','1.2.3','1.000','1e3','1.2€','1000000000','1.'])fail(()=>pay({betrag:amount}),'betrag');
});
test('IBAN, BIC und Verwendungszweck gegenprüfen',()=>{
  for(const iban of ['DE71110220330123456788','DE71','ZZ71110220330123456789','DE71 1102 2033 0123 4567 8Z','DE71-1102'])fail(()=>pay({iban}),'iban');
  assert.ok(pay({iban:'DE89370400440532013000'}).endsWith('DE89370400440532013000'));
  assert.ok(pay({iban:'FR1420041010050500013M02606'}).endsWith('FR1420041010050500013M02606'));
  fail(()=>pay({iban:'GB82WEST12345698765432'}),'bic');
  assert.match(pay({iban:'GB82WEST12345698765432',bic:'WESTGB2L'}),/WESTGB2L/);
  fail(()=>pay({version:'001'}),'bic');
  for(const b of ['123','12XXDEFF','XXAB12DD','aaaabbbcX'])fail(()=>pay({bic:b}),'bic');
  for(const ref of ['RF18539007547035','RF123invalid','RF00','RF18-539007547034'])fail(()=>pay({art:'rf',referenz:ref}),'referenz');
  fail(()=>pay({art:'rf',referenz:rf,zweck:'Nein'}),'zweck');
  fail(()=>pay({zweck:'Nein',referenz:rf}),'referenz');
  fail(()=>pay({code:'ABC*'}),'code');
  fail(()=>pay({name:'Test\nFremder'}),'name');
  fail(()=>pay({name:'Test\u202E'}),'name');
});
test('EPC-Maximum 331 Byte entspricht Version 13-M',()=>{
  const details={name:'Ö'.repeat(69),betrag:'104,23',zweck:'B'.repeat(105),info:'A'};
  details.info='X'.repeat(332-F.bytes(pay(details)).length);
  const text=pay(details);
  assert.equal(F.bytes(text).length,331);
  assert.equal(C.encode('girocode',text,{}).qr.version,13);
  fail(()=>pay({...details,info:details.info+'a'}),'inhalt');
  fail(()=>pay({zweck:'X'.repeat(141)}),'zweck');
});
test('URL-Kanonisierung, keine Anmeldedaten oder ausführbaren Schemata',()=>{
  assert.equal(payload('link',{url:'example.org/ä?q=1&x=2'}),'https://example.org/%C3%A4?q=1&x=2');
  assert.equal(payload('link',{url:'http://localhost:9000/x'}),'http://localhost:9000/x');
  for(const url of ['javascript:alert(1)','blob:https://example.org','data:text/html,test','file:///xyz','https://user:pass@example.org','x','<svg>'])fail(()=>payload('link',{url}),'url');
  assert.equal(payload('text',{text:'  🦊\nZeile 2  '}),'  🦊\nZeile 2  ');
  fail(()=>payload('text',{text:'\uD83C'}),'text');
  fail(()=>payload('__proto__',{}),'typ');
  fail(()=>payload('text',JSON.parse('{"text":"a","__proto__":{}}')),'felder');
  fail(()=>payload('text',{text:[]}),'text');
});
test('WLAN trennt Felder und bewahrt Leerzeichen',()=>{
  const wlan=extra=>payload('wlan',{ssid:'My;Net:1',...extra});
  assert.equal(wlan({passwort:' a,b"c\\d ',versteckt:true}),'WIFI:T:WPA;S:My\\;Net\\:1;P: a\\,b\\"c\\\\d ;H:true;;');
  assert.equal(wlan({sicherheit:'nopass'}),'WIFI:T:nopass;S:My\\;Net\\:1;;');
  fail(()=>wlan({sicherheit:'nopass',passwort:'bitte nicht'}),'passwort');
  fail(()=>wlan({ssid:'ä'.repeat(17),passwort:'123456789'}),'ssid');
});
test('Kontaktformate, Zeilenfaltung und Unicode',()=>{
  const contact={vorname:'Üli',nachname:'Muster',mobil:'+49 (151) 555-22 33',notiz:'A;B,C\n'+('🦊'.repeat(70))};
  const v=payload('kontakt',contact);
  assert.ok(v.startsWith('BEGIN:VCARD\r\nVERSION:3.0\r\nN:Muster;Üli;;;\r\nFN:Üli Muster'));
  assert.match(v,/TEL;TYPE=cell:\+491515552233/);
  assert.match(v,/NOTE:A\\;B\\,C\\n/);
  assert.ok(v.split('\r\n').every(l=>Buffer.byteLength(l)<=75));
  assert.equal((v.match(/🦊/gu)||[]).length,70);
  assert.match(payload('kontakt',{...contact,format:'4.0'}),/;VALUE=uri:tel:\+491515552233/);
  assert.ok(payload('kontakt',{...contact,format:'mecard'}).startsWith('MECARD:N:Muster,Üli;'));
  fail(()=>payload('kontakt',{}),'vorname');
  fail(()=>payload('kontakt',{vorname:'a',geburtstag:'2026-02-29'}),'geburtstag');
});
test('Termin, Schaltjahr, inklusive Endtage und Zeitangaben',()=>{
  const event=extras=>payload('termin',{titel:'Vortrag,\n'.trim(),...extras});
  const all=event({ganztag:true,ersterTag:'2028-02-27',letzterTag:'2028-02-29'});
  assert.match(all,/DTSTART;VALUE=DATE:20280227\r\nDTEND;VALUE=DATE:20280301/);
  assert.match(all,/SUMMARY:Vortrag\\,/);
  fail(()=>event({ganztag:true,ersterTag:'2026-12-10',letzterTag:'2026-12-09'}),'letzterTag');
  const times={beginn:'2028-10-10T18:35',ende:'2028-10-10T20:35'};
  const rendered=event(times);
  assert.ok(rendered.includes('DTSTART:'+new Date(times.beginn).toISOString().replace(/[-:]/g,'').replace('.000Z','Z')));
  fail(()=>event({...times,ende:times.beginn}),'ende');
});
test('E-Mail, Telefon, SMS, WhatsApp und Standort',()=>{
  const nummer='+49 (123) 456-789';
  assert.equal(payload('mail',{email:'test@example.org',betreff:'Frage & Rat',text:'Hi\nSie'}),'mailto:test@example.org?subject=Frage%20%26%20Rat&body=Hi%0D%0ASie');
  fail(()=>payload('mail',{email:'a@example.org\nbcc:aa'}),'email');
  assert.equal(payload('telefon',{nummer}),'tel:+49123456789');
  assert.equal(payload('sms',{nummer,text:'Hallo & du?'}),'sms:+49123456789?body=Hallo%20%26%20du%3F');
  assert.equal(payload('sms',{nummer,text:'Hallo',format:'smsto'}),'SMSTO:+49123456789:Hallo');
  assert.equal(payload('whatsapp',{nummer,text:'Hallo!'}),'https://wa.me/49123456789?text=Hallo%21');
  fail(()=>payload('whatsapp',{nummer:'01701234567'}),'nummer');
  assert.equal(payload('standort',{breite:'52,5',laenge:'−7.85'}),'geo:52.5,-7.85');
  fail(()=>payload('standort',{breite:'91',laenge:'0'}),'breite');
});
test('Alle QR-Versionen, Masken, Funktionsmuster und Korrekturstufen',()=>{
  for(let i=1;i<=40;i++){
    const ecc=['L','M','Q','H'][i%4];
    const c=qr('42',{version:i,mask:i%8,ecc});
    assert.equal(c.qr.size,17+i*4);assert.equal(c.qr.version,i);assert.equal(c.qr.mask,i%8);assert.equal(c.s.ecc,ecc);
    assert.ok(c.qr.isFunction[0][0]&&c.qr.isFunction[6][11]);assert.equal(c.qr.isFunction.at(-1).at(-1),false);
  }
  assert.equal(qr('7'.repeat(7089),{ecc:'L',encoding:'numeric'}).qr.version,40);
  assert.equal(qr('a'.repeat(2953),{ecc:'L',encoding:'byte'}).qr.version,40);
  fail(()=>qr('a'.repeat(2954),{ecc:'L',encoding:'byte'}),'inhalt');
  fail(()=>qr('9abc',{encoding:'numeric'}),'encoding');
  fail(()=>qr('9abc',{encoding:'alnum'}),'encoding');
  fail(()=>qr('a'.repeat(50),{version:1}),'version');
});
test('Optionen, Ruhezone, XML-Schutz und Mindestauflösung',()=>{
  const c=qr('abc',{frame:'top',caption:'<&" onload="hello">'});
  const s=R.svg(c);
  assert.match(s,/&lt;&amp;&quot; onload=&quot;hello&quot;&gt;/);assert.doesNotMatch(s,/<script| onload="/);
  assert.equal(C.encode('text','test',{style:'logo',ecc:'L'}).s.ecc,'H');
  fail(()=>qr('test',{quiet:3}),'quiet');
  fail(()=>qr('test',{ink:'#ffffff'}),'ink');
  fail(()=>qr('test',{paper:'#000000'}),'ink');
  fail(()=>qr('test',{shape:'xxx'}),'shape');
  assert.throws(()=>O.options(qr('x',{version:40}),'png',512));
  assert.throws(()=>O.options(qr('x',{version:40}),'pdf',20));
  assert.equal(O.options(c,'pdf',70),2048);
  assert.throws(()=>R.svg(C.encode('text','a',{}),'data:image/svg+xml,<svg/>'));
});
