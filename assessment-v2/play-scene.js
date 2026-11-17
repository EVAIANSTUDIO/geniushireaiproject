import {Diorama} from './scene.js';
import {MIXES} from './play-core.js';
export const SYMBOLS={goods:['🍎','🥖','🌷'],parts:['▰','⚙','⚑'],interests:['♫','❧','☕'],drops:['#f1d568','#83bfe0','#e99895']};
export class PlayScene{
 constructor(host,gameId){const scene=new Diorama(host,gameId);scene.baseDraw=scene.draw.bind(scene);scene.draw=PlayScene.prototype.draw.bind(scene);scene.bubble=PlayScene.prototype.bubble.bind(scene);scene.point=PlayScene.prototype.point.bind(scene);return scene;}
 draw(time){
  if(!this.state?.world?.gameplay){this.baseDraw(time);return;}
  const s=this.state,w=s.world;this.ctx.clearRect(0,0,720,480);this.room(time);
  if(this.gameId==='control-center'){
   for(let lane=0;lane<2;lane++){this.table(3.2+lane*1.8,1.2+lane*.4,1.3,.8,lane?'#cbbce5':'#aedcce');this.sign(3.8+lane*1.8,1.55+lane*.4,1.4,lane?'□':'○');}
   for(const p of w.parcels){if(p.state==='waiting'){const x=1+p.id%3*1.25,y=3.7;const floor=this.p(x+.3,y+.25);if(s.selected===p.id)this.ellipse(floor[0],floor[1],30,14,'#f8d89477');this.parcel(x,y,.25,p.urgent?'#eba890':'#edc898',p.shape?'□':'○');const label=this.p(x+.3,y+.25,.95);this.text(String(p.id+1),label[0],label[1],13,'#805e44');if(p.checked)this.sign(x+.3,y+.25,1.12,'✓','#a3d6b2');if(p.fragile){const q=this.p(x+.3,y+.2,.85);this.text('!',q[0]+13,q[1],18,'#b4705c');}}
    if(p.state==='moving'){const t=Math.min(1,(s.time-p.start)/(p.until-p.start)),x=(1+p.id%3*1.25)*(1-t)+(3.5+p.shape*1.8)*t,y=3.7*(1-t)+(1.5+p.shape*.4)*t;this.parcel(x,y,.3+t*.7,'#edc898',p.shape?'□':'○');}}
   this.person(.8,1.5,'#a8cfc1','Ada',time);this.machine(5.1,3.2,'#aac8d0','TESLİM',time);
  }
  if(this.gameId==='the-deal'){
   this.table(1.2,3.2,3.5,.75,'#f0d79b');SYMBOLS.goods.forEach((symbol,i)=>{const q=this.p(1.5+i*1.1,3.6,1.13);this.text(symbol,q[0],q[1],32);});
   w.orders.filter(o=>o.state==='waiting').forEach((o,i)=>{const x=2+i*2;this.person(x,1.6,i?'#c9b5dc':'#a9ccba',['Ada','Deniz','Ege','İpek'][o.id],time,i);this.bubble(x,1.6,2.35,o.items.map(v=>SYMBOLS.goods[v]).join(' '));});
   this.cube(4.7,3.5,0,.7,.6,.5,['#d8b98d','#b6926a','#957450']);for(let i=0;i<Math.min(s.stats.coins,18);i++)this.coin(4.8+i%3*.16,3.6+Math.floor(i/3)*.08,.6);
   this.cube(2.7,4.4,.01,.9,.6,.35,['#d1b68c','#a98f69','#897752']);const basket=this.p(3.15,4.7,.55);this.text(w.bag.map(v=>SYMBOLS.goods[v]).join(' '),basket[0],basket[1],24);
  }
  if(this.gameId==='team-trouble'){
   this.table(2,3.1,2.8,.85,'#e3bfa1');for(let i=0;i<3;i++){const q=this.p(2.4+i*.8,3.55,1.08);this.rounded(q[0]-16,q[1]-16,32,28,4,w.slots[i]?'#a8d5b0':'#a4947e');this.text(w.slots[i]?SYMBOLS.parts[i]:'·',q[0],q[1]+5,25,'#355c55');}
   w.workers.forEach((worker,i)=>{const x=1.7+i*2.4;this.table(x,1.25,1.4,.8);this.person(x+.3,.85,i?'#b7bce0':'#e9ad8d',worker.name,time,i);if(worker.state!=='idle'){const q=this.p(x+.7,1.6,1.15);this.text(SYMBOLS.parts[worker.part],q[0],q[1],31);if(worker.state==='working'){const t=Math.min(1,(s.time-worker.start)/(worker.until-worker.start));this.rounded(q[0]-25,q[1]+12,50,8,2,'#476461');this.rounded(q[0]-25,q[1]+12,50*t,8,2,'#f3d88f');}else this.sign(x+.7,1.6,1.8,'✓','#afe0b7');}});
   this.machine(5,3.2,'#b9cbc5','OYUNCAK',time);
   for(let i=0;i<s.done;i++){const x=4.7-i*.65,y=4.5;this.cube(x,y,.05,.55,.4,.4,['#efc78d','#c9a072','#a77f61']);const q=this.p(x+.3,y+.2,.48);this.line([[q[0],q[1]],[q[0],q[1]-20]],'#577f73',3);this.polygon([[q[0],q[1]-20],[q[0]+16,q[1]-15],[q[0],q[1]-10]],['#bca4d5','#97cbb1','#e0a78f'][i]);}
  }
  if(this.gameId==='social-pulse'){
   for(let i=0;i<3;i++){const x=1.2+i*1.6;this.table(x,1.2,1.05,.85,['#c6b9e3','#b9d9b8','#e3c6a7'][i]);this.sign(x+.5,1.6,1.45,SYMBOLS.interests[i]);if(w.tables[i].length===2){const q=this.p(x+.5,1.6,1.95);this.text('✦',q[0],q[1]+Math.sin(time*2+i)*4,24,'#ffe4a1');}}
   for(const guest of w.guests){const waiting=guest.state==='waiting',slot=waiting ? guest.id : w.tables[guest.table].indexOf(guest.id);let x=waiting ? 0.8+guest.id%3*1.65 : 1.1+guest.table*1.6+slot*.75,y=waiting ? 3.25+Math.floor(guest.id/3)*1.1 : 2.25;if(!waiting&&s.time-guest.start<.4){const t=(s.time-guest.start)/.4;x=(.8+guest.id%3*1.65)*(1-t)+x*t;y=(3.25+Math.floor(guest.id/3)*1.1)*(1-t)+y*t;}
    this.person(x,y,['#a7cdb9','#e0b995','#b9b0dc'][guest.interest],guest.name,time,guest.id);if(waiting)this.bubble(x,y,1.9,SYMBOLS.interests[guest.interest]);}
  }
  if(this.gameId==='pressure-room'){
   for(let cell=0;cell<16;cell++){const x=.75+cell%4*1.25,y=.55+Math.floor(cell/4)*1.03;const gate=w.gates.includes(cell),open=!gate||(Math.floor(s.time/1.8)+cell+s.stage)%3!==0;this.cube(x,y,.01,1.06,.85,.12,[cell===w.exit?'#9bd5b4':gate?open?'#a5cfaf':'#cb9290':'#c2d0cb','#8caba4','#74938e']);const q=this.p(x+.53,y+.42,.23);if(w.lights.includes(cell)&&!w.collected.includes(cell)){this.ellipse(q[0],q[1]-8,10+Math.sin(time*4)*2,10,'#f2d37e');this.text('✦',q[0],q[1]-2,18,'#fff5cb');}if(cell===w.exit)this.text('↗',q[0],q[1]+2,24,'#3e7d60');if(gate)this.text(open?'•':'×',q[0],q[1]+3,20,open?'#508d64':'#994f52');}
   let cell=w.player,x=.75+cell%4*1.25+.53,y=.55+Math.floor(cell/4)*1.03+.42;if(w.movingUntil>s.time){const t=(s.time-w.moveStart)/.24;x=(.75+w.from%4*1.25+.53)*(1-t)+x*t;y=(.55+Math.floor(w.from/4)*1.03+.42)*(1-t)+y*t;}this.person(x,y,'#ecbb83','',time);
  }
  if(this.gameId==='discovery-lab'){
   this.table(1.2,3.3,2.8,.75,'#c7dab7');for(let i=0;i<3;i++){const q=this.p(1.6+i*.95,3.7,1.1);this.rounded(q[0]-12,q[1]-31,24,33,5,SYMBOLS.drops[i]);this.rounded(q[0]-8,q[1]-37,16,9,2,'#e5e6c4');}
   w.plants.forEach((plant,i)=>{const x=1.4+i*1.55,y=1.3,q=this.p(x,y,.2);this.cube(x-.15,y-.15,.01,.55,.45,.45,['#c99b78','#b28161','#966a50']);this.line([[q[0],q[1]-20],[q[0],q[1]-(plant.grown?90:43)]],'#609a74',5);this.ellipse(q[0]-10,q[1]-38,12,6,'#91c89b');if(plant.grown){const fy=q[1]-90;for(let j=0;j<6;j++)this.ellipse(q[0]+Math.cos(j*1.05)*12,fy+Math.sin(j*1.05)*12,10,10,MIXES[plant.mix].color);this.ellipse(q[0],fy,9,9,'#f6e2a3');}else{this.bubble(x,y,1.75,'●',MIXES[plant.mix].color);}});
   this.machine(4.7,3.2,'#accabe','KARIŞTIR',time);if(w.result!==null){const q=this.p(4.8,3.4,1.9);this.ellipse(q[0],q[1]+Math.sin(time*3)*4,15,15,MIXES[w.result]?.color||'#dbc6a1');}
   w.drops.forEach((drop,i)=>{const q=this.p(4.6+i*.45,3.3,2);this.ellipse(q[0],q[1]+Math.sin(time*4+i)*4,9,12,SYMBOLS.drops[drop]);});
  }
  this.particles=this.particles.filter(p=>p.age<70);for(const p of this.particles){if(!this.paused)p.age++;this.ctx.globalAlpha=1-p.age/70;if(p.text)this.text(p.text,p.x,p.y-p.age*.8,26,'#fff1bd');else{p.x+=p.vx;p.y+=p.vy;p.vy+=.055;this.rounded(p.x,p.y,5,5,2,p.color);}this.ctx.globalAlpha=1;}
 }
 bubble(x,y,z,text,color='#fff2d9'){const q=this.p(x,y,z);this.rounded(q[0]-34,q[1]-22,68,32,9,color);this.text(text,q[0],q[1]+1,21,'#496354');}
 point(x,y,z=0){const p=this.p(x,y,z);return {x:p[0],y:p[1]};}
}
