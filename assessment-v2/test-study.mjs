#!/usr/bin/env node
/* Stage 6 technical UX protocol: no real volunteers recruited in CI.
   Replay-backed game receipts, six counterbalanced orders, explicit dropout,
   tamper rejection, absence of PII and isolated HTTP assets. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {PlayRun,MIXES} from './play-core.js';
import {buildPilotRecord,PILOT_ORDER} from './pilot-model.js';
import {
  STUDY_VERSION,SIX_ORDERS,STUDY_KEY,RECEIPT_KEY,
  createStudySession,nextStudyGame,receiptFromGame,
  appendStudyEntry,validateStudySession,exportStudySession,verifyStudyExport
} from './study-model.js';
import {analyzeStudyExports} from './study-analysis.js';

const require=createRequire(import.meta.url);
const {createApp}=require('../server/app.js');
const dbAccess=require('../server/db');
const dirname=path.dirname(fileURLToPath(import.meta.url));
let checks=0;
function ok(x,label){assert(x,label);checks++;}
function fails(fn,label){assert.throws(fn,label);checks++;}
function finishStage(r){
 const w=r.world;
 if(r.id==='control-center')while(!r.stageDone){
   const p=w.parcels.find(x=>x.state==='waiting');
   ok(!!p,'parcel waiting');
   ok(r.action('select',p.id),'select parcel');
   if(p.fragile)ok(r.action('inspect'),'inspect fragile parcel');
   ok(r.action('lane',p.shape),'send parcel');
   r.tick(2.2);
 }
 if(r.id==='team-trouble')while(!r.stageDone){
   ok(r.action('part',0),'choose part 0');ok(r.action('worker',0),'worker 0');
   ok(r.action('part',1),'choose part 1');ok(r.action('worker',1),'worker 1');
   r.tick(2.5);ok(r.action('worker',0),'collect 0');ok(r.action('worker',1),'collect 1');
   ok(r.action('part',2),'choose part 2');ok(r.action('worker',0),'worker 0 part 2');
   r.tick(2.5);ok(r.action('worker',0),'collect part 2');
 }
 if(r.id==='discovery-lab')for(const p of w.plants){
   MIXES[p.mix].pair.forEach(c=>ok(r.action('drop',c),'choose color'));
   ok(r.action('mix'),'mix color');r.tick(1);
 }
 ok(r.stageDone,'three-stage subgame completed');
}
function finishedRecord(gameId,seed) {
 const r=new PlayRun(gameId,seed);
 for(let stage=0;stage<3;stage++){finishStage(r);ok(r.action('next'),'next chapter');}
 ok(r.finished,'record must be completed');
 return buildPilotRecord(r);
}
const ans={
 completed:true,clarity:4,ease:5,enjoyment:4,
 hints:0,firstMoveIndependent:true,reason:null
};
ok(SIX_ORDERS.length===6,'all permutations provided');
ok(new Set(SIX_ORDERS.map(o=>o.join('|'))).size===6,
   'each experimental order is distinct');
for(const order of SIX_ORDERS)
 ok(order.length===3&&new Set(order).size===3&&
   order.every(g=>PILOT_ORDER.includes(g)),'balanced order must contain each selected game once');

fails(()=>createStudySession({sessionId:'UX-000000000000',orderIndex:0,
  device:'mobile',adult:false,voluntary:true}),'underage session must be rejected');
fails(()=>createStudySession({sessionId:'UX-000000000000',orderIndex:0,
  device:'mobile',adult:true,voluntary:false}),'non-voluntary session must be rejected');
fails(()=>createStudySession({sessionId:'person@work.com',orderIndex:0,
  device:'mobile',adult:true,voluntary:true}),'personally identifying ID rejected');

const exportsForAnalysis=[];
const records={};
for(const [i,g] of PILOT_ORDER.entries())records[g]=finishedRecord(g,i+17);
for(let i=0;i<6;i++){
 const sessionId='UX-'+i.toString(16).padStart(12,'0');
 let study=createStudySession({sessionId,orderIndex:i,device:'mobile',
   adult:true,voluntary:true});
 ok(nextStudyGame(study)===SIX_ORDERS[i][0],'first game ordered correctly');
 fails(()=>exportStudySession(study),'unfinished session may not export as complete');

 for(const game of SIX_ORDERS[i]){
   ok(nextStudyGame(study)===game,'next game counterbalanced');
   const receipt=receiptFromGame(records[game],sessionId);
   ok(receipt.studyVersion===STUDY_VERSION,'receipt study version');
   ok(!('events' in receipt)&&!('email' in receipt)&&!('hexaco' in receipt),
     'receipt must never include raw actions or identity');
   const wrong={...receipt,sessionId:'UX-ffffffffffff'};
   fails(()=>appendStudyEntry(study,ans,wrong),'other participant receipt rejected');
   fails(()=>appendStudyEntry(study,{...ans,clarity:6},receipt),
     'invalid clarity score rejected');
   fails(()=>appendStudyEntry(study,ans,null),'cannot self-claim completion');
   study=appendStudyEntry(study,ans,receipt);
   ok(study.entries.length===study.cursor,'progress and form count align');
 }
 ok(nextStudyGame(study)===null,'study completed after 3 games');
 ok(validateStudySession(study),'final session validates');
 const exported=exportStudySession(study);
 ok(verifyStudyExport(exported).complete,'downloaded file integrity/shape');
 exportsForAnalysis.push(exported);
 ok(exported.complete && exported.games.length===3,'complete export carries 3 games');
 ok(exported.recordKind==='pseudonymous-usability-feasibility-only',
   're-identification risk must not be described as anonymous');
 ok(exported.orderIndex===i,'order retained for analysis');
 const asText=JSON.stringify(exported);
 for(const field of ['events','hexaco','traits','fitScore','email','userAgent','ipAddress'])
   ok(!asText.includes('"'+field+'"'),'sensitive field not in export: '+field);
}

const aggregate=analyzeStudyExports(exportsForAnalysis);
ok(aggregate.participants===6,'aggregate participant count');
ok(aggregate.uxReviewGate==='insufficient_initial_users',
  'small technical pilot must not be marked ready');
for(const r of aggregate.games) {
  ok(r.participants===6 && r.completed===6 && r.completionPct===100,
     'aggregate factual completion');
  ok(r.medianClarity===4 && r.medianEase===5,
     'ordinal response median calculation');
}
fails(()=>analyzeStudyExports([exportsForAnalysis[0],exportsForAnalysis[0]]),
  'duplicate participant exports must be rejected');
const leaked=structuredClone(exportsForAnalysis[0]);
leaked.email='someone@example.org';
fails(()=>verifyStudyExport(leaked),'unexpected fields in downloaded file rejected');
const ten=exportsForAnalysis.concat(exportsForAnalysis.slice(0,4).map((x,i)=>({
  ...x,sessionId:'UX-'+(10+i).toString(16).padStart(12,'0')
})));
const tenReport=analyzeStudyExports(ten);
ok(tenReport.participants===10 && tenReport.uxReviewGate==='thresholds_met',
  'predeclared UX-only threshold requires >=10 users');
ok(!JSON.stringify(tenReport).includes('sessionId'),
  'aggregate report must not contain individual session tokens');

const temp=fs.mkdtempSync(path.join(os.tmpdir(),'gh-ux-analysis-test-'));
try{
 const file=path.join(temp,'sample.json');
 fs.writeFileSync(file,JSON.stringify(exportsForAnalysis[0]));
 const out=spawnSync(process.execPath,[path.join(dirname,'../ops/analyze-ux.mjs'),file],
   {encoding:'utf8'});
 ok(out.status===0,'offline analysis CLI executes');
 ok(JSON.parse(out.stdout).participants===1,'CLI emits aggregate summary');
 ok(!out.stdout.includes(exportsForAnalysis[0].sessionId),
   'CLI must not reveal participant token');
}finally{fs.rmSync(temp,{recursive:true,force:true});}

const skippedSession=createStudySession({sessionId:'UX-abcdabcdef12',orderIndex:3,
  device:'tablet',adult:true,voluntary:true});
const skipped=appendStudyEntry(skippedSession,{
 completed:false,clarity:1,ease:1,enjoyment:1,hints:3,
 firstMoveIndependent:false,reason:'controls'
});
ok(skipped.entries[0].observation===null && skipped.entries[0].reason==='controls',
  'abandoned game must have reason, no fabricated observation');
fails(()=>appendStudyEntry(skippedSession,{...ans,completed:false,reason:null}),
  'dropout without reason rejected');
const additional=structuredClone(skipped);
additional.entries[0].email='someone@example.org';
additional.entries[0].freeText='identifying note';
validateStudySession(additional);
const filled=appendStudyEntry(additional,{
  ...ans,completed:false,reason:'fatigue'
});
const last=appendStudyEntry(filled,{...ans,completed:false,reason:'other'});
const json=JSON.stringify(exportStudySession(last));
ok(!json.includes('someone@example.org')&&!json.includes('identifying note'),
  'allowlist export strips injected PII and notes');

const tampered=structuredClone(records[PILOT_ORDER[0]]);
tampered.events[0].type='forged';
fails(()=>receiptFromGame(tampered,'UX-000000000000'),
  'tampered gameplay must not produce a study receipt');

const html=fs.readFileSync(path.join(dirname,'study.html'),'utf8');
const js=fs.readFileSync(path.join(dirname,'study.js'),'utf8');
const pilot=fs.readFileSync(path.join(dirname,'pilot.js'),'utf8');
ok(html.includes('18 yaşında veya üzerindeyim')&&html.includes('gönüllü'),
   'adult/voluntary separate participation checkboxes');
ok(html.includes('Veri sınırı')&&html.includes('otomatik olarak sunucuya gönderilmez'),
   'research data limits visibly disclosed');
ok(html.includes('Tamamlayamama nedeni'),'dropout reason UX missing');
ok(js.includes("sessionStorage.setItem(STUDY_KEY")&&
   !js.includes('localStorage.')&&!js.includes('fetch('),
   'research data must remain tab-local without network/API requests');
ok(pilot.includes("sessionStorage.setItem(RECEIPT_KEY")&&
  pilot.includes("next-game').href='./study.html'"),
  'finished game must return to research questionnaire');

const db=dbAccess.ac(':memory:');
const server=createApp({db});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
try{
 const url='http://127.0.0.1:'+server.address().port;
 for(const [p,t] of [
  ['/pilot/study.html','text/html'],
  ['/pilot/study.js','text/javascript'],
  ['/pilot/study.css','text/css'],
  ['/pilot/study-model.js','text/javascript'],
  ['/pilot/pilot.html','text/html']
 ]){
  const response=await fetch(url+p);
  ok(response.status===200 && response.headers.get('content-type').includes(t),
    'study asset served from public candidate shell '+p);
 }
 for(const p of ['/pilot/test-study.mjs','/pilot/study-analysis.js','/pilot/test-play.mjs',
                  '/pilot/assessment.html','/pilot/server.cjs']){
   ok((await fetch(url+p)).status===404,'dev-only source unexpectedly public '+p);
 }
}finally{
 await new Promise(resolve=>server.close(resolve));
 db.kapat();
}
console.log('ok '+checks+' Stage 6 locally-isolated UX study assertions passed');
