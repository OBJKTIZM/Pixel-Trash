import * as THREE from "three";

// Socket set: an open moulded case with its tray, ratchet and two rows of sockets.
// Built in millimetres, scaled to metres at the end.

const TAU = Math.PI * 2;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- layout ----------
const W = 340, D = 250;           // case in plan
const BASE_H = 42, FLOOR = 30;    // tray rim and floor
const LID_H = 28, LID_IN = 8;     // lid depth, roof thickness
const OPEN = 130 * Math.PI / 180;

function row(ds, z, h, sizes, gone, rust) {
  const sum = ds.reduce((a, b) => a + b, 0), gap = (298 - sum) / (ds.length - 1);
  let x = -149;
  return ds.map((d, i) => {
    const s = { x: x + d / 2, z, r: d / 2, h: h + i * 0.8, label: sizes[i], gone: gone.includes(i), rust: rust[i] || 0 };
    x += d + gap;
    return s;
  });
}
const SOCKETS = [
  ...row([17, 18, 19, 20, 21, 22, 23, 24], -82, 27, ["8", "9", "10", "11", "12", "13", "14", "15"], [2, 5, 6], { 1: 1, 4: 2 }),
  ...row([25, 26.5, 28, 29.5, 31, 32.5, 34], -37, 32, ["17", "18", "19", "21", "22", "24", "27"], [1, 4], { 0: 2, 3: 1, 6: 2 }),
];
const HEAD = { x: -106, z: 56, r: 25 };

// ---------- paint ----------
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.3 + 9, y * 2.3 + 4) * 0.3 + noise(x * 5.1 + 2, y * 5.1 + 7) * 0.15;
const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];

// walk the pixels of a region; fn gets local x,y and returns [colour, alpha] or null
function wash(g, rx, ry, rw, rh, fn) {
  const im = g.getImageData(rx, ry, rw, rh), p = im.data;
  for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) {
    const o = fn(x, y);
    if (!o || o[1] <= 0) continue;
    const i = (y * rw + x) * 4, c = o[0], a = Math.min(1, o[1]);
    for (let k = 0; k < 3; k++) p[i + k] += (c[k] - p[i + k]) * a;
  }
  g.putImageData(im, rx, ry);
}
// fine grain and slow unevenness over a base colour
function material(g, rx, ry, rw, rh, base, grain = 0.05, soft = 0.09) {
  g.fillStyle = base; g.fillRect(rx, ry, rw, rh);
  const im = g.getImageData(rx, ry, rw, rh), p = im.data;
  for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) {
    const k = 1 + (noise((x + rx) / 1.6, (y + ry) / 1.6) - 0.5) * 2 * grain + (fbm((x + rx) / 55, (y + ry) / 55) - 0.5) * 2 * soft;
    const i = (y * rw + x) * 4;
    p[i] *= k; p[i + 1] *= k; p[i + 2] *= k;
  }
  g.putImageData(im, rx, ry);
}

const PLASTIC = "#3f3f3d";
const DUST = hex("#8f8b81");
const RUST = hex("#58473a"), RUST_D = hex("#46382f"), RUST_L = hex("#655243");

// a moulded raised ridge or sunk pocket edge: light on one side, shade on the other
function emboss(g, path, up = true, w = 2.5) {
  g.save(); g.lineWidth = w; g.lineJoin = "round"; g.lineCap = "round";
  g.translate(0, up ? -w * 0.6 : w * 0.6);
  g.strokeStyle = "rgba(190,192,196,0.24)"; path(); g.stroke();
  g.translate(0, up ? w * 1.2 : -w * 1.2);
  g.strokeStyle = "rgba(6,6,8,0.45)"; path(); g.stroke();
  g.restore();
}
function rrect(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

function paintTray(g) {
  const ox = 0, oy = 0, P = (x, z) => [(x + 160) * 2 + ox, (z + 115) * 2 + oy];
  material(g, 0, 0, 640, 460, PLASTIC);
  // ridge between the sockets and the ratchet
  emboss(g, () => { g.beginPath(); g.moveTo(...P(-152, 7)); g.lineTo(...P(152, 7)); }, true, 4);
  // ratchet pocket
  const pocket = () => {
    const [hx, hy] = P(HEAD.x, HEAD.z);
    g.beginPath();
    g.moveTo(hx + 30, hy - 26);
    g.lineTo(...P(-22, HEAD.z - 11)); g.lineTo(...P(-8, HEAD.z - 19)); g.lineTo(...P(122, HEAD.z - 19));
    g.quadraticCurveTo(...P(134, HEAD.z - 19), ...P(134, HEAD.z));
    g.quadraticCurveTo(...P(134, HEAD.z + 19), ...P(122, HEAD.z + 19));
    g.lineTo(...P(-8, HEAD.z + 19)); g.lineTo(...P(-22, HEAD.z + 11)); g.lineTo(hx + 30, hy + 49);
    g.lineTo(hx + 30, hy + 26);
    g.arc(hx, hy, 61, 0.45, TAU - 0.45); g.closePath();
  };
  pocket(); g.fillStyle = "rgba(10,10,12,0.42)"; g.fill();
  emboss(g, pocket, false, 4);
  // wells
  for (const s of SOCKETS) {
    const [cx, cy] = P(s.x, s.z), R = (s.r + 3.5) * 2;
    const circ = () => { g.beginPath(); g.arc(cx, cy, R, 0, TAU); };
    circ(); g.fillStyle = s.gone ? "#232325" : "#1d1d1f"; g.fill();
    emboss(g, circ, false, 3);
    if (s.gone) {
      // shade under the far wall, pale lit floor toward the near side, drive peg seat
      const gr = g.createRadialGradient(cx, cy + R * 0.35, R * 0.1, cx, cy + R * 0.2, R);
      gr.addColorStop(0, "rgba(132,128,118,0.42)"); gr.addColorStop(0.75, "rgba(100,97,90,0.22)"); gr.addColorStop(1, "rgba(0,0,0,0)");
      circ(); g.fillStyle = gr; g.fill();
      g.strokeStyle = "rgba(160,156,146,0.3)"; g.lineWidth = 2.5; g.beginPath(); g.arc(cx, cy, R * 0.48, 0, TAU); g.stroke();
    }
    // size mark moulded in front of the well
    g.font = "bold 19px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    const [lx, ly] = P(s.x, s.z + s.r + 10.5);
    g.fillStyle = "rgba(5,5,6,0.6)"; g.fillText(s.label, lx, ly + 1.8);
    g.fillStyle = "rgba(168,165,154,0.8)"; g.fillText(s.label, lx, ly);
  }
  // dust: in the wells and along the wall foot
  wash(g, 0, 0, 640, 460, (x, y) => {
    let a = 0;
    for (const s of SOCKETS) {
      const [cx, cy] = P(s.x, s.z), R = (s.r + 3.5) * 2, d = Math.hypot(x - cx, y - cy) / R;
      if (d < 1.3) a = Math.max(a, (s.gone ? 0.42 : 0.5) * smooth(1.3, 0.95, d) * smooth(s.gone ? 0.05 : 0.45, 0.95, d + (cy - y < 0 ? 0.12 : -0.05)));
    }
    const e = Math.min(x, 640 - x, y, 460 - y);
    a = Math.max(a, 0.28 * smooth(26, 0, e));
    return [DUST, a * (0.45 + 1.0 * fbm(x / 13, y / 13))];
  });
}

function paintLid(g) {
  const oy = 464;
  material(g, 0, oy, 640, 460, PLASTIC);
  const line = (x0, y0, x1, y1) => () => { g.beginPath(); g.moveTo(x0, oy + y0); g.lineTo(x1, oy + y1); };
  // moulded ribs: a frame, long ribs that hold the sockets down, cross ribs
  emboss(g, () => rrect(g, 22, oy + 22, 596, 416, 20), true, 5);
  for (const y of [150, 185, 268, 303]) {
    g.fillStyle = "rgba(150,152,156,0.09)"; rrect(g, 48, oy + y, 544, 17, 8); g.fill();
    emboss(g, () => rrect(g, 48, oy + y, 544, 17, 8), true, 3.5);
  }
  for (const x of [120, 250, 390, 520]) {
    g.fillStyle = "rgba(150,152,156,0.07)"; rrect(g, x - 8, oy + 340, 16, 80, 8); g.fill();
    emboss(g, () => rrect(g, x - 8, oy + 340, 16, 80, 8), true, 3.5);
  }
  // faded brick-red label strip
  const lx = 66, ly = oy + 52, lw = 508, lh = 66;
  g.fillStyle = "#80463e"; rrect(g, lx, ly, lw, lh, 5); g.fill();
  g.fillStyle = "rgba(190,178,154,0.85)"; g.textBaseline = "middle"; g.textAlign = "left";
  g.font = "bold 37px Arial Narrow, Arial, sans-serif"; g.fillText("SOCKET SET", lx + 22, ly + lh / 2 + 1);
  g.textAlign = "right"; g.font = "bold 24px Arial Narrow, Arial, sans-serif";
  g.fillText("15 PC  ·  1/2 DRIVE", lx + lw - 22, ly + lh / 2 + 1);
  g.fillRect(lx + 14, ly + 7, lw - 28, 2); g.fillRect(lx + 14, ly + lh - 9, lw - 28, 2);
  // sun fade and wear on the label
  wash(g, lx, ly, lw, lh, (x, y) => [hex("#96786a"), 0.42 * smooth(0.45, 0.8, fbm(x / 70, y / 40)) + 0.12 * fbm(x / 5, y / 5)]);
  wash(g, lx, ly, lw, lh, (x, y) => {
    const e = Math.min(x, lw - x, y, lh - y);
    return [hex("#3a3839"), 0.7 * smooth(9, 0, e + (fbm(x / 9, y / 9) - 0.5) * 14)];
  });
  // dust settled along the hinge edge
  wash(g, 0, oy, 640, 460, (x, y) => [DUST, 0.3 * smooth(400, 456, y + (fbm(x / 30, y / 30) - 0.5) * 40) * (0.4 + fbm(x / 9, y / 9))]);
}

function paintOuter(g) {
  // lid outer face
  material(g, 648, 0, 376, 277, PLASTIC);
  emboss(g, () => rrect(g, 678, 30, 316, 217, 16), true, 3);
  emboss(g, () => rrect(g, 726, 86, 220, 104, 10), false, 2.5);
  wash(g, 648, 0, 376, 277, (x, y) => [DUST, 0.14 * smooth(0.45, 0.75, fbm(x / 80, y / 80))]);
  // front wall (2 px per mm) and the other walls
  material(g, 0, 928, 1024, 96, PLASTIC);
  const Y = (y) => 928 + 96 - 6 - y * 2, X = (x) => (x + 170) * 2;
  for (const x of [-108, 108]) {
    emboss(g, () => rrect(g, X(x - 22), Y(39), 88, 62, 4), false, 3);
    g.fillStyle = "rgba(8,8,10,0.4)"; rrect(g, X(x - 22), Y(39), 88, 14, 3); g.fill();
  }
  // bare scar under the snapped latch
  wash(g, X(86), Y(34), 88, 36, (x, y) => [hex("#646366"), 0.55 * smooth(1, 0.3, Math.hypot((x - 44) / 36, (y - 6) / 24) + (fbm(x / 8, y / 8) - 0.5) * 0.7)]);
  emboss(g, () => { g.beginPath(); g.moveTo(0, Y(6)); g.lineTo(1024, Y(6)); }, true, 2);
  wash(g, 0, 928, 1024, 96, (x, y) => [DUST, 0.26 * smooth(62, 94, y + (fbm(x / 22, y / 22) - 0.5) * 34) * (0.5 + fbm(x / 7, y / 7))]);
  // rim / plain swatch
  material(g, 792, 884, 232, 44, PLASTIC, 0.045, 0.05);
  // the same plastic for the corners, scuffed a little paler
  material(g, 888, 784, 136, 58, PLASTIC, 0.045, 0.05);
  wash(g, 888, 784, 136, 58, (x, y) => [hex("#55544f"), 0.55 * smooth(1.1, 0.2, Math.hypot((x - 68) / 52, (y - 29) / 26) + (fbm(x / 9, y / 9) - 0.5) * 0.9)]);
  // dim broken plastic
  material(g, 952, 846, 72, 34, "#565558", 0.1, 0.1);
}

// socket wall strips: 376 x 80 each, foot at the bottom
function paintSocketSide(g, ry, rust, k) {
  material(g, 648, ry, 376, 80, "#7b7872", 0.045, 0.1);
  // turned steel: soft bands, one groove with a lit lip, rubbed top edge
  const band = (y, h, c) => { g.fillStyle = c; g.fillRect(648, ry + y, 376, h); };
  band(0, 6, "rgba(200,197,188,0.34)");
  band(16, 14, "rgba(30,30,32,0.12)");
  band(52, 3, "rgba(30,28,26,0.55)");
  band(55, 3, "rgba(196,192,182,0.35)");
  wash(g, 648, ry, 376, 80, (x, y) => {
    const n = fbm((x + k * 97) / 21, (y + k * 31) / 17), fine = fbm((x + k * 13) / 5, y / 5);
    if (!rust) return [RUST, 0.12 * smooth(62, 80, y + (n - 0.5) * 30)];
    const edge = (rust === 2 ? 22 : 40) + (n - 0.5) * 46 + (fine - 0.5) * 14;
    const foot = smooth(edge - 12, edge + 14, y);
    const top = smooth(12, 0, y - (n - 0.5) * 16) * 0.75;
    const a = Math.max(foot * (0.78 + 0.25 * fine), top);
    const t = fbm(x / 9 + k, y / 9);
    const c = RUST_D.map((v, i) => t < 0.5 ? v + (RUST[i] - v) * t * 2 : RUST[i] + (RUST_L[i] - RUST[i]) * (t - 0.5) * 2);
    return [c, a * 0.94];
  });
  wash(g, 648, ry, 376, 80, (x, y) => [hex("#2a2725"), 0.34 * smooth(66, 80, y)]);
}

// socket mouth: 96 x 96
function paintSocketTop(g, x0, y0, rust, k) {
  material(g, x0, y0, 96, 96, "#86837c", 0.05, 0.08);
  const c = 48, ring = (r, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(x0 + c, y0 + c, r, 0, TAU); g.stroke(); };
  ring(44, "rgba(205,202,192,0.5)", 7);
  if (rust) wash(g, x0, y0, 96, 96, (x, y) => {
    const n = fbm((x + k * 50) / 14, y / 14);
    return [n < 0.5 ? RUST_D : RUST, smooth(0.3, 0.62, n + (rust === 2 ? 0.1 : 0)) * 0.88];
  });
  // twelve-point mouth
  const star = (r) => { g.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, q = i % 2 ? r * 0.86 : r; g[i ? "lineTo" : "moveTo"](x0 + c + Math.cos(a) * q, y0 + c + Math.sin(a) * q); } g.closePath(); };
  star(33); g.fillStyle = "#2e2c2a"; g.fill();
  g.save(); star(33); g.clip();
  const gr = g.createLinearGradient(0, y0 + 16, 0, y0 + 80);
  gr.addColorStop(0, "rgba(0,0,0,0.45)"); gr.addColorStop(0.55, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(150,142,128,0.5)");
  g.fillStyle = gr; g.fillRect(x0, y0, 96, 96);
  g.restore();
  ring(35, "rgba(200,196,186,0.35)", 3);
}

function paintRatchet(g) {
  // shank: polished a little by use, rust at the neck
  material(g, 648, 626, 376, 60, "#77746e", 0.045, 0.1);
  g.fillStyle = "rgba(205,202,194,0.3)"; g.fillRect(648, 648, 376, 9);
  wash(g, 648, 626, 376, 60, (x, y) => [RUST, 0.7 * smooth(120, 0, x + (fbm(x / 14, y / 14) - 0.5) * 100)]);
  // grip: knurled middle between two plain collars
  material(g, 648, 690, 376, 90, "#6c6a65", 0.05, 0.1);
  g.save(); g.beginPath(); g.rect(648 + 62, 690, 262, 90); g.clip();
  g.fillStyle = "rgba(30,30,30,0.28)"; g.fillRect(648, 690, 376, 90);
  g.lineWidth = 2;
  for (let i = -100; i < 400; i += 9) for (const s of [1, -1]) {
    g.strokeStyle = s > 0 ? "rgba(188,184,174,0.34)" : "rgba(24,22,20,0.45)";
    g.beginPath(); g.moveTo(648 + i, 690); g.lineTo(648 + i + s * 62, 780); g.stroke();
  }
  g.restore();
  for (const x of [56, 324]) { g.fillStyle = "rgba(25,24,22,0.55)"; g.fillRect(648 + x, 690, 4, 90); g.fillStyle = "rgba(205,200,190,0.4)"; g.fillRect(648 + x + 4, 690, 3, 90); }
  wash(g, 648, 690, 376, 90, (x, y) => [hex("#423a32"), 0.4 * smooth(0.4, 0.75, fbm(x / 45, y / 30))]);
  // head face
  material(g, 648, 784, 140, 140, "#7a7771", 0.05, 0.09);
  const cx = 718, cy = 854, ring = (r, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke(); };
  wash(g, 648, 784, 140, 140, (x, y) => [RUST, 0.55 * smooth(0.55, 1, Math.hypot(x - 70, y - 70) / 66 + (fbm(x / 15, y / 15) - 0.5) * 0.8)]);
  ring(64, "rgba(200,196,186,0.4)", 6);
  ring(36, "rgba(28,26,24,0.6)", 5); ring(40, "rgba(200,196,186,0.3)", 2);
  for (const a of [0.0, Math.PI]) {
    const x = cx + Math.cos(a) * 50, y = cy + Math.sin(a) * 50;
    g.fillStyle = "#35322f"; g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill();
  }
  g.fillStyle = "rgba(30,28,26,0.8)"; g.font = "bold 17px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("1/2 DR", cx, cy + 51);
  // selector lever steel
  material(g, 792, 784, 96, 96, "#85827b", 0.05, 0.08);
  g.strokeStyle = "rgba(30,28,26,0.5)"; g.lineWidth = 4;
  for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(822, 832 + i * 11); g.lineTo(858, 832 + i * 11); g.stroke(); }
}

function makeTexture() {
  seed = 7;
  const c = document.createElement("canvas");
  c.width = c.height = 1024;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.fillStyle = PLASTIC; g.fillRect(0, 0, 1024, 1024);
  paintTray(g);
  paintLid(g);
  paintOuter(g);
  paintSocketSide(g, 280, 0, 1);
  paintSocketSide(g, 364, 1, 2);
  paintSocketSide(g, 448, 2, 5);
  paintSocketTop(g, 648, 532, 0, 1);
  paintSocketTop(g, 748, 532, 1, 2);
  paintSocketTop(g, 848, 532, 2, 3);
  paintRatchet(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------- geometry ----------
const uvp = (px, py) => [px / 1024, 1 - py / 1024];

class Mesher {
  constructor() { this.p = []; this.n = []; this.t = []; }
  tri(a, b, c, ua, ub, uc, na, nb, nc) {
    if (!na) na = nb = nc = V(0, 0, 0).subVectors(b, a).cross(V(0, 0, 0).subVectors(c, a)).normalize();
    for (const [v, u, n] of [[a, ua, na], [b, ub, nb], [c, uc, nc]]) {
      this.p.push(v.x, v.y, v.z); this.n.push(n.x, n.y, n.z); this.t.push(...u);
    }
  }
  quad(a, b, c, d, ua, ub, uc, ud, na, nb, nc, nd) {
    this.tri(a, b, c, ua, ub, uc, na, nb, nc);
    this.tri(a, c, d, ua, uc, ud, na, nc, nd);
  }
  // convex face, uv from a function of the point
  face(pts, uv) { for (let i = 1; i < pts.length - 1; i++) this.tri(pts[0], pts[i], pts[i + 1], uv(pts[0]), uv(pts[i]), uv(pts[i + 1])); }
  // map every point added after "from" through a matrix
  apply(m, from = 0) {
    const nm = new THREE.Matrix3().getNormalMatrix(m), v = V(0, 0, 0);
    for (let i = from; i < this.p.length; i += 3) {
      v.fromArray(this.p, i).applyMatrix4(m).toArray(this.p, i);
      v.fromArray(this.n, i).applyMatrix3(nm).normalize().toArray(this.n, i);
    }
  }
  mesh(mat, name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    return m;
  }
}

// plan outline with cut corners, anticlockwise seen from above
function outline(w, d, c, y) {
  const x = w / 2, z = d / 2;
  return [[x, z - c], [x, -z + c], [x - c, -z], [-x + c, -z], [-x, -z + c], [-x, z - c], [-x + c, z], [x - c, z]].map(([a, b]) => V(a, y, b));
}

// an open moulded tray: walls, rim, inner walls, floor, underside
function shell(m, h, floor, floorUV, underUV, wallUV) {
  const lo = outline(W, D, 16, 0), top = outline(W, D, 16, h);
  const rim = outline(320, 230, 8, h), inner = outline(320, 230, 8, floor);
  // rim: u runs along each edge, v across the bevel and lip
  const lip = (i, end, v) => i % 2 ? uvp(904 + end * 104, 796 + v * 34) : uvp(804 + end * 208, 892 + v * 28);
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    m.quad(lo[i], lo[j], top[j], top[i], wallUV(lo[i], i), wallUV(lo[j], i), wallUV(top[j], i), wallUV(top[i], i));
    m.quad(top[i], top[j], rim[j], rim[i], lip(i, 0, 0), lip(i, 1, 0), lip(i, 1, 1), lip(i, 0, 1));
    const iu = (p, q) => uvp(806 + q * 204, 889 + (h - p.y) * 0.8);
    m.quad(rim[i], rim[j], inner[j], inner[i], iu(rim[i], 0), iu(rim[j], 1), iu(inner[j], 1), iu(inner[i], 0));
  }
  m.face(inner, floorUV);
  m.face([...lo].reverse(), underUV);
}

function wallUV(p, i) {
  if (i === 6) return uvp((p.x + 170) * 2, 928 + 90 - p.y * 2); // front
  const s = (i === 0 || i === 4) ? p.z + 125 : p.x + 170;
  return uvp(684 + s * 0.98, 928 + 90 - p.y * 2);
}

// box from 8 corners: bottom four then top four, each anticlockwise from above; skip lists faces
function hexa(m, c, uv, skip = []) {
  const f = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];
  f.forEach((q, k) => { if (!skip.includes(k)) m.face(q.map((i) => c[i]), uv); });
}
function box(m, x0, x1, y0, y1, z0, z1, uv, skip) {
  hexa(m, [V(x0, y0, z1), V(x1, y0, z1), V(x1, y0, z0), V(x0, y0, z0), V(x0, y1, z1), V(x1, y1, z1), V(x1, y1, z0), V(x0, y1, z0)], uv, skip);
}
const plasticUV = (p) => uvp(800 + ((p.x + 170) % 210), 892 + ((p.y + p.z * 0.4 + 200) % 26));
const brokenUV = (p) => uvp(958 + Math.abs(p.x % 56), 850 + Math.abs(p.y % 26));

// short hinge barrel along x
function barrel(m, x0, x1, y, z, r, capA, capB) {
  const n = 5, P = (x, i) => { const a = i / n * TAU; return V(x, y + Math.sin(a) * r, z + Math.cos(a) * r); };
  const N = (i) => { const a = i / n * TAU; return V(0, Math.sin(a), Math.cos(a)); };
  for (let i = 0; i < n; i++) {
    const a = P(x0, i), b = P(x1, i), c = P(x1, i + 1), d = P(x0, i + 1);
    m.quad(a, b, c, d, plasticUV(a), plasticUV(b), plasticUV(c), plasticUV(d), N(i), N(i), N(i + 1), N(i + 1));
  }
  const ring = (x) => Array.from({ length: n }, (_, i) => P(x, i));
  if (capA) m.face(ring(x0), capA);
  if (capB) m.face(ring(x1).reverse(), capB);
}

// torn end of a barrel: uneven points round its mouth
function snap(m, x, y, z, r) {
  const e = Array.from({ length: 5 }, (_, i) => { const a = i / 5 * TAU; return V(x, y + Math.sin(a) * r, z + Math.cos(a) * r); });
  const t = [7, 1, 4, 0, 3].map((o, i) => { const a = (i + 0.5) / 5 * TAU; return V(x + o, y + Math.sin(a) * r * 0.5, z + Math.cos(a) * r * 0.5); });
  for (let i = 0; i < 5; i++) {
    const j = (i + 1) % 5;
    m.face([e[i], e[j], t[i]], brokenUV);
    m.face([t[i], e[j], t[j]], brokenUV);
  }
  m.face(t, brokenUV);
}

function socket(m, s, k) {
  const n = s.r < 12.4 ? 8 : 10;
  const ry = [280, 364, 448][s.rust], tx = [648, 748, 848][s.rust];
  const phase = k * 1.7, y0 = FLOOR, y1 = FLOOR + s.h;
  const P = (i, y) => { const a = i / n * TAU + phase; return V(s.x + Math.cos(a) * s.r, y, s.z - Math.sin(a) * s.r); };
  const N = (i) => { const a = i / n * TAU + phase; return V(Math.cos(a), 0, -Math.sin(a)); };
  for (let i = 0; i < n; i++) {
    const u0 = 648 + i / n * 376, u1 = 648 + (i + 1) / n * 376;
    m.quad(P(i, y0), P(i + 1, y0), P(i + 1, y1), P(i, y1), uvp(u0, ry + 79), uvp(u1, ry + 79), uvp(u1, ry + 1), uvp(u0, ry + 1),
      N(i), N(i + 1), N(i + 1), N(i));
  }
  m.face(Array.from({ length: n }, (_, i) => P(i, y1)), (p) => uvp(tx + 48 + (p.x - s.x) / s.r * 47, 532 + 48 + (p.z - s.z) / s.r * 47));
}

function ratchet(m) {
  const { x: hx, z: hz, r } = HEAD, n = 12;
  const ring = (rr, y) => Array.from({ length: n }, (_, i) => { const a = (i + 0.5) / n * TAU; return V(hx + Math.cos(a) * rr, y, hz - Math.sin(a) * rr); });
  const lo = ring(r, FLOOR), mid = ring(r, FLOOR + 16), top = ring(r - 3, FLOOR + 19);
  const face = (p) => uvp(718 + (p.x - hx) / r * 68, 854 + (p.z - hz) / r * 68);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const nn = (k) => V(lo[k].x - hx, 0, lo[k].z - hz).normalize();
    const u0 = 660 + i / n * 340, u1 = 660 + (i + 1) / n * 340;
    m.quad(lo[i], lo[j], mid[j], mid[i], uvp(u0, 680), uvp(u1, 680), uvp(u1, 630), uvp(u0, 630), nn(i), nn(j), nn(j), nn(i));
    m.quad(mid[i], mid[j], top[j], top[i], face(mid[i]), face(mid[j]), face(top[j]), face(top[i]));
  }
  m.face(top, face);

  // selector: a thumb tab on the face
  const from = m.p.length;
  hexa(m, [V(-9, 0, 6), V(15, 0, 4), V(15, 0, -4), V(-9, 0, -6), V(-8, 6, 4.5), V(13, 4, 3), V(13, 4, -3), V(-8, 6, -4.5)], (p) => uvp(840 + p.x * 3, 832 + p.z * 3), [0]);
  m.apply(new THREE.Matrix4().makeTranslation(hx, FLOOR + 19, hz).multiply(new THREE.Matrix4().makeRotationY(-0.55)), from);

  // forged shank, flat with cut edges
  const sec = (x, w, h) => [[h * 0.3, w], [h * 0.8, -w * 0.45], [-h * 0.3, -w], [-h * 0.8, w * 0.45]]
    .map(([y, z]) => V(x, FLOOR + 11 + y, hz + z));
  const a = sec(hx + r - 3, 11.5, 9), c = sec(-12, 8, 7.5);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    m.quad(a[i], c[i], c[j], a[j], uvp(652, 630 + i * 9), uvp(1020, 630 + i * 9), uvp(1020, 639 + i * 9), uvp(652, 639 + i * 9));
  }

  // grip: a swelling oval
  const g = 8, rings = [[-14, 9, 8], [-1, 14, 12], [106, 15.5, 12.8], [125, 11.5, 9.5]];
  const P = (q, i) => { const t = i / g * TAU; return V(rings[q][0], FLOOR + 12.5 + Math.sin(t) * rings[q][2], hz + Math.cos(t) * rings[q][1]); };
  const N = (q, i) => { const t = i / g * TAU, sl = q === 0 ? -0.6 : q === 3 ? 0.6 : 0; return V(sl, Math.sin(t) / rings[q][2], Math.cos(t) / rings[q][1]).multiply(V(1, 12, 12)).normalize(); };
  const U = (q) => 648 + (rings[q][0] + 14) / 139 * 376;
  for (let q = 0; q < rings.length - 1; q++) for (let i = 0; i < g; i++) {
    const v0 = 690 + i / g * 90, v1 = 690 + (i + 1) / g * 90;
    m.quad(P(q, i), P(q + 1, i), P(q + 1, i + 1), P(q, i + 1), uvp(U(q), v0), uvp(U(q + 1), v0), uvp(U(q + 1), v1), uvp(U(q), v1),
      N(q, i), N(q + 1, i), N(q + 1, i + 1), N(q, i + 1));
  }
  m.face(Array.from({ length: g }, (_, i) => P(3, i)).reverse(), (p) => uvp(668 + (p.z - hz), 735 + (p.y - FLOOR - 12)));
}

function carryGrip(m) {
  const y0 = 11, y1 = 27;
  const out = [[-62, 124], [-60, 139], [-48, 149], [48, 149], [60, 139], [62, 124]];
  const inn = [[-44, 124], [-42, 132], [42, 132], [44, 124]];
  const P = ([x, z], y) => V(x, y, z);
  const wall = (a, b) => { const q = [P(a, y0), P(b, y0), P(b, y1), P(a, y1)]; m.face(q, plasticUV); };
  for (let i = 0; i < 5; i++) wall(out[i], out[i + 1]);
  for (let i = 3; i > 0; i--) wall(inn[i], inn[i - 1]);
  const [a, b, c, d, e, f] = out, [p, q, r, s] = inn;
  const tris = [[a, b, p], [p, b, q], [b, c, q], [c, d, q], [q, d, r], [d, e, r], [r, e, s], [e, f, s]];
  for (const t of tris) { m.face(t.map((v) => P(v, y1)), plasticUV); m.face([...t].reverse().map((v) => P(v, y0)), plasticUV); }
}

function latches(m) {
  // the sound latch hangs open, swung a little out from its pivot
  const from = m.p.length;
  box(m, -18, 18, -31, 0, 0, 6, plasticUV);
  m.apply(new THREE.Matrix4().makeTranslation(-108, 35, 128).multiply(new THREE.Matrix4().makeRotationX(-0.2)), from);
  // the snapped one: a ragged stub
  const top = 39, z0 = 124.5, z1 = 132;
  const edge = [[90, 29], [97, 34], [105, 23], [114, 33], [126, 27]];
  for (let i = 0; i < edge.length - 1; i++) {
    const [xa, ya] = edge[i], [xb, yb] = edge[i + 1];
    m.face([V(xa, ya, z1), V(xb, yb, z1), V(xb, top, z1), V(xa, top, z1)], plasticUV);
    m.face([V(xa, ya, z0), V(xb, yb, z0), V(xb, yb, z1), V(xa, ya, z1)], brokenUV);
  }
  m.face([V(90, 29, z0), V(90, 29, z1), V(90, top, z1), V(90, top, z0)], plasticUV);
  m.face([V(126, 27, z1), V(126, 27, z0), V(126, top, z0), V(126, top, z1)], plasticUV);
}

export default function make() {
  const map = makeTexture();
  const plastic = new THREE.MeshStandardMaterial({ map, roughness: 0.74, metalness: 0, name: "plastic" });
  const steel = new THREE.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0.42, name: "steel" });

  const floorUV = (dy) => (p) => uvp((p.x + 160) * 2, (p.z + 115) * 2 + dy);

  const base = new Mesher();
  shell(base, BASE_H, FLOOR, floorUV(0), (p) => uvp(652 + (p.x + 170), 8 + (p.z + 125)), wallUV);
  carryGrip(base);
  latches(base);
  barrel(base, -122, -74, 39, -129, 5.5, plasticUV, plasticUV);   // sound hinge
  barrel(base, 74, 88, 39, -129, 5.5, brokenUV, null);             // broken one: a snapped stub
  snap(base, 88, 39, -129, 5.5);

  const lid = new Mesher();
  shell(lid, LID_H, LID_IN, floorUV(464), (p) => uvp(648 + (p.x + 170) * 1.105, 1 + (p.z + 125) * 1.1),
    (p, i) => wallUV(p, i === 6 ? 2 : i));
  // turn it over so it closes onto the case, hinge edge at z = 0
  lid.apply(new THREE.Matrix4().makeTranslation(0, LID_H, D / 2).multiply(new THREE.Matrix4().makeRotationX(Math.PI)));
  // swing open, then let the side with the broken hinge sag and fall back
  const hinge = V(0, BASE_H, -D / 2), pivot = V(-98, BASE_H, -D / 2 - 2);
  const n = V(0, -Math.cos(OPEN), Math.sin(OPEN)).normalize();
  const T = (v) => new THREE.Matrix4().makeTranslation(v.x, v.y, v.z);
  const sag = T(pivot)
    .multiply(new THREE.Matrix4().makeRotationY(0.25))
    .multiply(new THREE.Matrix4().makeRotationAxis(n, -0.11))
    .multiply(T(pivot.clone().negate()));
  lid.apply(sag.multiply(T(hinge)).multiply(new THREE.Matrix4().makeRotationX(-OPEN)));

  const socks = new Mesher();
  SOCKETS.forEach((s, k) => { if (!s.gone) socket(socks, s, k); });
  const rat = new Mesher();
  ratchet(rat);

  const meshes = [base.mesh(plastic, "case"), lid.mesh(plastic, "lid"), socks.mesh(steel, "sockets"), rat.mesh(steel, "ratchet")];
  const box3 = new THREE.Box3();
  for (const me of meshes) { me.geometry.computeBoundingBox(); box3.union(me.geometry.boundingBox); }
  const mid = box3.getCenter(V(0, 0, 0));
  const group = new THREE.Group();
  group.name = "socket set";
  for (const me of meshes) {
    me.geometry.translate(-mid.x, 0, -mid.z);
    me.geometry.scale(0.001, 0.001, 0.001);
    me.castShadow = me.receiveShadow = true;
    group.add(me);
  }
  return group;
}
