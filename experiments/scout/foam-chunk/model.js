// Foam chunk: a piece torn from a couch cushion, 170 x 85 x 130 mm.
// Two flat factory faces (top and front) meet in one straight edge; the rest is torn.
import * as THREE from "three";

const MM = 0.001;

// ---------- shape (millimetres) ----------
// Outline seen from above, from the front-right corner round the torn sides
// to the front-left corner. The straight run back to the start is the front face.
const OUTLINE = [
  [83, 65],
  [85, 47], [65, 39], [52, 22], [53, 2], [67, -14], [85, -23],   // the deep scoop
  [84, -43], [71, -57], [54, -65], [34, -56], [15, -53], [-3, -64],
  [-23, -65], [-39, -54], [-57, -56], [-72, -60], [-81, -47],
  [-73, -28], [-74, -6], [-85, 11], [-75, 29], [-77, 48],
  [-83, 65],
];
const HEIGHT = [0, 21, 60, 85];
// how far each level is drawn in: rounds the shoulder and the foot
const INSET = [5, 0, 0.5, 7];
// small bumps, one row per level (mm, + is outwards)
const LUMP = [
  [0, -1, 1, 0, -1, 0, -2, 0, -1, -1, 1, -1, 0, -2, 0, -1, -2, -1, 0, -2, -1, 0, -1, 0],
  [0, 0, 0, -1, 0, -1, 0, -3, 0, 0, -3, 2, -1, 0, -2, 2, 0, -1, -2, 2, 0, -3, 2, 0],
  [0, -2, 1, 2, -2, -1, -1, 0, -2, -1, 2, -3, 0, -1, 3, -3, -1, 0, 2, -2, -1, -1, -2, 0],
  [0, -2, 0, 0, 2, 0, -3, 0, 0, -2, 0, 0, -1, 1, -1, 0, 1, -2, 0, 0, 1, -1, 0, 0],
];
// rise and fall of the two middle levels, so the bumps do not sit in rows
const SWAY = [0, 3, -4, -6, -2, 4, 7, 2, -5, -7, -1, 6, 8, 1, -6, -8, 0, 7, 5, -3, -7, -1, 5, 0];
// the front face's two torn side edges, bottom to top
const FRONT_RIGHT = [79, 85, 82, 75];
const FRONT_LEFT = [-78, -85, -83, -74];

function buildRings() {
  const n = OUTLINE.length;
  const rings = HEIGHT.map((h, l) => OUTLINE.map(([x, z], i) => {
    const y = h + (l === 1 ? SWAY[i] : l === 2 ? -SWAY[(i + 5) % n] * (i && i < n - 1 ? 1 : 0) : 0);
    if (i === 0) return { p: [FRONT_RIGHT[l], y, 65], cav: 0 };
    if (i === n - 1) return { p: [FRONT_LEFT[l], y, 65], cav: 0 };
    // inward direction, square to the outline
    const [ax, az] = OUTLINE[i - 1], [bx, bz] = OUTLINE[i + 1];
    let nx = -(bz - az), nz = bx - ax;
    const len = Math.hypot(nx, nz);
    nx /= len; nz /= len;
    if (nx * x + nz * z < 0) { nx = -nx; nz = -nz; }
    const deep = i >= 2 && i <= 5;
    // the deep scoop is a bowl: shallower at the foot and the top
    const bowl = deep ? [-8, -1, 2, -3][l] : 0;
    const out = LUMP[l][i] - INSET[l] - bowl;
    return {
      p: [Math.max(-85, Math.min(85, x + nx * out)), y, Math.max(-65, Math.min(65, z + nz * out))],
      cav: deep ? [0.4, 1, 0.8, 0.3][l] : 0,
    };
  }));
  const top = rings[HEIGHT.length - 1], was = top.map((q) => q.p.slice());
  for (let i = 1; i < n - 1; i++) for (const k of [0, 2]) {
    top[i].p[k] = was[i][k] * 0.6 + (was[i - 1][k] + was[i + 1][k]) * 0.2;
  }
  return rings;
}

// ear clipping for a flat outline given anticlockwise, always taking the fattest ear
function triangulate(pts) {
  const left = pts.map((_, i) => i), out = [];
  const cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const ang = (a, b, c) => Math.abs(Math.atan2(cr(a, b, c), (b[0] - a[0]) * (c[0] - a[0]) + (b[1] - a[1]) * (c[1] - a[1])));
  while (left.length > 3) {
    let best = -1, score = -1;
    for (let k = 0; k < left.length; k++) {
      const ids = [left[(k + left.length - 1) % left.length], left[k], left[(k + 1) % left.length]];
      const [a, b, c] = ids.map((i) => pts[i]);
      if (cr(a, b, c) <= 0) continue;
      if (left.some((i) => !ids.includes(i) && cr(a, b, pts[i]) >= 0 && cr(b, c, pts[i]) >= 0 && cr(c, a, pts[i]) >= 0)) continue;
      const s = Math.min(ang(a, b, c), ang(b, c, a), ang(c, a, b));
      if (s > score) { score = s; best = k; }
    }
    if (best < 0) break;
    out.push([left[(best + left.length - 1) % left.length], left[best], left[(best + 1) % left.length]]);
    left.splice(best, 1);
  }
  out.push([left[0], left[1], left[2]]);
  return out;
}

function buildFaces() {
  const R = buildRings();
  const n = OUTLINE.length, last = HEIGHT.length - 1;
  const faces = [];
  const tri = (v, group, chart, uv) => faces.push({ v, group, chart, uv });
  const flatFace = (pts, flat, group, chart, uvOf, flip) => {
    for (const t of triangulate(flat)) {
      const v = (flip ? [t[0], t[2], t[1]] : t).map((i) => pts[i]);
      tri(v, group, chart, v.map(uvOf));
    }
  };

  // factory faces
  flatFace(R[last], R[last].map((q) => [q.p[0], -q.p[2]]), "top", "top", (q) => [q.p[0], q.p[2]]);
  const front = [...R.map((r) => r[0]), ...R.map((r) => r[n - 1]).reverse()];
  flatFace(front, front.map((q) => [q.p[0], q.p[1]]), "front", "front", (q) => [q.p[0], -q.p[1]]);
  // the flat foot it rests on
  flatFace(R[0], R[0].map((q) => [q.p[0], -q.p[2]]), "base", "base", (q) => [q.p[0] * 0.4, q.p[2] * 0.4], true);

  // torn sides, unwrapped as two long strips
  const u = [0];
  for (let i = 1; i < n; i++) u[i] = u[i - 1] + Math.hypot(R[1][i].p[0] - R[1][i - 1].p[0], R[1][i].p[2] - R[1][i - 1].p[2]);
  const dist = (a, b) => Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]);
  for (let l = 0; l < last; l++) {
    for (let i = 0; i < n - 1; i++) {
      const A = { q: R[l][i], uv: [u[i], -R[l][i].p[1]] }, B = { q: R[l][i + 1], uv: [u[i + 1], -R[l][i + 1].p[1]] };
      const C = { q: R[l + 1][i + 1], uv: [u[i + 1], -R[l + 1][i + 1].p[1]] }, D = { q: R[l + 1][i], uv: [u[i], -R[l + 1][i].p[1]] };
      const two = dist(A.q, C.q) <= dist(B.q, D.q) ? [[A, B, C], [A, C, D]] : [[A, B, D], [B, C, D]];
      for (const t of two) tri(t.map((c) => c.q), "torn", i < 11 ? "sideA" : "sideB", t.map((c) => c.uv));
    }
  }
  return faces;
}

// ---------- unwrap: pack the charts into one square ----------
function pack(faces, size) {
  const charts = {};
  for (const f of faces) {
    const c = (charts[f.chart] ||= { minU: 1e9, minV: 1e9, maxU: -1e9, maxV: -1e9 });
    for (const [u, v] of f.uv) {
      c.minU = Math.min(c.minU, u); c.maxU = Math.max(c.maxU, u);
      c.minV = Math.min(c.minV, v); c.maxV = Math.max(c.maxV, v);
    }
  }
  const list = Object.values(charts).sort((a, b) => (b.maxV - b.minV) - (a.maxV - a.minV));
  const PAD = 5;
  const fits = (s) => {
    const shelves = [];
    let top = 0;
    for (const c of list) {
      const w = (c.maxU - c.minU) * s + PAD * 2, h = (c.maxV - c.minV) * s + PAD * 2;
      if (w > size) return false;
      let sh = shelves.find((q) => q.x + w <= size && h <= q.h);
      if (!sh) { sh = { x: 0, y: top, h }; shelves.push(sh); top += h; }
      c.x = sh.x + PAD; c.y = sh.y + PAD; sh.x += w;
    }
    return top <= size;
  };
  let s = 3;
  while (s > 0.3 && !fits(s)) s -= 0.01;
  fits(s);
  for (const f of faces) {
    const c = charts[f.chart];
    f.px = f.uv.map(([u, v]) => [c.x + (u - c.minU) * s, c.y + (v - c.minV) * s]);
  }
  return s; // pixels per millimetre
}

// ---------- paint ----------
function hash(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return l(l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v),
           l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
const fbm = (x, y, z) => noise(x, y, z) * 0.55 + noise(x * 2.1 + 7, y * 2.1, z * 2.1) * 0.3 + noise(x * 4.3, y * 4.3 + 3, z * 4.3) * 0.15;
// distance to the nearest of one random point per cell: foam pores
function cells(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let best = 9, id = 0;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
    const a = xi + i, b = yi + j, c = zi + k;
    const dx = a + hash(a, b, c) - x, dy = b + hash(b, c, a) - y, dz = c + hash(c, a, b) - z;
    const d = dx * dx + dy * dy + dz * dz;
    if (d < best) { best = d; id = hash(a + 11, b + 5, c + 2); }
  }
  return [Math.sqrt(best), id];
}
const sat = (t) => Math.max(0, Math.min(1, t));
const smooth = (a, b, t) => { const u = sat((t - a) / (b - a)); return u * u * (3 - 2 * u); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

// colour, and the height (mm) of the pores for the normal map
function surface(p, group, cav) {
  const [x, y, z] = p;
  const torn = group === "torn" || group === "base";
  const slow = fbm(x / 30, y / 30, z / 30) - 0.5;
  const grain = noise(x / 1.6, y / 1.6, z / 1.6) - 0.5;
  const w = (noise(x / 3, y / 3, z / 3) - 0.5) * 0.7;
  const [d, id] = cells(x / 2.1 + w, y / 2.1 - w, z / 2.1 + w);
  const pore = id > (torn ? 0.3 : 0.5) ? 1 - smooth(0.2, 0.65, d) : 0;

  let c;
  if (torn) {
    c = mix([211, 198, 157], [196, 178, 130], smooth(0.38, 0.68, fbm(x / 34, y / 34 + 9, z / 34)));
  } else {
    c = [188, 166, 114];
    // browner toward the outer edges, with no outline of its own
    const e = group === "top"
      ? Math.max(Math.abs(x) / 82, Math.abs(z - 4) / 62)
      : Math.max(Math.abs(x) / 82, Math.abs(y - 45) / 43);
    c = mix(c, [152, 122, 73], smooth(0.35, 1.12, e + (fbm(x / 22, y / 22, z / 22) - 0.5) * 0.7) * 0.85);
  }
  // the crisp factory edge, painted light on top and shaded just under it
  if (group === "top") c = mul(c, 1 + 0.1 * smooth(5, 0, 65 - z));
  if (group === "front") c = mul(c, 0.95 - 0.09 * smooth(9, 0, 85 - y));
  c = mul(c, 1 + slow * 0.13 + grain * 0.05 - pore * (torn ? 0.1 : 0.075));

  // a little old dust settled in the deep scoop
  if (cav > 0) c = mix(c, [166, 142, 98], cav * smooth(0.35, 0.75, fbm(x / 12, y / 12, z / 12)) * 0.4);

  // one damp stain soaking up from the foot, gone by about a third of the height
  const rise = 25 + (fbm(x / 34, 0.5, z / 34) - 0.5) * 24 + (noise(x / 8, y / 8, z / 8) - 0.5) * 7;
  const wet = smooth(rise + 7, rise - 13, y);
  const deep = smooth(rise, -4, y);
  c = mix(c, mix([122, 93, 55], [80, 63, 41], deep), wet * (0.82 + 0.13 * deep));
  // where it stopped and dried, a touch darker and uneven
  const tide = Math.max(0, 1 - Math.abs(y - rise + 2) / (4 + 5 * noise(x / 13, 3, z / 13)));
  c = mix(c, [118, 88, 50], tide * smooth(0.3, 0.75, noise(x / 21 + 8, y / 21, z / 21)) * 0.55);

  // pores, and on the torn sides a soft uneven surface
  let h = -pore * (torn ? 0.6 : 0.45) + grain * 0.12;
  if (group === "torn") {
    const [d2, id2] = cells(x / 6.5 + 5, y / 6.5, z / 6.5);
    h += (fbm(x / 13, y / 13, z / 13) - 0.5) * 3.2 - (id2 > 0.55 ? 1 - smooth(0.15, 0.75, d2) : 0) * 0.7;
  }
  return [c, h];
}

function paint(faces, size, scale) {
  const colour = new Uint8ClampedArray(size * size * 4);
  const height = new Float32Array(size * size);
  const done = new Uint8Array(size * size);
  for (const f of faces) {
    const [[ax, ay], [bx, by], [cx, cy]] = f.px;
    const den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(den) < 1e-6) continue;
    for (let y = Math.floor(Math.min(ay, by, cy)); y <= Math.ceil(Math.max(ay, by, cy)); y++) {
      for (let x = Math.floor(Math.min(ax, bx, cx)); x <= Math.ceil(Math.max(ax, bx, cx)); x++) {
        const px = x + 0.5, py = y + 0.5;
        const l1 = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / den;
        const l2 = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / den;
        const l3 = 1 - l1 - l2;
        if (l1 < -0.002 || l2 < -0.002 || l3 < -0.002) continue;
        if (x < 0 || y < 0 || x >= size || y >= size) continue;
        const [A, B, C] = f.v;
        const p = [0, 1, 2].map((i) => A.p[i] * l1 + B.p[i] * l2 + C.p[i] * l3);
        const [col, h] = surface(p, f.group, A.cav * l1 + B.cav * l2 + C.cav * l3);
        const i = y * size + x;
        colour.set([col[0], col[1], col[2], 255], i * 4);
        height[i] = h;
        done[i] = 1;
      }
    }
  }
  // bleed the edges outwards so no seams show
  for (let pass = 0; pass < 6; pass++) {
    const prev = done.slice();
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const i = y * size + x;
      if (prev[i]) continue;
      for (const j of [i - 1, i + 1, i - size, i + size]) {
        if (j >= 0 && j < size * size && prev[j]) {
          colour.copyWithin(i * 4, j * 4, j * 4 + 4);
          height[i] = height[j];
          done[i] = 1;
          break;
        }
      }
    }
  }
  for (let i = 0; i < size * size; i++) if (!done[i]) colour.set([188, 166, 114, 255], i * 4);

  // slopes of the height, per millimetre, become the normal map
  const normal = new Uint8ClampedArray(size * size * 4);
  const at = (x, y) => height[Math.max(0, Math.min(size - 1, y)) * size + Math.max(0, Math.min(size - 1, x))];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const nx = -(at(x + 1, y) - at(x - 1, y)) * scale * 0.5;
    const ny = (at(x, y + 1) - at(x, y - 1)) * scale * 0.5;
    const l = Math.hypot(nx, ny, 1);
    normal.set([127.5 + (nx / l) * 127.5, 127.5 + (ny / l) * 127.5, 127.5 + 127.5 / l, 255], (y * size + x) * 4);
  }

  return [colour, normal].map((data) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const g = canvas.getContext("2d");
    const img = g.createImageData(size, size);
    img.data.set(data);
    g.putImageData(img, 0, 0);
    return canvas;
  });
}

// ---------- assemble ----------
// Factory faces and the foot stay flat; the torn sides are smooth all over.
function normals(faces) {
  const sum = new Map();
  const face = faces.map((f) => {
    const p = f.v.map((q) => new THREE.Vector3(...q.p));
    const n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).normalize();
    if (f.group === "torn") f.v.forEach((q, j) => {
      const angle = p[(j + 1) % 3].clone().sub(p[j]).angleTo(p[(j + 2) % 3].clone().sub(p[j]));
      if (!sum.has(q)) sum.set(q, new THREE.Vector3());
      sum.get(q).addScaledVector(n, angle);
    });
    return n;
  });
  // round the shoulder where the torn sides meet the top face
  for (const [q, v] of sum) {
    v.normalize();
    if (q.p[1] > 84) v.add(new THREE.Vector3(0, 0.45, 0)).normalize();
  }
  return faces.map((f, i) => f.v.map((q) => (f.group === "torn" ? sum.get(q) : face[i])));
}

export default function make() {
  const SIZE = 512;
  const faces = buildFaces();
  const scale = pack(faces, SIZE);
  const nrm = normals(faces);

  const pos = [], nor = [], uv = [];
  faces.forEach((f, i) => f.v.forEach((q, j) => {
    pos.push(q.p[0] * MM, q.p[1] * MM, q.p[2] * MM);
    nor.push(nrm[i][j].x, nrm[i][j].y, nrm[i][j].z);
    uv.push(f.px[j][0] / SIZE, 1 - f.px[j][1] / SIZE);
  }));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));

  const [colour, bumps] = paint(faces, SIZE, scale);
  const map = new THREE.CanvasTexture(colour);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(bumps);
  normalMap.anisotropy = 8;

  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.96, metalness: 0 }));
  mesh.name = "foam chunk";
  const group = new THREE.Group();
  group.name = "foam chunk";
  group.add(mesh);
  return group;
}
