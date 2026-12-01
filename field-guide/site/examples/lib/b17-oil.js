/* A one quart motor oil bottle from a spec, at two levels of detail, for the photo-to-spec card.
   buildOil(spec)              the low poly model
   buildOil(spec, { fine })    a close-up version, only used to make the stand-in picture
   Lengths in mm. The brand is invented. */
import * as THREE from "three";
import { Paint, lathe, plain } from "./b04-kit.js";
import { fbm, rng, smooth } from "./pilotb-booth.js";
import { MM, loft } from "./b17-kit.js";

export const SPEC = {
  height: 240, width: 104, depth: 62, shoulder: 162, capWide: 39, capTall: 25,
  labelLow: 28, labelHigh: 148, bodyColor: "#d9a318", capColor: "#1f2123", labelColor: "#14263f", accent: "#d63a22",
  brand: "TORVANE", line: "10W-30", small: "MOTOR OIL", amount: "1 US QUART", rough: 0.42,
  drip: true, peel: true, dent: 5, dust: 0.6,
};
const NECK = -19;         // how far the neck sits off center, in mm, for a 104 mm body

function rowsOf(s, fine) {
  const W = s.width / 2, D = s.depth / 2, R = Math.min(W, D) * 0.58, top = s.height - s.capTall, sh = Math.min(s.shoulder, top - 22), N = s.capWide / 2 - 2.6, cx = (NECK * s.width) / 104;
  const key = [
    [0, W - 8, D - 7, R - 4, 0], [1.2, W - 4.2, D - 3.6, R - 2, 0], [4.5, W - 1.2, D - 1, R - 0.6, 0], [9, W, D, R, 0],
    [sh, W, D, R, 0], [sh + (top - sh) * 0.22, W * 0.93, D * 0.97, R, cx * 0.16], [sh + (top - sh) * 0.46, W * 0.74, D * 0.88, R, cx * 0.5], [sh + (top - sh) * 0.68, W * 0.52, D * 0.76, R * 1.02, cx * 0.84],
    [sh + (top - sh) * 0.84, N + 4.4, N + 3.4, N + 2, cx], [sh + (top - sh) * 0.92, N + 0.8, N + 0.8, N + 0.7, cx], [top + 6, N, N, N - 0.01, cx],
  ];
  if (!fine) { const mid = s.dent ? [46, 74, 102].filter((y) => y < sh - 8).map((y) => [y, W, D, R, 0]) : []; return [key[0], key[2], ...mid, ...key.slice(4)]; }
  // Smooth rows in between
  const out = [], cat = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
  for (let i = 0; i < key.length - 1; i++) {
    const a = key[Math.max(0, i - 1)], b = key[i], c = key[i + 1], d = key[Math.min(key.length - 1, i + 2)], n = i === 3 ? 60 : 8, straight = i === 3;
    for (let k = 0; k < n; k++) { const t = k / n; out.push(b.map((v, q) => (straight ? v + (c[q] - v) * t : Math.min(Math.max(v, c[q]), Math.max(Math.min(v, c[q]), cat(a[q], v, c[q], d[q], t)))))); }
  }
  out.push(key.at(-1));
  return out;
}

/* Paints the wrap. u goes around (0.5 is the front), y is in mm up the bottle. */
function paint(s, g, fine, size) {
  const P = new Paint(size), r = rng(12), { vs, heights, around } = g.userData, S = size;
  const yOf = (mm) => { let i = 1; while (i < heights.length - 1 && heights[i] < mm) i++; const t = (mm - heights[i - 1]) / Math.max(1e-6, heights[i] - heights[i - 1]); return S * (1 - (vs[i - 1] + (vs[i] - vs[i - 1]) * Math.max(0, Math.min(1, t)))); };
  const xOf = (mm) => S * (0.5 + mm / around);      // mm along the wall from the front middle
  P.rect(0, 0, S, S, s.bodyColor, s.rough, 0);
  for (let i = 0; i < 60; i++) { const x = r() * S; P.rect(x, 0, 1 + r() * 4, S, `rgba(255,236,170,${r() * 0.04})`); }
  // Sight strip with marks, on the left side
  const sx = xOf(-s.width / 2 - s.depth / 2 + 4), sw = S * (9 / around);
  P.rect(sx - sw / 2, yOf(s.labelHigh), sw, yOf(s.labelLow) - yOf(s.labelHigh), "rgba(70,40,4,.5)", 0.3, 0);
  for (let k = 0; k < 5; k++) { const y = yOf(s.labelLow + ((s.labelHigh - s.labelLow) * (k + 0.5)) / 5); P.rect(sx + sw * 0.7, y, sw * 0.8, Math.max(2, S * 0.0018), "rgba(60,34,4,.75)"); }
  // Label, front and back
  const inset = s.width * 0.09, half = s.width / 2 - inset, mm = S / around, top = yOf(s.labelHigh), bot = yOf(s.labelLow), tall = bot - top;
  const face = (cx, front) => {
    const w = half * mm, at = (a, b) => [cx + a * w, top + b * tall], c = P.c;
    const peel = s.peel && front, outline = (k, grow = 0) => {
      const x0 = cx - w - grow, x1 = cx + w + grow, y0 = top - grow, y1 = bot + grow, q = 3 * mm;
      k.moveTo(x0 + q, y0);
      if (peel) { k.lineTo(x1 - w * 0.36, y0); k.lineTo(x1 - w * 0.3, y0 + tall * 0.03); k.lineTo(x1 - w * 0.2, y0 + tall * 0.06); k.lineTo(x1 - w * 0.12, y0 + tall * 0.14); k.lineTo(x1, y0 + tall * 0.2); } else { k.lineTo(x1 - q, y0); k.quadraticCurveTo(x1, y0, x1, y0 + q); }
      k.lineTo(x1, y1 - q); k.quadraticCurveTo(x1, y1, x1 - q, y1); k.lineTo(x0 + q, y1); k.quadraticCurveTo(x0, y1, x0, y1 - q); k.lineTo(x0, y0 + q); k.quadraticCurveTo(x0, y0, x0 + q, y0);
    };
    if (peel) {      // old glue and paper fiber where the corner came off
      P.path((k) => { k.moveTo(cx + w * 0.62, top); k.lineTo(cx + w, top); k.lineTo(cx + w, top + tall * 0.22); k.lineTo(cx + w * 0.86, top + tall * 0.13); }, "rgba(236,224,190,.65)", 0.85, 0);
    }
    c.save(); c.shadowColor = "rgba(0,0,0,.4)"; c.shadowBlur = 1.2 * mm; c.shadowOffsetY = 0.5 * mm; P.path((k) => outline(k), "#f0eadb", 0.6, 0); c.restore();
    c.save(); c.beginPath(); outline(c, -0.5 * mm); c.clip();
    P.rect(cx - w, top, 2 * w, tall, s.labelColor, 0.4, 0);
    P.path((k) => { k.moveTo(...at(-1, 0.66)); k.lineTo(...at(1, 0.5)); k.lineTo(...at(1, 0.72)); k.lineTo(...at(-1, 0.88)); }, s.accent, 0.4, 0);
    P.path((k) => { k.moveTo(...at(-1, 0.63)); k.lineTo(...at(1, 0.47)); k.lineTo(...at(1, 0.49)); k.lineTo(...at(-1, 0.65)); }, "#f2d9a0");
    if (front) {
      P.text(s.brand, cx, top + tall * 0.2, tall * 0.16, w * 1.62, "#f7f2e4", { weight: 900, font: '"Arial Black", Arial, sans-serif' });
      P.text(s.small, cx, top + tall * 0.335, tall * 0.07, w * 1.6, "#f2d9a0", { weight: 700 });
      P.path((k) => k.ellipse(cx, top + tall * 0.53, w * 0.46, tall * 0.135, 0, 0, 7), "#f7f2e4");
      P.text(s.line, cx, top + tall * 0.535, tall * 0.12, w * 0.8, s.labelColor, { weight: 900 });
      P.text(s.amount, cx, top + tall * 0.93, tall * 0.055, w * 1.6, "#f7f2e4", { weight: 700 });
    } else { P.rect(cx - w * 0.86, top + tall * 0.1, w * 1.72, tall * 0.5, "#f0eadb"); P.lines(cx - w * 0.78, top + tall * 0.14, w * 1.5, 11, tall * 0.04, "#4a4a48", r); P.barcode(cx + w * 0.2, top + tall * 0.74, w * 0.6, tall * 0.2, r); }
    c.restore();
  };
  face(xOf(0), true);
  face(0, false); face(S, false);
  if (s.drip) {
    const x = xOf((NECK * s.width) / 104 - 3), y0 = yOf(s.height - s.capTall - 2);
    for (const [dx, w, end] of [[0, 3.4, 92], [5.2, 2, 122], [-5, 1.5, 150]]) {
      const px = x + dx * mm, hw = (w * mm) / 2, y1 = yOf(end);
      P.path((k) => { k.moveTo(px - hw * 1.8, y0); k.bezierCurveTo(px - hw, y0 + (y1 - y0) * 0.3, px - hw * 1.3, y0 + (y1 - y0) * 0.7, px - hw * 1.1, y1); k.arc(px, y1, hw * 1.15, Math.PI, 0, true); k.bezierCurveTo(px + hw * 1.2, y0 + (y1 - y0) * 0.7, px + hw * 0.8, y0 + (y1 - y0) * 0.3, px + hw * 1.8, y0); }, "rgba(46,26,6,.78)", 0.14, 0);
    }
  }
  P.shade(0, S, S, yOf(16), 0.45);
  if (s.dust) {
    P.wear(r, 0.8 * s.dust + (fine ? 0.6 : 0));
    for (let i = 0; i < 26 * s.dust; i++) { const x = r() * S, y = S * r(), q = S * (0.02 + r() * 0.06), gr = P.c.createRadialGradient(x, y, 0, x, y, q); gr.addColorStop(0, `rgba(60,44,24,${0.05 + r() * 0.12})`); gr.addColorStop(1, "rgba(60,44,24,0)"); P.c.fillStyle = gr; P.c.fillRect(x - q, y - q, 2 * q, 2 * q); }
  }
  if (fine) {
    for (let i = 0; i < 240; i++) { const x = r() * S, y = r() * S, l = 4 + r() * 60, a = r() * 3.1; P.c.strokeStyle = r() > 0.5 ? `rgba(255,244,214,${0.08 + r() * 0.25})` : `rgba(40,24,6,${0.06 + r() * 0.2})`; P.c.lineWidth = 0.6 + r() * 1.4; P.c.beginPath(); P.c.moveTo(x, y); P.c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); P.c.stroke(); }
    for (let i = 0; i < 2600; i++) { P.c.fillStyle = `rgba(${r() > 0.6 ? "250,240,210" : "36,24,10"},${r() * 0.12})`; P.c.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2); }
  }
  return P.material();
}

export function buildOil(spec = {}, { fine = false, size = fine ? 2048 : 1024 } = {}) {
  const s = { ...SPEC, ...spec }, W = s.width / 2, D = s.depth / 2, out = new THREE.Group();
  const dent = (x, y, z) => {
    const q = Math.hypot((x - W * 0.95) / 26, (y - 74) / 30), k = Math.max(0, 1 - q * q), push = s.dent * k * k;
    let X = x - push, Z = z;
    if (fine) {
      if (z > 0 && y > s.labelLow - 5 && y < s.labelHigh + 5) { const edge = smooth(W - 4, W - 8, Math.abs(x)) * smooth(s.labelLow - 4, s.labelLow - 1, y) * smooth(s.labelHigh + 4, s.labelHigh + 1, y); Z -= 1.1 * edge; }      // recess for the label
      if (Math.abs(x) > W - 14 && y > s.shoulder - 30 && y < s.shoulder + 24) Z *= 1 - 0.012 * (0.5 + 0.5 * Math.sin(y * 1.3));                             // finger ridges
      const n = (fbm(x * 0.03 + 9, y * 0.03, z * 0.03, 2) - 0.5) * 1.1; X += n * Math.sign(x) * 0.6; Z += n * Math.sign(z) * 0.7;
    }
    return [X, y, Z];
  };
  const g = loft(rowsOf(s, fine), fine ? { arc: 14, flat: 16, bump: dent } : { arc: 2, flat: 1, bump: dent });
  const body = new THREE.Mesh(g, paint(s, g, fine, size));
  body.name = "body";
  out.add(body);
  // Cap
  const R = s.capWide / 2, H = s.capTall, cx = (NECK * s.width) / 104, y0 = s.height - H;
  const side = fine ? 96 : 18, ridges = (a, y) => (y > 5.4 && y < H - 2.2 ? 1 - 0.028 * (0.5 + 0.5 * Math.cos(a * 48)) : 1);
  const o = fine ? [[R - 3, 0, true], [R - 0.4, 0, true], [R, 0.6], [R, 4.6], [R - 0.8, 5, true], [R - 0.8, 5.5], [R, 6], [R, H - 2.4], [R - 0.5, H - 1], [R - 1.6, H - 0.1], [R - 4, H], [R - 4.4, H - 0.6], [0, H - 0.6]] : [[R - 1, 0, true], [R, 0, true], [R, H - 1.6], [R - 1.6, H, true], [0, H]];
  const cap = new THREE.Mesh(lathe(o, { sides: fine ? 384 : side, shape: fine ? ridges : () => 1 }), capPaint(s, fine));
  cap.position.set(cx * MM, y0 * MM, 0);
  cap.name = "cap";
  out.add(cap);
  return out;
}
function capPaint(s, fine) {
  if (fine) return plain(s.capColor, 0.5, 0, rng(9));
  const P = new Paint(512), r = rng(3);
  P.rect(0, 0, 512, 512, s.capColor, 0.5, 0);
  for (let i = 0; i < 40; i++) { const x = (i / 40) * 512; P.rect(x, 250, 4, 190, "rgba(0,0,0,.45)"); P.rect(x + 5, 250, 3, 190, "rgba(255,255,255,.14)"); }
  P.wear(r, 0.6);
  return P.material();
}
