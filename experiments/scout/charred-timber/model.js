import * as THREE from "three";

// A burnt roof beam: 1350 long, 150 x 120 at the sound end. Length runs along X,
// sound end at -X, burnt tongue at +X. One skin atlas and a matching normal map.

const X0 = -0.675, LEN = 1.35;
const TEX = 1024;
const SKIN_H = 640;                 // atlas rows used by the unwrapped skin
const AROUND = 520;                 // mm round the section
const PXU = (TEX - 8) / (LEN * 1000);
const PXS = SKIN_H / AROUND;
const NOTCH = [-0.515, -0.395];     // the joint cut, along X
const NOTCH_Y = 0.070;
const END = { x: 8, y: 660, w: 345, h: 276 };    // sawn end grain, 150 x 120
const WALL = { x: 370, y: 660, w: 345, h: 120 }; // notch walls
const IRON = { x: 740, y: 660, w: 200, h: 200 }; // the nail

// ---------- noise ----------
const hash = (a, b, c = 0) => {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const ease = (t) => t * t * (3 - 2 * t);
const step = (a, b, x) => ease(Math.min(1, Math.max(0, (x - a) / (b - a))));
const noise = (x, y, seed = 0) => {
  const xi = Math.floor(x), yi = Math.floor(y), u = ease(x - xi), v = ease(y - yi);
  const a = hash(xi, yi, seed), b = hash(xi + 1, yi, seed), c = hash(xi, yi + 1, seed), d = hash(xi + 1, yi + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// small rounded blocks of char: distance to the crack between the two nearest cells
function blocks(mx, ms) {
  const cw = 37, ch = 28;
  const wx = (mx + (noise(mx / 17, ms / 17, 31) - 0.5) * 9) / cw;
  const wy = (ms + (noise(mx / 17, ms / 17, 47) - 0.5) * 9) / ch;
  const xi = Math.floor(wx), yi = Math.floor(wy);
  let f1 = 9, f2 = 9, id = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = xi + i, cy = yi + j;
    const dx = cx + 0.15 + 0.7 * hash(cx, cy, 5) + (cy & 1) * 0.3 - wx;
    const dy = cy + 0.15 + 0.7 * hash(cx, cy, 9) - wy;
    const d = Math.hypot(dx, dy) * 0.45 + Math.max(Math.abs(dx), Math.abs(dy)) * 0.55; // squarish
    if (d < f1) { f2 = f1; f1 = d; id = hash(cx, cy, 13); } else if (d < f2) f2 = d;
  }
  return [f2 - f1, id];
}

const WOOD = [115, 103, 89], CUT = [130, 112, 91], SCORCH = [64, 45, 33], TOAST = [92, 73, 56];
const CHAR = [24, 21, 20], CRACK = [8, 7, 6], ASHEDGE = [98, 94, 89], ASH = [128, 122, 112];

function paint() {
  const col = document.createElement("canvas");
  col.width = col.height = TEX;
  const g = col.getContext("2d");
  const img = g.createImageData(TEX, TEX);
  const H = new Float32Array(TEX * TEX);
  const put = (i, c) => { img.data[i * 4] = c[0]; img.data[i * 4 + 1] = c[1]; img.data[i * 4 + 2] = c[2]; img.data[i * 4 + 3] = 255; };
  const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

  for (let i = 0; i < TEX * TEX; i++) put(i, WOOD);

  // skin: px along the beam, py round the section
  for (let py = 0; py < SKIN_H + 6; py++) for (let px = 0; px < TEX; px++) {
    const i = py * TEX + px;
    const x = X0 + (px - 4) / PXU / 1000, mx = (x - X0) * 1000, s = py / PXS;
    const onTop = s > 132 && s < 258;
    // fine grain along the length, and a slow unevenness
    const grain = (noise(px / 38, py / 2.2, 1) - 0.5) * 0.12 + (noise(px / 9, py / 1.4, 2) - 0.5) * 0.07 + (hash(px, py, 3) - 0.5) * 0.045;
    const slow = (noise(mx / 150, s / 95, 4) - 0.5) * 0.16 + (noise(mx / 55, s / 45, 6) - 0.5) * 0.07;
    let c = shade(WOOD, 1 + grain + slow);
    let h = grain * 0.6;

    // the joint cut: floor a little warmer, soft edges painted in
    const inNotch = x > NOTCH[0] && x < NOTCH[1];
    if (onTop && inNotch) c = shade(CUT, 1 + grain * 1.1 + slow);
    if (onTop) {
      for (const n of NOTCH) {
        const d = (x - n) * 1000 * (n === NOTCH[0] ? 1 : -1); // + is into the cut
        if (d >= 0) c = shade(c, 1 - 0.3 * (1 - step(0, 14, d)));
        else c = shade(c, 1 + 0.16 * (1 - step(0, 7, -d)));
      }
    }

    // how far the fire came: further back along the edges, ragged
    const edge = Math.max(...[8, 128, 262, 382, 528].map((e) => 1 - step(0, 55, Math.abs(s - e))));
    const front = 0.105 - edge * 0.055 + (noise(s / 55, 0.5, 8) - 0.5) * 0.09 + (noise(mx / 22, s / 22, 10) - 0.5) * 0.05;
    const d = x - front; // + is burnt
    const toast = step(-0.17, -0.07, d + (noise(mx / 28, s / 20, 11) - 0.5) * 0.05);
    const scorch = step(-0.1, -0.025, d + (noise(mx / 18, s / 14, 12) - 0.5) * 0.04);
    c = mix(c, shade(TOAST, 1 + grain * 1.3 + slow), toast);
    c = mix(c, shade(SCORCH, 1 + grain * 1.3 + slow), scorch);
    const burnt = step(-0.022, 0.018, d);
    if (d > -0.06) {
      const [e, id] = blocks(mx, s);
      const open = step(-0.055, 0.03, d); // cracks start fine and open up
      const crack = 1 - step(0.02, 0.06 + 0.07 * open, e);
      const rim = (1 - step(0.09, 0.34, e)) * (1 - crack);
      let ch = shade(CHAR, 0.86 + id * 0.3 + (noise(mx / 4, s / 4, 14) - 0.5) * 0.12 + slow);
      const top = onTop ? 1 : (s > 115 && s < 275 ? 0.7 : 0.4);
      ch = mix(ch, ASHEDGE, rim * (0.18 + 0.45 * top) * step(0.25, 0.75, noise(mx / 45, s / 38, 15)));
      // soft drifts of pale ash on the top and toward the tip
      const drift = step(0.42, 0.7, noise(mx / 75, s / 42, 16) * 0.75 + noise(mx / 16, s / 13, 17) * 0.25)
        * step(0.04, 0.2, d) * (onTop ? 1 : 0.35);
      const tip = step(0.57, 0.67, x) * step(0.3, 0.75, noise(mx / 14, s / 14, 18));
      ch = mix(ch, shade(ASH, 0.9 + noise(mx / 3, s / 3, 19) * 0.2), Math.max(drift * 0.72, tip * 0.65) * (0.55 + 0.45 * step(0.05, 0.3, e)) * (0.7 + 0.6 * noise(mx / 9, s / 8, 30)));
      // the burnt-out hollow: dark in the bottom, pale ash along its two rims
      const long = step(0.2, 0.32, x) * (1 - step(0.5, 0.56, x));
      ch = shade(ch, 1 - 0.4 * long * (1 - step(18, 52, Math.abs(s - 195))));
      const lip = (1 - step(4, 20, Math.min(Math.abs(s - 136), Math.abs(s - 254)) + (noise(mx / 13, s / 13, 20) - 0.5) * 16));
      ch = mix(ch, ASH, lip * long * step(0.25, 0.75, noise(mx / 30, s / 30, 29)) * (0.35 + 0.5 * noise(mx / 5, s / 5, 32)));
      ch = mix(ch, CRACK, crack);
      c = mix(c, ch, burnt);
      c = mix(c, CRACK, crack * open * (1 - burnt) * 0.85);
      h = h * (1 - open) + open * (step(0, 0.42, e) * 1.25 + (noise(mx / 4, s / 4, 33) - 0.5) * 0.35 + grain);
    }
    put(i, c);
    H[i] = h;
  }

  // sawn end: growth rings round a heart that sits low and to one side
  for (let py = 0; py < END.h; py++) for (let px = 0; px < END.w; px++) {
    const i = (END.y + py) * TEX + END.x + px;
    const mz = px / END.w * 150 - 92, my = (1 - py / END.h) * 120 - 22;
    const r = Math.hypot(mz, my) + (noise(mz / 30, my / 30, 21) - 0.5) * 9;
    const ring = step(0.55, 0.95, (r / 11) % 1) * (1 - step(0.95, 1, (r / 11) % 1));
    const rim = Math.min(px, py, END.w - px, END.h - py);
    const k = 0.93 - ring * 0.17 + (noise(px / 3, py / 3, 22) - 0.5) * 0.12 + (noise(px / 70, py / 70, 23) - 0.5) * 0.18
      + 0.14 * (1 - step(0, 8, rim));
    put(i, shade([112, 97, 81], k));
    H[i] = -ring * 0.5;
  }
  // notch walls, darker down in the corner
  for (let py = 0; py < WALL.h; py++) for (let px = 0; px < WALL.w; px++) {
    const i = (WALL.y + py) * TEX + WALL.x + px;
    const k = 0.9 + (noise(px / 3, py / 3, 24) - 0.5) * 0.12 + (noise(px / 45, py / 4, 25) - 0.5) * 0.18
      - 0.28 * step(0.55, 1, py / WALL.h) + 0.12 * (1 - step(0, 0.12, py / WALL.h));
    put(i, shade(CUT, k));
  }
  // old iron: dull brown-grey, mottled
  for (let py = 0; py < IRON.h; py++) for (let px = 0; px < IRON.w; px++) {
    const i = (IRON.y + py) * TEX + IRON.x + px;
    const t = step(0.35, 0.7, noise(px / 22, py / 22, 26) * 0.7 + noise(px / 6, py / 6, 27) * 0.3);
    put(i, shade(mix([52, 48, 45], [86, 63, 48], t), 0.92 + noise(px / 3, py / 3, 28) * 0.18));
  }
  g.putImageData(img, 0, 0);

  const nor = document.createElement("canvas");
  nor.width = nor.height = TEX;
  const ng = nor.getContext("2d");
  const ni = ng.createImageData(TEX, TEX);
  const at = (x, y) => H[Math.min(TEX - 1, Math.max(0, y)) * TEX + Math.min(TEX - 1, Math.max(0, x))];
  for (let y = 0; y < TEX; y++) for (let x = 0; x < TEX; x++) {
    const nx = -(at(x + 1, y) - at(x - 1, y)) * 0.4, ny = (at(x, y + 1) - at(x, y - 1)) * 0.55;
    const l = Math.hypot(nx, ny, 1), i = (y * TEX + x) * 4;
    ni.data[i] = (nx / l) * 127.5 + 127.5;
    ni.data[i + 1] = (ny / l) * 127.5 + 127.5;
    ni.data[i + 2] = (1 / l) * 127.5 + 127.5;
    ni.data[i + 3] = 255;
  }
  ng.putImageData(ni, 0, 0);

  const map = new THREE.CanvasTexture(col);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(nor);
  normalMap.anisotropy = 8;
  return { map, normalMap };
}

// ---------- shape ----------
// x, bottom, front-top, back-top, top middle (null = flat), front half-width, back half-width, edge rounding
const S = (x, yb, tf, tb, mid, wf, wb, r) => ({ x, yb, tf, tb, mid, wf, wb, r });
const STATIONS = [
  S(X0, 0, 0.12, 0.12, null, 0.075, 0.075, 0),
  S(NOTCH[0], 0, 0.12, 0.12, null, 0.075, 0.075, 0),
  S(NOTCH[0], 0, NOTCH_Y, NOTCH_Y, null, 0.075, 0.075, 0),
  S(NOTCH[1], 0, NOTCH_Y, NOTCH_Y, null, 0.075, 0.075, 0),
  S(NOTCH[1], 0, 0.12, 0.12, null, 0.075, 0.075, 0),
  S(0.04, 0, 0.12, 0.12, null, 0.075, 0.075, 0),
  S(0.21, 0, 0.114, 0.117, 0.106, 0.069, 0.072, 0.018),
  S(0.37, 0, 0.116, 0.104, 0.056, 0.067, 0.064, 0.022),
  S(0.48, 0, 0.082, 0.100, 0.040, 0.061, 0.054, 0.023),
  S(0.525, 0.004, 0.062, 0.056, 0.040, 0.050, 0.016, 0.015),
  S(0.625, 0.010, 0.056, 0.052, 0.042, 0.046, 0.022, 0.017),
];
// the ragged end: how far each corner of the last ring reaches
const TIP = { x: [0.654, 0.668, 0.675, 0.670, 0.640, 0.668, 0.660, 0.646, 0.648], yb: 0.019, tf: 0.045, tb: 0.043, mid: 0.036, wf: 0.035, wb: 0.010, r: 0.009, z: 0.004 };

function ring(st) {
  const { x, yb, tf, tb, mid, wf, wb, r } = st;
  const z0 = st.z || 0;
  const p = [
    [x, yb, wf - r], [x, yb + r, wf], [x, tf - r, wf], [x, tf, wf - r], null,
    [x, tb, -(wb - r)], [x, tb - r, -wb], [x, yb + r, -wb], [x, yb, -(wb - r)],
  ];
  p[4] = mid === null ? p[3].slice() : [x, mid, 0];
  const s = [0, 16, 120, 136, mid === null ? 136 : 195, 254, 270, 374, 390];
  return p.map((q, i) => ({ p: new THREE.Vector3(q[0], q[1], q[2] + z0), s: s[i] }));
}

const uvPx = (px, py) => [px / TEX, 1 - py / TEX];
const skinUV = (p, s) => uvPx(4 + (p.x - X0) * 1000 * PXU, s * PXS);

function buildTris() {
  const tris = [];
  const push = (a, b, c, ua, ub, uc) => {
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    if (n.length() < 1e-8) return;
    tris.push({ p: [a, b, c], uv: [ua, ub, uc], n: n.normalize() });
  };
  const rings = STATIONS.map(ring);
  const tip = ring({ x: 0, ...TIP });
  tip.forEach((v, i) => { v.p.x = TIP.x[i]; });
  rings.push(tip);

  for (let k = 0; k < rings.length - 1; k++) {
    const A = rings[k], B = rings[k + 1];
    for (let i = 0; i < 9; i++) {
      const j = (i + 1) % 9;
      const sj = i === 8 ? AROUND : null;
      const q = [A[i], B[i], B[j], A[j]];
      const wall = q.every((v) => Math.abs(v.p.x - q[0].p.x) < 1e-6);
      const uv = (v, isJ) => wall
        ? uvPx(WALL.x + (v.p.z + 0.075) / 0.15 * WALL.w, WALL.y + (0.12 - v.p.y) / (0.12 - NOTCH_Y) * WALL.h)
        : skinUV(v.p, isJ && sj ? sj : v.s);
      const u = [uv(q[0], false), uv(q[1], false), uv(q[2], true), uv(q[3], true)];
      // take the shorter diagonal
      if (q[0].p.distanceTo(q[2].p) <= q[1].p.distanceTo(q[3].p) + 1e-6) {
        push(q[0].p, q[1].p, q[2].p, u[0], u[1], u[2]);
        push(q[0].p, q[2].p, q[3].p, u[0], u[2], u[3]);
      } else {
        push(q[0].p, q[1].p, q[3].p, u[0], u[1], u[3]);
        push(q[1].p, q[2].p, q[3].p, u[1], u[2], u[3]);
      }
    }
  }
  // the notch corners land part way up the side faces: split there so no crack shows
  for (const x of NOTCH) for (const z of [0.075, -0.075]) {
    const mid = new THREE.Vector3(x, NOTCH_Y, z);
    const is = (p, y) => Math.abs(p.x - x) < 1e-6 && Math.abs(p.z - z) < 1e-6 && Math.abs(p.y - y) < 1e-6;
    for (let k = tris.length - 1; k >= 0; k--) {
      const t = tris[k];
      for (let e = 0; e < 3; e++) {
        const a = e, b = (e + 1) % 3, c = (e + 2) % 3;
        if (!((is(t.p[a], 0) && is(t.p[b], 0.12)) || (is(t.p[a], 0.12) && is(t.p[b], 0)))) continue;
        const f = (NOTCH_Y - t.p[a].y) / (t.p[b].y - t.p[a].y);
        const um = [0, 1].map((q) => t.uv[a][q] + (t.uv[b][q] - t.uv[a][q]) * f);
        tris.splice(k, 1);
        push(t.p[a], mid, t.p[c], t.uv[a], um, t.uv[c]);
        push(mid, t.p[b], t.p[c], um, t.uv[b], t.uv[c]);
        break;
      }
    }
  }
  // sawn end
  const E = [0, 2, 5, 7].map((i) => rings[0][i].p);
  const euv = (p) => uvPx(END.x + 2 + (p.z + 0.075) / 0.15 * (END.w - 4), END.y + 2 + (0.12 - p.y) / 0.12 * (END.h - 4));
  push(E[0], E[1], E[2], euv(E[0]), euv(E[1]), euv(E[2]));
  push(E[0], E[2], E[3], euv(E[0]), euv(E[2]), euv(E[3]));
  // close the ragged end round a sunk middle
  const c = new THREE.Vector3(0.634, 0.033, 0.012);
  const tuv = (p) => uvPx(4 + (0.6 - X0) * 1000 * PXU + (p.z + 0.03) * 900, 40 + (0.07 - p.y) * 1500);
  for (let i = 0; i < 9; i++) {
    const a = tip[i].p, b = tip[(i + 1) % 9].p;
    push(c, b, a, tuv(c), tuv(b), tuv(a));
  }
  return tris;
}

function nailTris() {
  const tris = [];
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const path = [V(-0.432, NOTCH_Y - 0.004, 0.024), V(-0.436, 0.110, 0.027), V(-0.460, 0.122, 0.040), V(-0.490, 0.112, 0.053)];
  const iron = (u, v) => uvPx(IRON.x + 6 + u * (IRON.w - 12), IRON.y + 6 + v * (IRON.h - 12));
  const push = (a, b, c, ua, ub, uc) => {
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
    tris.push({ p: [a, b, c], uv: [ua, ub, uc], n });
  };
  const dirs = path.map((p, i) => new THREE.Vector3().subVectors(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)]).normalize());
  const circle = (centre, dir, r, n) => {
    const a = new THREE.Vector3(0, 0, 1).addScaledVector(dir, -dir.z).normalize();
    const b = new THREE.Vector3().crossVectors(dir, a);
    return Array.from({ length: n }, (_, i) => {
      const t = i / n * Math.PI * 2 + Math.PI / 4;
      return centre.clone().addScaledVector(a, Math.cos(t) * r).addScaledVector(b, Math.sin(t) * r);
    });
  };
  const rings = path.map((p, i) => circle(p, dirs[i], 0.0085, 4));
  for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const a = rings[k][i], b = rings[k][j], c = rings[k + 1][j], d = rings[k + 1][i];
    const u0 = i / 4, u1 = (i + 1) / 4, v0 = k / 3, v1 = (k + 1) / 3;
    push(a, b, c, iron(u0, v0), iron(u1, v0), iron(u1, v1));
    push(a, c, d, iron(u0, v0), iron(u1, v1), iron(u0, v1));
  }
  // flat round head
  const dir = dirs[3];
  const under = circle(path[3], dir, 0.018, 6);
  const over = circle(path[3].clone().addScaledVector(dir, 0.008), dir, 0.018, 6);
  const disc = (p) => iron(0.5 + (p.z - path[3].z) * 25, 0.5 + (p.y - path[3].y) * 25);
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6;
    push(under[i], under[j], over[j], iron(i / 6, 0), iron((i + 1) / 6, 0), iron((i + 1) / 6, 0.2));
    push(under[i], over[j], over[i], iron(i / 6, 0), iron((i + 1) / 6, 0.2), iron(i / 6, 0.2));
  }
  for (let i = 1; i < 5; i++) {
    push(over[0], over[i], over[i + 1], disc(over[0]), disc(over[i]), disc(over[i + 1]));
    push(under[0], under[i + 1], under[i], disc(under[0]), disc(under[i + 1]), disc(under[i]));
  }
  return tris;
}

// smooth across gentle turns, hard at real folds
function geometry(tris, crease) {
  const key = (p) => `${p.x.toFixed(5)},${p.y.toFixed(5)},${p.z.toFixed(5)}`;
  const at = new Map();
  for (const t of tris) t.p.forEach((p) => {
    const k = key(p);
    if (!at.has(k)) at.set(k, []);
    at.get(k).push(t);
  });
  const limit = Math.cos(crease * Math.PI / 180);
  const pos = [], nor = [], uv = [];
  for (const t of tris) t.p.forEach((p, i) => {
    const n = new THREE.Vector3();
    for (const o of at.get(key(p))) if (o.n.dot(t.n) > limit) {
      const [a, b, c] = o.p;
      const here = [a, b, c].findIndex((q) => key(q) === key(p));
      const e1 = o.p[(here + 1) % 3].clone().sub(p), e2 = o.p[(here + 2) % 3].clone().sub(p);
      n.addScaledVector(o.n, e1.angleTo(e2));
    }
    n.normalize();
    pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push(...t.uv[i]);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return geo;
}

export default function make() {
  const { map, normalMap } = paint();
  const material = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 1, metalness: 0 });
  const group = new THREE.Group();
  group.name = "charred timber";
  const beam = new THREE.Mesh(geometry(buildTris(), 50), material);
  beam.name = "beam";
  const nail = new THREE.Mesh(geometry(nailTris(), 50), material);
  nail.name = "nail";
  group.add(beam, nail);
  return group;
}
