import * as THREE from "three";

// A foam puzzle floor tile with a cut-out letter B. Built in millimetres.
const T = 12;                 // thickness
const HALF = 135, TOOTH = 20; // body half-width and tooth depth: 310 across the teeth
const TEX = 512;
const S = 432 / 316;          // texture pixels per mm on the top face
const V2 = (x, y) => new THREE.Vector2(x, y);
const px = (x) => (x + 158) * S, pz = (z) => (z + 158) * S;

/* ---------- plan shapes ---------- */

// Outline, anticlockwise seen from above: front, right, back, left. Three square
// teeth a side, all one size. Each side also gets two points on its curled half.
function outline() {
  const dirs = [[1, 0, 0, 1], [0, -1, 1, 0], [-1, 0, 0, -1], [0, 1, -1, 0]];
  const pts = [], at = {};
  dirs.forEach(([dx, dz, nx, nz], k) => {
    const add = (t, o) => {
      at[k + ":" + t + ":" + o] = pts.length;
      pts.push({ x: dx * t + nx * (HALF + o), z: dz * t + nz * (HALF + o) });
    };
    const side = k % 2 ? 1 : -1; // which end of this side belongs to a curled corner
    add(-112, 0); add(-112, TOOTH);
    if (side < 0) add(-90, TOOTH);
    add(-68, TOOTH); add(-68, 0);
    if (side < 0) add(-45, 0);
    add(-22, 0); add(-22, TOOTH); add(22, TOOTH); add(22, 0);
    if (side > 0) add(45, 0);
    add(68, 0); add(68, TOOTH);
    if (side > 0) add(90, TOOTH);
    add(112, TOOTH); add(112, 0);
    add(HALF, 0); // corner
  });
  return { pts, at };
}

// Front-right corner torn away (x, z), from the front edge round to the right edge:
// one soft bite, a little ragged.
const TEAR = [
  [80, 155], [83.3, 143.3], [83.9, 130.9], [92.8, 123.8], [95.6, 115.6],
  [106.6, 110.6], [117.4, 105.4], [120.9, 94.9], [135, 91], [143.3, 82.3], [155, 79],
];

// Letter B, local x right and y up (up is world -Z).
const B = [
  [-55, -85], [14, -85], [35, -81], [51, -71], [61, -57], [63, -40], [58, -22], [47, -8],
  [31, 5], [45, 19], [53, 37], [52, 56], [43, 72], [29, 81], [12, 85], [-55, 85],
];
const counter = (y0, y1, x1) => { // a rounded D, eight points
  const r = (y1 - y0) / 2, cy = y0 + r, cx = x1 - r, pts = [[-23, y0]];
  for (let i = 0; i <= 5; i++) {
    const a = -Math.PI / 2 + Math.PI * i / 5;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  pts.push([-23, y1]);
  return pts;
};
const COUNTERS = [counter(28, 59, 24), counter(-58, -21, 33)];

function offsetPoly(p, d) { // grow an anticlockwise polygon
  return p.map((c, i) => {
    const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length];
    const n = (u, v) => { const x = v[1] - u[1], y = u[0] - v[0], l = Math.hypot(x, y); return [x / l, y / l]; };
    const n1 = n(a, c), n2 = n(c, b), k = d / (1 + n1[0] * n2[0] + n1[1] * n2[1]);
    return [c[0] + (n1[0] + n2[0]) * k, c[1] + (n1[1] + n2[1]) * k];
  });
}
const HOLE = offsetPoly(B, 3.8);

/* ---------- curl of two corners ---------- */

// Lines of constant distance toward the corner: five even strips, one smooth roll.
const FOLD = [157, 180, 203, 223, 245].map((v) => v / Math.SQRT2);
const CURLS = [{ sx: 1, sz: -1, R: 80 }, { sx: -1, sz: 1, R: 101 }]; // back-right, front-left

// A point of the flat tile at height y, rolled up round a cylinder lying across the corner.
function roll(x, z, y, flat) {
  if (!flat) for (const c of CURLS) {
    if (c.sx * x < 0 || c.sz * z < 0) continue;
    const du = (c.sx * x + c.sz * z) / Math.SQRT2 - FOLD[0];
    if (du <= 0.01) continue;
    const a = du / c.R, sin = Math.sin(a), cos = Math.cos(a);
    const d = c.R * sin - du - y * sin, ux = c.sx / Math.SQRT2, uz = c.sz / Math.SQRT2;
    return { p: [x + ux * d, c.R * (1 - cos) + y * cos, z + uz * d], n: [-ux * sin, cos, -uz * sin] };
  }
  return { p: [x, y, z], n: [0, 1, 0] };
}

/* ---------- textures ---------- */

function hash(x, y, s = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s + 11, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, s = 0) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const a = fx * fx * (3 - 2 * fx), b = fy * fy * (3 - 2 * fy);
  const l = (p, q, t) => p + (q - p) * t;
  return l(l(hash(i, j, s), hash(i + 1, j, s), a), l(hash(i, j + 1, s), hash(i + 1, j + 1, s), a), b);
}
function pebble(x, y) { // raised moulded pebbles: 0 in the grooves, 1 on top
  const i = Math.floor(x), j = Math.floor(y);
  let d1 = 9, d2 = 9;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const d = Math.hypot(i + a + 0.15 + 0.7 * hash(i + a, j + b, 1) - x, j + b + 0.15 + 0.7 * hash(i + a, j + b, 2) - y);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return Math.min(1, (d2 - d1) / 0.4);
}
const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const scale = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

function inside(p, x, y) {
  let r = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r;
  return r;
}
function edgeDist(p, x, y) { // distance to polygon edge and the outward direction there
  let best = 1e9, nx = 0, ny = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, ay] = p[j], [bx, by] = p[i], ex = bx - ax, ey = by - ay;
    const t = clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey));
    const d = Math.hypot(x - ax - ex * t, y - ay - ey * t);
    if (d < best) { best = d; const l = Math.hypot(ex, ey); nx = ey / l; ny = -ex / l; }
  }
  return { d: best, nx, ny };
}

const GREEN = [90, 104, 82], OCHRE = [138, 120, 84], PALE = [134, 142, 118], DIRT = [76, 72, 63];

function grain(c, i, j, x, z) {
  const k = 1 + (hash(i >> 1, j >> 1, 5) - 0.5) * 0.07 + (hash(i, j, 6) - 0.5) * 0.04
    + (noise(x / 55, z / 55, 7) - 0.5) * 0.11 + (noise(x / 19, z / 19, 8) - 0.5) * 0.05;
  return scale(c, k);
}

function textures(planTile) {
  const make = () => { const c = document.createElement("canvas"); c.width = c.height = TEX; return c; };
  const col = make(), nor = make();
  const cg = col.getContext("2d"), ng = nor.getContext("2d");
  const img = cg.createImageData(TEX, TEX), nim = ng.createImageData(TEX, TEX);
  const height = new Float32Array(TEX * TEX);
  const put = (i, j, c) => {
    const o = (j * TEX + i) * 4;
    img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
  };
  const sunAt = (x, z) => smooth(175, 45, Math.hypot(x + 141, z + 141) + (noise(x / 30, z / 30, 20) - 0.5) * 55);
  const dirtAt = (x, z, from = 52, to = 148) => smooth(from, to, z + 6 + (noise(x / 38, z / 38, 30) - 0.5) * 55 + (noise(x / 11, z / 11, 31) - 0.5) * 22);

  for (let j = 0; j < TEX; j++) for (let i = 0; i < TEX; i++) put(i, j, GREEN);

  // top face
  for (let j = 0; j < 432; j++) for (let i = 0; i < 432; i++) {
    const x = (i + 0.5) / S - 158, z = (j + 0.5) / S - 158, ly = -z;
    const letter = inside(HOLE, x, ly) && edgeDist(B, x, ly).d < 2.5 || inside(B, x, ly);
    const counter = letter && COUNTERS.find((q) => inside(q, x, ly));
    let c = letter && !counter ? OCHRE : GREEN;
    const peb = pebble(x / 4.6 + (noise(x / 9, z / 9, 3) - 0.5) * 0.6, z / 4.6 + (noise(x / 9, z / 9, 4) - 0.5) * 0.6);
    let h = peb * 0.28;
    c = scale(c, 0.978 + peb * 0.03);

    const sun = sunAt(x, z);
    c = mix(c, letter && !counter ? [150, 140, 108] : PALE, sun * 0.72);

    // edges of the die cut: a thin soft light rim
    if (letter) {
      const e = edgeDist(B, x, ly);
      if (!counter) c = mix(c, [174, 154, 108], smooth(3.2, 0.5, e.d) * 0.3);
      for (const q of COUNTERS) {
        const f = edgeDist(q, x, ly), inq = q === counter;
        const side = f.ny * 0.9 - f.nx * 0.45; // lit from the back-left
        if (f.d < 3.6) {
          const a = smooth(3.6, 0.3, f.d);
          if (inq) c = mix(c, side > 0 ? [38, 48, 36] : [124, 144, 114], a * Math.abs(side) * 0.75);
          else c = mix(c, side < 0 ? [70, 55, 28] : [180, 162, 116], a * 0.45);
          if (f.d < 0.9) c = mix(c, [52, 52, 34], 0.55);
        }
      }
    } else {
      const e = edgeDist(planTile, x, z);
      c = mix(c, [132, 152, 122], smooth(3.6, 0.5, e.d) * 0.22);
    }

    // ground-in dirt along the front side, deepest in the grooves
    const d = letter && !counter ? dirtAt(x, z, -25, 105) : dirtAt(x, z);
    if (d > 0) {
      const blot = 0.55 + noise(x / 16, z / 16, 32) * 0.6 + (noise(x / 4, z / 4, 33) - 0.5) * 0.5;
      const a = clamp(d * blot * (0.54 + (1 - peb) * 0.28 + (hash(i >> 1, j >> 1, 34) - 0.5) * 0.3));
      c = mix(c, DIRT, clamp(a * 0.95 + d * blot * 0.16));
    }

    // a soft shallow crescent pressed in: thick in the middle, thinning to two horns
    {
      const cx = 92, cz = -20, R = 28;
      const r = Math.hypot(x - cx, z - cz);
      let ang = Math.atan2(z - cz, x - cx) - 0.55; // middle of the arc: toward the front right
      ang = Math.atan2(Math.sin(ang), Math.cos(ang));
      const along = Math.abs(ang) / 1.6;
      if (along < 1) {
        const w = 12 * (1 - along * along) + 0.6;
        const q = (r - R) / w;
        if (Math.abs(q) < 1) {
          const bowl = (1 - q * q) ** 2 * smooth(1, 0.6, along);
          h = h * (1 - bowl * 0.7) - bowl * 2.8;
          c = mix(c, [44, 54, 40], bowl * 0.44);
        }
      }
    }

    // barely paler along the tear
    const t = edgeDist(TEAR, x, z);
    if (x > 70 && z > 70 && t.d < 6) c = mix(c, scale(GREEN, 1.16), smooth(6, 0, t.d + (noise(x / 5, z / 5, 40) - 0.5) * 4) * 0.45);

    put(i, j, grain(c, i, j, x, z));
    height[j * TEX + i] = h + (noise(i / 2.3, j / 2.3, 9) - 0.5) * 0.25;
  }

  // side walls: two rows, each half of the way round
  const per = planTile.reduce((s, p, i) => {
    const q = planTile[(i + 1) % planTile.length];
    s.push(s[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); return s;
  }, [0]);
  const total = per[per.length - 1];
  for (let row = 0; row < 2; row++) for (let j = 0; j < 24; j++) for (let i = 0; i < TEX; i++) {
    const s = ((i + 0.5) / TEX + row) * total / 2;
    let k = 0;
    while (k < planTile.length - 1 && per[k + 1] < s) k++;
    const p = planTile[k], q = planTile[(k + 1) % planTile.length], f = (s - per[k]) / (per[k + 1] - per[k]);
    const x = p[0] + (q[0] - p[0]) * f, z = p[1] + (q[1] - p[1]) * f;
    const down = (j - 2) / 20; // 0 at the top rim, 1 at the floor
    let c = scale(GREEN, 0.93);
    c = mix(c, PALE, sunAt(x, z) * 0.6);
    c = mix(c, [130, 148, 120], smooth(0.2, 0, down) * 0.3);
    const d = dirtAt(x, z) * 0.55 + smooth(0.6, 1.05, down) * 0.22;
    c = mix(c, DIRT, clamp(d * (0.6 + noise(s / 9, j / 5, 50) * 0.8)));
    put(i, 436 + row * 26 + j - 2, grain(c, i, row * 26 + j, s, j * 3));
  }

  // torn face: soft crumbly foam, barely paler than the top
  for (let j = 488; j < TEX; j++) for (let i = 0; i < 256; i++) {
    const n = (noise(i / 5, j / 4, 61) - 0.5) * 0.2 + (noise(i / 2.2, j / 2.2, 62) - 0.5) * 0.14;
    let c = scale(GREEN, 1.07 + n);
    c = mix(c, DIRT, smooth(498, 512, j) * 0.5);
    put(i, j, grain(c, i, j, i * 2, j * 2));
  }
  // cut faces of the letter and of its hole
  for (let j = 488; j < TEX; j++) for (let i = 256; i < TEX; i++) {
    const down = smooth(490, 510, j);
    let c = i < 384 ? mix([122, 100, 56], [94, 78, 46], down) : mix([66, 82, 62], [38, 45, 35], down);
    put(i, j, grain(c, i, j, i * 2, j * 2));
  }
  // undersides
  for (let j = 0; j < 160; j++) for (let i = 432; i < TEX; i++)
    put(i, j, grain(j < 80 ? scale(GREEN, 0.92) : scale(OCHRE, 0.85), i, j, i * 4, j * 4));

  for (let j = 0; j < TEX; j++) for (let i = 0; i < TEX; i++) {
    const o = j * TEX + i;
    let nx = 0, ny = 0;
    if (i > 0 && j > 0 && i < 431 && j < 431) {
      nx = -(height[o + 1] - height[o - 1]) * 0.5;
      ny = (height[o + TEX] - height[o - TEX]) * 0.5;
    }
    const l = Math.hypot(nx, ny, 1);
    nim.data[o * 4] = 127.5 + 127.5 * nx / l;
    nim.data[o * 4 + 1] = 127.5 + 127.5 * ny / l;
    nim.data[o * 4 + 2] = 127.5 + 127.5 / l;
    nim.data[o * 4 + 3] = 255;
  }
  cg.putImageData(img, 0, 0);
  ng.putImageData(nim, 0, 0);
  const map = new THREE.CanvasTexture(col);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(nor);
  normalMap.anisotropy = 8;
  return { map, normalMap };
}

/* ---------- geometry ---------- */

function builder() {
  const pos = [], nrm = [], uv = [];
  const vert = (v) => { pos.push(v.p[0] / 1000, v.p[1] / 1000, v.p[2] / 1000); nrm.push(...v.n); uv.push(v.t[0] / TEX, 1 - v.t[1] / TEX); };
  return {
    tri(a, b, c) { vert(a); vert(b); vert(c); },
    // wall quad from edge a->b (anticlockwise seen from above = faces outward)
    wall(a0, b0, b1, a1, ta, tb, na, nb) {
      const u = new THREE.Vector3(...b0).sub(new THREE.Vector3(...a0));
      const w = new THREE.Vector3(...a1).sub(new THREE.Vector3(...a0));
      const n = u.cross(w).normalize().toArray();
      const A = { p: a0, n: na || n, t: ta[1] }, Bv = { p: b0, n: nb || n, t: tb[1] };
      const C = { p: b1, n: nb || n, t: tb[0] }, D = { p: a1, n: na || n, t: ta[0] };
      this.tri(A, Bv, C); this.tri(A, C, D);
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      return g;
    },
  };
}

// Triangles (anticlockwise seen from above) of a polygon of {x,z} points with holes.
function fill(ring, holes = []) {
  const all = ring.concat(...holes);
  const v = (p) => V2(p.x, -p.z);
  return THREE.ShapeUtils.triangulateShape(ring.map(v), holes.map((h) => h.map(v))).map(([a, b, c]) => {
    const A = all[a], Bp = all[b], C = all[c];
    const area = (Bp.x - A.x) * (-C.z + A.z) - (C.x - A.x) * (-Bp.z + A.z);
    return area > 0 ? [A, Bp, C] : [A, C, Bp];
  });
}

export default function make() {
  const { pts, at } = outline();
  const I = (k, t, o = 0) => at[k + ":" + t + ":" + o];

  // cut away the torn corner: front tooth tip, corner, right tooth tip
  const tear = TEAR.map(([x, z], i) => ({ x, z, torn: i < TEAR.length - 1, inner: i > 0 && i < TEAR.length - 1 }));
  // the ring starts mid front edge, so neither curled corner wraps round the array
  const cut = pts.slice(0, I(0, 68, TOOTH) + 1).concat(tear, pts.slice(I(1, -68, TOOTH)));
  const start = cut.indexOf(pts[I(0, 22)]);
  const ring = cut.slice(start).concat(cut.slice(0, start));

  const planTile = ring.map((p) => [p.x, p.z]);
  const tex = textures(planTile);
  const mat = new THREE.MeshStandardMaterial({ map: tex.map, normalMap: tex.normalMap, roughness: 0.95, metalness: 0 });

  /* tile */
  const tile = builder();
  const idx = (p) => ring.indexOf(p);
  const span = (a, b) => ring.slice(a, b + 1);
  const bands = [], skip = new Set(), folds = [];
  for (const k of [1, 3]) { // the corner after the right side and after the left side
    const A = [[22, 0], [45, 0], [68, 0], [68, TOOTH], [90, TOOTH]].map(([t, o]) => idx(pts[I(k, t, o)]));
    const Z = [[22, 0], [45, 0], [68, 0], [68, TOOTH], [90, TOOTH]].map(([t, o]) => idx(pts[I((k + 1) % 4, -t, o)]));
    for (let j = 0; j < 4; j++) bands.push(span(A[j], A[j + 1]).concat(span(Z[j + 1], Z[j])));
    bands.push(span(A[4], Z[4]));
    for (let i = A[0] + 1; i < Z[0]; i++) skip.add(i);
    folds.push(ring[A[0]], ring[Z[0]]);
  }
  const centre = ring.filter((_, i) => !skip.has(i));
  const hole = HOLE.map(([x, y]) => ({ x, z: -y }));
  const faces = fill(centre, [hole]);
  for (const b of bands) faces.push(...fill(b));

  // the flat middle stays on the floor, even where a middle tooth reaches past the first line
  const resting = new Set(centre.filter((p) => !folds.includes(p)));
  const at3 = (p, y) => roll(p.x, p.z, y, resting.has(p));
  for (const f of faces) {
    const t = f.map((p) => ({ ...at3(p, T), t: [px(p.x), pz(p.z)] }));
    const b = f.map((p) => {
      const v = at3(p, 0);
      return { p: v.p, n: v.n.map((n) => -n), t: [436 + (p.x + 158) * 0.22, 4 + (p.z + 158) * 0.22] };
    });
    tile.tri(t[0], t[1], t[2]);
    tile.tri(b[0], b[2], b[1]);
  }

  // outer walls; the torn face is shaded as one soft edge
  const seg = ring.map((p, i) => { const q = ring[(i + 1) % ring.length]; return Math.hypot(q.x - p.x, q.z - p.z); });
  const total = seg.reduce((a, b) => a + b, 0);
  const outward = (i) => { const p = ring[i], q = ring[(i + 1) % ring.length]; return [(p.z - q.z) / seg[i], 0, (q.x - p.x) / seg[i]]; };
  const softN = (i) => { // at vertex i of the tear
    if (!ring[i].inner) return null;
    const a = outward(i - 1), b = outward(i), l = Math.hypot(a[0] + b[0], a[2] + b[2]);
    return [(a[0] + b[0]) / l, 0, (a[2] + b[2]) / l];
  };
  let s = 0, tornS = 0;
  ring.forEach((p, i) => {
    const j = (i + 1) % ring.length, q = ring[j];
    let ta, tb;
    if (p.torn) {
      const a = 2 + tornS * 1.6, b = 2 + (tornS + seg[i]) * 1.6;
      ta = [[a, 490], [a, 510]]; tb = [[b, 490], [b, 510]];
      tornS += seg[i];
    } else {
      const row = s + seg[i] / 2 < total / 2 ? 0 : 1;
      const u = (v) => (v / (total / 2) - row) * TEX;
      const y = 436 + row * 26;
      ta = [[u(s), y], [u(s), y + 20]]; tb = [[u(s + seg[i]), y], [u(s + seg[i]), y + 20]];
    }
    tile.wall(at3(p, 0).p, at3(q, 0).p, at3(q, T).p, at3(p, T).p, ta, tb,
      p.torn ? softN(i) : null, p.torn ? softN(j) : null);
    s += seg[i];
  });

  // walls of the letter hole (facing into the hole)
  let h = 0;
  hole.forEach((p, i) => {
    const q = hole[(i + 1) % hole.length], len = Math.hypot(q.x - p.x, q.z - p.z);
    const a = 386 + (h % 60), b = a + Math.min(len, 60);
    tile.wall([q.x, 0, q.z], [p.x, 0, p.z], [p.x, T, p.z], [q.x, T, q.z], [[a, 490], [a, 509]], [[b, 490], [b, 509]]);
    h += len;
  });

  /* letter: its own mesh, turned a little and riding proud at the back */
  const letter = builder();
  const turn = -2.7 * Math.PI / 180, cos = Math.cos(turn), sin = Math.sin(turn);
  const place = ([x, y]) => ({ x: x * cos - y * sin + 0.8, z: -(x * sin + y * cos) - 0.6, lx: x, ly: y });
  const lp = B.map(place);
  // lowest corner of the underside touches the floor
  const slopeY = 0.034, slopeX = -0.022;
  const low = Math.min(...B.map(([x, y]) => x * slopeX + y * slopeY));
  const bot = (p) => p.lx * slopeX + p.ly * slopeY - low;
  const nl = new THREE.Vector3(-(slopeX * cos - slopeY * sin), 1, (slopeX * sin + slopeY * cos)).normalize().toArray();
  const counters = COUNTERS.map((q) => q.map(place));
  for (const f of fill(lp, counters)) {
    const t = f.map((p) => ({ p: [p.x, bot(p) + T, p.z], n: nl, t: [px(p.lx), pz(-p.ly)] }));
    letter.tri(t[0], t[1], t[2]);
  }
  for (const f of fill(lp)) {
    const b = f.map((p) => ({ p: [p.x, bot(p), p.z], n: nl.map((n) => -n), t: [436 + (p.lx + 60) * 0.55, 84 + (p.ly + 88) * 0.4] }));
    letter.tri(b[0], b[2], b[1]);
  }
  let w = 0;
  lp.forEach((p, i) => {
    const q = lp[(i + 1) % lp.length], len = Math.hypot(q.x - p.x, q.z - p.z);
    const a = 258 + (w % 30), b = a + Math.min(len, 90);
    letter.wall([p.x, bot(p), p.z], [q.x, bot(q), q.z], [q.x, bot(q) + T, q.z], [p.x, bot(p) + T, p.z], [[a, 490], [a, 509]], [[b, 490], [b, 509]]);
    w += len;
  });
  // the two holes of the B: ochre cut sides down to a green plug level with the tile
  for (const ring2 of counters) {
    ring2.forEach((p, i) => {
      const q = ring2[(i + 1) % ring2.length], len = Math.hypot(q.x - p.x, q.z - p.z);
      const a = 262 + (w % 60), b = a + Math.min(len, 50);
      letter.wall([q.x, T, q.z], [p.x, T, p.z], [p.x, bot(p) + T, p.z], [q.x, bot(q) + T, q.z], [[a, 490], [a, 500]], [[b, 490], [b, 500]]);
      w += len;
    });
    for (const f of fill(ring2)) {
      const t = f.map((p) => ({ p: [p.x, T, p.z], n: [0, 1, 0], t: [px(p.lx), pz(-p.ly)] }));
      letter.tri(t[0], t[1], t[2]);
    }
  }

  const group = new THREE.Group();
  group.name = "foam floor tile";
  const m1 = new THREE.Mesh(tile.geometry(), mat); m1.name = "tile";
  const m2 = new THREE.Mesh(letter.geometry(), mat); m2.name = "letter";
  for (const m of [m1, m2]) { m.castShadow = m.receiveShadow = true; group.add(m); }
  return group;
}
