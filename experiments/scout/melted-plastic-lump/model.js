import * as THREE from "three";

// A milk crate melted into a puddle of itself: one closed, sagging blob with
// long wax-like runs and a burst bubble, and one corner of the crate still up.

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const mix = (c, d, t) => [lerp(c[0], d[0], t), lerp(c[1], d[1], t), lerp(c[2], d[2], t)];

function hash(x, y, z) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const h = (a, b, c) => hash(xi + a, yi + b, zi + c);
  return lerp(
    lerp(lerp(h(0, 0, 0), h(1, 0, 0), u), lerp(h(0, 1, 0), h(1, 1, 0), u), v),
    lerp(lerp(h(0, 0, 1), h(1, 0, 1), u), lerp(h(0, 1, 1), h(1, 1, 1), u), v), w);
}
const fbm = (p, f, s = 0) =>
  noise(p.x * f + s, p.y * f + s, p.z * f) * 0.65 + noise(p.x * f * 2.7, p.y * f * 2.7 + s, p.z * f * 2.7) * 0.35;

// ---------- the mass ----------
const A = 0.165, B = 0.130;
const HOLE = V(-0.022, 0, 0.012);

// degrees run from +X towards +Z (the front):
// angle, how far the puddle lobes out, how much of a run, how high the blob sags
const COLS = [
  [5, .96, .35, .9], [20, 1.05, 1, 1], [36, .96, .35, 1], [57, .80, 0, .94],
  [79, .98, .4, 1], [95, 1.05, 1, 1.02], [111, .97, .35, 1], [128, .78, 0, .93],
  [145, .96, .4, 1], [160, 1.03, 1, 1], [176, .97, .35, 1], [194, .84, 0, .94],
  [212, .97, .2, 1], [230, .86, 0, .92], [250, .95, .15, .9], [268, 1.0, .5, .9],
  [285, 1.03, .9, .86], [301, .96, .3, .76], [321, .92, 0, .66], [343, .83, 0, .74],
];

function mass() {
  const tris = [];
  const ring = (page, shift, make) => COLS.map(([deg, lobe, run, sag]) => {
    const t = THREE.MathUtils.degToRad(deg);
    const [f, y, ao] = make(lobe, run, sag);
    return { t, ao, r: page, p: V(HOLE.x * shift + A * f * Math.cos(t), y, HOLE.z * shift + B * f * Math.sin(t)) };
  });
  // a thick rounded puddle edge, then the blob flowing up out of it
  const rings = [
    ring(.250, 0, (l) => [.972 * l, 0, .9]),
    ring(.239, 0, (l) => [1.0 * l, .011, 1.04]),
    ring(.222, 0, (l, g) => [.935 * l, .0215 + .002 * g, 1.08]),
    ring(.180, .2, (l, g) => [(.66 + .22 * g) * (1 - (1 - l) * .3), .0165 + .022 * g, .78 + .34 * g]),
    ring(.130, .5, (l, g, h) => [.515 + .18 * g, .037 * h + .022 * g, .8 + .32 * g]),
    ring(.082, .85, (l, g, h) => [.355 + .09 * g, .063 * h + .009 * g, .9 + .18 * g]),
  ];
  const bubble = (rx, rz, y, page, ao, turn) => Array.from({ length: 8 }, (_, i) => {
    const t = (i / 8) * Math.PI * 2 + turn;
    const w = [1.06, .95, 1.1, .97, 1, .92, 1.03, .96][i];
    return { t, ao, r: page, p: V(HOLE.x + Math.cos(t) * rx * w, y - Math.sin(t) * .003 + (w - 1) * .02, HOLE.z + Math.sin(t) * rz * w) };
  });
  const lip = bubble(.025, .022, .079, .036, 1.1, .2);
  const pit = bubble(.014, .012, .060, .018, .7, .35);

  const face = (a, b, c, part) => tris.push({ v: [a, b, c], part });
  for (let k = 0; k < rings.length - 1; k++) {
    const lo = rings[k], hi = rings[k + 1], n = lo.length;
    for (let i = 0; i < n; i++) {
      const a = lo[i], b = hi[i], c = lo[(i + 1) % n], d = hi[(i + 1) % n];
      if (a.p.distanceTo(d.p) < b.p.distanceTo(c.p)) { face(a, b, d, "skin"); face(a, d, c, "skin"); }
      else { face(a, b, c, "skin"); face(c, b, d, "skin"); }
    }
  }
  // the twenty-sided blob closes onto the eight-sided bubble
  const top = rings[rings.length - 1];
  const turns = (list, start) => list.map((_, k) => {
    let a = list[(start + k) % list.length].t - top[0].t;
    while (a < -0.4) a += Math.PI * 2;
    return a;
  });
  let j0 = 0, best = 9;
  lip.forEach((v, j) => { const d = Math.abs(Math.atan2(Math.sin(v.t - top[0].t), Math.cos(v.t - top[0].t))); if (d < best) { best = d; j0 = j; } });
  const ta = turns(top, 0), tb = turns(lip, j0);
  ta.push(ta[0] + Math.PI * 2); tb.push(tb[0] + Math.PI * 2);
  for (let i = 0, j = 0; i < top.length || j < lip.length;) {
    const a = top[i % top.length], b = lip[(j0 + j) % lip.length];
    if (j >= lip.length || (i < top.length && ta[i + 1] <= tb[j + 1])) { face(a, b, top[(i + 1) % top.length], "skin"); i++; }
    else { face(a, b, lip[(j0 + j + 1) % lip.length], "skin"); j++; }
  }
  for (let i = 0; i < 8; i++) {
    const a = lip[i], b = pit[i], c = lip[(i + 1) % 8], d = pit[(i + 1) % 8];
    face(a, b, c, "hole"); face(c, b, d, "hole");
  }
  for (let k = 1; k < 7; k++) face(pit[0], pit[k + 1], pit[k], "hole");
  const ground = rings[0];
  for (const f of THREE.ShapeUtils.triangulateShape(ground.map((g) => new THREE.Vector2(g.p.x, g.p.z)), [])) {
    let [a, b, c] = f.map((k) => ground[k]);
    if (b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p)).y > 0) [b, c] = [c, b];
    face(a, b, c, "under");
  }
  return tris;
}

// ---------- texture ----------
const S = 512;
const BLUE = [62, 94, 120], PALE = [128, 160, 182], CHAR = [24, 17, 12], SINGE = [62, 41, 28], DIRT = [84, 72, 58];

// one plain blue: a slow soft unevenness and a very fine grain, nothing else
function plastic(p, seed) {
  const soft = 1 + (fbm(p, 24, 7.3) - 0.5) * 0.16;
  const grain = 1 + (hash(seed, 17, 5) - 0.5) * 0.06 + (noise(p.x * 420, p.y * 420, p.z * 420) - 0.5) * 0.06;
  return mix(BLUE, [78, 108, 130], smooth(0.4, 0.8, fbm(p, 13, 3.1))).map((v) => v * soft * grain);
}

// black-brown on the left end only, with a soft edge
function scorch(c, p, seed) {
  const n = (fbm(p, 24, 2) - 0.5) * 0.05 + (noise(p.x * 120, p.y * 120, p.z * 120) - 0.5) * 0.014;
  const s = smooth(-0.062, -0.135, p.x + n);
  if (s <= 0) return c;
  c = mix(c, SINGE, smooth(0, 0.45, s) * 0.85);
  const k = 1 + (hash(seed, 3, 9) - 0.5) * 0.14 + (fbm(p, 55, 4) - 0.5) * 0.4;
  return mix(c, CHAR.map((v) => v * k), smooth(0.3, 0.85, s) * 0.97);
}

function makeGrit(tris) {
  const out = [];
  let seed = 1;
  const rnd = () => hash(seed++, 91, 7);
  const foot = tris.filter((t) => t.part === "skin" && t.v.some((v) => v.p.y === 0));
  for (let guard = 0; out.length < 190 && guard < 20000; guard++) {
    const t = foot[Math.floor(rnd() * foot.length)];
    let a = rnd(), b = rnd();
    if (a + b > 1) { a = 1 - a; b = 1 - b; }
    const p = t.v[0].p.clone().multiplyScalar(1 - a - b).addScaledVector(t.v[1].p, a).addScaledVector(t.v[2].p, b);
    if (p.y > 0.002 + rnd() * 0.007) continue;
    if (noise(p.x * 34, 2, p.z * 34) < 0.5) continue; // in clumps
    const k = rnd();
    out.push({ p, r: 0.0015 + rnd() ** 3 * 0.0033, c: k < 0.4 ? [126, 112, 90] : k < 0.7 ? [94, 88, 80] : [42, 35, 28] });
  }
  return out;
}

// long soft highlights running downhill: angle, width, from height, to height, strength
const SHEEN = [
  [14, 5, .074, .010, 1], [36, 2.5, .058, .034, .5], [68, 3, .056, .028, .4], [89, 5.5, .078, .009, 1],
  [106, 2.5, .052, .016, .6], [153, 5, .072, .012, 1], [213, 4, .064, .024, .5], [279, 5, .066, .015, .7],
];

export default function make() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(S, S);
  const px = img.data;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const k = (y * S + x) * 4, g = 1 + (hash(x, y, 2) - 0.5) * 0.06;
    px[k] = BLUE[0] * g; px[k + 1] = BLUE[1] * g; px[k + 2] = BLUE[2] * g; px[k + 3] = 255;
  }
  // bake: paint every texel of a triangle from the 3D point it covers
  function bake(uv, pts, extra, shade) {
    const [a, b, c] = uv;
    const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(den) < 1e-6) return;
    const area = Math.abs(den);
    const lens = [Math.hypot(b[0] - c[0], b[1] - c[1]), Math.hypot(c[0] - a[0], c[1] - a[1]), Math.hypot(a[0] - b[0], a[1] - b[1])];
    for (const pad of [3, 0]) {
      const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]) - pad)), x1 = Math.min(S - 1, Math.ceil(Math.max(a[0], b[0], c[0]) + pad));
      const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]) - pad)), y1 = Math.min(S - 1, Math.ceil(Math.max(a[1], b[1], c[1]) + pad));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const X = x + 0.5, Y = y + 0.5;
        const l1 = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / den;
        const l2 = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / den;
        const l3 = 1 - l1 - l2;
        const out = Math.max(-l1 * area / lens[0], -l2 * area / lens[1], -l3 * area / lens[2]);
        if (out > (pad || 0.01)) continue;
        const p = V(0, 0, 0).addScaledVector(pts[0], l1).addScaledVector(pts[1], l2).addScaledVector(pts[2], l3);
        const e = extra[0] * l1 + extra[1] * l2 + extra[2] * l3;
        const col = shade(p, e, y * S + x, [X, Y]);
        const k = (y * S + x) * 4;
        px[k] = clamp(col[0], 0, 255); px[k + 1] = clamp(col[1], 0, 255); px[k + 2] = clamp(col[2], 0, 255);
        px[k + 3] = col[3] ?? 255;
      }
    }
  }
  const UV = (q) => [q[0] / S, 1 - q[1] / S];

  const tris = mass();
  const grit = makeGrit(tris);

  const ray = new THREE.Raycaster();
  const probe = new THREE.BufferGeometry().setFromPoints(tris.flatMap((t) => t.v.map((v) => v.p)));
  const probeMesh = new THREE.Mesh(probe, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const heightAt = (x, z) => {
    ray.set(V(x, 1, z), V(0, -1, 0));
    const hit = ray.intersectObject(probeMesh)[0];
    return hit ? hit.point.y : 0;
  };

  // smooth all over; only the underside keeps its own flat normal
  const normals = new Map();
  for (const t of tris) {
    if (t.part === "under") continue;
    const n = t.v[1].p.clone().sub(t.v[0].p).cross(t.v[2].p.clone().sub(t.v[0].p));
    for (const v of t.v) normals.set(v, (normals.get(v) ?? V(0, 0, 0)).add(n));
  }
  normals.forEach((n) => n.normalize());
  const DOWN = V(0, -1, 0);

  const paintSkin = (part) => (p, ao, seed) => {
    let c = plastic(p, seed);
    c = c.map((v) => v * lerp(1, ao, 0.6));
    const w = smooth(0.015, 0.06, p.y);
    const ang = Math.atan2((p.z - HOLE.z * w) / B, (p.x - HOLE.x * w) / A) * 180 / Math.PI
      + (noise(p.x * 30, p.y * 30, p.z * 30) - 0.5) * 7;
    let lit = 0;
    for (const [deg, width, hi, lo, k] of SHEEN) {
      const off = Math.abs(((ang - deg + 540) % 360) - 180);
      if (off > width * 3) continue;
      const span = smooth(lo - 0.006, lo + 0.014, p.y) * smooth(hi + 0.004, hi - 0.018, p.y);
      lit = Math.max(lit, Math.exp(-((off / width) ** 2)) * span * k);
    }
    c = mix(c, PALE, lit * 0.68);
    const hr = Math.hypot(p.x - HOLE.x, (p.z - HOLE.z) * 1.15);
    if (hr < 0.034) {
      c = mix(c, PALE, smooth(0.072, 0.080, p.y) * 0.22);
      if (part === "hole") c = mix(c, [15, 22, 28], smooth(0.076, 0.063, p.y) * 0.94);
    }
    c = scorch(c, p, seed);
    if (p.y < 0.013) {
      // grit, along the very foot
      c = mix(c, DIRT, smooth(0.007, 0.0005, p.y + (noise(p.x * 90, 3, p.z * 90) - 0.5) * 0.008) * 0.65 * (p.x < -0.09 ? 0.4 : 1));
      for (const g of grit) {
        const q = p.distanceTo(g.p);
        if (q < g.r * 1.7) {
          if (q < g.r) c = g.c.map((v) => v * (p.y > g.p.y ? 1.12 : 0.82) * (p.x < -0.085 ? 0.55 : 1));
          else if (p.y < g.p.y) c = c.map((v) => v * 0.8);
        }
      }
    }
    return c;
  };

  const pos = [], nor = [], uvs = [];
  const DISK = [184, 328], kd = 178 / 0.25;
  const diskUV = (v) => [DISK[0] + Math.cos(v.t) * v.r * kd, DISK[1] + Math.sin(v.t) * v.r * kd];
  const bottomUV = (v) => [388 + (v.p.x + A) / (2 * A) * 112, 200 + (v.p.z + B) / (2 * A) * 112];
  for (const t of tris) {
    const under = t.part === "under";
    const uv = t.v.map(under ? bottomUV : diskUV);
    bake(uv, t.v.map((v) => v.p), t.v.map((v) => v.ao),
      under ? (p, e, seed) => scorch(mix(plastic(p, seed), DIRT, 0.55 + (fbm(p, 60, 8) - 0.5) * 0.5), p, seed) : paintSkin(t.part));
    t.v.forEach((v, k) => {
      const n = under ? DOWN : normals.get(v);
      pos.push(v.p.x, v.p.y, v.p.z); nor.push(n.x, n.y, n.z); uvs.push(...UV(uv[k]));
    });
  }

  // ---------- the standing corner of the crate ----------
  const lpos = [], lnor = [], luv = [];
  const pushTri = (P, U) => {
    const n = P[1].clone().sub(P[0]).cross(P[2].clone().sub(P[0])).normalize();
    P.forEach((p, k) => { lpos.push(p.x, p.y, p.z); lnor.push(n.x, n.y, n.z); luv.push(...UV(U[k])); });
  };
  const sunk = (x, z, by) => V(x, heightAt(x, z) - by, z);

  // rim lines from the corner outwards: straight and crisp first, then drooping
  const corner = V(0.108, 0.111, -0.078);
  const wallA = [corner, V(0.052, 0.109, -0.079), V(0.008, 0.092, -0.073), sunk(-0.030, -0.052, 0.024)];
  const wallB = [corner, V(0.110, 0.108, -0.026), V(0.109, 0.088, 0.010), sunk(0.090, 0.042, 0.024)];
  const stretch = [1, 0.72, 0.52], squash = [1, 1, 0.9, 0.8];

  const lattice = (line, w) => {
    const foot = line.map((q, i) => (i === line.length - 1 ? q.clone() : sunk(q.x, q.z, 0.008)));
    // never let the bottom edge of the sheet hang above the blob
    for (let i = 0; i < line.length - 1; i++) for (const f of [0.33, 0.66]) {
      const m = foot[i].clone().lerp(foot[i + 1], f);
      const over = m.y - (heightAt(m.x, m.z) - 0.004);
      if (over > 0) { foot[i].y -= over; if (i < line.length - 2) foot[i + 1].y -= over; }
    }
    const u = [0];
    for (let i = 1; i < line.length; i++) u.push(u[i - 1] + line[i].distanceTo(line[i - 1]) * stretch[i - 1]);
    const k = 1200, u0 = 8 + w * 256, v0 = 8;
    const tUV = line.map((q, i) => [u0 + u[i] * k, v0]);
    const bUV = line.map((q, i) => [u0 + u[i] * k, v0 + (q.y - foot[i].y) * squash[i] * k]);
    const paint = (p, e, seed, at) => {
      const s = (at[0] - u0) / k, d = (at[1] - v0) / k;
      const pitch = 0.0232, half = 0.0083;
      const du = (((s - 0.011) % pitch) + pitch) % pitch - pitch / 2;
      const dv = (((d - 0.0125) % pitch) + pitch) % pitch - pitch / 2;
      const sd = Math.hypot(Math.max(Math.abs(du) - half + 0.0015, 0), Math.max(Math.abs(dv) - half + 0.0015, 0))
        - 0.0015 + Math.min(Math.max(Math.abs(du), Math.abs(dv)) - half + 0.0015, 0);
      const inGrid = s > 0.011 && d > 0.0125;
      let c = plastic(p, seed);
      if (inGrid) {
        // bars catch light on their top side and shade on their underside
        const edge = smooth(0.0034, 0.0005, sd);
        const downward = Math.abs(dv) > Math.abs(du);
        c = mix(c, PALE, edge * (downward && dv > 0 ? 0.6 : 0));
        c = c.map((x) => x * (1 - edge * (downward && dv < 0 ? 0.35 : !downward ? 0.18 : 0)));
      }
      c = c.map((x) => x * (1 - smooth(0.013, 0.007, d) * 0.22));
      c = scorch(c, p, seed);
      return [c[0], c[1], c[2], inGrid && sd < 0 ? 0 : 255];
    };
    for (let i = 0; i < line.length - 1; i++) {
      for (const [P, U] of [
        [[line[i], foot[i], line[i + 1]], [tUV[i], bUV[i], tUV[i + 1]]],
        [[line[i + 1], foot[i], foot[i + 1]], [tUV[i + 1], bUV[i], bUV[i + 1]]]]) {
        if (P[1].clone().sub(P[0]).cross(P[2].clone().sub(P[0])).lengthSq() < 1e-12) continue;
        bake(U, P, [1, 1, 1], paint);
        pushTri(P, U);
      }
    }
    return foot;
  };
  const footA = lattice(wallA, 0);
  lattice(wallB, 1);

  // the thick rim: a flat-topped beam, running round the corner
  const rim = [...wallA.slice(1).reverse(), ...wallB];
  const along = [0];
  for (let i = 1; i < rim.length; i++) along.push(along[i - 1] + rim[i].distanceTo(rim[i - 1]));
  const sections = rim.map((p, i) => {
    const d1 = i ? p.clone().sub(rim[i - 1]).normalize() : null;
    const d2 = i < rim.length - 1 ? rim[i + 1].clone().sub(p).normalize() : null;
    const t = (d1 && d2 ? d1.clone().add(d2) : (d1 || d2).clone()).normalize();
    const side = t.clone().cross(V(0, 1, 0)).normalize(), up = side.clone().cross(t).normalize();
    const miter = d1 && d2 ? 1 / Math.max(0.65, t.dot(d1)) : 1;
    return [[1, 0.5], [-1, 0.5], [0, -1]].map(([a, b]) =>
      p.clone().addScaledVector(side, a * 0.0068 * miter).addScaledVector(up, b * 0.0085));
  });
  const rimPaint = (p, e, seed) => scorch(mix(plastic(p, seed), PALE, e * 0.16).map((v) => v * (0.94 + 0.06 * e)), p, seed);
  const kr = 500 / along[along.length - 1];
  for (let i = 0; i < rim.length - 1; i++) for (let k = 0; k < 3; k++) {
    const a = sections[i][k], b = sections[i + 1][k], c = sections[i][(k + 1) % 3], d = sections[i + 1][(k + 1) % 3];
    const u0 = 6 + along[i] * kr, u1 = 6 + along[i + 1] * kr, v0 = 126 + k * 6, v1 = v0 + 6;
    const axis = rim[i].clone().add(rim[i + 1]).multiplyScalar(0.5);
    for (let [P, U] of [
      [[a, b, c], [[u0, v0], [u1, v0], [u0, v1]]],
      [[c, b, d], [[u0, v1], [u1, v0], [u1, v1]]]]) {
      const n = P[1].clone().sub(P[0]).cross(P[2].clone().sub(P[0])).normalize();
      if (n.dot(P[0].clone().add(P[1]).add(P[2]).divideScalar(3).sub(axis)) < 0) { P = [P[0], P[2], P[1]]; U = [U[0], U[2], U[1]]; }
      const up = P[1].clone().sub(P[0]).cross(P[2].clone().sub(P[0])).normalize().y;
      bake(U, P, [up, up, up], rimPaint);
      pushTri(P, U);
    }
  }

  // the corner post: two faces that stand proud and close against the walls
  const out = V(0.0058, 0, -0.0058);
  const hi = corner.clone().add(out), lo = footA[0].clone().add(out);
  const inA = V(-0.0135, 0, 0), inB = V(0, 0, 0.0135);
  for (const [w, x0, turn] of [[inA, 400, false], [inB, 440, true]]) {
    const q = [corner.clone().add(w), hi, footA[0].clone().add(w), lo];
    const u = [[x0, 150], [x0 + 24, 150], [x0, 196], [x0 + 24, 196]];
    for (let f of [[0, 1, 2], [2, 1, 3]]) {
      if (turn) f = [f[0], f[2], f[1]];
      const P = f.map((k) => q[k]), U = f.map((k) => u[k]);
      bake(U, P, [1, 1, 1], (p, e, seed, at) => {
        const edge = smooth(7, 0, x0 + 24 - at[0]);
        return mix(plastic(p, seed), PALE, edge * 0.3);
      });
      pushTri(P, U);
    }
  }

  ctx.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const geo = (p, n, u) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(u, 2));
    return g;
  };
  const skin = new THREE.MeshStandardMaterial({ map, roughness: 0.38, metalness: 0 });
  const sheet = new THREE.MeshStandardMaterial({ map, roughness: 0.42, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5 });
  const lump = new THREE.Mesh(geo(pos, nor, uvs), skin);
  lump.name = "lump";
  const crate = new THREE.Mesh(geo(lpos, lnor, luv), sheet);
  crate.name = "crate corner";
  const group = new THREE.Group();
  group.name = "melted plastic lump";
  group.add(lump, crate);
  return group;
}
