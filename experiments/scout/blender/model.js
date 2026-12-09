import * as THREE from "three";

// Blender, found as junk: cream base with a pushed-in button plate, a dark
// collar and foot, a clouded and cracked square jar that narrows to the blades,
// a black handle growing out of the +X side, the lid gone, the cord cut short
// and curled against the base. All of it uses one 1024 px canvas texture.

const TS = 1024;
const CELLS = {
  jarOut: { x: 0, y: 0, w: 640, h: 480 },
  dark: { x: 640, y: 0, w: 384, h: 240 },
  steel: { x: 640, y: 240, w: 384, h: 240 },
  base: { x: 0, y: 480, w: 1024, h: 210 },
  jarIn: { x: 0, y: 690, w: 480, h: 334 },
  plate: { x: 500, y: 700, w: 400, h: 187 },
  button: { x: 910, y: 700, w: 100, h: 100 },
  copper: { x: 910, y: 820, w: 60, h: 60 },
};
// 2 px inset so filtering never reaches into the next cell
const uvOf = (c, u, v) => [(c.x + 2 + u * (c.w - 4)) / TS, 1 - (c.y + 2 + (1 - v) * (c.h - 4)) / TS];

// ---- geometry measurements (metres) ----
const JAR_Y0 = 0.172, JAR_Y1 = 0.4005;
const JAR = [
  { y: 0.172, hw: 0.0415, r: 0.028 },
  { y: 0.230, hw: 0.0450, r: 0.026 },
  { y: 0.310, hw: 0.0525, r: 0.022 },
  { y: 0.380, hw: 0.0568, r: 0.018 },
  { y: 0.392, hw: 0.0578, r: 0.0165 },
];
const CZ = -0.010; // jar, collar and handle sit a little back on the base
const wallZ = (y) => (y <= 0.07 ? 0.09 - (0.003 * Math.max(0, y - 0.006)) / 0.064 : 0.087 - (0.008 * Math.min(1, (y - 0.07) / 0.03)));

function jarLevels() {
  const J = [...JAR, { y: JAR_Y1, hw: 0.0585, r: 0.0165 }];
  const at = (y) => {
    for (let i = 0; i < J.length - 1; i++) {
      if (y >= J[i].y && y <= J[i + 1].y) {
        const t = (y - J[i].y) / (J[i + 1].y - J[i].y);
        return [J[i].hw + (J[i + 1].hw - J[i].hw) * t, J[i].r + (J[i + 1].r - J[i].r) * t];
      }
    }
    return [J[J.length - 1].hw, J[J.length - 1].r];
  };
  const out = [];
  let V = 0, next = 0.25;
  for (let y = 0.176; y < 0.4; y += 0.0005) {
    const [hw, r] = at(y);
    const h = hw - 0.003, rr = r - 0.003;
    V += (4 * h * h - (4 - Math.PI) * rr * rr) * 0.0005;
    while (V * 1000 >= next) {
      out.push({ L: next, v: (y - JAR_Y0) / (JAR_Y1 - JAR_Y0) });
      next += 0.25;
    }
  }
  return out;
}

// ---- rounded-rectangle ring, 17 points, starting at the back centre ----
function ringPts(hw, hd, r, dedupe) {
  const pts = [[0, -hd]];
  const corners = [
    [hw - r, -(hd - r), -90],
    [hw - r, hd - r, 0],
    [-(hw - r), hd - r, 90],
    [-(hw - r), -(hd - r), 180],
  ];
  for (const [cx, cz, a0] of corners)
    for (let k = 0; k <= 3; k++) {
      const a = ((a0 + 30 * k) * Math.PI) / 180;
      pts.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]);
    }
  if (!dedupe) return pts;
  const out = [];
  for (const p of pts) {
    const q = out[out.length - 1];
    if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6) out.push(p);
  }
  const f = out[0], l = out[out.length - 1];
  if (out.length > 1 && Math.hypot(f[0] - l[0], f[1] - l[1]) < 1e-6) out.pop();
  return out;
}

class Builder {
  constructor() { this.p = []; this.uv = []; this.idx = []; }
  vert(x, y, z, u, v) { this.p.push(x, y, z); this.uv.push(u, v); return this.p.length / 3 - 1; }
  tri(a, b, c) { this.idx.push(a, b, c); }
  strip(secs, cell, o = {}) {
    const cx = o.cx || 0, cz = o.cz || 0;
    const rings = [];
    for (const s of secs) {
      const pts = ringPts(s.hw, s.hd === undefined ? s.hw : s.hd, s.r, o.dedupe);
      const n = pts.length;
      const len = [0];
      for (let i = 1; i <= n; i++) {
        const a = pts[i - 1], b = pts[i % n];
        len.push(len[i - 1] + Math.hypot(a[0] - b[0], a[1] - b[1]));
      }
      const ids = [];
      for (let i = 0; i <= n; i++) {
        const p = pts[i % n];
        const [U, V] = uvOf(cell, 1 - len[i] / len[n], s.v); // u runs left to right across the front
        ids.push(this.vert(cx + p[0], s.y, cz + p[1], U, V));
      }
      rings.push(ids);
    }
    for (let k = 0; k < rings.length - 1; k++)
      for (let i = 0; i < rings[k].length - 1; i++) {
        const a = rings[k][i], b = rings[k][i + 1], c = rings[k + 1][i + 1], d = rings[k + 1][i];
        this.tri(a, c, b);
        this.tri(a, d, c);
      }
  }
  cap(s, cell, up, o = {}) {
    const cx = o.cx || 0, cz = o.cz || 0;
    const hd = s.hd === undefined ? s.hw : s.hd;
    const pts = ringPts(s.hw, hd, s.r, o.dedupe);
    const n = pts.length;
    const [cu, cv] = uvOf(cell, 0.5, 0.5);
    const c = this.vert(cx, s.y, cz, cu, cv);
    const ids = pts.map((p) => {
      const [U, V] = uvOf(cell, 0.5 + p[0] / (2 * s.hw) * 0.8, 0.5 - p[1] / (2 * hd) * 0.8);
      return this.vert(cx + p[0], s.y, cz + p[1], U, V);
    });
    for (let i = 0; i < n; i++) {
      const a = ids[i], b = ids[(i + 1) % n];
      if (up) this.tri(c, b, a); else this.tri(c, a, b);
    }
  }
  quad(pts, uvs) {
    const ids = pts.map((p, i) => this.vert(p[0], p[1], p[2], uvs[i][0], uvs[i][1]));
    this.tri(ids[0], ids[1], ids[2]);
    this.tri(ids[0], ids[2], ids[3]);
  }
  // prism leaning with the wall: front/back z are functions of y
  slab(xl, xr, y0, y1, zf, zb, cell) {
    const F = [[xl, y0, zf(y0)], [xr, y0, zf(y0)], [xr, y1, zf(y1)], [xl, y1, zf(y1)]];
    const K = [[xl, y0, zb(y0)], [xr, y0, zb(y0)], [xr, y1, zb(y1)], [xl, y1, zb(y1)]];
    const full = [uvOf(cell, 0, 0), uvOf(cell, 1, 0), uvOf(cell, 1, 1), uvOf(cell, 0, 1)];
    const dot = uvOf(cell, 0.5, 0.5);
    const flat = [dot, dot, dot, dot];
    this.quad([F[0], F[1], F[2], F[3]], full);
    this.quad([F[3], F[2], K[2], K[3]], flat);
    this.quad([F[0], K[0], K[1], F[1]], flat);
    this.quad([K[0], F[0], F[3], K[3]], flat);
    this.quad([F[1], K[1], K[2], F[2]], flat);
  }
  sweep(pts, cell, segs, sizeFn, ref, endCap) {
    const n = pts.length;
    const rings = [];
    const frames = [];
    for (let i = 0; i < n; i++) {
      const T = pts[Math.min(n - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize();
      const B = ref.clone().sub(T.clone().multiplyScalar(ref.dot(T))).normalize();
      const N = B.clone().cross(T);
      const { a, b } = sizeFn(i / (n - 1));
      const ids = [];
      for (let j = 0; j <= segs; j++) {
        const th = (2 * Math.PI * j) / segs;
        const p = pts[i].clone().addScaledVector(N, a * Math.cos(th)).addScaledVector(B, b * Math.sin(th));
        const [U, V] = uvOf(cell, i / (n - 1), j / segs);
        ids.push(this.vert(p.x, p.y, p.z, U, V));
      }
      rings.push(ids);
      frames.push({ T, N, B, a, b });
    }
    for (let i = 0; i < n - 1; i++)
      for (let j = 0; j < segs; j++) {
        const A = rings[i][j], B2 = rings[i][j + 1], C = rings[i + 1][j + 1], D = rings[i + 1][j];
        this.tri(A, B2, C);
        this.tri(A, C, D);
      }
    const doCap = (i, forward, capCell) => {
      const f = frames[i];
      const [cu, cv] = uvOf(capCell, 0.5, 0.5);
      const c = this.vert(pts[i].x, pts[i].y, pts[i].z, cu, cv);
      const ids = [];
      for (let j = 0; j < segs; j++) {
        const th = (2 * Math.PI * j) / segs;
        const p = pts[i].clone().addScaledVector(f.N, f.a * Math.cos(th)).addScaledVector(f.B, f.b * Math.sin(th));
        ids.push(this.vert(p.x, p.y, p.z, cu, cv));
      }
      for (let j = 0; j < segs; j++) {
        const a = ids[j], b = ids[(j + 1) % segs];
        if (forward) this.tri(c, a, b); else this.tri(c, b, a);
      }
    };
    doCap(0, false, cell);
    doCap(n - 1, true, endCap || cell);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    return g;
  }
}

// ---- texture ----
function paint() {
  const c = document.createElement("canvas");
  c.width = c.height = TS;
  const g = c.getContext("2d");
  let seed = 20261209;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const inCell = (cell, fn) => {
    g.save(); g.beginPath(); g.rect(cell.x, cell.y, cell.w, cell.h); g.clip(); g.translate(cell.x, cell.y);
    fn(cell.w, cell.h); g.restore();
  };
  const blot = (x, y, r, rgb, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  const speck = (w, h, n, A, B, amax) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = `rgba(${rnd() < 0.5 ? A : B},${rnd() * amax})`;
      g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
    }
  };
  const levels = jarLevels();

  const crack = (pts, w) => {
    g.lineJoin = "round"; g.lineCap = "round";
    g.strokeStyle = "rgba(35,35,38,0.9)"; g.lineWidth = w;
    g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke();
    g.strokeStyle = "rgba(255,255,252,0.95)"; g.lineWidth = Math.max(1, w * 0.5);
    g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0] + 1.5, p[1]) : g.moveTo(p[0] + 1.5, p[1]))); g.stroke();
  };
  const jag = (x0, y0, x1, y1, n, amp) => {
    const out = [[x0, y0]];
    for (let i = 1; i < n; i++) {
      const t = i / n;
      out.push([x0 + (x1 - x0) * t + (rnd() - 0.5) * amp, y0 + (y1 - y0) * t + (rnd() - 0.3) * amp * 0.3]);
    }
    out.push([x1, y1]);
    return out;
  };

  const drawJar = (w, h, print) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = "rgba(208,218,214,0.58)"; g.fillRect(0, 0, w, h);
    const k = w / 640;
    for (let i = 0; i < 110; i++) {
      const light = rnd() < 0.55;
      blot(rnd() * w, rnd() * h, (18 + rnd() * 60) * k, light ? "244,246,240" : "150,148,112", light ? 0.28 : 0.2);
    }
    // residue and limescale at the bottom, a mineral line higher up
    const gr = g.createLinearGradient(0, h, 0, h * 0.62);
    gr.addColorStop(0, "rgba(140,112,62,0.62)"); gr.addColorStop(1, "rgba(140,112,62,0)");
    g.fillStyle = gr; g.fillRect(0, h * 0.62, w, h * 0.38);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(250,248,235,${0.1 + rnd() * 0.2})`;
      const x = rnd() * w, y = rnd() * h * 0.7;
      g.fillRect(x, y, 1 + rnd() * 3, 10 + rnd() * h * 0.3);
    }
    g.fillStyle = "rgba(236,230,208,0.5)";
    for (let x = 0; x < w; x += 8) g.fillRect(x, h * 0.66 + Math.sin(x * 0.07) * 3 + rnd() * 3, 9, 5 + rnd() * 5);
    // printed measuring marks, front face
    if (print) {
      g.fillStyle = "rgba(28,32,38,0.92)";
      g.font = `bold ${Math.round(h * 0.034)}px sans-serif`;
      g.textBaseline = "middle"; g.textAlign = "left";
      levels.forEach((lv) => {
        const y = h * (1 - lv.v);
        const major = Math.abs(lv.L % 0.5) < 1e-6;
        const x0 = w * (major ? 0.45 : 0.472), x1 = w * 0.535;
        g.fillRect(x0, y - 1.5, x1 - x0, major ? 3 : 2);
        if (major) g.fillText(lv.L === 0.5 ? "0.5 L" : (lv.L % 1 ? lv.L.toFixed(1) : lv.L.toFixed(0)) + " L", w * 0.545, y);
        else g.fillRect(x1, y - 1, w * 0.012, 2);
      });
      g.font = `bold ${Math.round(h * 0.03)}px sans-serif`;
      g.textAlign = "center";
      g.fillStyle = "rgba(28,32,38,0.8)";
      g.fillText("MAX", w * 0.5, h * 0.13);
      // wear on the print
      for (let i = 0; i < 30; i++) blot(w * (0.42 + rnd() * 0.18), rnd() * h, (4 + rnd() * 10) * k, "205,214,208", 0.7);
    }
    // cracks: one long split from the rim, one star low on the left
    crack(jag(w * 0.62, 0, w * 0.55, h * 0.58, 9, 18 * k), 3.2 * k);
    crack(jag(w * 0.57, h * 0.30, w * 0.66, h * 0.46, 5, 12 * k), 2.2 * k);
    crack(jag(w * 0.55, h * 0.58, w * 0.50, h * 0.74, 4, 12 * k), 2.4 * k);
    const sx = w * 0.40, sy = h * 0.78;
    for (let a = 0; a < 7; a++) {
      const ang = a * 0.9 + 0.3, L = (40 + rnd() * 70) * k;
      crack(jag(sx, sy, sx + Math.cos(ang) * L, sy + Math.sin(ang) * L, 4, 10 * k), 2.2 * k);
    }
  };

  // jar, printed outside
  inCell(CELLS.jarOut, (w, h) => drawJar(w, h, true));
  // jar, plain inside
  inCell(CELLS.jarIn, (w, h) => drawJar(w, h, false));

  // dark plastic: collar, foot, hub, handle, cord
  inCell(CELLS.dark, (w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#2a2927"); gr.addColorStop(1, "#171615");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    speck(w, h, 2500, "90,88,84", "0,0,0", 0.22);
    for (let i = 0; i < 40; i++) {
      g.strokeStyle = `rgba(150,148,140,${0.08 + rnd() * 0.12})`; g.lineWidth = 1 + rnd();
      const x = rnd() * w, y = rnd() * h;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 40, y + (rnd() - 0.5) * 12); g.stroke();
    }
    for (let i = 0; i < 18; i++) blot(rnd() * w, rnd() * h, 12 + rnd() * 30, "200,190,150", 0.12);
    for (let i = 0; i < 10; i++) blot(rnd() * w, rnd() * h * 0.5 + h * 0.5, 10 + rnd() * 25, "150,115,70", 0.18);
  });

  // steel: blades and hub
  inCell(CELLS.steel, (w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, "#a9acaa"); gr.addColorStop(0.5, "#c6c8c4"); gr.addColorStop(1, "#8f9290");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 300; i++) {
      g.fillStyle = `rgba(${rnd() < 0.5 ? "255,255,255" : "40,40,40"},${rnd() * 0.12})`;
      g.fillRect(0, rnd() * h, w, 1 + rnd());
    }
    for (let i = 0; i < 40; i++) blot(rnd() * w, rnd() * h, 8 + rnd() * 30, "150,72,28", 0.45);
    for (let i = 0; i < 12; i++) blot(rnd() * w, rnd() * h, 6 + rnd() * 16, "70,40,24", 0.5);
  });

  // base: yellowed cream plastic, wrapping round, front centre at x = 512
  inCell(CELLS.base, (w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#e4dabb"); gr.addColorStop(0.5, "#d6caa6"); gr.addColorStop(0.85, "#bdae86"); gr.addColorStop(1, "#8a7c59");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) blot(rnd() * w, rnd() * h, 30 + rnd() * 80, rnd() < 0.6 ? "172,140,58" : "120,100,70", 0.08 + rnd() * 0.1);
    speck(w, h, 5000, "60,50,35", "250,245,225", 0.18);
    // dark foot band
    g.fillStyle = "#2b2724"; g.fillRect(0, h - 12, w, 12);
    g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(0, h - 17, w, 5);
    // retro stripe
    g.fillStyle = "rgba(98,66,44,0.85)"; g.fillRect(0, 20, w, 5);
    g.fillStyle = "rgba(98,66,44,0.6)"; g.fillRect(0, 29, w, 2);
    // drips and stains
    for (let i = 0; i < 60; i++) {
      const x = rnd() * w, y0 = rnd() * h * 0.5, len = 20 + rnd() * 90, ww = 2 + rnd() * 5;
      const dg = g.createLinearGradient(0, y0, 0, y0 + len);
      dg.addColorStop(0, "rgba(110,85,50,0)"); dg.addColorStop(0.3, "rgba(110,85,50,0.2)"); dg.addColorStop(1, "rgba(110,85,50,0)");
      g.fillStyle = dg; g.fillRect(x, y0, ww, len);
    }
    // dried smoothie splashes, front right
    for (let i = 0; i < 22; i++) {
      const x = 560 + rnd() * 200, y = 15 + rnd() * 120;
      blot(x, y, 3 + rnd() * 12, rnd() < 0.5 ? "150,64,78" : "96,120,60", 0.35 + rnd() * 0.3);
    }
    // rust at the foot
    for (let i = 0; i < 40; i++) blot(rnd() * w, h - 14 - rnd() * 26, 4 + rnd() * 12, "150,72,28", 0.3);
    // scuffs
    for (let i = 0; i < 40; i++) {
      g.strokeStyle = `rgba(245,240,225,${0.15 + rnd() * 0.2})`; g.lineWidth = 1 + rnd();
      const x = rnd() * w, y = rnd() * h * 0.8;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 + rnd() * 30, y + (rnd() - 0.5) * 8); g.stroke();
    }
    // brand above the button plate, worn
    g.font = "bold 24px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    try { g.letterSpacing = "4px"; } catch (e) { /* older canvas */ }
    g.fillStyle = "rgba(92,60,40,0.82)"; g.fillText("BLENDRO", 516, 58);
    try { g.letterSpacing = "0px"; } catch (e) { /* older canvas */ }
    for (let i = 0; i < 20; i++) blot(450 + rnd() * 130, 50 + rnd() * 18, 2 + rnd() * 5, "214,204,170", 0.7);
    // rating sticker on the left side
    g.fillStyle = "#e9e3d0"; g.fillRect(190, 72, 140, 66);
    g.fillStyle = "rgba(60,55,50,0.8)"; g.font = "bold 11px sans-serif"; g.textAlign = "left";
    g.fillText("MODEL B-500", 198, 86);
    g.font = "9px sans-serif";
    g.fillText("120 V   60 Hz   400 W", 198, 102); g.fillText("5 SPEED   PULSE", 198, 114); g.fillText("NOT FOR DISHWASHER", 198, 126);
    blot(310, 134, 16, "120,95,55", 0.5);
    // cord grommet at the back, either side of the seam
    g.fillStyle = "#1c1a19";
    g.beginPath(); g.arc(0, 147, 13, 0, 7); g.fill(); g.beginPath(); g.arc(w, 147, 13, 0, 7); g.fill();
  });

  // button plate: dark, faded labels, dark wells round each button
  inCell(CELLS.plate, (w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#343231"); gr.addColorStop(1, "#242322");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(210,205,190,0.25)"; g.lineWidth = 3; g.strokeRect(5, 5, w - 10, h - 10);
    const xs = [-30, -10, 10, 30].map((mm) => (mm + 45) * (w / 90));
    const labels = ["STIR", "MIX", "PUREE", "PULSE"];
    g.font = "bold 20px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    xs.forEach((x, i) => {
      g.fillStyle = "rgba(226,214,180,0.62)"; g.fillText(labels[i], x, 38);
      g.fillStyle = "#0b0b0b";
      g.beginPath(); g.roundRect(x - 40, 109 - 54, 80, 108, 10); g.fill();
    });
    speck(w, h, 800, "200,190,160", "0,0,0", 0.2);
    for (let i = 0; i < 10; i++) blot(rnd() * w, rnd() * h, 10 + rnd() * 25, "170,130,70", 0.18);
  });

  inCell(CELLS.button, (w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#5a5755"); gr.addColorStop(1, "#3c3a38");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    speck(w, h, 200, "200,190,170", "0,0,0", 0.2);
    blot(50, 50, 30, "170,130,70", 0.2);
  });
  inCell(CELLS.copper, (w, h) => { g.fillStyle = "#b5703a"; g.fillRect(0, 0, w, h); blot(30, 30, 20, "230,160,100", 0.5); });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const tex = paint();
  const mk = (o) => new THREE.MeshStandardMaterial({ map: tex, color: 0xffffff, ...o });
  const matBase = mk({ roughness: 0.55, metalness: 0 });
  const matDark = mk({ roughness: 0.5, metalness: 0, side: THREE.DoubleSide });
  const matSteel = mk({ roughness: 0.4, metalness: 0.35, side: THREE.DoubleSide });
  const matJarOut = mk({ roughness: 0.4, metalness: 0, transparent: true, depthWrite: false });
  const matJarIn = mk({ roughness: 0.4, metalness: 0, transparent: true, depthWrite: false, side: THREE.BackSide });

  const bBase = new Builder(), bDark = new Builder(), bSteel = new Builder(), bOut = new Builder(), bIn = new Builder();

  // base body
  const baseTop = 0.1115;
  const baseSecs = [
    { y: 0, hw: 0.070, hd: 0.080, r: 0.016 },
    { y: 0.006, hw: 0.0795, hd: 0.090, r: 0.022 },
    { y: 0.070, hw: 0.0765, hd: 0.087, r: 0.024 },
    { y: 0.100, hw: 0.0690, hd: 0.079, r: 0.030 },
    { y: baseTop, hw: 0.0620, hd: 0.072, r: 0.030 },
  ].map((s) => ({ ...s, v: s.y / baseTop }));
  bBase.strip(baseSecs, CELLS.base);
  bBase.cap(baseSecs[4], CELLS.base, true);
  bDark.cap(baseSecs[0], CELLS.dark, false);

  // button plate leaning with the front wall, and four buttons pushed in
  const y0 = 0.036, y1 = 0.078;
  const plateFront = (y) => wallZ(y) + 0.0045;
  bDark.slab(-0.045, 0.045, y0, y1, plateFront, (y) => wallZ(y) - 0.002, CELLS.plate);
  [-0.030, -0.010, 0.010, 0.030].forEach((x, i) => {
    const out = [0.0014, 0.0010, 0.0026, 0.0008][i];
    bDark.slab(x - 0.008, x + 0.008, 0.0425, 0.0645, (y) => plateFront(y) + out, (y) => plateFront(y) - 0.001, CELLS.button);
  });

  // collar on the base, then the jar's foot seating in it
  bDark.strip([
    { y: 0.1105, hw: 0.0600, r: 0.030, v: 0 },
    { y: 0.122, hw: 0.0592, r: 0.030, v: 0.6 },
    { y: 0.130, hw: 0.0578, r: 0.029, v: 1 },
    { y: 0.130, hw: 0.0528, r: 0.026, v: 1 },
  ], CELLS.dark, { cz: CZ });
  const foot = [
    [0.128, 0.0500], [0.139, 0.0500], [0.1415, 0.0550], [0.150, 0.0550], [0.153, 0.0470], [0.172, 0.0436], [0.176, 0.0430],
  ].map(([y, hw]) => ({ y, hw, r: 0.028, v: (y - 0.128) / 0.048 }));
  bDark.strip(foot, CELLS.dark, { cz: CZ });
  bDark.cap(foot[foot.length - 1], CELLS.dark, true, { cz: CZ });

  // jar: outer shell (printed) and inner shell (plain), a hair apart
  const jv = (y) => (y - JAR_Y0) / (JAR_Y1 - JAR_Y0);
  const outer = [
    ...JAR,
    { y: 0.3985, hw: 0.0610, r: 0.018 },
    { y: 0.4005, hw: 0.0610, r: 0.018 },
    { y: 0.4005, hw: 0.0585, r: 0.0165 },
  ].map((s) => ({ ...s, v: jv(s.y) }));
  bOut.strip(outer, CELLS.jarOut, { cz: CZ });
  const t = 0.0015;
  const inner = [...JAR, { y: 0.399, hw: 0.0578, r: 0.0165 }].map((s) => ({ y: s.y, hw: s.hw - t, r: s.r - t, v: jv(s.y) }));
  bIn.strip(inner, CELLS.jarIn, { cz: CZ });

  // blades on the floor: hub, and four blades, one bent
  const hub = [{ y: 0.176, hw: 0.0105, r: 0.0105, v: 0 }, { y: 0.190, hw: 0.0075, r: 0.0075, v: 1 }];
  bSteel.strip(hub, CELLS.steel, { cz: CZ, dedupe: true });
  bSteel.cap(hub[1], CELLS.steel, true, { cz: CZ, dedupe: true });
  const tilts = [28, -20, 28, -20].map((d) => (d * Math.PI) / 180);
  tilts[3] = (-62 * Math.PI) / 180;
  for (let a = 0; a < 4; a++) {
    const ang = a * Math.PI / 2 + 0.35, tl = tilts[a];
    const d = [Math.cos(ang), Math.sin(ang)], s = [-Math.sin(ang), Math.cos(ang)];
    const r0 = 0.007, L = a === 1 ? 0.024 : 0.030, h0 = 0.186;
    const r1 = r0 + L * Math.cos(tl), h1 = h0 + L * Math.sin(tl);
    const P = (r, h, w) => [d[0] * r + s[0] * w, h, CZ + d[1] * r + s[1] * w];
    bSteel.quad([P(r0, h0, -0.005), P(r0, h0, 0.005), P(r1, h1, 0.008), P(r1, h1, -0.008)],
      [uvOf(CELLS.steel, 0.1, 0.1), uvOf(CELLS.steel, 0.9, 0.1), uvOf(CELLS.steel, 0.9, 0.9), uvOf(CELLS.steel, 0.1, 0.9)]);
  }

  // handle: one loop growing out of the +X wall
  const handlePath = new THREE.CatmullRomCurve3([
    [0.0556, 0.372], [0.072, 0.381], [0.087, 0.355], [0.090, 0.305], [0.085, 0.262], [0.070, 0.232], [0.0437, 0.222],
  ].map(([x, y]) => new THREE.Vector3(x, y, CZ)), false, "catmullrom", 0.5).getPoints(12);
  bDark.sweep(handlePath, CELLS.dark, 6, (t) => {
    const e = Math.pow(Math.abs(2 * t - 1), 4);
    return { a: 0.0068 * (1 + 0.5 * e), b: 0.0105 * (1 + 0.45 * e) };
  }, new THREE.Vector3(0, 0, 1));

  // power cord cut short, curled round the +X back corner against the base
  const cordPts = new THREE.CatmullRomCurve3([
    [0, -0.078], [0.002, -0.0925], [0.018, -0.0955], [0.040, -0.0945], [0.0552, -0.0924], [0.0686, -0.0888],
    [0.0783, -0.0791], [0.0819, -0.0657], [0.0830, -0.045], [0.0830, -0.020],
  ].map(([x, z]) => new THREE.Vector3(x, 0.035, z)), false, "catmullrom", 0.5).getPoints(14);
  bDark.sweep(cordPts, CELLS.dark, 6, () => ({ a: 0.0035, b: 0.0035 }), new THREE.Vector3(0, 1, 0), CELLS.copper);

  const group = new THREE.Group();
  group.name = "blender";
  const add = (b, m, order) => {
    const mesh = new THREE.Mesh(b.geometry(), m);
    if (order) mesh.renderOrder = order;
    group.add(mesh);
    return mesh;
  };
  add(bBase, matBase);
  add(bDark, matDark);
  add(bSteel, matSteel);
  add(bIn, matJarIn, 1);
  add(bOut, matJarOut, 2);
  return group;
}
