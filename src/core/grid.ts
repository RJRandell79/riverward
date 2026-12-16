export const N = 64;
export type Point = { x: number; y: number };
export function index({ x, y }: Point) {
  return Number.isInteger(x) &&
    Number.isInteger(y) &&
    x >= 0 &&
    y >= 0 &&
    x < N &&
    y < N
    ? x + y * N
    : -1;
}
export const point = (i: number) => ({ x: i % N, y: Math.floor(i / N) });
export function near(i: number) {
  const { x, y } = point(i);
  return [index({ x: x + 1, y }), index({ x: x - 1, y }), i - N, i + N].filter(
    (j) => j >= 0 && j < N * N,
  );
}
