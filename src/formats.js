// Content formats. The generator and the WebMCP interface use exactly the same validators.
const Formats = (() => {
  'use strict';
  const enc=new TextEncoder();
  const bytes=s=>enc.encode(s);
  function fail(field,message){throw Object.assign(new Error(message),{field})}
  const trim=s=>String(s??'').trim();
  const count=s=>Array.from(s).length;
  const lines=s=>s.replace(/\r\n?/g,'\n');
  const upper=s=>s.replace(/[a-z]/g,c=>c.toUpperCase());
  function field(key,label,props={}){return {key,label,...props}}
  const required=(key,label,props={})=>field(key,label,{required:true,...props});
  const select=(key,label,options,props={})=>field(key,label,{kind:'select',options,initial:options[0][0],...props});
  const area=(key,label,max,rows=3,props={})=>field(key,label,{kind:'area',max,rows,...props});
  const phone=(key='nummer',label='Telefonnummer',props={})=>field(key,label,{kind:'tel',max:40,example:'+49 …',...props});
  const email=field('email','E-Mail-Adresse',{kind:'email',max:254,example:'name@example.org'});
  const web=field('url','Webadresse',{kind:'url',max:2953,example:'https://example.org/',prefix:'link-2'});
  const co=(only,value)=>({only,value});
  const money=[
    required('name','Empfänger',{max:70,example:'Name wie beim Konto hinterlegt'}),
    required('iban','IBAN',{max:48,example:'DE…',mono:true}),
    field('betrag','Betrag in Euro',{mode:'decimal',example:'0,00',max:12,half:true}),
    field('bic','BIC',{max:11,mono:true,half:true,example:'8 oder 11 Zeichen'}),
    select('art','Zahlungsangabe',[['text','Verwendungszweck'],['rf','RF-Referenz']]),
    field('zweck','Verwendungszweck',{max:140,...co('art','text'),example:'Zum Beispiel eine Rechnungsnummer'}),
    field('referenz','Gläubigerreferenz',{required:true,mono:true,max:34,...co('art','rf'),example:'RF…'}),
    select('version','EPC-Datenformat',[['002','002 · UTF-8'],['001','001 · mit BIC']],{more:true,half:true}),
    field('code','Purpose-Code',{more:true,half:true,max:4,example:'z. B. GDDS'}),
    field('info','Hinweis an den Zahler',{more:true,max:70})
  ];
  const types={
    link:{name:'Link',icon:'link-2',fields:[{...web,required:true}]},
    text:{name:'Text',icon:'type',fields:[area('text','Text',7089,4,{required:true,example:'Text, Kennung oder eigene Daten eingeben …'})]},
    wlan:{name:'WLAN',icon:'wifi',fields:[
      required('ssid','Netzwerkname (SSID)',{max:32,example:'Name des WLANs'}),
      select('sicherheit','Verschlüsselung',[['WPA','WPA / WPA2 Personal'],['WEP','WEP · ältere Geräte'],['nopass','Offenes Netzwerk']]),
      required('passwort','Passwort',{kind:'password',max:128,unless:'sicherheit',value:'nopass'}),
      field('versteckt','Verborgenes Netzwerk',{kind:'check'})
    ],note:'Wer diesen Code lesen kann, erhält die Zugangsdaten. Teile ihn nur mit deinen Gästen.'},
    kontakt:{name:'Kontakt',icon:'contact-round',fields:[
      field('vorname','Vorname',{max:80,half:true}),field('nachname','Nachname',{max:80,half:true}),
      phone('mobil','Mobiltelefon'),email,field('organisation','Organisation',{max:120}),
      field('position','Funktion',{max:100,more:true,unless:'format',value:'mecard'}),
      phone('telefon','Weitere Telefonnummer',{more:true}),{...web,more:true},
      field('strasse','Straße und Hausnummer',{more:true,max:120}),
      field('plz','Postleitzahl',{more:true,max:16,half:true}),field('ort','Ort',{more:true,max:100,half:true}),
      field('land','Land',{more:true,max:80}),field('geburtstag','Geburtstag',{kind:'date',more:true}),
      area('notiz','Notiz',520,2,{more:true}),
      select('format','Format',[['3.0','vCard 3.0'],['4.0','vCard 4.0'],['mecard','MECARD']],{more:true})
    ]},
    girocode:{name:'GiroCode',icon:'landmark',fields:money,note:'SEPA-Überweisung in Euro. Gib bei beteiligten Banken außerhalb des EWR die BIC an. Das Studio prüft weder Kontoinhaber noch Erreichbarkeit der Bank. Vor dem Bezahlen alle Angaben in der Banking-App vergleichen.'},
    mail:{name:'E-Mail',icon:'mail',fields:[{...email,required:true},field('betreff','Betreff',{max:255}),area('text','Nachricht',2000,4)]},
    telefon:{name:'Telefon',icon:'phone',fields:[phone('nummer','Telefonnummer',{required:true})]},
    sms:{name:'SMS',icon:'message-square',fields:[phone('nummer','Telefonnummer',{required:true}),area('text','Nachricht',1600,4),
      select('format','Format',[['sms','SMS-Link'],['smsto','SMSTO']],{more:true})]},
    whatsapp:{name:'WhatsApp',icon:'message-circle',fields:[phone('nummer','Mobilnummer mit Ländervorwahl',{required:true}),area('text','Nachricht',1600,3)],
      note:'Der Code führt zu wa.me. Erst beim Öffnen des Links werden die Daten an den Dienst übergeben.'},
    standort:{name:'Standort',icon:'map-pin',fields:[
      required('breite','Breitengrad',{example:'−90 bis 90',max:14,half:true}),
      required('laenge','Längengrad',{example:'−180 bis 180',max:14,half:true}),
      select('karte','Ziel',[['geo','Karten-App (geo)'],['osm','OpenStreetMap'],['google','Google Maps']])
    ],note:'Nördliche und östliche Koordinaten sind positiv. Für Süden oder Westen ein Minus voranstellen.'},
    termin:{name:'Termin',icon:'calendar-days',fields:[
      required('titel','Titel',{max:160}),field('ganztag','Ganztägig',{kind:'check'}),
      required('beginn','Beginn',{kind:'datetime-local',unless:'ganztag',value:true}),required('ende','Ende',{kind:'datetime-local',unless:'ganztag',value:true}),
      required('ersterTag','Erster Tag',{kind:'date',...co('ganztag',true)}),required('letzterTag','Letzter Tag (inklusive)',{kind:'date',...co('ganztag',true)}),
      field('ort','Ort',{max:160}),area('text','Beschreibung',1200,3)
    ],note:'Uhrzeiten gelten in der lokalen Zeitzone dieses Geräts. Ganztägige Termine behalten ihre Kalendertage.'}
  };
  function visible(f,d){return (!f.only||d[f.only]===f.value)&&(!f.unless||d[f.unless]!==f.value)}
  function empty(id){
    if(!Object.hasOwn(types,id))fail('typ','Unbekannter Inhaltstyp.');
    return Object.fromEntries(types[id].fields.map(f=>[f.key,f.initial??(f.kind==='check'?false:'')]));
  }
  function clean(id,input,strict=false){
    const data=empty(id);
    if(!input||typeof input!=='object'||Array.isArray(input))fail('felder','Die Felder fehlen.');
    for(const [key,value] of Object.entries(input)){
      if(!Object.hasOwn(data,key))fail('felder','Für diesen Typ wurde ein unbekanntes Feld übergeben.');
      const f=types[id].fields.find(v=>v.key===key);
      if(typeof value!==typeof data[key])fail(key,'Das Feld „'+f.label+'“ hat ein ungültiges Datenformat.');
      if(f.options&&!f.options.some(x=>x[0]===value))fail(key,'Wähle eine gültige Option.');
      if(typeof value==='string'){
        if(value.length>16000||count(value)>(f.max??80))fail(key,'„'+f.label+'“ darf höchstens '+(f.max??80)+' Zeichen enthalten.');
        if(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F\uD800-\uDFFF]/u.test(value)||f.kind!=='area'&&/[\n\r\t\u2028\u2029]/.test(value))fail(key,'Entferne ungültige Steuerzeichen in „'+f.label+'“.');
      }
      data[key]=value;
    }
    const result={};
    for(const f of types[id].fields){
      const v=data[f.key];
      if(!visible(f,data)){
        if(strict&&v!==''&&v!==false&&Object.hasOwn(input,f.key))fail(f.key,'„'+f.label+'“ passt nicht zur gewählten Option.');
        continue;
      }
      if(f.required&&(!v||!trim(v)))fail(f.key,'Bitte „'+f.label+'“ ausfüllen.');
      result[f.key]=typeof v!=='string'?v:(id==='wlan'||f.kind==='area')?v:trim(v);
    }
    return result;
  }

  // BBAN patterns for the IBAN prefixes in EPC409-09. n = digit, a = letter, c = alphanumeric.
  const bban={
    AD:'8n12c',AL:'8n16c',AT:'16n',BE:'12n',BG:'4a6n8c',CH:'5n12c',CY:'8n16c',CZ:'20n',
    DE:'18n',DK:'14n',EE:'16n',ES:'20n',FI:'14n',FR:'10n11c2n',GB:'4a14n',GI:'4a15c',
    GR:'7n16c',HR:'17n',HU:'24n',IE:'4a14n',IS:'22n',IT:'1a10n12c',LI:'5n12c',LT:'16n',
    LU:'3n13c',LV:'4a13c',MC:'10n11c2n',MD:'20c',ME:'18n',MK:'3n10c2n',MT:'4a5n18c',
    NL:'4a10n',NO:'11n',PL:'24n',PT:'21n',RO:'4a16c',RS:'18n',SE:'20n',SI:'15n',
    SK:'20n',SM:'1a10n12c',VA:'18n'
  };
  const outside=new Set('AD AL CH GB GI MC MD ME MK RS SM VA'.split(' '));
  function mod97(s){
    let rest=0;
    for(const c of s.slice(4)+s.slice(0,4)){
      const n=parseInt(c,36);
      rest=(rest*(n>9?100:10)+n)%97;
    }
    return rest===1&&Number(s.slice(2,4))>=2&&Number(s.slice(2,4))<=98;
  }
  function ibanOf(value){
    const s=upper(value.replace(/\s/g,'')), country=s.slice(0,2);
    if(!/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(s))fail('iban','Prüfe die IBAN. Zulässig sind Buchstaben, Ziffern und Leerzeichen.');
    if(!Object.hasOwn(bban,country))fail('iban','Für dieses IBAN-Land ist kein SEPA-Format hinterlegt.');
    const pattern=bban[country].replace(/(\d+)([nac])/g,(_,n,k)=>({n:'[0-9]',a:'[A-Z]',c:'[A-Z0-9]'})[k]+'{'+n+'}');
    if(!new RegExp('^'+pattern+'$').test(s.slice(4)))fail('iban','Länge oder Aufbau der IBAN passen nicht zu '+country+'.');
    if(!mod97(s))fail('iban','Die IBAN-Prüfziffer stimmt nicht. Bitte vergleiche die Eingabe.');
    return s;
  }
  function giro(d){
    const iban=ibanOf(d.iban),bic=upper(d.bic),code=upper(d.code);
    if(!bic&&(d.version==='001'||outside.has(iban.slice(0,2))))fail('bic','Für diese IBAN oder EPC-Version ist die BIC erforderlich.');
    if(bic&&!/^[A-Z]{6}[0-9A-Z]{2}([0-9A-Z]{3})?$/.test(bic))fail('bic','Die BIC braucht 8 oder 11 Zeichen. Prüfe Bank-, Länder- und Ortskennung.');
    if(code&&!/^[A-Z0-9]{1,4}$/.test(code))fail('code','Der Purpose-Code darf bis zu vier Buchstaben oder Ziffern enthalten.');
    let amount='',ref='';
    if(d.betrag){
      const match=/^(\d{1,9})(?:[.,](\d{1,2}))?$/.exec(d.betrag);
      if(!match)fail('betrag','Nutze einen Eurobetrag bis 999999999,99 ohne Tausendertrennzeichen.');
      const euros=Number(match[1]), cents=(match[2]||'').padEnd(2,'0');
      if(!euros&&cents==='00')fail('betrag','Gib mindestens 0,01 € ein oder lass den Betrag offen.');
      amount='EUR'+euros+'.'+cents;
    }
    if(d.art==='rf'){
      ref=upper(d.referenz.replace(/\s/g,''));
      if(!/^RF\d{2}[A-Z0-9]{1,21}$/.test(ref)||!mod97(ref))fail('referenz','Prüfe die RF-Referenz einschließlich ihrer beiden Prüfziffern.');
    }
    const parts=['BCD',d.version,'1','SCT',bic,d.name,iban,amount,code,ref,d.zweck||'',d.info];
    if(parts.some(t=>/[\u202A-\u202E\u2066-\u2069\u200B-\u200F\uFEFF]/.test(t)))fail('name','Entferne unsichtbare Richtungs- oder Steuerzeichen aus den Zahlungsdaten.');
    while(!parts.at(-1))parts.pop();
    const text=parts.join('\n'),length=bytes(text).length;
    if(length>331)fail('inhalt','Der GiroCode hat '+length+' von höchstens 331 UTF-8-Bytes. Kürze die Angaben.');
    return text;
  }
  function webAddress(s){
    if(!s||/[\s\\<>"\u202A-\u202E\u2066-\u2069]/u.test(s))fail('url','Nutze eine vollständige Webadresse ohne Leerzeichen.');
    let parsed;
    if(!/^https?:\/\//i.test(s)){
      if(/^[a-z][\w+.-]*:/i.test(s)&&!/^[\w.-]+:\d+(?:[/?#]|$)/.test(s))fail('url','Links können mit https:// oder http:// beginnen.');
      s='https://'+s;
    }
    try{parsed=new URL(s)}catch{fail('url','Prüfe die Webadresse und den Namen der Website.')}
    if(parsed.username||parsed.password||!parsed.hostname||parsed.hostname.startsWith('.')||parsed.hostname.includes('..')||
       (!parsed.hostname.includes('.')&&parsed.hostname!=='localhost'&&!parsed.hostname.includes(':')))
      fail('url','Nutze eine Webadresse mit vollständiger Domain und ohne eingebettete Anmeldedaten.');
    return parsed.href;
  }
  function tel(s,key='nummer'){
    const n=s.replace(/[\s()./-]/g,'');
    if(!/^\+?\d{2,20}$/.test(n))fail(key,'Prüfe die Telefonnummer. Setze das Pluszeichen nur an den Anfang.');
    return n;
  }
  function mail(s){
    if(!/^[^\s@,;<>?&#%:]+@[^\s@,;<>?&#%:]+\.[^\s@,;<>?&#%:]+$/u.test(s))fail('email','Prüfe die E-Mail-Adresse.');
    return s;
  }
  const uri=s=>encodeURIComponent(s).replace(/[!'()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase());
  const query=fields=>{
    const params=Object.entries(fields).filter(([,v])=>v).map(([k,v])=>k+'='+uri(v));
    return params.length?'?'+params.join('&'):'';
  };
  function wlan(d){
    if(bytes(d.ssid).length>32)fail('ssid','Der Netzwerkname darf höchstens 32 UTF-8-Bytes lang sein.');
    const esc=s=>s.replace(/[\\;,":]/g,'\\$&');
    return 'WIFI:T:'+d.sicherheit+';S:'+esc(d.ssid)+';'+(d.passwort?'P:'+esc(d.passwort)+';':'')+(d.versteckt?'H:true;':'')+';';
  }
  function geo(d){
    function coord(key,limit){
      const s=d[key].replace(',','.').replace('−','-');
      if(!/^[+-]?\d{1,3}(?:\.\d{1,10})?$/.test(s)||Math.abs(Number(s))>limit)fail(key,'Nutze einen Wert zwischen −'+limit+' und '+limit+'.');
      return s.replace(/^\+/,'').replace(/^(-?)0+(?=\d)/,'$1');
    }
    const lat=coord('breite',90),lng=coord('laenge',180);
    if(d.karte==='osm')return 'https://www.openstreetmap.org/?mlat='+lat+'&mlon='+lng+'#map=16/'+lat+'/'+lng;
    if(d.karte==='google')return 'https://www.google.com/maps/search/?api=1&query='+lat+','+lng;
    return 'geo:'+lat+','+lng;
  }
  const esc=s=>lines(s).replace(/[\\,;]/g,'\\$&').replace(/\n/g,'\\n');
  // Fold logical lines on Unicode scalar boundaries. The continuation space uses one byte.
  function fold(line){
    let out='',length=0;
    for(const c of line){
      const n=bytes(c).length;
      if(length+n>75){out+='\r\n ';length=1}
      out+=c;length+=n;
    }
    return out;
  }
  function dateCheck(s,key){
    if(!/^[1-9]\d{3}-\d\d-\d\d$/.test(s)||!Number.isFinite(Date.parse(s))||new Date(s).toISOString().slice(0,10)!==s)fail(key,'Prüfe das Kalenderdatum.');
    return s;
  }
  function contact(d){
    const who=[d.vorname,d.nachname].filter(Boolean).join(' ')||d.organisation;
    if(!who)fail('vorname','Gib einen Namen oder eine Organisation ein.');
    const address=['','',d.strasse,d.ort,'',d.plz,d.land],hasAddress=address.some(Boolean);
    const mobile=d.mobil?tel(d.mobil,'mobil'):'',land=d.telefon?tel(d.telefon,'telefon'):'';
    const website=d.url?webAddress(d.url):'',birth=d.geburtstag?dateCheck(d.geburtstag,'geburtstag').replaceAll('-',''):'';
    if(d.email)mail(d.email);
    if(d.format==='mecard'){
      const protect=s=>esc(s).replace(/:/g,'\\:');
      const items=['N:'+(d.vorname||d.nachname?[d.nachname,d.vorname].map(protect).join(','):protect(who))];
      if(d.organisation)items.push('ORG:'+protect(d.organisation));
      if(mobile)items.push('TEL:'+mobile);
      if(land)items.push('TEL:'+land);
      if(d.email)items.push('EMAIL:'+protect(d.email));
      if(hasAddress)items.push('ADR:'+address.map(protect).join(','));
      if(website)items.push('URL:'+protect(website));
      if(birth)items.push('BDAY:'+birth);
      if(d.notiz)items.push('NOTE:'+protect(d.notiz));
      return 'MECARD:'+items.join(';')+';;';
    }
    const v4=d.format==='4.0';
    const list=['BEGIN:VCARD','VERSION:'+d.format,'N:'+esc(d.nachname)+';'+esc(d.vorname)+';;;','FN:'+esc(who)];
    if(d.organisation)list.push('ORG:'+esc(d.organisation));
    if(d.position)list.push('TITLE:'+esc(d.position));
    if(mobile)list.push('TEL;TYPE=cell'+(v4?';VALUE=uri:tel:':':')+mobile);
    if(land)list.push('TEL;TYPE=voice'+(v4?';VALUE=uri:tel:':':')+land);
    if(d.email)list.push('EMAIL:'+esc(d.email));
    if(website)list.push('URL:'+website);
    if(hasAddress)list.push('ADR:'+address.map(esc).join(';'));
    if(birth)list.push('BDAY:'+(v4?birth:d.geburtstag));
    if(d.notiz)list.push('NOTE:'+esc(d.notiz));
    list.push('END:VCARD');
    return list.map(fold).join('\r\n')+'\r\n';
  }
  function stamp(t){return new Date(t).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z')}
  function event(d,meta){
    let when;
    if(d.ganztag){
      const first=dateCheck(d.ersterTag,'ersterTag'),last=dateCheck(d.letzterTag,'letzterTag');
      if(last<first||last==='9999-12-31')fail('letzterTag','Prüfe das Enddatum. Es darf nicht vor dem Beginn liegen.');
      const next=new Date(Date.parse(last)+86400000).toISOString().slice(0,10);
      when=['DTSTART;VALUE=DATE:'+first.replaceAll('-',''),'DTEND;VALUE=DATE:'+next.replaceAll('-','')];
    }else{
      const local=k=>{
        const s=d[k];dateCheck(s.slice(0,10),k);
        if(!/T(?:[01]\d|2[0-3]):[0-5]\d$/.test(s))fail(k,'Gib eine gültige Uhrzeit mit Stunden und Minuten ein.');
        const t=new Date(s);
        if(!Number.isFinite(+t)||t.getHours()!==+s.slice(11,13)||t.getMinutes()!==+s.slice(14))fail(k,'Diese Uhrzeit existiert in der lokalen Zeitzone nicht.');
        return t;
      };
      const a=local('beginn'),b=local('ende');
      if(b<=a)fail('ende','Das Ende muss nach dem Beginn liegen.');
      when=['DTSTART:'+stamp(a),'DTEND:'+stamp(b)];
    }
    const parts=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//QR Studio//DE','BEGIN:VEVENT','UID:'+meta.id+'@qr-studio.invalid','DTSTAMP:'+stamp(meta.time),...when,'SUMMARY:'+esc(d.titel)];
    if(d.ort)parts.push('LOCATION:'+esc(d.ort));
    if(d.text)parts.push('DESCRIPTION:'+esc(d.text));
    parts.push('END:VEVENT','END:VCALENDAR');
    return parts.map(fold).join('\r\n')+'\r\n';
  }
  const builders={
    link:d=>webAddress(d.url),text:d=>d.text,wlan,kontakt:contact,girocode:giro,
    mail:d=>'mailto:'+mail(d.email).split('@').map(uri).join('@')+query({subject:d.betreff,body:lines(d.text).replace(/\n/g,'\r\n')}),
    telefon:d=>'tel:'+tel(d.nummer),
    sms:d=>d.format==='smsto'?'SMSTO:'+tel(d.nummer)+':'+d.text:'sms:'+tel(d.nummer)+query({body:d.text}),
    whatsapp:d=>{
      const s=tel(d.nummer).replace(/^00/,'+');
      if(!/^\+[1-9]\d{5,14}$/.test(s))fail('nummer','Gib die Mobilnummer mit Ländervorwahl ein, beispielsweise mit +49.');
      return 'https://wa.me/'+s.slice(1)+query({text:d.text});
    },
    standort:geo,termin:event
  };
  function newMeta(){return {time:Date.now(),id:Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')}}
  function payload(id,data,meta,strict=false){
    const values=clean(id,data,strict);
    const result=builders[id](values,meta||(id==='termin'?newMeta():null));
    if(bytes(result).length>7089)fail('inhalt','Der Inhalt ist zu groß für einen einzelnen QR-Code.');
    return result;
  }
  return {types,empty,visible,clean,payload,newMeta,bytes,fail};
})();
