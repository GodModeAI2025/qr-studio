// Small store-only ZIP. Already compressed PNGs and embedded images need no extra codec.
function zipFiles(files){
  const entries=[],central=[];
  const table=Uint32Array.from({length:256},(_,i)=>{
    let n=i;
    for(let b=0;b<8;b++)n=(n>>>1)^(n&1?0xedb88320:0);
    return n>>>0;
  });
  const pack=(...fields)=>{
    const bytes=new Uint8Array(fields.reduce((n,[size])=>n+size,0)),v=new DataView(bytes.buffer);
    let at=0;
    for(const [size,value] of fields){
      if(size===4)v.setUint32(at,value,true);else v.setUint16(at,value,true);
      at+=size;
    }
    return bytes;
  };
  let at=0;
  const now=new Date(),date=(Math.max(0,now.getFullYear()-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate(),
    time=(now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1);
  for(const [name,data] of files){
    let crc=0xffffffff;
    for(const value of data)crc=(crc>>>8)^table[(crc^value)&255];
    const label=Formats.bytes(name);
    const common=[[2,20],[2,2048],[2,0],[2,time],[2,date],[4,~crc],[4,data.length],[4,data.length],[2,label.length],[2,0]];
    const header=pack([4,0x04034b50],...common);
    entries.push(header,label,data);
    central.push(pack([4,0x02014b50],[2,20],...common,[2,0],[2,0],[2,0],[4,0],[4,at]),label);
    at+=header.length+label.length+data.length;
  }
  const bytes=central.reduce((n,x)=>n+x.length,0);
  const end=pack([4,0x06054b50],[2,0],[2,0],[2,files.length],[2,files.length],[4,bytes],[4,at],[2,0]);
  return new Blob([...entries,...central,end],{type:'application/zip'});
}
function batchPanel(){
  const existing=ready&&!native()?ready:null;
  const pass=modal('batch','Mehrere Codes als ZIP',`<p>Ein Link oder Text pro Zeile, bis zu 25 Codes. Leere Zeilen werden übersprungen. Die Dateien werden in Eingabereihenfolge nummeriert.</p>
    <div class="grid">
    <label>Inhalt<select id="batchType"><option value="link">Link</option><option value="text">Text</option></select></label>
    <label>Dateiformat<select id="batchFormat"><option value="png">PNG · 1.024 px</option><option value="svg">SVG</option></select></label>
    <label class="full">Gestaltung<select id="batchStyle"><option value="classic">Klassisch in Schwarz</option>
    ${existing?'<option value="reuse">Aktuelle Gestaltung übernehmen</option>':''}</select></label>
    <p class="hint full" id="batchInfo" hidden></p>
    <label class="full">Zeilen<textarea id="batchText" rows="6" spellcheck="false" autocomplete="off" placeholder="https://example.org/eins&#10;https://example.org/zwei"></textarea></label>
    </div><p id="batchState" role="status" class="hint">Jeder Code durchläuft den lokalen Lesetest.</p>
    <div class="actions"><button id="batchCancel" class="button normal">Abbrechen</button><button id="batchGo" class="button primary">${icon('download')}ZIP erstellen</button></div>`);
  $('#batchCancel').onclick=()=>closeModal();
  $('#batchStyle').oninput=()=>explain($('#batchInfo'),$('#batchStyle').value==='reuse'?'Der aktuelle Rahmen, ein gewähltes Foto oder Logo und die QR-Technik werden für jede Zeile übernommen. Sonstige Felder bleiben privat.':'');
  $('#batchGo').onclick=async()=>{
    const text=$('#batchText').value;
    const rows=text.split('\n').map((raw,i)=>({raw,line:i+1})).filter(x=>x.raw.trim());
    const report=(msg,error=false)=>{
      write('#batchState',msg);$('#batchState').className=error?'error':'hint';
    };
    if(!rows.length||rows.length>25||text.length>180000){
      report('Gib mindestens eine und höchstens 25 Zeilen ein.',true);return;
    }
    const id=$('#batchType').value,format=$('#batchFormat').value,reuse=$('#batchStyle').value==='reuse'&&existing;
    const config=reuse?existing.code.s:{style:'classic',ink:'#000000'},pic=reuse?existing.picture:'';
    const controls=all('#modalBody select,#batchText,#batchGo');
    controls.forEach(el=>el.disabled=true);
    let line=1;
    try{
      const data=[];
      for(const row of rows){
        if(pass!==dialogPass)return;
        line=row.line;
        report('Prüfe Code '+(data.length+1)+' von '+rows.length+' …');
        const content=Formats.payload(id,{[id==='link'?'url':'text']:row.raw});
        const code=Codec.encode(id,content,config);
        const blob=await Files.prepare({code,picture:pic},format,1024);
        const bytes=new Uint8Array(await blob.arrayBuffer());
        data.push(['QR-'+String(data.length+1).padStart(2,'0')+'.'+format,bytes]);
      }
      if(pass!==dialogPass)return;
      Files.download(zipFiles(data),'QR-Studio-'+data.length+'.zip');
      report(data.length+(data.length===1?' Code geprüft.':' Codes geprüft.')+' ZIP-Download gestartet.');
    }catch(e){
      if(pass===dialogPass)report('Zeile '+line+' · '+e.message+' Es wurde keine ZIP-Datei erstellt.',true);
    }finally{
      if(pass===dialogPass)controls.forEach(el=>el.disabled=false);
    }
  };
}
