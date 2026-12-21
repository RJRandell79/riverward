import { stresswick } from "../src/stresswick";
import { analyse } from "../src/core/simulation";
import { encode } from "../src/core/save";

const c = stresswick(),
  s = analyse(c);
if (
  s.zones.length < 150 ||
  s.pop < 10_000 ||
  s.zones.some((z) => !s.powered.has(z) || !s.access.has(z))
)
  throw new Error(
    "Stress fixture no longer meets the dense-city preconditions",
  );
console.error(
  JSON.stringify({
    zones: s.zones.length,
    powered: s.zones.filter((z) => s.powered.has(z)).length,
    served: s.zones.filter((z) => s.access.has(z)).length,
    pop: s.pop,
    roads: s.roads.size,
    capacity: s.capacity,
    required: s.required,
    net: s.net,
  }),
);
console.log(encode(c));
