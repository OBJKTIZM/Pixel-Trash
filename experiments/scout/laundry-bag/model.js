import * as THREE from "three";

// Half-full drawstring laundry bag, slumped and leaning to +X.
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
const N = 12;                       // sides of the sack

// y, radius, centre x, centre z, tilt toward +X (degrees), lumps per side (k = 0 is the front)
const RINGS = [
  { y: 0.000, r: 0.218, cx: 0.008, cz: 0.000, t: 0, m: [0.98, 0.95, 1.07, 1.09, 1.07, 0.97, 0.94, 0.99, 0.96, 0.93, 0.95, 1.01] },
  { y: 0.031, r: 0.224, cx: 0.010, cz: 0.000, t: 0, m: [0.97, 0.95, 1.07, 1.12, 1.08, 0.96, 0.93, 0.98, 0.95, 0.92, 0.94, 1.00] },
  { y: 0.108, r: 0.192, cx: 0.008, cz: 0.002, t: 2, m: [0.98, 1.00, 1.09, 1.16, 1.07, 0.96, 0.92, 1.01, 0.95, 0.93, 0.93, 1.00] },
  { y: 0.220, r: 0.134, cx: 0.012, cz: 0.000, t: 9, m: [1.08, 0.91, 1.10, 1.06, 1.08, 0.90, 1.10, 0.93, 0.78, 0.60, 0.75, 0.90] },
  { y: 0.318, r: 0.094, cx: 0.042, cz: -0.002, t: 24, m: [1.18, 0.82, 1.20, 0.90, 1.14, 0.84, 1.17, 0.86, 1.14, 1.10, 1.08, 0.83] },
  { y: 0.368, r: 0.045, cx: 0.077, cz: -0.002, t: 35, m: [1.10, 0.92, 1.10, 0.92, 1.10, 0.92, 1.10, 0.92, 1.10, 0.92, 1.10, 0.92] },
];
const RIM = { y: 0.417, r: 0.092, cx: 0.119, cz: -0.003, t: 41 };

function ringPoint(R, a, r, lift = 0) {
  const t = THREE.MathUtils.degToRad(R.t);
  const X = V(Math.cos(t), -Math.sin(t), 0), n = V(Math.sin(t), Math.cos(t), 0);
  return V(R.cx, R.y, R.cz)
    .addScaledVector(X, Math.sin(a) * r)
    .addScaledVector(V(0, 0, 1), Math.cos(a) * r)
    .addScaledVector(n, lift);
}

// ---------- texture layout (512 px) ----------
const BODY_H = 384;                 // body strip: u round the sack, rim at the top, ground at the bottom
const profile = [...RINGS.map(R => [R.r, R.y]), [RIM.r + 0.012, RIM.y]];
const len = [0];
for (let i = 1; i < profile.length; i++)
  len.push(len[i - 1] + Math.hypot(profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1]));
const ringPy = len.map(l => 2 + (BODY_H - 4) * (1 - l / len[len.length - 1]));
const uvPx = (x, y) => [x / 512, 1 - y / 512];

const TEAR = { x: 0.004, y: 0.141 };   // centre of the rip's upper arm    // column and height within band 1 -> 2
const pyAt = h => {
  for (let i = 0; i < RINGS.length - 1; i++)
    if (h <= RINGS[i + 1].y)
      return ringPy[i] + (ringPy[i + 1] - ringPy[i]) * (h - RINGS[i].y) / (RINGS[i + 1].y - RINGS[i].y);
  return ringPy[5];
};
const TEAR_R = 0.178;               // radius of the sack there, to lay the rip out in millimetres
// the rip in mm from TEAR (x right, y up): a drooping arm, then a short leg down
const RIP = [[-50, 5, 1], [-30, 3, 4], [-4, 2, 5.5], [20, -2, 6.5], [40, -9, 8], [45, -26, 5], [44, -47, 1]];

function paint() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  const img = g.createImageData(512, 512);
  const D = img.data;

  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const sm = t => t * t * (3 - 2 * t);
  // value noise that wraps every 512 px across
  const noise = (x, y, cell) => {
    const w = Math.round(512 / cell), fx = x / cell, fy = y / cell;
    const ix = Math.floor(fx), iy = Math.floor(fy), tx = sm(fx - ix), ty = sm(fy - iy);
    const h = (i, j) => hash(((i % w) + w) % w, j);
    return (h(ix, iy) * (1 - tx) + h(ix + 1, iy) * tx) * (1 - ty) +
           (h(ix, iy + 1) * (1 - tx) + h(ix + 1, iy + 1) * tx) * ty;
  };
  const clamp = v => Math.max(0, Math.min(1, v));
  const smooth = (a, b, v) => sm(clamp((v - a) / (b - a)));
  const mix = (col, to, k) => { for (let i = 0; i < 3; i++) col[i] += (to[i] - col[i]) * k; };
  const wrapDu = (a, b) => { let d = a - b; d -= Math.round(d); return d; };

  const heightAt = py => {
    for (let i = 0; i < RINGS.length - 1; i++)
      if (py <= ringPy[i] && py >= ringPy[i + 1])
        return RINGS[i].y + (RINGS[i + 1].y - RINGS[i].y) * (ringPy[i] - py) / (ringPy[i] - ringPy[i + 1]);
    return py > ringPy[0] ? 0 : 0.4;
  };

  const neckPy = ringPy[5];
  // folds running down from the neck: u, length px, half width (in u), strength
  const folds = [
    [0.085, 190, 0.020, 1.00], [0.245, 120, 0.016, 0.75], [0.40, 215, 0.022, 0.95],
    [0.585, 140, 0.018, 0.85], [0.755, 235, 0.021, 1.00], [0.915, 100, 0.015, 0.80],
    [0.165, 70, 0.012, 0.60], [0.665, 80, 0.012, 0.55], [0.50, 62, 0.011, 0.55],
  ];

  const BASE = [101, 114, 122];     // faded grey-blue canvas

  for (let y = 0; y < BODY_H; y++) {
    for (let x = 0; x < 512; x++) {
      const u = x / 512, h = heightAt(y);
      const col = BASE.slice();
      // slow unevenness and fine grain
      let v = (noise(x, y, 64) - 0.5) * 0.13 + (noise(x + 91, y + 17, 16) - 0.5) * 0.06;
      v += (noise(x, y, 2) - 0.5) * 0.085 + (hash(x, y) - 0.5) * 0.045;

      // folds: a soft dark crease with a lit lip beside it
      const down = y - neckPy;
      for (let i = 0; i < folds.length; i++) {
        const [fu, L, w, s] = folds[i];
        if (down < -4 || down > L) continue;
        const bend = (noise(i * 37, y, 32) - 0.5) * 0.022 + (down / L) * (i % 2 ? 0.018 : -0.014);
        const d = wrapDu(u, fu + bend) / (w * (0.55 + 0.75 * down / L));
        const fade = s * (1 - smooth(L * 0.45, L, down));
        v += fade * (-0.27 * Math.exp(-d * d) + 0.17 * Math.exp(-((d - 1.55) ** 2)));
      }
      // gathered pleats between cord and hem
      if (y < neckPy + 6) {
        const p = Math.cos((u * 6 - 0.5) * TAU);   // -1 on the ridges, +1 in the valleys
        const near = 0.45 + 0.55 * smooth(0, neckPy, y);
        v -= 0.17 * near * Math.sign(p) * Math.pow(Math.abs(p), 1.5);
        v -= 0.16 * smooth(neckPy - 14, neckPy + 2, y);
      }
      // shade tucked under the cord
      v -= 0.20 * Math.exp(-(((y - neckPy - 7) / 6) ** 2));
      for (let i = 0; i < 3; i++) col[i] *= 1 + v;

      // hem at the mouth, with a stitched line
      const hem = 11;
      if (y > hem - 3 && y < hem + 3) mix(col, y < hem ? [62, 72, 82] : [156, 169, 178], 0.45 * (1 - Math.abs(y - hem) / 3));
      if (Math.abs(y - (hem - 4)) < 1.2 && x % 9 < 5) mix(col, [178, 180, 170], 0.45);
      // one side seam
      const sx = wrapDu(u, 0.29) * 512;
      if (y > neckPy + 8) {
        mix(col, [58, 68, 78], 0.50 * Math.exp(-(sx * sx) / 3));
        mix(col, [160, 172, 182], 0.40 * Math.exp(-((sx - 3.5) ** 2) / 4));
        if (Math.abs(sx + 5) < 1.1 && y % 9 < 5) mix(col, [170, 174, 168], 0.38);
      }

      // dust on the top folds, heaviest on the side that faces up
      const top = y < neckPy ? (0.75 - 0.25 * smooth(0, neckPy, y)) : 1 - smooth(neckPy + 25, neckPy + 95, y);
      if (top > 0) {
        const upSide = 0.55 + 0.45 * Math.max(0, Math.cos((u - 0.73) * TAU));
        const ridge = 0.72 + 0.28 * Math.cos(u * 6 * TAU);
        const n = noise(x, y, 32) * 0.55 + noise(x + 5, y + 9, 8) * 0.3 + noise(x, y, 3) * 0.15;
        mix(col, [170, 157, 132], clamp(top * upSide * ridge * smooth(0.22, 0.70, n) * 1.30) * 0.90);
      }

      // the hollow below the neck, a little shaded
      const hx = wrapDu(u, 0.75) / 0.085, hy = (h - 0.222) / 0.045;
      const hollow = Math.exp(-(hx * hx + hy * hy));
      for (let i = 0; i < 3; i++) col[i] *= 1 - 0.20 * hollow;

      // damp foot, rising unevenly
      const tide = 0.088
        + (noise(x, 3, 128) - 0.5) * 0.120 + (noise(x, 7, 32) - 0.5) * 0.055
        + 0.030 * Math.exp(-((wrapDu(u, 0.13) / 0.07) ** 2)) + 0.022 * Math.exp(-((wrapDu(u, 0.62) / 0.05) ** 2));
      const rag = (noise(x, y, 8) - 0.5) * 0.026 + (noise(x, y, 3) - 0.5) * 0.010;
      const wet = 1 - smooth(tide - 0.010, tide + 0.012, h + rag);
      if (wet > 0) {
        const deep = 0.80 + 0.20 * (1 - smooth(0, tide, h)) + (noise(x, y, 16) - 0.5) * 0.25;
        mix(col, [50, 62, 71], clamp(wet * deep) * 0.66);
      }
      // the faint brown line the water leaves at its highest
      const line = Math.exp(-(((h + rag - tide - 0.008) / 0.010) ** 2));
      mix(col, [86, 83, 68], line * 0.38 * smooth(0.25, 0.7, noise(x, y + 50, 32)));

      // the tear: a drooping L, dark inside, frayed at the lips
      const mx = wrapDu(u, TEAR.x / TEAR_R / TAU) * TAU * TEAR_R * 1000, my = (h - TEAR.y) * 1000;
      if (Math.abs(mx) < 75 && my > -75 && my < 35) {
        let d = 99;
        for (let i = 0; i < RIP.length - 1; i++) {
          const [ax, ay, aw] = RIP[i], [bx, by, bw] = RIP[i + 1];
          const t = clamp(((mx - ax) * (bx - ax) + (my - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2));
          d = Math.min(d, Math.hypot(mx - ax - (bx - ax) * t, my - ay - (by - ay) * t) - (aw + (bw - aw) * t));
        }
        d += (noise(x, y, 8) - 0.5) * 4 + (noise(x, y, 3) - 0.5) * 3;
        const fray = Math.exp(-(((d - 1.8) / 2.2) ** 2));
        mix(col, [163, 168, 163], fray * smooth(0.3, 0.8, noise(x, y, 16)) * 0.6);
        mix(col, [52, 60, 68], Math.exp(-(((d - 7) / 5) ** 2)) * 0.28);
        mix(col, [30, 32, 35], 1 - smooth(-1.2, 1.2, d));
      }

      const o = (y * 512 + x) * 4;
      D[o] = col[0]; D[o + 1] = col[1]; D[o + 2] = col[2]; D[o + 3] = 255;
    }
  }

  // lower strip: base, inside of the mouth, sock, cord
  for (let y = BODY_H; y < 512; y++) {
    for (let x = 0; x < 512; x++) {
      const px = x % 128, py = y - BODY_H, tile = x >> 7;
      let v = (noise(x, y, 32) - 0.5) * 0.16 + (noise(x, y, 2) - 0.5) * 0.09;
      let col;
      if (tile === 0) {             // underside: damp and grimy
        col = [72, 83, 91];
        v += (noise(x, y, 16) - 0.5) * 0.2;
      } else if (tile === 1) {      // down into the neck
        const d = Math.hypot(px - 64, py - 64) / 62;
        const a = Math.atan2(py - 64, px - 64);
        col = [22, 26, 31];
        mix(col, [112, 124, 132], smooth(0.15, 1.0, d));
        v += 0.20 * Math.cos(a * 6) * clamp(d);
        mix(col, [170, 162, 142], smooth(0.62, 1.0, d) * smooth(0.35, 0.75, noise(x, y, 8)) * 0.5);
      } else if (tile === 2) {      // limp knit, dull red-brown; top tucked in, ribbed cuff at the foot
        col = [98, 58, 49];
        const cuff = smooth(92, 98, py);
        const rib = Math.sin((px + (noise(x, y, 16) - 0.5) * 7) * TAU / (8 + 2 * cuff));
        v += (0.055 + 0.13 * cuff) * rib + (noise(x, y, 4) - 0.5) * 0.13;
        v -= 0.34 * (1 - smooth(4, 40, py));                        // in the shadow of the rip
        const crease = py - 70 - 7 * Math.sin(px / 21) - (noise(x, y, 16) - 0.5) * 6;
        v += -0.27 * Math.exp(-((crease / 5) ** 2)) + 0.14 * Math.exp(-(((crease - 10) / 6) ** 2));
        v += 0.12 * Math.exp(-(((py - 46) / 12) ** 2)) * noise(x, y, 32);
        v -= 0.16 * Math.exp(-(((py - 94) / 2.5) ** 2));            // where the cuff begins
        mix(col, [132, 116, 101], smooth(0.45, 0.80, noise(x + 40, y, 16)) * 0.38);   // faded and dusty
        mix(col, [64, 50, 44], smooth(0.50, 0.82, noise(x, y + 30, 32)) * smooth(60, 125, py) * 0.6);
      } else {                      // cord: twisted, greyed cotton
        col = [158, 147, 123];
        const tw = Math.sin((px + py * 0.55) * TAU / 11);
        v += 0.17 * tw + (noise(x, y, 8) - 0.5) * 0.16;
      }
      for (let i = 0; i < 3; i++) col[i] *= 1 + v;
      const o = (y * 512 + x) * 4;
      D[o] = col[0]; D[o + 1] = col[1]; D[o + 2] = col[2]; D[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);

  // a few loose threads across the tear
  const px = mm => mm / 1000 / TEAR_R / TAU * 512;
  g.lineCap = "round";
  // from lip to lip or hanging loose: x, y, dx, dy in mm
  const threads = [[-30, 10, 3, -12], [-14, 11, -2, -9], [8, 11, 4, -13], [27, 7, -3, -8],
    [52, -16, -10, -5], [55, -30, -8, -9], [38, -36, 4, -12], [-44, 4, -6, -10], [46, 1, 6, -9]];
  for (const [x, y, dx, dy] of threads) {
    g.strokeStyle = `rgba(160,166,162,${0.35 + rnd() * 0.3})`;
    g.lineWidth = 0.9 + rnd() * 0.4;
    for (const off of [0, 512]) {
      const X = px(TEAR.x * 1000 + x) + off, Y = pyAt(TEAR.y + y / 1000);
      g.beginPath(); g.moveTo(X, Y);
      g.quadraticCurveTo(X + px(dx) * 0.2, (Y + pyAt(TEAR.y + (y + dy) / 1000)) / 2,
        X + px(dx), pyAt(TEAR.y + (y + dy) / 1000));
      g.stroke();
    }
  }
  return c;
}

export default function make() {
  const tris = [];                  // {p, uv, g}: g is the smoothing group
  const tri = (g, a, b, c) => tris.push({ g, p: [a[0], b[0], c[0]], uv: [a[1], b[1], c[1]] });

  // ---------- sack ----------
  const rings = RINGS.map((R, j) =>
    Array.from({ length: N + 1 }, (_, i) => {
      const k = i % N;
      return [ringPoint(R, k / N * TAU, R.r * R.m[k]), uvPx(i / N * 512, ringPy[j])];
    }));
  for (let j = 0; j < rings.length - 1; j++)
    for (let i = 0; i < N; i++) {
      const a = rings[j][i], b = rings[j][i + 1], c = rings[j + 1][i + 1], d = rings[j + 1][i];
      // turn the diagonal about, so the lumps don't twist one way
      if ((i + j) % 2) { tri("sack", a, b, c); tri("sack", a, c, d); }
      else { tri("sack", a, b, d); tri("sack", b, c, d); }
    }

  // the hem above the cord: six rounded pleats, two rim points for every side below
  const M = N * 2;
  const rimPos = Array.from({ length: M }, (_, i) => {
    const s = i % 4, pleat = Math.floor(i / 4);
    const rm = [1.13, 1.03, 0.78, 1.03][s] * [1.10, 0.90, 1.14, 0.94, 1.04, 0.88][pleat];
    const lift = [-0.008, 0.006, 0.000, 0.006][s] + [0.006, -0.016, 0.008, -0.006, 0.010, -0.020][pleat];
    return ringPoint(RIM, i / M * TAU, RIM.r * rm, lift);
  });
  const rim = Array.from({ length: M + 1 }, (_, i) => [rimPos[i % M], uvPx(i / M * 512, ringPy[6])]);
  const neck = rings[5];
  for (let i = 0; i < N; i++) {
    tri("sack", neck[i], neck[i + 1], rim[2 * i + 1]);
    tri("sack", neck[i], rim[2 * i + 1], rim[2 * i]);
    tri("sack", neck[i + 1], rim[2 * i + 2], rim[2 * i + 1]);
  }

  // inside of the mouth
  const deep = ringPoint(RIM, 0, 0, -0.052);
  const inUv = i => uvPx(192 + Math.sin(i / M * TAU) * 61, BODY_H + 64 + Math.cos(i / M * TAU) * 61);
  for (let i = 0; i < M; i++)
    tri("mouth", [rimPos[i], inUv(i)], [rimPos[(i + 1) % M], inUv(i + 1)], [deep, uvPx(192, BODY_H + 64)]);

  // underside
  const foot = rings[0].slice(0, N).map(([p]) => [p, uvPx(64 + p.x * 320, BODY_H + 64 + p.z * 320)]);
  for (let i = 1; i < N - 1; i++) tri("base", foot[0], foot[i + 1], foot[i]);

  // ---------- cord round the neck ----------
  const NK = RINGS[5];
  const cord = [[0.0445, -0.011], [0.064, -0.001], [0.0445, 0.011]];
  const cordAt = (i, s) => {
    const k = i % N, [r, lift] = cord[s];
    const sag = 0.003 * Math.cos(k / N * TAU);
    return [ringPoint(NK, k / N * TAU, r * (1 + (NK.m[k] - 1) * 0.7), lift - sag),
            uvPx(386 + i * 10, BODY_H + 12 + s * 12)];
  };
  for (let i = 0; i < N; i++)
    for (let s = 0; s < 2; s++) {
      tri("cord" + s, cordAt(i, s), cordAt(i + 1, s), cordAt(i + 1, s + 1));
      tri("cord" + s, cordAt(i, s), cordAt(i + 1, s + 1), cordAt(i, s + 1));
    }

  // front surface of the sack at (x, y)
  const sackTris = tris.filter(t => t.g === "sack"), ray = new THREE.Ray(), hit = V(0, 0, 0);
  const onSack = (x, y, off) => {
    ray.set(V(x, y, 1), V(0, 0, -1));
    let z = -1;
    for (const t of sackTris)
      if (ray.intersectTriangle(t.p[0], t.p[1], t.p[2], false, hit)) z = Math.max(z, hit.z);
    return V(x, y, z + off);
  };

  // two loose ends from the front of the cord, lying on the shoulder
  const tail = (g, pts, radii) => {
    const loops = pts.map((p, j) => {
      const dir = pts[Math.min(j + 1, pts.length - 1)].clone().sub(pts[Math.max(j - 1, 0)]).normalize();
      const a = V(1, 0, 0).addScaledVector(dir, -dir.x).normalize();
      const b = dir.clone().cross(a);
      return [0, 1, 2, 3].map(s => [
        p.clone().addScaledVector(a, Math.cos(s / 3 * TAU) * radii[j]).addScaledVector(b, Math.sin(s / 3 * TAU) * radii[j]),
        uvPx(388 + s * 14, BODY_H + 44 + j * 34)]);
    });
    for (let j = 0; j < pts.length - 1; j++)
      for (let s = 0; s < 3; s++) {
        tri(g, loops[j][s], loops[j][s + 1], loops[j + 1][s + 1]);
        tri(g, loops[j][s], loops[j + 1][s + 1], loops[j + 1][s]);
      }
    const e = loops[loops.length - 1];
    tri(g, e[0], e[1], e[2]);
  };
  const knotAt = ringPoint(NK, 0.15, 0.058, -0.002);
  tail("tailA", [knotAt, onSack(0.056, 0.312, 0.009), onSack(0.028, 0.232, 0.010)], [0.0072, 0.0070, 0.0110]);
  tail("tailB", [knotAt.clone().add(V(0.012, -0.004, -0.002)), onSack(0.128, 0.272, 0.010)], [0.0070, 0.0110]);

  // ---------- knitted cloth sagging out of the tear ----------
  // each point: mm right of the tear, height, mm clear of the canvas
  const knit = row => row.map(([mx, y, off]) => [
    onSack(TEAR.x + mx / 1000, y, off / 1000),
    uvPx(320 + mx * 1.3, BODY_H + 2 + (0.148 - y) / 0.080 * 124)]);
  const tuck = knit([[-36, 0.1445, -3], [1, 0.147, -3], [39, 0.137, -3]]);
  const belly = knit([[-42, 0.127, 4], [-23, 0.121, 13], [0, 0.124, 9], [23, 0.117, 14], [46, 0.118, 4]]);
  const crease = knit([[-46, 0.105, 4], [-22, 0.097, 6], [2, 0.106, 5], [27, 0.094, 6], [47, 0.096, 4]]);
  const cuff = knit([[-41, 0.087, 8], [-21, 0.075, 12], [1, 0.082, 7], [21, 0.071, 11], [42, 0.078, 6]]);
  // tucked edge (3 points) to the sag (5)
  for (const [a, b, c] of [
    [belly[0], belly[1], tuck[0]], [belly[1], tuck[1], tuck[0]], [belly[1], belly[2], tuck[1]],
    [belly[2], belly[3], tuck[1]], [belly[3], tuck[2], tuck[1]], [belly[3], belly[4], tuck[2]]]) tri("knit", a, b, c);
  const band = (g, low, high) => {
    for (let i = 0; i < low.length - 1; i++) {
      if (i % 2) { tri(g, low[i], low[i + 1], high[i]); tri(g, low[i + 1], high[i + 1], high[i]); }
      else { tri(g, low[i], low[i + 1], high[i + 1]); tri(g, low[i], high[i + 1], high[i]); }
    }
  };
  band("knit", crease, belly);
  band("cuff", cuff, crease);

  // ---------- normals: smooth inside a group, hard between groups ----------
  const key = (g, p) => g + "|" + p.x.toFixed(4) + "," + p.y.toFixed(4) + "," + p.z.toFixed(4);
  const sum = new Map();
  for (const t of tris) {
    const [a, b, c] = t.p;
    const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    t.n = n;
    for (let i = 0; i < 3; i++) {
      const p = t.p[i], e1 = t.p[(i + 1) % 3].clone().sub(p), e2 = t.p[(i + 2) % 3].clone().sub(p);
      const k = key(t.g, p);
      if (!sum.has(k)) sum.set(k, V(0, 0, 0));
      sum.get(k).addScaledVector(n, e1.angleTo(e2));
    }
  }
  const pos = [], nor = [], uv = [];
  for (const t of tris)
    for (let i = 0; i < 3; i++) {
      const n = t.g === "base" ? t.n : sum.get(key(t.g, t.p[i])).clone().normalize();
      pos.push(t.p[i].x, t.p[i].y, t.p[i].z);
      nor.push(n.x, n.y, n.z);
      uv.push(t.uv[i][0], t.uv[i][1]);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));

  const map = new THREE.CanvasTexture(paint());
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  map.wrapS = THREE.RepeatWrapping;
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.93, metalness: 0, side: THREE.DoubleSide });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "laundry_bag";
  const group = new THREE.Group();
  group.name = "laundry_bag";
  group.add(mesh);
  return group;
}
