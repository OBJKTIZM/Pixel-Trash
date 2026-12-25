import * as THREE from "three";

// Gazing ball on a low scrolled iron stand. Built in millimetres, returned in metres.
const R = 125;            // ball radius
const CY = 275;           // ball centre height
const RAD = Math.PI / 180;
const HOLE_TH = 50 * RAD; // hole centre, from the top
const HOLE_PH = -5 * RAD; // hole centre, from +Z toward +X
const TEX = 512;

// direction from polar angle (from top) and longitude (from +Z)
const dirOf = (th, ph) => new THREE.Vector3(Math.sin(th) * Math.sin(ph), Math.cos(th), Math.sin(th) * Math.cos(ph));
const HC = dirOf(HOLE_TH, HOLE_PH);
const HX = new THREE.Vector3(Math.cos(HOLE_PH), 0, -Math.sin(HOLE_PH)); // right of the hole
const HY = new THREE.Vector3().crossVectors(HC, HX).normalize();        // up from the hole
if (HY.y < 0) HY.negate();
const holeDir = (ang, rad) => HC.clone().multiplyScalar(Math.cos(rad))
  .addScaledVector(HX, Math.cos(ang) * Math.sin(rad))
  .addScaledVector(HY, Math.sin(ang) * Math.sin(rad)).normalize();

// broken rim: five uneven curved bites. Each is (cusp angle, cusp radius, how deep it bites, segments), in degrees
const BITES = [[8, 23, 2.5, 4], [96, 18, 4.5, 4], [158, 23, 1.5, 3], [214, 18.5, 4, 4], [304, 17, 2.5, 3]];
const RIM = BITES.flatMap(([a0, r0, deep, n], i) => {
  let [a1, r1] = BITES[(i + 1) % BITES.length];
  if (a1 < a0) a1 += 360;
  return Array.from({ length: n }, (_, k) => {
    const t = k / n;
    return [(a0 + (a1 - a0) * t) % 360, r0 + (r1 - r0) * t + deep * Math.sin(Math.PI * t)];
  });
});
const rimDirs = RIM.map(([a, r]) => holeDir(a * RAD, r * RAD));

// two hairlines: they leave a sharp point of the rim and thin to nothing
const CRACKS = [
  [rimDirs[11], holeDir(224 * RAD, 28 * RAD), holeDir(233 * RAD, 37 * RAD), holeDir(230 * RAD, 48 * RAD), holeDir(237 * RAD, 60 * RAD)],
  [rimDirs[0], holeDir(3 * RAD, 30 * RAD), holeDir(11 * RAD, 40 * RAD), holeDir(8 * RAD, 52 * RAD)],
];
// the soft lighter zone, upper left as seen from the front (the group is turned 15 degrees)
const SHEEN = new THREE.Vector3(-0.55, 0.62, 0.56).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), -15 * RAD);

// three scrolled legs: (out from the axis, height), from the ring down to the curled tip
const path = [[78, 170], [40, 147], [9, 126], [36, 94], [70, 43], [98, 12], [119, 6], [136, 17], [138, 35], [125, 45], [112, 36]];
const thick = [7, 7.6, 8.8, 8.4, 8.2, 8.4, 8.2, 7.4, 6.4, 5.2, 4.2];
const fromTip = [0];
for (let i = path.length - 2; i >= 0; i--) {
  fromTip.unshift(fromTip[0] + Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]));
}
const LEG_PX = Math.min(1.5, 504 / fromTip[0]); // texture px per mm of leg

// ---------------- paint ----------------
function hash(x, y, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  let u = x - i, v = y - j, w = z - k;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const l = (a, b, t) => a + (b - a) * t;
  return l(
    l(l(hash(i, j, k), hash(i + 1, j, k), u), l(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v),
    l(l(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), l(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v),
    w);
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];
const scale = (c, s) => [c[0] * s, c[1] * s, c[2] * s];
const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];

// angle (rad) from the hole centre to the broken edge, at a given angle round the hole
function rimRadius(a) {
  const deg = ((a / RAD) % 360 + 360) % 360;
  for (let i = 0; i < RIM.length; i++) {
    const [a0, r0] = RIM[i];
    let [a1, r1] = RIM[(i + 1) % RIM.length];
    let d = deg;
    if (a1 < a0) { a1 += 360; if (d < a0) d += 360; }
    if (d >= a0 && d <= a1) return (r0 + (r1 - r0) * (d - a0) / (a1 - a0)) * RAD;
  }
  // before the first point
  const [a0, r0] = RIM[RIM.length - 1], [a1, r1] = RIM[0];
  return (r0 + (r1 - r0) * (deg + 360 - a0) / (a1 + 360 - a0)) * RAD;
}
function pastRim(d) {
  const ang = Math.atan2(d.dot(HY), d.dot(HX));
  return Math.acos(THREE.MathUtils.clamp(d.dot(HC), -1, 1)) - rimRadius(ang);
}
// distance (mm on the ball) to a crack, and how far along it (0..1)
const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
function crackAt(d, line) {
  let best = 1e9, t = 0;
  for (let i = 0; i < line.length - 1; i++) {
    tmpA.subVectors(line[i + 1], line[i]);
    tmpB.subVectors(d, line[i]);
    const k = clamp(tmpB.dot(tmpA) / tmpA.lengthSq());
    const dist = tmpB.addScaledVector(tmpA, -k).length() * R;
    if (dist < best) { best = dist; t = (i + k) / (line.length - 1); }
  }
  return [best, t];
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d");
  const img = g.createImageData(TEX, TEX);
  const put = (x, y, c) => {
    const o = (y * TEX + x) * 4;
    img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
  };
  for (let y = 0; y < TEX; y++) for (let x = 0; x < TEX; x++) put(x, y, hex(0x3a3836));

  // ball outside: x 0..511, y 0..255
  for (let y = 0; y < 256; y++) for (let x = 0; x < TEX; x++) {
    const th = (y + 0.5) / 256 * Math.PI, ph = (x + 0.5) / TEX * Math.PI * 2 - Math.PI;
    const d = dirOf(th, ph);
    const mm = d.clone().multiplyScalar(R);
    const slow = noise(mm.x / 55 + 7, mm.y / 55, mm.z / 55) - 0.5;
    const fine = noise(mm.x / 3, mm.y / 3, mm.z / 3) - 0.5;
    let c = scale(hex(0x415062), 1 + slow * 0.07 + fine * 0.09);
    c = mix(c, hex(0x74828f), smooth(0.45, 1, d.dot(SHEEN)) * 0.3);
    // silvering gone darker round the break: a soft ragged halo
    const past = pastRim(d) / RAD;
    const rag = (noise(mm.x / 17, mm.y / 17, mm.z / 17) - 0.5) * 7 + (noise(mm.x / 5, mm.y / 5, mm.z / 5) - 0.5) * 4;
    c = mix(c, hex(0x2c3137), (1 - smooth(1, 15, past + rag)) * 0.66);
    // one even, soft dust film on top
    c = mix(c, scale(hex(0x84857f), 1 + fine * 0.12), smooth(0.3, 1.05, d.y) * 0.55);
    // hairlines
    for (const line of CRACKS) {
      const [dist, t] = crackAt(d, line);
      const w = 0.9 * (1 - t);
      const a = (1 - smooth(w * 0.3, w * 0.3 + 1.8, dist)) * (1 - smooth(0.7, 1, t));
      c = mix(c, hex(0x70818e), a * 0.78);
      const [d2] = crackAt(d.clone().addScaledVector(HY, 0.014).normalize(), line);
      c = mix(c, hex(0x222a32), (1 - smooth(0.3, 2.4, d2)) * (1 - t) * (1 - a) * 0.6);
    }
    put(x, y, c);
  }

  // silvered inside: x 0..511 (wraps), y 262..389
  for (let y = 258; y < 394; y++) for (let x = 0; x < TEX; x++) {
    const th = clamp((y - 262 + 0.5) / 128) * Math.PI, ph = (x + 0.5) / TEX * Math.PI * 2 - Math.PI;
    const d = dirOf(th, ph);
    const mm = d.clone().multiplyScalar(R);
    const slow = noise(mm.x / 40, mm.y / 40 + 11, mm.z / 40) - 0.5;
    const fine = noise(mm.x / 4, mm.y / 4, mm.z / 4) - 0.5;
    let c = scale(hex(0x55524c), 1 + slow * 0.16 + fine * 0.14);
    const away = Math.acos(THREE.MathUtils.clamp(d.dot(HC), -1, 1)) / RAD;
    c = scale(c, 1.3 - 0.55 * smooth(35, 175, away));
    put(x, y, c);
  }

  // broken glass edge: x 0..319, y 398..415
  for (let y = 394; y < 420; y++) for (let x = 0; x < 320; x++) {
    const n = noise(x / 9, y / 9, 3) - 0.5, f = noise(x / 2, y / 2, 5) - 0.5;
    let c = scale(hex(0x5f6e7b), 1 + n * 0.14 + f * 0.1);
    c = mix(c, hex(0x3d464f), smooth(404, 415, y) * 0.7);
    put(x, y, c);
  }

  // iron legs: x 0..511, y 436..511; nine strips, x = length along the leg from the curled tip
  const iron = (x, y, rust) => {
    const slow = noise(x / 26, y / 14, 21) - 0.5, fine = noise(x / 2, y / 2, 9) - 0.5;
    let c = scale(hex(0x3c3b39), 1 + slow * 0.22 + fine * 0.13);
    const r = scale(hex(0x5a4434), 1 + (noise(x / 7, y / 5, 4) - 0.5) * 0.34 + fine * 0.2);
    return mix(c, r, rust);
  };
  for (let y = 436; y < TEX; y++) for (let x = 0; x < TEX; x++) {
    const along = (x - 4) / LEG_PX; // mm
    const edge = along + (noise(x / 8, y / 7, 13) - 0.5) * 60 + (noise(x / 3, y / 2.5, 17) - 0.5) * 22;
    put(x, y, iron(x, y, (1 - smooth(92, 160, edge)) * 0.94));
  }
  // ring and cup iron: x 0..319, y 420..435
  for (let y = 420; y < 436; y++) for (let x = 0; x < 320; x++) put(x, y, iron(x, y, 0));

  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

// ---------------- geometry ----------------
function buffer() {
  const P = [], N = [], U = [];
  // corners: {p, n, u:[px,py]}; wound to face the way their normals point
  function tri(a, b, c) {
    const face = new THREE.Vector3().subVectors(b.p, a.p).cross(new THREE.Vector3().subVectors(c.p, a.p));
    const hint = a.n.clone().add(b.n).add(c.n);
    if (face.dot(hint) < 0) [b, c] = [c, b];
    for (const v of [a, b, c]) {
      P.push(v.p.x, v.p.y, v.p.z);
      N.push(v.n.x, v.n.y, v.n.z);
      U.push(v.u[0] / TEX, 1 - v.u[1] / TEX);
    }
  }
  function mesh(mat, name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P.map((v) => v / 1000), 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    return m;
  }
  return { tri, mesh, quad(a, b, c, d) { tri(a, b, c); tri(a, c, d); } };
}

const lonOf = (d) => Math.atan2(d.x, d.z);
// put a triangle's longitudes on the same side of the seam; poles borrow their neighbours'
function lons(ds) {
  const l = ds.map((d) => (Math.hypot(d.x, d.z) < 1e-4 ? null : lonOf(d)));
  const ref = l.find((v) => v !== null);
  const out = l.map((v) => (v === null ? null : v - Math.PI * 2 * Math.round((v - ref) / (Math.PI * 2))));
  const known = out.filter((v) => v !== null);
  const mean = known.reduce((s, v) => s + v, 0) / known.length;
  return out.map((v) => (v === null ? mean : v));
}

function ballShell(buf, radius, inward, polar, sides, offset, block, rim) {
  const uvOf = (d, ph) => {
    const th = Math.acos(THREE.MathUtils.clamp(d.y, -1, 1));
    if (!inward) return [(ph + Math.PI) / (Math.PI * 2) * TEX, th / Math.PI * 256];
    return [(ph + Math.PI) / (Math.PI * 2) * TEX, 262 + th / Math.PI * 128];
  };
  const tri = (a, b, c) => {
    const ds = [a, b, c], l = lons(ds.map((v) => v.d));
    const [x, y, z] = ds.map((v, i) => ({
      p: v.d.clone().multiplyScalar(v.r).add(new THREE.Vector3(0, CY, 0)),
      n: v.d.clone().multiplyScalar(inward ? -1 : 1),
      u: uvOf(v.d, l[i]),
    }));
    buf.tri(x, y, z);
  };
  const vert = (j, i) => ({ d: dirOf(polar[j] * RAD, offset + i * Math.PI * 2 / sides), r: radius });
  const inBlock = (j, i) => j >= block.j0 && j < block.j1 && ((i - block.i0 + sides) % sides) < block.w;
  for (let j = 0; j < polar.length - 1; j++) for (let i = 0; i < sides; i++) {
    if (inBlock(j, i)) continue;
    const a = vert(j, i), b = vert(j, i + 1), c = vert(j + 1, i + 1), d = vert(j + 1, i);
    if (polar[j] === 0) tri(a, c, d);
    else if (polar[j + 1] === 180) tri(a, b, c);
    else { tri(a, b, c); tri(a, c, d); }
  }
  // stitch the edge of the removed block to the broken rim
  const loop = [];
  const { i0, w, j0, j1 } = block;
  if (polar[j0] === 0) loop.push(vert(j0, i0));
  else for (let k = 0; k <= w; k++) loop.push(vert(j0, i0 + k));
  for (let j = j0 + 1; j < j1; j++) loop.push(vert(j, i0 + w));
  for (let k = w; k >= 0; k--) loop.push(vert(j1, i0 + k));
  for (let j = j1 - 1; j > j0; j--) loop.push(vert(j, i0));
  const angle = (d) => (Math.atan2(d.dot(HY) / d.dot(HC), d.dot(HX) / d.dot(HC)) + Math.PI * 2) % (Math.PI * 2);
  const sorted = (list) => list.map((v) => ({ ...v, a: angle(v.d) })).sort((p, q) => p.a - q.a);
  const A = sorted(loop), B = sorted(rim);
  const at = (L, k) => (k < L.length ? L[k] : { ...L[k % L.length], a: L[k % L.length].a + Math.PI * 2 });
  // start the walk at the outer point nearest in angle to the first rim point
  let s = 0, bestGap = 9;
  A.forEach((v, k) => {
    const gap = Math.abs(Math.atan2(Math.sin(v.a - B[0].a), Math.cos(v.a - B[0].a)));
    if (gap < bestGap) { bestGap = gap; s = k; }
  });
  const As = A.slice(s).concat(A.slice(0, s).map((v) => ({ ...v, a: v.a + Math.PI * 2 })));
  if (As[0].a - B[0].a > Math.PI) As.forEach((v) => (v.a -= Math.PI * 2));
  if (B[0].a - As[0].a > Math.PI) As.forEach((v) => (v.a += Math.PI * 2));
  let i = 0, k = 0;
  while (i < A.length || k < B.length) {
    const nextA = i < A.length ? at(As, i + 1).a : 1e9;
    const nextB = k < B.length ? at(B, k + 1).a : 1e9;
    if (nextA < nextB) { tri(at(As, i), at(As, i + 1), at(B, k)); i++; }
    else { tri(at(As, i), at(B, k + 1), at(B, k)); k++; }
  }
}

export default function make() {
  const map = paint();
  const glass = new THREE.MeshStandardMaterial({ map, roughness: 0.55, metalness: 0 });
  const silver = new THREE.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0.2 });
  const iron = new THREE.MeshStandardMaterial({ map, roughness: 0.68, metalness: 0.35 });
  const group = new THREE.Group();

  // glass outside
  const outer = buffer();
  const SIDES = 20, END = 139; // the ball ends where it enters the ring
  const step = Math.PI * 2 / SIDES, off = HOLE_PH + step / 2;
  const i0 = ((Math.round((HOLE_PH - 2 * step + step / 2 - off) / step) % SIDES) + SIDES) % SIDES;
  ballShell(outer, R, false, Array.from({ length: 9 }, (_, j) => j * END / 8), SIDES, off,
    { i0, w: 4, j0: 1, j1: 5 }, rimDirs.map((d) => ({ d, r: R })));
  group.add(outer.mesh(glass, "ball"));

  // the thin broken edge
  const edge = buffer();
  const RIN = R - 3;
  for (let k = 0; k < rimDirs.length; k++) {
    const a = rimDirs[k], b = rimDirs[(k + 1) % rimDirs.length];
    const v = (d, r, u) => ({
      p: d.clone().multiplyScalar(r).add(new THREE.Vector3(0, CY, 0)),
      n: HC.clone().addScaledVector(d, -HC.dot(d)).normalize(),
      u,
    });
    const x0 = 6 + k * 17, x1 = x0 + 17;
    edge.quad(v(a, R, [x0, 398]), v(b, R, [x1, 398]), v(b, RIN, [x1, 415]), v(a, RIN, [x0, 415]));
  }
  group.add(edge.mesh(glass, "broken_edge"));

  // silvered inside, coarser and set well in so it never pokes out
  const inner = buffer();
  const istep = Math.PI * 2 / 6;
  const ioff = HOLE_PH - istep;
  ballShell(inner, 117, true, [0, 45, 90, 135, 180], 6, ioff,
    { i0: 0, w: 2, j0: 0, j1: 2 }, rimDirs.map((d) => ({ d, r: RIN })));
  group.add(inner.mesh(silver, "silvering"));

  // ---- stand ----
  const stand = buffer();
  const axis = (r, y, ph) => new THREE.Vector3(r * Math.sin(ph), y, r * Math.cos(ph));

  // ring the ball sits in: an upright band from the glass, and a shallow floor that hides the neck stub
  const down = new THREE.Vector3(0, -1, 0);
  const top = [R * Math.sin(END * RAD), CY + R * Math.cos(END * RAD)], lip = [85, 165], tip = 152;
  const band = (ph) => axis(top[1] - lip[1], lip[0] - top[0], ph).normalize();
  const floor = (ph) => axis(lip[1] - tip, -lip[0], ph).normalize();
  for (let i = 0; i < SIDES; i++) {
    const p0 = off + i * step, p1 = off + (i + 1) * step, x0 = 4 + i * 15.6, x1 = x0 + 15.6;
    stand.quad(
      { p: axis(top[0], top[1], p0), n: band(p0), u: [x0, 421] }, { p: axis(top[0], top[1], p1), n: band(p1), u: [x1, 421] },
      { p: axis(lip[0], lip[1], p1), n: band(p1), u: [x1, 428] }, { p: axis(lip[0], lip[1], p0), n: band(p0), u: [x0, 428] });
    stand.tri(
      { p: axis(lip[0], lip[1], p0), n: floor(p0), u: [x0, 428] }, { p: axis(lip[0], lip[1], p1), n: floor(p1), u: [x1, 428] },
      { p: axis(0, tip, 0), n: down, u: [x0 + 7.8, 434] });
  }

  // three scrolled legs: (out from the axis, height), from the ring down to the curled tip
  [60, -60, 180].forEach((deg, leg) => {
    const ph = deg * RAD;
    const side = axis(1, 0, ph + Math.PI / 2); // across the leg's plane
    const rings = path.map(([r, y], i) => {
      const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)];
      const t = axis(b[0] - a[0], b[1] - a[1], ph).normalize();
      const m = new THREE.Vector3().crossVectors(side, t).normalize();
      return [0, 1, 2].map((k) => {
        const q = k * Math.PI * 2 / 3;
        const n = m.clone().multiplyScalar(Math.cos(q)).addScaledVector(side, Math.sin(q));
        return { p: axis(r, y, ph).addScaledVector(n, thick[i]), n };
      });
    });
    for (let i = 0; i < path.length - 1; i++) for (let k = 0; k < 3; k++) {
      const y0 = 440 + (leg * 3 + k) * 8, y1 = y0 + 8;
      const u0 = 4 + fromTip[i] * LEG_PX, u1 = 4 + fromTip[i + 1] * LEG_PX;
      const c = (ri, kk, x, y) => ({ ...rings[ri][kk % 3], u: [x, y] });
      stand.quad(c(i, k, u0, y0), c(i, k + 1, u0, y1), c(i + 1, k + 1, u1, y1), c(i + 1, k, u1, y0));
    }
    const last = path.length - 1;
    const out = axis(path[last][0] - path[last - 1][0], path[last][1] - path[last - 1][1], ph).normalize();
    const y0 = 440 + leg * 24;
    const cap = rings[last].map((v, k) => ({ p: v.p, n: out, u: [5 + (k % 2) * 6, y0 + k * 4] }));
    stand.tri(cap[0], cap[1], cap[2]);
  });
  group.add(stand.mesh(iron, "stand"));

  // stand on the three feet, turned a little
  const box = new THREE.Box3().setFromObject(group);
  for (const m of group.children) m.geometry.translate(0, -box.min.y, 0);
  group.rotation.y = 15 * RAD;
  group.name = "gazing_ball";
  return group;
}
