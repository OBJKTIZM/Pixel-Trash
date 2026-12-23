import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

// A Bunsen-type gas burner, years on a shelf in a shut classroom.
// Built in millimetres, scaled to metres at the end. Front (air hole) is +Z, gas inlet is +X.

const MM = 0.001;
const TEX = 512;

// Texture layout, in canvas pixels
const BRASS = { x: 4, y: 4, w: 240, h: 376, top: 150, bottom: 27 }; // u = round, v = height
const FOOT = { x: 4, y: 392, w: 504, h: 116 };                      // u = round, v = up the profile
const HOSE = { x: 260, y: 4, w: 248, h: 120 };                      // u = along, v = round
const BORE = { x: 260, y: 140, w: 104, h: 100 };                    // top to bottom = rim to depth
const HOSEBORE = { x: 380, y: 140, w: 104, h: 100 };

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

const brassY = (y) => BRASS.y + ((BRASS.top - y) / (BRASS.top - BRASS.bottom)) * BRASS.h;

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

function buildFoot(out) {
  const P = FOOT_PROFILE, len = footLengths(), total = len[len.length - 1];
  const py = (i) => FOOT.y + FOOT.h * (1 - len[i] / total);
  const N = P.slice(1).map((b, i) => bandNormal(P[i], b));
  const blend = (i, j) => unit([N[i][0] + N[j][0], N[i][1] + N[j][1]]);
  // the rim's top edge stays crisp; the curve above it is one smooth sweep
  band(out, 16, P[0], P[1], N[0], N[0], py(0), py(1), FOOT);
  band(out, 16, P[1], P[2], N[1], blend(1, 2), py(1), py(2), FOOT);
  band(out, 16, P[2], P[3], blend(1, 2), blend(2, 3), py(2), py(3), FOOT);
  band(out, 16, P[3], P[4], blend(2, 3), N[3], py(3), py(4), FOOT);
  // flat underside
  const under = (k) => {
    const th = (k / 16) * Math.PI * 2;
    return {
      p: [P[0].r * Math.sin(th), 0, P[0].r * Math.cos(th)],
      n: [0, -1, 0],
      t: [FOOT.x + (k / 16) * FOOT.w, py(0) - 1],
    };
  };
  for (let k = 1; k < 15; k++) out.tri(under(0), under(k + 1), under(k));
}

/* ---------- brass column: boss, collar, tube ---------- */

const R_COLLAR = 11, Y_LOW = 49, Y_HIGH = 71;

function buildColumn(brass, dark) {
  const S = 12;
  // the boss has the foot's sixteen sides, so the two meet edge to edge
  const b0 = { r: 10, y: 27 }, b1 = { r: 9.6, y: 49.6 };
  const bn = bandNormal(b0, b1);
  band(brass, 16, b0, b1, bn, bn, brassY(b0.y), brassY(b1.y), BRASS);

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

const R_INLET = 5.1, INLET_Y = 38;
const HOSE_PATH = [
  [18, INLET_Y, 0],
  [27, 36.7, 0.2],
  [35.8, 32, 1.1],
  [43.8, 23.2, 2.8],
  [50.6, 13.5, 5.2],
  [60, 6.4, 8.6],
  [74, 5.2, 14.2],
];
const HOSE_RADIUS = [R_INLET, 5.6, 5.7, 5.7, 5.7, 5.8, 5.7];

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
  const a = ringAround([8, INLET_Y, 0], [1, 0, 0], R_INLET, S);
  const b = ringAround([HOSE_PATH[0][0], INLET_Y, 0], [1, 0, 0], R_INLET, S);
  const uvIn = (k, y) => [BRASS.x + 20 + (k / S) * 90, brassY(y)];
  for (let k = 0; k < S; k++) {
    brass.quad(
      { ...a[k], t: uvIn(k, 34) }, { ...a[k + 1], t: uvIn(k + 1, 34) },
      { ...b[k + 1], t: uvIn(k + 1, 45) }, { ...b[k], t: uvIn(k, 45) },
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
  for (let i = 0; i < rings.length - 1; i++) {
    const r0 = rings[i], r1 = rings[i + 1];
    for (let k = 0; k < S; k++) matte.quad(r0[k], r0[k + 1], r1[k + 1], r1[k]);
  }

  // cut end of the hose
  const last = rings[rings.length - 1], d = last.dir;
  const c = P[P.length - 1];
  const apex = [c.x - d.x * 7, c.y - d.y * 7, c.z - d.z * 7];
  const face = [d.x, d.y, d.z];
  for (let k = 0; k < S; k++) {
    const u = HOSEBORE.x + 4 + (k / S) * (HOSEBORE.w - 8), du = (HOSEBORE.w - 8) / S;
    dark.tri(
      { p: last[k].p, n: face, t: [u, HOSEBORE.y + 2] },
      { p: last[k + 1].p, n: face, t: [u + du, HOSEBORE.y + 2] },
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

function paint() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const g = canvas.getContext("2d");
  const img = g.createImageData(TEX, TEX);

  const fill = (x0, y0, x1, y1, fn) => {
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const col = fn(x + 0.5, y + 0.5);
        const o = (y * TEX + x) * 4;
        img.data[o] = col[0];
        img.data[o + 1] = col[1];
        img.data[o + 2] = col[2];
        img.data[o + 3] = 255;
      }
    }
  };

  // brass
  fill(0, 0, 252, 388, (x, py) => {
    const u = (x - BRASS.x) / BRASS.w;
    const y = BRASS.top - ((py - BRASS.y) / BRASS.h) * (BRASS.top - BRASS.bottom); // mm
    const slow = noise(u * 4, y / 22, 4, 3) - 0.5;
    const fine = noise(u * 9, y / 9, 9, 4) - 0.5;
    let col = [112, 84, 50];
    col = mix(col, slow > 0 ? [128, 98, 58] : [92, 68, 43], Math.abs(slow) * 1.1);
    col = col.map((v) => v + fine * 7);
    // hands turned the collar, mostly either side of the hole
    const collar = smooth(49, 54, y) * (1 - smooth(65, 71, y));
    const grip = 0.6 + 0.4 * noise(u * 5, y / 12, 5, 11);
    col = mix(col, [158, 122, 68], collar * grip * 0.75);
    // soot over the last 20 mm
    const edge = y + (noise(u * 6, y / 9, 6, 7) - 0.5) * 6;
    col = mix(col, [42, 34, 29], smooth(128, 145, edge) * 0.96);
    // dull green, only where tube meets collar
    const line = 1 - smooth(0.5, 1.5, Math.abs(y - 73.9));
    const patchy = 0.55 + 0.45 * smooth(0.25, 0.7, noise(u * 11, 0.5, 11, 13));
    col = mix(col, [76, 92, 68], line * patchy * 0.85);
    // a soft shade where the parts meet
    const seat = 1 - smooth(0, 2.6, Math.abs(y - 48));
    const root = 1 - smooth(27, 31, y);
    col = mix(col, [58, 44, 32], Math.max(seat * 0.5, root * 0.55));
    // shade on the boss just under the collar
    col = mix(col, [34, 26, 20], smooth(46.8, 48.4, y) * (1 - smooth(49.1, 49.6, y)) * 0.7);
    return col;
  });

  // iron foot
  const len = footLengths(), total = len[len.length - 1];
  fill(0, 386, 512, 512, (x, py) => {
    const u = (x - FOOT.x) / FOOT.w;
    const s = clamp(1 - (py - FOOT.y) / FOOT.h) * total; // mm up the profile
    const slow = noise(u * 7, s / 13, 7, 21) - 0.5;
    const fine = noise(u * 22, s / 5, 22, 22) - 0.5;
    let col = [35, 34, 35].map((v) => v + slow * 9 + fine * 3);
    // dust settles on the flatter top of the curve
    const lie = smooth(len[1] - 0.5, len[1] + 3, s) * (1 - 0.6 * smooth(len[3] - 3, len[4], s));
    const drift = 0.5 + 0.5 * noise(u * 6, s / 16, 6, 25);
    col = mix(col, [104, 93, 76], lie * drift * 0.46);
    // a little rust along the bottom edge, in a few soft runs
    const where = smooth(0.52, 0.8, noise(u * 11, 0.5, 11, 31));
    const height = 0.9 + 3.6 * noise(u * 34, 0.5, 34, 32);
    const rust = where * (1 - smooth(height * 0.45, height, s));
    const tone = noise(u * 80, s / 2, 80, 33);
    col = mix(col, mix([92, 53, 35], [126, 76, 43], tone), rust * 0.85);
    return col;
  });

  // hose: dull dark red-brown rubber
  fill(252, 0, 512, 132, (x, py) => {
    const u = clamp((x - HOSE.x) / HOSE.w);
    const v = (py - HOSE.y) / HOSE.h;
    const slow = noise(v * 3, u * 5, 3, 41) - 0.5;
    let col = [77, 36, 30].map((c) => c * (1 + slow * 0.16));
    // greyed with dust on top
    const up = Math.max(0, Math.cos(v * Math.PI * 2));
    col = mix(col, [112, 92, 80], up * up * 0.22 * noise(v * 4, u * 6, 4, 42));
    const perished = smooth(0.14, 0.34, u) * (1 - smooth(0.54, 0.72, u));
    col = mix(col, [104, 66, 56], perished * 0.35 * noise(v * 6, u * 14, 6, 43));
    return col;
  });

  // shadowed openings
  fill(252, 132, 372, 252, (x, py) => {
    const t = (py - BORE.y) / BORE.h;
    let col = mix([100, 80, 55], [28, 22, 18], smooth(0.035, 0.085, t));
    return mix(col, [8, 6, 5], smooth(0.3, 0.75, t));
  });
  fill(372, 132, 492, 252, (x, py) => {
    const t = (py - HOSEBORE.y) / HOSEBORE.h;
    let col = mix([86, 45, 37], [38, 17, 15], smooth(0.34, 0.46, t));
    return mix(col, [10, 6, 5], smooth(0.5, 0.85, t));
  });

  g.putImageData(img, 0, 0);

  // perished rubber: short, fine cracks across the hose, over the sag and near the cut end
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  g.save();
  g.beginPath();
  g.rect(HOSE.x, HOSE.y, HOSE.w, HOSE.h);
  g.clip();
  g.lineCap = "round";
  const cracks = (from, to, count, strength) => {
    for (let i = 0; i < count; i++) {
      const u = (from + to) / 2 + ((rnd() + rnd() - 1) * (to - from)) / 2;
      let x = HOSE.x + u * HOSE.w;
      // most on the upper side, where the rubber is stretched over the bend
      let y = HOSE.y + ((((rnd() + rnd() - 1) * 0.36 + 1) % 1) * HOSE.h);
      const length = 5 + rnd() * 13;
      g.strokeStyle = `rgba(30, 11, 10, ${strength * (0.6 + rnd() * 0.4)})`;
      g.lineWidth = 0.8 + rnd() * 0.9;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 3; k++) {
        x += (rnd() - 0.5) * 2.2;
        y += length / 3;
        g.lineTo(x, y);
      }
      g.stroke();
    }
  };
  cracks(0.18, 0.64, 70, 0.8);
  cracks(0.83, 0.99, 22, 0.7);
  g.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* ---------- assembly ---------- */

export default function make() {
  const map = paint();
  const metal = new THREE.MeshStandardMaterial({ map, metalness: 0.58, roughness: 0.46 });
  const dull = new THREE.MeshStandardMaterial({ map, metalness: 0.12, roughness: 0.74 });

  const brass = bucket(), matte = bucket(), dark = bucket();
  buildFoot(matte);
  buildColumn(brass, dark);
  buildInletAndHose(brass, matte, dark);

  const group = new THREE.Group();
  group.name = "lab-burner";
  const add = (name, geometry, mat) => {
    const m = new THREE.Mesh(geometry, mat);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    group.add(m);
  };
  add("brass", brass.geometry(), metal);
  // the openings share the dull material with the foot and hose
  add("foot-and-hose", join(matte.geometry(), dark.geometry()), dull);
  return group;
}

function join(a, b) {
  const g1 = a.toNonIndexed(), g2 = b.toNonIndexed();
  const out = new THREE.BufferGeometry();
  for (const name of ["position", "normal", "uv"]) {
    const x = g1.attributes[name], y = g2.attributes[name];
    const arr = new Float32Array(x.array.length + y.array.length);
    arr.set(x.array);
    arr.set(y.array, x.array.length);
    out.setAttribute(name, new THREE.BufferAttribute(arr, x.itemSize));
  }
  return mergeVertices(out, 1e-6);
}
