import * as THREE from "three";

// Drink pack: a case of 24 half-litre water bottles (4 x 6) in a cardboard tray,
// as found: shrink film torn open, tray walls crushed at one corner, 9 bottles gone.
// Built in millimetres, scaled to metres at the end. X = 260 (4 rows), Z = 390 (6 deep), Y up.

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- geometry accumulator ----------
class Acc {
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.i = []; }
  v(x, y, z, nx, ny, nz, u, vv, col = [1, 1, 1]) {
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.uv.push(u, vv); this.c.push(col[0], col[1], col[2]);
    return this.p.length / 3 - 1;
  }
  tri(a, b, c) {
    const P = this.p, N = this.n;
    const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2];
    const e1 = [P[b * 3] - ax, P[b * 3 + 1] - ay, P[b * 3 + 2] - az];
    const e2 = [P[c * 3] - ax, P[c * 3 + 1] - ay, P[c * 3 + 2] - az];
    const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const nx = N[a * 3] + N[b * 3] + N[c * 3], ny = N[a * 3 + 1] + N[b * 3 + 1] + N[c * 3 + 1], nz = N[a * 3 + 2] + N[b * 3 + 2] + N[c * 3 + 2];
    if (cr[0] * nx + cr[1] * ny + cr[2] * nz < 0) this.i.push(a, c, b); else this.i.push(a, b, c);
  }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p.map((x) => x * 0.001), 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i);
    return g;
  }
}

// ---------- atlas layout (1024 x 1024 canvas pixels) ----------
const ATLAS = 1024;
const U = (px) => px / ATLAS;
const V = (py) => 1 - py / ATLAS;
const REG = {
  body: { x: 0, y: 0, w: 512, h: 286 },          // bottle body label strip, wraps 8 faces
  shoulder: { x: 20, y: 302, w: 220, h: 30 },     // bottle plastic, shoulder
  neck: { x: 20, y: 340, w: 220, h: 20 },         // bottle neck: flange, short neck
  cap: { x: 276, y: 302, w: 220, h: 24 },         // bottle cap side: ribs, tamper ring
  capTop: { x: 276, y: 332, w: 32, h: 32 },       // bottle cap top
  floor: { x: 512, y: 0, w: 260, h: 390 },        // tray floor, 1 px per mm
  outLong: { x: 0, y: 870, w: 780, h: 40 },       // tray outer long wall, 2 px per mm
  outShort: { x: 0, y: 915, w: 520, h: 40 },
  inLong: { x: 0, y: 960, w: 780, h: 40 },
  inShort: { x: 0, y: 1002, w: 520, h: 20 },
  edge: { x: 800, y: 400, w: 160, h: 20 },        // cut cardboard edge
  film: { x: 0, y: 700, w: 1024, h: 165 },        // shrink film print
};

function drawAtlas() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = ATLAS;
  const g = cv.getContext("2d");
  const r = rng(11);
  g.fillStyle = "#7d8486";
  g.fillRect(0, 0, ATLAS, ATLAS);

  const speckle = (x, y, w, h, n, cols, size = 1.6) => {
    for (let k = 0; k < n; k++) {
      g.fillStyle = cols[Math.floor(r() * cols.length)];
      g.fillRect(x + r() * w, y + r() * h, size * (0.5 + r()), size * (0.5 + r()));
    }
  };

  // --- bottle body strip: 512 x 286 px, 8 faces of 64 px; circumference 211 mm, height 118 mm
  let gr = g.createLinearGradient(0, 0, 0, 286);
  gr.addColorStop(0, "#a9c3cb"); gr.addColorStop(1, "#94b0b8");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 286);
  for (let i = 0; i < 8; i++) {
    const lg = g.createLinearGradient(i * 64, 0, i * 64 + 64, 0);
    lg.addColorStop(0, "rgba(255,255,255,0)"); lg.addColorStop(0.5, "rgba(255,255,255,0.28)"); lg.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = lg; g.fillRect(i * 64, 0, 64, 286);
  }
  // grip ridges above and below the label
  g.fillStyle = "rgba(90,115,125,0.35)";
  for (const y of [14, 26, 38, 244, 256, 268]) g.fillRect(0, y, 512, 3);
  // paper-thin printed label wrapping the middle
  g.fillStyle = "#1d5e93"; g.fillRect(0, 58, 512, 168);
  g.fillStyle = "#f1f4f2"; g.fillRect(0, 58, 512, 7); g.fillRect(0, 219, 512, 7);
  // wave
  g.fillStyle = "rgba(255,255,255,0.85)";
  g.beginPath(); g.moveTo(0, 196);
  for (let x = 0; x <= 512; x += 8) g.lineTo(x, 190 + Math.sin(x / 15) * 7);
  for (let x = 512; x >= 0; x -= 8) g.lineTo(x, 204 + Math.sin(x / 15 + 1) * 7);
  g.closePath(); g.fill();
  g.fillStyle = "rgba(120,190,230,0.7)";
  g.beginPath(); g.moveTo(0, 206);
  for (let x = 0; x <= 512; x += 8) g.lineTo(x, 209 + Math.sin(x / 15 + 2) * 6);
  g.lineTo(512, 219); g.lineTo(0, 219); g.closePath(); g.fill();
  // name, twice round
  g.textAlign = "center"; g.fillStyle = "#ffffff";
  for (const cx of [160, 416]) {
    g.font = "bold 62px 'Trebuchet MS', Arial, sans-serif"; g.fillText("ZELLA", cx, 128);
    g.font = "bold 17px Arial, sans-serif"; g.fillText("NATURAL SPRING WATER", cx, 152);
    g.font = "bold 22px Arial, sans-serif"; g.fillText("500 ml", cx, 178);
  }
  // barcode patch and small print between
  for (const cx of [32, 288]) {
    g.fillStyle = "#f1f4f2"; g.fillRect(cx - 28, 96, 56, 62);
    g.fillStyle = "#222";
    for (let k = 0; k < 18; k++) g.fillRect(cx - 24 + k * 2.7, 102, 1 + (k % 3), 36);
    g.font = "10px Arial"; g.fillStyle = "#e6ecef"; g.fillText("RECYCLE", cx, 76);
  }
  // wear: scuffs, torn label edge, dirt
  for (let k = 0; k < 70; k++) {
    g.strokeStyle = `rgba(235,240,240,${0.1 + r() * 0.3})`; g.lineWidth = 1 + r() * 1.5;
    const x = r() * 512, y = 58 + r() * 168;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 30, y + (r() - 0.5) * 8); g.stroke();
  }
  g.fillStyle = "#c9d6d8";
  for (const x of [70, 190, 300, 440]) { g.beginPath(); g.moveTo(x, 58); g.lineTo(x + 22, 58); g.lineTo(x + 8, 58 + 10 + r() * 14); g.closePath(); g.fill(); }
  for (let k = 0; k < 14; k++) {
    const x = r() * 512, y = r() * 286, rad = 14 + r() * 40;
    const rg = g.createRadialGradient(x, y, 0, x, y, rad);
    rg.addColorStop(0, "rgba(110,90,50,0.22)"); rg.addColorStop(1, "rgba(110,90,50,0)");
    g.fillStyle = rg; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // --- bottle shoulder, neck and cap patches
  gr = g.createLinearGradient(0, 302, 0, 332);
  gr.addColorStop(0, "#9db8c0"); gr.addColorStop(1, "#b5ccd2");
  g.fillStyle = gr; g.fillRect(20, 302, 220, 30);
  speckle(20, 302, 220, 30, 50, ["rgba(90,80,50,0.25)", "rgba(255,255,255,0.2)"]);
  // neck: plain plastic, a small flange at its foot
  g.fillStyle = "#b3cbd1"; g.fillRect(20, 340, 220, 20);
  g.fillStyle = "#cfe0e4"; g.fillRect(20, 354, 220, 6);
  g.fillStyle = "rgba(60,80,90,0.35)"; g.fillRect(20, 353, 220, 1);
  // cap side: dark blue, fine vertical ribs on the upper 2/3, smooth tamper ring below
  g.fillStyle = "#15406c"; g.fillRect(276, 302, 220, 24);
  g.fillStyle = "#0c2d50";
  for (let x = 276; x < 496; x += 2.75) g.fillRect(x, 302, 1.1, 15);
  g.fillStyle = "rgba(120,170,215,0.30)";
  for (let x = 277.4; x < 496; x += 2.75) g.fillRect(x, 302, 0.8, 15);
  g.fillStyle = "#0a2644"; g.fillRect(276, 317, 220, 1.5);       // the break line above the tamper ring
  g.fillStyle = "#19497a"; g.fillRect(276, 319, 220, 7);          // tamper ring
  g.fillStyle = "#0a2644";
  for (let x = 276; x < 496; x += 11) g.fillRect(x, 319, 1, 5);   // its little bridges
  // cap top
  g.fillStyle = "#1d518a"; g.fillRect(276, 332, 32, 32);
  g.strokeStyle = "rgba(210,230,245,0.35)"; g.lineWidth = 1.2; g.beginPath(); g.arc(292, 348, 12, 0, 7); g.stroke();

  // --- tray floor: kraft board
  const kraft = (x, y, w, h, base = "#a98458") => {
    g.fillStyle = base; g.fillRect(x, y, w, h);
    for (let k = 0; k < w * h / 60; k++) {
      g.fillStyle = r() > 0.5 ? "rgba(70,45,20,0.10)" : "rgba(235,200,150,0.10)";
      g.fillRect(x + r() * w, y + r() * h, 1 + r() * 7, 1);
    }
    speckle(x, y, w, h, w * h / 140, ["rgba(60,40,20,0.3)", "rgba(250,225,180,0.25)"], 1.3);
  };
  kraft(512, 0, 260, 390);
  // rings where bottles stood, and wet stains
  for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) {
    const cx = 512 + 130 + (i - 1.5) * 65, cy = 195 + (j - 2.5) * 65;
    g.fillStyle = "rgba(70,45,20,0.16)"; g.beginPath(); g.arc(cx, cy, 31, 0, 7); g.fill();
    g.strokeStyle = "rgba(60,38,16,0.42)"; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 31, 0, 7); g.stroke();
  }
  for (let k = 0; k < 7; k++) {
    const x = 512 + r() * 260, y = r() * 390, rad = 25 + r() * 60;
    const rg = g.createRadialGradient(x, y, 0, x, y, rad);
    rg.addColorStop(0, "rgba(60,40,20,0.3)"); rg.addColorStop(0.8, "rgba(60,40,20,0.12)"); rg.addColorStop(1, "rgba(60,40,20,0)");
    g.fillStyle = rg; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // --- tray walls: outer printed, inner plain
  const printWall = (R, label) => {
    kraft(R.x, R.y, R.w, R.h);
    g.fillStyle = "#1d5e93"; g.fillRect(R.x, R.y + 8, R.w, 20);
    g.fillStyle = "#f1f4f2"; g.textAlign = "left"; g.font = "bold 15px Arial, sans-serif";
    for (let x = R.x + 14; x < R.x + R.w - 40; x += 260) g.fillText(label, x, R.y + 23);
    for (let k = 0; k < 5; k++) {
      const rg = g.createLinearGradient(0, R.y, 0, R.y + R.h);
      rg.addColorStop(0, "rgba(60,40,20,0)"); rg.addColorStop(1, "rgba(60,40,20,0.25)");
    }
    for (let k = 0; k < 8; k++) {
      const x = R.x + r() * R.w, rad = 20 + r() * 40;
      const rg = g.createRadialGradient(x, R.y + R.h, 0, x, R.y + R.h, rad);
      rg.addColorStop(0, "rgba(50,35,20,0.4)"); rg.addColorStop(1, "rgba(50,35,20,0)");
      g.fillStyle = rg; g.fillRect(x - rad, R.y, rad * 2, R.h);
    }
  };
  printWall(REG.outLong, "ZELLA SPRING  24 x 500 ml");
  printWall(REG.outShort, "ZELLA SPRING  24 x 500 ml");
  kraft(REG.inLong.x, REG.inLong.y, REG.inLong.w, REG.inLong.h, "#9a7650");
  kraft(REG.inShort.x, REG.inShort.y, REG.inShort.w, REG.inShort.h, "#9a7650");
  kraft(REG.edge.x, REG.edge.y, REG.edge.w, REG.edge.h, "#c8a273");
  g.fillStyle = "rgba(90,60,30,0.35)";
  for (let x = REG.edge.x; x < REG.edge.x + REG.edge.w; x += 5) g.fillRect(x, REG.edge.y + 6, 2, 8);

  // --- shrink film: mostly clear, a printed band, creases, grime
  const F = REG.film;
  g.clearRect(F.x, F.y, F.w, F.h);
  g.fillStyle = "rgba(235,244,248,0.16)"; g.fillRect(F.x, F.y, F.w, F.h);
  // band: heights 64..127 mm  (py = 865 - y * 0.786)
  g.fillStyle = "rgba(24,92,150,0.55)"; g.fillRect(F.x, 770, F.w, 40);
  g.fillStyle = "rgba(255,255,255,0.9)"; g.fillRect(F.x, 770, F.w, 2); g.fillRect(F.x, 808, F.w, 2);
  g.textAlign = "left"; g.font = "bold 30px 'Trebuchet MS', Arial, sans-serif";
  for (let x = 30; x < 1000; x += 330) {
    g.fillStyle = "rgba(255,255,255,0.95)"; g.fillText("ZELLA SPRING", x, 798);
    g.font = "bold 16px Arial, sans-serif"; g.fillText("24 x 500 ml", x + 218, 790); g.fillText("SPRING WATER", x + 218, 806);
    g.font = "bold 30px 'Trebuchet MS', Arial, sans-serif";
  }
  for (let k = 0; k < 60; k++) {
    g.strokeStyle = `rgba(255,255,255,${0.15 + r() * 0.35})`; g.lineWidth = 1 + r() * 2;
    const x = r() * 1024, y = 700 + r() * 165;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r() - 0.5) * 60, y + (r() - 0.5) * 30, x + (r() - 0.5) * 80, y + (r() - 0.5) * 40); g.stroke();
  }
  for (let k = 0; k < 18; k++) {
    const x = r() * 1024, y = 700 + r() * 165, rad = 10 + r() * 30;
    const rg = g.createRadialGradient(x, y, 0, x, y, rad);
    rg.addColorStop(0, "rgba(120,100,60,0.25)"); rg.addColorStop(1, "rgba(120,100,60,0)");
    g.fillStyle = rg; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------- one bottle: 8-sided, flats facing the neighbours ----------
// Half-litre water bottle, 64 mm across, 202 mm tall. The cap is the smallest, darkest part:
// 30 mm across and 9.5 mm tall, a little wider than the 25 mm neck. The flange, the tamper ring
// and the cap's ribs are drawn on the texture, not modelled.
function addBottle(acc, mat, tint, capped) {
  const S = 8;
  const P = new THREE.Vector3(), N = new THREE.Vector3();
  // a ring of vertices at radius r, height y; n = [radial, vertical] components of the normal
  const put = (r, y, n, u, vv) => {
    const out = [];
    const l = Math.hypot(n[0], n[1]);
    for (let i = 0; i <= S; i++) {
      const a = (i + 0.5) * Math.PI * 2 / S;
      P.set(Math.cos(a) * r, y, Math.sin(a) * r).applyMatrix4(mat);
      N.set(Math.cos(a) * n[0] / l, n[1] / l, Math.sin(a) * n[0] / l).transformDirection(mat);
      out.push(acc.v(P.x, P.y, P.z, N.x, N.y, N.z, u(i), vv, tint));
    }
    return out;
  };
  const band = (a, b) => { for (let i = 0; i < S; i++) acc.quad(a[i], a[i + 1], b[i + 1], b[i]); };
  const B = REG.body, Sh = REG.shoulder, Nk = REG.neck, C = REG.cap, CT = REG.capTop;
  const ub = (i) => U(B.x + 1 + (i / S) * (B.w - 2));
  const us = (i) => U(Sh.x + (i / S) * Sh.w);
  const un = (i) => U(Nk.x + (i / S) * Nk.w);
  const uc = (i) => U(C.x + (i / S) * C.w);
  const vb = (y) => V(B.y + (1 - y / 118) * B.h);

  // body, 118 mm, then a round shoulder in two steps up to the 12 mm neck
  const b0 = put(33, 0, [1, 0.02], ub, vb(0.5));
  const b1 = put(34.5, 118, [1, 0.12], ub, vb(117.5));
  band(b0, b1);
  const s1 = put(29, 146, [1, 0.75], us, V(Sh.y + 14));
  const s2 = put(12.5, 180, [0.5, 1], us, V(Sh.y + 29));
  band(b1, s1); band(s1, s2);
  // neck 12.5 mm tall; the flange sits at its foot, the tamper ring skirt at its top
  const n0 = put(12.5, 180, [1, 0], un, V(Nk.y + 19));
  const n1 = put(13.5, 192.5, [1, -0.05], un, V(Nk.y + 1));
  band(n0, n1);
  if (capped) {
    // cap: 30 mm across, 9.5 mm tall, flat top
    const c0 = put(15, 192.5, [1, 0], uc, V(C.y + 23));
    const c1 = put(15, 202, [1, 0], uc, V(C.y + 1));
    band(c0, c1);
    // top as a fan: rim vertices need their own uv on the cap-top patch
    const rim = [];
    for (let i = 0; i <= S; i++) {
      const a = (i + 0.5) * Math.PI * 2 / S;
      P.set(Math.cos(a) * 15, 202, Math.sin(a) * 15).applyMatrix4(mat);
      N.set(0, 1, 0).transformDirection(mat);
      rim.push(acc.v(P.x, P.y, P.z, N.x, N.y, N.z, U(CT.x + 16 + Math.cos(a) * 15), V(CT.y + 16 + Math.sin(a) * 15), tint));
    }
    P.set(0, 202, 0).applyMatrix4(mat); N.set(0, 1, 0).transformDirection(mat);
    const ctr = acc.v(P.x, P.y, P.z, N.x, N.y, N.z, U(CT.x + 16), V(CT.y + 16), tint);
    for (let i = 0; i < S; i++) acc.tri(rim[i], rim[i + 1], ctr);
  }
}

// ---------- tray ----------
function addTray(acc) {
  const T = 1.5, FLOOR = 3;
  const col = [0.97, 0.95, 0.92];
  const wall = (A, B, n, tops, leans, outer, inner) => {
    const nseg = tops.length - 1;
    const ob = [], ot = [], ib = [], it = [], te = [], ti = [];
    for (let k = 0; k <= nseg; k++) {
      const t = k / nseg, h = tops[k], l = leans[k];
      const x = A[0] + (B[0] - A[0]) * t, z = A[1] + (B[1] - A[1]) * t;
      const u = (R) => U(R.x + t * R.w);
      const vTop = (R) => V(R.y + (1 - h / 20) * R.h);
      ob.push(acc.v(x, 0, z, n[0], 0, n[1], u(outer), V(outer.y + outer.h), col));
      ot.push(acc.v(x + n[0] * l, h, z + n[1] * l, n[0], 0, n[1], u(outer), vTop(outer), col));
      ib.push(acc.v(x - n[0] * T, FLOOR, z - n[1] * T, -n[0], 0, -n[1], u(inner), V(inner.y + inner.h * (1 - FLOOR / 20)), col));
      it.push(acc.v(x - n[0] * T + n[0] * l, h, z - n[1] * T + n[1] * l, -n[0], 0, -n[1], u(inner), vTop(inner), col));
      te.push(acc.v(x + n[0] * l, h, z + n[1] * l, 0, 1, 0, U(REG.edge.x + 20 + (k % 2) * 60), V(REG.edge.y + 10), col));
      ti.push(acc.v(x - n[0] * T + n[0] * l, h, z - n[1] * T + n[1] * l, 0, 1, 0, U(REG.edge.x + 20 + (k % 2) * 60), V(REG.edge.y + 10), col));
    }
    for (let k = 0; k < nseg; k++) {
      acc.quad(ob[k], ob[k + 1], ot[k + 1], ot[k]);
      acc.quad(ib[k], ib[k + 1], it[k + 1], it[k]);
      acc.quad(te[k], te[k + 1], ti[k + 1], ti[k]);
    }
  };
  // walls are listed left to right as seen from outside. heights in mm; negative lean = pushed in.
  wall([130, 195], [130, -195], [1, 0], [20, 20, 19, 12, 6, 17, 20], [0, 0, 0, -3, -7, -2, 0], REG.outLong, REG.inLong);
  wall([-130, -195], [-130, 195], [-1, 0], [20, 20, 20, 19, 20, 15, 8], [0, 0, 0, 0, 1, -4, -9], REG.outLong, REG.inLong);
  wall([-130, 195], [130, 195], [0, 1], [7, 13, 20, 20, 19], [-9, -5, 0, 0, 0], REG.outShort, REG.inShort);
  wall([130, -195], [-130, -195], [0, -1], [20, 20, 18, 20, 20], [0, 0, -2, 0, 0], REG.outShort, REG.inShort);
  // floor
  const fx = 130 - T, fz = 195 - T;
  const f = [[-fx, -fz], [fx, -fz], [fx, fz], [-fx, fz]].map(([x, z]) =>
    acc.v(x, FLOOR, z, 0, 1, 0, U(REG.floor.x + (x + 130)), V(REG.floor.y + (z + 195)), col));
  acc.quad(f[0], f[1], f[2], f[3]);
}

// ---------- shrink film remnants ----------
function addFilm(acc, inside) {
  const white = [1, 1, 1];
  // x, z, torn height, lean outward at the top
  const pts = [
    [-131, -40, 22, 0], [-131, 30, 92, 2], [-131, 100, 140, 1.5], [-131, 196, 172, 0],
    [0, 196, 112, 2], [131, 196, 178, 0], [131, 130, 192, 0], [131, 65, 118, 2.5],
    [131, 0, 168, 1.5], [131, -65, 82, 3], [131, -130, 152, 2], [131, -196, 198, 0],
    [0, -196, 136, 2.5], [-131, -196, 58, 2.5],
  ];
  const F = REG.film;
  const lo = [], hi = [];
  let total = 0;
  for (let k = 1; k < pts.length; k++) total += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
  let dist = 0;
  const fy = (y) => V(F.y + F.h - y * 0.786);
  // The film is printed on its outside, so from inside its words would read backwards.
  // Here the inside surface is a second, hair-apart surface whose print runs the other way round,
  // so the far side seen through the bottles still reads the right way.
  const off = inside ? -0.4 : 0.3;
  pts.forEach(([x, z, h, lean], k) => {
    if (k > 0) dist += Math.hypot(x - pts[k - 1][0], z - pts[k - 1][1]);
    const nx = Math.abs(x) > 100 ? Math.sign(x) : 0, nz = Math.abs(z) > 100 ? Math.sign(z) : 0;
    const l = Math.hypot(nx, nz) || 1;
    const d = inside ? total - dist : dist;
    const u = U(20 + d * 0.788);
    lo.push(acc.v(x + (nx / l) * off, 0, z + (nz / l) * off, nx / l, 0, nz / l, u, fy(0), white));
    hi.push(acc.v(x + (nx / l) * (lean + off), h, z + (nz / l) * (lean + off), nx / l, 0, nz / l, u, fy(h), white));
  });
  for (let k = 0; k < pts.length - 1; k++) acc.quad(lo[k], lo[k + 1], hi[k + 1], hi[k]);
}

export default function make() {
  const map = drawAtlas();
  const accB = new Acc(), accT = new Acc(), accF = new Acc(), accG = new Acc();
  const r = rng(5);

  // 4 across (X) by 6 deep (Z). x = gone. Front (+Z) is the last row.
  const grid = [
    "XX..",
    "XX..",
    "XX.X",
    "X.XX",
    ".XXX",
    "..XX",
  ];
  const gone = (i, j) => grid[j][i] !== "X";
  const capless = new Set(["1,1", "0,3", "3,5"]);
  const tiltDir = (i, j) => {
    let tx = 0, tz = 0;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = i + di, b = j + dj;
      if (a >= 0 && a < 4 && b >= 0 && b < 6 && gone(a, b)) { tx += di; tz += dj; }
    }
    return [tx, tz];
  };

  const m = new THREE.Matrix4();
  for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) {
    if (gone(i, j)) continue;
    const [tx, tz] = tiltDir(i, j);
    const q = new THREE.Quaternion();
    if (tx || tz) {
      // lean toward the empty place: rotate about the horizontal axis perpendicular to the lean
      const ang = (2 + r() * 2.2) * Math.PI / 180;
      const axis = new THREE.Vector3(tz, 0, -tx).normalize();
      q.setFromAxisAngle(axis, ang);
    }
    const yaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.floor(r() * 8) * Math.PI / 4);
    q.multiply(yaw);
    const pos = new THREE.Vector3((i - 1.5) * 65, 3, (j - 2.5) * 65);
    m.compose(pos, q, new THREE.Vector3(1, 1, 1));
    const dust = 0.8 + r() * 0.14;
    const tint = [dust, dust * (0.97 + r() * 0.03), dust * (0.88 + r() * 0.1)];
    addBottle(accB, m, tint, !capless.has(i + "," + j));
  }

  addTray(accT);
  addFilm(accF, false);
  addFilm(accG, true);

  const matB = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.45, metalness: 0, side: THREE.DoubleSide });
  const matT = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.95, metalness: 0, side: THREE.DoubleSide });
  const matF = new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.2, metalness: 0, side: THREE.FrontSide, depthWrite: false });
  const matG = new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.2, metalness: 0, side: THREE.BackSide, depthWrite: false });

  const group = new THREE.Group();
  group.name = "drink pack";
  const mk = (acc, mat, name) => { const me = new THREE.Mesh(acc.geometry(), mat); me.name = name; group.add(me); return me; };
  mk(accT, matT, "tray");
  mk(accB, matB, "bottles");
  mk(accF, matF, "film outside").renderOrder = 1;
  mk(accG, matG, "film inside").renderOrder = 1;
  return group;
}
