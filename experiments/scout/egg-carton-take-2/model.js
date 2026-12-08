import * as THREE from "three";

// Egg carton for twelve, take 2. Grey moulded pulp. The tray is twelve round-ish cups side by
// side, rims touching, a flat flange round the edge, a hollow post at each inner corner where
// four cups meet. No box: the underside is the cups' bumps, and the carton stands on them.
// The cup walls are single thin sheets seen from both sides (inside from above, outside from
// below). Lid hinged at the back, left open and a little askew. Built in cm, scaled to metres.
// Real size: tray 30 x 10 cm, cups 4.6 cm deep, closed height about 7 cm.

const PITCH = 4.7;          // cup pitch in x and z
const A = PITCH / 2;        // half cell
const C = 1.3;              // octagon rim: flat half-length; corner cut = A - C
const CUT = A - C;
const RIM_Y = 4.4;          // flange / rim height above the ground
const BOT = 1.9;            // half width of the cup's bottom
const POST_H = 2.1;
const FW = 15, FD = 5;      // flange outer half sizes
const GX = 3 * PITCH, GZ = PITCH; // cup grid half sizes (14.1, 4.7)
const LID_H = 2.3, LID_W = 15.3, LID_D = 10.4, LID_IN = 1.0;

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// ---- texture: lid print on top (y 0..170), pulp below (y 176..512) ----
function makeTexture() {
  const S = 512;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  const r = rng(7);

  g.fillStyle = "#a09b90";
  g.fillRect(0, 170, S, S - 170);
  for (let i = 0; i < 2600; i++) {
    const x = r() * S, y = 176 + r() * (S - 176), l = 3 + r() * 9, a = r() * Math.PI;
    const v = 125 + r() * 70;
    g.strokeStyle = `rgba(${v},${v - 3},${v - 12},${0.18 + r() * 0.25})`;
    g.lineWidth = 0.8 + r() * 1.2;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  for (let i = 0; i < 450; i++) {
    g.fillStyle = `rgba(50,48,44,${0.25 + r() * 0.3})`;
    g.fillRect(r() * S, 176 + r() * (S - 176), 1 + r() * 1.5, 1 + r() * 1.5);
  }
  for (let i = 0; i < 40; i++) {
    const x = r() * S, y = 176 + r() * (S - 176), rad = 20 + r() * 50;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, r() < 0.5 ? "rgba(60,55,45,0.14)" : "rgba(200,195,180,0.14)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // lid print: paper-ish faded label (invented farm)
  g.fillStyle = "#b3ae9f"; g.fillRect(0, 0, S, 170);
  for (let i = 0; i < 700; i++) {
    const v = 130 + r() * 60;
    g.strokeStyle = `rgba(${v},${v - 3},${v - 12},0.25)`;
    g.lineWidth = 1;
    const x = r() * S, y = r() * 170, a = r() * Math.PI;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6); g.stroke();
  }
  g.fillStyle = "#2f5d7a"; g.fillRect(24, 22, S - 48, 126);
  g.fillStyle = "#d9d2bd"; g.fillRect(24, 74, S - 48, 40);
  g.fillStyle = "#e8e0c8";
  g.beginPath(); g.ellipse(76, 52, 20, 26, 0, 0, 7); g.fill();
  g.fillStyle = "#c9a14a"; g.beginPath(); g.ellipse(76, 58, 8, 9, 0, 0, 7); g.fill();
  g.fillStyle = "#d9d2bd";
  g.font = "bold 34px sans-serif"; g.textBaseline = "middle";
  g.fillText("HOLLOW BROOK", 120, 46);
  g.fillStyle = "#2f5d7a";
  g.font = "bold 28px sans-serif";
  g.fillText("FARM EGGS", 40, 94);
  g.font = "bold 20px sans-serif";
  g.fillText("GRADE A  LARGE", 270, 94);
  g.fillStyle = "#d9d2bd";
  g.font = "bold 18px sans-serif";
  g.fillText("12 EGGS  ·  KEEP COOL", 40, 132);
  g.fillStyle = "#b5483a"; g.fillRect(390, 122, 90, 18);

  for (let i = 0; i < 60; i++) {
    g.fillStyle = `rgba(175,170,155,${0.35 + r() * 0.4})`;
    g.fillRect(r() * S, r() * 170, 2 + r() * 14, 1 + r() * 3);
  }
  function stain(x, y, rx, ry, col, a) {
    const gr = g.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry));
    gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(0.7, `rgba(${col},${a * 0.6})`);
    gr.addColorStop(1, `rgba(${col},0)`);
    g.save(); g.translate(x, y); g.scale(1, ry / rx); g.translate(-x, -y);
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rx, 0, 7); g.fill(); g.restore();
  }
  stain(380, 80, 60, 40, "110,80,35", 0.55);
  stain(60, 140, 55, 25, "70,55,35", 0.5);
  stain(250, 20, 80, 14, "80,70,50", 0.35);
  g.strokeStyle = "rgba(90,70,40,0.45)"; g.lineWidth = 3;
  g.beginPath(); g.ellipse(190, 100, 40, 30, 0.3, 0, 7); g.stroke();
  // pulp: yolk and damp stains, grime
  stain(130, 260, 70, 45, "95,75,40", 0.5);
  stain(400, 400, 80, 50, "70,60,45", 0.4);
  stain(300, 230, 45, 25, "125,95,40", 0.5);
  stain(60, 470, 70, 30, "50,48,40", 0.45);
  stain(450, 270, 40, 30, "90,110,80", 0.3);
  stain(230, 380, 60, 30, "60,55,40", 0.35);
  for (let i = 0; i < 12; i++) stain(r() * S, 176 + r() * 8, 40, 12, "60,52,40", 0.25);

  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const pulpUV = (a, b) => [0.01 + a * 0.98, 1 - (180 + b * 328) / 512];
const printUV = (a, b) => [0.01 + a * 0.98, 1 - (2 + b * 166) / 512];
// pulp, planar from above: x -15..15, z -5..5 -> a, b
const planar = (x, z) => pulpUV((x + 15) / 30, (z + 5) / 10);

// ---- indexed geometry builder ----
function builder() {
  const pos = [], uv = [], col = [], idx = [];
  const P = new THREE.Vector3(), Q = new THREE.Vector3(), R = new THREE.Vector3();
  function v(x, y, z, uvv, s = 1) {
    pos.push(x, y, z); uv.push(uvv[0], uvv[1]); col.push(s, s, s);
    return pos.length / 3 - 1;
  }
  // wind so the face looks along the hint
  function tri(a, b, c, hint) {
    P.set(pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2]);
    Q.set(pos[b * 3], pos[b * 3 + 1], pos[b * 3 + 2]);
    R.set(pos[c * 3], pos[c * 3 + 1], pos[c * 3 + 2]);
    const n = Q.sub(P).cross(R.sub(P));
    if (n.x * hint[0] + n.y * hint[1] + n.z * hint[2] < 0) idx.push(a, c, b); else idx.push(a, b, c);
  }
  function build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  return { v, tri, build, pos };
}

function buildTray() {
  const B = builder();
  const UP = [0, 1, 0];

  // flat piece at rim height: a triangle with its own vertices (flat shading)
  const flat = (p, q, r2, s = 1) => {
    const a = B.v(p[0], RIM_Y, p[1], planar(p[0], p[1]), s);
    const b = B.v(q[0], RIM_Y, q[1], planar(q[0], q[1]), s);
    const c = B.v(r2[0], RIM_Y, r2[1], planar(r2[0], r2[1]), s);
    B.tri(a, b, c, UP);
  };

  // flange: a ring round the cup grid
  const o = [[-FW, -FD], [FW, -FD], [FW, FD], [-FW, FD]];
  const i2 = [[-GX, -GZ], [GX, -GZ], [GX, GZ], [-GX, GZ]];
  for (let k = 0; k < 4; k++) {
    const k2 = (k + 1) % 4;
    flat(o[k], o[k2], i2[k2], 0.97);
    flat(o[k], i2[k2], i2[k], 0.97);
  }
  // the flange's turned-down edge: a short skirt, so the carton's rim has some thickness
  for (let k = 0; k < 4; k++) {
    const k2 = (k + 1) % 4;
    const mk = (p, y) => B.v(p[0], y, p[1], planar(p[0], p[1]), y < RIM_Y ? 0.75 : 0.97);
    const a = mk(o[k], RIM_Y), b = mk(o[k2], RIM_Y), c = mk(o[k2], RIM_Y - 0.7), d = mk(o[k], RIM_Y - 0.7);
    const h = [(o[k][0] + o[k2][0]) / 2, 0, (o[k][1] + o[k2][1]) / 2];
    B.tri(a, b, c, h); B.tri(a, c, d, h);
  }
  // notches where the cups' rounded corners meet the flange
  for (let i = 1; i < 6; i++) {
    const jx = -GX + i * PITCH;
    flat([jx - CUT, GZ], [jx + CUT, GZ], [jx, GZ - CUT]);
    flat([jx + CUT, -GZ], [jx - CUT, -GZ], [jx, -GZ + CUT]);
  }
  for (const sx of [-1, 1]) {
    flat([sx * GX, GZ], [sx * (GX - CUT), GZ], [sx * GX, GZ - CUT]);
    flat([sx * GX, -GZ], [sx * (GX - CUT), -GZ], [sx * GX, -GZ + CUT]);
    flat([sx * GX, CUT], [sx * GX, -CUT], [sx * (GX - CUT), 0]);
  }

  // hollow posts where four cups meet: a four-sided cone
  for (let i = 1; i < 6; i++) {
    const jx = -GX + i * PITCH;
    const ring = [[jx + CUT, 0], [jx, CUT], [jx - CUT, 0], [jx, -CUT]].map(
      (p) => B.v(p[0], RIM_Y, p[1], planar(p[0], p[1]), 0.95));
    const apex = B.v(jx, RIM_Y + POST_H, 0, planar(jx, 0), 1);
    for (let k = 0; k < 4; k++) {
      const p = ring[k], q = ring[(k + 1) % 4];
      const mx = (pos0(B, p, 0) + pos0(B, q, 0)) / 2 - jx, mz = (pos0(B, p, 2) + pos0(B, q, 2)) / 2;
      B.tri(p, q, apex, [mx, 0.4, mz]);
    }
  }

  // the cups: octagon rim -> square bottom, one shared-vertex mesh each so it shades round
  const rnd = rng(11);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) {
    const cx = -GX + A + i * PITCH, cz = -GZ + A + j * PITCH;
    const crushed = (i === 4 && j === 0);
    const top = [[A, C], [C, A], [-C, A], [-A, C], [-A, -C], [-C, -A], [C, -A], [A, -C]];
    const t = top.map((p) => B.v(cx + p[0], RIM_Y, cz + p[1], planar(cx + p[0], cz + p[1]), 1));
    let by = 0 + (rnd() - 0.5) * 0.1, bs = BOT, ox = 0, oz = 0;
    if (crushed) { by = 2.2; bs = 1.25; ox = 0.5; oz = -0.4; }
    const bsq = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    const b = bsq.map((p) => {
      const x = cx + ox + p[0] * bs, z = cz + oz + p[1] * bs;
      return B.v(x, by, z, planar(x, z), 0.5);
    });
    const hint = (a2, b2, c2) => {
      const mx = (pos0(B, a2, 0) + pos0(B, b2, 0) + pos0(B, c2, 0)) / 3;
      const mz = (pos0(B, a2, 2) + pos0(B, b2, 2) + pos0(B, c2, 2)) / 3;
      return [cx - mx, 0.7, cz - mz];
    };
    const T = (a2, b2, c2) => B.tri(a2, b2, c2, hint(a2, b2, c2));
    for (let q = 0; q < 4; q++) {
      // diamond bottom: corner cut facets line up with its flats, the flat rim sides end in points
      const t0 = t[2 * q], t1 = t[2 * q + 1], t2 = t[(2 * q + 2) % 8];
      const b0 = b[q], b1 = b[(q + 1) % 4];
      T(t0, t1, b1);
      T(t0, b1, b0);
      T(t1, t2, b1);
    }
    B.tri(b[0], b[1], b[2], [0, 1, 0]);
    B.tri(b[0], b[2], b[3], [0, 1, 0]);
  }
  return B.build();
}
// read back a coordinate from the builder's vertex list (kept simple: the builder exposes it)
function pos0(B, i, axis) { return B.pos ? B.pos[i * 3 + axis] : 0; }

function buildLid() {
  // local space: hinge at the origin, closed lid over y 0..LID_H, z 0..LID_D, open side down
  const B = builder();
  const base = [[-LID_W, 0, 0], [LID_W, 0, 0], [LID_W, 0, LID_D], [-LID_W, 0, LID_D]];
  const top = [[-LID_W + LID_IN, LID_H, LID_IN], [LID_W - LID_IN, LID_H, LID_IN],
    [LID_W - LID_IN, LID_H, LID_D - LID_IN], [-LID_W + LID_IN, LID_H, LID_D - LID_IN]];
  const cen = [0, LID_H / 2, LID_D / 2];
  const pulp = (p, s) => B.v(p[0], p[1], p[2], planar(p[0] * 0.95, (p[2] - 5.2) * 0.9 + p[1] * 0.3), s);
  // print reads upright from behind when the lid is open
  const prt = (p) => {
    const a = (LID_W - LID_IN - p[0]) / (2 * (LID_W - LID_IN));
    const b = (LID_D - LID_IN - p[2]) / (LID_D - 2 * LID_IN);
    const u = printUV(a, b);
    return B.v(p[0], p[1], p[2], u, 1);
  };
  const out = [0, 1, 0];
  const t0 = prt(top[0]), t1 = prt(top[1]), t2 = prt(top[2]), t3 = prt(top[3]);
  B.tri(t0, t1, t2, out); B.tri(t0, t2, t3, out);
  // underside of the top: plain pulp, a hair below
  const inn = top.map((p) => [p[0] * 0.99, p[1] - 0.12, cen[2] + (p[2] - cen[2]) * 0.99]);
  const i0 = pulp(inn[0], 0.9), i1 = pulp(inn[1], 0.9), i2 = pulp(inn[2], 0.9), i3 = pulp(inn[3], 0.9);
  B.tri(i0, i1, i2, [0, -1, 0]); B.tri(i0, i2, i3, [0, -1, 0]);
  // four sloped walls, one sheet each, seen from both sides
  for (let k = 0; k < 4; k++) {
    const a = base[k], b = base[(k + 1) % 4], c = top[(k + 1) % 4], d = top[k];
    const va = pulp(a, 0.78), vb = pulp(b, 0.78), vc = pulp(c, 1), vd = pulp(d, 1);
    const h = [(a[0] + b[0]) / 2 - cen[0], 0.3, (a[2] + b[2]) / 2 - cen[2]];
    B.tri(va, vb, vc, h); B.tri(va, vc, vd, h);
  }
  // lock tab: hangs from the front edge, torn on one side
  const tab = [[-2.6, 0.0, LID_D], [2.6, 0.0, LID_D], [1.9, -1.6, LID_D - 0.15], [-1.1, -1.2, LID_D - 0.1]];
  const tv = tab.map((p, k) => B.v(p[0], p[1], p[2], planar(10 + p[0], 1 + p[1]), k < 2 ? 0.9 : 0.8));
  B.tri(tv[0], tv[1], tv[2], [0, 0, 1]); B.tri(tv[0], tv[2], tv[3], [0, 0, 1]);
  return B.build();
}

export default function make() {
  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(), vertexColors: true, roughness: 0.95, metalness: 0, side: THREE.DoubleSide,
  });
  const S = 0.01; // cm -> m

  const tray = new THREE.Mesh(buildTray().scale(S, S, S), mat);
  tray.name = "tray";

  const lid = new THREE.Mesh(buildLid().scale(S, S, S), mat);
  lid.name = "lid";
  lid.rotation.order = "YXZ";
  lid.rotation.set(-2.2, 0.05, 0.03);
  lid.position.set(0, RIM_Y * S, -FD * S - 0.001);

  const root = new THREE.Group();
  root.name = "egg-carton";
  root.add(tray, lid);
  root.position.z = 0.022; // middle the whole thing over the origin, lid included
  const wrap = new THREE.Group();
  wrap.name = "egg-carton";
  wrap.add(root);
  return wrap;
}
