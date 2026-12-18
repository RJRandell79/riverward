# Sprite system

## Drawing

src/rendering/atlas.ts builds a production manifest of 201 records across eight atlases, including the original 95 building and plot records. The first 128 rows of the 768 × 896 PNG hold 16 houses, a green plot and a transparent marker. Four 192px rows below hold two intermediate and two dense variants per band, left to right in ascending land value. The residential atlas uses 2.625 MiB of decoded RGBA. The commercial atlas adds 3.375 MiB and the industrial atlas adds 5.0625 MiB.

Register each atlas URL and expected size in atlases. Add records with unique IDs, atlas name, source x/y and dimensions in pixels, footprint columns/rows and a zero-based anchor in tiles. The renderer subtracts the anchor from the supplied map cell, then rounds both destination edges with the camera transforms. A house anchors at (0,0), a tower at (1,1). Repeated sprite calls composite transparent layers. Optional frames reference sprite IDs, connectivity can identify a neighbour mask and attachments can name source-pixel coordinates. Playback and terrain rules are future work.

Startup validates rectangles, anchors, duplicate IDs and frame links. Vite inlines housing, commerce and the 192 × 192 coal plant in the hashed JS bundle. The map and gallery share external industrial, landscape, water, road and electricity PNGs. The offline worker caches all five and includes their bytes in the cache version. The portable build embeds all five as data URLs. Decode runs once at startup and triggers a redraw. While loading or on decode failure the map retains its procedural fallback. A missing required source file fails the build. The gallery reports decode failure directly.

The renderer traverses visible terrain, roads and wires. It deduplicates the owners of visible tiles, including clipped lots, before drawing zoning and buildings. Heat maps or zoning then precede warning flags, the construction grid and finally previews or focus. The zoning layer follows ownership across all nine cells. Below 48 device pixels per tile filtering reduces aliasing. Near native size and above, use nearest neighbour. Existing animation-frame scheduling coalesces redraws.

## Residential data

The layout hashes the city seed and anchor index. Stable bit slices select plot variants and a starting point on the eight-cell ring. Striding three places visits all eight once. The same variant index persists when a finish changes. No simulation RNG is involved.

Level zero shows plots and R. At level one, draw ceil(8 × population / 40), clamped to 0–8. The simulation awards the entire 40 at promotion. Progress measures months of pressure and cannot indicate occupancy. Consequently live play shows all eight together and removes them together on a downgrade to zero. Only fixtures use partial populations. At levels two and three draw one whole-zone image. Demotion restores the prior layout.

The centre tile determines the finish. Starter home values at month 13 were 20, 53, 57, 65 and 74 (twice). The formula caps value at 80. Initial bands are 0–39, 40–54, 55–68 and 69–80. src/core/appearance.ts controls these boundaries. Each month uses the pre-tick field, moving up at boundary + 2 and down below boundary − 2, allowing a jump across several bands. Until the first sample, derive a band from the current field. The inspector reports the exact tapped tile. It can differ from the centre. See SIMULATION.md for persistence.

## Commercial development

An empty commercial zone retains its blue C. Levels 1, 2 and 3 each draw one full 3 × 3 anchored sprite. The commercial PNG has four columns for the same land-value bands and six rows pairing the two designs at each level. Choose column by the same centre-tile sampling and monthly hysteresis as housing. The low bit of the stable plot hash selects A or B through growth, decline and changes in finish. The source row is twice the zero-based development index plus that bit. If decoding fails, use the existing procedural commercial drawing.

The online gallery reads public/commercial.png directly. The inline build setting ensures the identical source is included in the offline map and standalone game without a second network request.

## Industrial development

Vacant sites retain the yellow I. Each developed industrial zone draws one centre-anchored 192px sprite. The six rows correspond to logistics, light manufacturing, food, heavy manufacturing, chemicals and high-tech. The source column is twice the zero-based development stage plus the variant bit.

The stable plot hash modulo 12 selects one of six families and two variants. The inspector uses the same mapping for every tile in the footprint. No land-value field, time, simulation randomness or extra save data is needed. A cleared and rebuilt site at the same coordinates in the same city also retains its design family. Changing this mapping would change the appearance of existing saves.

## Review and profiling

Open ?sprites at the game root. The isolated entry skips game startup, the clock and all save operations. Use 19, 26, 64 and 80 CSS pixels per tile. It includes 6 progression examples, 12 comparisons and 32 developed variants.

With Python Playwright and Chromium, run `npm run dev -- --host 127.0.0.1` and `python scripts/dense.py` in another terminal. Set CHROMIUM to a browser executable if needed. This synthetic stress scene fills a grass grid with 441 zones, cycling all stages and finishes, with warning flags. It bypasses city construction constraints. Camera panning at 390/21 CSS pixels per tile covers a 390 × 591 canvas at DPR 3. Headless desktop Chromium 158, 20 warm-up and 120 measured frames, gave median/p95 drawing submission of 1.5/2.2 ms and frame intervals of 16.7/16.7 ms. These timings exclude simulation and do not isolate GPU completion. Physical Safari testing remains open.


## Phase 2.3 — terrain foundation (in progress)

The shared Sprite record now accepts environment, layer and transitionMask metadata. Environmental entries must occupy one 64 × 64 tile, have a non-negative integer variant and a category-compatible layer. Cardinal connectivity and each transition mask are four-bit values. Existing records and atlas URLs are unchanged.

src/rendering/connectivity.ts provides pure cardinal masks (N=1, E=2, S=4, W=8), diagonal masks (NE=1, SE=2, SW=4, NW=8), shoreline classification relative to the centre tile, and independent road and wire visual masks. Out-of-map neighbours do not contribute. Electrical relay through buildings is not a visual cable connection. terrainVariant hashes seed, tile, category and mask independently of simulation RNG.

The perpendicular crossing predicate recognises road/wire pairs 5/10 and 10/5. The construction preview validates the proposed drag and neighbouring crossings, preserves legacy saves, and allows demolition and undo. The historical built-in Alderwick fixture retains its original layout. See SIMULATION.md.

public/terrain.html forwards to an isolated diagnostic and shared-atlas gallery with 19/26/64/80 CSS pixel scales, grid and mask labels. Only the network diagrams remain placeholders. It does not run the simulation or access persistence.

Before integrating each collection obtain explicit approval of its exact PNG. Extend offline and portable builds when external atlases are registered. Retain procedural fallbacks and all existing building assets.

### Connectivity cache and production review

The renderer retains one ConnectivityCache per canvas using a WeakMap. Terrain cardinal/diagonal arrays rebuild only when the immutable map reference changes. Road/wire arrays compare infrastructure kinds when the immutable lot dictionary changes, and recompute only changed cells and their orthogonal neighbours. Pan, zoom, tax changes and repeated frames reuse the cache. Growth snapshots may scan lot keys but do not invalidate unchanged infrastructure. Undo and import are handled by the same snapshot comparison. Four 4096-byte arrays cost 16 KiB per canvas. Roads and wires select approved sprites from the cached masks.

The terrain.html entry forwards to the isolated ?terrain route in the existing Vite entry. This preserves the single-entry portable build. Registered environmental assets and approved building references are drawn with the shared manifest, preload and sprite functions. The gallery builds example networks using the same core connectivity helpers.

A straight crossing draws a pair of continuous perpendicular wires across the road, even when its endpoints are building footprints instead of wire tiles. The procedural fallback omits the pole for all crossings. Historical parallel overlaps display the saved wire axis. Unusual legacy junctions use procedural pole-free pairs along the actual wire mask.

### Landscape rendering

The approved 512 × 192 sheet adds 384 KiB of decoded RGBA for a total of 11.578125 MiB across five PNGs. The map and gallery use the same sample function and production renderer. LandscapeCache stores the selected meadow and optional detail ID on first use per visible tile. The cache is bounded by map size and resets when the seed or terrain array changes. No fields are saved.

Draw meadow first, then transparent forest or rock. Grass extends to the water boundary. Sand is confined to the water side. Occupied infrastructure tiles suppress trees, and opaque zone footprints skip terrain drawing entirely while remaining eligible for clipped building rendering. Undo restores the original deterministic selection. The procedural fallback remains available during loading and on decode failure.

After npm run portable, start npm run preview and run CHROMIUM=/path/to/chromium python scripts/landscape-smoke.py against the local preview. The test compares the online, offline and portable canvas pixels, checks the offline gallery and blocks landscape.png and water.png separately to exercise fallback.

### Approved water and shorelines

The map and gallery share the same production registry and waterLayers function.
The 512 × 256 water sheet adds 512 KiB decoded, bringing the six atlases to
12.078125 MiB of raw RGBA. LandscapeCache stores each visible water cell’s
ordered sprite IDs on first use. Changing seed or map resets those choices.
While the sheet loads or if decoding fails, water falls back to procedural colours.
The land-side sand rectangle is retired, including during fallback.

| Slots | Contents |
| --- | --- |
| 0–3 | Four opaque beds |
| 4–7 | Four transparent ripple patterns |
| 8 | Empty, since cardinal mask zero needs no bank |
| 9–23 | One transparent bank per nonzero cardinal land mask |
| 24–27 | Rounded cap for NE, SE, SW and NW respectively |
| 28–31 | Optional reeds and stones on N, E, S and W respectively |

Each water cell composes the bed, surface, bank, isolated diagonal caps and
occasional edge details. At an NE land contact, for example, draw the cap
only when both north and east are water. The other corners rotate this rule.
The generator compares the cap pixels with straight edges. Out-of-map
neighbours never generate phantom land. No save fields or terrain changes.

For future animation, use the optional Sprite.frames list on ripple records,
keeping spatial variants distinct from temporal frames. Surface motion can
use a shared visual clock, deterministic tile phases and optional directional
flow artwork. Keep waves or foam masked to the wet side of the bank. Avoid
scrolling the coastline itself. No frame loop or water-flow model is included.

### Approved roads and junctions

The map and isolated gallery share drawRoad and the production registry.
The 256 × 576 transparent roads.png adds 576 KiB decoded, bringing the seven
sheets to 12.640625 MiB of RGBA. Offline and single-file builds include it.
The map uses the cached road mask and falls back to procedural roads while
the image is unavailable. Static lens lists are computed once per mask.

Slots 0–15 correspond directly to the N/E/S/W road mask. Slots 16–22 overlay
lamps or signal posts for masks 5, 10, 7, 11, 13, 14 and 15 in that order.
Slot 23 is empty. Slots 24–35 are transparent active lenses, with one row
each for red, amber and green and columns ordered north, east, south, west.
The static display chooses green for north–south and red for east–west.
The north-east head faces away, so its north lens frames remain unused in all phases.
A future visual timer can change either axis through signalLenses without
redrawing the housing or altering road connectivity. Each source rectangle is 64 × 64. Overlay selection uses the
camera's maximum CSS zoom regardless of device pixel ratio. Road/power tiles
reserve the detail area for the overhead cable. The street scenes use actual
orthogonal infrastructure masks from isolated lot fixtures.

The generator compares every exit pixel with the corresponding straight and
checks that unconnected edges are transparent. Run scripts/roads-smoke.py
against a production preview to check that high-detail hardware only appears
at maximum zoom, and compare the online, offline and portable scenes.

### Approved electricity sheet

The map and gallery use the same electricity.png registry, electricityId
selector and sprite function. Its 384 × 192 surface adds 288 KiB decoded.
All eight PNGs total 12.921875 MiB of raw RGBA before browser overhead.
Offline hashing and portable embedding include the approved PNG.

Read the six-column sheet in row order. Slots 0–15 use the visual wire mask,
including an isolated pole at zero. The generator bakes the same wooden pole and
selected half-spans into each tile for one draw call. Slots 16 and 17 carry
only a north–south or east–west pair of wires respectively. Draw the approved road
first with street furniture suppressed. A straight road mask of 10 selects
slot 16 and a mask of 5 selects slot 17, including connections to zone edges
where the visual wire mask may be empty. No cable enters a building tile.

Vertical wires use x coordinates 25 and 39, horizontal wires y coordinates
16 and 30. Each wire occupies two source pixels ending at that coordinate.
The generator verifies the four bends pixel by pixel and compares all edges
with the two unsupported spans.
Run scripts/electricity-smoke.py against the production preview to check
the gallery at all four scales and compare online, offline and portable pixels.

## Phase 2.3 validation

The production manifest contains the original 95 records plus 22 landscape,
31 water, 35 road and 18 electricity sprites. The final collection adds
3,831 compressed bytes. To extend it, regenerate the PNG with the documented
script, register the new source rectangles and paired attachments, validate
mask coverage and check the isolated gallery before enabling new artwork.

The table shows median / p95 in milliseconds for PR #4 at 1ac2fbc and the
integrated feature. Run `python scripts/terrain-profile.py <baseline-url> <feature-url>`
with both Vite development servers running. Set CHROMIUM if needed.

| Scene | PR #4 draw | Feature draw | PR #4 interval | Feature interval |
| --- | --- | --- | --- | --- |
| Dense, 441 residential lots | 1.4 / 2.5 | 0.6 / 1.1 | 16.7 / 16.7 | 16.7 / 16.7 |
| Undeveloped river valley | 4.1 / 6.9 | 1.8 / 2.8 | 16.7 / 16.7 | 16.7 / 16.8 |
| Mixed Alderwick | 3.5 / 5.7 | 2.1 / 3.3 | 16.7 / 16.8 | 16.7 / 16.8 |

Headless Linux Chromium 158.0.8127.0 used a 390 × 844 viewport, a 390 × 591
CSS canvas at DPR 3 (1170 × 1773 backing pixels), and 390/21 CSS pixels per tile.
Each pan used 20 warm-up and 120 measured frames. Timings cover submission,
excluding simulation and GPU completion. These desktop measurements do not
establish iPhone Safari performance.

Chromium touch emulation covered road and wire drags, a confirmed crossing,
clear and undo with exact expenditure, overlays, pinch, pan, cancellation and
save reload. A temporary v0.1.4 profile with a purchased road retained identical
autosave data after the service worker update and an offline reload. Blocked
PNG requests exercised fallback. The electricity smoke test compares the live
canvas and four gallery examples across online, offline and portable modes.
Physical device checks remain open in the pull request.
