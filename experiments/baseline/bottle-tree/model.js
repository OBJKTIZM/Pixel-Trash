import * as THREE from "three";

// Baseline of the garden bottle tree: steel post on crossed flat feet, twelve upswept
// rods, ten bottles (nine on the rods, one on top of the post). Same painting as the
// detailed model, far fewer corners. Metres, Y up, front +Z.

const POST_R = 0.019;
const POST_SIDES = 5;
const POST_RING = 0.0205;       // five corners stand out a little, so the width stays the same
const NECK = 3, BODY = 8;       // sides of a bottle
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

// A rod: a three-sided tube, mitred at the bends, with its underside left out.
// The two sides that remain are drawn from both faces, so the outline is whole.
function rod(B, pts, radius, T, cap) {
  const dirs = [];
  for (let i = 0; i < pts.length - 1; i++) dirs.push(pts[i + 1].clone().sub(pts[i]).normalize());
  const lens = [0];
  for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const total = lens[lens.length - 1];
  const ref = new THREE.Vector3(0, 1, 0);
  if (Math.abs(dirs[0].y) > 0.9) ref.set(0, 0, 1);
  let prevT = null;
  const rings = pts.map((p, i) => {
    const t = (dirs[i] || dirs[i - 1]).clone().add(dirs[i - 1] || dirs[i]).normalize();
    if (prevT) ref.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(prevT, t));
    ref.addScaledVector(t, -ref.dot(t)).normalize();
    prevT = t;
    const side = t.clone().cross(ref);
    return [-1, 0, 1].map((j) => {
      const a = j / 3 * Math.PI * 2;
      const nrm = ref.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a));
      return [p.clone().addScaledVector(nrm, radius), nrm,
        [T.x + (0.5 + j / 3) * T.w, T.y + T.h * (1 - lens[i] / total)]];
    });
  });
  for (let i = 0; i < rings.length - 1; i++)
    for (let j = 0; j < 2; j++)
      B.quad(rings[i][j], rings[i][j + 1], rings[i + 1][j + 1], rings[i + 1][j]);
  if (cap) {
    const n = dirs[dirs.length - 1];
    B.tri(...rings[rings.length - 1].map((v) => [v[0], n, v[2]]));
  }
}

// one bottle, mouth at `mouth`, running along `axis`. u = 0.5 faces the sky.
// `round` gives the shoulder a second ring, for the two bottles that stand upright to the eye.
function bottle(mouth, axis, T, { broken, spin = 0, round }) {
  const B = new Builder();
  const d = axis.clone().normalize();
  const up = new THREE.Vector3(0, 1, 0).addScaledVector(d, -d.y);
  if (up.lengthSq() < 0.01) up.set(0, 0, 1).addScaledVector(d, -d.z);
  up.normalize();
  const side = d.clone().cross(up);
  const vert = (t, r, u, nr, nt, tuv = t) => {
    const a = u * Math.PI * 2;
    const out = up.clone().multiplyScalar(-Math.cos(a)).addScaledVector(side, -Math.sin(a));
    const v = [mouth.clone().addScaledVector(d, t).addScaledVector(out, r),
      out.multiplyScalar(nr).addScaledVector(d, nt).normalize(),
      [T.x + Math.min(1, u) * T.w, T.y + T.h * (1 - tuv / T.len)]];
    v.u = u;
    return v;
  };
  const ring = (n, t, r, nr, nt) => Array.from({ length: n + 1 }, (_, j) => vert(t, r, j / n, nr, nt));
  // a band between two closed rings that may have different side counts
  const band = (a, b) => {
    let i = 0, j = 0;
    while (i < a.length - 1 || j < b.length - 1) {
      const da = i < a.length - 1 ? Math.abs(a[i + 1].u - b[j].u) : 9;
      const db = j < b.length - 1 ? Math.abs(b[j + 1].u - a[i].u) : 9;
      if (da < db) { B.tri(a[i], a[i + 1], b[j]); i++; } else { B.tri(a[i], b[j + 1], b[j]); j++; }
    }
  };

  const neckEnd = ring(NECK, 0.084, 0.0183, ...(broken || round ? [0.95, -0.32] : [0.90, -0.43]));
  band(ring(NECK, 0, 0.0200, 1, -0.10), neckEnd);
  if (broken) {
    const low = ring(6, 0.120, 0.0348, 0.75, -0.66);
    band(neckEnd, low);
    // jagged rim: [twelfth of a turn, height], only its peaks and notches
    const rim = [[0, 0.168], [1, 0.139], [3, 0.160], [4, 0.134], [6, 0.181], [8, 0.133], [10, 0.155], [11, 0.137]]
      .map(([k, t]) => [(k - spin + 12) % 12, t]).sort((a, b) => a[0] - b[0]);
    rim.push([rim[0][0] + 12, rim[0][1]]);
    band(low, rim.map(([k, t]) =>
      vert(t, 0.0332 + 0.007 * smooth(0.120, 0.162, t), k / 12, 0.95, -0.25, 0.17)));
  } else {
    const R = 0.0405;
    const shoulder = round ? ring(BODY, 0.158, R, 0.99, -0.14) : ring(BODY, 0.138, 0.0395, 0.93, -0.36);
    if (round) {
      const low = ring(5, 0.118, 0.0345, 0.78, -0.62);
      band(neckEnd, low);
      band(low, shoulder);
    } else band(neckEnd, shoulder);
    band(shoulder, ring(BODY, 0.300, R, 0.97, 0.22));
    // the foot: one flat face, its dish is painted
    const foot = Array.from({ length: BODY }, (_, j) => {
      const v = vert(0.300, R, j / BODY, -0.15, 1), a = j / BODY * Math.PI * 2, r = 0.0385;
      v[2] = [T.x + T.w / 2 + Math.sin(a) * r * 790, T.y + T.h * (1 - (FOOT_T - Math.cos(a) * r) / T.len)];
      return v;
    });
    for (let j = 1; j < BODY - 1; j++) B.tri(foot[0], foot[j], foot[j + 1]);
  }
  return B;
}

export default function make(step) {
  if (step === "under") return null;
  const tex = makeTexture();
  const steel = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.68, metalness: 0.35, side: THREE.DoubleSide });
  const glass = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0, side: THREE.DoubleSide });
  const group = new THREE.Group();
  group.name = "bottle_tree";
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const F = new Builder();

  // crossed feet: two whole flat bars, the second a hair thinner so their faces never meet
  const footBar = (angle, y0, y1, T) => {
    const d = V(Math.sin(angle), 0, Math.cos(angle)), w = V(d.z, 0, -d.x);
    const at = (s, k, y) => d.clone().multiplyScalar(s * 0.28).addScaledVector(w, k * 0.019).setY(y);
    const uv = (s, u) => [T.x + u * T.w, T.y + T.h * (0.5 - s / 2)];
    const face = (n, ...c) => F.quad(...c.map(([s, k, y, u, su = s]) => [at(s, k, y), n, uv(su, u)]));
    for (const [y, n] of [[y1, 1], [y0, -1]])
      face(V(0, n, 0), [-1, -1, y, 0.25], [-1, 1, y, 0.75], [1, 1, y, 0.75], [1, -1, y, 0.25]);
    for (const k of [-1, 1]) {
      const u0 = 0.5 + k * 0.25, u1 = 0.5 + k * 0.5;
      face(w.clone().multiplyScalar(k), [-1, k, y1, u0], [1, k, y1, u0], [1, k, y0, u1], [-1, k, y0, u1]);
    }
    for (const s of [-1, 1])
      face(d.clone().multiplyScalar(s), [s, -1, y0, 0.1], [s, 1, y0, 0.3], [s, 1, y1, 0.3, s * 0.95], [s, -1, y1, 0.1, s * 0.95]);
  };
  footBar(38 * DEG, 0, FOOT_H, TILE.foot0);
  footBar(128 * DEG, 0.001, FOOT_H - 0.0015, TILE.foot1);

  // post
  {
    const T = TILE.post, n = POST_SIDES;
    const ring = (y, j) => {
      const a = j / n * Math.PI * 2, nr = V(Math.sin(a), 0, Math.cos(a));
      return [nr.clone().multiplyScalar(POST_RING).setY(y), nr, [T.x + j / n * T.w, T.y + T.h * (1 - y / POST_TOP)]];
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
      pts = [P(0.013, r.h - 0.075), P(0.095, r.h - 0.022), P(0.165, r.h - 0.002), P(r.a + 0.004, r.h - 0.028),
        mouth.clone().addScaledVector(axis, 0.05)];
    } else {
      const e = r.e * DEG;
      axis = out.clone().multiplyScalar(Math.cos(e)).setY(Math.sin(e));
      mouth = P(r.a, r.h);
      const p2 = mouth.clone().addScaledVector(axis, -0.040);
      const h = e * 0.52;
      const p1 = p2.clone().addScaledVector(out, -Math.cos(h) * 0.065).add(V(0, -Math.sin(h) * 0.065, 0));
      const p0 = P(0.013, p1.y - 0.012);
      const tip = mouth.clone().addScaledVector(axis, r.kind === "bare" ? 0.105 : 0.055);
      pts = [p0, p1, p2, tip];
      if (r.short) {
        // the back rods turn only once
        const q = mouth.clone().addScaledVector(axis, -0.055);
        pts = [P(0.013, q.y - 0.045), q, tip];
      }
    }
    rod(F, pts, 0.0072, T, r.kind === "bare");
    if (r.kind !== "bare")
      bottles.push(bottle(mouth, axis, TILE[r.tile], { broken: r.kind === "broken", spin: i === 0 ? 0 : 5, round: r.kind === "hung" }));
  });

  // the post's own spike and the crowning bottle
  const lean = V(0.07, 1, 0.035).normalize();
  const topMouth = V(0, 1.600, 0);
  rod(F, [V(0, POST_TOP, 0), topMouth.clone().addScaledVector(lean, 0.06)], 0.0075, TILE.rod1, false);
  bottles.push(bottle(topMouth, lean, TILE.top, { round: true }));

  group.add(F.mesh(steel, "frame"));
  bottles.forEach((b, i) => group.add(b.mesh(glass, "bottle_" + (i + 1))));
  return group;
}
