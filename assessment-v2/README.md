# GH AI V2.0 — Retro 2.5D browser workshop v0.4

This is a separate, playable browser prototype beside the existing GH demo. No legacy scoring, signup, report, candidate or employer path is changed. Its heuristics are technical demonstration signals, **not validated psychometrics**.

Run with Node 22+: `node assessment-v2/server.cjs`, then open [localhost:8791](http://127.0.0.1:8791). On Windows, `assessment-v2/Baslat.bat` runs the same server. The root opens the six-game workshop; [index.html](http://127.0.0.1:8791/index.html) still opens the original Control Center.

Checks:
```sh
node assessment-v2/test.mjs
node assessment-v2/test-suite.mjs
node assessment-v2/test-server.mjs
```

Production order: Control Center → The Deal → Team Trouble → Social Pulse → Pressure Room → Discovery Lab. Candidate order in the hub: Control Center → Discovery Lab → The Deal → Team Trouble → Pressure Room → Social Pulse.

The five new games are first mechanics prototypes, not validated assessments or final game designs. See [WORK-02.md](./WORK-02.md) for scope, verification, interpretation limits and the next Core Lock gate.

The current presentation is a shared 2.5D world inspired by the isometric management/adventure visual language of 1990–2005 PC games. It is a responsive website experience for desktop, tablet and phone browsers, not a native mobile app. Scene objects/signs and accessible panels invoke the same gameplay actions. See [WORK-03.md](./WORK-03.md) for the visual pass and its limits.

## Boundaries

- `config.js`: immutable version registry, phase settings, quality thresholds and explainable facet weights.
- `engine.js`: anonymous session, run/phase runner, deterministic scenario, common telemetry contract, local event buffer, quality, baseline, features, scoring, confidence and replay.
- `app.js`: Control Center game input and dev inspection only. It emits actions; scoring lives in the engine.
- `games.js`: five adapters with factual opportunities, resource consequences, named NPC state and Discovery Lab combinations. All use the existing AssessmentRun; no second telemetry/scoring engine.
- `registry.js`: deeply frozen adapter versions, feature definitions and explicit provisional facet mappings.
- `suite.html`, `suite.css`, `suite.js`: responsive browser workshop, unscored practice, input, local session progress, next-game navigation, raw JSON export and development inspection.
- `scene.js`, `world.css`, `retro.css`: shared lightweight isometric renderer, six places, animated characters/props, neutral audio feedback, scene action signs and adaptive web layouts.
- `server.cjs`: loopback-only development server. It alone serves `dev-flag.js`, so the telemetry overlay is unavailable from a plain static deployment.

The Control Center 120-second run uses Baseline (20s), Organize (24s), Keep It Going (24s), Quality Check (24s) and Full Control (28s). The game screen calls them numbered rounds. Seed controls all task generation and ordering, not a participant's actions. Replay reuses the recorded action timing plus seed and compares the entire event stream. Local storage retains `gh.v2.session`, per-run raw events and completed run snapshots. No network telemetry is sent.

Each new adapter has three diagnostic baseline interactions in 12 seconds, then four stages of 27 seconds with two opportunities each. A completed opportunity can advance explicitly to its boundary, making wall time shorter than 120 seconds. Manual pause stops the clock. Switching tabs pauses until resumed. Missing or skipped actions never count as a low trait signal; unreliable or insufficient recordings suppress the whole game result. No signup or candidate personality report is shown.

The unscored two-step tutorial teaches only ○ → A and □ → B; no session or events exist until Start. Baseline has simple sequential work. Organize has simultaneous waves and a reorder control. Keep It Going has a deterministic failed first attempt with retry, a longer job and an optional job. Quality Check mixes hidden defective and clean work; inspection and repair are optional actions. Quality-critical context is visible and has higher defect risk, yet some critical jobs are clean and some normal jobs are defective. Full Control combines simultaneous work, setback/retry, optional work and hidden quality with Boost: it removes processing time but damages visibly marked fragile work. The real defect bit remains in the scenario and raw event stream, while the gameplay snapshot hides it until inspection. A visible "time is running out" cue uses the same pressure classification as Boost analysis.

## Event contract and assessment

Each raw event contains `event_version`, anonymous `session_id`, `run_id`, sequential `seq`, virtual run time `at`, phase, `type` and factual `payload`. A run contains the four requested version fields plus event version and seed. Scheduled task creation/expiry uses scenario time, independent of animation frame size.

Quality gates suppress all facet signals on incomplete phases, too few actions, missing baseline, buffer overflow, persistence failure, technical error, version mismatch or invalid ordering. Baseline latency is collected for future normalization; the v0.2 features use event choices and outcomes instead of elapsed speed. Organization uses competing-work choices and reorder events; Diligence uses setback recovery and optional engagement. Perfectionism separates the inspection choice against visible quality sensitivity from later actual defect detection and repair. Prudence uses the visible fragile and time-pressure contexts for Boost decisions. Correct routing, task completion and raw reaction speed alone do not feed these facets. Each feature includes phase-specific evidence and raw event sequence references in the development overlay. Scoring remains config-driven. Confidence reflects event coverage only; it is **not** statistical validity. The numbers are intentionally provisional until a real validation study and scoring review.

This workshop stops before cross-game aggregation, domain profiles, professional tendencies, signup, sharing permissions, employer tools and production deployment. New adapter signals are deliberate-choice frequencies and experimental engagement proxies. They are especially vulnerable to obvious preferred answers and UI/reading confounds. Confidence means recorded opportunity coverage only. Technical tests establish reproducibility and suppression, not personality validity.
