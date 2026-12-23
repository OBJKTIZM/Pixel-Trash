import * as THREE from "three";

// A small tipped heap of gravel, about 1.1 x 0.95 x 0.4 m, with a shovel bite
// on the front right and a little slide below it.

const TEX = 1024;
const HALF_X = 0.55, HALF_Z = 0.475, HEIGHT = 0.40;
const DEG = Math.PI / 180;
const BITE = 38;                       // azimuth of the shovel bite, degrees from +Z to +X
const APEX = new THREE.Vector3(-0.085, 0.392, -0.05);
const DISC = 605;                      // texels per metre on the heap

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (x, y, z) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  let u = x - i, v = y - j, w = z - k;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const l = (a, b, t) => a + (b - a) * t;
  return l(l(l(hash(i, j, k), hash(i + 1, j, k), u), l(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v),
           l(l(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), l(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w);
}
const fbm = (x, y, z) => noise(x, y, z) * 0.57 + noise(x * 2.3, y * 2.3, z * 2.3) * 0.29 + noise(x * 5.1, y * 5.1, z * 5.1) * 0.14;
const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

// ---------- heap ----------
// Each column is one meridian: [azimuth, then [reach, height] for foot, low, middle, upper, shoulder]
// reach 1 = the nominal edge of the footprint.
const COLUMNS = [
  // the bite: rim, side, middle, side, rim
  [BITE - 53, [1.00, 0], [0.84, 0.064], [0.66, 0.166], [0.40, 0.314], [0.17, 0.378]],
  [BITE - 31, [1.04, 0], [0.87, 0.054], [0.45, 0.084], [0.39, 0.242], [0.17, 0.374]],
  [BITE,      [1.15, 0], [0.89, 0.058], [0.33, 0.084], [0.27, 0.304], [0.13, 0.378]],
  [BITE + 31, [1.08, 0], [0.88, 0.052], [0.47, 0.088], [0.41, 0.232], [0.17, 0.368]],
  [BITE + 53, [0.95, 0], [0.83, 0.062], [0.66, 0.160], [0.41, 0.306], [0.17, 0.372]],
  // the rest of the slump
  [115.4, [1.02, 0], [0.79, 0.078], [0.54, 0.222], [0.33, 0.326], [0.15, 0.378]],
  [141.0, [0.90, 0], [0.74, 0.070], [0.57, 0.188], [0.36, 0.322], [0.17, 0.380]],
  [167.4, [1.04, 0], [0.84, 0.062], [0.62, 0.166], [0.34, 0.300], [0.16, 0.376]],
  [193.0, [0.93, 0], [0.75, 0.074], [0.50, 0.214], [0.31, 0.318], [0.17, 0.382]],
  [220.0, [0.99, 0], [0.80, 0.076], [0.56, 0.230], [0.36, 0.342], [0.17, 0.388]],
  [248.4, [1.03, 0], [0.86, 0.052], [0.68, 0.140], [0.35, 0.282], [0.18, 0.386]],
  [276.8, [0.97, 0], [0.83, 0.064], [0.70, 0.170], [0.38, 0.270], [0.19, 0.384]],
  [305.2, [1.05, 0], [0.82, 0.080], [0.55, 0.210], [0.36, 0.332], [0.17, 0.386]],
  [333.6, [0.91, 0], [0.77, 0.068], [0.56, 0.214], [0.34, 0.332], [0.16, 0.382]],
];
const N = COLUMNS.length;

function columnPoint(az, reach, y) {
  const a = az * DEG, pull = clamp(1 - reach);
  return new THREE.Vector3(APEX.x * pull + Math.sin(a) * reach * HALF_X, y, APEX.z * pull + Math.cos(a) * reach * HALF_Z);
}

function buildHeap() {
  const rings = [[], [], [], [], []];
  COLUMNS.forEach((c) => {
    for (let k = 0; k < 5; k++) rings[k].push({ p: columnPoint(c[0], c[k + 1][0], c[k + 1][1]), az: c[0] });
  });
  // a coarser shoulder ring, every other column
  const top = [];
  for (let i = 0; i < N; i += 2) {
    const a = rings[4][i], b = rings[4][(i + 1) % N];
    top.push({ p: a.p.clone().lerp(b.p, 0.3), az: a.az + 6 });
  }
  rings[4] = top;
  const apex = { p: APEX.clone(), az: 0 };

  // flatten the footprint box onto the asked size
  const box = new THREE.Box3().setFromPoints(rings[0].map((v) => v.p));
  const sx = 2 * HALF_X / (box.max.x - box.min.x), sz = 2 * HALF_Z / (box.max.z - box.min.z);
  const ox = (box.max.x + box.min.x) / 2, oz = (box.max.z + box.min.z) / 2;
  [...rings.flat(), apex].forEach((v) => { v.p.x = (v.p.x - ox) * sx; v.p.z = (v.p.z - oz) * sz; });

  // disc unwrap: distance down the slope from the apex, turned by azimuth
  const uvOf = (v, s) => {
    const a = v.az * DEG;
    v.uv = [TEX / 2 + Math.sin(a) * s * DISC, TEX / 2 + Math.cos(a) * s * DISC];
  };
  apex.s = 0; uvOf(apex, 0);
  rings[4].forEach((v) => { v.s = v.p.distanceTo(apex.p); uvOf(v, v.s); });
  for (let k = 3; k >= 0; k--) {
    rings[k].forEach((v, i) => {
      let above;
      if (k === 3) {
        above = rings[4].reduce((m, t) => (t.p.distanceTo(v.p) < m.p.distanceTo(v.p) ? t : m));
      } else above = rings[k + 1][i];
      v.s = above.s + above.p.distanceTo(v.p);
      uvOf(v, v.s);
    });
  }

  const faces = [];
  const tri = (a, b, c, group = 0) => faces.push({ v: [a, b, c], group });
  for (let k = 0; k < 3; k++) {
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      const a = rings[k][i], b = rings[k][j], c = rings[k + 1][j], d = rings[k + 1][i];
      // the dug face and its two flanks each keep their own hard edges
      const group = k === 2 && (i === 1 || i === 2) ? 1 : 0;
      // diagonals mirror about the middle of the bite
      if (i < 2) { tri(a, b, c, group); tri(a, c, d, group); }
      else { tri(a, b, d, group); tri(b, c, d, group); }
    }
  }
  // zip the 14 ring to the 7 ring
  const low = rings[3], M = top.length;
  let i = 0, j = 0;
  const az = (ring, n) => ring[n % ring.length].az + (n >= ring.length ? 360 : 0);
  while (i < N || j < M) {
    if (j >= M || (i < N && az(low, i + 1) <= az(top, j + 1))) { tri(low[i % N], low[(i + 1) % N], top[j % M]); i++; }
    else { tri(low[i % N], top[(j + 1) % M], top[j % M]); j++; }
  }
  for (let t = 0; t < M; t++) tri(top[t], top[(t + 1) % M], apex);

  // the resting face, reusing the heap's paint
  const foot = rings[0];
  const flat = foot.map((v) => new THREE.Vector2(v.p.x, v.p.z));
  const under = foot.map((v) => ({ p: v.p, uv: [TEX / 2 + v.p.x * DISC * 0.9, TEX / 2 + v.p.z * DISC * 0.9] }));
  const bottom = THREE.ShapeUtils.triangulateShape(flat, []).map((f) => {
    const [a, b, c] = f.map((n) => under[n]);
    const n = new THREE.Triangle(a.p, b.p, c.p).getNormal(new THREE.Vector3());
    return { v: n.y < 0 ? [a, b, c] : [a, c, b], group: 2, under: true };
  });
  faces.push(...bottom);

  const lip = [rings[2][0], rings[3][1], rings[3][2], rings[3][3], rings[2][4]].map((v) => v.p);
  const lipFull = [rings[3][0].p, ...lip.slice(1, 4), rings[3][4].p];
  const corner = [rings[2][0], rings[2][1], rings[2][2], rings[2][3], rings[2][4]].map((v) => v.p);
  return { faces, lip: lipFull, corner };
}

// ---------- the larger stones ----------
// [azimuth, reach, half length, height, turn, colour, rests on ground]
const BIG = [
  [-36, 0.96, 0.076, 0.076, 0.3, [152, 141, 120], true],
  [-102, 0.90, 0.056, 0.056, 1.9, [122, 124, 122], true],
  [-78, 0.44, 0.062, 0.060, 0.9, [162, 147, 120], false],
  [112, 0.20, 0.056, 0.054, 2.4, [130, 128, 119], false],
  [100, 0.66, 0.070, 0.062, 0.2, [142, 133, 115], false],
  [165, 0.95, 0.072, 0.066, 1.2, [116, 116, 112], true],
  [228, 0.56, 0.056, 0.050, 2.9, [156, 145, 125], false],
  [13, 0.91, 0.052, 0.050, 0.6, [128, 128, 122], false],
];

function buildStones(heapMesh) {
  const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0);
  const surface = (x, z) => {
    ray.set(new THREE.Vector3(x, 2, z), down);
    const hit = ray.intersectObject(heapMesh)[0];
    return hit ? { y: hit.point.y, n: hit.face.normal.clone() } : null;
  };
  const rand = rng(77);
  return BIG.map(([azd, reach, r, h, turn, colour, grounded], id) => {
    const c = columnPoint(azd, reach, 0);
    const s = surface(c.x, c.z) || { y: 0, n: new THREE.Vector3(0, 1, 0) };
    c.y = grounded ? Math.min(s.y, h * 0.25) : s.y;
    const up = grounded ? new THREE.Vector3(0, 1, 0).lerp(s.n, 0.35).normalize() : s.n.clone().lerp(new THREE.Vector3(0, 1, 0), 0.25).normalize();
    const t = new THREE.Vector3(Math.cos(turn), 0, Math.sin(turn)).projectOnPlane(up).normalize();
    const b = new THREE.Vector3().crossVectors(t, up);
    const at = (ang, rad, lift) => c.clone()
      .addScaledVector(t, Math.cos(ang) * rad * r)
      .addScaledVector(b, Math.sin(ang) * rad * r * 0.74)
      .addScaledVector(up, lift * h);
    const base = [], crown = [];
    for (let i = 0; i < 6; i++) {
      const ang = i / 6 * Math.PI * 2 + (rand() - 0.5) * 0.4;
      const p = at(ang, 0.90 + rand() * 0.2, grounded ? 0 : 0.02 + rand() * 0.2);
      if (grounded) p.y = i % 2 ? 0 : rand() * 0.008;
      else { const q = surface(p.x, p.z); if (q) p.y = Math.min(p.y, q.y - 0.006); }
      base.push({ p, ang });
    }
    for (let i = 0; i < 4; i++) {
      const ang = i / 4 * Math.PI * 2 + 0.6 + (rand() - 0.5) * 0.4;
      const p = at(ang, 0.62 + rand() * 0.14, 0.78 + rand() * 0.2);
      if (grounded) p.y = Math.max(p.y, h * 0.6);
      crown.push({ p, ang });
    }
    // its own little disc in one of the atlas corners
    const cx = (id % 4) < 2 ? 0 : TEX - 152, cy = (id % 4) % 2 ? TEX - 152 : 0;
    const slot = Math.floor(id / 4);
    const ux = cx + 38 + (slot % 2) * 76, uy = cy + 38 + Math.floor(slot / 2) * 76;
    base.forEach((v) => { v.uv = [ux + Math.cos(v.ang) * 34, uy + Math.sin(v.ang) * 34]; });
    crown.forEach((v) => { v.uv = [ux + Math.cos(v.ang) * 17, uy + Math.sin(v.ang) * 17]; });

    const faces = [];
    const mid = c.clone().addScaledVector(up, h * 0.2);
    const tri = (a, d, e) => {
      const tr = new THREE.Triangle(a.p, d.p, e.p);
      const n = tr.getNormal(new THREE.Vector3()), m = tr.getMidpoint(new THREE.Vector3()).sub(mid);
      faces.push({ v: n.dot(m) >= 0 ? [a, d, e] : [a, e, d], group: 0 });
    };
    const all = [...base.map((v) => ({ v, top: 0 })), ...crown.map((v) => ({ v, top: 1 }))];
    const wrap = (a) => ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const lo = base.slice().sort((p, q) => wrap(p.ang) - wrap(q.ang));
    const hi = crown.slice().sort((p, q) => wrap(p.ang) - wrap(q.ang));
    let i = 0, j = 0;
    const angle = (ring, n) => wrap(ring[n % ring.length].ang) + Math.floor(n / ring.length) * Math.PI * 2;
    while (i < lo.length || j < hi.length) {
      if (j >= hi.length || (i < lo.length && angle(lo, i + 1) <= angle(hi, j + 1))) { tri(lo[i % 6], lo[(i + 1) % 6], hi[j % 4]); i++; }
      else { tri(lo[i % 6], hi[(j + 1) % 4], hi[j % 4]); j++; }
    }
    tri(hi[0], hi[1], hi[2]);
    tri(hi[0], hi[2], hi[3]);
    if (grounded) {
      for (let k = 1; k < 5; k++) {
        const a = lo[0], d = lo[k], e = lo[k + 1];
        const n = new THREE.Triangle(a.p, d.p, e.p).getNormal(new THREE.Vector3());
        faces.push({ v: n.y < 0 ? [a, d, e] : [a, e, d], group: 0 });
      }
    }
    return { faces, colour, centre: c, up, r, h, id };
  });
}

// ---------- geometry ----------
function toGeometry(faces, crease) {
  const normals = faces.map((f) => new THREE.Vector3().subVectors(f.v[1].p, f.v[0].p)
    .cross(new THREE.Vector3().subVectors(f.v[2].p, f.v[0].p)));
  const unit = normals.map((n) => n.clone().normalize());
  const shared = new Map();
  faces.forEach((f, i) => f.v.forEach((v) => {
    if (!shared.has(v.p)) shared.set(v.p, []);
    shared.get(v.p).push(i);
  }));
  const pos = [], nor = [], uv = [];
  faces.forEach((f, i) => f.v.forEach((v) => {
    const n = new THREE.Vector3();
    shared.get(v.p).forEach((j) => {
      if (faces[j].group === f.group && unit[i].dot(unit[j]) > crease) n.add(normals[j]);
    });
    n.normalize();
    pos.push(v.p.x, v.p.y, v.p.z);
    nor.push(n.x, n.y, n.z);
    uv.push(v.uv[0] / TEX, 1 - v.uv[1] / TEX);
  }));
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

// ---------- paint ----------
const PALETTE = [
  [142, 140, 132], [122, 122, 118], [158, 146, 124], [166, 156, 136], [136, 126, 108],
  [106, 107, 105], [150, 132, 108], [174, 168, 154],
];

// distance from p to a polyline
function lineDistance(p, pts) {
  let best = 9;
  const seg = new THREE.Line3(), q = new THREE.Vector3();
  for (let i = 0; i + 1 < pts.length; i++) {
    seg.set(pts[i], pts[i + 1]).closestPointToPoint(p, true, q);
    best = Math.min(best, q.distanceTo(p));
  }
  return best;
}

function biteAmount(p) {
  // 0..1 how far into the dug face and the slide a point is
  const az = Math.atan2(p.x - APEX.x * 0.4, p.z - APEX.z * 0.4) / DEG;
  return 1 - smooth(27, 47, Math.abs(az - BITE - 1));
}

// painted pebbles, scattered over the heap's own surface
function scatter(faces) {
  const rand = rng(11), cell = 0.045, grid = new Map();
  for (const f of faces) {
    if (f.under) continue;
    const [a, b, c] = f.v.map((v) => v.p);
    const tr = new THREE.Triangle(a, b, c);
    const normal = tr.getNormal(new THREE.Vector3());
    const want = tr.getArea() * 2100;
    const n = Math.floor(want + rand());
    for (let i = 0; i < n; i++) {
      let u = rand(), v = rand();
      if (u + v > 1) { u = 1 - u; v = 1 - v; }
      const p = a.clone().addScaledVector(b.clone().sub(a), u).addScaledVector(c.clone().sub(a), v);
      // coarse stone rolls to the foot; bare gritty patches higher up
      const bite = biteAmount(p);
      const low = 1 - smooth(0.05, 0.19, p.y);
      const patch = smooth(0.40, 0.62, fbm(p.x * 7 + 3, p.y * 7, p.z * 7));
      const keep = Math.min(1, 0.10 + 0.55 * patch + 0.55 * low + bite * 0.45 * (p.y < 0.28 ? 1 : 0));
      if (rand() > keep) continue;
      const size = rand();
      const r = 0.0080 + 0.0125 * size * size + 0.003 * low;
      const t = new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).projectOnPlane(normal).normalize();
      const s = {
        p, r, t, b: new THREE.Vector3().crossVectors(normal, t),
        squash: 0.55 + rand() * 0.38, z: rand(), seed: rand() * 40,
        colour: PALETTE[Math.floor(rand() * PALETTE.length)],
      };
      const key = [p.x, p.y, p.z].map((q) => Math.floor(q / cell)).join();
      if (!grid.has(key)) grid.set(key, []);
      grid.get(key).push(s);
    }
  }
  return (p) => {
    const near = [];
    const [i, j, k] = [p.x, p.y, p.z].map((q) => Math.floor(q / cell));
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
      const list = grid.get(`${i + a},${j + b},${k + c}`);
      if (list) near.push(...list);
    }
    return near;
  };
}

// how far inside a pebble: <1 is inside
function inPebble(s, x, y, z) {
  const dx = x - s.p.x, dy = y - s.p.y, dz = z - s.p.z;
  const d2 = dx * dx + dy * dy + dz * dz;
  if (d2 > 0.0009) return 9;
  const a = (dx * s.t.x + dy * s.t.y + dz * s.t.z) / s.r;
  const b = (dx * s.b.x + dy * s.b.y + dz * s.b.z) / (s.r * s.squash);
  const off = Math.max(0, d2 / (s.r * s.r) - a * a - b * b * s.squash * s.squash);
  const wob = (noise(x * 130 + s.seed, y * 130, z * 130) - 0.5) * 0.75;
  return Math.sqrt(a * a + b * b + off) + wob;
}

// damp foot, silt and green film: the same rules for heap and stones
function weather(c, p) {
  const az = Math.atan2(p.x, p.z) / DEG;
  // shaded side: left and back
  const d = Math.abs(((az - (-112) + 540) % 360) - 180);
  const shade = 1 - smooth(50, 112, d);
  const lowness = 1 - smooth(0.07, 0.20, p.y + (fbm(p.x * 11, p.y * 11, p.z * 11) - 0.5) * 0.19);
  const silt = shade * lowness;
  if (silt > 0) {
    c = mix(c, [130, 119, 95], silt * 0.5);
    const blot = smooth(0.42, 0.68, fbm(p.x * 17 + 9, p.y * 17, p.z * 17));
    const dab = smooth(0.25, 0.75, noise(p.x * 110, p.y * 110, p.z * 110) * 0.6 + noise(p.x * 45, p.y * 45, p.z * 45) * 0.4);
    c = mix(c, [92, 104, 58], clamp(silt * (0.18 + blot * 1.0) * (0.35 + dab * 0.75)) * 0.9);
  }
  const edge = p.y + (fbm(p.x * 9 + 20, 0, p.z * 9) - 0.5) * 0.085 + (noise(p.x * 60, p.y * 60, p.z * 60) - 0.5) * 0.018;
  // the loose slide has drained: only its very toe stays dark
  const fresh = biteAmount(p);
  const damp = (1 - smooth(0.046 - 0.028 * fresh, 0.090 - 0.050 * fresh, edge));
  c = mix(c, mul([c[0] * 0.98, c[1] * 0.94, c[2] * 0.88], 0.58), damp);
  return c;
}

function paint(heap, stones) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(TEX, TEX);
  const data = img.data;
  const lookup = scatter(heap.faces);
  const grain = (p) => 1 + (noise(p.x * 330, p.y * 330, p.z * 330) - 0.5) * 0.22 + (noise(p.x * 140, p.y * 140, p.z * 140) - 0.5) * 0.12;
  const slow = (p) => 1 + (fbm(p.x * 6, p.y * 6 + 4, p.z * 6) - 0.5) * 0.24;
  const P = new THREE.Vector3(), P2 = new THREE.Vector3();

  const heapColour = (p, list) => {
    let c = mix([139, 128, 108], [128, 126, 117], smooth(0.35, 0.65, fbm(p.x * 4.5, p.y * 4.5, p.z * 4.5 + 7)));
    const bite = biteAmount(p) * (1 - smooth(0.27, 0.31, p.y));
    c = mul(c, slow(p));
    // fresh dug face: browner, damper core; the slide below is paler and loose
    const face = bite * smooth(0.075, 0.12, p.y);
    c = mix(c, [112, 96, 74], face * 0.6);
    const slide = bite * (1 - smooth(0.05, 0.09, p.y));
    c = mix(c, [152, 138, 112], slide * 0.5);

    let top = null, topD = 9, shadow = 0;
    for (const s of list) {
      const d = inPebble(s, p.x, p.y, p.z);
      if (d < 1 && (!top || s.z > top.z)) { top = s; topD = d; }
      // cast a little shadow just under each pebble
      if (d >= 1 && inPebble(s, p.x, p.y + 0.0065, p.z) < 1) shadow = 1;
    }
    if (top) {
      const lift = (p.y - top.p.y) / top.r;
      let k = 1 + clamp(lift) * 0.24 - clamp(-lift) * 0.20 - smooth(0.72, 1.0, topD) * 0.12;
      let sc = mix(top.colour, c, 0.24 + face * 0.1);
      sc = mul(sc, k * (1 + bite * 0.05));
      c = sc;
    } else if (shadow) c = mul(c, 0.70);
    c = mul(c, grain(p));

    // shade gathered in the cut, and a little light worn onto its lip
    const cornerD = lineDistance(p, heap.corner);
    if (p.y < 0.31) c = mul(c, 1 - biteAmount(p) * (0.06 * smooth(0.08, 0.13, p.y) + 0.24 * (1 - smooth(0.0, 0.085, cornerD))));
    const ragged = lineDistance(p, heap.lip) + (noise(p.x * 70, p.y * 70, p.z * 70) - 0.5) * 0.018;
    const dug = biteAmount(p) * smooth(0.12, 0.17, p.y);
    const reach = Math.hypot(p.x - APEX.x * 0.6, p.z - APEX.z * 0.6);
    const lipY = heap.lip[2].y;
    if (dug > 0 && p.y < lipY) c = mul(c, 1 - 0.20 * dug * (1 - smooth(0.004, 0.05, ragged)) * (reach < 0.30 ? 1 : 0.4));
    c = mix(c, [170, 156, 130], 0.42 * (1 - smooth(0.004, 0.018, ragged)) * smooth(0.19, 0.27, p.y) * (p.y >= lipY - 0.035 ? 1 : 0.3));
    return weather(c, p);
  };

  const stoneColour = (p, st) => {
    let c = st.colour.slice();
    const q = p.clone().sub(st.centre);
    // its own grain: soft bedding and slow mottle
    const bed = noise(q.dot(st.up) * 75 + st.id * 9 + noise(p.x * 30, p.y * 30, p.z * 30) * 1.4, st.id, 0);
    c = mul(c, 0.84 + bed * 0.32);
    c = mul(c, 1 + (fbm(p.x * 28, p.y * 28, p.z * 28) - 0.5) * 0.28);
    const lift = q.dot(st.up) / st.h;
    c = mul(c, 0.82 + 0.28 * smooth(-0.05, 0.8, lift));
    // grit settled round its seat
    c = mix(c, [130, 118, 96], 0.6 * (1 - smooth(0.02, 0.36, lift + (noise(p.x * 90, p.y * 90, p.z * 90) - 0.5) * 0.35)));
    c = mul(c, grain(p));
    const fleck = noise(p.x * 210 + st.id, p.y * 210, p.z * 210);
    c = mul(c, 1 - 0.20 * smooth(0.62, 0.80, fleck) + 0.14 * smooth(0.62, 0.80, 1 - fleck));
    return weather(c, P2.copy(p).setY(p.y + 0.045));
  };

  const done = new Uint8Array(TEX * TEX);
  const raster = (f, colourAt) => {
    const [a, b, c] = f.v;
    const [ax, ay] = a.uv, [bx, by] = b.uv, [cx, cy] = c.uv;
    const det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(det) < 1e-6) return;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx)) - 1), x1 = Math.min(TEX - 1, Math.ceil(Math.max(ax, bx, cx)) + 1);
    const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy)) - 1), y1 = Math.min(TEX - 1, Math.ceil(Math.max(ay, by, cy)) + 1);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + 0.5, py = y + 0.5;
      const u = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / det;
      const v = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / det;
      const w = 1 - u - v;
      if (u < -0.002 || v < -0.002 || w < -0.002) continue;
      P.set(0, 0, 0).addScaledVector(a.p, u).addScaledVector(b.p, v).addScaledVector(c.p, w);
      const col = colourAt(P);
      const o = (y * TEX + x) * 4;
      data[o] = col[0]; data[o + 1] = col[1]; data[o + 2] = col[2]; data[o + 3] = 255;
      done[y * TEX + x] = 1;
    }
  };
  // cache the neighbour lists by cell so the loop stays quick
  const cache = new Map();
  const near = (p) => {
    const key = (Math.floor(p.x / 0.045) + 50) * 10000 + (Math.floor(p.y / 0.045) + 50) * 100 + Math.floor(p.z / 0.045) + 50;
    let l = cache.get(key);
    if (!l) cache.set(key, l = lookup(p));
    return l;
  };
  heap.faces.filter((f) => !f.under).forEach((f) => raster(f, (p) => heapColour(p, near(p))));
  stones.forEach((st) => st.faces.forEach((f) => raster(f, (p) => stoneColour(p, st))));

  // bleed the edges outward so no seam shows when the texture shrinks
  let edge = [];
  for (let i = 0; i < TEX * TEX; i++) if (done[i]) edge.push(i);
  for (let pass = 0; pass < 12; pass++) {
    const next = [];
    for (const i of edge) {
      for (const j of [i - 1, i + 1, i - TEX, i + TEX]) {
        if (j < 0 || j >= TEX * TEX || done[j] || Math.abs((j % TEX) - (i % TEX)) > 1) continue;
        done[j] = 1;
        for (let k = 0; k < 4; k++) data[j * 4 + k] = data[i * 4 + k];
        next.push(j);
      }
    }
    edge = next;
  }
  for (let i = 0; i < TEX * TEX; i++) if (!done[i]) data.set([128, 120, 103, 255], i * 4);
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  const heap = buildHeap();
  const material = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 });
  const heapGeo = toGeometry(heap.faces, 0.45);
  const probe = new THREE.Mesh(heapGeo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const stones = buildStones(probe);
  material.map = paint(heap, stones);

  const group = new THREE.Group();
  group.name = "gravel heap";
  const body = new THREE.Mesh(heapGeo, material);
  body.name = "heap";
  group.add(body);

  // the larger stones share one mesh
  const stoneFaces = stones.flatMap((s) => s.faces);
  const rocks = new THREE.Mesh(toGeometry(stoneFaces, 0.25), material);
  rocks.name = "stones";
  group.add(rocks);
  group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return group;
}
