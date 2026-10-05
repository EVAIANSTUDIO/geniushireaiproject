import {AssessmentRun,createSession,readSession,analyze,replay} from './engine.js';
import {Diorama,feedback,setSound} from './scene.js';
const $=id=>document.getElementById(id);
const scene=new Diorama($('scene'),'control-center');let soundOn=true;
$('sound').onclick=()=>{soundOn=!soundOn;setSound(soundOn);$('sound').textContent=soundOn?'♫ Ses açık':'♫ Ses kapalı';$('sound').setAttribute('aria-label',soundOn?'Sesi kapat':'Sesi aç');$('sound').setAttribute('aria-pressed',String(soundOn));};
let run=null,session=null,last=performance.now(),selected=null,debugOpen=false,lastSignature='';
let store=null,storageUnavailable=false,completionSaved=false;
try{store=globalThis.localStorage;}catch{storageUnavailable=true;}
const dev=globalThis.__GH_ASSESSMENT_DEV__===true;
if(dev){$('debug-toggle').hidden=false;$('seed-label').hidden=false;}
let tutorialStep=0;
for(const button of document.querySelectorAll('[data-tutorial-lane]'))button.onclick=()=>{
  const correct=tutorialStep===0?'A':'B';
  if(button.dataset.tutorialLane!==correct){$('tutorial-feedback').textContent='Bu türün masasına tekrar bak.';return;}
  tutorialStep++;
  feedback();scene.burst('✓');
  if(tutorialStep===1){$('tutorial-prompt').textContent='□ dosyayı hangi masaya koyarsın?';$('tutorial-feedback').textContent='Tamam. Bir tane daha.';}
  else{$('tutorial-prompt').textContent='Masa kuralı tamamlandı.';$('tutorial-feedback').textContent='Oyun başlayabilir.';$('start').disabled=false;}
};
function start(){
  if(run&&!run.finished)return;
  const seed=Number($('seed').value);
  try{
    session=readSession(store)||createSession(null);
    run=new AssessmentRun(session,seed,{store});
    run.record.presentation_version='retro-isometric-0.1';feedback('test');
    if(storageUnavailable)run.buffer.errors.push('storage_unavailable');
    persist('gh.v2.session',session);
    completionSaved=false;$('start').disabled=true;$('next-game').hidden=true;
    $('tutorial').hidden=true;
    selected=null;lastSignature='';$('replay').disabled=true;last=performance.now();render();
  }catch(e){$('status').textContent='Başlatılamadı: '+e.message;}
}
function persist(key,value){try{store?.setItem(key,JSON.stringify(value));}catch{run?.buffer.errors.push('storage_write_failed');}}
function act(type,id,extra){
  if(run?.action(type,id,extra)) {scene.burst(type==='complete'?'✓':type==='inspect'?'?':'·');feedback(type==='complete'?'complete':'tap');selected=null;render();}
}
function taskNode(task){
  const card=document.createElement('article');
  card.className='task'+(task.priority==='urgent'?' high':'')+(selected===task.id?' selected':'');
  card.dataset.id=task.id;
  card.innerHTML='<strong></strong><small></small>';
  card.querySelector('strong').textContent=(task.kind==='circle'?'○':'□')+' Dosya'+(task.priority==='urgent'?' · süreli':'')+(task.optional?' · bonus':'')+(task.fragile?' · hassas':'')+(task.qualitySensitivity==='critical'?' · kalite kritik':'');
  card.querySelector('small').textContent='#'+task.id+(task.complex?' · kapsamlı':'')+(task.inspected?(task.discovered?' · kusur bulundu':' · temiz'):'');
  if(task.pressure==='tight')card.querySelector('small').textContent+=' · zaman daralıyor';
  if(task.state==='inbox') {
    card.draggable=true;
    card.addEventListener('dragstart',e=>e.dataTransfer.setData('text/plain',task.id));
    card.addEventListener('pointerdown',e=>{selected=task.id;card.classList.add('selected');renderScene();});
    for(const lane of ['A','B']){
      const b=document.createElement('button');b.textContent='→ '+lane;b.onclick=()=>act('assign',task.id,{lane});card.append(b);
    }
    if(run.phase.id!=='baseline'){
      const up=document.createElement('button');up.textContent='↑ Yukarı';up.onclick=()=>act('reorder',task.id);card.append(up);
    }
  }else if(task.state==='setback'){
    card.querySelector('small').textContent+=' · işlem geri döndü';
    const retry=document.createElement('button');retry.textContent='Yeniden dene';retry.onclick=()=>act('retry',task.id);card.append(retry);
  }else{
    const inspect=document.createElement('button');inspect.textContent=task.inspected?'İncelendi':'İncele';inspect.disabled=!!task.inspected;inspect.onclick=()=>act('inspect',task.id);card.append(inspect);
    if(task.discovered&&!task.repaired){
      const repair=document.createElement('button');repair.textContent='Düzelt';repair.onclick=()=>act('repair',task.id);card.append(repair);
    }
    const complete=document.createElement('button');complete.textContent=run.time<task.readyAt?'Hazırlanıyor…':'Tamamla';complete.disabled=run.time<task.readyAt;complete.onclick=()=>act('complete',task.id);card.append(complete);
    if(run.phase.id==='full-control'&&!task.boosted){
      const boost=document.createElement('button');boost.textContent='⚡ Hızlandır';boost.onclick=()=>act('boost',task.id);card.append(boost);
    }
    if(task.boosted&&task.fragile)card.querySelector('small').textContent+=' · hızlandırma hasarı';
  }
  return card;
}
for(const lane of ['A','B']){
  const el=$(lane);el.addEventListener('dragover',e=>e.preventDefault());
  el.addEventListener('drop',e=>{e.preventDefault();act('assign',e.dataTransfer.getData('text/plain'),{lane});});
  el.addEventListener('pointerup',()=>{if(selected)act('assign',selected,{lane});});
}
function renderDebug(){
  if(!dev||!run||!debugOpen)return;
  const result=run.result||analyze(run.buffer.events,{dropped:run.buffer.dropped,storageErrors:run.buffer.errors,versions:run.record.versions});
  const pretty=x=>JSON.stringify(x,null,2);
  $('debug-summary').textContent=`Session ${session.id} | Run ${run.record.id} | seed ${run.record.seed} | ${run.record.status} | versions ${pretty(run.record.versions)}`;
  $('raw').textContent=pretty(run.buffer.events);
  $('features').textContent=pretty(result.derived);
  const trace=$('trace');trace.replaceChildren();
  for(const phase of ['organize','keep-going','quality-check','full-control']){
    const title=document.createElement('h3');title.textContent=phase;trace.append(title);
    for(const [name,feature] of Object.entries(result.derived.features)){
      const item=feature.byPhase[phase];if(!item)continue;
      const line=document.createElement('p');line.textContent=`${name}: ${item.value??'—'} · evidence ${item.evidence} · event seq [${item.eventSeq.join(', ')}]`;trace.append(line);
    }
  }
  $('signals').textContent=pretty(Object.fromEntries(Object.entries(result.facets).map(([k,v])=>[k,v.signal])));
  $('confidence').textContent=pretty({quality:result.quality,facets:Object.fromEntries(Object.entries(result.facets).map(([k,v])=>[k,{confidence:v.confidence,evidence:v.evidence,status:v.status,reasons:v.reasons}]))});
}
function render(){
  if(!run)return;
  const s=run.snapshot();
  renderScene(s);
  $('status').textContent=run.finished
    ? `Run tamamlandı · ${run.result.quality.valid?'veri kalitesi geçti':'veri kalitesi: '+run.result.quality.flags.join(', ')}`
    : `Tur ${run.phaseIndex+1}/5 · kalan ${Math.ceil(run.duration-s.time)} sn · gelen ${s.active.filter(t=>t.state==='inbox').length}`;
  $('bar').style.width=(s.time/run.duration*100)+'%';
  for(const lane of ['inbox','A','B']) $(lane).querySelector('.items').replaceChildren(
    ...s.active.filter(t=>t.state==='inbox'?lane==='inbox':(t.state==='assigned'||t.state==='setback')&&t.laneChosen===lane)
      .sort((a,b)=>(a.rank??a.at)-(b.rank??b.at)).map(taskNode));
  if(run.finished) {
    $('replay').disabled=false;
    $('start').disabled=false;$('next-game').hidden=false;
    if(!completionSaved){
      persist('gh.v2.session',session);
      persist('gh.v2.run.'+run.record.id,{record:run.record,events:run.buffer.events});
      run.result=analyze(run.buffer.events,{dropped:run.buffer.dropped,storageErrors:run.buffer.errors,versions:run.record.versions});
      $('status').textContent=run.result.quality.valid?'Run tamamlandı · veri kalitesi geçti':'Run tamamlandı · veri kalitesi: '+run.result.quality.flags.join(', ');
      completionSaved=true;
      scene.burst('TAMAMLANDI');feedback('finish');
    }
  }
  renderDebug();
}
function renderScene(s=run?.snapshot()){
 if(!s)return;scene.setState(s);
 const inbox=s.active.filter(t=>t.state==='inbox').sort((a,b)=>(a.rank??a.at)-(b.rank??b.at));
 const task=inbox.find(t=>t.id===selected)||inbox[0];const actions=[];
 if(task){
  actions.push({x:355,y:205,text:'Masa A · ○',label:'Seçili paketi Masa A masasına gönder',callback:()=>act('assign',task.id,{lane:'A'})},{x:466,y:323,text:'Masa B · □',label:'Seçili paketi Masa B masasına gönder',callback:()=>act('assign',task.id,{lane:'B'})});
  inbox.slice(0,5).forEach((t,i)=>actions.push({x:180+i*85,y:406,small:true,text:(t.id===task.id?'▸ ':'')+(t.kind==='circle'?'○':'□')+' '+(i+1),label:`${t.kind==='circle'?'Yuvarlak':'Kare'} paket ${i+1} seç`,callback:()=>{selected=t.id;render();}}));
 }
 scene.setActions(actions);$('scene-caption').textContent=task?`${task.kind==='circle'?'○':'□'} paket seçili${task.priority==='urgent'?' · süreli':''}${task.qualitySensitivity==='critical'?' · kalite kritik':''}. Masalardan birini seç.`:'İstasyonlar çalışıyor. İşlemleri kontrol panelinden yönet.';
}
function loop(now){
  if(run&&!run.finished&&!document.hidden){
    run.tick(Math.min(0.25,(now-last)/1000));
    const s=run.snapshot();
    const signature=s.phase+'|'+s.active.map(t=>[t.id,t.state,t.rank,t.inspected,t.repaired,t.boosted,t.pressure,t.readyAt<=run.time].join(':')).join('|')+'|'+run.finished;
    if(signature!==lastSignature){lastSignature=signature;render();}
    else {
      $('status').textContent=`Tur ${run.phaseIndex+1}/5 · kalan ${Math.ceil(run.duration-s.time)} sn · gelen ${s.active.filter(t=>t.state==='inbox').length}`;
      $('bar').style.width=(s.time/run.duration*100)+'%';
      if(debugOpen)renderDebug();
    }
  }
  last=now;requestAnimationFrame(loop);
}
$('start').onclick=start;
document.addEventListener('visibilitychange',()=>{last=performance.now();});
$('replay').onclick=()=>{
  if(!run)return;
  const r=replay(run.buffer.events,run.record.seed,run.record.versions);
  $('status').textContent=r.matches?'Replay eşleşti: aynı seed + aksiyonlar → aynı event zinciri ve facetler':'Replay uyuşmadı: '+r.reason;
  if(dev){debugOpen=true;$('debug').hidden=false;renderDebug();}
};
if(dev){
  $('debug-toggle').onclick=()=>{debugOpen=!debugOpen;$('debug').hidden=!debugOpen;renderDebug();};
  $('debug-close').onclick=()=>{debugOpen=false;$('debug').hidden=true;};
}
requestAnimationFrame(loop);
