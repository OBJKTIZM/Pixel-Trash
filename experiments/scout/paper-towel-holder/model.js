import * as THREE from "three";

// Paper towel holder: dark-stained wood, the last card core and one torn scrap. Metres, front +Z.

const TEX = 512;
const BASE_R = 0.0775, BASE_H = 0.03;
const LEAN = THREE.MathUtils.degToRad(4.5); // post tips toward -X
const CORE_R = 0.022, CORE_H = 0.215, CORE_X = -0.006;
const deg = THREE.MathUtils.degToRad;

// atlas regions, in canvas pixels [x, y, w, h]
const R = {
  top: [0, 0, 256, 256],
  core: [256, 0, 192, 256],
  grain: [448, 0, 64, 256],
  side: [0, 256, 512, 64],
  paper: [0, 320, 96, 192],
  cap: [192, 320, 128, 128],
};
const uv = (reg, s, t) => { // s, t in 0..1, t = 0 at the bottom of the region
  const [x, y, w, h] = R[reg];
  return [(x + 1.5 + s * (w - 3)) / TEX, 1 - (y + h - 1.5 - t * (h - 3)) / TEX];
};

// ---------- paint ----------
function hash(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let xf = x - xi, yf = y - yi;
  xf = xf * xf * (3 - 2 * xf); yf = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
}
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.3 + 17, y * 2.3 + 5) * 0.3 + noise(x * 5.1 + 3, y * 5.1 + 29) * 0.15;
const clamp = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, k) => [c[0] + (d[0] - c[0]) * k, c[1] + (d[1] - c[1]) * k, c[2] + (d[2] - c[2]) * k];
const lift = (c, k) => [c[0] * (1 + k), c[1] * (1 + k), c[2] * (1 + k)];

const WOOD = [70, 43, 29];
// grain running along "along"; "across" is at right angles (both in pixels)
function wood(across, along, seed) {
  const wob = (noise(along / 70 + seed, across / 40) - 0.5) * 7;
  const streak = noise((across + wob) / 2.4 + seed * 9, along / 46) - 0.5;
  const fine = noise(across / 1.3 + seed, along / 9) - 0.5;
  const slow = fbm(across / 55 + seed * 3, along / 80) - 0.5;
  return mix(lift(WOOD, streak * 0.2 + fine * 0.09 + slow * 0.26), [86, 54, 35], clamp(slow * 1.2));
}

function paintTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const g = canvas.getContext("2d", { willReadFrequently: true });
  const img = g.createImageData(TEX, TEX);
  const put = (reg, fn) => {
    const [x0, y0, w, h] = R[reg];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const [c, a = 255] = fn(x, y, w, h);
      const i = ((y0 + y) * TEX + x0 + x) * 4;
      img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = a;
    }
  };

  // top of the base: planar, with flat rings of damp: a soft whitish bloom, broken, no edges
  const rings = [
    // centre x, z (mm), radius, arc start, arc length (radians), strength, seed
    [18, 27, 31, -0.9, 5.0, 1.0, 2.3],
    [-25, 17, 30, 0.2, 4.8, 0.9, 7.1],
    [17, -25, 30, 2.6, 4.9, 0.85, 11.7],
  ];
  put("top", (px, py, w) => {
    let c = wood(px, py, 1);
    const x = (px / (w - 1) - 0.5) * 156, z = (py / (w - 1) - 0.5) * 156;
    for (const [cx, cz, r, from, len, k, seed] of rings) {
      const dx = x - cx, dz = z - cz, a = Math.atan2(dz, dx);
      const ca = Math.cos(a), sa = Math.sin(a);
      const along = (((a - from) % 6.2832) + 6.2832) % 6.2832;
      const arc = smooth(0, 1.1, along) * smooth(len, len - 1.1, along);
      const d = Math.hypot(dx, dz) - r + (fbm(x / 9 + seed, z / 9) - 0.5) * 2.4;
      const width = 1.1 + 2.0 * noise(ca * 2.2 + seed * 5, sa * 2.2);
      const thin = 0.5 + 0.7 * noise(ca * 1.7 + seed * 3, sa * 1.7 + seed);
      const mott = 0.55 + 0.9 * fbm(x / 3.5 + seed, z / 3.5);
      const bloom = Math.exp(-Math.pow(d / width, 2)) * arc * thin * mott;
      const wash = smooth(-12, -2, d) * smooth(2, -2, d) * arc * mott;
      c = mix(c, [172, 154, 140], clamp((bloom * 0.55 + wash * 0.07) * k));
    }
    return [c];
  });

  // side of the base: a turned groove and worn-light folds (v follows the profile)
  put("side", (px, py, w, h) => {
    const t = 1 - py / (h - 1);
    let c = wood(py, px, 4);
    const line = (at, width) => Math.exp(-Math.pow((t - at) / width, 2));
    c = mix(c, [26, 15, 10], line(0.27, 0.028) * 0.75);
    c = mix(c, [124, 85, 58], line(0.215, 0.025) * 0.45);
    c = mix(c, [128, 89, 61], line(0.57, 0.028) * 0.35);
    c = mix(c, [30, 18, 12], line(0.0, 0.06) * 0.5);
    c = mix(c, [120, 84, 58], line(1.0, 0.04) * 0.15);
    return [c];
  });

  // post, arm and finial
  put("grain", (px, py) => [wood(px, py, 6)]);

  // top of the finial, projected from above, with one crack running off the crown
  put("cap", (px, py, w) => {
    const x = (px / (w - 1) - 0.5) * 40.8, z = (py / (w - 1) - 0.5) * 40.8; // mm
    let c = wood(px * 0.6, py * 0.6, 6);
    const line = x - (noise(z / 3.5, 2) - 0.5) * 2.4 - (noise(z / 1.3, 9) - 0.5) * 0.7;
    const half = z > 0 ? 1.3 * (1 - smooth(13, 20.2, z)) : 1.3 * (1 - smooth(0, 13, -z));
    if (half > 0.02) c = mix(c, [16, 8, 5], smooth(half + 0.3, half - 0.3, Math.abs(line)) * smooth(0, 0.25, half));
    return [c];
  });

  // card core: spiral seam, and tea-coloured damp climbing from the foot
  put("core", (px, py, w, h) => {
    const th = (px / w) * Math.PI * 2;
    const mm = (1 - py / (h - 1)) * CORE_H * 1000;
    let c = lift([142, 122, 100],
      (hash(px, py) - 0.5) * 0.045 + (noise(px / 2, py / 3) - 0.5) * 0.07 + (fbm(px / 34, py / 34) - 0.5) * 0.16);
    const pitch = 92;
    const s = ((((mm + (px / w) * pitch) / pitch) % 1) + 1) % 1;
    const d = (s < 0.5 ? s : s - 1) * pitch; // mm from the seam
    c = mix(c, [76, 61, 47], Math.exp(-Math.pow(d / 0.9, 2)) * 0.75);
    c = mix(c, [184, 166, 142], Math.exp(-Math.pow((d + 1.7) / 1.0, 2)) * 0.6);
    const cx = Math.cos(th), sx = Math.sin(th);
    const edge = 30 + (noise(cx * 1.4 + 3, sx * 1.4 + 8) - 0.5) * 44
      + 24 * Math.pow(Math.max(0, Math.cos(th - 0.5)), 3)
      + (fbm(px / 9, py / 9) - 0.5) * 13;
    const under = smooth(edge + 2.5, edge - 3.5, mm);
    const tide = Math.exp(-Math.pow((mm - edge + 2.5) / 3.2, 2));
    const depth = 0.42 + 0.4 * smooth(38, 0, mm) + (fbm(px / 15 + 40, py / 15) - 0.5) * 0.45;
    c = mix(c, [112, 74, 36], clamp(under * depth));
    c = mix(c, [84, 52, 26], clamp(tide * 0.62 * (0.45 + noise(px / 13, 4))));
    // a fainter, older tide above
    const old = edge + 11 + (noise(cx * 2 + 9, sx * 2) - 0.5) * 16;
    c = mix(c, [122, 90, 54], smooth(old + 2, old - 3, mm) * (1 - under) * 0.24
      + Math.exp(-Math.pow((mm - old + 1.5) / 1.8, 2)) * 0.22);
    return [c];
  });

  // towel scrap: quilted off-white, a perforation, frayed torn edges cut by alpha
  put("paper", (px, py, w, h) => {
    let c = lift([184, 176, 159], (hash(px, py + 99) - 0.5) * 0.04 + (fbm(px / 30, py / 30 + 7) - 0.5) * 0.11);
    // pressed dimples in staggered rows
    const row = Math.floor(py / 8), ex = ((px + (row % 2) * 4) % 9) - 4, ey = (py % 8) - 4;
    if (ex * ex + ey * ey < 5) c = lift(c, ey < 0 ? -0.06 : 0.035);
    if (Math.abs(py - h * 0.27) < 1 && px % 7 < 4) c = lift(c, -0.16);
    const bite = (p, seed) => 1 + noise(p / 11 + seed, 1) * 7 + noise(p / 4 + seed, 2) * 4;
    const gone = py < bite(px, 3) || h - 1 - py < bite(px, 21) || px < bite(py, 40) || w - 1 - px < bite(py, 57);
    return [c, gone ? 80 : 255]; // colour kept, so no dark fringe
  });

  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------- mesh ----------
function builder() {
  const tris = [];
  const tri = (a, b, c, group) => tris.push({ v: [a, b, c], group });
  const quad = (a, b, c, d, group) => { tri(a, b, c, group); tri(a, c, d, group); };
  // vertices are { p: Vector3, t: [u, v] }; normals are shared within a smoothing group
  const mesh = (name, material) => {
    const key = (v, g) => `${g}|${v.p.x.toFixed(6)},${v.p.y.toFixed(6)},${v.p.z.toFixed(6)}`;
    const sum = new Map();
    for (const { v, group } of tris) {
      const n = new THREE.Vector3().subVectors(v[1].p, v[0].p).cross(new THREE.Vector3().subVectors(v[2].p, v[0].p));
      for (const q of v) {
        const k = key(q, group);
        if (!sum.has(k)) sum.set(k, new THREE.Vector3());
        sum.get(k).add(n);
      }
    }
    const pos = [], nor = [], tex = [];
    for (const { v, group } of tris) for (const q of v) {
      const n = q.n || sum.get(key(q, group)).clone().normalize();
      pos.push(q.p.x, q.p.y, q.p.z); nor.push(n.x, n.y, n.z); tex.push(q.t[0], q.t[1]);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(tex, 2));
    const m = new THREE.Mesh(geo, material);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    return m;
  };
  return { tri, quad, mesh };
}
const vert = (x, y, z, t) => ({ p: new THREE.Vector3(x, y, z), t });
const ring = (r, y, n, tfn) => Array.from({ length: n + 1 }, (_, i) => {
  const a = (i % n) / n * Math.PI * 2;
  return vert(r * Math.sin(a), y, r * Math.cos(a), tfn(i / n, a));
});
const band = (b, lo, hi, group) => { for (let i = 0; i < lo.length - 1; i++) b.quad(lo[i], lo[i + 1], hi[i + 1], hi[i], group); };

function makeBase(mat) {
  const b = builder(), N = 18;
  const side = (r, y, t, nr, ny) => {
    const row = ring(r, y, N, (s) => uv("side", s, t));
    row.forEach((v, i) => {
      const a = (i % N) / N * Math.PI * 2;
      v.n = new THREE.Vector3(nr * Math.sin(a), ny, nr * Math.cos(a)).normalize();
    });
    return row;
  };
  const r0 = side(BASE_R, 0, 0, 1, 0), r1 = side(BASE_R, 0.019, 0.57, 1, 0.35), r2 = side(0.068, BASE_H, 1, 0.12, 1);
  band(b, r0, r1, "wall");
  band(b, r1, r2, "bevel");
  const top = ring(0.068, BASE_H, N, (s, a) => uv("top",
    0.5 + (0.068 * Math.sin(a)) / 0.156, 0.5 - (0.068 * Math.cos(a)) / 0.156));
  for (let i = 1; i < N - 1; i++) b.tri(top[0], top[i], top[i + 1], "top");
  const bot = ring(BASE_R, 0, N, (s, a) => uv("grain", 0.5 + 0.48 * Math.sin(a), 0.5 + 0.48 * Math.cos(a)));
  for (let i = 1; i < N - 1; i++) b.tri(bot[0], bot[i + 1], bot[i], "bottom");
  return b.mesh("base", mat);
}

const BALL_R = 0.02, BALL_H = 0.281; // finial centre, measured up the post from the base top
function makePost(mat) {
  const b = builder(), N = 6;
  const at = (r, h) => ring(r, h, N, (s) => uv("grain", s, clamp(h / 0.28)));
  const bottom = BALL_H - BALL_R * Math.sin(deg(55));
  const rings = [at(0.0095, -0.003), at(0.0082, bottom - 0.008), at(0.0134, bottom + 0.0025)];
  for (let i = 0; i < rings.length - 1; i++) band(b, rings[i], rings[i + 1], "post" + i);
  return b.mesh("post", mat);
}

function makeFinial(mat) {
  const b = builder(), N = 10;
  const lats = [-55, -25, 5, 35, 62];
  const yaw = deg(18), up = new THREE.Vector3(0, 1, 0);
  const point = (lat, lon, t) => { // unit direction, turned so the crack faces the front
    const dir = new THREE.Vector3(Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon));
    const n = dir.clone().applyAxisAngle(up, yaw);
    const p = n.clone().multiplyScalar(BALL_R);
    p.y += BALL_H;
    return { p, n, t: t(dir) };
  };
  const round = (d) => uv("cap", 0.5 + (d.x * BALL_R) / 0.0408, 0.5 - (d.z * BALL_R) / 0.0408);
  for (let j = 0; j < N; j++) {
    const a0 = (j / N) * Math.PI * 2, a1 = ((j + 1) / N) * Math.PI * 2;
    for (let k = 0; k < 4; k++) {
      const la = deg(lats[k]), lb = deg(lats[k + 1]);
      const at = (lat, lon, col) => point(lat, lon, lats[k] >= 5 ? round
        : () => uv("grain", (col / N) * 0.9 + 0.05, 0.3 + (lat / Math.PI + 0.5) * 0.45));
      b.quad(at(la, a0, j), at(la, a1, j + 1), at(lb, a1, j + 1), at(lb, a0, j), "ball");
    }
    b.tri(point(deg(62), a0, round), point(deg(62), a1, round), point(Math.PI / 2, a0, round), "ball");
  }
  return b.mesh("finial", mat);
}

function makeArm(mat) {
  const b = builder(), N = 5;
  // x, y, radius: up from the base, then bent in over the roll
  const path = [[0.058, BASE_H - 0.002, 0.0054], [0.058, 0.197, 0.0048], [0.0522, 0.2155, 0.0046], [0.041, 0.2224, 0.0045]];
  const n = new THREE.Vector3(0, 0, 1);
  const frame = (x, y, r, t, count, tv) => {
    const bi = new THREE.Vector3().crossVectors(t, n);
    return Array.from({ length: count + 1 }, (_, j) => {
      const an = ((j % count) / count) * Math.PI * 2;
      const p = new THREE.Vector3(x, y, 0).addScaledVector(n, Math.cos(an) * r).addScaledVector(bi, Math.sin(an) * r);
      return { p, t: uv("grain", j / count, tv) };
    });
  };
  const rings = path.map(([x, y, r], i) => {
    const a = path[Math.max(0, i - 1)], c = path[Math.min(path.length - 1, i + 1)];
    return frame(x, y, r, new THREE.Vector3(c[0] - a[0], c[1] - a[1], 0).normalize(), N, i / 4);
  });
  for (let i = 0; i < 3; i++) band(b, rings[i], rings[i + 1], "arm");
  const dir = new THREE.Vector3(path[3][0] - path[2][0], path[3][1] - path[2][1], 0).normalize();
  const centre = new THREE.Vector3(path[3][0], path[3][1], 0).addScaledVector(dir, 0.005);
  const along = (d, r, tv) => {
    const c = centre.clone().addScaledVector(dir, d);
    return frame(c.x, c.y, r, dir, 10, tv);
  };
  const neck = along(-0.0072, 0.0040, 0.8), waist = along(0, 0.0084, 0.9);
  const tip = { p: centre.clone().addScaledVector(dir, 0.0083), t: uv("grain", 0.5, 1) };
  for (const v of [...neck, ...waist, tip]) v.n = v.p.clone().sub(centre).normalize();
  band(b, neck, waist, "knob");
  for (let j = 0; j < 10; j++) b.tri(waist[j], waist[j + 1], tip, "knob");
  return b.mesh("arm", mat);
}

function makeCore(mat) {
  const b = builder(), N = 12;
  const lo = ring(CORE_R, 0, N, (s) => uv("core", s, 0));
  const hi = ring(CORE_R, CORE_H, N, (s) => uv("core", s, 1));
  // the top rim has taken a knock
  for (const [i, dy, k] of [[1, -0.007, 0.84], [2, -0.002, 0.97]]) {
    hi[i].p.set(hi[i].p.x * k, CORE_H + dy, hi[i].p.z * k);
    hi[i].t = uv("core", i / N, 1 + dy / CORE_H);
  }
  band(b, lo, hi, "core");
  const m = b.mesh("core", mat);
  m.position.set(CORE_X, BASE_H + 0.0002, 0);
  return m;
}

// a point lying on the 12-sided core, pushed out by "off"
function onCore(angle, off) {
  const step = deg(30);
  const i = Math.floor(angle / step + 1e-6);
  const f = angle / step - i;
  const a0 = i * step, a1 = a0 + step;
  const x = CORE_R * (Math.sin(a0) * (1 - f) + Math.sin(a1) * f);
  const z = CORE_R * (Math.cos(a0) * (1 - f) + Math.cos(a1) * f);
  const l = Math.hypot(x, z);
  return [x + (x / l) * off, z + (z / l) * off];
}

function makeTowel(mat) {
  const b = builder();
  // round the core; every step stays inside one of its flats, so it lies on the card
  const cols = [-80, -60, -30, 0, 30, 54];
  const off = [0.005, 0.0009, 0.0009, 0.0009, 0.0009, 0.0009];
  const low = [60, 68, 62, 72, 66, 78];   // mm up the core
  const high = [172, 167, 174, 169, 177, 172];
  const grid = cols.map((c, i) => [0, 1, 2, 3].map((j) => {
    const t = j / 3;
    let a = c, mm = low[i] + (high[i] - low[i]) * t;
    if (i === 5) a -= [2, 10, 3, 8][j]; // ragged side edge
    let o = off[i];
    if (i === 0) { o += [0.0012, -0.0014, -0.0008, 0.0024][j]; a += [4, -2, 2, 6][j]; }
    if (i === 0 && j === 3) mm -= 8;    // the loose corner curls down
    const [x, z] = onCore(deg(a), o);
    return vert(x, mm / 1000, z, uv("paper", (a - cols[0]) / (cols[5] - cols[0]), t));
  }));
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++)
    b.quad(grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1], "towel");
  const m = b.mesh("towel", mat);
  m.position.set(CORE_X, BASE_H + 0.0002, 0);
  return m;
}

export default function make() {
  const map = paintTexture();
  const woodMat = new THREE.MeshStandardMaterial({ map, roughness: 0.52, metalness: 0 });
  const paperMat = new THREE.MeshStandardMaterial({ map, roughness: 0.95, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5 });
  woodMat.name = "stained wood";
  paperMat.name = "card and paper";

  const group = new THREE.Group();
  group.name = "paper towel holder";

  const post = new THREE.Group();
  post.name = "upright";
  post.position.y = BASE_H;
  post.rotation.z = LEAN;
  post.add(makePost(woodMat), makeFinial(woodMat));

  group.add(makeBase(woodMat), post, makeArm(woodMat), makeCore(paperMat), makeTowel(paperMat));
  return group;
}
