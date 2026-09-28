import {AssessmentRun,createSession,readSession,analyze,replay} from './engine.js';
import {PHASES} from './config.js';
const $=id=>document.getElementById(id);
let run=null,session=null,last=performance.now(),selected=null,debugOpen=false;
const dev=globalThis.__GH_ASSESSMENT_DEV__===true;
if(dev) $('debug-toggle').hidden=false;
function start(){
  const seed=Number($('seed').value);
  try{
    session=readSession()||createSession();
    run=new AssessmentRun(session,seed);
    localStorage.setItem('gh.v2.session',JSON.stringify(session));
    selected=null;$('replay').disabled=true;last=performance.now();render();
  }catch(e){$('status').textContent='Başlatılamadı: '+e.message;}
}
function act(type,id,extra){
  if(run?.action(type,id,extra)) {selected=null;render();}
}
function taskNode(task){
  const card=document.createElement('article');
  card.className='task'+(task.priority==='high'?' high':'')+(task.defect?' defect':'')+(selected===task.id?' selected':'');
  card.dataset.id=task.id;
  card.innerHTML='<strong></strong><small></small>';
  card.querySelector('strong').textContent=task.priority==='high'?'● Öncelikli iş':'○ İş';
  card.querySelector('small').textContent='Hedef: '+task.lane+' · #'+task.id;
  if(task.state==='inbox') {
    card.draggable=true;
    card.addEventListener('dragstart',e=>e.dataTransfer.setData('text/plain',task.id));
    card.addEventListener('pointerdown',e=>{selected=task.id;card.classList.add('selected');});
    for(const lane of ['A','B']){
      const b=document.createElement('button');b.textContent='→ '+lane;b.onclick=()=>act('assign',task.id,{lane});card.append(b);
    }
  }else{
    const inspect=document.createElement('button');inspect.textContent=task.inspected?'İncelendi':'İncele';inspect.disabled=!!task.inspected;inspect.onclick=()=>act('inspect',task.id);card.append(inspect);
    const complete=document.createElement('button');complete.textContent='Tamamla';complete.onclick=()=>act('complete',task.id);card.append(complete);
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
  $('signals').textContent=pretty(Object.fromEntries(Object.entries(result.facets).map(([k,v])=>[k,v.signal])));
  $('confidence').textContent=pretty({quality:result.quality,facets:Object.fromEntries(Object.entries(result.facets).map(([k,v])=>[k,{confidence:v.confidence,evidence:v.evidence,status:v.status,reasons:v.reasons}]))});
}
function render(){
  if(!run)return;
  const s=run.snapshot();
  $('status').textContent=run.finished
    ? `Run tamamlandı · ${run.result.quality.valid?'veri kalitesi geçti':'veri kalitesi: '+run.result.quality.flags.join(', ')}`
    : `Tur ${run.phaseIndex+1}/5 · kalan ${Math.ceil(run.duration-s.time)} sn · gelen ${s.active.filter(t=>t.state==='inbox').length}`;
  $('bar').style.width=(s.time/run.duration*100)+'%';
  for(const lane of ['inbox','A','B']) $(lane).querySelector('.items').replaceChildren(
    ...s.active.filter(t=>t.state==='inbox'?lane==='inbox':t.state==='assigned'&&t.laneChosen===lane).map(taskNode));
  if(run.finished) {
    $('replay').disabled=false;
    localStorage.setItem('gh.v2.session',JSON.stringify(session));
    localStorage.setItem('gh.v2.run.'+run.record.id,JSON.stringify({record:run.record,events:run.buffer.events}));
  }
  renderDebug();
}
function loop(now){
  if(run&&!run.finished){run.tick(Math.min(0.25,(now-last)/1000));render();}
  last=now;requestAnimationFrame(loop);
}
$('start').onclick=start;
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
