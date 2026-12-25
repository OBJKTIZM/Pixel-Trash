// Stick welder, found in an abandoned garage. Invented machine, invented print.
// Body 0.30 wide, 0.50 long, 0.42 tall (feet to handle); front (dial end) faces +Z.
import * as THREE from "three";

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const TURN = -0.27; // shows the sprung +X side

// ---------- body measures ----------
const HW = 0.15, YB = 0.03, YT = 0.36, RC = 0.032;
const ZB = -0.25, BEV = 0.012, K = 0.22;
const zf = (y) => 0.25 - (y - YB) * K; // sloped front
const FO = V3(0, YB, zf(YB) - BEV); // front panel plane
const FV = V3(0, 1, -K).normalize();
const FN = V3(0, K, 1).normalize();
const fp = (u, v, d = 0) => FO.clone().addScaledVector(FV, v).addScaledVector(FN, d).add(V3(u, 0, 0));
const DIAL_V = 0.19, SOCK_V = 0.066, SOCK_U = 0.07;

// ---------- texture atlas ----------
const T = 1024;
const REG = {
  sideR: { x: 0, y: 0, w: 512, h: 344 },
  sideL: { x: 512, y: 0, w: 512, h: 344 },
  front: { x: 0, y: 352, w: 342, h: 396 },
  back: { x: 350, y: 352, w: 312, h: 352 },
  top: { x: 672, y: 352, w: 312, h: 522 },
  dial: { x: 0, y: 756, w: 200, h: 200 },
  coil: { x: 208, y: 756, w: 200, h: 128 },
  cable: { x: 416, y: 756, w: 240, h: 48 },
};
const SW = {}; // plain swatches
[
  ["dark", 208, 896], ["rubber", 272, 896], ["steel", 336, 896], ["brass", 400, 896],
  ["paint", 464, 896], ["edge", 784, 896], ["mark", 848, 896], ["under", 528, 896], ["iron", 592, 896], ["hole", 656, 896], ["inside", 720, 896],
].forEach(([n, x, y]) => (SW[n] = { x, y, w: 56, h: 56 }));

const uvPx = (r, px, py) => [(r.x + px) / T, 1 - (r.y + py) / T];
const swUV = (n, a = 0.5, b = 0.5) => uvPx(SW[n], 6 + a * 44, 6 + b * 44);
const MAP = {
  sideR: (p) => uvPx(REG.sideR, (0.26 - p.z) * 960, (0.37 - p.y) * 960),
  sideL: (p) => uvPx(REG.sideL, (p.z + 0.26) * 960, (0.37 - p.y) * 960),
  top: (p) => uvPx(REG.top, (p.x + 0.155) * 1000, (p.z + 0.26) * 1000),
  back: (p) => uvPx(REG.back, (0.155 - p.x) * 1000, (0.37 - p.y) * 1000),
  front: (p) => {
    const d = p.clone().sub(FO);
    return uvPx(REG.front, (d.x + 0.155) * 1100, (0.35 - d.dot(FV)) * 1100);
  },
  under: (p) => swUV("under", (p.x + 0.16) / 0.32, (p.z + 0.26) / 0.52),
};

// ---------- noise ----------
function hash(x, y, z) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const s = (t) => t * t * (3 - 2 * t);
  const fx = s(x - xi), fy = s(y - yi), fz = s(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return l(
    l(l(c(0, 0, 0), c(1, 0, 0), fx), l(c(0, 1, 0), c(1, 1, 0), fx), fy),
    l(l(c(0, 0, 1), c(1, 0, 1), fx), l(c(0, 1, 1), c(1, 1, 1), fx), fy),
    fz
  );
}
const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const rgb = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

const PAINT = rgb(0x4f5749), PANEL = rgb(0x363836), PRINT = "rgb(172,164,142)";
const RUST_A = rgb(0x4d3e33), RUST_B = rgb(0x584739), DUST = rgb(0x8a877d);

// rust film rising from the bottom edge, as one ragged band
function rustAt(c, x, y, z) {
  const h = y - YB;
  const reach =
    0.012 + 0.062 * noise(x * 17 + 3, 1.7, z * 17) + 0.03 * Math.pow(noise(x * 46, 4.2, z * 46), 2);
  const ragged = (noise(x * 120, y * 90, z * 120) - 0.5) * 0.03 + (noise(x * 330, y * 260, z * 330) - 0.5) * 0.014;
  const e = h + ragged;
  let a = 1 - smooth(reach - 0.018, reach + 0.014, e);
  a = Math.max(a * 0.95, 0.28 * (1 - smooth(reach, reach + 0.05, e))); // faint stain above
  if (a <= 0) return c;
  let r = mix(RUST_A, RUST_B, smooth(0.3, 0.7, noise(x * 55, y * 55, z * 55)));
  if (noise(x * 420, y * 420, z * 420) > 0.72) r = mix(r, [62, 50, 41], 0.4);
  return mix(c, r, a);
}

function paintRegion(data, r, base, world, opt = {}) {
  for (let py = 0; py < r.h; py++) {
    for (let px = 0; px < r.w; px++) {
      const p = world ? world(px, py) : [px / 1000 + r.x, py / 1000 + r.y, 0.3];
      let c = typeof base === "function" ? base(px, py, p) : base;
      const soft = (noise(p[0] * 14, p[1] * 14, p[2] * 14) - 0.5) * 0.11 + (noise(p[0] * 45, p[1] * 45, p[2] * 45) - 0.5) * 0.06;
      c = [c[0] * (1 + soft), c[1] * (1 + soft), c[2] * (1 + soft)];
      if (opt.dust) c = mix(c, DUST, opt.dust * (0.7 + 0.6 * noise(p[0] * 9, p[1] * 9, p[2] * 9)));
      if (opt.rust) c = rustAt(c, p[0], p[1], p[2]);
      const gx = r.x + px, gy = r.y + py;
      const g = 1 + (hash(gx >> 1, gy >> 1, 7) - 0.5) * 0.085 + (hash(gx, gy, 3) - 0.5) * 0.035;
      const i = (gy * T + gx) * 4;
      data[i] = c[0] * g;
      data[i + 1] = c[1] * g;
      data[i + 2] = c[2] * g;
      data[i + 3] = 255;
    }
  }
}

function rrect(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

function louvres(g, r, pxOfZ, z0, z1) {
  const S = 960;
  const a = pxOfZ(z0), b = pxOfZ(z1);
  const x = r.x + Math.min(a, b), w = Math.abs(b - a);
  for (let i = 0; i < 6; i++) {
    const y = r.y + (0.37 - (0.285 - i * 0.027)) * S;
    // pressed hood: light above, dim slot under it
    let gr = g.createLinearGradient(0, y - 9, 0, y + 1);
    gr.addColorStop(0, "rgba(170,178,155,0)");
    gr.addColorStop(1, "rgba(160,168,146,0.55)");
    g.fillStyle = gr;
    rrect(g, x, y - 9, w, 10, 5);
    g.fill();
    g.fillStyle = "rgba(24,26,22,0.88)";
    rrect(g, x + 1, y + 1, w - 2, 9, 4.5);
    g.fill();
    g.fillStyle = "rgba(150,156,136,0.28)";
    rrect(g, x + 3, y + 10, w - 6, 2, 1);
    g.fill();
  }
}

function screwDot(g, x, y, r) {
  g.fillStyle = "rgba(20,20,18,0.55)";
  g.beginPath();
  g.arc(x, y + 1.2, r + 1, 0, 7);
  g.fill();
  g.fillStyle = "rgb(112,110,102)";
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
  g.strokeStyle = "rgba(35,32,28,0.8)";
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(x - r * 0.7, y + r * 0.4);
  g.lineTo(x + r * 0.7, y - r * 0.4);
  g.stroke();
}

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = T;
  const g = cv.getContext("2d");
  g.fillStyle = "rgb(79,87,73)";
  g.fillRect(0, 0, T, T);
  const img = g.getImageData(0, 0, T, T);
  const d = img.data;

  paintRegion(d, REG.sideR, PAINT, (px, py) => [HW, 0.37 - py / 960, 0.26 - px / 960], { rust: true });
  paintRegion(d, REG.sideL, PAINT, (px, py) => [-HW, 0.37 - py / 960, px / 960 - 0.26], { rust: true });
  paintRegion(d, REG.back, PAINT, (px, py) => [0.155 - px / 1000, 0.37 - py / 1000, ZB], { rust: true });
  paintRegion(d, REG.top, PAINT, (px, py) => [px / 1000 - 0.155, YT, py / 1000 - 0.26], { dust: 0.1 });
  const frontW = (px, py) => {
    const p = fp(px / 1100 - 0.155, 0.35 - py / 1100);
    return [p.x, p.y, p.z];
  };
  paintRegion(
    d,
    REG.front,
    (px, py, p) => {
      const inX = 0.131 - Math.abs(p[0]);
      const inY = Math.min(p[1] - 0.049, 0.341 - p[1]);
      return Math.min(inX, inY) > 0 ? PANEL : PAINT;
    },
    frontW,
    { rust: true }
  );

  const plain = (n, col, opt) => paintRegion(d, SW[n], rgb(col), null, opt);
  plain("dark", 0x333431);
  plain("rubber", 0x30302e);
  plain("steel", 0x75726b);
  plain("brass", 0x5f5239);
  plain("mark", 0x9c947f);
  plain("edge", 0x5d6054);
  plain("paint", 0x494f43);
  paintRegion(d, SW.iron, (px, py) => (py % 6 < 2 ? rgb(0x34322f) : rgb(0x4a4742)), null);
  plain("hole", 0x1d1c1a);
  plain("inside", 0x2b2c28);
  paintRegion(d, SW.under, (px, py) => mix(PAINT, RUST_A, 0.55 + 0.45 * noise(px / 9, py / 9, 2)), null);
  paintRegion(d, REG.cable, rgb(0x2d2d2b), (px, py) => [px / 1000, py / 1000, 0.8]);
  paintRegion(d, REG.dial, rgb(0x827f76), (px, py) => [px / 1500, py / 1500, 1.3]);
  paintRegion(
    d,
    REG.coil,
    (px, py) => {
      const t = (py % 9) / 9;
      const k = 0.62 + 0.42 * Math.sin(t * Math.PI);
      // the ring starts at +Z and passes +X, the two sides seen through the tear
      const turn = (px / REG.coil.w) * Math.PI * 2;
      const lit = 0.42 + 0.58 * smooth(-0.6, 1.1, Math.sin(turn) + Math.cos(turn));
      const c = rgb(0x5e4738);
      return [c[0] * k * lit, c[1] * k * lit, c[2] * k * lit];
    },
    (px, py) => [px / 1000, py / 1000, 2.1]
  );
  g.putImageData(img, 0, 0);

  // ---- side louvres and seams ----
  louvres(g, REG.sideR, (z) => (0.26 - z) * 960, -0.2, -0.045);
  louvres(g, REG.sideL, (z) => (z + 0.26) * 960, -0.2, -0.045);
  louvres(g, REG.sideL, (z) => (z + 0.26) * 960, -0.012, 0.11);
  for (const [r, pz] of [[REG.sideR, (z) => (0.26 - z) * 960], [REG.sideL, (z) => (z + 0.26) * 960]]) {
    for (const [z, y] of [[-0.222, 0.31], [-0.222, 0.11], [0.02, 0.11], [0.16, 0.11]]) {
      screwDot(g, r.x + pz(z), r.y + (0.37 - y) * 960, 5);
    }
  }
  // back: fan grille slots
  for (let i = 0; i < 7; i++) {
    const y = REG.back.y + 90 + i * 24;
    g.fillStyle = "rgba(24,26,22,0.85)";
    rrect(g, REG.back.x + 70, y, 172, 9, 4.5);
    g.fill();
    g.fillStyle = "rgba(160,168,146,0.35)";
    g.fillRect(REG.back.x + 74, y + 10, 164, 2);
  }

  // ---- front panel print ----
  const F = REG.front;
  const X = (u) => F.x + (u + 0.155) * 1100;
  const Y = (v) => F.y + (0.35 - v) * 1100;
  // panel step: dim under the top edge, a soft light along the bottom
  g.lineWidth = 3;
  g.strokeStyle = "rgba(15,16,14,0.55)";
  rrect(g, X(-0.129), Y(0.323), 0.258 * 1100, 0.303 * 1100, 14);
  g.stroke();
  screwDot(g, X(-0.114), Y(0.303), 5);
  screwDot(g, X(0.114), Y(0.303), 5);

  g.fillStyle = PRINT;
  g.strokeStyle = PRINT;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "bold 23px Arial, sans-serif";
  g.fillText("180 A  AC", X(0), Y(0.302));
  const cx = X(0), cy = Y(DIAL_V);
  const ang = (i) => ((225 - (270 * i) / 14) * Math.PI) / 180;
  g.lineWidth = 2.5;
  for (let i = 0; i <= 14; i++) {
    const a = ang(i), r0 = 70, r1 = i % 2 ? 76 : 81;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * r0, cy - Math.sin(a) * r0);
    g.lineTo(cx + Math.cos(a) * r1, cy - Math.sin(a) * r1);
    g.stroke();
  }
  g.font = "bold 17px Arial, sans-serif";
  for (let i = 0; i <= 14; i += 2) {
    const a = ang(i);
    g.fillText(String(40 + i * 10), cx + Math.cos(a) * 97, cy - Math.sin(a) * 97);
  }
  g.font = "bold 16px Arial, sans-serif";
  g.fillText("AMPS", X(0), Y(0.114));
  g.font = "bold 13px Arial, sans-serif";
  g.fillText("ELECTRODE", X(-SOCK_U), Y(0.028));
  g.fillText("EARTH", X(SOCK_U), Y(0.028));

  // print worn round the dial: soft faint dabs of panel colour
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const wear = (x, y, rad, n, a) => {
    for (let i = 0; i < n; i++) {
      const px = x + (rnd() + rnd() - 1) * rad, py = y + (rnd() + rnd() - 1) * rad;
      const s = 2.5 + rnd() * 6;
      const gr = g.createRadialGradient(px, py, 0, px, py, s);
      gr.addColorStop(0, `rgba(55,57,54,${a})`);
      gr.addColorStop(1, "rgba(55,57,54,0)");
      g.fillStyle = gr;
      g.fillRect(px - s, py - s, s * 2, s * 2);
    }
  };
  wear(cx + 68, cy - 62, 44, 120, 0.8);
  wear(cx + 90, cy + 8, 30, 60, 0.75);
  wear(cx - 74, cy + 52, 26, 40, 0.6);
  for (let i = 0; i <= 26; i++) {
    const a = ang((i / 26) * 14);
    wear(cx + Math.cos(a) * 80, cy - Math.sin(a) * 80, 16, 5, 0.45);
  }
  // hand-rubbed ring round the dial, a touch paler
  const ring = g.createRadialGradient(cx, cy, 56, cx, cy, 78);
  ring.addColorStop(0, "rgba(125,122,110,0.3)");
  ring.addColorStop(1, "rgba(125,122,110,0)");
  g.fillStyle = ring;
  g.beginPath();
  g.arc(cx, cy, 78, 0, 7);
  g.fill();
  // shadows under dial and sockets
  for (const [u, v, r] of [[0, DIAL_V, 0.074], [-SOCK_U, SOCK_V, 0.037], [SOCK_U, SOCK_V, 0.037]]) {
    const gr = g.createRadialGradient(X(u), Y(v) + 4, r * 700, X(u), Y(v) + 4, r * 1100);
    gr.addColorStop(0, "rgba(10,10,9,0.6)");
    gr.addColorStop(1, "rgba(10,10,9,0)");
    g.fillStyle = gr;
    g.beginPath();
    g.arc(X(u), Y(v) + 4, r * 1100, 0, 7);
    g.fill();
  }

  // dial face: turned aluminium with a dim outer groove
  const D = REG.dial, dx = D.x + 100, dy = D.y + 100;
  g.strokeStyle = "rgba(45,43,38,0.55)";
  g.lineWidth = 6;
  g.beginPath();
  g.arc(dx, dy, 76, 0, 7);
  g.stroke();
  g.strokeStyle = "rgba(180,176,164,0.3)";
  g.lineWidth = 3;
  g.beginPath();
  g.arc(dx, dy, 71, 0, 7);
  g.stroke();
  g.fillStyle = "rgba(45,43,38,0.55)";
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    g.beginPath();
    g.arc(dx + Math.cos(a) * 88, dy + Math.sin(a) * 88, 3.5, 0, 7);
    g.fill();
  }

  // empty socket: torn brass stud deep in the hole
  const h = SW.hole;
  g.fillStyle = "rgb(96,80,52)";
  g.beginPath();
  g.arc(h.x + 28, h.y + 30, 9, 0, 7);
  g.fill();
  g.fillStyle = "rgb(36,32,26)";
  g.beginPath();
  g.arc(h.x + 28, h.y + 30, 3.5, 0, 7);
  g.fill();

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------- mesh building ----------
class Builder {
  constructor() {
    this.p = [];
    this.n = [];
    this.u = [];
  }
  tri(a, b, c, ua, ub, uc, na, nb, nc, out) {
    const f = b.clone().sub(a).cross(c.clone().sub(a));
    if (f.lengthSq() < 1e-14) return;
    const ref = out || na.clone().add(nb).add(nc);
    if (f.dot(ref) < 0) {
      [b, c] = [c, b];
      [ub, uc] = [uc, ub];
      [nb, nc] = [nc, nb];
      f.negate();
    }
    f.normalize();
    for (const [v, uv, n] of [[a, ua, na], [b, ub, nb], [c, uc, nc]]) {
      this.p.push(v.x, v.y, v.z);
      this.u.push(uv[0], uv[1]);
      const m = n || f;
      this.n.push(m.x, m.y, m.z);
    }
  }
  // convex polygon; normals optional (flat), out = facing hint
  poly(pts, uvs, out, nors) {
    for (let i = 1; i < pts.length - 1; i++) {
      this.tri(pts[0], pts[i], pts[i + 1], uvs[0], uvs[i], uvs[i + 1],
        nors?.[0], nors?.[i], nors?.[i + 1], out);
    }
  }
  mesh(name, mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

function basis(axis) {
  const a = axis.clone().normalize();
  const t = Math.abs(a.y) < 0.9 ? V3(0, 1, 0) : V3(1, 0, 0);
  const e1 = t.cross(a).normalize();
  const e2 = a.clone().cross(e1).normalize();
  return [a, e1, e2];
}
// ring of n points round an axis
function circle(c, e1, e2, r, n, phase = 0) {
  const pts = [], dirs = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + phase;
    const d = e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a));
    dirs.push(d);
    pts.push(c.clone().addScaledVector(d, r));
  }
  return { pts, dirs };
}
function band(b, A, B, na, nb, uvFn) {
  const n = A.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const out = na[i].clone().add(na[j]).add(nb[i]).add(nb[j]);
    const q = [A[i], A[j], B[j], B[i]];
    const uv = uvFn(i, q);
    const nn = [na[i], na[j], nb[j], nb[i]];
    b.tri(q[0], q[1], q[2], uv[0], uv[1], uv[2], nn[0], nn[1], nn[2], out);
    b.tri(q[0], q[2], q[3], uv[0], uv[2], uv[3], nn[0], nn[2], nn[3], out);
  }
}
const flatSw = (name) => () => [swUV(name, 0.2, 0.2), swUV(name, 0.8, 0.2), swUV(name, 0.8, 0.8), swUV(name, 0.2, 0.8)];
const planar = (name, pts, c, e1, e2, r) =>
  pts.map((p) => {
    const d = p.clone().sub(c);
    return swUV(name, 0.5 + (d.dot(e1) / r) * 0.5, 0.5 + (d.dot(e2) / r) * 0.5);
  });
// short round boss standing on a face
function boss(b, c, axis, r, h, n, sw, capUV) {
  const [a, e1, e2] = basis(axis);
  const lo = circle(c, e1, e2, r, n);
  const hi = circle(c.clone().addScaledVector(a, h), e1, e2, r, n);
  band(b, lo.pts, hi.pts, lo.dirs, hi.dirs, flatSw(sw));
  if (capUV) b.poly(hi.pts, capUV(hi.pts, e1, e2), a);
}

// ---------- body shell ----------
const CORNERS = [
  [HW - RC, YB + RC, -90], [HW - RC, YT - RC, 0], [-(HW - RC), YT - RC, 90], [-(HW - RC), YB + RC, 180],
];
const SECTION = [];
for (const [cx, cy, a0] of CORNERS) {
  for (let k = 0; k <= 2; k++) {
    const a = ((a0 + 45 * k) * Math.PI) / 180;
    SECTION.push({ cx, cy, n: V3(Math.cos(a), Math.sin(a), 0) });
  }
}
const SEG = ["under", "sideR", "sideR", "sideR", "top", "top", "top", "sideL", "sideL", "sideL", "under", "under"];
function ringPts(inset, z) {
  return SECTION.map((s) => {
    const r = RC - inset;
    const x = s.cx + s.n.x * r, y = s.cy + s.n.y * r;
    return V3(x, y, typeof z === "function" ? z(y) : z);
  });
}

// sprung corner of the +X panel
const HA = V3(HW, YT - RC, -0.02);
const HB = V3(HW, YT - RC, zf(YT - RC) - BEV);
const HC = V3(HW, 0.142, zf(0.142) - BEV);

function body(mat) {
  const b = new Builder();
  const back = ringPts(BEV, ZB);
  const r1 = ringPts(0, ZB + BEV);
  const r2 = ringPts(0, (y) => zf(y) - BEV);
  const r3 = ringPts(0.01, zf);
  const r4 = ringPts(0.018, (y) => zf(y) - BEV);
  const rad = SECTION.map((s) => s.n);
  const bk = SECTION.map(() => V3(0, 0, -1));
  const fr = SECTION.map(() => FN);
  const seg = (A, B, na, nb, skip) => {
    for (let i = 0; i < 12; i++) {
      if (i === skip) continue;
      const j = (i + 1) % 12;
      const q = [A[i], A[j], B[j], B[i]];
      const m = MAP[SEG[i]];
      b.poly(q, q.map(m), rad[i].clone().add(rad[j]).add(na[i]).add(nb[i]).multiplyScalar(0.25), [na[i], na[j], nb[j], nb[i]]);
    }
  };
  b.poly(back, back.map(MAP.back), V3(0, 0, -1));
  seg(back, r1, bk, rad);
  seg(r1, r2, rad, rad, 2);
  seg(r2, r3, rad, fr);
  // +X flat side with the corner torn away (side point 2 is low, 3 is high)
  const side = [r1[2], r2[2], HC, HA, r1[3]];
  b.poly(side, side.map(MAP.sideR), V3(1, 0, 0));
  // recess wall round the front panel
  for (let i = 0; i < 12; i++) {
    const j = (i + 1) % 12;
    const q = [r3[i], r3[j], r4[j], r4[i]];
    const inward = rad[i].clone().add(rad[j]).multiplyScalar(-0.5).add(FN);
    b.poly(q, q.map(MAP.front), inward);
  }
  b.poly(r4, r4.map(MAP.front), FN);

  // dim space behind the torn corner
  const x0 = 0.045, x1 = HW - 0.0006, y0 = 0.115, y1 = YT - RC + 0.001;
  const zb = -0.045, z1 = (y) => zf(y) - BEV - 0.002;
  const c = (x, y, z) => V3(x, y, z);
  const wall = (pts, out, sw = "inside") => b.poly(pts, flatSw(sw)(), out);
  wall([c(x0, y0, zb), c(x0, y0, z1(y0)), c(x0, y1, z1(y1)), c(x0, y1, zb)], V3(1, 0, 0));
  wall([c(x0, y0, zb), c(x1, y0, zb), c(x1, y1, zb), c(x0, y1, zb)], V3(0, 0, 1));
  wall([c(x0, y0, z1(y0)), c(x1, y0, z1(y0)), c(x1, y1, z1(y1)), c(x0, y1, z1(y1))], V3(0, 0, -1));
  wall([c(x0, y0, zb), c(x1, y0, zb), c(x1, y0, z1(y0)), c(x0, y0, z1(y0))], V3(0, 1, 0), "dark");
  wall([c(x0, y1, zb), c(x1, y1, zb), c(x1, y1, z1(y1)), c(x0, y1, z1(y1))], V3(0, -1, 0), "hole");
  return b.mesh("body", mat);
}

function flap(mat) {
  const b = new Builder();
  const axis = HC.clone().sub(HA).normalize();
  const swing = (p, o, ax, ang) => p.clone().sub(o).applyAxisAngle(ax, ang).add(o);
  const D0 = HA.clone().lerp(HB, 0.5), E0 = HC.clone().lerp(HB, 0.5);
  // pick the turn that takes the corner outward (+X)
  const s = swing(HB, HA, axis, 0.3).x > HB.x ? 1 : -1;
  const D = swing(D0, HA, axis, s * 0.5), E = swing(E0, HA, axis, s * 0.5);
  const B1 = swing(HB, HA, axis, s * 0.5);
  const ax2 = E.clone().sub(D).normalize();
  const s2 = swing(B1, D, ax2, 0.3).x > B1.x ? 1 : -1;
  const B = swing(B1, D, ax2, s2 * 0.55);
  const faces = [
    { p: [HA, D, E, HC], o: [HA, D0, E0, HC] },
    { p: [D, B, E], o: [D0, HB, E0] },
  ];
  const TH = 0.004;
  const nOf = (p) => {
    const n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).normalize();
    return n.x < 0 ? n.negate() : n;
  };
  const n1 = nOf(faces[0].p), n2 = nOf(faces[1].p);
  const off = (p) => {
    const n = p === D || p === E ? n1.clone().add(n2).normalize() : p === B ? n2 : n1;
    return p.clone().addScaledVector(n, -TH);
  };
  for (const [i, f] of faces.entries()) {
    const n = i ? n2 : n1;
    b.poly(f.p, f.o.map(MAP.sideR), n);
    const back = f.p.map((p) => (p === HA || p === HC ? p.clone().addScaledVector(n1, -TH) : off(p)));
    b.poly(back, back.map((_, k) => swUV("paint", (k % 2) * 0.8 + 0.1, (k > 1) * 0.8 + 0.1)), n.clone().negate());
  }
  // thin broken edge
  const rim = [HA, D, B, E, HC];
  const mid = HA.clone().add(B).add(HC).divideScalar(3);
  for (let i = 0; i < 4; i++) {
    const p = rim[i], q = rim[i + 1];
    const quad = [p, q, off(q), off(p)];
    const out = p.clone().add(q).multiplyScalar(0.5).sub(mid);
    b.poly(quad, flatSw("edge")(), out);
  }
  return b.mesh("side_panel", mat);
}

function coil(mat) {
  const b = new Builder();
  const c = V3(0.1, 0.13, 0.082);
  const [a, e1, e2] = basis(V3(0, 1, 0));
  const R = 0.046, H = 0.146, n = 10;
  const lo = circle(c, e1, e2, R, n), hi = circle(c.clone().addScaledVector(a, H), e1, e2, R, n);
  band(b, lo.pts, hi.pts, lo.dirs, hi.dirs, (i) => {
    const u0 = (i / n) * 200, u1 = ((i + 1) / n) * 200;
    return [uvPx(REG.coil, u0, 126), uvPx(REG.coil, u1, 126), uvPx(REG.coil, u1, 2), uvPx(REG.coil, u0, 2)];
  });
  b.poly(hi.pts, planar("iron", hi.pts, hi.pts[0].clone().add(hi.pts[5]).multiplyScalar(0.5), e1, e2, R), a);
  // iron yoke across the top of the winding
  const x0 = 0.082, x1 = 0.118, y0 = 0.276, y1 = 0.296, z0 = -0.03, z1 = 0.15;
  const q = (p, o) => b.poly(p.map((v) => V3(...v)), flatSw("iron")(), V3(...o));
  q([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], [1, 0, 0]);
  q([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0]);
  q([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1]);
  return b.mesh("coil", mat);
}

function handle(mat) {
  const b = new Builder();
  // flat strap bar, side view first, then width
  const outer = [[-0.118, 0.359], [-0.1, 0.404], [-0.072, 0.42], [0.052, 0.42], [0.08, 0.404], [0.098, 0.359]];
  const inner = [[-0.097, 0.359], [-0.085, 0.393], [-0.066, 0.404], [0.046, 0.404], [0.065, 0.393], [0.077, 0.359]];
  const hw = 0.017;
  const P = (x, [z, y]) => V3(x, y, z);
  for (let i = 0; i < 5; i++) {
    const sw = i === 2 ? "rubber" : "dark";
    const q = (pts, out) => b.poly(pts, flatSw(sw)(), out);
    const dz = outer[i + 1][0] - outer[i][0], dy = outer[i + 1][1] - outer[i][1];
    const up = V3(0, dz, -dy);
    q([P(-hw, outer[i]), P(hw, outer[i]), P(hw, outer[i + 1]), P(-hw, outer[i + 1])], up);
    q([P(-hw, inner[i]), P(hw, inner[i]), P(hw, inner[i + 1]), P(-hw, inner[i + 1])], up.clone().negate());
    for (const x of [-hw, hw]) {
      q([P(x, outer[i]), P(x, outer[i + 1]), P(x, inner[i + 1]), P(x, inner[i])], V3(x, 0, 0));
    }
  }
  return b.mesh("handle", mat);
}

function dial(mat) {
  const b = new Builder();
  const c = fp(0, DIAL_V, -0.001);
  const e1 = V3(1, 0, 0), e2 = FV.clone();
  const n = 16, R = 0.058;
  const lo = circle(c, e1, e2, R, n);
  const hi = circle(c.clone().addScaledVector(FN, 0.016), e1, e2, R - 0.003, n);
  band(b, lo.pts, hi.pts, lo.dirs, hi.dirs, flatSw("steel"));
  const cc = c.clone().addScaledVector(FN, 0.016);
  b.poly(hi.pts, hi.pts.map((p) => {
    const d = p.clone().sub(cc);
    return uvPx(REG.dial, 100 + (d.dot(e1) / R) * 100, 100 - (d.dot(e2) / R) * 100);
  }), FN);

  // pointer grip, set near 120 A
  const a = (62 * Math.PI) / 180;
  const d = e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a));
  const s = FN.clone().cross(d).normalize();
  const at = (l, w, h) => cc.clone().addScaledVector(d, l).addScaledVector(s, w).addScaledVector(FN, h);
  const plan = [[0.056, 0], [0.033, 0.013], [-0.04, 0.013], [-0.047, 0], [-0.04, -0.013], [0.033, -0.013]];
  const base = plan.map(([l, w]) => at(l, w, -0.001));
  const top = plan.map(([l, w]) => at(l * 0.94, w * 0.72, 0.022));
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6;
    const q = [base[i], base[j], top[j], top[i]];
    const out = q[0].clone().add(q[1]).multiplyScalar(0.5).sub(cc);
    b.poly(q, flatSw("rubber")(), out);
  }
  b.poly(top, top.map((_, i) => swUV("dark", i / 6, (i % 3) / 3)), FN);
  // pale pointer line
  const line = [at(0.051, 0, 0.0228), at(-0.004, 0.0045, 0.0228), at(-0.004, -0.0045, 0.0228)];
  b.poly(line, [swUV("mark"), swUV("mark"), swUV("mark")], FN);
  return b.mesh("dial", mat);
}

function socketLive(mat) {
  const b = new Builder();
  const c = fp(-SOCK_U, SOCK_V, -0.001);
  boss(b, c, FN, 0.029, 0.014, 8, "rubber", (p, e1, e2) => planar("dark", p, c, e1, e2, 0.03));
  boss(b, c.clone().addScaledVector(FN, 0.014), FN, 0.02, 0.03, 8, "dark", (p, e1, e2) =>
    planar("rubber", p, c, e1, e2, 0.03));
  return b.mesh("plug", mat);
}

function socketEmpty(mat) {
  const b = new Builder();
  const c = fp(SOCK_U, SOCK_V, -0.001);
  const [a, e1, e2] = basis(FN);
  const n = 8, R = 0.03, r = 0.018, H = 0.015;
  const top = c.clone().addScaledVector(a, H);
  const lo = circle(c, e1, e2, R, n), hi = circle(top, e1, e2, R, n);
  const lip = circle(top, e1, e2, r, n), deep = circle(c.clone().addScaledVector(a, 0.0015), e1, e2, r, n);
  band(b, lo.pts, hi.pts, lo.dirs, hi.dirs, flatSw("rubber"));
  const up = lo.pts.map(() => a);
  band(b, hi.pts, lip.pts, up, up, flatSw("brass"));
  const inw = lip.dirs.map((d) => d.clone().negate());
  band(b, lip.pts, deep.pts, inw, inw, flatSw("inside"));
  b.poly(deep.pts, planar("hole", deep.pts, deep.pts[0].clone().add(deep.pts[4]).multiplyScalar(0.5), e1, e2, r), a);
  return b.mesh("socket_empty", mat);
}

function cable(mat, end) {
  const b = new Builder();
  const R = 0.012, n = 4;
  const start = fp(-SOCK_U, SOCK_V, 0.04);
  const pts = [
    start,
    start.clone().addScaledVector(FN, 0.026).add(V3(-0.003, -0.011, 0)),
    V3(-0.089, 0.04, 0.326),
    V3(-0.104, R, 0.355),
    V3(-0.103, R, 0.392),
    V3(-0.078, R, 0.414),
    V3(-0.044, 0.013, 0.415),
    end.p.clone().addScaledVector(end.d, -0.038),
    end.p,
  ];
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  const N = 17;
  const P = [], Tn = [];
  for (let i = 0; i <= N; i++) {
    P.push(curve.getPointAt(i / N));
    Tn.push(curve.getTangentAt(i / N).normalize());
  }
  let prev = null;
  for (let i = 0; i <= N; i++) {
    // corners to the sides, top and bottom, so it rests on one edge
    const e1 = V3(0, 1, 0).cross(Tn[i]).normalize();
    const e2 = Tn[i].clone().cross(e1);
    const ring = circle(P[i], e1, e2, R, n);
    ring.pts.forEach((p) => (p.y = Math.max(p.y, 0)));
    if (prev) {
      band(b, prev.pts, ring.pts, prev.dirs, ring.dirs, (k) => {
        const u0 = ((i - 1) / N) * 236 + 2, u1 = (i / N) * 236 + 2;
        const v0 = 2 + (k / n) * 44, v1 = 2 + ((k + 1) / n) * 44;
        return [uvPx(REG.cable, u0, v0), uvPx(REG.cable, u0, v1), uvPx(REG.cable, u1, v1), uvPx(REG.cable, u1, v0)];
      });
    }
    prev = ring;
  }
  return b.mesh("cable", mat);
}

function clamp(mat, end) {
  const b = new Builder();
  const d = end.d.clone();
  const s = V3(0, 1, 0).cross(d).normalize();
  const at = (l, h, w = 0) => {
    const p = end.p.clone().addScaledVector(d, l).addScaledVector(s, w);
    p.y = h;
    return p;
  };
  // swelling hexagonal grip resting on a flat
  const rings = [[0, 0.0125, 0.0125], [0.03, 0.02, 0.019], [0.108, 0.018, 0.018], [0.142, 0.022, 0.022]];
  const made = rings.map(([l, ry, rw]) => {
    const pts = [], dirs = [];
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      // lowest corners flattened onto the ground
      const cy = Math.sin(a) * ry * 1.1547, cw = Math.cos(a) * rw;
      pts.push(at(l, ry + cy, cw));
      dirs.push(s.clone().multiplyScalar(Math.cos(a)).add(V3(0, Math.sin(a), 0)).normalize());
    }
    return { pts, dirs };
  });
  const tone = ["rubber", "rubber", "rubber"];
  for (let i = 0; i < made.length - 1; i++) {
    band(b, made[i].pts, made[i + 1].pts, made[i].dirs, made[i + 1].dirs, flatSw(tone[i]));
  }
  b.poly(made[3].pts, flatSw("dark")().concat([swUV("dark"), swUV("dark")]), d);
  // bar with real thickness, given as side-view quad [l, h]
  const bar = (side, hw, sw) => {
    const L = side.map(([l, h]) => at(l, h, -hw)), Rr = side.map(([l, h]) => at(l, h, hw));
    const c = L.concat(Rr).reduce((a, p) => a.add(p), V3(0, 0, 0)).divideScalar(8);
    const q = (pts) => {
      const out = pts.reduce((a, p) => a.add(p), V3(0, 0, 0)).divideScalar(4).sub(c);
      b.poly(pts, flatSw(sw)(), out);
    };
    q(L);
    q(Rr);
    for (let i = 0; i < 4; i++) q([L[i], L[(i + 1) % 4], Rr[(i + 1) % 4], Rr[i]]);
  };
  bar([[0.138, 0.006], [0.218, 0.006], [0.218, 0.019], [0.138, 0.022]], 0.012, "brass"); // fixed jaw
  bar([[0.14, 0.029], [0.214, 0.036], [0.21, 0.05], [0.14, 0.045]], 0.012, "brass"); // moving jaw
  bar([[0.045, 0.058], [0.15, 0.032], [0.15, 0.047], [0.047, 0.07]], 0.01, "dark"); // thumb lever
  // the stub of a rod still gripped, its tip on the ground
  const a = at(0.198, 0.028, 0.004), z = at(0.232, 0.0028, -0.085);
  const [ax, f1, f2] = basis(z.clone().sub(a));
  const r0 = circle(a.clone().addScaledVector(ax, -0.022), f1, f2, 0.0032, 3);
  const r1 = circle(z, f1, f2, 0.0032, 3);
  band(b, r0.pts, r1.pts, r0.dirs, r1.dirs, flatSw("steel"));
  b.poly(r1.pts, [swUV("steel"), swUV("steel"), swUV("steel")], ax);
  return b.mesh("clamp", mat);
}

function foot(mat, x, z) {
  const b = new Builder();
  const lo = [[-0.02, -0.022], [0.02, -0.022], [0.02, 0.022], [-0.02, 0.022]].map(([u, w]) => V3(x + u, 0, z + w));
  const hi = [[-0.025, -0.028], [0.025, -0.028], [0.025, 0.028], [-0.025, 0.028]].map(([u, w]) => V3(x + u, YB + 0.001, z + w));
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const q = [lo[i], lo[j], hi[j], hi[i]];
    const out = q[0].clone().add(q[1]).multiplyScalar(0.5).sub(V3(x, 0, z)).setY(0);
    b.poly(q, flatSw("rubber")(), out);
  }
  b.poly(lo, flatSw("rubber")(), V3(0, -1, 0));
  return b.mesh("foot", mat);
}

export default function make() {
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.72, metalness: 0.18 });
  const machine = new THREE.Group();
  const end = { p: V3(0.028, 0.0145, 0.399), d: V3(1, 0, -0.14).normalize() };
  machine.add(
    body(mat), flap(mat), coil(mat), handle(mat), dial(mat),
    socketLive(mat), socketEmpty(mat), cable(mat, end), clamp(mat, end)
  );
  for (const x of [-0.108, 0.108]) for (const z of [-0.19, 0.19]) machine.add(foot(mat, x, z));
  machine.rotation.y = TURN;

  const root = new THREE.Group();
  root.name = "welder";
  root.add(machine);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root, true);
  const c = box.getCenter(V3(0, 0, 0));
  machine.position.set(-c.x, -box.min.y, -c.z);
  return root;
}
