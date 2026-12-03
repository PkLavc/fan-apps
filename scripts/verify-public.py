import hashlib, pathlib, sys, json, time, urllib.request, re
base='https://pklavc.com/fan-apps/'
root=pathlib.Path('.pages-dist')
expected=json.loads((root/'.well-known/site-deployment.json').read_text())['commit']
paths=['index.html','buckme/index.html','ifruit/index.html','buckme/app.js','buckme/style.css','buckme/symbol.svg','buckme/savings-mascot.svg','buckme/jason.png','buckme/lucia.png','ifruit/app.js','ifruit/original.js','ifruit/expanded.js','ifruit/expanded.css','ifruit/style.css','ifruit/original.css','buckme/sw.js','ifruit/sw.js','buckme/logo.png','ifruit/original/icon.png','buckme/updates.js','ifruit/updates.js','buckme/manifest.webmanifest','ifruit/manifest.webmanifest']
def fetch(path):
    url=base+path+'?verify='+str(time.time_ns())
    with urllib.request.urlopen(urllib.request.Request(url,headers={'Cache-Control':'no-cache','User-Agent':'FanApps-public-verification/2.0'}),timeout=20) as r:
        if r.status!=200: raise RuntimeError(f'{url}: {r.status}')
        return r.read()
for attempt in range(12):
    try:
        live=json.loads(fetch('.well-known/site-deployment.json'))
        assert live['commit']==expected, f"Expected {expected}, found {live['commit']}"
        for p in paths:
            content=fetch(p)
            assert hashlib.sha256(content).digest()==hashlib.sha256((root/p).read_bytes()).digest(), f'Mismatch: {p}'
            print('PASS',p,flush=True)
        for p in ('index.html','buckme/index.html','ifruit/index.html'):
            content=(root/p).read_text()
            assert re.search(r'\?v=[0-9a-f]{10}["\']',content),f'No SHA-256 refs: {p}'
        html=(root/'ifruit/index.html').read_text()
        assert html.index('<footer>') < html.index('<nav id="nav">'), 'Footer order'
        assert '#screen{flex:1 1 0;min-height:0;overflow-y:auto' in (root/'ifruit/style.css').read_text(), 'Scrollable screen missing'
        print('PASS footer before bottom navigation',flush=True)
        for p in ('buckme/jason.png','buckme/lucia.png'):
            b=(root/p).read_bytes()
            assert b.startswith(b'\x89PNG\r\n\x1a\n') and int.from_bytes(b[16:20],'big')>=96 and int.from_bytes(b[20:24],'big')>=96, f'Low-resolution portrait: {p}'
        print('PASS high-resolution character portraits',flush=True)
        for p in ('index.html','buckme/index.html','ifruit/index.html'):
            html=(root/p).read_text()
            html=re.sub(r'<(?:footer|div)[^>]*(?:class="(?:disclaimer|notice)")?[^>]*>Unofficial[^<]*</(?:footer|div)>','',html,flags=re.I)
            assert not re.search(r'\b(?:fan[- ]made|fan app|unofficial)\b',html,re.I), f'Extra disclaimer: {p}'
        for p in ('buckme/app.js','ifruit/app.js','ifruit/original.js','buckme/manifest.webmanifest','ifruit/manifest.webmanifest'):
            assert not re.search(r'\b(?:fan[- ]made|fan app|fan-added|unofficial)\b',(root/p).read_text(),re.I), f'Extra disclaimer: {p}'
        print('PASS disclaimer only in footer',flush=True)
        print('PASS deployment',expected,flush=True)
        sys.exit(0)
    except Exception as e:
        print('Attempt',attempt+1,str(e),flush=True)
        if attempt<11: time.sleep(10)
sys.exit(1)
