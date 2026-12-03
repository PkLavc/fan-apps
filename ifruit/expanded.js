'use strict';
const EXTRA=/* ASSET_MAP */{};
const art=n=>EXTRA[n.toLowerCase()+'.webp']||'';
const oldArt=n=>window.ifruitOriginalArt?.(n)||'';
const picture=(name,alt='',fallback='')=>{const u=art(name)||oldArt(fallback);return u?'<img class="asset-picture" src="'+esc(u)+'" alt="'+esc(alt)+'">':''};
const foods=[['steak','Steak',100,60,35],['chickenleg','Chicken Leg',80,40,30],['doughnut','Doughnut',60,30,30],['chickendogfood','Chicken Dog Food',40,20,25],['dogfood','Dog Food',20,10,20]];
const drinks=[['raine','Raine',80,100,40],['pisswasser','Pißwasser',50,10,0],['junk','Junk',60,50,15],['sprunk','Sprunk',40,30,15],['tap','Tap Water',20,15,20]];
const collarNames=['Brown','Black','Tan','Gold','Green','Pink'];
const collarCosts=[120,140,160,0,0,200];
const missions=[['street','The Street','Protect Franklin’s car from the Ballas.','city'],['park','The Park','Keep the other dogs away from the poodle.','park'],['beach','The Beach','Collect beach items and avoid the bodybuilders.','beach']];
const assetCars={Franklin:'always_used_car_generic_4door',Michael:'always_used_car_michael',Trevor:'always_used_car_ariano','GTA Online':'always_used_car_mp'};
function extras(){data.credits=Number.isFinite(data.credits)?Math.max(0,data.credits):100;data.thirst=Number.isFinite(data.thirst)?data.thirst:70;data.collar=data.collar||'e';data.ownedCollars=Array.isArray(data.ownedCollars)?data.ownedCollars:['e'];data.medals=data.medals||{};data.tricks=data.tricks||{};data.vehicles=data.vehicles||{};data.plateStyle=data.plateStyle||1;data.yard=data.yard||'slum'}
function creditBar(){return '<div class="creditbar">'+picture('icons_credit_bg')+'<strong>'+data.credits+' Credits</strong></div>'}
function itemButton(action,id,label,cost,value,icon,fallback=''){return '<button class="shop-item" data-extra="'+action+'" data-item="'+id+'">'+picture(icon,label,fallback)+'<span>'+esc(label)+'</span><small>'+cost+' cr'+(value?' · +'+value:'')+'</small></button>'}
function extraView(p){
 extras();
 if(p==='games')return creditBar()+'<div class="mission-list">'+missions.map(([id,label,description,bg])=>'<button class="mission-card" data-extra="start" data-item="'+id+'">'+picture('icons_bg_'+bg+'_icon',label,'icons_chop.png')+'<div><strong>'+label+'</strong><small>'+description+'</small><small>Best: '+(data.medals[id]?.score||0)+' '+(data.medals[id]?.rank||'')+'</small></div></button>').join('')+'</div>';
 if(p==='food'||p==='drink'){const f=p==='food'?foods:drinks;return creditBar()+'<div class="shop-grid">'+f.map(([id,label,cost,val])=>itemButton(p,id,label,cost,val,'icons_'+id,p==='food'?'icons_bowlfood.png':'icons_bowldrink.png')).join('')+'</div>'}
 if(p==='collars')return creditBar()+'<div class="shop-grid">'+collarNames.map((n,i)=>{const id='abcdef'[i],own=data.ownedCollars.includes(id),cost=collarCosts[i];return itemButton('collar',id,n,own?0:cost,0,'icons_collar_'+id,'icons_collar_'+id+'.png').replace('</button>',(data.collar===id?'<b>Equipped</b>':own?'<b>Owned</b>':'')+'</button>')}).join('')+'</div>';
 if(p==='tricks')return creditBar()+'<div class="shop-grid">'+[['sit','Sit',20],['paw','Paw',40],['beg','Beg',80]].map(([id,label,cost])=>itemButton('trick',id,label,data.tricks[id]?0:cost,0,'icons_training_'+id,'icons_bone.png')).join('')+'</div>';
 if(p==='walkgame')return '<div id="walk-game"></div>';
 return '';
}
function carArt(person,color){const u=art(assetCars[person]);return u?'<img class="vehicle-art" alt="'+esc(cars[person]||'Vehicle')+'" src="'+esc(u)+'">':car(color)}
function careAction(kind,id){extras();const list=kind==='food'?foods:drinks;const it=list.find(x=>x[0]===id);if(!it||data.credits<it[2]){message='Not enough credits';render();return}data.credits-=it[2];const stat=kind==='food'?'hunger':'thirst';data[stat]=Math.min(100,data[stat]+it[3]);data.happiness=Math.min(100,data.happiness+(it[4]||0));data.careAnim=kind+'-'+id;save();go('chop')}
function extraAction(a,id){extras();if(a==='food'||a==='drink'){careAction(a,id);return}if(a==='start'){startWalk(id);return}if(a==='collar'){const i='abcdef'.indexOf(id);if(i<0)return;const cost=collarCosts[i];if(!data.ownedCollars.includes(id)){if(id==='d'){message='Earn gold in all three walks';render();return}if(data.credits<cost){message='Not enough credits';render();return}data.credits-=cost;data.ownedCollars.push(id)}data.collar=id;save();go('chop');return}if(a==='trick'){const cost={sit:20,paw:40,beg:80}[id];if(!cost)return;if(!data.tricks[id]){if(data.credits<cost){message='Not enough credits';render();return}data.credits-=cost;data.tricks[id]=true;data.training=Math.min(100,data.training+20)}data.careAnim='trick-'+id;save();go('chop');return}if(a==='plateStyle'){data.plateStyle=Number(id);save();render();return}if(a==='yard'){data.yard=id;save();go('chop')}}
let run=null,raf=0;
function stopWalk(){if(raf)cancelAnimationFrame(raf);raf=0;run=null}
function startWalk(id){const m=missions.find(x=>x[0]===id);if(!m)return;stopWalk();go('walkgame');const host=document.querySelector('#walk-game');if(!host)return;
 const scene=document.createElement('div');scene.className='walk-scene '+id;scene.tabIndex=0;scene.setAttribute('aria-label',m[1]+' playing field');
 const bg=art('backgrounds_'+m[3])||oldArt('chop-yard.png');if(bg)scene.style.backgroundImage='url("'+bg+'")';
 host.innerHTML='<div class="walk-hud"><strong>'+m[1]+'</strong><span id="walk-time">60</span><span id="walk-score">0</span><span id="walk-health">100%</span></div>';host.append(scene);
 const controls=document.createElement('div');controls.className='walk-controls';controls.innerHTML='<button class="choice" data-walk="quit">Quit</button><button class="choice" data-walk="bark">Bark</button>';host.append(controls);
 const sprite=(name,fallback,label)=>{const e=document.createElement('div');e.className='walk-sprite';const u=art(name)||oldArt(fallback);if(u){const img=new Image();img.src=u;img.alt=label;e.append(img)}else{e.textContent=label;e.classList.add('sprite-fallback')}scene.append(e);return e};
 const dog=sprite('chop_td_collar_'+data.collar+'-chop_walk_td_chop_walk_td','chop-sit.png','Chop');dog.classList.add('walk-dog');
 const goal=id==='street'?sprite('minigames_carfranklin','','Car'):id==='park'?sprite('poodle-poodle_sit_td','','Poodle'):null;if(goal)goal.classList.add('walk-goal');
 const place=(e,x,y)=>{e.style.left=x+'%';e.style.top=y+'%'};
 if(goal)place(goal,50,50);
 const state={id,scene,dog,x:50,y:72,tx:50,ty:72,score:0,hp:100,start:performance.now(),prev:performance.now(),spawn:0,actors:[],bark:0,done:false};run=state;place(dog,state.x,state.y);
 function point(e){const b=scene.getBoundingClientRect();state.tx=Math.max(3,Math.min(97,(e.clientX-b.left)/b.width*100));state.ty=Math.max(5,Math.min(95,(e.clientY-b.top)/b.height*100))}
 scene.addEventListener('pointerdown',e=>{scene.setPointerCapture?.(e.pointerId);point(e)});
 scene.addEventListener('pointermove',e=>{if(e.buttons||e.pointerType==='touch'&&scene.hasPointerCapture?.(e.pointerId))point(e)});
 scene.addEventListener('keydown',e=>{const d={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-12],ArrowDown:[0,12]}[e.key];if(d){e.preventDefault();state.tx=Math.max(3,Math.min(97,state.tx+d[0]));state.ty=Math.max(5,Math.min(95,state.ty+d[1]))}});
 controls.onclick=e=>{if(e.target.dataset.walk==='quit'){stopWalk();go('games')}if(e.target.dataset.walk==='bark')state.bark=performance.now()+450};
 function spawn(t){const hostile=id!=='beach'||Math.random()<.3;const edge=Math.floor(Math.random()*4),x=edge===0?0:edge===1?100:Math.random()*100,y=edge===2?0:edge===3?100:Math.random()*100;
 const name=id==='street'?'badies-balla_walk':id==='park'?'randomdogs-random'+(1+Math.floor(Math.random()*3))+'_walk_td':hostile?'badies-muscleman':'minigames_pants'+(1+Math.floor(Math.random()*3));
 const el=sprite(name,id==='park'?'icons_chop.png':hostile?'icons_bone.png':'icons_ball.png',hostile?'Opponent':'Item');el.classList.add('walk-actor');if(!hostile)el.classList.add('pickup');
 const a={x,y,el,hostile,speed:5+Math.random()*5+(t/10000)};state.actors.push(a);place(el,x,y)}
 function finish(){if(state.done)return;state.done=true;const score=state.score,rank=score>=22?'Gold':score>=12?'Silver':'Bronze',reward=5+score*2;data.credits+=reward;data.happiness=Math.min(100,data.happiness+15);data.score=(Number(data.score)||0)+score;if(!data.medals[id]||score>=data.medals[id].score)data.medals[id]={score,rank};if(missions.every(x=>data.medals[x[0]]?.rank==='Gold')&&!data.ownedCollars.includes('d'))data.ownedCollars.push('d');save();stopWalk();host.innerHTML='<div class="walk-result">'+picture('icons_medal'+rank.toLowerCase()+'large',rank)+'<h2>'+rank+'</h2><p>Score: '+score+'</p><p>+'+reward+' Credits</p><button class="choice full" data-go="games">Continue</button></div>'}
 function tick(now){if(run!==state||!scene.isConnected){stopWalk();return}const dt=Math.min(.05,(now-state.prev)/1000),elapsed=now-state.start;state.prev=now;if(elapsed>=60000||state.hp<=0){finish();return}const dx=state.tx-state.x,dy=state.ty-state.y,dist=Math.hypot(dx,dy);if(dist>.2){const move=Math.min(dist,48*dt);state.x+=dx/dist*move;state.y+=dy/dist*move;dog.style.transform='translate(-50%,-50%) rotate('+(Math.atan2(dy,dx)*180/Math.PI+90)+'deg)'}place(dog,state.x,state.y);
 if(now-state.spawn>Math.max(600,1500-elapsed/100)){state.spawn=now;spawn(elapsed)}
 state.actors=state.actors.filter(a=>{if(a.hostile){const tx=id==='beach'?state.x:50,ty=id==='beach'?state.y:50,dist=Math.hypot(tx-a.x,ty-a.y);if(dist>.5){a.x+=(tx-a.x)/dist*a.speed*dt;a.y+=(ty-a.y)/dist*a.speed*dt}}const near=Math.hypot(a.x-state.x,a.y-state.y)<(now<state.bark?17:8);
 if(near){if(id==='beach'&&a.hostile){state.hp-=12}else state.score++;a.el.remove();return false}
 if(a.hostile&&id!=='beach'&&Math.hypot(a.x-50,a.y-50)<5){state.hp-=12;a.el.remove();return false}place(a.el,a.x,a.y);return true});
 document.querySelector('#walk-time').textContent=Math.ceil((60000-elapsed)/1000)+'s';document.querySelector('#walk-score').textContent=state.score;document.querySelector('#walk-health').textContent=Math.max(0,state.hp)+'%';raf=requestAnimationFrame(tick)}
 raf=requestAnimationFrame(tick)
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-extra]');if(!b)return;e.preventDefault();extraAction(b.dataset.extra,b.dataset.item)});
function vehicleControls(){return ['armor','transmission','suspension','turbo','horn','wheels','tint','brakes','engine'].map(k=>{const labels={armor:'Armor',transmission:'Transmission',suspension:'Suspension',turbo:'Turbo',horn:'Horn',wheels:'Wheels',tint:'Window Tint',brakes:'Brakes',engine:'Engine'},max={turbo:1,horn:5,wheels:15,tint:3,brakes:3,engine:4,armor:5,transmission:3,suspension:4}[k];return '<div class="panel"><h2>'+labels[k]+'</h2><div class="choices">'+Array.from({length:max+1},(_,i)=>{let name=k==='wheels'?'customise_wheel_'+String(i).padStart(3,'0'):k==='engine'?'customise_engine'+i+'_icon':k==='horn'?'customise_horn'+i+'_icon':k==='brakes'?'customise_brakes'+i+'_icon':k==='turbo'?(i?'customise_turbo_icon':'customise_no_turbo_icon'):'';return '<button class="choice part-choice '+((data[k]||0)===i?'active':'')+'" data-part="'+k+'" data-level="'+i+'">'+picture(name)+(i?'Level '+i:'Stock')+'</button>'}).join('')+'</div></div>'}).join('')}
function plateControls(){return '<div class="choices plate-choices">'+Array.from({length:5},(_,i)=>'<button class="choice '+(data.plateStyle===i+1?'active':'')+'" data-extra="plateStyle" data-item="'+(i+1)+'">'+picture('plates_plate_bg'+(i+1),'Style '+(i+1))+'Style '+(i+1)+'</button>').join('')+'</div>'}
