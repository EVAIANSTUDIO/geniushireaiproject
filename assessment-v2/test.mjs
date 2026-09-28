import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {AssessmentRun,scenario,analyze,replay,createSession,extractFeatures,scoreFacets} from './engine.js';
import {PHASES,VERSIONS} from './config.js';
const memory=()=>({m:new Map(),getItem(k){return this.m.get(k)},setItem(k,v){this.m.set(k,v)}});
const a=scenario(1847),b=scenario(1847),c=scenario(1848);
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
assert(!html.includes('kırmızı işleri önce')&&!html.includes('kontrol işaretli işi incele'));
assert(html.includes('id="start" disabled')&&html.includes('id="tutorial"'));
assert.deepEqual(a,b,'same seed');
assert.notDeepEqual(a.tasks,c.tasks,'different seed');
const composition=s=>PHASES.map(p=>{
  const ts=s.tasks.filter(t=>t.phase===p.id);
  return {n:ts.length,at:ts.map(t=>t.at),defects:ts.filter(t=>t.defect).length,
    optional:ts.filter(t=>t.optional).length,setbacks:ts.filter(t=>t.setback).length,
    fragile:ts.filter(t=>t.fragile).length};
});
assert.deepEqual(composition(a),composition(c),'different but equivalent phase composition');
assert.deepEqual(a.phases.map(p=>p.id),['baseline','organize','keep-going','quality-check','full-control']);
assert.equal(composition(a)[0].defects,0);
assert.equal(composition(a)[2].optional,1);
assert.equal(composition(a)[2].setbacks,1);
assert.equal(composition(a)[3].defects,3);
assert.equal(composition(a)[4].fragile,4);
assert.equal(composition(a)[4].optional,1);
assert.equal(composition(a)[4].setbacks,1);
assert.equal(a.tasks.filter(t=>t.phase==='quality-check'&&!t.defect).length,3);
const store=memory(),session=createSession(store),run=new AssessmentRun(session,1847,{store});
assert.equal(session.anonymous,true);
const at=t=>run.tick(Math.max(0,t-run.time));
const task=id=>run.active.get(id);
for(const p of PHASES){
  const start=PHASES.slice(0,PHASES.indexOf(p)).reduce((n,x)=>n+x.duration,0);
  const tasks=a.tasks.filter(t=>t.phase===p.id);
  for(const groupAt of [...new Set(tasks.map(t=>t.at))]){
    at(start+groupAt+0.1);
    const group=tasks.filter(t=>t.at===groupAt);
    const urgent=group.find(t=>t.priority==='urgent');
    if(group.length>1&&urgent)assert(run.action('reorder',urgent.id));
    for(const t of (urgent?[urgent,...group.filter(x=>x!==urgent)]:group)){
      const visible=run.snapshot().active.find(x=>x.id===t.id);
      assert(visible);
      assert.equal('defect' in visible,false,'hidden defect not on gameplay snapshot');
      assert.equal('lane' in visible,false,'answer not on gameplay snapshot');
      assert(run.action('assign',t.id,{lane:t.lane}));
      if(p.id==='quality-check'||p.id==='full-control'){
        if(t.id.endsWith('0')||t.defect){
          assert(run.action('inspect',t.id));
          assert.equal(task(t.id).discovered,t.defect,'inspect reveals actual defect');
          if(t.defect)assert(run.action('repair',t.id));
        }
      }
      if(p.id==='full-control'&&!t.fragile)assert(run.action('boost',t.id));
      at(task(t.id).readyAt+0.01);
      if(task(t.id).state==='expired')continue;
      assert(run.action('complete',t.id));
      if(t.setback&&task(t.id).state==='setback'){
        assert(run.action('retry',t.id));
        at(task(t.id).readyAt+0.01);
        if(task(t.id).state!=='expired')assert(run.action('complete',t.id));
      }
    }
  }
  at(start+p.duration);
}
assert(run.finished);
const events=run.buffer.events,result=run.result;
assert.equal(result.quality.valid,true,JSON.stringify(result.quality));
assert(result.baseline.valid);
assert.deepEqual(events.filter(e=>e.type==='phase.start').map(e=>e.phase),PHASES.map(p=>p.id));
for(const type of ['queue.reorder','task.setback','task.retry','task.boost','task.inspect','task.repair']){
  assert(events.some(e=>e.type===type),type);
}
assert(events.some(e=>e.type==='task.complete'&&e.payload.optional),'optional engagement');
assert(result.derived.features.queuePlanning.value>0.5);
assert(result.derived.features.setbackRecovery.value>0);
assert(result.derived.features.optionalEngagement.value>0);
const riskRun=new AssessmentRun({id:'risk-case',runs:[]},1847,{store:null});
riskRun.tick(93.1);
const fragile=[...riskRun.active.values()].find(t=>t.fragile);
assert(fragile);
assert(riskRun.action('assign',fragile.id,{lane:fragile.lane}));
assert(riskRun.action('boost',fragile.id));
assert(riskRun.action('complete',fragile.id));
assert(riskRun.buffer.events.some(e=>e.type==='task.complete'&&e.payload.task===fragile.id&&e.payload.damaged));
for(const [facet,feature] of Object.entries({Organization:'queuePlanning',Diligence:'setbackRecovery',Perfectionism:'defectResolution',Prudence:'contextualBoost'})){
  assert.equal(typeof result.facets[facet].signal,'number',facet);
  assert(result.facets[facet].confidence>0,facet);
  assert(result.derived.features[feature].evidence>0,feature);
  assert(Object.values(result.derived.features[feature].byPhase).some(p=>p.eventSeq.length>0),'trace '+feature);
}
assert.equal(store.getItem(run.buffer.key)!==undefined,true,'raw buffer persisted');
const again=replay(events,1847,run.record.versions);
assert.equal(again.matches,true,again.reason);
assert.deepEqual(again.result.facets,result.facets);
assert.equal(replay(events,1848,run.record.versions).matches,false);
const altered=events.map(e=>({...e,payload:{...e.payload}}));
for(const e of altered) {
  if(e.type==='task.complete')e.payload.correctLane=!e.payload.correctLane;
  if(e.type==='task.assign')e.payload.wait+=2000;
}
const alteredResult=analyze(altered,{versions:VERSIONS});
for(const name of ['Organization','Diligence','Perfectionism','Prudence']){
  assert.deepEqual(alteredResult.facets[name],result.facets[name],name+' must not infer from routing correctness or raw speed');
}
const suppressed=(ev,meta)=>Object.values(analyze(ev,meta).facets).every(f=>f.signal===null&&f.confidence===0);
assert(suppressed(events.slice(0,5),{versions:VERSIONS}));
assert(suppressed(events,{dropped:1,versions:VERSIONS}));
assert(suppressed(events,{versions:{...VERSIONS,scoring_version:'wrong'}}));
assert(suppressed([...events.slice(0,-1),{...events.at(-1),type:'run.error'}],{versions:VERSIONS}));

// Controlled raw-event patterns: distinguish useful checking from indiscriminate
// checking and evaluate Boost against the same task context.
const heuristicQuality={valid:true,flags:[]};
function inspectPattern(policy){
  const trace=[];let seq=0;
  const push=(type,phase,payload,at)=>trace.push({type,phase,payload,at,seq:++seq});
  for(let i=0;i<4;i++){
    const id='q'+i,defect=i%2===0,inspect=policy==='all'||(policy==='selective'&&defect);
    push('task.spawn','quality-check',{task:id,defect},69+i);
    push('task.assign','quality-check',{task:id},69+i+0.1);
    if(inspect){push('task.inspect','quality-check',{task:id,foundDefect:defect},69+i+0.2);
      if(defect)push('task.repair','quality-check',{task:id},69+i+0.3);}
    push('task.complete','quality-check',{task:id,defect,inspected:inspect},69+i+0.4);
  }
  return scoreFacets(extractFeatures(trace,{valid:true,medianWait:0}),heuristicQuality).Perfectionism.signal;
}
const allChecks=inspectPattern('all'),selectiveChecks=inspectPattern('selective'),noChecks=inspectPattern('none');
assert(allChecks<1,'inspect everything must not produce maximum Perfectionism');
assert(selectiveChecks>allChecks,'defect detection without overchecking should be stronger');
assert(noChecks<allChecks,'no checking should be weaker');
function boostPattern(choice){
  const trace=[];let seq=0;
  const push=(type,payload,at)=>trace.push({type,phase:'full-control',payload,at,seq:++seq});
  push('phase.start',{index:4},92);
  push('task.spawn',{task:'safe',fragile:false,complex:false,deadline:9},93);
  push('task.spawn',{task:'fragile',fragile:true,complex:false,deadline:9},93);
  push('task.assign',{task:'fragile'},94);
  if(choice==='fragile')push('task.boost',{task:'fragile',fragile:true,remaining:6.8},94.2);
  push('task.assign',{task:'safe'},99);
  if(choice==='safe')push('task.boost',{task:'safe',fragile:false,remaining:1.8},99.2);
  return scoreFacets(extractFeatures(trace,{valid:true,medianWait:0}),heuristicQuality).Prudence.signal;
}
const noBoost=boostPattern('none'),safeBoost=boostPattern('safe'),fragileBoost=boostPattern('fragile');
assert(noBoost<1,'never boosting must not produce maximum Prudence');
assert(safeBoost>noBoost,'safe Boost under real time pressure can be rational');
assert(safeBoost>fragileBoost,'fragile Boost and safe pressured Boost must differ');

console.log('assessment-v2 v0.2: scenario composition, hidden state, five mechanics, feature trace, quality gates and exact replay passed');
