'use strict';
const {assert,context,done,ok,click,view,fill,shot,save,download,data,suite,failed}=require('./base.cjs');
async function run(b,name){
  const {p,c,violations}=await context(b);
  p.setDefaultTimeout(16000);
  const errors=[],variants=[],expected={};
  async function check(id,content,format='png'){
    const status=await done(p);
    if(status!=='ok'){
      errors.push([id,status,await p.locator('#emptyText').textContent()]);
      return;
    }
    const meta=await p.locator('#details').textContent();
    variants.push([id,meta,await p.locator('#adjust').textContent()]);
    if(content!==undefined){
      assert.equal(await data(p),content);
      const key=name+'-limit-'+id+'.'+format;
      try{await download(p,'#download',key);expected[key]=content;save(name+'-boundaries-expected.json',expected)}
      catch(e){errors.push([id,'export',await p.locator('#notice').textContent()])}
    }
  }
  async function range(id,v){
    await p.locator('#'+id).evaluate((el,n)=>{el.value=n;el.dispatchEvent(new Event('input',{bubbles:true}))},v);
  }
  const sel=(id,val)=>p.locator('#'+id).selectOption(String(val));
  await ok(p);await view(p,'girocode');
  await fill(p,'name','Ä'.repeat(69));await fill(p,'iban','DE71110220330123456789');await fill(p,'betrag','104,23');
  await fill(p,'zweck','B'.repeat(105));await click(p,'#moreFields summary');
  const lead='BCD\n002\n1\nSCT\n\n'+'Ä'.repeat(69)+'\nDE71110220330123456789\nEUR104.23\n\n\n'+'B'.repeat(105)+'\n';
  const info='X'.repeat(331-Buffer.byteLength(lead));
  await fill(p,'info',info);await check('331',lead+info);
  await fill(p,'info',info+'b');assert.equal(await done(p),'failed');
  assert.match(await p.locator('#error').textContent(),/332 von/);
  await fill(p,'info','');await fill(p,'betrag','999999999,999');assert.equal(await done(p),'failed');
  assert.equal(await p.locator('#f-betrag').inputValue(),'999999999,999');
  await view(p,'text');await click(p,'[data-style=classic]');await fill(p,'text','QR42');
  await click(p,'#engine summary');
  for(let i=1;i<=40;i++){
    await sel('version',i);await check('v'+i,[1,7,10,26,40].includes(i)?'QR42':undefined);
  }
  console.log('Versionen',variants.length,errors);
  await sel('version',0);await sel('ecc','L');
  for(const text of ['a'.repeat(2953),'Z'.repeat(4296),'7'.repeat(7089)]){
    await fill(p,'text',text);await check(text.length,text);
  }
  await fill(p,'text','a'.repeat(2954));assert.equal(await done(p),'failed');
  await fill(p,'text','Hallo QR Studio');await sel('ecc','auto');await click(p,'[data-style=photo]');
  const ref='https://godmodeai2025.github.io/qr-studio/';
  await view(p,'link');await fill(p,'url',ref);
  for(const strength of [0,50,80,100]){
    await range('strength',strength);await check('bild-'+strength,ref);
  }
  await range('strength',80);
  for(const size of [512,2048,3072,4096]){
    await sel('size',size);await check(size+'px',ref);
  }
  await sel('size','other');await p.locator('#custom').fill('256');await done(p);
  assert.ok(await p.locator('#download').isDisabled());assert.ok(await p.locator('#sizeError').textContent());
  await sel('size','1024');
  await sel('format','pdf');await p.locator('#mm').fill('12');await done(p);
  assert.ok(await p.locator('#download').isDisabled());await p.locator('#mm').fill('40');await check('40mm',ref,'pdf');
  await sel('format','png');
  for(let i=0;i<8;i++){
    await sel('mask',i);await check('mask-'+i,ref);
  }
  await sel('mask','-1');
  for(const s of ['classic','photo','logo']){
    await click(p,'[data-style='+s+']');await check(s,ref);
  }
  await fill(p,'url','https://example.org/');
  await p.locator('#f-url').fill('https://example.org/b');
  await p.locator('#f-url').fill('https://example.org/c');
  await ok(p);assert.equal(await data(p),'https://example.org/c');
  await click(p,'#reset');await click(p,'#ok');await done(p);
  assert.ok(await p.locator('#download').isDisabled());assert.equal(await p.locator('#preview').isVisible(),false);
  await shot(p,name+'-empty');
  save(name+'-edge.json',{name,version:b.version(),variants,errors,violations});
  console.log(name,variants.length,'Fälle',errors);
  assert.deepEqual(errors,[]);assert.deepEqual(violations,[]);await c.close();
}
suite(run).catch(failed);
