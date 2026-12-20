# Animation and city activity · v0.1.6

## Stage B · isolated review

Open [the gallery](https://rjrandell79.github.io/riverward/animation.html)
or append `?animation` to the app or Riverward.html. The foundation studies use approved sprites and diagnostic markers.
The live map includes approved traffic, signals, coal and industrial effects and water. See the [release checks](ACTIVITY-REVIEW.md).

- **Left-hand lanes** shows travel direction and clearance on a straight.
  Marker centres sit at 24 and 40 source pixels across a 64 px road tile.
  These markers test timing and alignment. They do not model vehicle sizes or turns.
- **Water** now opens the Stage F shoreline and open-water study.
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

These are live ceilings. The small gallery uses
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
south-east in map space. The city loads the same atlas as the gallery.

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

## Stage D · moving traffic and signals

The Stage C artwork and Stage D movement including U-turns are approved. [Watch the traffic study](https://rjrandell79.github.io/riverward/?animation&traffic)
or append `?animation&traffic` to Riverward.html. The city and gallery use the same traffic model, sprite sheet and vehicle drawing routine. A second canvas draws moving vehicles, active
lenses and the overhead span above the static scene.

### What to watch

At 32 px the whole district fits across a 390 px phone. Follow a vehicle
through a bend, a T-junction and the central crossroads. Switch to 80 px
for individual signal heads. The N–S and E–W readouts describe the centre
junction at every scale. Close and reopen the eastern link while vehicles
are moving. The two new dead ends should stay clear of the demolished tile.

The fixture assumes power at all four plots. Quiet, Growing and Busy use
levels 1, 2 and 3 for demand. The north-west houses remain as a scale
reference. Full motion targets 6, 11 and 17 vehicles respectively. Reduced
lowers demand to 45% before rounding. The gallery never loads a saved city.

### Roads and volume

Traffic.sync reads an immutable city and its analysis. Each occupied level of
housing contributes 1.55 vehicles to the visual target. A powered commercial
or industrial level contributes 1.15. Cap the total at 85% of the number of
road tiles in served components, then apply the motion budget. These are
visual tuning values. None feeds back into simulation traffic or finance.

Spawn points favour straight roads along and beside occupied frontages.
Private cars dominate residential departures. Shops add vans and delivery
vehicles. Industrial premises favour freight. Each car picks a connected
exit one tile ahead with a bias towards continuing straight. At a dead end, cars and panel vans slow down, ease towards the centre
and follow a moving U-turn into the return lane. Only one vehicle uses the
turning space at a time. The 5.5 px turn radius keeps all four corners of
the panel van inside the 16 px road radius. Delivery vans and rigid lorries
avoid an immediate dead end where possible and fade out if forced into one.

[Inspect the eastern closure at 80 px](https://rjrandell79.github.io/riverward/?animation&traffic&closed).
A returning vehicle can wait for a green light. An opposing driver waiting
for that same turning space must let it leave. A road edit replans the next
tile and retires paths that no longer have a valid connection. Visual state is transient.

### Movement and control

Travel is measured in source pixels per second. Cars cruise at 60–72 and
rigid lorries at 49–61. The clock subdivides advances into steps of at most
1/60 second. Quarter circles with 24 and 40 px radii join the 24 and 40 px
lane centres. Sprite headings follow the path tangent. Following vehicles
leave a six-pixel gap and decelerate towards the stop line.

Each junction uses a seeded offset and a 17.8 second cycle. Each axis gets
six seconds green, 1.5 seconds amber, 0.6 seconds all red, then the other
axis shows red and amber for 0.8 seconds before turning green. The north
head faces away. The other lenses use the existing approach-specific art.
Only a green approach can make a new reservation. Committed vehicles finish
crossing. Opposite through and left movements may share a green. Right turns
yield across oncoming traffic. A blocked exit can hold the queue upstream.

The short-range model has no trip destinations, route optimisation or
citywide congestion analysis. Vehicles can wait for more than one cycle.
A closure changes local paths rather than assigning a destination detour.
The review does not establish performance on physical Safari hardware.

Run `npm test` for lane tangents, signals, road edits, demand caps and
five minutes of model time. With a production preview running, use
`python scripts/traffic-smoke.py` for browser controls, offline and portable
parity. Review the integrated city's five-minute appeal separately.


### Live city integration

Press Play to start traffic. On subsequent pauses, visible cars and signals
freeze. A new or reloaded city starts paused and reconstructs traffic on
first play. The main animation frame callback advances visual time separately
from the monthly simulation. Input and city changes invalidate the base map.
A transparent, pointer-inert viewport canvas repaints cars and active lenses
between map redraws. The renderer records visible junctions and overhead
spans during each base pass. Cables remain above vehicles and the selected
tile is protected. Precision construction and map layers hide activity.
Dialogs, window blur and hidden tabs suspend the clock without catch-up.
The Off setting restores the static map. If the vehicle atlas fails to
decode, the city continues to work with static roads.

Run `python scripts/city-activity-smoke.py` against the production preview to
check live traffic, touch, the modal and map controls, storage isolation
on replacement, offline reload and the portable game.

## Stage E1 · coal plant review

[Watch the plant](https://rjrandell79.github.io/riverward/?animation&coal)
or append `?animation&coal` to Riverward.html. The approved plumes now run on the live map using the original coal artwork.
Every generator is energised in the current simulation, even without road
access or customers. The renderer checks the powered set when drawing a
visible plant. There is no separate fuel, output or shutdown model.
Up to 16 visible plants share the particle budget, with 32 cached source
sets per city. Construction, overlays and Off hide the layer. Pausing
freezes it. Undo and demolition remove the corresponding visible sources.

At 80 px, pause and switch the cooling towers and chimney on and off separately
to check the openings against the original artwork. Resume at 26 px to judge
how much of the neighbouring meadow remains visible.

The two towers each sample 12 white steam puffs over 3.2–3.88 seconds.
The chimney samples 14 narrower grey smoke puffs over 4–4.68 seconds.
Each outlet has its own seeded phase, spread and period. A shared breeze
carries all three plumes east. Puffs expand and fade before recycling.
The painter caches four small pixel silhouettes per material and reuses one
position record. It culls individual puffs and accepts a remaining frame
budget. Below 48 px it samples every second puff and below 20 px every
third. Reduced doubles that spacing. Off clears the overlay.

Run `python scripts/animation-smoke.py` against the production preview to
check the two controls, animated and frozen frames, scale, offline access
and the portable page.

## Stage E2 · industrial activity review

[Open the industrial gallery](https://rjrandell79.github.io/riverward/?animation&industry)
or append `?animation&industry` to Riverward.html. Select a family, stage
and variant. Start at 80 px, pause and use Off to compare with the original.
Allow about 15 seconds for intermittent venting. All 36 industrial masters
remain unchanged. The approved effects now run in the city. Developed
sites need power and road access, matching the simulation. Each site
uses its existing family and variant. A level change rebuilds its effects.
The renderer caches up to 96 sites and draws at most 48 in Full or 24
in Reduced, before distance scaling. Industrial vents and coal outlets
share the same frame budget. Outside the viewport, no site is painted.

| Existing atlas family | Activity to check |
| --- | --- |
| Warehousing and logistics | Shutters move above parked cabs. A sample delivery passes in the left lane. |
| Light manufacturing | One to three fans turn below the sawtooth roofs. Only the first releases a faint wisp. |
| Food processing | Fans on the processing hall vent steam intermittently. The silos remain sealed. |
| Heavy manufacturing | One to three smoking stacks follow the mirrored layout. The two furnace openings brighten independently. |
| Chemical processing | A brief release comes from each narrow process tower. The storage tanks stay clear. |
| High-tech manufacturing | Faint equipment lights and cooling fans where fitted. No exhaust. |

The delivery pass demonstrates the approved vehicle art on an isolated
gallery road. Live deliveries already use the connected traffic network.
Do not add a scripted drive across a live plot. Port and shipyard cranes
and extraction dust need future building families. Neither exists in the
current atlas. Education-based progression remains separate.

Resolve attachment coordinates once per site from the original 192 px
master. Stage controls the number of active fixtures. Tile and channel
seeds vary timing. Eight cached rotor frames cover the blades only.
Shutters and furnaces appear from 26 px and fans and indicator lights
from 48 px. Steam drops out below 20 px. Reduced slows machinery and
thins emissions. Off clears the entire motion layer.

Run `python scripts/industry-activity-smoke.py` against a production preview
for the 36 base images, motion in each family, pause, zoom, narrow screens,
offline reload and the standalone gallery.

## Stage F · water review

[Open the water gallery](https://rjrandell79.github.io/riverward/?animation&water)
or append `?animation&water` to Riverward.html. The approved effects are live. Visible water cells register their terrain
masks during the map pass. The renderer caches seeded positions for visited
tiles until a city change and sorts visible candidates on map invalidation.
The original bed, banks and reeds stay on the base canvas. Water-only views
limit overlay updates to 15 Hz in Full and 10 Hz in Reduced. Views with
traffic or machinery use their existing clock. Run
`python scripts/live-water-smoke.py` to check the river with no roads,
including pause and Off in a portable page with networking disabled.

Compare the bend, island, lake, one-tile channel and open water at 80 px
and 26 px. Leave the island running for 30 seconds to see how the small
rings and glints come and go. Pause freezes the current view. Off restores
the original still surface.

- Build the bed, banks, capes and reeds once per layout. During animation
  the existing static highlights draw at 26–58% opacity to reduce repetition.
  All moving details use colours from the original water palette.
- Each wet cell has three seeded positions. Cardinal edges and exposed
  diagonal corners constrain the whole mark. A separate shallow position
  sits just inside the bank. Land has no animation sources.
- Each interval lasts 6.8–11.5 seconds. A glint drifts east for 49% of
  the interval. An occasional ring expands for 36%. Both fade to zero
  before the next position. Only small rectangles on the overlay change.
- Full caps visible marks at 48. Reduced caps them at 16, slows time to
  65% and omits rings. Both halve the limit below 48 px and quarter it
  below 20 px. The lowest detail also suppresses shallow marks.
- Unit tests sample all 256 cardinal and diagonal combinations at the
  native pixel scale. Run `python scripts/water-activity-smoke.py` against
  the production preview to check motion, frozen backgrounds, pause,
  reduced-motion startup, Off, offline and standalone rendering.

The production bundle now exceeds Vite's 500 kB warning threshold with
inline building art and the galleries included. Keep the current portable
and offline packaging for this review. Check startup and animation frame
costs separately during Stage H.


## Stage G · secondary detail

The approved industrial studies supply turning roof fans and discreet
equipment lights. Keep those at close zoom. Smoke and steam drift east.
Flags and flocks remain optional future studies. Evaluate them after the
five-minute device review to avoid drawing attention away from local
traffic and the player's construction work.

## Stages H and I · delivery

[Review measurements, device checks and limitations](ACTIVITY-REVIEW.md).
Production builds include the gallery, offline cache manifest and portable
page. Every activity object is transient. The feature leaves the core
simulation and v2 save schema unchanged.
