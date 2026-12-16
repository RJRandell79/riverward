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
