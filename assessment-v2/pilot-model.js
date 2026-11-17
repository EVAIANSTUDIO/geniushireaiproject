/* GeniusHire MVP3 pilot contract.
   Observable gameplay telemetry only. No HEXACO, assessment scoring,
   hiring suitability, employer sharing, identity, or remote upload. */
import { PLAY_VERSION, INFO, replayPlay } from './play-core.js';

export const PILOT_VERSION = 'mvp3-play-2026-11-1';
export const PILOT_ORDER = Object.freeze([
  'control-center', 'team-trouble', 'discovery-lab'
]);

export const PILOT_FOCUS = Object.freeze({
  'control-center': 'Paket teslimleri, kontrol eylemleri ve görev tamamlama',
  'team-trouble': 'Parça üretim eylemleri, iki istasyonun kullanımı ve tamamlanan oyuncaklar',
  'discovery-lab': 'Renk karışımı denemeleri ve tamamlanan bitkiler'
});

export function isPilotGame(id) {
  return PILOT_ORDER.includes(id) && !!INFO[id];
}

function clone(x) { return JSON.parse(JSON.stringify(x)); }

export function buildPilotRecord(run) {
  if (!run || !isPilotGame(run.id) || run.finished !== true) {
    throw new Error('Pilot record needs one finished, selected game');
  }
  const original = {
    version: PLAY_VERSION,
    gameId: run.id,
    seed: run.seed,
    time: run.time,
    events: clone(run.events),
    snapshot: clone(run.snapshot())
  };
  const result = replayPlay(original);
  if (JSON.stringify(result.snapshot()) !== JSON.stringify(original.snapshot)) {
    throw new Error('Gameplay replay differs from captured state');
  }
  const counts = {};
  for (const e of original.events) {
    if (typeof e.type !== 'string') throw new Error('Invalid factual action');
    counts[e.type] = (counts[e.type] || 0) + 1;
  }
  return {
    ...original,
    pilotVersion: PILOT_VERSION,
    recordKind: 'factual-gameplay-only',
    observation: {
      chapters: 3,
      completedActions: run.stats.completed,
      inspections: run.stats.inspections,
      experiments: run.stats.experiments,
      actionsByType: counts,
      replayVerified: true
    }
  };
}

export function verifyPilotRecord(record) {
  if (!record || record.pilotVersion !== PILOT_VERSION ||
      record.recordKind !== 'factual-gameplay-only' ||
      !isPilotGame(record.gameId)) throw new Error('Not a selected pilot record');
  const run = replayPlay(record);
  if (!run.finished || JSON.stringify(run.snapshot()) !== JSON.stringify(record.snapshot)) {
    throw new Error('Pilot replay or completion mismatch');
  }
  const expected = buildPilotRecord(run);
  if (JSON.stringify(expected.observation) !== JSON.stringify(record.observation)) {
    throw new Error('Factual observation mismatch');
  }
  return expected.observation;
}
