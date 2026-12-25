// Wall-type strut spring compressor on a cross floor stand.
import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const TEX = 1024;

/* ---------------------------------------------------------------- layout */
const COL_Z = -0.085, COL_H = 0.04, COL_TOP = 1.318;
const SCREW_X = 0.092, SCREW_R = 0.0155, SCREW_LO = 0.27, SCREW_HI = 1.35;
const AXIS_Z = 0.105;                    // spring axis
const COIL_R = 0.052, WIRE_R = 0.013, PITCH = 0.082, TURNS = 4, Y0 = 0.578;   // 130 mm across
const THETA0 = 0;                        // wire starts at the front
const GRAB_LO = Y0 + PITCH * 0.5;        // wire height at the back of the coil
const GRAB_HI = Y0 + PITCH * 3.5;
const YOKE_LO = GRAB_LO - 0.019, YOKE_HI = GRAB_HI + 0.019;
const TILT = THREE.MathUtils.degToRad(6.5);

// atlas areas, in pixels: x, y, w, h
const A = {
  paint:  [0, 0, 480, 480],
  yoke:   [500, 0, 250, 240],
  steel:  [500, 260, 120, 200],
  strut:  [640, 260, 110, 200],
  spring: [0, 500, 750, 80],
  screw:  [0, 600, 750, 80],
  arm0:   [0, 700, 500, 64],
  arm1:   [0, 776, 500, 64],
  arm2:   [0, 852, 500, 64],
  arm3:   [0, 928, 500, 64],
  perch:  [520, 700, 230, 200],
  column: [774, 0, 244, 1024],
};
const COL_FACES = { front: [774, 96], right: [870, 64], back: [934, 42], left: [976, 42] };

/* ---------------------------------------------------------------- texture */
function hash(x, y, s) {
  let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, s) {
  const ix = Math.floor(x), iy = Math.floor(y);
  let fx = x - ix, fy = y - iy;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy, s), b = hash(ix + 1, iy, s), c = hash(ix, iy + 1, s), d = hash(ix + 1, iy + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const fbm = (x, y, s) => noise(x, y, s) * 0.55 + noise(x * 2.7, y * 2.7, s + 1) * 0.3 + noise(x * 7, y * 7, s + 2) * 0.15;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const colPy = (y) => TEX - (y / 1.36) * TEX;

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d", { willReadFrequently: true });
  const fill = (r, c, pad = 8) => { g.fillStyle = c; g.fillRect(r[0] - pad, r[1] - pad, r[2] + pad * 2, r[3] + pad * 2); };
  const GREEN = "#4f5749", GREY = "#66675f", STEEL = "#6b6963";
  g.fillStyle = GREEN; g.fillRect(0, 0, TEX, TEX);
  fill(A.paint, GREEN); fill(A.column, GREEN, 6);
  fill(A.yoke, GREY); fill(A.steel, STEEL); fill(A.strut, "#4c4b47");
  fill(A.spring, "#2b2a28"); fill(A.screw, STEEL); fill(A.perch, "#3b3a37");
  for (const k of ["arm0", "arm1", "arm2", "arm3"]) fill(A[k], GREY, 6);

  // bolt heads on the two sliding sleeves
  const bolt = (x, y, r) => {
    g.fillStyle = "rgba(20,20,18,0.45)"; g.beginPath(); g.arc(x + 1.5, y + 2.5, r + 2, 0, 7); g.fill();
    const gr = g.createLinearGradient(x - r, y - r, x + r, y + r);
    gr.addColorStop(0, "#8a8981"); gr.addColorStop(1, "#4c4c47");
    g.fillStyle = gr; g.beginPath();
    for (let i = 0; i < 6; i++) g.lineTo(x + r * Math.cos(i * Math.PI / 3 + 0.3), y + r * Math.sin(i * Math.PI / 3 + 0.3));
    g.fill();
  };
  // sleeve faces are mapped to the middle of the yoke area
  const [yx, yy, yw, yh] = A.yoke;
  for (const [dx, dy] of [[-26, -34], [26, -34], [-26, 34], [26, 34]]) bolt(yx + yw / 2 + dx, yy + yh / 2 + dy, 9);

  // base arm ends: one floor bolt hole each (planar, top view)
  const hole = (x, z) => {
    const [px, py] = paintPx(x, z);
    g.fillStyle = "rgba(190,190,170,0.22)"; g.beginPath(); g.arc(px + 1, py + 2, 12, 0, 7); g.fill();
    g.fillStyle = "#262823"; g.beginPath(); g.arc(px, py, 10, 0, 7); g.fill();
  };
  hole(-0.193, 0); hole(0.193, 0); hole(0, -0.12); hole(0, 0.293);

  // pivot bolt on the strut's foot clevis
  {
    const [sx, sy, sw, sh] = A.strut;
    g.fillStyle = "rgba(160,158,148,0.35)"; g.beginPath(); g.arc(sx + sw / 2 + 1, sy + sh / 2 + 2, 11, 0, 7); g.fill();
    g.fillStyle = "#222220"; g.beginPath(); g.arc(sx + sw / 2, sy + sh / 2, 9, 0, 7); g.fill();
  }

  // rating plate on the column front
  {
    const [fx, fw] = COL_FACES.front;
    const cx = fx + fw / 2, cy = colPy(1.165), k = (TEX / 1.36) / (fw / 0.07);
    g.save(); g.translate(cx, cy); g.scale(1, k);
    const w = 84, h = 184;
    g.fillStyle = "rgba(20,22,16,0.45)"; g.fillRect(-w / 2 + 2, -h / 2 + 4, w, h);
    g.fillStyle = "#958b6c"; g.fillRect(-w / 2, -h / 2, w, h);
    g.fillStyle = "#33322c"; g.fillRect(-w / 2 + 4, -h / 2 + 5, w - 8, 36);
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "#a89d7b"; g.font = "bold 19px Arial, sans-serif"; g.fillText("DANGER", 0, -h / 2 + 24);
    g.fillStyle = "#302f29"; g.font = "bold 18px Arial, sans-serif";
    g.fillText("LOADED", 0, -32); g.fillText("SPRING", 0, -10);
    g.fillRect(-w / 2 + 10, 8, w - 20, 3);
    g.font = "bold 17px Arial, sans-serif"; g.fillText("MAX", 0, 30);
    g.font = "bold 23px Arial, sans-serif"; g.fillText("1200 kg", 0, 56);
    for (const [sx, sy] of [[-1, 1], [1, 1]]) { g.beginPath(); g.arc(sx * (w / 2 - 9), sy * (h / 2 - 9), 4, 0, 7); g.fill(); }
    g.restore();
  }

  const img = g.getImageData(0, 0, TEX, TEX), d = img.data;
  const blend = (i, c, a) => { d[i] += (c[0] - d[i]) * a; d[i + 1] += (c[1] - d[i + 1]) * a; d[i + 2] += (c[2] - d[i + 2]) * a; };
  const each = (r, fn, pad = 6) => {
    for (let y = Math.max(0, r[1] - pad); y < Math.min(TEX, r[1] + r[3] + pad); y++)
      for (let x = Math.max(0, r[0] - pad); x < Math.min(TEX, r[0] + r[2] + pad); x++)
        fn((y * TEX + x) * 4, clamp((x - r[0]) / r[2]), clamp((y - r[1]) / r[3]), x, y);
  };
  const RUST = [90, 67, 52], RUST_D = [72, 55, 44], RUST_L = [103, 78, 58], BARE = [123, 119, 109];
  const rustCol = (x, y) => {
    const n = fbm(x / 23, y / 23, 31);
    return n < 0.5 ? RUST_D.map((c, i) => c + (RUST[i] - c) * smooth(0.25, 0.5, n)) : RUST.map((c, i) => c + (RUST_L[i] - c) * smooth(0.5, 0.75, n));
  };

  // spring: a thin brown film from the lower end and along the underside of each turn
  each(A.spring, (i, u, v, x, y) => {
    const under = Math.max(0, 1 - Math.abs(v - 0.25) / 0.3);
    const low = 1 - smooth(0.05, 0.5, u), top = smooth(0.86, 1, u) * 0.6;
    const n = fbm(x / 40, y / 17, 5) - 0.5;
    const a = smooth(0.3, 0.95, Math.max(low, top) * 0.75 + under * 0.35 + n * 0.8);
    blend(i, rustCol(x, y), a * 0.65);
  });

  // screw: a fine thread and one soft brown film at its lower end
  const SL = SCREW_HI - SCREW_LO;
  each(A.screw, (i, u, v, x, y) => {
    const h = SCREW_LO + u * SL;
    const ph = (((h / 0.009 + v) % 1) + 1) % 1;
    const n = fbm(x / 60, y / 30, 9) - 0.5, fine = fbm(x / 10, y / 10, 12) - 0.5;
    const a = smooth(0, 1, smooth(0.46, 0, h - SCREW_LO) + (n * 0.7 + fine * 0.25) * smooth(0.6, 0.15, h - SCREW_LO));
    blend(i, rustCol(x, y), a * 0.85);
    const sh = Math.sin(ph * Math.PI * 2) * 0.07;
    for (let c = 0; c < 3; c++) d[i + c] *= 1 + sh;
  });

  // yoke arms: paint rubbed off along the edges, the seat and the hook
  ["arm0", "arm1", "arm2", "arm3"].forEach((key, idx) => {
    each(A[key], (i, u, v, x, y) => {
      // four faces of 1/4 each: seat, outer, away, inner
      const f = (v * 4) % 1, face = Math.min(3, Math.floor(v * 4));
      const edge = 1 - smooth(0.0, 0.3, Math.min(f, 1 - f));
      const n = fbm(x / 26, y / 9, 41 + idx) - 0.5;
      const tip = smooth(0.55, 0.98, u);
      let w = edge * (0.45 + 0.6 * tip) + tip * 0.45 + (face === 0 ? 0.3 : 0);
      w = smooth(0.42, 0.78, w + n * 1.2);
      blend(i, BARE, w * 0.9);
    });
  });

  // grain and slow unevenness everywhere
  for (let y = 0; y < TEX; y++) for (let x = 0; x < TEX; x++) {
    const i = (y * TEX + x) * 4;
    const grain = (hash(x >> 1, y >> 1, 77) - 0.5) * 0.075 + (noise(x / 3, y / 3, 78) - 0.5) * 0.04;
    const slow = (fbm(x / 80, y / 80, 90) - 0.5) * 0.13;
    const m = 1 + grain + slow;
    for (let c = 0; c < 3; c++) d[i + c] = clamp(d[i + c] * m, 0, 255);
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// top view of the base onto the paint area (900 px per metre)
function paintPx(x, z) { return [A.paint[0] + 240 + x * 800, A.paint[1] + 240 + (z - 0.085) * 800]; }

/* ---------------------------------------------------------------- geometry */
class Part {
  constructor() { this.p = []; this.n = []; this.t = []; }
  vert(p, n, uv) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.t.push(uv[0] / TEX, 1 - uv[1] / TEX); }
  // triangle wound so that it faces `out`; normals optional
  tri(p, uv, out, nn) {
    const f = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0]));
    if (f.lengthSq() < 1e-14) return;
    const order = f.dot(out) >= 0 ? [0, 1, 2] : [0, 2, 1];
    f.normalize(); if (f.dot(out) < 0) f.negate();
    for (const i of order) this.vert(p[i], nn ? nn[i] : f, uv[i]);
  }
  quad(p, uv, out, nn) {
    for (const k of [[0, 1, 2], [0, 2, 3]])
      this.tri(k.map((i) => p[i]), k.map((i) => uv[i]), out, nn && k.map((i) => nn[i]));
  }
  mesh(name, mat, m4) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    if (m4) g.applyMatrix4(m4);
    const m = new THREE.Mesh(g, mat); m.name = name; m.castShadow = m.receiveShadow = true;
    return m;
  }
}

// planar mapping into the middle of an atlas area, by the face's main axis
function planar(area, origin, scale = 800) {
  const [x, y, w, h] = area;
  return (p, out) => {
    const d = p.clone().sub(origin);
    const ax = Math.abs(out.x), ay = Math.abs(out.y), az = Math.abs(out.z);
    const [a, b] = ay >= ax && ay >= az ? [d.x, d.z] : ax >= az ? [d.z, -d.y] : [d.x, -d.y];
    return [clamp(x + w / 2 + a * scale, x + 2, x + w - 2), clamp(y + h / 2 + b * scale, y + 2, y + h - 2)];
  };
}

// loft between point rings (flat faces), with optional end caps
function loft(part, rings, map, caps = [true, true]) {
  const centre = (r) => r.reduce((s, p) => s.add(p), V(0, 0, 0)).divideScalar(r.length);
  for (let i = 0; i < rings.length - 1; i++) {
    const a = rings[i], b = rings[i + 1], c = centre(a).add(centre(b)).multiplyScalar(0.5);
    for (let j = 0; j < a.length; j++) {
      const k = (j + 1) % a.length;
      const p = [a[j], a[k], b[k], b[j]];
      const mid = centre(p);
      const f = a[k].clone().sub(a[j]).cross(b[j].clone().sub(a[j]));
      if (f.dot(mid.clone().sub(c)) < 0) f.negate();
      f.normalize();
      part.quad(p, p.map((q) => map(q, f)), f);
    }
  }
  const axis = centre(rings[rings.length - 1]).sub(centre(rings[0])).normalize();
  [[rings[0], axis.clone().negate(), caps[0]], [rings[rings.length - 1], axis, caps[1]]].forEach(([r, out, on]) => {
    if (!on) return;
    for (let j = 1; j < r.length - 1; j++) {
      const p = [r[0], r[j], r[j + 1]];
      part.tri(p, p.map((q) => map(q, out)), out);
    }
  });
}

const rect = (cx, y, cz, hx, hz) => [V(cx - hx, y, cz - hz), V(cx + hx, y, cz - hz), V(cx + hx, y, cz + hz), V(cx - hx, y, cz + hz)];

// round profile about a vertical axis: smooth around, hard at each fold
function turned(part, cx, cz, prof, n, area, capLo, capHi) {
  const [ax, ay, aw, ah] = area;
  const pt = (y, r, j) => { const a = (j / n) * Math.PI * 2; return V(cx + Math.sin(a) * r, y, cz + Math.cos(a) * r); };
  for (let i = 0; i < prof.length - 1; i++) {
    const [y0, r0] = prof[i], [y1, r1] = prof[i + 1];
    for (let j = 0; j < n; j++) {
      const nrm = (k) => { const a = (k / n) * Math.PI * 2; return V(Math.sin(a) * (y1 - y0), r0 - r1, Math.cos(a) * (y1 - y0)).normalize(); };
      const u = (k) => ax + 3 + (aw - 6) * (k / n);
      const v0 = ay + ah * (0.9 - 0.8 * (i / (prof.length - 1))), v1 = ay + ah * (0.9 - 0.8 * ((i + 1) / (prof.length - 1)));
      part.quad([pt(y0, r0, j), pt(y0, r0, j + 1), pt(y1, r1, j + 1), pt(y1, r1, j)],
        [[u(j), v0], [u(j + 1), v0], [u(j + 1), v1], [u(j), v1]],
        nrm(j + 0.5), [nrm(j), nrm(j + 1), nrm(j + 1), nrm(j)]);
    }
  }
  [[prof[0], -1, capLo], [prof[prof.length - 1], 1, capHi]].forEach(([[y, r], s, on]) => {
    if (!on) return;
    const out = V(0, s, 0);
    for (let j = 1; j < n - 1; j++) {
      const p = [pt(y, r, 0), pt(y, r, j), pt(y, r, j + 1)];
      part.tri(p, p.map((q) => [ax + aw / 2 + (q.x - cx) * 500, ay + ah / 2 + (q.z - cz) * 500]), out);
    }
  });
}

/* one yoke arm: a square bar curving from the back of the coil to a hook */
function arm(part, side, area, yBase, hookDir, bent) {
  const R = 0.067, W = 0.027, H = 0.022;
  // degrees from the front, measured toward this side
  const steps = [180, 122, 68, 50];
  const pts = steps.map((deg, i) => {
    const th = THREE.MathUtils.degToRad(deg);
    let r = R, y = yBase - side * 0.35 * PITCH * ((180 - Math.min(deg, 68)) / 360);
    if (i === 3) { r = R - 0.013; y += hookDir * 0.026; }
    if (bent) { r += [0, 0.022, 0.066, 0.068][i]; y += [0, -0.002, -0.01, -0.012][i]; }
    return { c: V(side * Math.sin(th) * r, y, AXIS_Z + Math.cos(th) * r), out: V(side * Math.sin(th), 0, Math.cos(th)) };
  });
  const [ax, ay, aw, ah] = area;
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + pts[i].c.distanceTo(pts[i - 1].c));
  const U = (i) => ax + (aw * len[i]) / len[len.length - 1];
  const corner = (i, o, u) => pts[i].c.clone().addScaledVector(pts[i].out, (o * W) / 2).addScaledVector(UP, (u * H) / 2);
  // faces: seat (touches the coil), outer, away, inner
  const faces = [
    [[-1, hookDir], [1, hookDir], () => V(0, hookDir, 0)],
    [[1, hookDir], [1, -hookDir], (i) => pts[i].out],
    [[1, -hookDir], [-1, -hookDir], () => V(0, -hookDir, 0)],
    [[-1, -hookDir], [-1, hookDir], (i) => pts[i].out.clone().negate()],
  ];
  faces.forEach(([p, q, nrm], f) => {
    const v0 = ay + (ah * f) / 4 + 0.5, v1 = ay + (ah * (f + 1)) / 4 - 0.5;
    for (let i = 0; i < pts.length - 1; i++) {
      const quad = [corner(i, ...p), corner(i + 1, ...p), corner(i + 1, ...q), corner(i, ...q)];
      let n0 = nrm(i), n1 = nrm(i + 1);
      const hint = n0.clone().add(n1);
      if (i >= 2) { n0 = n1 = null; }  // the hook is a hard fold
      part.quad(quad, [[U(i), v0], [U(i + 1), v0], [U(i + 1), v1], [U(i), v1]], hint, n0 && [n0, n1, n1, n0]);
    }
  });
  const e = pts.length - 1;
  const dir = pts[e].c.clone().sub(pts[e - 1].c).normalize();
  part.quad([corner(e, -1, -1), corner(e, 1, -1), corner(e, 1, 1), corner(e, -1, 1)],
    [[ax + aw - 14, ay + 2], [ax + aw - 2, ay + 2], [ax + aw - 2, ay + 14], [ax + aw - 14, ay + 14]], dir);
}

function yoke(part, yBase, hookDir, areas, bentSide) {
  arm(part, 1, areas[0], yBase, hookDir, bentSide === 1);
  arm(part, -1, areas[1], yBase, hookDir, bentSide === -1);
  // sleeve round the column
  const map = planar(A.yoke, V(0, yBase, COL_Z));
  loft(part, [rect(0, yBase - 0.062, COL_Z, 0.056, 0.056), rect(0, yBase + 0.062, COL_Z, 0.056, 0.056)], map);
  // neck, deeper at the sleeve, on the far side from the seat
  const z0 = COL_Z + 0.056, z1 = AXIS_Z - 0.067;
  const ring = (z, lo, hi) => [V(-0.027, lo, z), V(0.027, lo, z), V(0.027, hi, z), V(-0.027, hi, z)];
  const deep = 0.052, thin = 0.011;
  const nmap = planar(A.yoke, V(0, yBase, z0 - 0.1), 500);
  loft(part, [
    ring(z0, yBase - (hookDir > 0 ? deep : thin), yBase + (hookDir > 0 ? thin : deep)),
    ring(z1, yBase - thin, yBase + thin),
  ], nmap, [false, false]);
}

export default function make() {
  const map = makeTexture();
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.68, metalness: 0.22 });
  const root = new THREE.Group(); root.name = "strut compressor";
  const body = new THREE.Group(); body.rotation.y = THREE.MathUtils.degToRad(15); root.add(body);

  /* ---- stand: cross base, column, gussets, screw brackets */
  const stand = new Part();
  {
    const w = 0.036, h = 0.045, X = 0.225, Z0 = -0.24, Z1 = 0.24, cz = COL_Z;
    const plan = [[-w, Z0], [w, Z0], [w, cz - w], [X, cz - w], [X, cz + w], [w, cz + w], [w, Z1], [-w, Z1], [-w, cz + w], [-X, cz + w], [-X, cz - w], [-w, cz - w]];
    const tris = THREE.ShapeUtils.triangulateShape(plan.map(([x, z]) => new THREE.Vector2(x, z)), []);
    for (const [y, s] of [[h, 1], [0, -1]]) for (const t of tris) {
      const p = t.map((i) => V(plan[i][0], y, plan[i][1]));
      stand.tri(p, p.map((q) => paintPx(q.x, q.z)), V(0, s, 0));
    }
    for (let i = 0; i < plan.length; i++) {
      const [x0, z0] = plan[i], [x1, z1] = plan[(i + 1) % plan.length];
      const p = [V(x0, 0, z0), V(x1, 0, z1), V(x1, h, z1), V(x0, h, z0)];
      const out = V(z1 - z0, 0, -(x1 - x0)).normalize();
      const m = planar(A.paint, V((x0 + x1) / 2, h / 2, (z0 + z1) / 2));
      stand.quad(p, p.map((q) => m(q, out)), out);
    }
    // column: one quad per face, each with its own strip
    const H = COL_H;
    const faces = [
      ["front", [-H, H], [H, H], V(0, 0, 1)], ["right", [H, H], [H, -H], V(1, 0, 0)],
      ["back", [H, -H], [-H, -H], V(0, 0, -1)], ["left", [-H, -H], [-H, H], V(-1, 0, 0)]];
    for (const [key, a, b, out] of faces) {
      const [fx, fw] = COL_FACES[key];
      stand.quad([V(a[0], h, COL_Z + a[1]), V(b[0], h, COL_Z + b[1]), V(b[0], COL_TOP, COL_Z + b[1]), V(a[0], COL_TOP, COL_Z + a[1])],
        [[fx + 0.5, colPy(h)], [fx + fw - 0.5, colPy(h)], [fx + fw - 0.5, colPy(COL_TOP)], [fx + 0.5, colPy(COL_TOP)]], out);
    }
    // screw bearings: top plate (also caps the column) and lower arm
    const bm = planar(A.paint, V(0.04, 1.3, COL_Z), 700);
    loft(stand, [rect(0.0385, COL_TOP, COL_Z, 0.0785, 0.038), rect(0.0385, COL_TOP + 0.024, COL_Z, 0.0785, 0.038)], bm);
    loft(stand, [rect(0.0775, SCREW_LO - 0.012, COL_Z, 0.0425, 0.028), rect(0.0775, SCREW_LO + 0.022, COL_Z, 0.0425, 0.028)], planar(A.paint, V(0.07, SCREW_LO, COL_Z), 700));
  }
  body.add(stand.mesh("stand", mat));

  /* ---- screw */
  const screw = new Part();
  {
    const n = 6, [ax, ay, aw, ah] = A.screw;
    const y0 = SCREW_LO + 0.022, y1 = COL_TOP;
    const U = (y) => ax + (aw * (y - SCREW_LO)) / (SCREW_HI - SCREW_LO);
    const pt = (j, y) => { const a = (j / n) * Math.PI * 2; return V(SCREW_X + Math.sin(a) * SCREW_R, y, COL_Z + Math.cos(a) * SCREW_R); };
    const nr = (j) => { const a = (j / n) * Math.PI * 2; return V(Math.sin(a), 0, Math.cos(a)); };
    for (let j = 0; j < n; j++) {
      const v0 = ay + (ah * j) / n, v1 = ay + (ah * (j + 1)) / n;
      screw.quad([pt(j, y0), pt(j + 1, y0), pt(j + 1, y1), pt(j, y1)], [[U(y0), v0], [U(y0), v1], [U(y1), v1], [U(y1), v0]],
        nr(j + 0.5), [nr(j), nr(j + 1), nr(j + 1), nr(j)]);
    }
  }
  body.add(screw.mesh("screw", mat));

  /* ---- crank: hub, flat arm, bare pin (the grip is gone) */
  const crank = new Part();
  {
    const y = COL_TOP + 0.024;
    turned(crank, SCREW_X, COL_Z, [[y, 0.029], [y + 0.042, 0.029]], 6, A.steel, false, true);
    const dir = V(Math.sin(1.3), 0, Math.cos(1.3)), side = V(dir.z, 0, -dir.x);
    const o = V(SCREW_X, 0, COL_Z);
    const ring = (d, hw, lo, hi) => {
      const c = o.clone().addScaledVector(dir, d);
      return [c.clone().addScaledVector(side, -hw).setY(lo), c.clone().addScaledVector(side, hw).setY(lo), c.clone().addScaledVector(side, hw).setY(hi), c.clone().addScaledVector(side, -hw).setY(hi)];
    };
    loft(crank, [ring(0.014, 0.022, y + 0.008, y + 0.034), ring(0.132, 0.016, y + 0.008, y + 0.034)], planar(A.steel, V(0.15, y, -0.05), 600), [false, true]);
    const p = o.clone().addScaledVector(dir, 0.116);
    turned(crank, p.x, p.z, [[y + 0.034, 0.0085], [1.45, 0.0085]], 5, A.steel, false, true);
  }
  body.add(crank.mesh("crank", mat));

  /* ---- yokes */
  const lower = new Part();
  yoke(lower, YOKE_LO, 1, [A.arm0, A.arm1], 0);
  body.add(lower.mesh("lower yoke", mat));

  const upper = new Part();
  yoke(upper, YOKE_HI, -1, [A.arm2, A.arm3], -1);
  // nut housing that rides the screw
  loft(upper, [rect(0.088, YOKE_HI - 0.036, COL_Z, 0.032, 0.028), rect(0.088, YOKE_HI + 0.036, COL_Z, 0.032, 0.028)], planar(A.yoke, V(0.08, YOKE_HI, COL_Z), 600));
  body.add(upper.mesh("upper yoke", mat));

  /* ---- spring and strut, leaning toward the bent arm */
  const pivot = V(0, GRAB_LO, AXIS_Z);
  const lean = new THREE.Matrix4().makeTranslation(pivot.x, pivot.y, pivot.z)
    .multiply(new THREE.Matrix4().makeRotationZ(TILT))
    .multiply(new THREE.Matrix4().makeTranslation(-pivot.x, -pivot.y, -pivot.z));

  const spring = new Part();
  {
    const N = TURNS * 12, M = 5, [ax, ay, aw, ah] = A.spring;
    const rings = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, th = THETA0 + t * TURNS * Math.PI * 2;
      const c = V(Math.sin(th) * COIL_R, Y0 + t * TURNS * PITCH, AXIS_Z + Math.cos(th) * COIL_R);
      const T = V(Math.cos(th) * COIL_R, PITCH / (Math.PI * 2), -Math.sin(th) * COIL_R).normalize();
      const U = V(Math.sin(th), 0, Math.cos(th)), W = T.clone().cross(U).normalize();
      const r = [], n = [];
      for (let j = 0; j <= M; j++) {
        const a = (j / M) * Math.PI * 2;
        const d = U.clone().multiplyScalar(Math.cos(a)).addScaledVector(W, Math.sin(a));
        n.push(d); r.push(c.clone().addScaledVector(d, WIRE_R));
      }
      rings.push({ r, n, T, u: ax + aw * t });
    }
    for (let i = 0; i < N; i++) {
      const a = rings[i], b = rings[i + 1];
      for (let j = 0; j < M; j++) {
        const v0 = ay + (ah * j) / M, v1 = ay + (ah * (j + 1)) / M;
        spring.quad([a.r[j], a.r[j + 1], b.r[j + 1], b.r[j]], [[a.u, v0], [a.u, v1], [b.u, v1], [b.u, v0]],
          a.n[j].clone().add(a.n[j + 1]), [a.n[j], a.n[j + 1], b.n[j + 1], b.n[j]]);
      }
    }
    for (const [e, s, u] of [[rings[0], -1, ax + 8], [rings[N], 1, ax + aw - 8]])
      for (let j = 1; j < M - 1; j++) spring.tri([e.r[0], e.r[j], e.r[j + 1]], [[u, ay + 10], [u + 6, ay + 10], [u + 6, ay + 20]], e.T.clone().multiplyScalar(s));
  }
  body.add(spring.mesh("spring", mat, lean));

  const strut = new Part();
  {
    const top = Y0 + TURNS * PITCH;
    // foot clevis, closing the lower end of the tube
    loft(strut, [rect(0, 0.335, AXIS_Z, 0.036, 0.027), rect(0, 0.428, AXIS_Z, 0.036, 0.027)], planar(A.strut, V(0, 0.38, AXIS_Z), 700));
    turned(strut, 0, AXIS_Z, [[0.42, 0.028], [0.76, 0.028]], 6, A.strut, false, true);
    // lower spring seat: a shallow dish
    turned(strut, 0, AXIS_Z, [[Y0 - 0.036, 0.031], [Y0 - 0.009, 0.07]], 8, A.perch, false, true);
    // rod, running out through the top mount as the stud
    turned(strut, 0, AXIS_Z, [[0.76, 0.014], [top + 0.075, 0.014]], 5, A.steel, false, true);
    turned(strut, 0, AXIS_Z, [[top + 0.01, 0.07], [top + 0.046, 0.04]], 8, A.perch, true, true);
  }
  body.add(strut.mesh("strut", mat, lean));

  return root;
}
