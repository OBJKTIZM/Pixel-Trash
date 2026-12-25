import * as THREE from "three";

// A garden bottle tree: steel post on crossed flat feet, twelve upswept rods,
// ten bottles (nine on the rods, one on top of the post). Metres, Y up, front +Z.

const L = 0.30;                 // bottle length
const POST_R = 0.019;
const POST_TOP = 1.578;
const FOOT_H = 0.014;
const FOOT_T = 0.362;           // where the foot disc sits in a bottle tile
const DEG = Math.PI / 180;

// az: degrees from +Z toward +X. h: height of the bottle mouth. a: its reach. e: tilt up.
const RODS = [
  { az:   4, h: 1.12, a: 0.190, e: 44, kind: "broken", tile: "bg" },
  { az:  82, h: 0.50, a: 0.180, e: 52, kind: "bare" },
  { az:  63, h: 1.39, a: 0.170, e: 56, kind: "whole",  tile: "green" },
  { az:  94, h: 1.01, a: 0.212, e: 42, kind: "whole",  tile: "blue" },
  { az: 124, h: 0.69, a: 0.215, e: 45, kind: "whole",  tile: "brown", short: true },
  { az: 152, h: 1.24, a: 0.190, e: 48, kind: "whole",  tile: "brown", short: true },
  { az: 183, h: 0.87, a: 0.200, e: 40, kind: "whole",  tile: "green", short: true },
  { az: 213, h: 1.44, a: 0.170, e: 58, kind: "bare" },
  { az: 241, h: 0.82, a: 0.195, e: 46, kind: "broken", tile: "bb" },
  { az: 272, h: 1.27, a: 0.205, e: 41, kind: "whole",  tile: "blue" },
  { az: 309, h: 0.99, a: 0.215, e: 0,  kind: "hung",   tile: "hung" },
  { az: 338, h: 0.56, a: 0.215, e: 40, kind: "bare" },
];

// ---------------------------------------------------------------- texture atlas
const S = 1024;
const TILE = {
  blue:  { x: 4,   y: 8, w: 196, h: 600, len: 0.40 },
  brown: { x: 208, y: 8, w: 196, h: 600, len: 0.40 },
  green: { x: 412, y: 8, w: 196, h: 600, len: 0.40 },
  hung:  { x: 616, y: 8, w: 196, h: 600, len: 0.40 },
  top:   { x: 820, y: 8, w: 196, h: 600, len: 0.40 },
  bg:    { x: 4,   y: 624, w: 196, h: 180, len: 0.17 },
  bb:    { x: 208, y: 624, w: 196, h: 180, len: 0.17 },
  rod0:  { x: 416, y: 624, w: 48,  h: 392 },
  rod1:  { x: 472, y: 624, w: 48,  h: 392 },
  rod2:  { x: 528, y: 624, w: 48,  h: 392 },
  post:  { x: 584, y: 624, w: 80,  h: 392 },
  foot0: { x: 672, y: 624, w: 104, h: 392 },
  foot1: { x: 784, y: 624, w: 104, h: 392 },
};

function hash(x, y, z) {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1103515245);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return l(l(l(c(0,0,0), c(1,0,0), u), l(c(0,1,0), c(1,1,0), u), v),
           l(l(c(0,0,1), c(1,0,1), u), l(c(0,1,1), c(1,1,1), u), v), w);
}
const fbm = (x, y, z) =>
  (noise(x, y, z) + 0.5 * noise(x * 2.1 + 7, y * 2.1, z * 2.1) + 0.25 * noise(x * 4.3, y * 4.3 + 3, z * 4.3)) / 1.75;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];

const GLASS = { blue: [53, 68, 86], brown: [72, 50, 33], green: [61, 74, 54] };
const DUST = [128, 122, 108];
const STEEL = [78, 77, 73];
const RUST_A = [95, 67, 49], RUST_B = [110, 82, 62];

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  g.fillStyle = "#4e4d49";
  g.fillRect(0, 0, S, S);
  const img = g.getImageData(0, 0, S, S);

  const paint = (T, fn) => {
    for (let py = T.y - 4; py < T.y + T.h + 4; py++) {
      for (let px = T.x - 4; px < T.x + T.w + 4; px++) {
        if (px < 0 || py < 0 || px >= S || py >= S) continue;
        const u = Math.min(1, Math.max(0, (px - T.x + 0.5) / T.w));
        const s = Math.min(1, Math.max(0, (T.y + T.h - py - 0.5) / T.h)); // 0 at bottom of tile
        const c = fn(u, s, px, py);
        const i = (py * S + px) * 4;
        img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
      }
    }
  };
  const grain = (c, px, py, x, y, z) => {
    const k = 1 + (noise(px / 1.8, py / 1.8, 3) - 0.5) * 0.09 + (fbm(x * 22, y * 22, z * 16) - 0.5) * 0.17;
    return [c[0] * k, c[1] * k, c[2] * k];
  };

  // glass: u = 0.5 is the side that faces the sky; s runs mouth (0) to foot
  const glass = (key, base, mode, seed) => paint(TILE[key], (u, s, px, py) => {
    const T = TILE[key], t = s * T.len;
    if (t > 0.318 && mode !== "broken") {
      // the dished foot, seen flat
      const fx = (u - 0.5) * T.w / 790, fy = t - FOOT_T, r = Math.hypot(fx, fy) / 0.0385;
      const x = fx + seed, y = fy, z = 0.3;
      let c = grain(base, px, py, x, y, z);
      const k = 1 - 0.14 * (1 - smooth(0.45, 0.75, r)) + 0.12 * smooth(0.6, 0.78, r) * (1 - smooth(0.82, 0.95, r));
      c = [c[0] * k, c[1] * k, c[2] * k];
      const ragged = (fbm(x * 45, y * 45, z * 32) - 0.5) * 1.6;
      const d = mode === "stand" ? 0.85 : smooth(-0.3, 1.1, fy / 0.0385 + ragged);
      return mix(c, DUST, d * (0.4 + 0.15 * noise(x * 80, y * 80, z * 60)));
    }
    const an = u * Math.PI * 2;
    const x = Math.cos(an) * 0.04 + seed, y = Math.sin(an) * 0.04, z = t;
    let c = grain(base, px, py, x, y, z);
    const ragged = (fbm(x * 45, y * 45, z * 32) - 0.5) * 1.5 + (noise(x * 190, y * 190, z * 150) - 0.5) * 0.35;
    const up = -Math.cos(an);
    let d = 0;
    if (mode === "tilt" || mode === "broken") {
      d = smooth(0.25, 1.15, up + ragged) * smooth(0.07, 0.14, t + ragged * 0.03);
    } else if (mode === "hung") {
      // hangs neck up: the dust sits on the shoulders
      d = smooth(0.0, 0.55, 1 - Math.abs(t - 0.132) / 0.055 + ragged * 0.8);
    } else {
      // stands foot up
      d = smooth(0.258, 0.305, t + ragged * 0.04);
    }
    c = mix(c, DUST, d * (0.46 + 0.22 * noise(x * 80, y * 80, z * 60)));
    if (mode === "broken") c = mix(c, [145, 152, 140], smooth(0.158, 0.17, t) * 0.5);
    return c;
  });
  glass("blue", GLASS.blue, "tilt", 1);
  glass("brown", GLASS.brown, "tilt", 2);
  glass("green", GLASS.green, "tilt", 3);
  glass("hung", GLASS.brown, "hung", 4);
  glass("top", GLASS.blue, "stand", 5);
  glass("bg", GLASS.green, "broken", 6);
  glass("bb", GLASS.blue, "broken", 7);

  const rust = (c, f, x, y, z, px, py, rough = 1) => {
    const n = ((fbm(x * 38, y * 38, z * 30) - 0.5) * 1.5 + (noise(x * 170, y * 170, z * 140) - 0.5) * 0.45) * rough;
    const a = smooth(0.3, 0.75, f + n);
    let r = mix(RUST_A, RUST_B, smooth(0.35, 0.65, fbm(x * 70 + 9, y * 70, z * 55)));
    if (noise(px / 2.2, py / 2.2, 11) > 0.78) r = [r[0] * 0.84, r[1] * 0.84, r[2] * 0.84];
    const k = 1 + (noise(px / 1.6, py / 1.6, 5) - 0.5) * 0.1;
    return mix(c, [r[0] * k, r[1] * k, r[2] * k], a * 0.9);
  };
  // rods: s runs from the weld (0) to the tip (1)
  for (let k = 0; k < 3; k++) {
    paint(TILE["rod" + k], (u, s, px, py) => {
      const an = u * Math.PI * 2, x = Math.cos(an) * 0.012 + k * 3.7, y = Math.sin(an) * 0.012, z = s * 0.36;
      const c = grain(STEEL, px, py, x, y, z);
      const f = 1.05 * (1 - smooth(0.04, 0.36, s))
        + 0.55 * Math.max(0, 1 - Math.abs(s - [0.56, 0.68, 0.48][k]) / 0.2)
        + 0.5 * smooth(0.86, 1.0, s) + 0.06;
      return rust(c, f, x, y, z, px, py);
    });
  }
  // post: rust rises from the foot and runs a little down from each weld
  paint(TILE.post, (u, s, px, py) => {
    const an = u * Math.PI * 2, y0 = s * POST_TOP;
    const x = Math.cos(an) * POST_R, y = Math.sin(an) * POST_R;
    const c = grain(STEEL, px, py, x, y, y0 * 0.5);
    let f = 1.2 * (1 - smooth(0.06, 0.52, y0));
    for (const r of RODS) {
      const hw = r.h - 0.07;
      let da = Math.abs(((an / DEG - r.az + 540) % 360) - 180);
      const below = hw + 0.012 - y0;
      if (below > 0 && below < 0.15) f = Math.max(f, 0.95 * (1 - below / 0.15) * (1 - smooth(20, 85, da)));
    }
    f = Math.max(f, 0.8 * smooth(POST_TOP - 0.09, POST_TOP, y0));
    return rust(c, f, x, y, y0 * 0.6, px, py);
  });
  // feet: u across the bar, s along it
  for (let k = 0; k < 2; k++) {
    paint(TILE["foot" + k], (u, s, px, py) => {
      const x = u * 0.05 + k * 5.1, y = s * 0.56, z = 0.3;
      const c = grain(STEEL, px, py, x, y, z);
      const end = 1 - smooth(0.0, 0.34, Math.min(s, 1 - s));
      const mid = 1 - smooth(0.0, 0.44, Math.abs(s - 0.5));
      const f = 0.24 + 0.62 * Math.max(end, mid) + 0.28 * Math.abs(u - 0.5);
      return rust(c, f, x, y, z, px, py, 0.65);
    });
  }

  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------------------------------------------------------------- geometry
class Builder {
  constructor() { this.p = []; this.n = []; this.uv = []; }
  // a vertex: [position, normal, [px, py] in atlas pixels]
  tri(a, b, c) {
    const face = new THREE.Vector3().subVectors(b[0], a[0]).cross(new THREE.Vector3().subVectors(c[0], a[0]));
    const want = new THREE.Vector3().add(a[1]).add(b[1]).add(c[1]);
    const list = face.dot(want) < 0 ? [a, c, b] : [a, b, c];
    for (const v of list) {
      this.p.push(v[0].x, v[0].y, v[0].z);
      this.n.push(v[1].x, v[1].y, v[1].z);
      this.uv.push(v[2][0] / S, 1 - v[2][1] / S);
    }
  }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  mesh(material, name) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    const m = new THREE.Mesh(geo, material);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

// tube along a polyline, mitred at the bends
function tube(B, pts, radius, sides, T, cap) {
  const dirs = [];
  for (let i = 0; i < pts.length - 1; i++) dirs.push(pts[i + 1].clone().sub(pts[i]).normalize());
  const lens = [0];
  for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const total = lens[lens.length - 1];
  let ref = new THREE.Vector3(0, 1, 0);
  if (Math.abs(dirs[0].y) > 0.9) ref.set(0, 0, 1);
  let prevT = null;
  const rings = pts.map((p, i) => {
    const t = (dirs[i] || dirs[i - 1]).clone().add(dirs[i - 1] || dirs[i]).normalize();
    if (prevT) ref.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(prevT, t));
    ref.addScaledVector(t, -ref.dot(t)).normalize();
    prevT = t;
    const side = t.clone().cross(ref);
    const ring = [];
    for (let j = 0; j <= sides; j++) {
      const a = (j % sides) / sides * Math.PI * 2;
      const nrm = ref.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a));
      ring.push([p.clone().addScaledVector(nrm, radius), nrm,
        [T.x + (j / sides) * T.w, T.y + T.h * (1 - lens[i] / total)]]);
    }
    return ring;
  });
  for (let i = 0; i < rings.length - 1; i++)
    for (let j = 0; j < sides; j++)
      B.quad(rings[i][j], rings[i][j + 1], rings[i + 1][j + 1], rings[i + 1][j]);
  if (cap) {
    const end = rings[rings.length - 1], n = dirs[dirs.length - 1];
    for (let j = 1; j < sides - 1; j++)
      B.tri([end[0][0], n, end[0][2]], [end[j][0], n, end[j][2]], [end[j + 1][0], n, end[j + 1][2]]);
  }
}

// one bottle, mouth at `mouth`, running along `axis`. u = 0.5 faces the sky.
function bottle(mouth, axis, T, broken, spin) {
  const B = new Builder();
  const d = axis.clone().normalize();
  let up = new THREE.Vector3(0, 1, 0).addScaledVector(d, -d.y);
  if (up.lengthSq() < 0.01) up.set(0, 0, 1).addScaledVector(d, -d.z);
  up.normalize();
  const side = d.clone().cross(up);
  const vert = (t, r, u, nr, nt, tuv = t) => {
    const a = u * Math.PI * 2;
    const out = up.clone().multiplyScalar(-Math.cos(a)).addScaledVector(side, -Math.sin(a));
    return [mouth.clone().addScaledVector(d, t).addScaledVector(out, r),
      out.multiplyScalar(nr).addScaledVector(d, nt).normalize(),
      [T.x + u * T.w, T.y + T.h * (1 - tuv / T.len)]];
  };
  // [t, radius, normal out, normal along, sides]
  const P = [
    [0.000, 0.0170, 1.00, -0.10, 6],
    [0.084, 0.0150, 0.95, -0.32, 6],
    [0.120, 0.0325, 0.75, -0.66, 12],
    [0.162, 0.0395, 0.99, -0.10, 12],
    [0.300, 0.0385, 0.97, 0.22, 12],
  ];
  const ring = (k, j, n) => vert(P[k][0], P[k][1], j / n, P[k][2], P[k][3]);
  // neck
  for (let j = 0; j < 6; j++) B.quad(ring(0, j, 6), ring(0, j + 1, 6), ring(1, j + 1, 6), ring(1, j, 6));
  // shoulder starts: 6 corners open into 12
  for (let i = 0; i < 6; i++) {
    const a0 = ring(1, i, 6), a1 = ring(1, i + 1, 6);
    const b0 = ring(2, 2 * i, 12), b1 = ring(2, 2 * i + 1, 12), b2 = ring(2, 2 * i + 2, 12);
    B.tri(a0, b0, b1); B.tri(a0, b1, a1); B.tri(a1, b1, b2);
  }
  if (broken) {
    const edge = [0.168, 0.139, 0.146, 0.160, 0.134, 0.150, 0.181, 0.158, 0.133, 0.142, 0.155, 0.137];
    const jag = (j) => {
      const t = edge[(j + spin) % 12];
      const r = t > 0.162 ? 0.0394 : 0.0325 + 0.007 * smooth(0.120, 0.162, t);
      return vert(t, r, j / 12, 0.95, -0.25, 0.17);
    };
    const low = (j) => vert(P[2][0], P[2][1], j / 12, P[2][2], P[2][3], 0.11);
    for (let j = 0; j < 12; j++) B.quad(low(j), low(j + 1), jag(j + 1), jag(j));
  } else {
    for (let k = 2; k < 4; k++)
      for (let j = 0; j < 12; j++)
        B.quad(ring(k, j, 12), ring(k, j + 1, 12), ring(k + 1, j + 1, 12), ring(k + 1, j, 12));
    // dished foot
    const disc = (j, r, t, nr) => {
      const v = vert(t, r, j / 12, nr, 1);
      const a = (j / 12) * Math.PI * 2;
      v[2] = [T.x + T.w / 2 + Math.sin(a) * r * 790, T.y + T.h * (1 - (FOOT_T - Math.cos(a) * r) / T.len)];
      return v;
    };
    for (let j = 0; j < 12; j++)
      B.tri(disc(j, 0.0385, 0.300, -0.15), disc(j + 1, 0.0385, 0.300, -0.15), disc(j + 0.5, 0, 0.286, 0));
  }
  return B;
}

export default function make() {
  const tex = makeTexture();
  const steel = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.68, metalness: 0.35 });
  const glass = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0, side: THREE.DoubleSide });
  const group = new THREE.Group();
  group.name = "bottle_tree";
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const F = new Builder();

  // crossed feet: one whole flat bar, two halves butted against it
  const footBar = (angle, from, to, T, capStart) => {
    const d = V(Math.sin(angle), 0, Math.cos(angle)), w = V(d.z, 0, -d.x);
    const hw = 0.019, len = 0.56;
    const at = (s, k, y) => d.clone().multiplyScalar(s).addScaledVector(w, k * hw).setY(y);
    const uvx = (s, u) => [T.x + u * T.w, T.y + T.h * (1 - (s + len / 2) / len)];
    const face = (pts, n, uvs) => B4(pts.map((p, i) => [p, n, uvs[i]]));
    const B4 = (v) => F.quad(v[0], v[1], v[2], v[3]);
    face([at(from, -1, FOOT_H), at(from, 1, FOOT_H), at(to, 1, FOOT_H), at(to, -1, FOOT_H)], V(0, 1, 0),
      [uvx(from, 0.25), uvx(from, 0.75), uvx(to, 0.75), uvx(to, 0.25)]);
    face([at(from, -1, 0), at(from, 1, 0), at(to, 1, 0), at(to, -1, 0)], V(0, -1, 0),
      [uvx(from, 0.25), uvx(from, 0.75), uvx(to, 0.75), uvx(to, 0.25)]);
    for (const k of [-1, 1]) {
      const u0 = k < 0 ? 0.25 : 0.75, u1 = k < 0 ? 0.0 : 1.0;
      face([at(from, k, FOOT_H), at(to, k, FOOT_H), at(to, k, 0), at(from, k, 0)], w.clone().multiplyScalar(k),
        [uvx(from, u0), uvx(to, u0), uvx(to, u1), uvx(from, u1)]);
    }
    for (const [s, sg] of capStart ? [[from, -1], [to, 1]] : [[to, to > 0 ? 1 : -1]])
      face([at(s, -1, 0), at(s, 1, 0), at(s, 1, FOOT_H), at(s, -1, FOOT_H)], d.clone().multiplyScalar(sg),
        [uvx(s, 0.1), uvx(s, 0.3), uvx(s * 0.95, 0.3), uvx(s * 0.95, 0.1)]);
  };
  const fa = 38 * DEG;
  footBar(fa, -0.28, 0.28, TILE.foot0, true);
  footBar(fa + 90 * DEG, 0.019, 0.28, TILE.foot1, false);
  footBar(fa + 90 * DEG, -0.019, -0.28, TILE.foot1, false);

  // post
  {
    const T = TILE.post, n = 8;
    const ring = (y, j) => {
      const a = j / n * Math.PI * 2, nr = V(Math.sin(a), 0, Math.cos(a));
      return [nr.clone().multiplyScalar(POST_R).setY(y), nr, [T.x + j / n * T.w, T.y + T.h * (1 - y / POST_TOP)]];
    };
    for (let j = 0; j < n; j++) F.quad(ring(FOOT_H, j), ring(FOOT_H, j + 1), ring(POST_TOP, j + 1), ring(POST_TOP, j));
    const up = V(0, 1, 0), top = (j) => { const r = ring(POST_TOP, j); return [r[0], up, r[2]]; };
    for (let j = 1; j < n - 1; j++) F.tri(top(0), top(j), top(j + 1));
  }

  // rods and their bottles
  const bottles = [];
  RODS.forEach((r, i) => {
    const out = V(Math.sin(r.az * DEG), 0, Math.cos(r.az * DEG));
    const P = (rad, y) => out.clone().multiplyScalar(rad).setY(y);
    const T = TILE["rod" + (i % 3)];
    let pts, mouth, axis;
    if (r.kind === "hung") {
      // bent over: the end now points at the ground
      mouth = P(r.a + 0.012, r.h - 0.082);
      axis = out.clone().multiplyScalar(0.13).setY(-1).normalize();
      pts = [P(0.016, r.h - 0.075), P(0.095, r.h - 0.022), P(0.165, r.h - 0.002), P(r.a + 0.004, r.h - 0.028),
        mouth.clone().addScaledVector(axis, 0.05)];
    } else {
      const e = r.e * DEG;
      axis = out.clone().multiplyScalar(Math.cos(e)).setY(Math.sin(e));
      mouth = P(r.a, r.h);
      const p2 = mouth.clone().addScaledVector(axis, -0.040);
      const h = e * 0.52;
      const p1 = p2.clone().addScaledVector(out, -Math.cos(h) * 0.065).add(V(0, -Math.sin(h) * 0.065, 0));
      const p0 = P(0.016, p1.y - 0.012);
      const tip = mouth.clone().addScaledVector(axis, r.kind === "bare" ? 0.105 : 0.055);
      pts = [p0, p1, p2, tip];
      if (r.short) {
        // the back rods turn only once
        const q = mouth.clone().addScaledVector(axis, -0.055);
        pts = [P(0.016, q.y - 0.045), q, tip];
      }
    }
    tube(F, pts, 0.0072, 3, T, r.kind === "bare");
    if (r.kind !== "bare")
      bottles.push(bottle(mouth, axis, TILE[r.tile], r.kind === "broken", i === 0 ? 0 : 5));
  });

  // the post's own spike and the crowning bottle
  const lean = V(0.07, 1, 0.035).normalize();
  const topMouth = V(0, 1.600, 0);
  tube(F, [V(0, POST_TOP, 0), topMouth.clone().addScaledVector(lean, 0.06)], 0.0075, 3, TILE.rod1, false);
  bottles.push(bottle(topMouth, lean, TILE.top, false, 0));

  group.add(F.mesh(steel, "frame"));
  bottles.forEach((b, i) => group.add(b.mesh(glass, "bottle_" + (i + 1))));
  return group;
}
