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
