'use strict';
const {assert,context,ok,done,shot,save,fill,out,path,suite,failed}=require('./base.cjs');
async function run(b,name){
  const cases=[],expected={};
  for(const [width,height,colorScheme] of [[320,640,'light'],[390,844,'dark'],[820,900,'light']]){
    const {c,p,violations}=await context(b,{width,height,colorScheme,hasTouch:true,isMobile:true,deviceScaleFactor:2});
    const tap=async selector=>{
      const target=p.locator(selector);
      await target.evaluate(el=>el.scrollIntoView({block:'center',inline:'nearest'}));
      const hit=await target.evaluate(el=>{
        const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      });
      assert.ok(hit,name+' '+width+' '+selector);
      await target.tap();
    };
    const nav=async id=>{
      await p.locator('.phone-nav a[href="#'+id+'"]').tap();
      await p.locator('.phone-nav a[aria-current][href="#'+id+'"]').waitFor();
    };
    const snap=async label=>p.screenshot({path:path.join(out,name+'-'+width+'-'+label+'.png')});
    const download=async(tag,text)=>{
      const key=name+'-'+width+'-'+tag+'.png';
      const [d]=await Promise.all([p.waitForEvent('download',{timeout:14000}),tap('#download')]);
      await d.saveAs(path.join(out,key));expected[key]=text;
    };
    try{
      await ok(p);await snap('start');
      const value='https://godmodeai2025.github.io/qr-studio/';
      await tap('#f-url');await fill(p,'url',value);await ok(p);
      await nav('gestaltung');await tap('[data-style=logo]');await ok(p);
      await tap('[data-style=photo]');await ok(p);
      await tap('#editImage');await tap('#right');await tap('#left');await snap('ausschnitt');await tap('#apply');await ok(p);
      await nav('vorschau');await snap('vorschau');
      const visible=await p.locator('#preview').evaluate(el=>{
        const r=el.getBoundingClientRect(),nav=document.querySelector('.phone-nav').getBoundingClientRect();
        return r.top>0&&r.bottom<nav.top;
      });
      assert.ok(visible);
      await tap('#large');await p.locator('.big-code').evaluate(el=>el.decode());await snap('scan');await tap('#close');
      await download('foto',value);
      await nav('inhalt');await tap('[data-type=girocode]');await done(p);
      await fill(p,'name','Testkonto');await fill(p,'iban','DE71110220330123456789');await fill(p,'betrag','0,01');
      await fill(p,'zweck','Muster');await ok(p);await nav('vorschau');
      await download('giro','BCD\n002\n1\nSCT\n\nTestkonto\nDE71110220330123456789\nEUR0.01\n\n\nMuster');
      await nav('inhalt');await tap('[data-type=more]');await tap('[data-more=sms]');
      await fill(p,'nummer','+49 123 456 789');await fill(p,'text','Übung & Maß');await ok(p);
      await tap('#read');await tap('#close');await tap('#webmcp');await tap('#close');
      await tap('#menu');await tap('[data-tool="7"]');await snap('serie');await tap('#batchCancel');
      await tap('#reset');await tap('#ok');await done(p);
      assert.ok(await p.locator('#download').isDisabled());
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
      assert.deepEqual(violations,[]);
      cases.push({width,height,colorScheme,visible,violations});
      save(name+'-mobile-expected.json',expected);console.log(name,width,'bestanden');
    }catch(e){await snap('failure');throw e}
    finally{await c.close()}
  }
  save(name+'-touch.json',{name,version:b.version(),cases});
}
suite(run).catch(failed);
