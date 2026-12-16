import { N } from "./core/grid";
const canvas = document.querySelector("canvas")!;
canvas.width = canvas.height = N * 10;
const ctx = canvas.getContext("2d")!;
ctx.fillStyle = "#93be78";
for (let x = 0; x < N; x++)
  for (let y = 0; y < N; y++) ctx.fillRect(x * 10, y * 10, 9, 9);
