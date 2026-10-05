# Work 04 — Play first, explain less

## Trigger and decision

The user liked the retro visual language but found the games confusing and questionnaire-like. This pass replaces the default six-game hub with tangible, directly manipulated gameplay. Keep the visual world; remove long moral/trade-off choice cards. This remains a responsive website for desktop, tablet and phone browsers.

## Scope and acceptance

Each game has one sentence describing its goal, a brief illustrated introduction, three finite chapters, visible object state, immediate factual feedback, progress and an explicit completion. No timeout, loss or irreversible mistake. Actions operate on scene objects and equivalent large tool buttons. No uncontrolled feature creep: no backend, accounts, monetization, reports or employer tooling.

| World | Loop | Three-chapter total |
|---|---|---|
| Paket Merkezi | Select a parcel, match its shape to a station, watch transport; optional inspection adds protective packaging | 18 deliveries |
| Pazar Sokağı | Read pictorial orders, put products in a visible basket, hand it to a customer, earn coins | 12 orders |
| Birlik Atölyesi | Choose parts, assign two workers in parallel, collect finished parts, assemble a toy | 9 toys |
| Buluşma Bahçesi | Select guests, match interest symbols to two-seat tables, watch friends gather | 18 guests |
| Geçit İstasyonu | Move across an isometric grid, collect three lights, navigate cycling gates, reach exit | 9 lights across 3 routes |
| Keşif Serası | Mix two pigment bottles, observe the resulting colour, grow the matching flower | 9 flowers |

## Architecture and assessment boundary

play-core.js contains pure factual state, validated actions, timed processing, three-chapter progression and ordered gameplay replay. play-scene.js composes the existing Diorama renderer and draws actual public state: moving parcels, basket contents, working/ready workers, assembled toys, seated guests, gate changes, walking and flowers. suite.js manages web input, pause, instructions, progress and completion. play.css adds browser layouts and large controls. No new dependencies or external requests.

Gameplay version is little-worlds-0.5. Records use gh.play.* keys; the previous gh.v2.* assessment records are separate. Old engine/config/registry/game adapters remain unchanged. The previous suite is retained at assessment.html / assessment.js; legacy Control Center remains index.html. The default hub routes all six games to the new gameplay.

The new mechanics are intentionally NOT connected to HEXACO facet scoring. Matching colours or fulfilling an order cannot be silently substituted for sincerity, fairness or sociability. Assessment integration needs fresh construct design, opportunity design, confound review, versioning and validation. This is an authorized gameplay redesign, not a claim of equivalent psychometric measurement.

## Verification

test-play.mjs completes 144 full games (24 seeds x 6 games x 3 chapters), verifies exact final state replay, parallel work, recoverable wrong orders, incorrect mixtures and recording rejection. Existing Control Center regression, 160 adapter cases and HTTP server checks remain required. The server test imports the scene renderer to catch syntax errors and serves the new assets plus the retained assessment entry. CI runs all four suites on Node 22 and 24.

All six new games were completed through visible browser controls, with matching replay. All six layouts were inspected at 390 x 844 without horizontal overflow; main scene controls and tool buttons use 44px targets. The route grid also has large direction controls for narrow screens. Social seating and pause/resume were exercised at that width, and Pressure Room was inspected at 820 x 1180. Keyboard Enter started games during viewport checks. These checks do not replace real phone/tablet hardware testing. Saved play-preview.jpg shows the current gameplay rather than only the hub.

## Limits and next gate

The loops are deliberately simple and still need independent human playtesting. Social seating is a matching game, not a rich social simulation; market is order fulfilment, not validated honesty measurement. Chapter variations are small. There is no adaptive difficulty or production deployment. Next gate: assess whether first-time players can explain the objective and act without coaching, then redesign behavioral opportunities inside the understandable gameplay.
