# Phase 2.4 · Animation and city activity

[Play Riverward](https://rjrandell79.github.io/riverward/) · [Animation gallery](https://rjrandell79.github.io/riverward/animation.html) · [Portable HTML](https://rjrandell79.github.io/riverward/Riverward.html) · [Technical notes](ANIMATION.md)

Press Play in Alderwick. Follow a car through a junction, then pan west to
the river. The development build is shared by feature and fix branches.
Check the seven-character build identifier under About before testing.

| Alderwick in play | Island at 80 px |
| --- | --- |
| ![Alderwick traffic and active furnaces](screens/activity-alderwick.png) | ![Water gallery with an island and surface ripples](screens/activity-water.png) |

[Close the eastern road](https://rjrandell79.github.io/riverward/?animation&traffic&closed) · [Coal](https://rjrandell79.github.io/riverward/?animation&coal) · [Industry](https://rjrandell79.github.io/riverward/?animation&industry) · [Water](https://rjrandell79.github.io/riverward/?animation&water)

## Desktop measurements · 20 December 2026

Headless Chromium 158.0.8127.0 on desktop Linux with a 390 × 844 CSS px
touch viewport, 3× pixel ratio and 390 × 591 CSS px map. Vite development
servers supplied the renderer modules for main at `81dc967` and the feature.
These results describe this host only. Safari, thermal behaviour, battery
use and sustained device frame rate remain unmeasured.

| Scene | Zones | Vehicles at end | Pan fps main → Full | Pan p95 ms main → Full | Fixed view p95 ms Full |
| --- | ---: | ---: | ---: | ---: | ---: |
| Undeveloped | 0 | 0 | 60.0 → 60.0 | 2.2 → 2.1 | 0.3 |
| Small settlement | 3 | 5 | 59.5 → 60.0 | 1.7 → 1.8 | 0.5 |
| Medium city | 30 | 82 | 60.0 → 60.0 | 1.4 → 2.7 | 0.7 |
| Dense city | 143 | 160 | 60.0 → 60.0 | 1.2 → 1.7 | 0.8 |
| Industrial district | 56 | 158 | 60.0 → 60.0 | 1.2 → 1.8 | 1.3 |
| Water-heavy | 0 | 0 | 60.0 → 59.5 | 2.5 → 2.8 | 0.1 |

The largest measured increase during panning was 1.3 ms in the medium
city. The water-heavy scene had the highest absolute submission time.
Each p95 is the 95th percentile of JavaScript time to update activity
and issue canvas commands. It excludes deferred GPU work. Main submitted
no animation work at rest. Browser frame intervals during panning had
a p95 of 16.7–16.8 ms across both versions. Browser callback cadence is
distinct from water-only repaint frequency, which is capped at 15 Hz in Full.

For each scene the harness discards 30 warm-up frames and samples 120
frames each at rest and while panning five tiles either side of centre.
It uses fixed simulation snapshots, synthetic road grids on grass,
generated terrain and a synthetic flooded strip. It excludes startup,
monthly ticks, storage and UI updates. These short samples cannot establish
small performance differences. The feature water sample was rerun
separately after a development server reload interrupted the first run.

To reproduce, run a Vite dev server in each checkout. Supply the two roots
in order and set CHROMIUM if Playwright needs a custom executable.

```sh
python scripts/activity-profile.py http://127.0.0.1:5174 http://127.0.0.1:5173
```

## Verification and limitations

- Type checking, 134 tests across 16 files, production and portable builds passed. All 14 Chromium smoke scripts passed, including live river motion with no roads, offline startup, precision construction, undo, crossings, overlays and gallery controls.
- Vite warns about the single 504.5 kB JavaScript bundle (338.6 kB gzip, up from 322.8 kB gzip on main). It includes inline artwork. Keep the offline and standalone tests when revisiting packaging.
- Local queues are visual. The traffic overlay still reports network pressure. Cars and panel vans turn back at dead ends. Larger vehicles can fade where they cannot turn. Long queues can take several green cycles to clear.
- Rooftop fans and equipment lights provide secondary activity. Birds and flags are deferred. The six existing industrial families keep their original buildings. No new services, progression rules, simulation effects or save migrations are included.

## Follow-up · live monthly simulation

See [the sustained live-city soak test](ACTIVITY-SOAK.md) for an importable
dense fixture, real monthly updates and autosaves, Full/Off measurements,
and the traffic refresh optimisation. Physical Safari remains a separate check.

## iPhone 16 Safari checklist

Physical checks are pending. Use a disposable city or export a backup before destructive tests.

- [ ] Open the development build in Safari. Confirm v0.1.6 and the branch build ID. Check portrait and landscape.
- [ ] Load an existing city and press Play. Try 1×, 4×, pause, backgrounding for 30 seconds and resuming. Look for jumps or duplicated activity.
- [ ] Pan and pinch from minimum zoom to 80 px. Follow a queue through red, red and amber, green, amber and clearance. Check the return lane at the eastern closure.
- [ ] Check smoke origins and independent timing. Compare warehouse, heavy and high-tech sites. Inspect narrow water, reeds, bends and island corners for seams.
- [ ] Enter precision build mode. Check placement colours, prices, the focus outline, all five overlays, road demolition and undo. Confirm power through adjoining zones and road crossings.
- [ ] Try Full, Reduced and Off, reloading after each. Check the system Reduce Motion default in a fresh session before choosing a setting.
- [ ] Reload offline after one connected visit. Check the standalone file separately. Verify the city, cash and date after reloading.
- [ ] Watch a busy district untouched at 1× for five minutes. Note repetition, stutters, heat and any activity that obscures another detail.

**Would you happily leave Riverward running for five minutes without touching anything, just to watch your city go about its business?**
