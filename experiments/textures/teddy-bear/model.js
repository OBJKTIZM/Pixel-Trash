import * as THREE from "three";
import { weather } from "/experiments/textures/kit/wear.js";

// The teddy bear (experiments/tiers/teddy-bear, its lowest step) with its shape and texture layout untouched, painted by the kit.
export const steps = ["lowest"], ages = [0, 0.5, 1];


const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const frame = (p, r = [0, 0, 0], order = "XYZ") => new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2], order)), V(1, 1, 1));

// ---------- The bear: smooth lumps ----------
// size: half width, height, depth. taper: [along y, along z], how much the sides swell toward the + end. sole: where the foot is cut flat. seat: where the body is, underneath.
// charts: how the lump is laid flat in the 1024 px atlas: [facing, how far round it reaches in degrees, x, y, size].

const HEAD = frame([0, 0.402, 0.03], [0.07, -0.12, 0.15]);
const inHead = (p, r) => HEAD.clone().multiply(frame(p, r));
const arm = (side, rx, rz) => frame(V(side * 0.116, 0.282, 0.016).add(V(0, -0.076, 0).applyEuler(new THREE.Euler(rx, 0, rz))).toArray(), [rx, 0, rz]);
const leg = (side) => frame([side * 0.103, 0.066, 0.118], [-0.3, side * 0.32, 0], "YXZ");

const PARTS = {
  body: { size: [0.142, 0.166, 0.128], taper: [-0.16, 0], seat: 0.88, frame: frame([0, 0.172, -0.012], [0.12, 0, 0]), charts: [["+z", 125, 352, 0, 352], ["-z", 125, 704, 0, 320]] },
  head: { size: [0.118, 0.1, 0.1], taper: [-0.07, 0], frame: HEAD, charts: [["+z", 125, 0, 0, 352], ["-z", 125, 0, 352, 256]] },
  muzzle: { size: [0.054, 0.043, 0.056], taper: [-0.1, 0], frame: inHead([0, -0.031, 0.086], [0.1, 0, 0]), charts: [["+z", 140, 832, 352, 192]] },
  "left ear": { size: [0.047, 0.047, 0.024], taper: [0, 0], frame: inHead([0.079, 0.072, -0.002], [0, 0.5, 0]), charts: [["+z", 120, 448, 640, 160], ["-z", 120, 768, 640, 160]] },
  "right ear": { size: [0.046, 0.041, 0.024], taper: [0, 0], frame: inHead([-0.084, 0.067, -0.002], [0.1, -0.35, 0.4]), charts: [["+z", 120, 608, 640, 160], ["-z", 120, 768, 640, 160]] },
  "left arm": { size: [0.049, 0.092, 0.048], taper: [-0.12, 0], frame: arm(1, -0.85, 0.28), charts: [["+z", 125, 0, 640, 224], ["-z", 125, 0, 864, 160]] },
  "right arm": { size: [0.049, 0.092, 0.048], taper: [-0.12, 0], frame: arm(-1, -0.2, -0.75), charts: [["+z", 125, 224, 640, 224], ["-z", 125, 160, 864, 160]] },
  "left leg": { size: [0.064, 0.06, 0.107], taper: [0, 0.1], sole: 0.86, frame: leg(1), charts: [["+z", 130, 256, 352, 288], ["-z", 130, 736, 896, 128]] },
  "right leg": { size: [0.064, 0.06, 0.107], taper: [0, 0.1], sole: 0.86, mirrorOf: "left leg", frame: leg(-1), charts: [["+z", 130, 544, 352, 288], ["-z", 130, 864, 896, 128]] },
  nose: { size: [0.024, 0.017, 0.016], taper: [0.18, 0], frame: inHead([0, -0.018, 0.137], [0.15, 0, 0]), charts: [["+z", 140, 832, 544, 96]] },
  eye: { size: [0.0155, 0.0155, 0.011], taper: [0, 0], frame: inHead([0.0505, 0.029, 0.0825], [-0.2, 0.42, 0]), charts: [["+z", 140, 928, 544, 96]] },
  tail: { size: [0.036, 0.034, 0.036], taper: [0, 0], frame: frame([0, 0.078, -0.135]), charts: [["-z", 150, 448, 800, 160]] },
};
const LUMPS = Object.keys(PARTS);

// The point on a lump that a direction d (unit length) stands for.
function surface(part, d) {
  const { size: [a, b, c], taper: [ty, tz], sole, seat } = part, w = 1 + ty * d.y, k = 1 + tz * d.z;
  const z = sole && d.z > sole ? sole + 0.25 * (d.z - sole) : d.z;
  const y = seat && d.y < -seat ? -seat + 0.35 * (d.y + seat) : d.y;
  return V(a * d.x * w * k, b * y * k, c * z * w);
}
const round = (part) => ({ ...part, sole: 0, seat: 0 });
function normal(part, d) {
  const p = round(part), t = Math.abs(d.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0), u = t.cross(d).normalize(), v = d.clone().cross(u), e = 1e-3;
  const at = (q, s) => surface(p, d.clone().addScaledVector(q, s).normalize());
  return at(u, e).sub(at(u, -e)).cross(at(v, e).sub(at(v, -e))).normalize();
}
const CORNERS = {
    "body": { p: [[0,-85,-996,1065],[0,-855,-518,1065],[394,710,-584,1065],[-394,710,-584,1065],[496,-672,550,1284],[-496,-672,550,1284],[918,86,-387,1065],[-918,86,-387,1065],[517,845,136,1065],[-517,845,136,1065],[779,-538,-322,1065],[-779,-538,-322,1065],[648,241,723,1065],[-648,241,723,1065]], t: [[0,3,2],[1,4,5],[0,2,6],[3,0,7],[2,3,8],[6,2,8],[3,7,9],[8,3,9],[1,0,10],[0,6,10],[4,1,10],[6,4,10],[0,1,11],[7,0,11],[1,5,11],[5,7,11],[5,4,12],[4,6,12],[6,8,12],[8,9,12],[7,5,13],[9,7,13],[5,12,13],[12,9,13]] },
    "head": { p: [[0,-341,940,1281],[0,809,588,1065],[0,983,-182,1065],[0,-120,-993,1065],[0,-966,-260,1500],[869,-325,374,1065],[-869,-325,374,1065],[825,563,56,1208],[-825,563,56,1208],[866,-265,-424,1065],[-866,-265,-424,1065],[429,309,849,1030],[-429,309,849,1030],[458,397,-795,1065],[-458,397,-795,1065]], t: [[5,0,4],[4,0,6],[2,1,7],[1,2,8],[5,4,9],[4,3,9],[7,5,9],[3,4,10],[4,6,10],[6,8,10],[0,5,11],[5,7,11],[1,0,11],[7,1,11],[0,1,12],[1,8,12],[6,0,12],[8,6,12],[2,7,13],[7,9,13],[9,3,13],[8,2,14],[3,10,14],[10,8,14],[2,13,14],[13,3,14]] },
    "muzzle": { p: [[0,400,917,1190],[319,-573,755,1080],[-319,-573,755,1080],[330,-944,-20,1120],[-330,-944,-20,1120],[837,2,547,1105],[-837,2,547,1105],[947,-319,-23,1079],[-947,-319,-23,1079],[528,839,-130,1309],[-528,839,-130,1309]], t: [[0,2,1],[2,3,1],[3,2,4],[0,1,5],[2,0,6],[1,3,7],[5,1,7],[4,2,8],[2,6,8],[3,4,9],[7,3,9],[0,5,9],[5,7,9],[6,0,10],[0,9,10],[8,6,10],[4,8,10],[9,4,10]] },
    "left ear": { p: [[219,919,-329,1090],[-323,897,301,1090],[755,615,226,1090],[-870,146,-471,1500],[-295,95,951,1065],[975,-11,-223,1089],[368,-815,447,1497]], t: [[0,1,2],[0,3,1],[1,3,4],[2,1,4],[3,0,5],[0,2,5],[2,4,6],[5,2,6],[4,3,6],[3,5,6]] },
    "right ear": { p: [[93,995,-38,1090],[-331,795,508,1065],[-886,452,-102,1090],[709,573,-411,1090],[-448,119,886,1065],[755,-3,655,1500],[-102,-95,-990,1500],[-882,-470,25,1090]], t: [[0,2,1],[1,2,4],[3,0,5],[0,1,5],[1,4,5],[0,3,6],[2,0,6],[3,5,6],[4,2,7],[2,6,7],[5,4,7],[6,5,7]] },
    "left arm": { p: [[-702,674,232,1500],[528,799,288,1090],[388,-59,920,1090],[-141,-283,-949,1065],[139,-848,512,1090],[-836,-548,-5,1065],[56,-927,-371,1090],[957,-224,-182,1090]], t: [[0,2,1],[1,3,0],[0,3,5],[2,0,5],[4,2,5],[4,5,6],[5,3,6],[3,1,7],[6,3,7],[1,2,7],[2,4,7],[4,6,7]] },
    "right arm": { p: [[416,873,-254,1500],[-713,659,239,1090],[-843,-204,497,1090],[-789,-123,-602,1090],[981,-107,-161,1090],[-498,-859,121,1090],[308,-855,417,1090],[491,-791,-366,1090]], t: [[0,3,1],[1,3,2],[2,3,5],[0,1,6],[1,2,6],[4,0,6],[2,5,6],[3,0,7],[0,4,7],[5,3,7],[4,6,7],[6,5,7]] },
    "left leg": { p: [[-76,997,2,1090],[394,523,756,1090],[697,220,-682,1065],[-864,102,493,1065],[-771,-21,-637,1065],[945,-245,217,1090],[-44,-836,-547,1089],[334,-362,870,1090],[-433,-625,650,1090],[228,-943,241,1090]], t: [[0,1,2],[0,3,1],[3,0,4],[0,2,4],[2,1,5],[4,2,6],[2,5,6],[1,3,7],[5,1,7],[3,4,8],[4,6,8],[7,3,8],[6,5,9],[5,7,9],[7,8,9],[8,6,9]] },
};

// ---------- Laying the lumps flat ----------

const SIZE = 1024, rad = Math.PI / 180;
function chart([facing, reach, x, y, s]) {
  const f = facing === "+z" ? 1 : -1, R = s / 2 - 2, cx = x + s / 2, cy = y + s / 2, per = R / (reach * rad);   // pixels for each radian
  return {
    f, x, y, s, reach: reach * rad, per,
    turn: (d) => Math.acos(THREE.MathUtils.clamp(d.z * f, -1, 1)),
    px(d) { const a = this.turn(d), h = Math.hypot(d.x, d.y) || 1; return [cx + (per * a * d.x * f) / h, cy - (per * a * d.y) / h]; },
    dir(px, py) { const dx = px - cx, dy = cy - py, r = Math.hypot(dx, dy), a = Math.min(r / per, this.reach), s = Math.sin(a) / (r || 1); return V(dx * s * f, dy * s, Math.cos(a) * f); },
  };
}
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 - 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), s = (t) => t * t * (3 - 2 * t), u = s(x - X), v = s(y - Y), w = s(z - Z);
  let r = 0;
  for (let i = 0; i < 8; i++) { const a = i & 1, b = (i >> 1) & 1, c = i >> 2; r += hash(X + a, Y + b, Z + c) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w); }
  return r;
}
const step01 = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const FUR = [190, 126, 68], CREAM = [238, 208, 156], RED = [200, 34, 36], INK = [30, 22, 20], PRINT = [96, 58, 36], FLUFF = [240, 230, 206];
const BASE = { muzzle: CREAM, nose: INK, eye: INK, tail: FUR };
const NECK = 0.69;   // the ribbon covers the body above this height, as a share of its half height
const BOW = 0.102;   // the bow's height on the body, metres above its middle
const SOFT = ["body", "head", "muzzle", "left ear", "right ear", "left arm", "right arm", "left leg", "right leg", "tail"];

// ---------- The clean bear, as the original draws it: fur, sewn seams, soles, face, ribbon and soft shade ----------
// The kit has no pile or fur, so the whole clean picture goes in through "paint". It also gives the bumps.
function clean() {
  const canvas = () => { const c = document.createElement("canvas"); c.width = c.height = SIZE; return [c, c.getContext("2d", { willReadFrequently: true })]; };
  const [colour, g] = canvas(), [height, h] = canvas(), sheets = [];
  h.fillStyle = "#808080"; h.fillRect(0, 0, SIZE, SIZE); h.lineCap = g.lineCap = "round"; h.lineJoin = g.lineJoin = "round";
  const done = new Set();
  for (const name of LUMPS) for (const c of PARTS[name].charts) { const k = c.slice(2).join(); if (!done.has(k)) { done.add(k); sheets.push({ name, part: PARTS[name], c: chart(c) }); } }
  const on = (name, facing = 1) => sheets.find((s) => s.name === name && s.c.f === facing);
  const cell = ({ c }, fn) => { for (const q of [g, h]) { q.save(); q.beginPath(); q.rect(c.x, c.y, c.s, c.s); q.clip(); } fn(); g.restore(); h.restore(); };
  // Every pixel of a lump: fn gets the colour so far, the direction and the place in the world
  const pixels = (names, fn) => {
    for (const s of sheets.filter((q) => names.includes(q.name))) {
      const { x, y, s: n } = s.c, img = g.getImageData(x, y, n, n), D = img.data;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const k = (j * n + i) * 4, d = s.c.dir(x + i + 0.5, y + j + 0.5), p = surface(s.part, d).applyMatrix4(s.part.frame), out = fn([D[k], D[k + 1], D[k + 2]], d, p, s);
        D[k] = out[0]; D[k + 1] = out[1]; D[k + 2] = out[2]; D[k + 3] = 255;
      }
      g.putImageData(img, x, y);
    }
  };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  // Places on the front (or back) of a lump, given across and up in metres; drawing them follows its curve
  const place = (s, x, y) => { const { size: [a, b], taper: [ty] } = s.part, dy = THREE.MathUtils.clamp(y / b, -0.99, 0.99), dx = x / (a * (1 + ty * dy)), z = Math.sqrt(Math.max(0.0004, 1 - dx * dx - dy * dy)); return s.c.px(V(dx, dy, z * s.c.f).normalize()); };
  const path = (q, s, pts, close) => { q.beginPath(); pts.forEach(([x, y], i) => { const [a, b] = pts[(i + 1) % pts.length]; if (!close && i === pts.length - 1) { q.lineTo(...place(s, x, y)); return; } for (let t = 0; t < 1; t += 0.25) { const P = place(s, x + (a - x) * t, y + (b - y) * t); i || t ? q.lineTo(...P) : q.moveTo(...P); } }); if (close) q.closePath(); };
  const oval = (x, y, a, b, turn = 0, n = 20) => Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * Math.PI, u = a * Math.cos(t), v = b * Math.sin(t); return [x + u * Math.cos(turn) - v * Math.sin(turn), y + u * Math.sin(turn) + v * Math.cos(turn)]; });
  const fill = (s, pts, c, a = 1) => { path(g, s, pts, true); g.fillStyle = css(c, a); g.fill(); };
  const stroke = (s, pts, c, w, a = 1, close) => { path(g, s, pts, close); g.strokeStyle = css(c, a); g.lineWidth = w; g.stroke(); };
  const groove = (s, pts, w, a = 0.6, close) => { path(h, s, pts, close); h.strokeStyle = `rgba(0,0,0,${a})`; h.lineWidth = w; h.stroke(); };

  // Pass one: the clean colours
  const R = rng(7);
  pixels(LUMPS, (_, d, p, s) => {
    const base = s.part.sole && d.z > s.part.sole ? CREAM : BASE[s.name] || FUR;
    return base.map((v) => v * (0.93 + 0.14 * noise(d.x * 3 + 9, d.y * 3 + 9, d.z * 3 + 9)));
  });
  for (const s of sheets.filter((q) => SOFT.includes(q.name))) cell(s, () => {   // fur: short strokes hanging down
    const n = Math.round((s.c.s / 352) ** 2 * 1500), base = BASE[s.name] || FUR;
    for (let i = 0; i < n; i++) {
      const x = s.c.x + R() * s.c.s, y = s.c.y + R() * s.c.s, d = s.c.dir(x, y);
      if (s.part.sole && d.z > s.part.sole - 0.03) continue;
      const e = d.clone().add(V((R() - 0.5) * 0.09, -0.07 - R() * 0.08, 0)).normalize(), k = (R() - 0.45) * 62, [a, b] = s.c.px(d), [a2, b2] = s.c.px(e), w = 1.2 + R() * 1.6;
      if (Math.hypot(a2 - a, b2 - b) > 30) continue;
      for (const [q, c] of [[g, css([base[0] + k, base[1] + k * 0.85, base[2] + k * 0.6], 0.5)], [h, k > 0 ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.2)"]]) { q.strokeStyle = c; q.lineWidth = w; q.beginPath(); q.moveTo(a, b); q.lineTo(a2, b2); q.stroke(); }
    }
  });
  const head = on("head"), mouth = on("muzzle"), chest = on("body"), back = on("body", -1);
  for (const side of ["left ear", "right ear"]) { const s = on(side), r = s.part.size; cell(s, () => { fill(s, oval(0, 0, r[0] * 0.64, r[1] * 0.64), [226, 168, 116]); stroke(s, oval(0, 0, r[0] * 0.64, r[1] * 0.64), [120, 72, 36], 2.5, 0.7, true); groove(s, oval(0, 0, r[0] * 0.64, r[1] * 0.64), 4, 0.6, true); }); }
  for (const side of ["left leg", "right leg"]) {   // the sole: a sewn felt disc with a paw print
    const s = on(side), r = Math.sqrt(1 - PARTS[side].sole ** 2) * 1.07, disc = (k) => oval(0, 0, 0.064 * r * k, 0.06 * r * k, 0, 32);
    const flat = { ...s, part: { ...s.part, size: [s.part.size[0] * 1.09, s.part.size[1] * 1.09] } };
    cell(s, () => {
      stroke(flat, disc(0.97), [120, 72, 36], 3, 0.8, true); groove(flat, disc(0.97), 5, 0.8, true);
      fill(flat, oval(0, -0.0085, 0.0155, 0.012), PRINT);
      for (const [x, y] of [[-0.0175, 0.0075], [0, 0.0145], [0.0175, 0.0075]]) fill(flat, oval(x, y, 0.0062, 0.0075), PRINT);
    });
  }
  const bead = (x, y) => { fill(head, oval(x, y, 0.0185, 0.0185), [110, 64, 30], 0.6); fill(head, oval(x, y, 0.0155, 0.0155), [16, 12, 12]); fill(head, oval(x - 0.005, y + 0.0055, 0.0042, 0.0035), [255, 250, 240], 0.95); };
  cell(head, () => { bead(0.0505, 0.031); bead(-0.0505, 0.031); });
  cell(mouth, () => {   // mouth, and the nose the lowest step lives on
    const line = [[-0.021, -0.008], [-0.013, -0.0145], [-0.005, -0.0145], [0, -0.008], [0.005, -0.0145], [0.013, -0.0145], [0.021, -0.008]];
    for (const l of [[[0, 0.006], [0, -0.008]], line]) { stroke(mouth, l, INK, 3.2); groove(mouth, l, 4, 0.6); }
    fill(mouth, [[-0.021, 0.022], [-0.012, 0.0285], [0.012, 0.0285], [0.021, 0.022], [0.016, 0.011], [0, 0.004], [-0.016, 0.011]], INK);
    fill(mouth, oval(-0.006, 0.0225, 0.007, 0.0028, 0.1), [150, 140, 134], 0.85);
  });
  const zigzag = (s, x, from, to) => { groove(s, [[x, from], [x, to]], 4, 0.7); stroke(s, [[x, from], [x, to]], [110, 66, 32], 2.5, 0.7); for (let y = from; y > to; y -= 0.013) stroke(s, [[x - 0.006, y], [x, y - 0.006], [x + 0.006, y]], [70, 40, 22], 2.4); };
  cell(back, () => zigzag(back, 0, 0.1, -0.125));
  for (const n of ["nose", "eye"]) { const s = on(n), [a, b] = s.part.size; cell(s, () => fill(s, oval(-a * 0.32, b * 0.38, a * 0.3, b * 0.24, 0.2), n === "eye" ? [255, 250, 240] : [150, 140, 134], 0.9)); }
  // The ribbon: a band round the top of the body, and a bow on the chest
  pixels(["body"], (c, d) => { const t = step01(NECK - 0.012, NECK + 0.004, d.y); const dark = 1 - 0.45 * step01(NECK - 0.09, NECK - 0.01, d.y) * (1 - t); return mix(c.map((v) => v * dark), RED.map((v) => v * (0.9 + 0.2 * noise(Math.atan2(d.x, d.z) * 7, d.y * 9, 0))), t); });
  cell(chest, () => {
    const loop = (s) => [[0, BOW + 0.004], [s * 0.018, BOW + 0.018], [s * 0.036, BOW + 0.02], [s * 0.044, BOW + 0.008], [s * 0.042, BOW - 0.012], [s * 0.032, BOW - 0.017], [s * 0.014, BOW - 0.01], [0, BOW - 0.004]];
    const tail = (s) => [[s * 0.001, BOW], [s * 0.009, BOW], [s * 0.026, BOW - 0.044], [s * 0.017, BOW - 0.041], [s * 0.011, BOW - 0.05]];
    for (const s of [-1, 1]) { path(g, chest, loop(s).map(([x, y]) => [x * 1.06, y - 0.004]), true); g.fillStyle = css([70, 34, 16], 0.4); g.fill(); }
    for (const s of [-1, 1]) { fill(chest, tail(s), [176, 26, 30]); stroke(chest, tail(s), [96, 10, 14], 1.6, 0.8, true); }
    for (const s of [-1, 1]) { fill(chest, loop(s), RED); stroke(chest, loop(s), [96, 10, 14], 2, 0.85, true); fill(chest, oval(s * 0.026, BOW + 0.002, 0.012, 0.006, s * 0.15), [120, 12, 16], 0.75); stroke(chest, [[s * 0.012, BOW + 0.011], [s * 0.034, BOW + 0.015]], [246, 110, 100], 2, 0.6); }
    fill(chest, oval(0, BOW, 0.0085, 0.0095), [220, 50, 48]); stroke(chest, oval(0, BOW, 0.0085, 0.0095), [96, 10, 14], 2, 0.85, true);
  });
  // Soft shade where one lump sinks into another
  const inverse = Object.fromEntries(LUMPS.map((n) => [n, PARTS[n].frame.clone().invert()])), q = V();
  const near = (name, p) => { const { size } = PARTS[name]; q.copy(p).applyMatrix4(inverse[name]); return Math.hypot(q.x / size[0], q.y / size[1], q.z / size[2]); };
  const casts = ["body", "head", "muzzle", "left arm", "right arm", "left leg", "right leg", "left ear", "right ear"];
  pixels(SOFT, (c, d, p, s) => { let k = 1; for (const o of casts) if (o !== s.name && !(s.name === "head" && o === "muzzle")) k *= 1 - 0.3 * (1 - step01(1, 1.3, near(o, p))); return [c[0] * k, c[1] * k * k ** 0.15, c[2] * k * k ** 0.3]; });
  // The bumps: fur, seams and grooves, as a normal map
  const src = h.getImageData(0, 0, SIZE, SIZE).data, [bump, b] = canvas(), img = b.createImageData(SIZE, SIZE), at = (x, y) => src[(Math.min(SIZE - 1, Math.max(0, y)) * SIZE + Math.min(SIZE - 1, Math.max(0, x))) * 4] / 255;
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const nx = -(at(x + 1, y) - at(x - 1, y)) * 1.6, ny = (at(x, y + 1) - at(x, y - 1)) * 1.6, l = Math.hypot(nx, ny, 1), k = (y * SIZE + x) * 4;
    img.data[k] = (nx / l * 0.5 + 0.5) * 255; img.data[k + 1] = (ny / l * 0.5 + 0.5) * 255; img.data[k + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[k + 3] = 255;
  }
  b.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(colour), normalMap = new THREE.CanvasTexture(bump);
  map.dispose(); normalMap.anisotropy = 4;
  return { sheets, place, normalMap, picture: g.getImageData(0, 0, SIZE, SIZE) };
}

// ---------- The kit's patches: each round chart is one piece of cloth, in mm ----------
const NAMES = { "+": " front", "-": " back" };
function patches({ sheets, place, picture: { data: D } }) {
  const list = sheets.filter((s) => SOFT.includes(s.name)).map((s) => {
    const { c, part } = s, mm = (1000 * (part.size[0] + part.size[1] + part.size[2])) / 3 / c.per, mid = c.s / 2, R = mid - 0.5;
    const spot = (px, py) => [(px - c.x) * mm, (py - c.y) * mm];
    // The part of a chart where test(direction, world place) holds: walk out from the middle on 72 spokes, then close along the rim
    const region = (test) => {
      const inner = Array.from({ length: 72 }, (_, i) => { const a = (i / 72) * 2 * Math.PI; for (let r = 2; r < R; r += 2) { const d = c.dir(c.x + mid + r * Math.cos(a), c.y + mid + r * Math.sin(a)); if (test(d, surface(part, d).applyMatrix4(part.frame))) return r; } return 0; });
      const start = inner.findIndex((r, i) => r && !inner[(i + 71) % 72]), run = []; if (start < 0) return null;
      for (let i = start; inner[i % 72] && run.length < 72; i++) run.push(i % 72);
      const at = (i, r) => { const a = (i / 72) * 2 * Math.PI; return [(mid + r * Math.cos(a)) * mm, (mid + r * Math.sin(a)) * mm]; };
      return { area: [...run.map((i) => at(i, inner[i])), ...run.reverse().map((i) => at(i, R))] };
    };
    const on = (x, y) => spot(...place(s, x, y)), F = { middle: { at: [mid * mm, mid * mm], r: 1 } }, name = s.name + NAMES[c.f > 0 ? "+" : "-"];
    const low = ["body", "left leg", "right leg", "tail"].includes(s.name) && region((d, p) => p.y < (s.name === "tail" ? 0.06 : 0.03)), paw = s.name.endsWith("arm") && region((d) => d.y < -0.72);
    if (low) F.low = low; if (paw) F.paw = paw;
    if (part.sole && c.f > 0) F.soleEdge = { line: [0.2, 0.9, 1.6, 2.3].map((a) => [F.middle.at[0] + 0.6 * c.per * mm * Math.cos(a), F.middle.at[1] + 0.6 * c.per * mm * Math.sin(a)]) };
    if (name === "body front") { F.ripTop = { at: on(0.054, 0.034) }; F.ripEnd = { at: on(0.036, -0.04) }; F.rip = { line: [F.ripTop.at, on(0.05, -0.002), F.ripEnd.at], r: 7 }; }
    if (name === "body back") F.damp = { at: spot(...c.px(V(0.5, -0.25, -0.83).normalize())), r: 1 };
    if (name === "head front") { const x = -0.0505, y = 0.031, a = 0.0155; F.socket = { at: on(x, y), r: 17 }; F.stitch1 = { line: [on(x - a, y + a), on(x + a, y - a)] }; F.stitch2 = { line: [on(x + a, y + a), on(x - a, y - a)] }; }
    const outline = Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * 2 * Math.PI; return [(mid + R * Math.cos(a)) * mm, (mid + R * Math.sin(a)) * mm]; });
    const paint = (_, x, y) => { const i = 4 * (Math.min(SIZE - 1, c.y + Math.floor(y / mm)) * SIZE + Math.min(SIZE - 1, c.x + Math.floor(x / mm))); return [D[i], D[i + 1], D[i + 2]]; };
    return { name, c, mm, R, patch: { outline, material: "cloth", colour: "#" + new THREE.Color(...(BASE[s.name] || FUR).map((v) => v / 255)).getHexString(THREE.LinearSRGBColorSpace), coarse: 1, paint, features: F } };
  });
  return list;
}
// It lived indoors, loved and then left: sat for years on a damp dirty floor. A child had dragged it by one paw, sucked the
// ear, rubbed the other paw bald and lost an eye; the chest seam burst, and mould found the back where it leaned on a wall.
const SAT = ["body front", "body back", "left leg front", "left leg back", "right leg front", "right leg back", "tail back"];
const GRIME = ["#96673c", "#7c5636", "#6c4a30", "#5b3f2a", "#85603c"], MOULD = ["#7a6a3c", "#5e6238", "#525a34", "#434c2c", "#6b6c40"];
const story = (ripEnd) => [
  { cause: "stood", patch: SAT, from: "low", deep: 60, colour: ["#a87343", "#99673c", "#8f6039", "#835735", "#74492b"] },
  { cause: "dried", patch: SAT, from: "low", reach: 24, stuff: "mud", colour: GRIME },
  { cause: "dried", patch: "right leg front", from: "soleEdge", reach: 14, stuff: "mud", colour: GRIME },
  { cause: "dried", patch: "right ear front", at: "middle", size: 30, stuff: "food", drips: 0, colour: GRIME },
  { cause: "dried", patch: ["left arm front", "left arm back"], from: "paw", reach: 14, stuff: "mud", colour: GRIME },
  { cause: "dried", patch: "body back", at: "damp", size: 95, stuff: "sap", drips: 0, colour: MOULD },
  { cause: "rubbed", patch: ["right arm front", "right arm back"], on: "paw", wide: 6, colour: "#d0b48c" },
  { cause: "rubbed", patch: "body front", on: "rip", wide: 4, stretch: [0.05, 0.95], colour: "#4a2a1a" },
  { cause: "split", patch: "body front", from: "ripTop", to: ripEnd, wide: 24, fork: 0, colour: ["#efe5cc", "#4a2a1a"] },
  { cause: "own", patch: "head front", begins: 0.4, paint: (c, q, t) => {   // the lost eye, stitched shut
      const fur = t.mix(t.rgb("#8a5832"), t.rgb("#9c6a3e"), t.noise(q.x, q.y, 2)), line = Math.min(t.far("stitch1")[0], t.far("stitch2")[0]);
      return t.mix(t.g > 0 ? t.mix(c, fur, t.crisp(-t.far("socket")[0])) : c, t.rgb("#1a1210"), t.crisp(2.4 * Math.min(1, t.g * 3) - line));
    } },
];

const made = new Map(); let bear;
function paintBear(age) {
  if (made.has(age)) return made.get(age);
  bear ??= clean(); const list = patches(bear);
  const kit = weather(Object.fromEntries(list.map((p) => [p.name, p.patch])), { age, seed: 9, lived: "indoors", aged: 0.1, marks: story(list.find((p) => p.name === "body front").patch.features.ripEnd.at) }, Math.max(...list.map((p) => p.mm)));
  const canvas = document.createElement("canvas"); canvas.width = canvas.height = SIZE; const g = canvas.getContext("2d"), image = new ImageData(new Uint8ClampedArray(bear.picture.data), SIZE, SIZE), P = image.data;
  for (const { name, c, mm, R } of list) for (let j = 0; j < c.s; j++) for (let i = 0; i < c.s; i++) {
    let x = i + 0.5 - c.s / 2, y = j + 0.5 - c.s / 2; const r = Math.hypot(x, y); if (r > R + 3) continue; if (r > R - 1) { x *= (R - 1) / r; y *= (R - 1) / r; }
    const o = kit.at(name, (x + c.s / 2) * mm, (y + c.s / 2) * mm), k = 4 * ((c.y + j) * SIZE + c.x + i); P[k] = o[0]; P[k + 1] = o[1]; P[k + 2] = o[2];
  }
  g.putImageData(image, 0, 0);
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map, normalMap: bear.normalMap, roughness: 0.92 });
  mat.userData = { asked: kit.asked, shrink: kit.shrink }; made.set(age, mat); return mat;
}

// ---------- Building ----------
function geometry(P, N, U) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  return g;
}
const corner = (part, [x, y, z, s]) => { const d = V(x, y, z).normalize(); return { d, p: surface(part, d).multiplyScalar(s / 1000) }; };

function lump(name, { p, t }) {
  const part = PARTS[name], flip = part.mirrorOf ? -1 : 1, charts = part.charts.map(chart), P = [], N = [], U = [];
  const pts = p.map((c) => { const { d, p } = corner(part, c); d.x *= flip; p.x *= flip; return { d, p: p.applyMatrix4(part.frame), n: normal(part, d).transformDirection(part.frame) }; });
  for (const tri of t) {
    const c3 = (flip < 0 ? [tri[0], tri[2], tri[1]] : tri).map((i) => pts[i]), far = (c) => Math.max(...c3.map((q) => c.turn(q.d))), c = charts.reduce((a, b) => (far(b) < far(a) ? b : a));
    for (const q of c3) { const [x, y] = c.px(q.d); P.push(...q.p.toArray()); N.push(...q.n.toArray()); U.push(x / SIZE, 1 - y / SIZE); }
  }
  return geometry(P, N, U);
}
export default function make(step = "lowest", { age = 1, clean: fresh = false } = {}) {
  const cloth = paintBear(fresh ? 0 : age), group = new THREE.Group(); group.name = "teddy bear";
  for (const name of LUMPS) { const s = CORNERS[PARTS[name].mirrorOf || name]; if (s) { const mesh = new THREE.Mesh(lump(name, s), cloth); mesh.name = name; group.add(mesh); } }
  const box = new THREE.Box3().setFromObject(group, true);
  for (const o of group.children) o.geometry.translate(0, -box.min.y, 0);
  return group;
}
