// Prototype constants. Each revision is immutable once runs have been recorded.
export const VERSIONS = Object.freeze({game_version:'control-center-0.2.0',scenario_version:'cc-scenario-0.2.0',feature_version:'cc-features-0.2.0',scoring_version:'cc-scoring-0.2.0',event_version:'assessment-event-0.2.0'});
export const PHASES = Object.freeze([
  {id:'baseline',label:'Baseline',duration:20,capacity:3},
  {id:'organize',label:'Organize',duration:24,capacity:4},
  {id:'keep-going',label:'Keep It Going',duration:24,capacity:4},
  {id:'quality-check',label:'Quality Check',duration:24,capacity:4},
  {id:'full-control',label:'Full Control',duration:28,capacity:5}
]);
// Values are heuristic demonstration rules, not calibrated personality estimates.
// Feature names are the common engine's output, never UI or game scores.
export const SCORING = Object.freeze({
  Organization:{weights:{queuePlanning:0.65,plannedExecution:0.35},minEvidence:2},
  Diligence:{weights:{setbackRecovery:0.65,optionalEngagement:0.35},minEvidence:1},
  Perfectionism:{weights:{voluntaryInspection:0.4,defectResolution:0.6},minEvidence:3},
  Prudence:{weights:{contextualBoost:0.65,fragileRiskAvoidance:0.35},minEvidence:3}
});
export const QUALITY = Object.freeze({minEvents:15,minDecisions:8,minPhaseCoverage:5,maxDropped:0,minBaselineSamples:3});
