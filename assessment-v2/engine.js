import {PHASES, VERSIONS, SCORING, QUALITY} from './config.js';

const clamp = n => Math.max(0, Math.min(1, n));
const median = a => { const v=[...a].sort((x,y)=>x-y); return v.length ? (v.length%2 ? v[v.length>>1] : (v[v.length/2-1]+v[v.length/2])/2) : null; };
const avg = a => a.length ? a.reduce((x,y)=>x+y,0)/a.length : null;
const round = n => Math.round(n*1000)/1000;
const uuid = () => globalThis.crypto?.randomUUID?.() ?? ('local-'+Math.random().toString(36).slice(2));

// Explicit uint32 PRNG: scenario content never depends on wall time or Math.random.
export function seeded(seed) {
  let x = (Number(seed) >>> 0) || 1;
  return () => { x ^= x<<13; x ^= x>>>17; x ^= x<<5; return (x>>>0)/4294967296; };
}
export function scenario(seed) {
  if (!Number.isInteger(Number(seed)) || Number(seed)<0 || Number(seed)>4294967295) throw Error('Seed must be a uint32');
  const rand=seeded(seed), tasks=[];
  PHASES.forEach((p,pi)=>{
    for(let i=0,t=1;t<p.duration;t=1+(++i)*p.interval) {
      const priority=rand()<0.38?'high':'normal';
      tasks.push({id:'p'+pi+'-t'+i,phase:p.id,at:round(t),priority,
        lane:rand()<0.5?'A':'B',defect:pi>=3 && rand()<0.42,
        deadline:round(Math.min(p.duration,t+(priority==='high'?8:12)))});
    }
  });
  return {seed:Number(seed)>>>0,version:VERSIONS.scenario_version,phases:PHASES.map(p=>({...p})),tasks};
}
export function createSession(store=globalThis.localStorage) {
  const s={id:uuid(),anonymous:true,createdAt:new Date().toISOString(),runs:[]};
  store?.setItem('gh.v2.session',JSON.stringify(s)); return s;
}
export function readSession(store=globalThis.localStorage) {
  try { const s=JSON.parse(store?.getItem('gh.v2.session')); return s?.anonymous && Array.isArray(s.runs)?s:null; } catch {return null;}
}
export class EventBuffer {
  constructor(runId,store=globalThis.localStorage,max=10000) {this.key='gh.v2.events.'+runId;this.store=store;this.max=max;this.events=[];this.dropped=0;this.errors=[];}
  append(event) {
    if(this.events.length>=this.max){this.dropped++;return false;}
    this.events.push(event);
    try {this.store?.setItem(this.key,JSON.stringify(this.events));}
    catch(e){this.errors.push('storage_write_failed');}
    return true;
  }
  static read(runId,store=globalThis.localStorage) {
    const events=JSON.parse(store?.getItem('gh.v2.events.'+runId)||'[]');
    if(!Array.isArray(events)) throw Error('Invalid event buffer'); return events;
  }
}
export class Telemetry {
  constructor(session,run,buffer) {this.session=session;this.run=run;this.buffer=buffer;this.seq=0;}
  emit(type,at,phase,payload={}) {
    if(!Number.isFinite(at)||at<0||typeof type!=='string'||!payload||typeof payload!=='object'||Array.isArray(payload)) throw Error('Invalid event');
    const event={event_version:VERSIONS.event_version,session_id:this.session.id,run_id:this.run.id,seq:++this.seq,at:round(at),phase,type,payload:structuredClone(payload)};
    this.buffer.append(event); return event;
  }
}
// Engine owns session/run/phase scheduling and telemetry. Game receives only a
// scenario, current tasks and emit(action); it never sees facet configuration.
export class AssessmentRun {
  constructor(session,seed,{store=globalThis.localStorage,runId=uuid(),bufferMax=10000}={}) {
    this.session=session;this.scenario=scenario(seed);
    this.record={id:runId,session_id:session.id,seed:this.scenario.seed,versions:{...VERSIONS},status:'running',createdAt:new Date().toISOString()};
    session.runs.push(this.record);this.buffer=new EventBuffer(runId,store,bufferMax);
    this.telemetry=new Telemetry(session,this.record,this.buffer);
    this.time=0;this.phaseIndex=0;this.active=new Map();this.spawned=new Set();this.finished=false;
    this.telemetry.emit('run.start',0,'baseline',{seed:this.scenario.seed});
    this.telemetry.emit('phase.start',0,'baseline',{index:0});
    this.sync();
  }
  get phase(){return PHASES[this.phaseIndex];}
  get phaseTime(){return this.time-PHASES.slice(0,this.phaseIndex).reduce((n,p)=>n+p.duration,0);}
  get duration(){return PHASES.reduce((n,p)=>n+p.duration,0);}
  sync() {
    if(this.finished)return;
    for(const task of this.scenario.tasks) if(task.phase===this.phase.id && task.at<=this.phaseTime && !this.spawned.has(task.id)){
      this.spawned.add(task.id);this.active.set(task.id,{...task,state:'inbox'});
      this.telemetry.emit('task.spawn',this.time,this.phase.id,{task:task.id,priority:task.priority,lane:task.lane,defect:task.defect,deadline:task.deadline,at:task.at});
    }
  }
  tick(delta) {
    if(this.finished)return;
    if(!Number.isFinite(delta)||delta<0) {this.error('invalid_clock');return;}
    const target=Math.min(this.duration,this.time+delta);
    while(!this.finished && this.time<target) {
      const start=PHASES.slice(0,this.phaseIndex).reduce((n,p)=>n+p.duration,0);
      const boundary=start+this.phase.duration;
      const upcoming=this.scenario.tasks.filter(t=>t.phase===this.phase.id&&!this.spawned.has(t.id)).map(t=>start+t.at);
      const deadlines=[...this.active.values()].filter(t=>t.state!=='done'&&t.state!=='expired').map(t=>start+t.deadline);
      const next=[...upcoming,...deadlines,boundary].filter(t=>t>this.time+0.000001);
      this.time=Math.min(target,...next);
      this.sync();
      for(const task of this.active.values()) if(task.state!=='done'&&task.state!=='expired'&&this.phaseTime>=task.deadline) {
        task.state='expired';this.telemetry.emit('task.expire',this.time,this.phase.id,{task:task.id});
      }
      if(this.time>=boundary) {
        this.telemetry.emit('phase.end',this.time,this.phase.id,{index:this.phaseIndex});
        this.active.clear();this.phaseIndex++;
        if(this.phaseIndex===PHASES.length){this.finish();break;}
        this.telemetry.emit('phase.start',this.time,this.phase.id,{index:this.phaseIndex});this.sync();
      }
    }
  }
  action(type,taskId,extra={}) {
    if(this.finished)return false;
    const task=this.active.get(taskId);
    if(!task || task.state==='done'||task.state==='expired')return false;
    if(type==='assign' && task.state==='inbox'){
      const lane=extra.lane; if(!['A','B'].includes(lane))return false;
      const queue=[...this.active.values()].filter(t=>t.state==='assigned'&&t.laneChosen===lane).length;
      task.state='assigned';task.laneChosen=lane;
      this.telemetry.emit('task.assign',this.time,this.phase.id,{task:task.id,lane,expectedLane:task.lane,priority:task.priority,wait:round(this.phaseTime-task.at),queue});
    } else if(type==='inspect' && task.state==='assigned'){
      task.inspected=true;this.telemetry.emit('task.inspect',this.time,this.phase.id,{task:task.id,defect:task.defect});
    } else if(type==='complete' && task.state==='assigned'){
      task.state='done';
      this.telemetry.emit('task.complete',this.time,this.phase.id,{task:task.id,correctLane:task.laneChosen===task.lane,defect:task.defect,inspected:!!task.inspected,priority:task.priority,late:this.phaseTime>task.deadline});
    } else return false;
    return true;
  }
  error(code){this.telemetry.emit('run.error',this.time,this.phase.id,{code});}
  finish(){
    if(this.finished)return this.result;
    this.finished=true;this.record.status='finished';
    this.telemetry.emit('run.end',this.time,PHASES.at(-1).id,{duration:this.time});
    this.result=analyze(this.buffer.events,{dropped:this.buffer.dropped,storageErrors:this.buffer.errors,versions:this.record.versions});
    return this.result;
  }
  snapshot(){return {time:this.time,phase:this.phase?.id,phaseTime:this.phaseTime,active:[...this.active.values()],events:this.buffer.events,result:this.result};}
}
export function collectQuality(events,{dropped=0,storageErrors=[],versions}={}) {
  const flags=[];const phaseStarts=events.filter(e=>e.type==='phase.start').map(e=>e.phase);
  const decisions=events.filter(e=>e.type==='task.assign'||e.type==='task.complete');
  if(events.length<QUALITY.minEvents)flags.push('too_few_events');
  if(decisions.length<QUALITY.minDecisions)flags.push('too_few_decisions');
  if(JSON.stringify(phaseStarts)!==JSON.stringify(PHASES.map(p=>p.id))||
     events[0]?.type!=='run.start'||events.at(-1)?.type!=='run.end')flags.push('incomplete_run');
  if(dropped>QUALITY.maxDropped)flags.push('buffer_overflow');
  if(storageErrors.length)flags.push('storage_error');
  if(events.some(e=>e.type==='run.error'))flags.push('technical_error');
  if(versions && Object.keys(VERSIONS).some(k=>versions[k]!==VERSIONS[k]))flags.push('version_mismatch');
  for(let i=0;i<events.length;i++) {
    const e=events[i];
    if(e.seq!==i+1||e.at<0||(i&&e.at<events[i-1].at)||e.event_version!==VERSIONS.event_version||
      e.session_id!==events[0].session_id||e.run_id!==events[0].run_id) {flags.push('invalid_event_sequence');break;}
  }
  if(events.filter(e=>e.phase==='baseline'&&e.type==='task.assign').length<QUALITY.minBaselineSamples)flags.push('missing_baseline');
  return {valid:flags.length===0,flags:[...new Set(flags)],events:events.length,decisions:decisions.length,phaseCoverage:new Set(phaseStarts).size,dropped};
}
export function normalizeBaseline(events) {
  const samples=events.filter(e=>e.phase==='baseline'&&e.type==='task.assign').map(e=>e.payload.wait).filter(Number.isFinite);
  const medianWait=median(samples);
  return {samples:samples.length,medianWait,valid:samples.length>=QUALITY.minBaselineSamples};
}
// All behavior features are calculated from raw events. Null = no evidence.
export function extractFeatures(events,baseline) {
  const play=events.filter(e=>e.phase!=='baseline');
  const spawned=play.filter(e=>e.type==='task.spawn'),assigns=play.filter(e=>e.type==='task.assign');
  const done=play.filter(e=>e.type==='task.complete'),inspections=play.filter(e=>e.type==='task.inspect');
  const expired=play.filter(e=>e.type==='task.expire');
  const high=assigns.filter(e=>e.payload.priority==='high');
  const correct=done.filter(e=>e.payload.correctLane);
  const defect=done.filter(e=>e.payload.defect);
  const queue=assigns.filter(e=>e.payload.queue<2);
  const relative=assigns.map(e=>e.payload.wait-baseline.medianWait);
  const features={
    priorityChoice:{value:high.length?round(high.filter(e=>e.payload.wait<=baseline.medianWait+3).length/high.length):null,evidence:high.length},
    queueControl:{value:assigns.length?round(queue.length/assigns.length):null,evidence:assigns.length},
    completionRate:{value:spawned.length?round(done.length/spawned.length):null,evidence:spawned.length},
    recoveryRate:{value:expired.length?round(assigns.filter(e=>e.at>expired[0].at).length/Math.max(1,assigns.length)):0.5,evidence:expired.length||assigns.length},
    qualityCare:{value:done.length?round(correct.filter(e=>!e.payload.defect||e.payload.inspected).length/done.length):null,evidence:done.length},
    recheckRate:{value:defect.length?round(defect.filter(e=>e.payload.inspected).length/defect.length):null,evidence:defect.length},
    riskAware:{value:high.length?round(high.filter(e=>e.payload.wait<=baseline.medianWait+2).length/high.length):null,evidence:high.length},
    deliberation:{value:relative.length?round(avg(relative.map(n=>clamp(0.5+n/10)))):null,evidence:relative.length}
  };
  return {features,counts:{spawned:spawned.length,assigned:assigns.length,completed:done.length,inspected:inspections.length,expired:expired.length},baseline};
}
export function scoreFacets(derived,quality,config=SCORING) {
  const out={};
  for(const [facet,rule] of Object.entries(config)) {
    let sum=0,weight=0,evidence=0;
    for(const [key,w] of Object.entries(rule.weights)) {
      const f=derived.features[key];if(f?.value===null||!f)continue;
      sum+=f.value*w;weight+=w;evidence+=f.evidence*w;
    }
    const signal=quality.valid&&weight>0?round(clamp(sum/weight)):null;
    const confidence=quality.valid&&weight>0?round(clamp(weight)*clamp(evidence/rule.minEvidence)):0;
    out[facet]={signal,confidence,evidence:round(evidence),status:quality.valid?'heuristic_unvalidated':'suppressed',reasons:quality.flags};
  }
  return out;
}
export function analyze(events,meta={}) {
  const quality=collectQuality(events,meta),baseline=normalizeBaseline(events);
  const derived=extractFeatures(events,baseline);
  return {quality,baseline,derived,facets:scoreFacets(derived,quality),versions:meta.versions??{...VERSIONS}};
}
// Replay reconstructs the *scenario and assessment* from a recorded event
// stream. User input timing is copied as virtual time; raw events are compared.
export function replay(recorded,seed,versions) {
  const session={id:recorded[0]?.session_id??'replay',runs:[]};
  const run=new AssessmentRun(session,seed,{store:null,runId:recorded[0]?.run_id??'replay'});
  const actions=recorded.filter(e=>['task.assign','task.inspect','task.complete'].includes(e.type));
  for(const e of actions) {
    run.tick(Math.max(0,e.at-run.time));
    run.action(e.type.slice(5),e.payload.task,{lane:e.payload.lane});
  }
  run.tick(run.duration-run.time);
  const canonical=e=>({type:e.type,at:e.at,phase:e.phase,payload:e.payload,seq:e.seq});
  const same=JSON.stringify(run.buffer.events.map(canonical))===JSON.stringify(recorded.map(canonical));
  const result=analyze(run.buffer.events,{versions});
  return {matches:same,result,events:run.buffer.events,reason:same?null:'event_stream_mismatch'};
}
