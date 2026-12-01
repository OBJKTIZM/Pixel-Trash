/* A glass bottle built from ten numbers, and a score that measures the built mesh against a target. Sizes in millimetres. */
import * as THREE from "three";
import { Paint, along, lathe } from "./b04-kit.js";
import { random } from "./pilota-can.js";

// Each field: lowest, highest, smallest step.
export const GENES = {
  height: [190, 280, 1], body: [50, 90, 1], foot: [0, 8, 0.5], shoulder: [0.28, 0.68, 0.01], neckFrom: [0.55, 0.9, 0.01],
  neck: [16, 44, 0.5], lip: [20, 50, 0.5], bulge: [0, 1, 0.05], rings: [1, 4, 1], sides: [6, 24, 1],
};
export const FIRST = { height: 208, body: 80, foot: 6, shoulder: 0.34, neckFrom: 0.86, neck: 37, lip: 38, bulge: 0.9, rings: 4, sides: 22 };

function outline(s) {
  const R = s.body / 2, n = s.neck / 2, h = s.height, y0 = s.shoulder * h, y1 = Math.max(s.neckFrom * h, y0 + 12), lip = Math.max(s.lip / 2, n + 1);
  const pts = [[0, 4, 0.02], [R - s.foot, 0, 0.05, true], [R, 8, 0.08], [R, y0, 0.55]];
  for (let i = 1; i <= s.rings; i++) {
    const t = i / s.rings, soft = t * t * (3 - 2 * t), r = (1 - s.bulge) * t + s.bulge * (soft * 0.55 + t ** 1.8 * 0.45);
    pts.push([R + (n - R) * r, y0 + (y1 - y0) * t, 0.55 + 0.25 * t]);
  }
  pts.push([n, h - 12, 0.9, true], [lip, h - 9, 0.92, true], [lip, h, 0.95, true], [n - 3, h, 0.97, true], [0, h - 7, 1]);
  return pts;
}
export function bottleGeometry(spec) {
  const pts = outline(spec), v = along(pts), g = lathe(pts.map(([r, y, , crisp]) => [r, y, crisp]), { sides: spec.sides }), uv = g.attributes.uv;
  // Give every bottle the same texture layout, so one picture fits them all.
  for (let i = 0; i < uv.count; i++) {
    const at = uv.getY(i);
    let k = 0;
    for (let j = 1; j < v.length; j++) if (Math.abs(v[j] - at) < Math.abs(v[k] - at)) k = j;
    uv.setY(i, pts[k][2]);
  }
  return g;
}

let art = null;
function paint() {
  const P = new Paint(1024, 1024), rnd = random(3, "bottle"), y = (v) => 1024 * (1 - v);
  P.rect(0, 0, 1024, 1024, "#1b3a20", 0.1, 0.08);
  const g = P.c.createLinearGradient(0, y(0.95), 0, y(0.05));
  g.addColorStop(0, "#24502b"); g.addColorStop(0.35, "#17361c"); g.addColorStop(0.9, "#0f2614"); g.addColorStop(1, "#0a180d");
  P.c.fillStyle = g; P.c.fillRect(0, y(0.97), 1024, y(0.02) - y(0.97));
  P.rect(0, 0, 1024, y(0.97), "#060a07", 0.6);
  const top = y(0.49), low = y(0.14), tall = low - top, x0 = 120, w = 784;
  P.path((c) => { c.moveTo(x0, top); c.lineTo(x0 + w, top); c.lineTo(x0 + w, low); for (let i = 0; i <= 12; i++) c.lineTo(x0 + w - (i / 12) * w, low - (i > 8 ? rnd() * 34 : rnd() * 4)); }, "#e8dcc0", 0.85);
  P.rect(x0, top + tall * 0.06, w, 8, "#8a2b1c"); P.rect(x0, top + tall * 0.8, w, 8, "#8a2b1c");
  P.path((c) => c.ellipse(512, top + tall * 0.42, 220, tall * 0.28, 0, 0, 7), "#8a2b1c");
  P.path((c) => c.ellipse(512, top + tall * 0.42, 208, tall * 0.262, 0, 0, 7), "#f5ecd4");
  P.text("BRACKMOOR", 512, top + tall * 0.4, 84, 370, "#6f1f13", { font: "Georgia, serif" });
  P.text("PALE ALE", 512, top + tall * 0.55, 40, 240, "#3b2a18", { font: "Georgia, serif" });
  P.text("500 ml", 512, top + tall * 0.88, 34, 160, "#6f1f13", { font: "Georgia, serif" });
  P.lines(x0 + 20, top + tall * 0.2, 130, 10, tall * 0.05, "#8a7a58", rnd);
  P.barcode(x0 + w - 140, top + tall * 0.2, 110, tall * 0.36, rnd);
  for (let i = 0; i < 14; i++) P.path((c) => c.ellipse(x0 + rnd() * w, top + rnd() * tall, 12 + rnd() * 46, 8 + rnd() * 22, rnd() * 3, 0, 7), `rgba(96,66,30,${0.05 + rnd() * 0.14})`);
  P.wear(rnd, 0.8);
  return P;
}
export function buildBottle(spec) {
  art ??= paint();
  const mesh = new THREE.Mesh(bottleGeometry(spec), art.material());
  mesh.rotation.y = -0.35;      // the label faces the camera at the usual angle
  const g = new THREE.Group();
  g.add(mesh);
  return g;
}

/* ---------- Measuring ---------- */
const ROWS = 116, STEP = 2.5, TURNS = 6;
// How wide a set of shapes is at each height, seen from six directions. In millimetres.
export function widthsOf(geometries) {
  const lo = new Float32Array(ROWS * TURNS).fill(Infinity), hi = new Float32Array(ROWS * TURNS).fill(-Infinity);
  const size = { top: -Infinity, low: Infinity, wide: 0 };
  for (const g of geometries) {
    const p = g.attributes.position, index = g.index.array, seen = new Set();
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) * 1000; size.top = Math.max(size.top, y); size.low = Math.min(size.low, y); }
    for (let t = 0; t < index.length; t += 3) for (let k = 0; k < 3; k++) {
      const a = index[t + k], b = index[t + ((k + 1) % 3)], key = a < b ? a * 65536 + b : b * 65536 + a;
      if (seen.has(key)) continue;
      seen.add(key);
      const ya = p.getY(a) * 1000, yb = p.getY(b) * 1000;
      if (ya === yb) continue;
      const first = Math.max(0, Math.ceil((Math.min(ya, yb) - 1) / STEP)), last = Math.min(ROWS - 1, Math.floor((Math.max(ya, yb) - 1) / STEP));
      for (let r = first; r <= last; r++) {
        const f = (r * STEP + 1 - ya) / (yb - ya), x = (p.getX(a) + (p.getX(b) - p.getX(a)) * f) * 1000, z = (p.getZ(a) + (p.getZ(b) - p.getZ(a)) * f) * 1000;
        for (let d = 0; d < TURNS; d++) {
          const q = (d / TURNS) * Math.PI, at = x * Math.cos(q) + z * Math.sin(q), i = r * TURNS + d;
          if (at < lo[i]) lo[i] = at;
          if (at > hi[i]) hi[i] = at;
        }
      }
    }
  }
  const widths = lo.map((v, i) => Math.max(0, hi[i] - v || 0));
  return { widths: widths.map((v) => (Number.isFinite(v) ? v : 0)), height: size.top - size.low, wide: Math.max(...widths.filter(Number.isFinite)) };
}
export const BUDGET = 200, WEIGHT = 0.2;
// score = 100 - outline % - size % - 0.2 x triangles over budget %
export function score(geometry, target) {
  const m = widthsOf([geometry]);
  let off = 0, all = 0;
  for (let i = 0; i < m.widths.length; i++) { off += Math.abs(m.widths[i] - target.widths[i]); all += target.widths[i]; }
  const tris = geometry.index.count / 3, outline = (off / all) * 100;
  const size = ((Math.abs(m.height - target.height) / target.height + Math.abs(m.wide - target.wide) / target.wide) / 2) * 100;
  const over = Math.max(0, (tris / BUDGET - 1) * 100);
  return { outline, size, over, tris, height: m.height, wide: m.wide, total: 100 - outline - size - WEIGHT * over };
}
// Half the target's average width at each height, for drawing its outline.
export const halfWidths = ({ widths, height }) => Array.from({ length: ROWS }, (_, r) => [r * STEP + 1, widths.slice(r * TURNS, (r + 1) * TURNS).reduce((n, v) => n + v, 0) / TURNS / 2]).filter(([y, w]) => w > 0 && y <= height);

/* ---------- Evolving ---------- */
const snap = (key, v) => { const [lo, hi, step] = GENES[key]; return Math.min(hi, Math.max(lo, Number((Math.round(v / step) * step).toFixed(2)))); };
// A copy with three fields changed, two of them fields that show in the outline.
const SHAPE = ["height", "body", "shoulder", "neckFrom", "neck", "bulge"];
export function mutate(spec, rnd) {
  const out = { ...spec }, changed = [];
  while (changed.length < 3) {
    const keys = changed.length < 2 ? SHAPE : Object.keys(GENES), key = keys[Math.floor(rnd() * keys.length)];
    if (changed.includes(key)) continue;
    const [lo, hi, step] = GENES[key], push = (rnd() - 0.5) * 1.3 * (0.15 + rnd()) * (hi - lo);
    let v = snap(key, spec[key] + (Math.abs(push) < step ? Math.sign(push) * step : push));
    if (v === spec[key]) v = snap(key, spec[key] - Math.sign(push) * step);
    out[key] = v;
    changed.push(key);
  }
  return { spec: out, changed };
}
export function brood(parent, seed, generation, target) {
  const rnd = random(seed, `bottle ${generation}`);
  return Array.from({ length: 6 }, () => {
    const child = mutate(parent.spec, rnd), g = bottleGeometry(child.spec), result = score(g, target);
    g.dispose();
    return { ...child, ...result };
  });
}
export const scored = (spec, target) => { const g = bottleGeometry(spec), r = score(g, target); g.dispose(); return { spec, changed: [], ...r }; };
