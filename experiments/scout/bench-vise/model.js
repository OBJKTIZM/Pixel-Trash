import * as THREE from "three";

// Bench vise, junk. Built in millimetres with the slide along X and the screw at +X,
// then scaled to metres and turned a little so the screw end comes towards the viewer.

const TURN = 15 * Math.PI / 180;
const TEX = 512;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- shapes
function part(name, mat, crease = 50) { return { name, mat, crease, tris: [] }; }
function tri(p, a, b, c, tag = "") { p.tris.push({ v: [a, b, c], tag }); }
function quad(p, a, b, c, d, tag = "") { tri(p, a, b, c, tag); tri(p, a, c, d, tag); }

// rings run counter-clockwise seen from the direction the loft travels in
function loft(p, rings, { start = false, end = false, tag = "" } = {}) {
  const n = rings[0].length;
  for (let i = 0; i < rings.length - 1; i++)
    for (let j = 0; j < n; j++) {
      const a = rings[i], b = rings[i + 1], k = (j + 1) % n;
      quad(p, a[j], a[k], b[k], b[j], tag);
    }
  if (start) for (let j = 1; j < n - 1; j++) tri(p, rings[0][0], rings[0][j + 1], rings[0][j], tag);
  const L = rings[rings.length - 1];
  if (end) for (let j = 1; j < n - 1; j++) tri(p, L[0], L[j], L[j + 1], tag);
}
// eight-cornered slice, level (loft goes up)
const slabY = (y, x0, x1, hz, c) => [
  V(x1, y, hz - c), V(x1, y, -hz + c), V(x1 - c, y, -hz), V(x0 + c, y, -hz),
  V(x0, y, -hz + c), V(x0, y, hz - c), V(x0 + c, y, hz), V(x1 - c, y, hz)];
// eight-cornered slice, upright across the length (loft goes to +X)
const slabX = (x, y0, y1, hz, c) => [
  V(x, y0 + c, -hz), V(x, y1 - c, -hz), V(x, y1, -hz + c), V(x, y1, hz - c),
  V(x, y1 - c, hz), V(x, y0 + c, hz), V(x, y0, hz - c), V(x, y0, -hz + c)];
const rect = (y, x0, x1, hz) => [V(x1, y, hz), V(x1, y, -hz), V(x0, y, -hz), V(x0, y, hz)];
function circle(c, axis, r, n, phase = 0) {
  const d = axis.clone().normalize();
  const u = Math.abs(d.z) < 0.9 ? V(0, 0, 1).cross(d).normalize() : V(1, 0, 0).cross(d).normalize();
  const v = d.clone().cross(u);
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2 + phase;
    return c.clone().addScaledVector(u, Math.cos(t) * r).addScaledVector(v, Math.sin(t) * r);
  });
}
// upright prism from a plan outline [x,z]; `skip` = edge indices that are buried
function prism(p, pts, y0, y1, skip = [], tags = {}) {
  let q = pts.slice();
  const area = q.reduce((s, a, i) => { const b = q[(i + 1) % q.length]; return s + a[0] * -b[1] - b[0] * -a[1]; }, 0);
  if (area < 0) q.reverse();
  const n = q.length;
  for (let j = 0; j < n; j++) {
    if (skip.includes(j)) continue;
    const a = q[j], b = q[(j + 1) % n];
    quad(p, V(a[0], y0, a[1]), V(b[0], y0, b[1]), V(b[0], y1, b[1]), V(a[0], y1, a[1]), tags[j] || "");
  }
  const faces = THREE.ShapeUtils.triangulateShape(q.map(a => new THREE.Vector2(a[0], -a[1])), []);
  for (const f of faces) {
    let [a, b, c] = f.map(i => q[i]);
    if ((b[0] - a[0]) * -(c[1] - a[1]) - (c[0] - a[0]) * -(b[1] - a[1]) < 0) [b, c] = [c, b];
    tri(p, V(a[0], y1, a[1]), V(b[0], y1, b[1]), V(c[0], y1, c[1]));
    tri(p, V(a[0], y0, a[1]), V(c[0], y0, c[1]), V(b[0], y0, b[1]), "under");
  }
}

// ---------------------------------------------------------------- the vise
const BASE_X = -62, AXIS_Y = 88;
const EAR_A = [-0.6, 0.8];     // broken, front left
const EAR_B = [0.6, -0.8];     // whole, back right
const earPt = (d, s, r) => [BASE_X + d[0] * r - d[1] * s, d[1] * r + d[0] * s];
const boltAt = earPt(EAR_B, 0, 84);
const HUB = V(155, AXIS_Y, 0);
const DOWN = V(0, -Math.cos(50 * Math.PI / 180), Math.sin(50 * Math.PI / 180));

function build() {
  const parts = [];
  const add = p => (parts.push(p), p);

  const base = add(part("swivel base", "paint", 40));
  const bc = y => V(BASE_X, y, 0);
  loft(base, [[78, 0], [78, 23], [58, 29], [55, 43]].map(([r, y]) => circle(bc(y), V(0, 1, 0), r, 16)), { end: true });
  { // underside
    const r = circle(bc(0), V(0, 1, 0), 78, 16);
    for (let j = 1; j < 15; j++) tri(base, r[0], r[j + 1], r[j], "under");
  }
  prism(base, [[-23, 66], [-20, 90], [-11, 101], [11, 101], [20, 90], [23, 66]].map(([s, r]) => earPt(EAR_B, s, r)), 0, 18, [5]);
  // the snapped ear: a ragged end that runs through the old bolt hole
  const broken = [[-23, 66], [-21, 87], [-12, 92], [-9, 84], [-4, 79], [4, 78], [9, 82], [11, 91], [21, 83], [23, 66]].map(([s, r]) => earPt(EAR_A, s, r));
  {
    const n = broken.length, tags = {};
    // prism() may reverse the outline, so tag every end edge both ways round
    for (let j = 0; j < n; j++) tags[j] = "fracture";
    tags[0] = tags[n - 2] = "";
    prism(base, broken, 0, 18, [n - 1], tags);
  }

  const bolt = add(part("bolt", "steel", 40));
  loft(bolt, [17, 28].map(y => circle(V(boltAt[0], y, boltAt[1]), V(0, 1, 0), 11, 6, 0.3)), { end: true, tag: "bolt" });

  const body = add(part("body", "paint", 50));
  loft(body, [slabY(42, -108, -20, 44, 14), slabY(62, -100, -28, 35, 10)]);
  loft(body, [slabX(-180, 66, 110, 27, 9), slabX(-168, 55, 120, 36, 10), slabX(-30, 52, 122, 40, 10)], { start: true, end: true });
  loft(body, [rect(112, -142, -68, 38), rect(132, -142, -68, 38), rect(137, -138, -72, 34)], { end: true, tag: "anvil" });
  loft(body, [
    slabY(112, -92, -34, 40, 12), slabY(148, -70, -34, 36, 11), slabY(166, -64, -28, 63, 3),
    slabY(195, -60, -28, 63, 3), slabY(200, -56, -31, 60.5, 3)], { end: true });

  const jaw = add(part("sliding jaw", "paint", 50));
  loft(jaw, [
    slabY(56, 39, 86, 36, 10), slabY(138, 39, 80, 33, 11), slabY(160, 40, 72, 55, 9),
    slabY(167, 37, 70, 63, 2), slabY(195, 37, 67, 63, 2), slabY(200, 38.5, 63.5, 61, 2)], { start: true, end: true });
  loft(jaw, [84, 108].map(x => circle(V(x, AXIS_Y, 0), V(1, 0, 0), 30, 10)), { end: true, tag: "collar" });

  const bar = add(part("slide bar", "steel", 30));
  { // square slide, ends buried
    const r = x => [V(x, 66, -25), V(x, 110, -25), V(x, 110, 25), V(x, 66, 25)];
    loft(bar, [r(-40), r(46)], { tag: "bar" });
  }

  const plate = add(part("jaw plate", "steel", 30));
  {
    const x0 = 28, x1 = 39.5, y0 = 166, y1 = 198.5, h = 61;
    quad(plate, V(x0, y0, -h), V(x0, y0, h), V(x0, y1, h), V(x0, y1, -h), "face");
    quad(plate, V(x0, y1, -h), V(x0, y1, h), V(x1, y1, h), V(x1, y1, -h), "plate");
    quad(plate, V(x0, y0, -h), V(x1, y0, -h), V(x1, y0, h), V(x0, y0, h), "plate");
    quad(plate, V(x0, y0, h), V(x1, y0, h), V(x1, y1, h), V(x0, y1, h), "plate");
    quad(plate, V(x0, y0, -h), V(x0, y1, -h), V(x1, y1, -h), V(x1, y0, -h), "plate");
  }

  const screw = add(part("screw", "steel", 48));
  loft(screw, [107, 136].map(x => circle(V(x, AXIS_Y, 0), V(1, 0, 0), 16, 10)), { tag: "neck" });
  loft(screw, [[27, 135], [27, 169], [20, 175]].map(([r, x]) => circle(V(x, AXIS_Y, 0), V(1, 0, 0), r, 16)),
    { start: true, end: true, tag: "hub" });

  const handle = add(part("handle", "steel", 75));
  const R = 7, BR = 14;
  const top = HUB.clone().addScaledVector(DOWN, -102);
  const bend = HUB.clone().addScaledVector(DOWN, 45);
  const k = 17 * Math.PI / 180;
  const d2 = DOWN.clone().multiplyScalar(Math.cos(k)).add(V(Math.sin(k), 0, 0));
  const ballAt = (c, axis) => {
    // the rod side opens at the rod's own width, so nothing is hidden inside
    const rings = [-59, -14, 36].map(a => circle(c.clone().addScaledVector(axis, BR * Math.sin(a * Math.PI / 180)),
      axis, BR * Math.cos(a * Math.PI / 180), 8));
    return { rings, n: c.clone().addScaledVector(axis, BR) };
  };
  // slide the lower end until its ball just touches the ground
  let L = (bend.y - BR) / -d2.y, end = bend.clone().addScaledVector(d2, L);
  for (let i = 0; i < 4; i++) {
    const b = ballAt(end, d2);
    const low = Math.min(b.n.y, ...b.rings.flat().map(p => p.y));
    L += low / -d2.y; end = bend.clone().addScaledVector(d2, L);
  }
  const mid = DOWN.clone().add(d2).normalize();
  loft(handle, [circle(top, DOWN, R, 6), circle(bend, mid, R, 6), circle(end, d2, R, 6)], { tag: "rod" });
  for (const [c, a] of [[top, DOWN.clone().negate()], [end, d2]]) {
    const b = ballAt(c, a);
    loft(handle, b.rings, { tag: "ball" });
    for (let j = 0; j < 8; j++) {
      const m = (j + 1) % 8;
      tri(handle, b.n, b.rings[2][j], b.rings[2][m], "ball");
    }
  }
  return { parts, ends: [top, end], bend };
}

// ---------------------------------------------------------------- paint
const hash = (x, y, z) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const fade = t => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const u = fade(x - i), v = fade(y - j), w = fade(z - k);
  const h = (a, b, c) => hash(i + a, j + b, k + c);
  return lerp(lerp(lerp(h(0, 0, 0), h(1, 0, 0), u), lerp(h(0, 1, 0), h(1, 1, 0), u), v),
    lerp(lerp(h(0, 0, 1), h(1, 0, 1), u), lerp(h(0, 1, 1), h(1, 1, 1), u), v), w);
}
const nz = (p, s, o = 0) => noise(p.x / s + o, p.y / s + o * 1.7, p.z / s - o);
const fbm = (p, s, o = 0) => nz(p, s, o) * 0.6 + nz(p, s / 2.3, o + 9) * 0.28 + nz(p, s / 5.5, o + 23) * 0.12;
const sat = t => Math.max(0, Math.min(1, t));
const smooth = (a, b, t) => fade(sat((t - a) / (b - a)));
const hex = h => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

const BLUE = hex(0x46515d), IRON = hex(0x524e48), STEEL = hex(0x696762), WORN = hex(0x7b7871);
const RUST_A = hex(0x4d392d), RUST_B = hex(0x594434), DIM = hex(0x2c2723), DUST = hex(0x8b887f), OIL = hex(0x302c27);

// cast-in size mark, sampled by position on the near side of the guide
let markData = null;
function mark(x, y) {
  const W = 160, H = 64;
  if (!markData) {
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const g = c.getContext("2d");
    g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "bold 58px Arial, Helvetica, sans-serif";
    g.fillText("125", W / 2, H / 2 + 3, W - 10);
    markData = g.getImageData(0, 0, W, H).data;
  }
  const px = Math.round((x + 122) / 70 * W + W / 2), py = Math.round((88 - y) / 28 * H + H / 2);
  if (px < 0 || py < 0 || px >= W || py >= H) return 0;
  return markData[(py * W + px) * 4 + 3] / 255;
}

// one soft brown film; `amount` is how far inside the band a point is.
// The paint thins to bare iron first, so the brown fades out over grey, not over blue.
function rust(col, p, amount, strength = 0.92, bare = true) {
  const a = smooth(-0.85, 0.75, amount + (fbm(p, 30, 3) - 0.5) * 0.9 + (nz(p, 7, 5) - 0.5) * 0.22);
  if (a <= 0) return col;
  const r = mul(mix(RUST_A, RUST_B, smooth(0.25, 0.75, fbm(p, 24, 31))), 1 + (nz(p, 1.9, 43) - 0.5) * 0.1);
  if (bare) col = mix(col, IRON, smooth(0, 0.45, a));
  return mix(col, r, smooth(0.15, 1, a) * strength);
}

function shade(partName, tag, p, n, info) {
  const grain = 1 + (nz(p, 1.9, 1) - 0.5) * 0.11;
  const slow = 1 + (fbm(p, 55, 2) - 0.5) * 0.16;
  const steelPart = partName === "handle" || partName === "screw" || partName === "bolt" || partName === "jaw plate" || partName === "slide bar";
  let c = mul(steelPart ? STEEL : BLUE, grain * slow);

  if (partName === "swivel base") {
    const bx = p.x - BASE_X, r = Math.hypot(bx, p.z);
    if (tag === "under") return rust(mul(IRON, grain * slow), p, 0.2 + (r - 55) / 40);
    if (tag === "fracture") {
      // dull broken iron, a little paler than the paint round it
      let f = mul(hex(0x625d55), 1 + (nz(p, 2.4, 6) - 0.5) * 0.24);
      const [hx, hz] = earPt(EAR_A, 0, 86);
      if (Math.hypot(p.x - hx, p.z - hz) < 11) f = mul(hex(0x3a332d), grain);
      return rust(f, p, (9 - p.y) / 9, 0.85);
    }
    // band rising from the floor
    c = rust(c, p, (11 - p.y) / 8 + (nz(p, 34, 61) - 0.5) * 1.7);
    // film that gathers in the joint under the turntable and creeps out over the ledge
    if (p.y > 22 && r < 80) c = rust(c, p, (62 - r) / 8 - Math.max(0, p.y - 31) / 5 + (nz(p, 24, 67) - 0.5) * 0.9);
    // old hole under the bolt
    const d = Math.hypot(p.x - boltAt[0], p.z - boltAt[1]);
    if (p.y > 17 && d < 17) c = mix(c, DIM, 0.75 * smooth(17, 12.5, d));
  }

  if (partName === "body" || partName === "sliding jaw") {
    // the jaw gap
    if (partName === "body" && n.x > 0.6 && p.x > -36 && p.x < -27 && p.y > 122) {
      if (p.y > 165.5) {
        // seat of the lost plate: bare machined iron, two screw holes
        c = mul(hex(0x5d5952), grain * (1 + (nz(p, 9, 8) - 0.5) * 0.1));
        c = rust(c, p, Math.max((175 - p.y) / 9, (Math.abs(p.z) - 50) / 12, -0.12));
        for (const hz of [-33, 33]) {
          const dy = p.y - 183, dz = p.z - hz, d = Math.hypot(dy, dz);
          if (d < 11.5) {
            c = mix(c, dy < 0 ? hex(0x8a857b) : hex(0x39322c), smooth(11.5, 9.5, d) * 0.85);
            if (d < 7.6) c = mix(hex(0x1f1b18), hex(0x3b342d), sat(0.5 - dy / 11));
          }
        }
        return c;
      }
      c = rust(c, p, Math.max((137 - p.y) / 13, (p.y - 160) / 5));
    }
    if (partName === "sliding jaw" && n.x < -0.6 && p.x < 42 && p.y > 108)
      c = rust(c, p, Math.max((137 - p.y) / 13, (p.y - 162) / 6));
    // rust creeping round the edges of the gap onto the sides of both jaws
    if (Math.abs(n.x) < 0.6 && p.y > 108) {
      const edge = partName === "body" ? p.x + 35 : 44 - p.x;
      if (edge > -9) c = rust(c, p, (edge + 1) / 7 - (p.y > 164 ? 0.55 : 0.1), 0.85);
    }
  }

  if (partName === "body") {
    // joint between turntable and the body's foot
    if (p.y < 62 && p.y > 40) c = rust(c, p, (48 - p.y) / 6);
    // bore the slide runs in
    if (n.x > 0.9 && p.x > -31) {
      const q = Math.max(Math.abs(p.y - AXIS_Y) - 22, Math.abs(p.z) - 25);
      if (q < 9) c = mix(c, OIL, smooth(9, 2, q));
      c = rust(c, p, (68 - p.y) / 14 - 0.25, 0.8);
    }
    if (tag === "anvil" && n.y > 0.5) {
      // rubbed smooth and paler, grain worn away
      const e = Math.min(p.x + 138, -72 - p.x, 34 - Math.abs(p.z));
      const w = smooth(-0.1, 0.55, e / 14 + (fbm(p, 24, 12) - 0.42) * 1.1);
      const rubbed = mul(hex(0x626c76), 1 + (fbm(p, 30, 14) - 0.5) * 0.1 + (nz(p, 1.9, 1) - 0.5) * 0.04);
      c = mix(mul(BLUE, 1.05 * slow), rubbed, w);
      c = mix(c, STEEL, smooth(4, 0, e + (fbm(p, 14, 15) - 0.5) * 9) * 0.45);
      return c;
    }
    if (tag === "anvil" && p.y > 129.5) c = mix(c, STEEL, smooth(130, 134, p.y + (nz(p, 6, 16) - 0.5) * 3) * 0.3);
    // raised size mark
    if (n.z > 0.85 && p.z > 30 && p.y < 110) {
      const m = mark(p.x, p.y), above = mark(p.x, p.y + 2.2), below = mark(p.x, p.y - 2.2);
      c = mix(c, mul(c, 1.13), m);
      c = mix(c, hex(0x798490), sat(m - above) * 0.8);
      c = mix(c, hex(0x222a32), sat(above - m) * 0.85 + sat(m - below) * 0.25);
    }
  }

  if (partName === "sliding jaw" && tag === "collar") {
    const rr = Math.hypot(p.y - AXIS_Y, p.z);
    if (n.x > 0.8) c = mix(c, OIL, smooth(26, 17, rr) * 0.85);
  }

  if (partName === "slide bar") {
    c = mul(STEEL, 0.95 * grain * slow);
    c = rust(c, p, Math.max((p.x + 8) / -20, (p.x - 14) / 20) + (88 - p.y) / 90 + 0.2, 0.85, false);
    const d = Math.min(p.x + 30, 39 - p.x);
    c = mix(c, OIL, smooth(9, 0, d) * 0.6);
  }

  if (partName === "jaw plate") {
    c = mul(STEEL, grain * slow * (tag === "face" ? 1 : 0.95));
    if (tag === "face") {
      for (const s of [p.y + p.z, p.y - p.z]) {
        const t = ((s / 7.5) % 1 + 1) % 1;
        if (t < 0.22) c = mul(c, 0.72); else if (t < 0.4) c = mul(c, 1.13);
      }
      for (const hz of [-33, 33]) {
        const d = Math.hypot(p.y - 183, p.z - hz);
        if (d < 9.5) c = mul(STEEL, grain * (d > 7.2 ? (p.y > 183 ? 0.62 : 1.14) : 0.92));
        if (d < 6 && Math.abs(p.y - 183 - (p.z - hz) * 0.4) < 1.4) c = DIM;
      }
    }
    // the teeth show as fine nicks along the top edge
    if (tag === "plate" && n.y > 0.5 && p.x < 33) {
      const t = ((p.z / 5.3) % 1 + 1) % 1;
      c = mul(c, t < 0.35 ? 0.82 : 1.02);
    }
    c = rust(c, p, Math.max((176 - p.y) / 10, (Math.abs(p.z) - 52) / 12 - 0.2), 0.8, false);
  }

  if (partName === "screw") {
    c = mul(hex(0x615f5a), grain * slow);
    if (tag === "neck") {
      c = rust(c, p, 0.05 - (p.x - 108) / 30, 0.7, false);
      c = mix(c, OIL, smooth(122, 108, p.x) * 0.75);
    } else {
      c = rust(c, p, (143 - p.x) / 12, 0.75, false);
      // turned groove near the nose
      if (Math.abs(p.x - 166) < 1.4 && Math.abs(n.x) < 0.5) c = mul(c, 0.7);
      else if (Math.abs(p.x - 163.6) < 1.1 && Math.abs(n.x) < 0.5) c = mul(c, 1.14);
      // hole the handle slides through
      const q = p.clone().sub(HUB);
      const d = q.addScaledVector(DOWN, -q.dot(DOWN)).length();
      if (d < 13) c = mix(c, d < 10 ? DIM : WORN, smooth(13, 11.5, d) * 0.9);
    }
  }

  if (partName === "handle") {
    c = mul(STEEL, 1.06 * grain * slow);
    const q = p.clone().sub(HUB);
    const atHub = smooth(62, 24, Math.abs(q.dot(DOWN)));
    const atEnd = Math.min(p.distanceTo(info.ends[0]), p.distanceTo(info.ends[1]));
    if (tag === "rod") c = rust(c, p, Math.max(atHub * 1.1 - 0.6, (27 - atEnd) / 16, -0.7), 0.7, false);
    else c = rust(c, p, -0.15 - n.y * 0.25 - (atEnd - 12) / 12, 0.6, false);
  }

  if (partName === "bolt") {
    c = mul(hex(0x66635d), grain);
    c = rust(c, p, (23 - p.y) / 6, 0.8, false);
    if (n.y > 0.8 && Math.hypot(p.x - boltAt[0], p.z - boltAt[1]) > 7.5) c = mul(c, 0.86);
  }

  // one thin pale haze of dust on whatever faces up
  if (n.y > 0.6) c = mix(c, DUST, (n.y - 0.6) * 0.17 * (0.6 + 0.8 * fbm(p, 40, 50)));
  return c;
}

// ---------------------------------------------------------------- normals, unwrap, bake
const key = v => `${Math.round(v.x * 20)},${Math.round(v.y * 20)},${Math.round(v.z * 20)}`;

function normals(p) {
  const at = new Map();
  for (const t of p.tris) {
    const [a, b, c] = t.v;
    const cr = b.clone().sub(a).cross(c.clone().sub(a));
    t.area = cr.length() / 2;
    t.n = cr.normalize();
    for (const v of t.v) { const k = key(v); (at.get(k) || at.set(k, []).get(k)).push(t); }
  }
  const cos = Math.cos(p.crease * Math.PI / 180);
  for (const t of p.tris) t.vn = t.v.map(v => {
    const s = V(0, 0, 0);
    for (const o of at.get(key(v))) if (o.n.dot(t.n) > cos) s.addScaledVector(o.n, o.area * o.area);
    return s.normalize();
  });
}

function charts(parts) {
  const out = [];
  for (const p of parts) {
    const edges = new Map(), par = p.tris.map((_, i) => i);
    const find = i => par[i] === i ? i : (par[i] = find(par[i]));
    p.tris.forEach((t, i) => {
      const n = t.n, a = [Math.abs(n.x), Math.abs(n.y) * 1.02, Math.abs(n.z) * 1.01];
      const ax = a.indexOf(Math.max(...a));
      t.dir = ax * 2 + (n.getComponent(ax) < 0 ? 1 : 0);
      for (let e = 0; e < 3; e++) {
        const k = [key(t.v[e]), key(t.v[(e + 1) % 3])].sort().join("|") + "/" + t.dir + "/" + t.tag;
        if (edges.has(k)) par[find(i)] = find(edges.get(k)); else edges.set(k, i);
      }
    });
    const groups = new Map();
    p.tris.forEach((t, i) => { const r = find(i); (groups.get(r) || groups.set(r, []).get(r)).push(t); });
    for (const tris of groups.values()) {
      const d = tris[0].dir, tag = tris[0].tag;
      const proj = v => [[-v.z, v.y], [v.z, v.y], [v.x, -v.z], [v.x, v.z], [v.x, v.y], [-v.x, v.y]][d];
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const t of tris) {
        t.q = t.v.map(proj);
        for (const [x, y] of t.q) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      }
      // more texels where there is something to read, fewer underneath
      let dens = 1;
      if (tag === "under" || d === 3) dens = 0.45;
      if (p.name === "jaw plate") dens = tag === "face" ? 1.5 : 1.25;
      if (p.name === "body" && d === 0) dens = 1.45;
      if (p.name === "body" && d === 4) dens = 1.2;
      out.push({ part: p, tris, x0, y0, w: x1 - x0, h: y1 - y0, dens });
    }
  }
  return out;
}

const PAD = 3;
function pack(list, s) {
  const order = list.slice().sort((a, b) => b.h * b.dens - a.h * a.dens);
  const shelves = [];
  let used = 0;
  for (const c of order) {
    const w = Math.ceil(c.w * c.dens * s) + PAD * 2, h = Math.ceil(c.h * c.dens * s) + PAD * 2;
    let sh = shelves.find(q => q.h >= h && q.x + w <= TEX);
    if (!sh) {
      if (used + h > TEX || w > TEX) return false;
      sh = { y: used, h, x: 0 }; shelves.push(sh); used += h;
    }
    c.px = sh.x + PAD; c.py = sh.y + PAD; sh.x += w;
  }
  return true;
}

function bake(parts, info) {
  const list = charts(parts);
  let lo = 0.1, hi = 4;
  for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (pack(list, m)) lo = m; else hi = m; }
  pack(list, lo);

  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const g = canvas.getContext("2d");
  const img = g.createImageData(TEX, TEX), data = img.data;
  const done = new Uint8Array(TEX * TEX);

  for (const ch of list) {
    const s = lo * ch.dens;
    for (const t of ch.tris) {
      const q = t.q.map(([x, y]) => [ch.px + (x - ch.x0) * s, ch.py + (y - ch.y0) * s]);
      t.uv = q.map(([x, y]) => [x / TEX, 1 - y / TEX]);
      const [A, B, C] = q;
      const det = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
      if (Math.abs(det) < 1e-6) continue;
      const bary = (x, y) => {
        const u = ((x - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (y - A[1])) / det;
        const v = ((B[0] - A[0]) * (y - A[1]) - (x - A[0]) * (B[1] - A[1])) / det;
        return [1 - u - v, u, v];
      };
      const hs = [[B, C], [C, A], [A, B]].map(([a, b]) => Math.abs(det) / Math.hypot(b[0] - a[0], b[1] - a[1]));
      const xs = q.map(v => v[0]), ys = q.map(v => v[1]);
      for (let y = Math.floor(Math.min(...ys)) - 1; y <= Math.ceil(Math.max(...ys)); y++)
        for (let x = Math.floor(Math.min(...xs)) - 1; x <= Math.ceil(Math.max(...xs)); x++) {
          if (x < 0 || y < 0 || x >= TEX || y >= TEX) continue;
          const w = bary(x + 0.5, y + 0.5);
          const out = Math.min(w[0] * hs[0], w[1] * hs[1], w[2] * hs[2]);
          if (out < -0.75) continue;
          const i = y * TEX + x, rank = out >= 0 ? 2 : 1;
          if (done[i] >= rank) continue;
          let sum = [0, 0, 0];
          for (const [ox, oy] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) {
            let [a, b, c] = bary(x + ox, y + oy);
            a = Math.max(0, a); b = Math.max(0, b); c = Math.max(0, c);
            const k = a + b + c;
            const P = V(0, 0, 0).addScaledVector(t.v[0], a / k).addScaledVector(t.v[1], b / k).addScaledVector(t.v[2], c / k);
            const col = shade(ch.part.name, t.tag, P, t.n, info);
            sum[0] += col[0]; sum[1] += col[1]; sum[2] += col[2];
          }
          data[i * 4] = sum[0] / 4; data[i * 4 + 1] = sum[1] / 4; data[i * 4 + 2] = sum[2] / 4; data[i * 4 + 3] = 255;
          done[i] = rank;
        }
    }
  }
  // bleed outwards so no seam shows the empty sheet
  for (let pass = 0; pass < 4; pass++) {
    const add = [];
    for (let y = 0; y < TEX; y++) for (let x = 0; x < TEX; x++) {
      const i = y * TEX + x;
      if (done[i]) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = x + dx, Y = y + dy, j = Y * TEX + X;
        if (X >= 0 && Y >= 0 && X < TEX && Y < TEX && done[j]) { add.push([i, j]); break; }
      }
    }
    for (const [i, j] of add) { for (let k = 0; k < 4; k++) data[i * 4 + k] = data[j * 4 + k]; done[i] = 1; }
  }
  for (let i = 0; i < TEX * TEX; i++) if (!done[i]) { data[i * 4] = BLUE[0]; data[i * 4 + 1] = BLUE[1]; data[i * 4 + 2] = BLUE[2]; data[i * 4 + 3] = 255; }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  const { parts, ends } = build();
  parts.forEach(normals);
  const map = bake(parts, { ends });
  const mats = {
    paint: new THREE.MeshStandardMaterial({ name: "paint", map, roughness: 0.66, metalness: 0.12 }),
    steel: new THREE.MeshStandardMaterial({ name: "steel", map, roughness: 0.6, metalness: 0.38 }),
  };

  const inner = new THREE.Group();
  for (const p of parts) {
    const pos = [], nor = [], uv = [];
    for (const t of p.tris) for (let i = 0; i < 3; i++) {
      pos.push(t.v[i].x / 1000, t.v[i].y / 1000, t.v[i].z / 1000);
      nor.push(t.vn[i].x, t.vn[i].y, t.vn[i].z);
      uv.push(...(t.uv ? t.uv[i] : [0, 0]));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const mesh = new THREE.Mesh(geo, mats[p.mat]);
    mesh.name = p.name;
    mesh.castShadow = mesh.receiveShadow = true;
    inner.add(mesh);
  }
  inner.rotation.y = -TURN;
  inner.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(inner, true);
  inner.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);

  const group = new THREE.Group();
  group.name = "bench vise";
  group.add(inner);
  return group;
}
