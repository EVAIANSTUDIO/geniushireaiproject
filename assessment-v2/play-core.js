// Factual gameplay only. These new mechanics deliberately produce no personality score.
export const PLAY_VERSION='little-worlds-0.5';
export const ORDER=['control-center','discovery-lab','the-deal','team-trouble','pressure-room','social-pulse'];
export const PARTS=['Tahta','Dişli','Bayrak'];
export const GOODS=['Elma','Ekmek','Çiçek'];
export const INTERESTS=['Müzik','Bitki','Çay'];
export const MIXES=[{name:'Yeşil',pair:[0,1],color:'#99cf94'},{name:'Mor',pair:[1,2],color:'#baa0dc'},{name:'Turuncu',pair:[0,2],color:'#efb178'}];
export const INFO={
 'control-center':{title:'Control Center',goal:'Paketleri şekillerine uygun istasyona gönder.',intro:'Bir pakete dokun. Üzerindeki şekille aynı olan istasyona dokun. Paket banttan gidince yenisi gelir.',target:6,unit:'paket',verb:'Paketleri gönder'},
 'the-deal':{title:'The Deal',goal:'Müşterilerin istediği ürünleri sepete koyup teslim et.',intro:'Müşterinin balonuna bak. Raflardan istediği ürünleri seç. Sonra müşteriye dokunarak sepeti ver.',target:4,unit:'sipariş',verb:'Tezgâhı aç'},
 'team-trouble':{title:'Team Trouble',goal:'Parçaları üret, üç parçalı oyuncakları tamamla.',intro:'Alttan bir parça seç, bir ustaya dokun. Hazır olunca ustaya tekrar dokunup parçayı al. İki usta aynı anda çalışabilir.',target:3,unit:'oyuncak',verb:'Atölyeyi aç'},
 'social-pulse':{title:'Social Pulse',goal:'Misafirleri sevdikleri masalara oturt.',intro:'Bir misafire dokun. Balonundaki simgeyle aynı masaya dokun. Her masaya iki kişi oturabilir.',target:6,unit:'misafir',verb:'Bahçeyi aç'},
 'pressure-room':{title:'Pressure Room',goal:'Üç ışığı topla, parlayan çıkışa ulaş.',intro:'Karakterin yanındaki bir kareye dokunarak ilerle. Altın ışıkları topla. Kapı kırmızıysa yeşile dönmesini bekle veya başka yol dene.',target:3,unit:'ışık',verb:'Geçide gir'},
 'discovery-lab':{title:'Discovery Lab',goal:'İki rengi karıştır, bitkinin istediği rengi üret.',intro:'Bitkinin balonundaki renge bak. İki şişeden birer damla seç. Karıştırıcıya dokun. Sarı + mavi = yeşil; mavi + kırmızı = mor; sarı + kırmızı = turuncu.',target:3,unit:'bitki',verb:'Serayı aç'}
};
const copy=x=>structuredClone(x);
export class PlayRun{
 constructor(gameId,seed=1847){
  if(!INFO[gameId])throw Error('Unknown game');
  this.id=gameId;this.seed=seed>>>0;this.time=0;this.stage=0;this.events=[];this.finished=false;this.stageDone=false;this.stats={completed:0,experiments:0,inspections:0,coins:0};this.init();
 }
 init(){
  this.done=0;this.selected=null;this.message='';this.stageDone=false;this.effect=0;
  const shift=(this.seed+this.stage)%3;
  if(this.id==='control-center')this.world={parcels:Array.from({length:6},(_,i)=>({id:i,shape:(i+shift)%2,fragile:this.stage>0&&i%3===0,urgent:this.stage===2&&i%2===0,state:i<3?'waiting':'queued',checked:false})),lanes:[null,null]};
  if(this.id==='the-deal')this.world={bag:[],orders:Array.from({length:4},(_,i)=>({id:i,items:Array.from({length:this.stage===0?1:2},(_,j)=>(i+j+shift)%3),state:i<2?'waiting':'queued'}))};
  if(this.id==='team-trouble')this.world={part:0,slots:[false,false,false],workers:[{name:'Ada',state:'idle',part:null},{name:'Deniz',state:'idle',part:null}]};
  if(this.id==='social-pulse')this.world={guests:Array.from({length:6},(_,i)=>({id:i,name:['Ada','Deniz','Ege','İpek','Can','Duru'][i],interest:(i+shift)%3,state:'waiting',table:null})),tables:[[],[],[]]};
  if(this.id==='pressure-room')this.world={player:0,lights:this.stage===0?[3,9,14]:this.stage===1?[2,8,15]:[4,11,14],collected:[],gates:this.stage===0?[6,10]:this.stage===1?[5,9,10]:[2,6,9,13],exit:15,radar:false,movingUntil:0};
  if(this.id==='discovery-lab')this.world={drops:[],plants:Array.from({length:3},(_,i)=>({id:i,mix:(i+shift)%3,grown:false})),result:null,mixingUntil:0};
 }
 tick(dt){
  if(!Number.isFinite(dt)||dt<0)throw Error('Invalid elapsed time');
  this.time=Math.round((this.time+dt)*1000)/1000;
  if(this.finished||this.stageDone)return;
  const w=this.world;
  if(this.id==='control-center')for(const p of w.parcels)if(p.state==='moving'&&this.time>=p.until){p.state='delivered';w.lanes[p.shape]=null;this.completeOne();const next=w.parcels.find(x=>x.state==='queued');if(next)next.state='waiting';this.message='Paket yerine ulaştı. Sıradakini gönder.';}
  if(this.id==='team-trouble')for(const worker of w.workers)if(worker.state==='working'&&this.time>=worker.until)worker.state='ready';
  if(this.id==='discovery-lab'&&w.mixingUntil&&this.time>=w.mixingUntil){w.mixingUntil=0;const pair=[...w.drops].sort();w.result=MIXES.findIndex(m=>m.pair.every((v,i)=>v===pair[i]));const plant=w.plants.find(p=>!p.grown);if(plant&&w.result===plant.mix){plant.grown=true;this.completeOne();this.message='Bitkin büyüdü! Sıradakinin rengini üret.';}else this.message='Yeni bir karışım buldun. Bitkinin istediği renkle karşılaştır.';w.drops=[];}
 }
 completeOne(){this.done++;this.stats.completed++;this.effect++;if(this.done>=INFO[this.id].target&&this.id!=='pressure-room')this.stageDone=true;}
 gateOpen(cell){return !this.world.gates.includes(cell)||(Math.floor(this.time/1.8)+cell+this.stage)%3!==0;}
 instruction(){
  if(this.stageDone)return 'Harika! Bu bölüm tamamlandı.';
  const w=this.world;
  if(this.id==='control-center')return this.selected===null?'Bir paket seç. ○ → ○ istasyonu · □ → □ istasyonu':`Seçili paket ${w.parcels[this.selected].shape?'□':'○'}. Aynı şekilli istasyona dokun.`;
  if(this.id==='the-deal')return w.bag.length?'Sepet hazırsa istediği ürünler aynı olan müşteriye dokun.':'Müşterinin istediği ürünleri raflardan sepete koy.';
  if(this.id==='team-trouble')return w.workers.some(x=>x.state==='ready')?'Hazır parçayı almak için parlayan ustaya dokun.':`${PARTS[w.part]} seçili. Boş bir ustaya dokunarak üret.`;
  if(this.id==='social-pulse')return this.selected===null?'Bir misafir seç. Balonundaki simgeyi masayla eşleştir.':`${w.guests[this.selected].name} ${INTERESTS[w.guests[this.selected].interest].toLocaleLowerCase('tr')} masasını seviyor. O masaya dokun.`;
  if(this.id==='pressure-room')return w.collected.length===3?'Üç ışık tamam! Sağ alttaki çıkışa git.':'Yanındaki bir kareye dokun. Üç altın ışığı topla.';
  const plant=w.plants.find(p=>!p.grown);return w.mixingUntil?'Karıştırıcı çalışıyor…':`${MIXES[plant?.mix??0].name} üret: iki farklı şişeye, sonra karıştırıcıya dokun.`;
 }
 action(type,value){
  if(this.finished)return false;
  if(type==='next'){
   if(!this.stageDone)return false;
   this.events.push({at:this.time,type,value});
   if(this.stage===2){this.finished=true;return true;}this.stage++;this.init();return true;
  }
  if(this.stageDone)return false;
  const w=this.world;let valid=false;this.message='';
  if(type==='cancel'&&this.selected!==null){this.selected=null;valid=true;}
  if(this.id==='control-center'){
   if(type==='select'&&w.parcels[value]?.state==='waiting'){this.selected=value;valid=true;}
   if(type==='inspect'&&this.selected!==null){const p=w.parcels[this.selected];if(!p.checked){p.checked=true;this.stats.inspections++;this.message=p.fragile?'Kırılacak paket: koruyucu ambalaj eklendi.':'Paket sağlam; göndermeye hazır.';valid=true;}}
   if(type==='lane'&&[0,1].includes(value)&&this.selected!==null){const p=w.parcels[this.selected];if(w.lanes[value]!==null)this.message='Bu bant dolu. Paket yerine ulaşınca tekrar kullanabilirsin.';else if(p.shape!==value)this.message=`Bu paket ${p.shape?'□':'○'} istasyonuna gitmeli.`;else{p.state='moving';p.start=this.time;p.until=this.time+(p.fragile&&!p.checked?2.1:1.1);w.lanes[value]=p.id;this.selected=null;valid=true;}}
  }
  if(this.id==='the-deal'){
   if(type==='goods'&&[0,1,2].includes(value)&&w.bag.length<2){w.bag.push(value);valid=true;}
   if(type==='clear'&&w.bag.length){w.bag=[];valid=true;}
   if(type==='serve'&&w.orders[value]?.state==='waiting'){const order=w.orders[value];if([...order.items].sort().join()!==[...w.bag].sort().join())this.message='Sepetteki ürünler siparişle aynı olmalı. Sepeti boşaltıp yeniden hazırlayabilirsin.';else{order.state='served';w.bag=[];this.stats.coins+=order.items.length*3;this.completeOne();const next=w.orders.find(x=>x.state==='queued');if(next)next.state='waiting';this.message='Sipariş teslim edildi. Jetonlar kasaya!';valid=true;}}
  }
  if(this.id==='team-trouble'){
   if(type==='part'&&[0,1,2].includes(value)){w.part=value;valid=true;}
   if(type==='worker'&&w.workers[value]){const worker=w.workers[value];if(worker.state==='idle'){
    if(w.slots[w.part]||w.workers.some(x=>x.state!=='idle'&&x.part===w.part))this.message='Bu parça zaten hazır veya üretiliyor. Eksik bir parça seç.';
    else{worker.state='working';worker.part=w.part;worker.start=this.time;worker.until=this.time+1.1+value*.5+this.stage*.3;valid=true;}
   }else if(worker.state==='ready'){w.slots[worker.part]=true;worker.state='idle';worker.part=null;valid=true;if(w.slots.every(Boolean)){w.slots=[false,false,false];this.completeOne();this.message='Yeni oyuncak tamamlandı!';}}}
  }
  if(this.id==='social-pulse'){
   if(type==='guest'&&w.guests[value]?.state==='waiting'){this.selected=value;valid=true;}
   if(type==='table'&&[0,1,2].includes(value)&&this.selected!==null){const guest=w.guests[this.selected];if(w.tables[value].length===2)this.message='Bu masa doldu. İki kişilik.';else if(guest.interest!==value)this.message=`${guest.name} ${INTERESTS[guest.interest].toLocaleLowerCase('tr')} masasını arıyor. Balonundaki simgeye bak.`;else{guest.state='seated';guest.table=value;guest.start=this.time;w.tables[value].push(guest.id);this.selected=null;this.completeOne();this.message=w.tables[value].length===2?'İki arkadaş buluştu! Masa canlandı.':'Misafir yerine oturdu. Yanına bir arkadaş bul.';valid=true;}}
  }
  if(this.id==='pressure-room'){
   if(type==='radar'){w.radar=!w.radar;this.stats.inspections++;valid=true;}
   if(type==='move'&&Number.isInteger(value)&&value>=0&&value<16){const p=w.player,dx=Math.abs(value%4-p%4),dy=Math.abs(Math.floor(value/4)-Math.floor(p/4));if(dx+dy!==1)this.message='Sadece yanındaki kareye ilerleyebilirsin.';else if(this.time<w.movingUntil)this.message='Bir adım tamamlanıyor…';else if(!this.gateOpen(value))this.message='Kapı şu an kapalı. Yeşile dönmesini bekle veya başka yoldan git.';else{w.from=p;w.player=value;w.moveStart=this.time;w.movingUntil=this.time+.24;valid=true;if(w.lights.includes(value)&&!w.collected.includes(value)){w.collected.push(value);this.done=w.collected.length;this.stats.completed++;this.effect++;}if(value===w.exit){if(w.collected.length===3){this.stageDone=true;this.message='Geçidi aştın!';}else this.message='Çıkış için üç ışık da gerekli. Altın kareleri bul.';}}
   }
  }
  if(this.id==='discovery-lab'&&!w.mixingUntil){
   if(type==='drop'&&[0,1,2].includes(value)){const i=w.drops.indexOf(value);if(i>=0)w.drops.splice(i,1);else if(w.drops.length<2)w.drops.push(value);else this.message='İki damla yeter. Bir şişeye tekrar dokunarak damlayı çıkar.';valid=true;}
   if(type==='mix'&&w.drops.length===2){w.mixingUntil=this.time+.8;this.stats.experiments++;valid=true;}
  }
  if(valid)this.events.push({at:this.time,type,value});return valid;
 }
 snapshot(){return {gameId:this.id,version:PLAY_VERSION,seed:this.seed,time:this.time,stage:this.stage,done:this.done,selected:this.selected,stageDone:this.stageDone,finished:this.finished,stats:copy(this.stats),world:copy(this.world)};}
}
export function replayPlay(record){
 if(record.version!==PLAY_VERSION||!Array.isArray(record.events)||record.events.length>20000)throw Error('Invalid gameplay record');
 const run=new PlayRun(record.gameId,record.seed);
 for(const e of record.events){if(!Number.isFinite(e.at)||e.at<run.time)throw Error('Invalid event order');run.tick(e.at-run.time);if(!run.action(e.type,e.value))throw Error('Invalid action');}
 if(!Number.isFinite(record.time)||record.time<run.time)throw Error('Invalid end time');run.tick(record.time-run.time);return run;
}
