// Matrix and presentation policy. Payment codes deliberately ignore decorative options.
const Codec=(()=>{
  'use strict';
  const {QrCode:QR,QrSegment:Seg}=qrcodegen;
  const levels={L:QR.Ecc.LOW,M:QR.Ecc.MEDIUM,Q:QR.Ecc.QUARTILE,H:QR.Ecc.HIGH};
  const defaults={
    style:'photo',ecc:'auto',version:0,mask:-1,encoding:'auto',quiet:4,
    ink:'#101d19',paper:'#ffffff',transparent:false,shape:'square',eyes:'square',
    strength:92,zoom:100,x:0,y:0,angle:0,logo:18,frame:'none',caption:'Jetzt scannen'
  };
  const enums={
    style:['classic','photo','logo'],ecc:['auto','L','M','Q','H'],mask:[-1,0,1,2,3,4,5,6,7],
    angle:[0,90,180,270],encoding:['auto','numeric','alnum','byte','utf8'],
    shape:['square','soft','dots'],eyes:['square','soft'],frame:['none','line','bottom','top']
  };
  const ranges={version:[0,40],quiet:[4,16],strength:[0,100],zoom:[100,300],x:[-100,100],y:[-100,100],logo:[10,22]};
  const fail=Formats.fail;
  function settings(input={}){
    if(!input||typeof input!=='object'||Array.isArray(input))fail('stil','Ungültige Einstellungen.');
    const result={...defaults};
    for(const [k,v] of Object.entries(input)){
      if(!Object.hasOwn(result,k)||typeof v!==typeof result[k])fail('stil','Unbekannte Gestaltung.');
      if(enums[k]&&!enums[k].includes(v))fail(k,'Unbekannte Option.');
      if(ranges[k]&&(!Number.isInteger(v)||v<ranges[k][0]||v>ranges[k][1]))fail(k,'Der Wert liegt außerhalb des erlaubten Bereichs.');
      if((k==='ink'||k==='paper')&&!/^#[a-fA-F0-9]{6}$/.test(v))fail(k,'Ungültige Farbe.');
      if(k==='caption'&&(Array.from(v).length>32||/[\0-\x1f\u007F\u202A-\u202E\u2066-\u2069\uD800-\uDFFF]/u.test(v)))fail(k,'Nutze bis zu 32 Zeichen ohne Zeilenumbruch.');
      result[k]=v;
    }
    return result;
  }
  function light(hex){
    const c=hex.slice(1).match(/../g).map(s=>parseInt(s,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    return .2126*c[0]+.7152*c[1]+.0722*c[2];
  }
  const contrast=(a,b)=>(light(b)+.05)/(light(a)+.05);
  function config(id,raw){
    if(id==='girocode')return {...defaults,style:'classic',ink:'#000000',ecc:'M',encoding:'byte'};
    const s=settings(raw);
    if(s.style==='photo')Object.assign(s,{ink:'#000000',paper:'#ffffff',transparent:false,shape:'square'});
    if(s.style==='logo')s.ecc='H';
    if(s.ecc==='auto')s.ecc=s.style==='photo'?'H':'M';
    if(s.transparent)s.paper='#ffffff';
    if(contrast(s.ink,s.paper)<4.5||light(s.ink)>.24||light(s.paper)<.5)
      fail('ink','Nutze eine dunkle Codefarbe und einen hellen Hintergrund mit mindestens 4,5∶1 Kontrast.');
    if(['top','bottom'].includes(s.frame)&&!s.caption.trim())fail('caption','Gib einen Rahmen­text ein oder wähle einen Rahmen ohne Text.');
    return s;
  }
  function segments(text,encoding){
    if(encoding==='numeric'){
      if(!/^[0-9]+$/.test(text))fail('encoding','Der Modus „Ziffern“ erlaubt nur 0 bis 9. Wähle „Automatisch“ für andere Inhalte.');
      return [Seg.makeNumeric(text)];
    }
    if(encoding==='alnum'){
      if(!/^[0-9A-Z $%*+\-./:]+$/.test(text))fail('encoding','Alphanumerisch erlaubt Ziffern, A bis Z, Leerzeichen und $ % * + - . / :');
      return [Seg.makeAlphanumeric(text)];
    }
    if(encoding==='auto'&&/^[\x00-\x7F]*$/.test(text))return Seg.makeSegments(text);
    const byte=Seg.makeBytes(Array.from(Formats.bytes(text)));
    return encoding==='byte'?[byte]:[Seg.makeEci(26),byte];
  }
  function encode(id,text,raw){
    const s=config(id,raw),data=segments(text,s.encoding),giro=id==='girocode';
    const min=s.version||(s.style==='photo'?6:s.style==='logo'?3:1),max=giro?13:s.version||40;
    try{
      const qr=QR.encodeSegments(data,levels[s.ecc],min,max,s.mask,false);
      return {id,text,s,qr,bytes:Formats.bytes(text).length};
    }catch(error){
      if(!(error instanceof RangeError))throw error;
      if(giro)fail('inhalt','Die Daten passen nicht in einen GiroCode. Bitte kürze die Angaben.');
      if(s.version)fail('version','Der Inhalt passt nicht in Version '+s.version+'. Wähle eine größere Version oder „Automatisch“.');
      fail('inhalt','Zu viel Inhalt für die gewählte Fehlerkorrektur. Kürze den Text oder ändere die QR-Technik.');
    }
  }
  return {defaults,settings,encode,contrast};
})();
