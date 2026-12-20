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

## Phase 2.2 · v0.1.4

PR #4 delivered all existing residential, commercial, industrial and coal station artwork. Keep level-based population until partial occupancy has a balanced simulation model. Check visual distinction and scroll performance on iPhone before extending the atlas.

Commercial buildings joined PR #4 after gallery approval. Phase 2.4 adds activity to powered industrial sites with road access.

## Phase 2.3 · v0.1.5 · awaiting iPhone acceptance

Phase 2.2 delivered all existing residential, commercial, industrial and coal plant artwork. The first approved landscape collection is live with eight meadows, eight woodland overlays and six rock formations. Water and shorelines are integrated. Roads and junctions are integrated. All four collections are approved and integrated. Final physical iPhone acceptance remains open.

## Later simulation work

- Define signed RCI demand and its relationship to out-migration, business closures and falling development levels. Decide how long vacant buildings remain, whether to show dilapidation or a return to an empty zone, and what triggers redevelopment. The current UI accepts signed scores, while the model still emits 0–100.
- Plan the distinct costs, effects and siting rules for police and fire stations, docks, airports, parks and nuclear power plants before adding tools. See UI-DESIGN.md for the proposed grouping.

## Future residential services and condition

The [condition proposal](ART-DIRECTION.md#building-condition-deferred) depends on actual occupancy and vacancy duration. Schedule abandonment rules and deterioration sprites together in a later PR.

### Hospital (deferred design decision)

Create one dedicated hospital graphic associated with residential demand. It should be recognisable across the city and selected independently of residential density, land value and house variants. Give it its own service identity so residential promotion or a change in local value cannot replace it. Consider a 3 × 3 footprint with an ambulance entrance and a prominent H. Size, operating cost and capacity remain open.

Evaluate two ways to meet demand.

1. Provide one hospital per agreed population increment. At each threshold, compare required capacity with existing and pending hospitals. Rank vacant, buildable, powered sites with road access by the unserved residents reachable nearby. Use stable tie-breaking and report unmet need if no suitable site exists. Protect occupied housing and player infrastructure.
2. Unlock a healthcare option in the residential tools when population warrants it. Show unmet need and prospective coverage, then let the player place and confirm a hospital through precision construction.

Compare automatic provision with player choice on growing and shrinking towns, disconnected districts and constrained sites. Decide the population increment, first unlock, demand buffer and treatment of surplus capacity after testing. Avoid duplicate demand after a reload or automatic demolition when population briefly dips. No hospital art, thresholds, service rules or UI are included in PR #4.

### Residential variety after the first commercial and industrial collections

The four house designs and two intermediate and dense designs per land-value band are accepted. Retain the 32 developed residential sprites. Reassess repetition on a large city with adjacent same-value blocks once residential, commercial and industrial artwork can be viewed together. If repetition is visible, trial an enclosed courtyard block and a slender tower with low wings as third variants across all four bands. This would add eight sprites, bringing the total to 40. Preserve existing assignments when expanding the variant pool. The separate hospital option above remains independent of this count and of density and land value.

### Commercial integration

Both commercial designs per stage and land-value band are live. [Compare the 24 sprites](https://rjrandell79.github.io/riverward/commercial.html). The commercial H marks a rooftop landing circle. Future healthcare signage should be clearly distinguishable. The industrial gallery is linked from the commercial gallery.

### Industrial integration

All 36 industrial designs are live. The city seed and site location determine a stable visual family and variant. Review neighbouring sites at phone scale and keep the current mapping for established sites when introducing education.

## Future feature · Education and industrial development

Give the player a long-term reason to invest in education. As more residents gain skills, a larger share of new industrial sites should develop into high-tech businesses. A city could start with engineering works and warehouses, then attract electronics manufacturers while its original factories continue operating.

Explore schools, technical colleges and universities as ways to build skills over time. Show the workforce education trend alongside the mix of newly opened industries so players can see the effect of investment. Facility types, costs, coverage, training time and the strength of the effect remain open for balancing.

See the [proposed simulation rules](SIMULATION.md#education-and-industrial-development). This is deferred beyond the sprite work.

### Phase 2.3 · second artwork review

The landscape and Safari recovery were confirmed working on iPhone.
All 31 approved water and shoreline sprites are live.
Flow, small waves and ripple animation remain deferred.

### Phase 2.3 · roads and junctions

The approved third collection is live. All 16 road masks use the same sprites
in the gallery and simulation. Lamps and static signals appear at maximum zoom.

### Phase 2.3 · electricity and crossings

The approved timber poles and paired wires share the production renderer.
Both perpendicular spans leave the road free of poles. See the [profile and
validation results](SPRITE-SYSTEM.md#phase-23-validation). Physical iPhone
acceptance remains open.

### Future sprint · visible traffic and congestion mapping

Local visual queues can form at signals and blocked exits. The current
traffic score is shared across a connected road component, so it cannot
identify a particular bottleneck. A future simulation could measure
per-segment demand and road capacity, then align the traffic overlay with
local delays. Evaluate congestion penalties, pollution and economic effects
separately before changing city outcomes. Individual citizens, commuting
and public transport are future systems, outside Phase 2.4.

### Future sprint · emergency vehicle dispatch

Once emergency service buildings are available, show vehicles leaving their
own building tile and joining the connected road at the entrance.

- Police cars leave police stations.
- Fire engines leave fire stations.
- Ambulances leave hospitals.

Reuse the left-hand traffic system for onward travel. If the entrance has
no road connection, keep the vehicle at the building. Emergency vehicles
and dispatch are outside Phase 2.4.

## Phase 2.4 · Animation and city activity

[Stage B](ANIMATION.md) provides the visual clock and review gallery.
[Vehicle artwork](ANIMATION.md#stage-c--vehicle-artwork-review) is approved.
[Moving traffic and junctions](ANIMATION.md#stage-d--moving-traffic-and-signals) including dead-end U-turns are approved and integrated. Keep unapproved studies outside the live map.

[Coal steam and smoke](ANIMATION.md#stage-e1--coal-plant-review) are approved and integrated.

[Industrial activity](ANIMATION.md#stage-e2--industrial-activity-review) is approved and integrated. Reserve shipyard machinery and extraction dust for future artwork. The current atlas includes food processing and chemical processing.

[Water activity](ANIMATION.md#stage-f--water-review) is approved and integrated. Rooftop fans and indicators provide the secondary details for this phase. Consider flags and birds after [device review](ACTIVITY-REVIEW.md).

### Traffic queues and player decisions

Players should see where a dense neighbourhood or a poorly connected
street funnels vehicles into a bottleneck. In Phase 2.4, queues can emerge
from vehicles waiting for a signal, another vehicle or a clear exit.
Keep these visual and local. For later congestion work, test whether giving
a crowded district a second outlet relieves the original queue. See the
[comparison scenario](ANIMATION.md#queues-and-planning).

### Open question · pedestrians at maximum zoom

Would a few pedestrians on the pavements at 80 CSS pixels per tile make
busy streets feel more alive? Try watching a shopping street and a quiet
residential road. Check whether people are recognisable beside the cars,
whether they compete with signals and placement guides, and what they cost
on an iPhone. Keep this as a future design question. Pedestrian movement
and individual citizen simulation are outside Phase 2.4.

### Five-minute review

At the end of the sprint, pick a view of a working city, press Play at 1×
and leave the controls alone for five minutes. Note what caught your eye,
what repeated too often and where you wanted to keep watching.

**Would you happily leave Riverward running for five minutes without
touching anything, just to watch your city go about its business?**
