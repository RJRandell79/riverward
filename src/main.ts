import { Camera, gestures } from "./camera";
import { terrain } from "./core/world";
import { point } from "./core/grid";
const c = document.querySelector("canvas")!,
  cam = new Camera(),
  g = c.getContext("2d")!,
  map = terrain("Alder");
c.style.touchAction = "none";
cam.w = c.width = 370;
cam.h = c.height = 600;
function draw() {
  map.forEach((v, i) => {
    const p = point(i);
    g.fillStyle =
      v === "Forest"
        ? "#397553"
        : v === "Water"
          ? "#529fcd"
          : v === "Rock"
            ? "#aaa"
            : "#abc97b";
    g.fillRect(
      (p.x - cam.x) * cam.z + 185,
      (p.y - cam.y) * cam.z + 300,
      cam.z,
      cam.z,
    );
  });
}
gestures(
  c,
  cam,
  draw,
  () => false,
  () => {},
  () => {},
);
draw();
