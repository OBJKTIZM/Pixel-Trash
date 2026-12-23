import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

// A Bunsen-type gas burner, many years on a shelf in a shut classroom: tarnished,
// rusted round the foot, sooted at the top, the hose perished.
// Built in millimetres, scaled to metres at the end. Front (air hole) is +Z, gas inlet is +X.

const MM = 0.001;
const TEX = 512;

// Texture layout, in canvas pixels
const BRASS = { x: 4, y: 4, w: 240, h: 376, top: 150, bottom: 27 }; // u = round, v = height
const FOOT = { x: 4, y: 392, w: 504, h: 116 };                      // u = round, v = up the profile
const HOSE = { x: 260, y: 4, w: 248, h: 120 };                      // u = along, v = round
const BORE = { x: 260, y: 140, w: 104, h: 100 };                    // top to bottom = rim to depth
const HOSEBORE = { x: 380, y: 140, w: 104, h: 100 };
const INLET = { x: 264, y: 264, w: 120, h: 48, from: 8, to: 18 };   // u = round, v = out from the boss

/* ---------- mesh helpers ---------- */

function bucket() {
  const pos = [], nor = [], uv = [];
  return {
    // each vertex: { p:[x,y,z] in mm, n:[x,y,z], t:[px,py] canvas pixels }
    tri(a, b, c) {
      for (const v of [a, b, c]) {
        pos.push(v.p[0] * MM, v.p[1] * MM, v.p[2] * MM);
        nor.push(...v.n);
        uv.push(v.t[0] / TEX, 1 - v.t[1] / TEX);
      }
    },
    quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      return mergeVertices(g, 1e-6);
    },
  };
}

const unit = (v) => {
  const l = Math.hypot(...v) || 1;
  return v.map((c) => c / l);
};
const flatNormal = (a, b, c) => {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  return unit([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
};

// Normal of a profile band in the (radius, height) plane
const bandNormal = (a, b) => unit([b.y - a.y, a.r - b.r]);

// One band of a turned shape, bottom ring a to top ring b
function band(out, sides, a, b, na, nb, pxA, pxB, region, skip = []) {
  for (let i = 0; i < sides; i++) {
    if (skip.includes(i)) continue;
    const vert = (ring, n, py, k) => {
      const th = (k / sides) * Math.PI * 2;
      const s = Math.sin(th), c = Math.cos(th);
      return {
        p: [ring.r * s, ring.y, ring.r * c],
        n: [n[0] * s, n[1], n[0] * c],
        t: [region.x + (k / sides) * region.w, py],
      };
    };
    out.quad(vert(a, na, pxA, i), vert(a, na, pxA, i + 1), vert(b, nb, pxB, i + 1), vert(b, nb, pxB, i));
  }
}

// the column is unrolled by distance along its profile: the collar's top slope (71 to 73.4)
// is wider than its height, and gets the pixels to match
const SLOPE = 2.1;
const unroll = (y) => (y <= 71 ? y : y <= 73.4 ? 71 + (y - 71) * SLOPE : y + 2.4 * (SLOPE - 1));
const roll = (s) => (s <= 71 ? s : s <= 71 + 2.4 * SLOPE ? 71 + (s - 71) / SLOPE : s - 2.4 * (SLOPE - 1));
const brassY = (y) =>
  BRASS.y + ((unroll(BRASS.top) - unroll(y)) / (unroll(BRASS.top) - BRASS.bottom)) * BRASS.h;

/* ---------- foot ---------- */

const FOOT_PROFILE = [
  { r: 42.5, y: 0 },
  { r: 42.3, y: 5.2 },
  { r: 33.5, y: 10 },
  { r: 19.5, y: 15.5 },
  { r: 10, y: 27 },
];

function footLengths() {
  const l = [0];
  for (let i = 1; i < FOOT_PROFILE.length; i++) {
    const a = FOOT_PROFILE[i - 1], b = FOOT_PROFILE[i];
    l.push(l[i - 1] + Math.hypot(b.r - a.r, b.y - a.y));
  }
  return l;
}

const FOOT_SIDES = 20, NECK_SIDES = 10;

function buildFoot(out) {
  const P = FOOT_PROFILE, len = footLengths(), total = len[len.length - 1];
  const py = (i) => FOOT.y + FOOT.h * (1 - len[i] / total);
  const N = P.slice(1).map((b, i) => bandNormal(P[i], b));
  const blend = (i, j) => unit([N[i][0] + N[j][0], N[i][1] + N[j][1]]);
  // the rim's top edge stays crisp; the curve above it is one smooth sweep
  band(out, FOOT_SIDES, P[0], P[1], N[0], N[0], py(0), py(1), FOOT);
  band(out, FOOT_SIDES, P[1], P[2], N[1], blend(1, 2), py(1), py(2), FOOT);

  // twenty sides become ten part way up, where the curve is no longer outline
  const vert = (i, n, sides) => (k) => {
    const th = (k / sides) * Math.PI * 2;
    const s = Math.sin(th), c = Math.cos(th);
    return {
      p: [P[i].r * s, P[i].y, P[i].r * c],
      n: [n[0] * s, n[1], n[0] * c],
      t: [FOOT.x + (k / sides) * FOOT.w, py(i)],
    };
  };
  const low = vert(2, blend(1, 2), FOOT_SIDES), high = vert(3, blend(2, 3), NECK_SIDES);
  for (let j = 0; j < NECK_SIDES; j++) {
    out.tri(low(2 * j), low(2 * j + 1), high(j));
    out.tri(low(2 * j + 1), high(j + 1), high(j));
    out.tri(low(2 * j + 1), low(2 * j + 2), high(j + 1));
  }
  band(out, NECK_SIDES, P[3], P[4], blend(2, 3), N[3], py(3), py(4), FOOT);

  // flat underside
  const under = (k) => {
    const th = (k / FOOT_SIDES) * Math.PI * 2;
    return {
      p: [P[0].r * Math.sin(th), 0, P[0].r * Math.cos(th)],
      n: [0, -1, 0],
      t: [FOOT.x + (k / FOOT_SIDES) * FOOT.w, py(0) - 1],
    };
  };
  for (let k = 1; k < FOOT_SIDES - 1; k++) out.tri(under(0), under(k + 1), under(k));
}

/* ---------- brass column: boss, collar, tube ---------- */

const R_COLLAR = 11, Y_LOW = 49, Y_HIGH = 71;

function buildColumn(brass, dark) {
  const S = 12;
  // the boss has the neck's ten sides, so it meets the foot edge to edge
  const b0 = { r: 10, y: 27 }, b1 = { r: 9.6, y: 49.6 };
  const bn = bandNormal(b0, b1);
  band(brass, NECK_SIDES, b0, b1, bn, bn, brassY(b0.y), brassY(b1.y), BRASS);

  const rings = [
    { r: R_COLLAR, y: Y_LOW },
    { r: R_COLLAR, y: Y_HIGH },
    { r: 6.5, y: 73.4 },
    { r: 6.5, y: 150 },
  ];
  for (let i = 0; i < rings.length - 1; i++) {
    const a = rings[i], b = rings[i + 1], n = bandNormal(a, b);
    // the two front facets of the collar are cut for the air hole
    const skip = i === 0 ? [0, S - 1] : [];
    band(brass, S, a, b, n, n, brassY(a.y), brassY(b.y), BRASS, skip);
  }

  // flat underside of the collar
  const low = (k) => {
    const th = (k / S) * Math.PI * 2;
    return {
      p: [R_COLLAR * Math.sin(th), Y_LOW, R_COLLAR * Math.cos(th)],
      n: [0, -1, 0],
      t: [BRASS.x + (k / S) * BRASS.w, brassY(48.6)],
    };
  };
  for (let k = 1; k < S - 1; k++) brass.tri(low(0), low(k + 1), low(k));

  // collar front: two facets with an eight-sided round hole across their edge
  const cy = 60.4, hr = 4.3;
  const corner = (k) => {
    const th = (k / S) * Math.PI * 2;
    return [R_COLLAR * Math.sin(th), R_COLLAR * Math.cos(th)];
  };
  const mid = corner(0);
  // point on the collar surface, s millimetres sideways from the front edge
  const onFace = (s, y) => {
    const end = corner(s < 0 ? -1 : 1);
    const w = Math.hypot(end[0] - mid[0], end[1] - mid[1]);
    const f = Math.abs(s) / w;
    const x = mid[0] + (end[0] - mid[0]) * f;
    const z = mid[1] + (end[1] - mid[1]) * f;
    const th = Math.atan2(x, z);
    // round normal, so the cut facets shade like their neighbours
    return {
      p: [x, y, z],
      n: [Math.sin(th), 0, Math.cos(th)],
      t: [BRASS.x + (th / (Math.PI * 2)) * BRASS.w + (th < 0 ? BRASS.w : 0), brassY(y)],
    };
  };
  const w = Math.hypot(corner(1)[0] - mid[0], corner(1)[1] - mid[1]);
  for (const side of [1, -1]) {
    const at = (s, y) => {
      const v = onFace(side * s, y);
      // keep each half of the face on one side of the texture seam
      const th = Math.atan2(v.p[0], v.p[2]);
      let u = th / (Math.PI * 2);
      if (side < 0) u += 1;
      v.t = [BRASS.x + u * BRASS.w, brassY(y)];
      return v;
    };
    const d = Math.SQRT1_2 * hr;
    const BM = at(0, Y_LOW), BR = at(w, Y_LOW), TR = at(w, Y_HIGH), TM = at(0, Y_HIGH);
    const HT = at(0, cy + hr), HUR = at(d, cy + d), HR = at(hr, cy), HLR = at(d, cy - d), HB = at(0, cy - hr);
    const tris = [
      [BM, BR, HB], [HB, BR, HLR], [HLR, BR, HR], [BR, TR, HR],
      [HR, TR, HUR], [HUR, TR, HT], [HT, TR, TM],
    ];
    for (const [a, b, c] of tris) side > 0 ? brass.tri(a, b, c) : brass.tri(a, c, b);
  }

  // inside of the hole: a shallow dark cone
  const ringS = [], D = Math.SQRT1_2;
  const circle = [[0, 1], [-D, D], [-1, 0], [-D, -D], [0, -1], [D, -D], [1, 0], [D, D]];
  for (const [cx, sy] of circle) ringS.push(onFace(cx * hr, cy + sy * hr).p);
  const apex = [0, cy, R_COLLAR - 7];
  for (let i = 0; i < 8; i++) {
    const a = ringS[i], b = ringS[(i + 1) % 8];
    const n = flatNormal(a, b, apex);
    const u = BORE.x + 6 + (i / 8) * (BORE.w - 12);
    dark.tri(
      { p: a, n, t: [u, BORE.y + BORE.h * 0.4] },
      { p: b, n, t: [u + 10, BORE.y + BORE.h * 0.4] },
      { p: apex, n, t: [u + 5, BORE.y + BORE.h - 4] },
    );
  }

  // open top of the tube: the outer fifth of the cone reads as the rim, the rest as the bore
  const top = (k) => {
    const th = (k / S) * Math.PI * 2;
    return {
      p: [6.5 * Math.sin(th), 150, 6.5 * Math.cos(th)],
      n: [0, 1, 0],
      t: [BORE.x + 4 + (k / S) * (BORE.w - 8), BORE.y + 2],
    };
  };
  for (let k = 0; k < S; k++) {
    const a = top(k), b = top(k + 1);
    dark.tri(a, b, { p: [0, 140, 0], n: [0, 1, 0], t: [(a.t[0] + b.t[0]) / 2, BORE.y + BORE.h - 2] });
  }
}

/* ---------- inlet and hose ---------- */

const R_INLET = 5.1, INLET_Y = 38, SPLIT = 7.5;
const HOSE_PATH = [
  [18, INLET_Y, 0],
  [26, 37.2, 0.2],
  [34.2, 34.1, 0.9],
  [42, 28, 2.2],
  [48.8, 19.3, 4],
  [55.6, 10.7, 6.3],
  [63.8, 5.8, 9.4],
  [75.5, 5.2, 14.4],
];
const HOSE_RADIUS = [R_INLET, 5.6, 5.7, 5.7, 5.7, 5.7, 5.8, 5.7];

function ringAround(center, dir, r, sides) {
  const t = new THREE.Vector3(...dir).normalize();
  const side = new THREE.Vector3().crossVectors(t, new THREE.Vector3(0, 1, 0)).normalize();
  const up = new THREE.Vector3().crossVectors(side, t).normalize();
  const out = [];
  for (let k = 0; k <= sides; k++) {
    const a = (k / sides) * Math.PI * 2; // k = 0 is the top
    const n = up.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a));
    const p = new THREE.Vector3(...center).addScaledVector(n, r);
    out.push({ p: [p.x, Math.max(0, p.y), p.z], n: [n.x, n.y, n.z] });
  }
  return out;
}

function buildInletAndHose(brass, matte, dark) {
  const S = 7;
  // brass inlet: a plain stub from the boss to the hose
  const a = ringAround([INLET.from, INLET_Y, 0], [1, 0, 0], R_INLET, S);
  const b = ringAround([HOSE_PATH[0][0], INLET_Y, 0], [1, 0, 0], R_INLET, S);
  const uvIn = (k, end) => [INLET.x + (k / S) * INLET.w, INLET.y + end * INLET.h];
  for (let k = 0; k < S; k++) {
    brass.quad(
      { ...a[k], t: uvIn(k, 0) }, { ...a[k + 1], t: uvIn(k + 1, 0) },
      { ...b[k + 1], t: uvIn(k + 1, 1) }, { ...b[k], t: uvIn(k, 1) },
    );
  }

  const P = HOSE_PATH.map((p) => new THREE.Vector3(...p));
  const along = [0];
  for (let i = 1; i < P.length; i++) along.push(along[i - 1] + P[i].distanceTo(P[i - 1]));
  const total = along[along.length - 1];
  const rings = P.map((p, i) => {
    const dir = P[Math.min(i + 1, P.length - 1)].clone().sub(P[Math.max(i - 1, 0)]);
    if (i === 0) dir.set(1, 0, 0);
    if (i === P.length - 1) dir.y = 0; // the end lies flat
    const ring = ringAround(p.toArray(), dir.toArray(), HOSE_RADIUS[i], S);
    ring.forEach((v, k) => (v.t = [HOSE.x + (along[i] / total) * HOSE.w, HOSE.y + (k / S) * HOSE.h]));
    ring.dir = dir.normalize();
    return ring;
  });
  // the free end has split: one point of the rim has torn back, its lips spread
  const end = rings[rings.length - 1];
  const spread = (v, far) => (v.p = v.p.map((c, j) => c + v.n[j] * far));
  spread(end[0], 1.5);
  end[S].p = end[0].p;
  spread(end[2], 1.5);
  end[1].p = end[1].p.map((c, j) => c - end.dir.getComponent(j) * SPLIT - end[1].n[j] * 2.2);
  end[1].t = [HOSE.x + ((total - SPLIT) / total) * HOSE.w, end[1].t[1]];
  for (let i = 0; i < rings.length - 1; i++) {
    const r0 = rings[i], r1 = rings[i + 1];
    for (let k = 0; k < S; k++) matte.quad(r0[k], r0[k + 1], r1[k + 1], r1[k]);
  }

  // cut end of the hose
  const last = rings[rings.length - 1], d = last.dir;
  const c = P[P.length - 1];
  const apex = [c.x - d.x * 7, c.y - d.y * 7, c.z - d.z * 7];
  const face = [d.x, d.y, d.z];
  // the torn point samples the dark inside, so the split reads from any side
  const rim = (k) => HOSEBORE.y + (k === 1 ? HOSEBORE.h * 0.6 : 2);
  for (let k = 0; k < S; k++) {
    const u = HOSEBORE.x + 4 + (k / S) * (HOSEBORE.w - 8), du = (HOSEBORE.w - 8) / S;
    dark.tri(
      { p: last[k].p, n: face, t: [u, rim(k)] },
      { p: last[k + 1].p, n: face, t: [u + du, rim(k + 1)] },
      { p: apex, n: face, t: [u + du / 2, HOSEBORE.y + HOSEBORE.h - 2] },
    );
  }
}

/* ---------- texture ---------- */

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

function hash(i, j, seed) {
  let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(seed, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

// soft value noise; x wraps every `period` cells
function noise(x, y, period, seed) {
  const x0 = Math.floor(x), y0 = Math.floor(y);
  const fx = x - x0, fy = y - y0;
  const w = (i) => ((i % period) + period) % period;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash(w(x0), y0, seed), b = hash(w(x0 + 1), y0, seed);
  const c = hash(w(x0), y0 + 1, seed), d = hash(w(x0 + 1), y0 + 1, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

// Soft value noise, a few octaves deep, about -0.5 to 0.5
const cloud = (x, y, period, seed) =>
  (noise(x, y, period, seed) - 0.5) * 0.6 +
  (noise(x * 2, y * 2, period * 2, seed + 1) - 0.5) * 0.3 +
  (noise(x * 4, y * 4, period * 4, seed + 2) - 0.5) * 0.15;
// Fine grain, one to three pixels across, about -0.5 to 0.5
const grain = (x, y, seed) =>
  (noise(x / 1.3, y / 1.3, 4096, seed) - 0.5) * 0.65 + (noise(x / 3, y / 3, 4096, seed + 1) - 0.5) * 0.35;

// A surface is colour, roughness and metalness; `lay` puts one over another
const surface = (col, rough, metal) => ({ col, rough, metal });
function lay(under, over, t) {
  if (t <= 0) return under;
  const k = clamp(t);
  return surface(
    mix(under.col, over.col, k),
    under.rough + (over.rough - under.rough) * k,
    under.metal + (over.metal - under.metal) * k,
  );
}
const shade = (s, f) => surface(s.col.map((c) => c * (1 + f)), s.rough, s.metal);

const BARE = surface([146, 115, 70], 0.48, 0.88);
const TARNISH = surface([96, 71, 44], 0.58, 0.8);
const VERDIGRIS = surface([95, 107, 89], 0.86, 0.12);
const VERDIGRIS_DEEP = surface([60, 70, 55], 0.84, 0.18);
const SOOT = surface([30, 26, 24], 0.95, 0.05);
const HEAT = surface([70, 50, 42], 0.55, 0.75);
const IRON = surface([62, 59, 57], 0.68, 0.7);
const DUST = surface([131, 122, 106], 0.97, 0);
const RUST = surface([66, 39, 27], 0.9, 0.2);
const RUST_DARK = surface([40, 26, 20], 0.93, 0.15);
const RUST_LIGHT = surface([86, 52, 33], 0.92, 0.12);

// dull grey-green crust: `t` is how much has gathered here
function crust(s, t, x, y) {
  if (t <= 0) return s;
  const dab = smooth(-0.3, 0.32, cloud(x / 4.5, y / 4.5, 4096, 61));
  const tone = lay(VERDIGRIS_DEEP, VERDIGRIS, smooth(-0.2, 0.22, cloud(x / 3, y / 3, 4096, 64)));
  return lay(s, shade(tone, grain(x, y, 67) * 0.22), t * (0.45 + 0.55 * dab));
}

// aged brass, common to the column and the inlet (u goes round, h is millimetres along)
function brassAt(u, h, x, py) {
  const slow = cloud(u * 5, h / 17, 5, 3);
  const blot = cloud(u * 11, h / 9, 11, 8);
  let s = lay(TARNISH, surface([66, 49, 33], 0.68, 0.74), smooth(-0.02, 0.32, slow));
  s = lay(s, surface([111, 84, 51], 0.53, 0.85), smooth(0.04, 0.34, -slow));
  s = lay(s, surface([70, 51, 34], 0.66, 0.75), smooth(0.06, 0.34, blot) * 0.55);
  return shade(s, grain(x, py, 4) * 0.13);
}

function paint() {
  const make2d = () => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = TEX;
    const g = canvas.getContext("2d");
    return { canvas, g, img: g.createImageData(TEX, TEX) };
  };
  const colour = make2d(), finish = make2d(); // finish: green = roughness, blue = metalness

  const fill = (x0, y0, x1, y1, fn) => {
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const s = fn(x + 0.5, y + 0.5);
        const o = (y * TEX + x) * 4;
        for (let c = 0; c < 3; c++) colour.img.data[o + c] = s.col[c];
        finish.img.data[o] = 255;
        finish.img.data[o + 1] = s.rough * 255;
        finish.img.data[o + 2] = s.metal * 255;
        colour.img.data[o + 3] = finish.img.data[o + 3] = 255;
      }
    }
  };

  // brass column
  fill(0, 0, 252, 388, (x, py) => {
    const u = (x - BRASS.x) / BRASS.w;
    const len = unroll(BRASS.top) - ((py - BRASS.y) / BRASS.h) * (unroll(BRASS.top) - BRASS.bottom);
    const y = roll(len); // mm above the ground
    let s = brassAt(u, len, x, py);
    const rag = cloud(u * 18, len / 3.5, 18, 15);  // ragged edges, a few millimetres
    const bits = cloud(u * 44, len / 1.6, 44, 18); // finer

    // bare brass only on the collar's two edges, more where fingers turned it
    const edge = Math.min(Math.abs(y - 70.6), Math.abs(y - 49.9));
    const worn = smooth(-0.22, 0.16, cloud(u * 7, y / 30, 7, 11));
    s = lay(s, shade(BARE, grain(x, py, 12) * 0.12), (1 - smooth(0.7, 2.3, edge + bits * 2.2)) * (0.35 + 0.65 * worn));

    // shade and grime where the boss goes under the collar and into the foot
    s = lay(s, surface([34, 26, 19], 0.75, 0.6), smooth(45.5, 48.4, y + rag * 3) * (1 - smooth(49.1, 49.6, y)) * 0.75);
    s = lay(s, surface([42, 31, 22], 0.8, 0.5), (1 - smooth(28, 34, y + rag * 3)) * 0.65);
    // powder settled in the corner above the foot
    s = lay(s, shade(DUST, grain(x, py, 14) * 0.2), (1 - smooth(27, 30.5, y + rag * 3 + bits * 2)) * 0.6);

    // verdigris: the joint above the collar, spreading up the tube
    const above = y - 73.2;
    const joint = above >= 0
      ? 1 - smooth(0.6, 5.2, above - rag * 6 - bits * 2)
      : 1 - smooth(0.5, 2.4, -above - rag * 2);
    s = crust(s, joint * 0.95, x, py);
    // round the air hole, running down a little
    const side = Math.min(Math.abs(u), Math.abs(1 - u)) * Math.PI * 2 * R_COLLAR;
    const dy = y - 60.4;
    const hole = Math.hypot(side, dy > 0 ? dy : dy * 0.72);
    s = crust(s, (1 - smooth(4.8, 8.2, hole - rag * 5 - bits * 2)) * 0.95, x, py);
    // where the inlet meets the boss
    const off = (u - 0.25) * Math.PI * 2 * 9.6, di = y - INLET_Y;
    const root = Math.hypot(off, di > 0 ? di : di * 0.65);
    if (y < 48) s = crust(s, (1 - smooth(5.6, 9, root - rag * 5 - bits * 2)) * 0.95, x, py);

    // a dull heat tint, then matte soot over the last 25 mm
    const h = y + cloud(u * 6, y / 8, 6, 7) * 9;
    s = lay(s, shade(HEAT, grain(x, py, 41) * 0.1), smooth(113, 123, h) * (1 - smooth(127, 135, h)) * 0.6);
    const soot = smooth(123, 141, h + bits * 5);
    s = lay(s, shade(SOOT, grain(x, py, 42) * 0.2 + cloud(u * 9, y / 6, 9, 44) * 0.3), soot * 0.97);
    return s;
  });

  // the inlet, which has its own strip: verdigris at the root, its outer corner rubbed bare
  fill(256, 256, 392, 320, (x, py) => {
    const u = (x - INLET.x) / INLET.w;
    const out = INLET.from + clamp((py - INLET.y) / INLET.h) * (INLET.to - INLET.from); // mm
    const rag = cloud(u * 9, out / 2, 9, 71);
    let s = brassAt(u, out, x, py);
    const rub = smooth(14.2, 16.6, out + rag * 3);
    const top = 0.55 + 0.45 * Math.max(0, Math.cos(u * Math.PI * 2 - 0.6));
    s = lay(s, shade(BARE, grain(x, py, 72) * 0.12), rub * top * 0.92);
    return crust(s, (1 - smooth(10.2, 13.4, out - rag * 4)) * 0.95, x, py);
  });

  // cast iron foot
  const len = footLengths(), total = len[len.length - 1];
  const heightAt = (s) => {
    for (let i = 1; i < len.length; i++) {
      if (s <= len[i]) {
        const f = (s - len[i - 1]) / (len[i] - len[i - 1]);
        return FOOT_PROFILE[i - 1].y + (FOOT_PROFILE[i].y - FOOT_PROFILE[i - 1].y) * f;
      }
    }
    return FOOT_PROFILE[FOOT_PROFILE.length - 1].y;
  };
  fill(0, 386, 512, 512, (x, py) => {
    const u = (x - FOOT.x) / FOOT.w;
    const s = clamp(1 - (py - FOOT.y) / FOOT.h) * total; // mm up the profile
    const y = heightAt(s);
    // sandy grain of the casting
    const sand = grain(x, py, 22);
    const slow = cloud(u * 9, s / 11, 9, 21);
    let m = lay(IRON, surface([46, 43, 41], 0.76, 0.62), smooth(-0.05, 0.3, slow));
    m = lay(m, surface([74, 70, 66], 0.62, 0.72), smooth(0.05, 0.3, -slow));
    m = surface(m.col.map((c) => c * (1 + sand * 0.42)), clamp(m.rough + sand * 0.25), m.metal);

    // pale powder on the upper slope, thicker toward the collar
    const soft = cloud(u * 13, s / 6, 13, 25);
    const powder = cloud(u * 120, s / 1.1, 120, 28);
    const lie = smooth(12, 27, y + soft * 9);
    const thick = clamp(Math.pow(lie, 1.2) * 0.64 + powder * 0.45 * smooth(0, 0.35, lie));
    m = lay(m, shade(DUST, sand * 0.12), thick);

    // rust all round the bottom, higher on the front left
    let turn = Math.abs(u - 0.86);
    turn = Math.min(turn, 1 - turn);
    const creep = 1 - smooth(0.02, 0.24, turn);
    const top = 7.4 + cloud(u * 9, 0.5, 9, 31) * 4 + creep * 4.2;
    const ragged = cloud(u * 46, s / 2.4, 46, 32) * 4.5 + cloud(u * 130, s / 0.9, 130, 35) * 2;
    const rust = 1 - smooth(top - 2.2, top + 0.9, y + ragged);
    if (rust > 0) {
      let r = lay(RUST, RUST_DARK, smooth(-0.08, 0.2, cloud(u * 30, s / 4, 30, 33)));
      r = lay(r, RUST_LIGHT, smooth(0.08, 0.28, cloud(u * 52, s / 2.2, 52, 36)) * 0.85);
      // pitting: small dark hollows
      r = lay(r, surface([28, 17, 12], 0.95, 0.1), smooth(0.18, 0.32, noise(u * 180, s / 0.9, 180, 37) - 0.5) * 0.9);
      r = shade(r, sand * 0.3);
      m = lay(m, r, rust * 0.96);
    }
    return m;
  });

  // hose: perished rubber, gone dull and grey on top
  fill(252, 0, 512, 132, (x, py) => {
    const u = clamp((x - HOSE.x) / HOSE.w);
    const v = (py - HOSE.y) / HOSE.h; // 0 and 1 are the top
    let s = surface([66, 31, 26], 0.74, 0);
    s = shade(s, cloud(u * 9, v * 4, 9, 41) * 0.28 + grain(x, py, 45) * 0.14);
    const up = smooth(-0.15, 0.85, Math.cos(v * Math.PI * 2) + cloud(u * 17, v * 8, 17, 42) * 1.3);
    const chalk = shade(surface([91, 78, 72], 0.92, 0), grain(x, py, 46) * 0.16);
    const age = 0.55 + 0.45 * smooth(-0.2, 0.2, cloud(u * 7, v * 3, 7, 43));
    return lay(s, chalk, up * age * 0.68);
  });

  // shadowed openings
  fill(252, 132, 372, 252, (x, py) => {
    const t = (py - BORE.y) / BORE.h;
    let col = mix([66, 54, 41], [20, 17, 15], smooth(0.035, 0.085, t));
    col = mix(col, [7, 6, 5], smooth(0.3, 0.75, t));
    return surface(col.map((c) => c * (1 + grain(x, py, 51) * 0.15)), 0.95, 0.05);
  });
  fill(372, 132, 492, 252, (x, py) => {
    const t = (py - HOSEBORE.y) / HOSEBORE.h;
    let col = mix([92, 64, 55], [38, 18, 15], smooth(0.34, 0.46, t));
    col = mix(col, [10, 6, 5], smooth(0.5, 0.85, t));
    return surface(col, 0.9, 0);
  });

  colour.g.putImageData(colour.img, 0, 0);
  finish.g.putImageData(finish.img, 0, 0);

  // fine short crazing over the bend and near the end, and the split at the tip
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const g = colour.g;
  g.save();
  g.beginPath();
  g.rect(HOSE.x, HOSE.y - 4, HOSE.w + 4, HOSE.h + 8);
  g.clip();
  g.lineCap = "round";
  const line = (x, y, dx, dy, width, alpha) => {
    g.strokeStyle = `rgba(28, 11, 9, ${alpha})`;
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 3; k++) g.lineTo((x += dx / 3 + (rnd() - 0.5) * 2), (y += dy / 3 + (rnd() - 0.5) * 2));
    g.stroke();
  };
  const craze = (from, to, count, strength) => {
    for (let i = 0; i < count; i++) {
      const u = (from + to) / 2 + ((rnd() + rnd() - 1) * (to - from)) / 2;
      // most on the upper side, where the rubber is stretched over the bend
      const v = ((rnd() + rnd() - 1) * 0.34 + 1) % 1;
      const length = 3 + rnd() * 8;
      const slant = rnd() < 0.22 ? 5 : 1; // a few run askew, joining others
      line(HOSE.x + u * HOSE.w, HOSE.y + v * HOSE.h, (rnd() - 0.5) * slant * 2, length,
        0.7 + rnd() * 0.6, strength * (0.5 + rnd() * 0.45));
    }
  };
  craze(0.16, 0.7, 260, 0.8);
  craze(0.8, 0.98, 60, 0.7);
  // the tear runs back from the torn point of the rim
  const tearY = HOSE.y + (1 / 7) * HOSE.h;
  const tip = HOSE.x + HOSE.w;
  line(tip - 18, tearY, -24, 2.5, 3.2, 0.95);
  line(tip - 40, tearY + 2, -13, 3, 1.5, 0.85);
  g.restore();

  const texture = (c, colourSpace) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = colourSpace;
    t.anisotropy = 8;
    return t;
  };
  return {
    map: texture(colour.canvas, THREE.SRGBColorSpace),
    finishMap: texture(finish.canvas, THREE.NoColorSpace),
  };
}

/* ---------- assembly ---------- */

export default function make() {
  const { map, finishMap } = paint();
  const material = new THREE.MeshStandardMaterial({
    map, roughnessMap: finishMap, metalnessMap: finishMap, roughness: 1, metalness: 1,
  });

  const brass = bucket(), matte = bucket(), dark = bucket();
  buildFoot(matte);
  buildColumn(brass, dark);
  buildInletAndHose(brass, matte, dark);

  const mesh = new THREE.Mesh(join([brass, matte, dark].map((b) => b.geometry())), material);
  mesh.name = "lab-burner";
  mesh.castShadow = mesh.receiveShadow = true;
  const group = new THREE.Group();
  group.name = "lab-burner";
  group.add(mesh);
  return group;
}

function join(parts) {
  const flat = parts.map((g) => g.toNonIndexed());
  const out = new THREE.BufferGeometry();
  for (const name of ["position", "normal", "uv"]) {
    const size = flat[0].attributes[name].itemSize;
    const arr = new Float32Array(flat.reduce((n, g) => n + g.attributes[name].array.length, 0));
    let at = 0;
    for (const g of flat) {
      arr.set(g.attributes[name].array, at);
      at += g.attributes[name].array.length;
    }
    out.setAttribute(name, new THREE.BufferAttribute(arr, size));
  }
  return mergeVertices(out, 1e-6);
}
