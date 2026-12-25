import * as THREE from "three";

// Old wooden shape sorter cube, 150 mm, lid slid half open and tipped.
const O = 0.075, I = 0.065, C = 0.0042, H = 0.15, HB = 0.138, FL = 0.012;
const TAU = Math.PI * 2;

// ---------- noise ----------
const hash = (x, y) => {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const sm = (t) => t * t * (3 - 2 * t);
const vn = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), u = sm(x - i), v = sm(y - j);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const fbm = (x, y) => (vn(x, y) * 0.55 + vn(x * 2.3 + 17, y * 2.3 + 5) * 0.3 + vn(x * 5.1 + 3, y * 5.1 + 29) * 0.15);
const clamp = (t) => Math.max(0, Math.min(1, t));
const step = (e0, e1, x) => sm(clamp((x - e0) / (e1 - e0)));
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

// ---------- hole outlines (counter-clockwise) ----------
const ngon = (cx, cy, r, n, a0 = 0) => Array.from({ length: n }, (_, k) => [cx + r * Math.cos(a0 + (k / n) * TAU), cy + r * Math.sin(a0 + (k / n) * TAU)]);
const star = (cx, cy, R, r) => Array.from({ length: 10 }, (_, k) => {
  const a = Math.PI / 2 + (k / 10) * TAU, q = k % 2 ? r : R;
  return [cx + q * Math.cos(a), cy + q * Math.sin(a)];
});
const square = (cx, cy, s) => [[cx - s / 2, cy - s / 2], [cx + s / 2, cy - s / 2], [cx + s / 2, cy + s / 2], [cx - s / 2, cy + s / 2]];

const TRI_C = [0.035, 0.099];
const FRONT_HOLES = [
  square(-0.034, 0.101, 0.038),
  ngon(TRI_C[0], TRI_C[1], 0.0266, 3, Math.PI / 2),
  ngon(-0.034, 0.047, 0.0222, 16, Math.PI / 16),
  star(0.033, 0.046, 0.027, 0.0128),
];
const LID_HOLES = [square(-0.029, 0.031, 0.034), star(0.022, -0.012, 0.026, 0.0122)];

const segDist = (px, py, a, b) => {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const t = clamp(((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy));
  return Math.hypot(px - a[0] - dx * t, py - a[1] - dy * t);
};
const polyDist = (px, py, polys) => {
  let d = 1;
  for (const p of polys) for (let k = 0; k < p.length; k++) d = Math.min(d, segDist(px, py, p[k], p[(k + 1) % p.length]));
  return d;
};

// ---------- split in the +X side, along the upright grain (z, y) ----------
const SZ = 0.012;
const SPLIT = [[SZ + 0.0076, H - C], [SZ + 0.0036, 0.116], [SZ + 0.0012, 0.092], [SZ - 0.0034, 0.058], [SZ - 0.0026, 0.098], [SZ - 0.0066, H - C]];

// ---------- texture ----------
const S = 512;
const CELLS = {
  front: [3, 3, 164, 164, -O, O, 0, H],
  right: [173, 3, 164, 164, -O, O, 0, H],
  left: [343, 3, 164, 164, -O, O, 0, H],
  back: [3, 173, 164, 164, -O, O, 0, H],
  lid: [173, 173, 164, 164, -0.072, 0.072, -0.072, 0.072],
  bottom: [343, 173, 164, 164, -O, O, -O, O],
  inside: [3, 343, 164, 164, -O, O, 0, H],
  floor: [173, 343, 100, 100, -I, I, -I, I],
  rim: [279, 343, 110, 110, -O, O, -O, O],
  wall: [395, 343, 114, 30, 0, 1, 0, 1],
  brick: [395, 379, 54, 54, -0.026, 0.026, -0.026, 0.026],
  brickEdge: [455, 379, 54, 22, 0, 1, 0, 1],
  ochre: [395, 439, 54, 54, -0.024, 0.024, -0.024, 0.024],
  ochreEdge: [455, 407, 54, 22, 0, 1, 0, 1],
  broken: [455, 435, 54, 26, 0, 1, 0, 1],
  lidSide: [173, 459, 210, 26, 0, 1, 0, 1],
};

const WOOD = [154, 141, 122], DARK = [82, 66, 52], STAIN = [88, 85, 78];
const BLUE = [74, 92, 109], BRICK = [128, 66, 51], OCHRE = [154, 130, 82];

// fine grain, soft unevenness and faint long wood streaks
function wood(base, along, across, px, py, seed) {
  let k = 1 + (fbm(along * 28 + seed, across * 28) - 0.5) * 0.17;
  k += (vn(along * 22 + seed * 3, across * 430 + vn(along * 40, across * 60 + seed) * 2.2) - 0.5) * 0.14;
  k += (hash(px, py) - 0.5) * 0.055;
  return mul(base, k);
}
function handled(c, d, a, b, amt = 1) {
  const w = 0.003 + fbm(a * 75 + 9, b * 75) * 0.0095;
  const t = (1 - step(w * 0.35, w * 1.5, d)) * (0.45 + fbm(a * 130, b * 130 + 4) * 0.55);
  return mix(c, DARK, clamp(t * 0.82 * amt));
}
function grimed(c, d, a, b) {
  const some = step(0.3, 0.72, fbm(a * 52 + 13, b * 52 + 2));
  const w = 0.0007 + fbm(a * 140, b * 140 + 6) * 0.0036 * some;
  return mix(c, DARK, (1 - step(w * 0.2, w * 1.4, d)) * (0.2 + some * 0.42));
}
// grey water stain creeping up from the foot, one ragged band round the box
function stained(c, s, y, px, py) {
  const q = (s / 0.6) * TAU, ux = Math.cos(q) * 1.15, uy = Math.sin(q) * 1.15;
  const h = 0.022 + vn(ux + 7.3, uy + 2.1) * 0.042 + vn(ux * 2.1 + 1.7, uy * 2.1 + 9.4) * 0.016;
  // faint upright fingers where it soaks on up the grain
  const e = y - h - (vn(s * 210, y * 28) - 0.5) * 0.007;
  const inside = 1 - step(-0.009, 0.017, e);
  c = mix(c, [72, 71, 66], inside * (0.7 + fbm(s * 30 + 2, y * 30) * 0.26));
  const tide = Math.exp(-(((e + 0.005) / 0.0065) ** 2)) * fbm(s * 24, 11) * 0.34;
  c = mix(c, [78, 72, 63], tide);
  c = mix(c, [66, 58, 48], (1 - step(0.002, 0.014, y)) * 0.45);
  return mul(c, 1 + (hash(px + 7, py) - 0.5) * 0.03);
}

const PAINT = {
  front(a, b, px, py) {
    let c = wood(WOOD, a, b, px, py, 1);
    c = stained(c, a + O, b, px, py);
    c = handled(c, Math.min(a + O, O - a, b, H - b), a, b);
    return grimed(c, polyDist(a, b, FRONT_HOLES), a, b);
  },
  right(a, b, px, py) { // a = -z
    let c = wood(WOOD, b, a, px, py, 2);
    c = stained(c, 0.15 + a + O, b, px, py);
    c = handled(c, Math.min(a + O, O - a, b, H - b), a, b);
    const z = -a;
    let d = 1;
    for (let k = 0; k < SPLIT.length - 1; k++) d = Math.min(d, segDist(z, b, SPLIT[k], SPLIT[k + 1]));
    c = mix(c, DARK, (1 - step(0.0004, 0.0028, d)) * 0.55);
    // hairline running on down the grain, thinning to nothing
    if (b < 0.06 && b > 0.018) {
      const t = (0.06 - b) / 0.042, zc = SZ - 0.0034 - t * 0.004 + (vn(b * 130, 3) - 0.5) * 0.0022;
      c = mix(c, [58, 46, 36], (1 - step(0, 0.0017 * (1 - t) + 0.0002, Math.abs(z - zc))) * (1 - t * 0.6));
    }
    return c;
  },
  left(a, b, px, py) {
    let c = wood(WOOD, b, a, px, py, 3);
    c = stained(c, 0.45 + a + O, b, px, py);
    return handled(c, Math.min(a + O, O - a, b, H - b), a, b);
  },
  back(a, b, px, py) {
    let c = wood(WOOD, a, b, px, py, 4);
    c = stained(c, 0.3 + a + O, b, px, py);
    let d = Math.min(a + O, O - a, b);
    d = Math.min(d, Math.abs(a) < I ? Math.abs(HB - b) : H - b);
    return handled(c, d, a, b);
  },
  lid(a, b, px, py) {
    let c = wood(BLUE, a, b, px, py, 5);
    c = mix(c, [92, 106, 119], step(0.35, 0.8, fbm(a * 17 + 4, b * 17)) * 0.45); // faded
    const d = Math.min(a + 0.063, 0.063 - a, b + 0.07, 0.07 - b, polyDist(a, b, LID_HOLES));
    // rubbed stretches: by chance, and where fingers go (star points, front and side edges)
    let some = step(0.32, 0.66, fbm(a * 38 + 2, b * 38 + 7));
    for (const [u, v, r] of [[0.004, -0.02, 0.017], [0.036, 0.004, 0.012], [-0.018, -0.07, 0.022], [-0.063, 0.008, 0.02]])
      some = Math.max(some, 1 - step(r * 0.3, r, Math.hypot(a - u, b - v) + (fbm(a * 120, b * 120) - 0.5) * 0.008));
    const w = some * (0.0025 + fbm(a * 110, b * 110) * 0.0075);
    const worn = (1 - step(w * 0.2, w * 1.35 + 0.0001, d + (fbm(a * 260, b * 260) - 0.5) * 0.0022)) * some;
    c = mix(c, wood([126, 112, 93], a, b, px, py, 5), worn * 0.88);
    return mix(c, DARK, (1 - step(0.0004, 0.0035, d)) * fbm(a * 70 + 4, b * 70) * 0.42);
  },
  bottom(a, b, px, py) {
    let c = wood(WOOD, a, b, px, py, 6);
    c = mix(c, STAIN, 0.5 + (fbm(a * 40, b * 40) - 0.5) * 0.4);
    return handled(c, Math.min(a + O, O - a, b + O, O - b), a, b);
  },
  inside(a, b, px, py) {
    const c = wood([92, 76, 59], a, b, px, py, 7);
    let k = 0.3 + step(0.03, 0.15, b) * 0.6;
    k *= 0.72 + 0.28 * step(0, 0.022, I - Math.abs(a));
    return mul(c, k);
  },
  floor(a, b, px, py) {
    const c = wood([74, 62, 50], a, b, px, py, 8);
    const d = Math.min(I - Math.abs(a), I - Math.abs(b));
    return mul(c, (0.45 + 0.55 * step(0, 0.03, d)) * (0.8 + 0.2 * step(-0.04, 0.06, b)));
  },
  rim(a, b, px, py) {
    const c = wood(WOOD, Math.abs(a) > I ? b : a, Math.abs(a) > I ? a : b, px, py, 9);
    const d = Math.min(O - Math.abs(a), O - Math.abs(b));
    return handled(mul(c, 0.96), d, a, b);
  },
  wall(u, v, px, py) { // v: 1 at the outer face, 0 inside
    const c = wood([128, 110, 89], u * 0.4, v * 0.02, px, py, 10);
    return mix(mul(c, 0.36), c, step(0.05, 1, v));
  },
  brick(a, b, px, py) {
    let c = wood(BRICK, a, b, px, py, 11);
    c = mix(c, [138, 96, 82], step(0.35, 0.8, fbm(a * 60, b * 60 + 8)) * 0.55);
    return handled(c, 0.02 - Math.hypot(a, b) * 0.85, a, b, 0.45);
  },
  brickEdge(u, v, px, py) { return wood([96, 55, 44], u * 0.05, v * 0.02, px, py, 12); },
  ochre(a, b, px, py) {
    let c = wood(OCHRE, a, b, px, py, 13);
    c = mix(c, [160, 147, 112], step(0.4, 0.8, fbm(a * 60, b * 60)) * 0.45);
    return mix(c, DARK, step(0.012, 0.022, Math.hypot(a, b)) * 0.35);
  },
  ochreEdge(u, v, px, py) { return wood([122, 101, 66], u * 0.05, v * 0.02, px, py, 14); },
  broken(u, v, px, py) {
    const c = wood([152, 132, 108], u * 0.05, v * 0.03, px, py, 15);
    return mul(c, 0.9 + fbm(u * 14, v * 5) * 0.2);
  },
  lidSide(u, v, px, py) {
    let c = wood(mul(BLUE, 0.86), u * 0.5, v * 0.012, px, py, 16);
    const w = 0.02 + step(0.4, 0.75, fbm(u * 13, 3)) * 0.3;
    c = mix(c, [112, 96, 77], 1 - step(w * 0.5, w * 1.4, Math.min(v, 1 - v)));
    return mix(c, DARK, step(0.45, 0.8, fbm(u * 13 + 6, v * 3)) * 0.45);
  },
};

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  const img = g.createImageData(S, S);
  for (let k = 0; k < img.data.length; k += 4) img.data.set([120, 105, 86, 255], k);
  const P = 3;
  for (const name in CELLS) {
    const [x, y, w, h, a0, a1, b0, b1] = CELLS[name];
    for (let j = -P; j < h + P; j++) for (let i = -P; i < w + P; i++) {
      const px = x + i, py = y + j;
      if (px < 0 || py < 0 || px >= S || py >= S) continue;
      const a = a0 + ((i + 0.5) / w) * (a1 - a0), b = b1 - ((j + 0.5) / h) * (b1 - b0);
      const c = PAINT[name](a, b, px, py);
      const k = (py * S + px) * 4;
      img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2];
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const uv = (cell, a, b) => {
  const [x, y, w, h, a0, a1, b0, b1] = CELLS[cell];
  return [(x + ((a - a0) / (a1 - a0)) * w) / S, 1 - (y + (1 - (b - b0) / (b1 - b0)) * h) / S];
};

// ---------- mesh builder ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
class Builder {
  constructor() { this.p = []; this.n = []; this.t = []; }
  // winding is chosen to agree with the normals given
  tri(p, t, n) {
    const f = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0]));
    const s = n[0].clone().add(n[1]).add(n[2]);
    const o = f.dot(s) < 0 ? [0, 2, 1] : [0, 1, 2];
    for (const k of o) { this.p.push(p[k].x, p[k].y, p[k].z); this.n.push(n[k].x, n[k].y, n[k].z); this.t.push(...t[k]); }
  }
  quad(p, t, n) {
    if (!Array.isArray(n)) n = [n, n, n, n];
    this.tri([p[0], p[1], p[2]], [t[0], t[1], t[2]], [n[0], n[1], n[2]]);
    this.tri([p[0], p[2], p[3]], [t[0], t[2], t[3]], [n[0], n[2], n[3]]);
  }
  // flat polygon with holes: pts in (a,b), to3 places them, cell paints them
  face(contour, holes, to3, cell, n, toUv = (q) => q) {
    const v = (a) => a.map((q) => new THREE.Vector2(q[0], q[1]));
    const all = contour.concat(...holes);
    for (const f of THREE.ShapeUtils.triangulateShape(v(contour), holes.map(v))) {
      const q = f.map((i) => all[i]);
      this.tri(q.map((p) => to3(p[0], p[1])), q.map((p) => uv(cell, ...toUv(p))), [n, n, n]);
    }
  }
  mesh(mat, name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

// hole walls between depth w1 (outer) and w0 (inner); normals point into the hole
function holeWalls(B, holes, to3, dirTo3, w0, w1) {
  for (const h of holes) {
    let run = 0;
    for (let k = 0; k < h.length; k++) {
      const a = h[k], b = h[(k + 1) % h.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = dirTo3(-(b[1] - a[1]) / L, (b[0] - a[0]) / L);
      const u0 = (run % 0.09) / 0.12, u1 = u0 + L / 0.12;
      B.quad([to3(...a, w1), to3(...b, w1), to3(...b, w0), to3(...a, w0)],
        [uv("wall", u0, 1), uv("wall", u1, 1), uv("wall", u1, 0), uv("wall", u0, 0)], n);
      run += L;
    }
  }
}

function buildBox(B) {
  const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
  const nX = V(-1, 0, 0), nY = V(0, -1, 0), nZ = V(0, 0, -1);
  const e = O - C;
  // outer faces
  B.face([[-e, C], [e, C], [e, H - C], [-e, H - C]], FRONT_HOLES, (a, b) => V(a, b, O), "front", Z);
  const rightPoly = [[e, C], [-e, C], [-e, H - C], ...SPLIT.slice().reverse(), [e, H - C]]; // (z,y)
  B.face(rightPoly, [], (z, y) => V(O, y, z), "right", X, (q) => [-q[0], q[1]]);
  B.face([[-e, C], [e, C], [e, H - C], [-e, H - C]], [], (z, y) => V(-O, y, z), "left", nX);
  const backPoly = [[-e, C], [e, C], [e, H - C], [I, H - C], [I, HB], [-I, HB], [-I, H - C], [-e, H - C]]; // a = -x
  B.face(backPoly, [], (a, b) => V(-a, b, -O), "back", nZ);
  B.face([[-e, -e], [e, -e], [e, e], [-e, e]], [], (x, z) => V(x, 0, z), "bottom", nY);

  // rounded edges: each strip takes both neighbours' normals
  const sides = [
    { n: Z, cell: "front", pos: (a, y, d) => V(a, y, d), a: (p) => p.x },
    { n: X, cell: "right", pos: (a, y, d) => V(d, y, -a), a: (p) => -p.z },
    { n: nZ, cell: "back", pos: (a, y, d) => V(-a, y, -d), a: (p) => -p.x },
    { n: nX, cell: "left", pos: (a, y, d) => V(-d, y, a), a: (p) => p.z },
  ];
  for (let k = 0; k < 4; k++) {
    const s = sides[k], t = sides[(k + 1) % 4];
    const p0 = s.pos(e, C, O), p1 = s.pos(e, H - C, O), q0 = t.pos(-e, C, O), q1 = t.pos(-e, H - C, O);
    B.quad([p0, q0, q1, p1],
      [uv(s.cell, e, C), uv(s.cell, O, C), uv(s.cell, O, H - C), uv(s.cell, e, H - C)],
      [s.n, t.n, t.n, s.n]);
    // bottom strip
    const l = s.pos(-e, C, O), r = s.pos(e, C, O), bl = s.pos(-e, 0, e), br = s.pos(e, 0, e);
    B.quad([l, r, br, bl], [uv(s.cell, -e, C), uv(s.cell, e, C), uv(s.cell, e, 0), uv(s.cell, -e, 0)], [s.n, s.n, nY, nY]);
    // corners, bottom and top
    B.tri([p0, q0, s.pos(e, 0, e)], [uv(s.cell, e, C), uv(s.cell, O, C), uv(s.cell, e, 0)], [s.n, t.n, nY]);
    B.tri([p1, q1, s.pos(e, H, e)], [uv(s.cell, e, H - C), uv(s.cell, O, H - C), uv(s.cell, e, H)], [s.n, t.n, Y]);
  }
  // top edge strips (split on the right, open at the back for the lid)
  const top = (s, a0, a1, b0 = a0, b1 = a1) => {
    B.quad([s.pos(a0, H - C, O), s.pos(a1, H - C, O), s.pos(b1, H, e), s.pos(b0, H, e)],
      [uv(s.cell, a0, H - C), uv(s.cell, a1, H - C), uv(s.cell, b1, H), uv(s.cell, b0, H)], [s.n, s.n, Y, Y]);
  };
  const zA = SPLIT[0][0], zB = SPLIT[SPLIT.length - 1][0];
  top(sides[0], -e, e);
  top(sides[3], -e, e);
  top(sides[1], -e, -zA);
  top(sides[1], -zB, e);
  top(sides[2], -e, -I);
  top(sides[2], I, e);

  // rim of the three tall walls, with the split across the right one
  const rim = [[-e, e], [e, e], [e, zA], [I, zA], [I, zB], [e, zB], [e, -e], [I, -e], [I, I], [-I, I], [-I, -e], [-e, -e]];
  B.face(rim.map(([x, z]) => [x, -z]), [], (x, b) => V(x, H, -b), "rim", Y);
  // lid slot: low back rim and the two cheeks
  B.quad([V(-I, HB, -I), V(I, HB, -I), V(I, HB, -O), V(-I, HB, -O)],
    [uv("rim", -I, -I), uv("rim", I, -I), uv("rim", I, -O), uv("rim", -I, -O)], Y);
  for (const s of [-1, 1]) {
    B.quad([V(s * I, HB, -I), V(s * I, HB, -O), V(s * I, H, -e), V(s * I, H, -I)],
      [uv("rim", -I, -I), uv("rim", -I, -O), uv("rim", -O, -O), uv("rim", -O, -I)], V(-s, 0, 0));
    B.tri([V(s * I, HB, -O), V(s * I, H - C, -O), V(s * I, H, -e)],
      [uv("rim", -I, -O), uv("rim", -O, -O), uv("rim", -O, -I)], [V(-s, 0, 0), V(-s, 0, 0), V(-s, 0, 0)]);
  }

  // inside, dim
  B.face([[-I, FL], [I, FL], [I, H], [-I, H]], FRONT_HOLES, (a, b) => V(a, b, I), "inside", nZ);
  const rightIn = [[I, FL], [-I, FL], [-I, H], [zB, H], ...SPLIT.slice(1, -1).reverse(), [zA, H], [I, H]];
  B.face(rightIn, [], (z, y) => V(I, y, z), "inside", nX);
  B.face([[-I, FL], [I, FL], [I, H], [-I, H]], [], (z, y) => V(-I, y, z), "inside", X);
  B.face([[-I, FL], [I, FL], [I, HB], [-I, HB]], [], (x, y) => V(x, y, -I), "inside", Z);
  B.face([[-I, -I], [I, -I], [I, I], [-I, I]], [], (x, z) => V(x, FL, z), "floor", Y);

  holeWalls(B, FRONT_HOLES, (a, b, w) => V(a, b, w), (a, b) => V(a, b, 0), I, O);

  // the two faces of the split
  const pts = SPLIT.map((p, k) => (k === 0 || k === SPLIT.length - 1 ? [p[0], H] : p));
  for (let k = 0; k < pts.length - 1; k++) {
    const a = pts[k], b = pts[k + 1];
    const dz = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dz, dy);
    let nz = -dy / L, ny = dz / L;
    if (nz * (SZ - (a[0] + b[0]) / 2) < 0) { nz = -nz; ny = -ny; }
    B.quad([V(O, a[1], a[0]), V(O, b[1], b[0]), V(I, b[1], b[0]), V(I, a[1], a[0])],
      [uv("wall", 0.1, 0.22), uv("wall", 0.5, 0.22), uv("wall", 0.5, 0.02), uv("wall", 0.1, 0.02)], V(0, ny, nz));
  }
  // close the split across the outer edge rounding
  for (const z of [zA, zB]) {
    const n = V(0, 0, z > SZ ? -1 : 1);
    B.tri([V(O, H - C, z), V(e, H, z), V(e, H - C, z)], [uv("wall", 0.2, 1), uv("wall", 0.3, 0.8), uv("wall", 0.25, 0.8)], [n, n, n]);
  }
}

// prism with rounded (bevelled) edges. contour is counter-clockwise in (a,b); w runs -d..d
function prism(B, o) {
  const { contour, holes = [], d, c, to3, dirTo3, top, topUv, side, edge, bottomBevel = true, edgeSkip = () => false } = o;
  const n = contour.length;
  const en = contour.map((a, k) => {
    const b = contour[(k + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [(b[1] - a[1]) / L, -(b[0] - a[0]) / L];
  });
  const inset = contour.map((p, k) => {
    const n1 = en[(k + n - 1) % n], n2 = en[k], q = c / (1 + n1[0] * n2[0] + n1[1] * n2[1]);
    return [p[0] - (n1[0] + n2[0]) * q, p[1] - (n1[1] + n2[1]) * q];
  });
  const W = dirTo3(0, 0, 1), Wn = dirTo3(0, 0, -1);
  B.face(inset, holes, (a, b) => to3(a, b, d), top, W, topUv);
  B.face(bottomBevel ? inset : contour, holes, (a, b) => to3(a, b, -d), top, Wn, topUv);
  let run = 0;
  const total = contour.reduce((s, a, k) => s + Math.hypot(contour[(k + 1) % n][0] - a[0], contour[(k + 1) % n][1] - a[1]), 0);
  for (let k = 0; k < n; k++) {
    const j = (k + 1) % n, a = contour[k], b = contour[j];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const u0 = run / total, u1 = (run += L) / total;
    const nn = dirTo3(en[k][0], en[k][1], 0);
    const [sc, ec] = edgeSkip(k) ? ["broken", "broken"] : [side, edge];
    const lo = bottomBevel ? -d + c : -d;
    B.quad([to3(...a, lo), to3(...b, lo), to3(...b, d - c), to3(...a, d - c)],
      [uv(sc, u0, 0.1), uv(sc, u1, 0.1), uv(sc, u1, 0.9), uv(sc, u0, 0.9)], nn);
    const strip = (w0, w1, N) => B.quad([to3(...a, w0), to3(...b, w0), to3(...inset[j], w1), to3(...inset[k], w1)],
      [uv(ec, u0, 0.3), uv(ec, u1, 0.3), uv(ec, u1, 0.7), uv(ec, u0, 0.7)], [nn, nn, N, N]);
    strip(d - c, d, W);
    if (bottomBevel) strip(-d + c, -d, Wn);
  }
}

export default function make() {
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.82, metalness: 0 });
  const group = new THREE.Group();
  group.name = "shape sorter";

  const box = new Builder();
  buildBox(box);
  group.add(box.mesh(mat, "box"));

  // lid: (a, b) = (x, -z), thickness up; chipped at the back right corner
  const lw = 0.063, lh = 0.07, t = 0.005;
  const lid = new Builder();
  const to3 = (a, b, w) => V(a, w, -b), dir = (a, b, w) => V(a, w, -b);
  prism(lid, {
    contour: [[-lw, -lh], [lw, -lh], [lw, lh - 0.032], [lw - 0.014, lh - 0.019], [lw - 0.027, lh], [-lw, lh]],
    holes: LID_HOLES, d: t, c: 0.0026, to3, dirTo3: dir, top: "lid", side: "lidSide", edge: "lidSide",
    bottomBevel: false, edgeSkip: (k) => k === 2 || k === 3,
  });
  holeWalls(lid, LID_HOLES, to3, (a, b) => dir(a, b, 0), -t, t);
  const lidMesh = lid.mesh(mat, "lid");
  // rests on the inner edge of the low back wall, front end dropped into the box
  const tilt = 0.31, zc = -0.059, yUnder = HB + (-I - zc) * Math.tan(tilt);
  lidMesh.rotation.set(tilt, 0.022, 0, "YXZ");
  lidMesh.position.set(0, yUnder + t / Math.cos(tilt), zc);
  group.add(lidMesh);

  // triangle block, jammed halfway into its hole
  const tri = new Builder();
  const corners = ngon(0, 0, 0.0232, 3, Math.PI / 2);
  const cut = [];
  for (let k = 0; k < 3; k++) {
    const p = corners[k], q = corners[(k + 2) % 3], r = corners[(k + 1) % 3], f = 0.11;
    cut.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f], [p[0] + (r[0] - p[0]) * f, p[1] + (r[1] - p[1]) * f]);
  }
  prism(tri, {
    contour: cut, d: 0.021, c: 0.0028, to3: (a, b, w) => V(a, b, w), dirTo3: (a, b, w) => V(a, b, w),
    top: "brick", side: "brickEdge", edge: "brickEdge",
  });
  // the long faces read in the same paint as the ends
  const triMesh = tri.mesh(mat, "block triangle");
  sideUv(triMesh.geometry, "brick", "brickEdge");
  triMesh.position.set(TRI_C[0], TRI_C[1] - 0.0004, O + 0.001);
  triMesh.rotation.set(0.07, -0.08, 0.12);
  group.add(triMesh);

  // round block lying on the floor inside
  const rnd = new Builder();
  const R = 0.02, hl = 0.018, N = 16;
  const ring = ngon(0, 0, R, N, 0);
  for (const s of [-1, 1]) {
    rnd.face(ring, [], (a, b) => V(a, b, s * hl), "ochre", V(0, 0, s));
  }
  for (let k = 0; k < N; k++) {
    const a = ring[k], b = ring[(k + 1) % N];
    const na = V(a[0] / R, a[1] / R, 0), nb = V(b[0] / R, b[1] / R, 0);
    const u0 = -0.018 + (k % 5) * 0.004;
    rnd.quad([V(a[0], a[1], -hl), V(b[0], b[1], -hl), V(b[0], b[1], hl), V(a[0], a[1], hl)],
      [uv("ochre", u0, -0.012), uv("ochre", u0 + 0.008, -0.012), uv("ochre", u0 + 0.008, 0.012), uv("ochre", u0, 0.012)],
      [na, nb, nb, na]);
  }
  const rndMesh = rnd.mesh(mat, "block round");
  rndMesh.position.set(-0.0385, FL + R, 0.0385);
  rndMesh.rotation.set(0, 0.62, 0);
  group.add(rndMesh);

  return group;
}

// repaint a prism's long faces from the face cell (they were laid on the edge strip)
function sideUv(g, face, edge) {
  const p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv;
  for (let i = 0; i < p.count; i += 3) {
    if (Math.abs(n.getZ(i)) + Math.abs(n.getZ(i + 1)) + Math.abs(n.getZ(i + 2)) > 0.01) continue;
    const m = V(0, 0, 0);
    for (let k = 0; k < 3; k++) m.add(V(n.getX(i + k), n.getY(i + k), 0));
    m.normalize();
    for (let k = 0; k < 3; k++) {
      const along = -m.y * p.getX(i + k) + m.x * p.getY(i + k);
      t.setXY(i + k, ...uv(face, along * 0.9, p.getZ(i + k) * 0.8));
    }
  }
}
