// Run npm ci --ignore-scripts first. Normal HTML builds have no npm dependencies.
import { readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const require=createRequire(import.meta.url);
const ts=require('typescript');
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const read=f=>readFileSync(f,'utf8');
const write=(f,x)=>writeFileSync(f,x.replace(/[ \t]+$/gm,''));
const js=dirname(require.resolve('jsqr/package.json'));
const icons=dirname(require.resolve('lucide-static/package.json'));
const code=read('vendor/qrcodegen.ts');
if(!code.includes('this.isFunction = [];'))throw Error('Modulmaske im Original prüfen');
const qr=ts.transpileModule(code.replace('this.isFunction = [];','// QR Studio keeps this map for function patterns.'),{
  compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.None,removeComments:true,newLine:ts.NewLineKind.LineFeed}
});
write('vendor/qrcodegen.js',code.slice(0,code.indexOf('*/')+2)+'\n// QR Studio keeps the function pattern map after encoding.\n'+qr.outputText);
copyFileSync(join(js,'dist/jsQR.js'),'vendor/jsQR.js');
const glyphs=`link-2 type wifi contact-round landmark ellipsis chevron-down chevron-right chevron-left
 mail phone message-square map-pin calendar-days message-circle image image-plus upload download
 crop rotate-cw rotate-ccw maximize-2 scan-qr-code scan-line scan-text qr-code
 check check-check circle-check circle-alert circle-help info shield-check lock-keyhole
 arrow-right arrow-up-right arrow-down-to-line arrow-left x file-down file-up file-image
 clipboard clipboard-check copy share-2 printer monitor smartphone laptop sun moon palette
 settings-2 sliders-horizontal undo-2 refresh-ccw trash-2 eye eye-off menu bot
 panels-top-left globe globe-lock user-round pc-case calendar-clock folder-open
 file-text expand shrink focus plus minus move clipboard-paste files layers list
 list-checks paintbrush network circle-dot square dot rectangle-horizontal
 contact banknote building-2 book-open history inbox save hard-drive-download`.trim().split(/\s+/);
const svg=glyphs.map(name=>{
  const original=read(join(icons,'icons',name+'.svg'));
  const inside=original.match(/<svg[\s\S]*?>([\s\S]*?)<\/svg>/)[1].trim().replace(/\s*\n\s*/g,'');
  return `<symbol id="i-${name}" viewBox="0 0 24 24">${inside}</symbol>`;
});
write('assets/icons.svg','<!-- Lucide + Feather, licenses in THIRD_PARTY.txt -->\n'+svg.join('\n')+'\n');
const notices=[
  'QR Studio · Komponenten, Bildquellen und Lizenzen',
  'QR Code generator · Project Nayuki · MIT\nhttps://github.com/nayuki/QR-Code-generator/blob/9a217d443937f60cc56c1458c39a211d7f2d3af5/typescript-javascript/qrcodegen.ts\nDie JS-Fassung behält die Funktionsmaske für Bildcodes. Übersetzt mit TypeScript 5.9.3.',
  code.slice(0,code.indexOf('*/')+2),
  'jsQR 1.4.0 · Cosmo Wolfe und Mitwirkende · Apache-2.0\nhttps://github.com/cozmo/jsQR\nUnveränderte Browserdatei aus dem npm-Paket jsqr.',
  read(join(js,'LICENSE')),
  'Lucide Static 1.94.0 · Auswahl als SVG-Symbole, einschließlich Feather-Beiträgen\nhttps://lucide.dev/license',
  read(join(icons,'LICENSE')),
  'GitHub-Zeichen · https://github.com/logos\nDas Zeichen gehört GitHub, Inc. Es verweist ausschließlich auf das Projekt bei GitHub.',
  'Beispielfoto · Red Panda (32154165306) · Mathias Appel · CC0 1.0\nhttps://commons.wikimedia.org/wiki/File:Red_Panda_(32154165306).jpg\nhttps://creativecommons.org/publicdomain/zero/1.0/\nVerwendet wird die 1280-Pixel-Fassung. Der Ausschnitt und das QR-Muster entstehen im Browser.',
  'Gestaltungsreferenzen · Apple Design Skill · Peilin Wu\nhttps://github.com/dickwu/apple-design-skill/tree/eb3fb3a0dccdd957c53a48a28c258cd9163d942b',
  read('vendor/design-wu.LICENSE'),
  'Apple Design · Emil Kowalski\nhttps://github.com/emilkowalski/skills/tree/82d613b20ae1ef6e8c1951232d8f8edabf784f95/skills/apple-design',
  read('vendor/design-kowalski.LICENSE'),
  'QR Code ist eine eingetragene Marke von DENSO WAVE INCORPORATED. Marken der jeweiligen Anbieter dienen der Zuordnung der unterstützten Formate.'
];
write('THIRD_PARTY.txt',notices.map(x=>x.trim()).join('\n\n')+'\n');
