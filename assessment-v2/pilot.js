import {PlayRun,INFO,PARTS,GOODS,INTERESTS,MIXES,replayPlay} from './play-core.js';
import {PILOT_ORDER as ORDER, isPilotGame, buildPilotRecord} from './pilot-model.js';
import {STUDY_KEY, RECEIPT_KEY, nextStudyGame, receiptFromGame} from './study-model.js';
import {Diorama,THEMES,feedback,setSound} from './scene.js';
import {PlayScene,SYMBOLS} from './play-scene.js';
const $=id=>document.getElementById(id),el=(tag,text,cls)=>{const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n;};
const button=(text,fn,label)=>{const b=el('button',text);b.onclick=fn;if(label)b.setAttribute('aria-label',label);return b;};
const params=new URLSearchParams(location.search);
const id=params.get('game'),gameId=isPilotGame(id)?id:null;
const studyRequested=params.get('study')==='1';
function studyForGame() {
  if(!studyRequested)return null;
  try {
    const s=JSON.parse(sessionStorage.getItem(STUDY_KEY)||'null');
    return s && nextStudyGame(s)===gameId?s:null;
  }catch{return null;}
}
const blurbs={ 'control-center':'Bantlar çalışıyor! Şekilleri eşleştir, paketleri yerine ulaştır.','the-deal':'Müşterilerin siparişlerini hazırla, tezgâhını doldur.','team-trouble':'İki usta, üç parça. Birlikte rengârenk oyuncaklar üret.','social-pulse':'Misafirler geldi! Ortak ilgi alanlarına göre masaları canlandır.','pressure-room':'Işıkları topla, açılıp kapanan kapılardan yolunu bul.','discovery-lab':'İki damla renk, bir küçük mucize. Seranı çiçeklerle doldur.'};
const demos={'control-center':'📦 ○ → ○   ·   📦 □ → □','the-deal':'💬 🍎🥖   →   🧺 🍎🥖   →   🪙','team-trouble':'▰ + ⚙ + ⚑ = 🧸','social-pulse':'🙂 ♫  →  ♫ 🪑🪑','pressure-room':'🚶 → ✦ → ✦ → ✦ → ↗','discovery-lab':'🟡 + 🔵 = 🟢 🌱'};
let run=null,scene=null,paused=false,last=performance.now(),soundOn=true,lastSignature='',saved=false;
/* Technical session-only completion counts. Action events are not persisted
   or sent to a server; exporting a recording requires a deliberate click. */
let completions={};try{completions=JSON.parse(sessionStorage.getItem('gh.mvp3.completed')||'{}');}catch{}
const progress=document.getElementById('pilot-progress');
if(progress)progress.textContent=ORDER.filter(g=>completions[g]).length+' / '+ORDER.length+' oyun bu sekmede tamamlandı.';
for(const [i,g]of ORDER.entries()){
 const card=el('article','','game-card'),thumb=el('div','','thumbnail');new Diorama(thumb,g,{interactive:false});const copy=el('div','','game-copy');copy.append(el('span',`${String(i+1).padStart(2,'0')} / ${THEMES[g].name.toLocaleUpperCase('tr')}`,'game-number'),el('h2',INFO[g].title),el('p',blurbs[g]));const link=el('a',completions[g]?'Yeniden oyna →':'Oyna →');link.href='./pilot.html?game='+g;copy.append(link);card.append(thumb,copy);$('game-grid').append(card);
}
$('sound').onclick=()=>{soundOn=!soundOn;setSound(soundOn);$('sound').textContent=soundOn?'♫ Ses açık':'♫ Ses kapalı';$('sound').setAttribute('aria-pressed',String(soundOn));$('sound').setAttribute('aria-label',soundOn?'Sesi kapat':'Sesi aç');if(soundOn)feedback();};
if(gameId){$('home').hidden=true;$('play').hidden=false;$('game-title').textContent=INFO[gameId].title;$('game-description').textContent=INFO[gameId].goal;$('district').textContent=THEMES[gameId].name;$('game-count').textContent=`${ORDER.indexOf(gameId)+1} / 3 dünya`;$('welcome-title').textContent=INFO[gameId].verb;$('how').textContent=INFO[gameId].intro;$('demo').textContent=demos[gameId];scene=new PlayScene($('scene'),gameId);$('scene-caption').textContent='Hazır olunca oyuna başla. Hedefini adım adım göstereceğiz.';}
function start(){
 if(studyForGame())try{sessionStorage.removeItem(RECEIPT_KEY);}catch{}
 run=new PlayRun(gameId);paused=false;saved=false;last=performance.now();lastSignature='';$('welcome').hidden=true;$('hud').hidden=false;$('finish').hidden=true;$('export').hidden=true;$('replay').hidden=true;$('replay-status').textContent='';$('pause').textContent='Duraklat';feedback('test');render();}
function act(type,value){if(!run||paused)return;const before=run.stats.completed;const valid=run.action(type,value);if(valid){feedback(run.stats.completed>before?'complete':'tap');if(run.stats.completed>before)scene.burst('✓');}render();}
function tools(){
 const w=run.world,buttons=[];const add=(text,type,value,label)=>{const b=button(text,()=>act(type,value),label);buttons.push(b);return b;};
 if(gameId==='control-center'){const b=add('🔎 Kontrol et','inspect',null,'Seçili paketi kontrol et');b.disabled=run.selected===null||w.parcels[run.selected]?.checked;}
 if(gameId==='social-pulse'&&run.selected!==null)add('← Misafir değiştir','cancel');
 if(gameId==='the-deal'){GOODS.forEach((g,i)=>add(SYMBOLS.goods[i]+' '+g,'goods',i));add('Sepeti boşalt','clear');}
 if(gameId==='team-trouble')PARTS.forEach((p,i)=>{const b=add(SYMBOLS.parts[i]+' '+p,'part',i);b.setAttribute('aria-pressed',String(w.part===i));});
 if(gameId==='pressure-room'){
  for(const [arrow,delta,label]of [['↖',-1,'Sol üste ilerle'],['↗',-4,'Sağ üste ilerle'],['↙',4,'Sol alta ilerle'],['↘',1,'Sağ alta ilerle']]){const to=w.player+delta,b=add(arrow,'move',to,label);b.disabled=run.time<w.movingUntil||to<0||to>15||Math.abs(to%4-w.player%4)+Math.abs(Math.floor(to/4)-Math.floor(w.player/4))!==1;}
  const b=add('🔎 Kapılar','radar');b.setAttribute('aria-pressed',String(w.radar));
 }
 if(gameId==='discovery-lab'){['Sarı','Mavi','Kırmızı'].forEach((c,i)=>{const b=add(['🟡','🔵','🔴'][i]+' '+c,'drop',i);b.setAttribute('aria-pressed',String(w.drops.includes(i)));b.disabled=!!w.mixingUntil;});const b=add('Karıştır ✦','mix');b.disabled=w.drops.length!==2||!!w.mixingUntil;}
 return buttons;
}
function actions(){
 const w=run.world,result=[];const add=(text,label,type,value,x,y,z=0,extra={})=>{result.push({...scene.point(x,y,z),text,label,callback:()=>act(type,value),...extra});};
 const at=(text,label,type,value,x,y,extra={})=>result.push({text,label,x,y,callback:()=>act(type,value),...extra});
 if(gameId==='control-center'){
  w.parcels.filter(p=>p.state==='waiting').forEach(p=>at(`${p.id+1} ${p.shape?'□':'○'}${p.fragile?' !':''}`,`Paket ${p.id+1}: ${p.shape?'kare':'daire'}${p.fragile?', kırılacak':''}${p.urgent?', öncelikli':''}`,'select',p.id,180+p.id%3*180,410,{selected:run.selected===p.id}));
  for(let i=0;i<2;i++)at(i?'□ Gönder':'○ Gönder',i?'Kare istasyonuna gönder':'Daire istasyonuna gönder','lane',i,340+i*190,270+i*50,{disabled:run.selected===null||w.lanes[i]!==null});
 }
 if(gameId==='the-deal'){
  w.orders.filter(o=>o.state==='waiting').forEach((o,i)=>at(o.items.map(x=>SYMBOLS.goods[x]).join('')+' ↗',`Müşteri ${o.id+1}: ${o.items.map(x=>GOODS[x]).join(' ve ')} siparişini teslim et`,'serve',o.id,265+i*225,180));
  GOODS.forEach((g,i)=>at(SYMBOLS.goods[i],g+' ürününü sepete koy','goods',i,180+i*180,410,{disabled:w.bag.length===2}));
 }
 if(gameId==='team-trouble')w.workers.forEach((worker,i)=>at(worker.state==='ready'?'✓ Al':worker.state==='working'?'⚙ …':worker.name,worker.state==='ready'?worker.name+' hazır parçayı al':worker.name+' üretim istasyonu','worker',i,265+i*225,220,{disabled:worker.state==='working'}));
 if(gameId==='social-pulse'){
  if(run.selected===null)w.guests.filter(g=>g.state==='waiting').forEach(g=>at(g.name+' '+SYMBOLS.interests[g.interest],`${g.name}: ${INTERESTS[g.interest]} seven misafiri seç`,'guest',g.id,170+g.id%3*190,350+Math.floor(g.id/3)*95));
  else for(let i=0;i<3;i++)at(SYMBOLS.interests[i]+' '+w.tables[i].length+'/2',INTERESTS[i]+' masasına oturt','table',i,180+i*180,220,{disabled:w.tables[i].length===2});
 }
 if(gameId==='pressure-room')for(let cell=0;cell<16;cell++){
  const p=w.player,near=Math.abs(cell%4-p%4)+Math.abs(Math.floor(cell/4)-Math.floor(p/4))===1;
  if(near)add(w.lights.includes(cell)&&!w.collected.includes(cell)?'✦':w.gates.includes(cell)?run.gateOpen(cell)?'•':'×':({'-1':'↖','-4':'↗','4':'↙','1':'↘'})[cell-p],`Kare ${cell+1}: ${run.gateOpen(cell)?'ilerle':'kapalı kapı'}`,'move',cell,1.28+cell%4*1.25,.97+Math.floor(cell/4)*1.03,.22,{tile:true,disabled:run.time<w.movingUntil});
 }
 if(gameId==='discovery-lab'){
  ['Sarı','Mavi','Kırmızı'].forEach((color,i)=>at(['🟡','🔵','🔴'][i],color+' şişesinden damla seç','drop',i,180+i*180,410,{selected:w.drops.includes(i),disabled:!!w.mixingUntil}));
  at('✦',w.drops.length===2?'İki rengi karıştır':'Karıştırmak için iki renk seç','mix',null,535,300,{disabled:w.drops.length!==2||!!w.mixingUntil});
 }
 return result;
}
function inventory(){
 const w=run.world;
 if(gameId==='control-center')return `Teslim: ${run.stats.completed} paket · ${run.stats.inspections} paket kontrol edildi`;
 if(gameId==='the-deal')return '🧺 '+(w.bag.map(v=>SYMBOLS.goods[v]).join(' ')||'Boş sepet')+'   ·   🪙 '+run.stats.coins;
 if(gameId==='team-trouble')return 'Oyuncak: '+w.slots.map((yes,i)=>yes?SYMBOLS.parts[i]:'□').join(' + ');
 if(gameId==='social-pulse')return w.tables.map((t,i)=>SYMBOLS.interests[i]+' '+t.length+'/2').join('   ·   ');
 if(gameId==='pressure-room')return 'Işıklar: '+[0,1,2].map(i=>i<w.collected.length?'✦':'☆').join(' ') + (w.radar?' · Kapılar 1,8 saniyede değişir; kırmızı kapı tekrar açılır.':'');
 const plant=w.plants.find(p=>!p.grown);return 'Karışım: '+(w.drops.map(v=>['🟡','🔵','🔴'][v]).join(' + ')||'İki renk seç')+(plant?' · Hedef: '+MIXES[plant.mix].name:'');
}
function save(){
 if(saved)return;
 saved=true;
 completions[gameId]=true;
 try{sessionStorage.setItem('gh.mvp3.completed',JSON.stringify(completions));}catch{}
 const study=studyForGame();
 if(study) {
  try {
   const receipt=receiptFromGame(record(),study.sessionId);
   sessionStorage.setItem(RECEIPT_KEY,JSON.stringify(receipt));
  }catch {
   $('pilot-observation').textContent+=' UX çalışma sonucu kaydedilemedi; bu oyunu tekrar deneyebilirsin.';
  }
 }
}
function record(){return buildPilotRecord(run);}
function render(){
 if(!run)return;const focused=document.activeElement,focusArea=focused?.closest?.('#scene-tools,#scene-controls,.scene-controls,#panel-actions'),focusLabel=focused?.getAttribute?.('aria-label'),focusText=focused?.textContent;scene.setState({...run.snapshot(),world:{...run.world,gameplay:true}});scene.setPaused(paused);$('chapter-label').textContent=`BÖLÜM ${run.stage+1} / 3`;$('goal-count').textContent=`${run.done} / ${INFO[gameId].target} ${INFO[gameId].unit}`;$('progress').max=INFO[gameId].target;$('progress').value=run.done;$('instruction').textContent=run.instruction();$('feedback').textContent=run.message;$('inventory').replaceChildren(el('div',inventory(),'inventory'));
 const canPlay=!paused&&!run.stageDone&&!run.finished;scene.setActions(canPlay?actions():[]);scene.overlay.querySelectorAll('button').forEach((b,i)=>{const a=scene.actions[i];b.classList.toggle('selected',!!a.selected);b.classList.toggle('tile',!!a.tile);b.classList.add('object');});$('scene-tools').replaceChildren(...(canPlay?tools():[]));$('scene-tools').classList.toggle('route-grid',gameId==='pressure-room'&&canPlay);
 $('scene-caption').textContent=paused?'Duraklatıldı. Devam et ile kaldığın yerden sürdür.':run.instruction();$('panel-actions').replaceChildren();
 if(canPlay&&gameId==='social-pulse'&&run.selected!==null)INTERESTS.forEach((name,i)=>{const b=button(SYMBOLS.interests[i]+' '+name,()=>act('table',i));b.disabled=run.world.tables[i].length===2;$('panel-actions').append(b);});
 $('chapter-end').hidden=!run.stageDone||run.finished;$('hud').hidden=run.finished;$('finish').hidden=!run.finished;$('pause').disabled=run.stageDone;
 if(run.stageDone&&!run.finished){$('chapter-title').textContent=['İlk tur tamam!','İkinci tur da tamam!','Dünyanı tamamladın!'][run.stage];$('chapter-message').textContent=run.stage===0?'Kontrolleri öğrendin. Şimdi biraz daha hareketli bir tur.':run.stage===1?'Son tur! Küçük dünyanı tamamlamaya bir adım kaldı.':`${run.stats.completed} ${INFO[gameId].unit} tamamladın.`;$('next-stage').textContent=run.stage===2?'Dünyayı tamamla ✦':'Sonraki bölüm →';}
 if(run.finished){$('finish-title').textContent=THEMES[gameId].name+' canlandı!';$('finish-message').textContent=`${run.stats.completed} ${INFO[gameId].unit} tamamladın. ${gameId==='the-deal'?run.stats.coins+' jeton kazandın.':gameId==='discovery-lab'?run.stats.experiments+' renk karışımı denedin.':'Üç bölümü de bitirdin.'}`;const next=ORDER[ORDER.indexOf(gameId)+1];$('next-game').href=next?'./pilot.html?game='+next:'./pilot.html';$('next-game').textContent=next?'Sonraki dünya →':'Oyunlara dön →';const obs=buildPilotRecord(run).observation;
 $('pilot-observation').textContent='Yalnız oyun gözlemi: '+obs.completedActions+
 ' tamamlanan işlem · '+obs.inspections+' kontrol · '+
 obs.experiments+' karışım denemesi. Kişilik veya iş uygunluğu puanı değildir.';
 $('export').hidden=false;$('replay').hidden=false;save();
 if(studyForGame()) {
  $('next-game').href='./study.html';
  $('next-game').textContent='Çalışmanın kısa sorularına dön →';
 }}
 if(focusArea){const replacement=[...focusArea.querySelectorAll('button')].find(b=>focusLabel?b.getAttribute('aria-label')===focusLabel:b.textContent===focusText);if(replacement&&!replacement.disabled)replacement.focus({preventScroll:true});}
 lastSignature=signature();
}
function signature(){return JSON.stringify({world:run.world,selected:run.selected,done:run.done,stageDone:run.stageDone,finished:run.finished,paused,gate:gameId==='pressure-room'?Math.floor(run.time/1.8):0,moving:gameId==='pressure-room'&&run.time<run.world.movingUntil});}
function loop(now){if(run&&!paused&&!run.finished&&!document.hidden){const before=run.stats.completed;run.tick(Math.min(.1,Math.max(0,(now-last)/1000)));scene.setState({...run.snapshot(),world:{...run.world,gameplay:true}});if(before<run.stats.completed){scene.burst('✓');feedback('complete');}if(signature()!==lastSignature)render();}last=now;requestAnimationFrame(loop);}
$('start').onclick=start;$('again').onclick=start;$('next-stage').onclick=()=>{act('next');scene.burst('✦');feedback('finish');};$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'Devam et':'Duraklat';last=performance.now();render();};document.addEventListener('visibilitychange',()=>{last=performance.now();if(document.hidden&&run&&!run.finished&&!run.stageDone){paused=true;$('pause').textContent='Devam et';render();}});
$('export').onclick=()=>{if(!run)return;const url=URL.createObjectURL(new Blob([JSON.stringify(record(),null,2)],{type:'application/json'}));const a=el('a','');a.href=url;a.download=gameId+'-gameplay.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
$('replay').onclick=()=>{try{$('replay-status').textContent=JSON.stringify(replayPlay(record()).snapshot())===JSON.stringify(run.snapshot())?'Replay eşleşti.':'Replay eşleşmedi.';}catch(e){$('replay-status').textContent='Replay hatası: '+e.message;}};
requestAnimationFrame(loop);
