// Aluminium ingot: a home-cast loaf bar, 330 x 95 x 60 mm.
// Built in millimetres, scaled to metres at the end.
import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, t) => a + (b - a) * t;
const clamp01 = (t) => Math.min(1, Math.max(0, t));
const smooth = (a, b, t) => { t = clamp01((t - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------- noise ----------
function hash(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const s = (t) => t * t * (3 - 2 * t);
  const u = s(x - i), v = s(y - j), w = s(z - k);
  const l = (dy, dz) => mix(hash(i, j + dy, k + dz), hash(i + 1, j + dy, k + dz), u);
  return mix(mix(l(0, 0), l(1, 0), v), mix(l(0, 1), l(1, 1), v), w);
}
const at = (p, s, o = 0) => noise(p.x / s + o, p.y / s + o * 1.7, p.z / s + o * 2.3);
const fbm = (p, s, o = 0) => at(p, s, o) * 0.57 + at(p, s / 2.3, o + 11) * 0.29 + at(p, s / 5.1, o + 29) * 0.14;

// ---------- shape ----------
// rings: half length, half width, corner radius, height
const FOOT = [150, 35, 15, 0];
const SHOULDER = [165, 47.5, 22, 53];
const CREST = [159, 42, 18, 60];
const FLOOR = { hl: 147, hw: 30, c: 13, y: 51.5 };

const SIGNS = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
// 12 points: four corners of three, going from +x round towards +z
function ring([hl, hw, r, y]) {
  const out = [];
  SIGNS.forEach(([sx, sz], k) => {
    for (let i = 0; i < 3; i++) {
      const a = (k * 90 + i * 45) * Math.PI / 180;
      out.push(V(sx * (hl - r) + r * Math.cos(a), y, sz * (hw - r) + r * Math.sin(a)));
    }
  });
  return out;
}

function build() {
  const tris = []; // {p:[3], part}
  const tri = (a, b, c, part = "body") => tris.push({ p: [a, b, c], part });
  const facing = (a, b, c, dir, part) => {
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    n.dot(dir) >= 0 ? tri(a, b, c, part) : tri(a, c, b, part);
  };

  const R0 = ring(FOOT), R1 = ring(SHOULDER), R2 = ring(CREST);

  // hacksaw kerf in the front right corner (corner 0, point 1)
  const KERF = 3;
  const lips = (R) => {
    const m = R[1];
    return [0, 2].map((i) => m.clone().lerp(R[i], KERF / m.distanceTo(R[i])));
  };
  const [A1, B1] = lips(R1), [A2, B2] = lips(R2);
  const E = R0[1].clone().lerp(R1[1], 0.24);
  const T = V(131, FLOOR.y, 18);

  // foot face
  for (let i = 1; i < 11; i++) tri(R0[0], R0[i], R0[i + 1]);

  // sides and rounded lip
  for (let i = 0; i < 12; i++) {
    const j = (i + 1) % 12;
    if (i === 0) {
      tri(R0[0], E, R0[1]); tri(R0[0], A1, E); tri(R0[0], R1[0], A1);
      tri(R1[0], A2, A1); tri(R1[0], R2[0], A2);
    } else if (i === 1) {
      tri(R0[1], B1, R0[2]); tri(R0[1], E, B1); tri(R0[2], B1, R1[2]);
      tri(B1, R2[2], R1[2]); tri(B1, B2, R2[2]);
    } else {
      tri(R0[i], R1[i], R1[j]); tri(R0[i], R1[j], R0[j]);
      tri(R1[i], R2[i], R2[j]); tri(R1[i], R2[j], R1[j]);
    }
  }

  // sunken top: floor outline has two points per corner; at the cut corner one is the kerf's end
  const { hl, hw, c, y } = FLOOR;
  const F = [
    [T, V(hl - c, y, hw)],
    [V(-(hl - c), y, hw), V(-hl, y, hw - c)],
    [V(-hl, y, -(hw - c)), V(-(hl - c), y, -hw)],
    [V(hl - c, y, -hw), V(hl, y, -(hw - c))],
  ];
  for (let k = 0; k < 4; k++) {
    const s = R2[k * 3], m = R2[k * 3 + 1], e = R2[k * 3 + 2];
    const f = F[k];
    if (k === 0) { tri(s, T, A2); tri(B2, T, f[1]); tri(B2, f[1], e); }
    else { tri(s, f[0], m); tri(m, f[1], e); tri(m, f[0], f[1]); }
    const next = (k + 1) % 4;
    const ns = R2[next * 3], a = f[f.length - 1], b = F[next][0];
    tri(e, a, b); tri(e, b, ns);
  }
  const poly = F.flat();
  for (let i = 1; i < poly.length - 1; i++) tri(poly[0], poly[i + 1], poly[i], "floor");

  // kerf walls, a narrow V closing on the line E to T
  const across = V(-1, 0, 1).normalize();
  facing(E, A1, T, across, "sawA"); facing(A1, A2, T, across, "sawA");
  const back = across.clone().negate();
  facing(E, B1, T, back, "sawB"); facing(B1, B2, T, back, "sawB");

  // overflow dribble over the front side; its rim lies on the body
  const side = (x, t) => V(x, 53 * t, 35 + 12.5 * t);
  const lip = (x, t) => V(x, mix(53, 60, t), mix(47.5, 42, t));
  const inner = (x, t) => V(x, mix(60, FLOOR.y, t), mix(42, 30, t));
  const P = inner(50, 0.5);
  // rim of the spill: wide over the edge, a neck, then a round bead
  const L = [lip(31, 1), lip(36, 0), side(45, 0.66), side(40, 0.38)];
  const Rr = [lip(73, 1), lip(67, 0), side(58, 0.68), side(64, 0.4)];
  const Q1 = side(45, 0.19), Q2 = side(57, 0.17);
  const S = [
    lip(51, 1).add(V(0, 3, 0.2)),
    lip(52, 0).add(V(0, 2.2, 4)),
    side(51.5, 0.67).add(V(0, -0.9, 3.8)),
    side(52, 0.37).add(V(0, -1.8, 7.5)),
  ];
  const up = V(0, 0.8, 0.6);
  const d = (a, b, cc) => facing(a, b, cc, up, "drip");
  d(P, L[0], S[0]); d(P, S[0], Rr[0]);
  for (let i = 0; i < 3; i++) {
    d(L[i], L[i + 1], S[i + 1]); d(L[i], S[i + 1], S[i]);
    d(S[i], S[i + 1], Rr[i + 1]); d(S[i], Rr[i + 1], Rr[i]);
  }
  d(L[3], Q1, S[3]); facing(S[3], Q1, Q2, V(0, -0.6, 1), "drip"); d(S[3], Q2, Rr[3]);

  const outline = [P, ...L, Q1, Q2, ...[...Rr].reverse(), P];
  return { tris, outline, E, T, A1, A2, B1, B2 };
}

// angle-weighted normals, split where faces meet at more than the crease angle
function normals(tris) {
  const key = (t, v) => `${t.part === "drip" ? "d" : t.part.startsWith("saw") ? t.part : "b"}:${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}`;
  const at = new Map();
  for (const t of tris) {
    const [a, b, c] = t.p;
    t.n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    t.p.forEach((v, i) => {
      const u = t.p[(i + 1) % 3].clone().sub(v), w = t.p[(i + 2) % 3].clone().sub(v);
      const k = key(t, v);
      if (!at.has(k)) at.set(k, []);
      at.get(k).push({ n: t.n, w: u.angleTo(w), floor: t.part === "floor" });
    });
  }
  const cos = Math.cos(88 * Math.PI / 180);
  for (const t of tris) {
    t.vn = t.p.map((v) => {
      if (t.part === "floor") return V(0, 1, 0);
      if (t.part.startsWith("saw")) return t.n.clone();
      const sum = V(0, 0, 0);
      for (const f of at.get(key(t, v))) if (!f.floor && f.n.dot(t.n) > cos) sum.addScaledVector(f.n, f.w);
      return sum.normalize();
    });
  }
}

// ---------- texture charts ----------
const SIZE = 1024, S = 2.95;
const sawAxis = V(-1, 0, -1).normalize();
function chart(t) {
  const n = t.n;
  if (t.part === "sawA") return (p) => [610 + p.dot(sawAxis) * 3.4 + 600, 678 + (62 - p.y) * 2.95];
  if (t.part === "sawB") return (p) => [760 + p.dot(sawAxis) * 3.4 + 600, 678 + (62 - p.y) * 2.95];
  if (t.part === "drip") return (p) => [760 + (p.x - 50) * S, 868 + ((66 - p.y) * 0.8 + (p.z - 30) * 0.6) * S];
  if (t.part === "floor" || n.y > 0.65) return (p) => [8 + (p.x + 165) * S, 5 + (p.z + 47.5) * S];
  if (n.y < -0.9) return (p) => [8 + (p.x + 165) * 2, 868 + (35 - p.z) * 2];
  if (Math.abs(n.x) > Math.abs(n.z)) {
    return n.x > 0
      ? (p) => [8 + (47.5 - p.z) * S, 675 + (62 - p.y) * S]
      : (p) => [300 + (p.z + 47.5) * S, 675 + (62 - p.y) * S];
  }
  return n.z > 0
    ? (p) => [8 + (p.x + 165) * S, 295 + (62 - p.y) * S]
    : (p) => [8 + (165 - p.x) * S, 485 + (62 - p.y) * S];
}

// ---------- paint ----------
const segDist = (p, a, b) => {
  const ab = b.clone().sub(a);
  const t = clamp01(p.clone().sub(a).dot(ab) / ab.lengthSq());
  return p.distanceTo(ab.multiplyScalar(t).add(a));
};

const rimDist = (p, m) => {
  let e = 99;
  for (let i = 1; i < m.outline.length; i++) e = Math.min(e, segDist(p, m.outline[i - 1], m.outline[i]));
  return e;
};

// stamped number, strokes in a 1 x 1.7 box
const GLYPH = {
  4: [[[0.72, 0], [0.72, 1.7], [0, 0.55], [1, 0.55]]],
  0: [[[0.3, 0], [0.7, 0], [1, 0.35], [1, 1.35], [0.7, 1.7], [0.3, 1.7], [0, 1.35], [0, 0.35], [0.3, 0]]],
  7: [[[0, 1.7], [1, 1.7], [0.35, 0]]],
  1: [[[0.15, 1.3], [0.6, 1.7], [0.6, 0]]],
};
const STAMP = [];
[["4", -96, 21, 0.02], ["0", -81.5, 21.8, -0.04], ["7", -67, 20.6, 0.05], ["1", -53, 21.4, -0.02]].forEach(([g, x, y, a]) => {
  for (const line of GLYPH[g]) {
    const pts = line.map(([u, v]) => {
      const X = u * 10.5, Y = v * 11;
      return [x + X * Math.cos(a) - Y * Math.sin(a), y + X * Math.sin(a) + Y * Math.cos(a)];
    });
    for (let i = 1; i < pts.length; i++) STAMP.push([...pts[i - 1], ...pts[i]]);
  }
});
function stampDist(x, y) {
  if (x < -101 || x > -37 || y < 16 || y > 45) return 99;
  let best = 99;
  for (const [ax, ay, bx, by] of STAMP) {
    const dx = bx - ax, dy = by - ay;
    const t = clamp01(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy));
    best = Math.min(best, Math.hypot(x - ax - dx * t, y - ay - dy * t));
  }
  return best;
}

// slag: patches on the floor, each [x, z, radius x, radius z, strength]
const SLAG = [
  [-104, -9, 34, 19, 1.05], [-72, -20, 30, 11, 0.85], [-132, 13, 15, 14, 0.8],
  [30, 22, 36, 9, 0.9], [88, -18, 24, 13, 0.95], [108, -4, 12, 16, 0.7], [-22, 6, 9, 7, 0.65],
];

function paint(p, t, m) {
  let col = [151, 154, 153];
  let h = 0;
  const toward = (c, a) => { a = clamp01(a); col = col.map((v, i) => mix(v, c[i], a)); };
  const shade = (k) => { col = col.map((v) => v * k); };

  // metal: slow unevenness, fine grain, tiny pits
  const slow = fbm(p, 55, 3) - 0.5;
  shade(1 + slow * 0.2);
  toward([150, 146, 136], smooth(0.5, 0.8, fbm(p, 34, 41)) * 0.3);
  shade(1 + (at(p, 0.75, 7) - 0.5) * 0.11 + (at(p, 2.4, 9) - 0.5) * 0.05);
  h += (at(p, 1.6, 17) - 0.5) * 0.12;
  const pit = smooth(0.76, 0.9, at(p, 1.3, 23)) * smooth(0.38, 0.7, at(p, 17, 5));
  shade(1 - pit * 0.2); h -= pit * 0.28;

  if (t.part.startsWith("saw")) {
    col = [181, 186, 190];
    // stroke marks, slightly fanned
    const along = p.dot(sawAxis), drop = p.y - along * 0.55;
    const s = noise(along / 14, drop / 0.9, t.part === "sawA" ? 3 : 9);
    shade(0.93 + s * 0.14);
    h = (s - 0.5) * 0.25;
    // 0 at the root of the cut, 1 at the lip
    const root = segDist(p, m.E, m.T);
    const lipLine = t.part === "sawA" ? [m.E, m.A1, m.A2, m.T] : [m.E, m.B1, m.B2, m.T];
    const rim = Math.min(...[1, 2, 3].map((i) => segDist(p, lipLine[i - 1], lipLine[i])));
    const open = root / (root + rim + 1e-6);
    shade(mix(0.3, 1.04, smooth(0.5, 0.94, open + (at(p, 3, 5) - 0.5) * 0.12)));
    return [col, h];
  }

  if (t.part === "drip") {
    toward([163, 166, 165], 0.55);
    shade(1 + (fbm(p, 9, 51) - 0.5) * 0.12);
    // wrinkles where each pour froze
    const run = p.y - p.z * 0.6 - Math.pow((p.x - 52) / 11, 2) * 3 + (fbm(p, 11, 63) - 0.5) * 9;
    const wr = Math.sin(run / 1.45) * smooth(0.35, 0.7, fbm(p, 13, 65));
    shade(1 + wr * 0.05);
    h += wr * 0.45 + (fbm(p, 7, 61) - 0.5) * 1.1;
    const edge = rimDist(p, m) + (fbm(p, 6, 121) - 0.5) * 5;
    const low = 1 - smooth(20, 52, p.y);
    shade(1 - (1 - smooth(-0.5, 4.5, edge)) * (0.04 + low * 0.2) * (0.4 + at(p, 9, 123)));
    // rounded crown of the bead catches the light
    toward([190, 193, 191], (1 - smooth(3, 10, Math.hypot(p.x - 50, p.y - 23))) * 0.3);
    return [col, h];
  }

  const top = t.part === "floor" || (t.n.y > 0.65);
  if (top) {
    // cooling skin: uneven ripples round an off-centre point
    const dx = (p.x + 12) / 2.7, dz = p.z - 3;
    const r = Math.hypot(dx, dz) + (fbm(p, 24, 71) - 0.5) * 17;
    const phase = r / 1.15 + fbm(p, 19, 83) * 5;
    const amp = smooth(0.34, 0.66, fbm(p, 27, 91)) * (1 - smooth(48, 60, r));
    const w = Math.sin(phase);
    h += w * amp * 0.55;
    shade(0.94 + w * amp * 0.06);
    toward([134, 133, 126], smooth(0.42, 0.7, fbm(p, 30, 97)) * 0.45);

    shade(mix(1, 0.93, smooth(59.5, 52, p.y)));

    // slag and grit
    let s = 0;
    for (const [x, z, rx, rz, k] of SLAG) s = Math.max(s, k * (1 - Math.hypot((p.x - x) / rx, (p.z - z) / rz)));
    s += (fbm(p, 9, 13) - 0.56) * 1.25;
    const inside = (1 - smooth(31, 37, Math.abs(p.z))) * (1 - smooth(146, 153, Math.abs(p.x)));
    const slag = smooth(0.02, 0.34, s) * inside;
    if (slag > 0) {
      const lump = fbm(p, 3.6, 19);
      const c = [66, 60, 52].map((v) => v * (0.68 + lump * 0.75));
      if (at(p, 6, 27) > 0.62) toward([108, 86, 64], slag * 0.7);
      toward(c, slag * 0.94);
      h += slag * (0.5 + (lump - 0.5) * 2.4);
    }
    // loose grit round the patches
    const grit = smooth(0.73, 0.82, at(p, 1.5, 37)) * smooth(-0.17, 0.08, s) * inside;
    toward([60, 56, 50], grit * 0.85); h += grit * 0.5;
  }

  if (top && p.z > 22 && p.x > 22 && p.x < 85) shade(1 - (1 - smooth(0, 5, rimDist(p, m) + (fbm(p, 6, 121) - 0.5) * 4)) * 0.16);

  // dirt settled in the bottom of the top edge
  if (top) shade(1 - smooth(5, 0, Math.min(Math.abs(Math.abs(p.z) - 30), Math.abs(Math.abs(p.x) - 147))) * 0.12 * at(p, 12, 43));

  // the resting face: plain metal, bloom and grime only round its edge
  if (t.n.y < -0.9) {
    const rim = Math.min(150 - Math.abs(p.x), 35 - Math.abs(p.z)) + (fbm(p, 14, 131) - 0.5) * 16;
    toward([190, 189, 180], (1 - smooth(1, 13, rim)) * 0.6);
    toward([120, 114, 100], smooth(0.45, 0.75, fbm(p, 40, 133)) * 0.3);
    return [col, h];
  }

  // white bloom creeping up from the foot
  const edgeY = 2 + Math.pow(fbm(p, 26, 101), 2) * 38;
  const jag = (fbm(p, 6, 103) - 0.5) * 11 + (at(p, 1.8, 113) - 0.5) * 6;
  const bloom = (1 - smooth(edgeY - 7, edgeY + 5, p.y + jag)) * (0.35 + 0.65 * smooth(0.3, 0.62, fbm(p, 8, 107)));
  if (bloom > 0) {
    const powder = at(p, 1.1, 109);
    toward([218, 217, 208].map((v) => v * (0.93 + powder * 0.12)), bloom * (0.78 + powder * 0.45));
    h += bloom * (powder - 0.3) * 0.55;
  }
  // grime where it meets the ground
  toward([98, 91, 78], (1 - smooth(0.5, 5, p.y + jag * 0.4)) * 0.4);

  // stamp
  const front = !top && t.n.z > 0.6;
  if (front) {
    const d = stampDist(p.x, p.y);
    if (d < 4) {
      const cut = 1 - smooth(0.95, 1.7, d);
      h -= cut * 1.1;
      toward([60, 59, 55], cut * (0.62 + at(p, 5, 111) * 0.3));
      // lit lower lip of each punched stroke
      const lit = (1 - smooth(0.4, 1.2, Math.abs(d - 1.9))) * smooth(0.3, 1.2, stampDist(p.x, p.y + 1.2) < d ? 1.2 : 0);
      toward([214, 217, 215], lit * 0.6);
    }
    // shadow the dribble casts round its rim
    if (p.x > 22 && p.x < 85) {
      // the shadow sits below and to the right of the spill, fading out above
      const q = V(p.x - 1.6, p.y + 2.6, p.z);
      const e = rimDist(q, m) + (fbm(p, 6, 125) - 0.5) * 4;
      shade(1 - (1 - smooth(0, 5.5, e)) * 0.3 * (1 - smooth(34, 52, p.y) * 0.6));
    }
  }

  // bright burr along the saw lips
  const burr = Math.min(segDist(p, m.A1, m.A2), segDist(p, m.B1, m.B2), segDist(p, m.A1, m.E), segDist(p, m.B1, m.E),
    segDist(p, m.A2, m.T), segDist(p, m.B2, m.T));
  toward([196, 200, 202], (1 - smooth(0.3, 1.2, burr)) * (0.25 + at(p, 3, 115) * 0.35));

  return [col, h];
}

function textures(model) {
  const N = SIZE * SIZE;
  const rgb = new Uint8ClampedArray(N * 4), nrm = new Uint8ClampedArray(N * 4);
  const height = new Float32Array(N), owner = new Int16Array(N).fill(-1), inside = new Uint8Array(N);

  for (const pass of [0, 1]) {
    model.tris.forEach((t, id) => {
      const [a, b, c] = t.uv;
      const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
      if (Math.abs(den) < 1e-6) return;
      const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]) - 4)), x1 = Math.min(SIZE - 1, Math.ceil(Math.max(a[0], b[0], c[0]) + 4));
      const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]) - 4)), y1 = Math.min(SIZE - 1, Math.ceil(Math.max(a[1], b[1], c[1]) + 4));
      // distance in pixels from each edge
      const k0 = Math.abs(den) / Math.hypot(c[0] - b[0], c[1] - b[1]);
      const k1 = Math.abs(den) / Math.hypot(c[0] - a[0], c[1] - a[1]);
      const k2 = Math.abs(den) / Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5, i = y * SIZE + x;
        const u = ((b[1] - c[1]) * (px - c[0]) + (c[0] - b[0]) * (py - c[1])) / den;
        const v = ((c[1] - a[1]) * (px - c[0]) + (a[0] - c[0]) * (py - c[1])) / den;
        const w = 1 - u - v;
        const out = Math.min(u * k0, v * k1, w * k2);
        if (pass === 0 ? out < -0.01 : (inside[i] || out < -3.5)) continue;
        if (pass === 1 && owner[i] >= 0) continue;
        const p = V(0, 0, 0).addScaledVector(t.p[0], u).addScaledVector(t.p[1], v).addScaledVector(t.p[2], w);
        const [col, h] = paint(p, t, model);
        rgb.set([col[0], col[1], col[2], 255], i * 4);
        height[i] = h; owner[i] = t.chartId;
        if (pass === 0) inside[i] = 1;
      }
    });
  }

  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const i = y * SIZE + x;
    let du = 0, dv = 0, scale = S;
    if (owner[i] >= 0) {
      const g = (j) => (j >= 0 && j < N && owner[j] === owner[i] ? height[j] : height[i]);
      du = (g(i + 1) - g(i - 1)) * scale / 2;
      dv = (g(i - SIZE) - g(i + SIZE)) * scale / 2;
    } else {
      rgb.set([150, 153, 152, 255], i * 4);
    }
    const len = Math.hypot(du, dv, 1);
    nrm.set([(-du / len) * 127.5 + 127.5, (-dv / len) * 127.5 + 127.5, (1 / len) * 127.5 + 127.5, 255], i * 4);
  }

  const make = (data, srgb) => {
    const cv = document.createElement("canvas");
    cv.width = cv.height = SIZE;
    cv.getContext("2d").putImageData(new ImageData(data, SIZE, SIZE), 0, 0);
    const tex = new THREE.CanvasTexture(cv);
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  };
  return { map: make(rgb, true), normalMap: make(nrm, false) };
}

export default function makeIngot() {
  const model = build();
  normals(model.tris);

  const ids = new Map();
  for (const t of model.tris) {
    const f = chart(t);
    t.uv = t.p.map(f);
    // chart id: same projection shares a neighbourhood for the normal map
    const k = f.toString();
    if (!ids.has(k)) ids.set(k, ids.size);
    t.chartId = ids.get(k);
  }

  const pos = [], nor = [], uv = [];
  for (const t of model.tris) t.p.forEach((v, i) => {
    pos.push(v.x / 1000, v.y / 1000, v.z / 1000);
    nor.push(t.vn[i].x, t.vn[i].y, t.vn[i].z);
    uv.push(t.uv[i][0] / SIZE, 1 - t.uv[i][1] / SIZE);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));

  const { map, normalMap } = textures(model);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, normalMap, metalness: 0.45, roughness: 0.62 }));
  mesh.name = "ingot";
  const group = new THREE.Group();
  group.name = "aluminum ingot";
  group.add(mesh);
  return group;
}
