import * as THREE from "three";

// A to-go coffee cup with a black sip lid and a brown card sleeve, at four tier steps (see card.md).
// One full profile holds every ring. A step picks which rings to build and how many sides to turn them with, so it is a
// rebuild, and all the steps share one 512 px texture set (colour, normal, roughness).
// The profile, the layout and the clean painting are copied from the cup detail experiment (experiments/cup-detail/model.js),
// whose lowest step this one agrees with. New here: the rings each step keeps, the parts' names, a width correction for few
// sides, and the wear as its own pass.
// Sizes in mm, built in metres. Y up, front faces +Z, standing at y = 0.

const MM = 0.001;

// The full profile, from the foot up to the middle of the lid: [radius, height] in mm.
const P = {
  foot:      [29.0, 0],
  sleeveOut: [42.6, 86],    // the sleeve's top edge, outside; the lower wall runs straight up to it
  sleeveIn:  [41.1, 86],    // the same edge, on the cup wall
  underLid:  [43.5, 103],   // where the lid meets the cup wall
  skirtFoot: [46.0, 103],   // the lid's bottom edge, 2.5 mm out from the wall
  skirtTop:  [45.4, 111],
  ledge:     [41.8, 112.4], // the foot of the raised middle
  crest:     [39.8, 121.6], // the top of the rim
  lip:       [35.0, 119.4], // the rim's inner edge, where the dip's flat floor starts
};
// How far the front of a ring rises and moves out into the spout, in mm. It moves points only, so it is free at every step.
const SPOUT = { crest: [4.5, 0.6], lip: [3.2, 0] };

// Which mesh each band belongs to, named by its feature on the card. A band is named by its upper ring.
const PART = { underLid: "cup body", sleeveOut: "cup body", sleeveIn: "sleeve edge", skirtFoot: "lid", skirtTop: "lid", ledge: "lid step", crest: "lid step", lip: "lid dip" };
const STEPS = {
  "far": { sides: 4, rings: ["foot", "underLid", "skirtFoot", "crest"], joined: true },
  "lowest": { sides: 10, rings: ["foot", "underLid", "skirtFoot", "crest"] },
  "one up": { sides: 12, rings: ["foot", "underLid", "skirtFoot", "skirtTop", "ledge", "crest"] },
  "two up": { sides: 16, rings: ["foot", "sleeveOut", "sleeveIn", "underLid", "skirtFoot", "skirtTop", "ledge", "crest", "lip"] },
};

// ---- Texture layout (512 x 512, canvas pixels; v = 1 - y / 512) ----
// Top half: the cup wall as a strip, front at the middle, the side seam at the back (both edges).
// Below it: the lid's rings as a second strip, its rows going along the lid's profile, so every ring of the
// texture stays straight at any number of sides. Bottom left: the lid's middle, seen from above, which closes
// the lid on the lip's ring (two up) or on the crest's (lowest and one up). Bottom right: the base, from below.
const T = 512;
const STRIP = { top: 104, rows: 252 };                  // cup heights 0..104 mm over rows 252..0
const stripRow = (y) => STRIP.rows * (1 - y / STRIP.top);
const stripY = { foot: 0, sleeveOut: 86, sleeveIn: 87.2, underLid: 103 }; // the ledge gets its own 1.2 mm strip
const LID = { row0: 262, perMm: 2.35 };              // the lid strip: rows from the lip's ring outward
const TOP = { cx: 128, cy: 428, r: 80, mm: 41 };      // the lid's middle, from above: 41 mm round over 80 pixels
const BASE = { cx: 384, cy: 428, r: 60 };

// Distance along the lid's profile from its middle, for each lid ring.
const LID_S = (() => {
  const order = ["lip", "crest", "ledge", "skirtTop", "skirtFoot", "underLid"];
  const s = { lip: P.lip[0] };
  for (let i = 1; i < order.length; i++) {
    const [r0, y0] = P[order[i - 1]], [r1, y1] = P[order[i]];
    s[order[i]] = s[order[i - 1]] + Math.hypot(r1 - r0, y1 - y0);
  }
  return s;
})();
const lidRow = (s) => LID.row0 + (s - LID_S.lip) * LID.perMm;

// A point of a ring. k = 0 at the back, k = n / 2 at the front. `grow` makes a ring of few sides a little bigger, so its
// average width stays the true one.
function point(name, k, n, joined) {
  const a = Math.PI + (2 * Math.PI * k) / n, grow = Math.PI / n / Math.sin(Math.PI / n);
  let [r, y] = P[joined && name === "underLid" ? "skirtFoot" : name];
  if (SPOUT[name] && !joined) {   // far: level, because lifting one corner of four tips the whole lid
    const w = Math.max(0, Math.cos(a)) ** 4; y += SPOUT[name][0] * w; r += SPOUT[name][1] * w; }
  r *= grow;
  return [r * Math.sin(a) * MM, y * MM, r * Math.cos(a) * MM];
}
const rowOf = (name, isCup) => 1 - (isCup ? stripRow(stripY[name]) : lidRow(LID_S[name])) / T;

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };

class Part {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.idx = []; }
  vert(p, n, uv) { this.pos.push(...p); this.nor.push(...n); this.uv.push(...uv); return this.pos.length / 3 - 1; }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    return g;
  }
}
// A band between two rings: smooth round the axis, a hard edge at each ring.
function band(b, lo, hi, n, isCup, joined) {
  const A = [], B = [], face = [];
  for (let k = 0; k <= n; k++) { A.push(point(lo, k, n, joined)); B.push(point(hi, k, n, joined)); }
  for (let k = 0; k < n; k++) face.push(cross(sub(B[k + 1], A[k]), sub(B[k], A[k + 1])));
  let first = null;
  for (let k = 0; k <= n; k++) {
    const nrm = unit(add(face[(k - 1 + n) % n], face[k % n])), i = b.vert(A[k], nrm, [k / n, rowOf(lo, isCup)]);
    b.vert(B[k], nrm, [k / n, rowOf(hi, isCup)]); first ??= i;
  }
  // The diagonal mirrors at the front, so the picture shears the same way on both sides.
  for (let k = 0; k < n; k++) {
    const a0 = first + 2 * k, b0 = a0 + 1, a1 = a0 + 2, b1 = a0 + 3;
    b.idx.push(...(k < n / 2 ? [a0, a1, b1, a0, b1, b0] : [a0, a1, b0, a1, b1, b0]));
  }
}
// A flat cap on a ring: n - 2 triangles in a fan from the back point, so the spout's lift only tilts it.
function disc(b, name, n, up, at, joined) {
  const pts = [], acc = [], tris = [];
  for (let k = 0; k < n; k++) { pts.push(point(name, k, n, joined)); acc.push([0, 0, 0]); }
  for (let k = 1; k < n - 1; k++) tris.push(up ? [0, k, k + 1] : [0, k + 1, k]);
  for (const t of tris) { const f = cross(sub(pts[t[1]], pts[t[0]]), sub(pts[t[2]], pts[t[0]])); for (const i of t) acc[i] = add(acc[i], f); }
  const first = b.pos.length / 3;
  pts.forEach((p, k) => b.vert(p, unit(acc[k]), [(at.cx + (p[0] / MM / at.mm) * at.r) / T, 1 - (at.cy + (p[2] / MM / at.mm) * at.r) / T]));
  for (const t of tris) b.idx.push(...t.map((i) => first + i));
}

export const steps = ["far", "lowest", "one up", "two up"];
export default function make(step = "lowest", opts = {}) {
  const S = STEPS[step];
  if (!S) throw new Error(`no step "${step}"`);
  const parts = new Map(), part = (name) => parts.get(name) ?? parts.set(name, new Part()).get(name);
  const { sides: n, rings } = S, lidFrom = rings.indexOf("underLid");
  disc(part("cup body"), "foot", n, false, { ...BASE, mm: P.foot[0] });
  const stepped = rings.includes("ledge"), nameOf = (ring) => (PART[ring] === "lid step" && !stepped ? "lid" : PART[ring]); // without the ledge it is just the lid's side
  for (let i = 1; i < rings.length; i++) {
    if (S.joined && rings[i] === "skirtFoot") continue; // far: the wall runs out to the lid's edge, so the lid has no underside
    band(part(nameOf(rings[i])), rings[i - 1], rings[i], n, i <= lidFrom, S.joined);
  }
  disc(part("lid"), rings.at(-1), n, true, TOP, S.joined);
  const group = new THREE.Group(), mat = material(!!opts.clean);
  group.name = `paper cup, ${step}`;
  for (const [name, b] of parts) { const m = new THREE.Mesh(b.geometry(), mat); m.name = name; group.add(m); }
  return group;
}

// ---- The texture set, drawn once and shared by every step ----

const shared = {};
function material(clean) {
  if (shared[clean]) return shared[clean];
  const { color, normal, rough } = paint(clean);
  const tex = (c, srgb) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = 4;
    return t;
  };
  return (shared[clean] = new THREE.MeshStandardMaterial({ name: "paper cup", map: tex(color, true), normalMap: tex(normal, false), roughnessMap: tex(rough, false), roughness: 1, metalness: 0 }));
}
function canvas() { const c = document.createElement("canvas"); c.width = c.height = T; return c; }

const hash = (x, y, s = 0) => {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
const bump = (x, c, w) => Math.max(0, 1 - ((x - c) / w) ** 2); // a soft ridge of half-width w
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

const PAPER = [236, 232, 223], KRAFT = [168, 126, 78], KRAFT_EDGE = [204, 170, 124], PLASTIC = [26, 25, 24];
const FLUTES = 60;          // round the sleeve: about 4 mm each
const SLEEVE = [22, 86];    // the sleeve, in cup heights (its 1.2 mm cut edge follows, to 87.2)
const SEAM = 14;            // the cup's side seam overlap, in pixels from the back
const GLUE = [470, 486];    // the sleeve's glued overlap, in pixels

// Each texel says which piece it belongs to, and gives its colour, roughness and relief (in mm).
function texel(x, y) {
  if (y < 256) return wall(x, y);
  if (y < 344) return lidRing(x, y);
  if (x < 256) return lidTop(x, y);
  return baseTexel(x, y);
}

function wall(x, row) {
  const y = STRIP.top * (1 - row / STRIP.rows); // cup height in mm (above 104 is spare)
  const fibre = hash(x, row, 1) * 0.06 - 0.03;
  let col = PAPER.map((v) => v * (1 + fibre * 0.5)), rough = 0.85, h = 0;
  // Foot: the rolled bottom edge, then a crease.
  h += 0.6 * bump(y, 1.8, 1.4) - 0.3 * bump(y, 3.6, 0.5);
  if (y < 3.6) col = col.map((v) => v * 0.93);
  // The side seam's overlap at the back.
  if (x < SEAM) h += 0.3;
  if (x === SEAM) col = col.map((v) => v * 0.93);
  // Contact shadows next to the sleeve.
  col = col.map((v) => v * (1 - 0.16 * smooth(89, 87.2, y) * (y > 87.2) - 0.18 * smooth(19.8, 22, y) * (y < 22)));
  // The sleeve, with its cut top edge.
  const inSleeve = y >= SLEEVE[0] && y <= 87.2;
  if (inSleeve) {
    const f = Math.sin((2 * Math.PI * FLUTES * x) / T);
    const ramp = smooth(SLEEVE[0], SLEEVE[0] + 0.8, y) * smooth(87.2, 86.4, y);
    h += 1.5 * ramp + 0.25 * f * ramp;
    if (x >= GLUE[0] && x <= GLUE[1]) h += 0.3;
    if (y <= SLEEVE[1]) {
      const fib = hash(x >> 1, row, 2) * 0.1 - 0.05;
      col = KRAFT.map((v) => v * (1 + 0.07 * f + fib));
      if (x >= GLUE[0] && x <= GLUE[1]) col = col.map((v) => v * 0.9);
      if (x === GLUE[1]) col = col.map((v) => v * 0.78);
      if (y < SLEEVE[0] + 0.5) col = col.map((v) => v * 0.8);
      rough = 0.95;
    } else {
      // The cut edge: light board with the darker wave of the flutes between its faces.
      col = mix(KRAFT_EDGE, KRAFT.map((v) => v * 0.7), 0.5 + 0.5 * Math.sin((2 * Math.PI * FLUTES * 2 * x) / T));
      rough = 0.95;
    }
  }
  if (y > 104) col = PAPER;
  return { col, rough, h };
}

// The lid's rings, in the strip: s is the distance along the profile from the middle, a the turn from the front.
function lidRing(x, row) {
  const s = LID_S.lip + (row - LID.row0) / LID.perMm, a = 2 * Math.PI * (x / T - 0.5);
  const n = hash(x, row, 3) * 0.06 - 0.03;
  let col = PLASTIC.map((v) => v * (1 + n)), rough = 0.42, h = 0;
  // Faint moulding grain, so the plastic isn't glass smooth.
  h += 0.006 * (hash(x >> 1, row >> 1, 9) - 0.5);
  // Skirt: a stack of three steps, each standing a little further out going down, and a bead at the bottom edge.
  const sk = s - LID_S.skirtTop;
  h += 0.3 * (smooth(1.6, 1.95, sk) + smooth(3.3, 3.65, sk) + smooth(5.0, 5.35, sk)) + 0.35 * bump(s, LID_S.skirtFoot - 0.7, 0.6);
  // Rounded edges where the mesh has a hard one: the skirt's shoulder and the rim's crest.
  h += 0.45 * bump(s, LID_S.skirtTop, 1.3) + 0.45 * bump(s, LID_S.crest, 1.1);
  // Ledge: one pressed line halfway across.
  h -= 0.2 * bump(s, (LID_S.ledge + LID_S.skirtTop) / 2, 0.4);
  // Shading every step shares: dark at the wall's foot, light on the plateau's edge and the skirt's shoulder.
  col = col.map((v) => v * (1 - 0.3 * bump(s, LID_S.ledge, 1.0) + 0.3 * bump(s, LID_S.crest, 0.9)
    - 0.2 * bump(s, LID_S.lip, 0.8) + 0.2 * bump(s, LID_S.skirtTop, 0.8)));
  if (s > LID_S.skirtFoot) col = col.map((v) => v * 0.7); // the underside
  // Sip hole: a rounded slot, about 13 by 4.6 mm, on top of the spout at its front edge, astride the rim's crest,
  // so it shows from the front and from above. Its inner half is also in the top view, for the steps without the dip.
  const around = a * P.crest[0];
  const d = Math.hypot(Math.max(Math.abs(around) - 4.2, 0), s - (LID_S.crest - 0.5)) / 2.3;
  if (d < 1) { col = [7, 6, 6]; rough = 1; }
  h += -2 * smooth(1.08, 0.88, d) + 0.2 * bump(d, 1.25, 0.15);
  return { col, rough, h };
}

// The lid's middle from above: r from the axis in mm, a the turn from the front.
function lidTop(x, row) {
  const dx = x - TOP.cx, dy = row - TOP.cy, k = TOP.r / TOP.mm, r = Math.hypot(dx, dy) / k;
  const n = hash(x, row, 5) * 0.06 - 0.03;
  let col = PLASTIC.map((v) => v * (1 + n)), rough = 0.42, h = 0;
  // The rim in light and the dip's edge in shadow, painted for the steps without the dip, which close the lid on the rim.
  col = col.map((v) => v * (1 + 0.3 * bump(r, P.crest[0], 0.9) - 0.2 * bump(r, P.lip[0], 1.0)));
  h += 0.006 * (hash(x >> 1, row >> 1, 9) - 0.5) + 0.45 * bump(r, P.crest[0], 1.1); // grain, and the rim rounded
  // A pressed circle just inside the dip's edge, round the flat top.
  h -= 0.25 * bump(r, P.lip[0] - 1.0, 0.4);
  // The sip hole on the spout, where the steps without the dip show it (two up shows it in the strip).
  const d = Math.hypot(Math.max(Math.abs(dx / k) - 4.2, 0), dy / k - (P.crest[0] - 0.5)) / 2.3;
  if (d < 1) { col = [7, 6, 6]; rough = 1; }
  h += -2 * smooth(1.08, 0.88, d) + 0.2 * bump(d, 1.25, 0.15);
  // Raised marks: the lettering round the back and right, the recycling mark and the mould number.
  const mark = TEXT ? TEXT[row * T + x] : 0;
  h += 0.3 * mark;
  col = col.map((v) => v * (1 + 0.08 * mark));
  // Vent: a pinhole at the right, toward the back.
  const ve = Math.hypot(dx - 27 * k * Math.cos(-0.35), dy - 27 * k * Math.sin(-0.35)) / (0.8 * k);
  if (ve < 1) { col = [10, 9, 9]; rough = 1; }
  h -= 0.8 * smooth(1.1, 0.8, ve);
  return { col, rough, h };
}

// The lid's raised marks, drawn once in the top view and read back as a mask: the warning round the edge,
// the recycling mark (three chasing arrows round a 6, with PS under it) and a mould number.
// Plain words and the standard resin code, no maker's name or logo: this repo may become public.
let TEXT = null;
function lettering() {
  const c = canvas(), g = c.getContext("2d"), k = TOP.r / TOP.mm, words = "CAUTION  CONTENTS  HOT";
  g.fillStyle = g.strokeStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
  // A mark at r mm from the middle and canvas angle t, turned to face outward like the lettering.
  const at = (r, t, draw) => {
    g.save(); g.translate(TOP.cx + r * k * Math.cos(t), TOP.cy + r * k * Math.sin(t)); g.rotate(t + Math.PI / 2);
    draw(); g.restore();
  };
  at(20, -2.3, () => {
    const R = 6 * k, corner = (i) => { const u = -Math.PI / 2 + (i * 2 * Math.PI) / 3; return [R * Math.cos(u), R * Math.sin(u)]; };
    g.lineWidth = 1.7; g.lineCap = "round";
    for (let i = 0; i < 3; i++) {
      const [x0, y0] = corner(i), [x1, y1] = corner(i + 1), ex = x0 + (x1 - x0) * 0.78, ey = y0 + (y1 - y0) * 0.78;
      g.beginPath(); g.moveTo(x0 + (x1 - x0) * 0.12, y0 + (y1 - y0) * 0.12); g.lineTo(ex, ey); g.stroke();
      const ang = Math.atan2(y1 - y0, x1 - x0); // an arrowhead at the end of each side, chasing the next
      g.beginPath(); g.moveTo(ex + 3.4 * Math.cos(ang), ey + 3.4 * Math.sin(ang));
      g.lineTo(ex + 3 * Math.cos(ang + 2.3), ey + 3 * Math.sin(ang + 2.3));
      g.lineTo(ex + 3 * Math.cos(ang - 2.3), ey + 3 * Math.sin(ang - 2.3)); g.fill();
    }
    g.font = "bold 9px sans-serif"; g.fillText("6", 0, 2);
    g.font = "bold 8px sans-serif"; g.fillText("PS", 0, R + 7);
  });
  at(24, 2.45, () => { g.font = "bold 10px sans-serif"; g.fillText("22", 0, 0); });
  g.font = "bold 8px sans-serif";
  const radius = 31 * k, from = -2.75, to = 0.15; // canvas angles from +x, clockwise: back left round to the right
  [...words].forEach((ch, i) => {
    const t = from + ((to - from) * i) / (words.length - 1);
    g.save(); g.translate(TOP.cx + radius * Math.cos(t), TOP.cy + radius * Math.sin(t)); g.rotate(t + Math.PI / 2);
    g.fillText(ch, 0, 0); g.restore();
  });
  const d = g.getImageData(0, 0, T, T).data, m = new Float32Array(T * T);
  for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] / 255;
  return m;
}

function baseTexel(x, row) {
  const r = (Math.hypot(x - BASE.cx, row - BASE.cy) / BASE.r) * P.foot[0];
  let col = PAPER.map((v) => v * (1 + hash(x, row, 4) * 0.04 - 0.02)), h = 0;
  // The foot ring round the edge, and the recessed bottom inside it.
  h += 0.5 * bump(r, 27.6, 1.3) - 0.3 * bump(r, 25.8, 0.5);
  if (r < 25.8) col = col.map((v) => v * 0.92);
  return { col, rough: 0.85, h };
}

// The clean pass: every part in its own colour, as it left the shop. Then the print, then the wear, unless it is left off.
function paint(clean) {
  const color = canvas(), normal = canvas(), rough = canvas(), g = color.getContext("2d", { willReadFrequently: true });
  TEXT = lettering();
  const H = new Float32Array(T * T), C = new Uint8ClampedArray(T * T * 4), R = new Uint8ClampedArray(T * T * 4), N = new Uint8ClampedArray(T * T * 4);
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const t = texel(x, y), i = y * T + x, r = Math.round(t.rough * 255);
    H[i] = t.h; C.set([...t.col, 255], i * 4); R.set([r, r, r, 255], i * 4);
  }
  g.putImageData(new ImageData(C, T, T), 0, 0);
  emblem(g);
  if (!clean) {
    const d = g.getImageData(0, 0, T, T);
    wear(d.data, R);
    g.putImageData(d, 0, 0);
  }
  const k = 1 / 0.9; // about 0.45 mm a texel; the two strips wrap round their seams
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const wrap = y < 344, xl = wrap ? (x + T - 1) % T : Math.max(x - 1, 0), xr = wrap ? (x + 1) % T : Math.min(x + 1, T - 1);
    const n = unit([-(H[y * T + xr] - H[y * T + xl]) * k, (H[Math.min(y + 1, T - 1) * T + x] - H[Math.max(y - 1, 0) * T + x]) * k, 1]);
    N.set([...n.map((v) => Math.round((v * 0.5 + 0.5) * 255)), 255], (y * T + x) * 4);
  }
  normal.getContext("2d").putImageData(new ImageData(N, T, T), 0, 0);
  rough.getContext("2d").putImageData(new ImageData(R, T, T), 0, 0);
  return { color, normal, rough };
}

// ---- The wear pass: three places, over the finished clean colours ----

// Smooth noise, 0 to 1, going round the cup without a seam: u in turns, v in any unit.
function noise(u, v, per, s) {
  const x = u * per, xi = Math.floor(x), yi = Math.floor(v), f = (t) => t * t * (3 - 2 * t), fx = f(x - xi), fy = f(v - yi);
  const h = (i, j) => hash(((i % per) + per) % per, j, s), l = (a, b, t) => a + (b - a) * t;
  return l(l(h(xi, yi), h(xi + 1, yi), fx), l(h(xi, yi + 1), h(xi + 1, yi + 1), fx), fy);
}
// Three octaves, still seamless: soft shapes with a finer edge.
const cloud = (u, v, per, s) => 0.55 * noise(u, v, per, s) + 0.3 * noise(u, v * 2, per * 2, s + 1) + 0.15 * noise(u, v * 4, per * 4, s + 2);
const COFFEE = [84, 48, 24], CRUST = [58, 38, 24], MUD = [92, 74, 53], SCUFF = [128, 124, 117];

function wear(C, R) {
  for (let row = 0; row < T; row++) for (let x = 0; x < T; x++) {
    const i = (row * T + x) * 4;
    let col = [C[i], C[i + 1], C[i + 2]], rough = R[i] / 255;
    const lay = (paint, t, r) => { t = clamp(t); col = mix(col, paint, t); if (r !== undefined) rough += (r - rough) * t; };
    const stain = (paint, t) => { t = clamp(t); col = col.map((v, j) => v * (1 + (paint[j] / 255 - 1) * t)); }; // soaks in: darkens what is under it
    const u = x / T, a = 2 * Math.PI * (u - 0.5);
    if (row < 256) {
      const y = STRIP.top * (1 - row / STRIP.rows), mm = (a - 0.42) * 40, c = cloud(u, row / 22, 12, 21), grit = cloud(u, row / 5, 60, 31); // mm sideways from the coffee run
      // Coffee: two runs down the white band, then a soaked patch in the sleeve that wicks down the flutes in fingers.
      if (y > 86) {
        const run = (at, w) => { const d = Math.abs(mm - at - 0.8 * Math.sin(y * 0.33)); stain([170, 112, 66], 0.9 * smooth(w + 0.5, w - 0.6, d)); lay(COFFEE, 0.55 * smooth(0.7, 0, Math.abs(d - w + 0.5))); };
        run(0, 2.6);
        if (y > 91) run(8.5, 1.1);
      } else {
        const reach = 13 + 24 * Math.exp(-((mm / 5.5) ** 2)) + 13 * Math.exp(-(((mm - 9) / 3.5) ** 2)) + 7 * (noise(u, 0.5, 90, 33) - 0.5);
        const edge = Math.min(y - (86 - reach), 13 + 3 * (c - 0.5) - Math.abs(mm - 2)); // mm inside the patch
        stain([158, 128, 104], 0.95 * smooth(-0.6, 1.2, edge)); stain([190, 162, 136], 0.8 * smooth(1.6, 0, Math.abs(edge - 0.8)));
      }
      // The foot: soaked and muddy, climbing at the right side, darkest at the ground, with a brown tide line.
      const climb = Math.max(0, Math.cos((a - 1.35) * 0.9)) ** 4, line = 5 + 5 * noise(u, 0.5, 7, 23) + 20 * climb + 5 * (c - 0.5), dy = y - line;
      stain([200, 176, 142], 0.85 * smooth(0.8, -1.5, dy)); stain([196, 164, 122], 0.75 * smooth(1.3, 0, Math.abs(dy)));
      lay(MUD, 0.95 * smooth(0.15, 0.6, 0.95 * (1 - y / (line * 0.85)) + 0.55 * (grit - 0.35)), 0.95);
    } else if (row < 344) {
      const s = LID_S.lip + (row - LID.row0) / LID.perMm, mm = (a - 0.42) * 43, slot = Math.abs(a * 40), c = cloud(u, row / 8, 40, 22);
      // Coffee dried round the slot, then over the edge and down.
      lay(CRUST, 0.85 * smooth(1.05, 0.7, Math.hypot(slot / 13, (s - LID_S.crest) / 6) + 0.5 * (c - 0.5)), 0.8);
      lay(CRUST, 0.9 * smooth(0.8, -0.4, Math.abs(mm + 0.8 * Math.sin(s * 0.33)) - 2.4 - 1.5 * (c - 0.5)) * smooth(LID_S.crest - 1, LID_S.crest + 1, s), 0.8);
      // The slot stays open and dark, with a worn pale lip: the stain must not hide it.
      const d = Math.hypot(Math.max(slot - 4.2, 0), s - (LID_S.crest - 0.5)) / 2.3;
      lay([150, 112, 78], 0.7 * bump(d, 1.25, 0.3)); lay([5, 4, 4], smooth(1.1, 0.95, d), 1);
      // Scuffs along the left of the rim, the shoulder and the bottom edge.
      const side = smooth(1.15, 0.6, Math.abs(a + 1.0)), edge = Math.max(bump(s, LID_S.crest, 1.6), bump(s, LID_S.skirtTop, 1.6), bump(s, LID_S.skirtFoot - 1, 1.8));
      lay(SCUFF, side * edge * smooth(0.4, 0.62, c), 0.8);
    } else if (x < 256) {
      const k = TOP.r / TOP.mm, dx = (x - TOP.cx) / k, dz = (row - TOP.cy) / k, r = Math.hypot(dx, dz), c = cloud(x / 256, row / 12, 20, 24);
      // Coffee pooled in the dip behind the slot, with a thin sharper rim.
      const pool = Math.hypot((dx - 4) / 17, (dz - 35) / 12) + 0.5 * (c - 0.5);
      lay(CRUST, 0.6 * smooth(1.04, 0.9, pool), 0.7); lay([86, 60, 40], 0.6 * smooth(0.08, 0, Math.abs(pool - 0.95)), 0.8);
      const d = Math.hypot(Math.max(Math.abs(dx) - 4.2, 0), dz - (P.crest[0] - 0.5)) / 2.3;
      lay([150, 112, 78], 0.7 * bump(d, 1.25, 0.3)); lay([5, 4, 4], smooth(1.1, 0.95, d), 1);
      lay(SCUFF, bump(r, 39.4, 1.8) * smooth(0.6, 0.2, Math.hypot(dx / r + 0.84, dz / r - 0.54)) * smooth(0.35, 0.6, c), 0.8);
    } else {
      const r = Math.hypot(x - BASE.cx, row - BASE.cy) / BASE.r;
      stain([200, 176, 142], 0.9); lay(MUD, smooth(0.4, 0.75, cloud(x / 256, row / 12, 20, 26) * 0.8 + r * 0.35), 0.95);
    }
    C[i] = col[0]; C[i + 1] = col[1]; C[i + 2] = col[2]; R[i] = R[i + 1] = R[i + 2] = Math.round(rough * 255);
  }
}

// An invented café mark printed on the front, in the white band above the sleeve: a ring and a bean.
function emblem(g) {
  const cx = T / 2, cy = stripRow(95.2), sx = 1.95, sy = STRIP.rows / STRIP.top; // pixels per mm, round and up
  g.save();
  g.translate(cx, cy); g.scale(sx, sy);
  g.strokeStyle = "#6b4528"; g.fillStyle = "#6b4528"; g.lineWidth = 0.7;
  g.beginPath(); g.arc(0, 0, 5.2, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.ellipse(0, 0, 2.2, 3.2, 0.5, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#ece8df"; g.lineWidth = 0.55;
  g.beginPath(); g.moveTo(-0.9, -2.6); g.bezierCurveTo(0.9, -1, -0.9, 1, 0.9, 2.6); g.stroke();
  g.restore();
}
