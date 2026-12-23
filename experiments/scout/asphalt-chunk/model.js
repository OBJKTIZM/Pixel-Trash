import * as THREE from "three";

// A broken slab of road: two courses (fine wearing course over a coarse base),
// a lane line across the top, a wedge gone from the front right corner.
// Everything below is in millimetres; the group is scaled to metres at the end.

const H = 90, S = 512;

// top outline, clockwise seen from above: x, z, joint height, offset at joint, ledge, offset at foot
const RING = [
  [-200, -136, 46,   3,  1,   4],   // back left
  [ -78, -147, 52, -10, 13,   5],
  [  52, -132, 43,   8,  1,  14],
  [ 199, -145, 48,   0,  9,   0],   // back right
  [ 212,  -92, 39,  -6, 12,   8],
  [ 207,  -36, 46,   2,  1,   6],   // wedge starts
  [  98,   34, 52,  -3, 15,  18],   // bend of the break
  [  54,  144, 41,   0,  5,   4],   // wedge ends
  [ -44,  149, 49,   7,  1,  -3],
  [-128,  132, 39,  -9, 12,   8],
  [-204,  128, 47,   1,  3,   2],   // front left
  [-193,   12, 50,  -4,  2,   8],
];
// chips out of the top edge: segment, from, to, depth into the top, depth down the side
const CHIPS = { 1: [0.26, 0.70, 14, 17], 3: [0.30, 0.82, 11, 14], 8: [0.18, 0.56, 11, 14] };
const NOTCH = 6;

// ---------- noise ----------
const hash = (x, y, s) => {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const smooth = t => t * t * (3 - 2 * t);
const vnoise = (x, y, s) => {
  const xi = Math.floor(x), yi = Math.floor(y), u = smooth(x - xi), v = smooth(y - yi);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const fbm = (x, y, s) => vnoise(x, y, s) * 0.57 + vnoise(x * 2.1, y * 2.1, s + 1) * 0.29 + vnoise(x * 4.3, y * 4.3, s + 2) * 0.14;
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const ramp = (a, b, v) => smooth(clamp((v - a) / (b - a)));
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];

// stones bedded in binder: returns coverage 0..1 and a random number for that stone
function stones(x, y, cell, fill, seed) {
  const wx = x + (vnoise(x / (cell * 0.45), y / (cell * 0.45), seed + 7) - 0.5) * cell * 0.45;
  const wy = y + (vnoise(x / (cell * 0.45), y / (cell * 0.45), seed + 8) - 0.5) * cell * 0.45;
  const cx = Math.floor(wx / cell), cy = Math.floor(wy / cell);
  let best = 0, id = 0, lean = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const gx = cx + i, gy = cy + j;
    if (hash(gx, gy, seed) > fill) continue;
    const px = (gx + 0.15 + 0.7 * hash(gx, gy, seed + 1)) * cell;
    const py = (gy + 0.15 + 0.7 * hash(gx, gy, seed + 2)) * cell;
    const r = cell * (0.27 + 0.33 * hash(gx, gy, seed + 3));
    const k = clamp((r - Math.hypot(wx - px, wy - py)) / 1.6 + 0.5);
    if (k > best) { best = k; id = hash(gx, gy, seed + 4); lean = (wy - py) / r; }
  }
  return { k: best, id, lean };
}

const TOP = [85, 83, 79], SIDE = [53, 50, 47], BASE = [66, 60, 52];
const YELLOW = [159, 135, 74], DUST = [142, 127, 103];

// distance from p to a polyline, with the position 0..1 along it
function along(x, y, line) {
  let total = 0;
  const lens = line.slice(1).map((p, i) => { const l = Math.hypot(p[0] - line[i][0], p[1] - line[i][1]); total += l; return l; });
  let run = 0, d = 1e9, t = 0;
  lens.forEach((l, i) => {
    const [ax, ay] = line[i], [bx, by] = line[i + 1];
    const k = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / (l * l));
    const q = Math.hypot(x - ax - (bx - ax) * k, y - ay - (by - ay) * k);
    if (q < d) { d = q; t = (run + k * l) / total; }
    run += l;
  });
  return { d, t };
}

const CRACK = [[99, 35], [78, 19], [60, 12], [45, -9], [36, -30], [20, -45]];

// ---------- surface painters: colour and height (mm) at a point ----------
function paintTop(x, z) {
  const slow = fbm(x / 75, z / 75, 11) - 0.5, grain = vnoise(x / 2.1, z / 2.1, 12) - 0.5;
  let c = TOP.map(v => v * (1 + slow * 0.17 + grain * 0.13));
  let h = grain * 0.35;
  const s = stones(x, z, 9, 0.75, 20);
  const bare = ramp(0.48, 0.7, fbm(x / 60, z / 60, 13)); // where the binder has worn off the stones
  c = mix(c, mix([106, 102, 94], [130, 122, 108], s.id), s.k * (0.1 + 0.3 * bare));
  h += s.k * 0.45;

  // lane line, 105 wide, running front to back
  const off = x - (-66 + z * 0.17);
  const edge = 52 - Math.abs(off) + (fbm(z / 17, off > 0 ? 3 : 9, 30) - 0.5) * 9 + (vnoise(x / 3, z / 3, 31) - 0.5) * 4;
  if (edge > -3) {
    const wheel = ramp(-20, 95, z + (fbm(x / 40, z / 40, 32) - 0.5) * 120); // worn through towards the front
    const flake = fbm(x / 13, z / 13, 33) * 0.7 + vnoise(x / 3.5, z / 3.5, 34) * 0.3;
    const gone = ramp(0.66 - wheel * 0.3, 0.76 - wheel * 0.3, flake + s.k * 0.1 * wheel);
    const a = ramp(-3, 3, edge) * (1 - gone * 0.94) * (0.88 - wheel * 0.14);
    const tone = 1 + slow * 0.2 + grain * 0.13 - s.k * 0.05;
    let y = mix(YELLOW, [146, 133, 94], ramp(0.35, 0.75, fbm(x / 30, z / 30, 35)));
    c = mix(c, y.map(v => v * tone), a);
    h += a * 0.55;
  }

  // the crack from the notch
  const q = along(x + (vnoise(x / 7, z / 7, 40) - 0.5) * 3.5, z + (vnoise(x / 7, z / 7, 41) - 0.5) * 3.5, CRACK);
  const w = 2.3 * Math.pow(1 - q.t, 0.8);
  if (q.t < 0.995) {
    const k = clamp((w - q.d) / 1.1 + 0.5) * ramp(1, 0.75, q.t);
    const lip = clamp(1 - Math.abs(q.d - w - 1.6) / 1.8) * (1 - q.t);
    c = mix(c, [128, 120, 106], lip * 0.28);
    c = mix(c, [25, 23, 21], k * 0.92);
    h -= k * 2.2;
  }

  // worn arris along the broken rim
  let rim = 1e9;
  for (let i = 0; i < RING.length; i++) rim = Math.min(rim, along(x, z, [RING[i], RING[(i + 1) % RING.length]]).d);
  c = mix(c, [116, 109, 98], ramp(11, 1, rim + (fbm(x / 11, z / 11, 42) - 0.5) * 15) * 0.55);

  // dust packed along the left side, deepest at the back
  const reach = 62 + 55 * ramp(70, -130, z);
  const dd = (x + 205) / reach + (fbm(x / 34, z / 34, 50) - 0.5) * 1.25 + (vnoise(x / 6, z / 6, 51) - 0.5) * 0.3;
  const dust = ramp(1.05, 0.15, dd);
  if (dust > 0) {
    const t = 1 + (vnoise(x / 2.4, z / 2.4, 52) - 0.5) * 0.17 + (fbm(x / 26, z / 26, 53) - 0.5) * 0.2;
    c = mix(c, DUST.map(v => v * t), dust * 0.93);
    h = h * (1 - dust * 0.8) + dust * 0.9;
  }

  return [c, h];
}

// u: mm round the rim, y: mm above ground
function paintSide(u, y, info) {
  const joint = info.joint(u) + (vnoise(u / 14, 1, 70) - 0.5) * 6;
  const low = ramp(joint + 2, joint - 2, y);
  const slow = fbm(u / 55, y / 40, 71) - 0.5, grain = vnoise(u / 2.3, y / 2.3, 72) - 0.5;
  let c = mix(SIDE, BASE, low).map(v => v * (1 + slow * 0.26 + grain * 0.17));
  let h = grain * 0.5;
  const s = low > 0.5 ? stones(u, y, 17, 0.84, 80) : stones(u, y, 8, 0.78, 90);
  const pale = low > 0.5
    ? mix([83, 75, 63], [118, 109, 93], s.id)
    : mix([72, 69, 63], [101, 95, 85], s.id);
  const shown = 0.3 + 0.7 * ramp(0.38, 0.58, fbm(u / 48, y / 30, 81)); // sheared smooth in places
  const lit = 1 - clamp(s.lean, -1, 1) * -0.13 + grain * 0.14; // light from above on each stone
  const under = low > 0.5 ? stones(u, y - 2, 17, 0.84, 80).k : stones(u, y - 1.4, 8, 0.78, 90).k;
  c = mix(c, [30, 28, 25], clamp(under - s.k) * 0.5 * shown);
  c = mix(c, pale.map(v => v * lit), s.k * (s.id > 0.25 ? 0.85 : 0.4) * shown);
  h += s.k * (low > 0.5 ? 1.9 : 0.9) * shown;

  // the parting between the two courses
  const part = clamp(1 - Math.abs(y - joint) / 3.2) * (0.55 + 0.45 * vnoise(u / 21, 2, 73));
  c = mix(c, [30, 28, 25], part * 0.8);
  h -= part * 1.4;
  // rubbed top edge and foot
  c = mix(c, [118, 111, 99], ramp(H - 9, H - 1, y + (fbm(u / 9, y / 9, 74) - 0.5) * 10) * 0.55);

  // crack carrying on down the notch
  const cu = info.notch + (vnoise(y / 8, 3, 75) - 0.5) * 7 + (H - y) * 0.16;
  const ct = clamp((H - y) / 56), cw = 2.6 * (1 - ct);
  if (ct < 1) {
    const k = clamp((cw - Math.abs(u - cu)) / 1.2 + 0.5) * ramp(1, 0.6, ct);
    c = mix(c, [24, 22, 20], k * 0.9);
    h -= k * 2;
  }

  // dust: banked at the foot and lying on the ledge, on the left side
  const amt = info.dust(u);
  if (amt > 0) {
    const n = (fbm(u / 30, y / 18, 76) - 0.5) * 38 + (vnoise(u / 6, y / 6, 77) - 0.5) * 9;
    const bank = ramp(12, -10, y - amt * 40 + n);
    const ledge = clamp(1 - Math.abs(y - joint + 1) / 11 + n / 45) * amt;
    const lip = ramp(H - 22, H, y + n * 0.5) * amt;
    const d = clamp(Math.max(bank * ramp(0, 0.35, amt), ledge * 0.85, lip * 0.8));
    const t = 1 + (vnoise(u / 2.4, y / 2.4, 78) - 0.5) * 0.17 + (fbm(u / 26, y / 26, 79) - 0.5) * 0.18;
    c = mix(c, DUST.map(v => v * t * (0.82 + 0.14 * ramp(0, H, y))), d * (0.88 - s.k * 0.3 * shown));
    h = h * (1 - d * 0.55);
  }
  return [c, h];
}

// ---------- shape ----------
function shape() {
  const n = RING.length;
  const top = RING.map(r => [r[0], H, r[1]]);
  const out = RING.map((r, i) => { // outward direction at each corner
    const p = RING[(i + n - 1) % n], q = RING[(i + 1) % n];
    const nrm = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); return [dz / l, -dx / l]; };
    const a = nrm(p, r), b = nrm(r, q), x = a[0] + b[0], z = a[1] + b[1], l = Math.hypot(x, z);
    return [x / l, z / l];
  });
  const at = (i, y, o) => [RING[i][0] + out[i][0] * o, y, RING[i][1] + out[i][1] * o];
  const m1 = RING.map((r, i) => at(i, r[2], r[3]));
  const m2 = RING.map((r, i) => at(i, r[2] - 4, r[3] + r[4]));
  const bot = RING.map((r, i) => at(i, 0, r[5]));
  return { n, top, out, m1, m2, bot };
}

export default function make() {
  const { n, top, out, m1, m2, bot } = shape();
  const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

  // lay the rim out in two rows of the texture
  const len = top.map((p, i) => Math.hypot(top[(i + 1) % n][0] - p[0], top[(i + 1) % n][2] - p[2]));
  const perim = len.reduce((a, b) => a + b, 0);
  const rows = [[], []];
  let run = 0;
  const start = len.map((l, i) => { const s = run; rows[s + l / 2 < perim / 2 ? 0 : 1].push(i); run += l; return s; });

  const TS = 1.02, TW = 442, TH = 318;            // top: px per mm, size of its patch
  const topUV = p => [((p[0] + 216) * TS) / S, 1 - ((p[2] + 156) * TS) / S];
  const ROW = 93, ROWY = [322, 418], PAD = 4;
  const rowStart = rows.map(r => start[r[0]]);
  const rowSX = rows.map(r => (S - 2 * PAD) / r.reduce((a, i) => a + len[i], 0));
  const rowOf = i => rows[0].includes(i) ? 0 : 1;
  const sideUV = (i, t, y) => {
    const r = rowOf(i), u = start[i] + len[i] * t - rowStart[r];
    return [(PAD + u * rowSX[r]) / S, 1 - (ROWY[r] + (1 - y / H) * ROW) / S];
  };
  const BS = 0.15;                                 // underside: small patch beside the top
  const botUV = p => [(TW + 11 + (p[2] + 165) * BS) / S, 1 - (8 + (p[0] + 230) * BS) / S];

  const pos = [], uv = [];
  const tri = (a, b, c, ta, tb, tc) => { pos.push(...a, ...b, ...c); uv.push(...ta, ...tb, ...tc); };

  const rim = [];
  let facet = 0;                                 // each chip face gets its own cell, unstretched
  const flat = (a, b, c) => {
    const sub = (p, q) => p.map((v, i) => v - q[i]), dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
    const u = sub(b, a), l = Math.hypot(...u), w = sub(c, a), x = dot(w, u) / l;
    const pts = [[0, 0], [l, 0], [x, Math.sqrt(Math.max(0, dot(w, w) - x * x))]];
    const mx = (l + x) / 3, my = pts[2][1] / 3, cy = 104 + 38 * facet++;
    return pts.map(p => [(TW + 38 + (p[0] - mx)) / S, 1 - (cy + (p[1] - my)) / S]);
  };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    rim.push(top[i]);
    const T0 = sideUV(i, 0, H), T1 = sideUV(i, 1, H);
    const A0 = sideUV(i, 0, m1[i][1]), A1 = sideUV(i, 1, m1[j][1]);
    const chip = CHIPS[i];
    if (chip) {
      const [t0, t1, inw, down] = chip;
      const a = lerp(top[i], top[j], t0), b = lerp(top[i], top[j], t1), mid = lerp(a, b, 0.46);
      const dx = (top[j][0] - top[i][0]) / len[i], dz = (top[j][2] - top[i][2]) / len[i];
      const d = [mid[0] - dz * inw, H, mid[2] + dx * inw];
      const tm = t0 + (t1 - t0) * 0.55;
      const c = lerp(lerp(top[i], top[j], tm), lerp(m1[i], m1[j], tm), down / (H - (m1[i][1] + m1[j][1]) / 2));
      c[0] -= dz * 5; c[2] += dx * 5;
      rim.push(a, d, b);
      const ua = sideUV(i, t0, H), ub = sideUV(i, t1, H), uc = sideUV(i, tm, c[1]);
      tri(top[i], a, m1[i], T0, ua, A0);
      tri(a, c, m1[i], ua, uc, A0);
      tri(c, m1[j], m1[i], uc, A1, A0);
      tri(c, b, m1[j], uc, ub, A1);
      tri(b, top[j], m1[j], ub, T1, A1);
      tri(a, d, c, ...flat(a, d, c));
      tri(d, b, c, ...flat(d, b, c));
    } else if (i % 2) {
      tri(top[i], top[j], m1[i], T0, T1, A0);
      tri(top[j], m1[j], m1[i], T1, A1, A0);
    } else {
      tri(top[i], top[j], m1[j], T0, T1, A1);
      tri(top[i], m1[j], m1[i], T0, A1, A0);
    }
    const quad = (p, q, r, s, ry = r[1], sy = s[1]) => { // p q upper, r s lower
      const P = sideUV(i, 0, p[1]), Q = sideUV(i, 1, q[1]), R = sideUV(i, 0, ry), Sv = sideUV(i, 1, sy);
      if (i % 3) { tri(p, q, r, P, Q, R); tri(q, s, r, Q, Sv, R); }
      else { tri(p, q, s, P, Q, Sv); tri(p, s, r, P, Sv, R); }
    };
    const wide = (p, q) => p[1] - Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    quad(m1[i], m1[j], m2[i], m2[j], wide(m1[i], m2[i]), wide(m1[j], m2[j])); // the ledge
    quad(m2[i], m2[j], bot[i], bot[j]);            // base course
  }

  // flat top and underside
  const cap = (ring, toUV, up) => {
    const faces = THREE.ShapeUtils.triangulateShape(ring.map(p => new THREE.Vector2(p[0], p[2])), []);
    for (let [i, j, k] of faces) {
      const a = ring[i], b = ring[j], c = ring[k];
      const ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
      if ((ny > 0) !== up) [j, k] = [k, j];
      tri(ring[i], ring[j], ring[k], toUV(ring[i]), toUV(ring[j]), toUV(ring[k]));
    }
  };
  cap(rim, topUV, true);
  cap(bot, botUV, false);

  // ---------- texture ----------
  const colour = document.createElement("canvas"), normal = document.createElement("canvas");
  colour.width = colour.height = normal.width = normal.height = S;
  const cg = colour.getContext("2d"), ng = normal.getContext("2d");
  cg.fillStyle = "rgb(62,59,54)"; cg.fillRect(0, 0, S, S);
  ng.fillStyle = "rgb(128,128,255)"; ng.fillRect(0, 0, S, S);

  const patch = (x0, y0, w, h, sx, sy, fn) => {    // fn(px, py) in patch pixels
    const ci = cg.createImageData(w, h), ni = ng.createImageData(w, h), hs = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const [c, ht] = fn(x + 0.5, y + 0.5), o = (y * w + x) * 4;
      ci.data[o] = c[0]; ci.data[o + 1] = c[1]; ci.data[o + 2] = c[2]; ci.data[o + 3] = 255;
      hs[y * w + x] = ht;
    }
    const get = (x, y) => hs[clamp(y, 0, h - 1) * w + clamp(x, 0, w - 1)];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const nx = -(get(x + 1, y) - get(x - 1, y)) * sx * 0.4, ny = (get(x, y + 1) - get(x, y - 1)) * sy * 0.4;
      const l = Math.hypot(nx, ny, 1), o = (y * w + x) * 4;
      ni.data[o] = 128 + 127 * nx / l; ni.data[o + 1] = 128 + 127 * ny / l; ni.data[o + 2] = 128 + 127 / l; ni.data[o + 3] = 255;
    }
    cg.putImageData(ci, x0, y0); ng.putImageData(ni, x0, y0);
  };

  patch(0, 0, TW, TH, TS, TS, (px, py) => paintTop(px / TS - 216, py / TS - 156));

  // where dust lies and where the joint runs, round the rim
  const seg = u => { u = ((u % perim) + perim) % perim; let i = 0; while (i < n - 1 && start[i + 1] <= u) i++; return [i, (u - start[i]) / len[i]]; };
  const leftness = i => clamp((-out[i][0] - 0.25) / 0.6) * (RING[i][1] < 0 ? 1 : 0.8);
  const info = {
    joint: u => { const [i, t] = seg(u); return m1[i][1] + (m1[(i + 1) % n][1] - m1[i][1]) * t; },
    dust: u => { const [i, t] = seg(u); return leftness(i) + (leftness((i + 1) % n) - leftness(i)) * t; },
    notch: start[NOTCH],
  };
  rows.forEach((r, k) => {
    const sy = ROW / H;
    patch(0, ROWY[k] - 3, S, ROW + 6, rowSX[k], sy, (px, py) =>
      paintSide(rowStart[k] + (px - PAD) / rowSX[k], H - (py - 3) / sy, info));
  });

  patch(TW + 6, 2, S - TW - 6, 80, BS, BS, (px, py) => {
    const x = py / BS - 260, z = px / BS - 200;
    const s = stones(x, z, 34, 0.8, 95);
    const t = 1 + (fbm(x / 80, z / 80, 96) - 0.5) * 0.25 + (vnoise(px, py, 97) - 0.5) * 0.1;
    return [mix(BASE, [112, 102, 86], s.k * 0.75).map(v => v * t), s.k * 2];
  });

  patch(TW + 6, 84, S - TW - 6, 232, 1, 1, (px, py) => { // fresh break, for the chips
    const s = stones(px, py, 8, 0.78, 60), t = 1 + (vnoise(px / 2.3, py / 2.3, 61) - 0.5) * 0.17;
    return [mix(SIDE, mix([78, 74, 66], [103, 96, 84], s.id), s.k * 0.8).map(v => v * t), s.k * 0.8];
  });

  const map = new THREE.CanvasTexture(colour);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(normal);
  normalMap.anisotropy = 8;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos.map(v => v / 1000), 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.93, metalness: 0 }));
  mesh.name = "slab";
  const group = new THREE.Group();
  group.name = "asphalt chunk";
  group.add(mesh);
  return group;
}
