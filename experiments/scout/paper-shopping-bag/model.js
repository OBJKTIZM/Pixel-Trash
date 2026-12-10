import * as THREE from "three";

// Paper shopping bag, as found: slumped on its right side where it got wet,
// split down the front-right corner, top rolled over once, handles half gone.
// One mesh: outer wall, inner wall, rolled cuff, two floors, two flat handle loops.

const W = 972;            // width of the unrolled wall strip, px (1 px = 1 mm)
const ATLAS = 1024;

// ---------- small tools ----------
function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function makeNoise(seed) {
  const r = mulberry(seed);
  const g = new Float32Array(65536);
  for (let i = 0; i < 65536; i++) g[i] = r();
  const sm = (t) => t * t * (3 - 2 * t);
  function n2(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = sm(x - xi), yf = sm(y - yi);
    const x0 = xi & 255, x1 = (xi + 1) & 255, y0 = (yi & 255) << 8, y1 = ((yi + 1) & 255) << 8;
    const a = g[y0 | x0], b = g[y0 | x1], c = g[y1 | x0], d = g[y1 | x1];
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  }
  function fbm(x, y, o) {
    let s = 0, a = 0.5, f = 1, t = 0;
    for (let i = 0; i < o; i++) { s += a * n2(x * f, y * f); t += a; a *= 0.5; f *= 2.03; }
    return s / t;
  }
  return { n2, fbm };
}
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
function mk(w, h) {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    return c;
  }
  return new OffscreenCanvas(w, h);
}

// ---------- the shape ----------
// Bottom ring (x, z): front-left, front-mid, front-right, right V, back-right, back-mid, back-left, left V.
const B = [[-152.5, 88], [0, 88], [152.5, 88], [147.5, 0], [152.5, -88], [0, -88], [-152.5, -88], [-147.5, 0]];
// Top ring (x, z, y): the right side has slumped and its V has gone deep.
const TOP = [
  [-152.5, 87, 396], [-3, 89, 392], [146, 82, 344], [104, 0, 304],
  [146, -82, 352], [-5, -89, 390], [-152.5, -87, 400], [-124, 0, 394],
];
const N8 = 8;
// outward normals, mitered, from the bottom ring
const segN = [];
for (let s = 0; s < N8; s++) {
  const a = B[s], b = B[(s + 1) % N8];
  const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
  segN.push([-dz / l, dx / l]);
}
const nx = [], nz = [];
for (let i = 0; i < N8; i++) {
  const p = segN[(i + N8 - 1) % N8], q = segN[i];
  let x = p[0] + q[0], z = p[1] + q[1];
  const l = Math.hypot(x, z); x /= l; z /= l;
  const k = Math.min(1.8, 1 / Math.max(0.1, x * q[0] + z * q[1]));
  nx.push(x * k); nz.push(z * k);
}
// along-the-wall distance of each ring point (for the strip's u)
const cum = [0];
for (let s = 0; s < N8; s++) {
  const a = B[s], b = B[(s + 1) % N8];
  cum.push(cum[s] + Math.hypot(b[0] - a[0], b[1] - a[1]));
}
// a point on the wall i, "drop" mm below its top edge, "off" mm out of the wall plane
function P(i, drop, off) {
  const T = TOP[i][2];
  const t = 1 - drop / T;
  return {
    x: B[i][0] + (TOP[i][0] - B[i][0]) * t + nx[i] * off,
    y: T * t,
    z: B[i][1] + (TOP[i][1] - B[i][1]) * t + nz[i] * off,
  };
}

// ---------- atlas layout (px) ----------
// outer wall strip   y 0..388      canvas y = 386 - mm
// inner wall strip   y 388..808    canvas y = 806 - mm, u mirrored (W - u)
// cuff strip         y 808..858    canvas y = 810 + (T - mm)
// outer bottom       x 0..275   y 858..1022   (0.9 px/mm)
// inner floor        x 280..555 y 858..1022
// handle A           x 575..705 y 862..922 ; handle B x 720..850 y 862..962
const OUT_Y = (mm) => 386 - mm;
const IN_Y = (mm) => 806 - mm;

function buildGeometry() {
  const pos = [], uv = [], idx = [];
  const q = (p0, p1, p2, p3, t0, t1, t2, t3, flip) => {
    const base = pos.length / 3;
    for (const p of [p0, p1, p2, p3]) pos.push(p.x * 0.001, p.y * 0.001, p.z * 0.001);
    for (const t of [t0, t1, t2, t3]) uv.push(t[0] / ATLAS, 1 - t[1] / ATLAS);
    if (!flip) idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    else idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
  };
  const uAt = (s, end) => (end ? cum[s + 1] : cum[s]);
  for (let s = 0; s < N8; s++) {
    const i = s, j = (s + 1) % N8;
    const ui = cum[s], uj = cum[s + 1];
    // outer wall: bottom to just under the cuff's top (hidden under the cuff)
    {
      const a = P(i, TOP[i][2], 0), b = P(j, TOP[j][2], 0);
      const c = P(j, 36, 0), d = P(i, 36, 0);
      q(a, b, c, d, [ui, OUT_Y(a.y)], [uj, OUT_Y(b.y)], [uj, OUT_Y(c.y)], [ui, OUT_Y(d.y)], false);
    }
    // inner wall
    {
      const a = P(i, TOP[i][2] - 3, -3), b = P(j, TOP[j][2] - 3, -3);
      const c = P(j, 0, -3), d = P(i, 0, -3);
      q(a, b, c, d,
        [W - ui, IN_Y(a.y)], [W - uj, IN_Y(b.y)], [W - uj, IN_Y(c.y)], [W - ui, IN_Y(d.y)], true);
    }
    // cuff: the top rolled over once, flaring out a little
    {
      const a = P(i, 46, 5), b = P(j, 46, 5);
      const c = P(j, 0, -3), d = P(i, 0, -3);
      const ti = TOP[i][2], tj = TOP[j][2];
      q(a, b, c, d,
        [ui, 810 + 46], [uj, 810 + 46], [uj, 810], [ui, 810], false);
    }
  }
  // outer bottom and inner floor: fans round a centre
  const fan = (centerY, ring, mapper, flip) => {
    const cpt = { x: 0, y: centerY, z: 0 };
    for (let s = 0; s < N8; s++) {
      const p0 = ring[s], p1 = ring[(s + 1) % N8];
      const base = pos.length / 3;
      for (const p of [cpt, p0, p1]) pos.push(p.x * 0.001, p.y * 0.001, p.z * 0.001);
      for (const p of [cpt, p0, p1]) { const t = mapper(p); uv.push(t[0] / ATLAS, 1 - t[1] / ATLAS); }
      if (!flip) idx.push(base, base + 1, base + 2); else idx.push(base, base + 2, base + 1);
    }
  };
  const outRing = [], inRing = [];
  for (let i = 0; i < N8; i++) { outRing.push(P(i, TOP[i][2], 0)); inRing.push(P(i, TOP[i][2] - 3, -3)); }
  fan(0, outRing, (p) => [0.9 * (p.x + 152.5) + 1, 860 + 0.9 * (p.z + 90)], true);
  fan(3, inRing, (p) => [282 + 0.9 * (p.x + 152.5), 860 + 0.9 * (-p.z + 90)], false);

  // handle A: stands up inside the front wall, leaning back a little
  {
    const yb = 380, tilt = 18 * Math.PI / 180, hgt = 60;
    const x0 = -125, x1 = 5, z0 = 81;
    const a = { x: x0, y: yb, z: z0 }, b = { x: x1, y: yb, z: z0 };
    const c = { x: x1, y: yb + hgt * Math.cos(tilt), z: z0 - hgt * Math.sin(tilt) };
    const d = { x: x0, y: c.y, z: c.z };
    q(a, b, c, d, [575, 922], [705, 922], [705, 862], [575, 862], false);
  }
  // handle B: flopped down the back, outside, one leg torn
  {
    const ytop = 366, hgt = 96, tilt = 3 * Math.PI / 180;
    const x0 = 26, x1 = 156, zt = -95.5;
    const a = { x: x1, y: ytop - hgt * Math.cos(tilt), z: zt - hgt * Math.sin(tilt) };
    const b = { x: x0, y: a.y, z: a.z };
    const c = { x: x0, y: ytop, z: zt };
    const d = { x: x1, y: ytop, z: zt };
    q(a, b, c, d, [720, 962], [850, 962], [850, 862], [720, 862], false);
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// ---------- painting ----------
function baseRow(cv, kind, seed, ymm) {
  const ctx = cv.getContext("2d");
  const w = cv.width, h = cv.height;
  const img = ctx.createImageData(w, h);
  const d = img.data;
  const N = makeNoise(seed), R = mulberry(seed * 3 + 1);
  const pal = {
    outer: { lo: [146, 100, 62], hi: [204, 158, 108], pale: [226, 194, 150], dirt: [64, 46, 32] },
    inner: { lo: [88, 62, 40], hi: [132, 96, 64], pale: [152, 116, 80], dirt: [36, 26, 18] },
    cuff: { lo: [160, 116, 76], hi: [208, 166, 118], pale: [230, 198, 154], dirt: [62, 44, 30] },
    bottom: { lo: [118, 82, 52], hi: [172, 128, 88], pale: [190, 152, 108], dirt: [38, 28, 20] },
  }[kind];
  for (let y = 0; y < h; y++) {
    const ym = kind === "bottom" ? 30 : ymm(y);
    for (let x = 0; x < w; x++) {
      const big = clamp01((N.fbm(x / 170, y / 170, 4) - 0.5) * 2.4 + 0.5);
      const mid = N.fbm(x / 45 + 7, y / 45 + 3, 3);
      const fine = N.fbm(x / 5 + 3, y / 5 + 1, 2);
      const t = 0.15 + 0.75 * big;
      let r = pal.lo[0] + (pal.hi[0] - pal.lo[0]) * t;
      let g = pal.lo[1] + (pal.hi[1] - pal.lo[1]) * t;
      let b = pal.lo[2] + (pal.hi[2] - pal.lo[2]) * t;
      // sun-faded patches
      const p = smooth(0.5, 0.74, N.fbm(x / 240 + 30, y / 200, 3)) * (kind === "inner" ? 0.25 : 0.55);
      r += (pal.pale[0] - r) * p; g += (pal.pale[1] - g) * p; b += (pal.pale[2] - b) * p;
      // dirty mid-size blotches
      const m = (mid - 0.5) * 46;
      r += m * 0.95; g += m * 0.85; b += m * 0.7;
      // paler up high, darker low down
      const sun = kind === "inner" ? 0.94 + 0.1 * clamp01(ym / 400) : 0.86 + 0.18 * clamp01(ym / 390);
      r *= sun; g *= sun; b *= sun;
      // fine grain, 1-4 px
      const gr = (R() - 0.5) * 20 + (fine - 0.5) * 36;
      r += gr; g += gr * 0.95; b += gr * 0.85;
      const s = R();
      if (s < 0.012) { r *= 0.62; g *= 0.6; b *= 0.58; }
      else if (s > 0.991) { r += 28; g += 26; b += 22; }
      // dirt collecting low down
      const lim = kind === "inner" ? 120 : 70;
      if (ym < lim) {
        const dd = smooth(lim, 0, ym) * (0.3 + 0.7 * mid) * (kind === "inner" ? 0.8 : 0.65);
        r += (pal.dirt[0] - r) * dd; g += (pal.dirt[1] - g) * dd; b += (pal.dirt[2] - b) * dd;
      }
      if (kind === "bottom") {
        const dd = 0.25 + 0.5 * smooth(0.4, 0.7, N.fbm(x / 60 + 5, y / 60, 3));
        r += (pal.dirt[0] - r) * dd * 0.6; g += (pal.dirt[1] - g) * dd * 0.6; b += (pal.dirt[2] - b) * dd * 0.6;
      }
      const o = (y * w + x) * 4;
      d[o] = r < 0 ? 0 : r > 255 ? 255 : r;
      d[o + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
      d[o + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
      d[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

function blobPath(c, cx, cy, rx, ry, seed) {
  const R = mulberry(seed);
  const p1 = R() * 6, p2 = R() * 6, p3 = R() * 6;
  c.beginPath();
  for (let k = 0; k <= 60; k++) {
    const a = (k / 60) * Math.PI * 2;
    const rr = 1 + 0.2 * Math.sin(3 * a + p1) + 0.14 * Math.sin(5 * a + p2) + 0.07 * Math.sin(9 * a + p3) + (R() - 0.5) * 0.04;
    const x = cx + Math.cos(a) * rx * rr, y = cy + Math.sin(a) * ry * rr;
    if (k === 0) c.moveTo(x, y); else c.lineTo(x, y);
  }
  c.closePath();
}

const CREASES = [
  [0, "edge"], [152.5, "soft"], [305, "edge"], [395.14, "V"], [485.28, "edge"],
  [637.78, "soft"], [790.28, "edge"], [880.42, "V"], [970.56, "edge"],
];

// everything that sits on the outer face, drawn on a transparent W x 388 canvas
function stainLayer() {
  const cv = mk(W, 388);
  const c = cv.getContext("2d");
  const R = mulberry(4242);
  const N = makeNoise(77);
  // wicking tide mark: a wavy line, darker below it, older lines below that
  const lineY = (x, off) => {
    const ends = Math.pow(Math.min(1, Math.abs((x - 372) / 262)), 4);
    return 186 + off + 24 * Math.sin(x / 41 + 1) + 12 * Math.sin(x / 17 + 2) - 64 * ends + (N.n2(x / 30, 3) - 0.5) * 22;
  };
  for (const [off, a, wd] of [[0, 1, 3], [-48, 0.5, 2], [-92, 0.3, 1.5]]) {
    c.beginPath();
    c.moveTo(112 - off * 0.2, OUT_Y(0));
    for (let x = 112; x <= 612; x += 4) c.lineTo(x, OUT_Y(lineY(x, off) * (off ? 0.8 : 1)));
    c.lineTo(612 + off * 0.2, OUT_Y(0));
    c.closePath();
    c.fillStyle = off === 0 ? "rgba(112,72,38,0.30)" : "rgba(112,72,38,0.12)";
    c.fill();
    c.beginPath();
    for (let x = 112; x <= 612; x += 4) {
      const y = OUT_Y(lineY(x, off) * (off ? 0.8 : 1));
      if (x === 112) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.lineWidth = wd; c.lineJoin = "round";
    c.strokeStyle = `rgba(66,40,20,${0.42 * a})`;
    c.shadowColor = "rgba(66,40,20,0.4)"; c.shadowBlur = 5;
    c.setLineDash([46, 7, 20, 5, 70, 9]); c.lineDashOffset = off;
    c.stroke();
    c.setLineDash([]);
    c.shadowBlur = 0;
  }
  // wet-edge blotches high on the slumped side
  const blobs = [[372, 285, 88, 66, 11, 1], [236, 338, 34, 26, 12, 0.8], [520, 262, 48, 40, 13, 0.9], [610, 318, 30, 22, 14, 0.7]];
  for (const [u, ymm, rx, ry, sd, k] of blobs) {
    blobPath(c, u, OUT_Y(ymm), rx, ry, sd);
    c.fillStyle = `rgba(118,76,40,${0.30 * k})`; c.fill();
    c.lineWidth = 2.2; c.strokeStyle = `rgba(68,42,20,${0.4 * k})`;
    c.shadowColor = "rgba(68,42,20,0.4)"; c.shadowBlur = 5;
    c.setLineDash([60, 8, 26, 6]); c.stroke(); c.setLineDash([]); c.shadowBlur = 0;
    blobPath(c, u + 2, OUT_Y(ymm) + 3, rx * 0.7, ry * 0.7, sd + 40);
    c.lineWidth = 1.2; c.strokeStyle = `rgba(80,50,26,${0.25 * k})`; c.setLineDash([20,9,34,7]); c.stroke(); c.setLineDash([]);
  }
  // drip streaks under the wet blotch
  for (let k = 0; k < 14; k++) {
    const x = 310 + R() * 130, y0 = OUT_Y(235 + R() * 20), len = 30 + R() * 80;
    const gr = c.createLinearGradient(0, y0, 0, y0 + len);
    gr.addColorStop(0, "rgba(80,52,28,0.30)"); gr.addColorStop(1, "rgba(80,52,28,0)");
    c.fillStyle = gr; c.fillRect(x, y0, 2 + R() * 4, len);
  }
  // water spots: ring-marked, anywhere
  for (let k = 0; k < 34; k++) {
    const x = R() * W, y = R() * 380, r = 3 + R() * 9;
    c.beginPath(); c.arc(x, y, r, 0, 6.283);
    c.fillStyle = "rgba(110,72,40,0.10)"; c.fill();
    c.lineWidth = 1.2; c.strokeStyle = "rgba(76,48,26,0.28)"; c.stroke();
  }
  // mud splash low down
  for (let k = 0; k < 320; k++) {
    const x = R() * W, y = OUT_Y(R() * R() * 60), r = 0.8 + R() * 2.4;
    c.beginPath(); c.arc(x, y, r, 0, 6.283);
    c.fillStyle = `rgba(52,36,24,${0.25 + R() * 0.4})`; c.fill();
  }
  // dirt packed along the folds, pale rubbing on the hard corners
  for (const [u, kind] of CREASES) {
    const wd = kind === "V" ? 11 : kind === "edge" ? 8 : 9;
    const gr = c.createLinearGradient(u - wd, 0, u + wd, 0);
    const a = kind === "V" ? 0.42 : kind === "edge" ? 0.24 : 0.22;
    gr.addColorStop(0, "rgba(58,38,20,0)"); gr.addColorStop(0.5, `rgba(58,38,20,${a})`); gr.addColorStop(1, "rgba(58,38,20,0)");
    c.fillStyle = gr; c.fillRect(u - wd, 0, wd * 2, 388);
    const g2 = c.createLinearGradient(0, OUT_Y(110), 0, OUT_Y(0));
    g2.addColorStop(0, "rgba(40,26,14,0)"); g2.addColorStop(1, `rgba(40,26,14,${a * 1.3})`);
    c.fillStyle = g2; c.fillRect(u - wd, OUT_Y(110), wd * 2, 110);
    if (kind === "edge") {
      for (let y = 0; y < 380; y += 5) {
        if (R() < 0.62) { c.fillStyle = `rgba(232,205,165,${0.25 + R() * 0.3})`; c.fillRect(u - 2 + (R() - 0.5) * 2, y, 3, 4 + R() * 6); }
      }
    }
  }
  // pale scuffs where it was dragged
  for (let k = 0; k < 28; k++) {
    const x = R() * W, y = 30 + R() * 330;
    c.save(); c.translate(x, y); c.rotate((R() - 0.5) * 0.6); c.scale(1, 0.18 + R() * 0.2);
    c.beginPath(); c.arc(0, 0, 14 + R() * 26, 0, 6.283);
    c.fillStyle = `rgba(232,204,162,${0.08 + R() * 0.12})`; c.fill();
    c.restore();
  }
  return cv;
}

function drawRoundel(c, cx, cy, s) {
  c.save(); c.translate(cx, cy); c.scale(s, s);
  c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 62, 0, 6.283); c.stroke();
  c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 54, 0, 6.283); c.stroke();
  c.save();
  c.beginPath(); c.arc(0, 0, 50, 0, 6.283); c.clip();
  c.beginPath(); c.arc(0, -4, 19, Math.PI, 0); c.closePath(); c.fill();
  c.lineWidth = 3;
  for (let k = 0; k < 7; k++) {
    const a = Math.PI + (k + 0.5) * Math.PI / 7;
    c.beginPath(); c.moveTo(Math.cos(a) * 25, -4 + Math.sin(a) * 25); c.lineTo(Math.cos(a) * 36, -4 + Math.sin(a) * 36); c.stroke();
  }
  c.lineWidth = 4;
  for (let j = 0; j < 3; j++) {
    c.beginPath();
    for (let x = -52; x <= 52; x += 3) {
      const y = 8 + j * 12 + 3.5 * Math.sin(x / 7 + j * 1.7);
      if (x === -52) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.stroke();
  }
  c.restore();
  c.restore();
}

function printLayer() {
  const cv = mk(W, 388);
  const c = cv.getContext("2d");
  const ink = "rgb(40,88,62)";
  c.fillStyle = ink; c.strokeStyle = ink;
  // front
  drawRoundel(c, 152, OUT_Y(236), 1);
  c.textAlign = "center"; c.textBaseline = "middle";
  c.font = "bold 31px Georgia, 'Times New Roman', serif";
  try { c.letterSpacing = "2px"; } catch (e) {}
  c.fillText("TARN & PELL", 152, OUT_Y(152));
  c.font = "bold 10px Georgia, 'Times New Roman', serif";
  try { c.letterSpacing = "2px"; } catch (e) {}
  c.fillText("PROVISIONS AND GENERAL GOODS", 152, OUT_Y(122));
  c.fillRect(70, OUT_Y(106), 164, 2);
  // back
  drawRoundel(c, 683, OUT_Y(236), 0.6);
  c.font = "bold 15px Georgia, 'Times New Roman', serif";
  try { c.letterSpacing = "2px"; } catch (e) {}
  c.fillText("CARRY ME HOME", 683, OUT_Y(172));
  // wrap-round border near the bottom
  c.fillRect(0, OUT_Y(48), W, 3);
  c.fillRect(0, OUT_Y(40), W, 1.5);
  // side: a thin column of small repeated marks
  for (const u of [350, 440, 835, 925]) {
    for (let k = 0; k < 9; k++) { c.beginPath(); c.arc(u, OUT_Y(110 + k * 22), 2.2, 0, 6.283); c.fill(); }
  }
  // age the ink: faded, flaking, crazed with hairline cracks
  const N = makeNoise(515);
  const img = c.getImageData(0, 0, W, 388);
  const d = img.data;
  for (let y = 0; y < 388; y++) {
    for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 4 + 3;
      if (!d[o]) continue;
      const fl = N.fbm(x / 7, y / 7, 2);
      const big = N.fbm(x / 120 + 5, y / 120, 3);
      const keep = clamp01((fl - 0.3) * 3.6) * (0.48 + 0.5 * clamp01((big - 0.3) * 2.6));
      const cr = N.fbm(x / 22 + 11, y / 22, 2);
      const crack = Math.abs(cr - 0.5) < 0.014 ? 0 : 1;
      d[o] = d[o] * keep * crack;
    }
  }
  c.putImageData(img, 0, 0);
  return cv;
}

// tear path in outer-strip coordinates: down the front-right corner at u = 305
function tearPoints() {
  const R = mulberry(31);
  const left = [], right = [];
  const y0 = OUT_Y(392), y1 = OUT_Y(105);
  for (let y = y0; y <= y1; y += 7) {
    const s = (y - y0) / (y1 - y0);
    const wd = 17 * Math.pow(1 - s, 0.7) + 2;
    left.push([305 - wd * 0.6 - R() * 3, y]);
    right.push([305 + wd * 0.9 + R() * 3.5, y]);
  }
  const tip = [305 + (R() - 0.3) * 2, y1 + 12];
  return left.concat([tip], right.reverse());
}
function cutPoly(c, pts, halo) {
  c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
  c.closePath();
  if (halo) {
    c.globalCompositeOperation = "source-atop";
    c.lineJoin = "round"; c.lineWidth = 7; c.strokeStyle = "rgba(60,38,20,0.8)"; c.stroke();
    c.lineWidth = 11; c.strokeStyle = "rgba(90,58,32,0.28)"; c.stroke();
  }
  c.globalCompositeOperation = "destination-out";
  c.fillStyle = "#000"; c.fill();
  c.globalCompositeOperation = "source-over";
}

function wrinklePolys() {
  const Rw = mulberry(991);
  const out = [];
  const make = (n, u0, u1, y0, y1, len) => {
    for (let k = 0; k < n; k++) {
      let x = u0 + Rw() * (u1 - u0), y = OUT_Y(y0 + Rw() * (y1 - y0));
      let a = Rw() * Math.PI;
      const L = 4 + Math.floor(Rw() * len);
      const pts = [[x, y]];
      for (let j = 0; j < L; j++) { a += (Rw() - 0.5) * 0.5; x += Math.cos(a) * 5; y += Math.sin(a) * 5; pts.push([x, y]); }
      out.push(pts);
    }
  };
  make(130, 150, 640, 20, 340, 10);   // the wet, dried-hard side
  make(50, 0, W, 20, 360, 6);         // lighter everywhere else
  return out;
}

function hingeHeight(c) {
  for (const [u, kind] of CREASES) {
    c.fillStyle = "rgba(0,0,0,0.5)"; c.fillRect(u - 1.5, 0, 3, 388);
    c.fillStyle = "rgba(255,255,255,0.28)"; c.fillRect(u + 1.5, 0, 2.5, 388);
    if (kind === "V") { c.fillStyle = "rgba(0,0,0,0.25)"; c.fillRect(u - 4, 0, 8, 388); }
  }
}

function paintRope(c, ox, oy, w, h, torn) {
  const R = mulberry(ox + oy);
  const draw = (col, wd) => {
    c.strokeStyle = col; c.lineWidth = wd; c.lineCap = "butt"; c.lineJoin = "round";
    c.beginPath();
    c.moveTo(ox + 14, oy + h + 2);
    c.lineTo(ox + 14, oy + 30);
    c.bezierCurveTo(ox + 14, oy + 2, ox + w - 14, oy + 2, ox + w - 14, oy + 30);
    c.lineTo(ox + w - 14, oy + (torn ? h * 0.55 : h + 2));
    c.stroke();
  };
  draw("rgb(70,48,28)", 11);
  draw("rgb(176,134,90)", 8);
  // twist marks and grime, only on the rope
  c.globalCompositeOperation = "source-atop";
  for (let k = -h; k < w + h; k += 4.5) {
    c.strokeStyle = "rgba(66,44,24,0.38)"; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(ox + k, oy + h + 4); c.lineTo(ox + k + h * 0.9, oy - 2); c.stroke();
  }
  for (let k = 0; k < 380; k++) {
    const x = ox + R() * w, y = oy + R() * h;
    c.fillStyle = R() < 0.5 ? `rgba(48,34,22,${0.2 + R() * 0.3})` : `rgba(226,198,156,${0.2 + R() * 0.3})`;
    c.fillRect(x, y, 1 + R() * 2, 1 + R() * 2);
  }
  // sun-bleached and dirty
  const gr = c.createLinearGradient(0, oy, 0, oy + h);
  gr.addColorStop(0, "rgba(226,198,156,0.22)"); gr.addColorStop(1, "rgba(50,36,24,0.3)");
  c.fillStyle = gr; c.fillRect(ox, oy, w, h + 4);
  c.globalCompositeOperation = "source-over";
  // frayed end of the torn leg
  if (torn) {
    const x0 = ox + w - 14, y0 = oy + h * 0.55;
    for (let k = 0; k < 14; k++) {
      c.strokeStyle = `rgba(${170 + R() * 40 | 0},${130 + R() * 30 | 0},${90 + R() * 20 | 0},0.9)`;
      c.lineWidth = 1;
      c.beginPath(); c.moveTo(x0 - 4 + R() * 8, y0 - 1);
      c.lineTo(x0 - 6 + R() * 12, y0 + 4 + R() * 14); c.stroke();
    }
  }
}

function buildTextures() {
  const R = mulberry(2024);
  const atlas = mk(ATLAS, ATLAS);
  const a = atlas.getContext("2d");
  // base rows
  const rows = [
    ["outer", 11, W, 388, 0, (y) => OUT_Y(0) - y - (OUT_Y(0) - 386) + 0],
  ];
  const outer = mk(W, 388); baseRow(outer, "outer", 11, (y) => 386 - y);
  const inner = mk(W, 420); baseRow(inner, "inner", 23, (y) => 418 - y);
  const cuff = mk(W, 50); baseRow(cuff, "cuff", 35, () => 380);
  const botO = mk(275, 164); baseRow(botO, "bottom", 47, () => 30);
  const botI = mk(275, 164); baseRow(botI, "bottom", 59, () => 30);
  a.drawImage(outer, 0, 0);
  a.drawImage(inner, 0, 388);
  a.drawImage(cuff, 0, 808);
  a.drawImage(botO, 0, 858);
  a.drawImage(botI, 280, 858);
  // darker, grimier inside the floor
  a.fillStyle = "rgba(40,28,18,0.35)"; a.fillRect(280, 858, 275, 164);
  for (let k = 0; k < 900; k++) {
    a.fillStyle = `rgba(30,22,14,${0.2 + R() * 0.4})`;
    a.fillRect(282 + R() * 270, 860 + R() * 160, 1 + R() * 3, 1 + R() * 2);
  }
  // wet stain through the floor
  blobPath(a, 400, 940, 90, 50, 91); a.fillStyle = "rgba(100,64,34,0.35)"; a.fill();
  a.lineWidth = 2.5; a.strokeStyle = "rgba(60,38,20,0.55)"; a.stroke();
  blobPath(a, 90, 940, 70, 42, 92); a.fillStyle = "rgba(100,64,34,0.25)"; a.fill();
  a.lineWidth = 2; a.strokeStyle = "rgba(60,38,20,0.5)"; a.stroke();

  // layers on the outer face
  const stains = stainLayer();
  const print = printLayer();
  const both = (img, alphaInner, alphaOuter) => {
    a.save(); a.globalAlpha = alphaOuter; a.drawImage(img, 0, 0); a.restore();
    a.save(); a.globalAlpha = alphaInner; a.setTransform(-1, 0, 0, 1, W, 388 + 32); a.drawImage(img, 0, 0); a.restore();
  };
  both(stains, 0.85, 1);
  both(print, 0.13, 1);

  // cuff: the paper's unprinted inside, stained and rubbed
  a.save();
  a.beginPath(); a.rect(0, 808, W, 50); a.clip();
  for (const [u, ym] of [[300, 0.7], [380, 1], [470, 0.8], [90, 0.4]]) {
    blobPath(a, u + (R() - 0.5) * 30, 836, 60 + R() * 40, 24, 300 + u | 0);
    a.fillStyle = `rgba(112,72,38,${0.32 * ym})`; a.fill();
    a.lineWidth = 2.4; a.strokeStyle = `rgba(66,40,20,${0.6 * ym})`; a.stroke();
  }
  const g1 = a.createLinearGradient(0, 808, 0, 858);
  g1.addColorStop(0, "rgba(236,208,166,0.45)"); g1.addColorStop(0.12, "rgba(236,208,166,0)");
  g1.addColorStop(0.7, "rgba(50,34,20,0)"); g1.addColorStop(1, "rgba(50,34,20,0.38)");
  a.fillStyle = g1; a.fillRect(0, 808, W, 50);
  for (const [u, kind] of CREASES) {
    const gr = a.createLinearGradient(u - 8, 0, u + 8, 0);
    gr.addColorStop(0, "rgba(50,32,18,0)"); gr.addColorStop(0.5, "rgba(50,32,18,0.32)"); gr.addColorStop(1, "rgba(50,32,18,0)");
    a.fillStyle = gr; a.fillRect(u - 8, 808, 16, 50);
  }
  for (let k = 0; k < 120; k++) {
    a.fillStyle = `rgba(48,32,20,${0.15 + R() * 0.3})`; a.fillRect(R() * W, 808 + R() * 50, 1 + R() * 3, 1 + R() * 2);
  }
  a.restore();

  // handles
  a.clearRect(570, 858, 454, 166);
  paintRope(a, 575, 862, 130, 60, false);
  paintRope(a, 720, 862, 130, 100, true);

  // fine fibres over everything that is paper
  a.save();
  a.globalCompositeOperation = "source-atop";
  for (let k = 0; k < 14000; k++) {
    const x = R() * ATLAS, y = R() * ATLAS, an = R() * 6.283, l = 2 + R() * 8;
    a.strokeStyle = R() < 0.5 ? `rgba(58,38,22,${0.08 + R() * 0.12})` : `rgba(232,204,162,${0.1 + R() * 0.14})`;
    a.lineWidth = 0.8 + R() * 0.8;
    a.beginPath(); a.moveTo(x, y); a.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); a.stroke();
  }
  a.restore();

  // wrinkles of paper that dried hard, baked into colour (and below, into the bumps)
  const wr = wrinklePolys();
  const strokeWr = (c, dark, light, wd) => {
    for (const pts of wr) {
      c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
      c.lineWidth = wd; c.strokeStyle = dark; c.stroke();
      c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0] + 1.6, p[1] - 1.2) : c.moveTo(p[0] + 1.6, p[1] - 1.2)));
      c.lineWidth = wd; c.strokeStyle = light; c.stroke();
    }
  };
  a.save(); a.globalCompositeOperation = "source-atop";
  strokeWr(a, "rgba(58,38,20,0.11)", "rgba(236,208,166,0.12)", 1.1);
  a.setTransform(-1, 0, 0, 1, W, 388 + 32);
  strokeWr(a, "rgba(58,38,20,0.11)", "rgba(236,208,166,0.12)", 1.1);
  a.restore();

  // cuts: the corner split, through wall, cuff and inside wall; ragged cuff edge; a bite out of the wet side
  const tear = tearPoints();
  cutPoly(a, tear, true);
  a.save(); a.setTransform(-1, 0, 0, 1, W, 388 + 32); cutPoly(a, tear, true); a.restore();
  const cuffTear = [];
  for (let y = 806; y <= 860; y += 6) cuffTear.push([305 - 17 - R() * 3, y]);
  for (let y = 860; y >= 806; y -= 6) cuffTear.push([305 + 21 + R() * 3, y]);
  cutPoly(a, cuffTear, true);
  // ragged lower edge of the cuff
  a.globalCompositeOperation = "destination-out";
  for (let x = 0; x < W; x += 3) {
    const h = 1 + R() * R() * 5;
    a.fillRect(x, 858 - h, 3, h);
  }
  // wet-side bite: the cuff torn away where it was softest
  a.beginPath(); a.moveTo(412, 857); a.lineTo(420, 846); a.lineTo(428, 851); a.lineTo(436, 838); a.lineTo(448, 848); a.lineTo(452, 857);
  a.closePath(); a.fill();
  a.globalCompositeOperation = "source-over";

  // bumps: fibre grain, dried wrinkles, creases at the folds
  const hc = mk(ATLAS, ATLAS);
  const h = hc.getContext("2d");
  const hi = h.createImageData(ATLAS, ATLAS);
  const N = makeNoise(808), Rh = mulberry(9);
  for (let y = 0; y < ATLAS; y++) for (let x = 0; x < ATLAS; x++) {
    const v = 128 + (N.fbm(x / 3, y / 3, 2) - 0.5) * 36 + (Rh() - 0.5) * 12 + (N.fbm(x / 60, y / 60, 3) - 0.5) * 30;
    const o = (y * ATLAS + x) * 4;
    hi.data[o] = hi.data[o + 1] = hi.data[o + 2] = v; hi.data[o + 3] = 255;
  }
  h.putImageData(hi, 0, 0);
  const wrapH = (fn) => { fn(); h.save(); h.setTransform(-1, 0, 0, 1, W, 388 + 32); fn(); h.restore(); };
  wrapH(() => { strokeWr(h, "rgba(0,0,0,0.35)", "rgba(255,255,255,0.4)", 2); hingeHeight(h); });
  const hd = h.getImageData(0, 0, ATLAS, ATLAS).data;
  const nrm = mk(ATLAS, ATLAS);
  const nc = nrm.getContext("2d");
  const ni = nc.createImageData(ATLAS, ATLAS);
  const S = 0.9;
  for (let y = 0; y < ATLAS; y++) for (let x = 0; x < ATLAS; x++) {
    const xm = (y * ATLAS + Math.max(0, x - 1)) * 4, xp = (y * ATLAS + Math.min(ATLAS - 1, x + 1)) * 4;
    const ym = (Math.max(0, y - 1) * ATLAS + x) * 4, yp = (Math.min(ATLAS - 1, y + 1) * ATLAS + x) * 4;
    let dx = -(hd[xp] - hd[xm]) * S / 255, dy = (hd[yp] - hd[ym]) * S / 255;
    const l = Math.hypot(dx, dy, 1);
    const o = (y * ATLAS + x) * 4;
    ni.data[o] = (dx / l * 0.5 + 0.5) * 255;
    ni.data[o + 1] = (dy / l * 0.5 + 0.5) * 255;
    ni.data[o + 2] = (1 / l * 0.5 + 0.5) * 255;
    ni.data[o + 3] = 255;
  }
  nc.putImageData(ni, 0, 0);

  const map = new THREE.CanvasTexture(atlas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const normalMap = new THREE.CanvasTexture(nrm);
  normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.anisotropy = 4;
  return { map, normalMap };
}

export default function make() {
  const { map, normalMap } = buildTextures();
  const mat = new THREE.MeshStandardMaterial({
    map, normalMap, normalScale: new THREE.Vector2(0.7, 0.7),
    roughness: 0.92, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5,
  });
  const mesh = new THREE.Mesh(buildGeometry(), mat);
  mesh.name = "paper shopping bag";
  const g = new THREE.Group();
  g.name = "paper shopping bag";
  g.add(mesh);
  return g;
}
