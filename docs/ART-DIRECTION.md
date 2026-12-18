# Riverward architecture

Keep the camera directly overhead. Streets and plots meet at right angles. Inside each footprint, pull the roof towards the north to expose a south-facing façade. Combine stepped decks and separate shadows with short runs of windows or balconies. The south edge marks the entrance. Never move the selection box or extend paint onto a neighbour.

Light comes from the north-west. Use cream (#fff1cb) for lit edges, ink (#263842) for deep recesses, slate (#536679) for roofs and glazing in cool blue-green. Reserve warm brick and terracotta for pitched roofs and accents. Darken the receiving surface to cast a shadow towards the south-east. Leave room for the shadow inside the plot.

## Reading a street

- Empty plots use a divided green lawn. Preserve the central R through the house stage.
- Houses use a single 64 × 64 tile, a pitched roof and one short window row. Vary roof hips, gardens, paths, drives and planting.
- Intermediate blocks have two short rows of windows, a courtyard and two or three wings. The whole 192 × 192 development replaces the individual plots.
- Towers rise above a wider podium. Repeated balcony lines, lift plant and roof setbacks distinguish a slab from a pair of towers. Window rows suggest height and have no numerical relationship to population.

Change the finishes independently of height. Low-value homes have simple functional detailing. Moderate streets gain driveways or brick and balconies. Higher bands introduce mature planting, lighter stone, planters and then roof gardens and water features. Keep occupied buildings in good repair at every band.

For future commercial streets try continuous glazed frontages and awnings. Give industrial sites sawtooth roofs, loading courts and chimney stacks. Keep service buildings recognisable by outline. Reserve a source-pixel attachment point at a chimney mouth for a separate smoke layer. Future motion should be staggered, respect reduced motion and respond to industrial activity. This release has no animation playback.

## Production

The original pixel artwork is drawn by the geometric and seeded planting routines in scripts/residential.mjs. Run `node scripts/residential.mjs` from the repository root with Node 22.12+ and check in the resulting RGBA PNG alongside changes to the script. The approved generated concept informed the direction. No pixels from it, third-party assets or commercial game artwork are included.

Review at 19px per tile before inspecting at 64 and 80. The hierarchy should survive loss of the fine detail. Review adjacent streets as well as isolated plots.

[Phone comparison](screens/residential.png) · [Starter district](screens/alderwick.png) · [Interactive gallery](https://rjrandell79.github.io/riverward/?sprites)

## Land value at street scale

| Band | Hardstanding | Greenery | House | Shared space and skyline |
|---|---:|---:|---|---|
| Low | 85% | 15% | Compact slate roofs and service yards | Marked tarmac parking, concrete façades and exposed roof equipment |
| Moderate | 55% | 45% | Clay tiles, drives and small gardens | Paved courts, benches, planted beds and warm brick |
| High | 30% | 70% | Large gabled houses with clipped hedges | Tree-lined walks, flower borders, skylights and planted balconies |
| Very high | 15% | 85% | Limestone villas, glass lanterns, copper wings and pools | Formal fountains, gated gardens, projecting entrances, gilded vertical details and glazed penthouses |

The generator measures ground visible outside each building silhouette. It ranks pixels by distance to entrances, drives and paths and paves the target fraction rounded to the nearest pixel. Greenery is the remaining landscaped ground. These percentages apply before shadows, planting, water features, boundary treatments and street furniture. Roof lawns and roof pools have no influence on them. The generator checks all 32 allocations within 0.1 percentage points.

Open the gallery at 19px and choose **Hide values and mix plots**. Each row shows a single density with the same architectural variant across four different values. Compare the rows before opening **Reveal street values**. The order is fixed for repeatable reviews. [Phone street test](screens/streets.png).

## Building condition (deferred)

Keep condition independent of density, location value and architectural variant. Future work requires a real vacancy signal and a record of how long vacancy has lasted. A fall in land value or a single missed month of power must never imply abandonment.

| Proposed condition | Evidence required | Potential treatment |
|---|---|---|
| Occupied | Active residents | Clean base sprite at any land value |
| Partially vacant | Sustained partial occupancy | Fewer balcony furnishings and less active windows |
| Abandoned | Prolonged complete vacancy | Smashed panes, boarding, weeds or an empty pool |
| Derelict | Further sustained disuse | Roof damage and heavier overgrowth |

Keep the last occupied structure visible during any future vacancy period. Define recovery, clearance, redevelopment, transition delays and save migration with the simulation before introducing artwork. Use independently composited, seeded damage layers registered to window, roof and garden locations. Keep warning flags and previews above them. Verify that a low-value occupied terrace stays intact and a vacant luxury tower retains its original identity through save and reload. No condition states, damage graphics or abandonment behaviour ship here.

## Commercial buildings

Run `node scripts/commercial.mjs` to draw the original [commercial sheet](../public/commercial.png) from pixel primitives. The standalone [review page](https://rjrandell79.github.io/riverward/commercial.html) displays the 24 square 192px game sprites. Read each row left to right from low through very high value. Rows pair shop parades and café courts, department stores and office courtyards, then stepped and twin towers. Each graphic fills a 3 × 3 site. They impose no zoning or occupancy rules.

Distinguish commercial properties from homes through canopies, display windows, wide curtain walls, public entrances and roof equipment. At the low end use crowded tarmac yards, crates, skips, exposed plant and faded parking markings while retaining active shopfronts. Move through brick and paving to reflective glazing and planted squares. Reserve gold trim, reflecting pools and the rooftop helipad for the highest band. Flags are static details. A future hospital can use a standalone medical sign away from the roof landing circle.

The game embeds the same PNG used by the online commercial gallery. The accepted residential PNG is unchanged. Run `python scripts/commercial-smoke.py` against a local production preview to check map drawing, offline reload, distinct cells, scaling and controls. Set PORTABLE=dist/Riverward.html after npm run portable to include a file-based check.

## Industrial buildings

[Compare the six families](https://rjrandell79.github.io/riverward/industrial.html) or [open the PNG](../public/industrial.png). Each row of the 1152 × 1152 sheet is one family. Columns run 1A, 1B, 2A, 2B, 3A, 3B. The gallery groups the stages by variant so a reviewer can follow the same site through development. Each cell occupies a 192 × 192 square. Neither axis represents land value.

| Family | Visual cues |
|---|---|
| Warehousing and logistics | Loading bays, articulated lorries and stacked containers |
| Light manufacturing | Terracotta sawtooth roof ridges, machine shops and extraction fans |
| Food processing | Pale silos, green packing halls and planted boundaries |
| Heavy manufacturing | Striped stacks, hot furnace openings, steel stock and overhead cranes |
| Chemical processing | Circular tank farms, connecting pipes and process towers |
| High-tech manufacturing | White assembly halls, blue solar arrays, glazed links and landscaped grounds |

Run `node scripts/industrial.mjs` to regenerate the original pixel artwork. Run `python scripts/industrial-smoke.py` against a local production preview to verify the online gallery. The same pixels appear on the map and in the gallery. Industrial families currently affect appearance and the inspector label only. Education, animation and family-specific economics remain future work.

## Coal power station

Run `node scripts/coal.mjs` to regenerate `public/coal.png`. Compare it with
stage 3 heavy manufacturing at four zoom levels in `public/coal.html`.
The station uses one 192 × 192 sprite across its 3 × 3 footprint, independent
of growth and land value. The twin cooling towers and roof bolt identify it
at low zoom. The conveyor connects the stockpile to the turbine hall.
The map uses the approved static sprite. The chimney attachment at (156, 12)
in source pixels is reserved for future smoke animation.

## Road/power crossings (Phase 2.3)
Draw a continuous pair of overhead wires perpendicular to the road, with no pole, foundation or pole shadow on the crossing tile. A zone footprint may be an endpoint. Never paint cable routes through building artwork. Ordinary line tiles retain their poles. Production artwork remains subject to explicit review.

## Landscape collection 1 · approved and integrated

Open [the isolated terrain gallery](https://rjrandell79.github.io/riverward/terrain.html) and [source sheet](../public/landscape.png).
Run `node scripts/landscape.mjs` with Node 22+ to regenerate the original pixel artwork.
The script uses fixed local seeds, hand-placed tree groups and stone formations, and the
same PNG encoding technique as the residential artwork. No outside assets are used.
The offline cache version includes the PNG bytes. Review any replacement before integration.

Rows contain eight opaque meadows, eight transparent woodland overlays and six transparent
stone overlays, with two unused cells. The 512 × 192 RGBA sheet decodes to 384 KiB.
The map and isolated gallery share these exact pixels. Meadows share a #92aa6d base with short grass strokes
and occasional thin earth. Rounded broadleaf crowns contrast with cooler tiered pines.
Warm stone tops break into cool shaded faces. Shadows fall south-east within each tile.
Evaluate the assembled scenes at 19 and 26 px before inspecting pixels at 64 and 80 px.

## Water and shoreline collection 2 · approved and integrated

[Open the gallery](https://rjrandell79.github.io/riverward/terrain.html) or inspect
[water.png](../public/water.png). Run `node scripts/water.mjs` with Node 22+ to
reproduce the original pixel art. No external art or simulation randomness is used.

The open-water bed uses #487f91 with short low-contrast strokes. Shallows shift
towards #6aa69f and pale olive reflections before reaching a narrow #d7c087 bank.
Pebbles and small reed beds break up selected edges. The entire beach occupies the
water side of the boundary, leaving neighbouring woodland and rock layers on
their own land cells. No tree sprite is drawn on sand. The review gallery keeps
the square grid available for checking where construction stops.

The water surface is static. Keep bright ripple strokes on their own transparent
layer so they can later drift or change shape independently of the fixed banks.
Retain the approved landscape and buildings unchanged.

## Roads and junctions · collection 3 approved

[Gallery](https://rjrandell79.github.io/riverward/terrain.html) · [Original PNG](../public/roads.png) · [High Street at maximum zoom](screens/roads.webp)

Regenerate with `node scripts/roads.mjs` using Node 22+. The script draws original
pixel artwork from distances to straight centre lines and quarter circles. All
paint, lamps and signal heads are drawn in code without third-party art.

A 32 px slate carriageway (#545e67) has darker gutters and light kerbs with
jointed grey paving. Grass shows through the transparent verge. Centre dashes
are one source pixel wide on straights, with seven pixels of warm ivory per
sixteen. Bends carry shorter runs of paint along the arc. At junctions stop the
centre dashes and use a single narrow stop bar on each incoming left-hand lane.
Short stubs end in a rounded kerb. An isolated tile has a compact rectangular pad.

Only at 80 CSS px per tile, show alternating lamp positions along straight runs
and static traffic lights at T-junctions and crossroads. Poles sit on paving
and cast small south-east shadows. Lamp arms point across the kerb, perpendicular
to the adjacent carriageway. On a four-way junction two signal posts carry
lamp arms. All heads stay upright. East and west heads show mirrored side profiles
with projecting visors and a thin edge of the active lens. The north-east head shows only its rear casing and mounting rail.
The south-west head retains its front view.
Signal colours are decorative and have no effect on the simulation.

## Electricity · collection 4 awaiting review

The [gallery](https://rjrandell79.github.io/riverward/terrain.html) pairs the
[original sheet](../public/electricity.png) with approved roads and buildings.
Run `node scripts/electricity.mjs` to reproduce the artwork from pixel primitives.
A timber post carries two ceramic fittings. North–south wires run vertically
and east–west wires run horizontally. At a bend, a diagonal timber brace
supports two nested right angles. The outer wire travels farther on both
axes so the two wires stay separate. A pale edge keeps each wire readable
over asphalt. Both wires continue over roads without a post or its shadow.
The overlay communicates power status. There is no glow or animation.
