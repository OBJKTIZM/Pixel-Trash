import * as THREE from "three";

// A mechanic's rag dropped on the floor: one square of faded blue-grey workshop
// cotton, about 420 x 390 mm flat. One long soft fold lies over sideways, off
// centre, and two shallow creases run off to different corners. One smooth
// surface, drawn both sides.
// Lengths in the tables are millimetres.

const N = 1024;
const SPAN = 440; // mm of cloth across the texture

// The hem as it lies: [x, z, height], in runs between cloth corners. Each run
// is one soft curve; a run ending in a flat corner makes that corner square.
const HEM = [
  { n: 10, from: [210, 195], to: [-210, 195], pts: [[165, 135, 2], [95, 126, 2], [15, 134, 3], [-75, 117, 2], [-155, 130, 2]] },
  { n: 10, from: [-210, 195], to: [-210, -195], pts: [[-155, 130, 2], [-160, 60, 3], [-143, -5, 6], [-163, -68, 3], [-134, -120, 9]] },
  { n: 10, from: [-210, -195], to: [210, -195], pts: [[-134, -120, 9], [-70, -124, 4], [10, -135, 2], [80, -119, 4], [136, -122, 10]] },
  { n: 10, from: [210, -195], to: [210, 195], pts: [[136, -122, 10], [163, -62, 3], [146, 5, 2], [161, 72, 2], [165, 135, 2]] },
];

// A fold: its first end [x, z], stations [x, z, height, half width, how far it
// has fallen over], and the far end, where it has died out into flat cloth.
const FOLDS = [
  // the long one, lying over towards the front
  { from: [-120, -66], to: [116, 46], at: [
    [-98, -52, 9, 17, 0], [-76, -36, 21, 24, 0.1], [-52, -22, 37, 30, 0.5], [-26, -12, 43, 34, 0.95],
    [4, -8, 40, 34, 1], [34, -5, 32, 31, 0.9], [63, 5, 22, 26, 0.7], [90, 22, 9, 18, 0.35],
  ] },
  // a shallow crease to the front left corner
  { from: [-52, 16], to: [-134, 112], at: [[-66, 36, 26, 17, 0.25], [-88, 63, 23, 17, 0.3], [-112, 91, 13, 13, 0.1]] },
  // and one to the back right corner
  { from: [-20, -52], to: [112, -106], at: [[4, -63, 23, 16, 0], [40, -76, 25, 17, -0.25], [78, -92, 14, 13, -0.1]] },
];

// the flat cloth, never quite flat: [x, z, height]
const FLATS = [
  [58, 58, 3], [104, 92, 4], [48, 100, 3], [128, 50, 3], [2, 40, 9], [30, 74, 3], [-10, 100, 5],
  [-40, 68, 3], [-70, 98, 3], [-116, 96, 3], [-118, 48, 7], [-98, 10, 3], [-122, -18, 4],
  [-100, -88, 6], [-60, -74, 3], [-18, -100, 3], [34, -112, 4],
  [70, -52, 6], [112, -74, 3], [130, -30, 5], [128, 6, 3], [92, -20, 3],
];

function catmull(p0, p1, p2, p3, t) {
  return p1.map((_, k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t
    + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t
    + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t));
}

// evenly spaced points along one soft run of hem, without its last point
function run(pts, n) {
  const fine = [];
  for (let s = 0; s < pts.length - 1; s++) {
    const p1 = pts[s], p2 = pts[s + 1];
    const p0 = pts[s - 1] ?? p1.map((v, k) => 2 * v - p2[k]);
    const p3 = pts[s + 2] ?? p2.map((v, k) => 2 * v - p1[k]);
    for (let i = 0; i < 20; i++) fine.push(catmull(p0, p1, p2, p3, i / 20));
  }
  fine.push(pts[pts.length - 1]);
  const len = [0];
  for (let i = 1; i < fine.length; i++) {
    len.push(len[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  }
  const total = len[len.length - 1], out = [];
  for (let k = 0, i = 1; k < n; k++) {
    const want = (total * k) / n;
    while (len[i] < want) i++;
    const f = (want - len[i - 1]) / (len[i] - len[i - 1] || 1);
    out.push({ p: fine[i - 1].map((v, c) => v + (fine[i][c] - v) * f), t: k / n });
  }
  return out;
}

// where a point of the flat plan sits on the cloth (mean value coordinates)
function toCloth(x, z, hem) {
  const n = hem.length;
  const d = hem.map((h) => [h.x - x, h.z - z]);
  const r = d.map(([a, b]) => Math.hypot(a, b));
  const tan = d.map(([a, b], i) => {
    const [c, e] = d[(i + 1) % n];
    return (r[i] * r[(i + 1) % n] - (a * c + b * e)) / (a * e - b * c || 1e-9);
  });
  let su = 0, sv = 0, sw = 0;
  for (let i = 0; i < n; i++) {
    const w = (tan[(i + n - 1) % n] + tan[i]) / r[i];
    su += w * hem[i].u;
    sv += w * hem[i].v;
    sw += w;
  }
  return [su / sw, sv / sw];
}

function delaunay(pts) {
  const all = [...pts, [-3000, -3000], [3000, -3000], [0, 3000]];
  const n = pts.length;
  const circle = (a, b, c) => {
    const [ax, ay] = all[a], [bx, by] = all[b], [cx, cy] = all[c];
    const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
    const a2 = ax * ax + ay * ay, b2 = bx * bx + by * by, c2 = cx * cx + cy * cy;
    const x = (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / d;
    const y = (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / d;
    return { v: [a, b, c], x, y, r: (ax - x) ** 2 + (ay - y) ** 2 };
  };
  let tris = [circle(n, n + 1, n + 2)];
  for (let i = 0; i < n; i++) {
    const [x, y] = all[i];
    const edges = new Map(), keep = [];
    for (const t of tris) {
      if ((x - t.x) ** 2 + (y - t.y) ** 2 > t.r) { keep.push(t); continue; }
      for (let e = 0; e < 3; e++) {
        const a = t.v[e], b = t.v[(e + 1) % 3], key = a < b ? `${a},${b}` : `${b},${a}`;
        edges.set(key, edges.has(key) ? null : [a, b]);
      }
    }
    for (const e of edges.values()) if (e) keep.push(circle(e[0], e[1], i));
    tris = keep;
  }
  return tris.filter((t) => t.v.every((v) => v < n)).map((t) => t.v);
}

function inside(x, z, poly) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) hit = !hit;
  }
  return hit;
}

function buildSheet() {
  const hem = [];
  for (const side of HEM) {
    for (const { p, t } of run(side.pts, side.n)) {
      hem.push({
        x: p[0], z: p[1], y: p[2],
        u: side.from[0] + (side.to[0] - side.from[0]) * t,
        v: side.from[1] + (side.to[1] - side.from[1]) * t,
      });
    }
  }

  // each point has a flat place in the plan (px, pz), which decides how it is
  // joined up and painted, and the place it has ended up (x, y, z)
  // cloth has thickness: the flat lies just clear of the ground, the creases touch it
  const LIFT = 3;
  // the two square corners at the front lie right on the ground
  const points = hem.map((h, i) => ({ px: h.x, pz: h.z, x: h.x, y: i === 0 || i === 10 ? 0 : h.y + LIFT, z: h.z, u: h.u, v: h.v }));
  const add = (px, pz, x, y, z) => {
    const [u, v] = toCloth(px, pz, hem);
    points.push({ px, pz, x, y, z, u, v });
    return points.length - 1;
  };
  const feet = [], lip = [[], []];
  for (const fold of FOLDS) {
    const spine = [fold.from, ...fold.at, fold.to];
    const sides = [[], []];
    add(fold.from[0], fold.from[1], fold.from[0], 3 + LIFT, fold.from[1]);
    for (let i = 1; i <= fold.at.length; i++) {
      const [x, z, h, w, fall] = spine[i];
      const dx = spine[i + 1][0] - spine[i - 1][0], dz = spine[i + 1][1] - spine[i - 1][1];
      const l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l;
      const t = Math.abs(fall), side = Math.sign(fall) || 1;
      // across the fold: where in the flat, then lateral and height both
      // standing and fallen over
      [
        [-1.1, -1.12, 0, -1.1, 0],
        [-0.62, -0.62, 0.66, -0.36, 0.72],
        [0, 0.05, 1, 0.55, 1],
        [0.62, 0.68, 0.66, 1.34, 0.52],
        [1.1, 1.12, 0, 0.72, 0],
      ].forEach(([flat, a, ha, b, hb], k) => {
        const lat = (a + (b - a) * t) * w * side;
        const y = ha ? LIFT + (ha + (hb - ha) * t) * h : LIFT + 2.5;
        const id = add(x + nx * flat * w * side, z + nz * flat * w * side, x + nx * lat, y, z + nz * lat);
        if (k === 0) sides[0].push(id);
        if (k === 4) sides[1].push(id);
        if (fold === FOLDS[0] && k >= 3) lip[k - 3].push(id);
      });
    }
    add(fold.to[0], fold.to[1], fold.to[0], 3 + LIFT, fold.to[1]);
    feet.push(...sides);
  }
  for (const [x, z, y] of FLATS) add(x, z, x, y + LIFT, z);

  const idx = [];
  for (const [a, b, c] of delaunay(points.map((p) => [p.px, p.pz]))) {
    const A = points[a], B = points[b], C = points[c];
    if (!inside((A.px + B.px + C.px) / 3, (A.pz + B.pz + C.pz) / 3, hem)) continue;
    const up = (B.pz - A.pz) * (C.px - A.px) - (B.px - A.px) * (C.pz - A.pz);
    idx.push(a, ...(up > 0 ? [b, c] : [c, b]));
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(points.flatMap((p) => [p.x / 1000, p.y / 1000, p.z / 1000]), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(points.flatMap((p) => [p.u / SPAN + 0.5, 0.5 - p.v / SPAN]), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // where a fold meets the flat the cloth turns over softly, so the normals
  // there lean mostly upward and the flat stays evenly lit
  const nrm = g.attributes.normal, up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3();
  for (const id of feet.flat()) {
    v.fromBufferAttribute(nrm, id).lerp(up, 0.5).normalize();
    nrm.setXYZ(id, v.x, v.y, v.z);
  }
  return { g, points, idx, hem, feet, lip };
}

// ---------- paint ----------

function rand(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function valueNoise(seed, cells) {
  const r = rand(seed), m = cells + 2;
  const grid = Float32Array.from({ length: m * m }, r);
  return (px, py) => {
    const x = Math.min(Math.max(px / N, 0), 0.999) * cells;
    const y = Math.min(Math.max(py / N, 0), 0.999) * cells;
    const i = x | 0, j = y | 0;
    let fx = x - i, fy = y - j;
    fx = fx * fx * (3 - 2 * fx);
    fy = fy * fy * (3 - 2 * fy);
    const g = (a, b) => grid[b * m + a];
    return (g(i, j) * (1 - fx) + g(i + 1, j) * fx) * (1 - fy)
      + (g(i, j + 1) * (1 - fx) + g(i + 1, j + 1) * fx) * fy;
  };
}

const PX = (u, v) => [(u / SPAN + 0.5) * N, (v / SPAN + 0.5) * N];
const smooth = (a, b, x) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};

// the height of the cloth (mm) at every texel, so dirt and sun fall where they should
function heightMap({ points, idx }) {
  const H = new Float32Array(N * N).fill(3);
  for (let t = 0; t < idx.length; t += 3) {
    const v = [points[idx[t]], points[idx[t + 1]], points[idx[t + 2]]];
    const [a, b, c] = v.map((p) => PX(p.u, p.v));
    const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    const x0 = Math.floor(Math.min(a[0], b[0], c[0])), x1 = Math.ceil(Math.max(a[0], b[0], c[0]));
    const y0 = Math.floor(Math.min(a[1], b[1], c[1])), y1 = Math.ceil(Math.max(a[1], b[1], c[1]));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const l1 = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / den;
        const l2 = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / den;
        const l3 = 1 - l1 - l2;
        if (l1 < -0.01 || l2 < -0.01 || l3 < -0.01) continue;
        H[y * N + x] = l1 * v[0].y + l2 * v[1].y + l3 * v[2].y;
      }
    }
  }
  return H;
}

// a soft mask drawn in white on a clear canvas, returned as its alpha
function mask(blur, draw) {
  const c = document.createElement("canvas");
  c.width = c.height = N;
  const m = c.getContext("2d", { willReadFrequently: true });
  m.filter = `blur(${blur}px)`;
  m.strokeStyle = m.fillStyle = "#fff";
  m.lineCap = m.lineJoin = "round";
  draw(m);
  return m.getImageData(0, 0, N, N).data;
}

// a greasy hand wiped across: a soft lumpy patch, dragged out by the fingers
function hand(m, r, [cx, cy], angle) {
  m.save();
  m.translate(cx, cy);
  m.rotate(angle);
  for (let i = 0; i < 11; i++) {
    m.globalAlpha = 0.55 + r() * 0.4;
    m.beginPath();
    m.ellipse(-66 + (r() - 0.5) * 48, (r() - 0.5) * 86, 22 + r() * 22, 16 + r() * 18, r() * 3, 0, Math.PI * 2);
    m.fill();
  }
  for (let f = 0; f < 4; f++) {
    const y = -48 + f * 31 + (r() - 0.5) * 12;
    const reach = [155, 215, 195, 120][f] + r() * 30;
    const g = m.createLinearGradient(-50, 0, reach, 0);
    g.addColorStop(0, "rgba(255,255,255,0.9)");
    g.addColorStop(0.4, "rgba(255,255,255,0.75)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    m.globalAlpha = 0.9;
    m.strokeStyle = g;
    for (const [shift, width] of [[0, 17], [14, 6]]) {
      m.lineWidth = width + r() * 6;
      m.beginPath();
      m.moveTo(-55, y * 0.8 + shift);
      m.quadraticCurveTo(reach * 0.4, y + shift - 8, reach - shift * 2, y * 1.1 + shift + 30);
      m.stroke();
    }
  }
  m.restore();
}

function paint(sheet) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = N;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const r = rand(41);
  const cloth = (x, z) => PX(...toCloth(x, z, sheet.hem));

  const [x0, y0] = PX(-210, -195);
  const [x1, y1] = PX(210, 195);

  // faded workshop blue-grey: reads about #5f6b78 once lit
  ctx.fillStyle = "rgb(67,81,97)";
  ctx.fillRect(0, 0, N, N);

  // hem: a doubled band with a soft step and a row of stitches
  const BAND = 30;
  const side = (ax, ay, bx, by, nx, ny) => {
    const len = Math.hypot(bx - ax, by - ay), tx = (bx - ax) / len, ty = (by - ay) / len;
    ctx.save();
    ctx.transform(tx, ty, nx, ny, ax, ay); // x along the edge, y inwards
    ctx.fillStyle = "rgba(20,26,36,0.16)";
    ctx.fillRect(0, 0, len, BAND);
    const lip = ctx.createLinearGradient(0, BAND - 7, 0, BAND + 9);
    lip.addColorStop(0, "rgba(160,170,180,0)");
    lip.addColorStop(0.35, "rgba(160,170,180,0.4)");
    lip.addColorStop(0.5, "rgba(22,27,36,0.6)");
    lip.addColorStop(1, "rgba(22,27,36,0)");
    ctx.fillStyle = lip;
    ctx.fillRect(0, BAND - 7, len, 16);
    for (let x = 8; x < len - 8; x += 17 + r() * 3) {
      const y = BAND - 11 + (r() - 0.5) * 2.4;
      ctx.fillStyle = "rgba(24,28,36,0.6)";
      ctx.fillRect(x, y + 4, 11, 3);
      ctx.fillStyle = `rgba(218,204,170,${0.75 + r() * 0.25})`; // cream thread
      ctx.fillRect(x, y, 10 + r() * 2, 5);
    }
    ctx.restore();
  };
  side(x0, y1, x1, y1, 0, -1); // front
  side(x1, y0, x1, y1, -1, 0); // right
  side(x0, y0, x1, y0, 0, 1); // back

  const img = ctx.getImageData(0, 0, N, N);
  const d = img.data;
  const H = heightMap(sheet);

  // the shade where each fold meets the flat
  const shade = mask(17, (m) => {
    m.lineWidth = 22;
    for (const line of sheet.feet) {
      m.beginPath();
      line.forEach((id, i) => {
        const p = PX(sheet.points[id].u, sheet.points[id].v);
        if (i) m.lineTo(...p);
        else m.moveTo(...p);
      });
      m.stroke();
    }
  });
  // the two creases carry on to their corners: a shade and a lit side
  const creases = [[[-52, 16], [-88, 63], [-112, 91], [-146, 122]], [[-20, -52], [40, -76], [78, -92], [126, -114]]];
  const creaseLine = (shift) => (m) => {
    m.lineWidth = 17;
    for (const line of creases) {
      m.beginPath();
      line.forEach(([x, z], i) => {
        const p = cloth(x, z);
        const q = [p[0] + shift, p[1] + shift];
        if (i) m.lineTo(...q);
        else m.moveTo(...q);
      });
      m.stroke();
    }
  };
  const lit = mask(8, creaseLine(0)), dark = mask(9, creaseLine(19));
  const under = mask(6, (m) => {
    const [edge, foot] = sheet.lip.map((ids) => ids.map((id) => PX(sheet.points[id].u, sheet.points[id].v)));
    m.beginPath();
    for (const p of edge) m.lineTo(p[0], p[1]);
    for (const p of foot.reverse()) m.lineTo(p[0], p[1]);
    m.fill();
  });
  const wrinkles = [[-62, -44, -46, -14], [-34, -34, -10, -2], [8, -28, 22, 8], [40, -20, 66, 0]];
  const wrinkleLine = (shift) => (m) => {
    m.lineWidth = 9;
    for (const [ax, az, bx, bz] of wrinkles) {
      const a = cloth(ax, az), b = cloth(bx, bz);
      m.beginPath();
      m.moveTo(a[0] + shift, a[1]);
      m.quadraticCurveTo((a[0] + b[0]) / 2 + 14 + shift, (a[1] + b[1]) / 2, b[0] + shift, b[1]);
      m.stroke();
    }
  };
  const ridge = mask(5, wrinkleLine(0)), groove = mask(5, wrinkleLine(11));
  const grease = mask(7, (m) => {
    hand(m, r, cloth(82, 80), -2.5); // front right
    hand(m, r, cloth(-102, 22), 0.55); // left, beside the crease
    hand(m, r, cloth(104, -40), -0.3); // back right
  });

  const slow = valueNoise(3, 9), mid = valueNoise(5, 28), fine = valueNoise(9, 90), blot = valueNoise(21, 46);
  const warp = valueNoise(31, 300);
  const threads = Array.from({ length: 512 }, () => (r() - 0.5) * 11);
  const mix = (i, rgb, a) => {
    d[i] += (rgb[0] - d[i]) * a;
    d[i + 1] += (rgb[1] - d[i + 1]) * a;
    d[i + 2] += (rgb[2] - d[i + 2]) * a;
  };
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const p = y * N + x, i = p * 4;
      const h = H[p];
      // woven grain: threads over and under, each a shade of its own
      const over = ((x >> 2) + (y >> 2)) & 1;
      const weave = over ? ((x & 3) === 0 ? -13 : 7) : ((y & 3) === 0 ? -13 : 7);
      const yarn = over ? threads[x >> 2] : threads[256 + (y >> 2)];
      const k = weave * (0.6 + warp(x, y) * 0.8) + yarn + (slow(x, y) - 0.5) * 16 + (r() - 0.5) * 8;
      d[i] += k * 0.92;
      d[i + 1] += k;
      d[i + 2] += k * 1.06;
      mix(i, [28, 33, 44], (shade[i + 3] / 255) * 0.34);
      // sun-paled fold tops
      const sun = smooth(14, 46, h + (mid(x, y) - 0.5) * 16 + (fine(x, y) - 0.5) * 7);
      mix(i, [138 + k, 141 + k, 138 + k], sun * 0.6); // paler and dustier
      mix(i, [142 + k, 146 + k, 146 + k], (lit[i + 3] / 255) * 0.4);
      mix(i, [28, 33, 44], (dark[i + 3] / 255) * 0.36);
      mix(i, [24, 28, 38], (under[i + 3] / 255) * 0.42);
      mix(i, [150 + k, 154 + k, 154 + k], (ridge[i + 3] / 255) * 0.22);
      mix(i, [28, 33, 44], (groove[i + 3] / 255) * 0.3);
      // dirt where it meets the ground, mostly round the outer parts
      const edge = Math.min(x - x0, x1 - x, y - y0, y1 - y);
      const low = 1 - smooth(3, 16, h);
      const outer = 1 - smooth(40, 170, edge + (mid(x, y) - 0.5) * 150 + (fine(x, y) - 0.5) * 60);
      const patch = smooth(0.34, 0.74, slow(y, x) * 0.75 + mid(y, x) * 0.25);
      const dirt = low * outer * (0.3 + patch * 0.6) * (0.85 + fine(y, x) * 0.3);
      mix(i, [80, 69, 57], Math.min(dirt * 0.78, 0.78));
      // black-brown grease, mottled so the weave shows through
      const g = grease[i + 3] / 255;
      if (g > 0) {
        const a = Math.min(g * (0.6 + blot(x, y) * 0.55 + (fine(x, y) - 0.5) * 0.35), 1) * 0.86;
        mix(i, [36 + k * 0.7, 28 + k * 0.6, 23 + k * 0.5], Math.max(a, 0));
      }
    }
  }
  ctx.putImageData(img, 0, 0);

  // torn left edge: pale frayed fibres, then cut away with loose threads
  const tear = [
    [0, 5], [0.11, 16], [0.2, 12], [0.23, 30], [0.27, 16], [0.4, 24], [0.5, 50],
    [0.57, 30], [0.68, 14], [0.72, 32], [0.76, 18], [0.9, 12], [1, 8],
  ];
  const depth = (t) => {
    let j = 1;
    while (j < tear.length - 1 && tear[j][0] < t) j++;
    const [a, da] = tear[j - 1], [b, db] = tear[j];
    return da + (db - da) * Math.min(Math.max((t - a) / (b - a), 0), 1);
  };
  const jag = [];
  for (let y = y0 - 4; y <= y1 + 4; y += 5) {
    jag.push([x0 + depth((y - y0) / (y1 - y0)) + (r() - 0.5) * 6, y]);
  }
  // fibres showing in the torn edge
  for (const [x, y] of jag) {
    for (let n = 0; n < 3; n++) {
      ctx.fillStyle = `rgba(${r() < 0.5 ? "146,152,156" : "112,121,132"},${0.3 + r() * 0.4})`;
      ctx.fillRect(x - 2, y + r() * 6 - 3, 6 + r() * 20, 2 + r() * 1.5);
    }
  }
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  ctx.fillStyle = "#000";
  ctx.beginPath();
  ctx.moveTo(0, jag[0][1]);
  for (const [x, y] of jag) ctx.lineTo(x, y);
  ctx.lineTo(0, jag[jag.length - 1][1]);
  ctx.fill();
  ctx.restore();
  ctx.lineCap = "round";
  for (let n = 0; n < 46; n++) {
    const [x, y] = jag[2 + Math.floor(r() * (jag.length - 4))];
    const len = Math.min(8 + r() * r() * 34, x - x0 + 4);
    ctx.strokeStyle = r() < 0.6 ? "rgb(96,108,122)" : "rgb(138,144,150)";
    ctx.lineWidth = 3 + r() * 2;
    ctx.beginPath();
    ctx.moveTo(x + 3, y);
    ctx.quadraticCurveTo(x - len * 0.5, y + (r() - 0.5) * 10, x - len, y + (r() - 0.5) * 18);
    ctx.stroke();
  }

  // one small frayed hole near the front, darker threads round and across it
  const [hx, hy] = cloth(-22, 88);
  const lip = ctx.createRadialGradient(hx, hy, 8, hx, hy, 36);
  lip.addColorStop(0, "rgba(22,27,36,0.85)");
  lip.addColorStop(1, "rgba(22,27,36,0)");
  ctx.fillStyle = lip;
  ctx.fillRect(hx - 36, hy - 36, 72, 72);
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  ctx.fillStyle = "#000";
  ctx.beginPath();
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2, m = 11.5 * (0.65 + r() * 0.6);
    ctx.lineTo(hx + Math.cos(a) * m * 1.35, hy + Math.sin(a) * m * 0.85);
  }
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "rgb(36,42,54)";
  ctx.lineWidth = 3.5;
  for (const [ax, ay, bx, by] of [[-19, -5, 18, -2], [-4, -13, 1, 12], [6, -12, 10, 1], [-17, 5, 15, 6], [-10, -11, -6, 0]]) {
    ctx.beginPath();
    ctx.moveTo(hx + ax, hy + ay);
    ctx.lineTo(hx + bx, hy + by);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  const sheet = buildSheet();
  const mat = new THREE.MeshStandardMaterial({
    map: paint(sheet),
    roughness: 0.95,
    metalness: 0,
    side: THREE.DoubleSide,
    alphaTest: 0.5,
  });
  const mesh = new THREE.Mesh(sheet.g, mat);
  mesh.name = "rag";
  const group = new THREE.Group();
  group.name = "cloth rag";
  group.add(mesh);
  return group;
}
