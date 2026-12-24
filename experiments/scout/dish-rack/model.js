// Wire dish rack, 430 x 320 x 130 mm, plastic-coated thick wire, found as junk.
// Every wire is a mitred 3-sided tube; one canvas texture, painted in 3D so
// rust and scale run across joints without seams.
import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------- noise ----------
function hash(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return L(
    L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v),
    L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
// noise at a frequency per metre, three octaves, 0..1
const fbm = (p, f, seed = 0) =>
  (noise(p.x * f + seed, p.y * f, p.z * f) * 4 +
   noise(p.x * f * 2.3, p.y * f * 2.3 + seed, p.z * f * 2.3) * 2 +
   noise(p.x * f * 5.1, p.y * f * 5.1, p.z * f * 5.1 + seed)) / 7;

// ---------- layout (metres) ----------
const RIM_R = 0.0068, BOT_R = 0.0056, WIRE_R = 0.0043, LOOP_R = 0.0052, MID_R = 0.0040;
const HX = 0.215 - RIM_R, HZ = 0.160 - RIM_R, TOP = 0.123 - RIM_R * 0.87, RC = 0.034;
const BX = 0.198, BZ = 0.143, LOW = 0.022, MID = (LOW + TOP) / 2;
// plate loops: eleven, standing across the rack on two rails
const LOOPS = 11, FIRST_X = -0.174, PITCH = 0.028, LOOP_H = 0.095, FOOT_W = 0.048, HEAD_W = 0.035;

function build() {
  const wires = [];   // { pts, r, closed, up, bottom, rail }
  const bends = [];   // { p, R, only }  places where the coating has split
  const wire = (pts, r, opt = {}) => {
    const w = { pts, r, closed: false, up: null, ...opt };
    wires.push(w);
    return w;
  };

  // top rim: a rounded rectangle, three points to a corner
  const rim = [];
  [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]].forEach(([sx, sz, a0]) => {
    for (let k = 0; k <= 2; k++) {
      const a = THREE.MathUtils.degToRad(a0 + 45 * k);
      rim.push(V(sx * (HX - RC) + Math.cos(a) * RC, TOP, sz * (HZ - RC) + Math.sin(a) * RC));
    }
  });
  wire(rim, RIM_R, { closed: true, up: V(1, 0, 1) });

  // bottom frame, and a second wire halfway up the walls
  const square = (x, y, z) => [V(x, y, z), V(-x, y, z), V(-x, y, -z), V(x, y, -z)];
  wire(square(BX, LOW, BZ), BOT_R, { closed: true, up: V(0, 1, 0), bottom: true });
  wire(square(0.1955, MID, 0.142), MID_R, { closed: true, up: V(0, 1, 0) });

  // uprights: the four corners, every 70 mm on the long sides, two on each end
  const cut = RC * (1 - Math.SQRT1_2);
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    wire([V(sx * BX, LOW + 0.001, sz * BZ), V(sx * (HX - cut - 0.0008), TOP - 0.001, sz * (HZ - cut - 0.0008))],
      WIRE_R, { up: V(-sx, 0, -sz) });
  }
  for (const x of [-0.14, -0.07, 0, 0.07, 0.14]) for (const sz of [1, -1]) {
    wire([V(x, LOW + 0.0005, sz * BZ), V(x, TOP - 0.001, sz * (HZ - 0.001))], WIRE_R, { up: V(0, 0, -sz) });
  }
  for (const s of [1, -1]) for (const e of [1, -1]) {
    wire([V(e * BX, LOW + 0.001, s * FOOT_W), V(e * (HX - 0.001), TOP - 0.001, s * FOOT_W)], WIRE_R, { up: V(-e, 0, 0) });
  }

  // bottom wires: two rails that carry the loops, three cross wires
  const rails = [1, -1].map((s) =>
    wire([V(-BX, LOW + 0.0012, s * FOOT_W), V(BX, LOW + 0.0012, s * FOOT_W)], WIRE_R, { up: V(0, -1, 0), bottom: true, rail: true }));
  for (const x of [-0.07, 0, 0.07]) {
    wire([V(x, LOW - 0.003, -BZ), V(x, LOW - 0.003, BZ)], WIRE_R, { up: V(0, -1, 0), bottom: true });
  }

  // plate loops; three at one end are pushed down to about 20 degrees
  const bent = { 8: [66, 0.014], 9: [70, -0.002], 10: [73, -0.016] };
  for (let i = 0; i < LOOPS; i++) {
    const x = FIRST_X + i * PITCH, y0 = LOW + 0.001, yt = y0 + LOOP_H;
    let pts = [V(x, y0, -FOOT_W), V(x, yt, -HEAD_W), V(x, yt, HEAD_W), V(x, y0, FOOT_W)];
    let up = V(1, 0, 0);
    if (bent[i]) {
      const [deg, skew] = bent[i];
      const q = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -THREE.MathUtils.degToRad(deg));
      const pivot = V(x, y0, 0);
      pts = pts.map((p) => {
        const o = p.clone().sub(pivot);
        o.z += skew * (p.y - y0) / LOOP_H;
        return o.applyQuaternion(q).add(pivot);
      });
      up.applyQuaternion(q);
    }
    pts.forEach((p) => { p.x = -p.x; });   // so the bent ones are at the -X end, where they show
    up.x = -up.x;
    const loop = wire(pts, LOOP_R, { up });
    if (bent[i]) {
      for (const [e, to] of [[0, 1], [3, 2]]) {
        const along = pts[to].clone().sub(pts[e]).normalize();
        bends.push({ p: pts[e].clone().addScaledVector(along, 0.010), R: 0.027, only: (w) => w === loop || rails.includes(w) });
      }
    }
  }

  // corner bends
  [[1, 1, 0.042], [-1, 1, 0.033], [-1, -1, 0.026], [1, -1, 0.030]].forEach(([sx, sz, R]) => {
    bends.push({ p: V(sx * (HX - cut), TOP, sz * (HZ - cut)), R });
  });
  bends.push({ p: V(BX, LOW - 0.004, BZ), R: 0.050 });   // where the foot broke off
  bends.push({ p: V(-BX, LOW, BZ), R: 0.021 }, { p: V(-BX, LOW, -BZ), R: 0.026 }, { p: V(BX, LOW, -BZ), R: 0.020 });
  return { wires, bends };
}

// ---------- tubes ----------
// returns faces: { q: [a0, a1, b1, b0] points, nq: normals, T, start }
function tube(wire, faces) {
  const { pts, r, closed, up } = wire;
  const n = pts.length, segs = closed ? n : n - 1;
  const dir = [];
  for (let i = 0; i < segs; i++) dir.push(pts[(i + 1) % n].clone().sub(pts[i]).normalize());
  const planeN = (i) => {
    const a = closed ? dir[(i - 1 + segs) % segs] : dir[Math.max(0, i - 1)];
    const b = closed ? dir[i % segs] : dir[Math.min(segs - 1, i)];
    return a.clone().add(b).normalize();
  };
  const T0 = dir[0];
  const N = up.clone().addScaledVector(T0, -up.dot(T0)).normalize();
  const B = T0.clone().cross(N);
  const onto = (p, along, at, pn) => p.clone().addScaledVector(along, at.clone().sub(p).dot(pn) / along.dot(pn));
  let ring = [0, 1, 2].map((k) => {
    const a = (k / 3) * Math.PI * 2;
    const p = pts[0].clone().addScaledVector(N, Math.cos(a) * r).addScaledVector(B, Math.sin(a) * r);
    return onto(p, T0, pts[0], planeN(0));
  });
  const first = ring;
  const nor = (p, c) => p.clone().sub(c).normalize();
  for (let i = 0; i < segs; i++) {
    const j = (i + 1) % n;
    const next = closed && i === segs - 1 ? first : ring.map((p) => onto(p, dir[i], pts[j], planeN(i + 1)));
    for (let k = 0; k < 3; k++) {
      const l = (k + 1) % 3;
      faces.push({
        q: [ring[k], ring[l], next[l], next[k]],
        nq: [nor(ring[k], pts[i]), nor(ring[l], pts[i]), nor(next[l], pts[j]), nor(next[k], pts[j])],
        T: dir[i], start: pts[i], wire,
      });
    }
    ring = next;
  }
}

// ---------- paint ----------
function paint(p, nrm, wire, bends, gx, gy) {
  const mix = (c, d, t) => { c[0] += (d[0] - c[0]) * t; c[1] += (d[1] - c[1]) * t; c[2] += (d[2] - c[2]) * t; };
  // off-white coating: slow unevenness, fine grain
  const slow = fbm(p, 22, 3) - 0.5, yellow = smooth(0.45, 0.75, fbm(p, 14, 11));
  const c = [198, 194, 180];
  mix(c, [192, 180, 148], yellow * 0.45);
  const g = 1 + slow * 0.11 + (noise(gx * 0.55, gy * 0.55, 7) - 0.5) * 0.065;
  c[0] *= g; c[1] *= g; c[2] *= g;

  const rag = fbm(p, 130, 21) - 0.5, fine = noise(p.x * 620, p.y * 620, p.z * 620);

  // brown scale: a ragged band over the bottom wires and a little way up
  const h = 0.0244 + (fbm(p, 38, 5) - 0.5) * 0.030 + rag * 0.012;
  const sc = wire.bottom ? smooth(-0.004, 0.004, h - p.y - nrm.y * 0.0025) : 0;
  if (sc > 0) {
    const tone = fbm(p, 95, 9);
    const crust = [126, 102, 74];
    mix(crust, [89, 66, 47], smooth(0.42, 0.66, tone));
    mix(crust, [152, 134, 104], smooth(0.56, 0.3, tone) * 0.7);
    if (fine > 0.73) mix(crust, [70, 52, 39], 0.45);
    mix(c, crust, sc * (0.76 + 0.2 * smooth(0.3, 0.65, fbm(p, 55, 31))));
  }
  // faint tide above the scale
  if (wire.bottom) mix(c, [146, 123, 88], smooth(0.016, 0, p.y - h) * (1 - sc) * 0.35);

  // split coating at the bends: bare rusty wire, lifted lip, brown bleed
  let m = -1, run = 0;
  for (const b of bends) {
    if (b.only && !b.only(wire)) continue;
    const dx = p.x - b.p.x, dy = p.y - b.p.y, dz = p.z - b.p.z;
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d < b.R * 2.2) m = Math.max(m, 1 - d / (b.R * 0.9) + rag * 1.45 + (fbm(p, 330, 2) - 0.5) * 0.3);
    const flat = Math.hypot(dx, dz), len = b.R * (1.4 + 1.6 * noise(p.x * 210, 4, p.z * 210));
    if (dy < 0 && -dy < len && flat < b.R * 0.8)
      run = Math.max(run, (1 + dy / len) * (1 - flat / (b.R * 0.8)));
  }
  mix(c, [134, 104, 72], clamp(run * 1.3) * smooth(0.3, 0.7, fbm(p, 260, 13)) * 0.8);
  if (m > -0.45) {
    mix(c, [150, 116, 82], smooth(-0.4, 0.3, m) * 0.62);            // bleed under the coat
    const lip = smooth(0.08, 0.2, m) * (1 - smooth(0.22, 0.34, m));
    mix(c, [216, 211, 194], lip * smooth(0.34, 0.6, fbm(p, 120, 17)) * 0.78); // lifted edge
    const bare = smooth(0.23, 0.42, m);
    if (bare > 0) {
      const tone = fbm(p, 210, 41);
      const rust = [108, 77, 54];
      mix(rust, [76, 55, 42], smooth(0.44, 0.64, tone));
      mix(rust, [133, 98, 66], smooth(0.52, 0.3, tone));
      mix(rust, [88, 76, 66], smooth(0.62, 0.95, m) * 0.45);        // dull wire at the heart
      if (fine > 0.72) mix(rust, [62, 45, 36], 0.5);
      mix(rust, [58, 43, 34], smooth(0.5, 0.34, m) * 0.75);          // shadow under the lip
      mix(c, rust, bare);
    }
  }
  // hairline cracks running on from some of the splits, thinning to nothing
  if (m > -0.75 && m < 0.25) {
    const thin = smooth(-0.75, 0.2, m);
    const line = Math.abs(noise(p.x * 330, p.y * 330, p.z * 330) - 0.5);
    mix(c, [104, 82, 62], (1 - smooth(0.012 * thin, 0.04 * thin + 0.001, line)) *
      thin * smooth(0.45, 0.6, fbm(p, 45, 51)) * 0.8);
  }
  return c;
}

export default function make() {
  const { wires, bends } = build();
  const faces = [];
  for (const w of wires) tube(w, faces);

  // feet: three square stubs; the front right one is gone
  const feet = [[-1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => {
    const cx = sx * (BX - 0.002), cz = sz * (BZ - 0.002);
    const ring = (r, y) => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => V(cx + a * r, y, cz + b * r));
    return { bot: ring(0.0066, 0), top: ring(0.0075, LOW - 0.001), c: V(cx, 0, cz) };
  });
  for (const f of feet) {
    for (let k = 0; k < 4; k++) {
      const l = (k + 1) % 4;
      const q = [f.bot[k], f.bot[l], f.top[l], f.top[k]];
      const nq = [k, l, l, k].map((i) => f.bot[i].clone().sub(f.c).setY(0).normalize());
      faces.push({ q, nq, T: V(0, 1, 0), start: f.c, wire: {} });
    }
    const q = [f.bot[0], f.bot[3], f.bot[2], f.bot[1]];
    const down = V(0, -1, 0);
    faces.push({ q, nq: [down, down, down, down], T: V(1, 0, 0), start: f.c, wire: {}, cap: true });
  }

  // ---------- atlas: one rectangle per face, shelf packed ----------
  for (const f of faces) {
    const s = f.q.map((p) => p.clone().sub(f.start).dot(f.T));
    f.s = s;
    f.s0 = Math.min(...s); f.s1 = Math.max(...s);
    f.wide = f.q[0].distanceTo(f.q[1]);
  }
  const PAD = 2, SIZE = 1024;
  const order = [...faces].sort((a, b) => b.wide - a.wide || (b.s1 - b.s0) - (a.s1 - a.s0));
  const pack = (d) => {
    let x = 0, y = 0, row = 0;
    for (const f of order) {
      f.w = Math.min(SIZE - 2 * PAD, Math.max(4, Math.round((f.s1 - f.s0) * d)));
      f.h = Math.max(4, Math.round(f.wide * d));
      if (x + f.w + 2 * PAD > SIZE) { x = 0; y += row; row = 0; }
      f.x = x + PAD; f.y = y + PAD;
      x += f.w + 2 * PAD;
      row = Math.max(row, f.h + 2 * PAD);
    }
    return y + row <= SIZE;
  };
  let density = 3200;
  while (!pack(density)) density -= 40;

  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(SIZE, SIZE);
  for (let i = 0; i < img.data.length; i += 4) {
    img.data[i] = 190; img.data[i + 1] = 184; img.data[i + 2] = 168; img.data[i + 3] = 255;
  }
  const p = V(0, 0, 0), a = V(0, 0, 0), b = V(0, 0, 0), nrm = V(0, 0, 0);
  for (const f of faces) {
    const [a0, a1, b1, b0] = f.q;
    for (let j = -PAD; j < f.h + PAD; j++) {
      const v = clamp((j + 0.5) / f.h);
      for (let i = -PAD; i < f.w + PAD; i++) {
        const u = clamp((i + 0.5) / f.w);
        if (f.cap) {
          a.lerpVectors(a0, b0, v); b.lerpVectors(a1, b1, v); p.lerpVectors(a, b, u);
          nrm.copy(f.nq[0]);
        } else {
          const s = f.s0 + u * (f.s1 - f.s0);
          a.copy(a0).addScaledVector(f.T, s - f.s[0]);
          b.copy(a1).addScaledVector(f.T, s - f.s[1]);
          p.lerpVectors(a, b, v);
          nrm.lerpVectors(f.nq[0], f.nq[1], v).normalize();
        }
        const c = paint(p, nrm, f.wire, bends, f.x + i, f.y + j);
        const o = ((f.y + j) * SIZE + f.x + i) * 4;
        img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2];
      }
    }
  }
  ctx.putImageData(img, 0, 0);

  // ---------- geometry ----------
  const pos = [], norm = [], uv = [];
  for (const f of faces) {
    const uvs = f.q.map((q, i) => {
      const u = f.cap ? [0, 0, 1, 1][i] : (f.s[i] - f.s0) / (f.s1 - f.s0);
      const v = f.cap ? [0, 1, 1, 0][i] : [0, 1, 1, 0][i];
      return [(f.x + u * f.w) / SIZE, 1 - (f.y + v * f.h) / SIZE];
    });
    for (const i of [0, 1, 2, 0, 2, 3]) {
      pos.push(f.q[i].x, f.q[i].y, f.q[i].z);
      norm.push(f.nq[i].x, f.nq[i].y, f.nq[i].z);
      uv.push(...uvs[i]);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(norm, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));

  // ---------- settle: tip on the two neighbouring feet until the bare corner lands ----------
  const near = (x, z) => {
    const out = [];
    for (let i = 0; i < pos.length; i += 3)
      if (Math.abs(pos[i] - x) < 0.02 && Math.abs(pos[i + 2] - z) < 0.02 && pos[i + 1] < 0.04)
        out.push(V(pos[i], pos[i + 1], pos[i + 2]));
    return out;
  };
  const A = near(BX, -BZ), C = near(-BX, BZ), Bc = near(BX, BZ);
  const pivot = V(0, 0, 0);
  const axis = V(2 * BX, 0, -2 * BZ).normalize();
  const minY = (set, q) => Math.min(...set.map((v) => v.clone().sub(pivot).applyQuaternion(q).y));
  const q = new THREE.Quaternion();
  const sign = V(BX, 0, BZ).applyQuaternion(q.setFromAxisAngle(axis, 0.1)).y < 0 ? 1 : -1;
  let lo = 0, hi = 0.3;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    q.setFromAxisAngle(axis, sign * mid);
    if (minY(Bc, q) > Math.min(minY(A, q), minY(C, q))) lo = mid; else hi = mid;
  }
  geo.applyQuaternion(q.setFromAxisAngle(axis, sign * lo));
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, roughness: 0.58, metalness: 0 }));
  mesh.name = "dish rack";
  const group = new THREE.Group();
  group.name = "dish rack";
  group.add(mesh);
  return group;
}
