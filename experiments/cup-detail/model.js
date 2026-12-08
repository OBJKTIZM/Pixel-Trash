import * as THREE from "three";

// A to-go coffee cup, 12 oz, with a black sip lid and a corrugated kraft sleeve, built at four rungs.
// Every rung shares one texture and one layout. A rung only picks which rings of the full profile it builds,
// and how many sides it turns them with, so a step never changes the texture (the library's triangle steps).
// Real size in millimetres here, built in metres. Y up, front faces +Z, pivot at the bottom centre.
// Two meshes, "cup" and "lid", share one material: the lid can come off later, and its triangles count apart.

const MM = 0.001;

// The full profile, from the cup's foot up to the middle of the lid: [radius, height] in mm.
// Real cup (retail listings, 2026-12-08): rim 89 mm across, base 58, 110 tall; sleeve 60 to 70 tall, about halfway.
const P = {
  foot:      [29.0, 0],     // the base edge
  sleeveOut: [42.6, 86],    // the sleeve's top edge, outside. The lower wall runs straight up to it; the sleeve's
                            // bottom edge, mostly in shadow, is only in the texture
  sleeveIn:  [41.1, 86],    // the sleeve's top edge, on the cup wall (the sleeve is 1.5 mm thick)
  underLid:  [43.5, 103],   // where the lid's skirt meets the cup wall
  // The lid, after the owner's references and notes (2026-12-08): a stepped skirt, a narrow ledge, and a raised
  // middle nearly as wide as the skirt, its sides leaning out a little, with a rim round its top and a shallow dip
  // inside. The rim's front curves up into a spout, with the sip hole on top of it. (A narrower middle over a wide
  // ledge read as a top hat.)
  skirtFoot: [46.0, 103],   // the skirt's bottom edge, 2.5 mm out from the wall
  skirtTop:  [45.4, 111],
  ledge:     [41.8, 112.4], // the inner edge of the ledge, at the foot of the raised middle's wall
  crest:     [39.8, 121.6], // the top of the rim
  lip:       [35.0, 119.4], // the rim's inner edge, where the dip's flat floor starts
};
// How far the front of a ring rises (and moves out) into the spout, in mm. The spout costs no triangles.
const SPOUT = { crest: [4.5, 0.6], lip: [3.2, 0] };

// Each rung: sides, the cup's rings, the lid's rings. Its last ring is closed with a flat disc.
const FULL = { cup: ["foot", "sleeveOut", "sleeveIn", "underLid"], lid: ["underLid", "skirtFoot", "skirtTop", "ledge", "crest", "lip"] };
export const RUNGS = {
  1: { name: "Fewest", sides: 10, cup: ["foot", "underLid"], lid: ["underLid", "skirtFoot", "crest"] },
  // Rung 2 keeps the plateau's steep wall, where the sip slot is, and lets the skirt and ledge run together.
  2: { name: "Today's cup, done well", sides: 12, cup: ["foot", "underLid"], lid: ["underLid", "skirtFoot", "ledge", "crest"] },
  3: { name: "Sweet spot", sides: 12, ...FULL },
  4: { name: "Rich", sides: 16, ...FULL },
};

// ---- Texture layout (512 x 512, canvas pixels; v = 1 - y / 512) ----
// Top half: the cup wall as a strip, front at the middle, the side seam at the back (both edges).
// Below it: the lid's rings as a second strip, its rows going along the lid's profile, so every ring of the
// texture stays straight at any number of sides. Bottom left: the lid's middle, seen from above, which closes
// the lid on the lip's ring (rungs 3 and 4) or on the crest's (rungs 1 and 2). Bottom right: the base, from below.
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

function point(name, k, n) {
  const a = Math.PI + (2 * Math.PI * k) / n; // k = 0 at the back, k = n/2 at the front (+Z)
  let [r, y] = P[name];
  if (SPOUT[name]) {
    const w = Math.max(0, Math.cos(a)) ** 4; // 1 at the front, nothing past a quarter turn
    y += SPOUT[name][0] * w; r += SPOUT[name][1] * w;
  }
  return { pos: [r * Math.sin(a) * MM, y * MM, r * Math.cos(a) * MM], a };
}

function uvOf(part, name, k, n, a) {
  if (part === "cup") return [k / n, 1 - stripRow(stripY[name]) / T];
  return [k / n, 1 - lidRow(LID_S[name]) / T];
}

class Builder {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.idx = []; }
  get count() { return this.pos.length / 3; }
  vert(p, nrm, uv) { this.pos.push(...p); this.nor.push(...nrm); this.uv.push(...uv); return this.count - 1; }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    return g;
  }
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// One band between two rings: its own vertices, so every ring of the profile is a hard edge,
// smooth round the axis. Normals from the band's own faces.
function band(b, part, lo, hi, n) {
  const A = [], B = [];
  for (let k = 0; k <= n; k++) { A.push(point(lo, k, n)); B.push(point(hi, k, n)); }
  const face = [];
  for (let k = 0; k < n; k++) face.push(cross(sub(B[k + 1].pos, A[k].pos), sub(B[k].pos, A[k + 1].pos)));
  const first = b.count;
  for (let k = 0; k <= n; k++) {
    const nrm = unit(add(face[(k - 1 + n) % n], face[k % n]));
    b.vert(A[k].pos, nrm, uvOf(part, lo, k, n, A[k].a));
    b.vert(B[k].pos, nrm, uvOf(part, hi, k, n, B[k].a));
  }
  for (let k = 0; k < n; k++) {
    const a0 = first + 2 * k, b0 = a0 + 1, a1 = a0 + 2, b1 = a0 + 3;
    b.idx.push(a0, a1, b1, a0, b1, b0);
  }
}

// A flat cap on one ring: n - 2 triangles, fanned from the back point so the spout's lift only tilts it.
function disc(b, part, name, n, up, uvFn) {
  const pts = [];
  for (let k = 0; k < n; k++) pts.push(point(name, k, n));
  const tris = [];
  for (let k = 1; k < n - 1; k++) tris.push(up ? [0, k + 1, k] : [0, k, k + 1]);
  // Check the winding against the way the cap should face, and turn it round if needed.
  const t0 = tris[0], f0 = cross(sub(pts[t0[1]].pos, pts[t0[0]].pos), sub(pts[t0[2]].pos, pts[t0[0]].pos));
  if ((f0[1] > 0) !== up) for (const t of tris) [t[1], t[2]] = [t[2], t[1]];
  const acc = pts.map(() => [0, 0, 0]);
  for (const t of tris) {
    const f = cross(sub(pts[t[1]].pos, pts[t[0]].pos), sub(pts[t[2]].pos, pts[t[0]].pos));
    for (const i of t) acc[i] = add(acc[i], f);
  }
  const first = b.count;
  pts.forEach((p, k) => b.vert(p.pos, unit(acc[k]), uvFn(p, k)));
  for (const t of tris) b.idx.push(first + t[0], first + t[1], first + t[2]);
}

export function build(rung = 3) {
  const R = RUNGS[rung];
  if (!R) throw new Error(`no rung ${rung}`);
  const n = R.sides, mat = material();

  const cup = new Builder();
  disc(cup, "cup", R.cup[0], n, false, (p) => {
    const r = P.foot[0];
    return [(BASE.cx + (p.pos[0] / MM / r) * BASE.r) / T, 1 - (BASE.cy + (p.pos[2] / MM / r) * BASE.r) / T];
  });
  for (let i = 1; i < R.cup.length; i++) band(cup, "cup", R.cup[i - 1], R.cup[i], n);

  const lid = new Builder();
  for (let i = 1; i < R.lid.length; i++) band(lid, "lid", R.lid[i - 1], R.lid[i], n);
  const last = R.lid[R.lid.length - 1];
  disc(lid, "lid", last, n, true, (p) =>
    [(TOP.cx + (p.pos[0] / MM / TOP.mm) * TOP.r) / T, 1 - (TOP.cy + (p.pos[2] / MM / TOP.mm) * TOP.r) / T]);

  const group = new THREE.Group();
  group.name = "paper cup";
  for (const [name, b] of [["cup", cup], ["lid", lid]]) {
    const m = new THREE.Mesh(b.geometry(), mat);
    m.name = name;
    group.add(m);
  }
  group.userData = { rung, sides: n, rings: R.cup.length + R.lid.length - 1, name: R.name };
  return group;
}

export default function make(opts = {}) { return build(opts.rung ?? 3); }

// ---- The texture set: colour, normal and roughness, drawn once and shared by every rung ----

let shared = null;
export function material() {
  if (shared) return shared;
  const { color, normal, rough } = paint();
  const tex = (c, srgb) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = 4;
    return t;
  };
  shared = new THREE.MeshStandardMaterial({
    name: "paper cup", map: tex(color, true), normalMap: tex(normal, false), roughnessMap: tex(rough, false),
    roughness: 1, metalness: 0,
  });
  return shared;
}

function canvas() {
  if (typeof document !== "undefined") { const c = document.createElement("canvas"); c.width = c.height = T; return c; }
  return new OffscreenCanvas(T, T);
}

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
  // Shading every rung shares: dark at the wall's foot, light on the plateau's edge and the skirt's shoulder.
  col = col.map((v) => v * (1 - 0.3 * bump(s, LID_S.ledge, 1.0) + 0.3 * bump(s, LID_S.crest, 0.9)
    - 0.2 * bump(s, LID_S.lip, 0.8) + 0.2 * bump(s, LID_S.skirtTop, 0.8)));
  if (s > LID_S.skirtFoot) col = col.map((v) => v * 0.7); // the underside
  // Sip hole: a rounded slot, about 13 by 4.6 mm, on top of the spout at its front edge, astride the rim's crest,
  // so it shows from the front and from above. Its inner half is also in the top view, for rungs 1 and 2.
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
  // The rim in light and the dip's edge in shadow, painted for rungs 1 and 2, which close the lid on the rim.
  col = col.map((v) => v * (1 + 0.3 * bump(r, P.crest[0], 0.9) - 0.2 * bump(r, P.lip[0], 1.0)));
  h += 0.006 * (hash(x >> 1, row >> 1, 9) - 0.5) + 0.45 * bump(r, P.crest[0], 1.1); // grain, and the rim rounded
  // A pressed circle just inside the dip's edge, round the flat top.
  h -= 0.25 * bump(r, P.lip[0] - 1.0, 0.4);
  // The sip hole on the spout, where rungs 1 and 2 show it (rungs 3 and 4 show it in the strip).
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

function paint() {
  const color = canvas(), normal = canvas(), rough = canvas();
  TEXT = lettering();
  const H = new Float32Array(T * T), C = new Uint8ClampedArray(T * T * 4), Rg = new Uint8ClampedArray(T * T * 4);
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const t = texel(x, y), i = y * T + x;
    H[i] = t.h;
    C.set([...t.col, 255], i * 4);
    const g = Math.round(t.rough * 255);
    Rg.set([g, g, g, 255], i * 4);
  }
  // Normal map from the relief: about 0.45 mm per texel, the strip wrapping round its seam.
  const N = new Uint8ClampedArray(T * T * 4), mmPerTexel = 0.45, k = 1 / (2 * mmPerTexel);
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const wrap = y < 344; // the two strips wrap round their seams
    const xl = wrap ? (x + T - 1) % T : Math.max(x - 1, 0), xr = wrap ? (x + 1) % T : Math.min(x + 1, T - 1);
    const yu = Math.max(y - 1, 0), yd = Math.min(y + 1, T - 1);
    const sx = (H[y * T + xr] - H[y * T + xl]) * k, sy = (H[yd * T + x] - H[yu * T + x]) * k;
    const nrm = unit([-sx, sy, 1]); // canvas rows run down, v runs up
    N.set([...nrm.map((v) => Math.round((v * 0.5 + 0.5) * 255)), 255], (y * T + x) * 4);
  }
  color.getContext("2d").putImageData(new ImageData(C, T, T), 0, 0);
  normal.getContext("2d").putImageData(new ImageData(N, T, T), 0, 0);
  rough.getContext("2d").putImageData(new ImageData(Rg, T, T), 0, 0);
  emblem(color.getContext("2d"));
  return { color, normal, rough };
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
