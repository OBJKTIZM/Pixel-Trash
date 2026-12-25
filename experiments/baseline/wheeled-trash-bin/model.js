// Baseline of the wheeled trash bin, from experiments/scout/wheeled-trash-bin (766 triangles).
// The detailed shape is built first, as before (it also settles the lean), and the baseline takes its corners,
// texture places and shading from it (on the flat front and sides the picture is laid more evenly, see make).
// Same paint, plus the two wheel faces cut out of their squares.
import * as THREE from "three";

// ---------------------------------------------------------------- atlas layout
const TEX = 1024;
const RC = {
  body: [0, 0, 1024, 448],
  lidTop: [0, 448, 352, 384],
  lidUnder: [352, 448, 256, 384],
  inner: [608, 448, 416, 256],
  floor: [608, 704, 160, 128],
  tire: [768, 704, 256, 64],
  hub: [768, 768, 64, 64],
  lip: [0, 832, 1024, 64],
  skirt: [0, 896, 1024, 64],
  handle: [0, 960, 512, 64],
  steel: [512, 960, 512, 64],
};
function UV(rc, s, t, wrap) {
  const px = wrap ? 0 : 1.5;
  if (wrap) s = 1 - s; // rings run right to left seen from the front, so flip to read left to right
  return [(rc[0] + px + s * (rc[2] - 2 * px)) / TEX, 1 - (rc[1] + 1.5 + (1 - t) * (rc[3] - 3)) / TEX];
}

// ---------------------------------------------------------------- tiny geometry builder
class G {
  constructor() { this.p = []; this.uv = []; this.idx = []; this.seams = []; }
  v(x, y, z, uv) { this.p.push(x, y, z); this.uv.push(uv[0], uv[1]); return this.p.length / 3 - 1; }
  tri(a, b, c) { this.idx.push(a, b, c); }
  quad(a, b, c, d) { this.idx.push(a, b, c, a, c, d); }
  mark() { return this.p.length / 3; }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    const n = g.getAttribute("normal");
    for (const [a, b] of this.seams) {
      const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b);
      const l = Math.hypot(x, y, z) || 1;
      n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l);
    }
    return g;
  }
}

// rounded-rectangle ring, 16 points, starts at the back-right corner, goes round to the front
function ringBase(d) {
  const { a, zb, zf, r } = d;
  const cs = [[a - r, zb + r, -90], [a - r, zf - r, 0], [-a + r, zf - r, 90], [-a + r, zb + r, 180]];
  const pts = [];
  for (const [cx, cz, st] of cs) for (let j = 0; j < 4; j++) {
    const ph = (st + j * 30) * Math.PI / 180;
    pts.push({ x: cx + r * Math.cos(ph), z: cz + r * Math.sin(ph), nx: Math.cos(ph), nz: Math.sin(ph) });
  }
  const cum = [0];
  for (let i = 1; i <= 16; i++) {
    const p = pts[i % 16], q = pts[i - 1];
    cum.push(cum[i - 1] + Math.hypot(p.x - q.x, p.z - q.z));
  }
  return { pts, u: cum.map((c) => c / cum[16]) };
}
// a ring of 17 vertices (seam duplicated). uvf(i, ringU, x, z) gives the uv.
function addRing(g, d, y, uvf, opt = {}) {
  const { pts, u } = ringBase(d);
  const row = [];
  for (let i = 0; i <= 16; i++) {
    const k = i % 16, p = pts[k];
    const inw = opt.inward ? opt.inward(k) : 0;
    const dy = opt.dy ? opt.dy(k) : 0;
    const x = p.x - p.nx * inw, z = p.z - p.nz * inw;
    row.push(g.v(x, y + dy, z, uvf(i, u[i], x, z)));
  }
  g.seams.push([row[0], row[16]]);
  return row;
}
function loft(g, rows) {
  for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < 16; i++) {
    const a = rows[r][i], b = rows[r][i + 1], c = rows[r + 1][i], d = rows[r + 1][i + 1];
    g.tri(a, c, b); g.tri(b, c, d);
  }
}
function fan(g, row, c, up) {
  for (let i = 0; i < 16; i++) up ? g.tri(row[i], c, row[i + 1]) : g.tri(row[i], row[i + 1], c);
}
function box(g, x0, x1, y0, y1, z0, z1, rc, s0 = 0, s1 = 1, t0 = 0, t1 = 1) {
  const F = [
    [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]],
    [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]],
    [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]],
    [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]],
    [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]],
    [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]],
  ];
  const uvs = [[s0, t0], [s1, t0], [s1, t1], [s0, t1]];
  for (const f of F) {
    const ids = f.map((p, i) => g.v(p[0], p[1], p[2], UV(rc, uvs[i][0], uvs[i][1])));
    g.quad(ids[0], ids[1], ids[2], ids[3]);
  }
}
function tube(g, p0, p1, r, n, rc, caps, s0 = 0, s1 = 1) {
  const ax = new THREE.Vector3(...p1).sub(new THREE.Vector3(...p0));
  const len = ax.length(); ax.normalize();
  const up = Math.abs(ax.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const e1 = new THREE.Vector3().crossVectors(ax, up).normalize();
  const e2 = new THREE.Vector3().crossVectors(ax, e1).normalize();
  const rows = [];
  for (const [pt, s] of [[p0, s0], [p1, s1]]) {
    const row = [];
    for (let i = 0; i <= n; i++) {
      const a = (i % n) / n * Math.PI * 2;
      const o = e1.clone().multiplyScalar(Math.cos(a) * r).add(e2.clone().multiplyScalar(Math.sin(a) * r));
      row.push(g.v(pt[0] + o.x, pt[1] + o.y, pt[2] + o.z, UV(rc, s, i / n)));
    }
    g.seams.push([row[0], row[n]]);
    rows.push(row);
  }
  for (let i = 0; i < n; i++) {
    g.tri(rows[0][i], rows[1][i], rows[0][i + 1]); g.tri(rows[0][i + 1], rows[1][i], rows[1][i + 1]);
  }
  if (caps) for (let k = 0; k < 2; k++) {
    if (!caps[k]) continue;
    const pt = k ? p1 : p0;
    const c = g.v(pt[0], pt[1], pt[2], UV(rc, k ? s1 : s0, 0.5));
    const ring = [];
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2;
      const o = e1.clone().multiplyScalar(Math.cos(a) * r).add(e2.clone().multiplyScalar(Math.sin(a) * r));
      ring.push(g.v(pt[0] + o.x, pt[1] + o.y, pt[2] + o.z, UV(rc, k ? s1 : s0, 0.5)));
    }
    for (let i = 0; i < n; i++) g.tri(ring[i], ring[(i + 1) % n], c);
  }
}
// wheel, axis along x. sg = -1 for a wheel on the left (outer face towards -x)
function wheel(g, cx, cy, cz, sg) {
  const N = 12, R = 0.125;
  const ring = (r, xo, uvf) => {
    const row = [];
    for (let i = 0; i <= N; i++) {
      const a = (i % N) / N * Math.PI * 2;
      const ry = Math.cos(a) * r, rz = Math.sin(a) * r;
      row.push(g.v(cx + sg * xo, cy + ry, cz + rz, uvf(i, ry, rz)));
    }
    return row;
  };
  const disc = (i, ry, rz) => UV(RC.hub, 0.5 + ry / (2 * R), 0.5 + rz / (2 * R));
  const hubC = g.v(cx + sg * 0.026, cy, cz, UV(RC.hub, 0.5, 0.5));
  const o1 = ring(0.05, 0.022, disc), o2 = ring(R, 0.014, disc);
  const band = (A, B) => { for (let i = 0; i < N; i++) { g.tri(A[i], B[i], A[i + 1]); g.tri(A[i + 1], B[i], B[i + 1]); } };
  for (let i = 0; i < N; i++) g.tri(o1[i], o1[i + 1], hubC);
  band(o1, o2);
  const t1 = ring(R, 0.014, (i) => UV(RC.tire, i / N, 0.85)), t2 = ring(R, -0.014, (i) => UV(RC.tire, i / N, 0.15));
  band(t1, t2);
  const i1 = ring(R, -0.014, disc), i2 = ring(0.05, -0.022, disc);
  band(i1, i2);
}

// ---------------------------------------------------------------- shape
const lerp = (a, b, t) => a + (b - a) * t;
const KEYS = [ // y, half width, back z, front z
  [0.00, 0.205, -0.238, 0.255],
  [0.03, 0.218, -0.250, 0.268],
  [0.25, 0.243, -0.282, 0.300],
  [0.55, 0.262, -0.308, 0.330],
  [0.80, 0.277, -0.326, 0.350],
  [0.94, 0.286, -0.334, 0.360],
];
function dimsAt(y) {
  for (let i = 0; i < KEYS.length - 1; i++) {
    const A = KEYS[i], B = KEYS[i + 1];
    if (y <= B[0] + 1e-6) { const t = (y - A[0]) / (B[0] - A[0]); return { a: lerp(A[1], B[1], t), zb: lerp(A[2], B[2], t), zf: lerp(A[3], B[3], t), r: 0.075 }; }
  }
  const L = KEYS[KEYS.length - 1]; return { a: L[1], zb: L[2], zf: L[3], r: 0.075 };
}
const grow = (d, k, r) => ({ a: d.a + k, zb: d.zb - k, zf: d.zf + k, r: r ?? d.r + k });
const dentW = [0, 0, 0, 0, 0, 0, 0, 0, 0.3, 1, 1, 0.3, 0, 0, 0, 0];
const dentIn = (y) => (i) => 0.06 * Math.exp(-Math.pow((y - 0.33) / 0.2, 2)) * dentW[i];
const crushW = [0, 0, 0, 0, 0, 0, 0, 0, 0.5, 1, 1, 0.5, 0, 0, 0, 0];
const crush = { inward: (i) => 0.03 * crushW[i], dy: (i) => -0.042 * crushW[i] };

const REF = ringBase(dimsAt(0.55)).u;
const U_FRONT = (REF[7] + REF[8]) / 2, U_RIGHT = (REF[3] + REF[4]) / 2, U_LEFT = (REF[11] + REF[12]) / 2;
const U_CORN = [(REF[1] + REF[2]) / 2, (REF[5] + REF[6]) / 2, (REF[9] + REF[10]) / 2, (REF[13] + REF[14]) / 2];
const BODY_TOP = 0.94;
const HINGE = { y: 1.03, z: -0.372 };
const LIPG = grow(dimsAt(BODY_TOP), 0.03, 0.105);
const LID_W = { a: 0.325, zb: 0.0, zf: 0.772, r: 0.11 };

// ---------------------------------------------------------------- texture painting
function rng(seed) { let a = seed; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let rnd = rng(7);
const rr = (a, b) => a + (b - a) * rnd();
const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
function inRect(ctx, rc, fn) { ctx.save(); ctx.beginPath(); ctx.rect(rc[0], rc[1], rc[2], rc[3]); ctx.clip(); ctx.translate(rc[0], rc[1]); fn(rc[2], rc[3]); ctx.restore(); }
function blot(ctx, cx, cy, rad, col, a, sy = 1, wrapW = 0) {
  const one = (x) => {
    ctx.save(); ctx.translate(x, cy); ctx.scale(1, sy);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rad);
    g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0));
    ctx.fillStyle = g; ctx.fillRect(-rad, -rad, rad * 2, rad * 2); ctx.restore();
  };
  one(cx);
  if (wrapW) { if (cx < rad) one(cx + wrapW); if (cx > wrapW - rad) one(cx - wrapW); }
}
function grain(ctx, w, h, n, lo, hi, amax = 0.22) {
  for (let i = 0; i < n; i++) {
    const q = rnd(), s = q < 0.55 ? 1 : q < 0.82 ? 2 : q < 0.95 ? 3 : 4, c = rnd() < 0.5 ? lo : hi;
    ctx.fillStyle = rgba(c, 0.04 + rnd() * amax * 0.7);
    ctx.fillRect(rnd() * w, rnd() * h, s, rnd() < 0.3 ? s * 2 : s);
  }
}
function streak(ctx, x, y, w, len, col, a) {
  const g = ctx.createLinearGradient(0, y, 0, y + len);
  g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y);
  ctx.lineTo(x + w * 0.55 + rr(-1, 1), y + len); ctx.lineTo(x + w * 0.4, y + len); ctx.closePath(); ctx.fill();
}
function scratch(ctx, x, y, len, ang, col, a, lw = 1) {
  ctx.strokeStyle = rgba(col, a); ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len); ctx.stroke();
}
function crack(ctx, x, y, ang, len, col, lw = 1.4, branch = 2) {
  ctx.strokeStyle = rgba(col, 0.9); ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x, y);
  let px = x, py = y;
  for (let i = 0; i < len; i += 4) {
    ang += rr(-0.5, 0.5); px += Math.cos(ang) * 4; py += Math.sin(ang) * 4; ctx.lineTo(px, py);
    if (branch > 0 && rnd() < 0.06) { ctx.stroke(); crack(ctx, px, py, ang + rr(-1.2, 1.2), len * 0.4, col, lw * 0.7, branch - 1); ctx.beginPath(); ctx.moveTo(px, py); }
  }
  ctx.stroke();
}
function blobPoly(ctx, cx, cy, rad) {
  const n = 6 + (rnd() * 3 | 0); ctx.beginPath();
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, r = rad * rr(0.5, 1.2); const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.8; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.closePath(); ctx.fill();
}

const G_TOP = [118, 140, 110], G_MID = [86, 110, 82], G_LOW = [58, 74, 56], G_BOT = [42, 52, 40];
const CHALK = [198, 208, 190], DIRT = [54, 44, 32], BLK = [22, 24, 20], PALE = [182, 190, 170];

function paintBody(ctx) {
  inRect(ctx, RC.body, (w, h) => {
    const Y = (m) => (1 - m / BODY_TOP) * h, X = (u) => (1 - u) * w;
    // 1 base, faded: paler on top and on the front, darker low
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, rgba(G_TOP, 1)); g.addColorStop(0.4, rgba(G_MID, 1)); g.addColorStop(0.72, rgba(G_LOW, 1)); g.addColorStop(1, rgba(G_BOT, 1));
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    blot(ctx, X(U_FRONT), Y(0.65), 150, [150, 170, 140], 0.28, 1.4, w);
    blot(ctx, X(U_RIGHT), Y(0.5), 110, [140, 160, 130], 0.16, 1.5, w);
    for (let i = 0; i < 110; i++) blot(ctx, rr(0, w), rr(0, h), rr(25, 110), rnd() < 0.5 ? CHALK : BLK, rr(0.08, 0.22), rr(0.5, 1.4), w);
    for (let i = 0; i < 26; i++) { const x = rr(0, w), ww = rr(14, 40); const gv = ctx.createLinearGradient(0, 0, 0, h); gv.addColorStop(0, rgba(DIRT, rr(0.1, 0.2))); gv.addColorStop(0.8, rgba(DIRT, 0)); ctx.fillStyle = gv; ctx.fillRect(x, 0, ww, rr(0.5, 1) * h); }
    // moulded features, painted with light and shadow
    const fx = X(U_FRONT), fw = 0.14 * 487;
    ctx.fillStyle = rgba(BLK, 0.12); ctx.fillRect(fx - fw, Y(0.74), fw * 2, Y(0.34) - Y(0.74));
    ctx.strokeStyle = rgba(CHALK, 0.28); ctx.lineWidth = 2; ctx.strokeRect(fx - fw - 2, Y(0.74) - 2, fw * 2, Y(0.34) - Y(0.74));
    ctx.strokeStyle = rgba(BLK, 0.45); ctx.lineWidth = 2; ctx.strokeRect(fx - fw, Y(0.74), fw * 2, Y(0.34) - Y(0.74));
    for (const m of [0.84, 0.18]) {
      ctx.fillStyle = rgba(BLK, 0.4); ctx.fillRect(0, Y(m), w, 3);
      ctx.fillStyle = rgba(CHALK, 0.28); ctx.fillRect(0, Y(m) + 3, w, 2);
    }
    for (const uc of [U_RIGHT, U_LEFT]) for (let k = -3; k <= 3; k++) {
      const x = X(uc) + k * 26; ctx.fillStyle = rgba(BLK, 0.22); ctx.fillRect(x, Y(0.8), 3, Y(0.12) - Y(0.8));
      ctx.fillStyle = rgba(CHALK, 0.18); ctx.fillRect(x + 3, Y(0.8), 2, Y(0.12) - Y(0.8));
    }
    // 7 print: house number, flaking away
    const pc = document.createElement("canvas"); pc.width = w; pc.height = h; const p = pc.getContext("2d");
    p.font = "bold 104px Arial, Helvetica, sans-serif"; p.textAlign = "center"; p.textBaseline = "middle";
    p.fillStyle = "rgb(226,222,200)"; p.fillText("42", fx, Y(0.46));
    p.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 170; i++) { p.fillStyle = rgba([0, 0, 0], rr(0.5, 1)); blobPoly(p, fx + rr(-72, 72), Y(0.46) + rr(-52, 52), rr(1.5, 6)); }
    for (let i = 0; i < 22; i++) scratch(p, fx + rr(-70, 70), Y(0.46) + rr(-50, 50), rr(8, 22), rr(0, 6.28), [0, 0, 0], 0.9, rr(1, 2));
    ctx.globalAlpha = 0.9; ctx.drawImage(pc, 0, 0); ctx.globalAlpha = 1;
    ctx.fillStyle = rgba(BLK, 0.12); ctx.font = "bold 104px Arial, Helvetica, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("42", fx + 2, Y(0.46) + 2);
    // sticker label, yellowed, torn and peeling
    const lx = fx - 48, ly = Y(0.81), lw = 118, lh = 58;
    const sc = document.createElement("canvas"); sc.width = lw; sc.height = lh; const q = sc.getContext("2d");
    q.fillStyle = "rgb(204,194,158)"; q.fillRect(0, 0, lw, lh);
    blot(q, lw * 0.5, lh * 0.5, 70, [128, 92, 40], 0.45);
    for (let i = 0; i < 12; i++) blot(q, rr(0, lw), rr(0, lh), rr(6, 18), [90, 70, 40], rr(0.2, 0.45));
    q.fillStyle = "rgba(60,50,30,0.5)"; q.font = "bold 30px Arial, sans-serif"; q.textBaseline = "top"; q.textAlign = "left"; q.fillText("TUE", 8, 6);
    q.fillRect(8, 42, 70, 3); q.fillRect(8, 49, 44, 3);
    q.globalCompositeOperation = "destination-out"; q.fillStyle = "#000";
    q.beginPath(); q.moveTo(lw, lh * 0.35); q.lineTo(lw * 0.82, lh * 0.55); q.lineTo(lw * 0.9, lh * 0.7); q.lineTo(lw * 0.66, lh); q.lineTo(lw, lh); q.fill();
    for (let i = 0; i < 40; i++) blobPoly(q, rr(0, lw), rr(0, lh), rr(1, 5));
    q.globalCompositeOperation = "source-over";
    q.strokeStyle = "rgba(236,230,206,0.6)"; q.lineWidth = 2; q.beginPath(); q.moveTo(lw * 0.82, lh * 0.55); q.lineTo(lw * 0.9, lh * 0.7); q.lineTo(lw * 0.66, lh); q.stroke();
    for (let i = 0; i < 700; i++) { q.fillStyle = rgba(rnd() < 0.5 ? [30, 24, 14] : [235, 230, 210], rr(0.05, 0.2)); q.fillRect(rr(0, lw), rr(0, lh), 1 + (rnd() * 2 | 0), 1); }
    ctx.save(); ctx.translate(lx, ly); ctx.rotate(-0.03); ctx.drawImage(sc, 0, 0);
    ctx.restore();
    // graffiti tag, faded, on the right side
    ctx.strokeStyle = rgba([20, 20, 24], 0.5); ctx.lineWidth = 7; ctx.lineCap = "round";
    ctx.beginPath(); let tx = X(U_RIGHT) - 60, ty = Y(0.5); ctx.moveTo(tx, ty);
    for (let i = 0; i < 9; i++) { ctx.quadraticCurveTo(tx + rr(-30, 30), ty + rr(-60, 60), tx + 14 + i * 14, ty + rr(-35, 35)); }
    ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = rgba([210, 210, 190], 0.25); ctx.stroke(); ctx.lineCap = "butt";
    // 2 grain
    grain(ctx, w, h, 52000, [210, 220, 200], [18, 24, 16], 0.2);
    // 3 grime
    const gg = ctx.createLinearGradient(0, Y(0.4), 0, h);
    gg.addColorStop(0, rgba(DIRT, 0)); gg.addColorStop(0.5, rgba(DIRT, 0.35)); gg.addColorStop(1, rgba(DIRT, 0.75));
    ctx.fillStyle = gg; ctx.fillRect(0, Y(0.4), w, h - Y(0.4));
    for (let i = 0; i < 70; i++) blot(ctx, rr(0, w), Y(rr(0, 0.35)), rr(10, 40), DIRT, rr(0.15, 0.4), rr(0.4, 1), w);
    for (let i = 0; i < 30; i++) blot(ctx, rr(0, w), Y(rr(0, 0.12)), rr(10, 30), [84, 112, 50], rr(0.1, 0.25), 0.6, w); // algae low down
    for (let i = 0; i < 260; i++) streak(ctx, rr(0, w), Y(rr(0.45, 0.94)), rr(1.5, 7), rr(30, 330), rnd() < 0.8 ? DIRT : BLK, rr(0.12, 0.34));
    for (const uc of U_CORN) for (let i = 0; i < 30; i++) streak(ctx, X(uc) + rr(-8, 8), rr(0, h * 0.6), rr(1, 3), rr(30, 160), BLK, rr(0.1, 0.22));
    ctx.fillStyle = rgba(DIRT, 0.35); ctx.fillRect(0, 0, w, 6); // under the lip
    // 4 worn edges: base edge, corners, upper edge
    for (let i = 0; i < 520; i++) {
      const x = rr(0, w), onB = rnd() < 0.55;
      ctx.fillStyle = rgba(rnd() < 0.7 ? PALE : [150, 150, 130], rr(0.25, 0.65));
      if (onB) ctx.fillRect(x, h - rr(1, 8), rr(2, 10), rr(2, 6)); else ctx.fillRect(x, 0, rr(2, 8), rr(1, 4));
    }
    for (const uc of U_CORN) for (let i = 0; i < 140; i++) {
      ctx.fillStyle = rgba(rnd() < 0.7 ? PALE : [150, 150, 130], rr(0.12, 0.45));
      ctx.fillRect(X(uc) + rr(-9, 9), rr(0, h), rr(1, 4), rr(3, 22));
    }
    // 6 scratches: low, and mostly on the side it was dragged (right)
    for (let i = 0; i < 260; i++) {
      const low = Math.pow(rnd(), 1.7), side = rnd() < 0.55;
      const x = side ? X(U_RIGHT) + rr(-110, 110) : rr(0, w), y = h - low * h * 0.8 - 3;
      scratch(ctx, x, y, rr(6, 40), rr(-0.35, 0.35) + (rnd() < 0.2 ? 1.57 : 0), rnd() < 0.8 ? CHALK : BLK, rr(0.2, 0.5), rr(0.6, 1.4));
    }
    // cracked and dented at the front-left corner
    const cx = X(U_CORN[2]);
    blot(ctx, cx, Y(0.33), 60, BLK, 0.22, 1.7, w);
    crack(ctx, cx - 6, Y(0.4), 1.6, 120, [14, 16, 12], 1.6); crack(ctx, cx + 6, Y(0.36), 1.3, 70, [14, 16, 12], 1.2);
    ctx.strokeStyle = rgba(CHALK, 0.5); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx - 14, Y(0.42)); ctx.lineTo(cx + 12, Y(0.25)); ctx.stroke();
    // moulded rim shadow under the lip
    const lg = ctx.createLinearGradient(0, 0, 0, 22); lg.addColorStop(0, rgba(BLK, 0.45)); lg.addColorStop(1, rgba(BLK, 0));
    ctx.fillStyle = lg; ctx.fillRect(0, 0, w, 22);
  });
}

function paintStrip(ctx, rc, kind) {
  inRect(ctx, rc, (w, h) => {
    const base = kind === "lip" ? [112, 134, 106] : [118, 140, 110];
    ctx.fillStyle = rgba(base, 1); ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) blot(ctx, rr(0, w), rr(0, h), rr(12, 50), rnd() < 0.5 ? CHALK : BLK, rr(0.08, 0.2), 0.5, w);
    if (kind === "lip") {
      // top face (rows 0-22) bleached, outer face (22-43), underside (43-64) shaded and grimy
      ctx.fillStyle = rgba(CHALK, 0.2); ctx.fillRect(0, 0, w, 21);
      ctx.fillStyle = rgba(BLK, 0.3); ctx.fillRect(0, 43, w, 21);
      ctx.fillStyle = rgba(BLK, 0.5); ctx.fillRect(0, 21, w, 1); ctx.fillRect(0, 42, w, 1);
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, rgba(CHALK, 0.15)); g.addColorStop(1, rgba(DIRT, 0.55));
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    }
    grain(ctx, w, h, 9000, [210, 220, 200], [18, 24, 16], 0.22);
    for (let i = 0; i < 70; i++) blot(ctx, rr(0, w), rr(0, h), rr(6, 22), DIRT, rr(0.2, 0.5), 0.5, w);
    for (let i = 0; i < 300; i++) {
      ctx.fillStyle = rgba(rnd() < 0.7 ? PALE : [150, 150, 130], rr(0.3, 0.7));
      const y = kind === "lip" ? (rnd() < 0.5 ? rr(18, 25) : rr(0, 3)) : h - rr(1, 5);
      ctx.fillRect(rr(0, w), y, rr(2, 9), rr(1, 3));
    }
    for (let i = 0; i < 90; i++) scratch(ctx, rr(0, w), rr(0, h), rr(5, 20), rr(-0.3, 0.3), rnd() < 0.7 ? CHALK : BLK, rr(0.2, 0.5));
    // crushed corner (front left) pale stress marks and scrapes
    const cx = (1 - U_CORN[2]) * w;
    blot(ctx, cx, h * 0.4, 40, CHALK, 0.4, 0.4, w);
    for (let i = 0; i < 18; i++) scratch(ctx, cx + rr(-30, 30), rr(0, h), rr(8, 22), rr(-0.4, 0.4), CHALK, 0.6, 1.4);
    crack(ctx, cx - 10, 4, 1.4, 50, [14, 16, 12], 1.3);
    if (kind === "lip") for (let i = 0; i < 60; i++) streak(ctx, rr(0, w), 42, rr(1, 3), rr(10, 22), DIRT, 0.35);
  });
}

function paintLidTop(ctx) {
  inRect(ctx, RC.lidTop, (w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, rgba([134, 154, 126], 1)); g.addColorStop(1, rgba([102, 126, 96], 1));
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) blot(ctx, rr(0, w), rr(0, h), rr(20, 70), rnd() < 0.55 ? CHALK : BLK, rr(0.06, 0.16), rr(0.5, 1.2));
    // moulded panel, ribs and grip recess
    ctx.strokeStyle = rgba(BLK, 0.4); ctx.lineWidth = 2; ctx.strokeRect(34, 56, w - 68, h - 120);
    ctx.strokeStyle = rgba(CHALK, 0.3); ctx.strokeRect(32, 54, w - 68, h - 120);
    for (let k = 1; k < 6; k++) { const y = 56 + k * (h - 120) / 6; ctx.fillStyle = rgba(BLK, 0.22); ctx.fillRect(40, y, w - 80, 3); ctx.fillStyle = rgba(CHALK, 0.2); ctx.fillRect(40, y + 3, w - 80, 2); }
    ctx.fillStyle = rgba(BLK, 0.5); ctx.fillRect(w * 0.3, 14, w * 0.4, 26); ctx.fillStyle = rgba(CHALK, 0.25); ctx.fillRect(w * 0.3, 40, w * 0.4, 3);
    // grime pooled by the hinge, rain streaks, rings of old puddles
    const gh = ctx.createLinearGradient(0, h * 0.55, 0, h); gh.addColorStop(0, rgba(DIRT, 0)); gh.addColorStop(1, rgba(DIRT, 0.7));
    ctx.fillStyle = gh; ctx.fillRect(0, h * 0.55, w, h * 0.45);
    for (let i = 0; i < 60; i++) blot(ctx, rr(0, w), rr(0.4 * h, h), rr(8, 30), DIRT, rr(0.15, 0.4), 0.7);
    for (let i = 0; i < 90; i++) streak(ctx, rr(0, w), rr(0, h * 0.8), rr(1, 5), rr(20, 140), DIRT, rr(0.12, 0.28));
    for (let i = 0; i < 4; i++) { ctx.strokeStyle = rgba(DIRT, 0.14); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(rr(80, 270), rr(100, 300), rr(30, 60), rr(20, 40), 0, 0, 6.3); ctx.stroke(); }
    for (let i = 0; i < 22; i++) blot(ctx, rr(0, w), rr(0, h), rr(6, 16), [90, 112, 50], rr(0.1, 0.22), 0.6);
    grain(ctx, w, h, 22000, [210, 220, 200], [18, 24, 16], 0.2);
    // worn edge round the plan
    for (let i = 0; i < 420; i++) {
      const e = (rnd() * 4) | 0, t = rnd();
      const x = e === 0 ? t * w : e === 1 ? w - rr(1, 8) : e === 2 ? t * w : rr(0, 7);
      const y = e === 0 ? rr(0, 7) : e === 1 ? t * h : e === 2 ? h - rr(1, 8) : t * h;
      ctx.fillStyle = rgba(PALE, rr(0.3, 0.7)); ctx.fillRect(x, y, rr(2, 9), rr(2, 4));
    }
    for (let i = 0; i < 90; i++) scratch(ctx, rr(0, w), rr(0, h), rr(8, 36), rr(-0.4, 0.4), rnd() < 0.7 ? CHALK : BLK, rr(0.2, 0.5), rr(0.7, 1.4));
    // hinge cracked: right side, stress whitening and cracks running from the lug
    const hx = (0.15 + 0.325) / 0.65 * w, hy = h - 14;
    blot(ctx, hx, hy, 55, [210, 214, 200], 0.4, 0.8);
    for (let i = 0; i < 5; i++) crack(ctx, hx + rr(-18, 18), hy, -1.57 + rr(-0.7, 0.7), rr(40, 110), [14, 16, 12], 1.7);
    ctx.fillStyle = rgba(BLK, 0.5); ctx.fillRect(hx - 18, h - 6, 50, 6);
  });
}

function paintLidUnder(ctx) {
  inRect(ctx, RC.lidUnder, (w, h) => {
    ctx.fillStyle = rgba([68, 80, 64], 1); ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) blot(ctx, rr(0, w), rr(0, h), rr(15, 55), rnd() < 0.5 ? [100, 110, 90] : BLK, rr(0.08, 0.2), rr(0.5, 1.3));
    for (let k = 0; k < 14; k++) { const y = 20 + k * 25; ctx.fillStyle = rgba(BLK, 0.3); ctx.fillRect(10, y, w - 20, 3); ctx.fillStyle = rgba(CHALK, 0.14); ctx.fillRect(10, y + 3, w - 20, 2); }
    for (let k = 0; k < 8; k++) { const x = 30 + k * 28; ctx.fillStyle = rgba(BLK, 0.25); ctx.fillRect(x, 10, 3, h - 20); ctx.fillStyle = rgba(CHALK, 0.12); ctx.fillRect(x + 3, 10, 2, h - 20); }
    for (let i = 0; i < 90; i++) blot(ctx, rr(0, w), rr(0, h), rr(6, 28), i % 3 ? DIRT : [110, 80, 40], rr(0.15, 0.4), 0.7);
    for (let i = 0; i < 60; i++) streak(ctx, rr(0, w), rr(0, h * 0.7), rr(1, 4), rr(20, 100), [30, 24, 16], rr(0.15, 0.3));
    ctx.fillStyle = rgba(BLK, 0.45); ctx.fillRect(0, 0, w, 8); ctx.fillRect(0, h - 8, w, 8); ctx.fillRect(0, 0, 8, h); ctx.fillRect(w - 8, 0, 8, h);
    grain(ctx, w, h, 16000, [200, 210, 190], [14, 18, 12], 0.2);
    for (let i = 0; i < 70; i++) scratch(ctx, rr(0, w), rr(0, h), rr(8, 30), rr(0, 6.28), CHALK, rr(0.12, 0.3));
    crack(ctx, w * 0.75, h - 14, -1.5, 90, [10, 10, 8], 1.8);
  });
}

function paintInner(ctx) {
  inRect(ctx, RC.inner, (w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, rgba([62, 72, 56], 1)); g.addColorStop(1, rgba([26, 28, 22], 1));
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) blot(ctx, rr(0, w), rr(0, h), rr(15, 55), rnd() < 0.4 ? [96, 90, 70] : BLK, rr(0.1, 0.25), rr(0.5, 1.6), w);
    for (let i = 0; i < 110; i++) streak(ctx, rr(0, w), rr(0, h * 0.5), rr(1, 6), rr(30, 200), rnd() < 0.5 ? [20, 16, 10] : [110, 100, 70], rr(0.12, 0.3));
    ctx.fillStyle = rgba([20, 16, 10], 0.3); ctx.fillRect(0, h * 0.62, w, 3); ctx.fillStyle = rgba([100, 90, 60], 0.2); ctx.fillRect(0, h * 0.62 + 3, w, 2);
    grain(ctx, w, h, 22000, [170, 170, 150], [8, 10, 6], 0.2);
    for (let i = 0; i < 50; i++) scratch(ctx, rr(0, w), rr(0, h), rr(8, 30), rr(-0.5, 0.5), [170, 175, 160], rr(0.1, 0.25));
    const lg = ctx.createLinearGradient(0, 0, 0, 14); lg.addColorStop(0, rgba(BLK, 0.5)); lg.addColorStop(1, rgba(BLK, 0));
    ctx.fillStyle = lg; ctx.fillRect(0, 0, w, 14);
  });
  inRect(ctx, RC.floor, (w, h) => {
    ctx.fillStyle = rgba([30, 27, 20], 1); ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 50; i++) blot(ctx, rr(0, w), rr(0, h), rr(8, 30), rnd() < 0.5 ? [70, 60, 40] : BLK, rr(0.2, 0.5), 0.8);
    for (let i = 0; i < 24; i++) { ctx.fillStyle = rgba(rnd() < 0.5 ? [90, 80, 40] : [60, 70, 36], rr(0.5, 0.9)); blobPoly(ctx, rr(0, w), rr(0, h), rr(2, 6)); } // loose leaves and dirt
    for (let i = 0; i < 4; i++) { ctx.fillStyle = rgba([180, 176, 160], 0.7); ctx.fillRect(rr(8, w - 14), rr(8, h - 8), 7, 2); }
    grain(ctx, w, h, 6000, [140, 130, 100], [6, 6, 4], 0.25);
  });
}

function paintParts(ctx) {
  inRect(ctx, RC.tire, (w, h) => {
    ctx.fillStyle = rgba([36, 36, 34], 1); ctx.fillRect(0, 0, w, h);
    for (let k = 0; k < 32; k++) { ctx.fillStyle = rgba(BLK, 0.6); ctx.fillRect(k * 8, 6, 4, h - 12); }
    for (let i = 0; i < 30; i++) blot(ctx, rr(0, w), rr(0, h), rr(8, 25), [96, 90, 78], rr(0.15, 0.35), 0.6, w);
    grain(ctx, w, h, 4000, [150, 146, 130], [0, 0, 0], 0.3);
    for (let i = 0; i < 40; i++) scratch(ctx, rr(0, w), rr(0, h), rr(4, 14), rr(-0.4, 0.4), [150, 146, 130], 0.3);
  });
  inRect(ctx, RC.hub, (w, h) => {
    ctx.fillStyle = rgba([40, 40, 38], 1); ctx.fillRect(0, 0, w, h);
    blot(ctx, w / 2, h / 2, 30, [90, 88, 78], 0.4);
    ctx.fillStyle = rgba([66, 68, 64], 1); ctx.beginPath(); ctx.arc(w / 2, h / 2, 13, 0, 6.3); ctx.fill(); // hub cap
    ctx.fillStyle = rgba([110, 100, 84], 1); ctx.beginPath(); ctx.arc(w / 2, h / 2, 4, 0, 6.3); ctx.fill();
    ctx.strokeStyle = rgba([18, 18, 16], 0.8); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(w / 2, h / 2, 13, 0, 6.3); ctx.stroke();
    grain(ctx, w, h, 900, [170, 166, 150], [0, 0, 0], 0.3);
    for (let i = 0; i < 20; i++) scratch(ctx, rr(0, w), rr(0, h), rr(3, 9), rr(0, 6.3), [170, 166, 150], 0.3);
  });
  inRect(ctx, RC.handle, (w, h) => {
    ctx.fillStyle = rgba([84, 108, 80], 1); ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 30; i++) blot(ctx, rr(0, w), rr(0, h), rr(8, 30), rnd() < 0.5 ? CHALK : BLK, rr(0.1, 0.25), 0.6);
    ctx.fillStyle = rgba(PALE, 0.35); ctx.fillRect(w * 0.3, 0, w * 0.4, h); // hand-polished grip
    grain(ctx, w, h, 9000, [210, 220, 200], [18, 24, 16], 0.22);
    for (let i = 0; i < 60; i++) blot(ctx, rr(0, w), rr(0, h), rr(5, 14), DIRT, rr(0.2, 0.5), 0.6);
    for (let i = 0; i < 70; i++) scratch(ctx, rr(0, w), rr(0, h), rr(6, 22), rr(-0.3, 0.3), CHALK, 0.4);
    ctx.fillStyle = rgba(BLK, 0.4); ctx.fillRect(0, h - 10, w, 10); ctx.fillRect(0, 0, w, 8);
  });
  inRect(ctx, RC.steel, (w, h) => {
    ctx.fillStyle = rgba([128, 132, 130], 1); ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 50; i++) blot(ctx, rr(0, w), rr(0, h), rr(8, 30), rnd() < 0.5 ? [206, 208, 200] : [78, 80, 80], rr(0.15, 0.4), 0.7);
    for (let i = 0; i < 50; i++) blot(ctx, rr(0, w), rr(0, h), rr(5, 22), [104, 62, 34], rr(0.25, 0.6), 0.7);
    for (let i = 0; i < 40; i++) streak(ctx, rr(0, w), rr(0, h * 0.5), rr(1, 4), rr(10, 60), [88, 50, 26], rr(0.3, 0.6));
    grain(ctx, w, h, 8000, [220, 220, 210], [30, 24, 20], 0.35);
  });
}

function makeTexture() {
  const c = document.createElement("canvas"); c.width = c.height = TEX;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#555"; ctx.fillRect(0, 0, TEX, TEX);
  paintBody(ctx); paintStrip(ctx, RC.lip, "lip"); paintStrip(ctx, RC.skirt, "skirt");
  paintLidTop(ctx); paintLidUnder(ctx); paintInner(ctx); paintParts(ctx); cutWheelFace(ctx);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}

// The wheel's flat sides are squares: everything outside the tyre's 12-sided outline is cut away.
function cutWheelFace(ctx) {
  const [x, y, w, h] = RC.hub;
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h);
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2, px = x + 1.5 + (0.5 + Math.cos(a) / 2) * (w - 3), py = y + 1.5 + (0.5 - Math.sin(a) / 2) * (h - 3);
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.globalCompositeOperation = "destination-out"; ctx.fillStyle = "#000"; ctx.fill("evenodd");
  ctx.restore();
}

// ---------------------------------------------------------------- the detailed shape
function detailed() {
  rnd = rng(7);
  const root = new THREE.Group(); root.name = "wheeled trash bin";
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.9, metalness: 0.0, side: THREE.DoubleSide, alphaTest: 0.5 });

  // ---- body
  const b = new G();
  const bodyUV = (rc, wrap) => (y0, y1) => (i, u) => UV(rc, u, 0, wrap);
  const rowsOuter = [];
  for (const [y, k] of [[0.0, 0], [0.03, 0], [0.22, 0], [0.53, 0], [0.545, 0.011], [0.56, 0], [0.94, 0]]) {
    const d = dimsAt(y); const dd = k ? grow(d, k, d.r + k) : d;
    rowsOuter.push(addRing(b, dd, y, (i, u) => UV(RC.body, u, y / BODY_TOP, true), { inward: dentIn(y) }));
  }
  loft(b, rowsOuter);
  // lip: flange underside, outer face, top face
  const lipV = (v) => (i, u) => UV(RC.lip, u, v, true);
  const lipRows = [];
  const keep = (row) => (lipRows.push(row), row);
  const top = BODY_TOP, lipOut = LIPG, topIn = { a: dimsAt(top).a - 0.01, zb: dimsAt(top).zb + 0.01, zf: dimsAt(top).zf - 0.01, r: 0.065 };
  loft(b, [
    keep(addRing(b, dimsAt(top), top, lipV(0.08), { inward: dentIn(top) })),
    keep(addRing(b, lipOut, 0.955, lipV(0.28), crush)),
  ]);
  loft(b, [
    keep(addRing(b, lipOut, 0.955, lipV(0.35), crush)),
    keep(addRing(b, lipOut, 1.0, lipV(0.62), crush)),
  ]);
  loft(b, [
    keep(addRing(b, lipOut, 1.0, lipV(0.68), crush)),
    keep(addRing(b, topIn, 1.0, lipV(0.95), crush)),
  ]);
  // inside
  const inV = (t) => (i, u) => UV(RC.inner, u, t, true);
  const innerRows = [
    addRing(b, topIn, 1.0, inV(1.0), crush),
    addRing(b, { a: 0.252, zb: -0.298, zf: 0.320, r: 0.065 }, 0.55, inV(0.55), { inward: dentIn(0.55) }),
    addRing(b, { a: 0.208, zb: -0.240, zf: 0.258, r: 0.06 }, 0.07, inV(0.02)),
  ];
  loft(b, innerRows);
  const fl = addRing(b, { a: 0.208, zb: -0.240, zf: 0.258, r: 0.06 }, 0.07, (i, u, x, z) => UV(RC.floor, (x + 0.21) / 0.42, (z + 0.245) / 0.5));
  fan(b, fl, b.v(0, 0.07, 0.009, UV(RC.floor, 0.5, 0.5)), true);

  // handle bar over the back, right arm broken off so the bar sags
  const hz = -0.44;
  tube(b, [-0.25, 0.905, hz], [0.0, 0.9, hz], 0.016, 8, RC.handle, [true, false], 0, 0.5);
  tube(b, [0.0, 0.9, hz], [0.262, 0.862, hz + 0.008], 0.016, 8, RC.handle, [false, true], 0.5, 1);
  box(b, -0.272, -0.228, 0.868, 0.935, hz, -0.328, RC.handle);
  box(b, 0.232, 0.276, 0.885, 0.935, -0.372, -0.328, RC.handle, 0, 0.4, 0, 1);
  // hinge sockets on the back, the right one snapped
  box(b, -0.205, -0.115, 0.955, 1.035, -0.404, -0.364, RC.handle);
  box(b, 0.115, 0.205, 0.96, 0.99, -0.388, -0.364, RC.handle);

  // wheels: one at the left, the right one gone, leaving a bent stub
  const m0 = b.mark();
  const wheelStart = m0;
  wheel(b, -0.263, 0.125, -0.20, -1);
  const wheelRange = [m0, b.mark()];
  tube(b, [-0.225, 0.125, -0.20], [-0.262, 0.125, -0.20], 0.022, 8, RC.steel, null);
  const s0 = b.mark();
  tube(b, [0.225, 0.125, -0.20], [0.335, 0.04, -0.207], 0.014, 6, RC.steel, [false, true]);
  const stubRange = [s0, b.mark()];

  const body = new THREE.Mesh(b.geometry(), mat); body.name = "bin"; root.add(body);

  // ---- lid, origin on the hinge line
  const l = new G();
  const hy = HINGE.y;
  const skUV = (v) => (i, u) => UV(RC.skirt, u, v, true);
  const lt = (x, z) => UV(RC.lidTop, (x + 0.325) / 0.65, Math.min(1, Math.max(0, z / 0.772)));
  const lu = (x, z) => UV(RC.lidUnder, (x + 0.325) / 0.65, Math.min(1, Math.max(0, z / 0.772)));
  const skirt = [addRing(l, LID_W, -0.065, skUV(0.1)), addRing(l, LID_W, -0.012, skUV(0.9))];
  loft(l, skirt);
  const pl = (i, u, x, z) => lt(x, z);
  const r1 = addRing(l, LID_W, -0.012, pl);
  const r2 = addRing(l, { ...LID_W, a: 0.318, r: 0.108 }, 0.004, pl);
  const r3 = addRing(l, { a: 0.288, zb: 0.03, zf: 0.742, r: 0.1 }, 0.014, pl);
  loft(l, [r1, r2, r3]);
  const apex = l.v(0, 0.03, 0.386, lt(0, 0.386));
  fan(l, r3, apex, true);
  const pu = (i, u, x, z) => lu(x, z);
  const u0 = addRing(l, { a: 0.318, zb: 0.007, zf: 0.765, r: 0.104 }, -0.065, skUV(0.03));
  const u1 = addRing(l, { a: 0.318, zb: 0.007, zf: 0.765, r: 0.104 }, -0.025, skUV(0.2));
  loft(l, [u0, u1]);
  const u2 = addRing(l, { a: 0.318, zb: 0.007, zf: 0.765, r: 0.104 }, -0.025, pu);
  fan(l, u2, l.v(0, -0.025, 0.386, lu(0, 0.386)), false);
  // hinge ears: left whole, right snapped short
  box(l, -0.205, -0.115, -0.04, 0.012, -0.03, 0.03, RC.handle);
  box(l, 0.115, 0.152, -0.04, 0.0, -0.022, 0.03, RC.handle, 0, 0.4, 0, 1);
  const lid = new THREE.Mesh(l.geometry(), mat); lid.name = "lid";
  lid.position.set(0, hy, HINGE.z);
  lid.rotation.set(-0.52, 0.05, -0.07);
  root.add(lid);

  // ---- lean: the wheel is gone on the right, so it tips right and back onto the stub
  const P = b.p;
  const probe = new THREE.Matrix4(), vv = new THREE.Vector3();
  const lowest = (range) => {
    let m = 1e9;
    for (let i = range[0]; i < range[1]; i++) { vv.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyMatrix4(probe); m = Math.min(m, vv.y); }
    return m;
  };
  let best = null;
  for (let th = 0.06; th <= 0.2; th += 0.004) for (let ps = 0; ps <= 0.12; ps += 0.004) {
    probe.makeRotationFromEuler(new THREE.Euler(-ps, 0, -th, "XYZ"));
    const all = lowest([0, P.length / 3]), mw = lowest(wheelRange), ms = lowest(stubRange);
    const cost = (mw - all) + (ms - all) + 0.01 * Math.abs(th - 0.12) + 0.01 * ps;
    if (!best || cost < best.cost) best = { cost, th, ps, all };
  }
  root.rotation.set(-best.ps, 0, -best.th, "XYZ");
  root.position.y = -best.all;
  root.name = "cart";
  const holder = new THREE.Group(); holder.name = "wheeled trash bin";
  holder.add(root); holder.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(holder), c = bb.getCenter(new THREE.Vector3());
  root.position.x -= c.x; root.position.z -= c.z; root.position.y -= bb.min.y + 0.0;
  return {
    holder, mat, body, lid,
    rows: { outer: rowsOuter, lip: lipRows, inner: innerRows, floor: fl, wheelStart },
    lidRows: { skirt, r1, r3, apex, u0, u2 },
  };
}

// ---------------------------------------------------------------- the baseline
// Makes triangles whose front agrees with their shading, whichever way their corners are listed.
function mesher() {
  const pos = [], uv = [], nor = [], idx = [];
  const at = (k) => new THREE.Vector3(...pos.slice(k * 3, k * 3 + 3));
  const nat = (k) => new THREE.Vector3(...nor.slice(k * 3, k * 3 + 3));
  const tri = (a, b, c) => {
    const n = at(b).sub(at(a)).cross(at(c).sub(at(a)));
    if (n.lengthSq() < 1e-14) return;
    n.dot(nat(a).add(nat(b)).add(nat(c))) < 0 ? idx.push(a, c, b) : idx.push(a, b, c);
  };
  return {
    add(c) { pos.push(...c.p); uv.push(...c.uv); nor.push(...c.n); return pos.length / 3 - 1; },
    tri,
    fan(ids) { for (let i = 1; i < ids.length - 1; i++) tri(ids[0], ids[i], ids[i + 1]); },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setIndex(idx);
      return g;
    },
  };
}

const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((a) => a / l); };
const mixC = (a, b, t) => ({ p: a.p.map((v, i) => lerp(v, b.p[i], t)), uv: a.uv.map((v, i) => lerp(v, b.uv[i], t)), n: unit(a.n.map((v, i) => lerp(v, b.n[i], t))) });
const moved = (c, d, k) => ({ ...c, p: c.p.map((v, i) => v + d[i] * k) });
// the way out from each of the 12 corners of a plan: per rounded corner, its start, middle and end; the last closes the loop
const OUT = [];
for (const st of [-90, 0, 90, 180]) for (const a of [st, st + 45, st + 90]) OUT.push([Math.round(Math.cos(a * Math.PI / 180) * 1e6) / 1e6, 0, Math.round(Math.sin(a * Math.PI / 180) * 1e6) / 1e6]);
OUT.push(OUT[0]);

export default function make(step) {
  const under = step === "under";
  const d = detailed();
  const reader = (geo) => {
    const a = geo.attributes;
    return (k) => ({ p: [a.position.getX(k), a.position.getY(k), a.position.getZ(k)], uv: [a.uv.getX(k), a.uv.getY(k)], n: [a.normal.getX(k), a.normal.getY(k), a.normal.getZ(k)] });
  };
  // A detailed ring of 16 (and its closing corner) as 12: each rounded corner in two pieces, not three.
  // r: the corner's radius. The middle stands a little proud of the round, so the average width stays the same.
  const twelve = (read, row, r, proud) => {
    const out = [];
    for (let k = 0; k < 4; k++) {
      const a = read(row[4 * k + 1]), b = read(row[4 * k + 2]), m = mixC(a, b, 0.5);
      out.push(read(row[4 * k]), moved(m, OUT[3 * k + 1], r * 0.034 + proud), read(row[4 * k + 3]));
    }
    out.push(read(row[16]));
    return out;
  };

  // ---------- the bin ----------
  const R = reader(d.body.geometry), B = mesher();
  const put = (list) => list.map((c) => B.add(c));
  const band = (a, b) => { for (let i = 0; i < a.length - 1; i++) B.fan([a[i], a[i + 1], b[i + 1], b[i]]); };

  // the wall: the foot, then straight to the top; the ring at 220 mm only gives the dent its point
  const rows = d.rows.outer;
  const low = twelve(R, rows[0], 0.075, 0.0025), foot = twelve(R, rows[1], 0.075, 0.0025);
  const bend = twelve(R, rows[2], 0.075, 0.0025), top = twelve(R, rows[6], 0.075, 0.0025);
  // A tapered flat face is two triangles, and a picture laid as the detailed model lays it (ring by ring) shears along
  // their diagonal: the number and the panel line bent there, and broke at the ridge. So on the front and the two sides
  // the picture is laid evenly, at the size it has at the number's height. The flats get their own copies of the corner
  // points for this; the rounded corners keep the detailed model's picture places.
  const FLAT = [2, 5, 8];
  const flatLow = [...low], flatFoot = [...foot], flatTop = [...top];
  const at22 = twelve(R, rows[2], 0.075, 0.0025), at53 = twelve(R, rows[3], 0.075, 0.0025);
  for (const [k, a] of FLAT.entries()) {
    const ax = k === 1 ? 0 : 2, b = a + 1;
    const [A, B_] = [a, b].map((i) => mixC(at22[i], at53[i], (0.46 - 0.22) / 0.31));
    const perM = (B_.uv[0] - A.uv[0]) / (B_.p[ax] - A.p[ax]), c = (A.p[ax] + B_.p[ax]) / 2, m = (A.uv[0] + B_.uv[0]) / 2;
    for (const row of [flatLow, flatFoot, flatTop]) for (const i of [a, b]) row[i] = { ...row[i], uv: [m + perM * (row[i].p[ax] - c), row[i].uv[1]] };
  }
  const f = put(foot), t = put(top), D = B.add(bend[7]);
  for (let i = 0; i < 12; i++) {
    const flat = FLAT.includes(i);
    const [l, lo_, up] = flat ? [flatLow, flatFoot, flatTop] : [low, foot, top];
    B.fan(put([l[i], l[i + 1], lo_[i + 1], lo_[i]]));
    if (flat) B.fan(put([lo_[i], lo_[i + 1], up[i + 1], up[i]]));
    else if (i !== 6 && i !== 7) B.fan([f[i], f[i + 1], t[i + 1], t[i]]);
  }
  // the dent: one point on its corner, where it is pushed in furthest
  for (const [a, b] of [[f[6], f[7]], [f[7], f[8]], [f[8], t[8]], [t[8], t[7]], [t[7], t[6]], [t[6], f[6]]]) B.tri(a, b, D);

  // the moulded ridge: one leaning face standing off the wall, at the corners, sides and back
  if (!under) {
    // shaded with the detailed ridge's own normals, so that it is no more of a stripe than that one
    const peak = twelve(R, rows[4], 0.086, 0.0025), above = twelve(R, rows[5], 0.075, 0.0025);
    const edges = (under_, over) => {
      const onWall = (i, y) => (i === 7 ? mixC(bend[i], over[i], (y - 0.22) / 0.72) : mixC(under_[i], over[i], (y - 0.03) / 0.91));
      const hi = OUT.map((o, i) => ({ ...moved(onWall(i, 0.56), o, -0.001), n: above[i].n }));
      const lo = OUT.map((o, i) => {
        const c = moved(onWall(i, 0.545), o, i % 3 === 1 ? 0.0119 : 0.011);
        // its lower edge carries the picture of the wall it covers when seen from a little above
        return { p: [c.p[0], c.p[1] - 0.005, c.p[2]], uv: onWall(i, 0.537).uv, n: peak[i].n };
      });
      return { lo, hi };
    };
    const round = edges(foot, top), level = edges(flatFoot, flatTop);
    for (let i = 0; i < 12; i++) {
      if (i === 5) continue;          // none across the flat front: the detailed one hardly shows there
      const { lo, hi } = FLAT.includes(i) ? level : round;
      B.fan(put([lo[i], lo[i + 1], hi[i + 1], hi[i]]));
    }
  }

  // the lip: underside, outer face, top
  const lip = d.rows.lip.map((row, i) => twelve(R, row, i === 0 ? 0.075 : i === 5 ? 0.065 : 0.105, 0.003));
  band(put(lip[0]), put(lip[1])); band(put(lip[2]), put(lip[3])); band(put(lip[4]), put(lip[5]));

  // inside: one band down to a floor of four corners, each corner of the wall drawing to one point (dark and deep)
  const [rim, middle, bottom] = d.rows.inner;
  const ti = put(twelve(R, rim, 0.065, 0.003));
  const half = (read, row, k) => mixC(read(row[4 * k + 1]), read(row[4 * k + 2]), 0.5);
  const c = [0, 1, 2, 3].map((k) => B.add(half(R, bottom, k)));
  const seam = B.add({ ...half(R, bottom, 0), uv: R(bottom[16]).uv });          // the first corner again, at the picture's other end
  // The detailed model's inner wall came through its own dent. One point on the dented corner keeps it inside.
  const onInner = mixC(half(R, bottom, 2), half(R, middle, 2), (0.22 - 0.07) / 0.48);
  const M = B.add({ p: moved(bend[7], OUT[7], -0.012).p, uv: onInner.uv, n: onInner.n });
  for (let k = 0; k < 4; k++) {
    const [a, m, b] = [ti[3 * k], ti[3 * k + 1], ti[3 * k + 2]];
    if (k === 2) { B.tri(a, c[k], M); B.tri(a, M, m); B.tri(m, M, b); B.tri(b, M, c[k]); }
    else { B.tri(a, c[k], m); B.tri(m, c[k], b); }
    B.fan([b, c[k], k === 3 ? seam : c[k + 1], ti[3 * k + 3]]);
  }
  B.fan([0, 1, 2, 3].map((k) => B.add(half(R, d.rows.floor, k))));

  // ---------- handle bar, axle and stub ----------
  // a tube of n sides along a path, as wide on average as the round one; `lean` turns it, caps close its ends
  const tube = (M_, path, r, n, rc, ss, lean, caps) => {
    const V = THREE.Vector3, pts = path.map((p) => new V(...p)), wide = r * Math.PI / (n * Math.sin(Math.PI / n));
    const rings = pts.map((p, j) => {
      const ax = new V().subVectors(pts[Math.min(j + 1, pts.length - 1)], pts[Math.max(j - 1, 0)]).normalize();
      const up = Math.abs(ax.y) < 0.9 ? new V(0, 1, 0) : new V(1, 0, 0);
      const e1 = new V().crossVectors(ax, up).normalize(), e2 = new V().crossVectors(ax, e1).normalize();
      return Array.from({ length: n + 1 }, (_, i) => {
        const a = lean + (i % n) / n * Math.PI * 2, o = e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a));
        return { p: p.clone().addScaledVector(o, wide).toArray(), uv: UV(rc, ss[j], i / n), o, ax };
      });
    });
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) {
      const face = rings[j][i].o.clone().add(rings[j][i + 1].o).normalize();
      const q = [rings[j][i], rings[j + 1][i], rings[j + 1][i + 1], rings[j][i + 1]];
      M_.fan(q.map((c) => M_.add({ p: c.p, uv: c.uv, n: c.o.clone().addScaledVector(face, 0.8).normalize().toArray() })));
    }
    caps.forEach((cap, k) => {
      if (!cap) return;
      const ring = rings[k ? rings.length - 1 : 0], s = ss[k ? ss.length - 1 : 0];
      const nrm = ring[0].ax.clone().multiplyScalar(k ? 1 : -1).toArray();
      M_.fan(ring.slice(0, n).map((c) => M_.add({ p: c.p, uv: UV(rc, s, 0.5), n: nrm })));
    });
  };
  const hz = -0.44;
  tube(B, [[-0.25, 0.905, hz], [0.0, 0.9, hz], [0.262, 0.862, hz + 0.008]], 0.016, 4, RC.handle, [0, 0.5, 1], Math.PI / 8, [true, true]);
  tube(B, [[-0.225, 0.125, -0.2], [-0.255, 0.125, -0.2]], 0.022, 4, RC.steel, [0, 1], Math.PI / 8, [false, false]);
  tube(B, [[0.225, 0.125, -0.2], [0.335, 0.04, -0.207]], 0.014, 3, RC.steel, [0, 1], 0, [false, true]);

  // ---------- brackets and sockets: boxes without the faces buried in the bin ----------
  const box = (M_, [x0, x1, y0, y1, z0, z1], rc, drop = [], [s0, s1] = [0, 1]) => {
    const F = [
      [[1, 0, 0], [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]],
      [[-1, 0, 0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]],
      [[0, 1, 0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]],
      [[0, -1, 0], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]],
      [[0, 0, 1], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]],
      [[0, 0, -1], [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]],
    ];
    const uvs = [[s0, 0], [s1, 0], [s1, 1], [s0, 1]];
    F.forEach(([n, ...f], i) => { if (!drop.includes(i)) M_.fan(f.map((p, k) => M_.add({ p, n, uv: UV(rc, uvs[k][0], uvs[k][1]) }))); });
  };
  // the brackets reach a little further in, to meet the wall where its corner curves away
  box(B, [-0.272, -0.228, 0.868, 0.935, hz, -0.31], RC.handle, [4]);
  box(B, [0.232, 0.276, 0.885, 0.935, -0.372, -0.31], RC.handle, [4], [0, 0.4]);
  box(B, [-0.205, -0.115, 0.955, 1.035, -0.404, -0.364], RC.handle);
  box(B, [0.115, 0.205, 0.96, 0.99, -0.388, -0.364], RC.handle, [4]);

  // ---------- the wheel: a 12-sided tyre, each flat side a square with the circle cut out ----------
  const WR = 0.125, wc = [-0.263, 0.125, -0.2];
  for (const [xo, nx] of [[-0.014, -1], [0.014, 1]]) {
    B.fan([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sy, sz]) => B.add({ p: [wc[0] + xo, wc[1] + sy * WR, wc[2] + sz * WR], n: [nx, 0, 0], uv: UV(RC.hub, 0.5 + sy / 2, 0.5 + sz / 2) })));
  }
  const tyre = (xo, v) => Array.from({ length: 13 }, (_, i) => {
    const a = (i % 12) / 12 * Math.PI * 2;
    return B.add({ p: [wc[0] + xo, wc[1] + Math.cos(a) * WR, wc[2] + Math.sin(a) * WR], n: [0, Math.cos(a), Math.sin(a)], uv: UV(RC.tire, i / 12, v) });
  });
  band(tyre(-0.014, 0.85), tyre(0.014, 0.15));

  // ---------- the lid ----------
  const L = reader(d.lid.geometry), K = mesher();
  const lput = (list) => list.map((c) => K.add(c));
  const lband = (a, b) => { for (let i = 0; i < a.length - 1; i++) K.fan([a[i], a[i + 1], b[i + 1], b[i]]); };
  const { skirt, r1, r3, apex, u0, u2 } = d.lidRows;
  const atY = (list, y) => list.map((c) => ({ ...c, p: [c.p[0], y, c.p[2]] }));
  const edge = twelve(L, skirt[0], 0.11, 0.0035);
  const s1 = twelve(L, skirt[1], 0.11, 0.0035);
  const shoulder = atY(s1, -0.006).map((c) => ({ ...c, uv: [c.uv[0], UV(RC.skirt, 0, 0.93, true)[1]] }));
  lband(lput(edge), lput(shoulder));
  // one bevel for the rounded edge, then the shallow dome
  const b0 = atY(twelve(L, r1, 0.11, 0.0035), -0.006), in3 = twelve(L, r3, 0.1, 0.0035);
  const b1 = in3.map((c, i) => ({ p: [lerp(c.p[0], b0[i].p[0], 0.2), 0.0135, lerp(c.p[2], b0[i].p[2], 0.2)], uv: c.uv.map((v, k) => lerp(v, b0[i].uv[k], 0.2)), n: c.n }));
  lband(lput(b0), lput(b1));
  const ring = lput(b1), peak = K.add(L(apex));
  for (let i = 0; i < 12; i++) K.tri(ring[i], ring[i + 1], peak);
  // inside: the tray's wall, its foot now meeting the skirt's, and a flat ceiling
  const wallV = (list, v) => list.map((c) => ({ ...c, uv: [c.uv[0], UV(RC.skirt, 0, v, true)[1]] }));
  const inner = twelve(L, u0, 0.104, 0.0035), ceil = twelve(L, u2, 0.104, 0.0035);
  const lowEdge = edge.map((c, i) => ({ ...inner[i], p: c.p, uv: [inner[i].uv[0], UV(RC.skirt, 0, 0.03, true)[1]] }));
  const highEdge = inner.map((c, i) => ({ ...c, p: ceil[i].p, uv: [c.uv[0], UV(RC.skirt, 0, 0.2, true)[1]] }));
  lband(lput(lowEdge), lput(highEdge));
  K.fan(lput(ceil.slice(0, -1)));
  // hinge ears: left whole, right snapped short
  box(K, [-0.205, -0.115, -0.04, 0.012, -0.03, 0.03], RC.handle);
  box(K, [0.115, 0.152, -0.04, 0.0, -0.022, 0.03], RC.handle, [], [0, 0.4]);

  d.body.geometry = B.geometry();
  d.lid.geometry = K.geometry();
  return d.holder;
}
