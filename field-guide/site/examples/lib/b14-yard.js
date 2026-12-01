/* A brick wall and a floor for the b14 cards, at real size. The wall repeats every 0.9 m: 4 bricks across, 12 rows. */
import * as THREE from "three";
import { fbm, noise, rng } from "./pilotb-booth.js";
import { canvasOf } from "./b14-kit.js";
import { groundMaterial, makeGround } from "./b11-grounds.js";

const S = 1024, TILE = 0.9;
/* style: "red" bare brick, or "white" brick painted white, to be tinted with the material's color. */
export function brickMaterial(style = "red", extra = {}) {
  const color = canvasOf(S), normal = canvasOf(S), h = new Float32Array(S * S), r = rng(17), tones = Array.from({ length: 200 }, () => r());
  // Noise that meets itself at the left and right edges
  const meet = (f, x) => { const t = Math.max(0, (x - (S - 160)) / 160); return t ? f(x) * (1 - t) + f(x - S) * t : f(x); };
  const img = new ImageData(S, S), bw = S / 4, bh = S / 12, gap = 5.5;
  for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) {
    const row = Math.floor(y / bh), sx = (x + (row % 2) * bw * 0.5) % S, col = Math.floor(sx / bw), dx = Math.min(sx - col * bw, (col + 1) * bw - sx), dy = Math.min(y - row * bh, (row + 1) * bh - y);
    const wob = (meet((q) => noise(q * 0.05 + 60, y * 0.05, 3), x) - 0.5) * 3.4, e = Math.min(dx, dy) - gap + wob, brick = Math.max(0, Math.min(1, e / 4)), n = meet((q) => fbm(q * 0.06 + 60, y * 0.06, 1, 4), x), f = noise(x * 0.5, y * 0.5, 9), t = tones[(row * 7 + col * 31) % 200];
    h[i] = brick * 5 + n * 2.2 + f * 0.7;
    const k = 0.72 + n * 0.45 + (f - 0.5) * 0.12, dirt = 0.82 + 0.36 * meet((q) => fbm(q * 0.008 + 9, y * 0.008, 4, 3), x);
    let c;
    if (style === "white") { const q = (0.86 + brick * 0.12 + (t - 0.5) * 0.04) * (0.9 + n * 0.16); c = [236 * q, 236 * q, 232 * q]; }
    else { const b = [122 + t * 36, 78 + t * 22, 64 + t * 16], m = [146, 141, 131]; c = b.map((v, j) => (m[j] + (v - m[j]) * brick) * k * dirt); }
    img.data.set([c[0], c[1], c[2], 255], i * 4);
  }
  color.getContext("2d").putImageData(img, 0, 0);
  const out = new ImageData(S, S);
  for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) {
    const a = h[y * S + ((x + S - 1) % S)] - h[y * S + ((x + 1) % S)], b = h[((y + 1) % S) * S + x] - h[((y + S - 1) % S) * S + x], nx = a * 0.28, ny = b * 0.28, l = Math.hypot(nx, ny, 1);
    out.data.set([127.5 + (nx / l) * 127.5, 127.5 + (ny / l) * 127.5, 127.5 + (1 / l) * 127.5, 255], i * 4);
  }
  normal.getContext("2d").putImageData(out, 0, 0);
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return new THREE.MeshStandardMaterial({ map: tex(color, true), normalMap: tex(normal), roughness: style === "white" ? 0.7 : 0.92, ...extra });
}
export function wallOf(material, w, h, z) {
  const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / TILE, (uv.getY(i) * h) / TILE);
  const m = new THREE.Mesh(g, material);
  m.position.set(0, h / 2, z);
  m.receiveShadow = true;
  return m;
}
export function floorOf(kind, w, d, { size = 512, tint = 0xffffff, z = 0 } = {}) {
  const g = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), { position, uv } = g.attributes;
  for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) * 2, -position.getZ(i) * 2);
  const m = new THREE.Mesh(g, groundMaterial(makeGround(kind, { size }), { color: tint }));
  m.position.z = z;
  m.receiveShadow = true;
  return m;
}
