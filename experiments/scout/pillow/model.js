// A bare bed pillow in faded ticking, found as junk. One mesh, one material.
import * as THREE from "three";

const W = 0.64, D = 0.43;
const US = [-1, -0.92, -0.78, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.78, 0.92, 1];
const VS = [-1, -0.83, -0.55, -0.2, 0.2, 0.55, 0.83, 1];
const NI = US.length - 1, NJ = VS.length - 1;
const SIZE = 1024, ST = 1390, SB = 640; // texture size, pixels per metre top and bottom

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
function hash(x, y, s = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s + 17, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), a = smooth(0, 1, x - xi), b = smooth(0, 1, y - yi);
  return mix(mix(hash(xi, yi, s), hash(xi + 1, yi, s), a), mix(hash(xi, yi + 1, s), hash(xi + 1, yi + 1, s), a), b);
}
const fbm = (x, y, s = 0) => noise(x, y, s) * 0.55 + noise(x * 2.1, y * 2.1, s + 1) * 0.3 + noise(x * 4.3, y * 4.3, s + 2) * 0.15;

// ---------- shape ----------
function plan(u, v) {
  const k = 1 - 0.022 * Math.abs(u * v) ** 6; // corners a little blunted
  const x = (W / 2) * u * k * (1 - 0.05 * (1 - v * v) * Math.abs(u) ** 3);
  const z = (D / 2) * v * k * (1 - 0.075 * (1 - u * u) * Math.abs(v) ** 3);
  return [x, z];
}
const seamY = (u, v) => 0.038 - 0.022 * Math.abs(u * v) ** 3;
const puff = (t, p, q) => Math.max(0, 1 - Math.abs(t) ** p) ** q;
function dip(u, v) { // where a head lay
  const d = ((u + 0.05) / 0.66) ** 2 + ((v - 0.03) / 0.9) ** 2;
  return d < 1 ? (1 - d) ** 1.4 : 0;
}
function topY(u, v) {
  let h = 0.104 * puff(u, 2.8, 0.52) * puff(v, 2.6, 0.54) * (1 - 0.035 * u);
  h -= 0.058 * dip(u, v);
  return seamY(u, v) + h;
}
const top = (u, v) => { const [x, z] = plan(u, v); return new THREE.Vector3(x, topY(u, v), z); };

export default function make() {
  const P = [], id = (i, j) => j * (NI + 1) + i;
  for (let j = 0; j <= NJ; j++) for (let i = 0; i <= NI; i++) P[id(i, j)] = top(US[i], VS[j]);

  // cloth coordinates: average distance along the surface, so stripes follow the cloth
  const along = (n, m, at) => {
    const out = new Array(n + 1).fill(0);
    for (let k = 0; k <= m; k++) { let s = 0; for (let t = 1; t <= n; t++) { s += at(t, k).distanceTo(at(t - 1, k)); out[t] += s / (m + 1); } }
    return out;
  };
  const AX = along(NI, NJ, (i, j) => P[id(i, j)]), AZ = along(NJ, NI, (j, i) => P[id(i, j)]);
  const interp = (keys, vals, t) => {
    let k = 0; while (k < keys.length - 2 && t > keys[k + 1]) k++;
    return mix(vals[k], vals[k + 1], (t - keys[k]) / (keys[k + 1] - keys[k]));
  };
  const LX = AX[NI], LZ = AZ[NJ];
  const TX = 512 - (LX * ST) / 2, TY = 8;
  const topPx = (u, v) => [TX + interp(US, AX, u) * ST, TY + interp(VS, AZ, v) * ST];
  const BW = W * SB, BH = D * SB, BX = 20, BY = SIZE - BH - 8;
  const botPx = (x, z) => [BX + (x + W / 2) * SB, BY + (z + D / 2) * SB];
  const stuffPx = (a, b) => [800 + a * 1300, 876 + b * 1300];

  // ---------- the tear ----------
  const tris = [];
  const torn = new Set(["11,6,0", "11,6,1", "10,6,0", "10,6,1", "11,5,0", "11,5,1", "10,5,0", "10,5,1", "9,6,1"]);
  const holeTris = [];
  for (let j = 0; j < NJ; j++) for (let i = 0; i < NI; i++) {
    const a = id(i, j), b = id(i + 1, j), c = id(i + 1, j + 1), d = id(i, j + 1);
    const same = (US[i] + US[i + 1]) * (VS[j] + VS[j + 1]) > 0; // diagonals point at the corners
    const pair = same ? [[a, d, c], [a, c, b]] : [[a, d, b], [b, d, c]];
    pair.forEach((t, k) => (torn.has(`${i},${j},${k}`) ? holeTris : tris).push(t));
  }
  const edges = new Map();
  for (const t of holeTris) for (let k = 0; k < 3; k++) {
    const a = t[k], b = t[(k + 1) % 3];
    if (edges.has(b + "_" + a)) edges.delete(b + "_" + a); else edges.set(a + "_" + b, [a, b]);
  }
  const next = new Map([...edges.values()]);
  const loop = [[...next.keys()][0]];
  while (loop.length < next.size) loop.push(next.get(loop[loop.length - 1]));
  const onSeam = (n) => n % (NI + 1) === NI || Math.floor(n / (NI + 1)) === NJ;
  // ragged edge: pull the torn verts about
  loop.forEach((n, k) => {
    if (onSeam(n)) return;
    P[n].x += (hash(k, 1, 5) - 0.5) * 0.02; P[n].z += (hash(k, 2, 5) - 0.5) * 0.02; P[n].y -= 0.003;
  });

  // ---------- geometry ----------
  const pos = [], uv = [], nor = [];
  const toUv = ([px, py]) => new THREE.Vector2(px / SIZE, 1 - py / SIZE);
  function surface(faces) { // faces: [{p:[3 Vector3], uv:[3 Vector2]}], smooth within the call
    const sum = new Map(), key = (p) => `${p.x.toFixed(5)},${p.y.toFixed(5)},${p.z.toFixed(5)}`;
    for (const f of faces) {
      const n = new THREE.Vector3().subVectors(f.p[1], f.p[0]).cross(new THREE.Vector3().subVectors(f.p[2], f.p[0])).normalize();
      for (let k = 0; k < 3; k++) {
        const a = new THREE.Vector3().subVectors(f.p[(k + 1) % 3], f.p[k]), b = new THREE.Vector3().subVectors(f.p[(k + 2) % 3], f.p[k]);
        const s = sum.get(key(f.p[k])) || new THREE.Vector3();
        sum.set(key(f.p[k]), s.addScaledVector(n, a.angleTo(b)));
      }
    }
    for (const f of faces) for (let k = 0; k < 3; k++) {
      const n = sum.get(key(f.p[k])).clone().normalize();
      pos.push(f.p[k].x, f.p[k].y, f.p[k].z); nor.push(n.x, n.y, n.z); uv.push(f.uv[k].x, f.uv[k].y);
    }
  }

  const gridUv = (n) => toUv(topPx(US[n % (NI + 1)], VS[Math.floor(n / (NI + 1))]));
  surface(tris.map((t) => ({ p: t.map((n) => P[n]), uv: t.map(gridUv) })));

  // flat underside: a flat middle and a band up to the seam
  const ring = [];
  for (let i = 0; i < NI; i++) ring.push([i, 0]);
  for (let j = 0; j < NJ; j++) ring.push([NI, j]);
  for (let i = NI; i > 0; i--) ring.push([i, NJ]);
  for (let j = NJ; j > 0; j--) ring.push([0, j]);
  const outer = ring.map(([i, j]) => P[id(i, j)]);
  const flat = (u, v) => { const [x, z] = plan(u, v); return new THREE.Vector3(x, 0, z); };
  const inner = [[-0.76, -0.7], [0, -0.76], [0.76, -0.7], [0.76, 0.7], [0, 0.76], [-0.76, 0.7]].map(([u, v]) => flat(u, v));
  const botFace = (a, b, c) => ({ p: [a, b, c], uv: [a, b, c].map((p) => toUv(botPx(p.x, p.z))) });
  const bottom = [botFace(inner[0], inner[1], inner[4]), botFace(inner[0], inner[4], inner[5]), botFace(inner[1], inner[2], inner[3]), botFace(inner[1], inner[3], inner[4])];
  // zip the outer ring to the inner ring by angle
  const ang = (p) => Math.atan2(p.z / D, p.x / W);
  const unwrap = (list) => { const a = list.map(ang); for (let k = 1; k < a.length; k++) while (a[k] < a[k - 1]) a[k] += Math.PI * 2; return a; };
  const oa = unwrap(outer), ia = unwrap(inner);
  let o = 0, n = 0;
  while (o < outer.length || n < inner.length) {
    const no = o < outer.length ? (o + 1 < outer.length ? oa[o + 1] : oa[0] + Math.PI * 2) : 1e9;
    const ni = n < inner.length ? (n + 1 < inner.length ? ia[n + 1] : ia[0] + Math.PI * 2) : 1e9;
    const A = outer[o % outer.length], B = inner[n % inner.length];
    if (no <= ni) { bottom.push(botFace(A, outer[(o + 1) % outer.length], B)); o++; }
    else { bottom.push(botFace(A, inner[(n + 1) % inner.length], B)); n++; }
  }
  surface(bottom);

  // stuffing: welded to the torn edge, swelling out in clumps and over the corner
  const L = loop.map((k) => P[k]);
  const mid = L.reduce((s, p) => s.add(p), new THREE.Vector3()).divideScalar(L.length);
  const out = new THREE.Vector3(0.78, 0, 0.62).normalize();
  const C = mid.clone().addScaledVector(out, 0.018); C.y += 0.04;
  const swell = new THREE.Vector3(0.45, 0.82, 0.36).normalize();
  // places around the torn edge, by distance
  const run = [0];
  L.forEach((p, k) => run.push(run[k] + p.distanceTo(L[(k + 1) % L.length])));
  const edgeAt = (t) => { // t in 0..1 round the loop
    let k = 0; while (k < L.length - 1 && run[k + 1] < t * run[L.length]) k++;
    const f = clamp((t * run[L.length] - run[k]) / (run[k + 1] - run[k]));
    return { p: L[k].clone().lerp(L[(k + 1) % L.length], f), seam: onSeam(loop[k]) && onSeam(loop[(k + 1) % L.length]) };
  };
  // two rings of rounded tufts, so the outline reads as clumps and not as a wedge
  const ring2 = (n, into, high, low, wide, phase) => Array.from({ length: n }, (_, k) => {
    const t = (k + phase) / n, e = edgeAt(t), big = k % 2 === 0, h = hash(k, n, 9);
    const p = e.p.clone().lerp(C, into);
    const away = e.p.clone().sub(mid).setY(0).normalize();
    p.addScaledVector(swell, (big ? high : low) + 0.006 * h);
    p.addScaledVector(away, (big ? wide : -wide * 0.3) * (0.7 + 0.6 * h));
    if (e.seam) { p.addScaledVector(out, big ? 0.012 * (1 - into) : 0.006); p.y -= 0.012 * (1 - into); }
    p.y = Math.max(0.004, p.y);
    return { p, t };
  });
  const rim = run.slice(0, -1).map((d, k) => ({ p: L[k], t: d / run[L.length] }));
  const M = ring2(12, 0.12, 0.028, 0.01, 0.01, 0.3), N = ring2(6, 0.55, 0.024, 0.008, 0.006, 0.55);
  // unrolled flat from the crown outwards, so the fibres never smear down a side
  const flatUv = (v) => {
    if (v.r === 0) return toUv(stuffPx(0, 0));
    return toUv(stuffPx(Math.cos(v.t * Math.PI * 2) * v.r, Math.sin(v.t * Math.PI * 2) * v.r));
  };
  rim.forEach((v) => (v.r = 0.105)); M.forEach((v) => (v.r = 0.085)); N.forEach((v) => (v.r = 0.045));
  const crown = [{ p: C, t: 0, r: 0 }];
  const stuffing = [];
  const sf = (a, b, c) => stuffing.push({ p: [a.p, b.p, c.p], uv: [a, b, c].map(flatUv) });
  const zip = (A, B) => { // join an outer ring to an inner one
    let i = 0, j = 0;
    const next = (R, k) => (k + 1 < R.length ? R[k + 1].t : R[(k + 1) % R.length].t + 1);
    while (i < A.length || j < B.length) {
      const a = A[i % A.length], b = B[j % B.length];
      if (j >= B.length || (i < A.length && next(A, i) <= next(B, j))) { sf(a, A[(i + 1) % A.length], b); i++; }
      else { sf(a, B[(j + 1) % B.length], b); j++; }
    }
  };
  zip(rim, M); zip(M, N);
  N.forEach((v, k) => sf(v, N[(k + 1) % N.length], crown[0]));
  surface(stuffing);

  // a torn flap of ticking, peeled back from the edge of the hole, its tip curled up
  const lay = (u, v, lift) => { const p = top(u, v); p.y += lift; return p; };
  const fuv = (x, y) => toUv([445 + x * 130, 770 + y * 200]); // the back of the cloth, on its own patch
  const F = [
    [P[id(10, 5)], fuv(0.02, 0.02)], [P[id(11, 5)], fuv(0.98, 0.02)],
    [lay(0.9, 0.3, 0.008), fuv(0.88, 0.5)], [lay(0.7, 0.32, 0.007), fuv(0.06, 0.55)], [lay(0.66, 0.13, 0.016), fuv(0.1, 0.96)], [lay(0.79, 0.11, 0.01), fuv(0.6, 0.86)],
  ];
  const face = (a, b, c) => ({ p: [F[a][0], F[b][0], F[c][0]], uv: [F[a][1], F[b][1], F[c][1]] });
  surface([face(0, 1, 2), face(0, 2, 3), face(3, 2, 5), face(3, 5, 4)]); // ragged end

  // ---------- paint ----------
  const col = document.createElement("canvas"), nrm = document.createElement("canvas");
  col.width = col.height = nrm.width = nrm.height = SIZE;
  const cg = col.getContext("2d"), ng = nrm.getContext("2d");
  const img = cg.createImageData(SIZE, SIZE), px = img.data;
  const H = new Float32Array(SIZE * SIZE);

  // creases, in (u,v): [u0,v0,u1,v1,width px,strength]
  const creases = [
    [-0.96, -0.95, -0.6, -0.52, 11, 1], [-0.97, -0.86, -0.83, -0.3, 8, 0.7], [-0.96, 0.95, -0.56, 0.6, 12, 1], [-0.95, 0.83, -0.86, 0.36, 8, 0.6],
    [0.96, -0.95, 0.6, -0.55, 11, 1], [0.97, -0.82, 0.84, -0.22, 8, 0.7], [-0.46, -0.28, -0.74, -0.52, 12, 0.8], [0.3, -0.34, 0.66, -0.62, 11, 0.85],
    [0.36, 0.36, 0.56, 0.74, 10, 0.7], [-0.5, 0.14, -0.78, 0.2, 9, 0.55], [-0.2, -0.56, -0.1, -0.86, 8, 0.4],
    [-0.52, -0.5, -0.2, -0.66, 13, 0.75], [0.16, 0.66, 0.46, 0.46, 13, 0.7], [-0.62, 0.5, -0.42, 0.72, 11, 0.65],
  ].map(([a, b, c, d, w, s]) => ({ a: topPx(a, b), b: topPx(c, d), w, s }));

  // sweat stains, in (u,v) with radius in metres
  const stains = [
    [-0.12, 0.04, 0.112, 0.34, 1], [0.1, -0.14, 0.082, 0.3, 2], [-0.3, 0.2, 0.07, 0.27, 3], [0.05, 0.22, 0.06, 0.22, 4], [-0.05, -0.05, 0.055, 0.25, 5],
  ].map(([u, v, r, a, s]) => ({ c: topPx(u, v), r: r * ST, a, s }));

  const holePx = loop.map((k) => topPx(US[k % (NI + 1)], VS[Math.floor(k / (NI + 1))]));
  const segDist = (x, y, a, b) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy));
    return [Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t), t];
  };
  const blend = (c, to, a) => { c[0] = mix(c[0], to[0], a); c[1] = mix(c[1], to[1], a); c[2] = mix(c[2], to[2], a); };

  function cloth(x, y, c, m, s, isTop) { // m: metres in cloth space, s: pixels per metre
    const [mx, my] = m;
    c[0] = 187; c[1] = 182; c[2] = 167;
    // ticking: a broad stripe between two hairlines, faded unevenly
    const pitch = 0.036, q = ((my + 0.009) % pitch + pitch) % pitch - pitch / 2, aa = 0.7 / s;
    const band = (at, half) => 1 - smooth(half - aa, half + aa, Math.abs(q - at));
    const stripe = Math.max(band(0, 0.0036), band(0.0076, 0.0011) * 0.85, band(-0.0076, 0.0011) * 0.85);
    const fade = 0.62 + 0.34 * fbm(mx * 11, my * 30, 21);
    blend(c, [95, 110, 126], stripe * fade);
    const slow = (fbm(mx * 9, my * 9, 3) - 0.5) * 15 + (fbm(mx * 28, my * 28, 7) - 0.5) * 6;
    const grain = (noise(x / 1.7, y / 1.7, 11) - 0.5) * 11 + (((x >> 1) + (y >> 1)) & 1 ? 1.8 : -1.8);
    for (let k = 0; k < 3; k++) c[k] += slow + grain;
    if (fbm(mx * 5, my * 5, 31) > 0.5) blend(c, [158, 142, 110], (fbm(mx * 5, my * 5, 31) - 0.5) * 0.9); // yellowed with age
  }

  function seam(c, de, mx, my) { // de: metres in from the seam
    let h = 0;
    if (de < 0.009) { h = Math.sin(clamp(de / 0.009) * Math.PI) * 2.2; blend(c, [216, 210, 194], Math.max(0, 1 - Math.abs(de - 0.004) / 0.003) * 0.35); }
    const groove = Math.max(0, 1 - Math.abs(de - 0.0105) / 0.003);
    blend(c, [96, 88, 74], groove * 0.55); h -= groove * 1.6;
    const st = Math.max(0, 1 - Math.abs(de - 0.0145) / 0.0014);
    if (st > 0 && ((mx + my) / 0.0075) % 1 < 0.62) blend(c, [116, 108, 92], st * 0.6);
    return h;
  }

  function grime(c, dEnd, de, mx, my) { // dark band along the seam at the -X end
    const reach = 0.062 + 0.105 * fbm(my * 24, mx * 9, 41) ** 1.6;
    const n = fbm(mx * 75, my * 75, 43), n2 = noise(mx * 260, my * 260, 44);
    const d = dEnd + (n - 0.5) * 0.034;
    let a = (1 - smooth(reach * 0.2, reach * 1.25, d)) * (0.86 + 0.6 * n);
    a += (1 - smooth(0.004, 0.024, de)) * 0.3 * (1 - smooth(0.05, 0.24, dEnd)) * 1.5;
    a = clamp(a + (n2 - 0.5) * 0.2 * (a > 0.03 ? 1 : 0), 0, 0.9);
    blend(c, [60, 52, 39], a);
    blend(c, [132, 116, 88], (1 - smooth(0.04, 0.2, d)) * 0.3 * (0.5 + n));
  }

  const c = [0, 0, 0];
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const i = y * SIZE + x;
    let h = 0;
    const isTop = y < BY - 10;
    if (isTop) {
      const mx = (x - TX) / ST, my = (y - TY) / ST;
      cloth(x, y, c, [mx, my], ST, true);
      // creases
      for (const k of creases) {
        const [d, t] = segDist(x, y, k.a, k.b);
        if (d > k.w * 3.2) continue;
        const taper = Math.sin(Math.PI * clamp(t * 0.86 + 0.07)) * k.s, dd = d + (noise(x / 23, y / 23, 51) - 0.5) * 6;
        const valley = Math.exp(-((dd / k.w) ** 2)) * taper, ridge = Math.exp(-(((dd - k.w * 1.7) / k.w) ** 2)) * taper;
        h += (ridge - valley) * 3.6;
        blend(c, [118, 109, 92], valley * 0.3); blend(c, [232, 228, 214], ridge * 0.14);
      }
      // the sunk middle holds a little shade
      const sunk = dip(interp(AX, US, mx), interp(AZ, VS, my));
      const hu = interp(AX, US, mx);
      blend(c, [104, 94, 78], sunk * 0.14 + 0.3 * Math.sin(Math.PI * clamp(sunk * 1.6)) * clamp(0.55 - hu));
      // shade under the peeled flap
      const under = topPx(0.76, 0.3);
      blend(c, [96, 84, 64], (1 - smooth(0.025, 0.075, Math.hypot(x - under[0], y - under[1]) / ST)) * 0.38);
      // sweat
      for (const s of stains) {
        const dx = (x - s.c[0]) / 1.14, dy = (y - s.c[1]) / 0.94, r0 = Math.hypot(dx, dy) / s.r;
        if (r0 > 1.6) continue;
        const d = r0 + (fbm(x / 42, y / 42, 60 + s.s) - 0.5) * 0.75 + (noise(x / 9, y / 9, 70 + s.s) - 0.5) * 0.09;
        const inside = 1 - smooth(0.9, 1.06, d);
        blend(c, [146, 114, 62], inside * s.a * (0.65 + 0.7 * fbm(x / 60, y / 60, 80 + s.s)));
        const rim = Math.exp(-(((d - 0.96) / 0.06) ** 2)) * smooth(0.4, 0.68, fbm(x / 70, y / 70, 90 + s.s));
        blend(c, [106, 78, 42], rim * 0.5);
      }
      const core = Math.hypot((x - topPx(-0.09, 0.05)[0]) / 1.3, y - topPx(-0.09, 0.05)[1]) / ST;
      blend(c, [122, 94, 56], (1 - smooth(0.02, 0.1, core + (fbm(x / 28, y / 28, 66) - 0.5) * 0.06)) * 0.3);
      // seam and end grime
      const de = Math.min(mx, LX - mx, my, LZ - my);
      h += seam(c, Math.max(0, de), mx, my);
      grime(c, Math.max(0, mx), Math.max(0, de), mx, my);
      // frayed lips of the tear
      let dh = 1e9;
      for (let k = 0; k < holePx.length; k++) {
        const a = loop[k], b = loop[(k + 1) % loop.length];
        if (onSeam(a) && onSeam(b)) continue;
        dh = Math.min(dh, segDist(x, y, holePx[k], holePx[(k + 1) % holePx.length])[0]);
      }
      if (dh < 40) {
        const n = noise(x / 6, y / 6, 95);
        blend(c, [118, 104, 82], (1 - smooth(4, 30, dh + (n - 0.5) * 22)) * 0.55);
        blend(c, [226, 221, 208], (1 - smooth(2, 11, dh + (noise(x / 2.5, y / 9, 96) - 0.5) * 14)) * 0.65);
        h -= (1 - smooth(3, 18, dh)) * 1.2;
      }
    } else if (x >= 440 && x < 582) {
      const fx = (x - 445) / 130, fy = (y - 770) / 200;
      cloth(x, y, c, [fx * 0.075, fy * 0.11], SB * 2, false);
      blend(c, [140, 124, 94], 0.42 + 0.3 * fbm(x / 30, y / 30, 130));
      const edge = Math.min(fx, 1 - fx, (1 - fy) * 1.4) + (noise(x / 5, y / 5, 131) - 0.5) * 0.12;
      blend(c, [222, 216, 200], (1 - smooth(0.02, 0.1, edge)) * 0.7);
      blend(c, [104, 90, 68], (1 - smooth(0.0, 0.3, fy)) * 0.35);
    } else if (x < 440) {
      const mx = (x - BX) / SB, my = (y - BY) / SB;
      cloth(x, y, c, [mx, my], SB, false);
      const de = Math.max(0, Math.min(mx, W - mx, my, D - my));
      h += seam(c, de, mx, my);
      grime(c, Math.max(0, mx), de, mx, my);
    } else {
      // clumped grey stuffing: soft tufts, shaded gaps and loose fibres
      const wx = x + (fbm(x / 18, y / 18, 101) - 0.5) * 36, wy = y + (fbm(x / 18, y / 18, 104) - 0.5) * 36;
      const gx = Math.floor(wx / 38), gy = Math.floor(wy / 38);
      let d1 = 9, shade = 0;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        const d = Math.hypot(wx / 38 - gx - a - hash(gx + a, gy + b, 110), wy / 38 - gy - b - hash(gx + a, gy + b, 111));
        if (d < d1) { d1 = d; shade = hash(gx + a, gy + b, 112); }
      }
      const lump = smooth(0, 0.85, 1 - d1);
      const wisp = 1 - smooth(0.015, 0.07, Math.abs(noise(wx / 8, wy / 8, 113) - 0.5));
      const v = 88 + lump * 62 + (shade - 0.5) * 22 + wisp * 26 + (noise(x / 2, y / 2, 114) - 0.5) * 20 + (fbm(x / 9, y / 9, 116) - 0.5) * 34;
      c[0] = v + 3; c[1] = v + 1; c[2] = v - 4;
      blend(c, [118, 102, 76], smooth(0.5, 0.75, fbm(x / 55, y / 55, 115)) * 0.5);
      h = lump * 7 + wisp * 1.2;
    }
    h += noise(x / 2, y / 2, 120) * 0.35;
    H[i] = h;
    px[i * 4] = c[0]; px[i * 4 + 1] = c[1]; px[i * 4 + 2] = c[2]; px[i * 4 + 3] = 255;
  }
  cg.putImageData(img, 0, 0);

  const ni = ng.createImageData(SIZE, SIZE);
  const at = (x, y) => H[clamp(y, 0, SIZE - 1) * SIZE + clamp(x, 0, SIZE - 1)];
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const nx = -(at(x + 2, y) - at(x - 2, y)) * 0.2, ny = (at(x, y + 2) - at(x, y - 2)) * 0.2, l = Math.hypot(nx, ny, 1), i = (y * SIZE + x) * 4;
    ni.data[i] = (nx / l) * 127 + 128; ni.data[i + 1] = (ny / l) * 127 + 128; ni.data[i + 2] = (1 / l) * 127 + 128; ni.data[i + 3] = 255;
  }
  ng.putImageData(ni, 0, 0);

  const map = new THREE.CanvasTexture(col);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(nrm);
  normalMap.anisotropy = 8;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const mat = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.93, metalness: 0, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "pillow";
  const group = new THREE.Group();
  group.name = "pillow";
  group.add(mesh);
  return group;
}
