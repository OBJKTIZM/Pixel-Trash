// Dirt clod: a wedge of torn turf, about 190 x 150 x 100 mm, lying tilted.
// Front is +Z. A thin mat of dry grass slopes down to the left; the deep earth
// side, front right, is crumbled back under the turf lip, with roots hanging.
import * as THREE from "three";

const MM = 0.001, TEX = 512, SIDE_H = 180, D2R = Math.PI / 180;
// texture: earth sides unwrapped along the top; below them the grass seen from
// above, two grass tuft cards, a hair-root fringe and a strip of root skin
const CAP = [1, 183, 384, 328];
const topUV = p => [CAP[0] + (p.x / 204 + .5) * CAP[2], CAP[1] + (p.z / 172 + .5) * CAP[3]];
// rows of the side strip for each ring: foot, lower earth, hollow, lip, turf edge
const ROW = [176, 118, 64, 34, 3];

// outline of the turf lip [x, z], then how far in the earth sits below it at
// the foot, halfway up and just under the lip
const OUTLINE = [
  [-38, -66, .86, 1.04, .98], [-80, -44, .98, 1.00, .96], [-97, -3, .80, .93, .95],
  [-68, 28, .94, 1.08, .90], [-48, 61, .80, .98, .70], [-6, 54, .96, .76, .80],
  [35, 72, .66, .93, .58], [57, 42, .98, 1.14, .74], [93, 27, .66, .76, .64],
  [87, -23, .90, 1.03, .80], [60, -57, .80, 1.04, .95], [12, -53, .96, 1.00, .99],
];
const N = OUTLINE.length;
const grassY = (x, z) => 51 + .25 * x - .09 * z;          // the tilted grass side

/* ---------- noise ---------- */
const hash = (x, y, z) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const smooth = t => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;
const clamp = t => Math.max(0, Math.min(1, t));
const ramp = (e0, e1, x) => smooth(clamp((x - e0) / (e1 - e0)));
function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  const u = smooth(x - X), v = smooth(y - Y), w = smooth(z - Z);
  const h = (i, j, k) => hash(X + i, Y + j, Z + k);
  return mix(mix(mix(h(0, 0, 0), h(1, 0, 0), u), mix(h(0, 1, 0), h(1, 1, 0), u), v),
    mix(mix(h(0, 0, 1), h(1, 0, 1), u), mix(h(0, 1, 1), h(1, 1, 1), u), v), w);
}
// nearest random point in a 3D grid: distance, gap to the next, height over it, id
function cell(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  let best = 9, second = 9, dy = 0, id = 0;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
    const cx = X + i, cy = Y + j, cz = Z + k;
    const d = Math.hypot(x - cx - hash(cx, cy, cz), y - cy - hash(cy, cz, cx), z - cz - hash(cz, cx, cy));
    if (d < best) { second = best; best = d; dy = y - cy - hash(cy, cz, cx); id = hash(cx + 7, cy, cz); }
    else if (d < second) second = d;
  }
  return { d: best, gap: second - best, dy, id };
}
const col = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const scale = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const rgba = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

/* ---------- earth colour at a point (mm) ---------- */
const EARTH = [110, 80, 57], DRY = [146, 122, 97], UNDER = [58, 39, 27], MAT = [78, 58, 38];

function earth(p, row, px, py) {
  const a = Math.atan2(p.x, p.z) / D2R;
  const slow = noise(p.x / 34, p.y / 34, p.z / 34) - .5;
  const mid = noise(p.x / 11 + 9, p.y / 11, p.z / 11) - .5;
  const jag = noise(p.x / 6, p.y / 6, p.z / 6) - .5;
  let c = scale(EARTH, 1 + slow * .22 + mid * .14);

  // dried paler down the left side
  const dry = 1 - ramp(26, 58, Math.abs(a + 72) + jag * 24 + mid * 16);
  c = col(c, scale(DRY, 1 + slow * .14 + mid * .10), dry * .85);

  // crumbs at two sizes, lit on top; strongest on the broken front right
  const broken = 1 - ramp(55, 100, Math.abs(a - 45) + mid * 30);
  const k = .45 + .55 * broken;
  const wx = noise(p.x / 8, p.y / 8, p.z / 8 + 5) * 8, wy = noise(p.x / 8 + 3, p.y / 8, p.z / 8) * 8;
  const A = cell((p.x + wx) / 14, (p.y + wy) / 11, p.z / 14);
  const B = cell((p.x + wy) / 6, (p.y + wx) / 5, p.z / 6);
  c = scale(c, 1 + k * (clamp(A.dy * 1.2) * .22 - clamp(-A.dy * 1.2) * .16 + B.dy * .24 + (A.id - .5) * .12));
  c = scale(c, 1 - k * .14 * (1 - ramp(0, .22, A.gap)));

  // little stones
  const S = cell(p.x / 13 + 40, p.y / 13, p.z / 13);
  if (S.id > .7 && S.d < .2 + jag * .34 + (S.id - .7) * .3) {
    const stone = S.id > .9 ? [134, 117, 96] : [116, 96, 76];
    c = col(c, scale(stone, 1 + clamp(S.dy * 3) * .2 - clamp(-S.dy * 3) * .34 + jag * .3), .85);
  }

  // dark only right under the lip
  c = col(c, UNDER, ramp(78, 48, py + jag * 16 + mid * 14) * .9);
  // the cut edge of the grass mat
  const mat = ramp(38, 32, py + jag * 9);
  if (mat > 0) c = col(c, scale(MAT, 1 + mid * .4 + jag * .3), mat);
  return scale(c, 1 + (hash(px, py, 3) - .5) * .10);
}

/* ---------- geometry ---------- */
function buildBody() {
  const rings = [[], [], [], [], []];
  const lens = [0];
  OUTLINE.forEach(([x, z], i) => {
    const [nx, nz] = OUTLINE[(i + 1) % N];
    lens.push(lens[i] + Math.hypot(nx - x, nz - z));
  });
  OUTLINE.forEach(([x, z, foot, half, neck], i) => {
    const h = grassY(x, z) + (hash(i, 1, 2) - .5) * 7;
    const low = h - 12 - (i % 3 === 0 ? 2 : 0), j = n => hash(i, n, 9) - .5;
    const at = (k, y) => new THREE.Vector3(x * k + j(y | 0) * 5, y, z * k + j((y | 0) + 3) * 5);
    rings[0].push(at(foot, i === 2 ? 3 : 0));
    rings[1].push(at(half, low * (.38 + j(1) * .5)));
    rings[2].push(at(neck, low * (.80 + j(2) * .16)));
    rings[3].push(new THREE.Vector3(x, low + j(4) * 7, z));
    rings[4].push(new THREE.Vector3(x * .955, h, z * .955));
  });
  const tris = [];
  const U = i => lens[i] / lens[N] * TEX;
  for (let k = 0; k < 4; k++) for (let i = 0; i < N; i++) {
    const n = (i + 1) % N;
    const q = [[rings[k][i], U(i), ROW[k]], [rings[k][n], U(i + 1), ROW[k]],
      [rings[k + 1][n], U(i + 1), ROW[k + 1]], [rings[k + 1][i], U(i), ROW[k + 1]]];
    for (const ids of (i + k) % 2 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]])
      tris.push({ part: k === 3 ? "turf" : "earth", paint: true, p: ids.map(v => q[v][0]), uv: ids.map(v => [q[v][1], q[v][2]]) });
  }
  // grass side: lip ring in to five points and a middle one
  const inner = [[-42, -26], [-34, 24], [20, 30], [50, 2], [20, -28]]
    .map(([x, z], i) => new THREE.Vector3(x, grassY(x, z) + [3, 6, 2, 5, 1][i], z));
  const middle = new THREE.Vector3(-4, grassY(-4, 2) + 4, 2);
  const cap = p => tris.push({ part: "turf", p, uv: p.map(topUV) });
  const ang = v => Math.atan2(v.x, v.z);
  const unwrap = (list, from) => {                       // angles rising from a start
    const out = [ang(list[0])];
    while (out[0] < from - Math.PI) out[0] += 2 * Math.PI;
    for (let i = 1; i <= list.length; i++) {
      let a = ang(list[i % list.length]);
      while (a < out[i - 1]) a += 2 * Math.PI;
      out.push(a);
    }
    return out;
  };
  const L = rings[4], M = inner.length;
  const la = unwrap(L, -Math.PI), ia = unwrap(inner, la[0]);
  let i = 0, j = 0;
  while (i < N || j < M) {
    if (j >= M || (i < N && la[i + 1] < ia[j + 1])) { cap([L[i % N], L[(i + 1) % N], inner[j % M]]); i++; }
    else { cap([L[i % N], inner[(j + 1) % M], inner[j % M]]); j++; }
  }
  for (let k = 0; k < M; k++) cap([inner[k], inner[(k + 1) % M], middle]);
  // underside
  let lo = 0, hi = N - 1, turn = true;
  while (hi - lo >= 2) {
    let ids;
    if (turn) { ids = [lo, lo + 1, hi]; lo++; } else { ids = [lo, hi - 1, hi]; hi--; }
    turn = !turn;
    const p = [ids[0], ids[2], ids[1]].map(v => rings[0][v]);
    tris.push({ part: "bottom", p, uv: p.map(v => [(v.x / 200 + .5) * 150, 100 + (v.z / 160 + .5) * 70]) });
  }
  // two crumbs fallen beside it: a small foot, a turned and uneven top
  for (const [cx, cz, s, turnBy] of [[76, 60, 9.5, .4], [-70, 58, 7.5, 4]]) {
    const at = (r, a, y) => new THREE.Vector3(cx + Math.sin(a + turnBy) * r * s, y * s, cz + Math.cos(a + turnBy) * r * s);
    const v = [at(1.15, 0, 0), at(.9, 2.1, 0), at(1.05, 4.2, 0), at(.7, 1.05, .6), at(.35, 3.1, .9), at(.6, 5.25, .45)];
    const mid = v.reduce((m, q) => m.add(q), new THREE.Vector3()).multiplyScalar(1 / 6);
    for (const ids of [[0, 1, 2], [3, 4, 5], [0, 1, 3], [1, 4, 3], [1, 2, 4], [2, 5, 4], [2, 0, 5], [0, 3, 5]]) {
      let p = ids.map(k => v[k]);
      const n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0]));
      if (n.dot(p[0].clone().add(p[1]).add(p[2]).divideScalar(3).sub(mid)) < 0) p = [p[0], p[2], p[1]];
      tris.push({ part: "crumb", p, uv: p.map(q => [180 + (q.x - cx) * 1.6 + q.y * .7, 120 + (q.z - cz) * 1.6 - q.y]) });
    }
  }
  return { tris, rings };
}

function paintEarth(g, tris) {
  // the whole strip first, so crumbs and underside have earth to sample
  const img = g.getImageData(0, 0, TEX, SIDE_H + 2), d = img.data;
  const put = (x, y, c) => {
    const o = (y * TEX + x) * 4;
    d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
  };
  for (let y = 0; y < SIDE_H + 2; y++) for (let x = 0; x < TEX; x++)
    put(x, y, earth(new THREE.Vector3(x * .7, y * .6, 40), y, Math.max(y, 90), x));
  for (const pad of [3, 0]) for (const t of tris) {
    if (!t.paint) continue;
    const [[x0, y0], [x1, y1], [x2, y2]] = t.uv;
    const den = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2);
    if (Math.abs(den) < 1e-6) continue;
    for (let y = Math.floor(Math.min(y0, y1, y2) - pad); y <= Math.max(y0, y1, y2) + pad; y++) {
      for (let x = Math.floor(Math.min(x0, x1, x2) - pad); x <= Math.max(x0, x1, x2) + pad; x++) {
        const a = ((y1 - y2) * (x + .5 - x2) + (x2 - x1) * (y + .5 - y2)) / den;
        const b = ((y2 - y0) * (x + .5 - x2) + (x0 - x2) * (y + .5 - y2)) / den;
        const c = 1 - a - b, tol = pad ? -.12 : -.002;
        if (a < tol || b < tol || c < tol || y < 0 || y >= SIDE_H + 2) continue;
        const p = new THREE.Vector3()
          .addScaledVector(t.p[0], a).addScaledVector(t.p[1], b).addScaledVector(t.p[2], c);
        put(((x % TEX) + TEX) % TEX, y, earth(p, y, x, y));
      }
    }
  }
  g.putImageData(img, 0, 0);
}

let seed = 11;
const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };
const pick = list => list[Math.floor(rnd(0, list.length))];
// dull straw and grey-green
const GRASS = [[160, 141, 98], [142, 122, 82], [176, 160, 118], [126, 124, 90], [108, 112, 80], [138, 134, 100]];

// a fine blade: a curve that thins towards its tip
function blade(g, x, y, cx, cy, ex, ey, w, c, a = 1) {
  g.strokeStyle = rgba(c, a);
  g.lineCap = "round";
  const at = t => [(1 - t) ** 2 * x + 2 * (1 - t) * t * cx + t * t * ex, (1 - t) ** 2 * y + 2 * (1 - t) * t * cy + t * t * ey];
  for (let i = 0; i < 5; i++) {
    g.lineWidth = w * (1 - i * .13);
    g.beginPath(); g.moveTo(...at(i / 5)); g.lineTo(...at((i + 1) / 5)); g.stroke();
  }
}

function paintGrass(g) {
  const [x0, y0, w, h] = CAP;
  g.save(); g.beginPath(); g.rect(x0 - 1, y0 - 1, w + 2, h + 2); g.clip();
  // dark soil that shows between the blades
  g.fillStyle = "rgb(80,59,39)"; g.fillRect(x0 - 1, y0 - 1, w + 2, h + 2);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = rgba(pick([[52, 37, 24], [112, 82, 54], [66, 48, 32], [104, 92, 62]]), rnd(.25, .6));
    g.beginPath(); g.arc(x0 + rnd(0, w), y0 + rnd(0, h), rnd(1, 4), 0, 7); g.fill();
  }
  // short blades, about 1 mm wide, every way; thinner on a few bare places
  for (let i = 0; i < 2300; i++) {
    const x = x0 + rnd(-8, w + 8), y = y0 + rnd(-8, h + 8);
    if (noise(x / 46, y / 46, 2) < .36 && rnd() < .8) continue;
    const dir = rnd(0, 7), l = rnd(9, 26), bend = rnd(-5, 5);
    const ex = x + Math.cos(dir) * l, ey = y + Math.sin(dir) * l;
    const mx = (x + ex) / 2 - Math.sin(dir) * bend, my = (y + ey) / 2 + Math.cos(dir) * bend;
    blade(g, x + 1, y + 1.4, mx + 1, my + 1.4, ex + 1, ey + 1.4, 2.2, [42, 30, 18], .4);
    const c = noise(x / 60, y / 60, 8) > .55 ? GRASS[3 + Math.floor(rnd(0, 3))] : pick(GRASS);
    blade(g, x, y, mx, my, ex, ey, rnd(1.6, 2.3), c, .95);
  }
  // little clumps lying flat
  for (let i = 0; i < 46; i++) {
    const x = x0 + rnd(0, w), y = y0 + rnd(0, h), dir = rnd(0, 7);
    for (let j = 0; j < 7; j++) {
      const d = dir + rnd(-.8, .8), l = rnd(14, 30);
      blade(g, x, y, x + Math.cos(d) * l * .5 + rnd(-4, 4), y + Math.sin(d) * l * .5 + rnd(-4, 4),
        x + Math.cos(d) * l, y + Math.sin(d) * l, 1.9, pick(GRASS));
    }
  }
  g.restore();
}

function paintSideDetails(g) {
  g.save(); g.beginPath(); g.rect(0, 0, TEX, SIDE_H); g.clip();
  // fine roots in the cut edge of the mat and trailing below it
  for (let i = 0; i < 150; i++) {
    const x = rnd(0, TEX), y = rnd(16, 44), l = rnd(5, 20);
    blade(g, x, y, x + rnd(-5, 5), y + l * .5, x + rnd(-6, 6), y + l, rnd(.8, 1.4), [160, 138, 106], rnd(.35, .7));
  }
  // blades turned down over the edge
  for (let i = 0; i < 250; i++) {
    const x = rnd(0, TEX), y = rnd(-4, 7), l = rnd(6, 26) * (noise(x / 30, 1, 1) + .4);
    blade(g, x, y, x + rnd(-9, 9), y + l * .35, x + rnd(-20, 20), y + l * rnd(.6, 1), rnd(1, 1.7), pick(GRASS), .95);
  }
  // two hairline cracks down the dried side (u of the left corner of the outline)
  const lens = [0];
  OUTLINE.forEach(([x, z], i) => {
    const [nx, nz] = OUTLINE[(i + 1) % N];
    lens.push(lens[i] + Math.hypot(nx - x, nz - z));
  });
  const u = lens[2] / lens[N] * TEX;
  for (const [pts, w] of [[[[u + 8, 40], [u + 3, 62], [u + 9, 84], [u - 1, 108], [u + 2, 132], [u - 4, 150]], 2.4],
    [[[u + 36, 176], [u + 31, 152], [u + 35, 132], [u + 28, 112]], 1.9]]) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1], f = i / (pts.length - 1);
      g.lineWidth = w * (1 - f) + .4;
      g.strokeStyle = "rgba(182,156,126,.4)"; g.beginPath(); g.moveTo(ax + 1.6, ay); g.lineTo(bx + 1.6, by); g.stroke();
      g.strokeStyle = "rgba(62,42,28,.9)"; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
    }
  }
  g.restore();
}

function paintCards(g) {
  const clip = (x, y, w, h, fn) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fn(); g.restore(); };
  // two tufts of thin dry blades, rooted at the bottom middle
  for (const [x, y, w, h, n, spread] of [[390, 184, 120, 130, 19, .5], [390, 316, 120, 100, 17, .62]]) {
    clip(x, y, w, h, () => {
      for (let i = 0; i < n; i++) {
        const off = rnd(-spread, spread), bx = x + w / 2 + off * w * .4 + rnd(-6, 6);
        const l = h * rnd(.5, .97), tx = x + w / 2 + off * w * .94;
        blade(g, bx, y + h, mix(bx, tx, .3), y + h - l * rnd(.65, .95), tx, y + h - l * (1 - Math.abs(off) * .7),
          rnd(3.2, 4.2), scale(pick(GRASS), .9));
      }
      for (let i = 0; i < 8; i++) {
        const bx = x + w / 2 + rnd(-.2, .2) * w;
        blade(g, bx, y + h, bx + rnd(-10, 10), y + h - 6, bx + rnd(-26, 26), y + h - rnd(4, 16), 3, [112, 92, 60]);
      }
    });
  }
  // hair roots, hanging from the top edge
  clip(390, 418, 80, 92, () => {
    for (let i = 0; i < 27; i++) {
      const x = 396 + rnd(0, 68), l = rnd(14, 90) * rnd(.6, 1), kink = rnd(-16, 16);
      const c = pick([[168, 146, 112], [138, 115, 84], [184, 164, 130]]);
      blade(g, x, 418, x + kink, 418 + l * .5, x + kink * .2 + rnd(-10, 10), 418 + l, rnd(1.7, 2.5), c);
      if (i % 3 === 0) blade(g, x + kink * .5, 418 + l * .45, x + kink + rnd(-12, 12), 418 + l * .6,
        x + rnd(-18, 18), 418 + l * .8, 1.7, c);
    }
  });
  // root skin
  g.fillStyle = "rgb(170,148,114)"; g.fillRect(474, 418, 36, 92);
  for (let i = 0; i < 90; i++) {
    g.fillStyle = rnd() < .5 ? "rgba(118,88,60,.4)" : "rgba(214,198,164,.4)";
    g.fillRect(474 + rnd(0, 34), 418 + rnd(0, 90), rnd(1, 3), rnd(2, 6));
  }
}

// smooth normals within the earth, the turf and each crumb; hard edge at the lip
function geometry(tris) {
  const fn = tris.map(t => new THREE.Vector3().subVectors(t.p[1], t.p[0])
    .cross(new THREE.Vector3().subVectors(t.p[2], t.p[0])));
  const unit = fn.map(n => n.clone().normalize());
  const key = v => `${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}`;
  const at = new Map();
  tris.forEach((t, i) => t.p.forEach(p => {
    const k = key(p);
    if (!at.has(k)) at.set(k, []);
    at.get(k).push(i);
  }));
  const P = [], Nn = [], U = [];
  tris.forEach((t, i) => t.p.forEach((p, c) => {
    const n = new THREE.Vector3();
    const cos = Math.cos((t.part === "crumb" ? 125 : 82) * D2R);      // crumbs rounded
    for (const j of at.get(key(p)))
      if (tris[j].part === t.part && unit[j].dot(unit[i]) > cos) n.add(fn[j]);
    n.normalize();
    P.push(p.x * MM, p.y * MM, p.z * MM); Nn.push(n.x, n.y, n.z);
    U.push(t.uv[c][0] / TEX, 1 - t.uv[c][1] / TEX);
  }));
  return plain({ P, N: Nn, U });
}

function plain(out) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(out.P, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(out.N, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(out.U, 2));
  return geo;
}

// a thin three-sided root along a curve, ending in a point
function root(out, pts, r0) {
  const curve = new THREE.CatmullRomCurve3(pts);
  const path = [0, .33, .67, 1].map(t => curve.getPoint(t));
  const rings = [0, 1, 2].map(i => {
    const dir = path[i + 1].clone().sub(path[Math.max(i - 1, 0)]).normalize();
    const a = new THREE.Vector3(0, 1, 0).cross(dir);
    if (a.lengthSq() < 1e-4) a.set(1, 0, 0);
    a.normalize();
    const b = dir.clone().cross(a);
    return [0, 1, 2].map(k => {
      const n = a.clone().multiplyScalar(Math.cos(k * 2.094)).addScaledVector(b, Math.sin(k * 2.094));
      return { p: path[i].clone().addScaledVector(n, r0 * (1 - i * .22)), n, t: i / 3 };
    });
  });
  const push = (q, v) => {
    out.P.push(q.p.x * MM, q.p.y * MM, q.p.z * MM);
    out.N.push(q.n.x, q.n.y, q.n.z);
    out.U.push((478 + v * 28) / TEX, 1 - (422 + q.t * 84) / TEX);
  };
  for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) {
    const A = rings[i][k], B = rings[i][(k + 1) % 3], v0 = k / 3, v1 = (k + 1) / 3;
    if (i < 2) {
      const C = rings[i + 1][(k + 1) % 3], D = rings[i + 1][k];
      push(A, v0); push(B, v1); push(C, v1); push(A, v0); push(C, v1); push(D, v0);
    } else {
      push(A, v0); push(B, v1); push({ p: path[3], n: A.n.clone().add(B.n).normalize(), t: 1 }, (v0 + v1) / 2);
    }
  }
}

// a cut-out card: bottom-left, bottom-right, top-right, top-left
function card(out, [BL, BR, TR, TL], [x, y, w, h], up = .9) {
  const n = BR.clone().sub(BL).cross(TL.clone().sub(BL)).normalize();
  n.y += up; n.normalize();
  for (const [p, px, py] of [[BL, x, y + h], [BR, x + w, y + h], [TR, x + w, y], [BL, x, y + h], [TR, x + w, y], [TL, x, y]]) {
    out.P.push(p.x * MM, p.y * MM, p.z * MM); out.N.push(n.x, n.y, n.z);
    out.U.push(px / TEX, 1 - py / TEX);
  }
}

export default function make() {
  seed = 11;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const g = canvas.getContext("2d", { willReadFrequently: true });
  const { tris, rings } = buildBody();
  paintEarth(g, tris);
  paintSideDetails(g);
  paintGrass(g);
  paintCards(g);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.anisotropy = 8;
  const soil = new THREE.MeshStandardMaterial({ map, roughness: 1, metalness: 0 });
  soil.name = "earth";
  const cut = new THREE.MeshStandardMaterial({ map, roughness: .95, metalness: 0, side: THREE.DoubleSide, alphaTest: .28 });
  cut.name = "grass and hair roots";

  const body = new THREE.Mesh(geometry(tris), soil);
  body.name = "clod";

  const r = { P: [], N: [], U: [] };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const under = (i, f) => rings[2][i].clone().lerp(rings[2][(i + 1) % N], f);
  const a = under(6, .35), b = under(7, .6);
  const arc = (from, list) => [from, ...list.map(([x, y, z]) => V(from.x + x, Math.max(2, from.y + y), from.z + z))];
  root(r, arc(a, [[4, -3, 18], [6, -14, 29], [-4, -29, 31]]), 1.2);
  root(r, arc(b, [[10, -6, 8], [18, -16, 14], [21, -29, 18]]), 1.1);
  const roots = new THREE.Mesh(plain(r), soil);
  roots.name = "roots";

  const c = { P: [], N: [], U: [] };
  // hair roots under the lip: edge of the outline, from, to, drop
  for (const [i, f0, f1, drop] of [[4, .15, .85, 30], [5, .3, 1, 36], [6, .1, .9, 27], [7, .2, .95, 34], [8, .15, .7, 26]]) {
    const on = f => rings[3][i].clone().lerp(rings[3][(i + 1) % N], f).multiply(V(.95, 1, .95)).add(V(0, 1, 0));
    const A = on(f0), B = on(f1);
    const fall = p => p.clone().multiply(V(.93, 1, .93)).setY(Math.max(1, p.y - drop));
    card(c, [fall(A), fall(B), B, A], [390, 418, 80, 92], .15);
  }
  // tufts standing on the mat: x, z, facing (deg), length, lean
  for (const [x, z, face, len, lean, rect] of [[-52, -20, 20, 35, .3, 0], [44, -30, -15, 37, -.25, 0],
    [-8, 12, 55, 28, .45, 1], [58, 18, -40, 29, .4, 1]]) {
    const along = V(Math.cos(face * D2R), 0, -Math.sin(face * D2R)), out = V(Math.sin(face * D2R), 0, Math.cos(face * D2R));
    const foot = V(x, grassY(x, z) + 1, z), half = len * .46;
    const up = V(0, len * .86, 0).addScaledVector(out, len * lean).addScaledVector(along, lean * 8);
    const A = foot.clone().addScaledVector(along, -half), B = foot.clone().addScaledVector(along, half);
    A.y = grassY(A.x, A.z); B.y = grassY(B.x, B.z);
    card(c, [A, B, B.clone().add(up), A.clone().add(up)], rect ? [390, 316, 120, 100] : [390, 184, 120, 130]);
  }
  // tufts drooping over the lip: edge of the outline, where along it, length
  for (const [i, f, len] of [[3, .6, 34], [5, .7, 30], [8, .8, 28]]) {
    const P = rings[4][i].clone().lerp(rings[4][(i + 1) % N], f);
    const P0 = rings[4][i], P1 = rings[4][(i + 1) % N];
    const along = P1.clone().sub(P0).setY(0).normalize(), out = V(-along.z, 0, along.x);
    const foot = P.clone().addScaledVector(out, -8).add(V(0, 2, 0));
    const tip = P.clone().addScaledVector(out, len * .5).add(V(0, -len * .42, 0));
    const at = (p, s) => p.clone().addScaledVector(along, s * len * .48);
    card(c, [at(foot, -1), at(foot, 1), at(tip, 1), at(tip, -1)], [390, 316, 120, 100]);
  }
  const tufts = new THREE.Mesh(plain(c), cut);
  tufts.name = "grass";

  const group = new THREE.Group();
  group.name = "dirt clod";
  group.add(body, roots, tufts);
  return group;
}
