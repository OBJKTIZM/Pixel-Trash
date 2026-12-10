import * as THREE from "three";

// Corn cob, eaten and left lying. Built in millimetres, baked to metres at the end.
// Lies along X: the snapped stem at -X, the kernel-scrap tip at +X. Bottom (v = 0.5) is the ground side.

function rng(seed) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

const N = 12; // sides
const L = 170, X0 = -85;
const RINGS = [ // x, radius
  [-85, 5.5], [-76, 7.5], [-66, 14.5], [-30, 16], [15, 14.8], [50, 13.6], [62, 14], [75, 12.2], [81, 7.2],
];
const TIP_X = 85;

// patches where a few kernels are left: u, v, u-radius, v-radius
const KP = [
  [0.90, 0.12, 0.09, 0.19],
  [0.955, 0.33, 0.06, 0.14],
  [0.87, 0.72, 0.085, 0.18],
  [0.945, 0.88, 0.06, 0.13],
  [0.80, 0.18, 0.03, 0.08],
];
function kernelMask(u, v) {
  let m = 0;
  for (const [u0, v0, ru, rv] of KP) {
    let dv = Math.abs(v - v0); if (dv > 0.5) dv = 1 - dv;
    const d = Math.sqrt(((u - u0) / ru) ** 2 + (dv / rv) ** 2);
    m = Math.max(m, 1 - d);
  }
  return Math.max(0, m);
}
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function radiusAt(x) {
  for (let k = 0; k < RINGS.length - 1; k++) {
    const [xa, ra] = RINGS[k], [xb, rb] = RINGS[k + 1];
    if (x <= xb) return ra + (rb - ra) * (x - xa) / (xb - xa);
  }
  return RINGS[RINGS.length - 1][1];
}
const liftAt = (x) => (x < -60 ? Math.pow((-60 - x) / 25, 1.5) * 7 : 0);
const bowAt = (x) => 3 * (1 - (x / 85) ** 2);
const centerY = (x, r) => r * 0.9 + liftAt(x);

function buildBody() {
  const r = rng(11);
  const jag = [0, 3, 1, 5, 2.5, 4, 0.5, 6, 1.5, 3.5, 0.8, 4.5];
  const jagR = [5.5, 4.4, 6.3, 4.8, 6.0, 4.2, 5.8, 6.4, 4.6, 5.9, 4.5, 6.1];
  const lump = RINGS.map(() => Array.from({ length: N }, () => 1 + (r() - 0.5) * 0.07));
  const pos = [], uv = [], idx = [];
  const start = [];
  RINGS.forEach(([x0, r0], k) => {
    start.push(pos.length / 3);
    for (let i = 0; i <= N; i++) {
      const j = i % N, th = 2 * Math.PI * j / N;
      let x = x0, rad = r0 * lump[k][j];
      if (k === 0) { x = X0 + jag[j]; rad = jagR[j]; }
      const u = (x - X0) / L, vc = i / N;
      if (k >= 5) rad += (k === 8 ? 1.5 : 3.7) * smooth(0, 0.55, kernelMask(u, vc));
      const cy = centerY(x, r0);
      let y = cy + rad * Math.cos(th);
      const z = rad * Math.sin(th) + bowAt(x);
      if (Math.cos(th) < -0.7) y = Math.max(y, liftAt(x));
      pos.push(x, y, z); uv.push(u, 1 - vc);
    }
  });
  for (let k = 0; k < RINGS.length - 1; k++) {
    for (let i = 0; i < N; i++) {
      const a = start[k] + i, b = a + 1, c = start[k + 1] + i, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  // tip cap (shares the last ring, so it rounds off smoothly)
  const last = start[RINGS.length - 1];
  const tipC = pos.length / 3;
  const rl = RINGS[RINGS.length - 1];
  pos.push(TIP_X, centerY(TIP_X, rl[1]) - 1.2, bowAt(TIP_X)); uv.push(0.999, 0.5);
  for (let i = 0; i < N; i++) idx.push(last + i, last + i + 1, tipC);
  // snapped stem cap: its own vertices, a hollow pith in the middle
  const capStart = pos.length / 3;
  for (let i = 0; i <= N; i++) {
    const s = start[0] + i;
    pos.push(pos[s * 3], pos[s * 3 + 1], pos[s * 3 + 2]); uv.push(uv[s * 2], uv[s * 2 + 1]);
  }
  const capC = pos.length / 3;
  pos.push(X0 + 6.5, centerY(X0, 5.5) - 0.3, bowAt(X0)); uv.push(0.05, 0.5);
  for (let i = 0; i < N; i++) idx.push(capStart + i + 1, capStart + i, capC);

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos.map((v) => v * 0.001), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // close the normal seam
  const nr = g.getAttribute("normal");
  const set = [...start];
  for (const s of set) {
    const a = s, b = s + N;
    const nx = nr.getX(a) + nr.getX(b), ny = nr.getY(a) + nr.getY(b), nz = nr.getZ(a) + nr.getZ(b);
    const l = Math.hypot(nx, ny, nz) || 1;
    nr.setXYZ(a, nx / l, ny / l, nz / l); nr.setXYZ(b, nx / l, ny / l, nz / l);
  }
  return g;
}

// mould blooms that stand up from the surface: x, theta (deg, 0 = top, 90 = front), size
const BLOOMS = [
  { x: -28, th: 62, a: 6.5, b: 5.5, h: 3.6 },
  { x: 24, th: 345, a: 7, b: 5, h: 3.2 },
  { x: -52, th: 235, a: 5, b: 5, h: 3 },
];
function buildBlooms() {
  const pos = [], uv = [], idx = [];
  BLOOMS.forEach((B, n) => {
    const r0 = radiusAt(B.x), cy = centerY(B.x, r0);
    const th = B.th * Math.PI / 180;
    const nrm = [0, Math.cos(th), Math.sin(th)];
    const bit = [0, -Math.sin(th), Math.cos(th)];
    const base = [B.x, cy + r0 * Math.cos(th), r0 * Math.sin(th) + bowAt(B.x)];
    const cu = (B.x - X0) / L, cv = B.th / 360;
    const P = (t, bb, hh) => [base[0] + t, base[1] + bit[1] * bb + nrm[1] * hh, base[2] + bit[2] * bb + nrm[2] * hh];
    const s0 = pos.length / 3;
    const rim = [], mid = [];
    for (let i = 0; i < 5; i++) {
      const ang = 2 * Math.PI * i / 5 + n;
      const wob = 1 + 0.18 * Math.sin(i * 2.3 + n);
      const t = Math.cos(ang) * B.a * wob, bb = Math.sin(ang) * B.b * wob;
      rim.push([t, bb, -1.2]); mid.push([t * 0.55, bb * 0.55, B.h * 0.8]);
    }
    const all = [...rim, ...mid, [0, 0, B.h * 1.05]];
    all.forEach(([t, bb, hh]) => {
      const p = P(t, bb, hh); pos.push(p[0] * 0.001, p[1] * 0.001, p[2] * 0.001);
      uv.push(cu + t / L, 1 - (cv + bb / 85));
    });
    for (let i = 0; i < 5; i++) {
      const j = (i + 1) % 5;
      const a = s0 + i, b = s0 + j, c = s0 + 5 + i, d = s0 + 5 + j;
      // orientation chosen so faces point outward
      idx.push(a, c, b, b, c, d);
      idx.push(c, s0 + 10, d);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function paint() {
  const S = 512;
  const cv = document.createElement("canvas"); cv.width = cv.height = S;
  const ctx = cv.getContext("2d");
  const r = rng(7);
  const rr = (a, b) => a + (b - a) * r();
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const pick = (arr) => arr[Math.floor(r() * arr.length)];
  // soft dab, round in space: 1 px along u is ~2 px along v on the model
  function dab(x, y, rad, col, a, sy = 2) {
    for (const oy of [0, -S, S]) {
      const yy = y + oy;
      if (yy + rad * sy < 0 || yy - rad * sy > S) continue;
      ctx.save(); ctx.translate(x, yy); ctx.scale(1, sy);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rad);
      g.addColorStop(0, rgba(col, a)); g.addColorStop(0.55, rgba(col, a * 0.5)); g.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = g; ctx.fillRect(-rad, -rad, rad * 2, rad * 2);
      ctx.restore();
    }
  }
  const WHITE = [224, 220, 196], GREY = [150, 162, 118], GREEN = [96, 138, 124], BLACK = [24, 26, 22], GREYB = [120, 128, 112];

  // 1. base colour, dull and yellowed-brown, mottled
  ctx.fillStyle = "#8c6f3a"; ctx.fillRect(0, 0, S, S);
  const baseCols = [[176, 144, 76], [124, 94, 48], [152, 118, 58], [98, 74, 38], [164, 136, 80], [112, 86, 48]];
  for (let k = 0; k < 90; k++) dab(rr(0, S), rr(0, S), rr(14, 50), pick(baseCols), rr(0.25, 0.45));

  // 2. fine grain: specks and fibres
  for (let k = 0; k < 14000; k++) {
    const l = r() < 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${l ? 230 : 40},${l ? 214 : 30},${l ? 160 : 14},${rr(0.05, 0.22)})`;
    const w = 1 + Math.floor(r() * 3);
    ctx.fillRect(rr(0, S), rr(0, S), w, w + (r() < 0.4 ? 1 : 0));
  }
  ctx.lineWidth = 1;
  for (let k = 0; k < 900; k++) {
    const x = rr(0, S), y = rr(0, S), len = rr(6, 30);
    ctx.strokeStyle = r() < 0.5 ? "rgba(52,38,18,0.22)" : "rgba(205,186,130,0.2)";
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y + rr(-1, 1)); ctx.stroke();
  }

  // sockets: 14 straight rows along the cob, short stacked slots of pale chaff,
  // brown glume ridges between them, torn here and there, a few rows smeared
  const ROWS = 14, PY = S / ROWS, PX = 21;
  const kernelCells = [];
  const smeared = new Set([3, 9]);
  const ridgeCol = () => `rgba(${rr(52, 74) | 0},${rr(38, 52) | 0},${rr(20, 30) | 0},0.9)`;
  for (let ro = 0; ro < ROWS; ro++) {
    const yc = ro * PY + PY / 2;
    // rows wander a little; the long ridge below follows
    const amp = rr(0, 6) * (r() < 0.35 ? 1.6 : 1), fr = rr(50, 110), ph = rr(0, 6.28);
    const wy = (x) => amp * Math.sin(x / fr + ph);
    ctx.strokeStyle = ridgeCol(); ctx.lineWidth = rr(4.5, 7);
    ctx.beginPath();
    for (let x = 0; x <= S; x += 16) { const yy = yc + PY / 2 + wy(x) * 0.8; x ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy); }
    ctx.stroke();
    ctx.strokeStyle = "rgba(40,24,8,0.4)"; ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let x = 0; x <= S; x += 16) { const yy = yc + PY / 2 + 3 + wy(x) * 0.8; x ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy); }
    ctx.stroke();
    let xc = 58 + rr(0, 10);
    for (let c = 0; c < 30; c++) {
      const step = PX * rr(0.72, 1.35);
      xc += step;
      const x = xc;
      const y = yc + wy(x) + rr(-1.5, 1.5);
      if (x > S - 8) continue;
      const m = kernelMask(x / S, y / S);
      if (m > 0.22) { kernelCells.push([x, y, m]); continue; }
      if (smeared.has(ro) && x > 150 && x < 330) continue;
      if (r() < 0.04) continue;
      const hw = step / 2 - 2.4 + rr(-1.5, 1.2), hh = PY / 2 - 4 + rr(-3, 2);
      // slot: shadowed top edge, pale fibrous chaff floor
      ctx.fillStyle = "rgba(60,38,14,0.55)";
      ctx.beginPath(); ctx.roundRect(x - hw - 1, y - hh - 1, hw * 2 + 2, hh * 2 + 2, 3); ctx.fill();
      const f = rr(0, 1);
      ctx.fillStyle = `rgba(${204 + f * 26 | 0},${164 + f * 22 | 0},${92 + f * 18 | 0},0.95)`;
      ctx.beginPath(); ctx.roundRect(x - hw + 1, y - hh + 3, hw * 2 - 2, hh * 2 - 3, 2); ctx.fill();
      // fibres running along the slot
      ctx.lineWidth = 1;
      for (let q = 0; q < 4; q++) {
        const fy = y - hh + 4 + r() * (hh * 2 - 6);
        ctx.strokeStyle = r() < 0.5 ? "rgba(90,70,40,0.5)" : "rgba(232,204,130,0.5)";
        ctx.beginPath(); ctx.moveTo(x - hw + 2, fy); ctx.lineTo(x + hw - 2 + rr(-3, 0), fy + rr(-1.5, 1.5)); ctx.stroke();
      }
      // a short dark crease at the back of the slot
      ctx.fillStyle = "rgba(40,28,14,0.45)"; ctx.fillRect(x - hw + 1, y - hh + 1, hw * 2 - 2, 3);
      if (r() < 0.12) dab(x, y, rr(4, 7), [70, 58, 38], 0.5);
      if (r() < 0.2) dab(x, y, rr(3, 6), BLACK, 0.45);
    }
    // torn ridges: bites out of the long ridge and the cross ridges
    for (let t = 0; t < 5; t++) {
      const tx = rr(50, 480), ty = yc + PY / 2 + rr(-2, 2);
      ctx.fillStyle = `rgba(${rr(156, 190) | 0},${rr(124, 150) | 0},${rr(72, 92) | 0},0.85)`;
      ctx.beginPath(); ctx.roundRect(tx, ty - rr(3, 6), rr(8, 26), rr(8, 12), 3); ctx.fill();
      ctx.strokeStyle = "rgba(40,28,14,0.5)"; ctx.beginPath(); ctx.moveTo(tx, ty + 3); ctx.lineTo(tx + rr(8, 22), ty + rr(2, 6)); ctx.stroke();
    }
  }
  // smeared rows: crushed chaff dragged along the row
  for (const ro of smeared) {
    const y = ro * PY + PY / 2;
    for (let k = 0; k < 30; k++) dab(rr(150, 330), y + rr(-10, 10), rr(8, 16), [140, 120, 84], 0.35, 1.5);
    for (let k = 0; k < 40; k++) {
      ctx.strokeStyle = r() < 0.5 ? "rgba(60,44,24,0.45)" : "rgba(210,192,142,0.45)";
      const x = rr(150, 330), yy = y + rr(-13, 13);
      ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + rr(12, 40), yy + rr(-1, 1)); ctx.stroke();
    }
  }
  // the bare cob between kernel patches gets a dark gap colour first, then wrinkled kernels
  for (const [x, y, m] of kernelCells) dab(x, y, 14, [70, 44, 14], 0.7, 1.4);
  for (const [x, y, m] of kernelCells) {
    const rx = rr(9.5, 12) * (0.8 + 0.3 * m), ry = rr(13, 16.5) * (0.8 + 0.3 * m);
    const g = ctx.createRadialGradient(x - 3, y - 5, 1, x, y, ry);
    const dark = r() < 0.12;
    g.addColorStop(0, dark ? "#7a5c22" : "#e2b52e"); g.addColorStop(0.7, dark ? "#4a3414" : "#b9801c"); g.addColorStop(1, "#3a2a12");
    ctx.save(); ctx.translate(x, y); ctx.scale(rx / ry, 1); ctx.translate(-x, -y);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, ry, 0, 7); ctx.fill(); ctx.restore();
    ctx.strokeStyle = "rgba(40,26,8,0.6)"; ctx.lineWidth = 1;
    for (let w = 0; w < 4; w++) {
      const wy = y + rr(-ry * 0.7, ry * 0.7), wx = x + rr(-rx * 0.5, rx * 0.5);
      ctx.beginPath(); ctx.moveTo(wx - rx * 0.6, wy); ctx.quadraticCurveTo(wx, wy + rr(-4, 4), wx + rx * 0.6, wy + rr(-2, 2)); ctx.stroke();
    }
    ctx.fillStyle = "rgba(255,226,120,0.35)"; ctx.beginPath(); ctx.ellipse(x - 3, y - 6, rx * 0.3, ry * 0.22, 0, 0, 7); ctx.fill();
    if (r() < 0.1) dab(x, y, rr(5, 8), BLACK, 0.45);
  }

  // stem end: shredded pale fibres, frayed and browned
  ctx.fillStyle = "rgba(92,74,44,0.7)"; ctx.fillRect(0, 0, 58, S);
  for (let k = 0; k < 220; k++) {
    const y = rr(0, S), x = rr(0, 50), len = rr(10, 36);
    ctx.strokeStyle = r() < 0.55 ? `rgba(206,188,134,${rr(0.3, 0.7)})` : `rgba(56,40,20,${rr(0.3, 0.6)})`;
    ctx.lineWidth = rr(0.8, 2);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y + rr(-3, 3)); ctx.stroke();
  }
  const ramp = ctx.createLinearGradient(0, 0, 90, 0);
  ramp.addColorStop(0, "rgba(34,24,12,0.55)"); ramp.addColorStop(1, "rgba(34,24,12,0)");
  ctx.fillStyle = ramp; ctx.fillRect(0, 0, 90, S);

  // overall stain: the whole cob has soaked and dried brown
  ctx.fillStyle = "rgba(96,54,14,0.3)"; ctx.fillRect(0, 0, S, S);
  // 3. browning and bruising, darkest at the cut ends and round the mould
  const bruise = [[0.02, 0.5, 40, 0.6], [0.99, 0.5, 26, 0.5], [0.16, 0.1, 50, 0.4], [0.35, 0.62, 60, 0.45], [0.55, 0.3, 55, 0.4], [0.7, 0.55, 70, 0.45], [0.82, 0.85, 50, 0.4], [0.45, 0.9, 45, 0.35], [0.62, 0.05, 40, 0.35]];
  for (const [u, v, rad, a] of bruise) { dab(u * S, v * S, rad, [58, 38, 16], a); dab(u * S, v * S, rad * 0.45, [34, 22, 10], a * 0.7); }
  for (let k = 0; k < 60; k++) dab(rr(0, S), rr(0, S), rr(14, 40), [96, 56, 20], rr(0.18, 0.36));
  for (let k = 0; k < 30; k++) dab(rr(0, S), rr(0, S), rr(10, 26), [170, 130, 70], rr(0.12, 0.25));

  // 5. drying: dark ends, cracks along the cob
  const endL = ctx.createLinearGradient(S - 40, 0, S, 0);
  endL.addColorStop(0, "rgba(30,20,8,0)"); endL.addColorStop(1, "rgba(30,20,8,0.7)");
  ctx.fillStyle = endL; ctx.fillRect(S - 40, 0, 40, S);
  ctx.strokeStyle = "rgba(30,20,8,0.35)"; ctx.lineWidth = 1;
  for (let k = 0; k < 40; k++) {
    let x = rr(60, 460), y = rr(0, S);
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) { x += rr(6, 18); y += rr(-5, 5); ctx.lineTo(x, y); }
    ctx.stroke();
  }

  // 4. mould: many soft dabs, white and grey-green at the edge, blue-green and black in the heart
  function cluster(cx, cy, rx, ry, n, dmin, dmax) {
    for (let k = 0; k < n; k++) {
      const a = r() * 6.283, d = Math.sqrt(r());
      const x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d;
      const t = r(); let col;
      if (d > 0.65) col = t < 0.5 ? WHITE : (t < 0.85 ? GREY : GREEN);
      else col = t < 0.3 ? BLACK : (t < 0.55 ? GREEN : (t < 0.8 ? GREYB : WHITE));
      dab(x, y, rr(dmin, dmax), col, rr(0.28, 0.55));
    }
  }
  // standing blooms, painted to match the lumps
  for (const B of BLOOMS) {
    const cx = (B.x - X0) / L * S, cy = B.th / 360 * S;
    cluster(cx, cy, B.a * 3.6, B.b * 7.2, 130, 2, 6);
    dab(cx, cy, 6, BLACK, 0.4);
    cluster(cx, cy, B.a * 2, B.b * 4, 70, 1.5, 4);
  }
  // clusters round the kernel patches and the stem
  for (const [x, y, m] of kernelCells) if (r() < 0.3) cluster(x, y, 14, 26, 10, 2, 5);
  for (let k = 0; k < 18; k++) cluster(rr(60, 470), rr(0, S), rr(16, 40), rr(34, 80), 90, 1.5, 5);
  // round colonies with pale rims
  for (let k = 0; k < 14; k++) {
    const x = rr(70, 440), y = rr(0, S), rad = rr(6, 11);
    dab(x, y, rad, WHITE, 0.5); dab(x, y, rad * 0.6, GREEN, 0.5); dab(x, y, rad * 0.25, BLACK, 0.55);
  }
  // ground side: mould creeps along the underside
  for (let k = 0; k < 14; k++) cluster(rr(70, 450), rr(0.43, 0.57) * S, rr(16, 30), 22, 40, 1.5, 4);
  cluster(26, 0.52 * S, 24, 90, 60, 1.5, 4);

  // 7. gnawing: tooth pits and scrapes on the ridges
  for (let k = 0; k < 70; k++) {
    const x = rr(70, 440), y = rr(0, S);
    ctx.strokeStyle = "rgba(220,200,150,0.35)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + rr(6, 14), y + rr(-1, 1)); ctx.stroke();
    ctx.fillStyle = "rgba(36,24,10,0.5)"; ctx.fillRect(x, y + 2, 2, 2);
  }

  // 6. dirt: a dark wet line and grit on the underside and low edges
  dab(S / 2, S / 2, 240, [30, 22, 10], 0.0);
  const band = ctx.createLinearGradient(0, S * 0.36, 0, S * 0.64);
  band.addColorStop(0, "rgba(28,20,10,0)"); band.addColorStop(0.5, "rgba(28,20,10,0.55)"); band.addColorStop(1, "rgba(28,20,10,0)");
  ctx.fillStyle = band; ctx.fillRect(0, S * 0.36, S, S * 0.28);
  for (let k = 0; k < 3200; k++) {
    const y = S * 0.5 + (r() + r() + r() - 1.5) * S * 0.2;
    const col = pick([[140, 106, 60], [70, 50, 28], [176, 144, 90], [44, 32, 18]]);
    ctx.fillStyle = rgba(col, rr(0.4, 0.85));
    const w = 1 + Math.floor(r() * 3);
    ctx.fillRect(rr(0, S), y, w, w);
  }
  for (let k = 0; k < 40; k++) dab(rr(0, S), S * 0.5 + rr(-90, 90), rr(10, 26), [122, 92, 52], 0.3);
  for (let k = 0; k < 14; k++) dab(rr(0, S), rr(0, S), rr(10, 22), [20, 16, 10], 0.28);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const g = new THREE.Group();
  g.name = "corn cob";
  const tex = paint();
  const body = new THREE.Mesh(buildBody(), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0 }));
  body.name = "cob";
  const blooms = new THREE.Mesh(buildBlooms(), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0, side: THREE.DoubleSide }));
  blooms.name = "mould blooms";
  g.add(body, blooms);
  return g;
}
