import { expect, it } from "vitest";
import { Camera, BuildZoom, MAX_ZOOM } from "../src/camera";

function setup() {
  const cam = new Camera();
  cam.w = 390;
  cam.h = 635;
  return { cam, zoom: new BuildZoom(cam) };
}
it("smoothly zooms around the centre and restores the original scale", () => {
  const { cam, zoom } = setup();
  const start = cam.z;
  zoom.set(true, 0, false);
  expect(zoom.step(80)).toBe(true);
  expect(cam.z).toBeGreaterThan(start);
  expect(cam.z).toBeLessThan(MAX_ZOOM);
  expect(zoom.step(200)).toBe(false);
  expect(cam.z).toBe(MAX_ZOOM);
  expect([cam.x, cam.y]).toEqual([32.5, 32.5]);
  zoom.set(false, 250, false);
  zoom.step(450);
  expect(cam.z).toBeCloseTo(start);
});
it("keeps manual zoom across tool changes and restores after interruption", () => {
  const { cam, zoom } = setup();
  const start = cam.z;
  zoom.set(true, 0, false);
  zoom.step(50);
  zoom.stop();
  cam.zoomTo(41);
  zoom.set(true, 100, false);
  expect(zoom.step(300)).toBe(false);
  expect(cam.z).toBeCloseTo(41);
  zoom.set(false, 320, true);
  expect(cam.z).toBeCloseTo(start);
});
it("skips animation for reduced motion and respects opt-out", () => {
  const { cam, zoom } = setup();
  zoom.set(true, 0, true);
  expect(cam.z).toBe(MAX_ZOOM);
  expect(zoom.step(10)).toBe(false);
  zoom.set(false, 20, true);
  cam.zoomTo(35);
  zoom.set(false, 30, true);
  expect(cam.z).toBe(35);
});
it("retains the original scale when another build starts during restoration", () => {
  const { cam, zoom } = setup();
  const start = cam.z;
  zoom.set(true, 0, true);
  zoom.set(false, 100, false);
  zoom.step(160);
  zoom.set(true, 165, true);
  zoom.set(false, 210, true);
  expect(cam.z).toBeCloseTo(start);
});
it("reaches the exact signal and build threshold from fractional zoom", () => {
  const { cam, zoom } = setup();
  cam.z = 70.039;
  zoom.set(true, 0, false);
  zoom.step(200);
  expect(cam.z).toBe(MAX_ZOOM);
});
