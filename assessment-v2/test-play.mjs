import assert from 'node:assert/strict';
import {PlayRun,ORDER,MIXES,PLAY_VERSION,replayPlay} from './play-core.js';
function solveStage(r){
 const w=r.world;
 if(r.id==='control-center')while(!r.stageDone){const p=w.parcels.find(p=>p.state==='waiting');assert(r.action('select',p.id));if(p.fragile)assert(r.action('inspect'));assert(r.action('lane',p.shape));r.tick(2.2);}
 if(r.id==='the-deal')while(!r.stageDone){const o=w.orders.find(o=>o.state==='waiting');o.items.forEach(i=>assert(r.action('goods',i)));assert(r.action('serve',o.id));}
 if(r.id==='team-trouble')while(!r.stageDone){assert(r.action('part',0));assert(r.action('worker',0));assert(r.action('part',1));assert(r.action('worker',1));r.tick(2.5);assert(r.action('worker',0));assert(r.action('worker',1));assert(r.action('part',2));assert(r.action('worker',0));r.tick(2.5);assert(r.action('worker',0));}
 if(r.id==='social-pulse')for(const g of w.guests){assert(r.action('guest',g.id));assert(r.action('table',g.interest));}
 if(r.id==='pressure-room'){
  // Visit each row in a snake; every light is reachable and exit remains repeatable.
  for(const to of [1,2,3,7,6,5,4,8,9,10,11,15,14,13,12,13,14,15]){if(r.stageDone)break;let attempts=0;while(!r.action('move',to)){r.tick(.3);assert(++attempts<30);}r.tick(.3);}
 }
 if(r.id==='discovery-lab')for(const p of w.plants){MIXES[p.mix].pair.forEach(i=>assert(r.action('drop',i)));assert(r.action('mix'));r.tick(1);}
 assert(r.stageDone,r.id+' stage completion');
}
for(let seed=0;seed<24;seed++)for(const gameId of ORDER){
 const r=new PlayRun(gameId,seed);
 for(let stage=0;stage<3;stage++){solveStage(r);assert(r.action('next'));}
 assert(r.finished);assert(!r.action('next'));assert.equal(r.stats.completed,gameId==='pressure-room'?9:{'control-center':18,'the-deal':12,'team-trouble':9,'social-pulse':18,'discovery-lab':9}[gameId]);
 const recording={version:PLAY_VERSION,gameId,seed,time:r.time,events:r.events};assert.deepEqual(replayPlay(recording).snapshot(),r.snapshot());
}
const shop=new PlayRun('the-deal',0);assert(shop.action('goods',2));assert(!shop.action('serve',0));assert.equal(shop.done,0);assert(shop.action('clear'));assert.equal(shop.world.bag.length,0);
const social=new PlayRun('social-pulse');assert(social.action('guest',0));assert(social.action('cancel'));assert.equal(social.selected,null);assert.equal(social.done,0);assert.deepEqual(replayPlay({version:PLAY_VERSION,gameId:social.id,seed:social.seed,time:social.time,events:social.events}).snapshot(),social.snapshot());
const team=new PlayRun('team-trouble');assert(team.action('worker',0));assert(!team.action('worker',0));assert(!team.action('worker',1));team.tick(2);assert(team.action('worker',0));assert(team.world.slots[0]);
const lab=new PlayRun('discovery-lab',0);lab.action('drop',0);lab.action('drop',2);lab.action('mix');assert(!lab.action('drop',1));lab.tick(1);assert.equal(lab.done,0);assert.deepEqual(lab.world.drops,[]);lab.action('drop',0);lab.action('drop',1);lab.action('mix');lab.tick(1);assert.equal(lab.done,1);
assert.throws(()=>replayPlay({version:'old',events:[]}));assert.throws(()=>replayPlay({version:PLAY_VERSION,gameId:'the-deal',time:0,events:[{at:-1,type:'goods',value:0}]}));
console.log('playable worlds: 144 full three-stage games, exact replay, recoverable mistakes, parallel work and experiments passed');
