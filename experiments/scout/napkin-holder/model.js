import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Napkin holder: two arched sheet-steel sides with a rooster cut out, on a flat
// base, with a slumped stack of old napkins. Metres. The front side is bent out.

const MM = 0.001;
const S = 512;
const K = 2.75; // panel texture, px per mm

// ---------- shape, in mm ----------
const HALF = 72; // half width of a side
const FOOT = 6; // top of the base
const SIDE_Z = 21;
const ARCH = [];
ARCH.push([72, 55], [70.5, 62], [65.5, 66.5], [57, 67]);
for (let i = 1; i < 10; i++) {
  const t = (i / 10) * Math.PI;
  ARCH.push([57 * Math.cos(t), 67 + 38 * Math.sin(t)]);
}
ARCH.push([-57, 67], [-65.5, 66.5], [-70.5, 62], [-72, 55]);
const CREASE_L = 62, CREASE_R = 12, BEND = THREE.MathUtils.degToRad(24);
const creaseY = (x) => CREASE_L + ((x + HALF) / (2 * HALF)) * (CREASE_R - CREASE_L);
const SHIFT_Z = -12; // centres the whole box on the origin

// ---------- noise ----------
function hash(x, y, s) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const fbm = (x, y, s) => noise(x, y, s) * 0.55 + noise(x * 2.1, y * 2.1, s + 1) * 0.3 + noise(x * 4.7, y * 4.7, s + 2) * 0.15;
const clamp = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const gauss = (v, w) => Math.exp(-((v / w) ** 2));

function segDist(px, py, line) {
  let best = 1e9;
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, ay] = line[i], [bx, by] = line[i + 1];
    const dx = bx - ax, dy = by - ay;
    const t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy));
    best = Math.min(best, Math.hypot(px - ax - dx * t, py - ay - dy * t));
  }
  return best;
}

// ---------- paint ----------
function fill(g, x0, y0, w, h, fn) {
  const img = g.createImageData(w, h);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const c = fn(i, j);
      const k = (j * w + i) * 4;
      img.data[k] = c[0];
      img.data[k + 1] = c[1];
      img.data[k + 2] = c[2];
      img.data[k + 3] = 255;
    }
  }
  g.putImageData(img, x0, y0);
}

// faded black paint: slow unevenness and a fine grain
function paint(px, py, seed) {
  const slow = (fbm(px / 75, py / 75, seed) - 0.5) * 20 + (fbm(px / 24, py / 24, seed + 7) - 0.5) * 8;
  const grain = (noise(px / 1.6, py / 1.6, seed + 3) - 0.5) * 11;
  const v = slow + grain;
  return [56 + v, 54 + v, 52 + v * 0.95];
}
// dull brown rust, with tiny soft pits
function rust(px, py, seed) {
  const a = fbm(px / 17, py / 17, seed + 20);
  let c = mix([78, 49, 34], [118, 76, 46], smooth(0.3, 0.6, a));
  c = mix(c, [128, 92, 62], smooth(0.55, 0.8, fbm(px / 9, py / 9, seed + 24)) * 0.8);
  const n = (noise(px / 1.7, py / 1.7, seed + 29) - 0.5) * 17;
  return [c[0] + n, c[1] + n * 0.85, c[2] + n * 0.7];
}

function paintPanel(g) {
  const sideLine = [[-72, 6], ...ARCH.slice().reverse(), [72, 6]];
  fill(g, 0, 0, 400, 282, (i, j) => {
    const x = (i - 200) / K, y = 105.5 - j / K;
    let c = paint(i, j, 1);
    const fade = smooth(30, 100, y) * 7;
    c = [c[0] + fade, c[1] + fade, c[2] + fade * 0.9];
    // pressed bead following the edge
    const dAll = segDist(x, y, sideLine);
    const bead = (gauss(dAll - 6.2, 0.75) * 17 - gauss(dAll - 7.9, 0.85) * 17) * (y > 9 ? 1 : 0);
    c = [c[0] + bead, c[1] + bead, c[2] + bead];

    const r = rust(i, j, 1);
    const jit = (fbm(x / 2.6, y / 2.6, 9) - 0.5) * 5;
    // arch tops
    const dTop = segDist(x, y, ARCH);
    const up = smooth(52, 100, y);
    const band = (0.8 + up * 5.2) * (0.25 + 1.6 * fbm(x / 15, y / 15, 11)) + jit;
    // soft stain around it, and runs that fade downwards
    let a = (1 - smooth(band, band + 6, dTop)) * 0.34 * up;
    const run = Math.pow(noise(x / 4.2, 0.5, 13), 2.2) * 26 * up;
    if (dTop < band + run && y > 50) a = Math.max(a, 0.55 * (1 - smooth(band * 0.6, band + run, dTop)));
    a = Math.max(a, (1 - smooth(band - 0.8, band + 0.9, dTop)) * smooth(50, 64, y));
    // along the base
    const h = y - FOOT;
    const ends = smooth(40, 72, Math.abs(x));
    const low = (2.5 + 13 * Math.pow(fbm(x / 17, 0.3, 15), 2) + ends * 7) + jit;
    a = Math.max(a, (1 - smooth(low, low + 8, h)) * 0.4);
    a = Math.max(a, 1 - smooth(low - 1.2, low + 1, h));
    c = mix(c, r, a);
    return c;
  });
}

// rooster facing left, on a 100 x 100 grid, y up
function rooster(g, ox, oy) {
  const sx = 0.74 * K, sy = 0.73 * K;
  const X = (x) => 200 + (x - 52) * sx + ox;
  const Y = (y) => (105.5 - 19) * K - (y - 4) * sy + oy;
  const M = (x, y) => g.moveTo(X(x), Y(y));
  const L = (x, y) => g.lineTo(X(x), Y(y));
  const Q = (a, b, x, y) => g.quadraticCurveTo(X(a), Y(b), X(x), Y(y));
  g.beginPath();
  M(5, 73);
  L(18, 80);
  Q(11, 92, 20, 90); Q(20, 101, 29, 93); Q(36, 101, 37, 90); Q(46, 90, 39, 81);
  Q(36, 68, 43, 60); Q(50, 53, 58, 57); // neck and back
  Q(62, 92, 86, 94); Q(100, 93, 101, 76); Q(92, 87, 80, 75); // tail, three feathers
  Q(100, 75, 99, 55); Q(93, 67, 80, 61);
  Q(96, 56, 90, 38); Q(87, 50, 76, 45);
  Q(72, 27, 56, 23); // belly
  L(58, 11); L(67, 8); L(67, 3); L(49, 3); L(49, 22);
  L(43, 22); L(42, 11); L(48, 8); L(48, 3); L(31, 3); L(31, 8); L(36, 11); L(35, 25);
  Q(15, 36, 17, 55); L(19, 60);
  Q(8, 52, 10, 62); Q(12, 68, 18, 68); // wattle
  L(5, 73);
  g.closePath();
  return { X, Y, M, L, Q };
}

function cutRooster(g) {
  const layer = () => {
    const c = document.createElement("canvas");
    c.width = c.height = S;
    return c;
  };
  // the cut: the rooster, less the wing, which stays as metal tied to the sheet
  const mask = layer();
  const m = mask.getContext("2d");
  const p = rooster(m, 0, 0);
  m.fill();
  m.globalCompositeOperation = "destination-out";
  m.beginPath();
  p.M(29, 49); p.Q(48, 56, 80, 48); p.L(78, 43); p.Q(68, 40, 70, 37); p.Q(58, 37, 57, 33);
  p.Q(36, 30, 29, 49);
  m.closePath();
  m.fill();
  // pressed lip round the cut: shadow on the upper edges, light on the lower
  const lip = layer();
  const l = lip.getContext("2d");
  l.fillStyle = "rgba(12,10,9,0.55)";
  rooster(l, -1.5, -3); l.fill();
  l.fillStyle = "rgba(170,160,145,0.45)";
  rooster(l, 1.5, 3); l.fill();
  // keep it off the wing
  const w = layer().getContext("2d");
  rooster(w, 0, 0); w.fill();
  w.globalCompositeOperation = "destination-out";
  w.drawImage(mask, 0, 0);
  l.globalCompositeOperation = "destination-out";
  l.drawImage(w.canvas, 0, 0);
  g.drawImage(lip, 0, 0);
  g.globalCompositeOperation = "destination-out";
  g.drawImage(mask, 0, 0);
  g.globalCompositeOperation = "source-over";
}

// yellowed tissue
function paper(px, py, seed) {
  const slow = (fbm(px / 60, py / 60, seed) - 0.5) * 22;
  const grain = (noise(px / 1.7, py / 1.7, seed + 3) - 0.5) * 11;
  return [190 + slow + grain, 174 + slow + grain, 137 + slow * 0.8 + grain];
}
function browned(c, depth, px, py) {
  // depth = mm below the top edge
  const edge = 11 + 19 * Math.pow(fbm(px / 34, py / 60, 41), 1.6) + (fbm(px / 7, py / 7, 43) - 0.5) * 8;
  c = mix(c, [150, 120, 84], (1 - smooth(edge * 0.4, edge * 1.5, depth)) * 0.92);
  return mix(c, [102, 76, 52], (1 - smooth(0.5, edge * 0.6, depth)) * 0.88);
}

function paintRest(g) {
  // napkin face: 130 x 94 mm in 240 x 196 px
  fill(g, 0, 286, 240, 196, (i, j) => {
    const x = (i / 240) * 130, y = (1 - j / 196) * 94;
    let c = paper(i, j, 31);
    // embossed border
    const d = Math.min(x, 130 - x, 94 - y);
    const e = gauss(d - 7, 0.8) * 15 - gauss(d - 8.7, 0.8) * 20 + gauss(d - 12, 0.8) * 7 - gauss(d - 13.4, 0.8) * 9
      // the fold down the middle
      + gauss(x - 63.6, 1.3) * 13 - gauss(x - 66.4, 1.3) * 22;
    const ripple = (noise(x / 9, y / 34, 33) - 0.5) * 12;
    const shade = smooth(0, 34, y) * 0.16 + 0.84;
    c = [(c[0] + e + ripple) * shade, (c[1] + e + ripple) * shade, (c[2] + e + ripple) * shade];
    // the next leaf down, slipped askew
    const slip = y - (70 - x * 0.09 + (fbm(x / 23, 0.5, 34) - 0.5) * 4);
    const lip = gauss(slip - 1.1, 1) * 8 - (slip < 0 ? Math.exp(slip / 2.6) * 17 : 0);
    const fold = (gauss(x - 31 - y * 0.12, 2.4) - gauss(x - 35.5 - y * 0.12, 2.4)) * 9 * smooth(5, 60, y);
    c = [c[0] + lip + fold, c[1] + lip + fold, c[2] + lip + fold];
    return browned(c, 94 - y, i, j);
  });
  // napkin layers at the sides (u = height) and on top
  const layer = [];
  for (let j = 0, v = 0, left = 0; j < 44; j++, left--) {
    if (left <= 0) { left = 2 + Math.floor(hash(j, 3, 5) * 3); v = -left; layer[j] = -32; } else layer[j] = (hash(j, 7, 5) - 0.4) * 16;
  }
  fill(g, 244, 390, 268, 44, (i, j) => {
    const c = paper(i, j, 35);
    const w = layer[j] * (0.6 + 0.8 * noise(i / 30, j, 37));
    return browned([c[0] + w, c[1] + w, c[2] + w], (1 - i / 268) * 94, i, j);
  });
  fill(g, 244, 438, 268, 44, (i, j) => {
    const c = paper(i, j, 39);
    const k = layer[(j + Math.round(noise(i / 26, 1, 38) * 3)) % 44] * 1.1;
    return browned([c[0] + k, c[1] + k, c[2] + k], 2 + 9 * fbm(i / 30, j / 14, 40), i, j);
  });
  // base top, 150 x 50 mm in 268 x 100 px
  fill(g, 244, 286, 268, 100, (i, j) => {
    const x = (i / 268) * 150, y = (j / 100) * 50;
    const d = Math.min(x, 150 - x, y, 50 - y);
    const band = 2 + 9 * Math.pow(fbm(x / 14, y / 14, 51), 2) + (fbm(x / 3, y / 3, 52) - 0.5) * 4;
    const a = Math.max(1 - smooth(band - 1, band + 1, d), (1 - smooth(band, band + 7, d)) * 0.45);
    return mix(paint(i, j, 5), rust(i, j, 5), a);
  });
  // base edge, once round, in 512 x 26 px (6 mm high)
  fill(g, 0, 486, 512, 26, (i, j) => {
    const up = (1 - j / 26) * 6;
    const top = 1.2 + 6.5 * smooth(0.25, 0.75, fbm(i / 38, 0.7, 55)) + (fbm(i / 9, j / 9, 56) - 0.5) * 2.4;
    const a = Math.max(1 - smooth(top - 0.5, top + 0.6, up), 0.3);
    let c = mix(paint(i, j, 6), rust(i, j, 6), a);
    const turn = gauss(up - 5.3, 0.6) * 16 - gauss(up - 0.3, 0.7) * 14;
    return [c[0] + turn, c[1] + turn, c[2] + turn];
  });
}

// ---------- geometry ----------
// verts: [x, y, z (mm), px, py]
function geo(verts, tris) {
  const pos = [], uv = [];
  for (const [x, y, z, px, py] of verts) {
    pos.push(x * MM, y * MM, (z + SHIFT_Z) * MM);
    uv.push(px / S, 1 - py / S);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(tris.flat());
  g.computeVertexNormals();
  return g;
}

// one flat piece of a side, triangulated from its outline (counter-clockwise from +Z)
function plate(outline, place, mirror) {
  const pts = outline.map(([x, y]) => new THREE.Vector2(x, y));
  let tris = THREE.ShapeUtils.triangulateShape(pts.slice(), []);
  const verts = outline.map(([x, y]) => [...place(x, y), 200 + (mirror ? -x : x) * K, (105.5 - y) * K]);
  tris = tris.map(([a, b, c]) => {
    const cross = (pts[b].x - pts[a].x) * (pts[c].y - pts[a].y) - (pts[b].y - pts[a].y) * (pts[c].x - pts[a].x);
    // the back side faces -Z
    return cross > 0 !== !!mirror ? [a, b, c] : [a, c, b];
  });
  return geo(verts, tris);
}

const bendAxis = new THREE.Vector3(2 * HALF, CREASE_R - CREASE_L, 0).normalize();
const bendFrom = new THREE.Vector3(-HALF, CREASE_L, SIDE_Z);
// a point of the front side, turned outwards about the crease if above it
const bent = (x, y) => y <= creaseY(x) + 1e-6 ? [x, y, SIDE_Z]
  : new THREE.Vector3(x, y, SIDE_Z).sub(bendFrom).applyAxisAngle(bendAxis, BEND).add(bendFrom).toArray();

function sides() {
  const back = plate([[-72, FOOT], [72, FOOT], ...ARCH], (x, y) => [x, y, -SIDE_Z], true);
  const low = plate([[-72, FOOT], [72, FOOT], [72, creaseY(72)], [-72, creaseY(-72)]], bent, false);
  const high = plate([[-72, creaseY(-72)], [72, creaseY(72)], ...ARCH], bent, false);
  return [back, low, high];
}

function base() {
  const w = 75, d = 25, c = 6;
  // ring, counter-clockwise seen from above
  const ring = [[-w + c, d], [w - c, d], [w, d - c], [w, -d + c], [w - c, -d], [-w + c, -d], [-w, -d + c], [-w, d - c]];
  const group = [];
  const top = ring.map(([x, z]) => [x, FOOT, z, 244 + ((x + 75) / 150) * 268, 286 + ((z + 25) / 50) * 100]);
  const fan = [1, 2, 3, 4, 5, 6].map((i) => [0, i, i + 1]);
  group.push(geo(top, fan));
  const bottom = ring.map(([x, z]) => [x, 0, z, 244 + ((x + 75) / 150) * 268, 286 + ((25 - z) / 50) * 100]);
  group.push(geo(bottom, fan.map(([a, b, c2]) => [a, c2, b])));
  const lens = ring.map(([x, z], i) => Math.hypot(ring[(i + 1) % 8][0] - x, ring[(i + 1) % 8][1] - z));
  const total = lens.reduce((s, v) => s + v, 0);
  let run = 0;
  for (let i = 0; i < 8; i++) {
    const [x0, z0] = ring[i], [x1, z1] = ring[(i + 1) % 8];
    const u0 = (run / total) * 512, u1 = ((run += lens[i]) / total) * 512;
    group.push(geo(
      [[x0, 0, z0, u0, 512], [x1, 0, z1, u1, 512], [x1, FOOT, z1, u1, 486], [x0, FOOT, z0, u0, 486]],
      [[0, 1, 2], [0, 2, 3]]
    ));
  }
  return group;
}

// grid of rows x cols; point(r, c) gives a vertex
function grid(rows, cols, point, flip) {
  const verts = [], tris = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) verts.push(point(r, c));
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const i = r * cols + c;
      const t = [[i, i + 1, i + cols + 1], [i, i + cols + 1, i + cols]];
      for (const [a, b, d] of t) tris.push(flip ? [a, d, b] : [a, b, d]);
    }
  }
  return geo(verts, tris);
}

function napkins() {
  const X = [-62, -36, -6, 27, 61];
  // per column: top height, and where the middle of the stack is up the lean
  const TOP = [95, 101, 96, 91, 77];
  const Z = [[2, -3, -10, -15], [3, -3, -10, -16], [3, -4, -11, -18], [3, -5, -13, -19], [2, -7, -16, -20]];
  const T = [11, 11, 9, 6]; // thickness by row
  const F = [0, 0.37, 0.71, 1];
  const height = (r, c) => FOOT + F[r] * (TOP[c] - FOOT);
  const at = (r, c, side) => {
    const x = X[c] + [0, 0.3, 1.2, 2.4][r];
    const y = height(r, c) - (r === 3 && side < 0 ? 4 : 0);
    const mid = Math.max(Z[c][r], -SIDE_Z + T[r] / 2 + 0.6);
    return [x, y, mid + (side * T[r]) / 2];
  };
  const along = (c) => (X[c] + 63) / 126;
  const face = (side, flip) => grid(4, 5, (r, c) => {
    const u = along(c);
    return [...at(r, c, side), (side > 0 ? u : 1 - u) * 239, 482 - F[r] * 195];
  }, flip);
  const out = [face(1, false), face(-1, true)];
  out.push(grid(2, 5, (r, c) => [...at(3, c, r ? -1 : 1), 245 + along(c) * 266, 440 + r * 40]));
  // the foot, seen if the stack comes out
  out.push(grid(2, 5, (r, c) => [...at(0, c, r ? -1 : 1), 245 + along(c) * 120, 392 + r * 40], true));
  for (const c of [0, 4]) {
    out.push(grid(4, 2, (r, k) => [...at(r, c, k ? -1 : 1), 245 + F[r] * 266, 392 + k * 40], c === 0));
  }
  // one leaf slipped forward, sagging after the bent side, one corner flopped
  const leafX = [-61, -28, 8, 57];
  const leaf = [
    [[FOOT, 8], [FOOT, 8.5], [FOOT, 8.5], [FOOT, 8]],
    [[52, 16], [52, 20], [50, 24], [42, 23]],
    [[97, 27], [96, 34], [92, 40], [66, 38]],
  ];
  out.push(grid(3, 4, (r, c) => {
    const [y, z] = leaf[r][c];
    return [leafX[c] + (r === 2 ? -2 : 0), y, z, ((leafX[c] + 63) / 126) * 239, 482 - [0, 0.5, 1][r] * 195];
  }));
  return out;
}

// join flat lists of pieces into one mesh
const join = (geos, mat, name) => Object.assign(new THREE.Mesh(mergeGeometries(geos), mat), { name });

export default function make() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const g = canvas.getContext("2d");
  g.fillStyle = "#5a4a38"; // so no clear gap bleeds in between the parts
  g.fillRect(0, 0, S, S);
  paintPanel(g);
  cutRooster(g);
  paintRest(g);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const steel = new THREE.MeshStandardMaterial({ name: "painted steel", map, roughness: 0.55, metalness: 0.3, side: THREE.DoubleSide, alphaTest: 0.5 });
  const tissue = new THREE.MeshStandardMaterial({ name: "napkin paper", map, roughness: 0.95, metalness: 0, side: THREE.DoubleSide });

  const holder = new THREE.Group();
  holder.name = "napkin holder";
  holder.add(join([...base(), ...sides()], steel, "holder"), join(napkins(), tissue, "napkins"));
  return holder;
}
