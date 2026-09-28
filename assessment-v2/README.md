# Shared Assessment Foundation + Control Center v0.1

This is a separate, local ugly prototype beside the existing GH demo. No legacy scoring, signup, report, candidate or employer path is changed. Its heuristics are technical demonstration signals, **not validated psychometrics**.

Run with Node 22+: `node assessment-v2/server.cjs`, then open [localhost:8791](http://127.0.0.1:8791). Run checks with `node assessment-v2/test.mjs`.

## Boundaries

- `config.js`: immutable version registry, phase settings, quality thresholds and explainable facet weights.
- `engine.js`: anonymous session, run/phase runner, deterministic scenario, common telemetry contract, local event buffer, quality, baseline, features, scoring, confidence and replay.
- `app.js`: Control Center game input and dev inspection only. It emits actions; scoring lives in the engine.
- `server.cjs`: loopback-only development server. It alone serves `dev-flag.js`, so the telemetry overlay is unavailable from a plain static deployment.

The 120-second run uses Baseline (20s), Organize (24s), Keep It Going (24s), Quality Check (24s) and Full Control (28s). The game screen calls them numbered rounds. Seed controls all task generation and ordering, not a participant's actions. Replay reuses the recorded action timing plus seed and compares the entire event stream. Local storage retains `gh.v2.session`, per-run raw events and completed run snapshots. No network telemetry is sent.

## Event contract and assessment

Each raw event contains `event_version`, anonymous `session_id`, `run_id`, sequential `seq`, virtual run time `at`, phase, `type` and factual `payload`. A run contains the four requested version fields plus event version and seed. Scheduled task creation/expiry uses scenario time, independent of animation frame size.

Quality gates suppress all facet signals on incomplete phases, too few actions, missing baseline, buffer overflow, persistence failure, technical error, version mismatch or invalid ordering. A valid run gets baseline-relative behavior features, then four config-driven `signal` values in [0,1] and evidence-dependent `confidence`. Confidence reflects event coverage only; it is **not** statistical validity. The numbers are intentionally provisional until a real validation study and scoring review.

This sprint stops before cross-game aggregation, domain profiles, professional tendencies and all other product flows.
