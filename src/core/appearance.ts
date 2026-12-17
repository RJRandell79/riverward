export const thresholds = [40, 55, 69];
export function bandFor(value: number, previous?: number) {
  let b = previous ?? 0;
  const margin = previous === undefined ? 0 : 2;
  while (b < 3 && value >= thresholds[b] + margin) b++;
  while (b > 0 && value < thresholds[b - 1] - margin) b--;
  return b;
}
