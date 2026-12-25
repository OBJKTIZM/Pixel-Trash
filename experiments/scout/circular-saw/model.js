import * as THREE from "three";

// Junked hand-held circular saw. All building numbers are in millimetres,
// side view in X (front = +X) and Y, blade side towards +Z.

const CX = 25, CY = 50, ZB = 45;          // arbor, and the blade's plane
const S = 1024;                           // texture size
const rad = (d) => (d * Math.PI) / 180;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- atlas
const R = {
  blade:  { x: 4,   y: 4,   w: 376, h: 376 },
  face:   { x: 390, y: 4,   w: 470, h: 290 },
  back:   { x: 872, y: 4,   w: 148, h: 150 },
  cap:    { x: 872, y: 166, w: 140, h: 140 },
  rim:    { x: 4,   y: 390, w: 1016, h: 50 },
  motor:  { x: 4,   y: 452, w: 552, h: 244 },
  handle: { x: 566, y: 452, w: 454, h: 120 },
  plate:  { x: 4,   y: 708, w: 626, h: 310 },
  edge:   { x: 642, y: 708, w: 376, h: 26 },
  red:    { x: 642, y: 744, w: 180, h: 180 },
  dark:   { x: 834, y: 744, w: 184, h: 88 },
  rubber: { x: 834, y: 844, w: 90,  h: 80 },
  copper: { x: 934, y: 844, w: 36,  h: 36 },
  inside: { x: 978, y: 844, w: 36,  h: 36 },
  steel:  { x: 642, y: 936, w: 200, h: 80 },
};
const uvIn = (r, a, b) => [(r.x + a * r.w) / S, 1 - (r.y + b * r.h) / S];
const planar = (r, xmin, xmax, ymin, ymax) => (x, y) =>
  uvIn(r, (x - xmin) / (xmax - xmin), (ymax - y) / (ymax - ymin));
const bladeUV = planar(R.blade, -96, 96, -96, 96);        // relative to arbor
const faceUV  = planar(R.face, -110, 110, -26, 110);      // relative to arbor
const plateUV = planar(R.plate, -156, 159, -78, 86);      // x, -z
const swatch = (r) => (i, j) => uvIn(r, 0.15 + 0.7 * i, 0.15 + 0.7 * j);

// ---------------------------------------------------------------- noise
function hash(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function vnoise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.3 + 7, y * 2.3 + 3) * 0.3 + vnoise(x * 5.1 + 1, y * 5.1 + 9) * 0.15;
const smooth = (a, b, t) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- texture
function paint() {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d", { willReadFrequently: true });
  const RED = "#63372f", DARK = "#3e3e3c", STEEL = "#6d6b67", PLATE = "#7d7b75";
  g.fillStyle = DARK; g.fillRect(0, 0, S, S);
  const fill = (r, col, pad = 4) => { g.fillStyle = col; g.fillRect(r.x - pad, r.y - pad, r.w + pad * 2, r.h + pad * 2); };
  fill(R.blade, STEEL); fill(R.face, RED); fill(R.back, RED); fill(R.cap, DARK);
  fill(R.rim, RED); fill(R.motor, DARK); fill(R.handle, "#3b3b39"); fill(R.plate, PLATE);
  fill(R.edge, "#86837c"); fill(R.red, RED); fill(R.dark, "#52514d"); fill(R.rubber, "#2f2f2e");
  fill(R.copper, "#7a5a41"); fill(R.inside, "#2b2a28"); fill(R.steel, "#6a6862");

  const line = (col, w, pts) => {
    g.strokeStyle = col; g.lineWidth = w; g.lineCap = "round"; g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke();
  };
  const groove = (pts, w = 3) => {
    line("rgba(20,18,16,0.40)", w, pts);
    line("rgba(235,225,205,0.13)", w * 0.6, pts.map((p) => [p[0] + 1, p[1] + w * 0.7]));
  };
  const text = (s, x, y, px, col, align = "center") => {
    g.fillStyle = col; g.font = `bold ${px}px "Arial Narrow", Arial, sans-serif`;
    g.textAlign = align; g.textBaseline = "middle"; g.fillText(s, x, y);
  };

  // blade: relief ring, expansion slots, print
  {
    const s = R.blade.w / 192, ox = R.blade.x + 96 * s, oy = R.blade.y + 96 * s;
    const P = (r, a) => [ox + r * s * Math.cos(rad(a)), oy - r * s * Math.sin(rad(a))];
    const ring = (r) => Array.from({ length: 73 }, (_, i) => P(r, i * 5));
    groove(ring(30), 2.5);
    for (const a of [20, 110, 200, 325]) {
      groove([P(80, a), P(66, a - 2), P(60, a - 5)], 4);
      g.fillStyle = "rgba(25,22,20,0.55)"; g.beginPath(); g.arc(...P(59, a - 6), 6, 0, 7); g.fill();
    }
    const ink = "rgba(30,28,26,0.88)";
    text("24 T", ...P(48, -12), 30, ink);
    text("184 × 20", ...P(44, -45), 27, ink);
    text("MAX 7000/min", ...P(64, -68), 17, ink);
  }

  // guard face: hub relief, rotation arrow, rating plate
  {
    const s = R.face.w / 220;
    const P = (x, y) => [R.face.x + (x + 110) * s, R.face.y + (110 - y) * s];
    const arc = (r, a0, a1, n = 30) => Array.from({ length: n + 1 }, (_, i) => {
      const a = rad(a0 + ((a1 - a0) * i) / n); return P(r * Math.cos(a), r * Math.sin(a)); });
    groove(arc(92, 14, 172), 3.5);
    groove(arc(36, 24, 156), 4);
    // arrow, turning the way the teeth point
    line("#b0a78f", 8, arc(77, 50, 112));
    g.fillStyle = "#b0a78f"; g.beginPath();
    const tip = rad(127), base = rad(111);
    g.moveTo(...P(77 * Math.cos(tip), 77 * Math.sin(tip)));
    g.lineTo(...P(86 * Math.cos(base), 86 * Math.sin(base)));
    g.lineTo(...P(68 * Math.cos(base), 68 * Math.sin(base)));
    g.fill();
    // plate
    const [ax, ay] = P(-44, 66), [bx, by] = P(50, 39);
    g.fillStyle = "#a49c87"; g.beginPath(); g.roundRect(ax, ay, bx - ax, by - ay, 6); g.fill();
    g.strokeStyle = "rgba(30,20,16,0.5)"; g.lineWidth = 2; g.stroke();
    const mx = (ax + bx) / 2;
    text("1200 W", mx, ay + 19, 33, "#2c2926");
    text("Ø184   5500/min", mx, by - 14, 20, "#2c2926");
    const [wx, wy] = P(46, 26);
    text("KEEP HANDS CLEAR", wx, wy, 17, "rgba(190,180,155,0.85)");
    for (const [x, y] of [[-72, 24], [68, 45], [0, 87]]) {
      const [px, py] = P(x, y);
      g.fillStyle = "rgba(25,18,15,0.55)"; g.beginPath(); g.arc(px, py, 7, 0, 7); g.fill();
      g.fillStyle = "#77746d"; g.beginPath(); g.arc(px, py - 1, 4.5, 0, 7); g.fill();
    }
  }
  groove([[R.rim.x, R.rim.y + 25], [R.rim.x + R.rim.w * 0.7, R.rim.y + 25]], 2);

  // motor: u goes round (0 = +X, 0.25 = top), v from gearbox (top of region) to end cap
  {
    const m = R.motor, Y = (f) => m.y + f * m.h, X = (f) => m.x + f * m.w;
    for (const f of [0.135, 0.715]) groove([[X(0), Y(f)], [X(1), Y(f)]], 3);
    for (let i = 0; i < 18; i++) {          // vent slots in the end housing
      const u = X((i + 0.5) / 18);
      line("rgba(12,11,10,0.85)", 7, [[u, Y(0.755)], [u, Y(0.875)]]);
      line("rgba(220,210,190,0.14)", 2, [[u + 6, Y(0.755)], [u + 6, Y(0.875)]]);
    }
    // rating plate, on top of the barrel, read from the blade side
    const px = X(0.25), py = Y(0.46);
    g.save(); g.translate(px, py); g.rotate(Math.PI);
    g.fillStyle = "#9c9582"; g.beginPath(); g.roundRect(-52, -27, 104, 54, 4); g.fill();
    text("230 V ~ 50 Hz", 0, -11, 15, "#2c2926");
    text("1200 W   No 4417", 0, 10, 13, "#2c2926");
    g.restore();
  }
  // end cap: a seam and two screws
  {
    const ox = R.cap.x + 70, oy = R.cap.y + 70;
    groove(Array.from({ length: 37 }, (_, i) => [ox + 40 * Math.cos(i / 36 * 2 * Math.PI), oy + 40 * Math.sin(i / 36 * 2 * Math.PI)]), 4);
    for (const dx of [-24, 24]) {
      g.fillStyle = "#1f1e1d"; g.beginPath(); g.arc(ox + dx, oy, 11, 0, 7); g.fill();
      g.fillStyle = "#6a6862"; g.beginPath(); g.arc(ox + dx, oy, 7, 0, 7); g.fill();
      line("#2a2926", 3, [[ox + dx - 5, oy - 3], [ox + dx + 5, oy + 3]]);
    }
  }
  // grip ribs on the handle
  for (let i = 0; i < 9; i++) {
    const x = R.handle.x + R.handle.w * (0.27 + i * 0.026);
    groove([[x, R.handle.y + 6], [x, R.handle.y + R.handle.h - 6]], 3);
  }
  // plate: stamped ribs, blade slot, sight marks
  {
    const s = R.plate.w / 315;
    const P = (x, z) => [R.plate.x + (x + 156) * s, R.plate.y + (86 + z) * s];
    g.fillStyle = "#24221f"; g.beginPath();
    g.roundRect(...P(CX - 80, ZB - 7), 164 * s, 14 * s, 8); g.fill();
    groove([P(-140, -66), P(128, -66), P(140, -54), P(140, 16)], 4);
    groove([P(-140, -66), P(-140, 52), P(-100, 60), P(126, 60)], 4);
    const ink = "rgba(30,28,26,0.9)";
    for (const [z, t] of [[ZB, "0"], [ZB - 18, "45"]]) {
      line(ink, 3, [P(134, z), P(143, z)]);
      text(t, ...P(125, z), 17, ink);
    }
    for (const x of [-112, 112]) {
      g.fillStyle = "rgba(30,28,26,0.6)"; g.beginPath(); g.arc(...P(x, -38), 9, 0, 7); g.fill();
      g.fillStyle = "#8a877f"; g.beginPath(); g.arc(...P(x, -38), 5, 0, 7); g.fill();
    }
  }
  // lower guard: a pressed rib that follows its rim, and the pivot screw
  {
    const sw = 0.7 * R.red.w, sh = 0.7 * R.red.h;      // its outline spans x -95..-17, y -80..17
    const P = (r, a) => [R.red.x + 0.15 * R.red.w + ((r * Math.cos(rad(a)) + 95) / 78) * sw,
      R.red.y + 0.15 * R.red.h + ((17 - r * Math.sin(rad(a))) / 97) * sh];
    groove([P(34, 230), P(76, 230)], 4);
    groove(Array.from({ length: 13 }, (_, i) => P(83, 173 + i * 4.8)), 4);
    g.fillStyle = "rgba(25,18,15,0.6)"; g.beginPath(); g.arc(...P(30, 191), 8, 0, 7); g.fill();
    g.fillStyle = "#77746d"; g.beginPath(); g.arc(...P(30, 191), 5, 0, 7); g.fill();
  }

  // ---- grain, slow unevenness, rust on the blade, sawdust haze
  const img = g.getImageData(0, 0, S, S), d = img.data;
  const inR = (r, x, y) => x >= r.x - 4 && x < r.x + r.w + 4 && y >= r.y - 4 && y < r.y + r.h + 4;
  const mix = (i, col, a) => { for (let k = 0; k < 3; k++) d[i + k] += (col[k] - d[i + k]) * a; };
  const DUST = [146, 138, 120];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4;
    const slow = (fbm(x / 70, y / 70) - 0.5) * 0.17;
    const fine = (vnoise(x / 1.7, y / 1.7) - 0.5) * 0.11;
    const k = 1 + slow + fine;
    d[i] *= k; d[i + 1] *= k; d[i + 2] *= k;

    if (inR(R.blade, x, y)) {
      const s = R.blade.w / 192;
      const bx = (x - R.blade.x) / s - 96, by = 96 - (y - R.blade.y) / s;
      const r = Math.hypot(bx, by);
      const n = fbm(x / 30, y / 30), n2 = fbm(x / 8 + 40, y / 8);
      const a = smooth(50, 84, r + (n - 0.5) * 30 + (n2 - 0.5) * 8);
      mix(i, [93 + (n2 - 0.5) * 10, 72 + (n2 - 0.5) * 7, 57 + (n2 - 0.5) * 5], a * 0.62);
      if (a > 0.6 && vnoise(x / 2.4 + 9, y / 2.4) > 0.8) mix(i, [72, 56, 45], 0.22);
    }
    let dust = 0;
    if (inR(R.face, x, y)) {
      const s = R.face.w / 220;
      const fx = (x - R.face.x) / s - 110, fy = 110 - (y - R.face.y) / s;
      dust = smooth(-8, -92, fx + (fbm(x / 34, y / 34) - 0.5) * 60) * 0.5
           + smooth(16, -6, fy) * smooth(10, -60, fx) * 0.14;
    } else if (inR(R.plate, x, y)) {
      const s = R.plate.w / 315;
      const px = (x - R.plate.x) / s - 156, pz = (y - R.plate.y) / s - 86;
      const n = (fbm(x / 36, y / 36) - 0.5) * 60;
      dust = smooth(-10, -80, px + n) * smooth(-80, 10, pz + n * 0.6) * 0.62;
    } else if (inR(R.motor, x, y)) {
      const u = (x - R.motor.x) / R.motor.w, v = (y - R.motor.y) / R.motor.h;
      const rear = Math.max(0, -Math.cos(u * 2 * Math.PI) * 0.8 + 0.35);      // the side behind the guard
      dust = smooth(0.55, 0.0, v + (fbm(x / 30, y / 30) - 0.5) * 0.35) * Math.min(1, 0.35 + rear) * 0.55;
    } else if (inR(R.rim, x, y)) {
      const u = (x - R.rim.x) / R.rim.w;
      dust = smooth(0.22, 0.52, u + (fbm(x / 30, y / 30) - 0.5) * 0.2) * smooth(0.82, 0.66, u) * 0.6;
    } else if (inR(R.back, x, y)) {
      dust = 0.18 + fbm(x / 30, y / 30) * 0.25;
    }
    if (dust > 0.01) mix(i, DUST, Math.min(0.75, dust * (0.82 + vnoise(x / 2, y / 2) * 0.36)));
  }
  g.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------------------------------------------------------------- mesh building
class Part {
  constructor() { this.p = []; this.n = []; this.t = []; }
  // v: [pos, uv, normal?]; out: a direction the face should look towards
  tri(a, b, c, out) {
    const fn = V(0, 0, 0).subVectors(b[0], a[0]).cross(V(0, 0, 0).subVectors(c[0], a[0]));
    if (fn.lengthSq() < 1e-8) return;
    if (out && fn.dot(out) < 0) { [b, c] = [c, b]; fn.negate(); }
    fn.normalize();
    for (const v of [a, b, c]) {
      this.p.push(v[0].x * 0.001, v[0].y * 0.001, v[0].z * 0.001);
      const n = v[2] || fn;
      this.n.push(n.x, n.y, n.z);
      this.t.push(v[1][0], v[1][1]);
    }
  }
  quad(a, b, c, d, out) { this.tri(a, b, c, out); this.tri(a, c, d, out); }
  // flat polygon given as 2D points, mapped into space by f, no centre point
  poly(pts, f, uv, out) {
    const faces = THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(p[0], p[1])), []);
    for (const [i, j, k] of faces) this.tri(...[i, j, k].map((q) => [f(pts[q]), uv(pts[q])]), out);
  }
  mesh(name, mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    const m = new THREE.Mesh(g, mat);
    m.name = name; m.castShadow = m.receiveShadow = true;
    return m;
  }
}

// a prism along Z from a side-view outline
function prism(part, pts, z0, z1, uvr, skip = []) {
  const sw = swatch(uvr);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs), w = Math.max(...xs) - x0, y0 = Math.min(...ys), h = Math.max(...ys) - y0;
  const uv = (p) => sw((p[0] - x0) / w, (p[1] - y0) / h);
  part.poly(pts, (p) => V(p[0], p[1], z1), uv, V(0, 0, 1));
  part.poly(pts, (p) => V(p[0], p[1], z0), uv, V(0, 0, -1));
  let area = 0;
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1]; });
  pts.forEach((p, i) => {
    if (skip.includes(i)) return;
    const q = pts[(i + 1) % pts.length], s = Math.sign(area);
    const out = V((q[1] - p[1]) * s, -(q[0] - p[0]) * s, 0);
    part.quad([V(p[0], p[1], z0), sw(0, 0)], [V(q[0], q[1], z0), sw(1, 0)], [V(q[0], q[1], z1), sw(1, 1)], [V(p[0], p[1], z1), sw(0, 1)], out);
  });
}

// tube through rings; each ring = {c, u, w, a, b}: centre, two axes, two radii
function tube(part, rings, sides, uv, phase = 0) {
  const at = (r, j) => {
    const f = phase + (j / sides) * Math.PI * 2, cs = Math.cos(f), sn = Math.sin(f);
    const pos = r.c.clone().addScaledVector(r.u, r.a * cs).addScaledVector(r.w, r.b * sn);
    const nor = r.u.clone().multiplyScalar(cs / r.a).addScaledVector(r.w, sn / r.b).normalize();
    return [pos, nor];
  };
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < sides; j++) {
    const q = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]].map(([ri, k]) => {
      const [pos, nor] = at(rings[ri], k);
      return [pos, uv(ri, k / sides), nor];
    });
    const out = q[0][2].clone().add(q[2][2]);
    part.quad(q[0], q[1], q[2], q[3], out);
  }
  return (i, j) => at(rings[i], j)[0];
}
function pathRings(pts, z) {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const t = V(b[0] - a[0], b[1] - a[1], 0).normalize();
    return { c: V(p[0], p[1], z), u: V(-t.y, t.x, 0), w: V(0, 0, 1), a: p[2], b: p[3] };
  });
}

// ---------------------------------------------------------------- the saw
export default function make() {
  const map = paint();
  const mk = (name, roughness, metalness, side = THREE.FrontSide) =>
    Object.assign(new THREE.MeshStandardMaterial({ map, roughness, metalness, side }), { name });
  const paintMat = mk("paint", 0.7, 0.05);
  const dark = mk("dark plastic", 0.72, 0.02);
  const steel = mk("dull steel", 0.62, 0.35);
  const sheet = mk("blade steel", 0.62, 0.38, THREE.DoubleSide);
  const saw = new THREE.Group();
  const add = (part, name, mat) => saw.add(part.mesh(name, mat));

  // ---- blade: 24 hooked teeth, three gone, one spot bent
  const blade = new Part();
  const outer = [];
  for (let k = 0; k < 24; k++) {
    const a = 257 + 15 * k, wrap = ((a % 360) + 360) % 360;
    let tip = { a, r: 92, z: 0 }, gul = { a: a + 2.5, r: 84, z: 0 };
    if (wrap === 287 || wrap === 302) { tip = { a: a - 4, r: 85.5, z: 0 }; }
    if (wrap === 347) { tip = { a: a - 5, r: 86, z: 0 }; }
    if (wrap === 332) { tip.z = 10; tip.r = 89; gul.z = 7; }
    if (wrap === 317) { gul.z = 4; }
    outer.push(tip, gul);
  }
  const inner = Array.from({ length: 10 }, (_, i) => ({ a: 250 + i * 36, r: 56, z: 0 }));
  const bv = (q) => {
    const x = q.r * Math.cos(rad(q.a)), y = q.r * Math.sin(rad(q.a));
    return [V(CX + x, CY + y, ZB + q.z), bladeUV(x, y)];
  };
  {
    let i = 0, j = 0;
    const N = outer.length, M = inner.length;
    const O = (k) => ({ ...outer[k % N], a: outer[k % N].a + (k >= N ? 360 : 0) });
    const I = (k) => ({ ...inner[k % M], a: inner[k % M].a + (k >= M ? 360 : 0) });
    while (i < N || j < M) {
      if (j >= M || (i < N && O(i + 1).a < I(j + 1).a)) { blade.tri(bv(O(i)), bv(O(i + 1)), bv(I(j)), V(0, 0, 1)); i++; }
      else { blade.tri(bv(I(j)), bv(O(i)), bv(I(j + 1)), V(0, 0, 1)); j++; }
    }
    const pts = inner.map((q) => [q.r * Math.cos(rad(q.a)), q.r * Math.sin(rad(q.a))]);
    blade.poly(pts, (p) => V(CX + p[0], CY + p[1], ZB), (p) => bladeUV(p[0], p[1]), V(0, 0, 1));
  }
  add(blade, "blade", sheet);

  // ---- arbor washer and bolt
  const bolt = new Part();
  const stud = (r, z0, z1, n, uvr) => {
    const sw = swatch(uvr);
    const pts = Array.from({ length: n }, (_, i) => [r * Math.cos((i / n) * 2 * Math.PI), r * Math.sin((i / n) * 2 * Math.PI)]);
    for (let i = 0; i < n; i++) {
      const p = pts[i], q = pts[(i + 1) % n];
      const np = n > 8 ? V(p[0], p[1], 0).normalize() : null, nq = n > 8 ? V(q[0], q[1], 0).normalize() : null;
      bolt.quad([V(CX + p[0], CY + p[1], z0), sw(0, 0), np], [V(CX + q[0], CY + q[1], z0), sw(1, 0), nq],
        [V(CX + q[0], CY + q[1], z1), sw(1, 1), nq], [V(CX + p[0], CY + p[1], z1), sw(0, 1), np], V(p[0] + q[0], p[1] + q[1], 0));
    }
    bolt.poly(pts, (p) => V(CX + p[0], CY + p[1], z1), (p) => sw(0.5 + p[0] / r / 2, 0.5 + p[1] / r / 2), V(0, 0, 1));
  };
  stud(17, ZB, ZB + 5, 10, R.steel);
  stud(8, ZB + 5, ZB + 11, 6, R.dark);
  add(bolt, "arbor bolt", steel);

  // ---- upper guard: half round shell with a chamfered outer face
  const guard = new Part();
  {
    const pc = (r, a) => [r * Math.cos(rad(a)), r * Math.sin(rad(a))];
    const arcN = 11, a0 = 4, a1 = 190;
    const out = [], ins = [];
    for (let i = 0; i <= arcN; i++) {
      const a = a0 + ((a1 - a0) * i) / arcN;
      out.push(pc(106, a)); ins.push(pc(97, a));
    }
    ins[0] = [96, 14]; ins[arcN] = [-95, -10];
    out.push([-80, -6], [-24, 15], [30, 17]);
    ins.push([-78, 1], [-24, 22], [30, 24]);
    const zf = ZB + 14, ze = ZB + 8, zk = ZB - 12;
    const P = (p, z) => V(CX + p[0], CY + p[1], z);
    guard.poly(ins, (p) => P(p, zf), (p) => faceUV(p[0], p[1]), V(0, 0, 1));
    guard.poly(out, (p) => P(p, zk), (p) => uvIn(R.back, (110 - p[0]) / 220, (110 - p[1]) / 140), V(0, 0, -1));
    const len = out.map((p, i) => Math.hypot(out[(i + 1) % out.length][0] - p[0], out[(i + 1) % out.length][1] - p[1]));
    const total = len.reduce((s, l) => s + l, 0);
    let run = 0;
    const n = out.length;
    // arc normals are smooth, the straight under edges are hard
    const radial = (i, z) => V(Math.cos(rad(a0 + ((a1 - a0) * i) / arcN)), Math.sin(rad(a0 + ((a1 - a0) * i) / arcN)), z).normalize();
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, p = out[i], q = out[j], onArc = i < arcN;
      const u0 = run / total, u1 = (run += len[i]) / total;
      const o = V(q[1] - p[1], -(q[0] - p[0]), 0).normalize();   // outline runs anticlockwise
      // chamfer
      guard.quad(
        [P(p, ze), faceUV(p[0], p[1]), onArc ? radial(i, 0.55) : null], [P(q, ze), faceUV(q[0], q[1]), onArc ? radial(j, 0.55) : null],
        [P(ins[j], zf), faceUV(ins[j][0], ins[j][1]), onArc ? radial(j, 1.6) : null], [P(ins[i], zf), faceUV(ins[i][0], ins[i][1]), onArc ? radial(i, 1.6) : null],
        o.clone().add(V(0, 0, 1)));
      // band; the underside is the dim inside of the shell
      const uv = onArc ? (u, v) => uvIn(R.rim, u, v) : (u, v) => swatch(R.inside)(u, v);
      guard.quad(
        [P(p, zk), uv(u0, 1), onArc ? radial(i, 0) : null], [P(q, zk), uv(u1, 1), onArc ? radial(j, 0) : null],
        [P(q, ze), uv(u1, 0), onArc ? radial(j, 0) : null], [P(p, ze), uv(u0, 0), onArc ? radial(i, 0) : null], o);
    }
  }
  add(guard, "upper guard", paintMat);

  // ---- lower guard, swung back
  const low = new Part();
  {
    const pc = (r, a) => [CX + r * Math.cos(rad(a)), CY + r * Math.sin(rad(a))];
    const pts = [];
    for (let i = 0; i <= 4; i++) pts.push(pc(96, 170 + (66 * i) / 4));
    pts.push(pc(30, 236), pc(24, 168));
    prism(low, pts, ZB - 7, ZB + 8, R.red);
  }
  add(low, "lower guard", paintMat);
  const lever = new Part();
  prism(lever, [[CX - 90, CY - 15], [CX - 77, CY - 21], [CX - 73, CY - 13], [CX - 87, CY - 6]], ZB + 8, ZB + 20, R.dark);
  add(lever, "guard lever", dark);

  // ---- gear housing and motor barrel, out to the back
  const motor = new Part();
  {
    const mx = CX - 6, my = CY + 20;
    const st = [[ZB - 12, 52], [6, 52], [0, 45], [-103, 45], [-108, 49], [-138, 47], [-150, 35]];
    const vAt = [0, 0.13, 0.17, 0.71, 0.74, 0.91, 1];
    const N = 14;
    for (let i = 0; i < st.length - 1; i++) {
      const [z0, r0] = st[i], [z1, r1] = st[i + 1];
      const slope = (r1 - r0) / (z0 - z1);
      for (let j = 0; j < N; j++) {
        const q = [[z0, r0, vAt[i], j], [z0, r0, vAt[i], j + 1], [z1, r1, vAt[i + 1], j + 1], [z1, r1, vAt[i + 1], j]].map(([z, r, v, k]) => {
          const a = (k / N) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a);
          return [V(mx + r * c, my + r * s, z), uvIn(R.motor, k / N, v), V(c, s, slope).normalize()];
        });
        motor.quad(q[0], q[1], q[2], q[3], q[0][2].clone().add(q[2][2]));
      }
    }
    const pts = Array.from({ length: N }, (_, k) => [35 * Math.cos((k / N) * 2 * Math.PI), 35 * Math.sin((k / N) * 2 * Math.PI)]);
    motor.poly(pts, (p) => V(mx + p[0], my + p[1], -150), (p) => uvIn(R.cap, 0.5 - p[0] / 76, 0.5 - p[1] / 76), V(0, 0, -1));
  }
  add(motor, "motor", dark);

  // ---- closed loop rear handle
  const handle = new Part();
  {
    // half thickness in the side view, then half width: 28 by 34 at the grip
    const path = [[8, 100, 12, 15], [-16, 150, 12, 15], [-38, 184, 13, 16], [-64, 204, 14, 17], [-92, 211, 14, 17],
      [-120, 206, 14, 17], [-143, 190, 14, 17], [-157, 164, 13, 16], [-160, 132, 13, 16], [-150, 104, 13, 16],
      [-128, 86, 13, 15], [-84, 76, 12, 15], [-4, 74, 12, 15]];
    const rings = pathRings(path, 6);
    tube(handle, rings, 10, (i, v) => uvIn(R.handle, i / (path.length - 1), v), Math.PI / 10);
  }
  add(handle, "handle", dark);

  const trig = new Part();
  prism(trig, [[-44, 184], [-59, 160], [-72, 157], [-76, 168], [-81, 181], [-96, 203], [-66, 201]], -1, 13, R.dark, [5, 6]);
  add(trig, "trigger", dark);

  // ---- front knob, snapped to a stump
  const knob = new Part();
  {
    const dir = V(Math.cos(rad(56)), Math.sin(rad(56)), 0);
    const side = V(-dir.y, dir.x, 0), zed = V(0, 0, 1);
    const base = V(CX, CY, ZB - 1).addScaledVector(dir, 101);
    const N = 10, jag = [14, 16, 20, 15, 11, 12, 11, 17, 15, 12];
    const sw = swatch(R.dark), dim = swatch(R.inside);
    const ring = (r, h, j) => {
      const a = (j / N) * 2 * Math.PI;
      const nor = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(zed, Math.sin(a));
      return [base.clone().addScaledVector(dir, h).addScaledVector(nor, r), nor];
    };
    for (let j = 0; j < N; j++) {
      const k = (j + 1) % N;
      const [a, na] = ring(11.5, 0, j), [b, nb] = ring(11.5, 0, k);
      const [c, nc] = ring(11.5, jag[k], k), [d, nd] = ring(11.5, jag[j], j);
      knob.quad([a, sw(0, 1), na], [b, sw(1, 1), nb], [c, sw(1, 0), nc], [d, sw(0, 0), nd], na.clone().add(nb));
      const [e] = ring(8, 8, k), [f] = ring(8, 8, j);
      knob.quad([d, dim(0, 0)], [c, dim(1, 0)], [e, dim(1, 1)], [f, dim(0, 1)], dir);
    }
    const pts = Array.from({ length: N }, (_, j) => [8 * Math.cos((j / N) * 2 * Math.PI), 8 * Math.sin((j / N) * 2 * Math.PI)]);
    const at = (h, x, z) => base.clone().addScaledVector(dir, h).addScaledVector(side, x).addScaledVector(zed, z);
    knob.poly(pts, (p) => at(8, p[0], p[1]), () => dim(0.5, 0.5), dir);
    // the steel stud the knob screwed on to
    const hex = Array.from({ length: 6 }, (_, j) => [3.8 * Math.cos((j / 6) * 2 * Math.PI), 3.8 * Math.sin((j / 6) * 2 * Math.PI)]);
    const st = swatch(R.steel);
    hex.forEach((p, i) => {
      const q = hex[(i + 1) % 6];
      knob.quad([at(8, p[0], p[1]), st(0, 1)], [at(8, q[0], q[1]), st(1, 1)], [at(22, q[0], q[1]), st(1, 0)], [at(22, p[0], p[1]), st(0, 0)],
        side.clone().multiplyScalar(p[0] + q[0]).addScaledVector(zed, p[1] + q[1]));
    });
    knob.poly(hex, (p) => at(22, p[0], p[1]), () => st(0.5, 0.5), dir);
  }
  add(knob, "knob stump", dark);

  // ---- cut cord: grommet, then a short limp stub
  const cord = new Part();
  {
    const g = swatch(R.dark), r = swatch(R.rubber);
    tube(cord, pathRings([[-154, 117, 9, 9], [-176, 109, 7, 7]], 6), 6, (i, v) => g(i, v));
    const path = [[-172, 110.5, 5.2, 5.2], [-184, 103, 5, 5], [-190, 90, 5, 5], [-190, 73, 5, 5], [-186, 57, 5, 5]];
    const at = tube(cord, pathRings(path, 6), 5, (i, v) => r(i / 4, v));
    const end = [0, 1, 2, 3, 4].map((j) => at(path.length - 1, j));
    const cu = swatch(R.copper), dn = V(0.2, -1, 0);
    cord.tri([end[0], cu(0, 0)], [end[1], cu(1, 0)], [end[2], cu(1, 1)], dn);
    cord.tri([end[0], cu(0, 0)], [end[2], cu(1, 1)], [end[3], cu(0, 1)], dn);
    cord.tri([end[0], cu(0, 0)], [end[3], cu(0, 1)], [end[4], cu(0, 0.5)], dn);
  }
  add(cord, "cord", dark);

  // ---- flat steel base plate with a sight notch at the front
  const plate = new Part();
  {
    const pts = [[-150, -68], [-138, -80], [132, -80], [155, -58], [155, 36], [139, 45], [155, 54], [155, 57], [145, 67], [-139, 67], [-150, 56]];
    const uv = (p) => plateUV(p[0], -p[1]);
    plate.poly(pts, (p) => V(p[0], 5.5, p[1]), uv, V(0, 1, 0));
    plate.poly(pts, (p) => V(p[0], 0, p[1]), uv, V(0, -1, 0));
    const e = swatch(R.edge);
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length];
      plate.quad([V(p[0], 0, p[1]), e(0, 1)], [V(q[0], 0, q[1]), e(1, 1)], [V(q[0], 5.5, q[1]), e(1, 0)], [V(p[0], 5.5, p[1]), e(0, 0)],
        V(q[1] - p[1], 0, -(q[0] - p[0])));
    });
  }
  add(plate, "base plate", steel);
  const br = new Part();
  prism(br, [[92, 5.5], [122, 5.5], [106, 84], [86, 80]], ZB - 22, ZB - 12, R.steel, [0]);
  prism(br, [[-76, 5.5], [-46, 5.5], [-34, 66], [-58, 78]], ZB - 22, ZB - 12, R.steel, [0]);
  add(br, "depth brackets", steel);

  // ---- settle it: tip onto the blade and the plate's back edge
  const bp = saw.getObjectByName("blade").geometry.attributes.position;
  const pivot = V(-0.150, 0, 0);
  const lowest = (t) => {
    let m = 1e9;
    for (let i = 0; i < bp.count; i++) m = Math.min(m, (bp.getX(i) - pivot.x) * Math.sin(t) + bp.getY(i) * Math.cos(t));
    return m;
  };
  let lo = 0, hi = 0.5;
  for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (lowest(mid) < 0) lo = mid; else hi = mid; }
  const tilt = new THREE.Group();
  tilt.add(saw);
  saw.position.set(-pivot.x, 0, 0);
  tilt.rotation.z = lo;
  const turn = new THREE.Group();
  turn.add(tilt);
  turn.rotation.y = rad(-15);
  const root = new THREE.Group();
  root.name = "circular saw";
  root.add(turn);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root, true);
  const c = box.getCenter(V(0, 0, 0));
  turn.position.set(-c.x, -box.min.y, -c.z);
  return root;
}
