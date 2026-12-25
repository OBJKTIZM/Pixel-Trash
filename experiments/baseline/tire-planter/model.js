import * as THREE from "three";

// A car tire turned inside out and cut into a flower-shaped planter. Baseline: 14 flat petals in two bends.
const SIDES = 24, PETALS = 14, DEG = Math.PI / 180, TAU = Math.PI * 2, PITCH = TAU / PETALS;
const TEX = 1024;

// Outer profile [radius, height]: foot, then one smooth fat bulge up to the rim.
const BODY = [[0.215, 0], [0.282, 0.024], [0.32, 0.062], [0.332, 0.102], [0.322, 0.14], [0.298, 0.169]];
// the detailed petal curl: still used to lay out the paint
const CURL = [[0.298, 0.169], [0.303, 0.206], [0.3265, 0.235], [0.362, 0.245]];
const PROFILE = BODY.concat(CURL.slice(1));
const G = BODY.length - 1;
const RIM = BODY[G][0];
const HALF = RIM * PITCH / 2;
// rounded petal outline, in metres: [half width, height above the rim]
// petal outline, in metres: [half width, height above the rim]. Root, fold, shoulder, tip.
const OUTLINE = [[HALF, 0], [0.062, 0.064], [0.043, 0.100], [0, 0.113]];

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
const unit = (r, y) => { const l = Math.hypot(r, y); return [r / l, y / l]; };

// painted arc length and shading normal of the detailed sidewall at a height
function atHeight(y) {
  let i = 1;
  while (i < BODY.length - 1 && y > BODY[i][1]) i++;
  const t = clamp((y - BODY[i - 1][1]) / (BODY[i][1] - BODY[i - 1][1]));
  return { s: S[i - 1] + (S[i] - S[i - 1]) * t, n: unit(PN[i - 1][0] + (PN[i][0] - PN[i - 1][0]) * t, PN[i - 1][1] + (PN[i][1] - PN[i - 1][1]) * t) };
}

const RIM_OUT = [0.302, 0.169], RIM_IN = [0.29, 0.166];
const FOOT = [0.218, 0], LOW = [0.294, 0.031], WIDE = [0.331, 0.080], HIGH = [0.326, 0.134], SOILEDGE = [0.309, 0.0717];

const wallPoint = (ring, sides) => {
  const h = atHeight(ring[1]);
  return th => ({ p: pos(th, ...ring), n: nrm(th, h.n), uv: uvOut(th, h.s) });
};
const rimOut = th => ({ p: pos(th, ...RIM_OUT), n: nrm(th, PN[G]), uv: uvOut(th, S[G]) });
const rimIn = th => ({ p: pos(th, ...RIM_IN), n: nrm(th, PN[G]).negate(), uv: uvIn(th, WALL) });
const soilEdge = th => ({ p: pos(th, ...SOILEDGE), n: nrm(th, PN[2]).negate(), uv: uvIn(th, 0) });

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

// join a ring to another with a different number of corners; A starts at a0, B (above) at b0
function zip(b, A, na, B, nb, a0, b0, flip) {
  const angA = k => a0 + k * TAU / na, angB = k => b0 + k * TAU / nb;
  const va = k => A(angA(k)), vb = k => B(angB(k));
  const put = (x, y, z) => flip ? b.tri(x, z, y) : b.tri(x, y, z);
  let i = 0, j = 0;
  while (i < na || j < nb) {
    if (j >= nb || (i < na && angA(i + 1) <= angB(j + 1))) { put(va(i), va(i + 1), vb(j)); i++; }
    else { put(va(i), vb(j + 1), vb(j)); j++; }
  }
}

// A petal's curl: rim, one bend at `fold` height up the petal, tip.
const STAND = { mid: [0.3125, 0.2265], tip: [0.362, 0.246], nRoot: PN[G], nMid: unit(0.86, -0.5), nTip: unit(0.27, -0.96), sag: 0, lean: 0 };
// bent right over at the root and hanging down the side, one corner lower; its inner skin faces out
const HANG = { mid: [0.347, 0.170], tip: [0.361, 0.105], nRoot: unit(-0.35, -0.94), nMid: unit(-0.75, -0.66), nTip: unit(-1, -0.1), sag: 0.022, lean: 3 * DEG };
const FOLD = OUTLINE[1][1], TOP = OUTLINE[3][1];
const THICKAT = [0.012, 0.013, 0.011];                 // at the rim, the bend, the tip

// A point of a petal: side -1, 0, 1; x = half width there; up = height above the rim.
function petalPoint(centre, curl, side, x, up, isIn) {
  const flat = centre + side * x / RIM;                 // where it is painted
  const uv = isIn ? uvIn(flat, WALL + up) : uvOut(flat, S[G] + up);
  const sign = isIn ? -1 : 1;
  if (up === 0) {                                       // root corners are the rim's
    const th = centre + side * PITCH / 2;
    return { p: pos(th, ...(isIn ? RIM_IN : RIM_OUT)), n: nrm(th, curl.nRoot).multiplyScalar(sign), uv, up, x: side * x };
  }
  const upper = up > FOLD, t = upper ? (up - FOLD) / (TOP - FOLD) : up / FOLD;
  const a = upper ? curl.mid : BODY[G], c = upper ? curl.tip : curl.mid;
  const na = upper ? curl.nMid : curl.nRoot, nc = upper ? curl.nTip : curl.nMid;
  const n = unit(na[0] + (nc[0] - na[0]) * t, na[1] + (nc[1] - na[1]) * t);
  const th = centre + curl.lean * up / TOP;
  const thick = upper ? THICKAT[1] + (THICKAT[2] - THICKAT[1]) * t : THICKAT[1];
  let r = a[0] + (c[0] - a[0]) * t - 0.004 * side * side, y = a[1] + (c[1] - a[1]) * t;
  y -= curl.sag * (up / TOP) * (side + 1) / 2;
  if (isIn) { r -= n[0] * thick; y -= n[1] * thick; }
  const p = pos(th, r, y).addScaledVector(new THREE.Vector3(Math.cos(th), 0, -Math.sin(th)), side * x);
  return { p, n: nrm(th + side * x / Math.max(r, RIM), n).multiplyScalar(sign), uv, up, x: side * x };
}

// the petal's outline, anticlockwise seen from outside: [side, half width, up]
const LOOP = [[-1, ...OUTLINE[0]], [1, ...OUTLINE[0]], [1, ...OUTLINE[1]], [1, ...OUTLINE[2]], [0, ...OUTLINE[3]],
  [-1, ...OUTLINE[2]], [-1, ...OUTLINE[1]]];
const FACES = [[0, 1, 2], [0, 2, 6], [6, 2, 3], [6, 3, 5], [5, 3, 4]];

function buildPetal(b, centre, curl) {
  const out = LOOP.map(([s, x, up]) => petalPoint(centre, curl, s, x, up, false));
  const ins = LOOP.map(([s, x, up]) => petalPoint(centre, curl, s, x, up, true));
  for (const [i, j, k] of FACES) { b.tri(out[i], out[j], out[k]); b.tri(ins[i], ins[k], ins[j]); }
  // the cut edge, all round; its paint is taken from just inside the edge
  const from = petalPoint(centre, curl, 0, 0, FOLD, false).p.add(petalPoint(centre, curl, 0, 0, FOLD, true).p).multiplyScalar(0.5);
  const inset = (w, m) => {
    const k = Math.abs(w.x) > 0 ? Math.max(0, Math.abs(w.x) - m) / Math.abs(w.x) : 0;
    return { p: w.p, uv: uvOut(centre + w.x * k / RIM, S[G] + Math.max(0, w.up - (w.x ? 0 : m))) };
  };
  for (let k = 1; k < LOOP.length; k++) {
    const l = (k + 1) % LOOP.length;
    b.wall(inset(out[k], 0.004), inset(out[l], 0.004),
      { p: ins[l].p, uv: inset(out[l], 0.011).uv }, { p: ins[k].p, uv: inset(out[k], 0.011).uv }, from);
  }
}

// a torn petal: a low ragged stump, heights at left, middle and right
function buildStump(b, centre, h) {
  const loop = [[-1, HALF, 0], [1, HALF, 0], [1, HALF - 0.002, h[2]], [0, 0, h[1]], [-1, HALF - 0.002, h[0]]];
  const out = loop.map(([s, x, up]) => petalPoint(centre, STAND, s, x, up, false));
  const ins = loop.map(([s, x, up]) => petalPoint(centre, STAND, s, x, up, true));
  for (const [i, j, k] of [[3, 4, 0], [3, 0, 1], [3, 1, 2]]) { b.tri(out[i], out[j], out[k]); b.tri(ins[i], ins[k], ins[j]); }
  const from = petalPoint(centre, STAND, 0, 0, 0.004, false).p.setY(0.05);
  const at = (w, x, y) => ({ p: w.p, uv: uvTorn(x, y) });
  const line = [1, 2, 3, 4, 0];
  for (let k = 0; k < 4; k++) {
    const i = line[k], j = line[k + 1];
    b.wall(at(out[i], k / 4, 0), at(out[j], (k + 1) / 4, 0), at(ins[j], (k + 1) / 4, 1), at(ins[i], k / 4, 1), from);
  }
}

export default function make(step) {
  if (step) return null;
  const map = makeTexture();
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.86, metalness: 0 });
  const group = new THREE.Group();
  group.name = "tire planter";
  group.rotation.y = 15 * DEG;
  const body = new Builder(), hang = new Builder();
  const N = PETALS, M = 18, rim0 = -PITCH / 2, m0 = -15 * DEG;

  // the fat sidewall: foot, three rings round the bulge, rim
  zip(body, wallPoint(FOOT), N, wallPoint(LOW), M, rim0, m0, false);
  zip(body, wallPoint(LOW), M, wallPoint(WIDE), M, m0, m0, false);
  zip(body, wallPoint(WIDE), M, wallPoint(HIGH), M, m0, m0, false);
  zip(body, wallPoint(HIGH), M, rimOut, N, m0, rim0, false);
  // inner wall
  zip(body, soilEdge, N, rimIn, N, rim0, rim0, true);

  for (let n = 0; n < PETALS; n++) {
    const c = n * PITCH;
    if (TORN.includes(n)) buildStump(body, c, n === 13 ? [0.022, 0.009, 0.017] : [0.012, 0.024, 0.01]);
    else if (n === HANGING) buildPetal(hang, c, HANG);
    else buildPetal(body, c, STAND);
  }

  // soil crust, meeting the wall all round, and the flat underside
  const up = new THREE.Vector3(0, 1, 0), down = up.clone().negate();
  const disc = (ring, box, n) => {
    const v = [];
    for (let k = 0; k < N; k++) {
      const p = pos(rim0 + k * PITCH, ...ring);
      v.push({ p, n, uv: uvPx(box.x + (p.x / box.r + 1) * box.size / 2, box.y + (p.z / box.r + 1) * box.size / 2) });
    }
    for (let k = 1; k < N - 1; k++) n === up ? body.tri(v[0], v[k], v[k + 1]) : body.tri(v[0], v[k + 1], v[k]);
  };
  disc(SOILEDGE, SOIL, up);
  disc(FOOT, UNDER, down);

  group.add(body.mesh(mat, "planter"), hang.mesh(mat, "hanging petal"));
  return group;
}
