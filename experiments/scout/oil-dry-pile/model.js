import * as THREE from "three";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

// A swept heap of oil-absorbing clay granules, about 600 x 480 x 95 mm.
// The texture is a straight top-down projection, so every mark is placed in metres.

const TEX = 1024;
const AREA = { x0: -0.32, x1: 0.32, z0: -0.265, z1: 0.265 };
const uvOf = (x, z) => [(x - AREA.x0) / (AREA.x1 - AREA.x0), 1 - (z - AREA.z0) / (AREA.z1 - AREA.z0)];

// foot of the solid heap [x, z, skirt width]; the first four are the side the broom pushed
const FOOT = [
  [0.238, -0.188, 0.014], [0.259, -0.066, 0.011], [0.272, 0.052, 0.012], [0.279, 0.168, 0.016],
  [0.172, 0.200, 0.030], [0.062, 0.192, 0.024], [-0.048, 0.213, 0.033], [-0.150, 0.186, 0.022],
  [-0.232, 0.132, 0.034], [-0.268, 0.048, 0.027], [-0.256, -0.046, 0.034], [-0.228, -0.112, 0.022],
  [-0.142, -0.166, 0.031], [-0.048, -0.208, 0.026], [0.068, -0.188, 0.033], [0.158, -0.212, 0.022],
];

// the ridge the broom heaped up, set back far enough for its face to lie at 34 degrees
const ridgeX = (z) => 0.180 + (z < -0.066 ? (-0.066 - z) * -0.12 : (z + 0.066) * 0.075);

// a whole boot print on the flat front: s runs heel to toe, t across
const BOOT = { x: -0.030, z: 0.100, a: -0.09 };
const boot = (s, t) => [
  BOOT.x + s * Math.cos(BOOT.a) - t * Math.sin(BOOT.a),
  BOOT.z + s * Math.sin(BOOT.a) + t * Math.cos(BOOT.a),
];
const bootLocal = (x, z) => {
  const dx = x - BOOT.x, dz = z - BOOT.z;
  return [dx * Math.cos(BOOT.a) + dz * Math.sin(BOOT.a), dz * Math.cos(BOOT.a) - dx * Math.sin(BOOT.a)];
};
// heel and sole outlines, 290 by 105 mm over both, with the unpressed arch between
const mirrored = (side) => side.concat(side.slice().reverse().map(([s, t]) => [s, -t]));
const HEEL = mirrored([[-0.145, 0.004], [-0.141, 0.022], [-0.130, 0.035], [-0.114, 0.042], [-0.092, 0.043], [-0.068, 0.040]]);
const SOLE = mirrored([[-0.040, 0.039], [-0.012, 0.043], [0.022, 0.049], [0.056, 0.0525], [0.090, 0.050], [0.116, 0.043], [0.134, 0.030], [0.143, 0.016], [0.145, 0.004]]);

// signed distance to a ring of points, negative inside
function ringDistance(ring, x, z) {
  let d = 1e9, inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const ax = ring[i][0], az = ring[i][1], bx = ring[j][0], bz = ring[j][1];
    const ex = bx - ax, ez = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez)));
    d = Math.min(d, Math.hypot(x - ax - ex * t, z - az - ez * t));
    if (az > z !== bz > z && x < ax + (ex * (z - az)) / ez) inside = !inside;
  }
  return inside ? -d : d;
}
const printDistance = (x, z) => {
  const [s, t] = bootLocal(x, z);
  return Math.min(ringDistance(HEEL, s, t), ringDistance(SOLE, s, t));
};

// the slumped mound, before anyone trod on it
const softMax = (a, b, k = 0.008) => Math.max(a, b) + k * Math.log(1 + Math.exp(-Math.abs(a - b) / k));
const bump = (x, z, cx, cz, rx, rz) => Math.exp(-(((x - cx) / rx) ** 2) - ((z - cz) / rz) ** 2);
function mound(x, z) {
  let h = 0.030;
  h = softMax(h, 0.103 * bump(x, z, 0.038, -0.072, 0.128, z < -0.072 ? 0.140 : 0.132)); // soft off-centre peak
  h = softMax(h, 0.078 * bump(x, z, -0.140, -0.028, 0.066, 0.080)); // second hump
  const along = 1 / (1 + Math.exp((z - 0.125) / 0.022)) / (1 + Math.exp((-0.150 - z) / 0.022));
  h = softMax(h, 0.063 * along * Math.exp(-(((x - ridgeX(z)) / 0.044) ** 2)), 0.006);
  // nothing stands steeper than loose grit will: the foot runs out at 34 degrees or less
  const toe = 0.67 * Math.max(0, -ringDistance(FOOT, x, z));
  return Math.max(0, -softMax(-h, -toe, 0.006));
}
// with the print: 10 mm down, and a soft rim pushed up around it
function height(x, z) {
  const d = printDistance(x, z);
  const press = smooth(0.011, -0.011, d), rim = Math.exp(-(((d - 0.019) / 0.011) ** 2));
  // the tread flattened what it stood on to a gentle plane
  const flat = smooth(0.060, 0.004, d), plane = mound(BOOT.x, BOOT.z) + 0.002 - 0.17 * (z - BOOT.z);
  const ground = mound(x, z) * (1 - flat) + Math.min(plane, mound(x, z) + 0.001) * flat;
  return Math.max(0.002, ground - 0.010 * press + 0.0025 * rim * smooth(0.012, 0.045, -ringDistance(FOOT, x, z)));
}

// inner corners [x, z]: an even spread, the ridge line, and the print's rim and floor
function inner() {
  const pts = [];
  const rim = [[-0.168, 0], [-0.148, 0.054], [-0.095, 0.064], [-0.052, 0.058], [0.004, 0.066], [0.066, 0.074], [0.124, 0.062], [0.168, 0]];
  for (const [s, t] of rim) {
    pts.push(boot(s, t));
    if (t) pts.push(boot(s, -t));
  }
  const floor = [[-0.129, 0], [-0.089, 0.029], [-0.089, -0.029], [-0.054, 0], [-0.024, 0.028], [-0.024, -0.028], [0.040, 0.039], [0.040, -0.039], [0.096, 0.034], [0.096, -0.034], [0.128, 0]];
  for (const [s, t] of floor) pts.push(boot(s, t));
  for (let z = -0.142; z < 0.11; z += 0.046) pts.push([ridgeX(z), z]);
  let row = 0;
  for (let z = -0.172; z < 0.19; z += 0.043, row++)
    for (let x = -0.240 + (row % 2) * 0.025; x < 0.25; x += 0.050) {
      if (ringDistance(FOOT, x, z) > -0.028 || printDistance(x, z) < 0.046) continue;
      if (x > ridgeX(z) - 0.034) continue; // the broom's face is one straight slope
      if (pts.some((q) => Math.hypot(q[0] - x, q[1] - z) < 0.034)) continue;
      pts.push([x, z]);
    }
  // extra corners to round off the crest of the peak and of the hump
  const extra = [[0.038, -0.072], [0.012, -0.090], [0.066, -0.090], [0.012, -0.056], [0.066, -0.054], [0.038, -0.110], [0.100, -0.072], [-0.022, -0.072], [-0.140, -0.028], [-0.140, -0.062]];
  for (const [x, z] of extra)
    if (pts.length < 70 && printDistance(x, z) > 0.046 && !pts.some((q) => Math.hypot(q[0] - x, q[1] - z) < 0.018)) pts.push([x, z]);
  return pts;
}

// loose clumps that break the outline [x, z, radius, height, turn]
const CLUMPS = [
  [-0.268, 0.090, 0.021, 0.011, 0.4],
  [0.010, 0.206, 0.018, 0.009, 2.1],
  [0.266, 0.104, 0.017, 0.010, 1.2],
  [0.066, -0.012, 0.019, 0.008, 0.9],
];

function delaunay(pts) {
  const n = pts.length;
  const all = pts.concat([[-9, -9], [9, -9], [0, 9]]);
  let tris = [[n, n + 1, n + 2]];
  const inCircle = (t, p) => {
    let [a, b, c] = t.map((i) => all[i]);
    if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0) [b, c] = [c, b];
    const m = [a, b, c].map((q) => [q[0] - p[0], q[1] - p[1]]);
    const s = m.map((q) => q[0] * q[0] + q[1] * q[1]);
    return (
      s[0] * (m[1][0] * m[2][1] - m[2][0] * m[1][1]) -
      s[1] * (m[0][0] * m[2][1] - m[2][0] * m[0][1]) +
      s[2] * (m[0][0] * m[1][1] - m[1][0] * m[0][1]) > 0
    );
  };
  for (let i = 0; i < n; i++) {
    const bad = tris.filter((t) => inCircle(t, all[i]));
    const edges = new Map();
    for (const t of bad)
      for (let k = 0; k < 3; k++) {
        const e = [t[k], t[(k + 1) % 3]];
        const key = Math.min(...e) + "_" + Math.max(...e);
        edges.has(key) ? edges.delete(key) : edges.set(key, e);
      }
    tris = tris.filter((t) => !bad.includes(t));
    for (const e of edges.values()) tris.push([e[0], e[1], i]);
  }
  // keep what lies inside the foot line: the hull also spans its notches
  const middle = (t, k) => (all[t[0]][k] + all[t[1]][k] + all[t[2]][k]) / 3;
  return tris.filter((t) => t.every((i) => i < n) && outside(middle(t, 0), middle(t, 1)) < 0);
}

// triangles to a geometry, each turned to face the given way
function build(tris, facing) {
  const pos = [], uv = [];
  for (const t of tris) {
    let [a, b, c] = t;
    const e1 = new THREE.Vector3().subVectors(b.p, a.p), e2 = new THREE.Vector3().subVectors(c.p, a.p);
    const mid = new THREE.Vector3().add(a.p).add(b.p).add(c.p).divideScalar(3);
    if (e1.cross(e2).dot(facing(mid)) < 0) [b, c] = [c, b];
    for (const v of [a, b, c]) {
      pos.push(v.p.x, v.p.y, v.p.z);
      uv.push(...v.uv);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

const vert = (x, y, z, uv) => ({ p: new THREE.Vector3(x, y, z), uv: uv || uvOf(x, z) });
const UP = () => new THREE.Vector3(0, 1, 0);

function outerRing() {
  return FOOT.map(([x, z, w], i) => {
    const a = FOOT[(i + FOOT.length - 1) % FOOT.length], b = FOOT[(i + 1) % FOOT.length];
    let nx = b[1] - a[1], nz = -(b[0] - a[0]);
    const l = Math.hypot(nx, nz);
    nx /= l; nz /= l;
    if (nx * x + nz * z < 0) { nx = -nx; nz = -nz; }
    return [x + nx * w, z + nz * w];
  });
}

function geometry() {
  // the heap itself: one surface with shared corners, so it shades smooth all over
  const flat = FOOT.map(([x, z]) => [x, z]).concat(inner());
  const top = flat.map(([x, z], i) => vert(x, i < FOOT.length ? 0.0016 : height(x, z), z));
  const index = delaunay(flat);
  const pos = [], uv = [], order = [];
  for (const v of top) { pos.push(v.p.x, v.p.y, v.p.z); uv.push(...v.uv); }
  for (const [a, b, c] of index) {
    const [p, q, r] = [flat[a], flat[b], flat[c]];
    const faceUp = (q[1] - p[1]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[1] - p[1]) > 0;
    order.push(a, faceUp ? b : c, faceUp ? c : b);
  }
  const shared = new THREE.BufferGeometry();
  shared.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  shared.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  shared.setIndex(order);
  shared.computeVertexNormals();
  const heap = shared.toNonIndexed();

  // the thin feathered edge, cut out by the texture
  const foot = top.slice(0, FOOT.length);
  const outer = outerRing().map(([x, z]) => vert(x, 0.0008, z));
  const skirt = [];
  for (let i = 0; i < foot.length; i++) {
    const j = (i + 1) % foot.length;
    skirt.push([foot[i], outer[i], outer[j]], [foot[i], outer[j], foot[j]]);
  }

  // underside, for when it gets knocked about
  const under = FOOT.map(([x, z]) => vert(x, 0, z));
  const bottom = delaunay(FOOT.map(([x, z]) => [x, z])).map((t) => t.map((i) => under[i]));

  // height of the built surface under a point, so the clumps sit on it
  const tris = index.map((t) => t.map((i) => top[i]));
  const surface = (x, z) => {
    for (const [a, b, c] of tris) {
      const d = (b.p.z - c.p.z) * (a.p.x - c.p.x) + (c.p.x - b.p.x) * (a.p.z - c.p.z);
      const l1 = ((b.p.z - c.p.z) * (x - c.p.x) + (c.p.x - b.p.x) * (z - c.p.z)) / d;
      const l2 = ((c.p.z - a.p.z) * (x - c.p.x) + (a.p.x - c.p.x) * (z - c.p.z)) / d;
      if (l1 >= -1e-6 && l2 >= -1e-6 && l1 + l2 <= 1 + 1e-6) return l1 * a.p.y + l2 * b.p.y + (1 - l1 - l2) * c.p.y;
    }
    return 0.001;
  };

  // clumps: low five-sided lumps pressed into the surface. One on the heap wears the paint
  // under it; one past the foot borrows a solid patch, so the cut-out cannot hole it
  const clumps = [];
  for (const [x, z, r, h, turn] of CLUMPS) {
    const [su, sv] = outside(x, z) < -r * 1.4 ? [x, z] : [-0.165, -0.085];
    const at = (px, py, pz) => vert(px, py, pz, uvOf(su + px - x, sv + pz - z));
    const base = [0, 1, 2, 3, 4].map((k) => {
      const a = turn + (k * Math.PI * 2) / 5 + [0, 0.3, -0.15, 0.2, -0.2][k], q = r * [1.3, 0.7, 1.05, 0.8, 1.0][k];
      const px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q;
      return at(px, Math.max(0.0005, surface(px, pz) - 0.0015), pz);
    });
    const tip = at(x + r * 0.25, surface(x, z) + h, z - r * 0.15);
    const cap = build(base.map((b, k) => [b, base[(k + 1) % 5], tip]), UP);
    clumps.push(toCreasedNormals(cap, THREE.MathUtils.degToRad(100))); // rounded, like a lump
  }

  return mergeGeometries([heap, build(skirt, UP), build(bottom, () => new THREE.Vector3(0, -1, 0)), ...clumps]);
}

// ---------------------------------------------------------------- paint

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const hash = (i, j) => {
  const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return (
    (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) +
    (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v
  );
}
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.3 + 9, y * 2.3 + 4) * 0.3 + noise(x * 5.1 + 2, y * 5.1 + 7) * 0.15;
const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a.map((c, i) => c + (b[i] - c) * t);
const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

// metres outside the foot line (negative inside)
function outside(x, z) {
  let d = 1e9, inside = false;
  for (let i = 0, j = FOOT.length - 1; i < FOOT.length; j = i++) {
    const [ax, az] = FOOT[i], [bx, bz] = FOOT[j];
    const ex = bx - ax, ez = bz - az;
    const t = clamp(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez));
    d = Math.min(d, Math.hypot(x - ax - ex * t, z - az - ez * t));
    if (az > z !== bz > z && x < ax + (ex * (z - az)) / ez) inside = !inside;
  }
  return inside ? -d : d;
}

// how oil-soaked a spot is, 0 to 1, and how near the heart
function oilAt(x, z) {
  const warp = (fbm(x * 26 + 3, z * 26 + 8) - 0.5) * 1.05 + (noise(x * 90, z * 90) - 0.5) * 0.28;
  const blob = (cx, cz, rx, rz, a) => {
    const dx = x - cx, dz = z - cz;
    return Math.hypot((dx * Math.cos(a) + dz * Math.sin(a)) / rx, (dz * Math.cos(a) - dx * Math.sin(a)) / rz);
  };
  const f = Math.min(
    blob(0.050, -0.066, 0.128, 0.094, -0.2),
    blob(0.132, 0.016, 0.050, 0.090, -0.45), // the run down beside the print
    blob(-0.030, -0.072, 0.078, 0.050, 0.3),
  ) + warp;
  // the outer granules are still dry
  return { o: smooth(1.24, 0.8, f) * smooth(0.006, 0.040, -outside(x, z)), heart: smooth(0.85, 0.25, f) };
}

const DRY = [141, 136, 125];
const PALE = [159, 156, 146];
const OIL = [88, 66, 45];
const HEART = [53, 39, 28];

function paint() {
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const g = c.getContext("2d");
  const sx = TEX / (AREA.x1 - AREA.x0), sz = TEX / (AREA.z1 - AREA.z0);
  g.setTransform(sx, 0, 0, sz, -AREA.x0 * sx, -AREA.z0 * sz);

  const colourAt = (x, z) => {
    const edge = smooth(-0.085, -0.005, outside(x, z));
    let col = mix(DRY, PALE, edge * 0.9);
    const slow = (fbm(x * 17, z * 17) - 0.5) * 22;
    col = col.map((v) => v + slow);
    const { o, heart } = oilAt(x, z);
    col = mix(col, mix(OIL, HEART, heart), o * 0.96);
    return { col, o };
  };

  // bed under the granules, in small soft cells
  const cell = 0.004;
  for (let x = AREA.x0; x < AREA.x1; x += cell)
    for (let z = AREA.z0; z < AREA.z1; z += cell) {
      if (outside(x + cell / 2, z + cell / 2) > -0.0025) continue; // the granules make the edge
      g.fillStyle = rgb(colourAt(x, z).col.map((v) => v * 0.93));
      g.beginPath(); g.arc(x + cell / 2, z + cell / 2, cell * 0.8, 0, 7); g.fill();
    }

  const grain = (x, z, r, col, hi, lo) => {
    g.fillStyle = rgb(col.map((v) => v * lo));
    g.beginPath(); g.ellipse(x + r * 0.28, z + r * 0.38, r, r * 0.92, 0, 0, 7); g.fill();
    g.fillStyle = rgb(col);
    const a0 = rnd() * 6;
    g.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = a0 + (k * Math.PI) / 3, q = r * (0.75 + rnd() * 0.45);
      g[k ? "lineTo" : "moveTo"](x + Math.cos(a) * q, z + Math.sin(a) * q);
    }
    g.fill();
    g.fillStyle = rgb(col.map((v) => Math.min(255, v * hi)));
    g.beginPath(); g.arc(x - r * 0.25, z - r * 0.3, r * 0.42, 0, 7); g.fill();
  };

  // the granules, 3 to 5 mm
  const step = 0.0037;
  for (let x = AREA.x0; x < AREA.x1; x += step)
    for (let z = AREA.z0; z < AREA.z1; z += step) {
      const px = x + (rnd() - 0.5) * step, pz = z + (rnd() - 0.5) * step;
      const d = outside(px, pz);
      if (d > 0.034) continue;
      // past the foot the bed thins out into single crumbs
      if (d > 0 && rnd() > Math.exp(-d / 0.0095) * (0.2 + 1.7 * noise(px * 55, pz * 55) ** 2)) continue;
      const { col, o } = colourAt(px, pz);
      const t = 1 + (rnd() - 0.5) * (o > 0.5 ? 0.2 : 0.13);
      grain(px, pz, 0.0017 + rnd() * 0.0008, col.map((v) => v * t), o > 0.5 ? 1.16 : 1.09, o > 0.5 ? 0.78 : 0.8);
    }

  // soft stain dabs so the patch edge never reads as a line
  for (let i = 0; i < 2600; i++) {
    const x = -0.16 + rnd() * 0.38, z = -0.21 + rnd() * 0.36;
    const { o } = oilAt(x, z);
    if (o < 0.03 || o > 0.75) continue;
    const r = 0.003 + rnd() * 0.008;
    const gr = g.createRadialGradient(x, z, 0, x, z, r);
    gr.addColorStop(0, rgb(OIL, 0.3 * (0.4 + o)));
    gr.addColorStop(1, rgb(OIL, 0));
    g.globalCompositeOperation = "source-atop";
    g.fillStyle = gr;
    g.fillRect(x - r, z - r, r * 2, r * 2);
  }

  // the boot print: a packed floor, soft shade under its wall, a lighter rim
  g.globalCompositeOperation = "source-atop";
  const dab = (x, z, r, col, a) => {
    const gr = g.createRadialGradient(x, z, 0, x, z, r);
    gr.addColorStop(0, rgb(col, a));
    gr.addColorStop(1, rgb(col, 0));
    g.fillStyle = gr;
    g.fillRect(x - r, z - r, r * 2, r * 2);
  };
  const SHADE = [52, 46, 38], LIT = [204, 200, 188];
  const trace = (ring) => {
    g.beginPath();
    ring.forEach(([s, t], i) => g[i ? "lineTo" : "moveTo"](...boot(s, t)));
    g.closePath();
  };
  for (const ring of [HEEL, SOLE]) {
    g.save();
    trace(ring);
    g.fillStyle = rgb(SHADE, 0.13);
    g.filter = "blur(2px)";
    g.fill();
    g.clip();
    trace(ring); // shade gathered just inside the edge
    g.strokeStyle = rgb(SHADE, 0.28);
    g.lineWidth = 0.014;
    g.filter = "blur(5px)";
    g.stroke();
    g.restore();
  }
  for (const ring of [HEEL, SOLE])
    for (let i = 0; i < ring.length; i++) {
      const [s0, t0] = ring[i], [s1, t1] = ring[(i + 1) % ring.length];
      const n = Math.ceil(Math.hypot(s1 - s0, t1 - t0) / 0.004);
      for (let k = 0; k < n; k++) {
        const s = s0 + ((s1 - s0) * k) / n, t = t0 + ((t1 - t0) * k) / n;
        const [x, z] = boot(s, t);
        const e = 0.002;
        let nx = printDistance(x + e, z) - printDistance(x - e, z), nz = printDistance(x, z + e) - printDistance(x, z - e);
        const l = Math.hypot(nx, nz) || 1;
        dab(x + (nx / l) * 0.013, z + (nz / l) * 0.013, 0.007 + rnd() * 0.003, LIT, 0.045);
      }
    }
  // six straight tread bars, faint
  g.lineCap = "round";
  for (const [s, half] of [[-0.122, 0.025], [-0.090, 0.029], [-0.012, 0.030], [0.022, 0.035], [0.056, 0.038], [0.090, 0.036]]) {
    for (const [ds, col, a, wide] of [[0.0065, LIT, 0.20, 0.006], [-0.001, SHADE, 0.27, 0.010]]) {
      g.strokeStyle = rgb(col, a);
      g.lineWidth = wide;
      g.filter = "blur(1.5px)";
      g.beginPath();
      g.moveTo(...boot(s + ds, -half));
      g.lineTo(...boot(s + ds, half));
      g.stroke();
      g.filter = "none";
    }
  }
  // granules packed flat, so it stays grit
  for (let i = 0; i < 700; i++) {
    const [x, z] = boot(-0.142 + rnd() * 0.284, (rnd() * 2 - 1) * 0.05);
    if (printDistance(x, z) < -0.003) dab(x, z, 0.0024, rnd() < 0.5 ? SHADE : LIT, 0.22);
  }

  // the broom: a lit crest, and bristle drags up its face
  for (let i = 0; i < 130; i++) {
    const z = -0.145 + rnd() * 0.25;
    dab(ridgeX(z) + (rnd() - 0.5) * 0.020, z, 0.005 + rnd() * 0.006, LIT, 0.13);
    if (noise(z * 40, 3) > 0.35) dab(ridgeX(z) - 0.026 - rnd() * 0.024, z, 0.009 + rnd() * 0.009, SHADE, 0.07);
  }
  // bristle drags come in uneven bunches, some deep, some barely there
  for (let z = -0.160; z < 0.14; z += 0.006 + rnd() ** 2 * 0.026) {
    const x = ridgeX(z) + 0.090 - rnd() * 0.020;
    const len = 0.032 + rnd() * 0.040, wide = 0.0025 + rnd() * 0.004, a = 0.09 + rnd() * 0.10;
    const lean = 0.18 + rnd() * 0.3, dark = rnd() < 0.55;
    for (let k = 0; k <= 14; k++) {
      const t = k / 14;
      dab(x - len * t, z - len * lean * t, wide * Math.sin(Math.PI * (t * 0.84 + 0.08)), dark ? SHADE : LIT, a);
    }
  }

  g.globalCompositeOperation = "source-over";
  return c;
}

// the print's wall, rim and tread as a normal map, which the sparse corners cannot carry
function relief() {
  const n = 512;
  const c = document.createElement("canvas");
  c.width = c.height = n;
  const g = c.getContext("2d");
  const img = g.createImageData(n, n);
  const BARS = [[-0.122, 0.025], [-0.090, 0.029], [-0.012, 0.030], [0.022, 0.035], [0.056, 0.038], [0.090, 0.036]];
  const h = (x, z) => {
    const d = printDistance(x, z);
    if (d > 0.04) return 0;
    let v = -0.006 * smooth(0.005, -0.006, d) + 0.0018 * Math.exp(-(((d - 0.013) / 0.007) ** 2));
    if (d < -0.004) {
      const [s, t] = bootLocal(x, z);
      for (const [bs, half] of BARS)
        if (Math.abs(t) < half + 0.004) v -= 0.0016 * smooth(0.008, 0.002, Math.abs(s - bs));
    }
    return v;
  };
  const e = 0.0014;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = AREA.x0 + ((i + 0.5) / n) * (AREA.x1 - AREA.x0), z = AREA.z0 + ((j + 0.5) / n) * (AREA.z1 - AREA.z0);
      let nx = 0, ny = 0;
      if (Math.abs(x - BOOT.x) < 0.2 && Math.abs(z - BOOT.z) < 0.11) {
        nx = -(h(x + e, z) - h(x - e, z)) / (2 * e);
        ny = (h(x, z + e) - h(x, z - e)) / (2 * e);
      }
      const l = Math.hypot(nx, ny, 1), k = (j * n + i) * 4;
      img.data[k] = 127.5 + (nx / l) * 127.5;
      img.data[k + 1] = 127.5 + (ny / l) * 127.5;
      img.data[k + 2] = 127.5 + (1 / l) * 127.5;
      img.data[k + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  return c;
}

export default function make() {
  seed = 7;
  const map = new THREE.CanvasTexture(paint());
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(relief());
  normalMap.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.93, metalness: 0, alphaTest: 0.5, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geometry(), mat);
  mesh.name = "oil_dry_pile";
  const group = new THREE.Group();
  group.name = "oil dry pile";
  group.add(mesh);
  return group;
}
