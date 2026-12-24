import * as THREE from "three";

// A figure-eight hank of cotton clothesline, four pegs still on it. Metres, Y up, front +Z.

const SIZE = 512;
const R = 0.0118;        // bundle strand (triangle circumradius)
const TR = 0.0058;       // single trailing cord
const Z0 = -0.024;       // the hank sits back, the tail sweeps in front

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const list = (a, dz = 0) => a.map(([x, y, z]) => V(x, y, z + dz));

// ---- paths -------------------------------------------------------------
const STRANDS = [
  list([[-0.008,0.024,-0.008],[-0.030,0.012,-0.025],[-0.064,0.006,-0.047],[-0.105,0.005,-0.056],[-0.140,0.005,-0.043],[-0.156,0.005,-0.011],[-0.149,0.005,0.026],[-0.121,0.006,0.047],[-0.080,0.005,0.047],[-0.038,0.008,0.027],[-0.008,0.012,0.010]], Z0),
  list([[-0.008,0.012,-0.006],[-0.042,0.012,-0.023],[-0.095,0.015,-0.034],[-0.130,0.012,-0.012],[-0.124,0.008,0.022],[-0.090,0.011,0.029],[-0.045,0.021,0.012],[-0.008,0.025,0.004]], Z0),
  list([[0.008,0.012,-0.010],[0.031,0.007,-0.029],[0.062,0.005,-0.051],[0.101,0.005,-0.055],[0.133,0.005,-0.038],[0.146,0.005,-0.006],[0.136,0.006,0.027],[0.106,0.005,0.044],[0.069,0.005,0.040],[0.034,0.010,0.022],[0.008,0.024,0.008]], Z0),
  list([[0.008,0.025,-0.005],[0.038,0.020,-0.018],[0.082,0.011,-0.032],[0.116,0.012,-0.016],[0.118,0.009,0.015],[0.087,0.015,0.026],[0.042,0.012,0.013],[0.008,0.012,0.004]], Z0),
];
// sized to the box, the lowest strand faces exactly on the ground
STRANDS.forEach((p) => p.forEach((q) => { q.x *= 0.915; q.y += 0.0009; }));
const TAIL = list([[0.004,0.017,-0.022],[0.006,0.008,0.008],[0.015,0.0029,0.043],[0.036,0.0029,0.070],[0.067,0.0029,0.083],[0.099,0.0029,0.078],[0.121,0.0029,0.063],[0.135,0.0029,0.050],[0.146,0.0029,0.046],[0.155,0.0022,0.049]]);

function lengths(p) {
  const l = [0];
  for (let i = 1; i < p.length; i++) l.push(l[i - 1] + p[i].distanceTo(p[i - 1]));
  return l;
}
function along(p, t) {
  const l = lengths(p), d = t * l[l.length - 1];
  let i = 1;
  while (i < p.length - 1 && l[i] < d) i++;
  return p[i - 1].clone().lerp(p[i], (d - l[i - 1]) / (l[i] - l[i - 1]));
}

// ---- pegs: where they grip, where they point ----------------------------
const PEGS = [
  { s: 0, t: 0.70, dir: [ 0.04, 1.00], pitch: -14, roll: -18,  lift: 0.0165, rust: true },
  { s: 0, t: 0.30, dir: [ 0.42, 0.90], pitch: 3,   roll: -20, lift: 0.0170, rust: false },
  { s: 2, t: 0.42, dir: [-0.93, 0.36], pitch: 29,  roll: -34,  lift: 0.0125, rust: true },
  { s: 2, t: 0.74, dir: [-0.20,-1.00], pitch: 5,   roll: -10, lift: 0.0170, rust: false },
];

// ---- texture -----------------------------------------------------------
const STRIP = 64;                       // strips 0-3 bundles, 4 tail
const BIND = { x: 0, y: 320, w: 256, h: 80 };
const FRAY = { x: 264, y: 324, w: 120, h: 72 };
const CAP = { x: 396, y: 324, w: 72, h: 72 };
const PEGT = [{ x: 0, y: 402 }, { x: 256, y: 402 }];   // plain, rusty. face 256x60, edge 256x44

function rand(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (x, y) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.3 + 17, y * 2.3 + 5) * 0.3 + noise(x * 5.1 + 3, y * 5.1 + 29) * 0.15;
const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

const CREAM = [180, 164, 130];
const GRIME = [142, 124, 94];
const MILDEW = [92, 104, 78];
const MILDEW_D = [60, 70, 52];
const RUST = [122, 80, 52];
const RUST_D = [90, 54, 36];
const WOOD = [146, 120, 90];

function grain(c, x, y) {
  const g = 1 + (hash(x, y) - 0.5) * 0.07 + (noise(x / 2.2, y / 2.2) - 0.5) * 0.06 + (fbm(x / 38, y / 38) - 0.5) * 0.16;
  return mul(c, g);
}
function mildewAt(c, x, y, amount) {
  const n = fbm(x / 17, y / 13);
  const speck = fbm(x / 4.5 + 40, y / 4.5);
  const m = clamp(smooth(0.7, 1.22, amount + n * 0.85 + (speck - 0.5) * 0.3));
  c = mix(c, MILDEW, m * 0.84);
  return mix(c, MILDEW_D, m * smooth(0.42, 0.8, speck) * 0.45);
}
function rustAt(c, x, y, d) {          // d: 0 at the middle of the stain, 1 at its reach
  const n = fbm(x / 9 + 71, y / 9 + 13), fine = fbm(x / 3, y / 3 + 9);
  const k = clamp(1.25 - d + (n - 0.5) * 1.3 + (fine - 0.5) * 0.6);
  c = mix(c, [168, 128, 86], smooth(0.05, 0.55, k) * 0.7);
  c = mix(c, RUST, smooth(0.45, 0.9, k) * 0.85);
  return mix(c, RUST_D, smooth(0.8, 1.05, k) * smooth(0.45, 0.7, fine) * 0.8);
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = SIZE;
  const g = cv.getContext("2d");
  const img = g.createImageData(SIZE, SIZE);
  const put = (x, y, c) => {
    const i = (y * SIZE + x) * 4;
    img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
  };

  // strands
  const paths = [...STRANDS, TAIL];
  for (let s = 0; s < 5; s++) {
    const path = paths[s], len = lengths(path)[path.length - 1];
    const cords = s === 4 ? 1 : 6;
    const stains = PEGS.filter((p) => p.rust && p.s === s).map((p) => p.t * len);
    for (let py = 0; py < STRIP; py++) for (let x = 0; x < SIZE; x++) {
      const y = s * STRIP + py;
      const u = x / SIZE, v = py / STRIP;
      const at = along(path, u);
      // height round the section: face 0 is underneath, then up to the crest and down
      const h = v < 1 / 3 ? 0 : 1 - Math.abs(v - 2 / 3) * 3;
      let c;
      if (s === 4) {
        const tw = (x / 9 + v * 3 + 100) % 1;            // the lay of one cord
        c = mul(CREAM, 0.86 + 0.2 * Math.sin(Math.PI * tw) ** 0.5);
      } else {
        const wob = (noise(u * 7 + s * 9, 0.5) - 0.5) * 0.5;
        const cv6 = v * cords + u * (s % 2 ? -2.6 : 2.2) + wob + 40;
        const id = Math.floor(cv6), f = cv6 - id;
        const round = Math.sin(Math.PI * f) ** 0.45;
        c = mul(CREAM, 0.62 + 0.46 * round);
        c = mul(c, 0.94 + hash((id % 6) + s * 11, 3) * 0.12);
        const braid = (x / 7 + f * 1.4) % 1;
        c = mul(c, 0.955 + 0.09 * Math.sin(Math.PI * braid));
      }
      c = grain(c, x, y);
      c = mix(c, GRIME, clamp((1 - h) * 0.55 - 0.15 + (fbm(x / 26, y / 20) - 0.5) * 0.5));
      // mildew: heavy on the far left of the hank, only underneath elsewhere
      const left = smooth(-0.035, -0.125, at.x) * smooth(-0.075, -0.02, at.z);
      let amt = (1 - h) * 0.52 - 0.1;
      if (s < 2) amt += left * 0.74;
      if (s === 2) amt += smooth(0.05, 0.11, at.x) * smooth(0.0, 0.02, at.z) * 0.3 * (1 - h * 0.5);
      if (s === 4) amt -= 0.12;
      c = mildewAt(c, x, y + s * 7, amt);
      for (const mid of stains) {
        const du = (u * len - mid) / 0.030;
        const d = Math.hypot(du, (1 - h) * 0.25);
        if (d < 2) c = rustAt(c, x, y, d);
      }
      put(x, y, c);
    }
  }

  // binding: turns of the same cord wound tight round the middle
  for (let y = 0; y < BIND.h; y++) for (let x = 0; x < BIND.w; x++) {
    const u = x / BIND.w, v = y / BIND.h;
    const turns = v * 5.2 + u * 0.55 + (noise(u * 6, v * 3) - 0.5) * 0.3;
    const f = turns - Math.floor(turns);
    let c = mul(CREAM, (0.55 + 0.52 * Math.sin(Math.PI * f) ** 0.4) * (0.95 + hash(Math.floor(turns), 8) * 0.1));
    c = mul(c, 0.95 + 0.09 * Math.sin(Math.PI * ((x / 6 - f * 2 + 20) % 1)));
    c = grain(c, x, y + BIND.y);
    // u runs round the section: 0 and 1 underneath, 0.5 on top
    const low = Math.abs(u - 0.5) * 2;
    c = mix(c, GRIME, clamp(low * 0.6 - 0.2));
    c = mildewAt(c, x, y + BIND.y, low * 0.62 - 0.22 + (1 - v) * 0.12);
    put(x + BIND.x, y + BIND.y, c);
  }
  for (let y = 0; y < CAP.h; y++) for (let x = 0; x < CAP.w; x++) {
    const rr = Math.hypot(x - CAP.w / 2, y - CAP.h / 2) / 9 + (noise(x / 11, y / 11) - 0.5) * 0.8;
    let c = mul(CREAM, 0.52 + 0.36 * Math.sin(Math.PI * (rr % 1)) ** 0.5);
    c = grain(c, x + CAP.x, y + CAP.y);
    c = mildewAt(c, x, y, (y / CAP.h) * 0.45 - 0.2);
    put(x + CAP.x, y + CAP.y, c);
  }

  // pegs: weathered wood with a steel spring
  PEGT.forEach((o, k) => {
    for (let y = 0; y < 104; y++) for (let x = 0; x < 256; x++) {
      const face = y < 60;
      const u = x / 256, v = face ? y / 60 : (y - 60) / 44;
      const streak = fbm(x / 46 + k * 9, y / 3.2);
      let c = mul(WOOD, 0.84 + streak * 0.36);
      c = mix(c, [128, 122, 108], clamp((fbm(x / 40, y / 25) - 0.4) * 1.8));   // silvered
      c = grain(c, x + o.x, y + o.y);
      // grime at the jaws and finger ends
      c = mix(c, [88, 74, 56], clamp(smooth(0.16, 0.0, u) * 0.6 + smooth(0.84, 1.0, u) * 0.35 + (fbm(x / 12, y / 12) - 0.6) * 0.6));
      if (face) {
        // seam between the two legs, up to the notch
        const dz = (v - 0.5) * 60;
        if (u < 0.5) {
          if (Math.abs(dz) < 1.8) c = mul(c, 0.45);
          else if (dz > 0 && dz < 4.5) c = mul(c, 1.16);
        }
        // the round grip cut into both legs near the jaws
        for (const side of [-1, 1]) {
          const q = Math.hypot(x - 44, dz - side * 15);
          if (q < 8) c = mul(c, 0.5 + 0.25 * (q / 8));
          else if (q < 11 && x > 44) c = mul(c, 1.16);
        }
        // rounded long edges
        c = mul(c, 1 - smooth(0.36, 0.5, Math.abs(v - 0.5)) * 0.16);
      }
      if (k === 1) {
        // from the spring, running ragged toward the jaws
        const d = Math.hypot((u - 0.40) / (u < 0.40 ? 0.30 : 0.15), (v - 0.5) * (face ? 1.1 : 0.3));
        c = rustAt(c, x + 13, y + 5, d + 0.12);
      }
      put(x + o.x, y + o.y, c);
    }
  });
  g.putImageData(img, 0, 0);

  // the spring, on top of the wood
  PEGT.forEach((o, k) => {
    const steel = k ? "#4a352a" : "#55534d";
    const light = k ? "#b07a50" : "#bdbaae";
    const sx = o.x + 0.43 * 256, sy = o.y + 30;
    g.lineCap = "round";
    const wire = (col, w, pts) => {
      g.strokeStyle = col; g.lineWidth = w; g.beginPath();
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.stroke();
    };
    for (const s of [-1, 1]) {
      const arm = [[sx, sy + s * 6], [sx + 10, sy + s * 17], [sx + 48, sy + s * 19]];
      wire("rgba(40,30,20,0.55)", 7, arm.map(([x, y]) => [x + 1, y + 2]));
      wire(steel, 5, arm);
      wire(light, 1.6, arm.map(([x, y]) => [x, y - 1]));
    }
    g.lineWidth = 9; g.strokeStyle = "rgba(40,30,20,0.6)";
    g.beginPath(); g.arc(sx + 1, sy + 1.5, 13, 0, 7); g.stroke();
    g.lineWidth = 7; g.strokeStyle = steel; g.beginPath(); g.arc(sx, sy, 13, 0, 7); g.stroke();
    g.lineWidth = 2; g.strokeStyle = light; g.beginPath(); g.arc(sx, sy, 13, 3.5, 5.6); g.stroke();
    // the coil seen edge on
    for (let i = -1; i <= 1; i++) {
      const cx = o.x + 0.43 * 256 + i * 8, y0 = o.y + 60;
      wire("rgba(40,30,20,0.6)", 6.5, [[cx - 1, y0 + 2], [cx + 5, y0 + 42]]);
      wire(steel, 4.5, [[cx - 2, y0 + 2], [cx + 3, y0 + 42]]);
      wire(light, 1.5, [[cx - 2, y0 + 8], [cx + 1, y0 + 30]]);
    }
  });

  // frayed end: loose fibres fanning from the cord (cutout)
  const r = rand(5);
  g.lineCap = "round";
  for (let i = 0; i < 15; i++) {
    const a = (i / 14 - 0.5) * 2 + (r() - 0.5) * 0.25;
    const l = 60 + r() * 48;
    const x0 = FRAY.x + 4, y0 = FRAY.y + FRAY.h / 2 + a * 5;
    const x1 = Math.min(FRAY.x + FRAY.w - 4, x0 + l), y1 = Math.max(FRAY.y + 3, Math.min(FRAY.y + FRAY.h - 3, y0 + a * 30));
    const shade = 0.78 + r() * 0.32;
    g.strokeStyle = `rgb(${mul(CREAM, shade).map(Math.round).join(",")})`;
    g.lineWidth = 3.4 + r() * 1.6;
    g.beginPath(); g.moveTo(x0, y0);
    g.quadraticCurveTo(x0 + l * 0.45, y0 + a * 6 + (r() - 0.5) * 14, x1, y1);
    g.stroke();
  }
  g.fillStyle = `rgb(${mul(CREAM, 0.9).map(Math.round).join(",")})`;
  g.beginPath(); g.ellipse(FRAY.x + 12, FRAY.y + FRAY.h / 2, 11, 8, 0, 0, 7); g.fill();

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false;
  tex.anisotropy = 8;
  return tex;
}

// ---- geometry ----------------------------------------------------------
const builder = () => ({ p: [], n: [], u: [] });
function tri(b, pts, uvs, nrm) {
  let flat = null;
  if (!nrm) flat = pts[1].clone().sub(pts[0]).cross(pts[2].clone().sub(pts[0])).normalize();
  for (let i = 0; i < 3; i++) {
    const n = nrm ? nrm[i] : flat;
    b.p.push(pts[i].x, pts[i].y, pts[i].z);
    b.n.push(n.x, n.y, n.z);
    b.u.push(uvs[i][0] / SIZE, uvs[i][1] / SIZE);
  }
}
const quad = (b, p, u, n) => {
  tri(b, [p[0], p[1], p[2]], [u[0], u[1], u[2]], n && [n[0], n[1], n[2]]);
  tri(b, [p[0], p[2], p[3]], [u[0], u[2], u[3]], n && [n[0], n[2], n[3]]);
};
function geom(b) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(b.p, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(b.n, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(b.u, 2));
  return g;
}

// three-sided cord, flat side down, smooth round the section
function cord(b, path, radius, strip, point) {
  const l = lengths(path), total = l[l.length - 1], up = V(0, 1, 0);
  const rings = path.map((p, i) => {
    const t = path[Math.min(i + 1, path.length - 1)].clone().sub(path[Math.max(i - 1, 0)]).normalize();
    const s = t.clone().cross(up).normalize();
    const bn = s.clone().cross(t).normalize();
    return [210, 330, 450, 570].map((deg) => {
      const a = (deg * Math.PI) / 180;
      const n = s.clone().multiplyScalar(Math.cos(a)).addScaledVector(bn, Math.sin(a));
      return { n, p: p.clone().addScaledVector(n, radius) };
    });
  });
  const uv = (i, k) => [(l[i] / total) * SIZE, strip * STRIP + 0.5 + (k / 3) * (STRIP - 1)];
  const last = path.length - 1;
  for (let i = 0; i < last; i++) for (let k = 0; k < 3; k++) {
    const a = rings[i][k], d = rings[i][k + 1];
    if (point && i === last - 1) {
      tri(b, [a.p, path[last], d.p], [uv(i, k), uv(last, k + 0.5), uv(i, k + 1)], [a.n, a.n.clone().add(d.n).normalize(), d.n]);
      continue;
    }
    const e = rings[i + 1][k], f = rings[i + 1][k + 1];
    quad(b, [a.p, e.p, f.p, d.p], [uv(i, k), uv(i + 1, k), uv(i + 1, k + 1), uv(i, k + 1)], [a.n, e.n, f.n, d.n]);
  }
}

// the wrap: a seven-sided band, flat underneath
function binding(b) {
  const N = 7, hx = 0.019, ry = 0.0215, rz = 0.027, cy = ry * Math.cos(Math.PI / N);
  const ring = (x, k) => {
    const a = -Math.PI / 2 - Math.PI / N + (k / N) * Math.PI * 2;
    return V(x, cy + Math.sin(a) * ry, Z0 - Math.cos(a) * rz);
  };
  const nrm = (k) => {
    const a = -Math.PI / 2 - Math.PI / N + (k / N) * Math.PI * 2;
    return V(0, Math.sin(a) / ry, -Math.cos(a) / rz).normalize();
  };
  const uv = (side, k) => [BIND.x + (k / N) * (BIND.w - 1), BIND.y + side * (BIND.h - 1)];
  for (let k = 0; k < N; k++) {
    const p = [ring(-hx, k), ring(hx, k), ring(hx, k + 1), ring(-hx, k + 1)];
    const n = [nrm(k), nrm(k), nrm(k + 1), nrm(k + 1)];
    const u = [uv(0, k), uv(1, k), uv(1, k + 1), uv(0, k + 1)];
    // wind so the faces look outward
    const face = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0]));
    if (face.dot(n[0]) < 0) { p.reverse(); n.reverse(); u.reverse(); }
    quad(b, p, u, n);
  }
  for (const side of [-1, 1]) {
    const pts = [...Array(N)].map((_, k) => ring(side * hx, k));
    const cuv = (p) => [CAP.x + CAP.w / 2 + ((p.z - Z0) / rz) * 34, CAP.y + CAP.h / 2 - ((p.y - cy) / ry) * 34];
    for (let k = 1; k < N - 1; k++) {
      let t = [pts[0], pts[k], pts[k + 1]];
      if (t[1].clone().sub(t[0]).cross(t[2].clone().sub(t[0])).x * side < 0) t = [t[0], t[2], t[1]];
      tri(b, t, t.map(cuv));
    }
  }
}

// a spring peg seen on its side: narrow jaws, two splayed finger ends
function peg(tex) {
  const b = builder(), L = 0.072, H = 0.006;
  const O = [[0, 0.0055], [L, 0.0125], [L, 0.0046], [0.035, 0], [L, -0.0046], [L, -0.0125], [0, -0.0055]];
  const P = (i, y) => V(O[i][0], y, O[i][1]);
  const o = PEGT[tex];
  const fuv = (i) => [o.x + 1 + (O[i][0] / L) * 254, o.y + 30 + (O[i][1] / 0.0125) * 29];
  for (const [a, c, d] of [[0, 1, 3], [1, 2, 3], [0, 3, 6], [6, 3, 5], [3, 4, 5]]) {
    tri(b, [P(a, H), P(c, H), P(d, H)], [fuv(a), fuv(c), fuv(d)]);
    tri(b, [P(a, -H), P(d, -H), P(c, -H)], [fuv(a), fuv(d), fuv(c)]);
  }
  for (let i = 0; i < 7; i++) {
    const j = (i + 1) % 7;
    const short = Math.abs(O[i][0] - O[j][0]) < 0.001;
    const ui = short ? 6 : (O[i][0] / L) * 254 + 1, uj = short ? 30 : (O[j][0] / L) * 254 + 1;
    quad(b, [P(i, -H), P(j, -H), P(j, H), P(i, H)],
      [[o.x + ui, o.y + 103], [o.x + uj, o.y + 103], [o.x + uj, o.y + 61], [o.x + ui, o.y + 61]]);
  }
  return geom(b);
}

export default function make() {
  const tex = paint();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0 });
  const frayMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0, alphaTest: 0.5, side: THREE.DoubleSide });
  const root = new THREE.Group();
  root.name = "clothesline";
  const add = (g, m, name) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  };

  const hank = builder();
  STRANDS.forEach((p, i) => cord(hank, p, R, i, false));
  binding(hank);
  cord(hank, TAIL, TR, 4, true);
  add(geom(hank), mat, "hank");

  // the frayed end: two crossed cards of loose fibre
  const fray = builder();
  const end = TAIL[TAIL.length - 1], from = end.clone().lerp(TAIL[TAIL.length - 2], 0.85);
  const dir = end.clone().sub(TAIL[TAIL.length - 2]).setY(0).normalize();
  const side = V(-dir.z, 0, dir.x);
  const uvs = [[FRAY.x, FRAY.y], [FRAY.x + FRAY.w, FRAY.y], [FRAY.x + FRAY.w, FRAY.y + FRAY.h], [FRAY.x, FRAY.y + FRAY.h]];
  for (const [roll, len, w, yEnd] of [[0.08, 0.040, 0.018, 0.0008], [1.15, 0.030, 0.012, 0.004]]) {
    const across = side.clone().multiplyScalar(Math.cos(roll)).addScaledVector(V(0, 1, 0), Math.sin(roll)).multiplyScalar(w);
    const a = from.clone().setY(0.0035), c = from.clone().addScaledVector(dir, len).setY(yEnd + Math.abs(across.y));
    quad(fray, [a.clone().sub(across.clone().multiplyScalar(0.3)).setY(Math.max(0.0004, a.y - across.y * 0.3)),
      c.clone().sub(across), c.clone().add(across),
      a.clone().add(across.clone().multiplyScalar(0.3))], uvs);
  }
  add(geom(fray), frayMat, "frayed_end");

  PEGS.forEach((cfg, i) => {
    const mesh = add(peg(cfg.rust ? 1 : 0), mat, "peg_" + (i + 1));
    const grip = along(STRANDS[cfg.s], cfg.t);
    const flat = V(cfg.dir[0], 0, cfg.dir[1]).normalize();
    const pitch = THREE.MathUtils.degToRad(cfg.pitch);
    const x = flat.clone().multiplyScalar(Math.cos(pitch)).setY(Math.sin(pitch));
    const z = x.clone().cross(V(0, 1, 0)).normalize();
    const y = z.clone().cross(x).normalize();
    mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    mesh.rotateX(THREE.MathUtils.degToRad(cfg.roll));
    mesh.position.copy(grip).add(V(0, cfg.lift, 0)).addScaledVector(x, -0.012);
    // never through the ground
    mesh.updateMatrixWorld(true);
    const low = new THREE.Box3().setFromObject(mesh, true).min.y;
    if (low < 0) mesh.position.y -= low;
  });
  return root;
}
