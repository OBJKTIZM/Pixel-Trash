import * as THREE from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

const SIZE = 1024;
const K = 1800; // px per metre on the body wrap

// ---------- noise ----------
const hash = (x, y, z = 0) => {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const sm = (t) => t * t * (3 - 2 * t);
const step = (a, b, v) => sm(Math.min(1, Math.max(0, (v - a) / (b - a))));
const lerp = (a, b, t) => a + (b - a) * t;
function vnoise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const u = sm(x - i), v = sm(y - j), w = sm(z - k);
  const c = (a, b, d) => hash(i + a, j + b, k + d);
  return lerp(
    lerp(lerp(c(0, 0, 0), c(1, 0, 0), u), lerp(c(0, 1, 0), c(1, 1, 0), u), v),
    lerp(lerp(c(0, 0, 1), c(1, 0, 1), u), lerp(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
const fbm = (p, f, s = 0) =>
  vnoise(p[0] * f + s, p[1] * f, p[2] * f) * 0.57 +
  vnoise(p[0] * f * 2.3, p[1] * f * 2.3 + s, p[2] * f * 2.3) * 0.29 +
  vnoise(p[0] * f * 5.1, p[1] * f * 5.1, p[2] * f * 5.1 + s) * 0.14;

// ---------- geometry collecting ----------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const centre = (pts) => pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length, s[2] + p[2] / pts.length], [0, 0, 0]);

function part(name) { return { name, pos: [], uv: [], tris: [] }; }
// a triangle, wound so that it faces along "out"
function tri(g, kind, p, t, out) {
  const n = cross(sub(p[1], p[0]), sub(p[2], p[0]));
  if (dot(n, out) < 0) { p = [p[0], p[2], p[1]]; t = [t[0], t[2], t[1]]; }
  for (let i = 0; i < 3; i++) { g.pos.push(...p[i]); g.uv.push(t[i][0] / SIZE, 1 - t[i][1] / SIZE); }
  g.tris.push({ kind, p, t });
}
function quad(g, kind, p, t, out) {
  tri(g, kind, [p[0], p[1], p[2]], [t[0], t[1], t[2]], out);
  tri(g, kind, [p[0], p[2], p[3]], [t[0], t[2], t[3]], out);
}
// flat mapping of points into an atlas rectangle
const planar = (pts, ax, ay, rect, rangeX, rangeY) => pts.map((p) => [
  rect[0] + (p[ax] - rangeX[0]) / (rangeX[1] - rangeX[0]) * rect[2],
  rect[1] + (1 - (p[ay] - rangeY[0]) / (rangeY[1] - rangeY[0])) * rect[3]]);

// ---------- body ----------
// side profiles as [z, y], from the front foot over the top to the back foot
const FRONT = [[0.114, 0], [0.122, 0.008], [0.122, 0.048], [0.112, 0.058]];
const BACK = [[-0.135, 0.09], [-0.135, 0.008], [-0.127, 0]];
const LEFT = [...FRONT, [-0.121, 0.098], ...BACK];
const RIGHT = [...FRONT, [-0.036, 0.098], [-0.047, 0.124], [-0.098, 0.13], [-0.124, 0.119], ...BACK];
const XL = -0.18, XR = 0.18, XS = -0.086, C = 0.007;

function inset(poly, d) {
  let area = 0;
  poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length]; area += a[0] * b[1] - b[0] * a[1]; });
  const sgn = Math.sign(area);
  return poly.map((p, i) => {
    const a = poly[(i + poly.length - 1) % poly.length], b = poly[(i + 1) % poly.length];
    const nrm = (u, v) => { const x = v[0] - u[0], y = v[1] - u[1], l = Math.hypot(x, y); return [-y / l * sgn, x / l * sgn]; };
    const n1 = nrm(a, p), n2 = nrm(p, b), k = d / (1 + n1[0] * n2[0] + n1[1] * n2[1]);
    return [p[0] + (n1[0] + n2[0]) * k, p[1] + (n1[1] + n2[1]) * k];
  });
}
const arc = (poly) => poly.reduce((s, p, i) => { s.push(i ? s[i - 1] + Math.hypot(p[0] - poly[i - 1][0], p[1] - poly[i - 1][1]) : 0); return s; }, []);
const BOTTOM = [610, 820, 44, 200];
const ENDR = [660, 2, 360, 182], ENDL = [660, 190, 360, 134], WALL = [660, 334, 170, 62], TRAYB = [840, 334, 172, 62];
const ZR = [-0.136, 0.123];

function band(g, profile, xa, xb, pa, pb) {
  const s = arc(profile), n = profile.length;
  for (let j = 0; j < n; j++) {
    const k = (j + 1) % n;
    const p = [[xa, pa[j][1], pa[j][0]], [xb, pb[j][1], pb[j][0]], [xb, pb[k][1], pb[k][0]], [xa, pa[k][1], pa[k][0]]];
    const dz = profile[k][0] - profile[j][0], dy = profile[k][1] - profile[j][1];
    // outward for a loop that goes up the front and back over the top
    const out = [0, -dz, dy];
    if (pa !== pb) { const end = (xa + xb) < 0 ? -1 : 1; const l = Math.hypot(dz, dy); out[0] = end; out[1] /= l; out[2] /= l; }
    let t;
    if (k === 0) t = planar(p, 0, 2, BOTTOM, [XL, XR], ZR);
    else t = [[(xa - XL) * K, s[j] * K], [(xb - XL) * K, s[j] * K], [(xb - XL) * K, s[k] * K], [(xa - XL) * K, s[k] * K]];
    quad(g, "case", p, t, out);
  }
}
function cap(g, poly, x, rect, outX, yr) {
  const v = poly.map((p) => new THREE.Vector2(p[0], p[1]));
  for (const f of THREE.ShapeUtils.triangulateShape(v, [])) {
    const p = f.map((i) => [x, poly[i][1], poly[i][0]]);
    // +X end is read from +X (+z to the left), the -X end the other way
    const t = p.map((q) => [rect[0] + (outX > 0 ? (ZR[1] - q[2]) : (q[2] - ZR[0])) / (ZR[1] - ZR[0]) * rect[2], rect[1] + (1 - (q[1] - yr[0]) / (yr[1] - yr[0])) * rect[3]]);
    tri(g, "case", p, t, [outX, 0, 0]);
  }
}
function buildBody(g) {
  const li = inset(LEFT, C), ri = inset(RIGHT, C);
  band(g, LEFT, XL, XL + C, li, LEFT);
  band(g, LEFT, XL + C, XS, LEFT, LEFT);
  band(g, RIGHT, XS, XR - C, RIGHT, RIGHT);
  band(g, RIGHT, XR - C, XR, RIGHT, ri);
  cap(g, li, XL, ENDL, -1, [0, 0.1]);
  cap(g, ri, XR, ENDR, 1, [0, 0.135]);
  // the step up from the handset deck to the paper side
  const wall = [FRONT[3], [-0.036, 0.098], [-0.047, 0.124], [-0.098, 0.13], [-0.124, 0.119], BACK[0], [-0.121, 0.098]];
  cap(g, wall, XS, WALL, -1, [0.055, 0.132]);

  // handset cradle: two low blocks on the sloped deck
  const tilt = Math.atan(0.04 / 0.233);
  for (const s of [-0.076, 0.076]) {
    const at = (x, y, z) => deck(x, y, z, tilt);
    const b = [at(-0.037, 0, s - 0.028), at(0.037, 0, s - 0.028), at(0.037, 0, s + 0.028), at(-0.037, 0, s + 0.028)];
    const t = [at(-0.032, 0.009, s - 0.023), at(0.032, 0.009, s - 0.023), at(0.032, 0.009, s + 0.023), at(-0.032, 0.009, s + 0.023)];
    const mid = centre([...b, ...t]);
    const faces = [t, [b[0], b[1], t[1], t[0]], [b[1], b[2], t[2], t[1]], [b[2], b[3], t[3], t[2]], [b[3], b[0], t[0], t[3]]];
    faces.forEach((f, i) => {
      const uv = i === 0 ? [[874, 654], [1016, 654], [1016, 740], [874, 740]] : [[874, 782], [1016, 782], [1016, 746], [874, 746]];
      quad(g, "cradle", f, uv, sub(centre(f), mid));
    });
  }
  // the tray's right hinge post, and the stub left where the other one snapped
  block(g, "case", [0.153, 0.168], [-0.101, -0.083], 0.128, [0.146, 0.146, 0.146, 0.146], [874, 874, 60, 50]);
  block(g, "break", [-0.074, -0.056], [-0.099, -0.086], 0.128, [0.146, 0.135, 0.134, 0.14], [944, 874, 60, 50]);
}
function block(g, kind, xr, zr, y0, tops, r) {
  const c = [[xr[0], zr[0]], [xr[1], zr[0]], [xr[1], zr[1]], [xr[0], zr[1]]];
  const b = c.map((q) => [q[0], y0, q[1]]), t = c.map((q, i) => [q[0], tops[i], q[1]]);
  const mid = centre([...b, ...t]);
  const uv = [[r[0], r[1] + r[3]], [r[0] + r[2], r[1] + r[3]], [r[0] + r[2], r[1]], [r[0], r[1]]];
  quad(g, kind, t, uv, [0, 1, 0]);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, f = [b[i], b[j], t[j], t[i]];
    const o = sub(centre(f), mid); o[1] = 0;
    quad(g, "case", f, uv, o);
  }
}
const DECKZ = -0.004, DECKY = 0.058 + (0.112 - DECKZ) / 0.233 * 0.04;
function deck(x, y, z, tilt) {
  return [-0.133 + x, DECKY + y * Math.cos(tilt) - z * Math.sin(tilt), DECKZ + z * Math.cos(tilt) + y * Math.sin(tilt)];
}

// ---------- handset ----------
function buildHandset(g) {
  const tilt = Math.atan(0.04 / 0.233);
  const st = [ // along, width, under, top
    [-0.109, 0.032, 0.016, 0.031], [-0.098, 0.056, 0.009, 0.041], [-0.06, 0.054, 0.009, 0.043], [-0.04, 0.035, 0.025, 0.047],
    [0.04, 0.035, 0.025, 0.047], [0.06, 0.054, 0.009, 0.043], [0.098, 0.056, 0.009, 0.041], [0.109, 0.032, 0.016, 0.031]];
  const rings = st.map(([s, w, lo, hi]) => {
    const m = (lo + hi) / 2, h = hi - lo;
    return [[-0.3 * w, lo], [-0.5 * w, m - 0.22 * h], [-0.5 * w, m + 0.22 * h], [-0.3 * w, hi], [0.3 * w, hi], [0.5 * w, m + 0.22 * h], [0.5 * w, m - 0.22 * h], [0.3 * w, lo]].map(([x, y]) => deck(x, y, s, tilt));
  });
  const U = (j) => 662 + j / 8 * 196, V = (i) => 572 + (st[i][0] + 0.109) / 0.218 * 446;
  for (let i = 0; i < st.length - 1; i++) {
    const mid = centre([...rings[i], ...rings[i + 1]]);
    for (let j = 0; j < 8; j++) {
      const k = (j + 1) % 8, p = [rings[i][j], rings[i][k], rings[i + 1][k], rings[i + 1][j]];
      quad(g, "dark", p, [[U(j), V(i)], [U(j + 1), V(i)], [U(j + 1), V(i + 1)], [U(j), V(i + 1)]], sub(centre(p), mid));
    }
  }
  [[0, -1, 872], [st.length - 1, 1, 950]].forEach(([i, dir, x]) => {
    const r = rings[i], uv = planar(r, 0, 1, [x, 572, 68, 68], [-0.151, -0.115], [0.05, 0.12]);
    for (let j = 1; j < 7; j++) tri(g, "dark", [r[0], r[j], r[j + 1]], [uv[0], uv[j], uv[j + 1]], [0, 0, dir]);
  });
  return deck(0, 0.022, 0.108, tilt);
}

// ---------- cut cord ----------
function buildCord(g, start) {
  const path = [start, [-0.133, 0.071, 0.118], [-0.138, 0.060, 0.128], [-0.138, 0.045, 0.129], [-0.141, 0.030, 0.128], [-0.146, 0.018, 0.129]];
  const R = 0.0046, N = 3;
  const rings = path.map((p, i) => {
    const a = new THREE.Vector3(...path[Math.max(0, i - 1)]), b = new THREE.Vector3(...path[Math.min(path.length - 1, i + 1)]);
    const d = b.sub(a).normalize(), e = new THREE.Vector3(1, 0, 0).addScaledVector(d, -d.x).normalize(), f = d.clone().cross(e);
    return [...Array(N)].map((_, j) => {
      const q = j / N * Math.PI * 2 + 0.5;
      return new THREE.Vector3(...p).addScaledVector(e, Math.cos(q) * R).addScaledVector(f, Math.sin(q) * R).toArray();
    });
  });
  for (let i = 0; i < path.length - 1; i++) {
    const mid = centre([...rings[i], ...rings[i + 1]]);
    for (let j = 0; j < N; j++) {
      const k = (j + 1) % N, p = [rings[i][j], rings[i][k], rings[i + 1][k], rings[i + 1][j]];
      const u = (n) => 872 + n / N * 148, v = (n) => 802 + n / (path.length - 1) * 56;
      quad(g, "cord", p, [[u(j), v(i)], [u(j + 1), v(i)], [u(j + 1), v(i + 1)], [u(j), v(i + 1)]], sub(centre(p), mid));
    }
  }
  const last = rings[rings.length - 1];
  tri(g, "copper", last, [[1000, 940], [1016, 940], [1008, 956]], sub(path[path.length - 1], path[path.length - 2]));
}

// ---------- jammed sheet ----------
const PAPER = [2, 822, 600, 198];
function buildPaper(g) {
  const path = [[0.1215, 0.0345], [0.138, 0.0355], [0.154, 0.030], [0.166, 0.018], [0.168, 0.006], [0.160, 0.001], [0.149, 0.006], [0.147, 0.017]];
  const cols = [ // x, reach, lift, how far along the curl
    [-0.056, 1.0, 0.0, 1.0], [0.012, 0.96, 0.0015, 0.97], [0.08, 0.9, 0.004, 1.0], [0.148, 0.82, 0.007, 0.9]];
  const s = arc(path), L = s[s.length - 1];
  const pt = (c, i) => {
    const [x, reach, lift, len] = cols[c];
    let q = s[i] / L * len * L, k = 0;
    while (k < path.length - 2 && s[k + 1] < q) k++;
    const f = (q - s[k]) / (s[k + 1] - s[k]);
    const z = lerp(path[k][0], path[k + 1][0], f), y = lerp(path[k][1], path[k + 1][1], f);
    const t = s[i] / L;
    const crumple = i === 1 ? [0.003, -0.002, 0.0035, -0.001][c] : 0;
    return [x + t * t * [0, 0.001, 0.002, 0.004][c], y + lift * t + crumple, 0.1215 + (z - 0.1215) * lerp(1, reach, Math.min(1, t * 2))];
  };
  const uv = (c, i) => [PAPER[0] + (cols[c][0] + 0.056) / 0.204 * PAPER[2], PAPER[1] + s[i] / L * PAPER[3]];
  for (let i = 0; i < path.length - 1; i++) {
    for (let c = 0; c < cols.length - 1; c++) {
      const p = [pt(c, i), pt(c + 1, i), pt(c + 1, i + 1), pt(c, i + 1)];
      const n = cross(sub(p[3], p[0]), sub(p[1], p[0]));
      quad(g, "paper", p, [uv(c, i), uv(c + 1, i), uv(c + 1, i + 1), uv(c, i + 1)], n);
    }
  }
}

// ---------- paper tray, hanging from one hinge ----------
const TRAY = [660, 402, 360, 160];
function buildTray(g) {
  const out = [[-0.11, 0.052], [-0.082, 0.036], [-0.058, 0.044], [-0.02, 0.014], [-0.004, 0], [0.11, 0], [0.11, 0.078], [0.097, 0.093],
    [0.036, 0.093], [0.022, 0.081], [-0.022, 0.081], [-0.036, 0.093], [-0.097, 0.093], [-0.11, 0.078]];
  const H = [0.156, 0.13], a = THREE.MathUtils.degToRad(9.5), c45 = Math.SQRT1_2;
  const P = (u, v, w) => {
    const x = 0.046 + u, y = 0.13 + (v + w) * c45, z = -0.092 + (w - v) * c45;
    const dx = x - H[0], dy = y - H[1];
    return [H[0] + dx * Math.cos(a) - dy * Math.sin(a), H[1] + dx * Math.sin(a) + dy * Math.cos(a), z];
  };
  const dir = (u, v, w) => sub(P(u, v, w), P(0, 0, 0));
  const T = (u, v) => [TRAY[0] + (u + 0.11) / 0.22 * TRAY[2], TRAY[1] + (1 - v / 0.094) * TRAY[3]];
  const v2 = out.map((p) => new THREE.Vector2(...p));
  for (const f of THREE.ShapeUtils.triangulateShape(v2, [])) {
    tri(g, "tray", f.map((i) => P(...out[i], 0.0022)), f.map((i) => T(...out[i])), dir(0, 0, 1));
    tri(g, "tray", f.map((i) => P(...out[i], -0.0022)), f.map((i) => [TRAYB[0] + (out[i][0] + 0.11) / 0.22 * TRAYB[2], TRAYB[1] + (1 - out[i][1] / 0.094) * TRAYB[3]]), dir(0, 0, -1));
  }
  let area = 0;
  out.forEach((p, i) => { const q = out[(i + 1) % out.length]; area += p[0] * q[1] - q[0] * p[1]; });
  out.forEach((p, i) => {
    const q = out[(i + 1) % out.length], s = Math.sign(area);
    const n = dir((q[1] - p[1]) * s, -(q[0] - p[0]) * s, 0);
    const broken = i < 4;
    quad(g, broken ? "break" : "tray", [P(...p, 0.0022), P(...q, 0.0022), P(...q, -0.0022), P(...p, -0.0022)],
      broken ? [[874, 940], [990, 940], [990, 966], [874, 966]] : [[874, 970], [990, 970], [990, 996], [874, 996]], n);
  });
}

// ---------- texture ----------
const mix = (c, d, t) => { c[0] += (d[0] - c[0]) * t; c[1] += (d[1] - c[1]) * t; c[2] += (d[2] - c[2]) * t; };

function baseColour(kind, p, n, x, y) {
  const slow = fbm(p, 17, 3.1) - 0.5, slow2 = fbm(p, 9, 11.7) - 0.5;
  const grain = (hash(x >> 1, y >> 1, 5) - 0.5) * 0.065 + (hash(x, y, 9) - 0.5) * 0.04;
  let c;
  if (kind === "dark") {
    c = [63, 65, 67];
    mix(c, [82, 77, 68], step(0.2, 1, n[1]) * (0.25 + slow * 0.9));
  } else if (kind === "cord") {
    c = [58, 59, 60];
  } else if (kind === "copper") {
    c = [150, 108, 72];
  } else if (kind === "paper") {
    c = [177, 176, 168];
    mix(c, [164, 161, 150], Math.max(0, Math.min(1, (slow2 + 0.05) * 2.2)));
  } else if (kind === "break") {
    c = [221, 214, 193];
    mix(c, [150, 134, 104], Math.max(0, slow * 2));
  } else if (kind === "tray") {
    // the same plastic, a little greyer
    c = [164, 161, 149];
    mix(c, [150, 143, 120], Math.max(0, Math.min(1, 0.45 + slow2 * 1.6)));
  } else {
    c = [183, 180, 169];
    // old plastic yellows most where the light fell
    const lit = Math.max(0, n[1]) * 0.95 + Math.max(0, n[2]) * 0.22 + Math.max(0, -n[0]) * 0.12;
    const amt = Math.min(1, Math.max(0, lit * (0.92 + slow2 * 0.9) + slow * 0.35));
    mix(c, [170, 159, 126], amt * 0.95);
    mix(c, [148, 136, 105], step(0.0, 0.3, slow2) * Math.max(0, n[1]) * 0.55);
    if (kind === "cradle") mix(c, [118, 104, 80], 0.14);
  }
  const m = 1 + grain + slow * 0.09;
  return [c[0] * m, c[1] * m, c[2] * m];
}

function wearColour(kind, c, p, n, x, y) {
  const [px, py, pz] = p;
  const grit = hash(x >> 1, y >> 1, 21) - 0.5;
  if (kind === "tray") {
    const foot = step(0.172, 0.13, py + (fbm(p, 55, 15) - 0.5) * 0.035);
    mix(c, [118, 108, 88], foot * (0.5 + fbm(p, 130, 16) * 0.35));
  } else if (kind === "case" || kind === "cradle") {
    // damp tide line up the right side, wandering onto front and back
    const w = step(0.075, 0.178, px);
    if (w > 0) {
      const rise = step(0.11, -0.12, pz);
      const h = (0.038 + 0.05 * rise + (fbm(p, 34, 1.3) - 0.5) * 0.034 + (fbm(p, 120, 4) - 0.5) * 0.004) * Math.pow(w, 0.6);
      const d = h - py;
      if (d > -0.004) {
        const inside = step(-0.0015, 0.001, d);
        mix(c, [128, 102, 72], inside * w * (0.46 + (fbm(p, 55, 8) - 0.5) * 0.6));
        const strength = 0.55 + fbm(p, 60, 2.2) * 0.65;
        const edge = d > 0 ? Math.exp(-d / (0.002 + fbm(p, 45, 6) * 0.01)) : step(-0.0035, 0, d);
        mix(c, [98, 68, 40], Math.min(0.9, edge * strength * w));
        const h2 = h * 0.55 + (fbm(p, 65, 9) - 0.5) * 0.012, d2 = h2 - py;
        if (d2 > 0) mix(c, [112, 82, 50], Math.exp(-d2 / 0.006) * 0.5 * w * fbm(p, 30, 12));
        mix(c, [92, 72, 48], step(0.022, 0.0, py) * w * (0.2 + fbm(p, 90, 3) * 0.4));
      }
    }
    // grime settled low and in the corner of the step
    mix(c, [112, 100, 80], step(0.02, 0.0, py) * 0.35 * fbm(p, 50, 7));
    if (px > XS - 0.012 && px < XS + 0.001 && py > 0.06) mix(c, [108, 92, 66], step(XS - 0.012, XS, px) * 0.4);
  } else if (kind === "paper") {
    const u = (x - PAPER[0]) / PAPER[2], v = (y - PAPER[1]) / PAPER[3];
    const edge = Math.min(Math.min(u, 1 - u) * 0.2, (1 - v) * 0.085) + (fbm(p, 120, 2) - 0.5) * 0.012 + grit * 0.002;
    mix(c, [146, 124, 94], step(0.016, 0.001, edge) * 0.6);
    mix(c, [118, 94, 68], step(0.006, -0.001, edge) * 0.6);
    mix(c, [88, 82, 70], step(0.14, 0.0, v + grit * 0.04) * 0.45); // shade under the slot
  } else if (kind === "dark") {
    mix(c, [128, 118, 98], step(0.5, 0.9, fbm(p, 42, 13)) * step(0.3, 1, n[1]) * 0.45);
    if (grit > 0.3) mix(c, [140, 132, 115], step(0.5, 1, n[1]) * 0.18);
  }
}

// drawing helpers for the wrap: x in metres, s in metres along the profile
const WX = (x) => (x - XL) * K, WY = (s) => s * K;
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
// a raised key or cap; "up" is +1 where the canvas runs upwards on the model
function key(ctx, cx, cy, w, h, fill, label, size, ink = "#ddd7c4") {
  rr(ctx, cx - w / 2 - 2.5, cy - h / 2 - 2.5, w + 5, h + 5, 6); ctx.fillStyle = "rgba(68,54,32,0.6)"; ctx.fill();
  rr(ctx, cx - w / 2, cy - h / 2 - 2, w, h, 4); ctx.fillStyle = "rgba(40,30,18,0.75)"; ctx.fill();
  rr(ctx, cx - w / 2, cy - h / 2 + 2, w, h, 4); ctx.fillStyle = "rgba(240,232,208,0.75)"; ctx.fill();
  rr(ctx, cx - w / 2 + 1, cy - h / 2 + 1, w - 2, h - 2, 4); ctx.fillStyle = fill; ctx.fill();
  if (label) text(ctx, label, cx, cy, size, ink, 1);
}
function text(ctx, str, x, y, size, ink, flip = 1, align = "center") {
  ctx.save(); ctx.translate(x, y); if (flip === 1) ctx.scale(1, -1); if (flip === -1) ctx.scale(-1, 1);
  ctx.fillStyle = ink; ctx.font = `bold ${size}px Helvetica, Arial, sans-serif`; ctx.textAlign = align; ctx.textBaseline = "middle";
  ctx.fillText(str, 0, 0); ctx.restore();
}
function groove(ctx, pts, width = 2.5) {
  const line = (dy, col) => { ctx.beginPath(); pts.forEach((p, i) => ctx[i ? "lineTo" : "moveTo"](p[0], p[1] + dy)); ctx.strokeStyle = col; ctx.lineWidth = width; ctx.stroke(); };
  line(2.2, "rgba(245,236,210,0.55)"); line(0, "rgba(70,54,32,0.72)");
}
function slotDust(ctx, x0, x1, y0, h, seed) {
  const bed = ctx.createLinearGradient(0, y0, 0, y0 + h);
  bed.addColorStop(0, "rgba(140,132,114,0.15)"); bed.addColorStop(1, "rgba(150,142,122,0.62)");
  ctx.fillStyle = bed; ctx.fillRect(x0, y0 + 1, x1 - x0, h - 1);
  for (let i = 0; i < 1400; i++) {
    const a = hash(i, seed, 1), end = Math.pow(Math.abs(a - 0.5) * 2, 3);
    const x = x0 + a * (x1 - x0), y = y0 + h * (0.2 + 0.75 * Math.pow(hash(i, seed, 2), 0.55));
    const r = 1 + hash(i, seed, 3) * (1.6 + 3.5 * end);
    const v = 128 + hash(i, seed, 4) * 40;
    ctx.fillStyle = `rgba(${v + 8 | 0},${v | 0},${v - 20 | 0},${0.08 + 0.18 * hash(i, seed, 5) + 0.2 * end})`;
    ctx.beginPath(); ctx.ellipse(x, y, r * 2, r, 0, 0, 7); ctx.fill();
  }
}

function decals(ctx) {
  const T = (t) => WY(0.065 + t); // up the control panel from its front edge
  // parting line round the case
  groove(ctx, [[0, WY(0.040)], [648, WY(0.040)]]);
  groove(ctx, [[0, WY(0.385)], [WX(XS), WY(0.385)]]);
  groove(ctx, [[WX(XS), WY(0.404)], [648, WY(0.404)]]);

  // front slot the sheet is caught in
  rr(ctx, WX(-0.067), WY(0.0315), 0.229 * K, 0.0105 * K, 8); ctx.fillStyle = "#2b241b"; ctx.fill();
  groove(ctx, [[WX(-0.067), WY(0.0315)], [WX(0.162), WY(0.0315)]], 3);
  ctx.fillStyle = "rgba(246,236,208,0.55)"; ctx.fillRect(WX(-0.064), WY(0.0315) - 4, 0.223 * K, 2.5);
  slotDust(ctx, WX(-0.064), WX(0.158), WY(0.0325), 9, 3);

  // control panel plate
  rr(ctx, WX(-0.072), T(0.008), 0.243 * K, 0.135 * K, 14); ctx.fillStyle = "rgba(100,98,86,0.09)"; ctx.fill();
  groove(ctx, [[WX(-0.072), T(0.008)], [WX(0.171), T(0.008)], [WX(0.171), T(0.143)], [WX(-0.072), T(0.143)], [WX(-0.072), T(0.008)]]);

  // keypad
  const labels = [["1", "2", "3"], ["4", "5", "6"], ["7", "8", "9"], ["*", "0", "#"]];
  labels.forEach((row, r) => row.forEach((l, c) => key(ctx, WX(0.096 + c * 0.027), T(0.078 - r * 0.0185), 37, 24, "#55534e", l, 19)));
  // display in its bezel
  rr(ctx, WX(0.075), T(0.096), 0.091 * K, 0.040 * K, 9); ctx.fillStyle = "#4b4942"; ctx.fill();
  groove(ctx, [[WX(0.075), T(0.096)], [WX(0.166), T(0.096)]]);
  const gx = WX(0.081), gy = T(0.103), gw = 0.079 * K, gh = 0.026 * K;
  ctx.fillStyle = "#35443c"; ctx.fillRect(gx, gy, gw, gh);
  const haze = ctx.createLinearGradient(0, gy, 0, gy + gh);
  haze.addColorStop(0, "rgba(158,150,120,0.72)"); haze.addColorStop(0.45, "rgba(150,146,120,0.18)"); haze.addColorStop(1, "rgba(140,140,120,0.06)");
  ctx.fillStyle = haze; ctx.fillRect(gx, gy, gw, gh);
  ctx.fillStyle = "rgba(20,16,10,0.5)"; ctx.fillRect(gx, gy + gh - 3, gw, 3);

  // start, stop, copy
  key(ctx, WX(0.064), T(0.076), 38, 22, "#6d8264", "", 0);
  key(ctx, WX(0.064), T(0.050), 38, 22, "#96604f", "", 0);
  key(ctx, WX(0.064), T(0.025), 38, 22, "#77736a", "", 0);
  const ink = "rgba(58,46,28,0.92)";
  text(ctx, "START", WX(0.064), T(0.063), 13, ink); text(ctx, "STOP", WX(0.064), T(0.037), 13, ink); text(ctx, "COPY", WX(0.064), T(0.0135), 13, ink);

  // one-touch keys and their directory card
  for (let r = 0; r < 2; r++) for (let c = 0; c < 5; c++) key(ctx, WX(-0.052 + c * 0.020), T(0.050 - r * 0.022), 27, 20, "#8d877a", "", 0);
  const cx = WX(-0.064), cy = T(0.064), cw = 0.104 * K, ch = 0.024 * K;
  ctx.fillStyle = "#aea996"; ctx.fillRect(cx, cy, cw, ch);
  ctx.strokeStyle = "rgba(80,62,36,0.7)"; ctx.lineWidth = 1.5; ctx.strokeRect(cx, cy, cw, ch);
  ctx.beginPath(); ctx.moveTo(cx, cy + ch / 2); ctx.lineTo(cx + cw, cy + ch / 2);
  for (let c = 1; c < 5; c++) { ctx.moveTo(cx + c * cw / 5, cy); ctx.lineTo(cx + c * cw / 5, cy + ch); }
  ctx.stroke();
  for (let c = 0; c < 5; c++) text(ctx, "0" + (c + 1), cx + (c + 0.22) * cw / 5, cy + ch * 0.76, 10, ink);
  [[0, "DEPOT"], [1, "OFFICE"], [3, "MUM"]].forEach(([c, s]) => text(ctx, s, cx + (c + 0.5) * cw / 5, cy + ch * 0.27, 9, "rgba(44,52,92,0.8)"));
  text(ctx, "ONE TOUCH", WX(-0.012), T(0.013), 13, ink);
  text(ctx, "VERRAN", WX(-0.036), T(0.124), 30, ink);
  text(ctx, "FX-230", WX(0.022), T(0.123), 17, ink);

  // feed slot across the back, choked with dust
  rr(ctx, WX(-0.070), WY(0.262), 0.234 * K, 0.017 * K, 10); ctx.fillStyle = "#48433a"; ctx.fill();
  groove(ctx, [[WX(-0.07), WY(0.262)], [WX(0.164), WY(0.262)]], 3);
  slotDust(ctx, WX(-0.067), WX(0.161), WY(0.262), 29, 11);
  for (const x of [-0.052, 0.144]) { // paper guides
    ctx.fillStyle = "#938c78"; ctx.fillRect(WX(x) - 5, WY(0.248), 10, 27);
    ctx.fillStyle = "rgba(245,235,205,0.6)"; ctx.fillRect(WX(x) - 5, WY(0.248), 3, 27);
  }
  text(ctx, "DOCUMENT  \u25B2", WX(0.047), WY(0.253), 14, ink);
  // lid seam and thumb notch on the roll cover
  groove(ctx, [[WX(-0.074), WY(0.232)], [WX(0.168), WY(0.232)]]);
  // back: sockets and rating plate, read from behind
  for (const [x, s] of [[0.11, "LINE"], [0.075, "EXT"]]) {
    ctx.fillStyle = "#302a20"; ctx.fillRect(WX(x) - 13, WY(0.402) - 12, 26, 22);
    text(ctx, s, WX(x), WY(0.374), 13, ink, -1);
  }
  ctx.fillStyle = "#b5ad97"; ctx.fillRect(WX(-0.05), WY(0.366), 120, 52);
  text(ctx, "VERRAN FX-230", WX(-0.05) + 60, WY(0.366) + 14, 12, "#3b3222", -1);
  text(ctx, "230V  50Hz  0.4A", WX(-0.05) + 60, WY(0.366) + 34, 10, "#3b3222", -1);

  // side vents, right end (front is to the left here)
  const vent = (x, y, w, h) => {
    rr(ctx, x, y + 2, w, h, w / 2); ctx.fillStyle = "rgba(244,234,208,0.6)"; ctx.fill();
    rr(ctx, x, y, w, h, w / 2); ctx.fillStyle = "rgba(52,40,24,0.85)"; ctx.fill();
  };
  const ER = (z) => ENDR[0] + (ZR[1] - z) / (ZR[1] - ZR[0]) * ENDR[2], EY = (r, y, top) => r[1] + (1 - y / top) * r[3];
  for (let i = 0; i < 7; i++) vent(ER(-0.052 - i * 0.0095), EY(ENDR, 0.096, 0.135), 6, 40);
  groove(ctx, [[ENDR[0], EY(ENDR, 0.040, 0.135)], [ENDR[0] + 360, EY(ENDR, 0.040, 0.135)]]);
  const EL = (z) => ENDL[0] + (z - ZR[0]) / (ZR[1] - ZR[0]) * ENDL[2];
  groove(ctx, [[ENDL[0], EY(ENDL, 0.040, 0.1)], [ENDL[0] + 360, EY(ENDL, 0.040, 0.1)]]);
  for (let i = 0; i < 6; i++) vent(EL(-0.03 + i * 0.010), EY(ENDL, 0.072, 0.1), 6, 30);
  ctx.fillStyle = "#2e271c"; ctx.fillRect(EL(0.07), EY(ENDL, 0.031, 0.1), 20, 15);

  // tray: two raised guides and a printed hint
  const tx = (u) => TRAY[0] + (u + 0.11) / 0.22 * TRAY[2], ty = (v) => TRAY[1] + (1 - v / 0.094) * TRAY[3];
  for (const u of [-0.088, 0.088]) {
    ctx.fillStyle = "rgba(246,236,208,0.55)"; ctx.fillRect(tx(u) - 5, ty(0.07), 4, ty(0.008) - ty(0.07));
    ctx.fillStyle = "rgba(76,60,34,0.6)"; ctx.fillRect(tx(u) - 1, ty(0.07), 4, ty(0.008) - ty(0.07));
  }
  groove(ctx, [[tx(-0.06), ty(0.068)], [tx(0.06), ty(0.068)]]);
  const torn = [[-0.11, 0.052], [-0.082, 0.036], [-0.058, 0.044], [-0.02, 0.014], [-0.004, 0]].map(([u, v]) => [tx(u), ty(v)]);
  for (const [dy, width, col] of [[-3, 11, "rgba(224,219,202,0.95)"], [-10, 4, "rgba(70,62,46,0.55)"]]) {
    ctx.beginPath(); torn.forEach((q, i) => ctx[i ? "lineTo" : "moveTo"](q[0], q[1] + dy));
    ctx.lineWidth = width; ctx.strokeStyle = col; ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(tx(-0.058), ty(0.046)); ctx.lineTo(tx(-0.052), ty(0.058)); ctx.lineTo(tx(-0.054), ty(0.067));
  ctx.lineWidth = 1.8; ctx.strokeStyle = "rgba(60,50,36,0.75)"; ctx.stroke();
  text(ctx, "FACE DOWN  \u25BC", tx(0.028), ty(0.028), 17, ink, 0);

  // handset: seam along each side, maker's name on the grip
  for (const j of [1.5, 5.5]) {
    const x = 662 + j / 8 * 196;
    ctx.fillStyle = "rgba(14,12,10,0.6)"; ctx.fillRect(x - 1.5, 576, 2.5, 438);
    ctx.fillStyle = "rgba(170,166,154,0.3)"; ctx.fillRect(x + 1, 576, 2, 438);
  }
  ctx.save(); ctx.translate(662 + 3.5 / 8 * 196, 795); ctx.rotate(Math.PI / 2);
  text(ctx, "VERRAN", 0, 0, 17, "rgba(170,166,152,0.75)", 0); ctx.restore();

  // coils on the cord stub
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = "rgba(12,10,8,0.65)"; ctx.fillRect(872, 803 + i * 4, 148, 1.6);
    ctx.fillStyle = "rgba(150,146,132,0.35)"; ctx.fillRect(872, 804.6 + i * 4, 148, 1.2);
  }

  // the received sheet: faded thermal print
  const P = (u, v) => [PAPER[0] + u * PAPER[2], PAPER[1] + v * PAPER[3]];
  const faded = "rgba(62,48,36,0.72)";
  const say = (s, u, v, size, align = "left") => text(ctx, s, ...P(u, v), size, faded, 0, align);
  say("24.11  09:14   VERRAN FX", 0.06, 0.17, 12); say("P. 01", 0.82, 0.17, 12);
  say("URGENT", 0.06, 0.29, 24);
  ctx.fillStyle = faded; ctx.fillRect(...P(0.06, 0.36), 0.86 * PAPER[2], 1.5);
  say("TO: DEPOT 4", 0.06, 0.43, 13); say("PAGES: 2", 0.62, 0.43, 13);
  for (let r = 0; r < 6; r++) {
    let u = 0.06; const end = r === 2 ? 0.55 : 0.9;
    for (let i = 0; u < end; i++) {
      const w = 0.018 + hash(r, i, 33) * 0.055;
      ctx.fillStyle = `rgba(62,48,36,${(0.52 - r * 0.06) * (0.7 + hash(r, i, 34) * 0.5)})`;
      ctx.fillRect(...P(u, 0.52 + r * 0.068), Math.min(w, end - u) * PAPER[2], 4);
      u += w + 0.014;
    }
  }
}

function paint(parts) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = SIZE;
  const ctx = cv.getContext("2d", { willReadFrequently: true });
  const kinds = ["case", "dark", "paper", "break", "cradle", "cord", "copper", "tray"];
  const who = new Uint8Array(SIZE * SIZE), P = new Float32Array(SIZE * SIZE * 3), N = new Float32Array(SIZE * SIZE * 3);
  for (const g of parts) for (const { kind, p, t } of g.tris) {
    const n = cross(sub(p[1], p[0]), sub(p[2], p[0])), l = Math.hypot(...n) || 1;
    const [a, b, c] = t, den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(den) < 1e-6) continue;
    const pad = 1.2;
    for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]) - 1)); y <= Math.min(SIZE - 1, Math.max(a[1], b[1], c[1]) + 1); y++) {
      for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]) - 1)); x <= Math.min(SIZE - 1, Math.max(a[0], b[0], c[0]) + 1); x++) {
        const qx = x + 0.5, qy = y + 0.5;
        const w0 = ((b[1] - c[1]) * (qx - c[0]) + (c[0] - b[0]) * (qy - c[1])) / den;
        const w1 = ((c[1] - a[1]) * (qx - c[0]) + (a[0] - c[0]) * (qy - c[1])) / den;
        const w2 = 1 - w0 - w1;
        const tol = -pad / Math.sqrt(Math.abs(den));
        const inside = w0 >= -1e-4 && w1 >= -1e-4 && w2 >= -1e-4;
        const i = y * SIZE + x;
        if (!inside && (who[i] || w0 < tol || w1 < tol || w2 < tol)) continue;
        who[i] = kinds.indexOf(kind) + 1;
        for (let k = 0; k < 3; k++) { P[i * 3 + k] = p[0][k] * w0 + p[1][k] * w1 + p[2][k] * w2; N[i * 3 + k] = n[k] / l; }
      }
    }
  }
  const at = (A, i) => [A[i * 3], A[i * 3 + 1], A[i * 3 + 2]];
  ctx.fillStyle = "#b4b0a0"; ctx.fillRect(0, 0, SIZE, SIZE);
  let img = ctx.getImageData(0, 0, SIZE, SIZE);
  for (let i = 0; i < who.length; i++) {
    if (!who[i]) continue;
    const c = baseColour(kinds[who[i] - 1], at(P, i), at(N, i), i % SIZE, (i / SIZE) | 0);
    img.data[i * 4] = c[0]; img.data[i * 4 + 1] = c[1]; img.data[i * 4 + 2] = c[2];
  }
  ctx.putImageData(img, 0, 0);
  decals(ctx);
  img = ctx.getImageData(0, 0, SIZE, SIZE);
  const d = img.data;
  for (let i = 0; i < who.length; i++) {
    if (!who[i]) continue;
    const c = [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]];
    wearColour(kinds[who[i] - 1], c, at(P, i), at(N, i), i % SIZE, (i / SIZE) | 0);
    d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2];
  }
  // bleed past the edges so seams don't show at a distance
  let edge = who;
  for (let pass = 0; pass < 4; pass++) {
    const next = edge.slice();
    for (let y = 1; y < SIZE - 1; y++) for (let x = 1; x < SIZE - 1; x++) {
      const i = y * SIZE + x;
      if (edge[i]) continue;
      for (const j of [i - 1, i + 1, i - SIZE, i + SIZE]) if (edge[j]) {
        d[i * 4] = d[j * 4]; d[i * 4 + 1] = d[j * 4 + 1]; d[i * 4 + 2] = d[j * 4 + 2]; next[i] = 1; break;
      }
    }
    edge = next;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  const body = part("body"), handset = part("handset"), cord = part("cord"), paper = part("sheet"), tray = part("tray");
  buildBody(body);
  const plug = buildHandset(handset);
  buildCord(cord, plug);
  buildPaper(paper);
  buildTray(tray);
  const map = paint([body, handset, cord, paper, tray]);
  const hard = new THREE.MeshStandardMaterial({ map, roughness: 0.6, metalness: 0 });
  const soft = new THREE.MeshStandardMaterial({ map, roughness: 0.92, metalness: 0, side: THREE.DoubleSide });
  const group = new THREE.Group();
  group.name = "fax machine";
  const mesh = (g, angle, mat = hard) => {
    let geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(g.pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(g.uv, 2));
    geo = toCreasedNormals(geo, THREE.MathUtils.degToRad(angle));
    const m = new THREE.Mesh(geo, mat);
    m.name = g.name;
    m.castShadow = m.receiveShadow = true;
    group.add(m);
  };
  mesh(body, 38);
  mesh(handset, 62);
  mesh(cord, 80);
  mesh(paper, 70, soft);
  mesh(tray, 30);
  return group;
}
