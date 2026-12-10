import * as THREE from "three";

// Apple core, found: waisted, lying along X, bitten faces browned, mould in the seed cavity.
const N = 10;                 // sides
const K0 = 2;                 // column the seed cavity opens on (faces +Z, tilted up)
const FLOOR = 0.022;          // contact flat, below the axis

// profile along X: [x, radius]
const P = [
  [-0.0378, 0.0115], // 0 stalk dimple rim
  [-0.0350, 0.0238], // 1 skin, rounding over
  [-0.0292, 0.0290], // 2 skin shoulder
  [-0.0226, 0.0268], // 3 bite rim (skin edge, scalloped)
  [-0.0132, 0.0168], // 4 bitten face
  [-0.0020, 0.0122], // 5 waist
  [ 0.0100, 0.0160], // 6 bitten face
  [ 0.0212, 0.0262], // 7 bite rim
  [ 0.0282, 0.0284], // 8 skin shoulder
  [ 0.0340, 0.0236], // 9 skin, rounding over
  [ 0.0372, 0.0120], // 10 calyx dimple rim
];
const CL = [-0.0318, 0], CR = [0.0308, 0]; // dimple bottoms
const M = P.length;

// ---------- helpers
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function hash2(ix, iy) { let h = Math.imul(ix | 0, 374761393) ^ Math.imul(iy | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function vnoise(x, y, per) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const w = (v) => ((v % per) + per) % per;
  const y0 = w(iy), y1 = w(iy + 1);
  const a = hash2(ix, y0), b = hash2(ix + 1, y0), c = hash2(ix, y1), d = hash2(ix + 1, y1);
  return (a + (b - a) * sx) + ((c + (d - c) * sx) - (a + (b - a) * sx)) * sy;
}
function fbm(u, v, fx, fy, oct) {
  let s = 0, a = 0.5, tot = 0;
  for (let o = 0; o < oct; o++) { s += a * vnoise(u * fx, v * fy, fy); tot += a; fx *= 2; fy *= 2; a *= 0.5; }
  return s / tot;
}
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const srgb = (r, g, b) => new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);

// ---------- profile arclength -> u
const prof = [CL, ...P, CR];
const cum = [0];
for (let i = 1; i < prof.length; i++) cum.push(cum[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
const S = cum[cum.length - 1];
const RU = P.map((_, i) => cum[i + 1] / S); // u of each ring
const UW = RU[5];

// ---------- body geometry
function ringXR(i, k) {
  let [x, r] = P[i];
  const th = (k * 2 * Math.PI) / N;
  const h = hash2(i * 17 + 3, k * 31 + 7);
  const h2 = hash2(i * 13 + 11, k * 7 + 5);
  const skin = i <= 2 || i >= 8, rim = i === 3 || i === 7;
  if (skin) r *= 1 + 0.07 * (h - 0.5) * (i === 0 || i === 10 ? 2.5 : 1);
  else if (!rim) r *= 1 + 0.16 * (h - 0.5);               // shrivelled, uneven flesh
  if (i >= 4 && i <= 6) {
    r *= 0.94 + 0.05 * Math.sin(3 * th + i);                // pulled-in ridges
    const f = [0.62, 0.42, 0.62][i - 4];
    const d = Math.abs(k - K0);
    if (d === 0) r *= f; else if (d === 1) r *= 1 - (1 - f) * 0.55;
  }
  if (rim) {                                               // tooth scallops
    const odd = k % 2 === 1;
    const tilt = Math.cos(th - (i === 3 ? 1.0 : 3.6)) * 0.004;
    const bite = (i === 3 ? 1 : -1);
    if (odd) { r *= 0.72 - 0.06 * h2; x += bite * (0.0045 + 0.0025 * h2); }
    else { r *= 1 - 0.04 * h2; }
    x += bite * tilt;
  }
  // mould bumps
  if ((i === 4 && k % N === 0) || (i === 6 && k % N === 4) || (i === 5 && k % N === 7)) r += 0.0024;
  return [x, r];
}

function buildBody() {
  const pos = [], uv = [], idx = [];
  const ringBase = (i) => N + i * (N + 1);
  const cLbase = 0, cRbase = N + M * (N + 1);
  for (let k = 0; k < N; k++) { pos.push(CL[0], 0, 0); uv.push(0, (k + 0.5) / N); }
  for (let i = 0; i < M; i++) {
    for (let k = 0; k <= N; k++) {
      const [x, r] = ringXR(i, k % N);
      const th = ((k % N) * 2 * Math.PI) / N;
      const y = Math.max(-FLOOR, r * Math.cos(th));
      pos.push(x, y, r * Math.sin(th));
      const odd = (k % N) % 2 === 1;
      const ush = (i === 3 && odd) ? 0.04 : (i === 7 && odd) ? -0.04 : 0;
      uv.push(RU[i] + ush, k / N);
    }
  }
  for (let k = 0; k < N; k++) { pos.push(CR[0], 0, 0); uv.push(1, (k + 0.5) / N); }
  const tri = (a, b, c) => idx.push(a, b, c);
  for (let k = 0; k < N; k++) {
    tri(cLbase + k, ringBase(0) + k, ringBase(0) + k + 1);
    for (let i = 0; i < M - 1; i++) {
      const a = ringBase(i) + k, b = ringBase(i) + k + 1, c = ringBase(i + 1) + k, d = ringBase(i + 1) + k + 1;
      tri(a, c, b); tri(b, c, d);
    }
    tri(cRbase + k, ringBase(M - 1) + k + 1, ringBase(M - 1) + k);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  // make winding face outward
  const p = g.attributes.position;
  let s = 0;
  for (let t = 0; t < idx.length; t += 3) {
    const A = new THREE.Vector3().fromBufferAttribute(p, idx[t]), B = new THREE.Vector3().fromBufferAttribute(p, idx[t + 1]), C = new THREE.Vector3().fromBufferAttribute(p, idx[t + 2]);
    const n = B.clone().sub(A).cross(C.clone().sub(A));
    const c = A.add(B).add(C).multiplyScalar(1 / 3);
    s += n.x * 0 + n.y * c.y + n.z * c.z;
  }
  if (s < 0) { for (let t = 0; t < idx.length; t += 3) { const q = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = q; } g.setIndex(idx); }
  g.computeVertexNormals();
  // seam + centre normals
  const nrm = g.attributes.normal;
  for (let i = 0; i < M; i++) {
    const a = ringBase(i), b = ringBase(i) + N;
    const nx = nrm.getX(a) + nrm.getX(b), ny = nrm.getY(a) + nrm.getY(b), nz = nrm.getZ(a) + nrm.getZ(b);
    const l = Math.hypot(nx, ny, nz) || 1;
    nrm.setXYZ(a, nx / l, ny / l, nz / l); nrm.setXYZ(b, nx / l, ny / l, nz / l);
  }
  for (let k = 0; k < N; k++) { nrm.setXYZ(cLbase + k, -1, 0, 0); nrm.setXYZ(cRbase + k, 1, 0, 0); }
  return g;
}

// ---------- texture
function makeTexture() {
  const W = 512, H = 512;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d");
  const img = ctx.createImageData(W, H), d = img.data;
  const vc = (K0 + 0 ) / N;           // cavity centre in v
  for (let py = 0; py < H; py++) {
    const v = 1 - (py + 0.5) / H;
    for (let px = 0; px < W; px++) {
      const u = (px + 0.5) / W;
      const n1 = fbm(u, v, 5, 5, 3), n2 = fbm(u, v, 22, 22, 3), n3 = fbm(u, v, 70, 70, 2);
      const grain = hash2(px * 3 + 1, py * 5 + 2);
      const grain2 = hash2(px * 7 + 9, py * 11 + 4);
      let c;
      const dRimL = u - RU[3], dRimR = RU[7] - u;
      const wob = (n2 - 0.5) * 0.012;
      if (u < RU[3] + wob && u < RU[5]) {
        // ---- skin, stalk end
        c = skinColor(u, v, n1, n2, n3, grain, RU[3] - u, px, py, false);
      } else if (u > RU[7] - wob && u > RU[5]) {
        c = skinColor(u, v, n1, n2, n3, grain, u - RU[7], px, py, true);
      } else {
        c = fleshColor(u, v, n1, n2, n3, grain, grain2, dRimL, dRimR, px, py, vc);
      }
      // dirt and wet line along the underside
      const dist = Math.abs(v - 0.5);
      const skinish = u < RU[3] || u > RU[7];
      const contact = skinish ? 1 : 0.4;
      const dirtW = (1 - sstep(0.04, 0.30 + (n2 - 0.5) * 0.12, dist)) * contact * (0.55 + 0.6 * n1);
      if (dirtW > 0.02) {
        let mud = mixc([96, 68, 38], [66, 46, 26], n3);
        if (grain > 0.90) mud = [150, 136, 112]; else if (grain < 0.05) mud = [34, 26, 18];
        c = mixc(c, mud, Math.min(0.8, dirtW * 0.85));
      }
      const wet = (1 - sstep(0.012, 0.05 + (n3 - 0.5) * 0.03, dist)) * 0.8;
      if (wet > 0) c = mixc(c, [26, 19, 13], wet);
      // light dust on everything low
      const dust = (1 - sstep(0.2, 0.42, dist)) * 0.09 * n3;
      c = mixc(c, [150, 120, 80], dust);
      const jit = 0.9 + 0.2 * hash2(px * 13 + 5, py * 17 + 1);
      c = [c[0] * jit, c[1] * jit, c[2] * jit * (0.97 + 0.06 * grain2)];
      const o = (py * W + px) * 4;
      d[o] = Math.max(0, Math.min(255, c[0])); d[o + 1] = Math.max(0, Math.min(255, c[1])); d[o + 2] = Math.max(0, Math.min(255, c[2])); d[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // ---- mould dabs
  const R = rng(4242);
  const dab = (x, y, r, col, a0) => {
    const a = a0 * 0.78;
    for (const oy of [0, -H, H]) {
      const yy = y + oy; if (yy + r < 0 || yy - r > H) continue;
      const gr = ctx.createRadialGradient(x, yy, 0, x, yy, r);
      gr.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},${a})`);
      gr.addColorStop(0.55, `rgba(${col[0]},${col[1]},${col[2]},${a * 0.5})`);
      gr.addColorStop(1, `rgba(${col[0]},${col[1]},${col[2]},0)`);
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, yy, r, 0, 6.2832); ctx.fill();
    }
  };
  const gauss = () => (R() + R() + R() + R() - 2) * 0.9;
  const palette = () => {
    const t = R();
    if (t < 0.5) return [[238, 236, 222], 0.5];
    if (t < 0.72) return [[200, 205, 190], 0.45];
    if (t < 0.86) return [[132, 150, 112], 0.5];
    if (t < 0.95) return [[88, 138, 128], 0.5];
    return [[22, 24, 20], 0.55];
  };
  const cluster = (u, v, spread, n, rmin, rmax, scaleV = 1) => {
    for (let i = 0; i < n; i++) {
      const x = (u + gauss() * spread) * W;
      const y = (1 - (v + gauss() * spread * 1.2 * scaleV)) * H;
      const [col, a] = palette();
      dab(x, y, rmin + R() * (rmax - rmin), col, a * (0.6 + R() * 0.5));
    }
  };
  const uAt = (i) => RU[i];
  // the seed cavity: heavy white fuzz
  cluster(UW - 0.005, vc, 0.05, 340, 2, 6, 0.7);
  cluster(UW - 0.04, vc, 0.03, 120, 4, 8, 0.6);
  cluster(UW + 0.05, vc + 0.01, 0.03, 120, 3, 7, 0.6);
  // spreading out from the cavity along the bitten faces
  cluster(UW - 0.06, vc + 0.13, 0.05, 150, 2, 5);
  cluster(UW + 0.06, vc - 0.12, 0.05, 140, 2, 5);
  cluster(UW - 0.12, vc + 0.02, 0.04, 90, 2, 4);
  cluster(UW + 0.12, vc - 0.02, 0.04, 90, 2, 4);
  // beside the cuts and the skin edges
  cluster(RU[3] + 0.02, 0.78, 0.04, 100, 1.5, 4.5);
  cluster(RU[7] - 0.02, 0.92, 0.04, 100, 1.5, 4.5);
  cluster(UW - 0.05, 0.62, 0.06, 150, 2, 5);
  cluster(UW + 0.08, 0.60, 0.05, 110, 2, 5);
  cluster(RU[3] + 0.07, 0.38, 0.04, 70, 2, 5);
  // low on the ground side
  cluster(UW - 0.02, 0.45, 0.05, 110, 1.5, 4.5);
  cluster(UW + 0.1, 0.42, 0.03, 60, 1.5, 4);
  // fine fuzz speckle everywhere on the flesh
  for (let i = 0; i < 260; i++) {
    const u = RU[3] + R() * (RU[7] - RU[3]), v = R();
    const [col, a] = palette(); dab((u) * W, (1 - v) * H, 1 + R() * 2, col, a * 0.7);
  }
  // dark rot spots
  for (let i = 0; i < 40; i++) dab(R() * W, R() * H, 2 + R() * 3, [18, 14, 10], 0.5 + R() * 0.3);
  // blooms that are also bumps: big, layered
  const bloom = (i, k, r) => {
    const x = RU[i] * W, y = (1 - k / N) * H;
    for (let j = 0; j < 60; j++) { const [col, a] = palette(); dab(x + gauss() * r * 0.5, y + gauss() * r * 0.5, r * (0.1 + R() * 0.22), col, a * 0.8); }
    dab(x, y, r * 0.5, [190, 200, 176], 0.35);
  };
  bloom(4, 0, 26); bloom(6, 4, 26); bloom(5, 7, 26);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function skinColor(u, v, n1, n2, n3, grain, dEdge, px, py, right) {
  // dull yellow-olive skin going brown, red-brown streaks, wrinkles
  let c = mixc([142, 124, 44], [112, 70, 30], sstep(0.3, 0.75, n1));
  const streak = vnoise(u * 5, v * 40, 40);
  c = mixc(c, [150, 48, 34], sstep(0.45, 0.78, streak) * 0.8);
  c = mixc(c, [92, 52, 24], sstep(0.45, 0.72, n2) * 0.45);
  c = mixc(c, [176, 150, 62], sstep(0.62, 0.8, fbm(u + 9, v, 9, 9, 3)) * 0.4);
  const rot = sstep(0.55, 0.72, fbm(u + 3, v, 6, 6, 3));
  c = mixc(c, [70, 38, 18], rot * 0.6);
  const w = Math.abs(vnoise(u * 38, v * 28, 28) - 0.5) * 2;
  const wr = 1 - sstep(0.0, 0.16, w);
  c = mixc(c, [46, 32, 18], wr * 0.28);
  const w2 = Math.abs(vnoise(u * 17 + 5, v * 60, 60) - 0.5) * 2;
  c = mixc(c, [60, 42, 24], (1 - sstep(0.0, 0.09, w2)) * 0.18);
  if (grain > 0.985) c = mixc(c, [196, 180, 128], 0.7);        // lenticels
  else if (grain < 0.03) c = mixc(c, [40, 28, 16], 0.6);
  c = mixc(c, [c[0] * 0.85, c[1] * 0.8, c[2] * 0.7], n3 * 0.5);
  // stalk or calyx cavity: dark, dry
  const dimple = right ? sstep(0.84, 0.99, u) : 1 - sstep(0.02, 0.16, u);
  c = mixc(c, [38, 26, 15], dimple * 0.85);
  // dried, dark edge at the bite
  c = mixc(c, [62, 40, 22], (1 - sstep(0.0, 0.035, dEdge)) * 0.65);
  return c;
}

function fleshColor(u, v, n1, n2, n3, grain, grain2, dRimL, dRimR, px, py, vc) {
  const heart = 1 - sstep(0.0, 0.2, Math.abs(u - UW));
  const base = mixc([160, 100, 40], [114, 52, 20], sstep(0.2, 0.7, n1));
  let c = mixc(base, [160, 112, 54], sstep(0.55, 0.78, n2) * 0.4);   // dried greyish patches
  c = mixc(c, [74, 32, 12], heart * (0.5 + 0.5 * n2));
  c = mixc(c, [52, 28, 12], sstep(0.62, 0.8, fbm(u + 7, v, 4, 4, 3)) * 0.5);
  // fibres running along the face
  const fib = vnoise(u * 16, v * 120, 120);
  const fib2 = vnoise(u * 8 + 3, v * 70, 70);
  const f = 0.8 + 0.34 * fib * (0.6 + 0.6 * fib2);
  c = [c[0] * f, c[1] * f, c[2] * f];
  // shrivel wrinkles across the face
  const w = Math.abs(vnoise(u * 12, v * 34, 34) - 0.5) * 2;
  c = mixc(c, [42, 24, 12], (1 - sstep(0.0, 0.1, w)) * 0.35);
  const w2 = Math.abs(vnoise(u * 46 + 2, v * 18, 18) - 0.5) * 2;
  c = mixc(c, [74, 42, 20], (1 - sstep(0.0, 0.07, w2)) * 0.25);
  // dried dark band along both bite rims
  const dEdge = Math.min(dRimL, dRimR);
  c = mixc(c, [78, 36, 14], (1 - sstep(0.0, 0.03, dEdge)) * 0.55);
  // seed cavity inside
  const dv = Math.abs(v - vc);
  const inU = sstep(RU[4] - 0.03, RU[4] + 0.0, u) * (1 - sstep(RU[6] + 0.0, RU[6] + 0.03, u));
  const cw = (1 - sstep(0.065, 0.105, dv + (n2 - 0.5) * 0.03)) * inU;
  if (cw > 0) {
    let ci = mixc([48, 24, 10], [104, 56, 24], n2);
    // papery carpel membrane at the lips
    const lip = sstep(0.045, 0.085, dv) * (1 - sstep(0.085, 0.105, dv));
    ci = mixc(ci, [190, 150, 88], lip * 0.8);
    c = mixc(c, ci, cw);
  }
  if (grain > 0.975) c = mixc(c, [196, 150, 96], 0.45);
  else if (grain2 < 0.05) c = mixc(c, [36, 20, 10], 0.5);
  const sh = 0.9 + 0.2 * n3;
  return [c[0] * sh, c[1] * sh, c[2] * sh];
}

// ---------- small parts
function smallMesh(posArr, colArr, idx, mat) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(posArr, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(colArr, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return new THREE.Mesh(g, mat);
}
function ringPts(cx, cy, cz, r, n, off = 0) {
  const out = [];
  for (let k = 0; k < n; k++) { const a = off + (k / n) * Math.PI * 2; out.push([cx, cy + r * Math.cos(a), cz + r * Math.sin(a)]); }
  return out;
}

export default function make() {
  const group = new THREE.Group();
  const inner = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.93, metalness: 0 });
  bodyMat.map.anisotropy = 4;
  const body = new THREE.Mesh(buildBody(), bodyMat);
  inner.add(body);

  const dry = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });

  // stalk: a short dried stem, bent, out of the left dimple
  {
    const pos = [], col = [], idx = [];
    const rings = [
      { c: [-0.0310, 0.0000, 0.0000], r: 0.0036, col: srgb(88, 62, 34) },
      { c: [-0.0405, 0.0030, 0.0012], r: 0.0027, col: srgb(70, 48, 26) },
    ];
    const tip = { p: [-0.0448, 0.0085, 0.0025], col: srgb(40, 28, 16) };
    const n = 5;
    rings.forEach((rg) => { ringPts(rg.c[0], rg.c[1], rg.c[2], rg.r, n, 0.3).forEach((q) => { pos.push(...q); col.push(rg.col.r, rg.col.g, rg.col.b); }); });
    pos.push(...tip.p); col.push(tip.col.r, tip.col.g, tip.col.b);
    for (let k = 0; k < n; k++) { const k2 = (k + 1) % n; idx.push(k, n + k, k2, k2, n + k, n + k2); idx.push(n + k, 2 * n, n + k2); }
    inner.add(smallMesh(pos, col, idx, dry));
  }
  // calyx: five dried sepals curling in at the right dimple
  {
    const pos = [], col = [], idx = [];
    const n = 5;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + 0.4, a2 = a + 0.9;
      const b = pos.length / 3;
      const r0 = 0.0052;
      pos.push(0.0308, r0 * Math.cos(a), r0 * Math.sin(a));
      pos.push(0.0308, r0 * Math.cos(a2), r0 * Math.sin(a2));
      const am = (a + a2) / 2, rt = 0.0024 + 0.0010 * hash2(k, 3);
      pos.push(0.0405 - 0.002 * hash2(k, 9), rt * Math.cos(am), rt * Math.sin(am));
      const c1 = srgb(96, 70, 40), c2 = srgb(34, 24, 14);
      col.push(c1.r, c1.g, c1.b, c1.r, c1.g, c1.b, c2.r, c2.g, c2.b);
      idx.push(b, b + 1, b + 2);
    }
    inner.add(smallMesh(pos, col, idx, dry));
  }
  // seeds: dark, glossy, in the cavity
  {
    const seedMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0 });
    const pos = [], col = [], idx = [];
    const th = (K0 * 2 * Math.PI) / N;
    const seeds = [[-0.0078, 0.9, 0.30], [0.0002, 1.0, -0.25], [0.0074, 0.85, 0.15]];
    seeds.forEach(([x, sc, rot], si) => {
      const rad = 0.0070;
      const cy = rad * Math.cos(th), cz = rad * Math.sin(th);
      const ln = 0.0052 * sc, wd = 0.0028 * sc, ht = 0.0024 * sc;
      const b = pos.length / 3;
      const cr = Math.cos(rot), sr = Math.sin(rot);
      const loc = (lx, ly, lz) => { // x along core, rotated about radial axis a little
        const x2 = lx * cr - lz * sr, z2 = lx * sr + lz * cr;
        // ly is radial (outward from axis), lz tangential
        const ry = Math.cos(th), rz = Math.sin(th), ty = -Math.sin(th) * 1, tz = Math.cos(th);
        return [x + x2, cy + ry * ly + ty * z2, cz + rz * ly + tz * z2];
      };
      pos.push(...loc(-ln, 0, 0), ...loc(ln, 0.0002, 0));          // 0 tail, 1 tip
      const m = 5;
      for (let k = 0; k < m; k++) { const a = (k / m) * Math.PI * 2; pos.push(...loc(-ln * 0.15, ht * Math.cos(a), wd * Math.sin(a))); }
      for (let k = 0; k < m + 2; k++) { const t = k < 2 ? 0 : 1; const c = srgb(46 + t * 0, 26, 12); col.push(c.r, c.g, c.b); }
      for (let k = 0; k < m; k++) { const k2 = (k + 1) % m; idx.push(b + 0, b + 2 + k2, b + 2 + k, b + 1, b + 2 + k, b + 2 + k2); }
    });
    inner.add(smallMesh(pos, col, idx, seedMat));
  }

  inner.updateMatrixWorld(true);
  inner.position.y = FLOOR;
  group.add(inner);
  return group;
}
