// WebMCP receives only explicit arguments. Tool calls never retrieve form contents or local images.
const mcp={pending:true,target:false,registered:new Set()};
function mcpState(){
  if(mcp.pending)return 'Anmeldung läuft …';
  if(!mcp.target)return 'Im Browser nicht verfügbar';
  return mcp.registered.size+' von '+tools.length+' aktiv';
}
const schemaFor=f=>{
  const result={type:f.kind==='check'?'boolean':'string',description:f.label};
  if(f.max)result.maxLength=f.max;
  if(f.options){result.enum=f.options.map(([v])=>v);result.default=f.initial}
  return result;
};
const descriptions=Object.fromEntries(Object.entries(Formats.types).map(([id,t])=>[id,{
  name:t.name,felder:Object.fromEntries(t.fields.map(f=>[f.key,{...schemaFor(f),pflicht:!!f.required,
    ...(f.only?{nurWenn:{[f.only]:f.value}}:{}),...(f.unless?{ausserWenn:{[f.unless]:f.value}}:{})}])),
  hinweis:t.note||({kontakt:'Mindestens Vorname, Nachname oder Organisation.',link:'Webadresse mit http oder https.',text:'Text als UTF-8.'})[id]||''
}]));
const objectSchema=(properties={},required=[])=>({type:'object',properties,required,additionalProperties:false});
const typ={type:'string',enum:Object.keys(Formats.types)};
const fields=objectSchema(Object.fromEntries(Object.values(Formats.types).flatMap(t=>t.fields.map(f=>[f.key,{type:f.kind==='check'?'boolean':'string'}]))));
fields.description='Einträge für den gewählten Typ gemäß qr_formate. Nur übergebene Felder verwenden. Geldbeträge als Text.';
const tool=(name,title,description,inputSchema,run,readOnlyHint=true)=>({
  name,title,description,inputSchema,readOnlyHint,execute:async(args={},context={})=>{
    if(context.signal?.aborted)return {ok:false,fehler:'Aufruf abgebrochen.'};
    try{
      if(!args||typeof args!=='object'||Array.isArray(args)||Object.keys(args).some(k=>!Object.hasOwn(inputSchema.properties,k))||
        inputSchema.required.some(k=>!Object.hasOwn(args,k)))Formats.fail('eingabe','Prüfe Felder und Pflichtangaben.');
      if(Object.hasOwn(args,'typ')&&(typeof args.typ!=='string'||!Object.hasOwn(Formats.types,args.typ)))Formats.fail('typ','Unbekannter Inhaltstyp.');
      return await run(args);
    }catch(err){
      return err.field?{ok:false,feld:err.field,fehler:err.message}:{ok:false,fehler:'Werkzeug konnte die Eingabe nicht verarbeiten.'};
    }
  }
});
function previewDraft({typ:id,felder,stil='classic'}){
  if(!['classic','photo'].includes(stil)||id==='girocode'&&stil!=='classic')Formats.fail('stil','Für GiroCode ist nur classic möglich.');
  const d=Formats.clean(id,felder,true),meta=Formats.newMeta();
  const text=Formats.payload(id,d,meta,true);
  const design={...Codec.defaults,style:stil};
  const code=Codec.encode(id,text,design);
  return {d,meta,design,code};
}
function stageDraft(args){
  if($('#dialog').open||processing)return {ok:false,fehler:'Ein Dialog oder Export ist geöffnet. Versuche es später erneut.'};
  const {d,meta,design,code}=previewDraft(args);
  const id=code.id;
  modal('proposal','Vorschlag über WebMCP',`<p>Ein Assistent schlägt einen Code für „${Formats.types[id].name}“ vor. Prüfe alle Angaben, besonders Zahlungsdaten und Linkziele.</p>
    <dl class="facts"></dl><details class="row"><summary><span>Genauer Inhalt</span>${icon('chevron-down')}</summary><pre id="offerText" tabindex="0"></pre></details>
    <p class="hint">Übernehmen ersetzt den Entwurf dieses Typs. Die Gestaltung wechselt zu „${design.style==='photo'?'Bild im Code“ mit Beispielbild':'Klassisch“'}. Es erfolgt kein Download.</p>
    <div class="actions"><button id="decline" class="button normal">Ablehnen</button><button class="button primary" id="accept">Übernehmen</button></div>`);
  facts($('#modalBody .facts'),Formats.types[id].fields.filter(f=>d[f.key]!==undefined&&d[f.key]!=='').map(f=>{
    const v=d[f.key];return [f.label,f.kind==='check'?v?'Ja':'Nein':f.options?.find(([k])=>k===v)?.[1]||v];
  }));
  write('#offerText',code.text);
  $('#decline').onclick=()=>closeModal();
  $('#accept').onclick=()=>{
    state.id=id;state.drafts[id]={...Formats.empty(id),...d};state.s=design;
    if(id==='termin')state.meta=meta;
    if(id==='link')state.example=false;
    if(design.style==='photo'){state.source=$('#sampleImage');state.imageName='Papageitaucher';cached=null}
    closeModal();rebuild();$('#inhalt').scrollIntoView();$('#inhalt').focus({preventScroll:true});
  };
  $('#decline').focus();
  return {ok:true,status:'Bestätigung im Studio erforderlich',uebernommen:false};
}
const tools=[
  tool('qr_formate','Formate anzeigen','Feldnamen, Pflichtangaben und Optionen für einen oder alle QR-Inhaltstypen abrufen.',objectSchema({typ}),
    ({typ:id})=>({ok:true,formate:id?{[id]:descriptions[id]}:descriptions})),
  tool('qr_status','Lesetest abfragen','Status der aktuellen QR-Vorschau ohne Eingabewerte oder Bild lesen.',objectSchema(),
    ()=>ready?{ok:true,lesbar:true,typ:ready.code.id,version:ready.code.qr.version,korrektur:ready.code.s.ecc}:
      {ok:true,lesbar:false,typ:state.id,phase:lastFailure?'Eingabe prüfen':'Lesetest läuft'}),
  tool('qr_pruefen','Daten prüfen','Übergebene Felder lokal auf Format und Kapazität prüfen. Keine Auskunft über Inhaber, Konten oder Erreichbarkeit.',objectSchema({typ,felder:fields},['typ','felder']),
    args=>{const {code}=previewDraft(args);return {ok:true,typ:code.id,bytes:code.bytes,version:code.qr.version,korrektur:code.s.ecc}}),
  tool('qr_svg','SVG erstellen','Klassischen QR-Code aus dem übergebenen Text oder Link als SVG liefern. Kein Download und kein Zugriff auf den Editor.',
    objectSchema({typ:{type:'string',enum:['text','link']},inhalt:{type:'string',maxLength:7089}},['typ','inhalt']),
    async({typ:id,inhalt})=>{
      if(!['link','text'].includes(id))Formats.fail('typ','Nur Text oder Link.');
      const {code}=previewDraft({typ:id,felder:{[id==='link'?'url':'text']:inhalt}});
      const svg=Render.svg(code);
      if(!await Reader.check(svg,code))return {ok:false,fehler:'Lesetest fehlgeschlagen.'};
      return {ok:true,format:'image/svg+xml',svg,lesbar:true};
    }),
  tool('qr_entwurf','Entwurf vorschlagen','Vorschau mit übergebenen Feldern zur manuellen Bestätigung vorschlagen. Keine Downloads oder Zahlungen.',
    objectSchema({typ,felder:fields,stil:{type:'string',enum:['classic','photo'],description:'photo nutzt ausschließlich das Beispielfoto. GiroCode erfordert classic.'}},['typ','felder']),stageDraft,false)
];
async function connectMCP(){
  let target;
  for(const [object,k,manager] of [[document,'modelContext',false],[navigator,'modelContext',false],[window,'toolManager',true]]){
    try{if(typeof object[k]?.registerTool==='function'){target={api:object[k],manager};break}}catch{/* Access blocked by browser policy. */}
  }
  mcp.target=!!target;
  if(target)await Promise.all(tools.map(async({name,title,description,inputSchema,readOnlyHint,execute})=>{
    const props={description,inputSchema,annotations:{readOnlyHint}};
    try{
      await target.api.registerTool(target.manager?{name,execute,naturalLanguageProperties:{...props,title}}:{name,execute,...props});
      mcp.registered.add(name);
    }catch{/* Leave the tool visibly inactive. */}
  }));
  mcp.pending=false;hide('#webmcp .indicator',mcp.registered.size===0);
  if($('#dialog').dataset.view==='mcp')paintMCP();
}
function paintMCP(){
  write('#mcpStatus',mcpState());
  facts($('#mcpTools'),tools.map(t=>[t.name,mcp.registered.has(t.name)?'Aktiv':mcp.pending?'Anmeldung …':'Inaktiv']));
}
function mcpPanel(){
  modal('mcp','WebMCP verwenden',`<p>WebMCP verbindet diese Seite mit einem kompatiblen KI-Assistenten im Browser. Der Assistent kann QR-Werkzeuge gezielt aufrufen, zum Beispiel einen Link als Code gestalten.</p>
    <div class="callout">${icon('bot')}<strong id="mcpStatus"></strong></div>
    <h3>So geht’s</h3><ol>
    <li>Öffne QR Studio in einem Browser mit aktiviertem WebMCP und einem Assistenten, der Seitenwerkzeuge unterstützt. Je nach Version ist WebMCP experimentell oder deaktiviert.</li>
    <li>Erlaube dem Assistenten den Zugriff auf die Werkzeuge dieses Tabs. Sage etwa „Schlage mir einen Foto-QR-Code für https://example.org/ vor.“</li>
    <li>Prüfe den Vorschlag im Studio, bestätige ihn und lade den Code selbst herunter.</li></ol>
    <h3>Werkzeuge dieses Tabs</h3><dl class="facts" id="mcpTools"></dl>
    <p><code>qr_formate</code> erklärt die Felder. <code>qr_status</code> nennt Typ und Prüfstatus. <code>qr_pruefen</code> prüft neu übergebene Daten. <code>qr_svg</code> liefert eine klassische SVG für übergebenen Text oder Link. <code>qr_entwurf</code> öffnet einen Vorschlag.</p>
    <p class="hint">Die Werkzeuge liefern keine vorhandenen Formularwerte, Passwörter oder Bilder an den Assistenten. Teile vertrauliche Daten nur direkt hier im Studio. Der Assistent selbst kann Daten an seinen Anbieter senden. Alle manuellen Funktionen laufen auch ohne WebMCP.</p>
    <p><a href="https://developer.chrome.com/docs/ai/webmcp/updates" target="_blank" rel="noopener noreferrer">Informationen zur Browserunterstützung</a></p>`);
  paintMCP();
}
