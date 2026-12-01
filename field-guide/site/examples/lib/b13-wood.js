/* Weathered planks for the board behind the hook. */
import { fbm, rng } from "./pilotb-booth.js";
import { canvas, texture } from "./b08-kit.js";
export function groundPaint() {
  const W = 320, H = 540, c = canvas(W, H), x = c.getContext("2d"), img = x.createImageData(W, H), r = rng(2);
  const tone = Array.from({ length: 4 }, () => 0.82 + r() * 0.3);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const p = Math.floor(i / 80), u = i % 80, warp = fbm(p * 7 + i * 0.015, j * 0.006, 3, 3) * 9, grain = fbm(i * 0.16 + p * 31 + warp, j * 0.008, 5, 3), gap = u < 2 || u > 78 ? 0.35 : 1, k = tone[p] * gap * (0.72 + 0.55 * grain), o = (j * W + i) * 4;
    img.data[o] = 132 * k; img.data[o + 1] = 113 * k; img.data[o + 2] = 90 * k; img.data[o + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  for (let p = 0; p < 4; p++) for (const y of [26, H - 26]) { x.fillStyle = "#3a3029"; x.beginPath(); x.arc(p * 80 + 40, y, 4, 0, 7); x.fill(); }
  return texture(c, { srgb: true });
}
