// Covered butter dish, pale dull-green pressed glass, one corner of the cover broken away.
// Authored in millimetres, returned in metres.
import * as THREE from "three";

const SIZE = 512;
const K = 1.9; // texture pixels per mm on the cover and the plate top

// Rounded rectangle seen from above, 12 points, two segments per corner.
// Order: front-right corner (0-2), back-right (3-5), back-left (6-8), front-left (9-11).
function outline(a, b, r) {
  const centres = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
  const pts = [];
  centres.forEach(([sx, sz], q) => {
    for (let k = 0; k < 3; k++) {
      const t = (q * 90 + k * 45) * Math.PI / 180;
      const nx = Math.sin(t), nz = Math.cos(t);
      pts.push({ x: sx * (a - r) + r * nx, z: sz * (b - r) + r * nz, nx, nz });
    }
  });
  let s = 0;
  pts.forEach((p, i) => {
    if (i) {
      const o = pts[i - 1];
      const chord = Math.hypot(p.x - o.x, p.z - o.z);
      s += (i % 3) ? r * Math.PI / 4 : chord; // arc length on corners
    }
    p.s = s;
  });
  return pts;
}

const PLATE = { base: outline(87, 47, 19), rim: outline(95, 55, 24), lip: outline(89, 49, 20), floor: outline(84.5, 44.5, 17) };
const COVER = { low: outline(78, 42, 16), top: outline(69, 33, 7) };
const Y_FLOOR = 8, Y_LIP = 17, Y_SHOULDER = 60, Y_TOP = 69, Y_CEIL = 61, Y_GRIP = 80;
const CHAMFER = Math.hypot(Y_TOP - Y_SHOULDER, 9);
const HALF_COVER = COVER.low[6].s;
const HALF_PLATE = PLATE.rim[6].s;
const SLANT = Math.hypot(8, Y_LIP);
const K_SIDE = 508 / HALF_PLATE;

// ---------------------------------------------------------------- texture

function hash(x, y, seed) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, seed) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, seed), b = hash(xi + 1, yi, seed);
  const c = hash(xi, yi + 1, seed), d = hash(xi + 1, yi + 1, seed);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const fbm = (x, y, seed) => noise(x, y, seed) * 0.55 + noise(x * 2.3, y * 2.3, seed + 1) * 0.3 + noise(x * 5.1, y * 5.1, seed + 2) * 0.15;
const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];

const GLASS = [147, 166, 138];
const DIRT = [88, 79, 57];
const GREASE = [116, 101, 72];
const FILM = [82, 72, 52];

// Plain glass: soft milky clouding and a very fine grain.
function glass(px, py) {
  const cloud = fbm(px / 46, py / 46, 7) - 0.5;
  const grain = (noise(px / 1.6, py / 1.6, 11) - 0.5) * 0.075 + (hash(px, py, 3) - 0.5) * 0.028;
  let c = mix(GLASS, cloud > 0 ? [170, 184, 159] : [130, 151, 126], Math.min(1, Math.abs(cloud) * 1.5));
  return c.map((v) => v * (1 + grain));
}

// A moulded groove at signed distance d (mm) from its centre line; positive d is the lit side.
// wx, wy place the dirt so it gathers unevenly along the line.
function groove(c, d, wx, wy, along = 1) {
  if (Math.abs(d) > 4 || along <= 0) return c;
  const load = smooth(0.25, 0.75, fbm(wx / 17, wy / 17, 23));
  c = mix(c, [202, 214, 190], 0.6 * Math.exp(-(((d - 1.2) / 0.55) ** 2)) * along);
  c = mix(c, [101, 118, 96], 0.55 * Math.exp(-(((d + 0.25) / 0.75) ** 2)) * along);
  const spread = 0.7 + load * 1.1 + (noise(wx / 2.1, wy / 2.1, 29) - 0.5) * 0.7;
  return mix(c, DIRT, clamp(Math.exp(-((d / Math.max(0.4, spread)) ** 2)) * (0.3 + 0.62 * load)) * along);
}

// Distance inside a rounded rectangle (positive inside).
function inset(x, z, a, b, r) {
  const qx = Math.abs(x) - (a - r), qz = Math.abs(z) - (b - r);
  return r - Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) - Math.min(Math.max(qx, qz), 0);
}

// Position round a closed loop, so the dirt noise has no seam where the paint repeats.
const loop = (u, v, len) => {
  const t = (u / len) * Math.PI * 2, r = len / (Math.PI * 2);
  return [Math.cos(t) * r + 90, Math.sin(t) * r + 90 + v * 1.7];
};

function coverWall(u, v, px, py) {
  let c = glass(px, py);
  // Two moulded bands low on the wall.
  c = groove(c, v - 15, ...loop(u, 0, HALF_COVER));
  c = groove(c, v - 20.5, ...loop(u, 37, HALF_COVER));
  // Three flutes on each rounded corner.
  for (const centre of [12.57, HALF_COVER - 124 - 12.57]) {
    for (const off of [-7, 0, 7]) {
      const du = u - centre - off;
      const along = smooth(22.5, 27, v) * smooth(53, 47, v);
      c = groove(c, du, u + off * 9, v, along);
    }
  }
  return c;
}

function coverTop(x, z, px, py) {
  let c = glass(px, py);
  c = groove(c, inset(x, z, 58, 25, 9), x, z);
  // Dirt packed round the foot of the grip.
  const d = -inset(x, z, 31, 7, 2);
  if (d < 6) {
    const edge = d + (fbm(x / 4, z / 4, 41) - 0.5) * 4;
    c = mix(c, DIRT, 0.72 * smooth(3.6, 0, edge) * (0.45 + 0.55 * noise(x / 14, z / 14, 43)));
  }
  return c;
}

function plateTop(x, z, px, py) {
  let c = glass(px, py);
  // Grease film: inside the lip, ragged toward the middle, heavier in places.
  const d = inset(x, z, 89, 49, 20);
  if (d > -0.6) {
    const heavy = fbm((x + 200) / 31, (z + 200) / 31, 51);
    // It has crept furthest in the corner the break now shows.
    const reach = 7 + 13 * smooth(0.28, 0.72, heavy) + 9 * smooth(34, 8, Math.hypot(x - 76, z - 36));
    const ragged = d + (fbm(x / 6, z / 6, 53) - 0.5) * 9;
    let film = smooth(reach, reach * 0.35, ragged) * (0.58 + 0.34 * smooth(0.3, 0.7, heavy));
    film *= 0.82 + 0.36 * fbm(x / 3.5, z / 3.5, 57);
    c = mix(c, GREASE, clamp(film));
    // Thicker where it has collected in the angle of floor and wall.
    const corner = Math.exp(-(((d - 4.5 + (noise(x / 5, z / 5, 59) - 0.5) * 3) / 2.6) ** 2));
    c = mix(c, FILM, corner * (0.3 + 0.55 * smooth(0.3, 0.75, heavy)));
  }
  // Soft shade on the floor under the cover, deeper away from the break.
  const covered = smooth(-1, 2, inset(x, z, 76, 40, 14));
  const far = smooth(8, 70, Math.hypot(x - 76, z - 40));
  c = c.map((n) => n * (1 - covered * (0.08 + 0.24 * far)));
  // Moulded line along the top of the lip.
  c = groove(c, inset(x, z, 92.2, 52.2, 22), x, z);
  return c;
}

function plateSide(u, v, px, py) {
  let c = glass(px, py);
  c = groove(c, v - (SLANT - 4.6), ...loop(u, 0, HALF_PLATE));
  c = groove(c, v - 4.2, ...loop(u, 31, HALF_PLATE));
  return c;
}

function makeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext("2d");
  const img = g.createImageData(SIZE, SIZE);
  for (let py = 0; py < SIZE; py++) {
    for (let px = 0; px < SIZE; px++) {
      let c;
      if (py < 126 && px < 434) c = coverWall(px / K, 64.7 - py / K, px, py);
      else if (py >= 126 && py < 167) c = plateSide((px - 2) / K_SIDE, SLANT - (py - 130) / K_SIDE, px, py);
      else if (py >= 167 && py < 382 && px < 364) c = plateTop(px / K - 95, (py - 170) / K - 55, px, py);
      else if (py >= 382 && px < 265) c = coverTop(px / K - 69, (py - 384) / K - 33, px, py);
      else if (px >= 365 && py >= 254 && py < 292) {
        // Broken edge: paler, with shallow shell-like ripples.
        const ripple = fbm((px + (py - 254) * 0.8) / 7, py / 19, 61) - 0.5;
        c = mix([193, 207, 182], ripple > 0 ? [218, 227, 205] : [138, 164, 134], Math.min(1, Math.abs(ripple) * 2.2));
        c = c.map((v) => v * (1 + (hash(px, py, 5) - 0.5) * 0.05));
      } else if (px >= 365 && py >= 292 && py < 342) {
        // Grip: plain, dirty at its foot.
        c = glass(px, py);
        const t = (338 - py) / 42 + (fbm(px / 9, py / 9, 67) - 0.5) * 0.5;
        c = mix(c, DIRT, 0.7 * smooth(0.45, 0.02, t));
      } else if (px >= 365 && py >= 167 && py < 252) {
        const shade = 0.58 + 0.3 * smooth(172, 248, py);
        c = glass(px, py).map((n) => n * shade);
      } else if (px >= 268 && px < 364 && py >= 386) c = glass(px, py).map((n) => n * 0.62);
      else c = glass(px, py);
      const i = (py * SIZE + px) * 4;
      img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------------------------------------------------------------- geometry

// A vertex: position (mm), texture pixel, and an optional normal.
const V = (p, t, n) => ({ p: new THREE.Vector3(...p), t, n: n ? new THREE.Vector3(...n).normalize() : null });

class Builder {
  constructor() { this.pos = []; this.uv = []; this.nor = []; }
  // The face points toward `out` (or along its vertex normals); winding is fixed to match.
  // With `out` null the winding is taken as given.
  tri(a, b, c, out) {
    const face = new THREE.Vector3().subVectors(b.p, a.p).cross(new THREE.Vector3().subVectors(c.p, a.p));
    if (out !== null) {
      const want = out ? new THREE.Vector3(...out) : new THREE.Vector3().add(a.n).add(b.n).add(c.n);
      if (face.dot(want) < 0) { [b, c] = [c, b]; face.negate(); }
    }
    face.normalize();
    for (const v of [a, b, c]) {
      this.pos.push(v.p.x / 1000, v.p.y / 1000, v.p.z / 1000);
      this.uv.push(v.t[0] / SIZE, 1 - v.t[1] / SIZE);
      const n = v.n || face;
      this.nor.push(n.x, n.y, n.z);
    }
  }
  quad(a, b, c, d, out) { this.tri(a, b, c, out); this.tri(a, c, d, out); }
  // Flat polygon, triangulated in the plane given by two axes.
  poly(verts, ax, ay, out) {
    const flat = verts.map((v) => new THREE.Vector2(v.p[ax], v.p[ay]));
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(flat, [])) this.tri(verts[i], verts[j], verts[k], out);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    return g;
  }
}

function buildDish() {
  const b = new Builder();
  const top = (x, z) => [(x + 95) * K, 170 + (z + 55) * K];
  const under = (x, z) => [368 + (x + 95) * 0.74, 348 + (z + 55) * 0.74];
  const sidePx = (s, v) => [2 + s * K_SIDE, 130 + (SLANT - v) * K_SIDE];
  for (let i = 0; i < 12; i++) {
    const j = (i + 1) % 12;
    // Outer flared wall; the back half reuses the front half's paint.
    const u0 = PLATE.rim[i % 6].s;
    const u1 = i % 6 === 5 ? HALF_PLATE : PLATE.rim[i % 6 + 1].s;
    const wall = (ring, k, y, u, v) => V([ring[k].x, y, ring[k].z], sidePx(u, v), [ring[k].nx * 0.9, -0.43, ring[k].nz * 0.9]);
    b.quad(wall(PLATE.base, i, 0, u0, 0), wall(PLATE.base, j, 0, u1, 0), wall(PLATE.rim, j, Y_LIP, u1, SLANT), wall(PLATE.rim, i, Y_LIP, u0, SLANT));
    // Lip top, shaded as a rounded edge.
    const lip = (ring, k, tilt) => V([ring[k].x, Y_LIP, ring[k].z], top(ring[k].x, ring[k].z), [ring[k].nx * tilt, 1, ring[k].nz * tilt]);
    b.quad(lip(PLATE.rim, i, 0.55), lip(PLATE.rim, j, 0.55), lip(PLATE.lip, j, -0.35), lip(PLATE.lip, i, -0.35));
    // Inner wall down to the floor.
    const inner = (ring, k, y) => V([ring[k].x, y, ring[k].z], top(ring[k].x, ring[k].z), [-ring[k].nx * 0.85, 0.52, -ring[k].nz * 0.85]);
    b.quad(inner(PLATE.lip, i, Y_LIP), inner(PLATE.lip, j, Y_LIP), inner(PLATE.floor, j, Y_FLOOR), inner(PLATE.floor, i, Y_FLOOR));
  }
  b.poly(PLATE.floor.map((p) => V([p.x, Y_FLOOR, p.z], top(p.x, p.z), [0, 1, 0])), "x", "z", [0, 1, 0]);
  b.poly(PLATE.base.map((p) => V([p.x, 0, p.z], under(p.x, p.z), [0, -1, 0])), "x", "z", [0, -1, 0]);
  return b.geometry();
}

function buildLid() {
  const b = new Builder();
  const { low, top } = COVER;
  const wallPx = (u, v) => [u * K, (64.7 - v) * K];
  const topPx = (x, z) => [(x + 69) * K, 384 + (z + 33) * K];

  // Where a point sits along the painted wall strip.
  const uFront = (x) => low[5].s + (x + 62);
  const uRight = (z) => low[2].s + (26 - z);
  const lowV = (p, u, y) => V([p.x, y, p.z], wallPx(u, y - Y_FLOOR), [p.nx, 0, p.nz]);
  const topV = (p, u) => V([p.x, Y_TOP, p.z], wallPx(u, Y_SHOULDER - Y_FLOOR + CHAMFER), [0, 1, 0]);
  const onTop = (x, z) => V([x, Y_TOP, z], topPx(x, z), [0, 1, 0]);

  // Whole wall segments, back and left.
  for (let i = 3; i < 11; i++) {
    const j = i + 1;
    const u0 = low[i % 6].s;
    const u1 = i % 6 === 5 ? HALF_COVER : low[i % 6 + 1].s;
    b.quad(lowV(low[i], u0, Y_FLOOR), lowV(low[j], u1, Y_FLOOR), lowV(low[j], u1, Y_SHOULDER), lowV(low[i], u0, Y_SHOULDER));
    b.quad(lowV(low[i], u0, Y_SHOULDER), lowV(low[j], u1, Y_SHOULDER), topV(top[j], u1), topV(top[i], u0));
  }

  // The break, outer and inner edges, from the foot of the front wall to the foot of the right wall.
  const B = [
    [19, 8, 42], [36, 19, 42], [29, 45, 42], [43, 60, 42], [42, 69, 33],
    [69, 69, 5], [78, 60, 12], [78, 34, -10], [78, 8, 9],
  ];
  const C = [
    [17, 8, 36], [33, 19, 36], [26, 45, 36], [40, 61, 36], [39, 61, 31],
    [66, 61, 4], [72, 61, 11], [72, 34, -11], [72, 8, 8],
  ];

  // Front wall and its rounded top, up to the break.
  const front = (q) => V(q, wallPx(uFront(q[0]), q[1] - Y_FLOOR), [0, 0, 1]);
  b.poly([lowV(low[11], uFront(-62), Y_FLOOR), ...B.slice(0, 4).map(front), lowV(low[11], uFront(-62), Y_SHOULDER)], "x", "y", [0, 0, 1]);
  const b4 = V(B[4], wallPx(uFront(B[4][0]), Y_SHOULDER - Y_FLOOR + CHAMFER), [0, 1, 0]);
  b.quad(lowV(low[11], uFront(-62), Y_SHOULDER), front(B[3]), b4, topV(top[11], uFront(-62)));

  // Right wall and its rounded top.
  const right = (q) => V(q, wallPx(uRight(q[2]), q[1] - Y_FLOOR), [1, 0, 0]);
  b.poly([lowV(low[3], uRight(-26), Y_FLOOR), lowV(low[3], uRight(-26), Y_SHOULDER), ...B.slice(6).map(right)], "z", "y", [1, 0, 0]);
  const b6 = V(B[5], wallPx(uRight(B[5][2]), Y_SHOULDER - Y_FLOOR + CHAMFER), [0, 1, 0]);
  b.quad(lowV(low[3], uRight(-26), Y_SHOULDER), right(B[6]), b6, topV(top[3], uRight(-26)));

  // Top face.
  b.poly([...top.slice(3, 12).map((p) => onTop(p.x, p.z)), ...B.slice(4, 6).map((q) => onTop(q[0], q[2]))], "x", "z", [0, 1, 0]);

  // Broken edge: the thickness of the glass.
  let run = 0;
  for (let i = 0; i < B.length - 1; i++) {
    const len = new THREE.Vector3(...B[i]).distanceTo(new THREE.Vector3(...B[i + 1]));
    const u0 = 368 + run * 0.8, u1 = 368 + (run + len) * 0.8;
    run += len;
    // Wound against the outer faces' edge along the break.
    b.quad(V(B[i + 1], [u1, 258]), V(B[i], [u0, 258]), V(C[i], [u0, 288]), V(C[i + 1], [u1, 288]), null);
  }

  // Inside of the cover: a plain square box, walls about 6 mm.
  const wallIn = (q) => V(q, [369 + ((q[0] + q[2] + 110) / 220) * 140, 172 + ((63 - q[1]) / 55) * 76]);
  const ceilIn = (q) => V(q, [272 + ((q[0] + 73) / 146) * 88, 392 + ((q[2] + 37) / 74) * 46]);
  const corners = [[72, -36], [-72, -36], [-72, 36]];
  for (let i = 0; i < 2; i++) {
    const [ax, az] = corners[i], [cx, cz] = corners[i + 1];
    b.quad(wallIn([ax, Y_FLOOR, az]), wallIn([cx, Y_FLOOR, cz]), wallIn([cx, Y_CEIL, cz]), wallIn([ax, Y_CEIL, az]), [-(ax + cx), 0, -(az + cz)]);
  }
  b.poly([[-72, Y_FLOOR, 36], ...C.slice(0, 4), [-72, Y_CEIL, 36]].map(wallIn), "x", "y", [0, 0, -1]);
  b.poly([...C.slice(6), [72, Y_FLOOR, -36], [72, Y_CEIL, -36]].map(wallIn), "z", "y", [-1, 0, 0]);
  b.poly([...C.slice(3, 7), ...corners.map(([x, z]) => [x, Y_CEIL, z])].map(ceilIn), "x", "z", [0, -1, 0]);

  // The cover's foot: the thickness of the rim, seen when it is lifted off.
  const rim = [
    B[8], ...low.slice(3, 12).map((p) => [p.x, Y_FLOOR, p.z]), B[0],
    C[0], ...[...corners].reverse().map(([x, z]) => [x, Y_FLOOR, z]), C[8],
  ];
  b.poly(rim.map((q) => V(q, topPx(q[0] * 0.8, q[2] * 0.7), [0, -1, 0])), "x", "z", [0, -1, 0]);

  // Ridge grip.
  const lo = [[-31, Y_TOP, 7], [31, Y_TOP, 7], [31, Y_TOP, -7], [-31, Y_TOP, -7]];
  const hi = [[-26, Y_GRIP, 3.5], [26, Y_GRIP, 3.5], [26, Y_GRIP, -3.5], [-26, Y_GRIP, -3.5]];
  const outs = [[0, 0.4, 1], [1, 0.4, 0], [0, 0.4, -1], [-1, 0.4, 0]];
  const side = (q, ax) => V(q, [440 + q[ax] * 2.1, q[1] === Y_TOP ? 338 : 312]);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, ax = i % 2 ? 2 : 0;
    b.quad(side(lo[i], ax), side(lo[j], ax), side(hi[j], ax), side(hi[i], ax), outs[i]);
  }
  const crest = hi.map((q) => V(q, [440 + q[0] * 2.1, 302 + q[2] * 2]));
  b.quad(...crest, [0, 1, 0]);
  return b.geometry();
}

export default function make() {
  const material = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.3, metalness: 0 });
  const group = new THREE.Group();
  group.name = "butter dish";
  const dish = new THREE.Mesh(buildDish(), material);
  dish.name = "dish";
  const lid = new THREE.Mesh(buildLid(), material);
  lid.name = "lid";
  group.add(dish, lid);
  return group;
}
