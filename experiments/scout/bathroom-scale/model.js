import * as THREE from "three";

// Bathroom scale, junk. One mesh, one material, one 512 px atlas.
const S = 512;
const REG = {
  plat: { x: 0, y: 0, w: 330, h: 240 },
  win: { x: 340, y: 0, w: 172, h: 80 },
  rub: { x: 340, y: 90, w: 172, h: 30 },
  body: { x: 0, y: 250, w: 512, h: 60 },
  cap: { x: 0, y: 320, w: 190, h: 190 },
  edge: { x: 200, y: 320, w: 312, h: 60 },
};
const px2uv = (x, y) => [x / S, 1 - y / S];

function rng(seed) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- texture
function makeCanvas() {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = c.height = S;
    return c;
  }
  return new OffscreenCanvas(S, S);
}

function drawAtlas(c) {
  const R = rng(11);
  const clip = (r) => { c.save(); c.beginPath(); c.rect(r.x, r.y, r.w, r.h); c.clip(); };
  const speck = (r, cols, n, sz) => {
    for (let i = 0; i < n; i++) {
      c.fillStyle = cols[(R() * cols.length) | 0];
      c.fillRect(r.x + R() * r.w, r.y + R() * r.h, sz * (0.5 + R()), sz * (0.5 + R()));
    }
  };
  const blotch = (x, y, rad, col) => {
    const g = c.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  };
  c.fillStyle = "#666"; c.fillRect(0, 0, S, S);

  // ---- platform top (dark glass, tread zones, prints, cracks)
  let r = REG.plat; clip(r);
  const gp = c.createLinearGradient(0, 0, r.w, r.h);
  gp.addColorStop(0, "#2d3433"); gp.addColorStop(1, "#262b2b");
  c.fillStyle = gp; c.fillRect(r.x, r.y, r.w, r.h);
  c.strokeStyle = "#4b5350"; c.lineWidth = 7; c.strokeRect(4, 4, r.w - 8, r.h - 8);
  c.strokeStyle = "#171b1b"; c.lineWidth = 2; c.strokeRect(9, 9, r.w - 18, r.h - 18);
  for (const zx of [28, 178]) {
    c.fillStyle = "#363d3b"; c.fillRect(zx, 28, 124, 160);
    c.save(); c.beginPath(); c.rect(zx, 28, 124, 160); c.clip();
    c.fillStyle = "#515a56";
    for (let yy = 34; yy < 188; yy += 11) for (let xx = zx + 6 + ((yy / 11) % 2) * 5; xx < zx + 124; xx += 11) {
      c.beginPath(); c.arc(xx, yy, 2.6, 0, 7); c.fill();
    }
    c.restore();
  }
  // footprints: faint worn heel, ball, toes
  c.fillStyle = "rgba(205,210,200,0.10)";
  for (const fx of [90, 240]) {
    c.beginPath(); c.ellipse(fx, 160, 17, 21, 0, 0, 7); c.fill();
    c.beginPath(); c.ellipse(fx, 102, 25, 30, 0, 0, 7); c.fill();
    for (let t = 0; t < 5; t++) { c.beginPath(); c.arc(fx - 22 + t * 11, 62 - Math.abs(t - 1.5) * 2.5, 4.5, 0, 7); c.fill(); }
  }
  // printing
  c.fillStyle = "#a9afa5"; c.font = "bold 16px sans-serif"; c.textAlign = "center";
  c.fillText("WEIGHWELL", 165, 210);
  c.font = "10px sans-serif"; c.fillStyle = "#8e948c"; c.fillText("MAX 150 KG   330 LB", 165, 224);
  // grime, water rings, dust
  for (let i = 0; i < 16; i++) blotch(R() * r.w, R() * r.h, 25 + R() * 45, "rgba(95,78,45,0.22)");
  c.strokeStyle = "rgba(150,140,110,0.22)"; c.lineWidth = 2;
  c.beginPath(); c.arc(262, 190, 14, 0, 6.1); c.stroke();
  blotch(0, 0, 90, "rgba(70,40,20,0.55)");
  blotch(r.w, r.h, 70, "rgba(110,60,25,0.3)");
  speck(r, ["rgba(190,190,180,0.18)", "rgba(10,12,12,0.3)", "rgba(120,100,60,0.25)"], 900, 2.2);
  // cracks from the broken corner
  const crack = (pts, w) => {
    c.lineJoin = "round";
    c.strokeStyle = "rgba(0,0,0,0.7)"; c.lineWidth = w + 1.5;
    c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0] + 1, p[1] + 1) : c.moveTo(p[0] + 1, p[1] + 1))); c.stroke();
    c.strokeStyle = "rgba(215,225,215,0.85)"; c.lineWidth = w;
    c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke();
  };
  crack([[58, 12], [70, 36], [92, 52], [100, 80], [128, 96], [150, 134], [190, 150], [214, 188]], 1.1);
  crack([[40, 70], [66, 80], [76, 112], [70, 150], [90, 196], [84, 232]], 0.9);
  crack([[92, 52], [118, 40], [132, 14]], 0.8);
  crack([[128, 96], [172, 86], [200, 62], [250, 58]], 0.8);
  crack([[150, 134], [158, 170], [150, 200]], 0.7);
  crack([[190, 150], [240, 138], [290, 150]], 0.7);
  crack([[76, 112], [48, 130], [20, 128]], 0.7);
  c.strokeStyle = "rgba(190,190,180,0.3)"; c.lineWidth = 1;
  for (let i = 0; i < 6; i++) { // scuff scratches
    const sx = 20 + R() * 280, sy = 20 + R() * 200;
    c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + 30 + R() * 40, sy + R() * 24 - 12); c.stroke();
  }
  c.restore();

  // ---- dial window
  r = REG.win; clip(r);
  c.fillStyle = "#1d1d1b"; c.fillRect(r.x, r.y, r.w, r.h);                 // bezel
  c.fillStyle = "#50504a"; c.fillRect(r.x + 3, r.y + 3, r.w - 6, r.h - 6);
  const ix = r.x + 7, iy = r.y + 7, iw = r.w - 14, ih = r.h - 14;
  c.fillStyle = "#d8d2b6"; c.fillRect(ix, iy, iw, ih);                      // dial paper
  c.save(); c.beginPath(); c.rect(ix, iy, iw, ih); c.clip();
  const cx = r.x + r.w / 2, cy = r.y + 128;
  c.strokeStyle = "#2a2a28"; c.fillStyle = "#2a2a28"; c.textAlign = "center";
  for (let k = -30; k <= 30; k++) {
    const a = -Math.PI / 2 + k * 0.0235, big = k % 5 === 0;
    const r1 = 98, r2 = big ? 82 : 90;
    c.lineWidth = big ? 1.8 : 1;
    c.beginPath(); c.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); c.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); c.stroke();
    if (k % 10 === 0) {
      c.font = "bold 9px sans-serif";
      c.fillText(String(60 + k * 2), cx + Math.cos(a) * 70, cy + Math.sin(a) * 70 + 3);
    }
  }
  c.strokeStyle = "#2a2a28"; c.lineWidth = 1; c.beginPath(); c.arc(cx, cy, 98, -2.4, -0.7); c.stroke();
  c.fillStyle = "#555"; c.font = "7px sans-serif"; c.fillText("KG", cx + 38, iy + ih - 6);
  c.strokeStyle = "#c2271c"; c.lineWidth = 3;                              // pointer
  c.beginPath(); c.moveTo(cx, iy); c.lineTo(cx, iy + ih); c.stroke();
  blotch(r.x + 20, r.y + 60, 40, "rgba(110,70,30,0.5)");
  blotch(r.x + r.w - 15, r.y + 15, 35, "rgba(90,60,30,0.45)");
  speck(r, ["rgba(60,50,30,0.35)", "rgba(255,255,255,0.2)"], 140, 1.6);
  c.restore();
  c.strokeStyle = "rgba(235,240,235,0.8)"; c.lineWidth = 1.2;              // cracked cover glass
  c.beginPath(); c.moveTo(r.x + 118, iy); c.lineTo(r.x + 98, iy + 34); c.lineTo(r.x + 122, iy + 58); c.lineTo(r.x + 108, iy + ih); c.stroke();
  c.beginPath(); c.moveTo(r.x + 98, iy + 34); c.lineTo(r.x + 50, iy + 44); c.stroke();
  c.restore();

  // ---- dark rubber
  r = REG.rub; clip(r);
  c.fillStyle = "#1c1b19"; c.fillRect(r.x, r.y, r.w, r.h);
  speck(r, ["#2b2926", "#12110f", "#3a352c"], 120, 2);
  c.restore();

  // ---- body paint strip (aged cream, rust at the foot, chips)
  r = REG.body; clip(r);
  const gb = c.createLinearGradient(0, r.y, 0, r.y + r.h);
  gb.addColorStop(0, "#cfc29b"); gb.addColorStop(0.45, "#b9a77c"); gb.addColorStop(0.8, "#8f6a40"); gb.addColorStop(1, "#5e3a22");
  c.fillStyle = gb; c.fillRect(r.x, r.y, r.w, r.h);
  c.fillStyle = "#6f7370"; c.fillRect(r.x, r.y, r.w, 9);                  // dull steel trim at the top bevel
  c.fillStyle = "#4a4d4b"; c.fillRect(r.x, r.y + 9, r.w, 1.5);
  for (let i = 0; i < 110; i++) {                                          // rust runs
    const x = R() * r.w, len = 8 + R() * 48;
    c.fillStyle = R() < 0.5 ? "rgba(140,70,25,0.55)" : "rgba(95,50,25,0.5)";
    c.fillRect(x, r.y + r.h - len, 1.5 + R() * 3, len);
  }
  const jag = (x, y, w, h, col) => {
    c.fillStyle = col; c.beginPath();
    for (let k = 0; k < 7; k++) {
      const an = (k / 7) * Math.PI * 2, f = 0.55 + R() * 0.7;
      const X = x + Math.cos(an) * w * f, Y = y + Math.sin(an) * h * f;
      k ? c.lineTo(X, Y) : c.moveTo(X, Y);
    }
    c.fill();
  };
  for (let i = 0; i < 44; i++) {                                           // paint lost to rust, some bare steel
    const x = R() * r.w, y = r.y + 14 + R() * 46, w = 4 + R() * 16, h = 3 + R() * 7;
    jag(x, y, w, h, "#7e4220");
    if (R() < 0.4) jag(x + 2, y + 1, w * 0.4, h * 0.4, "#6d716f");
  }
  for (let i = 0; i < 20; i++) blotch(R() * r.w, r.y + 20 + R() * 40, 12 + R() * 20, "rgba(70,55,30,0.3)");
  speck(r, ["rgba(60,45,25,0.3)", "rgba(110,90,50,0.25)"], 400, 1.4);
  c.restore();

  // ---- body top cap
  r = REG.cap; clip(r);
  c.fillStyle = "#bfae85"; c.fillRect(r.x, r.y, r.w, r.h);
  for (let i = 0; i < 18; i++) blotch(r.x + R() * r.w, r.y + R() * r.h, 14 + R() * 26, "rgba(80,60,30,0.35)");
  c.strokeStyle = "#6f7370"; c.lineWidth = 7; c.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2); // steel trim ring
  blotch(r.x + 22, r.y + 22, 40, "rgba(40,28,16,0.7)");                    // dirt under the broken corner
  c.fillStyle = "#8d4a22";
  for (let i = 0; i < 50; i++) { c.beginPath(); c.arc(r.x + 10 + R() * 170, r.y + 10 + R() * 170, 1 + R() * 5, 0, 7); c.fill(); }
  speck(r, ["rgba(60,45,25,0.3)", "rgba(110,90,50,0.25)"], 250, 1.6);
  c.restore();

  // ---- platform edge (grey frame metal)
  r = REG.edge; clip(r);
  c.fillStyle = "#6c706d"; c.fillRect(r.x, r.y, r.w, r.h);
  c.fillStyle = "#2b2f2e"; c.fillRect(r.x, r.y + 38, r.w, 22);
  for (let i = 0; i < 40; i++) blotch(r.x + R() * r.w, r.y + R() * r.h, 6 + R() * 12, "rgba(120,62,25,0.45)");
  speck(r, ["rgba(20,20,20,0.35)", "rgba(220,220,210,0.2)"], 300, 1.5);
  c.restore();
}

// ---------------------------------------------------------------- geometry
class MeshBuilder {
  constructor() { this.p = []; this.n = []; this.u = []; this.i = []; }
  v(pos, nor, uv) { this.p.push(...pos); this.n.push(...nor); this.u.push(...uv); return this.p.length / 3 - 1; }
  tri(a, b, c) {
    const P = this.p, N = this.n;
    const e1 = [P[b * 3] - P[a * 3], P[b * 3 + 1] - P[a * 3 + 1], P[b * 3 + 2] - P[a * 3 + 2]];
    const e2 = [P[c * 3] - P[a * 3], P[c * 3 + 1] - P[a * 3 + 1], P[c * 3 + 2] - P[a * 3 + 2]];
    const g = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const d = g[0] * (N[a * 3] + N[b * 3] + N[c * 3]) + g[1] * (N[a * 3 + 1] + N[b * 3 + 1] + N[c * 3 + 1]) + g[2] * (N[a * 3 + 2] + N[b * 3 + 2] + N[c * 3 + 2]);
    if (d < 0) this.i.push(a, c, b); else this.i.push(a, b, c);
  }
  // flat convex-solid face (fan), outward judged from `center`
  face(pts, uvs, center) {
    const cen = pts.reduce((s, q) => [s[0] + q[0] / pts.length, s[1] + q[1] / pts.length, s[2] + q[2] / pts.length], [0, 0, 0]);
    const e1 = [pts[1][0] - pts[0][0], pts[1][1] - pts[0][1], pts[1][2] - pts[0][2]];
    const e2 = [pts[2][0] - pts[0][0], pts[2][1] - pts[0][1], pts[2][2] - pts[0][2]];
    let g = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const l = Math.hypot(...g) || 1; g = g.map((x) => x / l);
    const out = [cen[0] - center[0], cen[1] - center[1], cen[2] - center[2]];
    if (g[0] * out[0] + g[1] * out[1] + g[2] * out[2] < 0) g = g.map((x) => -x);
    const ids = pts.map((q, k) => this.v(q, g, uvs[k]));
    for (let k = 1; k < pts.length - 1; k++) this.tri(ids[0], ids[k], ids[k + 1]);
  }
}

function outline(w, d, r, cx, cz, custom) {
  const pts = [], hx = w / 2 - r, hz = d / 2 - r;
  const corners = [[hx, hz, 0], [-hx, hz, 90], [-hx, -hz, 180], [hx, -hz, 270]];
  corners.forEach(([ox, oz, a0], ci) => {
    if (custom && custom[ci]) { custom[ci].forEach((p) => pts.push(p)); return; }
    for (let k = 0; k < 3; k++) {
      const a = ((a0 + k * 45) * Math.PI) / 180;
      pts.push([cx + ox + r * Math.cos(a), cz + oz + r * Math.sin(a)]);
    }
  });
  return pts;
}

function vnormals(pts) {
  const n = pts.length; let area = 0;
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const sg = area > 0 ? 1 : -1;
  const en = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [(sg * dz) / l, (-sg * dx) / l]; };
  return pts.map((p, i) => {
    const e1 = en(pts[(i - 1 + n) % n], p), e2 = en(p, pts[(i + 1) % n]);
    const x = e1[0] + e2[0], z = e1[1] + e2[1], l = Math.hypot(x, z) || 1;
    return [x / l, z / l];
  });
}

const inset = (pts, dd) => { const nn = vnormals(pts); return pts.map((p, i) => [p[0] - nn[i][0] * dd, p[1] - nn[i][1] * dd]); };

// band between two rings of equal count; uvf(uFraction, y) -> [px,py]
function band(b, A, yA, Bp, yB, elev, uvf) {
  const n = A.length, nn = vnormals(A), c = Math.cos(elev), s = Math.sin(elev);
  const cum = [0];
  for (let i = 0; i < n; i++) { const a = A[i], q = A[(i + 1) % n]; cum.push(cum[i] + Math.hypot(q[0] - a[0], q[1] - a[1])); }
  const tot = cum[n], ia = [], ib = [];
  for (let i = 0; i <= n; i++) {
    const j = i % n, nor = [nn[j][0] * c, s, nn[j][1] * c], u = cum[i] / tot;
    ia.push(b.v([A[j][0], yA, A[j][1]], nor, px2uv(...uvf(u, yA))));
    ib.push(b.v([Bp[j][0], yB, Bp[j][1]], nor, px2uv(...uvf(u, yB))));
  }
  for (let i = 0; i < n; i++) { b.tri(ia[i], ia[i + 1], ib[i + 1]); b.tri(ia[i], ib[i + 1], ib[i]); }
}

function cap(b, pts, y, uvf) {
  const cen = pts.reduce((s, q) => [s[0] + q[0] / pts.length, s[1] + q[1] / pts.length], [0, 0]);
  const ic = b.v([cen[0], y, cen[1]], [0, 1, 0], px2uv(...uvf(cen[0], cen[1])));
  const ids = pts.map((q) => b.v([q[0], y, q[1]], [0, 1, 0], px2uv(...uvf(q[0], q[1]))));
  for (let i = 0; i < pts.length; i++) b.tri(ic, ids[i], ids[(i + 1) % pts.length]);
}

// ---------------------------------------------------------------- model
export default function make() {
  const canvas = makeCanvas();
  drawAtlas(canvas.getContext("2d"));
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const b = new MeshBuilder();
  const rubUV = (x, y) => px2uv(REG.rub.x + 20 + ((x * 531 + y * 977) % 100), REG.rub.y + 8 + ((x * 311 + y * 713) % 14));

  // body: chamfer, wall, bevel, top
  const bodyY = { y0: 0.008, y1: 0.014, y2: 0.034, y3: 0.040 };
  const bo = outline(0.30, 0.30, 0.035, 0, 0);
  const bLow = inset(bo, 0.006), bTop = inset(bo, 0.008);
  const bodyUV = (u, y) => [REG.body.x + u * REG.body.w, REG.body.y + (1 - (y - 0.008) / 0.032) * REG.body.h];
  band(b, bLow, bodyY.y0, bo, bodyY.y1, -Math.PI / 4, bodyUV);
  band(b, bo, bodyY.y1, bo, bodyY.y2, 0, bodyUV);
  band(b, bo, bodyY.y2, bTop, bodyY.y3, Math.PI / 4, bodyUV);
  cap(b, bTop, bodyY.y3, (x, z) => [REG.cap.x + ((x + 0.142) / 0.284) * REG.cap.w, REG.cap.y + ((z + 0.142) / 0.284) * REG.cap.h]);

  // platform (glass plate, one corner broken off)
  const broken = [null, null, [[-0.13, -0.08], [-0.106, -0.096], [-0.113, -0.121], [-0.084, -0.145]], null];
  const po = outline(0.26, 0.19, 0.025, 0, -0.05, broken);
  const pTop = inset(po, 0.006);
  const edgeUV = (u, y) => [REG.edge.x + u * REG.edge.w, REG.edge.y + (1 - (y - 0.040) / 0.010) * REG.edge.h * 0.8];
  band(b, po, 0.040, po, 0.046, 0, edgeUV);
  band(b, po, 0.046, pTop, 0.050, Math.PI / 4, edgeUV);
  cap(b, pTop, 0.050, (x, z) => [REG.plat.x + ((x + 0.13) / 0.26) * REG.plat.w, REG.plat.y + ((z + 0.145) / 0.19) * REG.plat.h]);

  // dial window wedge on the front strip
  {
    const x0 = -0.08, x1 = 0.08, zb = 0.07, zf = 0.135, yb = 0.039, yh = 0.058, yl = 0.044;
    const W = REG.win, ctr = [0, 0.045, 0.1];
    const A = [x0, yb, zb], B = [x1, yb, zb], C = [x1, yb, zf], D = [x0, yb, zf];
    const A2 = [x0, yh, zb], B2 = [x1, yh, zb], C2 = [x1, yl, zf], D2 = [x0, yl, zf];
    const wu = (x, z) => px2uv(W.x + ((x + 0.08) / 0.16) * W.w, W.y + ((z - zb) / (zf - zb)) * W.h);
    const m = 0.0065, mz = 0.0057, yAt = (z) => yh + ((yl - yh) * (z - zb)) / (zf - zb);
    const I = [[x0 + m, zb + mz], [x1 - m, zb + mz], [x1 - m, zf - mz], [x0 + m, zf - mz]];
    const it = I.map(([x, z]) => [x, yAt(z), z]), ig = I.map(([x, z]) => [x, yAt(z) - 0.002, z]);
    const O = [A2, B2, C2, D2], U = (p) => wu(p[0], p[2]);
    for (let k = 0; k < 4; k++) {
      const k2 = (k + 1) % 4, q = [O[k], O[k2], it[k2], it[k]];
      b.face(q, q.map(U), ctr);
      const w = [it[k], it[k2], ig[k2], ig[k]];
      const cn = [(it[k][0] + it[k2][0]) / 2, (it[k][1] + ig[k][1]) / 2, (it[k][2] + it[k2][2]) / 2];
      b.face(w, w.map(U), [2 * cn[0] - 0, 2 * cn[1] - 0.05, 2 * cn[2] - 0.1025]); // normal points into the pocket
    }
    b.face(ig, ig.map(U), ctr);
    const r0 = rubUV(1, 1);
    for (const f of [[A, B, B2, A2], [B, C, C2, B2], [C, D, D2, C2], [D, A, A2, D2]]) b.face(f, f.map(() => r0), ctr);
  }

  // zero-adjust thumbwheel poking out of the front wall
  {
    const cy = 0.027, cz = 0.152, rad = 0.011, hl = 0.02, ring = [], ctr = [0, cy, cz];
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; ring.push([Math.cos(a) * rad, Math.sin(a) * rad]); }
    const uv = rubUV(5, 7);
    for (let k = 0; k < 6; k++) {
      const p = ring[k], q = ring[(k + 1) % 6];
      b.face([[-hl, cy + p[0], cz + p[1]], [hl, cy + p[0], cz + p[1]], [hl, cy + q[0], cz + q[1]], [-hl, cy + q[0], cz + q[1]]], [uv, uv, uv, uv], ctr);
    }
    for (const sx of [-hl, hl]) b.face(ring.map((p) => [sx, cy + p[0], cz + p[1]]), ring.map(() => uv), ctr);
  }

  // rubber feet
  for (const [fx, fz] of [[-0.125, -0.125], [0.125, -0.125], [-0.125, 0.125], [0.125, 0.125]]) {
    const bot = [], top = [], ctr = [fx, 0.004, fz];
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + (k * Math.PI) / 2;
      bot.push([fx + Math.cos(a) * 0.022, 0, fz + Math.sin(a) * 0.022]);
      top.push([fx + Math.cos(a) * 0.017, 0.0095, fz + Math.sin(a) * 0.017]);
    }
    const uv = rubUV(fx * 100, fz * 100);
    for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; b.face([bot[k], bot[k2], top[k2], top[k]], [uv, uv, uv, uv], ctr); }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(b.p, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(b.n, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(b.u, 2));
  g.setIndex(b.i);

  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.05 });
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = "bathroom-scale";
  const grp = new THREE.Group();
  grp.name = "bathroom-scale";
  grp.add(mesh);
  return grp;
}
