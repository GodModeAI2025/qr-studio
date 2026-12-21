"""Independent, local verification of byte values, including SVG and PDF renderings.
Run after browser.cjs. Requires zxing-cpp, Pillow and Poppler's pdftoppm.
"""
import json
from pathlib import Path
import subprocess
import sys
import zxingcpp
from PIL import Image

def decode(file):
    with Image.open(file) as raw:
        img = raw.convert('RGBA')
        white = Image.new('RGB',raw.size,'white')
        white.paste(img,mask=img.getchannel('A'))
        result = zxingcpp.read_barcode(white,formats=zxingcpp.BarcodeFormat.QRCode)
        if result is None:
            return None, None
        return bytes(result.bytes), result.ec_level

def verify(manifest):
    rows = []
    for key,expected in json.loads(manifest.read_text()).items():
        item = manifest.with_name(key)
        if item.suffix == '.pdf':
            prefix = item.with_suffix('.printed')
            subprocess.run(['pdftoppm','-singlefile','-scale-to','1200','-png',str(item),str(prefix)],check=True)
            image = prefix.with_suffix('.printed.png')
        elif item.suffix == '.svg':
            image = item.with_name(key+'.png')
        else:
            image = item
        decoded,level = decode(image)
        ok = decoded == expected.encode('utf-8')
        if expected.startswith('BCD\n'):
            ok = ok and level == 'M'
        rows.append(dict(file=key,expectedBytes=len(expected.encode('utf-8')),level=level,ok=ok))
        if not ok:
            print(key, 'unreadable' if decoded is None else 'different',level)
    manifest.with_name(manifest.name.replace('expected','zxing')).write_text(json.dumps(rows,indent=2))
    print(manifest.name,sum(row['ok'] for row in rows),'/',len(rows))
    return all(row['ok'] for row in rows)

if __name__ == '__main__':
    manifests=[item for folder in sys.argv[1:] for item in Path(folder).glob('*-expected.json')]
    if not manifests:
        sys.exit('No test manifests found')
    sys.exit(0 if all([verify(m) for m in manifests]) else 1)
