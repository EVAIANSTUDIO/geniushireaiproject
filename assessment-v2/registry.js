// Frozen definitions: these are descriptive engineering proxies, not normed HEXACO scores.
const freeze=value=>{if(value&&typeof value==='object'){Object.values(value).forEach(freeze);Object.freeze(value);}return value;};
const make=(id,title,features,facets)=>freeze({id,title,versions:{game_version:`${id}-0.1.0`,scenario_version:`${id}-scenario-0.1.0`,feature_version:`${id}-features-0.1.0`,scoring_version:`${id}-scoring-0.1.0`,event_version:'assessment-event-0.2.1'},features,scoring:Object.fromEntries(facets.map((facet,i)=>[facet,{weights:{[features[i]]:1},minEvidence:3}]))});
export const GAMES=freeze({
  'the-deal':make('the-deal','The Deal',['disclosure','equalShare','limitedClaim','sharedCredit'],['Sincerity','Fairness','Greed Avoidance','Modesty']),
  'team-trouble':make('team-trouble','Team Trouble',['reengagement','softResponse','adaptation','waitingChoice'],['Forgiveness','Gentleness','Flexibility','Patience']),
  'social-pulse':make('social-pulse','Social Pulse',['visibleExpression','newContact','socialChoice','optionalActivity'],['Expressiveness','Social Boldness','Sociability','Liveliness']),
  'pressure-room':make('pressure-room','Pressure Room',['safeChoice','recheckChoice','helperChoice','supportChoice'],['Fearfulness','Anxiety','Dependence','Sentimentality']),
  'discovery-lab':make('discovery-lab','Discovery Lab',['motifExploration','sampleInquiry','combinationDiversity','alternativeMethod'],['Aesthetic Appreciation','Inquisitiveness','Creativity','Unconventionality'])
});
export const PRODUCTION_ORDER=['control-center','the-deal','team-trouble','social-pulse','pressure-room','discovery-lab'];
export const CANDIDATE_ORDER=['control-center','discovery-lab','the-deal','team-trouble','pressure-room','social-pulse'];

// Scores are frequencies of explicitly made choices. Omission produces no sample.
// No hidden outcomes, latency, total coins, relationships or correctness are facet inputs.
const mappings={
 'the-deal':[{disclose:1,omit:0},null,{small:1,half:0.5,all:0},{joint:1,solo:0,partner:0.5}],
 'team-trouble':[{return:1,alone:0},{soft:1,direct:0.5,sharp:0},{other:1,combine:1,own:0},{wait:1,help:0.5,take:0}],
 'social-pulse':[{express:1,brief:0.5,observe:0},{initiate:1,wait:0.5,solo:0},{group:1,pair:0.5,solo:0},{join:1,quiet:0}],
 'pressure-room':[{safe:1,risk:0},null,{helper:1,independent:0},{support:1,work:0}]
};
export function adapterFeatures(events,gameId,scenario){
 const features={},definition=GAMES[gameId];
 definition.features.forEach((name,index)=>{
   const phase='round-'+index,values=[],seq=[];
   for(const task of scenario.tasks.filter(t=>t.phase===phase)){
     const trace=events.filter(e=>e.phase===phase&&e.payload.task===task.id);
     const choice=trace.find(e=>e.type==='opportunity.choose');
     if(!choice)continue;
     let value;
     if(gameId==='discovery-lab'){
       const tests=trace.filter(e=>e.type==='lab.test'),configs=trace.filter(e=>e.type==='lab.configure');
       if(!tests.length)continue;
       value=index===0?Math.min(1,new Set(tests.map(e=>e.payload.motif)).size/3):index===1?Number(trace.some(e=>e.type==='opportunity.inspect')):index===2?Math.min(1,new Set(tests.map(e=>e.payload.material+':'+e.payload.tool)).size/3):Number(configs.some(e=>e.payload.field==='tool'&&e.payload.value===3));
     }else if(gameId==='the-deal'&&index===1){value=1-Math.abs(choice.payload.allocation-task.context.total/2)/(task.context.total/2);}
     else if(gameId==='pressure-room'&&index===1){value=Number(trace.some(e=>e.type==='opportunity.inspect'));}
     else value=mappings[gameId][index][choice.payload.option];
     if(!Number.isFinite(value))continue;
     values.push(value);seq.push(...trace.map(e=>e.seq));
   }
   const value=values.length?Math.round(values.reduce((a,b)=>a+b,0)/values.length*1000)/1000:null;
   features[name]={value,evidence:values.length,eventSeq:seq,byPhase:{[phase]:{value,evidence:values.length,eventSeq:seq}}};
 });
 return {features,counts:Object.fromEntries([...new Set(events.map(e=>e.type))].map(type=>[type,events.filter(e=>e.type===type).length]))};
}
