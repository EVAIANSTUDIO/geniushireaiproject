/* Aggregate local UX study exports. This is descriptive feasibility QA,
   not reliability, convergent validity, psychometric calibration or a norm. */
import { PILOT_ORDER } from './pilot-model.js';
import { SIX_ORDERS, verifyStudyExport } from './study-model.js';

function median(values) {
  if (!values.length) return null;
  const arr=[...values].sort((a,b)=>a-b);
  const i=Math.floor(arr.length/2);
  return arr.length%2?arr[i]:(arr[i-1]+arr[i])/2;
}
const ratio=(a,n)=>n?Math.round(a/n*1000)/10:null;
const counts=(rows,key)=>Object.fromEntries(
  [...new Set(rows.map(row=>row[key]))].sort().map(v=>[v,rows.filter(row=>row[key]===v).length])
);

export function analyzeStudyExports(input) {
  if (!Array.isArray(input)||!input.length||input.length>1000)
    throw new Error('Provide 1–1000 exported UX study records');
  const records=input.map(verifyStudyExport);
  const ids=records.map(r=>r.sessionId);
  if(new Set(ids).size!==ids.length)throw new Error('Duplicate study session files');
  const n=records.length;
  const gameResults=PILOT_ORDER.map(gameId=>{
    const games=records.map(r=>r.games.find(g=>g.gameId===gameId));
    const completed=games.filter(x=>x.completed).length;
    const independent=games.filter(x=>x.firstMoveIndependent).length;
    const hintFree=games.filter(x=>x.hints===0).length;
    const technical=games.filter(x=>x.reason==='technical').length;
    return {
      gameId, participants:n, completed,
      completionPct:ratio(completed,n),
      independentFirstMove:independent, independentPct:ratio(independent,n),
      withoutHints:hintFree, withoutHintsPct:ratio(hintFree,n),
      medianClarity:median(games.map(g=>g.clarity)),
      medianEase:median(games.map(g=>g.ease)),
      medianEnjoyment:median(games.map(g=>g.enjoyment)),
      technicalDropouts:technical,
      dropoutReasons:counts(games.filter(g=>!g.completed),'reason')
    };
  });
  /* Predeclared internal UX review thresholds, NOT an inference about
     underlying traits or future applicant populations. */
  const enoughInitialUsers=n>=10;
  const gate=enoughInitialUsers&&gameResults.every(g=>
    g.completionPct>=80 && g.independentPct>=80 &&
    g.medianClarity>=4 && g.medianEase>=4);
  return {
    protocol:records[0].protocol,
    kind:'descriptive-user-experience-only',
    participants:n,
    recordedOrderCounts:SIX_ORDERS.map((_,idx)=>records.filter(r=>r.orderIndex===idx).length),
    deviceCounts:counts(records,'device'),
    games:gameResults,
    uxReviewGate:enoughInitialUsers?(gate?'thresholds_met':'needs_revision'):'insufficient_initial_users',
    warning:'Not a validated psychological or employment measure. No correlation, norms or traits computed.'
  };
}
