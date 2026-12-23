// A junk coil of 14 mm steel wire rope: three loose turns lying flat, a thimbled
// eye at one end, the other end loosened into five strands.
// Everything is laid out in millimetres and scaled to metres at the end.
import * as THREE from "three";

const R = 8.8;            // circumradius of the three-sided rope section
const CIRC = 3 * Math.sqrt(3) * R; // its perimeter

// PATH START
const TAU = Math.PI * 2;
const THETA0 = 148 * Math.PI / 180;
const TURNS = 2.7;
const LOW = R / 2;        // centre height of rope lying on the ground

// smooth curve through [t, value] keys, so the turns have no flats or kinks
function spline(list, t) {
  let i = 0;
  while (i < list.length - 2 && t > list[i + 1][0]) i++;
  const p = (k) => list[Math.min(list.length - 1, Math.max(0, k))];
  const [a, b] = [p(i), p(i + 1)], h = b[0] - a[0], k = Math.min(1, Math.max(0, (t - a[0]) / h));
  const slope = (j) => (p(j + 1)[1] - p(j - 1)[1]) / (p(j + 1)[0] - p(j - 1)[0]);
  const m0 = slope(i) * h, m1 = slope(i + 1) * h, k2 = k * k, k3 = k2 * k;
  return (2 * k3 - 3 * k2 + 1) * a[1] + (k3 - 2 * k2 + k) * m0 + (-2 * k3 + 3 * k2) * b[1] + (k3 - k2) * m1;
}
const RADIUS = [[0, 224], [0.3, 219], [0.65, 204], [1.0, 199], [1.35, 222], [1.7, 226], [2.0, 204], [2.3, 214], [2.5, 232], [2.7, 258]];

function coil(t) {
  const th = THETA0 + TAU * t, r = spline(RADIUS, t);
  const cx = 6 * Math.sin(TAU * 0.55 * t + 2.0), cz = 5 * Math.sin(TAU * 0.8 * t + 0.4);
  return [cx + r * Math.cos(th), cz + r * Math.sin(th)];
}

function ropePath() {
  const p0 = coil(0), p1 = coil(0.02);
  let fx = p0[0] - p1[0], fz = p0[1] - p1[1];
  const l = Math.hypot(fx, fz); fx /= l; fz /= l;
  // swing the eye a little outward so the later turns pass inside it
  const a = 17 * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  [fx, fz] = [fx * c - fz * s, fx * s + fz * c];
  const nx = -fz, nz = fx;
  const local = (f, n, y) => [p0[0] + fx * f + nx * n, y, p0[1] + fz * f + nz * n];
  // a round teardrop, ten joints
  const eye = [
    local(6, 8.5, 11), local(36, 11, 9), local(62, 32, 5), local(93, 43, LOW), local(122, 33, LOW),
    local(136, 0, LOW), local(122, -33, LOW), local(93, -43, LOW), local(62, -32, 5), local(34, -11, 10),
  ];

  // lay the rope down in order: each stretch rests on the ground or on what is under it
  const N = 900, T0 = 0.028;
  const dense = [];
  for (let i = 0; i <= N; i++) {
    const t = T0 + (TURNS - T0) * i / N, [x, z] = coil(t);
    const k = Math.min(1, Math.max(0, (t - T0) / 0.1));
    dense.push({ x, z, t, y: 11 - (11 - LOW) * k });
  }
  let along = 0;
  dense.forEach((d, i) => {
    if (i) along += Math.hypot(d.x - dense[i - 1].x, d.z - dense[i - 1].z);
    d.s = along;
  });
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < dense.length; i++) {
      const d = dense[i];
      for (let j = 0; j < i; j++) {
        const e = dense[j];
        if (d.s - e.s < 80) break;
        const g = Math.hypot(d.x - e.x, d.z - e.z);
        if (g < 16) d.y = Math.max(d.y, e.y + 13.8 * Math.sqrt(1 - (g / 16) ** 2));
      }
    }
    // ramp up to and down from each crossing
    const ys = dense.map((d) => d.y);
    dense.forEach((d) => dense.forEach((e, j) => { d.y = Math.max(d.y, ys[j] - 0.14 * Math.abs(d.s - e.s)); }));
  }
  const height = (t) => {
    const i = Math.round((t - T0) / (TURNS - T0) * N);
    let sum = 0, n = 0;
    for (let k = i - 8; k <= i + 8; k++) if (dense[k]) { sum += dense[k].y; n++; }
    return sum / n;
  };

  const COIL = 43; // sixteen joints a turn
  const pts = eye.slice(), turnAt = eye.map(() => 0);
  for (let i = 0; i < COIL; i++) {
    const t = T0 + (TURNS - T0) * i / (COIL - 1), [x, z] = coil(t);
    pts.push([x, height(t), z]);
    turnAt.push(t);
  }
  const e = coil(TURNS), q = coil(TURNS - 0.01);
  const heading = Math.atan2(e[1] - q[1], e[0] - q[0]);
  return { pts, turnAt, heading, ferrule: { fx, fz, local }, eyeCount: eye.length };
}
// PATH END

// ---------- small vector help ----------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => mul(a, 1 / (len(a) || 1));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

// ---------- noise ----------
function hash(x, y, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (v) => v * v * (3 - 2 * v);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const l = (a, b, k) => a + (b - a) * k;
  return l(
    l(l(hash(xi, yi, zi), hash(xi + 1, yi, zi), u), l(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), u), v),
    l(l(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), u), l(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), u), v), w);
}
const fbm = (p, s) => noise(p[0] / s, p[1] / s, p[2] / s) * 0.55 + noise(p[0] / s * 2.3 + 7, p[1] / s * 2.3, p[2] / s * 2.3) * 0.3 +
  noise(p[0] / s * 5.1, p[1] / s * 5.1 + 3, p[2] / s * 5.1) * 0.15;

// ---------- texture atlas ----------
const SIZE = 1024;
const STEEL = [96, 86, 75], STEEL_HI = [137, 128, 116], GREASE = [27, 23, 19], GRIT = [128, 112, 90];
const RUST = [88, 58, 38], RUST_LIGHT = [124, 79, 46], RUST_DARK = [55, 39, 29];

// paint a rectangle of the atlas; fn(px, py) gives { c: rgb, h: height in mm }
function paint(col, hgt, x0, y0, w, h, fn) {
  for (let y = y0; y < y0 + h && y < SIZE; y++) {
    for (let x = x0; x < x0 + w && x < SIZE; x++) {
      const r = fn(x, y), i = (y * SIZE + x);
      col[i * 4] = r.c[0]; col[i * 4 + 1] = r.c[1]; col[i * 4 + 2] = r.c[2]; col[i * 4 + 3] = 255;
      hgt[i] = r.h;
    }
  }
}

// plain old steel: fine grain and slow unevenness
function steel(p, px, py, base = STEEL) {
  const grain = (noise(px / 1.7, py / 1.7, 3) - 0.5) * 0.13;
  const slow = (fbm(p, 70) - 0.5) * 0.34;
  return mul(base, 1 + grain + slow);
}
function rustColour(p, px, py) {
  let c = mix(RUST_DARK, RUST, smooth(0.3, 0.62, fbm(p, 17)));
  c = mix(c, RUST_LIGHT, smooth(0.56, 0.76, fbm(add(p, [31, 5, 9]), 9)) * 0.85);
  return mul(c, 0.9 + noise(px / 1.6, py / 1.6, 11) * 0.22);
}

export default function make() {
  const colData = new Uint8ClampedArray(SIZE * SIZE * 4);
  const hgt = new Float32Array(SIZE * SIZE);
  for (let i = 0; i < SIZE * SIZE; i++) colData.set([...STEEL, 255], i * 4);

  const { pts, ferrule, eyeCount, turnAt, heading } = ropePath();

  const tubes = { pos: [], nor: [], uv: [] };
  const sheet = { pos: [], nor: [], uv: [] };
  // canvas pixel -> uv (flipY)
  const UV = (x, y) => [x / SIZE, 1 - y / SIZE];
  const tri = (G, a, b, c, na, nb, nc, ta, tb, tc) => {
    G.pos.push(...a, ...b, ...c); G.nor.push(...na, ...nb, ...nc); G.uv.push(...ta, ...tb, ...tc);
  };
  // a flat triangle, wound so it faces `away`
  const flat = (G, a, b, c, away, ta, tb, tc) => {
    let n = norm(cross(sub(b, a), sub(c, a)));
    if (dot(n, away) < 0) { n = mul(n, -1); [b, c] = [c, b]; [tb, tc] = [tc, tb]; }
    tri(G, a, b, c, n, n, n, ta, tb, tc);
  };

  // ---------- the rope: one three-sided tube, a flat face underneath ----------
  const n = pts.length;
  const dirs = [];
  for (let i = 0; i < n - 1; i++) dirs.push(norm(sub(pts[i + 1], pts[i])));
  const rings = pts.map((p, i) => {
    const t = norm(add(dirs[Math.max(0, i - 1)], dirs[Math.min(n - 2, i)]));
    const side = norm(cross(t, [0, 1, 0]));
    const up = norm(cross(side, t));
    const bend = i > 0 && i < n - 1 ? Math.min(1.18, 1 / Math.max(0.6, dot(t, dirs[i]))) : 1;
    return [0, 1, 2, 3].map((k) => {
      const a = (90 + 120 * k) * Math.PI / 180;
      const d = add(mul(side, Math.cos(a)), mul(up, Math.sin(a)));
      const w = add(mul(side, Math.cos(a) * bend), mul(up, Math.sin(a)));
      return { p: add(p, mul(w, R)), n: d };
    });
  });
  const along = [0];
  for (let i = 1; i < n; i++) along.push(along[i - 1] + len(sub(pts[i], pts[i - 1])));

  // cut the length into rows of the atlas
  const PPM = 1.82, ROW = 88, PAD = 4, MAXLEN = (SIZE - PAD * 2) / PPM;
  const rows = [];
  for (let i = 0, start = 0; i < n - 1; i++) {
    if (!rows.length || along[i + 1] - along[start] > MAXLEN) { start = i; rows.push({ a: i, b: i + 1 }); }
    else rows[rows.length - 1].b = i + 1;
  }
  const around = ROW - PAD * 2;
  rows.forEach((row, k) => {
    const y0 = k * ROW, s0 = along[row.a];
    for (let i = row.a; i < row.b; i++) {
      const x0 = PAD + (along[i] - s0) * PPM, x1 = PAD + (along[i + 1] - s0) * PPM;
      for (let j = 0; j < 3; j++) {
        const a = rings[i][j], b = rings[i][j + 1], c = rings[i + 1][j], d = rings[i + 1][j + 1];
        const va = y0 + PAD + around * (1 - j / 3), vb = y0 + PAD + around * (1 - (j + 1) / 3);
        tri(tubes, a.p, c.p, b.p, a.n, c.n, b.n, UV(x0, va), UV(x1, va), UV(x0, vb));
        tri(tubes, b.p, c.p, d.p, b.n, c.n, d.n, UV(x0, vb), UV(x1, va), UV(x1, vb));
      }
    }
    // paint the row, pixel by pixel, from where it sits in the world
    paint(colData, hgt, 0, y0, SIZE, ROW, (px, py) => {
      const s = s0 + (px + 0.5 - PAD) / PPM;
      const turn = (y0 + PAD + around - (py + 0.5)) / around; // 0..1 around
      let i = row.a;
      while (i < row.b - 1 && s > along[i + 1]) i++;
      const f = clamp((s - along[i]) / (along[i + 1] - along[i]));
      const ang = (90 + 360 * turn) * Math.PI / 180;
      const side = norm(cross(dirs[i], [0, 1, 0])), up = norm(cross(side, dirs[i]));
      const nr = add(mul(side, Math.cos(ang)), mul(up, Math.sin(ang)));
      const p = add(mix(pts[i], pts[i + 1], f), mul(nr, 7));

      // six strands laid at a slant, fine wires running across each one
      const ph = turn * 6 + s / 17;
      const u = ph - Math.floor(ph);
      const hump = Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2));
      const wire = Math.sin(TAU * (u * 4.5 - s / 23));
      const groove = 1 - smooth(0.02, 0.2, Math.min(u, 1 - u));
      let h = hump * 1.55 + wire * 0.13 * hump;

      let c = steel(p, px, py);
      c = mul(c, 0.8 + 0.27 * hump + 0.055 * wire);
      // worn bright on the crowns that face up
      const crown = smooth(0.75, 1, hump) * smooth(0.25, 0.95, nr[1]) * smooth(0.4, 0.68, fbm(add(p, [9, 80, 2]), 55));
      c = mix(c, STEEL_HI, crown * 0.8);

      // dull rust over the bottom turn, in soft ragged patches
      const t = turnAt[i] + (turnAt[i + 1] - turnAt[i]) * f;
      const low = 1 - smooth(0.85, 1.35, t + (fbm(p, 60) - 0.5) * 0.7);
      const patch = smooth(0.34, 0.58, fbm(add(p, [50, 0, 20]), 85));
      const under = smooth(0.2, -0.7, nr[1]);
      let rust = clamp(low * patch * 1.25 + under * (0.25 + low * 0.3));
      rust *= smooth(0.12, 0.42, fbm(add(p, [0, 40, 0]), 7) + groove * 0.12);
      if (i < eyeCount - 1) rust *= 0.55;
      c = mix(c, mul(rustColour(p, px, py), 0.82 + 0.26 * hump), rust * 0.95);

      // black old grease lying in the lay, heavier in some stretches
      const gz = smooth(0.37, 0.61, fbm(add(p, [-70, 11, 33]), 62));
      const g = clamp(groove * (0.45 + 0.55 * gz) + gz * smooth(0.45, 0.75, fbm(p, 13)) * 0.8);
      const clot = smooth(0.6, 0.73, fbm(add(p, [5, -31, 61]), 34)) * smooth(0.3, 0.6, fbm(p, 8) + groove * 0.2);
      c = mix(c, GREASE, Math.max(g * 0.93, clot * 0.75));
      h += g * (1 - hump) * 0.45;
      // grit caught in the grease
      const gr = noise(px / 2.1, py / 2.1, 77);
      if (gr > 0.74 && g > 0.45) {
        const k = smooth(0.74, 0.86, gr) * smooth(0.45, 0.8, g);
        c = mix(c, GRIT, k * 0.7); h += k * 0.35;
      }
      return { c, h };
    });
  });

  // ---------- the free end: the last 90 mm loosens into five strands ----------
  const stripY = rows.length * ROW;          // strands
  const partY = stripY + 40;                 // ferrule, thimble, cut ends
  const end = pts[n - 1], d = dirs[n - 2];
  const last = rings[n - 1];
  flat(tubes, last[0].p, last[1].p, last[2].p, d, UV(940, partY + 10), UV(975, partY + 70), UV(905, partY + 70));
  paint(colData, hgt, 896, partY, 88, 84, (px, py) => {
    const k = noise(px / 6, py / 6, 5);
    return { c: mix(GREASE, STEEL, smooth(0.5, 0.75, k)), h: k * 1.2 };
  });

  // [degrees off the rope (minus is outward), length, root across, root up, waves]
  const burst = [
    [-20, 72, -5.5, 0, [2, -3, 3, -1]],
    [-11, 102, -3, 5, [-3, 3.5, -2, 1]],
    [-1, 86, 0, 0, [2.5, -2.5, 3, -1]],
    [8, 108, 3, 5, [-2, 3, -3.5, 1]],
    [15, 62, 5.5, 0, [2.5, -2.5, 2, 0]],
  ];
  const SPPM = 4.2, SR = 3.8;
  burst.forEach(([deg, L, across, lift, wave], i) => {
    // walk out along the rope's own curve, a little off to one side
    let x = end[0] - Math.cos(heading) * 6 - Math.sin(heading) * across;
    let z = end[2] - Math.sin(heading) * 6 + Math.cos(heading) * across;
    const line = [[x, end[1] + lift, z]];
    for (let k = 1; k <= 4; k++) {
      const u = L * (k - 0.5) / 4;
      const h = heading + u / 260 + deg * Math.PI / 180 * Math.min(1, 0.35 + u / 50);
      x += Math.cos(h) * L / 4; z += Math.sin(h) * L / 4;
      const fall = Math.max(0, 1 - k / 2.4);
      line.push([x - Math.sin(h) * wave[k - 1], Math.max(SR / 2, SR / 2 + (end[1] + lift - SR / 2) * fall), z + Math.cos(h) * wave[k - 1]]);
    }
    const stubs = line.map((p, k) => {
      const t = norm(sub(line[Math.min(4, k + 1)], line[Math.max(0, k - 1)]));
      const s1 = norm(cross(t, [0, 1, 0])), u1 = norm(cross(s1, t));
      return [0, 1, 2, 3].map((j) => {
        const a = (90 + 120 * j) * Math.PI / 180;
        const nn = add(mul(s1, Math.cos(a)), mul(u1, Math.sin(a)));
        return { p: add(p, mul(nn, SR)), n: nn };
      });
    });
    const X = (k) => 8 + (i % 3) * 20 + L * SPPM * k / 4;
    for (let k = 0; k < 4; k++) {
      const A = stubs[k], B = stubs[k + 1];
      for (let j = 0; j < 3; j++) {
        const va = stripY + 4 + 32 * (1 - j / 3), vb = stripY + 4 + 32 * (1 - (j + 1) / 3);
        tri(tubes, A[j].p, B[j].p, A[j + 1].p, A[j].n, B[j].n, A[j + 1].n, UV(X(k), va), UV(X(k + 1), va), UV(X(k), vb));
        tri(tubes, A[j + 1].p, B[j].p, B[j + 1].p, A[j + 1].n, B[j].n, B[j + 1].n, UV(X(k), vb), UV(X(k + 1), va), UV(X(k + 1), vb));
      }
    }
    const tip = stubs[4];
    flat(tubes, tip[0].p, tip[1].p, tip[2].p, sub(line[4], line[3]), UV(1000, partY + 8), UV(1016, partY + 34), UV(984, partY + 34));
  });
  // strands: a finer twist of wires, greasy at the root, rusting toward the tip
  paint(colData, hgt, 0, stripY, SIZE, 40, (px, py) => {
    const s = px / SPPM, turn = (py - stripY - 4) / 32;
    const ph = turn * 6 + s / 7;
    const u = ph - Math.floor(ph);
    const hump = Math.sin(Math.PI * u);
    const p = [s * 2, turn * 14, 400];
    let c = mul(steel(p, px, py), 0.78 + 0.45 * hump);
    const tipward = smooth(20, 85, s);
    c = mix(c, rustColour(p, px, py), smooth(0.45, 0.7, fbm(p, 30)) * (0.3 + 0.55 * tipward));
    const g = clamp((1 - smooth(8, 34, s + (fbm(p, 12) - 0.5) * 30)) + (1 - hump) * 0.55);
    c = mix(c, GREASE, g * 0.88);
    return { c, h: hump * 0.7 };
  });
  // the snapped ends: dull worn metal
  paint(colData, hgt, 980, partY, 44, 40, (px, py) => ({ c: mix(STEEL_HI, STEEL, noise(px / 4, py / 4, 9)), h: 0 }));

  // ---------- the pressed sleeve that closes the eye ----------
  const { fx, fz, local } = ferrule;
  const F = [fx, 0, fz];
  const hex = [[-19, 10], [-11, 22], [11, 22], [19, 10], [13, 0], [-13, 0]]; // [across, height]
  const back = hex.map(([a, y]) => local(-20, a, y)), front = hex.map(([a, y]) => local(34, a, y));
  const FW = 52, FH = 108; // pixels per face around, along
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6;
    const away = sub(mul(add(back[i], back[j]), 0.5), local(-20, 0, 11));
    const t0 = UV(4 + i * FW, partY + 4), t1 = UV(4 + (i + 1) * FW, partY + 4);
    const t2 = UV(4 + i * FW, partY + 4 + FH), t3 = UV(4 + (i + 1) * FW, partY + 4 + FH);
    flat(tubes, back[i], back[j], front[j], away, t0, t1, t3);
    flat(tubes, back[i], front[j], front[i], away, t0, t3, t2);
  }
  const capUV = (a, y) => UV(380 + (a + 20) * 1.8, partY + 60 - y * 1.8);
  for (const [ring, dirSign] of [[back, -1], [front, 1]]) {
    for (let i = 1; i < 5; i++) {
      flat(tubes, ring[0], ring[i], ring[i + 1], mul(F, dirSign), capUV(...hex[0]), capUV(...hex[i]), capUV(...hex[i + 1]));
    }
  }
  paint(colData, hgt, 0, partY, 372, FH + 8, (px, py) => {
    const face = (px - 4) / FW, v = clamp((py - partY - 4) / FH);
    const p = [face * 17, v * 54, 900];
    const fi = Math.floor(clamp(face, 0, 5.99));
    let c = steel(p, px, py, [108, 100, 90]);
    // two shallow die marks pressed round the sleeve
    let h = 0;
    for (const at of [0.3, 0.68]) {
      const q = (v - at) / 0.055;
      if (Math.abs(q) < 1) { h -= (1 - q * q) * 1.3; c = mul(c, 1 - 0.28 * (1 - q * q) + 0.2 * q * (1 - Math.abs(q))); }
    }
    // rust starts at the two mouths and on the faces near the ground
    const edge = Math.min(v, 1 - v);
    const low = fi >= 3 ? 0.35 : 0;
    const rust = smooth(0.42, 0.66, fbm(p, 14) + (1 - smooth(0, 0.2, edge)) * 0.26 + low * 0.4 - 0.05);
    c = mix(c, rustColour(p, px, py), rust * 0.9);
    const g = smooth(0.56, 0.74, fbm(add(p, [13, 70, 0]), 19) + (1 - smooth(0, 0.1, edge)) * 0.2);
    c = mix(c, GREASE, g * 0.85);
    // worn high corners
    const corner = 1 - smooth(0, 0.09, Math.abs(face - Math.round(face)));
    if (fi < 3) c = mix(c, STEEL_HI, corner * 0.6 * (1 - rust) * (1 - g));
    return { c, h };
  });
  paint(colData, hgt, 376, partY, 76, 68, (px, py) => {
    const p = [px / 2, py / 2, 950];
    let c = steel(p, px, py, [80, 72, 63]);
    c = mix(c, GREASE, smooth(0.42, 0.65, fbm(p, 9)) * 0.85);
    return { c, h: 0 };
  });

  // ---------- thimble: one sloping sheet from under the rope to the ground ----------
  // [along, across]
  const lipOut = [[36, 0], [64, 25], [93, 35], [117, 27], [129, 0], [117, -27], [93, -35], [64, -25]];
  const lipIn = [[53, 0], [70, 13], [92, 22], [109, 16], [116, 0], [109, -16], [92, -22], [70, -13]];
  const TW = 560, TX = 460, TY = partY;
  const per = [0];
  for (let i = 1; i <= 8; i++) {
    const a = lipIn[i - 1], b = lipIn[i % 8];
    per.push(per[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const tx = (i) => TX + 4 + (TW - 140) * per[i] / per[8];
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    const o0 = local(lipOut[i][0], lipOut[i][1], 13), o1 = local(lipOut[j][0], lipOut[j][1], 13);
    const i0 = local(lipIn[i][0], lipIn[i][1], 1), i1 = local(lipIn[j][0], lipIn[j][1], 1);
    const ya = TY + 92, yb = TY + 160;
    flat(sheet, o0, o1, i1, [0, 1, 0], UV(tx(i), ya), UV(tx(i + 1), ya), UV(tx(i + 1), yb));
    flat(sheet, o0, i1, i0, [0, 1, 0], UV(tx(i), ya), UV(tx(i + 1), yb), UV(tx(i), yb));
  }
  paint(colData, hgt, TX, TY + 88, TW - 130, Math.min(80, SIZE - TY - 88), (px, py) => {
    const v = py - TY - 92;
    const p = [(px - TX) / 2.4, v / 3, 1200];
    let c = steel(p, px, py, [134, 127, 114]);
    // a worn pale lip, then the groove's shade, grime toward the ground
    const edge = 1 - smooth(6, 16, Math.abs(v - 34));
    const rust = smooth(0.56, 0.76, fbm(p, 16) + smooth(40, 68, v) * 0.24 - 0.04);
    c = mix(c, rustColour(p, px, py), rust * 0.9);
    const g = smooth(0.6, 0.82, fbm(add(p, [40, 9, 0]), 14) + smooth(48, 68, v) * 0.25);
    c = mix(c, GREASE, g * 0.72);
    c = mix(c, [168, 161, 147], edge * 0.6 * (1 - g));
    c = mul(c, 1 - 0.3 * Math.max(0, 1 - Math.abs(v - 17) / 9));
    return { c, h: edge * 0.9 - Math.max(0, 1 - Math.abs(v - 17) / 9) };
  });

  // ---------- textures ----------
  const canvasOf = (data) => {
    const cv = document.createElement("canvas");
    cv.width = cv.height = SIZE;
    cv.getContext("2d").putImageData(new ImageData(data, SIZE, SIZE), 0, 0);
    return cv;
  };
  const nrm = new Uint8ClampedArray(SIZE * SIZE * 4);
  const at = (x, y) => hgt[clamp(y, 0, SIZE - 1) * SIZE + clamp(x, 0, SIZE - 1)];
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * 0.5 * PPM;
      const dy = (at(x, y + 1) - at(x, y - 1)) * 0.5 * PPM;
      const v = norm([-dx * 0.75, dy * 0.75, 1]);
      nrm.set([v[0] * 127.5 + 127.5, v[1] * 127.5 + 127.5, v[2] * 127.5 + 127.5, 255], (y * SIZE + x) * 4);
    }
  }
  const map = new THREE.CanvasTexture(canvasOf(colData));
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(canvasOf(nrm));
  normalMap.anisotropy = 8;

  const base = { map, normalMap, roughness: 0.52, metalness: 0.42 };
  const ropeMat = new THREE.MeshStandardMaterial(base);
  const sheetMat = new THREE.MeshStandardMaterial({ ...base, side: THREE.DoubleSide });

  // centre it on the ground
  const all = tubes.pos.concat(sheet.pos);
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < all.length; i++) { lo[i % 3] = Math.min(lo[i % 3], all[i]); hi[i % 3] = Math.max(hi[i % 3], all[i]); }
  const off = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];

  const group = new THREE.Group();
  group.name = "steel cable";
  for (const [G, mat, name] of [[tubes, ropeMat, "rope"], [sheet, sheetMat, "thimble"]]) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(G.pos.map((v, i) => (v - off[i % 3]) / 1000), 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(G.nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(G.uv, 2));
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    group.add(m);
  }
  return group;
}
