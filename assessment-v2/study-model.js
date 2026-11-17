/* Stage 6: facilitated, LOCAL-ONLY first-user UX pilot protocol.
   Not a psychometric score, employer decision, validated research instrument,
   or legal substitute for reviewed participant information/consent. */
import { PILOT_ORDER, PILOT_VERSION, verifyPilotRecord } from './pilot-model.js';

export const STUDY_VERSION = 'mvp3-ux-feasibility-2026-11-1';
export const STUDY_KEY = 'gh.ux.study.v1';
export const RECEIPT_KEY = 'gh.ux.receipt.v1';
export const STUDY_DEVICES = Object.freeze(['desktop','tablet','mobile','other']);
export const STUDY_REASONS = Object.freeze(['confusing','controls','technical','fatigue','other']);
export const SIX_ORDERS = Object.freeze([
  Object.freeze(['control-center','team-trouble','discovery-lab']),
  Object.freeze(['control-center','discovery-lab','team-trouble']),
  Object.freeze(['team-trouble','control-center','discovery-lab']),
  Object.freeze(['team-trouble','discovery-lab','control-center']),
  Object.freeze(['discovery-lab','control-center','team-trouble']),
  Object.freeze(['discovery-lab','team-trouble','control-center'])
]);

function check(ok, message) { if (!ok) throw new Error(message); }
const gameOk = id => PILOT_ORDER.includes(id);
const isInt = (x,min,max) => Number.isInteger(x) && x>=min && x<=max;
const clean = v => JSON.parse(JSON.stringify(v));

export function createStudySession({sessionId,orderIndex,device,adult,voluntary}) {
  check(typeof sessionId==='string' && /^UX-[a-f0-9]{12}$/.test(sessionId),
    'Invalid anonymous session token');
  check(adult===true && voluntary===true, 'Adult voluntary participation is required');
  check(isInt(orderIndex,0,5),'Invalid counterbalance order');
  check(STUDY_DEVICES.includes(device),'Unknown device class');
  return {
    version:STUDY_VERSION, sessionId, device,
    orderIndex, order:[...SIX_ORDERS[orderIndex]],
    cursor:0, entries:[]
  };
}

export function nextStudyGame(session) {
  check(session?.version===STUDY_VERSION, 'Unknown study session version');
  check(isInt(session.cursor,0,3) && Array.isArray(session.order) &&
    session.order.join('|')===SIX_ORDERS[session.orderIndex]?.join('|'), 'Corrupted study order');
  return session.order[session.cursor] || null;
}

export function receiptFromGame(record, sessionId) {
  check(typeof sessionId==='string' && /^UX-[a-f0-9]{12}$/.test(sessionId),
    'Invalid study session ID');
  check(record?.pilotVersion===PILOT_VERSION && gameOk(record?.gameId),
    'Not a valid selected pilot game');
  const observation=verifyPilotRecord(record);
  check(isInt(observation.chapters,3,3),'Expected exactly three finished chapters');
  check(Number.isFinite(record.time) && record.time>=0 && record.time<=7200,
    'Invalid active gameplay duration');
  /* Only an aggregate, no raw actions, chat text, email, browser UA or IP. */
  return {
    studyVersion:STUDY_VERSION, sessionId,
    gameId:record.gameId, pilotVersion:PILOT_VERSION,
    observation:{
      completedActions:observation.completedActions,
      inspections:observation.inspections,
      experiments:observation.experiments,
      activeSeconds:Math.round(record.time)
    }
  };
}

function validateReceipt(receipt,session,game) {
  check(receipt && receipt.studyVersion===STUDY_VERSION &&
    receipt.sessionId===session.sessionId && receipt.pilotVersion===PILOT_VERSION &&
    receipt.gameId===game, 'Receipt does not belong to this study/game');
  const o=receipt.observation;
  check(o && Object.keys(o).sort().join('|')===
    'activeSeconds|completedActions|experiments|inspections',
    'Receipt must contain only non-identifying totals');
  for (const k of Object.keys(o))
    check(isInt(o[k],0,k==='activeSeconds'?7200:10000), 'Invalid gameplay total');
  check(o.completedActions>0, 'Completed game cannot have zero progress');
  return clean(o);
}

export function appendStudyEntry(session,answer,receipt=null) {
  const game=nextStudyGame(session);
  check(game!==null,'Study already finished');
  check(session.entries.length===session.cursor,'Study answer order corrupted');
  check(answer && typeof answer==='object', 'Missing answer');
  check(typeof answer.completed==='boolean','Completion must be explicit');
  check(isInt(answer.clarity,1,5),'Clarity 1-5 required');
  check(isInt(answer.ease,1,5),'Ease 1-5 required');
  check(isInt(answer.enjoyment,1,5),'Enjoyment 1-5 required');
  check(isInt(answer.hints,0,20),'Observer hint count 0-20 required');
  check(typeof answer.firstMoveIndependent==='boolean',
    'Unassisted first move needs a yes/no');
  if(answer.completed) check(answer.reason===null,'Completed game cannot have a dropout reason');
  else check(STUDY_REASONS.includes(answer.reason),'Choose a dropout reason');
  const observation=answer.completed?validateReceipt(receipt,session,game):null;
  const entry={
    gameId:game,completed:answer.completed,
    clarity:answer.clarity,ease:answer.ease,enjoyment:answer.enjoyment,
    hints:answer.hints,firstMoveIndependent:answer.firstMoveIndependent,
    reason:answer.completed?null:answer.reason,observation
  };
  const next={...session,cursor:session.cursor+1,entries:[...session.entries,entry]};
  /* Validate the whole resulting record, not just this append. */
  validateStudySession(next);
  return next;
}

export function validateStudySession(s) {
  check(s?.version===STUDY_VERSION && typeof s.sessionId==='string' &&
    /^UX-[a-f0-9]{12}$/.test(s.sessionId),'Bad study ID/version');
  check(STUDY_DEVICES.includes(s.device),'Bad device');
  check(isInt(s.orderIndex,0,5) && Array.isArray(s.order) &&
    s.order.join('|')===SIX_ORDERS[s.orderIndex].join('|'),'Invalid order');
  check(isInt(s.cursor,0,3) && Array.isArray(s.entries) &&
    s.entries.length===s.cursor,'Invalid progress');
  const seen=new Set();
  s.entries.forEach((entry,i)=>{
    check(entry?.gameId===s.order[i] && !seen.has(entry.gameId),'Duplicate/out-of-order game');
    seen.add(entry.gameId);
    check(isInt(entry.clarity,1,5) && isInt(entry.ease,1,5) &&
      isInt(entry.enjoyment,1,5) && isInt(entry.hints,0,20) &&
      typeof entry.firstMoveIndependent==='boolean','Invalid ratings');
    check(typeof entry.completed==='boolean','Missing completion status');
    if(entry.completed){
      check(entry.reason===null,'Unexpected dropout reason');
      validateReceipt({
        studyVersion:STUDY_VERSION,sessionId:s.sessionId,
        pilotVersion:PILOT_VERSION,gameId:entry.gameId,
        observation:entry.observation
      },s,entry.gameId);
    }else check(STUDY_REASONS.includes(entry.reason)&&entry.observation===null,
      'Abandonment must not invent gameplay results');
  });
  return true;
}

export function exportStudySession(session) {
  validateStudySession(session);
  check(session.cursor===3,'Finish all three games, completed or recorded as abandoned');
  /* Explicit data minimization: no raw actions, IP, user-agent, names, emails,
     exact timestamps, HEXACO dimensions or free-text identifiers. */
  return {
    protocol:STUDY_VERSION,recordKind:'pseudonymous-usability-feasibility-only',
    sessionId:session.sessionId,device:session.device,
    orderIndex:session.orderIndex,order:clean(session.order),
    games:session.entries.map(e=>({
      gameId:e.gameId,completed:e.completed,
      clarity:e.clarity,ease:e.ease,enjoyment:e.enjoyment,hints:e.hints,
      firstMoveIndependent:e.firstMoveIndependent,reason:e.reason,
      observation:e.observation?{
        completedActions:e.observation.completedActions,
        inspections:e.observation.inspections,
        experiments:e.observation.experiments,
        activeSeconds:e.observation.activeSeconds
      }:null
    })),complete:true
  };
}

/* Researchers must validate downloaded files before local aggregation.
   Reject added fields to ensure no text/identity is accidentally processed. */
export function verifyStudyExport(payload) {
  check(payload && payload.protocol===STUDY_VERSION &&
    payload.recordKind==='pseudonymous-usability-feasibility-only' &&
    payload.complete===true,'Wrong study export format');
  const session={
    version:payload.protocol,sessionId:payload.sessionId,
    device:payload.device,orderIndex:payload.orderIndex,
    order:payload.order,cursor:3,entries:payload.games
  };
  validateStudySession(session);
  const canonical=exportStudySession(session);
  check(JSON.stringify(canonical)===JSON.stringify(payload),
    'Export contains unexpected properties or was modified');
  return canonical;
}
