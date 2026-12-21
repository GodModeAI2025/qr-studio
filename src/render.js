// The SVG is the common source for the live preview, all downloads and the print view.
const Render=(()=>{
  'use strict';
  const text=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'})[c]);
  const fmt=v=>Math.round(v*1000)/1000;
  function image(url){
    return new Promise((ok,no)=>{
      const pic=new Image();
      pic.onload=()=>ok(pic);
      pic.onerror=()=>no(Error('Das Bild konnte nicht geladen werden. Probiere eine PNG- oder JPEG-Datei.'));
      pic.src=url;
    });
  }
  async function load(blob){
    const url=URL.createObjectURL(blob);
    try{return await image(url)}finally{URL.revokeObjectURL(url)}
  }
  async function photo(file){
    if(!file?.size||file.size>25*1024*1024)throw Error('Nutze ein Bild bis 25 MB.');
    if(!['image/png','image/jpeg','image/webp','image/avif','image/gif'].includes(file.type))throw Error('Wähle eine PNG-, JPEG-, WebP-, AVIF- oder GIF-Datei.');
    // Refuse renamed SVG/HTML. Only raster images are ever drawn or stored in an export.
    const head=new Uint8Array(await file.slice(0,20).arrayBuffer());
    const chars=String.fromCharCode(...head);
    if(!(chars.startsWith('\x89PNG\r\n\x1a\n')||chars.startsWith('\xff\xd8\xff')||
      /^GIF8[79]a/.test(chars)||chars.startsWith('RIFF')&&chars.slice(8,12)==='WEBP'||/^ftypavi[fs]/.test(chars.slice(4))))
      throw Error('Das Dateiformat passt nicht zum Bild. Nutze ein gültiges Rasterbild.');
    const obj=await load(file);
    if(obj.naturalWidth*obj.naturalHeight>50000000)throw Error('Das Bild hat über 50 Megapixel. Verkleinere es vor dem Einfügen.');
    return obj;
  }
  function canvas(w,h,opaque=false){
    const el=document.createElement('canvas');
    el.width=w;el.height=h;
    const ctx=el.getContext('2d',{alpha:!opaque,willReadFrequently:true});
    if(!ctx)throw Error('Für die Ausgabe fehlt die Canvas-Funktion des Browsers.');
    if(opaque){ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h)}
    return ctx;
  }
  function scale(pic,limit,opaque=true){
    const w=pic.naturalWidth||pic.width,h=pic.naturalHeight||pic.height;
    const ratio=Math.min(1,limit/Math.max(w,h));
    const ctx=canvas(Math.max(1,Math.round(w*ratio)),Math.max(1,Math.round(h*ratio)),opaque);
    ctx.drawImage(pic,0,0,ctx.canvas.width,ctx.canvas.height);
    return ctx.canvas;
  }
  // Apply orientation and pan relative to the available overscan, not screen pixels.
  function crop(pic,s,size=1200){
    const w=pic.naturalWidth||pic.width,h=pic.naturalHeight||pic.height,logo=s.style==='logo';
    const ctx=canvas(size,size);
    const factor=size/(logo?Math.max(w,h):Math.min(w,h))*s.zoom/100;
    const W=w*factor,H=h*factor,flip=s.angle%180!==0;
    ctx.fillStyle=logo?s.paper:'#ffffff';ctx.fillRect(0,0,size,size);
    ctx.translate(size/2-(flip?H-size:W-size)*s.x/200,size/2-(flip?W-size:H-size)*s.y/200);
    ctx.rotate(s.angle*Math.PI/180);
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(pic,-W/2,-H/2,W,H);
    return ctx.canvas.toDataURL(logo?'image/png':'image/jpeg',.94);
  }
  function dimensions(qr,s){
    const span=qr.size+2*s.quiet,border=s.frame==='none'?0:1.75;
    const band=['top','bottom'].includes(s.frame)?span*.152:0;
    return {span,border,band,width:span+2*border,height:span+2*border+band,left:s.quiet+border,top:s.quiet+border+(s.frame==='top'?band:0)};
  }
  function svg(code,picture='',width=1024){
    const {s,qr}=code,n=qr.size,photo=s.style==='photo',logo=s.style==='logo';
    if((photo||logo)&&!/^data:image\/(?:jpeg|png);base64,[A-Za-z0-9+/]+=*$/.test(picture))throw Error('Wähle ein Bild für diese Gestaltung.');
    const dim=dimensions(qr,s),{span,band,border}=dim,W=fmt(dim.width),H=fmt(dim.height);
    const out=[`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${Math.round(width*H/W)}" viewBox="0 0 ${W} ${H}" role="img"><title>QR Studio · ${code.id==='girocode'?'GiroCode':'QR-Code'}</title>`];
    const rect=(x,y,w,h,fill,r=0)=>out.push(`<rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" rx="${fmt(r)}" fill="${fill}"/>`);
    const place=(x,y,w)=>out.push(`<image x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(w)}" xlink:href="${picture}" />`);
    if(!s.transparent)rect(0,0,W,H,s.paper);
    if(border){
      out.push(`<rect x="0.55" y="0.55" width="${fmt(W-1.1)}" height="${fmt(H-1.1)}" rx="1.8" fill="none" stroke="${s.ink}" stroke-width="1.1"/>`);
      if(band){
        const y=s.frame==='top'?border:H-border-band;
        rect(.25,y,W-.5,band,s.ink);
        rect(.5,s.frame==='top'?.5:y,W-1,band+border-.5,s.ink,1);
        const label=s.caption.trim(),len=Array.from(label).reduce((a,c)=>a+(/[^\x00-\xff]/.test(c)?1.05:/[MW@%]/.test(c)?.96:.68),0);
        const size=Math.min(band*.53,span*.86/len);
        out.push(`<text x="${fmt(W/2)}" y="${fmt(y+band/2+size*.34)}" text-anchor="middle" fill="${s.paper}" font-family="Arial,sans-serif" font-weight="bold" font-size="${fmt(size)}">${text(label)}</text>`);
      }
    }
    out.push(`<g transform="translate(${fmt(dim.left)} ${fmt(dim.top)})">`);
    if(photo)place(0,0,n);
    const rounded=s.eyes==='soft';
    const eyes=[[0,0],[n-7,0],[0,n-7]];
    // Combine runs. Functional modules are always opaque, including their light separators.
    const paths=['','','',''],marks=['',''];
    // Finer steps near the end preserve a sampling core even on narrow displays.
    const strength=photo?(s.strength<=92?s.strength/100:.92+(s.strength-92)/200):0;
    const side=fmt(photo?.88-strength*.62:s.shape==='dots'?.93:1);
    const d=fmt((1-side)/2),radius=fmt(side/2);
    function tag(x,y){
      if(rounded&&(x<7&&y<7||x>=n-7&&y<7||x<7&&y>=n-7))return -1;
      const dark=qr.getModule(x,y);
      return (qr.isFunction[y][x]?2:0)+(dark?1:0);
    }
    const block=`h${side}v${side}h-${side}z`;
    const circle=`a${radius} ${radius} 0 1 0 ${side} 0a${radius} ${radius} 0 1 0 -${side} 0z`;
    const soft='h.56q.22 0 .22 .22v.56q0 .22 -.22 .22h-.56q-.22 0 -.22 -.22v-.56q0 -.22 .22 -.22z';
    for(let y=0;y<n;y++){
      let row=-1,start=0;
      for(let x=0;x<=n;x++){
        const key=x<n?tag(x,y):-1;
        if(key!==row){
          if(row>=0)paths[row]+='M'+start+' '+y+'h'+(x-start)+'v1h-'+(x-start)+'z';
          row=key;start=x;
        }
        if(key===0||key===1){
          if(photo)marks[key]+='M'+fmt(x+d)+' '+fmt(y+d)+block;
          else if(key===1&&s.shape==='dots')marks[key]+='M'+fmt(x+d)+' '+(y+.5)+circle;
          else if(key===1&&s.shape==='soft')marks[key]+='M'+(x+.22)+' '+y+soft;
        }
      }
    }
    const path=(p,c,opacity=1,crisp=true)=>{if(p)out.push(`<path fill="${c}"${opacity===1?'':' opacity="'+opacity+'"'}${crisp?' shape-rendering="crispEdges"':''} d="${p}"/>`)};
    if(photo){
      const op=fmt(.57-.53*strength);
      path(paths[0],s.paper,op);
      path(paths[1],s.ink,op);
      path(marks[0],s.paper,1,false);
      path(marks[1],s.ink,1,false);
    }else if(s.shape==='square')path(paths[1],s.ink);
    else path(marks[1],s.ink,1,false);
    if(logo){
      const w=n*s.logo/100,pos=(n-w)/2;
      rect(pos-.65,pos-.65,w+1.3,w+1.3,s.paper,.8);
      place(pos,pos,w);
    }
    if(photo||logo)path(paths[2],s.paper);
    path(paths[3],s.ink);
    if(rounded)for(const [x,y] of eyes){
      if(s.transparent){
        out.push(`<path fill="${s.ink}" fill-rule="evenodd" transform="translate(${x} ${y})" d="M1.6 0H5.4Q7 0 7 1.6V5.4Q7 7 5.4 7H1.6Q0 7 0 5.4V1.6Q0 0 1.6 0ZM2 1H5Q6 1 6 2V5Q6 6 5 6H2Q1 6 1 5V2Q1 1 2 1Z"/>`);
      }else{
        rect(x,y,7,7,s.paper);
        rect(x,y,7,7,s.ink,1.6);
        rect(x+1,y+1,5,5,s.paper,1);
      }
      rect(x+2,y+2,3,3,s.ink,.65);
    }
    out.push('</g></svg>');
    return out.join('');
  }
  const svgBlob=source=>new Blob([source],{type:'image/svg+xml;charset=utf-8'});
  async function raster(source,width,opaque=false){
    const pic=await load(svgBlob(source));
    const c=canvas(width,Math.round(width*pic.naturalHeight/pic.naturalWidth),opaque);
    c.drawImage(pic,0,0,c.canvas.width,c.canvas.height);
    return c.canvas;
  }
  return {image,load,photo,canvas,scale,crop,dimensions,svg,svgBlob,raster};
})();
