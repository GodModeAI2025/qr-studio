'use strict';
const {suite,context,ok,fill,save,out,path,failed}=require('./base.cjs');
async function run(b,name){
  const values=[];
  for(const dpr of [1,2]){
    const {p,c}=await context(b,{deviceScaleFactor:dpr,hasTouch:true});
    await ok(p);
    for(const [j,url] of ['https://example.org/','https://godmodeai2025.github.io/qr-studio/','https://example.org/veranstaltung?name=sommer2026&einladung=1'].entries()){
      await fill(p,'url',url);
      for(const pct of [80,88,92,96,100]){
        await p.locator('#strength').evaluate((el,n)=>{el.value=n;el.dispatchEvent(new Event('input',{bubbles:true}))},pct);
        await ok(p);
        for(const [width,height] of [[320,648],[390,844],[1360,960]]){
          await p.setViewportSize({width,height});await p.locator('#preview').evaluate(el=>el.scrollIntoView({block:'center'}));
          const id=[name,j,pct,width,dpr].join('-');
          const adjust=await p.locator('#adjust').textContent();
          await p.locator('#preview').screenshot({path:path.join(out,id+'.png'),animations:'disabled'});
          values.push([id,url,pct,width,dpr,adjust]);
        }
      }
    }
    await c.close();
  }
  save(name+'-readability.json',values);save(name+'-photo-expected.json',Object.fromEntries(values.map(([id,text])=>[id+'.png',text])));console.log(name,values.length,'Bildschirmaufnahmen');
}
suite(run).catch(failed)
