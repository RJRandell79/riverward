# Riverward

Build an open-ended city in a seeded river valley. The first visit opens Alderwick paused. Press Play to watch it develop or choose **Menu → New city** for empty land, a custom seed and a starting treasury.

## First district

1. Place a coal plant in the central meadow. Every block occupies the tapped tile and its eight neighbours.
2. Drag a road. Place residential and industrial zones against the same road with their edges touching it. Keep homes away from smoke when space permits.
3. Drag a power line from beside the station to any edge of a block. A line can cross a straight road at 90 degrees. Zones on opposite sides can be the endpoints. Blocks sharing an edge pass power on immediately, even when vacant. Diagonal contact alone does not connect them.
4. Confirm each preview. Press Play and wait four months for the first buildings. Add commercial zones once people move in.
5. Tap Treasury or Demand for demand, electricity and finances. Aim for a positive annual balance. Taxes settle at the end of December.

## Controls and storage

- Inspect by tapping. Drag to pan in Inspect. Use two fingers to pan or pinch in any tool, or use the wheel and zoom buttons.
- Construction suspends the clock. Drag to reposition a block or trace a path. Cancel is free. Confirm returns to Inspect and resumes the previous clock setting. Tap Speed to switch between 1× and 4×. Play changes to Pause while running and Paused during construction.
- The curved arrow restores the full city immediately before a purchase, including time and tax. Up to 30 transactions are held in memory. Loading clears history.
- Red flags indicate missing access or power. Tap for details. Layers show power, land value, pollution, traffic and zoning.
- Menu includes three manual slots labelled by city and date. Autosave runs after builds, tax changes, every six months and on hiding the page where supported. Cities reopen paused. IndexedDB falls back to localStorage if the database cannot open. Quotas, private browsing and eviction can prevent persistence. Export JSON before clearing data, changing browsers or switching hosts.

**Precision building** · Construction tools zoom to 80 pixels per tile and show a stronger grid. Pinch or use the zoom buttons to adjust the view. Switching tools keeps that scale. Confirm, cancel or select Inspect to restore the previous scale. Toggle auto-zoom in Menu → About Riverward. The setting stays on this device.

## Phase 2.4 · Animation and city activity · v0.1.6

Press Play to watch Alderwick. At the closest zoom, follow a vehicle through a signal change or inspect the fans and furnace doors. Pause freezes activity. The 4× simulation setting caps visual playback at 1.5×. Saves keep the city and reconstruct activity on Play.

**Test a dense city** · In Menu → Performance test, add [Stresswick](docs/ACTIVITY-SOAK.md#run-stresswick-on-an-iphone) to the first empty manual slot. Back up your city before loading Stresswick because Load replaces your autosave.

[Benchmarks, screenshots and iPhone 16 checklist](docs/ACTIVITY-REVIEW.md)

### Animation gallery

[Open the animation gallery](https://rjrandell79.github.io/riverward/animation.html) · [Technical notes](docs/ANIMATION.md)

[Vehicle gallery](https://rjrandell79.github.io/riverward/?animation&vehicles) · [Review sheet](docs/screens/vehicle-study.png) · [Source atlas](public/vehicles.png)

[Watch traffic and signals](https://rjrandell79.github.io/riverward/?animation&traffic) in the Stage D gallery. Try the Busy district at 32 px, then choose 80 px to inspect the lights. Press Play in Alderwick to see the approved traffic and signals on the live map.

[Review the coal plant](https://rjrandell79.github.io/riverward/?animation&coal) in the gallery. Toggle the cooling towers and chimney independently. The same plumes appear on the live map during play.

[Review industrial activity](https://rjrandell79.github.io/riverward/?animation&industry) across six families, three stages and two variants. Powered, road-connected sites now show the approved activity during play.

[Review water animation](https://rjrandell79.github.io/riverward/?animation&water) in five landscapes. Press Play in the live map and pan west from Alderwick to see the same movement on the river.

The gallery also includes a static vehicle study, lane markers and coal plant attachment positions. Menu → Preferences offers Full, Reduced and Off. Construction and overlays hide activity.

## Electricity artwork · v0.1.5

[Review the gallery](https://rjrandell79.github.io/riverward/terrain.html) · [Sprite sheet](public/electricity.png) · [Coal station to industry](docs/screens/electricity.webp) · [Four bends](docs/screens/bends.webp)

Compare the wooden poles at 19 and 26 px, then inspect the crossarms at 80 px. The two perpendicular crossings carry two parallel wires without a support. The live map uses the approved sheet. [Performance and acceptance notes](docs/SPRITE-SYSTEM.md#phase-23-validation) cover the feature build.

| Alderwick v0.1.4 | Alderwick v0.1.5 | New crossing at maximum zoom |
| --- | --- | --- |
| ![Previous map](docs/screens/phase23-old.webp) | ![Integrated sprites](docs/screens/phase23-new.webp) | ![Paired wires over the road](docs/screens/phase23-cross.webp) |

## Roads and junctions · v0.1.5

[Open the gallery](https://rjrandell79.github.io/riverward/terrain.html) · [Road sheet](public/roads.png) · [High Street](docs/screens/roads.webp) · [Alderwick in the simulation](docs/screens/roads-live.webp)

Compare the sixteen road connections at 19, 26 and 64 px. Choose 80 px to inspect lampposts and traffic lights. The simulation uses the same sheet. Crossings leave space for paired overhead wires.

## Landscape artwork · v0.1.5 preview

[Terrain gallery](https://rjrandell79.github.io/riverward/terrain.html) · [Landscape sheet](public/landscape.png) · [Water sheet](public/water.png)

The game and gallery share eight meadow tiles, eight woodland overlays and six rock formations. The 31 water sprites combine riverbeds, surface ripples, banks, rounded corners and reeds. Beaches stay on the water side of the grid. These Chromium captures show the same Alderwick view at 390 × 844 CSS pixels.

| Before | Approved landscape | With water and shorelines |
| --- | --- | --- |
| ![Alderwick before integration](docs/screens/landscape-before.webp) | ![Alderwick with the new landscape](docs/screens/landscape-after.webp) | ![Alderwick riverbanks](docs/screens/water-after.webp) |

## Zone artwork · v0.1.4

[Open the sprite gallery](https://rjrandell79.github.io/riverward/?sprites) or append `?sprites` to the local URL. Compare all four land-value bands and scales without opening a saved city. Use Map layers → Zoning to see full footprints in town. Level one adds eight homes together. The partial examples are fixtures. [Art direction](docs/ART-DIRECTION.md) · [Sprite system](docs/SPRITE-SYSTEM.md).

[Commercial gallery](https://rjrandell79.github.io/riverward/commercial.html) shows both designs for every stage and land value. Empty commercial sites show C, then develop into shopfronts, offices and towers. The approved sprites are embedded for offline and portable gameplay.

[Industrial gallery](https://rjrandell79.github.io/riverward/industrial.html) shows 36 designs. Tap a developed industrial block in Inspect mode to identify its family. Each site keeps the same family through growth and decline regardless of land value. All families use the same jobs, power and pollution rules.

Existing v1 and earlier v2 cities load automatically. New saves use v2 to retain finishes. Keep a backup from the previous build if you plan to roll back. Earlier v0.1.4 previews cannot read saved commercial finishes.

## Development

Use Node 22.12+ and npm. Run `npm ci`, then `npm run dev` and open the printed URL. Run `npm run check`, `npm test` and `npm run build` before committing. Use `npm run preview` to serve dist. For a downloadable file, `npm run portable` produces dist/Riverward.html. Open it directly in a browser that supports local scripts. Local file storage varies by browser.

The browser-independent model lives in src/core. Grid and world define the map, commands validate immutable edits, networks calculates connectivity, simulation advances monthly and save validates versioned snapshots. Camera translates pointer input. Render draws only visible tiles on a high-DPI canvas. Main connects controls, clock and storage. See [design](docs/DESIGN.md), [simulation](docs/SIMULATION.md) and [roadmap](docs/ROADMAP.md).

## GitHub Pages

Choose **Settings → Pages → Build and deployment → GitHub Actions**. Allow `feature/*` and `fix/*` in the github-pages environment. Pushes to these branches run checks and publish `dist` to one shared preview URL. Check the version and seven-character commit ID in Menu → About Riverward before testing. Local builds show `local`.

Keep `main` protected with a required PR and the `verify` check. Merge only after explicit mobile acceptance. Merges into `main` do not publish automatically. Manual dispatch still requires an allowed branch.

Expected address after deployment is [Riverward on Pages](https://rjrandell79.github.io/riverward/). Vite generates relative asset URLs. The production service worker caches the app after a successful online load on HTTPS or localhost. Close old tabs to activate a new build.

## Phase 2.1 controls

Tap **Treasury** for tax and accounts or **Demand** for the three scores. The date shows when construction suspends the clock. Select a tool, preview on the map and check the remaining balance before buying. The path price counts only changed tiles. Press Escape or Cancel to leave construction. Tap a tile in Inspect for a live report. The layer button opens the map list and the adjacent × returns to normal.

| Previous | Dashboard | Inspection | Purchase |
| --- | --- | --- | --- |
| ![Previous dashboard](docs/screens/before.webp) | ![Dashboard](docs/screens/after.webp) | ![Inspecting a commercial zone](docs/screens/sheet.webp) | ![Five road tiles](docs/screens/purchase.webp) |

See [UI conventions](docs/UI-DESIGN.md). Optional browser regression checks require Python Playwright with Chromium. Run `npm run build`, start `npm run preview` and run `python scripts/ui-smoke.py http://127.0.0.1:4173/` from another terminal against the local preview. Set CHROMIUM for a custom executable. The test uses an isolated browser context.

### If the page opens blank

Keep Safari website data intact. Clearing it can erase locally saved cities.
Open [the single-file game](https://rjrandell79.github.io/riverward/Riverward.html)
online in your usual browser profile. This loads the code, styles and graphics
in one document on the same origin, so your normal saved cities remain available.
Close other Riverward tabs before playing to avoid overlapping autosaves.
After exporting a backup, close all Riverward tabs and reopen the normal link
to pick up the updated offline worker. Private browsing has separate storage.

Run `python scripts/startup-smoke.py` against a clean local production preview
to test stale page recovery and same-origin saves.
