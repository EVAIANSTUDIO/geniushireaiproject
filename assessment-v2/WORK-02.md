# GH AI V2.0 — Work 02, 5 October 2026

## Starting point

GitHub main was `4738803e6019d56736bfed4618e5083d3e07f4a0`. PR #1 merged on 28 September. It contained the shared assessment foundation and Control Center v0.2.1 with feature/scoring v0.2.2. Its original regression tests passed before this work. The legacy GH demo and its older roadmap remain separate.

## Scope and acceptance

Continue the locked production order: Foundation → Control Center → The Deal → Team Trouble → Social Pulse → Pressure Room → Discovery Lab. Extend the existing AssessmentRun; do not create a second event or scoring engine. Deliver five first playable adapters, a shared launch screen, anonymous local session continuity, raw factual events, reproducible scenarios, exact replay, explainable features and suppression when evidence is unreliable. **No uncontrolled feature creep.**

The candidate order is separate: Control Center → Discovery Lab → The Deal → Team Trouble → Pressure Room → Social Pulse. All game links work independently as well. The hub is a prototype workshop, not a finished signup/report flow.

| Component | Delivered state | Remaining acceptance work |
|---|---|---|
| Shared foundation | Existing engine extended with game definitions and adapters; original Control Center regressions pass | Larger real-device and adversarial recorded-data testing |
| Control Center | Original five mechanics retained; restart guarded; persistence errors suppress results; next-game link | Existing interface still intentionally ugly prototype |
| The Deal | Sale disclosures, adjustable equal-contribution allocation, bonus claims, credit labels, coins and relationship changes | Player comprehension and demand-characteristic testing |
| Team Trouble | Reengagement, response tone, alternate workflows, patience choices; named NPC interaction and relationship counters | Relationship state currently records consequences; it does not yet drive rich NPC dialogue or branching |
| Social Pulse | Shared NPC state schema; public expression, initiating contact, group/pair/solo and optional activity; contact/energy outcomes | Real social mechanics and richer NPC interaction rather than short choice cards |
| Pressure Room | Visible probabilistic outcomes, optional costly information, helper and support decisions | Reading load, uncertainty manipulation and construct review |
| Discovery Lab | 4 materials × 4 methods × 3 motifs; test, observe, revise and archive distinct combinations | This is a small combination graph, not a validated creative task or full solution-graph environment |
| Candidate shell | Mobile responsive hub, unscored practice, local progress, next-game links, JSON download | Full product UI, cross-game aggregation and interrupted-run recovery |

The new games are **Ugly Prototype**, not Core Lock, Vertical Slice, Alpha or production-ready. Working buttons and engineering tests do not establish entertaining gameplay or psychometric validity.

## Technical contract

- All games use the same AssessmentRun, EventBuffer, Telemetry, scheduler, baseline collector, quality gate, scoreFacets and replay entry point in engine.js.
- Control Center keeps its recorded version tuple and original scenario/feature definitions. New definitions are frozen in registry.js. Once these versions are accepted and recordings retained, behavioral changes require new version tuples.
- Each new adapter has 12 seconds of baseline (three simple interactions), then four 27-second stages with two behavioral opportunities each: 120 seconds of virtual run time. A completed opportunity can explicitly advance to its scheduled boundary, so wall time can be shorter. Duraklat freezes time; switching away pauses until manual resume. Pause/resume and advance events replay in order.
- Tutorial interactions create no session or events. Baseline events are diagnostic only, excluded from facets.
- No loss screen. Timed omissions are recorded as skipped opportunities, not low trait samples. Missing baseline, fewer than eight explicit behavioral choices, fewer than two per stage, incomplete lifecycle, version mismatch, ordering/identity errors, overflow, persistence errors or run errors suppress all adapter facets.
- Each feature includes evidence count, phase scope and source event sequences. Raw speed, coins, production totals, energy, NPC relationship totals and hidden random outcomes are not facet inputs.
- Confidence is evidence coverage, not accuracy, probability, reliability or statistical validity. The new games currently provide only two samples per facet; no claim of robust measurement is justified.
- Raw event buffers are written after each event. Completed snapshots and session progress are local to the browser. No account, backend transmission, consent flow or employment recommendation is added.
- New game recordings can be exported from the completion screen. The local-only development overlay exposes experimental features and replay. A plain static deployment does not generate dev-flag.js.

## Verification completed

1. `node assessment-v2/test.mjs`: original Control Center composition, hidden information, mechanics, scoring invariance, suppression and replay pass.
2. `node assessment-v2/test-suite.mjs`: 160 game/seed cases (five adapters × 32 seeds), explicit opposite-choice policies, exact event/assessment replay, seed variation, latency/outcome invariance, persistence and suppression pass.
3. `node assessment-v2/test-server.mjs`: root hub, original entry, JS modules, CSS, HEAD handling, method restriction and path rejection pass.
4. Browser: all five new games completed, result gates passed and replay matched. Manual pause/resume tested in Team Trouble, Social Pulse and Pressure Room. No console errors in the checked flows. Original Control Center retains its prior engine regression; its full 120-second browser flow needs separate live coverage.
5. Hub inspected at 390 × 844 and at the default desktop size. No horizontal overflow was visible. A desktop reference is saved as preview.jpg.

GitHub Actions checks are supplied for Node 22 and 24. Local verification used Node 24.15.0; CI results must be checked after upload and must not be described as already passing before they run. Legacy application tests were not run: legacy files are unchanged and this checkout contains the isolated module rather than the entire legacy application.

## Interpretation limits and next gate

The first four new games use short explicit trade-off cards. These can resemble self-report prompts, expose preferred responses and conflate personality with reading comprehension, preferences or rational resource choices. Pressure checking is especially confounded with information seeking. Discovery diversity is not proof of creativity; editing a visual motif is not proof of aesthetic sensitivity. These signals are named engineering placeholders, not validated HEXACO scores.

The next gate is Core Lock through human playtesting and a construct/scoring review. Review whether each mechanic actually elicits the intended behavior, vary contexts and costs, reduce obvious desirability, and establish meaningful opportunity/evidence thresholds. Only then extend rich NPC behavior, final art/audio and a real candidate summary. Signup at the end, separate sharing permission, employer tools, cross-game/domain profiles, normative calibration, ML and production deployment remain outside this prototype.
