// Procedural 2.5D presentation. It receives visible snapshots only; no assessment logic.
export const THEMES={
 'control-center':{name:'Paket Merkezi',accent:'#6ed8cc',wall:'#b8d8d4',floor:'#cddcce'},
 'the-deal':{name:'Pazar Sokağı',accent:'#f5c46b',wall:'#e2cbb0',floor:'#dacdb6'},
 'team-trouble':{name:'Birlik Atölyesi',accent:'#ff9f8c',wall:'#d9c5be',floor:'#d7cec3'},
 'social-pulse':{name:'Buluşma Bahçesi',accent:'#c7b2ff',wall:'#c7c9df',floor:'#cbd6cf'},
 'pressure-room':{name:'Geçit İstasyonu',accent:'#84c8ee',wall:'#b7cbd9',floor:'#c1ced4'},
 'discovery-lab':{name:'Keşif Serası',accent:'#a8e5a2',wall:'#b8d4c2',floor:'#cad8c7'}
};
const rgba=(hex,a)=>{const n=parseInt(hex.slice(1),16);return `rgba(${n>>16},${n>>8&255},${n&255},${a})`;};
export class Diorama{
 constructor(host,gameId,{interactive=true}={}){
  this.host=host;this.gameId=gameId;this.theme=THEMES[gameId];this.state={active:[],world:{},phase:'preview'};this.particles=[];this.actions=[];this.frame=0;this.dead=false;this.paused=false;this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  host.classList.add('diorama');this.canvas=document.createElement('canvas');this.canvas.setAttribute('aria-label',this.theme.name+' · 2.5D oyun sahnesi');this.canvas.setAttribute('role','img');host.append(this.canvas);
  this.overlay=document.createElement('div');this.overlay.className='scene-controls';if(interactive)host.append(this.overlay);
  this.ctx=this.canvas.getContext('2d');this.resize=()=>{this.canvas.width=480;this.canvas.height=320;this.ctx.setTransform(2/3,0,0,2/3,0,0);};this.resize();
  if(interactive)this.animate(0);else this.draw(0);
 }
 setState(state){this.state=state;}
 setPaused(value){this.paused=value;this.overlay.inert=value;}
 setActions(actions){
  this.actions=actions;this.overlay.replaceChildren();
  actions.forEach(a=>{
   const b=document.createElement('button');b.className='scene-action'+(a.small?' small':'');b.style.left=a.x/720*100+'%';b.style.top=a.y/480*100+'%';b.textContent=a.text;b.setAttribute('aria-label',a.label||a.text);b.disabled=!!a.disabled;b.onclick=a.callback;this.overlay.append(b);
  });
 }
 burst(text='✓',color=this.theme.accent){
  if(this.reduced)return;this.particles.push({text,color,x:360,y:170,age:0});
  for(let i=0;i<14;i++)this.particles.push({color,x:360,y:250,vx:Math.cos(i*.9)*(.6+i%4),vy:-2-i%4,age:0});
 }
 destroy(){this.dead=true;cancelAnimationFrame(this.frame);}
 animate(now){if(this.dead)return;if(!document.hidden&&(!this.lastDraw||now-this.lastDraw>=32)){this.draw(this.paused||this.reduced?0:now/1000);this.lastDraw=now;}this.frame=requestAnimationFrame(t=>this.animate(t));}
 p(x,y,z=0){return [350+(x-y)*42,184+(x+y)*21-z*49];}
 polygon(points,color,stroke='#324e5b35'){const c=this.ctx;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=color;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke();}}
 ellipse(x,y,rx,ry,color){const c=this.ctx;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=color;c.fill();}
 line(points,color,width=2){const c=this.ctx;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke();}
 rounded(x,y,w,h,r,color){const c=this.ctx;c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill();}
 text(text,x,y,size=15,color='#35505b',weight=700){const c=this.ctx;c.font=`${weight} ${size}px system-ui`;c.textAlign='center';c.fillStyle=color;c.fillText(text,x,y);}
 cube(x,y,z,w,d,h,colors){const p=(a,b,c)=>this.p(a,b,c);const top=z+h;
  this.polygon([p(x,y,z),p(x+w,y,z),p(x+w,y,top),p(x,y,top)],colors[1]);
  this.polygon([p(x+w,y,z),p(x+w,y+d,z),p(x+w,y+d,top),p(x+w,y,top)],colors[2]);
  this.polygon([p(x,y+d,z),p(x+w,y+d,z),p(x+w,y+d,top),p(x,y+d,top)],colors[2]);
  this.polygon([p(x,y,z),p(x,y+d,z),p(x,y+d,top),p(x,y,top)],colors[1]);
  this.polygon([p(x,y,top),p(x+w,y,top),p(x+w,y+d,top),p(x,y+d,top)],colors[0]);
 }
 shadow(x,y,rx=28,ry=12){const p=this.p(x,y);const c=this.ctx;const g=c.createRadialGradient(p[0],p[1],1,p[0],p[1],rx);g.addColorStop(0,'#253e4d35');g.addColorStop(1,'#253e4d00');this.ellipse(p[0],p[1],rx,ry,g);}
 plant(x,y,scale=1){const [px,py]=this.p(x,y);this.shadow(x,y);this.ellipse(px,py-9,13*scale,7*scale,'#ad775e');this.rounded(px-10*scale,py-29*scale,20*scale,22*scale,5,'#cd9575');this.ellipse(px,py-29*scale,11*scale,5*scale,'#93694e');
  for(let i=0;i<6;i++){const angle=i*1.08;this.line([[px,py-28*scale],[px+Math.cos(angle)*14*scale,py-(44+Math.sin(angle)*12)*scale]],'#4a957b',3*scale);this.ellipse(px+Math.cos(angle)*14*scale,py-(44+Math.sin(angle)*12)*scale,8*scale,12*scale,i%2?'#6eb88c':'#8bcc9b');}}
 person(x,y,color,name,time,index=0){const [px,py]=this.p(x,y);const bob=Math.sin(time*2+index)*1.2;this.shadow(x,y,30,12);this.ellipse(px-7,py-3,9,5,'#43596a');this.ellipse(px+8,py-3,9,5,'#43596a');
  const c=this.ctx,g=c.createLinearGradient(px-18,py-58,px+18,py);g.addColorStop(0,color);g.addColorStop(1,rgba(color,.75));this.rounded(px-18,py-52+bob,36,42,15,g);this.ellipse(px-19,py-32+bob,7,12,color);this.ellipse(px+19,py-32+bob,7,12,color);this.ellipse(px,py-65+bob,20,21,'#edb993');this.ellipse(px-3,py-76+bob,19,12,index%2?'#655356':'#4c5962');this.rounded(px-19,py-75+bob,8,15,4,index%2?'#655356':'#4c5962');this.ellipse(px-6,py-64+bob,2,3,'#3c414c');this.ellipse(px+7,py-64+bob,2,3,'#3c414c');this.ellipse(px-12,py-57+bob,4,2,'#e99d87');this.ellipse(px+13,py-57+bob,4,2,'#e99d87');this.line([[px-4,py-55+bob],[px,py-53+bob],[px+4,py-55+bob]],'#b97765',1.5);if(name)this.text(name,px,py+19,12,'#4c6268');
 }
 table(x,y,w=1.5,d=.9,color='#ecd2aa'){for(const [a,b]of [[0,0],[w-.12,0],[0,d-.12],[w-.12,d-.12]])this.cube(x+a,y+b,0,.12,.12,.92,['#bda286','#ad8f73','#927e67']);this.cube(x,y,.88,w,d,.14,[color,'#c7a885','#aa8b70']);}
 parcel(x,y,z=.2,color='#edc898',symbol=''){this.shadow(x,y,24,10);this.cube(x,y,z,.6,.55,.48,[color,'#caa273','#b7895f']);this.cube(x+.26,y,z+.48,.08,.55,.012,['#ffe5b7','#ffe5b7','#ffe5b7']);const p=this.p(x+.33,y+.33,z+.52);if(symbol)this.text(symbol,p[0],p[1]+4,16,'#805e44');}
 mug(x,y,z=.99,color='#f2f2e7'){const p=this.p(x,y,z);this.rounded(p[0]-7,p[1]-10,14,16,4,color);this.ellipse(p[0],p[1]-10,7,3,'#c2ad96');this.ellipse(p[0]+9,p[1]-3,4,6,color);}
 coin(x,y,z=.2){const p=this.p(x,y,z);this.ellipse(p[0],p[1],9,5,'#b77d37');this.ellipse(p[0],p[1]-3,9,5,'#f4c75b');this.ellipse(p[0],p[1]-4,5,2,'#ffe5a1');}
 sign(x,y,z,label,color=this.theme.accent){const p=this.p(x,y,z);this.rounded(p[0]-27,p[1]-16,54,29,9,color);this.text(label,p[0],p[1]+4,14,'#304e58');}
 machine(x,y,color,label,time){this.shadow(x+.7,y+.5,40,15);this.cube(x,y,0,1.3,.8,1.5,[color,'#668a94','#557380']);const p=this.p(x+.65,y+.82,1.05);this.rounded(p[0]-19,p[1]-16,38,27,5,'#254455');this.rounded(p[0]-14,p[1]-11,28,17,3,'#b5ece0');for(let i=0;i<3;i++)this.rounded(p[0]-11+i*8,p[1]-2-(Math.sin(time*3+i)*3),4,6,1,'#4daaa3');this.text(label,p[0],p[1]+28,11,'#e9f3e7');const q=this.p(x+.4,y+.4,1.6);this.ellipse(q[0],q[1],9,5,this.theme.accent);}
 room(time){const c=this.ctx,t=this.theme;
  const bg=c.createLinearGradient(0,0,720,480);bg.addColorStop(0,'#213744');bg.addColorStop(1,'#142935');c.fillStyle=bg;c.fillRect(0,0,720,480);
  const glow=c.createRadialGradient(360,220,20,360,220,330);glow.addColorStop(0,rgba(t.accent,.18));glow.addColorStop(1,'#172a3500');c.fillStyle=glow;c.fillRect(0,0,720,480);
  for(let i=0;i<18;i++)this.ellipse(80+(i*113)%570,35+(i*67)%375,1.3,1.3,'#d1e8de25');
  this.ellipse(365,409,239,27,'#06171e55');this.cube(0,0,-.35,6,5,.35,[t.floor,'#839d96','#667f7d']);
  this.polygon([this.p(0,0),this.p(6,0),this.p(6,0,2.7),this.p(0,0,2.7)],t.wall);
  this.polygon([this.p(0,0),this.p(0,5),this.p(0,5,2.7),this.p(0,0,2.7)],'#93b4ad');
  this.line([this.p(0,5,2.7),this.p(0,0,2.7),this.p(6,0,2.7)],'#e6ede1',6);
  for(let i=1;i<6;i++)this.line([this.p(i,0),this.p(i,5)],'#a2b6a845',1);
  for(let i=1;i<5;i++)this.line([this.p(0,i),this.p(6,i)],'#a2b6a845',1);
  this.line([this.p(0,5,.1),this.p(0,0,.1),this.p(6,0,.1)],'#6d938e',5);
  this.polygon([this.p(1,0,1.25),this.p(2.5,0,1.25),this.p(2.5,0,2.3),this.p(1,0,2.3)],'#577f8a');
  this.polygon([this.p(1.1,0,1.35),this.p(2.4,0,1.35),this.p(2.4,0,2.2),this.p(1.1,0,2.2)],'#c5e8db');
  this.line([this.p(1.75,0,1.3),this.p(1.75,0,2.25)],'#f1eddd',4);
  this.line([this.p(1.05,0,1.76),this.p(2.45,0,1.76)],'#f1eddd',4);
  this.cube(.1,2.5,1.5,.4,1.7,.08,['#d9b594','#b89578','#a1836d']);
  for(let i=0;i<5;i++)this.cube(.12,2.6+i*.25,1.58,.3,.16,.3+(i%2)*.08,['#e5d0a7',i%2?'#a97971':'#637d8d','#507274']);
  this.plant(5.3,.5,.85);this.plant(.6,4.2,1);
  if(this.gameId==='the-deal'){
   for(let i=0;i<8;i++)this.polygon([this.p(2.9+i*.3,0,2.55),this.p(3.2+i*.3,0,2.55),this.p(3.2+i*.3,.7,2.4),this.p(2.9+i*.3,.7,2.4)],i%2?'#f1d8a1':'#be7e6e');
   this.sign(4.1,0,1.9,'PAZAR','#ecd098');
  }
  if(this.gameId==='discovery-lab'){
   for(let i=0;i<4;i++){const q=this.p(3.6+i*.4,0,1.6);this.rounded(q[0]-6,q[1]-15,12,20,3,['#9ec9dc','#b8a8d4','#c5dc9f','#d6bb8c'][i]);}
   this.plant(5.3,1.25,.65);this.plant(.6,1.6,.6);
   this.line([this.p(0,0,2.1),this.p(6,0,2.1)],'#749f8d',2);
  }
  if(this.gameId==='pressure-room'){
   this.line([this.p(.3,0,1.4),this.p(5.5,0,1.4)],'#657e8e',6);
   for(let i=0;i<7;i++)this.cube(3+i*.35,.1,.01,.16,.5,.01,['#e6c979','#a79262','#a79262']);
   this.sign(4.4,0,2,'GEÇİT','#adced6');
  }
  if(this.gameId==='social-pulse'){
   for(let i=0;i<5;i++){const q=this.p(3.2+i*.5,0,2.2);this.ellipse(q[0],q[1]+i%2*5,5,7,['#e9c886','#c3b4de','#9fc7b0'][i%3]);}
   this.line([this.p(2.9,0,2.35),this.p(5.7,0,2.35)],'#5f8183',1);
   this.plant(5.4,2.7,.7);
  }
  const l=this.p(3,2,3.65);this.line([[l[0],l[1]-20],[l[0],l[1]+17]],'#56717a',2);this.ellipse(l[0],l[1]+20,24,7,'#ffe3a7');this.rounded(l[0]-24,l[1]+6,48,13,7,'#657c7c');
  const lamp=c.createRadialGradient(l[0],l[1]+26,0,l[0],l[1]+26,110);lamp.addColorStop(0,'#ffe5a71e');lamp.addColorStop(1,'#ffe5a700');this.ellipse(l[0],l[1]+28,110,100,lamp);
 }
 draw(time){const c=this.ctx;c.clearRect(0,0,720,480);this.room(time);const task=this.state.active?.find(t=>t.state==='inbox')||this.state.active?.at(-1);
  if(this.gameId==='control-center')this.control(time);
  if(this.gameId==='the-deal')this.market(task,time);
  if(this.gameId==='team-trouble')this.team(task,time);
  if(this.gameId==='social-pulse')this.social(task,time);
  if(this.gameId==='pressure-room')this.pressure(task,time);
  if(this.gameId==='discovery-lab')this.lab(task,time);
  if(task?.kind==='baseline'){const p=this.p(3.1,2.5,1.25);this.ellipse(p[0],p[1],19+Math.sin(time*4)*2,10,'#fff1b8');this.ellipse(p[0],p[1]-5,13,9,'#ffdf75');}
  this.particles=this.particles.filter(p=>p.age<80);for(const p of this.particles){if(!this.paused)p.age++;c.globalAlpha=Math.max(0,1-p.age/80);if(p.text){this.text(p.text,p.x,p.y-p.age*.65,25,'#fff4d4');}else{p.x+=p.vx;p.y+=p.vy;p.vy+=.055;this.rounded(p.x,p.y,5,5,2,p.color);}c.globalAlpha=1;}
 }
 control(time){
  this.cube(1.3,1.1,.02,2.4,.55,.22,['#8fadb0','#6b8589','#506e77']);for(let i=0;i<6;i++)this.line([this.p(1.5+i*.37,1.1,.25),this.p(1.5+i*.37,1.65,.25)],'#c3d4c9',2);
  this.table(1.3,2.9,1.5,.85,'#f3d4a5');this.table(3.3,1.3,1.5,.85,'#bde4dd');this.machine(4.6,2.7,'#aac8d0','B',time);
  this.sign(2,3.3,1.2,'GELEN','#f7d390');this.sign(4,1.5,1.25,'A','#91dccb');
  const active=this.state.active||[];for(const [i,t]of active.filter(t=>!['done','expired'].includes(t.state)).entries()){
   const lane=t.state==='inbox'?'inbox':t.laneChosen;const pos=lane==='A'?[3.4+(i%3)*.38,1.4]:lane==='B'?[4.7+(i%2)*.3,2.7]:[1.4+(i%3)*.38,3];this.parcel(...pos,1.04,t.priority==='urgent'?'#efaa91':'#e9d4aa',t.kind==='circle'?'○':'□');
  }this.person(2.7,1.2,'#edb77d','Ada',time);this.person(4.4,4.1,'#96c4bc','Sen',time,1);
 }
 market(task,time){
  this.table(2.5,1.5,2.1,1.2,'#f0d79b');this.parcel(3.05,1.75,1.02,'#e9b38a','✦');this.mug(4.2,1.7);this.person(2.9,.7,'#a7c4bb',task?.actor||'Ada',time);this.person(2.2,3.6,'#edba80','Sen',time,1);
  const n=task?.context?.total||10,a=task?.allocation??5;
  this.cube(1.3,3.5,0,.85,.65,.4,['#93b8b0','#76988f','#567b77']);this.cube(4.3,2.7,0,.85,.65,.4,['#ecb88c','#c99670','#a7795d']);
  for(let i=0;i<Math.min(a,12);i++)this.coin(1.4+(i%3)*.21,3.65+Math.floor(i/3)*.1,.48+(i%2)*.05);
  for(let i=0;i<Math.min(n-a,12);i++)this.coin(4.45+(i%3)*.21,2.9+Math.floor(i/3)*.1,.48+(i%2)*.05);
  this.sign(1.8,3.9,.8,'SEN');this.sign(4.8,3.15,.8,'EKİP','#a8dace');
  this.cube(.8,.7,0,1,.6,1.5,['#ead3ad','#bda38c','#9c8876']);this.parcel(1,.8,1.5,'#e7c795');
 }
 team(task,time){
  this.table(2.2,1.2,2.6,1.4,'#e3bfa1');for(let i=0;i<5;i++)this.parcel(2.4+i*.4,1.5+(i%2)*.5,1.05,i%2?'#a8d5c7':'#eeb39a','');
  this.machine(4.5,3.1,'#b9cbc5','İŞ',time);this.person(1.8,1.2,'#eaaa91','Ada',time);this.person(3.8,.8,'#b1bce0','Deniz',time,1);this.person(2.3,3.8,'#9bcab5','Sen',time,2);
  const p=this.p(3.5,1.8,2);this.rounded(p[0]-28,p[1]-19,56,27,10,'#fff4e3');this.text(task?.actor?.slice(0,1)||'…',p[0],p[1],16,'#69808a');
 }
 social(task,time){
  this.cube(.9,1.2,.02,4.3,3,.04,['#b5c8b0','#a4b79f','#97aa96']);this.table(2.4,1.6,1.7,1.2,'#d9c5ea');this.mug(2.8,1.9,1.02,'#ebc887');this.mug(3.6,2.3,1.02,'#a2cfc7');
  this.person(2.1,1.2,'#bbaddf','Ada',time);this.person(4.3,2,'#e6b887','Deniz',time,1);this.person(2.8,3.6,'#94c8ba','Sen',time,2);this.table(4.5,3.5,.7,.7,'#e5d8b3');this.mug(4.8,3.8);this.plant(5.4,4.1,.75);
  const p=this.p(3.4,1.9,2.1);this.rounded(p[0]-27,p[1]-18,54,30,12,'#fff4e4');this.text('•••',p[0],p[1]+2,17,'#ac95cf');
 }
 pressure(task,time){
  this.cube(1.3,1.4,.01,3.6,2.8,.05,['#a0b6bc','#899fa9','#79919a']);
  for(let i=0;i<2;i++){const x=1.6+i*2.1;this.cube(x,1,0,.24,.3,1.85,['#94b8c5','#6c939f','#567e8e']);this.cube(x+1.05,1,0,.24,.3,1.85,['#94b8c5','#6c939f','#567e8e']);this.cube(x,1,1.85,1.29,.3,.25,[i?'#efc689':'#9ed6cb','#679aa6','#557f8c']);const p=this.p(x+.65,1.1,1.25);this.ellipse(p[0],p[1],24,32,i?'#f0ca8940':'#9be4d040');this.text(i?'50%':'100%',p[0],p[1]+4,12,'#426574');}
  this.machine(4.4,3.2,'#b7c9d5','VERİ',time);this.person(2.9,3.9,'#a6c5ce','Sen',time);this.person(.9,2.6,'#d2b5bb',task?.actor||'Ege',time,1);
 }
 lab(task,time){
  this.table(2.2,1.5,2.4,1.4,'#c7dab7');this.machine(4.5,3.1,'#accabe','DENEY',time);this.person(1.9,1.2,'#bad5a8','Ada',time);this.person(2.7,3.9,'#a9c8bd','Sen',time,1);
  const p=this.p(3.35,2.05,1.5),material=task?.material||0,motif=task?.motif||0;
  const colors=['#a0dae9','#edc79a','#bdc7db','#c3a8e1'];const g=this.ctx.createRadialGradient(p[0]-6,p[1]-7,2,p[0],p[1],35);g.addColorStop(0,'#ffffff');g.addColorStop(.3,colors[material]);g.addColorStop(1,rgba(colors[material],.15));this.ellipse(p[0],p[1]+24,34,10,'#6e967c45');this.ellipse(p[0],p[1]+Math.sin(time*2)*4,28,28,g);
  if(motif===0)this.ellipse(p[0],p[1],16,7,'#fff6d655');else if(motif===1){for(let i=0;i<3;i++)this.line([[p[0]-15,p[1]-7+i*7],[p[0]-5,p[1]-12+i*7],[p[0]+7,p[1]-3+i*7],[p[0]+17,p[1]-8+i*7]],'#fffbe4',2);}else{this.text('✦',p[0],p[1]+10,32,'#fff8d8');}
  if(task?.outcome){for(let i=0;i<7;i++){const angle=time*.7+i*Math.PI/3.5;this.ellipse(p[0]+Math.cos(angle)*43,p[1]+Math.sin(angle)*19,3,3,'#f7e9a9');}}
  for(let i=0;i<4;i++){const q=this.p(1.9+i*.57,2.9,1.02);this.rounded(q[0]-8,q[1]-13,16,22,5,colors[i]);this.ellipse(q[0],q[1]-13,8,4,'#f0e7cf');}
 }
}
let audio=null,enabled=true;
export function setSound(value){enabled=value;}
export function feedback(kind='tap'){
 if(!enabled)return;
 try{
  audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();
  const now=audio.currentTime,notes=kind==='finish'?[523,659,784]:kind==='test'?[392,587]:kind==='complete'?[440,660]:[350];
  notes.forEach((frequency,i)=>{const osc=audio.createOscillator(),gain=audio.createGain();osc.type='sine';osc.frequency.value=frequency;gain.gain.setValueAtTime(0,now+i*.055);gain.gain.linearRampToValueAtTime(.035,now+i*.055+.008);gain.gain.exponentialRampToValueAtTime(.001,now+i*.055+.15);osc.connect(gain);gain.connect(audio.destination);osc.start(now+i*.055);osc.stop(now+i*.055+.16);});
 }catch{/* Visual controls remain usable when audio is unavailable. */}
}
