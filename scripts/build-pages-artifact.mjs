import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';

const root=process.cwd(), out=path.join(root,'.pages-dist');
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex').slice(0,10);
const posix=p=>p.split(path.sep).join('/');
const commit=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out);
for(const name of ['index.html','favicon.svg','.nojekyll','buckme','ifruit','ifruit-recursos-originais.zip']){
 const src=path.join(root,name);if(!fs.existsSync(src))throw new Error('Missing public asset '+name);
 fs.cpSync(src,path.join(out,name),{recursive:true,filter:p=>!/(^|\/)(README\.md|ICON-SOURCE\.md)$/i.test(posix(p))});
}
const extraZip=path.join(root,'ifruit-assets-expanded.zip');
if(fs.existsSync(extraZip)){execFileSync('python3',['-c',"import zipfile,sys,pathlib; z=zipfile.ZipFile(sys.argv[1]); root=pathlib.Path(sys.argv[2]); [(root/n).parent.mkdir(parents=True,exist_ok=True) or (root/n).write_bytes(z.read(n)) for n in z.namelist() if n.startswith('ifruit/restored/') and not n.endswith('/') and '..' not in pathlib.PurePosixPath(n).parts]",extraZip,out]);}
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name)).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)])}
const ext=/\.(?:css|js|mjs|png|jpe?g|webp|svg|ico|gif|avif|woff2?|ttf|mp4|webm|zip|webmanifest|json)$/i;
function versionURL(file,raw){
 if(/^(?:[a-z][a-z0-9+.-]*:|\/\/|#|\/)/i.test(raw))return raw;
 const [pathname,fragment='']=raw.split('#',2);
 const [base,query='']=pathname.split('?',2);
 if(!ext.test(base))return raw;
 const asset=path.resolve(path.dirname(file),base);
 if(!asset.startsWith(out+path.sep)||!fs.existsSync(asset)||!fs.statSync(asset).isFile())throw new Error('Unresolved asset '+raw+' in '+posix(path.relative(out,file)));
 const params=new URLSearchParams(query);params.set('v',hash(asset));
 return base+'?'+params.toString()+(fragment?'#'+fragment:'');
}
function edit(file,transform){fs.writeFileSync(file,transform(fs.readFileSync(file,'utf8')))}
const expanded=path.join(out,'ifruit/expanded.js'), restored=path.join(out,'ifruit/restored');
if(fs.existsSync(restored)){const map=Object.fromEntries(walk(restored).map(f=>[path.basename(f),'./restored/'+path.basename(f)+'?v='+hash(f)]));edit(expanded,s=>s.replace('/* ASSET_MAP */{}',JSON.stringify(map)));console.log('Original extended resources: '+Object.keys(map).length)}
const files=walk(out);
for(const file of files.filter(f=>f.endsWith('.webmanifest'))){
 const m=JSON.parse(fs.readFileSync(file,'utf8'));
 for(const icon of m.icons||[])icon.src=versionURL(file,icon.src);
 fs.writeFileSync(file,JSON.stringify(m,null,2)+'\n');
}
for(const file of files.filter(f=>f.endsWith('.css'))){
 edit(file,s=>s.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g,(all,q,u)=>'url('+q+versionURL(file,u.trim())+q+')'));
}
const original=path.join(out,'ifruit/original.js');
edit(original,s=>s.replace(/(['"])(\.\.\/ifruit-recursos-originais\.zip(?:\?[^'"]*)?)\1/g,(all,q,u)=>q+versionURL(original,u)+q));
const zip=path.join(out,'ifruit-recursos-originais.zip');
edit(original,s=>s.replace(/pklavc-original-ifruit-zip-v\d+/g,'pklavc-original-ifruit-zip-'+hash(zip)));
for(const file of files.filter(f=>f.endsWith('.html'))){
 edit(file,s=>s.replace(/\b(src|href)=(['"])([^'"]+)\2/g,(all,attr,q,u)=>attr+'='+q+versionURL(file,u)+q)
 .replace('</head>','<meta name="fan-build" content="'+commit+'"></head>'));
}
for(const dir of ['buckme','ifruit']){
 const base=path.join(out,dir),sw=path.join(base,'sw.js'),html=path.join(base,'index.html');
 const assets=walk(base).filter(f=>ext.test(f)&&f!==sw&&!f.startsWith(path.join(base,'restored')+path.sep)).map(f=>'./'+posix(path.relative(base,f))).sort();
 const refs=assets.map(u=>versionURL(html,u));
 const digest=crypto.createHash('sha256').update(fs.readFileSync(html)).update(JSON.stringify(refs)).digest('hex').slice(0,10);
 const prefix='pklavc-'+dir+'-';
 fs.writeFileSync(sw,`const CACHE=${JSON.stringify(prefix+'sha-'+digest)}, PREFIX=${JSON.stringify(prefix)}, ROOT=new URL(self.registration.scope), FILES=${JSON.stringify(refs)};
const home=new URL('./index.html',ROOT).href;
const byPath=new Map(FILES.map(p=>{const u=new URL(p,ROOT);return [u.pathname,u.href]}));
const paths=new Set(FILES.map(p=>new URL(p,ROOT).href));
const reloadURL=u=>{const x=new URL(u);x.searchParams.set('_fan_refresh',Date.now().toString());return x.href};
async function network(u){return fetch(reloadURL(u),{cache:'no-store',credentials:'same-origin'})}
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(CACHE);const r=await network(home);if(!r.ok)throw Error('index '+r.status);await c.put(home,r);await Promise.all(FILES.map(async p=>{const u=new URL(p,ROOT).href;const r=await network(u);if(!r.ok)throw Error(u+' '+r.status);await c.put(u,r)}));await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{await Promise.all((await caches.keys()).filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)));await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const req=e.request,u=new URL(req.url);if(req.method!=='GET'||u.origin!==ROOT.origin||!u.pathname.startsWith(ROOT.pathname)||req.headers.has('range'))return;
e.respondWith((async()=>{const c=await caches.open(CACHE);if(req.mode==='navigate'){try{const r=await network(u.href);if(r.ok){await c.put(home,r.clone());return r}if(r.status!==404)return r}catch{}return await c.match(home)||Response.error()}
if(paths.has(u.href)){const hit=await c.match(u.href);if(hit)return hit;try{const r=await network(u.href);if(r.ok)await c.put(u.href,r.clone());return r}catch{return Response.error()}}
try{const r=await network(u.href);if(r.ok&&u.pathname.includes('/restored/'))await c.put(u.href,r.clone());return r}catch{return await c.match(u.href)||await c.match(byPath.get(u.pathname)||u.href)||Response.error()}})())});
`);
}
const metadata=path.join(out,'.well-known');fs.mkdirSync(metadata,{recursive:true});
fs.writeFileSync(path.join(metadata,'site-deployment.json'),JSON.stringify({commit})+'\n');
for(const file of walk(out).filter(f=>f.endsWith('.html'))){
 const content=fs.readFileSync(file,'utf8');for(const match of content.matchAll(/\b(?:src|href)=(['"])([^'"]+\?v=[a-f0-9]{10})\1/g)){
  const [url,v]=match[2].split('?v=');const asset=path.resolve(path.dirname(file),url);
  if(hash(asset)!==v)throw new Error('Hash mismatch: '+match[2]);
 }
}
console.log('Built '+commit+' — '+walk(out).length+' files; SHA-256 asset fingerprints (10 hex characters)');
