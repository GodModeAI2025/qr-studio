'use strict';
const {assert,context,done,ok,click,view,fill,shot,save,suite,failed}=require('./base.cjs');
async function measure(page){
  return page.evaluate(()=>{
    const issues=[];
    const width=innerWidth;
    if(document.documentElement.scrollWidth>width+1)issues.push(['document',document.documentElement.scrollWidth-width]);
    const dialog=document.querySelector('dialog[open]');
    const root=dialog||document;
    const elements=root.querySelectorAll('button,a[href],label,select,.slider,input,summary,.picker,h1,h2,.status,.main-actions,textarea,.field,.hint,.error,dd,dt');
    const key=el=>el.id||el.getAttribute('aria-label')||el.innerText?.trim().slice(0,20)||el.className||el.tagName;
    for(const el of elements){
      const r=el.getBoundingClientRect();
      if(!r.width||!r.height||el.classList.contains('skip')||el.type==='file')continue;
      if(r.left<-.6||r.right>width+.6)issues.push(['outside',key(el),r.left,r.right]);
      if(el.matches('button,a,summary,label,.slider,.main-actions,.picker,.hint,.error,dd,dt,h1,h2')&&el.scrollWidth>el.clientWidth+1&&getComputedStyle(el).display!=='inline')issues.push(['clip',key(el),el.scrollWidth-el.clientWidth]);
      if(el.matches('.slider')){
        const label=el.querySelector('label'),bar=el.querySelector('input'),value=el.querySelector('output');
        const [l,b,v]=[label,bar,value].map(n=>n.getBoundingClientRect());
        const sameRow=(u,w)=>Math.min(u.bottom,w.bottom)>Math.max(u.top,w.top);
        if(sameRow(l,b)&&l.right+4>b.left||sameRow(b,v)&&b.right>v.left)issues.push(['overlap',key(label)]);
      }
    }
    for(const group of ['.bar','nav','#designs','#types','.heading','.main-actions','.second-actions','#presets','.picker','.grid','.actions']){
      for(const row of root.querySelectorAll(group)){
        const controls=[...row.children].filter(c=>c.clientWidth&&c.clientHeight&&getComputedStyle(c).display!=='contents');
        for(let i=0;i<controls.length;i++)for(const other of controls.slice(i+1)){
          const a=controls[i].getBoundingClientRect(),b=other.getBoundingClientRect();
          if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)issues.push(['intersection',key(controls[i]),key(other)]);
        }
      }
    }
    return issues;
  });
}
async function run(b,name){
  const {p,c,violations}=await context(b,{width:1360,height:900});
  const bad=[],passes=[],audit=[];
  async function measureAll(mode,screenshot=false){
    for(const width of [320,375,390,430,535,620,768,820,881,960,1024,1360,1536]){
      const height=width<420?790:950;
      await p.setViewportSize({width,height});
      const issues=await measure(p);
      if(issues.length)bad.push([mode,width,issues]);else passes.push([mode,width]);
      if(screenshot&&[320,390,1360].includes(width))await shot(p,name+'-'+mode+'-'+width);
    }
  }
  async function axe(mode){
    const checks=await p.evaluate(async()=>{
      const a=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});
      return {rules:a.passes.length,manual:a.incomplete.map(x=>x.id),errors:a.violations.map(v=>[v.id,v.nodes.slice(0,5).map(n=>n.target+' '+n.failureSummary.slice(0,200))])};
    });
    audit.push([mode,checks]);
    if(checks.errors.length)console.log(mode,checks.errors);
  }
  await ok(p);await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
  await measureAll('licht',true);await axe('Start');
  await p.emulateMedia({colorScheme:'dark'});await measureAll('dunkel',true);await axe('Dunkel');
  await p.emulateMedia({colorScheme:'light'});
  await click(p,'#editImage');await measureAll('crop',true);await axe('Bild');await p.keyboard.press('Escape');
  await click(p,'#webmcp');await measureAll('mcp');await axe('WebMCP');await p.keyboard.press('Escape');
  await click(p,'#read');await measureAll('read');await axe('Lesen');await p.keyboard.press('Escape');
  await click(p,'[data-style=classic]');await ok(p);
  for(const s of ['colors','framing','engine'])await click(p,'#'+s+' summary');
  await p.locator('#frame').selectOption('top');await ok(p);await measureAll('optionen');await axe('Optionen');
  for(const [id,title] of [['girocode','GiroCode'],['kontakt','Kontakt'],['wlan','WLAN'],['termin','Termin'],['whatsapp','WhatsApp']]){
    await view(p,id);
    if(await p.locator('#moreFields').isVisible())await click(p,'#moreFields summary');
    if(id==='girocode'){await fill(p,'name','Lange Angabe Überweisung');await fill(p,'iban','DE71110220330123456789');await ok(p)}
    await measureAll(id);if(id==='girocode'||id==='kontakt'||id==='wlan')await axe(title);
  }
  await view(p,'link');await click(p,'[data-style=photo]');await ok(p);
  await p.addStyleTag({content:'html{font-size:135%!important}'});
  await measureAll('schrift',true);await axe('135% Schrift');
  save(name+'-layout.json',{name,version:b.version(),bad,passes,audit,violations});
  console.log(name,passes.length,'pass',bad.length,'layout errors',audit.reduce((s,[,a])=>s+a.errors.length,0),'axe errors');
  console.log(bad.slice(0,4));assert.deepEqual(violations,[]);assert.equal(bad.length,0);
  assert.equal(audit.reduce((s,[,a])=>s+a.errors.length,0),0);
  await c.close();
}
suite(run).catch(failed);
