let focusReturn,dialogPass=0;
function modal(view,title,markup){
  const dlg=$('#dialog');
  ++dialogPass;
  if(!dlg.open)focusReturn=document.activeElement;
  dlg.dataset.view=view;
  write('#modalHeading',title);
  $('#modalBody').innerHTML=markup;
  hide('#notice');
  if(!dlg.open)dlg.showModal();
  dlg.scrollTop=0;$('#close').focus({preventScroll:true});
  return dialogPass;
}
function closeModal(focus){
  const dlg=$('#dialog');if(!dlg.open&&!dlg.dataset.view)return;
  ++dialogPass;
  dlg.close();
  delete dlg.dataset.view;$('#modalBody').replaceChildren();
  const target=focus||focusReturn;
  if(target?.isConnected&&!target.disabled)target.focus({preventScroll:!focus});
}
function moreTypes(){
  const extra=Object.entries(Formats.types).slice(front.length);
  modal('more','Weitere Inhalte',
    '<div class="grid more">'+extra.map(([id,t])=>`<button class="more-type" data-more="${id}" aria-pressed="${state.id===id}">${icon(t.icon)}${t.name}</button>`).join('')+'</div>');
  all('[data-more]').forEach(btn=>btn.onclick=()=>{chooseType(btn.dataset.more);closeModal($('#types [data-type="more"]'))});
}
function confirmAction(title,message,caption,fn,danger=false){
  modal('confirm',title,'<p id="question"></p><div class="actions"><button id="cancel" class="button normal">Abbrechen</button><button id="ok" class="button '+(danger?'normal danger':'primary')+'"></button></div>');
  write('#question',message);write('#ok',caption);
  $('#cancel').onclick=()=>closeModal();
  $('#ok').onclick=()=>{closeModal();fn()};
  $('#cancel').focus();
}
function resetDialog(){
  confirmAction('Neuen Code erstellen?','Alle Eingaben, eigenen Bilder und Einstellungen dieses Tabs werden gelöscht. Bereits gespeicherte Dateien bleiben erhalten.','Neu beginnen',()=>{
    state=first();state.drafts.link.url='';state.example=false;cached=null;
    $('#thumb').removeAttribute('src');$('#pick').value='';
    for(const el of all('details'))el.open=false;
    $('#format').value='png';$('#size').value='1024';$('#mm').value='80';$('#custom').value='800';
    rebuild();$('#inhalt').scrollIntoView();inputOf('url').focus({preventScroll:true});
  },true);
}
function pick(accept,fn){
  const input=$('#pick');input.value='';input.accept=accept;
  input.onchange=()=>{
    const file=input.files[0];input.value='';input.onchange=null;
    if(file)fn(file);
  };
  input.click();
}
function droppable(area,fn){
  area.ondragover=e=>{e.preventDefault();area.classList.add('drag')};
  area.ondragleave=e=>{if(!area.contains(e.relatedTarget))area.classList.remove('drag')};
  area.ondrop=e=>{e.preventDefault();area.classList.remove('drag');const f=e.dataTransfer.files[0];if(f)fn(f)};
}
async function setImage(file){
  const request=++imageRequest;
  try{
    const img=await Render.photo(file);
    if(request!==imageRequest||native())return;
    state.source=img;state.imageName=file.name||'Eigenes Bild';
    resetCrop();drawStyle(state.s.style==='classic'?'photo':state.s.style);
  }catch(e){if(request===imageRequest)notify(e.message)}
}
function editImage(){
  const cfg={...state.s},samplePic=state.source===$('#sampleImage');
  const controls=[['zoom','Zoom',100,300],['x','Horizontal',-100,100],['y','Vertikal',-100,100]];
  modal('crop','Bildausschnitt',`<img id="cropView" alt="Gewählter Bildausschnitt">
    <div class="crop-actions">
    <button class="button normal icon-only" id="left" title="Nach links drehen" aria-label="Nach links drehen">${icon('rotate-ccw')}</button>
    <button class="button normal icon-only" id="right" title="Nach rechts drehen" aria-label="Nach rechts drehen">${icon('rotate-cw')}</button>
    <button class="button normal" id="center">Zurücksetzen</button></div>
    ${controls.map(([id,name,min,max])=>`<div class="slider"><label for="${id}">${name}</label><input id="${id}" type="range" min="${min}" max="${max}"><output id="v-${id}" for="${id}"></output></div>`).join('')}
    <p class="hint">Zoome hinein, um den Ausschnitt in beide Richtungen zu verschieben. Drehung und Zuschnitt gelten nur für diesen Code.</p>
    <div class="actions">${samplePic?'':`<button class="button flat" id="samplePic">Beispielbild nutzen</button>`}
    <button class="button primary" id="apply">Übernehmen</button></div>`);
  function paint(){
    $('#cropView').src=Render.crop(state.source,cfg,520);
    const w=state.source.naturalWidth,h=state.source.naturalHeight;
    const base=cfg.style==='logo'?Math.max(w,h):Math.min(w,h);
    for(const [k] of controls){
      const el=$('#'+k);el.value=cfg[k];range(el);
      if(k!=='zoom'){
        const horizontal=k==='x',rotated=cfg.angle%180!==0;
        const extent=horizontal!==rotated?w:h;
        el.disabled=Math.abs(extent*cfg.zoom/100-base)<.001;
      }
    }
  }
  for(const [k] of controls)$('#'+k).oninput=e=>{cfg[k]=+e.target.value;paint()};
  for(const [k,amount] of [['left',270],['right',90]])$('#'+k).onclick=()=>{cfg.angle=(cfg.angle+amount)%360;cfg.x=cfg.y=0;paint()};
  $('#center').onclick=()=>{Object.assign(cfg,{x:0,y:0,zoom:100,angle:0});paint()};
  if(!samplePic)$('#samplePic').onclick=()=>{
    state.source=$('#sampleImage');state.imageName='Papageitaucher';cached=null;resetCrop();closeModal();
    drawSettings();thumbnail();refresh(0,true);
  };
  $('#apply').onclick=()=>{state.s=cfg;closeModal();thumbnail();refresh(0)};
  paint();
}
function big(){
  if(!ready)return;
  modal('large','Code scannen','<img class="big-code" alt="Vergrößerter QR-Code"><p class="hint">Mit einem zweiten Gerät testen. Vergleiche den erkannten Inhalt vor der Verwendung.</p>');
  $('.big-code').src=previewURL;
}
function statusInfo(){
  modal('check','Lokaler Lesetest',`<p id="checkResult" role="status"></p><dl class="facts"></dl>
  <p>Der zweite QR-Leser jsQR liest die erzeugte Grafik im Browser aus. Erst wenn die erkannten Bytes dem Inhalt entsprechen, wird der Download freigegeben.</p>
  <p>Abstand, Papier, Licht und Kamera wirken sich auf echte Scans aus. Teste besonders Foto- und Logo-Codes vor dem Verteilen mit deinem Zielgerät.</p>
  <p class="hint">Der Lesetest überprüft weder die Erreichbarkeit von Links noch die Annahme durch eine bestimmte Banking-App.</p>`);
  write('#checkResult',ready?'Die Vorschau stimmt Byte für Byte mit dem erzeugten Inhalt überein.':lastFailure||'Die Prüfung läuft. Nach einer Änderung wird erneut geprüft.');
  if(ready){
    const {qr,s,bytes}=ready.code;
    facts($('#modalBody .facts'),[['QR-Version',qr.version],['Matrix',qr.size+' × '+qr.size+' Module'],['Fehlerkorrektur',s.ecc],
      ['Maske',qr.mask],['Rand',s.quiet+' Module'],['Inhalt',bytes+' Byte'],['Leser',Reader.threaded()?'jsQR im Web Worker':'jsQR im Browser']]);
  }
}
async function copyText(value){
  try{await navigator.clipboard.writeText(value);notify('Inhalt kopiert.')}
  catch{notify('Kopieren ist gesperrt. Markiere den Inhalt und kopiere ihn manuell.')}
}
function inspect(){
  if(!ready)return;
  const {code}=ready;
  modal('data','Codierter Inhalt',`<p>${Formats.types[code.id].name} · ${code.bytes} Byte</p>
  <pre tabindex="0" aria-label="Vollständiger Inhalt" id="raw"></pre>
  <p class="hint">Alle hier sichtbaren Daten kann auch jede Person mit dem QR-Code lesen. Es wird keine Adresse geöffnet.</p>
  <div class="actions"><button class="button normal" id="clipText">${icon('copy')}Inhalt kopieren</button></div>`);
  write('#raw',code.text);
  $('#clipText').onclick=()=>copyText(code.text);
}
function readCode(){
  const pass=modal('read','QR-Code lesen',`<div id="dropRead">
  ${icon('scan-qr-code')}<strong>Bild oder Screenshot hier ablegen</strong>
  <button class="button normal" id="pickRead">${icon('image-plus')}Bild wählen</button>
  <span class="hint">PNG, JPEG, GIF, AVIF oder WebP bis 25 MB</span></div>
  <p id="readMsg" role="status">Du kannst auch ein Bild aus der Zwischenablage einfügen. Erkannte Links werden nie automatisch geöffnet.</p>
  <div id="found" hidden><pre tabindex="0" id="raw" aria-label="Gelesene Daten"></pre>
  <div class="actions"><button class="button normal" id="clipText">Kopieren</button>
  <button class="button primary" id="transfer">Als Text nutzen</button></div></div>`);
  let request=0;
  async function read(file){
    const i=++request;
    if(pass!==dialogPass)return;
    hide('#found');write('#raw','');write('#readMsg','Lese Bild …');
    try{
      const pic=await Render.photo(file),hit=await Reader.inspect(pic);
      if(pass!==dialogPass||request!==i)return;
      if(!hit)throw Error('Kein lesbarer QR-Code gefunden. Probiere einen hellen, scharfen Ausschnitt mit etwas Rand.');
      if(!hit.data)throw Error('Der Code enthält keine lesbaren Textdaten.');
      write('#readMsg','Version '+hit.version+' · '+hit.bytes.length+' Byte. Prüfe den Inhalt, bevor du ihn verwendest.');
      write('#raw',hit.data);hide('#found',false);
      $('#clipText').onclick=()=>copyText(hit.data);
      $('#transfer').onclick=()=>{
        let content;
        try{content=Formats.payload('text',{text:hit.data})}catch(e){notify(e.message);return}
        const apply=()=>{
          state.id='text';state.drafts.text={text:content};state.s={...Codec.defaults,style:'classic'};
          closeModal();rebuild();inputOf('text').focus();
        };
        if(state.drafts.text?.text)confirmAction('Text ersetzen?','Der erkannte Code ersetzt deinen bisherigen Textentwurf.','Als Text nutzen',apply);
        else apply();
      };
    }catch(e){if(pass===dialogPass&&request===i)write('#readMsg',e.message)}
  }
  $('#pickRead').onclick=()=>pick(Files.types,read);
  droppable($('#dropRead'),read);
  $('#dropRead').addEventListener('pasted-image',e=>read(e.detail));
}
async function exportFile(copy=false){
  if(!ready||processing)return;
  const item=ready,format=copy?'png':$('#format').value,width=copy?Math.max(1536,item.code.qr.size*12):exportWidth();
  const hasChanged=()=>item!==ready||(!copy&&($('#format').value!==format||exportWidth()!==width));
  processing=true;actions();
  try{
    const prepare=async()=>{
      const blob=await Files.prepare(item,format,width);
      if(hasChanged())throw Error('Der Code wurde geändert. Bitte versuche es erneut.');
      return blob;
    };
    if(copy){
      await navigator.clipboard.write([new ClipboardItem({'image/png':prepare()})]);
      notify('QR-Code als PNG kopiert.');
    }else{
      const file=await prepare();
      Files.download(file,'QR-'+Formats.types[item.code.id].name+'.'+format);
      notify(Files.names[format]+' geprüft. Download gestartet.');
    }
  }catch(e){
    notify(hasChanged()?'Die Eingabe wurde geändert. Erstelle die Ausgabe erneut.':copy?'Kopieren nicht möglich. Nutze den PNG-Download.':e.message);
  }finally{processing=false;actions()}
}
function save(){
  if(!ready)return;
  const item=ready;
  confirmAction('Projekt speichern?','Die unverschlüsselte Projektdatei enthält alle sichtbaren Felder, gegebenenfalls auch Passwort oder Bankdaten. Bei eigenen Bildern wird eine verkleinerte Kopie des ganzen Bildes gespeichert. Bewahre die Datei vertraulich auf.','Projekt speichern',()=>{
    try{
      if(ready!==item)throw Error('Die Eingabe hat sich geändert. Bitte erneut speichern.');
      Files.download(Files.saveProject(item),'QR-Studio-'+Formats.types[item.code.id].name+'.json');
    }catch(e){notify(e.message)}
  });
}
async function loadProject(file){
  const rev=revision;
  try{
    const next=await Files.openProject(file);
    if(rev!==revision)return notify('Eingabe geändert. Öffne das Projekt erneut.');
    confirmAction('Projekt öffnen?',Formats.types[next.id].name+' laden und die Entwürfe in diesem Tab ersetzen? Das Studio führt den Inhalt der Datei nicht aus.','Projekt öffnen',()=>{
      state={...first(),id:next.id,meta:next.meta,s:next.style,example:false,drafts:{[next.id]:{...Formats.empty(next.id),...next.values}},
        source:next.source,imageName:next.source===$('#sampleImage')?'Papageitaucher':'Projektbild'};
      if(next.id!=='link')state.drafts.link=Formats.empty('link');
      cached=null;$('#thumb').removeAttribute('src');rebuild();$('#inhalt').scrollIntoView();
    });
  }catch(e){notify(e instanceof SyntaxError?'Die JSON-Datei ist beschädigt.':e.message)}
}
function offlineApp(){
  Files.download(new Blob([offline],{type:'text/html;charset=utf-8'}),'QR-Studio.html');
  notify('Die Offline-Datei enthält nur das Beispiel und alle Werkzeuge.');
}
function toolbox(){
  const menu=[
    ['folder-open','Projekt öffnen',()=>{closeModal();pick('.json,application/json',loadProject)}],
    ['scan-qr-code','QR-Code lesen',readCode],
    ['bot','WebMCP verwenden',mcpPanel],
    ['monitor','Browser testen',browserTest],
    ['hard-drive-download','Offline-HTML speichern',()=>{closeModal();offlineApp()}],
    ['circle-help','Hilfe und Tipps',helpPanel],
    ['shield-check','Datenschutz & Lizenzen',aboutPanel],
    ['files','Mehrere Codes als ZIP',batchPanel]
  ];
  modal('menu','Werkzeuge',`<div class="stack">${menu.map(([ic,label],i)=>`<button class="button flat" data-tool="${i}">${icon(ic)}${label}${icon('chevron-right')}</button>`).join('')}</div>`);
  all('[data-tool]').forEach(b=>b.onclick=()=>menu[+b.dataset.tool][2]());
}
function helpPanel(){
  modal('help','Hilfe und Tipps',`<h3>In drei Schritten</h3>
  <ol><li>Wähle die Art des Inhalts. Unter „Mehr“ findest du E-Mail, Telefon, SMS, WhatsApp, Standort und Termin. Ersetze den Beispiellink.</li>
  <li>Wähle eine Gestaltung. Ein hochauflösendes Motiv mit klarer Mitte funktioniert gut. Mit dem Zuschnitt neben „Eigenes Bild“ kannst du zoomen, verschieben und drehen.</li>
  <li>Prüfe „Inhalt“ und lade die Datei herunter. Teste den fertigen Ausdruck mit einem zweiten Gerät und deiner Ziel-App.</li></ol>
  <h3>GiroCode</h3><p>Die Eingaben ergeben einen statischen EPC-QR-Code für eine SEPA-Überweisung. Verwendungszweck und RF-Referenz sind Alternativen. Ohne Betrag kann der Zahler ihn ergänzen. Für EPC 001 sowie bei beteiligten Banken außerhalb des EWR ist eine BIC nötig. Die App prüft die Struktur und Prüfziffern, jedoch keine Bankverbindung.</p>
  <h3>Statisch und lokal</h3><p>Der Inhalt liegt direkt im Code. Bei Änderungen musst du einen neuen Code verteilen. Es gibt keine Weiterleitung, keine Scanstatistik und keine hinterlegte Kopie auf einem Server.</p>
  <h3>Vor dem Schließen</h3><p>Speichere ein Projekt, um es über „Werkzeuge“ später wieder zu öffnen. Ein Neuladen verwirft die Eingaben. Die Offline-HTML enthält ausschließlich das Studio mit Beispielbild.</p>`);
}
function aboutPanel(){
  modal('about','Datenschutz & Lizenzen',`<p>Das Studio berechnet und liest Codes in diesem Tab. Es speichert deine Daten weder im Verlauf der App noch in einer Cloud. QR-Codes, gespeicherte Projekte und Kopien in der Zwischenablage können vertrauliche Daten enthalten.</p>
  <p>Beim Aufruf der Website erhält der Hosting-Anbieter die üblichen Verbindungsdaten. Die Offline-Datei funktioniert ohne Internet. Externe Links öffnen sich nur durch deine Auswahl. Browser-Erweiterungen und von dir genutzte Assistenten können eigene Zugriffsrechte haben.</p>
  <h3>Bild und Code</h3><p>Das Beispielbild „Papageitaucher“ wurde für QR Studio mit OpenAI Imagegen erzeugt und ist in der HTML-Datei enthalten. Dein Foto wird lokal zugeschnitten und mit Modulen kombiniert. Es wird nicht durch KI neu gezeichnet.</p>
  <details class="row"><summary><span>Quellen &amp; Lizenztexte</span>${icon('chevron-down')}</summary><div id="licenses"></div></details>
  <p><a href="https://github.com/GodModeAI2025/qr-studio" target="_blank" rel="noopener noreferrer">Quellcode auf GitHub</a></p>`);
  $('#licenses').append($('#attribution').content.cloneNode(true));
  $('#licenses pre').tabIndex=0;
}
async function browserTest(){
  const pass=modal('system','Browser testen','<p>Das Studio erstellt einen Testcode und liest ihn lokal zurück. Dafür werden keine eigenen Daten verwendet.</p><p id="testing" role="status">Prüfung läuft …</p><dl class="facts"></dl><p class="hint">Optionale Funktionen hängen von Browser und Berechtigungen ab. Beim Test wird die Zwischenablage nicht verändert.</p>');
  const results=[];
  try{
    const code=Codec.encode('text','QR Studio · Test 42',{style:'classic'}),svg=Render.svg(code);
    const ok=await Reader.check(svg,code);
    results.push(['QR-Code und Lesetest',ok?'Bestanden':'Nicht lesbar']);
    const photo=Codec.encode('text','Studio',{style:'photo',strength:48});
    const pic=Render.crop($('#sampleImage'),photo.s,360);
    results.push(['Foto-QR',await Reader.check(Render.svg(photo,pic),photo)?'Bestanden':'Nicht lesbar']);
    for(const format of ['png','jpg','webp','pdf','svg']){
      try{await Files.prepare({code,picture:''},format,format==='pdf'?65:512);results.push([Files.names[format],'Bestanden'])}
      catch{results.push([Files.names[format],'Nicht verfügbar'])}
    }
  }catch{results.push(['Bildverarbeitung','Nicht verfügbar'])}
  if(dialogPass!==pass)return;
  results.push(['Lesetest',Reader.threaded()?'Web Worker':'Hauptthread'],['Bild kopieren',navigator.clipboard?.write&&window.ClipboardItem?'API vorhanden':'Nicht verfügbar'],['WebMCP',mcpState()]);
  facts($('#modalBody .facts'),results);
  write('#testing','Lokale Prüfung abgeschlossen.');
}
function bindPanels(){
  const dlg=$('#dialog');
  $('#close').onclick=()=>closeModal();
  dlg.oncancel=e=>{e.preventDefault();closeModal()};
  dlg.onclick=e=>{
    if(e.target!==dlg)return;
    const r=dlg.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal();
  };
  $('#menu').onclick=toolbox;$('#read').onclick=readCode;$('#webmcp').onclick=mcpPanel;$('#browserTest').onclick=browserTest;
  $('#offline').onclick=offlineApp;$('#about').onclick=aboutPanel;
  $('#choose').onclick=()=>pick(Files.types,setImage);$('#editImage').onclick=editImage;
  droppable($('#drop'),setImage);
  droppable($('#studio'),file=>native()?notify('GiroCodes bleiben ohne Bild.'):setImage(file));
  document.addEventListener('paste',e=>{
    const f=Array.from(e.clipboardData?.files||[]).find(file=>file.type.startsWith('image/'));
    if(!f)return;
    if(dlg.open){
      if($('#dropRead')){
        e.preventDefault();$('#dropRead').dispatchEvent(new CustomEvent('pasted-image',{detail:f}));
      }
      return;
    }
    if(native())return;
    e.preventDefault();setImage(f);
  });
  for(const name of ['dragover','drop'])document.addEventListener(name,e=>{
    if(!e.defaultPrevented&&e.dataTransfer?.types.includes('Files')){
      e.preventDefault();
      if(name==='drop')notify('Lege ein Bild auf der Vorschau oder in der Bildauswahl ab.');
    }
  });
  $('#large').onclick=big;$('#inspect').onclick=inspect;$('#status').onclick=statusInfo;
  $('#download').onclick=()=>exportFile();$('#copy').onclick=()=>exportFile(true);
  $('#save').onclick=save;$('#print').onclick=()=>{if(ready)window.print()};
  for(const a of all('.phone-nav a'))a.onclick=e=>{
    e.preventDefault();
    const section=$(a.hash);section.scrollIntoView({block:'start'});section.focus({preventScroll:true});
    active();
  };
  let queued=false;
  function active(){
    queued=false;
    const visible=all('.phone-nav a').filter(a=>!a.hidden);
    // At tall phone sizes a short input section can be fully visible with much
    // of the export panel below it. Use the reading position, not the larger area.
    const readingLine=Math.min(210,innerHeight*.25);
    const order=visible.map(a=>({a,top:$(a.hash).getBoundingClientRect().top})).sort((a,b)=>a.top-b.top);
    const atEnd=scrollY+innerHeight>=document.documentElement.scrollHeight-2;
    const best=(atEnd?order.at(-1):order.filter(row=>row.top<=readingLine).at(-1)||order[0])?.a;
    for(const a of visible)if(a===best)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
  }
  function schedule(){if(!queued){queued=true;requestAnimationFrame(active)}}
  window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);active();
  if(window.ResizeObserver)new ResizeObserver(schedule).observe($('.stage'));
}
