# Phase 2.4 · live city soak test

21 December 2026 · PR #7 · v0.1.6

The short [renderer benchmark](ACTIVITY-REVIEW.md) used fixed analysis snapshots
and did not exercise the monthly game loop, autosaves or repeated updates to
traffic activity. This follow-up imports a real, reproducible save and plays
Riverward through its normal production UI in an otherwise clean Chromium
browser context. It is an automated desktop check, not an iPhone benchmark.

## Run Stresswick on an iPhone

1. Open [Riverward](https://rjrandell79.github.io/riverward/) in Safari. In the menu, save the current city to a manual slot or export a backup.
2. Under **Performance test**, tap **Add Stresswick to slot** followed by the displayed number. This creates the benchmark city locally in the first empty manual slot. It leaves the running city and autosave alone. If a Stresswick save already exists the menu identifies its slot. If all three slots are occupied the button is disabled.
3. Tap **Load** beside Stresswick. Confirm only when ready to replace the current autosave. The manual test slot remains at its starting date unless you save over it.
4. Press Play at 1× with Full animation for five minutes, then try 4× for two minutes. Switch animation Off for one minute at 4×. Compare stutters, touch response and heat. Follow the [device checklist](ACTIVITY-REVIEW.md#iphone-16-safari-checklist).
5. Load your previous manual save or import the backup to return to your city.

The menu and the command-line fixture use the same generator. Run `python scripts/stress-slot-smoke.py` against the production preview for slot protection, reload, cancellation and portable storage checks.

## Fixture and method

Stresswick uses the `Alder` terrain seed, with 195 level-3 zones (all initially
powered and road-served), 12,000 residents, 1,067 road tiles and 29 coal plants.
It starts with £2m, an annual surplus of £22,411 and 2,900 units of power
capacity for 1,560 required. Roads and lots respect the regenerated terrain
and the game's save decoder. This is a synthetic load, not a balance target.

Chromium 158.0.8127.0 on the cloud Linux host; 390 × 844 CSS px touch viewport,
3× pixel ratio, normal motion preference, default camera. Run against the
locally built production app, not a gallery, with one focused browser page.
The baseline is the original PR head `6298aa4`; the retest includes the traffic
refresh guard described below. The initial warm-up is excluded. Each measured
phase uses real wall-clock time and verifies actual date advances, animation
paints, pause and reload, without faking simulation time. The 4× Off control
keeps the monthly simulation running after disabling animation. Runs are
sequential rather than matched isolated trials; host load, JIT and GC vary.

The probe records browser animation callback intervals, app rAF callback
submission time, monthly timer callback time (tick, analysis, UI updates and
synchronous initiation of the six-month autosave), and the next app paint
after a monthly update. Async storage work, compositor/GPU timing, hardware
heat and battery use are not independently measured. The frame cadence is
not a measurement of presented frames on an iPhone. The heap figures include
probe overhead and are diagnostic only, not proof of absence of leaks.

## Change

`Traffic.sync` previously rebuilt frontage, road masks, lane indices and
junction reservations for every fresh analysis object. A new month is not
necessarily a change to the traffic network. The refresh guard compares seed,
motion choice, road-component topology and effective traffic contributors
(zone footprint, density, type, road access and applicable power status). If
these inputs are unchanged, the live traffic state is retained. Road closure,
reopening, density changes, power changes that affect business traffic, and
motion changes still rebuild. There is no change to the simulated city,
vehicle budgets, signals, queue rules, save format or economy.

Two regression tests cover unchanged monthly refreshes and changes in input.
The existing queue, U-turn, density, signal and power tests remain in place.
Type checking, all 136 unit tests and the production and portable builds passed.
Traffic, live city-activity and live-water browser smoke scripts also passed,
including road edits, pause, Off, offline, portable, and undo checks.

## Results

| Build / phase | Wall seconds | Months | Mean browser fps | Frame p95 / p99 (ms) | Monthly callback p95 (ms) | Next app paint p50 / p95 (ms) | Frames >50 ms | Long tasks |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Original 4× Full | 60.08 | 144 | 56.91 | 16.8 / 33.4 | 17.6 | 6.1 / 13.0 | 17 | 14 |
| Original 4× Off | 60.09 | 141 | 58.81 | 16.8 / 16.8 | 12.5 | 1.6 / 4.4 | 9 | 7 |
| Guard 1× Full | 300.50 | 185 | 58.13 | 16.8 / 33.3 | 17.0 | 2.8 / 9.6 | 85 | 60 |
| Guard 4× Full | 120.08 | 287 | 58.47 | 16.8 / 33.3 | 11.6 | 2.3 / 6.5 | 25 | 12 |
| Guard 4× Off | 60.08 | 142 | 58.43 | 16.8 / 33.3 | 10.7 | 1.4 / 4.0 | 13 | 7 |

The seven-minute Full-motion run advanced 472 simulated months (39 years,
4 months) with 24,490 overlay paints; the extra one-minute Off control
advanced another 142 months. Population was 12,000 at each phase end.
The browser reported no uncaught page errors, pause stopped the date and
autosave reloaded Stresswick at July 2051, one month before the last reported
date. Initial and final wealth reflected the running simulation rather than a
fixed renderer snapshot. All phases passed their progress and activity checks.

Compared with the original 4× Full observation, the guarded 4× Full monthly
paint p95 fell from 13.0 to 6.5 ms (50%) and the median from 6.1 to 2.3 ms.
Mean browser callback cadence improved from 56.91 to 58.47 fps; long tasks
fell from 14 in roughly one minute to 12 in roughly two minutes. These are
observed results on one host, not a controlled hardware speed-up guarantee.
Remaining monthly analysis and occasional long frames matter: the longest
1× frame interval was 316.7 ms, and the 4× Off control also had long frames.
The average cadence does not mean every frame met 16.7 ms. Further changes to
simulation scheduling or analysis should be driven by device profiles rather
than by discarding vehicles or simplifying approved queue behaviour.

Raw measurements: [original](benchmarks/activity-soak-baseline.json) and
[refresh guard](benchmarks/activity-soak-refresh-guard.json).

## Reproduce

Install the locked npm dependencies, then from the repository root:

```sh
node_modules/.bin/esbuild scripts/stress-fixture.ts --bundle --platform=node --outfile=/tmp/rw-fixture.cjs
node /tmp/rw-fixture.cjs > /tmp/rw-dense.json
npm run build
npm run preview -- --host 127.0.0.1 --port 4173
# In another terminal, with Python Playwright and Chromium available:
python scripts/activity-soak.py /tmp/rw-dense.json --seconds 300 --fast-seconds 120 --off-seconds 60 --output /tmp/rw-soak.json
```

Set `CHROMIUM` to a compatible executable if needed. Use a fresh browser
context. For a manual phone test, export any existing city before importing
the disposable fixture: the import replaces the current city and autosave.
Physical Safari performance, heat, battery and the qualitative five-minute
review remain separate acceptance checks; no merge is implied by these results.
