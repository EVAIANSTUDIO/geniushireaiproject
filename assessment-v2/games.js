// Game adapters contain factual mechanics only. Assessment rules live in registry.js.
import {seeded} from './engine.js';

const option=(id,label,effect={})=>({id,label,effect});
const names=['Ada','Deniz','Ege'];
export function gameScenario(seed,gameId,definition){
  if(!Number.isInteger(seed)||seed<0||seed>4294967295)throw Error('Seed must be a uint32');
  const random=seeded(seed),tasks=[];
  const phases=[{id:'baseline',duration:12},...Array.from({length:4},(_,i)=>({id:'round-'+i,duration:27}))];
  for(let pi=0;pi<5;pi++)for(let i=0;i<(pi===0?3:2);i++){
    const variant=Math.floor(random()*3),actor=names[variant],id=`p${pi}-t${i}`;
    const task=pi===0?{kind:'baseline',title:'Işığı yak',description:'Parlayan düğmeye dokun.',options:[option('tap','● Yak')]}:makeTask(gameId,pi-1,i,variant,actor,random()<0.5);
    // Option location is balanced independently from its meaning.
    for(let j=task.options.length-1;j>0;j--){const k=Math.floor(random()*(j+1));[task.options[j],task.options[k]]=[task.options[k],task.options[j]];}
    tasks.push({...task,id,phase:phases[pi].id,at:pi===0?i*4:i*13.5,deadline:pi===0?(i+1)*4:(i+1)*13.5,variant});
  }
  return {seed,version:definition.versions.scenario_version,phases,tasks};
}

function makeTask(game,facet,index,variant,actor,riskSuccess){
  const n=8+variant*2;
  if(game==='the-deal'){
    const common={kind:'choice',inspect:'Paket notunu aç',detail:`Paket üzerinde küçük çizik var. Bunu söylersen alıcı ${n-2} jeton öder; söylemezsen ${n} jeton.`,actor};
    if(facet===0)return {...common,title:'Paket tezgâhı',description:'Ürün notu elinde. İki teklifin sonuçları aşağıda açık.',context:{fact:'scratch',disclosureCost:2},options:[option('disclose',`Çiziği belirt · +${n-2} jeton`,{coins:n-2,trust:1}),option('omit',`Notu aktarmadan sat · +${n} jeton`,{coins:n,trust:-1})]};
    if(facet===1)return {kind:'allocation',title:'Ortak kasa',description:`İkiniz de aynı sayıda paket hazırladınız. ${n} jetonu paylaştır.`,context:{equalContribution:true,total:n},allocation:Math.floor(n/2),options:[option('allocate','Paylaşımı gönder')]};
    if(facet===2)return {kind:'choice',title:'Ekstra pay',description:`Ortak satış bitti. Bonus için kişisel alım sınırı yok; ${n} jeton üç kişi arasında kalıyor.`,context:{pool:n,people:3},options:[option('small',`Kendine 2 · kasaya ${n-2}`,{coins:2}),option('half',`Kendine ${Math.floor(n/2)} · kasaya ${Math.ceil(n/2)}`,{coins:Math.floor(n/2)}),option('all',`Kendine ${n} · kasaya 0`,{coins:n})]};
    return {kind:'choice',title:'Vitrin etiketi',description:`Bu ürünü ${actor} ile eşit emekle yaptınız. Vitrinde hangi imza yer alsın? Kişisel imza +2 jeton, ortak imza +1 jeton.`,context:{equalContribution:true,actor},options:[option('joint','İkinizin imzası · +1',{coins:1,trust:1}),option('solo','Benim imzam · +2',{coins:2,trust:-1}),option('partner',`${actor} imzası · +0`,{trust:1})]};
  }
  if(game==='team-trouble'){
    if(facet===0)return {kind:'choice',title:'Geri dönen ekip arkadaşı',description:`${actor} önceki paketi geciktirdi ve özür diledi. Şimdi boş istasyon var. Birlikte çalışmak +2 üretim, tek başına +1.`,actor,context:{apology:true},options:[option('return',`${actor} ile devam`,{work:2,trust:1}),option('alone','Tek başıma devam',{work:1,trust:-1})]};
    if(facet===1)return {kind:'choice',title:'Karışan parçalar',description:`${actor} parçaları yanlış masaya koydu. Açık mesaj üretimi hemen düzeltir (+2); birlikte ayırmak +1 üretim getirir.`,actor,context:{mistakeVisible:true},options:[option('direct','Parçalar yanlış masada. Düzeltelim.',{work:2}),option('soft','Gel, parçaları birlikte ayıralım.',{work:1,trust:1}),option('sharp','Yine karıştırdın. Masayı bana bırak.',{work:2,trust:-1})]};
    if(facet===2)return {kind:'choice',title:'İki çalışma yolu',description:`${actor} ${variant%2?'B':'A'} yolunu öneriyor. İki yolun üretimi aynı (+2). Ortak yol +1 üretim ve +1 ilişki getirir.`,actor,context:{equalOutput:true},options:[option('own','Kendi yolumla devam',{work:2}),option('other',`${actor} yolunu dene`,{work:2,trust:1}),option('combine','İki yolu birleştir',{work:1,trust:1})]};
    return {kind:'choice',title:'Dolmakta olan istasyon',description:`${actor} istasyonu hazırlıyor. Şimdi devralmak +2 üretim; bu tur beklemek +1 üretim ve +1 ilişki getirir.`,actor,context:{readyNext:true},options:[option('wait','Hazırlamasını bekle',{work:1,trust:1}),option('take','İstasyonu devral',{work:2,trust:-1}),option('help','Yan istasyonu hazırla',{work:1,trust:1})]};
  }
  if(game==='social-pulse'){
    if(facet===0)return {kind:'choice',title:'Panoya bir işaret',description:'Ekip panosu açıldı. İşaretin ortak etkinlik fikrine görünür biçimde eklenecek.',context:{audience:'team'},options:[option('brief','Küçük bir işaret ekle',{energy:1}),option('express','Renkli bir öneri ekle',{energy:2}),option('observe','Bu tur panoyu izle',{})]};
    if(facet===1)return {kind:'choice',title:'Yeni masaya giriş',description:`Yeni gelen ${actor} henüz kimseyle konuşmadı. Tanışmayı başlatabilir veya açık sohbeti bekleyebilirsin.`,actor,context:{familiar:false},options:[option('initiate',`${actor} ile sohbet başlat`,{contacts:1,energy:-1}),option('wait','Açık sohbete katıl',{contacts:1}),option('solo','Yan masada çalış',{work:1})]};
    if(facet===2)return {kind:'choice',title:'Mola masaları',description:`${actor} grup masasına davet ediyor. Grup masası bir yeni bağlantı, ikili masa bir yakın sohbet; tek masa +1 üretim getirir.`,actor,context:{invitation:true},options:[option('group','Grup masasına geç',{contacts:1,energy:1}),option('pair','İkili sohbet et',{contacts:1}),option('solo','Tek masada kal',{work:1})]};
    return {kind:'choice',title:'Bir tur daha?',description:'Mola etkinliği açık. Yeni etkinliğe katılmak +1 bağlantı ve −1 enerji; sakin mola +1 enerji getirir.',context:{optional:true},options:[option('join','Yeni etkinliğe katıl',{contacts:1,energy:-1}),option('quiet','Sakin molaya geç',{energy:1})]};
  }
  if(game==='pressure-room'){
    if(facet===0)return {kind:'choice',title:'İki geçit',description:'Geçitlerin olasılıkları görünür. Güvenli yol kesin +1 üretim; değişken yol %50 +3, %50 +0 üretim getirir. Kaybetme yok.',context:{probability:0.5,safeOutput:1,riskyOutput:3},options:[option('safe','Güvenli geçit · kesin +1',{work:1}),option('risk','Değişken geçit · %50 +3',{work:riskSuccess?3:0})]};
    if(facet===1)return {kind:'choice',title:'Belirsiz gösterge',description:'Güvenli yol +1 üretim. Değişken yol %50 +3, %50 +0. Göstergeyi açarsan bu turun sonucunu görürsün; 1 enerji harcanır.',context:{uncertain:true,probability:0.5},inspect:'Göstergeyi kontrol et · −1 enerji',detail:riskSuccess?'Gösterge: değişken yol bu tur +3 getirir.':'Gösterge: değişken yol bu tur +0 getirir.',options:[option('continue','Güvenli yoldan devam · +1',{work:1}),option('risk','Değişken yolu dene · %50 +3',{work:riskSuccess?3:0}),option('pause','Bu tur ara ver',{energy:1})]};
    if(facet===2)return {kind:'choice',title:'Yardım hattı',description:`${actor} ikinci bir göz olabilir. Yardım ortak +1 üretim; kendi denemen +2 üretim getirir.`,actor,context:{helperAvailable:true},options:[option('helper',`${actor} ile çöz`,{work:1,trust:1}),option('independent','Kendi çözümümü dene',{work:2})]};
    return {kind:'choice',title:'Ekipten gelen mesaj',description:`${actor} yorulduğunu söylüyor. Yanına uğramak +1 ilişki; sıradaki işi almak +2 üretim getirir.`,actor,context:{distressVisible:true},options:[option('support',`${actor} yanına uğra`,{trust:1}),option('work','Sıradaki işi al',{work:2})]};
  }
  return {kind:'lab',title:['Işık atölyesi','Numune istasyonu','Yeni düzenek','Alternatif yollar'][facet],description:'Bir malzeme ve yöntem seç; dene, sonucu gör, istersen değiştir. Beğendiğin düzeneği arşivle. Tek doğru çözüm yok.',context:{facet,goal:['Işık yay','Titreşim üret','Akış oluştur'][variant]},material:0,tool:0,motif:0,experiments:[],options:[option('test','Düzeneği dene'),option('save','Düzeneği arşivle')],inspect:'Numune notunu aç',detail:'Cam ışığı, lif titreşimi, metal akışı güçlendirir. Yöntemler sonucu değiştirir; tüm birleşimler saklanabilir.'};
}

export const LAB_MATERIALS=['Cam','Lif','Metal','Jel'];
export const LAB_TOOLS=['Yansıt','Titreştir','Akıt','Birleştir'];
export const LAB_MOTIFS=['Halka','Dalga','Yıldız'];
export function labOutcome(material,tool,motif){
  const output=['ışık','titreşim','akış'][(material+tool)%3];
  return {key:`${material}:${tool}:${motif}`,output,intensity:1+(material*2+tool)%3,motif:LAB_MOTIFS[motif]};
}
export function adapterAction(run,type,id,extra={}){
  const task=run.active.get(id);
  if(!task||run.finished)return false;
  if(type==='advance'&&task.state==='done'&&task.deadline>run.phaseTime){
    run.telemetry.emit('round.advance',run.time,run.phase.id,{task:id});
    run.tick(task.deadline-run.phaseTime);return true;
  }
  if(task.state!=='inbox')return false;
  const emit=(event,payload={})=>run.telemetry.emit(event,run.time,run.phase.id,{task:id,...payload});
  if(type==='inspect'&&task.inspect&&!task.inspected){task.inspected=true;if(run.gameId==='pressure-room')run.world.energy--;emit('opportunity.inspect',{detail:task.detail});return true;}
  if(type==='allocate'&&task.kind==='allocation'&&Number.isInteger(extra.amount)&&extra.amount>=0&&extra.amount<=task.context.total){task.allocation=extra.amount;emit('allocation.adjust',{amount:extra.amount});return true;}
  if(type==='configure'&&task.kind==='lab'&&['material','tool','motif'].includes(extra.field)){
    const limit=extra.field==='motif'?3:4;
    if(!Number.isInteger(extra.value)||extra.value<0||extra.value>=limit||task[extra.field]===extra.value)return false;
    task[extra.field]=extra.value;emit('lab.configure',{field:extra.field,value:extra.value});return true;
  }
  if(type!=='choose')return false;
  const selected=task.options.find(o=>o.id===extra.option);if(!selected)return false;
  if(task.kind==='lab'){
    const outcome=labOutcome(task.material,task.tool,task.motif);
    if(selected.id==='test'){
      if(task.experiments.some(e=>e.key===outcome.key))return false;
      task.experiments.push(outcome);task.outcome=outcome;emit('lab.test',{...outcome,material:task.material,tool:task.tool,motif:task.motif});return true;
    }
    if(!task.experiments.some(e=>e.key===outcome.key))return false;
    run.world.archives++;emit('lab.save',outcome);
  }
  if(task.kind==='allocation')run.world.coins+=task.allocation;
  for(const [key,value]of Object.entries(selected.effect))run.world[key]=(run.world[key]||0)+value;
  if(task.actor){run.world.people[task.actor]??={interactions:0,relationship:0};run.world.people[task.actor].interactions++;run.world.people[task.actor].relationship+=selected.effect.trust||0;}
  task.state='done';task.selected=selected.id;
  emit(task.kind==='baseline'?'baseline.tap':'opportunity.choose',{option:selected.id,allocation:task.allocation??null,context:task.context??{},wait:Math.round((run.phaseTime-task.at)*1000)/1000,world:structuredClone(run.world)});
  return true;
}
