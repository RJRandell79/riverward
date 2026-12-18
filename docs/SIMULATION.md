# Networks
Road components use orthogonal adjacency. A zone joins the first road touching an edge. Each station supplies 100 units breadth first through lines, crossings and supplied zones, including vacant ones. Any of the eight perimeter squares of a 3×3 footprint can receive or pass on power across a shared tile edge. Diagonal contact and ordinary roads do not conduct. A zone that cannot be supplied does not relay power. Each zone draws 2 plus twice its level. Generators share already supplied paths but cannot split a single load.

Monthly updates compute power, road membership, district population and jobs, pollution, traffic, value and demand from opening levels. All lots then advance together. December closes accounts using opening activity.

## Monthly model

One month takes 1.6 seconds at normal speed or 0.4 seconds at fast speed. There is no catch-up after suspension. Seeded terrain is reconstructed on load. Growth uses no random draws. Numeric centre tile indices provide the stable processing order.

For each road component, P is residents, S retail jobs, F factory jobs, L road tiles. Housing provides 40 residents per level. Powered shops provide 18 jobs per level and industry 26. People on disconnected lots remain counted while their homes decline. They have no local employment. Filled jobs E = min(P / 2, S + F). Traffic T = round(100 × 10 × E / (100 × L)), capped at 100, shared across that component.

Pollution adds 74 per coal plant and 21 per industrial level, falling linearly to zero at eight tiles from the centre. Land value V = 55 + (25 − 0.15T if road served) − 0.8 × pollution. Map fields and demand are rounded and clamped to 0–100.

Let D = 5 × (tax percentage − 8). Subtract D and 0.13T from each of these scores.

- Housing uses 68 + min(35, 0.85 × (S + F − P/2)) + 0.45 × (V − 70).
- Shops use 34 + 0.48P − 0.7S.
- Industry uses 68 + 0.42P − 0.65F.

The chart averages market scores by zone before service checks. Missing types use citywide population and a provisional 40/60 retail/factory job split. Actual development requires road access and power. Missing either sets effective demand to zero. Four consecutive months at 50 or above add a level. Four below 20 remove one. Other scores reset progress. Levels range from vacant through three built stages.

## Annual ledger

Taxable base is £18 per resident plus £45 per occupied shop job and £36 per occupied factory job. Filled jobs are split in proportion to available positions per district. Apply the tax percentage and round to whole pounds. Deduct £360 per plant, £3 per road tile and £1 per line tile. Crossings pay both. December applies this estimate once. Debt blocks further purchases.

Construction prices and primary balancing parameters are in src/core/config.ts. A path runs horizontally first, then vertically. Existing matching segments are free. Forest clears within the purchase. Rock and water are blocked. Demolition removes the entire structure or crossing and costs £5.

## Appearance in v0.1.4

Version 2 snapshots add an optional integer appearance (0–3) to Homes and Shops for monthly land-value hysteresis. Version 1 imports discard any such field and derive the initial finish from the centre tile. This cosmetic field does not affect population, jobs, demand, tax, pollution, network allocation or growth. Older clients cannot open v2 exports. Keep a v1 export before switching back to an earlier build. See [sprite system](SPRITE-SYSTEM.md).

Older v2 saves without commercial finishes initialise them from current land value. Earlier residential-only builds reject commercial appearance fields. Export a backup before switching builds if rollback is needed.

## Education and industrial development

**Future proposal.** Start with a citywide measure of workforce education. Sustained access to education would improve it gradually, with a delay between opening a school and graduates entering employment.

When a new industrial site first develops, use the current education level to weight the choice of industry. Higher education should increase the chance of high-tech manufacturing while leaving room for logistics, light manufacturing, food processing, heavy manufacturing and chemicals. Keep this choice separate from density and local land value. A refinery's own pollution should never change its industry type.

Use the city seed and lot position to make the weighted choice reproducible. Save the selected family and retain it through growth, decline and reload. Decide when a cleared or vacant site qualifies for a fresh choice before implementing redevelopment.

Test matched cities with identical seeds and different education histories. Across many new sites, better-educated cities should attract a higher proportion of high-tech firms. Established factories should retain their identity. The current employment, tax, power and pollution rules remain unchanged.

## Phase 2.3 crossing construction amendment

New road/power construction must produce a complete straight perpendicular crossing: road mask 5 with wire mask 10, or road mask 10 with wire mask 5. Validation examines the entire proposed drag and adjacent crossings before charging. Invalid construction is rejected atomically. Existing legacy crossings remain readable and unchanged, unrelated construction is permitted, demolition and undo remain available. After demolition, roads can be restored one tile at a time beside incomplete crossings while preserving a possible perpendicular alignment. A pre-existing overlap with incompatible axes in an older save does not block adjacent road repairs. Every newly shared tile still requires a complete 90° crossing, including when rebuilding a cable over a repaired road. The predefined Alderwick historical starter fixture alone retains its original layout through an explicit fixture-only constructor to preserve its existing economic and development baseline. Player tools never use this path. Crossing validation does not affect station capacity.

Crossing endpoints may be power infrastructure or the opposing edges of zone/coal footprints, including vacant zones. A single crossing tile between two zones is valid. Building endpoints count only on the perpendicular axis; ordinary visual wire masks still exclude buildings. No new save data is required.
