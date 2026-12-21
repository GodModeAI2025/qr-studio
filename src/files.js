// Compare the delimited source bytes with a separate decoder, including line endings.
const Reader=(()=>{
  'use strict';
  function scan({pixels,width,height,invert}){
    try{
      const answer=jsQR(pixels,width,height,{inversionAttempts:invert?'attemptBoth':'dontInvert'});
      if(answer)return {data:answer.data,bytes:answer.binaryData,version:answer.version};
    }catch{/* An unreadable symbol is never a successful check. */}
    return null;
  }
  let worker=null,disabled=false,seq=0;
  const waiting=new Map();
  function fallback(){
    disabled=true;
    worker?.terminate();worker=null;
    for(const entry of waiting.values()){clearTimeout(entry.timer);entry.resolve(undefined)}
    waiting.clear();
  }
  function create(){
    if(worker||disabled)return;
    const url=URL.createObjectURL(new Blob([document.getElementById('reader').textContent,'\n;',scan.toString(),
      '\nself.onmessage=e=>self.postMessage({id:e.data.id,result:scan(e.data)})'],{type:'text/javascript'}));
    try{
      worker=new Worker(url);
      worker.onmessage=e=>{
        const {id,result}=e.data,entry=waiting.get(id);
        if(!entry)return;
        clearTimeout(entry.timer);
        waiting.delete(id);
        entry.resolve(result);
      };
      worker.onerror=e=>{e.preventDefault();fallback()};
    }catch{fallback()}finally{URL.revokeObjectURL(url)}
  }
  async function decode(input,invert=false,limit=1800){
    create();
    const sheet=Render.scale(input,limit),{width,height}=sheet;
    const pixels=()=>sheet.getContext('2d').getImageData(0,0,width,height).data;
    if(worker){
      const result=await new Promise(resolve=>{
        const id=++seq,data=pixels();
        waiting.set(id,{resolve,timer:setTimeout(fallback,12000)});
        try{worker.postMessage({id,pixels:data,width,height,invert},[data.buffer])}catch{fallback()}
      });
      if(result!==undefined)return result;
    }
    return scan({pixels:pixels(),width,height,invert});
  }
  function matches(result,original){
    const target=Formats.bytes(original);
    return !!result&&result.bytes.length===target.length&&target.every((n,i)=>n===result.bytes[i]);
  }
  async function exact(input,code){
    const dim=Render.dimensions(code.qr,code.s);
    const largest=Math.max(input.width,input.height);
    // At some pixel widths a finder edge falls between two device pixels. Retry the
    // same decoded bitmap at whole-module strides, never a freshly encoded matrix.
    const stride=n=>Math.min(largest,2000,Math.round(dim.height*n));
    const probes=new Set([stride(11),Math.min(1800,largest),stride(8),stride(7),stride(6),stride(5)]);
    for(const limit of probes){
      if(matches(await decode(input,false,limit),code.text))return true;
      if(code.s.style==='photo'&&limit>=largest)break;
    }
    return false;
  }
  async function check(source,code){
    const dim=Render.dimensions(code.qr,code.s);
    const probe=await Render.raster(source,Math.round(dim.width*12),true);
    return exact(probe,code);
  }
  async function inspect(pic){
    const largest=Math.max(pic.naturalWidth,pic.naturalHeight);
    const sizes=[1600,800,640,540,480,360,240,2304].map(v=>Math.min(largest,v));
    for(const limit of new Set(sizes)){
      const hit=await decode(pic,true,limit);
      if(hit)return hit;
    }
    return null;
  }
  return {inspect,check,exact,matches,threaded:()=>!!worker};
})();

const Files=(()=>{
  'use strict';
  const names={png:'PNG',svg:'SVG',pdf:'PDF',jpg:'JPG',webp:'WebP'};
  const mime={png:'image/png',jpg:'image/jpeg',webp:'image/webp'};
  const types='image/jpeg,image/png,image/webp,image/gif,image/avif';
  function download(blob,name){
    const url=URL.createObjectURL(blob),link=document.createElement('a');
    link.href=url;link.download=name;
    document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  function blobFor(sheet,format){
    return new Promise((ok,no)=>{
      sheet.toBlob(blob=>{
        if(blob&&blob.type===mime[format])return ok(blob);
        no(Error('Dieses Format wird vom Browser nicht unterstützt. Nutze PNG oder SVG.'));
      },mime[format],.98);
    });
  }
  // One-page PDF with an sRGB raster. Keep all module edges lossless and set exact media dimensions.
  async function pdf(sheet,mm){
    const w=sheet.width,h=sheet.height;
    const buffer=sheet.getContext('2d').getImageData(0,0,w,h).data,rgb=new Uint8Array(3*w*h);
    for(let i=0,j=0;i<buffer.length;i+=4){rgb[j++]=buffer[i];rgb[j++]=buffer[i+1];rgb[j++]=buffer[i+2]}
    let data=rgb,filter='';
    if(typeof CompressionStream==='function'){
      try{
        const stream=new Blob([rgb]).stream().pipeThrough(new CompressionStream('deflate'));
        data=new Uint8Array(await new Response(stream).arrayBuffer());filter=' /Filter /FlateDecode';
      }catch{/* Valid uncompressed PDF on older browsers. */}
    }
    const W=(mm*72/25.4).toFixed(4),H=(mm*72/25.4*h/w).toFixed(4);
    const parts=[],offsets=[];
    let position=0;
    function append(piece){const d=typeof piece==='string'?Formats.bytes(piece):piece;parts.push(d);position+=d.length}
    function object(...entries){
      offsets.push(position);append(offsets.length+' 0 obj\n');
      entries.forEach(append);append('\nendobj\n');
    }
    append('%PDF-1.4\n%');append(new Uint8Array([219,212,211,213,10]));
    object('<< /Type /Catalog /Pages 2 0 R >>');
    object('<< /Type /Pages /Count 1 /Kids [3 0 R] >>');
    object(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /QR 5 0 R >> >> /Contents 4 0 R >>`);
    const draw=`q\n${W} 0 0 ${H} 0 0 cm\n/QR Do\nQ\n`;
    object('<< /Length '+draw.length+' >>\nstream\n',draw,'endstream');
    object(`<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8${filter} /Length ${data.length} >>\nstream\n`,data,'\nendstream');
    const xref=position;
    append('xref\n0 6\n0000000000 65535 f \n');
    offsets.forEach(p=>append((''+p).padStart(10,'0')+' 00000 n \n'));
    append('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
    return new Blob(parts,{type:'application/pdf'});
  }
  function options(code,format,width){
    if(!Object.hasOwn(names,format))throw Error('Unbekanntes Ausgabeformat.');
    if(format==='pdf'){
      if(!Number.isInteger(width)||width<20||width>200)throw Error('Wähle für den PDF-Druck 20 bis 200 mm.');
      if(width/Render.dimensions(code.qr,code.s).width<.32)throw Error('Für diesen dichten Code bitte eine größere PDF-Breite wählen.');
      return 2048;
    }
    if(!Number.isInteger(width)||width<256||width>4096)throw Error('Gib eine ganze Zahl zwischen 256 und 4096 Pixel an.');
    if(format!=='svg'&&width/Render.dimensions(code.qr,code.s).width<(code.s.style==='photo'?7:4))throw Error('Das Bild wäre zu klein für diesen Code. Wähle mehr Pixel oder SVG.');
    return width;
  }
  async function prepare(item,format,width){
    const {code,picture}=item,px=options(code,format,width);
    const svg=Render.svg(code,picture,px);
    const error='Die Ausgabe war im Lesetest nicht eindeutig. Wähle mehr Pixel, ein kleineres Logo oder weniger Bildanteil.';
    if(format==='svg'){
      if(!await Reader.check(svg,code))throw Error(error);
      return Render.svgBlob(svg);
    }
    const sheet=await Render.raster(svg,px,format==='pdf'||format==='jpg');
    if(format==='pdf'){
      if(!await Reader.exact(sheet,code))throw Error(error);
      return pdf(sheet,width);
    }
    const blob=await blobFor(sheet,format);
    const final=await Render.load(blob);
    if(!await Reader.exact(final,code))throw Error(error);
    return blob;
  }
  function saveProject(item){
    const {code,values,meta,source}=item,usesImage=code.s.style!=='classic';
    // Store only active fields and, when needed, a bounded raster. No EXIF or other drafts.
    const data={format:'qr-studio',version:1,typ:code.id,felder:values,stil:code.s};
    if(code.id==='termin')data.termin={...meta,zeit:code.text.split('\r\n').filter(v=>/^DT(?:START|END)/.test(v))};
    if(usesImage&&source!==document.getElementById('sampleImage'))data.bild=Render.scale(source,2000,false).toDataURL('image/png');
    return new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
  }
  async function openProject(file){
    const invalid=()=>{throw Error('Keine gültige Projektdatei von QR Studio.')};
    if(!file?.size||file.size>30*1024*1024)invalid();
    let obj;
    try{obj=JSON.parse(await file.text())}catch{invalid()}
    if(obj?.format!=='qr-studio'||obj.version!==1||typeof obj.typ!=='string')invalid();
    const id=obj.typ,values=Formats.clean(id,obj.felder,true),s=Codec.settings(obj.stil);
    let meta=Formats.newMeta();
    if(id==='termin'){
      const m=obj.termin;
      if(typeof m?.id!=='string'||!/^[\da-f]{32}$/.test(m.id)||!Number.isSafeInteger(m.time)||m.time<0||m.time>253402300799999)invalid();
      meta={id:m.id,time:m.time};
    }
    const content=Formats.payload(id,values,meta,true);
    if(id==='termin'&&JSON.stringify(obj.termin.zeit)!==JSON.stringify(content.split('\r\n').filter(v=>/^DT(?:START|END)/.test(v))))
      throw Error('Die Ortszeit weicht vom gespeicherten Termin ab. Öffne das Projekt in der ursprünglichen Zeitzone.');
    const {s:style}=Codec.encode(id,content,s);
    let source=document.getElementById('sampleImage');
    if(obj.bild!==undefined){
      if(style.style==='classic'||typeof obj.bild!=='string'||!/^data:image\/png;base64,[a-zA-Z0-9+/]+=*$/.test(obj.bild))invalid();
      const raw=atob(obj.bild.split(',')[1]),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
      source=await Render.photo(new Blob([bytes],{type:'image/png'}));
    }
    return {id,values,meta,style,source};
  }
  return {names,types,download,options,prepare,saveProject,openProject};
})();
