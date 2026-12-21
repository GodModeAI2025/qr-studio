// UI state is confined to this tab. The offline snapshot predates any user input.
const $=q=>document.querySelector(q);
const all=q=>[...document.querySelectorAll(q)];
const icon=name=>`<svg class="icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><use href="#i-${name}"/></svg>`;
const explain=(el,msg='')=>{el.textContent=msg;el.hidden=!msg};
const write=(selector,value)=>{$(selector).textContent=value};
const hide=(selector,on=true)=>{$(selector).hidden=on};
function facts(el,pairs){
  el.replaceChildren();
  for(const [key,val] of pairs){
    const row=document.createElement('div'),term=document.createElement('dt'),data=document.createElement('dd');
    term.textContent=key;data.textContent=val;row.append(term,data);el.append(row);
  }
}
let timer;
function notify(msg){
  clearTimeout(timer);
  if($('#dialog').open){
    let el=$('#modalNote');
    if(!el){el=document.createElement('p');el.id='modalNote';el.setAttribute('role','status');$('#modalBody').append(el)}
    el.textContent=msg;el.scrollIntoView({block:'nearest'});return;
  }
  explain($('#notice'),msg);
  timer=setTimeout(()=>hide('#notice'),4500);
}
const sample='https://example.org/';
const front=Object.keys(Formats.types).slice(0,5);
const palette=[
  ['Tinte','#101d19','#ffffff'],['Schwarz','#000000','#ffffff'],['Tannengrün','#005340','#f5fff7'],
  ['Ozean','#083e7f','#f3faff'],['Indigo','#472a78','#fcf8ff'],['Bordeaux','#751936','#fff7f9'],
  ['Terrakotta','#7f3015','#fff9ec']
];
const first=()=>({id:'link',drafts:{link:{url:sample}},s:{...Codec.defaults},meta:Formats.newMeta(),
  source:$('#sampleImage'),imageName:'Papageitaucher',example:true});
let state,offline,previewURL='',ready=null,revision=0,debounce,processing=false;
let imageRequest=0,lastFailure='',lastInput=false;
const data=()=>state.drafts[state.id];
const inputOf=k=>document.getElementById('f-'+k);
const native=()=>(state.id==='girocode');
function options(){
  const probe=document.createElement('canvas');
  if(!probe.toDataURL('image/webp').startsWith('data:image/webp')){
    const format=$('#format option[value="webp"]');
    format.disabled=true;format.textContent='WebP · nicht verfügbar';
  }
  for(const [id,min,max,label] of [['quiet',4,16,i=>i],['mask',0,7,i=>i],['version',1,40,i=>i+' · '+(17+4*i)+' × '+(17+4*i)]]){
    const el=$('#'+id);for(let i=min;i<=max;i++)el.add(new Option(label(i),String(i)));
  }
  $('#presets').innerHTML=palette.map(([title,a,b],i)=>`<button aria-label="${title}" title="${title}" data-palette="${i}" style="--swatch:${a};--swatch-paper:${b}"><i></i></button>`).join('');
}
function drawTabs(){
  if(!$('#types button')){
    $('#types').innerHTML=[...front,'more'].map(id=>`<button data-type="${id}" aria-pressed="false"></button>`).join('');
  }
  all('#types button').forEach(button=>{
    const id=button.dataset.type,extra=id==='more',selected=extra?!front.includes(state.id):id===state.id;
    const label=extra?selected?Formats.types[state.id]:{name:'Mehr',icon:'ellipsis'}:Formats.types[id];
    button.setAttribute('aria-pressed',selected);
    button.innerHTML=icon(label.icon)+'<span>'+label.name+'</span>';
    if(extra){button.setAttribute('aria-haspopup','dialog');button.title='Weitere Inhalte auswählen';button.setAttribute('aria-label',label.name+' · Weitere Inhalte auswählen')}
  });
}
function makeField(f){
  const box=document.createElement('div'),ident='f-'+f.key,cur=data()[f.key];
  box.className='field'+(f.half?' half':'');box.dataset.key=f.key;
  const control=document.createElement(f.kind==='area'?'textarea':f.kind==='select'?'select':'input');
  control.id=ident;control.name=f.key;control.autocomplete='off';control.spellcheck=false;control.setAttribute('autocapitalize','off');
  if(f.kind==='check'){control.type='checkbox';control.checked=cur}
  else{
    if(f.kind==='area')control.rows=f.rows;
    else if(f.options)f.options.forEach(([value,label])=>control.add(new Option(label,value)));
    else control.type=f.kind||'text';
    // Validate the entire value. maxlength can silently truncate pasted amounts or account data.
    if(f.mode)control.inputMode=f.mode;
    if(f.example)control.placeholder=f.example;
    if(f.mono)control.className='mono';
    control.value=cur;
  }
  const label=document.createElement('label');
  label.htmlFor=ident;label.textContent=f.label;
  if(f.kind==='check'){
    label.className='check';label.prepend(control);box.append(label);return box;
  }
  const head=document.createElement('div');head.className='label-row';head.append(label);box.append(head);
  if(f.required&&Formats.types[state.id].fields.length>1){
    const mark=document.createElement('b');mark.className='required';mark.textContent='*';mark.setAttribute('aria-hidden','true');label.append(mark);
  }
  if(state.id==='link'){
    const tag=document.createElement('small');tag.className='example';tag.id='example';tag.textContent='Beispiel';tag.hidden=!state.example;head.append(tag);
  }
  if(f.prefix||f.kind==='password'){
    const group=document.createElement('div');group.className='control';
    if(f.prefix)group.innerHTML=icon(f.prefix);
    const action=document.createElement('button');action.className='button flat icon-only';action.type='button';
    if(f.kind==='password'){
      const change=()=>{
        action.title=control.type==='password'?'Passwort zeigen':'Passwort verbergen';action.setAttribute('aria-label',action.title);
        action.innerHTML=icon(control.type==='password'?'eye':'eye-off');
      };
      action.onclick=()=>{control.type=control.type==='password'?'text':'password';change()};change();
    }else{
      action.title='Webadresse löschen';action.setAttribute('aria-label',action.title);action.innerHTML=icon('x');
      action.onclick=()=>{control.value='';control.dispatchEvent(new Event('input',{bubbles:true}));control.focus()};
      control.addEventListener('focus',()=>{if(state.id==='link'&&state.example)control.select()});
    }
    group.append(control,action);box.append(group);
  }else box.append(control);
  return box;
}
function visibility(){
  for(const f of Formats.types[state.id].fields){
    const field=inputOf(f.key),visible=Formats.visible(f,data());
    field.closest('.field').hidden=!visible;
    field.required=!!f.required&&visible;
    field.disabled=!visible;
  }
}
function drawFields(){
  const target=$('#fields'),type=Formats.types[state.id];
  target.className='grid';target.replaceChildren();
  for(const f of type.fields)if(!f.more)target.append(makeField(f));
  if(type.fields.some(f=>f.more)){
    const more=document.createElement('details');more.className='row full';more.id='moreFields';
    const name=native()?'Weitere Zahlungsangaben':state.id==='kontakt'?'Adresse, Notiz und Format':'Weitere Optionen';
    more.innerHTML='<summary>'+name+icon('chevron-down')+'</summary><div class="grid"></div>';
    for(const f of type.fields)if(f.more)more.lastElementChild.append(makeField(f));
    target.append(more);
  }
  visibility();
  explain($('#typeNote'),type.note);
}
function range(el,suffix=' %'){
  el.style.setProperty('--progress',100*(+el.value-Number(el.min))/(Number(el.max)-Number(el.min))+'%');
  write('#v-'+el.id,el.value+suffix);
  el.setAttribute('aria-valuetext',el.value+suffix);
}
function drawSettings(){
  const g=native(),s=state.s,photo=s.style==='photo',logo=s.style==='logo';
  hide('#paymentHint',!g);
  for(const id of ['designs','colors','framing','engine','restore'])hide('#'+id,g);
  hide('#photoPanel',g||(!photo&&!logo));
  if(g)return;
  all('#designs button').forEach(el=>el.setAttribute('aria-pressed',s.style===el.dataset.style));
  const demo=state.source===$('#sampleImage');
  write('#imageTitle',state.imageName);
  $('#imageTitle').toggleAttribute('data-example',demo);
  write('#imageSubtitle',demo?'Beispielbild':'Eigenes Bild');
  write('#choose span',demo?(logo?'Eigenes Logo':'Eigenes Bild'):'Bild ändern');
  write('#photoHelp',photo?'Bild ablegen oder einfügen. Teste den fertigen Code vor dem Druck mit deinem Handy.':'Für ein Logo sind PNGs mit transparentem Hintergrund ideal. Verwende ein eigenes Bild oder ziehe es hierher.');
  hide('#strengthRow',!photo);hide('#logoRow',!logo);
  hide('#colorControls',photo);hide('#photoInk',!photo);
  hide('#captionRow',!['top','bottom'].includes(s.frame));
  const ink=photo?'#000000':s.ink,paper=photo||s.transparent?'#ffffff':s.paper;
  const ratio=Codec.contrast(ink,paper);
  for(const el of all('[data-opt]')){
    const key=el.dataset.opt,val=s[key];
    if(el.type==='checkbox')el.checked=val;
    else if(el.value!==String(val))el.value=val;
    if(el.type==='range')range(el);
    if(el.type==='color')write('#v-'+key,val.toUpperCase());
  }
  $('#paper').disabled=s.transparent;
  $('#ecc').disabled=logo;
  if(logo)$('#ecc').value='H';
  $('.swatches i').style.background=ink;$('.swatches i+i').style.background=paper;
  all('[data-palette]').forEach((el,i)=>el.setAttribute('aria-pressed',palette[i][1]===s.ink&&palette[i][2]===s.paper&&!s.transparent));
  write('#contrast','Kontrast '+ratio.toLocaleString('de-DE',{maximumFractionDigits:1})+'∶1.'+(s.transparent?' Auf Weiß geprüft. Nutze den Code nur auf hellem Untergrund.':''));
  write('#frameLabel',$('#frame').selectedOptions[0].textContent);
  write('#eccLabel',(logo?'H':s.ecc==='auto'?'Automatisch':s.ecc));
  write('#techHint',(logo?'Logos verwenden immer Stufe H. ':photo?'Bei Bildern empfiehlt sich Stufe H. ':'')+
    'Eine höhere Fehlerkorrektur macht den Code robuster, benötigt aber mehr Platz. Der Rand hält das Muster vom Umfeld frei.');
}
let cached=null;
function picture(s){
  const key=[s.style,s.zoom,s.x,s.y,s.angle,s.paper].join('/');
  if(cached?.source===state.source&&key===cached.key)return cached.url;
  const url=Render.crop(state.source,s);
  cached={source:state.source,key,url};
  return url;
}
function thumbnail(){
  if(state.s.style==='classic'||native())return;
  if(state.source.width||state.source.naturalWidth)$('#thumb').src=Render.crop(state.source,state.s,160);
}
function showPayment(text){
  const [,v,,,bic,name,iban,amount,code,ref,subject,info]=text.split('\n');
  const pairs=[['Empfänger',name],['IBAN',iban.match(/.{1,4}/g).join(' ')],['BIC',bic],['Betrag',amount?amount.slice(3).replace('.',',')+' €':'Offen'],
    ['Purpose-Code',code],['Referenz',ref],['Verwendungszweck',subject],['Hinweis',info],['Datenformat','EPC '+v+' · UTF-8']];
  facts($('#paymentData'),pairs.filter(([,v])=>v));hide('#payment',false);
}
function status(kind,title){
  const el=$('#status');
  el.dataset.state=kind;
  el.innerHTML=icon(({ok:'circle-check',progress:'scan-line',failed:'circle-alert',idle:'info'})[kind]);
  el.append(title);
}
function actions(){
  const format=$('#format').value,pdf=format==='pdf',custom=$('#size').value==='other';
  hide('#paperField',!pdf);hide('#sizeField',pdf);hide('#customField',pdf||!custom);
  const transparent=ready?.code.s.transparent;
  const hints={pdf:'Eine PDF-Seite in der gewählten Breite. Beim Drucken „Tatsächliche Größe“ wählen.',
    svg:'Vektorgrafik mit skalierbaren Modulen. Ein Foto oder Logo wird als Rasterbild eingebettet.',jpg:'Komprimiertes Fotoformat. Für scharfe Kanten ist PNG besser geeignet.'};
  const notes=[hints[format],transparent?(['pdf','jpg'].includes(format)?'Transparenz wird durch Weiß ersetzt.':'Auf weißem Untergrund getestet.'):null];
  if(native())notes.push('Die Datei enthält den Code zum Einfügen in eine Rechnung. „Drucken“ ergänzt die Zahlungsdaten zum Vergleichen.');
  explain($('#formatHint'),notes.filter(Boolean).join(' '));
  write('#download span',processing?'Prüfe Ausgabe …':Files.names[format]+' herunterladen');
  let error='';
  if(ready)try{Files.options(ready.code,format,exportWidth())}catch(e){error=e.message}
  explain($('#sizeError'),error);
  $('#download').disabled=!ready||processing||!!error;
  for(const id of ['copy','inspect','print','save','large'])$('#'+id).disabled=!ready||processing;
  hide('#copy',!window.ClipboardItem||!navigator.clipboard?.write);
  hide('#print',typeof window.print!=='function');
}
function exportWidth(){
  if($('#format').value==='pdf')return Number($('#mm').value);
  return $('#size').value==='other'?Number($('#custom').value):Number($('#size').value);
}
function clearPreview(){
  if(previewURL)URL.revokeObjectURL(previewURL);
  previewURL='';$('#preview').removeAttribute('src');hide('.mount');hide('#empty',false);
  $('#printing').replaceChildren();$('#paymentData').replaceChildren();hide('#payment');
}
function invalid(err){
  ready=null;clearPreview();actions();
  const field=inputOf(err.field),isInput=!!field||err.field==='inhalt';
  const empty=!lastInput&&isInput;
  let msg=err.message;
  if(!err.field&&!(err instanceof Error))msg='Die Darstellung konnte nicht erzeugt werden.';
  const location=isInput?'#error':'#designError';
  if(!empty){
    explain($(location),msg);
    if(field){
      field.setAttribute('aria-invalid','true');field.setAttribute('aria-describedby','error');
      field.closest('.control')?.classList.add('invalid');
      if(field.closest('details'))field.closest('details').open=true;
    }
  }
  lastFailure=msg;
  write('#emptyText',msg);
  status(empty?'idle':'failed',empty?'Eingabe fehlt':'Prüfen');
  write('#details',empty?'Bereit für deine Eingabe':'Ausgabe pausiert');
  $('#studio').setAttribute('aria-busy','false');
}
async function generate(n){
  try{
    const id=state.id,values=Formats.clean(id,data()),meta=state.meta;
    const content=Formats.payload(id,values,meta,true);
    const base=Codec.encode(id,content,state.s);
    let code=base,pic='',src='',passed=false;
    const mode=base.s.style;
    if(mode!=='classic'){
      if(!state.source.naturalWidth)await state.source.decode();
      if(n!==revision)return;
      thumbnail();pic=picture(base.s);
    }
    let target=1024;
    try{target=Files.options(base,$('#format').value,exportWidth())}catch{/* Width validation is shown in the export section. */}
    const levels=mode==='photo'?[base.s.strength,...[88,80,68,54,38,20,0].filter(x=>x<base.s.strength)]:
      mode==='logo'?[base.s.logo,...[16,13,10].filter(x=>x<base.s.logo)]:[0];
    for(const level of levels){
      code={...base,s:{...base.s}};
      if(mode==='photo')code.s.strength=level;
      if(mode==='logo')code.s.logo=level;
      src=Render.svg(code,pic,1200);
      passed=await Reader.check(src,code);
      if(n!==revision)return;
      if(passed&&mode!=='classic'){
        const probe=Render.svg(code,pic,target);
        const pixels=await Render.raster(probe,target,true);
        passed=await Reader.exact(pixels,code);
        if(n!==revision)return;
      }
      if(passed)break;
    }
    if(!passed)Formats.fail('gestaltung','Der Lesetest hat den Inhalt nicht sicher erkannt. Wähle eine andere Maske, weniger Text oder den klassischen Stil.');
    const reason=code.s.strength!==base.s.strength?'Für den Lesetest wurde der Bildanteil auf '+code.s.strength+' % reduziert.':
      code.s.logo!==base.s.logo?'Für den Lesetest wurde das Logo auf '+code.s.logo+' % verkleinert.':'';
    explain($('#adjust'),reason);
    clearPreview();
    previewURL=URL.createObjectURL(Render.svgBlob(src));
    $('.mount').classList.toggle('framed',code.s.frame!=='none');
    $('#preview').alt='QR-Code · '+Formats.types[id].name;
    $('#preview').src=previewURL;
    await $('#preview').decode();
    if(n!==revision)return;
    hide('.mount',false);hide('#empty');
    const {size,version}=code.qr;
    write('#details','Version '+version+' · '+size+' × '+size+' · '+code.s.ecc+' · '+code.bytes+' Byte');
    if(id==='girocode')showPayment(content);
    ready={code,picture:pic,values,meta,source:state.source};
    status('ok','Lesbar');
    $('#studio').setAttribute('aria-busy','false');
    actions();syncPrinting();
  }catch(e){if(n===revision)invalid(e)}
}
function refresh(delay=140,clear=false){
  const n=++revision;
  clearTimeout(debounce);
  ready=null;lastFailure='';
  if(clear)clearPreview();
  $('#studio').setAttribute('aria-busy','true');
  status('progress','Prüfe …');write('#details','Lokaler Lesetest …');
  write('#emptyText','Vorschau wird erstellt …');hide('#payment');
  for(const key of ['#error','#designError','#adjust'])explain($(key));
  for(const el of all('#fields [aria-invalid]')){el.removeAttribute('aria-invalid');el.removeAttribute('aria-describedby')}
  for(const el of all('#fields .invalid'))el.classList.remove('invalid');
  $('#printing').replaceChildren();
  actions();
  debounce=setTimeout(()=>generate(n),delay);
}
function rebuild(){
  ++imageRequest;lastInput=false;
  drawTabs();drawFields();drawSettings();thumbnail();refresh(0,true);
  $('.phone-nav a[href="#gestaltung"]').hidden=native();
}
function chooseType(id){
  if(!Object.hasOwn(Formats.types,id)||id===state.id)return;
  state.id=id;
  state.drafts[id]??=Formats.empty(id);
  rebuild();
}
function resetCrop(){Object.assign(state.s,{x:0,y:0,zoom:100,angle:0})}
function drawStyle(name){
  if(native())return;
  if(name!==state.s.style){state.s.style=name;resetCrop()}
  if(name==='classic'){$('#thumb').removeAttribute('src');cached=null}
  drawSettings();thumbnail();refresh(0,true);
}
function bindInputs(){
  $('#types').onclick=e=>{
    const el=e.target.closest('button');
    if(!el)return;
    if(el.dataset.type==='more')moreTypes();else chooseType(el.dataset.type);
  };
  $('#fields').oninput=e=>{
    const el=e.target;
    if(!el.name)return;
    data()[el.name]=el.type==='checkbox'?el.checked:el.value;
    if(state.id==='link'){state.example=false;hide('#example')}
    lastInput=true;visibility();refresh(115,true);
  };
  $('#designs').onclick=e=>{
    const el=e.target.closest('button');if(el)drawStyle(el.dataset.style);
  };
  $('#presets').onclick=e=>{
    const el=e.target.closest('button');if(!el)return;
    const [,ink,paper]=palette[+el.dataset.palette];Object.assign(state.s,{ink,paper,transparent:false});
    drawSettings();refresh(0);
  };
  for(const el of all('[data-opt]'))el.oninput=()=>{
    const k=el.dataset.opt;
    state.s[k]=el.type==='checkbox'?el.checked:typeof Codec.defaults[k]==='number'?Number(el.value):el.value;
    drawSettings();refresh(el.type==='range'||el.type==='color'?100:30);
  };
  for(const id of ['format','size','custom','mm'])$('#'+id).oninput=()=>{
    if(!native()&&state.s.style!=='classic')refresh(id==='custom'?200:0);
    else actions();
  };
  $('#restore').onclick=()=>{
    state.s={...Codec.defaults,style:state.s.style};drawSettings();thumbnail();refresh(0);
    notify('Stileinstellungen zurückgesetzt.');
  };
  $('#reset').onclick=resetDialog;
}
function syncPrinting(){
  const output=$('#printing');output.replaceChildren();
  if(!ready||!previewURL)return;
  const img=new Image();img.src=previewURL;img.alt='QR-Code';
  if(ready.code.id==='girocode'){
    const title=document.createElement('h1'),details=$('#paymentData').cloneNode(true);
    title.textContent='SEPA-Überweisung';details.removeAttribute('id');
    const instruction=document.createElement('p');
    instruction.textContent='Scanne den GiroCode in deiner Banking-App. Vergleiche die Zahlungsdaten vor der Freigabe mit der Rechnung.';
    output.append(title,instruction,details);
  }
  output.append(img);
}
function boot(){
  offline='<!doctype html>\n'+document.documentElement.outerHTML+'\n';
  state=first();options();bindInputs();bindPanels();rebuild();connectMCP();
}
document.addEventListener('DOMContentLoaded',boot,{once:true});
