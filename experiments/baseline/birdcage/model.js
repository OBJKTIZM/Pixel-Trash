// Birdcage, built low from the start. The wires are cut out of a few flat sheets by the texture; the four corner wires,
// the ring, the door's frame and the snapped wire's ends are real, because they make the outline.
import * as THREE from "three";

// ---- sizes, in millimetres -------------------------------------------------------------------------------------------
const P = 12.9;                      // between wires
const HX = 12.5 * P, HZ = 10 * P;    // half the cage: 25 gaps wide, 20 gaps deep
const Y0 = 12, SPRING = 388, TOP = SPRING + HZ;
const LEVEL = [165, 315];            // the two level wires; the door sits between them
const DOOR = [8 * P, 17 * P];        // from the cage's left edge
const WIRE = 1.45;                   // half a wire's thickness
const ARC = HZ * Math.PI / 2;

// ---- the texture's layout, in pixels ---------------------------------------------------------------------------------
const N = 1024, S = 1.45;
const PQ = { x: 6, py: y => y <= SPRING ? 706 - (y - Y0) * S : 706 - (SPRING - Y0) * S - (y - SPRING) * 0.78 }; // y above SPRING: along the curve
const RX = 500, rpy = y => 706 - (y - Y0) * 1.38;
const plain = (x, y) => [PQ.x + x * S, PQ.py(y)];
const right = (u, y) => [RX + u * S, rpy(y)];
const strip1 = (s, t) => [14 + (s - 22) * 1.505, 846 - t * 1.36];     // tray outside, front and right
const strip2 = (s, t) => [894 + t * 0.98, 704 - (s - 22) * 1.06];     // tray outside, back and left; also the inside
const FLOOR = [4, 854, 328, 168], WOOD = [344, 854, 216, 36], CUP = [344, 896, 136, 70], PALE = [490, 896, 60, 70], GREEN = [560, 896, 80, 70];
const band = (y, k) => [996 + k * 10, 704 - (y - Y0) * 1.38];         // a corner wire, by height
const rusty = (a, k) => [1011 + k * 10, 4 + a * 380];                 // the ring
const spine = (a, k) => [1011 + k * 10, 396 + a * 306];

// where the tray's corner is broken off: along the wall, and what height is left
const CUT = [[275, 66], [310, 43], [338, 51], [382, 27], [440, 54]];

// ---- noise -----------------------------------------------------------------------------------------------------------
const hash = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise = (x, y, s) => {
  const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
  return (hash(i, j, s) * (1 - u) + hash(i + 1, j, s) * u) * (1 - v) + (hash(i, j + 1, s) * (1 - u) + hash(i + 1, j + 1, s) * u) * v;
};
const fbm = (x, y, s) => noise(x, y, s) * 0.5 + noise(x * 2.1, y * 2.1, s + 1) * 0.27 + noise(x * 4.3, y * 4.3, s + 2) * 0.15 + noise(x * 8.7, y * 8.7, s + 3) * 0.08;
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

// ---- painting --------------------------------------------------------------------------------------------------------
const CREAM = [190, 182, 157], METAL = [138, 134, 123], RUST = [104, 70, 47], RUST2 = [68, 47, 36];
const SEA = [118, 143, 133], FADED = [164, 178, 165], DIRT = [86, 78, 62], MESS = [203, 199, 181], HUSK = [178, 152, 104];

function rustColor(x, y, s) { return mix(RUST, RUST2, smooth(0.35, 0.7, fbm(x * 0.09, y * 0.09, s))); }

// one wire's colour at height y; along = something that differs from wire to wire
function wireColor(along, y, seed, extra) {
  let c = mul(CREAM, 0.93 + 0.14 * fbm(along * 0.02, y * 0.02, seed));
  const weld = Math.max(smooth(50, 5, Math.abs(y - LEVEL[0])), smooth(50, 5, Math.abs(y - LEVEL[1]))); // worn to metal round the level wires
  c = mix(c, METAL, 0.65 * smooth(0.67, 0.82, fbm(along * 0.13, y * 0.035, seed + 9) + 0.14 * weld));
  const edge = 104 + 62 * (fbm(along * 0.055, 3, seed + 20) - 0.25) + 26 * (fbm(along * 0.4, y * 0.06, seed + 30) - 0.5);
  const r = Math.max(1 - smooth(edge - 12, edge + 16, y), extra);
  return mix(c, rustColor(along * 3, y, seed + 40), r);
}

function paint() {
  const cv = document.createElement("canvas"); cv.width = cv.height = N;
  const g = cv.getContext("2d"), img = g.createImageData(N, N), d = img.data;
  const put = (x, y, c, a = 1) => {
    const i = (y * N + x) * 4, k = (hash(x, y, 77) - 0.5) * 7;
    d[i] = c[0] + k; d[i + 1] = c[1] + k; d[i + 2] = c[2] + k; d[i + 3] = a * 255;
  };
  const each = (x0, y0, w, h, f) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) f(x, y); };
  each(0, 0, N, N, (x, y) => put(x, y, SEA));
  const BACK = 0.16; // between the wires: keeps the wire's colour, stays under the cut
  const round = t => 1.1 - 0.12 * t - 0.36 * t * t; // a wire's light side and dark side

  // plain wires: the back, the front, the left end and the curved top
  each(0, 0, 493, 710, (px, py) => {
    const x = (px + 0.5 - PQ.x) / S, q = 706 - (SPRING - Y0) * S, y = py + 0.5 > q ? Y0 + (706 - py - 0.5) / S : SPRING + (q - py - 0.5) / 0.78;
    const i = clamp(Math.round(x / P), 0, 25), e = x - i * P;
    const ring = 1 - smooth(26, 58, Math.hypot(x - HX, SPRING + ARC - y) + 34 * (fbm(x * 0.07, y * 0.07, 5) - 0.5));
    let cov = clamp((WIRE - Math.abs(e)) * S + 0.5), t = e / WIRE;
    let c = wireColor(i * P + 40, y, 1, ring);
    for (const L of LEVEL) { const k = clamp((WIRE * 1.1 - Math.abs(y - L)) * S + 0.5); if (k > 0) { c = mix(c, wireColor(x, y, 3, 0), k); t = k > 0.5 ? (L - y) / WIRE : t; cov = Math.max(cov, k); } }
    put(px, py, mul(c, round(clamp(t, -1, 1))), BACK + (1 - BACK) * cov);
  });

  // the right end, with the gap
  const bend = { 9: -10.5, 10: -22, 12: 11 };
  each(493, 0, 399, 710, (px, py) => {
    const x = (px + 0.5 - RX) / S, y = Y0 + (706 - py - 0.5) / 1.38;
    const f = y > LEVEL[0] && y < LEVEL[1] ? Math.pow(Math.sin(Math.PI * (y - LEVEL[0]) / 150), 1.3) : 0;
    let e = 99, n = 0;
    for (let i = 0; i <= 20; i++) {
      if (i === 11 && f > 0) continue; // the snapped one: its ends are mesh
      const q = x - i * P - (bend[i] || 0) * f; if (Math.abs(q) < Math.abs(e)) { e = q; n = i; }
    }
    let cov = clamp((WIRE + (bend[n] ? 0.35 * f : 0) - Math.abs(e)) * S + 0.5), t = e / WIRE;
    let c = wireColor(n * P + 700, y, 1, n > 8 && n < 13 && f > 0 ? 0.55 * smooth(0.5, 0.95, f + 0.4 * (fbm(n * 5, y * 0.07, 8) - 0.5)) : 0);
    for (const L of LEVEL) { const k = clamp((WIRE * 1.1 - Math.abs(y - L)) * S + 0.5); if (k > 0) { c = mix(c, wireColor(x + 700, y, 3, 0), k); t = k > 0.5 ? (L - y) / WIRE : t; cov = Math.max(cov, k); } }
    put(px, py, mul(c, round(clamp(t, -1, 1))), BACK + (1 - BACK) * cov);
  });

  // the tray: s along the wall, t up it (74 under the lip, 82 its edge, 96 the top)
  const segDist = (x, y, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], k = clamp(((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy)); return Math.hypot(x - a[0] - k * vx, y - a[1] - k * vy); };
  const line = (x, y, pts) => { let m = 99; for (let i = 1; i < pts.length; i++) m = Math.min(m, segDist(x, y, pts[i - 1], pts[i])); return m; };
  const runs = [[466, 8, 38], [483, 11, 74], [501, 9, 50], [520, 15, 92], [540, 9, 60], [556, 12, 98], [575, 8, 46], [592, 7, 30]];
  const cutLine = [[275, 100], ...CUT, [440, 100]], crack = [[275, 66], [262, 57], [257, 44], [243, 36], [238, 25]];
  const tray = (s, t, first) => {
    const o = first ? 0 : 900;
    let c = mix(SEA, FADED, 0.25 + 0.55 * smooth(15, 90, t + 40 * (fbm(s * 0.012, t * 0.012, 50 + o) - 0.5)));
    c = mul(c, 0.94 + 0.12 * fbm((s + o) * 0.025, t * 0.03, 51));
    c = mul(c, 1 - 0.34 * smooth(9, 0, Math.abs(t - 73)) * (t < 75 ? 1 : 0.5));   // shade under the lip
    c = mul(c, 1 + 0.16 * smooth(4, 0, Math.abs(t - 83)));                        // the lip's worn edge
    c = mul(c, 1 + 0.13 * smooth(2.6, 0, Math.abs(t - 21.5)) - 0.22 * smooth(2.6, 0, Math.abs(t - 17.5))); // moulded step
    const low = 7 + 24 * (fbm((s + o) * 0.03, 1, 52) - 0.3) + 12 * (fbm((s + o) * 0.16, t * 0.16, 53) - 0.5);
    c = mix(c, DIRT, 0.72 * (1 - smooth(low - 5, low + 9, t)));
    const in_ = 95 - 9 * (fbm((s + o) * 0.05, t * 0.1, 54) - 0.35);
    c = mix(c, RUST, 0.6 * smooth(in_ - 5, in_ + 3, t));                          // rust off the wires, on the top of the lip
    if (first) {
      let m = 0;
      for (const [s0, w, len] of runs) {
        const dep = 97 - t, wob = 5 * (noise(s0, t * 0.06, 55) - 0.5), ww = w * (1 - 0.45 * clamp(dep / len)) * (0.75 + 0.5 * noise(s0 * 3, t * 0.12, 56));
        m = Math.max(m, smooth(1.15, 0.45, Math.abs(s - s0 - wob) / ww) * smooth(len + 5, len - 14, dep));
      }
      const pool = smooth(75, 100, t + 22 * (fbm(s * 0.08, t * 0.08, 57) - 0.5)) * smooth(455, 475, s) * smooth(604, 582, s);
      m = Math.max(m, pool) * (0.62 + 0.55 * fbm(s * 0.12, t * 0.07, 58));
      c = mix(c, mix(MESS, [150, 142, 112], smooth(0.5, 0.75, fbm(s * 0.09, t * 0.09, 59))), clamp(m));
      const k = line(s, t, crack); c = mix(c, [52, 62, 56], 0.85 * smooth(1.1, 0.3, k)); c = mix(c, [196, 206, 194], 0.35 * smooth(2.6, 1.4, k) * smooth(0.6, 1.2, k));
      const b = line(s, t, cutLine) + 3 * (fbm(s * 0.2, t * 0.2, 60) - 0.5); c = mix(c, [188, 202, 188], 0.75 * smooth(4.2, 1.2, b));
    }
    return c;
  };
  each(0, 711, 1024, 141, (px, py) => put(px, py, tray(22 + (px + 0.5 - 14) / 1.505, (846 - py - 0.5) / 1.36, true)));
  each(892, 0, 102, 710, (px, py) => put(px, py, tray(22 + (704 - py - 0.5) / 1.06, (px + 0.5 - 894) / 0.98, false)));

  // the tray's floor, looking down: left is left, the front is at the bottom
  each(0, 852, 336, 172, (px, py) => {
    const x = (px - FLOOR[0]) / FLOOR[2], z = (py - FLOOR[1]) / FLOOR[3], X = x * 337, Z = z * 277;
    let c = mul(SEA, 0.8 + 0.16 * fbm(X * 0.03, Z * 0.03, 70));
    const rim = Math.min(X, 337 - X, Z, 277 - Z);
    c = mix(c, DIRT, 0.8 * (1 - smooth(4, 60, rim + 60 * (fbm(X * 0.03, Z * 0.03, 71) - 0.4))));
    const under = Math.min(Math.abs(Z - 108) * 1.0, Math.hypot(X - 215, Z - 140) * 0.9);
    c = mix(c, MESS, 0.75 * smooth(0.46, 0.7, fbm(X * 0.045, Z * 0.045, 72) + 0.3 * smooth(48, 0, under) - 0.12));
    put(px, py, c);
  });
  each(340, 852, 224, 42, (px, py) => {
    const f = fbm(px * 0.02, py * 0.55, 80);
    let c = mix([140, 116, 88], [94, 76, 57], smooth(0.3, 0.7, f));
    c = mix(c, MESS, 0.75 * smooth(0.6, 0.7, fbm(px * 0.06, py * 0.05, 81) + 0.12 * smooth(60, 10, Math.abs(px - 450))));
    put(px, py, c);
  });
  each(340, 894, 144, 76, (px, py) => {
    const t = 1 - (py - CUP[1]) / CUP[3];
    let c = mul(mix([96, 134, 126], FADED, 0.25), 0.94 + 0.12 * fbm(px * 0.03, py * 0.03, 82));
    c = mul(c, 1 + 0.28 * smooth(0.1, 0.02, Math.abs(t - 0.95)) - 0.2 * smooth(0.07, 0, Math.abs(t - 0.82)));
    put(px, py, mix(c, DIRT, 0.7 * (1 - smooth(0.05, 0.42, t + 0.5 * (fbm(px * 0.06, py * 0.06, 83) - 0.5)))));
  });
  each(486, 894, 68, 76, (px, py) => put(px, py, mul([176, 192, 178], 0.92 + 0.14 * fbm(px * 0.1, py * 0.1, 84))));
  each(556, 894, 90, 76, (px, py) => put(px, py, mix(mul(SEA, 0.85), DIRT, 0.7 * smooth(0.35, 0.65, fbm(px * 0.05, py * 0.05, 85)))));

  // solid wires
  each(994, 0, 15, 710, (px, py) => put(px, py, wireColor((px - 994) * 0.8 + 300, Y0 + (704 - py) / 1.38, 1, 0)));
  each(1009, 0, 15, 390, (px, py) => put(px, py, mix(rustColor(px, py, 90), METAL, 0.55 * smooth(0.58, 0.72, fbm(px * 0.1, py * 0.03, 91)))));
  each(1009, 390, 15, 320, (px, py) => {
    const a = Math.abs((py - 396) / 306 - 0.5) * 2 * HX, r = 1 - smooth(22, 62, a + 30 * (fbm(px * 0.2, py * 0.05, 92) - 0.5));
    put(px, py, mix(CREAM, rustColor(px, py, 93), r));
  });
  g.putImageData(img, 0, 0);

  // seed husks: heaped under the cup, a few caught in the runs on the side
  let n = 0; const rnd = () => hash(n++, 5, 99);
  const husk = (x, y, w, h) => {
    const c = mul(mix(HUSK, [120, 96, 62], rnd()), 0.85 + 0.35 * rnd()), r = rnd() * 3.1;
    g.fillStyle = "rgba(40,34,24,.35)"; g.beginPath(); g.ellipse(x + 0.4, y + 0.8, w, h, r, 0, 7); g.fill();
    g.fillStyle = `rgb(${c.map(Math.round)})`; g.beginPath(); g.ellipse(x, y, w, h, r, 0, 7); g.fill();
  };
  g.save(); g.beginPath(); g.rect(1, 853, 334, 171); g.clip();
  for (let i = 0; i < 620; i++) {
    const a = rnd() * 6.283, q = Math.pow(rnd(), 0.8); const near = i < 470;
    husk(near ? 70 + Math.cos(a) * q * 86 : 165 + Math.cos(a) * q * 160, near ? 968 + Math.sin(a) * q * 54 : 938 + Math.sin(a) * q * 80, 2.7, 1.2);
  }
  g.restore();
  for (let i = 0; i < 70; i++) { const [x, y] = strip1(470 + rnd() * 118, 95 - Math.pow(rnd(), 1.6) * 52); husk(x, y, 3.4, 1.5); }

  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// ---- mesh ------------------------------------------------------------------------------------------------------------
class Mesh {
  constructor() { this.p = []; this.n = []; this.t = []; this.i = []; }
  v(p, n, px) { this.p.push(p[0] / 1000, p[1] / 1000, p[2] / 1000); const l = Math.hypot(...n) || 1; this.n.push(n[0] / l, n[1] / l, n[2] / l); this.t.push(px[0] / N, 1 - px[1] / N); return this.p.length / 3 - 1; }
  tri(a, b, c) { // turned so its front is the side the normals point to
    const g = (k, o) => this.p[k * 3 + o], e = [0, 1, 2].map(o => g(b, o) - g(a, o)), f = [0, 1, 2].map(o => g(c, o) - g(a, o));
    const x = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    const s = [0, 1, 2].reduce((m, o) => m + x[o] * (this.n[a * 3 + o] + this.n[b * 3 + o] + this.n[c * 3 + o]), 0);
    s < 0 ? this.i.push(a, c, b) : this.i.push(a, b, c);
  }
  quad(a, b, c, e) { this.tri(a, b, c); this.tri(a, c, e); }
  poly(pts, n, uv) { const k = pts.map((p, i) => this.v(p, n, uv(p, i))); for (let i = 1; i < k.length - 1; i++) this.tri(k[0], k[i], k[i + 1]); }
  // a wire or stick along points; uv(i, k): point i, k across it
  tube(pts, r, sides, uv, { closed = false, caps = false, turn = 0 } = {}) {
    const V = pts.map(p => new THREE.Vector3(...p)), m = V.length, rows = [];
    let up = null;
    for (let i = 0; i < m + (closed ? 1 : 0); i++) {
      const a = closed ? V[(i + m - 1) % m] : V[Math.max(0, i - 1)], b = closed ? V[(i + 1) % m] : V[Math.min(m - 1, i + 1)];
      const d = b.clone().sub(a).normalize();
      if (!up) { up = Math.abs(d.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0); }
      up = up.clone().addScaledVector(d, -up.dot(d)).normalize();
      const w = d.clone().cross(up), row = [];
      for (let k = 0; k <= sides; k++) {
        const q = turn + k / sides * Math.PI * 2, o = up.clone().multiplyScalar(Math.cos(q)).addScaledVector(w, Math.sin(q));
        row.push(this.v(V[i % m].clone().addScaledVector(o, r).toArray(), o.toArray(), uv(i, k / sides)));
      }
      rows.push(row);
      if (caps && !closed && (i === 0 || i === m - 1)) {
        const nn = d.clone().multiplyScalar(i ? 1 : -1).toArray(), c = row.slice(0, sides).map((id, k) => this.v([0, 1, 2].map(o => this.p[id * 3 + o] * 1000), nn, uv(i, k / sides)));
        for (let k = 1; k < sides - 1; k++) this.tri(c[0], c[k], c[k + 1]);
      }
    }
    for (let i = 1; i < rows.length; i++) for (let k = 0; k < sides; k++) this.quad(rows[i - 1][k], rows[i - 1][k + 1], rows[i][k + 1], rows[i][k]);
  }
  build(mat, name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    g.setIndex(this.i); const m = new THREE.Mesh(g, mat); m.name = name; m.castShadow = m.receiveShadow = true; return m;
  }
}

const ARCH = 10;
const arch = Array.from({ length: ARCH + 1 }, (_, i) => { const a = i / ARCH * Math.PI; return [SPRING + HZ * Math.sin(a), HZ * Math.cos(a)]; }); // [y, z], front to back

function cage(m) {
  // front, in four pieces round the real opening
  const w = 1.6, face = (x0, x1, y0, y1, z, n) => m.poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => [x - HX, y, z]), n, p => plain(p[0] + HX, p[1]));
  face(0, DOOR[0] + w, Y0, SPRING, HZ, [0, 0, 1]);
  face(DOOR[1] - w, 2 * HX, Y0, SPRING, HZ, [0, 0, 1]);
  face(DOOR[0] + w, DOOR[1] - w, Y0, LEVEL[0] + w, HZ, [0, 0, 1]);
  face(DOOR[0] + w, DOOR[1] - w, LEVEL[1] - w, SPRING, HZ, [0, 0, 1]);
  face(0, 2 * HX, Y0, SPRING, -HZ, [0, 0, -1]);
  // the curved top
  for (let i = 0; i < ARCH; i++) {
    const q = [i, i + 1].map(k => { const [y, z] = arch[k], s = SPRING + ARC * (1 - Math.abs(k / ARCH * 2 - 1)); return [-HX, HX].map(x => m.v([x, y, z], [0, y - SPRING, z], plain(x + HX, s))); });
    m.quad(q[0][0], q[0][1], q[1][1], q[1][0]);
  }
  // the two ends
  const outline = [[Y0, HZ], ...arch, [Y0, -HZ]];
  m.poly(outline.map(([y, z]) => [HX, y, z]), [1, 0, 0], p => right(HZ - p[2], p[1]));
  m.poly([[Y0, HZ], [SPRING, HZ], [SPRING, -HZ], [Y0, -HZ]].map(([y, z]) => [-HX, y, z]), [-1, 0, 0], p => plain(p[2] + HZ, p[1]));
  m.poly(arch.map(([y, z]) => [-HX, y, z]), [-1, 0, 0], p => plain(p[2] + HZ, p[1])); // apart, because the picture is squeezed above the bend
  // corner wires, up and over
  for (const x of [-HX, HX]) m.tube(outline.map(([y, z]) => [x, y, z]), 2.1, 3, (i, k) => band(outline[i][0], k));
  // the wire along the top, and the ring through it
  m.tube([[-HX, TOP, 0], [HX, TOP, 0]], 2, 3, (i, k) => spine(i, k));
  const R = 22, c = 560 - R - 2.4, yaw = 0.7;
  m.tube(Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2 + 0.314, h = Math.sin(a) * R; return [h * Math.sin(yaw), c + Math.cos(a) * R, h * Math.cos(yaw)]; }), 2.4, 3, (i, k) => rusty(i / 10, k), { closed: true });
  // the snapped wire's two ends, pushed out
  const z = HZ - 11 * P, tip = [205, 160, 92];
  m.tube([[HX, LEVEL[0], z], [HX + 12, 200, z - 3], [HX + 42, 226, z - 10]], 1.8, 3, (i, k) => band(tip[i], k));
  m.tube([[HX, LEVEL[1], z], [HX + 14, 288, z + 2], [HX + 27, 250, z + 8]], 1.8, 3, (i, k) => band(tip[i], k));
}

function inside(m) {
  const wood = (a, k) => [WOOD[0] + 2 + a * (WOOD[2] - 4), WOOD[1] + 2 + k * (WOOD[3] - 4)];
  m.tube([[-HX - 4, 218, -30], [HX + 4, 218, -30]], 6, 4, wood, { caps: true, turn: 0.5 });
  // swing
  const a = [4, 338, 6], b = [96, 350, -4], top = [50, TOP - 1, 0];
  m.tube([top, a], 1.5, 3, (i, k) => band(330 + i * 60, k)); m.tube([top, b], 1.5, 3, (i, k) => band(330 + i * 60, k));
  m.tube([[-3, 337, 6.8], [103, 351, -4.8]], 5, 3, (i, k) => wood(0.2 + i * 0.4, k), { caps: true });
  // seed cup: one thin sheet, its back higher where it clips on
  const x0 = -HX + 3, x1 = x0 + 46, T = [[x0, 9], [x1, 9], [x1, 73], [x0, 73]], B = [[x0, 15], [x1 - 9, 15], [x1 - 9, 67], [x0, 67]];
  const hi = [242, 228, 228, 242], nn = [[0, 0, -1], [1, -0.2, 0], [0, 0, 1], [-1, 0, 0]];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    m.poly([[B[i][0], 180, B[i][1]], [B[j][0], 180, B[j][1]], [T[j][0], hi[j], T[j][1]], [T[i][0], hi[i], T[i][1]]], nn[i], (p, k) => [CUP[0] + 3 + (k === 1 || k === 2 ? 1 : 0) * 130, CUP[1] + (k < 2 ? 68 : 2)]);
  }
  m.poly(B.map(p => [p[0], 180, p[1]]), [0, -1, 0], (p, k) => [GREEN[0] + 5 + (k === 1 || k === 2) * 60, GREEN[1] + 5 + (k > 1) * 50]);
  m.poly(T.map((p, i) => [p[0] - (i === 1 || i === 2 ? 3 : 0), 214, p[1] + (i < 2 ? 2 : -2)]), [0, 1, 0], (p, k) => [40 + (k === 1 || k === 2) * 46, 950 + (k > 1) * 40]);
}

function base(m) {
  // round the tray: where along the wall, and which way out
  const F = [0, 0, 1], Rt = [1, 0, 0], Bk = [0, 0, -1], L = [-1, 0, 0];
  const at = (side, s) => (hx, hz, c) => { // s from 22 to 338 on the front, 382 to 638 on the right; the back and left are the same turned round
    const k = side < 2 ? 1 : -1, p = side % 2 === 0 ? [THREE.MathUtils.mapLinear(s, 22, 338, -(hx - c), hx - c), hz] : [hx, THREE.MathUtils.mapLinear(s, 382, 638, hz - c, -(hz - c))];
    return [p[0] * k, p[1] * k];
  };
  const pt = (side, s, n, cut) => ({ at: at(side, s), s, n, cut });
  const ring = [pt(0, 22, F), pt(0, 275, F, 66), pt(0, 310, F, 43), pt(0, 338, F, 51), pt(1, 382, Rt, 27), pt(1, 440, Rt, 54), pt(1, 638, Rt), pt(2, 22, Bk), pt(2, 338, Bk), pt(3, 382, L), pt(3, 638, L)];
  // half width, half depth, height, how far up the texture, and the corner's cut
  const O0 = [172, 142, 0, 0, 16], O1 = [175.5, 145.5, 74, 74, 18], O2 = [180, 150, 80, 82, 22], I1 = [172, 142, 90, 96, 16], I0 = [168.5, 138.5, Y0, 6, 11];
  const pos = (p, l) => { const [x, z] = p.at(l[0], l[1], l[4]); return [x, l[2], z]; };
  const level = (a, b, y) => { const k = (y - a[2]) / (b[2] - a[2]); return a.map((v, i) => v + (b[i] - v) * k); };
  const strip = (p, q, sp, sq, la, lb, ma, mb, ny, inn, map) => { // between two points, from one line of the profile to the next
    const f = inn ? -1 : 1, n = e => [e.n[0] * f, ny, e.n[2] * f];
    m.quad(m.v(pos(p, la), n(p), map(sp, la[3])), m.v(pos(q, ma), n(q), map(sq, ma[3])), m.v(pos(q, mb), n(q), map(sq, mb[3])), m.v(pos(p, lb), n(p), map(sp, lb[3])));
  };
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i], q = ring[(i + 1) % ring.length], first = i < 7, map = first ? strip1 : strip2, sp = p.s, sq = q.s < p.s ? 682 : q.s;
    if (p.cut && q.cut) {
      const [po, qo, pi, qi] = [level(O0, O1, p.cut), level(O0, O1, q.cut), level(I0, I1, p.cut - 3), level(I0, I1, q.cut - 3)];
      strip(p, q, sp, sq, O0, po, O0, qo, -0.05, false, map);
      strip(p, q, sp, sq, po, pi, qo, qi, 3, false, (s, t) => [PALE[0] + 4 + (s % 50), PALE[1] + 10 + (t % 40)]);
      strip(p, q, sp, sq, I0, pi, I0, qi, 0.05, true, strip2);
    } else {
      strip(p, q, sp, sq, O0, O1, O0, O1, -0.05, false, map);
      strip(p, q, sp, sq, O1, O2, O1, O2, -0.7, false, map);
      strip(p, q, sp, sq, O2, I1, O2, I1, 0.9, false, map);
      strip(p, q, sp, sq, I0, I1, I0, I1, 0.05, true, strip2);
    }
  }
  for (const [p, n] of [[ring[1], [1, 0, 0]], [ring[5], [0, 0, 1]]]) // the broken ends of the lip
    m.poly([level(O0, O1, p.cut), O1, O2, I1, level(I0, I1, p.cut - 3)].map(l => pos(p, l)), n, (q, i) => [PALE[0] + 10 + i * 8, PALE[1] + 10 + (i % 2) * 20]);
  const eight = l => [0, 3, 4, 6, 7, 8, 9, 10].map(i => pos(ring[i], l));
  m.poly(eight(I0), [0, 1, 0], p => [FLOOR[0] + (p[0] / 337 + 0.5) * FLOOR[2], FLOOR[1] + (p[2] / 277 + 0.5) * FLOOR[3]]);
  m.poly(eight(O0), [0, -1, 0], p => [GREEN[0] + (p[0] / 344 + 0.5) * GREEN[2], GREEN[1] + (p[2] / 284 + 0.5) * GREEN[3]]);
}

function door(m) { // its corner by the last hinge is at 0, 0
  const w = DOOR[1] - DOOR[0] - 3, h = LEVEL[1] - LEVEL[0] - 5;
  m.poly([[0, 0, 0], [w, 0, 0], [w, h, 0], [0, h, 0]], [0, 0, 1], p => plain(DOOR[0] + p[0] / w * (DOOR[1] - DOOR[0]), LEVEL[0] + p[1] / h * 150));
  const bar = (a, b, y0, y1) => m.tube([a, b], 2, 3, (i, k) => band(i ? y1 : y0, k));
  bar([0, -2, 0], [0, h + 2, 0], 70, 260); bar([w, -2, 0], [w, h + 2, 0], 200, 350); bar([0, 0, 0], [w, 0, 0], 90, 210); bar([0, h, 0], [w, h, 0], 230, 350);
  m.poly([[w - 13, h * 0.5 - 9, 2.2], [w + 7, h * 0.5 - 9, 2.2], [w + 7, h * 0.5 + 9, 2.2], [w - 13, h * 0.5 + 9, 2.2]], [0, 0, 1], (p, i) => band(i < 2 ? 122 : 150, i === 1 || i === 2 ? 1 : 0)); // latch
}

export default function make(step) {
  if (step === "under") return null;
  const mat = new THREE.MeshStandardMaterial({ map: paint(), roughness: 0.82, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.42 });
  const g = new THREE.Group(); g.name = "birdcage";
  const m = new Mesh(); cage(m); inside(m); base(m); g.add(m.build(mat, "cage"));
  const d = new Mesh(); door(d); const D = d.build(mat, "door");
  D.position.set((DOOR[0] - HX + 1) / 1000, (LEVEL[0] + 4) / 1000, (HZ + 3) / 1000);
  D.rotation.set(0, -2.2, -0.28, "YXZ");
  g.add(D);
  return g;
}
