import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// A left flip-flop, sun-bleached teal foam with a coral strap.
// The outer strap arm has torn out of the sole and lies on the ground.
// Metres. Y up, front (toes) toward +Z, origin on the ground under the middle.

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;

// Outline stations from heel to toe: [z, xOuter(-x = big toe side), xInner]
const ST = [
  [-0.135, -0.022, 0.022],
  [-0.125, -0.034, 0.034],
  [-0.100, -0.039, 0.039],
  [-0.060, -0.034, 0.037],
  [-0.020, -0.028, 0.035],
  [0.020, -0.031, 0.038],
  [0.055, -0.045, 0.046],
  [0.090, -0.052, 0.048],
  [0.115, -0.050, 0.040],
  [0.130, -0.040, 0.026],
  [0.138, -0.020, 0.008],
];
const K = ST.length;
const N = K * 2;

const bottomY = (z) => 0.010 * smooth(0.05, 0.14, z);
const thick = (z) => lerp(0.026, 0.015, (z + 0.135) / 0.273);
const topY = (z) => bottomY(z) + thick(z);

const pts = [];
for (let i = 0; i < K; i++) pts.push({ x: ST[i][1], z: ST[i][0], c: (ST[i][1] + ST[i][2]) / 2 });
for (let i = K - 1; i >= 0; i--) pts.push({ x: ST[i][2], z: ST[i][0], c: (ST[i][1] + ST[i][2]) / 2 });

function ring(yf, kx, dz) {
  return pts.map((p) => ({
    x: p.c + (p.x - p.c) * kx,
    z: p.z - Math.sign(p.z) * dz,
    y: yf(p.z),
  }));
}

// ---- UV layout (one 512 atlas) ----
// left half: footbed top (planar). right half, v>0.12: tread bottom (planar).
// right half, v<0.12: swatches for strap, upper wall, lower wall.
const topUV = (x, z) => [((x + 0.065) / 0.13) * 0.5, (z + 0.14) / 0.28];
const botUV = (x, z) => [0.5 + ((x + 0.065) / 0.13) * 0.5, 0.12 + 0.88 * ((z + 0.14) / 0.28)];
const U_STRAP = 0.62, U_UPPER = 0.82, U_LOWER = 0.94;

function Builder() {
  const pos = [], uv = [], idx = [];
  return {
    v(x, y, z, u, w) { pos.push(x, y, z); uv.push(u, w); return pos.length / 3 - 1; },
    tri(a, b, c, dir) {
      const A = [pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2]];
      const B = [pos[b * 3], pos[b * 3 + 1], pos[b * 3 + 2]];
      const C = [pos[c * 3], pos[c * 3 + 1], pos[c * 3 + 2]];
      const e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
      const e2 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
      const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      if (n[0] * dir[0] + n[1] * dir[1] + n[2] * dir[2] < 0) idx.push(a, c, b);
      else idx.push(a, b, c);
    },
    quad(a, b, c, d, dir) { this.tri(a, b, c, dir); this.tri(a, c, d, dir); },
    geo() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g.toNonIndexed();
    },
  };
}

function buildSole() {
  const R0 = ring(bottomY, 0.92, 0.003);
  const R1 = ring((z) => bottomY(z) + 0.55 * thick(z), 1, 0);
  const R2 = ring(topY, 0.965, 0.0015);
  const geos = [];

  // top cap (dished footbed), smooth
  {
    const b = Builder();
    const ids = R2.map((p) => { const [u, w] = topUV(p.x, p.z); return b.v(p.x, p.y, p.z, u, w); });
    const [cu, cw] = topUV(0, 0);
    const c = b.v(0, topY(0) - 0.002, 0, cu, cw);
    for (let i = 0; i < N; i++) b.tri(c, ids[i], ids[(i + 1) % N], [0, 1, 0]);
    geos.push(b.geo());
  }
  // bottom cap
  {
    const b = Builder();
    const ids = R0.map((p) => { const [u, w] = botUV(p.x, p.z); return b.v(p.x, p.y, p.z, u, w); });
    const [cu, cw] = botUV(0, 0);
    const c = b.v(0, 0, 0, cu, cw);
    for (let i = 0; i < N; i++) b.tri(c, ids[i], ids[(i + 1) % N], [0, -1, 0]);
    geos.push(b.geo());
  }
  // walls
  const wall = (A, B, uc, v0, v1) => {
    const b = Builder();
    const ia = A.map((p) => b.v(p.x, p.y, p.z, uc, v0));
    const ib = B.map((p) => b.v(p.x, p.y, p.z, uc, v1));
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      const dir = [(A[i].x + A[j].x) / 2, 0, (A[i].z + A[j].z) / 2];
      b.quad(ia[i], ia[j], ib[j], ib[i], dir);
    }
    geos.push(b.geo());
  };
  wall(R0, R1, U_LOWER, 0.012, 0.11);
  wall(R1, R2, U_UPPER, 0.012, 0.11);
  return geos;
}

// ---- strap pieces ----
function ribbon(path, w, th, taperEnd) {
  const b = Builder();
  const n = path.length;
  const secs = path.map((p, i) => {
    const a = path[Math.max(0, i - 1)], c = path[Math.min(n - 1, i + 1)];
    const T = new THREE.Vector3().subVectors(c, a).normalize();
    const W = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), T).normalize();
    const Nn = new THREE.Vector3().crossVectors(T, W).normalize();
    const f = taperEnd && i === n - 1 ? 0.7 : 1;
    const hw = (w / 2) * f, ht = th / 2;
    const corner = (sw, sn) => p.clone().addScaledVector(W, sw * hw).addScaledVector(Nn, sn * ht);
    return { W, Nn, p, c: [corner(-1, 1), corner(1, 1), corner(1, -1), corner(-1, -1)], t: i / (n - 1) };
  });
  const vv = (s) => 0.03 + 0.07 * s.t;
  for (let i = 0; i < n - 1; i++) {
    const s0 = secs[i], s1 = secs[i + 1];
    // faces: top(0-1), right(1-2), bottom(2-3), left(3-0)
    const faces = [[0, 1, 0.52, 0.72, s0.Nn], [1, 2, 0.72, 0.72, s0.W], [2, 3, 0.72, 0.52, s0.Nn.clone().negate()], [3, 0, 0.52, 0.52, s0.W.clone().negate()]];
    for (const [a, c, ua, uc, d] of faces) {
      const q0 = b.v(s0.c[a].x, s0.c[a].y, s0.c[a].z, ua, vv(s0));
      const q1 = b.v(s0.c[c].x, s0.c[c].y, s0.c[c].z, uc, vv(s0));
      const q2 = b.v(s1.c[c].x, s1.c[c].y, s1.c[c].z, uc, vv(s1));
      const q3 = b.v(s1.c[a].x, s1.c[a].y, s1.c[a].z, ua, vv(s1));
      b.quad(q0, q1, q2, q3, [d.x, d.y, d.z]);
    }
  }
  if (taperEnd) {
    const s = secs[n - 1];
    const q = s.c.map((p, k) => b.v(p.x, p.y, p.z, k < 2 ? 0.55 : 0.7, 0.1));
    const T = new THREE.Vector3().subVectors(path[n - 1], path[n - 2]);
    b.quad(q[0], q[1], q[2], q[3], [T.x, T.y, T.z]);
  }
  return b.geo();
}

function prism(cx, cz, y0, y1, r0, r1, sides, rot = 0) {
  const b = Builder();
  const uu = U_STRAP;
  const bot = [], top = [];
  for (let i = 0; i < sides; i++) {
    const a = rot + (i / sides) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    bot.push(b.v(cx + ca * r0, y0, cz + sa * r0, uu + 0.02 * ca, 0.06));
    top.push(b.v(cx + ca * r1, y1, cz + sa * r1, uu + 0.02 * ca, 0.08));
  }
  const c = b.v(cx, y1, cz, uu, 0.09);
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    const am = rot + ((i + 0.5) / sides) * Math.PI * 2;
    b.quad(bot[i], bot[j], top[j], top[i], [Math.cos(am), 0.2, Math.sin(am)]);
    b.tri(c, top[i], top[j], [0, 1, 0]);
  }
  return b.geo();
}

// ---- texture ----
function makeTexture() {
  const S = 512;
  const cv = document.createElement("canvas");
  cv.width = S; cv.height = S;
  const g = cv.getContext("2d");
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const fx = (x) => ((x + 0.065) / 0.13) * 256;
  const fzTop = (z) => (1 - (z + 0.14) / 0.28) * 512;
  const fzBot = (z) => (1 - (0.12 + 0.88 * ((z + 0.14) / 0.28))) * 512;

  const blob = (X, Y, rx, ry, col, a) => {
    g.save();
    g.translate(X, Y); g.scale(rx, ry);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, col.replace("A", a));
    gr.addColorStop(1, col.replace("A", 0));
    g.fillStyle = gr;
    g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill();
    g.restore();
  };
  const speckle = (x0, y0, w, h, n, cols) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = cols[Math.floor(rnd() * cols.length)];
      const s = 1 + rnd() * 2.2;
      g.fillRect(x0 + rnd() * w, y0 + rnd() * h, s, s);
    }
  };

  // --- footbed top ---
  g.fillStyle = "#4b8791"; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 40; i++) blob(rnd() * 256, rnd() * 512, 25 + rnd() * 50, 25 + rnd() * 60, rnd() < 0.5 ? "rgba(150,200,200,A)" : "rgba(30,70,80,A)", 0.12);
  // dirt toward the edges
  const eg = g.createLinearGradient(0, 0, 256, 0);
  eg.addColorStop(0, "rgba(60,45,30,0.35)"); eg.addColorStop(0.15, "rgba(60,45,30,0)");
  eg.addColorStop(0.85, "rgba(60,45,30,0)"); eg.addColorStop(1, "rgba(60,45,30,0.35)");
  g.fillStyle = eg; g.fillRect(0, 0, 256, 512);
  // foot imprint: sweat and grime stain
  const foot = (x, z, rx, rz, a) => blob(fx(x), fzTop(z), rx * (256 / 0.13), rz * (512 / 0.28), "rgba(78,58,40,A)", a);
  foot(0.0, -0.092, 0.027, 0.036, 0.62);
  foot(-0.002, -0.05, 0.02, 0.03, 0.2);
  foot(0.0, 0.066, 0.043, 0.03, 0.55);
  foot(-0.03, 0.118, 0.015, 0.019, 0.6);
  foot(-0.009, 0.124, 0.009, 0.014, 0.5);
  foot(0.008, 0.12, 0.008, 0.013, 0.5);
  foot(0.022, 0.113, 0.0075, 0.012, 0.5);
  foot(0.033, 0.104, 0.007, 0.01, 0.45);
  // worn through to pale foam at the heel and ball
  foot(0.0, -0.1, 0.014, 0.018, 0.0);
  blob(fx(0.004), fzTop(-0.105), 14, 16, "rgba(190,205,190,A)", 0.3);
  blob(fx(-0.01), fzTop(0.07), 18, 14, "rgba(190,205,190,A)", 0.22);
  // torn-out strap hole (outer side) with a frayed stub
  const hx = fx(0.031), hz = fzTop(0.034);
  g.fillStyle = "#1c2528"; g.beginPath(); g.ellipse(hx, hz, 7, 5, 0.3, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "rgba(20,25,28,0.5)"; g.lineWidth = 2;
  for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(hx, hz); const a = i + rnd(); g.lineTo(hx + Math.cos(a) * 13, hz + Math.sin(a) * 10); g.stroke(); }
  // scratches and speckle
  g.lineWidth = 1;
  for (let i = 0; i < 28; i++) {
    g.strokeStyle = rnd() < 0.5 ? "rgba(220,235,230,0.22)" : "rgba(30,25,20,0.22)";
    const x = rnd() * 256, y = rnd() * 512, a = rnd() * 6.28, l = 6 + rnd() * 20;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  speckle(0, 0, 256, 512, 2500, ["rgba(40,30,20,0.18)", "rgba(230,230,210,0.14)", "rgba(20,50,60,0.15)"]);

  // --- tread bottom ---
  const bh = 450;
  g.fillStyle = "#2b3b41"; g.fillRect(256, 0, 256, bh);
  g.strokeStyle = "rgba(120,145,150,0.28)"; g.lineWidth = 3;
  for (let y = 10; y < bh; y += 13) {
    g.beginPath();
    for (let x = 256; x <= 512; x += 8) {
      const yy = y + Math.sin((x - 256) / 12 + y * 0.5) * 3;
      if (x === 256) g.moveTo(x, yy); else g.lineTo(x, yy);
    }
    g.stroke();
  }
  // smooth, worn patches
  const bw = (x, z, rx, rz, a) => blob(256 + fx(x), fzBot(z), rx * (256 / 0.13), rz * (450 / 0.28), "rgba(160,170,160,A)", a);
  bw(0.0, -0.1, 0.028, 0.03, 0.4);
  bw(0.0, 0.07, 0.04, 0.025, 0.35);
  for (let i = 0; i < 20; i++) blob(256 + rnd() * 256, rnd() * bh, 20 + rnd() * 40, 20 + rnd() * 40, "rgba(70,55,40,A)", 0.18);
  speckle(256, 0, 256, bh, 2500, ["rgba(70,55,40,0.3)", "rgba(190,190,170,0.18)"]);

  // --- swatches (y 450..512) ---
  // strap, coral webbing with stitched edges
  g.fillStyle = "#b8523f"; g.fillRect(256, 450, 124, 62);
  for (let x = 262; x < 376; x += 3) { g.fillStyle = (x / 3) % 2 ? "rgba(255,200,170,0.07)" : "rgba(60,15,10,0.08)"; g.fillRect(x, 450, 2, 62); }
  g.fillStyle = "rgba(60,20,15,0.55)"; g.fillRect(264, 450, 3, 62); g.fillRect(373, 450, 3, 62);
  speckle(256, 450, 124, 62, 250, ["rgba(70,50,35,0.3)", "rgba(240,200,170,0.2)"]);
  // upper wall: bleached teal with grimy lower edge
  g.fillStyle = "#5c98a0"; g.fillRect(384, 450, 64, 62);
  const ug = g.createLinearGradient(0, 450, 0, 512);
  ug.addColorStop(0, "rgba(210,230,220,0.3)"); ug.addColorStop(0.5, "rgba(0,0,0,0)"); ug.addColorStop(1, "rgba(60,45,30,0.4)");
  g.fillStyle = ug; g.fillRect(384, 450, 64, 62);
  speckle(384, 450, 64, 62, 200, ["rgba(60,45,30,0.3)", "rgba(240,240,220,0.2)"]);
  // lower wall: dark rubber, muddy at the bottom
  g.fillStyle = "#2f434a"; g.fillRect(448, 450, 64, 62);
  const lg = g.createLinearGradient(0, 450, 0, 512);
  lg.addColorStop(0, "rgba(0,0,0,0)"); lg.addColorStop(1, "rgba(90,70,45,0.55)");
  g.fillStyle = lg; g.fillRect(448, 450, 64, 62);
  speckle(448, 450, 64, 62, 200, ["rgba(90,70,45,0.35)", "rgba(190,190,170,0.15)"]);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const geos = buildSole();

  // toe post and its base flange
  const PX = -0.003, PZ = 0.100;
  const baseY = topY(PZ);
  const vY = baseY + 0.014;
  geos.push(prism(PX, PZ, baseY - 0.002, baseY + 0.0025, 0.0125, 0.0115, 6, 0.3));
  geos.push(prism(PX, PZ, baseY, vY + 0.0035, 0.0065, 0.0075, 5, 0.5));

  // intact inner arm: from the toe post over the foot and into the sole
  const T = topY;
  const inner = [
    new THREE.Vector3(PX, vY, PZ),
    new THREE.Vector3(-0.012, T(0.08) + 0.032, 0.082),
    new THREE.Vector3(-0.021, T(0.058) + 0.024, 0.062),
    new THREE.Vector3(-0.026, T(0.04) + 0.008, 0.044),
    new THREE.Vector3(-0.027, T(0.034) - 0.004, 0.036),
  ];
  geos.push(ribbon(inner, 0.016, 0.004, false));
  geos.push(prism(-0.027, 0.034, T(0.034) - 0.002, T(0.034) + 0.003, 0.0115, 0.0105, 6, 0.1));

  // torn outer arm: drapes over the sole edge and lies on the ground
  const outer = [
    new THREE.Vector3(PX, vY, PZ),
    new THREE.Vector3(0.012, T(0.08) + 0.03, 0.088),
    new THREE.Vector3(0.036, 0.034, 0.072),
    new THREE.Vector3(0.058, 0.0125, 0.062),
    new THREE.Vector3(0.078, 0.002, 0.050),
  ];
  geos.push(ribbon(outer, 0.016, 0.004, true));
  // the stopper knob at the torn end
  geos.push(prism(0.083, 0.047, 0.0, 0.0045, 0.006, 0.0045, 5, 0.2));

  const geo = mergeGeometries(geos);
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.88, metalness: 0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "flip-flop";
  const group = new THREE.Group();
  group.name = "flip-flop";
  group.add(mesh);
  return group;
}
