import sizes from "./vehicle-sizes.json";
export function vehiclePainter(image: HTMLImageElement) {
  return function vehicle(
    g: CanvasRenderingContext2D,
    x: number,
    y: number,
    row: number,
    col: number,
    angle: number,
    k: number,
  ) {
    const { width: w, length: l } = sizes[row];
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    // Cast the shadow in map space, irrespective of travel direction.
    g.save();
    g.translate(1, 1.5);
    g.rotate((angle * Math.PI) / 180);
    g.fillStyle = "#0b182c66";
    g.fillRect(-w / 2, -l / 2, w, l);
    g.restore();
    g.rotate((angle * Math.PI) / 180);
    g.imageSmoothingEnabled = k < 0.75;
    g.drawImage(image, 16 * col + 2, 38 * row + 2, w, l, -w / 2, -l / 2, w, l);
    g.restore();
  };
}
