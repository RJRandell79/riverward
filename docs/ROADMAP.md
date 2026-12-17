# Riverward roadmap

Phase 1 includes seeded 64×64 terrain, a worked town, confirmed purchases and snapshot undo, three development levels, network capacity, employment, taxes, overlays, JSON and local saves, offline caching and Pages automation.

## Verification and limits

- Chromium touch emulation at 390×844 covered new city, plant, refund, road and line drags, all three zones, pinch during construction, pan, time, population growth, tax, overlay, manual save, reload and offline reload. Landscape 844×390 and desktop 1440×900 were checked for horizontal overflow.
- Physical iPhone Safari, safe-area behaviour with browser chrome, interrupted gestures, storage eviction and sustained frame rate remain to be measured. Target 16.7 ms per frame while dragging on a modern phone.
- A lot selects one bordering road network. Traffic represents district pressure. There are no route-level trips. Capacity allocation favours earlier reachable lots. The annual ledger uses one month as a proxy. Load restores simulation state and resets camera and undo.
- Blank cities can become insolvent. Use a manual save before experimenting. There are no loans or automatic subsidies.

## Phase 2 priorities

1. Test on real iPhones and profile dense maps. Compare offset placement with the current snapped preview, especially near viewport edges.
2. Run long seeded balance trials for viable opening layouts, brownouts, taxation and recovery. Consider monthly accrual and a budget history.
3. Improve road catchments, bottleneck feedback and explanations for stalled development before adding services.

## Phase 2.1 · v0.1.3

UI implementation and automated checks complete on the feature branch. Physical iPhone approval pending. The simulation, camera, JSON format and map art are unchanged. A future simulation improvement could expose the precise cause of a power failure and individual workplace occupancy. The inspector currently reports the engine's reason and the budget shows citywide employment.

## Proposed PR #4 · Sprite rendering architecture

Separate tile art from canvas traversal and test deterministic footprint rendering at ordinary and precision scales. Retain the existing ownership grid, previews and overlays. Consider a zoning overlay here.

Residential artwork must support growth and decline through three reversible stages.

1. Draw up to eight separate one-tile homes around the centre R. Keep the R visible as the plot fills.
2. Draw one intermediate development across the 3×3 footprint.
3. Draw one dense high-rise development across the same 3×3 footprint.

Provide land-value variants at each stage, with more affluent detailing at higher values. Use the existing land-value field. Agree how to map the model's discrete levels and progress to the eight initial homes, and whether to retain a centre marker over the two larger sprites, before implementing artwork. Avoid changing simulation rules to suit the visuals.

## Later simulation work

- Define signed RCI demand and its relationship to out-migration, business closures and falling development levels. Decide how long vacant buildings remain, whether to show dilapidation or a return to an empty zone, and what triggers redevelopment. The current UI accepts signed scores, while the model still emits 0–100.
- Plan the distinct costs, effects and siting rules for police and fire stations, docks, airports, parks and nuclear power plants before adding tools. See UI-DESIGN.md for the proposed grouping.
