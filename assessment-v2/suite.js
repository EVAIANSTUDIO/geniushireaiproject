import {AssessmentRun,createSession,readSession,replay,analyze} from './engine.js';
import {GAMES,CANDIDATE_ORDER} from './registry.js';
import {LAB_MATERIALS,LAB_TOOLS,LAB_MOTIFS} from './games.js';
const $=id=>document.getElementById(id);
const dev=globalThis.__GH_ASSESSMENT_DEV__===true;
const descriptions={
 'control-center':['◈','Küçük bir operasyon merkezi. İşleri sırala, incele ve tamamla.','#e2ecd9'],
 'discovery-lab':['✦','Malzemeleri birleştir, düzenekleri dene, yeni yollar keşfet.','#e9e0f2'],
 'the-deal':['⬡','Paketleri sat, ortak kasayı paylaş ve vitrini hazırla.','#f3e9cf'],
 'team-trouble':['⌘','Üç ekip arkadaşıyla aynı atölyeyi yönet.','#e5e8f5'],
 'pressure-room':['◎','Belirsiz geçitlerde ilerle, göstergelere bak, yardım hattını kullan.','#f2dfd9'],
 'social-pulse':['☷','Masalar arasında dolaş, ekip panosuna katıl, yeni bağlantılar kur.','#dcefeb']
};
let store=null,storageUnavailable=false;
try{store=globalThis.localStorage;const key='gh.v2.storage-check';store.setItem(key,'1');store.removeItem(key);}catch{storageUnavailable=true;store=null;}
let session=readSession(store),run=null,last=performance.now(),signature='',debugOpen=false,completedSaved=false,paused=false;
const requested=new URLSearchParams(location.search).get('game');
const gameId=GAMES[requested]?requested:null;
function completed(id){return session?.runs?.some(r=>r.gameId===id&&r.status==='finished')||id==='control-center'&&session?.runs?.some(r=>!r.gameId&&r.status==='finished');}
for(const [i,id]of CANDIDATE_ORDER.entries()){
 const el=document.createElement('article');el.className='game-card';el.style.setProperty('--tint',descriptions[id][2]);
 const icon=document.createElement('span');icon.className='icon';icon.textContent=descriptions[id][0];
 const title=document.createElement('h2');title.textContent=GAMES[id]?.title||'Control Center';
 const p=document.createElement('p');p.textContent=descriptions[id][1];
 const a=document.createElement('a');a.href=id==='control-center'?'./index.html':'./suite.html?game='+id;a.textContent=`${String(i+1).padStart(2,'0')} · ${completed(id)?'Yeniden oyna':'Keşfet'} →`;
 el.append(icon,title,p,a);$('game-grid').append(el);
}
if(gameId){$('home').hidden=true;$('play').hidden=false;$('game-title').textContent=GAMES[gameId].title;$('game-description').textContent=descriptions[gameId][1];$('game-count').textContent=`${CANDIDATE_ORDER.indexOf(gameId)+1} / 6 · Yaklaşık 2 dakika`;}
if(dev){$('dev-toggle').hidden=false;$('dev-toggle').onclick=()=>{debugOpen=!debugOpen;$('debug').hidden=!debugOpen;renderDebug();};$('dev-close').onclick=()=>{debugOpen=false;$('debug').hidden=true;};}
$('practice').onclick=()=>{$('practice-feedback').textContent='Işık yandı. Kontrol bu kadar basit.';$('start').disabled=false;};
function start(){
 if(!gameId||run&&!run.finished)return;
 try{
  session=readSession(store)||createSession(store);
  run=new AssessmentRun(session,dev?Number($('seed').value):1847,{store,gameId});
  if(storageUnavailable)run.buffer.errors.push('storage_unavailable');
  persistSession();signature='';completedSaved=false;paused=false;$('pause').textContent='Duraklat';last=performance.now();
  $('seed').disabled=true;$('tutorial').hidden=true;$('arena').hidden=false;$('finish').hidden=true;$('replay').disabled=true;render();
 }catch(e){$('practice-feedback').textContent='Başlatılamadı: '+e.message;}
}
function persistSession(){try{store?.setItem('gh.v2.session',JSON.stringify(session));}catch{run?.buffer.errors.push('session_storage_failed');}}
function act(type,id,extra){if(!paused&&run?.action(type,id,extra)){signature='';render();}}
function node(tag,text,className){const n=document.createElement(tag);n.textContent=text;if(className)n.className=className;return n;}
function button(text,callback){const b=node('button',text);b.onclick=callback;return b;}
function renderCard(task){
 const el=node('section','','card');el.append(node('span',task.kind==='baseline'?'Isınma · yalnızca kontrol ölçümü':'Atölye turu','pill'),node('h2',task.title),node('p',task.description));
 if(task.kind==='allocation'){
  el.append(node('p',`Sen: ${task.allocation} jeton · Ekip arkadaşın: ${task.context.total-task.allocation} jeton`));
  el.append(button('−',()=>act('allocate',task.id,{amount:task.allocation-1})),button('+',()=>act('allocate',task.id,{amount:task.allocation+1})));
 }
 if(task.kind==='lab'){
  el.append(node('p','Bugünün hedefi: '+task.context.goal));
  const preview=node('div',`${LAB_MATERIALS[task.material]} → ${LAB_TOOLS[task.tool]} → ${LAB_MOTIFS[task.motif]}`,'lab-preview');preview.setAttribute('aria-label','Seçili düzenek');el.append(preview);
  const selectors=node('div','','selectors');
  for(const [field,label,items]of [['material','Malzeme',LAB_MATERIALS],['tool','Yöntem',LAB_TOOLS],['motif','Görünüm',LAB_MOTIFS]]){
   selectors.append(node('p',label));items.forEach((name,value)=>{const b=button(name,()=>act('configure',task.id,{field,value}));b.setAttribute('aria-pressed',String(task[field]===value));selectors.append(b);});
  }el.append(selectors);
  if(task.outcome)el.append(node('p',`Son deneme: ${task.outcome.output} · güç ${task.outcome.intensity} · ${task.outcome.motif}. ${task.experiments.length} farklı düzenek denendi.`,'result'));
 }
 if(task.inspect){const b=button(task.inspected?'Ayrıntı açıldı':task.inspect,()=>act('inspect',task.id));b.disabled=task.inspected;el.append(b);if(task.detail)el.append(node('p',task.detail,'detail'));}
 const choices=node('div','','choices');
 for(const o of task.options){const b=button(o.label,()=>act('choose',task.id,{option:o.id}));if(task.kind==='lab'&&o.id==='save')b.disabled=!task.experiments.some(e=>e.key===`${task.material}:${task.tool}:${task.motif}`);choices.append(b);}el.append(choices);return el;
}
function renderDebug(){
 if(!dev||!run||!debugOpen)return;
 const result=run.result||analyze(run.buffer.events,{versions:run.record.versions,dropped:run.buffer.dropped,storageErrors:run.buffer.errors});
 $('debug-data').textContent=JSON.stringify({record:run.record,result,events:run.buffer.events},null,2);
}
function render(){
 if(!run)return;const s=run.snapshot();
 $('timer').textContent=Math.ceil(run.duration-run.time)+' sn';$('progress').value=run.time;$('pause').disabled=run.finished;
 const keys={'the-deal':['coins','trust'],'team-trouble':['work','trust'],'social-pulse':['contacts','energy','work'],'pressure-room':['work','energy','trust'],'discovery-lab':['archives']}[gameId];
 $('world').replaceChildren(...Object.entries(s.world).filter(([key])=>keys.includes(key)).map(([key,value])=>node('span',`${({coins:'Jeton',trust:'İlişki',work:'Üretim',energy:'Enerji',contacts:'Bağlantı',archives:'Arşiv'})[key]} ${value}`)),...Object.entries(s.world.people).map(([name,p])=>node('span',`${name} · ${p.interactions} buluşma · ilişki ${p.relationship}`)));
 const task=s.active.find(t=>t.state==='inbox');
  if(task)$('opportunity').replaceChildren(renderCard(task));
  else{
    const card=node('section',run.finished?'Atölye tamamlandı.':'İşlem kaydedildi. Yeni tur az sonra açılacak.','card');
    const done=s.active.filter(t=>t.state==='done').at(-1);
    if(done&&!run.finished)card.append(document.createElement('br'),button('Yeni tura geç →',()=>act('advance',done.id)));
    $('opportunity').replaceChildren(card);
  }
 if(run.finished){
  if(!completedSaved){
   persistSession();
   try{store?.setItem('gh.v2.run.'+run.record.id,JSON.stringify({record:run.record,events:run.buffer.events}));}catch{run.buffer.errors.push('snapshot_storage_failed');}
   run.result=analyze(run.buffer.events,{versions:run.record.versions,dropped:run.buffer.dropped,storageErrors:run.buffer.errors});completedSaved=true;
  }
  $('status').textContent='Tamamlandı';$('finish').hidden=false;$('seed').disabled=false;$('replay').disabled=false;
  $('finish-message').textContent=run.result.quality.valid?'Oyun bitti. Deneysel davranış kayıtların hazır; bu sürüm kişilik sonucu göstermiyor.':'Oyun bitti. Bu denemede değerlendirme için yeterli veya güvenilir kayıt oluşmadı; kişilik sonucu üretilmedi.';
  const next=CANDIDATE_ORDER[CANDIDATE_ORDER.indexOf(gameId)+1];$('next').href=next?'./suite.html?game='+next:'./suite.html';$('next').textContent=next?'Sonraki oyuna geç →':'Oyunlara dön →';
 }else if(paused){$('status').textContent='Duraklatıldı · süre işlemiyor';for(const b of $('opportunity').querySelectorAll('button'))b.disabled=true;}
 renderDebug();
}
function loop(now){
 if(run&&!run.finished&&!document.hidden&&!paused){
  run.tick(Math.min(.25,Math.max(0,(now-last)/1000)));const s=run.snapshot();
  const next=JSON.stringify({phase:s.phase,active:s.active,world:s.world,finished:run.finished});
  if(signature!==next){signature=next;render();}
  $('timer').textContent=Math.ceil(run.duration-run.time)+' sn';$('progress').value=run.time;
  if(!run.finished)$('status').textContent=run.phase.id==='baseline'?'Isınma':`Tur ${run.phaseIndex}/4`;
 }last=now;requestAnimationFrame(loop);
}
function setPaused(value,reason){
 if(!run||run.finished||paused===value)return;
 paused=value;run.telemetry.emit(value?'clock.pause':'clock.resume',run.time,run.phase.id,{reason});
 $('pause').textContent=value?'Devam et':'Duraklat';last=performance.now();signature='';render();
}
document.addEventListener('visibilitychange',()=>{last=performance.now();if(document.hidden)setPaused(true,'background');});
$('pause').onclick=()=>setPaused(!paused,'manual');
$('start').onclick=start;$('again').onclick=()=>{run=null;$('tutorial').hidden=false;$('arena').hidden=true;$('finish').hidden=true;};
$('export').onclick=()=>{
 if(!run?.finished)return;const blob=new Blob([JSON.stringify({record:run.record,events:run.buffer.events,result:run.result},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=gameId+'-'+run.record.id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
$('replay').onclick=()=>{if(!run?.finished)return;const r=replay(run.buffer.events,run.record.seed,run.record.versions);$('replay-status').textContent=r.matches?'Replay eşleşti: olaylar ve sonuçlar aynı.':'Replay eşleşmedi: '+r.reason;};
requestAnimationFrame(loop);
