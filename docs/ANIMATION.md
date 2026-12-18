# Animation and city activity · v0.1.6

## Stage B · isolated review

Open [the gallery](https://rjrandell79.github.io/riverward/animation.html)
or append `?animation` to the app or Riverward.html. The gallery uses approved
sprites and diagnostic markers. No vehicle, emission or water animation has
been added to the playable map yet. Its renderer remains demand-driven.

- **Left-hand lanes** shows travel direction and clearance on a straight.
  Marker centres sit at 24 and 40 source pixels across a 64 px road tile.
  These markers test timing and alignment. They do not model vehicle sizes or turns.
- **Surface frames** cycles the existing ripple sprites with independent phases.
  This open-water study exercises sprite playback. Shoreline masking and final
  water behaviour belong to Stage F.
- **Emitter positions** marks the proposed cooling tower centres at (36, 24)
  and (98, 24), alongside the chimney attachment at (156, 12). These are
  source pixels within the 192 px coal station.

Compare 19 and 26 CSS pixels per tile with 64 and 80. The 10 px diagnostic
covers the camera's lower bound. The actual minimum also depends on viewport
dimensions. Swipe sideways when the study is wider than the phone. The grid
belongs to the static layer. The counter measures gallery draws and visible
markers or frames. Use the separate city benchmark for performance decisions.

## Architecture

The gallery opens before game initialisation. It uses the production atlas
loader and two stacked canvases. Changes to scene, zoom, grid or viewport
rebuild the base. Animation repaints only the transparent layer. The canvas
has a fixed seven-by-five tile extent and caps pixel ratio at three.
Do not allocate a full-world bitmap. Compare viewport caching with direct
rendering before adopting a cache for the live map.

`src/animation/activity.ts` owns transient visual time. Supply playing,
speed, motion, hidden and blocked state. Call sync on a state change and
dispose when removing a scene. Use blocked for construction, dialogs and
other contexts that suspend activity. A hidden page cancels scheduling.
Restarting resets the time reference. Gaps over 250 ms are discarded and
each accepted step advances by at most 100 ms of wall time. Normal playback
is real time. The 4× control advances visual time at 1.5×.

Generate phase offsets once per instance from the seed, tile, channel and
instance index. Sample movement with cycle and sprite sequences with frameAt.
Cull in tile coordinates with an extent large enough for clipped sprites.
Keep decorative randomness, timers and object lists outside city snapshots.

| Mode | Target fps | Vehicles | Visible particles | Ripple limit |
|---|---:|---:|---:|---:|
| Full | 60 | 160 | 160 | 48 |
| Reduced | 30 | 60 | 48 | 16 |
| Off | 0 | 0 | 0 | 0 |

These are initial ceilings for later integration. The small gallery uses
lower counts. Detail budgets fall to half below 48 CSS px and a quarter
below 20. Off, pause and background suspension require no ongoing animation
callback. The game stores the explicit choice under `riverward.animation`
in localStorage with a session fallback. The OS reduced-motion preference
sets the default. Gallery settings are temporary and independent. With
reduced motion the gallery opens paused.

## Verification

Run npm run check, npm test, npm run build and npm run portable. Start
npm run preview with host 127.0.0.1 and run `python scripts/animation-smoke.py`
with Playwright and CHROMIUM set to the browser executable if needed.
The checks cover gallery isolation, paused pixels, motion choices, all five
scales, offline navigation and the portable gallery. The offline worker
allows a Vary header mismatch only for the build's hashed JS and CSS files.
The gallery shortcut is cached after the game has installed the worker.

Review each new art collection independently before live integration.
Reserve physical Safari performance and the
[five-minute review](ROADMAP.md#five-minute-review) for the integrated city.

## Stage C · vehicle artwork review

[Open the vehicle gallery](https://rjrandell79.github.io/riverward/?animation&vehicles)
or [inspect the review sheet](screens/vehicle-study.png). The study runs
separately from the city. Station Road compares a queue at red against
wider spacing at the same crossroads. Mill Lane checks left-hand bend
alignment and the overhead span. Vehicle poses are fixed for inspection.

Run `node scripts/vehicles.mjs` to rebuild [vehicles.png](../public/vehicles.png)
and the matching dimensions and paint order in `src/rendering/vehicle-sizes.json`.
The transparent 96 × 266 atlas contains 32 north-facing masters in six
columns. Each 16 × 38 cell starts the vehicle at (2, 2). Crop to its listed
width and length. The gallery rotates the cropped master and casts its shadow
south-east in map space. The production renderer does not load the sheet yet.

| Vehicle | Source pixels | Finishes |
| --- | --- | ---: |
| Hatchback | 9 × 17 | 6 |
| Family car | 10 × 20 | 6 |
| Estate | 10 × 22 | 5 |
| Sports car | 10 × 19 | 4 |
| Panel van | 11 × 22 | 4 |
| Delivery van | 11 × 27 | 4 |
| Rigid lorry | 12 × 34 | 3 |

The static queue leaves six source pixels between bumpers. At 80 CSS pixels
per tile, that gap is 7.5 CSS pixels. Check the short cars and long lorries
at 19 and 26 px as well. At minimum zoom the smallest cars read as coloured
marks. Reassess silhouettes in motion during Stage D.

### Queues and planning

Keep a vehicle's length and its lane position separate. In Stage D, stop
behind the preceding vehicle at a red light or occupied exit and let each
vehicle pull away in turn. A blocked exit should hold arrivals before the
junction. Local demand can favour roads serving dense occupied lots.
The current network-wide traffic pressure cannot locate a particular queue.

For a future congestion model, measure arrivals, departures and time spent
waiting by approach. Compare the same population with one outlet and two
outlets. A persistent queue should form upstream of the constrained junction,
then shorten when an alternative route opens. Check that the overlay agrees
with visible delays and that unrelated streets stay clear. Keep capacity
calculations, congestion penalties and economic effects outside Phase 2.4.
