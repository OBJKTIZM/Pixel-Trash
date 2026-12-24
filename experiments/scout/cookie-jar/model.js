import * as THREE from "three";

// Cookie jar: a plump mustard-glazed barrel, raised belly band, domed lid with a ball knob.
// A palm-sized piece is out of the rim, a hairline runs down from it, the lid sits crooked.

const SIDES = 16;
const NOTCH = 3;      // sides the broken piece spans
const TAU = Math.PI * 2;
const D = Math.PI / 180;

// Profiles as [radius, height]; "sharp" marks a real fold.
const BODY = [
  [0.066, 0.000], [0.0840, 0.026], [0.0952, 0.064, 1], [0.0952, 0.102, 1],
  [0.0904, 0.105, 1], [0.0850, 0.142], [0.0712, 0.170], [0.0736, 0.190],
];
const RIM_Y = 0.190, RIM_OUT = 0.0736, RIM_IN = 0.0658, FLOOR_Y = 0.017, FLOOR_R = 0.063;
const SHOULDER = 5;   // ring the notch starts from
// the broken edge: [degrees from +Z toward +X, height]
const BREAK = [[0, RIM_Y], [9, 0.168], [22.5, 0.156], [33, 0.146], [45, 0.158], [57, 0.167], [67.5, RIM_Y]];
// lid, in its own frame: y = 0 is its lower outer edge
const LID = [[0.0775, 0.000], [0.0630, 0.022], [0.0125, 0.031, 1]];
const KNOB = [[0.0125, 0.031], [0.0198, 0.037], [0.0205, 0.047], [0.0125, 0.0555]];
const TOP = KNOB[KNOB.length - 1][1];
const FLANGE_R = 0.060, FLANGE_D = 0.012, FLANGE_SIDES = 8;

// ---------------------------------------------------------------- texture layout (px)
const W = 512;
const R_BODY = { x: 0, y: 0, w: 512, h: 250 };
const R_LID = { x: 0, y: 254, w: 512, h: 84 };
const R_KNOB = { x: 0, y: 342, w: 256, h: 82 };
const R_UNDER = { x: 260, y: 342, w: 82, h: 82 };
const R_BASE = { x: 346, y: 342, w: 82, h: 82 };
const R_FLOOR = { x: 430, y: 342, w: 82, h: 82 };
const R_INNER = { x: 0, y: 428, w: 512, h: 58 };
const R_RIM = { x: 0, y: 490, w: 512, h: 22 };

function arcs(p) {
  const a = [0];
  for (let i = 1; i < p.length; i++) a.push(a[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  return a;
}
const BODY_S = arcs(BODY), BODY_L = BODY_S[BODY_S.length - 1];
const LID_S = arcs(LID), LID_L = LID_S[LID_S.length - 1];
const KNOB_P = [...KNOB, [0, TOP]];
const KNOB_S = arcs(KNOB_P), KNOB_L = KNOB_S[KNOB_S.length - 1];

// interpolate a profile by height (body) or arc length
function atY(y) {
  for (let i = 1; i < BODY.length; i++) {
    if (y <= BODY[i][1] + 1e-9) {
      const t = (y - BODY[i - 1][1]) / (BODY[i][1] - BODY[i - 1][1]);
      return { r: BODY[i - 1][0] + t * (BODY[i][0] - BODY[i - 1][0]), s: BODY_S[i - 1] + t * (BODY_S[i] - BODY_S[i - 1]) };
    }
  }
  return { r: RIM_OUT, s: BODY_L };
}
function atS(p, a, s) {
  for (let i = 1; i < p.length; i++) {
    if (s <= a[i] || i === p.length - 1) {
      const t = Math.min(1, Math.max(0, (s - a[i - 1]) / (a[i] - a[i - 1])));
      return [p[i - 1][0] + t * (p[i][0] - p[i - 1][0]), p[i - 1][1] + t * (p[i][1] - p[i - 1][1])];
    }
  }
}

// ---------------------------------------------------------------- noise
function hash(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v),
    L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
const fbm = (p, s) => noise(p[0] / s, p[1] / s, p[2] / s) * 0.62 + noise(p[0] / s * 2.3 + 7, p[1] / s * 2.3, p[2] / s * 2.3) * 0.38;
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];

// ---------------------------------------------------------------- paint
const GLAZE = [156, 127, 70], BARE = [199, 188, 164], BROWN = [100, 72, 38], JOINT = [76, 50, 26];

// old material: slow unevenness and fine grain
function aged(base, p, grain = 1) {
  const slow = (fbm(p, 0.045) - 0.5) * 0.20;
  const g = (noise(p[0] / 0.0019, p[1] / 0.0019, p[2] / 0.0019) - 0.5) * 0.11 * grain;
  const k = 1 + slow + g;
  const hue = (fbm([p[2], p[0], p[1]], 0.06) - 0.5) * 14;
  return [base[0] * k, (base[1] + hue * 0.5) * k, (base[2] + hue) * k];
}

// hairline down from the bottom of the break: [degrees, height]
const CRACK = [[33, 0.147], [34.8, 0.134], [33.6, 0.124], [36.6, 0.110], [36.9, 0.097], [40.0, 0.084], [39.4, 0.074]];
function crackAmount(deg, y) {
  const toPx = (d, h) => [d / 360 * R_BODY.w, atY(h).s / BODY_L * R_BODY.h];
  const [px, py] = toPx(deg, y);
  let best = 0;
  const n = CRACK.length - 1;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = toPx(...CRACK[i]), [bx, by] = toPx(...CRACK[i + 1]);
    const dx = bx - ax, dy = by - ay;
    const t = Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
    const left = 1 - (i + t) / n;
    const half = 0.62 * left;                 // pixels
    const cover = Math.min(1, Math.max(0, half + 0.6 - Math.hypot(px - ax - t * dx, py - ay - t * dy)));
    best = Math.max(best, cover * smooth(0, 0.35, left));
  }
  return best;
}

// glaze crackle: which small cell a point falls in
function cellOf(p) {
  const size = 0.0046;
  const w = [p[0] + (fbm(p, 0.010) - 0.5) * 0.006, p[1] + (fbm([p[1], p[2], p[0]], 0.010) - 0.5) * 0.006, p[2] + (fbm([p[2], p[0], p[1]], 0.010) - 0.5) * 0.006];
  const x = w[0] / size, y = w[1] / size, z = w[2] / size;
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let a = 9, id = 0;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
    const X = xi + i, Y = yi + j, Z = zi + k;
    const d = Math.hypot(X + hash(X, Y, Z) - x, Y + hash(Y, Z, X) - y, Z + hash(Z, X, Y) - z);
    if (d < a) { a = d; id = Math.floor(hash(X, Y + 17, Z) * 1e9); }
  }
  return id;
}
// a 1 px wall where the neighbour to the right or below is another cell; some walls never opened
const wall = (a, b) => a !== b && hash(Math.min(a, b), Math.max(a, b), 3) > 0.22;

function paintBody(p, deg, y, line) {
  let c = aged(GLAZE, p);
  // glaze runs a little thick and dark just above the foot
  const edge = 0.0160 + (fbm(p, 0.018) - 0.5) * 0.008;
  c = mix(c, [115, 88, 46], (1 - smooth(edge, edge + 0.009, y)) * 0.75);
  // the raised band: soft light and shade at its edges
  c = mix(c, [87, 65, 35], smooth(0.0555, 0.0635, y) * (1 - smooth(0.0635, 0.0655, y)) * 0.62);
  c = mix(c, [198, 176, 124], smooth(0.0645, 0.0665, y) * (1 - smooth(0.067, 0.072, y)) * 0.42);
  c = mix(c, [200, 178, 126], smooth(0.095, 0.1005, y) * (1 - smooth(0.1015, 0.103, y)) * 0.45);
  c = mix(c, [100, 76, 40], smooth(0.1025, 0.1045, y) * (1 - smooth(0.106, 0.113, y)) * 0.55);

  // fine glaze crackle on the shoulder, gathered in soft patches, gone before the band
  const wob = (fbm(p, 0.022) - 0.5) * 0.024;
  const zone = smooth(0.118, 0.146, y + wob) * (1 - smooth(0.180, 0.190, y));
  if (zone > 0.01) {
    const side = 0.55 + 0.45 * Math.cos((deg + 30) * D);      // heaviest front left
    const patch = smooth(0.34, 0.66, fbm([p[0] + 3, p[1], p[2]], 0.05) * 0.6 + side * 0.4);
    const amt = zone * patch;
    c = mix(c, [128, 94, 46], amt * 0.16 * smooth(0.3, 0.75, fbm(p, 0.016)));   // faint tea stain under it
    if (line) c = mix(c, BROWN, amt * (0.20 + 0.34 * fbm(p, 0.012)));
  }

  // unglazed foot, grubby where it stood
  if (y < edge + 0.0008) {
    let f = aged(BARE, p, 1.8);
    f = mix(f, [112, 92, 66], (1 - smooth(0.000, 0.007, y + (fbm(p, 0.012) - 0.5) * 0.008)) * 0.7);
    c = mix(f, c, smooth(edge - 0.0008, edge + 0.0008, y));
  }

  // grime in the lid joint: a thin brown line, broken here and there
  const deep = 0.0042 + (fbm(p, 0.008) - 0.5) * 0.005;
  const g = smooth(RIM_Y - deep - 0.0030, RIM_Y - deep + 0.0010, y) * smooth(0.32, 0.48, fbm(p, 0.014));
  c = mix(c, JOINT, g * (0.75 + 0.25 * fbm(p, 0.004)));

  // the hairline
  const k = crackAmount(deg, y);
  if (k > 0) c = mix(c, [66, 45, 22], k * 0.92);
  return c;
}

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = W;
  const ctx = cv.getContext("2d");
  const img = ctx.createImageData(W, W);
  const put = (x, y, c) => {
    const i = (y * W + x) * 4;
    img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
  };
  for (let i = 0; i < W * W; i++) img.data.set([150, 118, 55, 255], i * 4);
  const each = (R, pad, fn) => {
    for (let j = -pad; j < R.h + pad; j++) for (let i = 0; i < R.w; i++) {
      const y = R.y + j;
      if (y < 0 || y >= W) continue;
      put(R.x + i, y, fn((i + 0.5) / R.w, Math.min(1, Math.max(0, 1 - (j + 0.5) / R.h))));
    }
  };
  const ring = (u, r, y) => [Math.sin(u * TAU) * r, y, Math.cos(u * TAU) * r];

  const bodyAt = (i, j) => {
    const u = (i + 0.5) / R_BODY.w, v = Math.min(1, Math.max(0, 1 - (j + 0.5) / R_BODY.h));
    const [r, y] = atS(BODY, BODY_S, v * BODY_L);
    return { p: ring(u, r, y), u, y };
  };
  const cells = new Float64Array(R_BODY.w * (R_BODY.h + 1));
  for (let j = 0; j <= R_BODY.h; j++) for (let i = 0; i < R_BODY.w; i++) cells[j * R_BODY.w + i] = cellOf(bodyAt(i, j).p);
  each(R_BODY, 2, (u, v) => {
    const i = Math.floor(u * R_BODY.w), j = Math.min(R_BODY.h - 1, Math.max(0, Math.floor((1 - v) * R_BODY.h)));
    const here = cells[j * R_BODY.w + i];
    const line = wall(here, cells[j * R_BODY.w + (i + 1) % R_BODY.w]) || wall(here, cells[(j + 1) * R_BODY.w + i]);
    const { p, y } = bodyAt(i, j);
    return paintBody(p, u * 360, y, line);
  });
  each(R_LID, 2, (u, v) => {
    const s = v * LID_L, [r, y] = atS(LID, LID_S, s);
    const p = ring(u, r, y + 0.2);
    let c = aged(GLAZE, p);
    c = mix(c, [198, 176, 124], smooth(0.020, 0.0265, s) * (1 - smooth(0.028, 0.034, s)) * 0.3);
    const deep = 0.0032 + (fbm(p, 0.008) - 0.5) * 0.004;
    const g = (1 - smooth(deep - 0.0010, deep + 0.0025, s)) * smooth(0.33, 0.49, fbm(p, 0.014));
    c = mix(c, JOINT, g * (0.75 + 0.25 * fbm(p, 0.004)));
    // a little dirt settled round the foot of the knob
    c = mix(c, [104, 74, 34], smooth(LID_L - 0.016, LID_L, s + (fbm(p, 0.008) - 0.5) * 0.012) * 0.6);
    return c;
  });
  each(R_KNOB, 2, (u, v) => {
    const [r, y] = atS(KNOB_P, KNOB_S, v * KNOB_L);
    const p = ring(u, r, y + 0.4);
    let c = aged(GLAZE, p);
    c = mix(c, [100, 70, 30], (1 - smooth(0.001, 0.010, v * KNOB_L + (fbm(p, 0.007) - 0.5) * 0.008)) * 0.65);
    return c;
  });
  const disc = (R, rad, fn) => each(R, 0, (u, v) => {
    const x = (u - 0.5) * 2 * rad, z = (0.5 - v) * 2 * rad;
    return fn([x, 0.7, z], Math.hypot(x, z));
  });
  disc(R_UNDER, 0.0775, (p, r) => {
    let c = aged(BARE, p, 1.6);
    const g = smooth(0.052, 0.068, r + (fbm(p, 0.012) - 0.5) * 0.018);
    return mix(c, JOINT, g * (0.22 + 0.25 * fbm(p, 0.005)));
  });
  disc(R_BASE, 0.066, (p, r) => {
    let c = aged(BARE, p, 1.8);
    return mix(c, [118, 98, 70], smooth(0.040, 0.064, r + (fbm(p, 0.02) - 0.5) * 0.028) * 0.65);
  });
  disc(R_FLOOR, 0.064, (p, r) => {
    let c = aged([120, 99, 58], p);
    return mix(c, [90, 66, 34], smooth(0.028, 0.064, r + (fbm(p, 0.02) - 0.5) * 0.03) * 0.75);
  });
  each(R_INNER, 1, (u, v) => {
    const y = FLOOR_Y + v * (RIM_Y - FLOOR_Y);
    const p = ring(u, RIM_IN, y);
    let c = aged([118, 98, 60], p);
    c = mix(c, [66, 50, 28], 1 - smooth(0.02, 0.17, y));
    return mix(c, JOINT, smooth(0.182, 0.189, y + (fbm(p, 0.014) - 0.5) * 0.008) * 0.55);
  });
  // rim top and broken face: bare ceramic; the break (0..60 degrees) is cleaner than the lip
  each(R_RIM, 1, (u, v) => {
    const deg = u * 360;
    const p = ring(u, RIM_OUT - (1 - v) * 0.008, 0.5 + v * 0.008);
    const broken = deg < NOTCH * 360 / SIDES;
    let c = aged(broken ? [214, 203, 178] : [176, 160, 130], p, 2.4);
    if (broken) {
      c = mix(c, [146, 122, 88], smooth(0.45, 0.75, fbm(p, 0.011)) * 0.55);
      c = mix(c, [128, 96, 48], smooth(0.75, 1.0, v) * 0.35);
    } else {
      c = mix(c, JOINT, smooth(0.35, 0.65, fbm(p, 0.012)) * 0.6);
    }
    return c;
  });
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------------------------------------------------------------- mesh building
function builder() {
  const pos = [], nor = [], uv = [];
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3();
  // corners are {p, n, t}; winding is taken from the normals
  const tri = (a, b, c) => {
    A.fromArray(a.p); B.fromArray(b.p); C.fromArray(c.p);
    N.subVectors(B, A).cross(C.sub(A));
    if (N.lengthSq() < 1e-14) return;
    const d = N.x * (a.n[0] + b.n[0] + c.n[0]) + N.y * (a.n[1] + b.n[1] + c.n[1]) + N.z * (a.n[2] + b.n[2] + c.n[2]);
    for (const v of d < 0 ? [a, c, b] : [a, b, c]) { pos.push(...v.p); nor.push(...v.n); uv.push(...v.t); }
  };
  return {
    tri,
    quad(a, b, c, d) { tri(a, b, c); tri(a, c, d); },
    fan(vs) { for (let i = 1; i < vs.length - 1; i++) tri(vs[0], vs[i], vs[i + 1]); },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      return g;
    },
  };
}
const tex = (R, u, v) => [(R.x + u * R.w) / W, 1 - (R.y + (1 - v) * R.h) / W];

// 2D normal of a profile at ring i, on the segment toward ring j
function profNormal(p, i, j) {
  const seg = (a, b) => {
    const dr = p[b][0] - p[a][0], dy = p[b][1] - p[a][1], l = Math.hypot(dr, dy);
    return [dy / l, -dr / l];
  };
  let n = seg(Math.min(i, j), Math.max(i, j));
  const k = 2 * i - j;
  if (!p[i][2] && k >= 0 && k < p.length) {
    const m = seg(Math.min(i, k), Math.max(i, k));
    const x = n[0] + m[0], y = n[1] + m[1], l = Math.hypot(x, y);
    n = [x / l, y / l];
  }
  return n;
}
const around = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
const spin = (a, n2) => [Math.sin(a) * n2[0], n2[1], Math.cos(a) * n2[0]];

// a band of a surface of revolution between rings i and i+1
function band(B, p, i, sides, R, vA, vB, skip) {
  const nA = profNormal(p, i, i + 1), nB = profNormal(p, i + 1, i);
  for (let k = 0; k < sides; k++) {
    if (skip && skip(k)) continue;
    const a = k / sides * TAU, b = (k + 1) / sides * TAU;
    const q = (ang, u, j, n, v) => ({ p: around(ang, p[j][0], p[j][1]), n: spin(ang, n), t: tex(R, u, v) });
    B.quad(q(a, k / sides, i, nA, vA), q(b, (k + 1) / sides, i, nA, vA),
      q(b, (k + 1) / sides, i + 1, nB, vB), q(a, k / sides, i + 1, nB, vB));
  }
}

// a point on the flat side of the jar at any angle and height
function onFacet(deg, y, r) {
  const step = 360 / SIDES, k = Math.min(SIDES - 1, Math.floor(deg / step + 1e-6));
  const t = deg / step - k;
  const a = around(k * step * D, r, y), b = around((k + 1) * step * D, r, y);
  return [a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t];
}
function outerNormal(y) {
  for (let i = 1; i < BODY.length; i++) {
    if (y <= BODY[i][1] + 1e-9) {
      if (Math.abs(y - BODY[i][1]) < 1e-9 && i + 1 < BODY.length) return profNormal(BODY, i, i - 1);
      return profNormal(BODY, i - 1, i);
    }
  }
  return profNormal(BODY, BODY.length - 1, BODY.length - 2);
}
const outerV = (deg, y) => ({ p: onFacet(deg, y, atY(y).r), n: spin(deg * D, outerNormal(y)), t: tex(R_BODY, deg / 360, atY(y).s / BODY_L) });
const innerR = (y) => FLOOR_R + (RIM_IN - FLOOR_R) * (y - FLOOR_Y) / (RIM_Y - FLOOR_Y);
const innerV = (deg, y) => ({ p: onFacet(deg, y, innerR(y)), n: spin(deg * D, [-1, 0]), t: tex(R_INNER, deg / 360, (y - FLOOR_Y) / (RIM_Y - FLOOR_Y)) });

function polygon(B, pts, make) {
  const contour = pts.map(([d, y]) => new THREE.Vector2(d * 0.0013, y));
  for (const f of THREE.ShapeUtils.triangulateShape(contour, [])) B.tri(...f.map((i) => make(...pts[i])));
}

function buildJar(glaze, bare) {
  const G = builder(), U = builder();
  const nSeg = BODY.length - 1;
  const inNotch = (k) => k < NOTCH;
  for (let i = 0; i < nSeg; i++)
    band(G, BODY, i, SIDES, R_BODY, BODY_S[i] / BODY_L, BODY_S[i + 1] / BODY_L, i >= SHOULDER ? inNotch : null);

  const sy = BODY[SHOULDER][1], my = BODY[SHOULDER + 1][1];
  for (let k = 0; k < NOTCH; k++) {
    const a = k * 360 / SIDES, b = (k + 1) * 360 / SIDES;
    const jag = BREAK.filter(([d]) => d >= a && d <= b).reverse();
    polygon(G, [[a, sy], [b, sy], ...(k === NOTCH - 1 ? [[b, my]] : []), ...jag, ...(k === 0 ? [[a, my]] : [])], outerV);
    polygon(G, [[a, FLOOR_Y], [b, FLOOR_Y], ...jag], innerV);
  }

  // lip and broken face
  const edge = [...BREAK];
  for (let k = NOTCH; k < SIDES; k++) edge.push([(k + 1) * 360 / SIDES, RIM_Y]);
  for (let i = 0; i < edge.length - 1; i++) {
    const [d0, y0] = edge[i], [d1, y1] = edge[i + 1];
    const o0 = onFacet(d0, y0, atY(y0).r), o1 = onFacet(d1, y1, atY(y1).r);
    const i0 = onFacet(d0, y0, innerR(y0)), i1 = onFacet(d1, y1, innerR(y1));
    const e1 = new THREE.Vector3().fromArray(o1).sub(new THREE.Vector3().fromArray(o0));
    const e2 = new THREE.Vector3().fromArray(i0).sub(new THREE.Vector3().fromArray(o0));
    const n = e1.cross(e2).normalize();
    if (n.y < 0) n.negate();
    const q = (p, d, v) => ({ p, n: n.toArray(), t: tex(R_RIM, d / 360, v) });
    U.quad(q(o0, d0, 1), q(o1, d1, 1), q(i1, d1, 0), q(i0, d0, 0));
  }

  // inside wall
  for (let k = NOTCH; k < SIDES; k++) {
    const a = k * 360 / SIDES, b = (k + 1) * 360 / SIDES;
    G.quad(innerV(a, FLOOR_Y), innerV(b, FLOOR_Y), innerV(b, RIM_Y), innerV(a, RIM_Y));
  }
  const flat = (B, r, y, ny, R, rad) => B.fan(Array.from({ length: SIDES }, (_, k) => {
    const a = k / SIDES * TAU, p = around(a, r, y);
    return { p, n: [0, ny, 0], t: tex(R, 0.5 + p[0] / (2 * rad), 0.5 - p[2] / (2 * rad)) };
  }));
  flat(G, FLOOR_R, FLOOR_Y, 1, R_FLOOR, 0.064);
  flat(U, BODY[0][0], 0, -1, R_BASE, 0.066);

  const jar = new THREE.Group();
  jar.name = "jar";
  const a = new THREE.Mesh(G.geometry(), glaze), b = new THREE.Mesh(U.geometry(), bare);
  a.name = "jar glaze";
  b.name = "jar bare";
  jar.add(a, b);
  return jar;
}

function buildLid(glaze, bare) {
  const G = builder(), U = builder();
  band(G, LID, 0, SIDES, R_LID, 0, LID_S[1] / LID_L);

  // two rings with different side counts, joined by a strip
  const stitch = (B, n, m, outer, inner) => {
    let i = 0, j = 0;
    while (i < n || j < m) {
      if (j >= m || (i < n && (i + 1) / n <= (j + 1) / m)) { B.tri(outer(i), outer(i + 1), inner(j)); i++; }
      else { B.tri(outer(i), inner(j + 1), inner(j)); j++; }
    }
  };

  // shoulder of the lid (16 sides) to the knob's neck (10 sides)
  const nO = profNormal(LID, 1, 2), nI = profNormal(LID, 2, 1);
  const vert = (ring, n2, a, v) => ({ p: around(a, ring[0], ring[1]), n: spin(a, n2), t: tex(R_LID, a / TAU, v) });
  stitch(G, SIDES, 10, (i) => vert(LID[1], nO, i / SIDES * TAU, LID_S[1] / LID_L), (j) => vert(LID[2], nI, j / 10 * TAU, 1));

  // ball knob: 10 sides, 4 rings, smooth over the top
  for (let s = 0; s < KNOB.length - 1; s++)
    band(G, KNOB_P, s, 10, R_KNOB, KNOB_S[s] / KNOB_L, KNOB_S[s + 1] / KNOB_L);
  const last = KNOB.length - 1, nk = profNormal(KNOB_P, last, last + 1);
  G.fan(Array.from({ length: 10 }, (_, k) => {
    const a = k / 10 * TAU;
    return { p: around(a, KNOB[last][0], TOP), n: spin(a, nk), t: tex(R_KNOB, k / 10, KNOB_S[last] / KNOB_L) };
  }));

  // underside: the seating flange
  const under = (a, r, y, n) => {
    const p = around(a, r, y);
    return { p, n, t: tex(R_UNDER, 0.5 + p[0] / 0.155, 0.5 - p[2] / 0.155) };
  };
  const slope = Math.hypot(LID[0][0] - FLANGE_R, FLANGE_D);
  const fn = (a) => spin(a, [-FLANGE_D / slope, -(LID[0][0] - FLANGE_R) / slope]);
  const fa = (j) => j / FLANGE_SIDES * TAU;
  stitch(U, SIDES, FLANGE_SIDES,
    (i) => under(i / SIDES * TAU, LID[0][0], 0, fn(i / SIDES * TAU)),
    (j) => under(fa(j), FLANGE_R, -FLANGE_D, fn(fa(j))));
  U.fan(Array.from({ length: FLANGE_SIDES }, (_, k) => under(fa(k), FLANGE_R, -FLANGE_D, [0, -1, 0])));

  const lid = new THREE.Group();
  lid.name = "lid";
  const a = new THREE.Mesh(G.geometry(), glaze), b = new THREE.Mesh(U.geometry(), bare);
  a.name = "lid glaze";
  b.name = "lid bare";
  lid.add(a, b);
  return lid;
}

// Slide the lid off centre and let it come to rest on the rim: of all tilts, take the
// one that leaves its weight lowest.
function seatLid(lid) {
  const rim = [];
  for (let d = 0; d < 360; d += 2.5) {
    if (d > 0 && d < NOTCH * 360 / SIDES) continue;
    rim.push(new THREE.Vector3(...onFacet(d, RIM_Y, RIM_OUT)), new THREE.Vector3(...onFacet(d, RIM_Y, RIM_IN)));
  }
  const slide = new THREE.Vector3(-0.0150, 0, -0.0040);
  const away = slide.clone().normalize();
  const axis = new THREE.Vector3(away.z, 0, -away.x).normalize();
  const P3 = lid.children[1].geometry.attributes.position.array;
  const underside = (x, z) => {
    for (let i = 0; i < P3.length; i += 9) {
      const ax = P3[i], az = P3[i + 2], bx = P3[i + 3] - ax, bz = P3[i + 5] - az, cx = P3[i + 6] - ax, cz = P3[i + 8] - az;
      const det = bx * cz - cx * bz;
      const u = ((x - ax) * cz - cx * (z - az)) / det, v = (bx * (z - az) - (x - ax) * bz) / det;
      if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6)
        return P3[i + 1] + u * (P3[i + 4] - P3[i + 1]) + v * (P3[i + 7] - P3[i + 1]);
    }
    return Infinity;
  };
  let best = null;
  const l = new THREE.Vector3();
  for (let deg = -12; deg <= 12; deg += 0.2) {
    const q = new THREE.Quaternion().setFromAxisAngle(axis, deg * D);
    const inv = q.clone().invert();
    let ty = 0.15;
    for (const P of rim) {
      const free = (h) => {
        l.set(P.x - slide.x, P.y - h, P.z - slide.z).applyQuaternion(inv);
        return l.y <= underside(l.x, l.z);
      };
      if (free(ty)) continue;
      // raise the lid until this rim point is under it
      let lo = ty, hi = 0.26;
      for (let n = 0; n < 18; n++) { const m = (lo + hi) / 2; if (free(m)) hi = m; else lo = m; }
      ty = hi;
    }
    const weight = ty + new THREE.Vector3(0, 0.018, 0).applyQuaternion(q).y;
    if (!best || weight < best.weight) best = { weight, ty, q };
  }
  lid.quaternion.copy(best.q);
  lid.position.set(slide.x, best.ty, slide.z);
}

export default function make() {
  const map = makeTexture();
  const glaze = new THREE.MeshStandardMaterial({ map, roughness: 0.34, metalness: 0 });
  glaze.name = "glaze";
  const bare = new THREE.MeshStandardMaterial({ map, roughness: 0.88, metalness: 0 });
  bare.name = "bare ceramic";
  const group = new THREE.Group();
  group.name = "cookie jar";
  const jar = buildJar(glaze, bare);
  const lid = buildLid(glaze, bare);
  seatLid(lid);
  group.add(jar, lid);
  return group;
}
