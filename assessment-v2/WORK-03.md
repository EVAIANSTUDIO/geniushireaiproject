# Work 03 — Retro 2.5D browser presentation

## Product direction

The final product is a website. Games must work inside desktop, tablet and phone browsers with the same mechanics, using mouse, keyboard-accessible buttons or touch. This is not a native-phone-app project. Visual direction targets a 20–40-year-old audience through the warm isometric management/adventure vocabulary of 1990–2005 PC games. No licensed characters or copied game assets are used.

## Delivered presentation

| Game | Place | Visible interactive objects |
|---|---|---|
| Control Center | Paket Merkezi | Parcels, conveyor, two stations, package selection and lane assignment |
| The Deal | Pazar Sokağı | Market counter, striped canopy, two coin baskets, allocation and trade/credit signs |
| Team Trouble | Birlik Atölyesi | Shared workbench, parcel parts, three workers and response/workflow signs |
| Social Pulse | Buluşma Bahçesi | Social table, drinks, garden plants, workers and invitation/activity signs |
| Pressure Room | Geçit İstasyonu | Probability-labelled gates, indicator machine, helper and action signs |
| Discovery Lab | Keşif Serası | Four material jars, floating experiment, methods/motifs, test and archive |

Shared presentation uses projected geometry, visible depth, floor/wall planes, shadows, pixel-scaled artwork, animated characters, lamp/experiment motion, muted warm colours and bevelled inventory-like controls. The hub includes six scene thumbnails. Both scene signs and readable control panels dispatch the same existing actions. Audio is generated locally after user input, has a mute toggle, and uses short neutral confirmations rather than judging a personality choice.

## Engineering boundaries

- scene.js receives only public gameplay snapshots. It does not import facet/scoring definitions or see hidden outcomes.
- The scene renderer is Canvas 2D, 480 × 320 scaled responsively. Active scene animation is limited to roughly 30fps, stops drawing in background tabs and respects reduced motion. Hub thumbnails are static. No WebGL, downloaded fonts, textures, engine packages or external runtime dependencies.
- Visual randomness/particles never enter assessment events. Successful actions alone trigger presentation feedback. The simulation, scenario, feature definitions and replay remain unchanged.
- Runs carry `presentation_version: retro-isometric-0.1` separately from the existing game/scenario/feature/scoring tuple. This preserves presentation provenance without pretending UI changes have no effect on future construct validation.
- Existing Control Center checks, five-adapter seeded tests and server checks remain required. Server checks include the renderer and both presentation stylesheets.
- Keyboard/screen-reader accessible DOM buttons overlay the rendered scene; equivalent controls remain in the panel. On narrow viewports, scene and panel stack rather than relying on hover or drag.

## State and limitations

Verification: the original Control Center regression, 160 seeded adapter cases and HTTP server tests pass. All six games completed in the browser with matching replay; the five new games were exercised through scene controls. Hub layouts were inspected at 1280 x 900, 820 x 1180 and 390 x 844 without horizontal overflow. Discovery Lab scene input and pause were also checked at the narrow viewport. The saved hub screenshot is retro-preview.jpg. Physical tablet/phone hardware and the full legacy application were not tested.

This is an attractive first visual pass on playable mechanics. It is not final polish, a validated assessment, or a finished rich NPC simulation. Some interactions remain explicit choice cards; scene signs mirror those choices. The procedural character art is intentionally simple and can be replaced later. Desktop, tablet and phone viewport inspections do not replace physical-device testing. More playtesting is required for reading load, action sign clarity, information placement and timed opportunities.

No uncontrolled feature creep: no backend, signup, employer panel, candidate personality report, cross-game aggregation or new scoring mechanism was introduced.
