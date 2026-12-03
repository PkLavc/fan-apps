'use strict';
(() => {
 const prefix='ifruit/original/', zipURL=new URL('../ifruit-recursos-originais.zip',location.href).href, zipCache='pklavc-original-ifruit-zip-v1';
 const urls=new Map(), entries=new Map();
 let bytes, view, ready=false, lastAction='', timer, blinkTimer;
 const el=s=>document.querySelector(s);
 const names={garage:'ls',chop:'chop',settings:'settings',gtav:'v',life:'lifeinvader',social:'sc',store:'rs',iii:'gta3',vc:'gtavice',manual:'manual',sa:'gtasa',epsilon:'epsilon',internet:'internet',media:'media'};
 function parseZIP(buffer){
  bytes=new Uint8Array(buffer);view=new DataView(buffer);
  let end=-1;
  for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(view.getUint32(i,true)===0x06054b50 && i+22+view.getUint16(i+20,true)===bytes.length){end=i;break}
  if(end<0)throw Error('ZIP directory not found');
  const count=view.getUint16(end+10,true);let pos=view.getUint32(end+16,true);
  for(let i=0;i<count;i++){
   if(view.getUint32(pos,true)!==0x02014b50)throw Error('Invalid ZIP directory');
   const method=view.getUint16(pos+10,true),flags=view.getUint16(pos+8,true),size=view.getUint32(pos+20,true),length=view.getUint32(pos+24,true),nl=view.getUint16(pos+28,true),xl=view.getUint16(pos+30,true),cl=view.getUint16(pos+32,true),off=view.getUint32(pos+42,true);
   const name=new TextDecoder().decode(bytes.subarray(pos+46,pos+46+nl));
   if(name.startsWith(prefix)&&/\.(png|jpg|webp|mp4)$/i.test(name)&&!(flags&1))entries.set(name.slice(prefix.length),{method,size,length,off});
   pos+=46+nl+xl+cl;
  }
 }
 async function extract(name){
  const e=entries.get(name);if(!e)throw Error('Asset missing: '+name);
  if(view.getUint32(e.off,true)!==0x04034b50)throw Error('Invalid local header');
  const start=e.off+30+view.getUint16(e.off+26,true)+view.getUint16(e.off+28,true);
  let contents=bytes.subarray(start,start+e.size);
  if(e.method===8)contents=new Uint8Array(await new Response(new Blob([contents]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  else if(e.method!==0)throw Error('Unsupported compression');
  if(contents.length!==e.length)throw Error('Invalid asset length');
  const type=name.endsWith('.mp4')?'video/mp4':name.endsWith('.jpg')?'image/jpeg':name.endsWith('.webp')?'image/webp':'image/png';
  return new Blob([contents],{type});
 }
 async function asset(name){
  if(!urls.has(name))urls.set(name,extract(name).then(b=>URL.createObjectURL(b)).catch(e=>{urls.delete(name);throw e}));
  return urls.get(name);
 }
 let srcs={};window.ifruitOriginalArt=name=>srcs[name]||'';
 const still='chop-sit.png';
 function image(name,cl='',alt=''){const im=new Image();im.className=cl;im.alt=alt;im.src=srcs[name];return im}
 function wallpaper(){
  let w=1;try{w=Number(localStorage.getItem('pklavc.ifruit.wallpaper'))||1}catch{}
  if(w<1||w>5)w=1;
  el('#phone').style.setProperty('--original-wallpaper','url("'+srcs['wallpaper-'+w+'.jpg']+'")');
 }
 function intro(target){
  const name=target==='garage'?'customs.mp4':'chop.mp4';
  if(!srcs[name]){go(target);return}
  const dialog=document.createElement('dialog');dialog.className='original-intro';
  const video=document.createElement('video');video.playsInline=true;video.setAttribute('playsinline','');video.preload='auto';video.src=srcs[name];
  const skip=document.createElement('button');skip.className='intro-skip';skip.textContent='Skip';skip.type='button';
  let finished=false;
  function finish(){if(finished)return;finished=true;video.pause();dialog.close();dialog.remove();go(target)}
  skip.onclick=finish;
  video.addEventListener('ended',finish,{once:true});video.addEventListener('error',finish,{once:true});
  video.addEventListener('click',()=>{if(video.paused)video.play().catch(finish);else finish()});
  dialog.addEventListener('cancel',e=>{e.preventDefault();finish()});
  dialog.append(video,skip);document.body.append(dialog);dialog.showModal();
  video.play().catch(()=>{video.muted=true;video.play().catch(finish)});
 }
 function enhance(){
  if(!ready)return;
  const phone=el('#phone'),screen=el('#screen');
  if(!phone||!screen)return;
  phone.classList.add('original-ready');
  wallpaper();clearTimeout(timer);clearInterval(blinkTimer);
  if(phone.classList.contains('home')){
   for(const tile of screen.querySelectorAll('.tile')){
    const glyph=tile.querySelector('.glyph'), name=names[tile.dataset.go];
    if(name&&srcs['cell_cell_button_'+name+'.png'])glyph.replaceChildren(image('cell_cell_button_'+name+'.png'));
   }
  }
  const yard=screen.querySelector('.yard'), oldDog=yard?.querySelector('.dog');
  if(yard&&oldDog){
   const frame=lastAction==='play'||lastAction==='train'?'chop-beg.webp':lastAction==='water'?'chop-curious.webp':lastAction==='feed'?'chop-happy.png':still;
   const dog=image(frame,'dog-original','Chop');const collar=data.collar||'a',pose=data.careAnim||'';
   const food=pose.startsWith('food-')?pose.slice(5).replace('doughnut','donut'):'';
   const drink=pose.startsWith('drink-')?pose.slice(6):'';
   const expanded=food?art('chop_unique_collar_a-chop_eat_'+food+'_0_chop_eat_'+food+'_0'):drink?art('chop_unique_collar_a-chop_drink_'+drink+'_0_chop_drink_'+drink+'_0'):art('chop_seated_collar_'+collar+'-chop_'+(pose==='trick-beg'?'beg_0_chop_beg_0':'sit_all_chop_sit_0'));
   if(expanded)dog.src=expanded;oldDog.replaceWith(dog);if(pose){delete data.careAnim;save();setTimeout(()=>{if(dog.isConnected)dog.src=art('chop_seated_collar_'+collar+'-chop_sit_all_chop_sit_0')||srcs[still]},2500)}
   if(lastAction==='feed'||lastAction==='water')yard.append(image(lastAction==='feed'?'icons_bowlfood.png':'icons_bowldrink.png','original-bowl'));
   if(lastAction==='play')yard.append(image('icons_ball.png','original-ball'));
   for(const b of screen.querySelectorAll('[data-action]')){
    const art={feed:'icons_bowlfood.png',water:'icons_bowldrink.png',play:'icons_ball.png',train:'icons_bone.png'}[b.dataset.action];
    if(art)b.prepend(image(art,'original-action-icon'));
   }
   if(frame!==still)timer=setTimeout(()=>{if(dog.isConnected)dog.src=srcs[still]},1800);
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches)blinkTimer=setInterval(()=>{if(!dog.isConnected||dog.src!==srcs[still])return;dog.src=srcs['chop-blink.png'];setTimeout(()=>{if(dog.isConnected&&dog.src===srcs['chop-blink.png'])dog.src=srcs[still]},150)},4500);

  }

  if(screen.querySelector('#platform')){
   const p=document.createElement('div');p.className='panel original-wallpapers';
   const label=document.createElement('h2');label.textContent='Wallpaper';p.append(label);
   const grid=document.createElement('div');grid.className='wallpaper-options';
   for(let i=1;i<=5;i++){
    const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Wallpaper '+i);b.append(image('wallpaper-'+i+'.jpg'));
    b.onclick=()=>{try{localStorage.setItem('pklavc.ifruit.wallpaper',String(i))}catch{}wallpaper();grid.querySelectorAll('button').forEach(x=>x.classList.toggle('active',x===b))};
    grid.append(b);
   }
   p.append(grid);screen.append(p);
  }
  lastAction='';
 }
 async function init(){
  const loading=el('#original-loading');
  try{
   let response,cache;
   try{cache=await caches.open(zipCache);response=await cache.match(zipURL)}catch{}
   if(!response){response=await fetch(zipURL);if(!response.ok)throw Error('ZIP HTTP '+response.status);if(cache)try{await cache.put(zipURL,response.clone())}catch{}}
   parseZIP(await response.arrayBuffer());
   const wanted=[...Object.values(names).map(n=>'cell_cell_button_'+n+'.png'),...Array.from({length:5},(_,i)=>'wallpaper-'+(i+1)+'.jpg'),'cell_cell_topbar.png','cell_cell_bottombar.png','splash_splash.png','chop-yard.png','chop-hills.png',still,'chop-blink.png','chop-happy.png','chop-beg.webp','chop-curious.webp','icons_bowlfood.png','icons_bowldrink.png','icons_ball.png','icons_bone.png'];
   for(const name of wanted)srcs[name]=await asset(name);
   const phone=el('#phone');phone.style.setProperty('--original-topbar','url("'+srcs['cell_cell_topbar.png']+'")');phone.style.setProperty('--original-bottom','url("'+srcs['cell_cell_bottombar.png']+'")');phone.style.setProperty('--original-yard','url("'+srcs['chop-yard.png']+'")');
   await Promise.all(['customs.mp4','chop.mp4'].map(async name=>{try{srcs[name]=await asset(name)}catch(e){console.warn('Intro unavailable',name,e)}}));
   for(const c of 'abcdef'){try{srcs['icons_collar_'+c+'.png']=await asset('icons_collar_'+c+'.png')}catch{}}
   try{srcs['icons_chop.png']=await asset('icons_chop.png')}catch{}
   ready=true;
   if(typeof render==='function'){const previous=render;render=function(){previous();enhance()}}
   render();loading?.remove();
  }catch(error){console.error('iFruit original assets',error);if(loading){loading.setAttribute('aria-label','Unable to load iFruit resources');loading.querySelector('button').hidden=false}}
 }
 document.addEventListener('click',e=>{
  const button=e.target.closest('button.tile[data-go]');
  if(ready&&button&&el('#phone').classList.contains('home')&&['garage','chop'].includes(button.dataset.go)){e.preventDefault();e.stopImmediatePropagation();intro(button.dataset.go);return}
  lastAction=e.target.closest('[data-action]')?.dataset.action||'';
 },true);
 el('#original-loading button')?.addEventListener('click',()=>location.reload());
 init();
})();