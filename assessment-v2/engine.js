import {PHASES, VERSIONS, SCORING, QUALITY, FEATURE_RULES} from './config.js';
import {GAMES,adapterFeatures} from './registry.js';
import {gameScenario,adapterAction} from './games.js';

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
// One factual time-pressure classification is shared by the gameplay cue and
// the feature extractor. It does not encode any facet or score.
export function pressureContext(remaining,complex=false) {
  const rule=FEATURE_RULES.boost;
  const processing=complex?rule.complexProcessing:rule.normalProcessing;
  return remaining<=processing+rule.timeBuffer?'tight':'comfortable';
}
export function scenario(seed) {
  if (!Number.isInteger(Number(seed)) || Number(seed)<0 || Number(seed)>4294967295) throw Error('Seed must be a uint32');
  const rand=seeded(seed), tasks=[];
  const timing=[[1,5,9,13],[1,1,1,12,12,12],[1,4,7,10,15],[1,4,7,11,15,18],[1,1,4,8,12,16,20]];
  PHASES.forEach((p,pi)=>{
    const choose=(indices,n)=>{
      const a=indices.slice();
      for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
      return a.slice(0,n);
    };
    // Quality context is visible. Defects are seeded within each context:
    // critical work has higher risk, but neither context reveals the answer.
    const high=timing[pi].map((_,i)=>i).filter(i=>i%2===0);
    const normal=timing[pi].map((_,i)=>i).filter(i=>i%2===1);
    const defective=new Set(pi>=3?[
      ...choose(high,2),...choose(normal,pi===3?1:0)
    ]:[]);
    for(let i=0;i<timing[pi].length;i++) {
      const at=timing[pi][i],kind=rand()<0.5?'circle':'square';
      tasks.push({id:'p'+pi+'-t'+i,phase:p.id,at,kind,
        priority:pi===0?'normal':(i%3===1?'urgent':'normal'),
        lane:kind==='circle'?'A':'B',defect:defective.has(i),
        qualitySensitivity:pi>=3&&i%2===0?'critical':'normal',
        optional:(pi===2&&i===4)||(pi===4&&i===6),
        setback:(pi===2&&i===1)||(pi===4&&i===3),
        fragile:pi===4&&i%2===0,complex:pi===2&&i>=2,
        deadline:Math.min(p.duration,at+(pi===0?8:pi===4?8:11))});
    }
  });
  return {seed:Number(seed)>>>0,version:VERSIONS.scenario_version,phases:PHASES.map(p=>({...p})),tasks};
}
export function createSession(store=globalThis.localStorage) {
  const s={id:uuid(),anonymous:true,createdAt:new Date().toISOString(),runs:[]};
  store?.setItem('gh.v2.session',JSON.stringify(s)); return s;
}
export function readSession(store=globalThis.localStorage) {
  try { const s=JSON.parse(store?.getItem('gh.v2.session')); return s?.anonymous && typeof s.id==='string'&&s.id.length>0&&Array.isArray(s.runs)&&s.runs.every(r=>r&&typeof r==='object')?s:null; } catch {return null;}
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
    const event={event_version:this.run.versions.event_version,session_id:this.session.id,run_id:this.run.id,seq:++this.seq,at:round(at),phase,type,payload:structuredClone(payload)};
    this.buffer.append(event); return event;
  }
}
// Engine owns session/run/phase scheduling and telemetry. Game receives only a
// scenario, current tasks and emit(action); it never sees facet configuration.
export class AssessmentRun {
  constructor(session,seed,{store=globalThis.localStorage,runId=uuid(),bufferMax=10000,gameId='control-center'}={}) {
    if(gameId!=='control-center'&&!GAMES[gameId])throw Error('Unknown game');
    this.gameId=gameId;this.definition=GAMES[gameId];
    this.session=session;this.scenario=this.definition?gameScenario(seed,gameId,this.definition):scenario(seed);
    this.world={coins:0,trust:0,work:0,energy:5,contacts:0,archives:0,people:{}};
    this.record={id:runId,session_id:session.id,gameId,seed:this.scenario.seed,versions:{...(this.definition?.versions||VERSIONS)},status:'running',createdAt:new Date().toISOString()};
    session.runs.push(this.record);this.buffer=new EventBuffer(runId,store,bufferMax);
    this.telemetry=new Telemetry(session,this.record,this.buffer);
    this.time=0;this.phaseIndex=0;this.active=new Map();this.spawned=new Set();this.finished=false;
    this.telemetry.emit('run.start',0,'baseline',{seed:this.scenario.seed});
    this.telemetry.emit('phase.start',0,'baseline',{index:0});
    this.sync();
  }
  get phase(){return this.scenario.phases[this.phaseIndex];}
  get phaseTime(){return this.time-this.scenario.phases.slice(0,this.phaseIndex).reduce((n,p)=>n+p.duration,0);}
  get duration(){return this.scenario.phases.reduce((n,p)=>n+p.duration,0);}
  sync() {
    if(this.finished)return;
    for(const task of this.scenario.tasks) if(task.phase===this.phase.id && task.at<=this.phaseTime && !this.spawned.has(task.id)){
      this.spawned.add(task.id);this.active.set(task.id,{...task,state:'inbox'});
      if(this.definition){
        this.telemetry.emit('opportunity.spawn',this.time,this.phase.id,{task:task.id,kind:task.kind,context:task.context??{},options:task.options.map(o=>o.id),variant:task.variant});
        continue;
      }
      this.telemetry.emit('task.spawn',this.time,this.phase.id,{task:task.id,kind:task.kind,priority:task.priority,lane:task.lane,defect:task.defect,qualitySensitivity:task.qualitySensitivity,optional:task.optional,setback:task.setback,fragile:task.fragile,complex:task.complex,deadline:task.deadline,at:task.at});
    }
  }
  tick(delta) {
    if(this.finished)return;
    if(!Number.isFinite(delta)||delta<0) {this.error('invalid_clock');return;}
    const target=Math.min(this.duration,this.time+delta);
    while(!this.finished && this.time<target) {
      const start=this.scenario.phases.slice(0,this.phaseIndex).reduce((n,p)=>n+p.duration,0);
      const boundary=start+this.phase.duration;
      const upcoming=this.scenario.tasks.filter(t=>t.phase===this.phase.id&&!this.spawned.has(t.id)).map(t=>start+t.at);
      const deadlines=[...this.active.values()].filter(t=>t.state!=='done'&&t.state!=='expired').map(t=>start+t.deadline);
      const next=[...upcoming,...deadlines,boundary].filter(t=>t>this.time+0.000001);
      this.time=Math.min(target,...next);
      this.sync();
      for(const task of this.active.values()) if(task.state!=='done'&&task.state!=='expired'&&this.phaseTime>=task.deadline) {
        task.state='expired';this.telemetry.emit(this.definition?'opportunity.skip':'task.expire',this.time,this.phase.id,{task:task.id});
      }
      if(this.time>=boundary) {
        this.telemetry.emit('phase.end',this.time,this.phase.id,{index:this.phaseIndex});
        this.active.clear();this.phaseIndex++;
        if(this.phaseIndex===this.scenario.phases.length){this.finish();break;}
        this.telemetry.emit('phase.start',this.time,this.phase.id,{index:this.phaseIndex});this.sync();
      }
    }
  }
  action(type,taskId,extra={}) {
    if(this.definition)return adapterAction(this,type,taskId,extra);
    if(this.finished)return false;
    const task=this.active.get(taskId);
    if(!task || task.state==='done'||task.state==='expired')return false;
    if(type==='reorder' && task.state==='inbox' && this.phase.id!=='baseline'){
      const peers=[...this.active.values()].filter(t=>t.state==='inbox');
      if(peers.length<2)return false;
      const before=peers.sort((a,b)=>(a.rank??a.at)-(b.rank??b.at)).map(t=>t.id);
      task.rank=Math.min(...peers.map(t=>t.rank??t.at))-1;
      this.telemetry.emit('queue.reorder',this.time,this.phase.id,{task:task.id,before,after:[task.id,...before.filter(id=>id!==task.id)],priority:task.priority});
    } else if(type==='assign' && task.state==='inbox'){
      const lane=extra.lane; if(!['A','B'].includes(lane))return false;
      const queue=[...this.active.values()].filter(t=>t.state==='assigned'&&t.laneChosen===lane).length;
      task.state='assigned';task.laneChosen=lane;task.readyAt=this.time+(task.complex?3:1.5);
      const peers=[...this.active.values()].filter(t=>t.state==='inbox');
      this.telemetry.emit('task.assign',this.time,this.phase.id,{task:task.id,lane,expectedLane:task.lane,priority:task.priority,optional:task.optional,wait:round(this.phaseTime-task.at),queue,competing:peers.map(t=>({task:t.id,priority:t.priority})),planned:task.rank!==undefined});
    } else if(type==='inspect' && task.state==='assigned'){
      if(task.inspected)return false;
      task.inspected=true;task.discovered=task.defect;
      this.telemetry.emit('task.inspect',this.time,this.phase.id,{task:task.id,foundDefect:task.defect,optional:task.optional});
    } else if(type==='repair' && task.state==='assigned' && task.inspected && task.defect && !task.repaired){
      task.repaired=true;task.readyAt=Math.max(task.readyAt,this.time+1);
      this.telemetry.emit('task.repair',this.time,this.phase.id,{task:task.id});
    } else if(type==='retry' && task.state==='setback'){
      task.state='assigned';task.readyAt=this.time+(task.complex?2:1);
      this.telemetry.emit('task.retry',this.time,this.phase.id,{task:task.id});
    } else if(type==='boost' && task.state==='assigned' && this.phase.id==='full-control' && !task.boosted){
      task.boosted=true;task.readyAt=this.time;
      this.telemetry.emit('task.boost',this.time,this.phase.id,{task:task.id,fragile:task.fragile,deadline:task.deadline,remaining:round(task.deadline-this.phaseTime),damaged:task.fragile});
    } else if(type==='complete' && task.state==='assigned'){
      if(this.time+0.000001<task.readyAt)return false;
      this.telemetry.emit('task.attempt',this.time,this.phase.id,{task:task.id});
      if(task.setback&&!task.failedOnce){
        task.failedOnce=true;task.state='setback';
        this.telemetry.emit('task.setback',this.time,this.phase.id,{task:task.id,optional:task.optional});
        return true;
      }
      task.state='done';
      this.telemetry.emit('task.complete',this.time,this.phase.id,{task:task.id,correctLane:task.laneChosen===task.lane,defect:task.defect,inspected:!!task.inspected,repaired:!!task.repaired,boosted:!!task.boosted,damaged:!!task.boosted&&task.fragile,optional:task.optional,priority:task.priority,late:this.phaseTime>task.deadline});
    } else return false;
    return true;
  }
  error(code){this.telemetry.emit('run.error',this.time,this.phase.id,{code});}
  finish(){
    if(this.finished)return this.result;
    this.finished=true;this.record.status='finished';
    this.telemetry.emit('run.end',this.time,this.scenario.phases.at(-1).id,{duration:this.time});
    this.result=analyze(this.buffer.events,{dropped:this.buffer.dropped,storageErrors:this.buffer.errors,versions:this.record.versions});
    return this.result;
  }
  snapshot(){
    if(this.definition)return {time:this.time,phase:this.phase?.id,phaseTime:this.phaseTime,active:[...this.active.values()].map(({options,detail,...t})=>({...structuredClone(t),detail:t.inspected?detail:null,options:options.map(({effect,...o})=>o)})),world:structuredClone(this.world),result:this.result};
    const active=[...this.active.values()].map(({defect,lane,setback,...visible})=>{
      const remaining=Math.max(0,round(visible.deadline-this.phaseTime));
      return {...visible,remaining,pressure:pressureContext(remaining,visible.complex)};
    });
    return {time:this.time,phase:this.phase?.id,phaseTime:this.phaseTime,active,result:this.result};
  }
}
export function collectQuality(events,{dropped=0,storageErrors=[],versions}={}) {
  const definition=Object.values(GAMES).find(g=>g.versions.game_version===versions?.game_version);
  const expectedVersions=definition?.versions||VERSIONS;
  const expectedPhases=definition?['baseline','round-0','round-1','round-2','round-3']:PHASES.map(p=>p.id);
  const flags=[];const phaseStarts=events.filter(e=>e.type==='phase.start').map(e=>e.phase);
  const decisions=events.filter(e=>definition?e.type==='opportunity.choose':e.type==='task.assign'||e.type==='task.complete');
  if(events.length<QUALITY.minEvents)flags.push('too_few_events');
  if(decisions.length<QUALITY.minDecisions)flags.push('too_few_decisions');
  if(JSON.stringify(phaseStarts)!==JSON.stringify(expectedPhases)||
     events[0]?.type!=='run.start'||events.at(-1)?.type!=='run.end')flags.push('incomplete_run');
  if(definition&&JSON.stringify(events.filter(e=>e.type==='phase.end').map(e=>e.phase))!==JSON.stringify(expectedPhases))flags.push('incomplete_phases');
  if(dropped>QUALITY.maxDropped)flags.push('buffer_overflow');
  if(storageErrors.length)flags.push('storage_error');
  if(events.some(e=>e.type==='run.error'))flags.push('technical_error');
  if(versions && Object.keys(expectedVersions).some(k=>versions[k]!==expectedVersions[k]))flags.push('version_mismatch');
  for(let i=0;i<events.length;i++) {
    const e=events[i];
    if(e.seq!==i+1||!Number.isFinite(e.at)||e.at<0||(i&&e.at<events[i-1].at)||e.event_version!==expectedVersions.event_version||
      e.session_id!==events[0].session_id||e.run_id!==events[0].run_id) {flags.push('invalid_event_sequence');break;}
  }
  if(events.filter(e=>e.phase==='baseline'&&e.type===(definition?'baseline.tap':'task.assign')).length<QUALITY.minBaselineSamples)flags.push('missing_baseline');
  if(definition&&expectedPhases.slice(1).some(p=>events.filter(e=>e.phase===p&&e.type==='opportunity.choose').length<2))flags.push('insufficient_phase_evidence');
  if(definition){
    const choices=events.filter(e=>['baseline.tap','opportunity.choose'].includes(e.type));
    const distinct=new Set(choices.map(e=>e.payload.task));
    if(distinct.size!==choices.length)flags.push('duplicate_choice');
    if(expectedPhases.slice(1).some(p=>new Set(choices.filter(e=>e.phase===p).map(e=>e.payload.task)).size<2))flags.push('insufficient_phase_evidence');
    if(events.at(-1)?.at!==120||events.some(e=>e.at>120))flags.push('invalid_duration');
  }
  return {valid:flags.length===0,flags:[...new Set(flags)],events:events.length,decisions:decisions.length,phaseCoverage:new Set(phaseStarts).size,dropped};
}
export function normalizeBaseline(events) {
  const samples=events.filter(e=>e.phase==='baseline'&&['task.assign','baseline.tap'].includes(e.type)).map(e=>e.payload.wait).filter(Number.isFinite);
  const medianWait=median(samples);
  return {samples:samples.length,medianWait,valid:samples.length>=QUALITY.minBaselineSamples};
}
// All behavior features are calculated from raw events. Null = no evidence.
export function extractFeatures(events,baseline) {
  const play=events.filter(e=>e.phase!=='baseline');
  const of=(phase,type)=>play.filter(e=>e.phase===phase&&e.type===type);
  const phases=['organize','keep-going','quality-check','full-control'];
  const definitions={
    queuePlanning:['organize','full-control'],
    plannedExecution:['organize','full-control'],
    setbackRecovery:['keep-going','full-control'],
    optionalEngagement:['keep-going','full-control'],
    inspectionSelectivity:['quality-check','full-control'],
    defectResolution:['quality-check','full-control'],
    contextualBoost:['full-control'],
    fragileRiskAvoidance:['full-control']
  };
  const features={};
  for(const [name,scope] of Object.entries(definitions)){
    const byPhase={};const samples=[];
    for(const phase of scope){
      const spawns=of(phase,'task.spawn'),assigns=of(phase,'task.assign'),done=of(phase,'task.complete');
      const reorders=of(phase,'queue.reorder'),setbacks=of(phase,'task.setback');
      const retries=of(phase,'task.retry'),inspects=of(phase,'task.inspect');
      const repairs=of(phase,'task.repair'),boosts=of(phase,'task.boost');
      let values=[],source=[];
      if(name==='queuePlanning'){
        const opportunities=spawns.filter(e=>e.payload.priority==='urgent'&&spawns.some(x=>x!==e&&x.at===e.at));
        values=opportunities.map(o=>{const r=reorders.find(e=>e.payload.task===o.payload.task);if(r){source.push(r.seq);return 1;}return 0.5;});
        source.push(...opportunities.map(e=>e.seq));
      }
      if(name==='plannedExecution'){
        const choices=assigns.filter(e=>e.payload.competing?.length);
        values=choices.map(e=>e.payload.priority==='urgent'?1:e.payload.competing.some(x=>x.priority==='urgent')?0:0.5);
        source.push(...choices.map(e=>e.seq));
      }
      if(name==='setbackRecovery'){
        values=setbacks.map(e=>{const retried=retries.some(x=>x.payload.task===e.payload.task),finished=done.some(x=>x.payload.task===e.payload.task);return finished?1:retried?0.5:0;});
        source.push(...setbacks.map(e=>e.seq),...retries.map(e=>e.seq),...done.filter(e=>setbacks.some(s=>s.payload.task===e.payload.task)).map(e=>e.seq));
      }
      if(name==='optionalEngagement'){
        const options=spawns.filter(e=>e.payload.optional);
        values=options.map(e=>done.some(x=>x.payload.task===e.payload.task)?1:assigns.some(x=>x.payload.task===e.payload.task)?0.5:0);
        source.push(...options.map(e=>e.seq),...assigns.filter(e=>e.payload.optional).map(e=>e.seq),...done.filter(e=>e.payload.optional).map(e=>e.seq));
      }
      if(name==='inspectionSelectivity'){
        // The choice is evaluated only against context visible when choosing.
        // Hidden defect outcomes belong to defectResolution below.
        const eligible=new Set(assigns.map(e=>e.payload.task));
        const critical=spawns.filter(e=>eligible.has(e.payload.task)&&e.payload.qualitySensitivity==='critical');
        const normal=spawns.filter(e=>eligible.has(e.payload.task)&&e.payload.qualitySensitivity==='normal');
        const checked=inspects.filter(e=>eligible.has(e.payload.task));
        const ids=new Set(checked.map(e=>e.payload.task));
        const criticalRate=critical.length?critical.filter(e=>ids.has(e.payload.task)).length/critical.length:0;
        const normalRate=normal.length?normal.filter(e=>ids.has(e.payload.task)).length/normal.length:0;
        const selectivity=criticalRate*(1-FEATURE_RULES.inspection.normalOvercheckPenalty*normalRate);
        if(assigns.length)values=assigns.map(()=>round(selectivity));
        source.push(...spawns.filter(e=>eligible.has(e.payload.task)).map(e=>e.seq),
          ...assigns.map(e=>e.seq),...checked.map(e=>e.seq));
      }
      if(name==='defectResolution'){
        // Outcome evidence: after the choice, how many actual defects were
        // found and fixed? This never labels an unseen choice as 'correct'.
        const eligible=new Set(assigns.map(e=>e.payload.task));
        const defects=spawns.filter(e=>eligible.has(e.payload.task)&&e.payload.defect);
        values=defects.map(e=>inspects.some(x=>x.payload.task===e.payload.task&&x.payload.foundDefect)
          &&repairs.some(x=>x.payload.task===e.payload.task)?1:0);
        source.push(...defects.map(e=>e.seq),...inspects.filter(e=>e.payload.foundDefect).map(e=>e.seq),...repairs.map(e=>e.seq));
      }
      if(name==='contextualBoost'){
        const phaseStart=events.find(e=>e.type==='phase.start'&&e.phase===phase)?.at;
        const spawnById=new Map(spawns.map(e=>[e.payload.task,e]));
        values=assigns.flatMap(e=>{
          const job=spawnById.get(e.payload.task),boost=boosts.find(x=>x.payload.task===e.payload.task);
          if(!job||!Number.isFinite(phaseStart))return [];
          const fragile=!!job.payload.fragile;
          const remaining=boost?boost.payload.remaining:job.payload.deadline-(e.at-phaseStart);
          const rule=FEATURE_RULES.boost;
          const pressured=pressureContext(remaining,job.payload.complex)==='tight';
          // No boost on ordinary work is neutral; safe boost under actual
          // pressure is useful; a fragile boost carries a consequence.
          if(fragile)return [boost?rule.scores.fragileBoost:rule.scores.fragileWait];
          if(pressured)return [boost?rule.scores.safePressuredBoost:rule.scores.safePressuredWait];
          return [boost?rule.scores.safeOrdinaryBoost:rule.scores.safeOrdinaryWait];
        });
        source.push(...spawns.map(e=>e.seq),...assigns.map(e=>e.seq),
          ...boosts.map(e=>e.seq),...done.map(e=>e.seq));
      }
      if(name==='fragileRiskAvoidance'){
        const fragile=spawns.filter(e=>e.payload.fragile&&assigns.some(x=>x.payload.task===e.payload.task));
        values=fragile.map(e=>boosts.some(x=>x.payload.task===e.payload.task)?0:1);
        source.push(...fragile.map(e=>e.seq),...assigns.filter(e=>fragile.some(x=>x.payload.task===e.payload.task)).map(e=>e.seq),
          ...boosts.filter(e=>e.payload.fragile).map(e=>e.seq));
      }
      byPhase[phase]={value:values.length?round(avg(values)):null,evidence:values.length,eventSeq:[...new Set(source)].sort((a,b)=>a-b)};
      samples.push(...values);
    }
    features[name]={value:samples.length?round(avg(samples)):null,evidence:samples.length,byPhase};
  }
  const counts=Object.fromEntries(['task.spawn','task.assign','task.complete','task.inspect','queue.reorder','task.setback','task.retry','task.boost'].map(type=>[type,play.filter(e=>e.type===type).length]));
  const paceDiagnostic=Object.fromEntries(phases.map(phase=>{
    const a=of(phase,'task.assign');
    return [phase,{medianWaitDelta:baseline.valid&&a.length?round(median(a.map(e=>e.payload.wait))-baseline.medianWait):null,
      evidence:a.length,eventSeq:a.map(e=>e.seq)}];
  }));
  return {features,counts,baseline,paceDiagnostic}; // diagnostic only; not a facet input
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
    out[facet]={signal,confidence,evidence:round(evidence),status:!quality.valid?'suppressed':weight>0?'heuristic_unvalidated':'insufficient_evidence',reasons:quality.flags};
  }
  return out;
}
export function analyze(events,meta={}) {
  try{return analyzeChecked(events,meta);}catch{
    const quality={valid:false,flags:['invalid_recording'],events:Array.isArray(events)?events.length:0,decisions:0,phaseCoverage:0,dropped:meta.dropped||0};
    const definition=Object.values(GAMES).find(g=>g.versions.game_version===meta.versions?.game_version);
    const baseline={samples:0,medianWait:null,valid:false},derived={features:{},counts:{},baseline};
    return {quality,baseline,derived,facets:scoreFacets(derived,quality,definition?.scoring||SCORING),versions:meta.versions||{...VERSIONS}};
  }
}
function analyzeChecked(events,meta={}) {
  const quality=collectQuality(events,meta),baseline=normalizeBaseline(events);
  const definition=Object.values(GAMES).find(g=>g.versions.game_version===meta.versions?.game_version);
  if(definition){
    const generated=gameScenario(events[0]?.payload.seed,definition.id,definition);
    const derived=adapterFeatures(events,definition.id,generated);
    derived.baseline=baseline;
    return {quality,baseline,derived,facets:scoreFacets(derived,quality,definition.scoring),versions:meta.versions};
  }
  const derived=extractFeatures(events,baseline);
  return {quality,baseline,derived,facets:scoreFacets(derived,quality),versions:meta.versions??{...VERSIONS}};
}
// Replay reconstructs the *scenario and assessment* from a recorded event
// stream. User input timing is copied as virtual time; raw events are compared.
export function replay(recorded,seed,versions) {
  try{return replayChecked(recorded,seed,versions);}catch{return {matches:false,reason:'invalid_recording'};}
}
function replayChecked(recorded,seed,versions) {
  if(!Array.isArray(recorded)||!recorded.length||recorded[0]?.type!=='run.start')return {matches:false,reason:'invalid_recording'};
  const definition=Object.values(GAMES).find(g=>g.versions.game_version===versions?.game_version);
  const expected=definition?.versions||VERSIONS;
  if(!versions||Object.keys(expected).some(k=>versions[k]!==expected[k]))return {matches:false,reason:'version_mismatch'};
  const session={id:recorded[0]?.session_id??'replay',runs:[]};
  const run=new AssessmentRun(session,seed,{store:null,runId:recorded[0]?.run_id??'replay',gameId:definition?.id||'control-center'});
  const adapterEvents={'baseline.tap':'choose','opportunity.choose':'choose','opportunity.inspect':'inspect','allocation.adjust':'allocate','lab.configure':'configure','lab.test':'choose','lab.save':null,'round.advance':'advance'};
  const actions=recorded.filter(e=>['clock.pause','clock.resume'].includes(e.type)||(definition?Object.hasOwn(adapterEvents,e.type)&&adapterEvents[e.type]!==null:['task.assign','task.inspect','task.attempt','task.repair','task.retry','task.boost','queue.reorder'].includes(e.type)));
  for(const e of actions) {
    run.tick(Math.max(0,e.at-run.time));
    if(['clock.pause','clock.resume'].includes(e.type)){run.telemetry.emit(e.type,run.time,run.phase.id,e.payload);continue;}
    if(definition)run.action(adapterEvents[e.type],e.payload.task,{option:e.type==='lab.test'?'test':e.payload.option,amount:e.payload.amount,field:e.payload.field,value:e.payload.value});
    else run.action(e.type==='queue.reorder'?'reorder':e.type==='task.attempt'?'complete':e.type.slice(5),e.payload.task,{lane:e.payload.lane});
  }
  run.tick(run.duration-run.time);
  const canonical=e=>({type:e.type,at:e.at,phase:e.phase,payload:e.payload,seq:e.seq,event_version:e.event_version,session_id:e.session_id,run_id:e.run_id});
  const same=JSON.stringify(run.buffer.events.map(canonical))===JSON.stringify(recorded.map(canonical));
  const result=analyze(run.buffer.events,{versions});
  return {matches:same,result,events:run.buffer.events,reason:same?null:'event_stream_mismatch'};
}
