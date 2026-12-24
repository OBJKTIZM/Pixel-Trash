import * as THREE from "three";

// Teapot, built in millimetres (+X spout, -X handle, +Z front) and scaled to metres at the end.
const TAU = Math.PI * 2, DEG = Math.PI / 180;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

// Body profile [radius, height]: bare foot, full belly, shoulder, lid seat.
// The foot and the seat (under the lid) take 12 sides, the belly and shoulder 18.
const BODY = [[46, 0], [49, 10], [66, 25], [75, 41], [77.5, 57], [72, 75], [60, 90], [44, 102]];
const BODY_SIDES = [12, 12, 18, 18, 18, 18, 18, 12];
const LID_Y = 102, SIDES = 18;

// Texture regions [x, y, w, h] on the 512 canvas.
const R = {
  body: [0, 0, 512, 208], lid: [0, 212, 512, 104],
  spout: [0, 320, 200, 128], handle: [204, 320, 200, 128],
  foot: [408, 320, 96, 96], cap: [408, 420, 72, 72],
  inside: [0, 452, 96, 60], clay: [100, 452, 96, 60],
};
const uvAt = (r, u, v) => [(r[0] + 1 + u * (r[2] - 2)) / 512, 1 - (r[1] + r[3] - 1 - v * (r[3] - 2)) / 512];

// Cumulative length along a profile, for the v coordinate.
function arcs(p) {
  const a = [0];
  for (let i = 1; i < p.length; i++) a.push(a[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  return a;
}
const LID = [[45, 102], [43.5, 110], [10, 124], [16, 130.5], [17, 140], [11, 149.5]];
const BA = arcs(BODY), LA = arcs(LID);

class Geo {
  constructor() { this.g = [[], [], [], []]; }
  // Each corner is {p, n, t}. The winding is turned to agree with the normals.
  tri(a, b, c, m = 0) {
    const f = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
    const n = a.n.clone().add(b.n).add(c.n);
    this.g[m].push(a, ...(f.dot(n) < 0 ? [c, b] : [b, c]));
  }
  flat(a, b, c, uva, uvb, uvc, out, m = 0) {
    const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    if (n.dot(out) < 0) n.negate();
    this.tri({ p: a, n, t: uva }, { p: b, n, t: uvb }, { p: c, n, t: uvc }, m);
  }
  build(mats, drop = 0) {
    const pos = [], nor = [], uv = [], geo = new THREE.BufferGeometry();
    let start = 0;
    this.g.forEach((list, m) => {
      for (const v of list) {
        pos.push(v.p.x / 1000, (v.p.y - drop) / 1000, v.p.z / 1000);
        nor.push(v.n.x, v.n.y, v.n.z);
        uv.push(...v.t);
      }
      if (list.length) geo.addGroup(start, list.length, m);
      start += list.length;
    });
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return new THREE.Mesh(geo, mats);
  }
}

// Join two rings (arrays of corners, each with an angle .a, last repeating the first).
function zip(G, lo, hi, m = 0) {
  let i = 0, j = 0;
  while (i < lo.length - 1 || j < hi.length - 1) {
    const stepLo = j >= hi.length - 1 || (i < lo.length - 1 && lo[i + 1].a <= hi[j + 1].a);
    if (stepLo) { G.tri(lo[i], lo[i + 1], hi[j], m); i++; }
    else { G.tri(lo[i], hi[j + 1], hi[j], m); j++; }
  }
}

const segNormal = (a, b) => { const dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy); return [dy / l, -dr / l]; };
function ring(r, y, nr, ny, n, region, v) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU - Math.PI, c = Math.cos(a), s = Math.sin(a);
    out.push({ a, p: V(r * c, y, r * s), n: V(nr * c, ny, nr * s).normalize(), t: uvAt(region, i / n, v) });
  }
  return out;
}
// One band of a turned profile; ends listed in `hard` keep a sharp edge.
function band(P, A, k, hard, region, sides) {
  return [k, k + 1].map((i, e) => {
    let [nr, ny] = segNormal(P[k], P[k + 1]);
    const other = e ? k + 1 : k - 1;
    if (!hard.includes(i) && other >= 0 && other < P.length - 1) {
      const [mr, my] = segNormal(P[other], P[other + 1]); nr += mr; ny += my;
    }
    return ring(P[i][0], P[i][1], nr, ny, sides[e], region, A[i] / A[A.length - 1]);
  });
}
// Flat polygon without a centre point, uv laid out from above.
function disc(G, r, y, n, up, region, m) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU - Math.PI;
    pts.push({ p: V(r * Math.cos(a), y, r * Math.sin(a)), n: V(0, up, 0), t: uvAt(region, 0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a)) });
  }
  for (let i = 1; i < n - 1; i++) G.tri(pts[0], pts[i], pts[i + 1], m);
}

// Radius of the faceted body at a height and angle (the lesser side count, to be safe).
function bodyRadius(y, a) {
  let k = 1; while (k < BODY.length - 1 && y > BODY[k][1]) k++;
  const t = clamp((y - BODY[k - 1][1]) / (BODY[k][1] - BODY[k - 1][1]));
  const n = Math.min(BODY_SIDES[k - 1], BODY_SIDES[k]);
  const step = TAU / n, d = ((a % step) + step) % step - step / 2;
  return (lerp(BODY[k - 1][0], BODY[k][0], t) * Math.cos(step / 2)) / Math.cos(d);
}
const inBody = (p) => Math.hypot(p.x, p.z) < bodyRadius(p.y, Math.atan2(p.z, p.x));
// Turn a joint's shading most of the way to the body's, so the clay seems to flow from it.
function blend(c, amount) {
  let k = 1; while (k < BODY.length - 1 && c.p.y > BODY[k][1]) k++;
  const [nr, ny] = segNormal(BODY[k - 1], BODY[k]), a = Math.atan2(c.p.z, c.p.x);
  c.n = c.n.clone().lerp(V(nr * Math.cos(a), ny, nr * Math.sin(a)), amount).normalize();
}
// Slide a tube's end corner along the tube until it just sinks into the body.
function seat(p, dir) {
  let lo = -40, hi = 45; // along dir (which points into the body)
  for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (inBody(p.clone().addScaledVector(dir, mid))) hi = mid; else lo = mid; }
  return p.clone().addScaledVector(dir, hi + 2);
}

const bez = (P, t) => {
  const u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return V(P.reduce((s, p, i) => s + p[0] * w[i], 0), P.reduce((s, p, i) => s + p[1] * w[i], 0), 0);
};
const SPOUT = [[66, 42], [104, 50], [87, 96], [112, 108]];
const HANDLE = [[-64, 86], [-112, 123], [-140, 48], [-66, 32]];
const frame = (P, t) => {
  const T = bez(P, Math.min(1, t + 0.01)).sub(bez(P, Math.max(0, t - 0.01))).normalize();
  return { c: bez(P, t), T, N: V(-T.y, T.x, 0) };
};
const SPOUT_AT = [[0, 22, 21], [0.35, 13, 13], [0.7, 9.5, 10], [1, 8.6, 9]]; // t, radius in plane, radius across

function evenTurns(P, n) {
  const sum = [0];
  let last = frame(P, 0).T, at = bez(P, 0);
  for (let i = 1; i <= 100; i++) {
    const t = i / 100, T = frame(P, t).T, p = bez(P, t);
    sum.push(sum[i - 1] + last.angleTo(T) / 4 + p.distanceTo(at) / 170); // half by turning, half by length
    last = T; at = p;
  }
  return [...Array(n + 1).keys()].map((k) => (k === n ? 1 : sum.findIndex((v) => v >= (k / n) * sum[100] - 1e-9) / 100));
}
function tube(P, stations, sides, turn, region) {
  return stations.map(([t, ra, rb]) => {
    const { c, N, T } = frame(P, t), out = [];
    for (let i = 0; i <= sides; i++) {
      const phi = turn + (i / sides) * TAU, co = Math.cos(phi), si = Math.sin(phi);
      out.push({
        a: i / sides, T,
        p: c.clone().addScaledVector(N, co * ra).add(V(0, 0, si * rb)),
        n: N.clone().multiplyScalar(co / ra).add(V(0, 0, si / rb)).normalize(),
        t: uvAt(region, i / sides, t),
      });
    }
    return out;
  });
}

// ---------- texture ----------
const hash = (x, y, z) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t), a = f(x - X), b = f(y - Y), c = f(z - Z);
  const l = (dy, dz) => lerp(hash(X, Y + dy, Z + dz), hash(X + 1, Y + dy, Z + dz), a);
  return lerp(lerp(l(0, 0), l(1, 0), b), lerp(l(0, 1), l(1, 1), b), c);
}
const fbm = (x, y, z) => (noise(x, y, z) * 4 + noise(x * 2.1, y * 2.1, z * 2.1) * 2 + noise(x * 4.3, y * 4.3, z * 4.3)) / 7;

const GLAZE = [61, 42, 32], CLAY = [158, 126, 94], PALE = [180, 156, 126];
const TEA = [132, 106, 74], TEA_DARK = [100, 78, 52], DUST = [134, 124, 111];
const mix = (c, d, a) => { c[0] += (d[0] - c[0]) * a; c[1] += (d[1] - c[1]) * a; c[2] += (d[2] - c[2]) * a; };

function glazeAt(p) {
  const c = GLAZE.slice();
  const k = 1 + (fbm(p.x / 30, p.y / 30, p.z / 30) - 0.5) * 0.16; // barely uneven, the same every way
  return c.map((v) => v * k);
}
const grain = (c, p, amt) => {
  const g = 1 + (noise(p.x / 1.7, p.y / 1.7, p.z / 1.7) - 0.5) * amt;
  c[0] *= g; c[1] *= g; c[2] *= g;
};
// A dried run: centre wanders a little, soft at both ends, ragged sides.
function run(off, y, p, x0, half, top, bottom, k) {
  if (y > top + 6 || y < bottom - 6) return 0;
  const x = off - x0 - (noise(y / 13, k, 3) - 0.5) * 7;
  const w = half * (0.7 + 0.6 * noise(y / 9, k, 7));
  const d = Math.abs(x) / w + (fbm(p.x / 4, p.y / 6, p.z / 4) - 0.5) * 1.5;
  return (1 - ss(0.45, 1.25, d)) * ss(bottom - 4, bottom + 12, y) * (1 - ss(top - 6, top + 5, y));
}

function paintBody(u, v) {
  const s = v * BA[BA.length - 1];
  let i = 1; while (i < BA.length - 1 && BA[i] < s) i++;
  const t = (s - BA[i - 1]) / (BA[i] - BA[i - 1]);
  const r = lerp(BODY[i - 1][0], BODY[i][0], t), y = lerp(BODY[i - 1][1], BODY[i][1], t);
  const a = u * TAU - Math.PI, p = V(r * Math.cos(a), y, r * Math.sin(a));
  const c = glazeAt(p);

  // glaze edge: thick and dark, ending raggedly above the bare foot
  const edge = 10.5 + (fbm(p.x / 15, 2, p.z / 15) - 0.5) * 8;
  const bare = 1 - ss(edge - 0.6, edge + 0.6, y);
  mix(c, [36, 24, 18], (1 - ss(edge + 0.5, edge + 6, y)) * 0.5);
  if (bare > 0) {
    const k = CLAY.slice();
    mix(k, [132, 98, 70], clamp((fbm(p.x / 20, p.y / 8, p.z / 20) - 0.45) * 2));
    mix(k, [112, 84, 62], (1 - ss(0, 5, y)) * 0.55);
    mix(c, k, bare);
  }

  // tea, under the spout only: a wash below the join and a few dried runs
  const off = a * 72;
  if (Math.abs(off) < 60) {
    const n = fbm(p.x / 9, p.y / 9, p.z / 9), m = fbm(p.x / 3, p.y / 3, p.z / 3);
    const wash = (1 - ss(8, 33, Math.abs(off - 7) + (n - 0.5) * 30)) * (1 - ss(25, 36, y)) * ss(0, 16, y + (n - 0.5) * 20);
    mix(c, TEA, clamp(wash * (0.25 + 0.55 * m)));
    // the dried film collects round the lower half of the spout's root
    const from = Math.hypot(p.x - 72, p.y - 40, p.z) + (n - 0.5) * 22 + (m - 0.5) * 8;
    mix(c, TEA, (1 - ss(22, 41, from)) * (1 - ss(36, 50, y)) * (0.35 + 0.5 * m));
    const f = Math.max(
      run(off, y, p, 3, 7, 40, 2, 1),
      run(off, y, p, 21, 5, 50, 4, 2),
      run(off, y, p, -17, 4, 40, 12, 3) * 0.85);
    mix(c, bare > 0.5 ? TEA_DARK : TEA, clamp(f * (0.75 + 0.4 * m)));
    mix(c, TEA_DARK, clamp(f * (1 - f) * 2.2) * 0.5);
  }

  // dust settled on the shoulder
  const n = fbm(p.x / 24, p.y / 17, p.z / 24), m = fbm(p.x / 5, p.y / 5, p.z / 5);
  const lie = ss(67, 89, y + (n - 0.5) * 28 + (m - 0.5) * 12);
  mix(c, DUST, clamp(lie * (0.16 + 0.42 * n + (m - 0.5) * 0.45)) * (1 - ss(100, 102, y) * 0.5));

  grain(c, p, bare > 0.5 ? 0.2 : 0.11);
  return c;
}

function paintLid(u, v) {
  const s = v * LA[LA.length - 1];
  let i = 1; while (i < LA.length - 1 && LA[i] < s) i++;
  const t = (s - LA[i - 1]) / (LA[i] - LA[i - 1]);
  const r = lerp(LID[i - 1][0], LID[i][0], t), y = lerp(LID[i - 1][1], LID[i][1], t);
  const a = u * TAU - Math.PI, p = V(r * Math.cos(a), y, r * Math.sin(a));
  const c = glazeAt(p);
  mix(c, [30, 21, 16], (1 - ss(102.5, 105, y)) * 0.6);          // shadow line at the seat
  mix(c, [94, 67, 48], Math.max(0, 1 - Math.abs(y - 110) / 2.5) * 0.45); // glaze a little thin on the edge
  const h = Math.hypot(p.x - 17 * Math.cos(55 * DEG), p.z - 17 * Math.sin(55 * DEG)); // steam hole
  if (y < 126) {
    mix(c, [100, 76, 58], Math.max(0, 1 - Math.abs(h - 3.6) / 1.4) * 0.55);
    mix(c, [14, 9, 7], 1 - ss(2.2, 3.2, h));
  }
  grain(c, p, 0.11);
  // the bite: bare clay inside a clean curve from the edge
  const x = ((a / DEG - 80) * DEG * 44) / 11.6;
  const q = y < 110 ? Math.hypot(x, (110 - y) / 7.3) : Math.hypot(x, (y - 110) / 2);
  if (q < 1.1) {
    const k = [164, 140, 112];
    mix(k, [146, 123, 98], clamp((fbm(p.x / 4, p.y / 4, p.z / 4) - 0.4) * 1.6));
    mix(k, [96, 73, 54], ss(107.5, 111.5, y) * 0.75); // shaded under the broken lip of glaze
    grain(k, p, 0.12);
    mix(c, k, 1 - ss(0.94, 1.04, q));
  }
  return c;
}

function paintSpout(u, v) {
  const phi = Math.PI + u * TAU, k = SPOUT_AT;
  let i = 1; while (i < k.length - 1 && k[i][0] < v) i++;
  const t = (v - k[i - 1][0]) / (k[i][0] - k[i - 1][0]);
  const ra = lerp(k[i - 1][1], k[i][1], t), rb = lerp(k[i - 1][2], k[i][2], t);
  const f = frame(SPOUT, v);
  const p = f.c.clone().addScaledVector(f.N, Math.cos(phi) * ra).add(V(0, 0, Math.sin(phi) * rb));
  const c = glazeAt(p);
  // tea: from the lip down the underside, wandering round both flanks
  const around = Math.abs(((u + 0.5) % 1) - 0.5) * TAU; // 0 underneath, PI on top
  const n = fbm(u * 9, v * 5, 8), m = fbm(u * 24, v * 15, 3);
  const d = around + (n - 0.5) * 2.6 + (m - 0.5) * 1.1;
  const under = 1 - ss(0.7, 1.8, d);
  mix(c, TEA, clamp(under * (0.5 + 0.55 * m)));
  mix(c, TEA_DARK, clamp(under * (1 - under) * 2.4) * 0.45);
  mix(c, TEA_DARK, under * ss(0.5, 0.74, fbm(u * 15, v * 6, 6)) * 0.4);
  // drips that started at the lip on the sides
  const lip = ss(0.62, 1, v + (n - 0.5) * 0.5) * (1 - ss(1.3, 2.5, d));
  mix(c, TEA, lip * (0.45 + 0.4 * m));
  grain(c, p, 0.11);
  return c;
}

function paintHandle(u, v) {
  const f = frame(HANDLE, v), phi = u * TAU;
  const p = f.c.clone().addScaledVector(f.N, Math.cos(phi) * 7).add(V(0, 0, Math.sin(phi) * 11));
  const c = glazeAt(p);
  const n = fbm(p.x / 16, p.y / 16, p.z / 16);
  mix(c, DUST, (1 - ss(0.04, 0.34, v + (n - 0.5) * 0.25)) * (0.14 + 0.36 * n)); // the shoulder's dust runs on to the root
  grain(c, p, 0.11);
  return c;
}

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 512;
  const ctx = cv.getContext("2d");
  const img = ctx.createImageData(512, 512), D = img.data;
  for (let i = 0; i < D.length; i += 4) D.set([...GLAZE, 255], i);
  const fill = ([x0, y0, w, h], fn) => {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
      const u = clamp((x + 0.5 - x0 - 1) / (w - 2)), v = clamp((y0 + h - 1 - (y + 0.5)) / (h - 2));
      const c = fn(u, v), i = (y * 512 + x) * 4;
      D[i] = c[0]; D[i + 1] = c[1]; D[i + 2] = c[2];
    }
  };
  fill(R.body, paintBody);
  fill(R.lid, paintLid);
  fill(R.spout, paintSpout);
  fill(R.handle, paintHandle);
  fill(R.foot, (u, v) => {
    const p = V(u * 96, 0, v * 96), c = CLAY.slice();
    mix(c, [128, 96, 68], clamp((fbm(u * 5, 1, v * 5) - 0.4) * 2));
    mix(c, [112, 82, 58], Math.max(0, 1 - Math.abs(Math.hypot(u - 0.5, v - 0.5) - 0.33) / 0.04) * 0.6);
    grain(c, p, 0.2);
    return c;
  });
  fill(R.cap, (u, v) => {
    const p = V(u * 22, 150, v * 22), c = glazeAt(p);
    grain(c, p, 0.11);
    return c;
  });
  fill(R.inside, (u, v) => { const c = [44, 30, 23]; mix(c, [70, 50, 36], clamp((fbm(u * 5, v * 3, 2) - 0.45) * 2.5)); grain(c, V(u * 96, 0, v * 60), 0.14); return c; });
  fill(R.clay, (u, v) => { const c = PALE.slice(); mix(c, [166, 141, 112], clamp((fbm(u * 4, v * 3, 4) - 0.4) * 1.6)); grain(c, V(u * 96, 0, v * 60), 0.12); return c; });
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------- the pot ----------
export default function make() {
  const map = makeTexture();
  const mats = [["glaze", 0.3], ["clay", 0.92], ["dust thin", 0.335], ["dust", 0.43]].map(([name, roughness]) =>
    Object.assign(new THREE.MeshStandardMaterial({ map, roughness, metalness: 0 }), { name }));

  // body
  const B = new Geo();
  for (let k = 0; k < BODY.length - 1; k++) {
    const [lo, hi] = band(BODY, BA, k, [0, 1, 7], R.body, [BODY_SIDES[k], BODY_SIDES[k + 1]]);
    zip(B, lo, hi, k === 0 ? 1 : k === 5 ? 2 : k === 6 ? 3 : 0); // foot bare, shoulder duller in two soft steps
  }
  disc(B, BODY[0][0], 0, 12, -1, R.foot, 1);
  // lid seat and the hollow inside
  {
    const up = V(0, 1, 0);
    const at = (r, a, y, t, n) => ({ a, p: V(r * Math.cos(a), y, r * Math.sin(a)), n: n || V(-Math.cos(a), 0.45, -Math.sin(a)).normalize(), t });
    const rimO = [], rimI = [], wall = [];
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * TAU - Math.PI;
      rimO.push(at(44, a, LID_Y, uvAt(R.clay, i / 12, 1), up));
    }
    for (let i = 0; i <= 6; i++) {
      const a = (i / 6) * TAU - Math.PI;
      rimI.push(at(39, a, LID_Y, uvAt(R.clay, i / 6, 0.4), up));
      wall.push(at(39, a, LID_Y, uvAt(R.inside, i / 6, 1)));
    }
    zip(B, rimO, rimI, 1);
    const tip = { a: Math.PI, p: V(0, 9, 0), n: up, t: uvAt(R.inside, 0.5, 0) };
    for (let i = 0; i < 6; i++) B.tri(wall[i], wall[i + 1], tip, 0);
  }
  // spout: a gentle S, broken off at the tip
  {
    const rings = tube(SPOUT, SPOUT_AT, 8, Math.PI, R.spout);
    const dir = frame(SPOUT, 0).T.clone().negate();
    for (const c of rings[0]) { c.p = seat(c.p, dir); blend(c, 0.75); }
    const last = rings[rings.length - 1], jag = [5, 1.5, -2, 0.5, 2.5, -1.5, -5, -1];
    last.forEach((c, i) => c.p.addScaledVector(c.T, jag[i % 8]));
    for (let k = 0; k < rings.length - 1; k++) zip(B, rings[k], rings[k + 1], 0);
    const { c, T } = frame(SPOUT, 1);
    // the broken wall: from the eight jagged corners in to a four-sided bore
    const inner = [0, 2, 4, 6, 8].map((i) => {
      const q = last[i % 8], along = q.p.clone().sub(c).dot(T);
      const radial = q.p.clone().sub(c).addScaledVector(T, -along);
      return c.clone().addScaledVector(radial, 0.55).addScaledVector(T, along - 1.5);
    });
    const out = (i) => ({ a: i / 8, p: last[i].p, n: T, t: uvAt(R.clay, i / 8, 1) });
    const hole = (i) => ({ a: i / 4, p: inner[i], n: T, t: uvAt(R.clay, i / 4, 0.3) });
    zip(B, [...Array(9).keys()].map(out), [...Array(5).keys()].map(hole), 1);
    for (let i = 1; i < 3; i++) B.flat(inner[0], inner[i], inner[i + 1], uvAt(R.inside, 0.2, 0.1), uvAt(R.inside, 0.3, 0.2), uvAt(R.inside, 0.4, 0.1), T, 0);
  }
  // loop handle, flaring where it joins
  {
    const radii = [[12, 16], [8.6, 13], [7.2, 11.5], [6.8, 11], [6.8, 11], [6.8, 11], [7.2, 11.5], [8.6, 13], [11.5, 16]];
    const st = evenTurns(HANDLE, radii.length - 1).map((t, i) => [t, ...radii[i]]);
    const rings = tube(HANDLE, st, 5, 0, R.handle);
    for (const c of rings[0]) { c.p = seat(c.p, frame(HANDLE, 0).T.clone().negate()); blend(c, 0.75); }
    for (const c of rings[rings.length - 1]) { c.p = seat(c.p, frame(HANDLE, 1).T.clone()); blend(c, 0.75); }
    for (let k = 0; k < rings.length - 1; k++) zip(B, rings[k], rings[k + 1], 0);
  }
  const body = B.build(mats);
  body.name = "body";

  // lid, with a curved bite out of its edge
  const L = new Geo();
  {
    disc(L, 45, LID_Y, SIDES, -1, R.inside, 1);
    const [e0, e1] = band(LID, LA, 0, [0], R.lid, [SIDES, SIDES]);
    let [lo, hi] = band(LID, LA, 1, [2], R.lid, [SIDES, 10]);
    const CH = 12; // the chipped side: front
    const mixC = (a, b, t) => ({ a: lerp(a.a, b.a, t), p: a.p.clone().lerp(b.p, t), n: a.n.clone().lerp(b.n, t).normalize(), t: [lerp(a.t[0], b.t[0], t), lerp(a.t[1], b.t[1], t)] });
    // a point on the edge face, along segment i and up it
    const edge = (i, along, up) => mixC(mixC(e0[i], e0[i + 1], along), mixC(e1[i], e1[i + 1], along), up);
    // a scoop 1.4 facets wide, centred on a corner of the edge; the paint rounds its outline
    const P1 = edge(CH, 0.3, 1), Qa = edge(CH, 0.62, 0.24), Qb = edge(CH + 1, 0.38, 0.24), P2 = edge(CH + 1, 0.7, 1);
    for (let i = 0; i < SIDES; i++) {
      const j = i + 1;
      if (i === CH) {
        const low = e0[j];
        const rim = [e0[j + 1], e1[j + 1], P2, Qb, Qa, P1, e1[i], e0[i]];
        for (let n = 0; n < rim.length - 1; n++) L.tri(low, rim[n], rim[n + 1]);
      } else if (i !== CH + 1) { L.tri(e0[i], e0[j], e1[j]); L.tri(e0[i], e1[j], e1[i]); }
    }
    // the dome gives way a little too: its corner there moves in to the back of the bite
    const near = hi.reduce((a, b) => (Math.abs(b.a - lo[CH + 1].a) < Math.abs(a.a - lo[CH + 1].a) ? b : a));
    const D = { ...mixC(lo[CH + 1], near, 0.13), a: lo[CH + 1].a };
    const corner = lo[CH], next = lo[CH + 2];
    lo = lo.slice();
    lo[CH + 1] = D;
    zip(L, lo, hi);
    L.tri(corner, P1, D); L.tri(D, P2, next);
    // one shared normal, so the broken face reads as a single clean scoop
    const out = D.p.clone().setY(0).normalize().add(V(0, 0.9, 0)).normalize();
    const arc = [P1, Qa, Qb, P2];
    const chip = (c) => ({ p: c.p, n: out, t: c.t }); // same texels as the paint round it
    for (let n = 0; n < 3; n++) L.tri(chip(D), chip(arc[n]), chip(arc[n + 1]));
    // the knob: a soft button
    for (let k = 2; k < LID.length - 1; k++) { [lo, hi] = band(LID, LA, k, [2], R.lid, [10, 10]); zip(L, lo, hi); }
    const top = hi.slice(0, 10).map((c) => ({ ...c, t: uvAt(R.cap, 0.5 + 0.5 * Math.cos(c.a), 0.5 + 0.5 * Math.sin(c.a)) }));
    for (let i = 1; i < 9; i++) L.tri(top[0], top[i], top[i + 1]);
  }
  const lid = L.build(mats, LID_Y);
  lid.name = "lid";
  lid.position.y = LID_Y / 1000;

  // centre the whole pot over the origin
  const group = new THREE.Group();
  group.name = "teapot";
  group.add(body, lid);
  body.geometry.computeBoundingBox();
  const bb = body.geometry.boundingBox, shift = -(bb.min.x + bb.max.x) / 2;
  body.geometry.translate(shift, 0, 0);
  lid.position.x = shift;
  return group;
}
