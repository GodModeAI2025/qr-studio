import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const read=f=>readFileSync(f,'utf8');
const b64=f=>readFileSync(f).toString('base64');
const escape=txt=>txt.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const files=['vendor/qrcodegen.js','src/formats.js','src/codec.js','src/render.js','src/files.js','src/app.js','src/panels.js','src/bridge.js','src/batch.js'];
const assets={
  style:read('src/style.css'),
  reader:read('vendor/jsQR.js'),
  app:"(()=>{\n'use strict';\n"+files.map(f=>read(f)).join('\n;\n')+'\n})();',
  symbols:read('assets/icons.svg'),
  brand:read('assets/brand.svg'),favicon:b64('assets/brand.svg'),sample:b64('assets/papageitaucher.jpg'),
  github:read('assets/github.svg'),licenses:escape(read('THIRD_PARTY.txt'))
};
if(/<\/script/i.test(assets.reader+assets.app))throw Error('Inline-Skript enthält ein unerwartetes End-Tag.');
function icon(name){
  if(!assets.symbols.includes('id="i-'+name+'"'))throw Error('Unbekanntes Symbol '+name);
  return `<svg class="icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><use href="#i-${name}"/></svg>`;
}
// Small illustrative style icons, distinct from the generated, scannable output.
function mini(style){
  const photo=style==='photo',logo=style==='logo';
  let bits='';
  for(let y=0;y<13;y++)for(let x=0;x<13;x++){
    if(x<5&&y<5||x>7&&y<5||x<5&&y>7||logo&&x>=4&&x<=9&&y>=4&&y<=9)continue;
    if((x*5+y*3+x*y*7+x*x+y*y)%13<7){
      const size=photo?1.45:3.16,offset=(3-size)/2;
      bits+=`M${+(x*3+offset).toFixed(2)} ${+(y*3+offset).toFixed(2)}h${size}v${size}h-${size}z`;
    }
  }
  const scenic=photo?'<rect width="39" height="39" fill="#ffdcb6"/><path fill="#f58d52" d="M5 18Q8 7 19 5T34 17L35 29H2Z"/><path fill="#63bea6" d="M0 22 9 16 22 27 31 16 39 22V39H0Z"/><path fill="#217766" d="M0 24 17 20 30 33 39 30V39H0Z"/>':'';
  return `<svg viewBox="-1 -1 41 41" fill="currentColor" aria-hidden="true" focusable="false">${scenic}
  <g fill="${photo?'#0c2e24':'currentColor'}"><path d="${bits}"/>
  ${['0 0','27 0','0 27'].map(xy=>`<g transform="translate(${xy})"><path fill-rule="evenodd" d="M0 0h12v12H0zM2.6 2.6h6.8v6.8H2.6z"/><path d="M4.6 4.6h2.8v2.8H4.6z"/></g>`).join('')}</g>
  ${logo?'<rect x="14" y="14" width="14" height="14" rx="4" fill="#08745b"/><path d="M21 16q.7 4 5 5-4 1-5 5-1-4-5-5 4-1 5-5" fill="#ffe1a3"/>':''}</svg>`;
}
const html=read('src/index.in.html').replace(/\{\{([a-z:0-9-]+)\}\}/g,(_,name)=>{
  if(name.startsWith('i:'))return icon(name.slice(2));
  if(name.startsWith('mini:'))return mini(name.slice(5));
  if(!(name in assets))throw Error('Fehlender Baustein '+name);
  return assets[name];
});
if(process.argv.includes('--check')){
  if(read('index.html')!==html)throw Error('Die HTML-Datei muss mit npm run build neu erstellt werden.');
}else writeFileSync('index.html',html);
console.log('QR Studio · index.html · '+Buffer.byteLength(html)+' Bytes');
