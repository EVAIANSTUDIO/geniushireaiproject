// Prototype constants. Each revision is immutable once runs have been recorded.
export const VERSIONS = Object.freeze({game_version:'control-center-0.1.0',scenario_version:'cc-scenario-0.1.0',feature_version:'cc-features-0.1.0',scoring_version:'cc-scoring-0.1.0',event_version:'assessment-event-0.1.0'});
export const PHASES = Object.freeze([
  {id:'baseline',label:'Baseline',duration:20,interval:4,capacity:3},
  {id:'organize',label:'Organize',duration:24,interval:3,capacity:4},
  {id:'keep-going',label:'Keep It Going',duration:24,interval:2.5,capacity:4},
  {id:'quality-check',label:'Quality Check',duration:24,interval:3,capacity:4},
  {id:'full-control',label:'Full Control',duration:28,interval:2.3,capacity:5}
]);
// Values are heuristic demonstration rules, not calibrated personality estimates.
// Feature names are the common engine's output, never UI or game scores.
export const SCORING = Object.freeze({
  Organization:{weights:{priorityChoice:0.55,queueControl:0.45},minEvidence:5},
  Diligence:{weights:{completionRate:0.65,recoveryRate:0.35},minEvidence:6},
  Perfectionism:{weights:{qualityCare:0.7,recheckRate:0.3},minEvidence:4},
  Prudence:{weights:{riskAware:0.6,deliberation:0.4},minEvidence:5}
});
export const QUALITY = Object.freeze({minEvents:15,minDecisions:8,minPhaseCoverage:5,maxDropped:0,minBaselineSamples:3});
