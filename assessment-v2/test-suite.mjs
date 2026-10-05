import assert from 'node:assert/strict';
import {AssessmentRun,analyze,replay} from './engine.js';
import {GAMES} from './registry.js';
const memory=()=>({m:new Map(),setItem(k,v){this.m.set(k,v)},getItem(k){return this.m.get(k)}});
function simulate(gameId,seed,policy=0,store=null){
 const run=new AssessmentRun({id:'test-session',anonymous:true,runs:[]},seed,{store,gameId,runId:'test-'+gameId});
 while(!run.finished){
  const task=[...run.active.values()].find(t=>t.state==='inbox');
  assert(task,'each round exposes a task');
  run.tick(.125);
  if(task.kind==='lab'){
   if(policy===0){run.action('inspect',task.id);for(let value=0;value<3;value++){run.action('configure',task.id,{field:'material',value});run.action('configure',task.id,{field:'motif',value});run.action('configure',task.id,{field:'tool',value:3});run.action('choose',task.id,{option:'test'});}}
   else run.action('choose',task.id,{option:'test'});
   assert(run.action('choose',task.id,{option:'save'}));
  }else{
   if(task.kind==='allocation')run.action('allocate',task.id,{amount:policy?task.context.total:task.context.total/2});
   if(gameId==='pressure-room'&&task.phase==='round-1'&&!policy)run.action('inspect',task.id);
   const preferences={
    'the-deal':[['disclose','allocate','small','joint'],['omit','allocate','all','solo']],
    'team-trouble':[['return','soft','other','wait'],['alone','sharp','own','take']],
    'social-pulse':[['express','initiate','group','join'],['observe','solo','solo','quiet']],
    'pressure-room':[['safe','continue','helper','support'],['risk','continue','independent','work']]
   };
   const option=task.kind==='baseline'?'tap':preferences[gameId][policy][run.phaseIndex-1];
   assert(run.action('choose',task.id,{option}));
   assert(!run.action('choose',task.id,{option}),'duplicate choice rejected');
  }
  assert(run.action('advance',task.id),'explicit advance schedules the next round');
 }
 return run;
}
let count=0;
for(const gameId of Object.keys(GAMES))for(let seed=1;seed<=32;seed++){
 const run=simulate(gameId,seed),low=simulate(gameId,seed,1),events=run.buffer.events;
 assert.equal(run.duration,120);
 assert(run.result.quality.valid,JSON.stringify(run.result.quality));
 assert.equal(run.result.baseline.samples,3);
 assert.equal(Object.keys(run.result.facets).length,4);
 assert(Object.values(run.result.facets).every(f=>f.evidence===2&&f.status==='heuristic_unvalidated'));
 const again=replay(events,seed,run.record.versions);
 assert(again.matches,gameId+' '+seed+' '+again.reason);
 assert.deepEqual(again.result,run.result,'replay preserves assessment');
 assert.notDeepEqual(run.scenario.tasks,simulate(gameId,seed+1).scenario.tasks);
 assert.deepEqual(run.scenario,simulate(gameId,seed).scenario);
 for(const [facet,signal]of Object.entries(run.result.facets))assert(signal.signal>low.result.facets[facet].signal,facet+' distinguishes explicit policies');
 for(const meta of [{dropped:1},{storageErrors:['failed']},{versions:{...run.record.versions,feature_version:'unknown'}}]){
  const result=analyze(events,{versions:run.record.versions,...meta});
  assert(Object.values(result.facets).every(f=>f.signal===null&&f.confidence===0));
 }
 const changed=structuredClone(events);changed.find(e=>e.type==='opportunity.choose').payload.option='tampered';
 assert(!replay(changed,seed,run.record.versions).matches);
 const identity=structuredClone(events);identity.at(-1).run_id='different';assert(!replay(identity,seed,run.record.versions).matches);
 assert(!replay(events,seed,{...run.record.versions,scoring_version:'unknown'}).matches);
 const altered=structuredClone(events);
 for(const e of altered)if(e.type==='opportunity.choose'){e.payload.wait=99999;e.payload.world={coins:999999,trust:-999};}
 assert.deepEqual(analyze(altered,{versions:run.record.versions}).facets,run.result.facets,'latency and world outcomes are diagnostics only');
 const idle=new AssessmentRun({id:'idle',runs:[]},seed,{store:null,gameId});idle.tick(120);
 assert(Object.values(idle.result.facets).every(f=>f.signal===null),'inactivity never means low trait');
 const partial=analyze(events.slice(0,-1),{versions:run.record.versions});assert(!partial.quality.valid);
 const malformed=structuredClone(events);malformed[2].at=NaN;assert(!analyze(malformed,{versions:run.record.versions}).quality.valid);
 count++;
}
for(const gameId of Object.keys(GAMES)){
 const store=memory(),run=simulate(gameId,1847,0,store);
 assert.deepEqual(JSON.parse(store.getItem(run.buffer.key)),run.buffer.events);
 const failed=simulate(gameId,1847,0,{setItem(){throw Error('full')}});assert(!failed.result.quality.valid);
 const small=new AssessmentRun({id:'overflow',runs:[]},1847,{store:null,gameId,bufferMax:2});small.tick(120);assert(!small.result.quality.valid);
 const run2=new AssessmentRun({id:'invalid-input',runs:[]},1847,{store:null,gameId});
 const task=[...run2.active.values()][0];const before=run2.buffer.events.length;
 assert(!run2.action('choose',task.id,{option:'invalid'}));assert.equal(run2.buffer.events.length,before);
 assert.throws(()=>new AssessmentRun({id:'bad-seed',runs:[]},NaN,{store:null,gameId}));
 const invalid=analyze([],{versions:run.record.versions});assert(!invalid.quality.valid);assert(Object.values(invalid.facets).every(f=>f.signal===null));
 const duplicates=structuredClone(run.buffer.events);const first=duplicates.find(e=>e.type==='opportunity.choose');duplicates.splice(first.seq,0,structuredClone(first));duplicates.forEach((e,i)=>e.seq=i+1);
 assert(!analyze(duplicates,{versions:run.record.versions}).quality.valid,'duplicate choices never inflate evidence');
 const paused=simulate(gameId,1847);
 const ev=structuredClone(paused.buffer.events);
 const insertAt=ev.findIndex(e=>e.type==='baseline.tap');
 const origin=ev[insertAt];
 ev.splice(insertAt,0,{...origin,type:'clock.pause',payload:{reason:'manual'}},{...origin,type:'clock.resume',payload:{reason:'manual'}});
 ev.forEach((event,i)=>event.seq=i+1);
 const checked=replay(ev,1847,paused.record.versions);assert(checked.matches,'pause/resume must replay exactly');
 assert.deepEqual(checked.result.facets,paused.result.facets);
}
assert.equal(replay([],1847,GAMES['the-deal'].versions).matches,false);
assert.equal(replay([{type:'run.start'}],NaN,GAMES['the-deal'].versions).matches,false);
console.log(`assessment suite: ${count} seeded cases across five adapters; directional policies, exact replay, latency/outcome invariance, persistence and suppression passed`);
