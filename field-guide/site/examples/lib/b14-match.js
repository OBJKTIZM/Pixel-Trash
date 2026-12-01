/* Comparing a photo with a render: cameras, outlines, background removal and color difference. */
import * as THREE from "three";
import { toLinear } from "./b14-kit.js";

export const W = 450, H = 600;
const D = Math.PI / 180;

/* look: { yaw, pitch, roll, lens } in degrees and mm. The lens is for a full frame camera held upright (36 mm tall).
   The distance is set so the model fills about `fill` of the height, as a photographer would. */
export function pointCamera(camera, look, { mid, tall }, fill = 0.8, aspect = W / H) {
  const half = Math.atan(18 / look.lens), d = tall / 2 / Math.tan(half) / fill + 0.03, y = look.yaw * D, p = look.pitch * D;
  camera.fov = half * 2 / D;
  camera.aspect = aspect;
  camera.up.set(0, 1, 0);
  camera.position.set(Math.sin(y) * Math.cos(p) * d, mid + Math.sin(p) * d, Math.cos(y) * Math.cos(p) * d);
  camera.lookAt(0, mid, 0);
  if (look.roll) camera.rotateZ(look.roll * D);
  camera.near = d / 30; camera.far = d * 12 + 8;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  return d;
}
export function maskOf(data) { const m = new Uint8Array(W * H); for (let i = 0; i < m.length; i++) m[i] = data[i * 4 + 3] > 127 ? 1 : 0; return m; }
export function boxOf(mask) {
  let x0 = W, x1 = -1, y0 = H, y1 = -1;
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) if (mask[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? null : { x0, x1: x1 + 1, y0, y1: y1 + 1 };
}
// Scale and shift that give the second outline the first one's height, center and base.
export function fitTo(want, have) {
  const k = (want.y1 - want.y0) / (have.y1 - have.y0);
  return { k, dx: (want.x0 + want.x1) / 2 - ((have.x0 + have.x1) / 2) * k, dy: want.y1 - have.y1 * k };
}
export function overlap(a, b) { let both = 0, any = 0; for (let i = 0; i < a.length; i++) { both += a[i] & b[i]; any += a[i] | b[i]; } return any ? both / any : 0; }

/* Finds the object in a loaded photo. Everything connected to the picture's edge whose color is close to some color
   found along the edge counts as background. The largest piece that is left is the object, with its holes filled. */
export function cutOut(data, tolerance) {
  const n = W * H, bg = new Uint8Array(n), edge = [], stack = [];
  for (let x = 0; x < W; x++) edge.push(x, (H - 1) * W + x);
  for (let y = 0; y < H; y++) edge.push(y * W, y * W + W - 1);
  const pal = edge.filter((_, i) => i % 18 === 0).map((i) => [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]]), t2 = tolerance * tolerance;
  const near = (i) => { const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2]; for (const [a, c, d] of pal) if ((r - a) ** 2 + (g - c) ** 2 + (b - d) ** 2 < t2) return true; return false; };
  for (const i of edge) if (!bg[i] && near(i)) { bg[i] = 1; stack.push(i); }
  const around = (i, fn) => { const x = i % W; if (x) fn(i - 1); if (x < W - 1) fn(i + 1); if (i >= W) fn(i - W); if (i < n - W) fn(i + W); };
  while (stack.length) around(stack.pop(), (j) => { if (!bg[j] && near(j)) { bg[j] = 1; stack.push(j); } });
  const label = new Int32Array(n); let best = 0, most = 0, count = 0;
  for (let s = 0; s < n; s++) {
    if (bg[s] || label[s]) continue;
    let size = 0; count++; label[s] = count; stack.push(s);
    while (stack.length) { const i = stack.pop(); size++; around(i, (j) => { if (!bg[j] && !label[j]) { label[j] = count; stack.push(j); } }); }
    if (size > most) { most = size; best = count; }
  }
  const mask = new Uint8Array(n).fill(1);             // everything that can't be reached from the edge without crossing the object
  const seen = new Uint8Array(n);
  for (const i of edge) if (label[i] !== best && !seen[i]) { seen[i] = 1; stack.push(i); }
  while (stack.length) { const i = stack.pop(); mask[i] = 0; around(i, (j) => { if (!seen[j] && label[j] !== best) { seen[j] = 1; stack.push(j); } }); }
  return mask;
}

export function oklab(r, g, b) {
  const R = toLinear[r], G = toLinear[g], B = toLinear[b];
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B), m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B), s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
export const makeCamera = () => new THREE.PerspectiveCamera(30, W / H, 0.01, 20);
