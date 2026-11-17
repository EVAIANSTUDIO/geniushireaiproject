#!/usr/bin/env node
/* MVP3 smoke/contract: deterministic playable chapters, exact replay,
   no identity, no HEXACO scoring, and only 3 publicly bundled games. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {PlayRun,MIXES,PLAY_VERSION} from './play-core.js';
import {PILOT_ORDER,PILOT_VERSION,isPilotGame,buildPilotRecord,verifyPilotRecord}
  from './pilot-model.js';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {createApp}=require('../server/app.js');
const dbAccess=require('../server/db');

const dirname=path.dirname(fileURLToPath(import.meta.url));
let checks=0;
function ok(condition,label){assert(condition,label);checks++;}

function finishStage(run) {
 const w=run.world;
 if(run.id==='control-center') {
  while(!run.stageDone){
   const parcel=w.parcels.find(p=>p.state==='waiting');
   ok(!!parcel,'waiting parcel should exist');
   ok(run.action('select',parcel.id),'select parcel');
   if(parcel.fragile)ok(run.action('inspect'),'inspect fragile parcel');
   ok(run.action('lane',parcel.shape),'send to right lane');
   run.tick(2.2);
  }
 } else if(run.id==='team-trouble') {
  while(!run.stageDone){
   ok(run.action('part',0),'pick first part');
   ok(run.action('worker',0),'start first worker');
   ok(run.action('part',1),'pick second part');
   ok(run.action('worker',1),'start second worker in parallel');
   run.tick(2.5);
   ok(run.action('worker',0),'collect first part');
   ok(run.action('worker',1),'collect second part');
   ok(run.action('part',2),'pick third part');
   ok(run.action('worker',0),'produce third part');
   run.tick(2.5);
   ok(run.action('worker',0),'finish toy');
  }
 } else {
  for(const plant of w.plants){
   for(const color of MIXES[plant.mix].pair)ok(run.action('drop',color),'select pigment');
   ok(run.action('mix'),'mix pigments');
   run.tick(1);
  }
 }
 ok(run.stageDone,'selected game chapter must be complete');
}

ok(PILOT_ORDER.length===3,'exactly three pilot games');
ok(new Set(PILOT_ORDER).size===3,'pilot IDs are unique');
ok(PILOT_ORDER.join('|')==='control-center|team-trouble|discovery-lab',
   'MVP3 order must stay product-locked');
for(const game of ['social-pulse','pressure-room','the-deal'])ok(!isPilotGame(game),
  'excluded games cannot appear as pilot entries');

for(let seed=0;seed<24;seed++)for(const gameId of PILOT_ORDER){
 const run=new PlayRun(gameId,seed);
 for(let stage=0;stage<3;stage++){
  finishStage(run);
  ok(run.action('next'),'advance or finish chapter');
 }
 ok(run.finished,'three chapters finish entire game');
 const record=buildPilotRecord(run);
 const observed=verifyPilotRecord(record);
 ok(observed.chapters===3,'three chapters in observation');
 ok(observed.completedActions===run.stats.completed,'factual total preserved');
 ok(observed.replayVerified===true,'exact replay verified');
 ok(record.pilotVersion===PILOT_VERSION,'frozen pilot version');
 ok(record.version===PLAY_VERSION,'underlying gameplay version');
 ok(record.recordKind==='factual-gameplay-only','record must be descriptive only');
 for(const field of ['traits','hexaco','personality','candidateId','email','fitScore','hireRecommendation'])
  ok(!(field in record),'record leaks personality score or identity: '+field);
 const tampered=structuredClone(record);
 tampered.events[0].type='falsified-action';
 assert.throws(()=>verifyPilotRecord(tampered));
 checks++;
 const fake=structuredClone(record);
 fake.observation.completedActions+=1;
 assert.throws(()=>verifyPilotRecord(fake));
 checks++;
}
const other=new PlayRun('the-deal');
other.finished=true;
assert.throws(()=>buildPilotRecord(other));
checks++;

const html=fs.readFileSync(path.join(dirname,'pilot.html'),'utf8');
const js=fs.readFileSync(path.join(dirname,'pilot.js'),'utf8');
ok(html.includes('Bu oyunlar kişilik, HEXACO veya işe uygunluk puanı üretmez'),
   'pilot explicitly discloses no personality inference');
ok(js.includes('sessionStorage.getItem(\'gh.mvp3.completed\')'),
   'pilot completion must use only tab-scoped storage');
ok(!js.includes('localStorage.'),'pilot must not retain gameplay in permanent local storage');
ok(!js.includes("setItem('gh.play.last."),
  'pilot must not silently save raw event recordings');
ok(js.includes('isPilotGame(id)?id:null'),
  'pilot deep link must reject all games outside selected three');
ok(html.includes('pilot-observation') && html.includes('pilot-progress'),
  'pilot summary placeholders required');

const project=path.join(dirname,'..');
const dist=path.join(project,'dist','pilot');
ok(fs.existsSync(path.join(dist,'pilot.html')),
   'root build must publish pilot');
ok(!fs.existsSync(path.join(dist,'suite.html')),
   'legacy six-game suite must NOT be published inside pilot bundle');
ok(!fs.existsSync(path.join(dist,'server.cjs')),
   'prototype dev server must NOT be published inside pilot bundle');
const db=dbAccess.ac(':memory:');
const server=createApp({db});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
try{
 const origin='http://127.0.0.1:'+server.address().port;
 for(const [route,type] of [
   ['/pilot/pilot.html','text/html'],
   ['/pilot/pilot.js','text/javascript'],
   ['/pilot/pilot-model.js','text/javascript'],
   ['/pilot/play-core.js','text/javascript'],
   ['/pilot/play-scene.js','text/javascript'],
   ['/pilot/scene.js','text/javascript'],
   ['/pilot/play.css','text/css'],
   ['/pilot/world.css','text/css'],
   ['/pilot/retro.css','text/css'],
   ['/pilot/suite.css','text/css']
 ]){
  const response=await fetch(origin+route);
  ok(response.status===200 && response.headers.get('content-type').includes(type),
    'pilot published asset missing: '+route);
 }
 for(const route of ['/pilot/assessment.html','/pilot/suite.html','/pilot/server.cjs',
                     '/pilot/test-play.mjs']){
   ok((await fetch(origin+route)).status===404,'prototype-only file publicly served: '+route);
 }
 const home=await fetch(origin+'/');
 ok(home.status===200 && (await home.text()).includes('/pilot/pilot.html'),
   'pilot link must be visible from the main landing');
}finally{
 await new Promise(resolve=>server.close(resolve));
 db.kapat();
}
console.log('ok '+checks+' MVP3 isolated play/telemetry/HTTP assertions passed');
