import assert from 'node:assert/strict';
import {AssessmentRun,scenario,analyze,replay,createSession} from './engine.js';
import {PHASES,VERSIONS} from './config.js';
const memory=()=>({m:new Map(),getItem(k){return this.m.get(k)},setItem(k,v){this.m.set(k,v)}});
const a=scenario(1847),b=scenario(1847),c=scenario(1848);
assert.deepEqual(a,b);assert.notDeepEqual(a.tasks,c.tasks);
assert.deepEqual(a.phases.map(p=>p.id),['baseline','organize','keep-going','quality-check','full-control']);
const store=memory(),session=createSession(store),run=new AssessmentRun(session,1847,{store});
assert.equal(session.anonymous,true);
for(const p of PHASES){
  const tasks=a.tasks.filter(t=>t.phase===p.id);
  const phaseStart=PHASES.slice(0,PHASES.indexOf(p)).reduce((n,x)=>n+x.duration,0);
  for(const t of tasks) {
    run.tick(Math.max(0,phaseStart+t.at+0.4-run.time));
    assert(run.action('assign',t.id,{lane:t.lane}));
    if(t.defect)assert(run.action('inspect',t.id));
    assert(run.action('complete',t.id));
  }
  run.tick(Math.max(0,phaseStart+p.duration-run.time));
}
assert(run.finished);
const result=run.result;
assert.equal(result.quality.valid,true,JSON.stringify(result.quality));
assert.equal(result.baseline.valid,true);
assert.equal(result.quality.phaseCoverage,5);
assert.equal(run.buffer.events.at(-1).type,'run.end');
assert.equal(store.getItem(run.buffer.key)!==undefined,true);
for(const facet of ['Organization','Diligence','Perfectionism','Prudence']){
  assert.equal(typeof result.facets[facet].signal,'number');
  assert(result.facets[facet].confidence>0);
}
const again=replay(run.buffer.events,1847,run.record.versions);
assert.equal(again.matches,true,again.reason);
assert.deepEqual(again.result.facets,result.facets);
assert.equal(replay(run.buffer.events,1848,run.record.versions).matches,false);
const truncated=analyze(run.buffer.events.slice(0,5),{versions:VERSIONS});
assert.equal(truncated.quality.valid,false);
assert(Object.values(truncated.facets).every(f=>f.signal===null&&f.confidence===0));
const overflow=analyze(run.buffer.events,{dropped:1,versions:VERSIONS});
assert.equal(overflow.quality.valid,false);
assert(Object.values(overflow.facets).every(f=>f.signal===null));
const errored=analyze([...run.buffer.events.slice(0,-1),{...run.buffer.events.at(-1),type:'run.error'}],{versions:VERSIONS});
assert(errored.quality.flags.includes('technical_error'));
const mismatch=analyze(run.buffer.events,{versions:{...VERSIONS,scoring_version:'wrong'}});
assert(mismatch.quality.flags.includes('version_mismatch'));
console.log('assessment-v2: deterministic scenario, 5 phases, event pipeline, scoring, replay and quality gates passed');
