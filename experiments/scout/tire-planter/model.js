import * as THREE from "three";

// A car tire turned inside out and cut into a flower-shaped planter.
const SIDES = 24, PETALS = 14, DEG = Math.PI / 180, TAU = Math.PI * 2, PITCH = TAU / PETALS;
const TEX = 1024;

// Outer profile [radius, height]: foot, then one smooth fat bulge up to the rim.
const BODY = [[0.215, 0], [0.282, 0.024], [0.32, 0.062], [0.332, 0.102], [0.322, 0.14], [0.298, 0.169]];
// Petal: one soft outward curl in three pieces.
const CURL = [[0.298, 0.169], [0.303, 0.206], [0.3265, 0.235], [0.362, 0.245]];
const PROFILE = BODY.concat(CURL.slice(1));
const G = BODY.length - 1;
const RIM = BODY[G][0];
const HALF = RIM * PITCH / 2;
// rounded petal outline, in metres: [half width, height above the rim]
const OUTLINE = [[HALF, 0], [0.0645, 0.037], [0.059, 0.074], [0.04, 0.099], [0, 0.111]];
const ROWY = [0, 0.037, 0.074, 0.111];

const TORN = [13, 9], HANGING = 1;                      // petal 0 faces +Z before the turn

function lengths(p) {
  const s = [0];
  for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  return s;
}
function normals2(p) {
  return p.map((_, i) => {
    const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)];
    const dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy);
    return [dy / l, -dr / l];
  });
}
const THICK = [0.018, 0.018, 0.018, 0.018, 0.016, 0.013, 0.012, 0.012, 0.011];
const PN = normals2(PROFILE);
const INNER = PROFILE.map((p, i) => [p[0] - PN[i][0] * THICK[i], p[1] - PN[i][1] * THICK[i]]);
const S = lengths(PROFILE);
const SOILRING = INNER[2];
const WALL = Math.hypot(INNER[G][0] - SOILRING[0], INNER[G][1] - SOILRING[1]);

// ---------- texture ----------
const OUT = { y: 0, h: 370, len: S[G] + 0.114 };
const INS = { y: 386, h: 300, len: WALL + 0.114 };
const SOIL = { x: 0, y: 700, size: 320, r: 0.31 };
const UNDER = { x: 340, y: 700, size: 240, r: 0.22 };
const TORNUV = { x: 620, y: 720, w: 380, h: 80 };

function hash(x, y, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = t => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  const c = (dx, dy, dz) => hash(xi + dx, yi + dy, zi + dz);
  return l(l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v),
    l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
const fbm = (x, y, z) => noise(x, y, z) * 0.6 + noise(x * 2.3, y * 2.3, z * 2.3) * 0.28 + noise(x * 5.4, y * 5.4, z * 5.4) * 0.12;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

const BONE = [141, 135, 121], THIN = [101, 96, 87], RUBBER = [56, 55, 52], DUST = [94, 80, 65], SOILC = [88, 75, 61];

// Distance in metres from a point on a petal to its cut edge; y is the height above the rim.
function edgeDistance(th, y) {
  const i = ((Math.round(th / PITCH) % PETALS) + PETALS) % PETALS;
  const x = Math.abs(angDiff(th, i * PITCH)) * RIM;
  let best = 1;
  for (let k = 1; k < OUTLINE.length; k++) {
    const [ax, ay] = OUTLINE[k - 1], [bx, by] = OUTLINE[k];
    const dx = bx - ax, dy = by - ay;
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy));
    best = Math.min(best, Math.hypot(x - ax - dx * t, y - ay - dy * t));
  }
  return { d: best, i };
}

const EDGE_WEAR = [0.95, 0.8, 0.45, 0.7, 0.9, 0.5, 0.75, 0.6, 0.9, 0.5, 0.75, 0.5, 0.95, 0.7];

function bone(px, y, pz) {
  const slow = fbm(px * 8 + 3, y * 8, pz * 8) - 0.5;
  const c = BONE.map(v => v * (1 + slow * 0.12));
  return mix(c, [130, 119, 99], smooth(0.45, 0.8, fbm(px * 5, y * 5 + 7, pz * 5)) * 0.22);
}
// paint thinning to rubber: one soft ramp
function worn(c, w) {
  c = mix(c, THIN, smooth(0, 0.55, w));
  return mix(c, RUBBER, smooth(0.35, 1, w) * 0.92);
}
// wear along the cut edges; up = height above the rim
function edgeWear(px, pz, th, y, up) {
  const e = edgeDistance(th, up);
  const tip = smooth(0.06, 0.105, up);
  const run = smooth(0.3, 0.72, noise(px * 14 + 11, y * 14, pz * 14));
  const soft = (fbm(px * 34, y * 34, pz * 34) - 0.5) * 0.014;
  const width = 0.006 + 0.012 * run + 0.018 * tip;    // heaviest at the tips, fading down the sides
  const strength = clamp(EDGE_WEAR[e.i] * (0.4 + 0.65 * run + 0.6 * tip));
  return strength * (1 - smooth(width * 0.45, width * 1.3, e.d + soft)) * smooth(0.004, 0.03, up);
}

function makeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#6f695e";
  ctx.fillRect(0, 0, TEX, TEX);
  const img = ctx.getImageData(0, 0, TEX, TEX), d = img.data;
  const put = (x, y, c) => {                            // fine grain over everything
    const g = 1 + (hash(x, y, 5) - 0.5) * 0.07 + (noise(x / 2.4, y / 2.4, 9) - 0.5) * 0.045;
    const o = (y * TEX + x) * 4;
    d[o] = c[0] * g; d[o + 1] = c[1] * g; d[o + 2] = c[2] * g; d[o + 3] = 255;
  };

  // crack: from the notch beside the front stump, down the sidewall, thinning to nothing
  const notch = -PITCH / 2 / DEG;
  const crack = [[notch, S[G] + 0.002], [notch - 0.5, S[G] - 0.028], [notch + 1, S[G] - 0.048],
    [notch + 0.4, S[G] - 0.074], [notch + 2, S[G] - 0.098], [notch + 1.8, S[G] - 0.128]];
  const crackDist = (th, sv) => {
    let best = 1, along = 0;
    const x = angDiff(th, 0) * 0.32;
    for (let k = 1; k < crack.length; k++) {
      const ax = crack[k - 1][0] * DEG * 0.32, ay = crack[k - 1][1], bx = crack[k][0] * DEG * 0.32, by = crack[k][1];
      const dx = bx - ax, dy = by - ay;
      const t = clamp(((x - ax) * dx + (sv - ay) * dy) / (dx * dx + dy * dy));
      const dist = Math.hypot(x - ax - dx * t, sv - ay - dy * t);
      if (dist < best) { best = dist; along = (k - 1 + t) / (crack.length - 1); }
    }
    return { best, along };
  };

  const profileAt = sv => {
    for (let i = 1; i < S.length; i++) if (sv <= S[i] || i === S.length - 1) {
      const t = clamp((sv - S[i - 1]) / (S[i] - S[i - 1]));
      return [PROFILE[i - 1][0] + (PROFILE[i][0] - PROFILE[i - 1][0]) * t, PROFILE[i - 1][1] + (PROFILE[i][1] - PROFILE[i - 1][1]) * t];
    }
  };

  // outside
  for (let py = 0; py < OUT.h; py++) {
    const sv = (1 - (py + 0.5) / OUT.h) * OUT.len;
    const [r, y] = profileAt(sv);
    for (let x = 0; x < TEX; x++) {
      const th = (x + 0.5) / TEX * TAU;
      const px = Math.sin(th) * r, pz = Math.cos(th) * r;
      let c = bone(px, y, pz);
      // soft shade in the fold where the petals turn up out of the sidewall
      c = c.map(v => v * (1 - 0.1 * Math.exp(-(((sv - S[G]) / 0.014) ** 2))));
      let w = sv > S[G] ? edgeWear(px, pz, th, y, sv - S[G]) : 0;
      // the widest part of the bulge, rubbed through along a few long stretches
      const spot = (deg, wide) => Math.exp(-((angDiff(th, deg * DEG) / (wide * DEG)) ** 2));
      const where = Math.min(1, spot(-42, 30) + spot(50, 20) * 0.9 + spot(128, 28) * 0.8 + spot(212, 36));
      const mid = 0.103 + (noise(px * 9, 2, pz * 9) - 0.5) * 0.014;
      const band = Math.exp(-(((y - mid) / 0.026) ** 2));
      const rub = fbm(px * 26, y * 55, pz * 26) - 0.5;
      w = Math.max(w, smooth(0.28, 0.74, band * where + rub * 0.55) * smooth(0.04, 0.2, band * where));
      c = worn(c, w);
      // dry soil film creeping up from the foot
      const reach = 0.058 + (fbm(px * 13, 4, pz * 13) - 0.45) * 0.05;
      const film = smooth(-0.026, 0.02, reach - y);
      c = mix(c, DUST.map(v => v * (0.93 + fbm(px * 45, y * 45, pz * 45) * 0.14)), film * 0.84);
      const cr = crackDist(th, sv);
      const width = 0.005 * (1 - cr.along) + 0.0004;
      if (cr.best < width + 0.006) {
        c = mix(c, THIN, (1 - smooth(width * 0.5, width + 0.006, cr.best)) * 0.5 * (1 - cr.along));
        c = mix(c, [32, 30, 28], (1 - smooth(width * 0.55, width + 0.0012, cr.best)) * (1 - cr.along * 0.45));
      }
      put(x, OUT.y + py, c);
    }
  }

  // inside: dimmer paint over the old tread
  for (let py = 0; py < INS.h; py++) {
    const sv = (1 - (py + 0.5) / INS.h) * INS.len;
    const up = sv - WALL;
    const r = up > 0 ? RIM : SOILRING[0] + (INNER[G][0] - SOILRING[0]) * clamp(sv / WALL);
    const y = up > 0 ? INNER[G][1] + up : SOILRING[1] + (INNER[G][1] - SOILRING[1]) * clamp(sv / WALL);
    for (let x = 0; x < TEX; x++) {
      const th = (x + 0.5) / TEX * TAU;
      const px = Math.sin(th) * r, pz = Math.cos(th) * r;
      let c = bone(px, y, pz);
      if (up > 0) c = worn(c, edgeWear(px, pz, th, y, up));
      const inBowl = 1 - smooth(-0.01, 0.028, up);
      c = mix(c, [c[0] * 0.66, c[1] * 0.65, c[2] * 0.63], inBowl);
      // three even grooves and short cross slots in the two outer ribs
      let dark = 0, lit = 0;
      for (const g of [0.3, 0.55, 0.8]) {
        const off = sv - g * WALL;
        dark = Math.max(dark, 1 - smooth(0.0036, 0.0065, Math.abs(off)));
        lit = Math.max(lit, Math.exp(-(((off + 0.0088) / 0.0024) ** 2)));
      }
      const rel = sv / WALL;
      if (rel < 0.3 || (rel > 0.8 && rel < 0.95)) {
        const u = ((th / TAU * 42 + (rel > 0.5 ? rel * 1.2 : -rel * 1.2)) % 1 + 1) % 1;
        dark = Math.max(dark, 1 - smooth(0.07, 0.13, Math.abs(u - 0.5)));
      }
      c = c.map(v => v * (1 - dark * 0.66 + lit * 0.14));
      const film = smooth(-0.014, 0.022, 0.012 + (fbm(px * 13, 9, pz * 13) - 0.5) * 0.02 - sv);
      c = mix(c, [86, 74, 60], film * 0.8);
      put(x, INS.y + py, c);
    }
  }

  // dry soil crust
  for (let py = 0; py < SOIL.size; py++) for (let x = 0; x < SOIL.size; x++) {
    const wx = ((x + 0.5) / SOIL.size * 2 - 1) * SOIL.r, wz = ((py + 0.5) / SOIL.size * 2 - 1) * SOIL.r;
    const rim = smooth(0.14, 0.3, Math.hypot(wx, wz));
    const v = 0.94 + (fbm(wx * 14, 1, wz * 14) - 0.5) * 0.2 + (noise(wx * 90, 3, wz * 90) - 0.5) * 0.14
      + (hash(x, py, 11) - 0.5) * 0.1 - rim * 0.22;
    put(SOIL.x + x, SOIL.y + py, SOILC.map(k => k * v));
  }
  // underside: bead ring and packed earth
  for (let py = 0; py < UNDER.size; py++) for (let x = 0; x < UNDER.size; x++) {
    const wx = ((x + 0.5) / UNDER.size * 2 - 1) * UNDER.r, wz = ((py + 0.5) / UNDER.size * 2 - 1) * UNDER.r;
    const rr = Math.hypot(wx, wz) + (fbm(wx * 40, 2, wz * 40) - 0.5) * 0.015;
    const v = 1 + (fbm(wx * 26, 8, wz * 26) - 0.5) * 0.3;
    const c = mix(SOILC.map(k => k * v * 0.82), [58, 55, 50].map(k => k * v), smooth(0.17, 0.186, rr));
    put(UNDER.x + x, UNDER.y + py, c);
  }
  // torn rubber
  for (let py = 0; py < TORNUV.h; py++) for (let x = 0; x < TORNUV.w; x++) {
    const v = 1 + (fbm(x / 16, py / 16, 2) - 0.5) * 0.35;
    put(TORNUV.x + x, TORNUV.y + py, [63, 59, 54].map(k => k * v));
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.wrapS = THREE.RepeatWrapping;                     // u runs once round the tire
  return tex;
}

// ---------- geometry ----------
const uvPx = (x, y) => [x / TEX, 1 - y / TEX];
const uvOut = (th, s) => uvPx(th / TAU * TEX, OUT.y + clamp(1 - s / OUT.len, 0.002, 0.998) * OUT.h);
const uvIn = (th, s) => uvPx(th / TAU * TEX, INS.y + clamp(1 - s / INS.len, 0.002, 0.998) * INS.h);
const uvTorn = (x, y) => uvPx(TORNUV.x + 30 + x * (TORNUV.w - 60), TORNUV.y + 15 + y * 50);
const pos = (th, r, y) => new THREE.Vector3(Math.sin(th) * r, y, Math.cos(th) * r);
const nrm = (th, n) => new THREE.Vector3(Math.sin(th) * n[0], n[1], Math.cos(th) * n[0]);

// vertices on the outer and inner skin of the sidewall
const outer = (th, i) => ({ p: pos(th, ...PROFILE[i]), n: nrm(th, PN[i]), uv: uvOut(th, S[i]) });
const rimIn = th => ({ p: pos(th, ...INNER[G]), n: nrm(th, PN[G]).negate(), uv: uvIn(th, WALL) });
const soilEdge = th => ({ p: pos(th, ...SOILRING), n: nrm(th, PN[2]).negate(), uv: uvIn(th, 0) });

class Builder {
  constructor() { this.p = []; this.n = []; this.uv = []; }
  tri(a, b, c) {
    const f = new THREE.Vector3().subVectors(b.p, a.p).cross(new THREE.Vector3().subVectors(c.p, a.p)).normalize();
    for (const v of [a, b, c]) {
      this.p.push(v.p.x, v.p.y, v.p.z);
      const n = v.n || f;
      this.n.push(n.x, n.y, n.z);
      this.uv.push(...v.uv);
    }
  }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  // a flat-shaded strip face turned away from the point `from`
  wall(a, b, c, d, from) {
    const f = new THREE.Vector3().subVectors(c.p, a.p).cross(new THREE.Vector3().subVectors(d.p, b.p));
    const mid = a.p.clone().add(b.p).add(c.p).add(d.p).multiplyScalar(0.25);
    const bare = v => ({ p: v.p, uv: v.uv });
    if (f.dot(mid.sub(from)) >= 0) this.quad(bare(a), bare(b), bare(c), bare(d));
    else this.quad(bare(a), bare(d), bare(c), bare(b));
  }
  mesh(material, name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    const m = new THREE.Mesh(g, material);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

// join a ring to another with a different number of corners; angles rise, b is above a
function zip(b, A, B, a0, b0, flip) {
  const na = A.length, nb = B.length;
  const angA = k => a0 + k * TAU / na, angB = k => b0 + k * TAU / nb;
  const va = k => A[k % na](k === na ? angA(na) : angA(k)), vb = k => B[k % nb](angB(k));
  const put = (x, y, z) => flip ? b.tri(x, z, y) : b.tri(x, y, z);
  let i = 0, j = 0;
  while (i < na || j < nb) {
    if (j >= nb || (i < na && angA(i + 1) <= angB(j + 1))) { put(va(i), va(i + 1), vb(j)); i++; }
    else { put(va(i), vb(j + 1), vb(j)); j++; }
  }
}

// One petal: a vertex at (column -1..1, row 0..3, inner skin?) on a given curl.
function petal(centre, prof, sag, lean) {
  const pn = normals2(prof);
  return (col, row, isIn) => {
    // the two top corners sit a little below the tip
    const corner = row === 3 && col !== 0;
    const [x, up] = corner ? OUTLINE[3] : [row === 3 ? 0 : OUTLINE[row][0], ROWY[row]];
    const t = corner ? (up - ROWY[2]) / (ROWY[3] - ROWY[2]) : 1;
    const k0 = corner ? 2 : row;
    const lerp = (a, b) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    let [r, y] = corner ? lerp(prof[2], prof[3]) : prof[row];
    let n = corner ? lerp(pn[2], pn[3]) : pn[row];
    const nl = Math.hypot(...n); n = [n[0] / nl, n[1] / nl];
    const flat = centre + col * x / RIM;                // where it was painted, before any bending
    let th = centre + col * x / Math.max(r, RIM) + lean * (row / 3);
    y -= sag * (row / 3) * (col + 1) / 2;
    if (row === 0) th = centre + col * x / RIM;         // root corners stay on the rim
    const th2 = THICK[G + k0];
    if (isIn) { r -= n[0] * th2; y -= n[1] * th2; }
    if (row === 0) { [r, y] = isIn ? INNER[G] : BODY[G]; }
    return {
      p: pos(th, r, y), n: nrm(th, row === 0 ? PN[G] : n).multiplyScalar(isIn ? -1 : 1),
      uv: isIn ? uvIn(flat, WALL + up) : uvOut(flat, S[G] + up),
      flat, up,
    };
  };
}

function buildPetal(b, v) {
  const rows = isIn => [0, 1, 2, 3].map(row => [-1, 0, 1].map(col => v(col, row, isIn)));
  const out = rows(false), ins = rows(true);
  for (let k = 0; k < 3; k++) {
    const A = out[k], B = out[k + 1], C = ins[k], D = ins[k + 1];
    // diagonals mirrored so the petal stays symmetrical
    b.tri(A[0], A[1], B[0]); b.tri(A[1], B[1], B[0]);
    b.tri(A[1], A[2], B[2]); b.tri(A[1], B[2], B[1]);
    b.tri(C[1], C[0], D[0]); b.tri(C[1], D[0], D[1]);
    b.tri(C[2], C[1], D[2]); b.tri(C[1], D[1], D[2]);
  }
  // the cut edge, all round the outline; its paint is taken from just inside the edge
  const ring = [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [2, 2], [1, 2], [0, 2]];
  const from = out[1][1].p.clone().add(ins[1][1].p).multiplyScalar(0.5);
  const inset = (w, m) => {
    const c = out[0][1].flat, a = w.flat - c, l = Math.abs(a) * RIM;
    const k = l > 0 ? Math.max(0, l - m) / l : 0;
    return { p: w.p, uv: uvOut(c + a * k, S[G] + Math.max(0, w.up - (l > 0.001 ? 0 : m))) };
  };
  for (let k = 0; k < ring.length - 1; k++) {
    const [r0, c0] = ring[k], [r1, c1] = ring[k + 1];
    b.wall(inset(out[r0][c0], 0.004), inset(out[r1][c1], 0.004),
      { p: ins[r1][c1].p, uv: inset(out[r1][c1], 0.011).uv }, { p: ins[r0][c0].p, uv: inset(out[r0][c0], 0.011).uv }, from);
  }
}

function buildStump(b, v, heights) {
  const base = isIn => [-1, 0, 1].map(col => v(col, 0, isIn));
  const top = isIn => [-1, 0, 1].map((col, j) => {
    const a = v(col, 0, isIn), e = v(col, 1, isIn), t = heights[j] / ROWY[1];
    const out = { p: a.p.clone().lerp(e.p, t), n: a.n.clone().lerp(e.n, t).normalize() };
    out.uv = [a.uv[0], a.uv[1] + (e.uv[1] - a.uv[1]) * t];
    return out;
  });
  const A = base(false), B = top(false), C = base(true), D = top(true);
  b.tri(A[0], A[1], B[0]); b.tri(A[1], B[1], B[0]); b.tri(A[1], A[2], B[2]); b.tri(A[1], B[2], B[1]);
  b.tri(C[1], C[0], D[0]); b.tri(C[1], D[0], D[1]); b.tri(C[2], C[1], D[2]); b.tri(C[1], D[1], D[2]);
  const from = A[1].p.clone().setY(0.05);
  const at = (w, x, y) => ({ p: w.p, uv: uvTorn(x, y) });
  const line = [[A[0], C[0]], [B[0], D[0]], [B[1], D[1]], [B[2], D[2]], [A[2], C[2]]];
  for (let k = 0; k < 4; k++) {
    const [a, ai] = line[k], [c, ci] = line[k + 1];
    b.wall(at(a, k / 4, 0), at(c, (k + 1) / 4, 0), at(ci, (k + 1) / 4, 1), at(ai, k / 4, 1), from);
  }
}

export default function make() {
  const map = makeTexture();
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.86, metalness: 0 });
  const group = new THREE.Group();
  group.name = "tire planter";
  group.rotation.y = 15 * DEG;
  const body = new Builder(), hang = new Builder();
  const step = TAU / SIDES, a0 = -15 * DEG, rim0 = -PITCH / 2;

  // the fat sidewall
  for (let k = 0; k < SIDES; k++) {
    const a = a0 + k * step, b = a + step;
    for (let i = 0; i < G - 1; i++) body.quad(outer(a, i), outer(b, i), outer(b, i + 1), outer(a, i + 1));
  }
  // its last band and the inner wall change from 24 corners to the 28 the petals stand on
  zip(body, Array(SIDES).fill(th => outer(th, G - 1)), Array(PETALS * 2).fill(th => outer(th, G)), a0, rim0, false);
  zip(body, Array(SIDES).fill(soilEdge), Array(PETALS * 2).fill(rimIn), a0, rim0, true);

  for (let n = 0; n < PETALS; n++) {
    const c = n * PITCH;
    if (TORN.includes(n)) buildStump(body, petal(c, CURL, 0, 0), n === 13 ? [0.022, 0.009, 0.017] : [0.012, 0.024, 0.01]);
    else if (n === HANGING) {
      // bent right over at the root and hanging down the side, one corner lower
      buildPetal(hang, petal(c, [BODY[G], [0.334, 0.172], [0.357, 0.143], [0.36, 0.105]], 0.022, 3 * DEG));
    } else buildPetal(body, petal(c, CURL, 0, 0));
  }

  // soil crust, meeting the wall all round
  const up = new THREE.Vector3(0, 1, 0), down = up.clone().negate();
  const disc = (ring, box, n) => {
    const v = [];
    for (let k = 0; k < SIDES; k++) {
      const p = pos(a0 + k * step, ...ring);
      v.push({ p, n, uv: uvPx(box.x + (p.x / box.r + 1) * box.size / 2, box.y + (p.z / box.r + 1) * box.size / 2) });
    }
    for (let k = 1; k < SIDES - 1; k++) n === up ? body.tri(v[0], v[k], v[k + 1]) : body.tri(v[0], v[k + 1], v[k]);
  };
  disc(SOILRING, SOIL, up);
  disc(BODY[0], UNDER, down);                           // underside

  group.add(body.mesh(mat, "planter"), hang.mesh(mat, "hanging petal"));
  return group;
}
