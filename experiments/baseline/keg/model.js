import * as THREE from "three";

// Baseline of the keg: the same two rolling ribs, open collar with its crushed rim and hand holes (cut out in the
// painting, as before), dished top, dented foot and broken valve, on a 14-sided wall with a 20-sided foot and rim.

const SEG = 20; // the detailed model's columns
// the detailed profile: [r, y], outer wall bottom to top, over the lip, down the inside, across the dish
const P = [
  [0.168, 0.0], [0.184, 0.0], [0.19, 0.012], [0.19, 0.082], [0.194, 0.09], [0.195, 0.10],
  [0.195, 0.148], [0.205, 0.163], [0.205, 0.182], [0.195, 0.197],
  [0.195, 0.392], [0.205, 0.407], [0.205, 0.426], [0.195, 0.441],
  [0.195, 0.495], [0.19, 0.505], [0.19, 0.575], [0.186, 0.59],
  [0.176, 0.59], [0.176, 0.53], [0.165, 0.515], [0.12, 0.495], [0.06, 0.483], [0.0, 0.48],
];
const NOUT = 18;
const TAU = Math.PI * 2;
const near = (u, c) => Math.min(Math.abs(u - c), 1 - Math.abs(u - c));
const dentF = (u, y) => Math.exp(-(near(u, 0.58) ** 2) / 0.0016) * (1 - (y / 0.12) * 0.4);

// the detailed shell's own shape at a ring and a place round it: the dented foot and the bent rim
function shape(k, u) {
  let r = P[k][0], y = P[k][1];
  if (k <= 5) { const f = dentF(u, y); r -= 0.022 * f * (k >= 2 ? 1 : 0.6); if (k < 2) y += 0.006 * f; }
  if (k >= 15 && k <= 19) { const f = Math.exp(-(near(u, 0.88) ** 2) / 0.0009); if (y > 0.55) { y -= 0.018 * f; r -= 0.012 * f; } }
  return [r, y];
}
const at = (r, y, u) => [-r * Math.sin(u * TAU), y, -r * Math.cos(u * TAU)];

// the detailed shell again, only to read its smooth shading
function detailedNormals() {
  const pos = [], idx = [], row = SEG + 1;
  for (let k = 0; k < P.length; k++) for (let i = 0; i <= SEG; i++) { const [r, y] = shape(k, i / SEG); pos.push(...at(r, y, i / SEG)); }
  for (let k = 0; k < P.length - 1; k++) for (let i = 0; i < SEG; i++) {
    const a = k * row + i, b = a + 1, c = a + row, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  const n = geo.attributes.normal, vi = 9 * row + 5;
  if (n.getX(vi) * pos[vi * 3] + n.getZ(vi) * pos[vi * 3 + 2] < 0) {
    for (let t = 0; t < idx.length; t += 3) [idx[t + 1], idx[t + 2]] = [idx[t + 2], idx[t + 1]];
    geo.setIndex(idx); geo.computeVertexNormals();
  }
  const m = geo.attributes.normal, get = (i) => new THREE.Vector3().fromBufferAttribute(m, i);
  const N = P.map((_, k) => Array.from({ length: SEG }, (_, i) => (i ? get(k * row + i) : get(k * row).add(get(k * row + SEG))).normalize()));
  return (k, u) => {
    const f = (((u % 1) + 1) % 1) * SEG, i = Math.floor(f + 1e-6), t = Math.max(0, f - i);
    return N[k][i % SEG].clone().lerp(N[k][(i + 1) % SEG], t).normalize();
  };
}

export default function make(step) {
  const under = step === "under";
  const NB = under ? 10 : 12; // columns round the wall
  const group = new THREE.Group();
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const rr = (a, b) => a + (b - a) * rnd();

  const L = [0];
  for (let k = 1; k < P.length; k++) L.push(L[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]));
  const TOT = L[L.length - 1];
  const VMAX = 0.93;
  const vOf = (k) => (L[k] / TOT) * VMAX;
  const W = 1024, H = 1024;
  const pyOfK = (k) => (1 - vOf(k)) * H;

  // ---------- texture ----------
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const g = cv.getContext("2d");
  const wrapDraw = (x, fn) => { fn(x); if (x < 140) fn(x + W); if (x > W - 140) fn(x - W); };
  const base = [128, 130, 128];
  // base steel: dull grey, darker low, paler on top
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "#8d8f8c"); grad.addColorStop(0.5, "#7b7d7a"); grad.addColorStop(1, "#5d5e5b");
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  // broad blotches
  for (let n = 0; n < 160; n++) {
    const x = rr(0, W), y = rr(0, H * VMAX), s = rr(30, 120);
    const l = rnd() < 0.5 ? 255 : 20;
    wrapDraw(x, (xx) => { const gr = g.createRadialGradient(xx, y, 0, xx, y, s); gr.addColorStop(0, `rgba(${l},${l},${l},0.07)`); gr.addColorStop(1, `rgba(${l},${l},${l},0)`); g.fillStyle = gr; g.fillRect(xx - s, y - s, s * 2, s * 2); });
  }
  // brushed horizontal streaks (spun steel)
  for (let n = 0; n < 900; n++) {
    const x = rr(0, W), y = rr(0, H * VMAX), len = rr(40, 220);
    const l = rnd() < 0.5 ? 255 : 0;
    g.fillStyle = `rgba(${l},${l},${l},${rr(0.02, 0.06)})`;
    wrapDraw(x, (xx) => g.fillRect(xx, y, len, rr(1, 2)));
  }
  // fine grain
  for (let n = 0; n < 26000; n++) {
    const x = rr(0, W), y = rr(0, H), s = rr(1, 4);
    const l = rnd() < 0.5 ? 255 : 0;
    g.fillStyle = `rgba(${l},${l},${l},${rr(0.04, 0.14)})`;
    g.fillRect(x, y, s, s);
  }
  // world-y to canvas-y on outer wall
  const pyOfY = (y) => {
    for (let k = 0; k < NOUT - 1; k++) {
      if (y >= P[k][1] && y <= P[k + 1][1] && P[k + 1][1] > P[k][1]) {
        const t = (y - P[k][1]) / (P[k + 1][1] - P[k][1]);
        return pyOfK(k) + (pyOfK(k + 1) - pyOfK(k)) * t;
      }
    }
    return pyOfK(NOUT - 1);
  };
  const pxPerM = W / (2 * Math.PI * 0.2);
  const yTop = pyOfY(0.59), yBot = pyOfY(0.0);
  const band = (y0, y1, fn) => { const a = pyOfY(y0), b = pyOfY(y1); fn(Math.min(a, b), Math.max(a, b)); };

  // grime: lower third, inside the ribs, under rims, in dish
  const grime = (ya, yb, a) => {
    const gr = g.createLinearGradient(0, ya, 0, yb);
    gr.addColorStop(0, "rgba(30,26,18,0)"); gr.addColorStop(1, `rgba(30,26,18,${a})`);
    g.fillStyle = gr; g.fillRect(0, Math.min(ya, yb), W, Math.abs(yb - ya));
  };
  grime(pyOfY(0.3), pyOfY(0.0), 0.45);
  for (const [y0, y1] of [[0.14, 0.2], [0.385, 0.445]]) {
    // ribs: dark grime in the valleys either side, bare bright steel on the crest
    band(y0 - 0.02, y0 + 0.02, (a, b) => { g.fillStyle = "rgba(25,20,12,0.28)"; g.fillRect(0, a, W, b - a); });
    band(y1 - 0.02, y1 + 0.02, (a, b) => { g.fillStyle = "rgba(25,20,12,0.32)"; g.fillRect(0, a, W, b - a); });
  }
  // grime dabs
  for (let n = 0; n < 700; n++) {
    const x = rr(0, W), yw = Math.pow(rnd(), 1.8) * 0.5, y = pyOfY(yw);
    g.fillStyle = `rgba(40,32,20,${rr(0.03, 0.12)})`;
    wrapDraw(x, (xx) => g.fillRect(xx, y, rr(4, 26), rr(2, 14)));
  }

  // stencilled print, front (u=0.5), between ribs: faded, chipped
  {
    const cx = 0.5 * W, cy = pyOfY(0.29);
    g.save();
    g.translate(cx, cy); g.scale(0.78, 0.78);
    g.fillStyle = "rgba(168,150,100,0.0)";
    g.font = "bold 62px Arial, Helvetica, sans-serif";
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "rgba(176,160,112,0.78)";
    g.fillText("OLD QUARRY", 0, -34);
    g.font = "bold 40px Arial, Helvetica, sans-serif";
    g.fillStyle = "rgba(176,160,112,0.7)";
    g.fillText("BREWERY No.7", 0, 18);
    g.font = "bold 30px Arial, Helvetica, sans-serif";
    g.fillText("50 L", 0, 62);
    g.fillStyle = "rgba(176,160,112,0.7)"; g.fillRect(-170, -78, 340, 5); g.fillRect(-170, 84, 340, 5);
    g.restore();
    // chip the print away: dabs of base steel + grime over it
    for (let n = 0; n < 900; n++) {
      const x = cx + rr(-190, 190), y = cy + rr(-90, 95), s = rr(2, 9);
      g.fillStyle = rnd() < 0.6 ? `rgba(110,111,108,${rr(0.4, 0.9)})` : `rgba(60,50,35,${rr(0.2, 0.5)})`;
      g.fillRect(x, y, s, s * rr(0.5, 1.6));
    }
  }
  // two-digit stamped number on back
  g.save(); g.translate(0, pyOfY(0.29)); g.font = "bold 70px Arial"; g.fillStyle = "rgba(60,60,58,0.5)"; g.textAlign = "center"; g.fillText("0471", 8, 0); g.translate(W, 0); g.fillText("0471", 8, 0); g.restore();

  // rust patch
  const rust = (cx, cy, w, h, n, strong) => {
    for (let i = 0; i < n; i++) {
      const x = cx + (rnd() + rnd() + rnd() - 1.5) * w, y = cy + (rnd() + rnd() + rnd() - 1.5) * h;
      const s = rr(1.5, 7);
      const t = rnd();
      const col = t < 0.55 ? "68,38,20" : t < 0.92 ? "96,54,28" : "165,92,40";
      g.fillStyle = `rgba(${col},${rr(0.1, strong * 0.8)})`;
      wrapDraw(x, (xx) => { g.beginPath(); g.ellipse(xx, y, s * 0.7, s * rr(0.35, 0.8), 0, 0, 7); g.fill(); });
    }
  };
  const streak = (x, y0, len, wd, a) => {
    const gr = g.createLinearGradient(0, y0, 0, y0 + len);
    gr.addColorStop(0, `rgba(95,48,20,${a})`); gr.addColorStop(0.6, `rgba(85,45,22,${a * 0.5})`); gr.addColorStop(1, "rgba(80,45,25,0)");
    g.fillStyle = gr;
    wrapDraw(x, (xx) => g.fillRect(xx, y0, wd, len));
  };
  // foot: mostly rust, heavy on the bottom edge and at the dent
  band(0.0, 0.05, (a, b) => { rust(300, (a + b) / 2, 1000, (b - a) * 0.6, 3000, 0.5); rust(0.58 * W, (a + b) / 2, 110, (b - a) * 0.5, 800, 0.6); });
  band(0.0, 0.012, (a, b) => { g.fillStyle = "rgba(70,38,18,0.7)"; g.fillRect(0, a, W, b - a); rust(W / 2, (a + b) / 2, W, b - a, 1500, 0.7); });
  // top rim: rust band
  band(0.57, 0.59, (a, b) => { g.fillStyle = "rgba(76,42,20,0.45)"; g.fillRect(0, a - 2, W, b - a + 4); rust(W / 2, (a + b) / 2, W, b - a, 2200, 0.6); });
  // rib crests: worn to bare steel in broken bands, rust at edges
  for (const [y0, y1] of [[0.152, 0.192], [0.397, 0.436]]) {
    band(y0, y1, (a, b) => {
      for (let n = 0; n < 1500; n++) { const x = rr(0, W), y = rr(a, b); g.fillStyle = `rgba(${rnd() < 0.7 ? "176,178,174" : "60,58,54"},${rr(0.15, 0.5)})`; g.fillRect(x, y, rr(3, 22), rr(1, 4)); }
      rust(W / 2, a, W, 10, 900, 0.5); rust(W / 2, b, W, 10, 900, 0.5);
    });
  }
  // skirt joins (seams): rust
  for (const y of [0.088, 0.1, 0.5, 0.503]) band(y - 0.004, y + 0.004, (a, b) => rust(W / 2, (a + b) / 2, W, (b - a), 900, 0.5));
  // runs streaking down from every rim, rib, seam
  for (const [yw, n, ln] of [[0.585, 70, 140], [0.5, 30, 70], [0.44, 40, 90], [0.4, 28, 60], [0.195, 36, 80], [0.15, 26, 60], [0.09, 34, 50]]) {
    for (let i = 0; i < n; i++) {
      const y0 = pyOfY(yw);
      streak(rr(0, W), y0, rr(20, ln * (rnd() < 0.15 ? 2.2 : 1)) , rr(1.5, 5), rr(0.25, 0.6));
    }
  }
  // scratches, low and on the dragged side (u 0.3..0.8)
  for (let n = 0; n < 220; n++) {
    const low = rnd() < 0.75;
    const yw = low ? rr(0.01, 0.3) : rr(0.2, 0.58);
    const x = (rnd() < 0.8 ? rr(0.3, 0.8) : rr(0, 1)) * W, y = pyOfY(yw);
    const a = rr(-0.35, 0.35), len = rr(8, 60);
    g.strokeStyle = rnd() < 0.55 ? `rgba(30,28,25,${rr(0.2, 0.55)})` : `rgba(215,215,210,${rr(0.2, 0.5)})`;
    g.lineWidth = rr(0.7, 1.8);
    wrapDraw(x, (xx) => { g.beginPath(); g.moveTo(xx, y); g.lineTo(xx + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke(); });
  }
  // dent: darker, scraped bare
  band(0.0, 0.09, (a, b) => {
    for (let n = 0; n < 300; n++) { const x = 0.58 * W + rr(-70, 70), y = rr(a, b); g.fillStyle = `rgba(${rnd() < 0.5 ? "190,190,186" : "40,36,32"},${rr(0.15, 0.5)})`; g.fillRect(x, y, rr(3, 16), rr(1, 3)); }
  });

  // inside of the top skirt (k 17..19) : darker, grimier
  const yIn0 = pyOfK(NOUT), yIn1 = pyOfK(P.length - 1);
  g.fillStyle = "rgba(20,17,12,0.55)"; g.fillRect(0, yIn0 - 1, W, yIn1 - yIn0 + 6);
  for (let n = 0; n < 5000; n++) { const x = rr(0, W), y = rr(yIn0, yIn1); g.fillStyle = `rgba(${rnd() < 0.5 ? "120,100,70" : "0,0,0"},${rr(0.05, 0.2)})`; g.fillRect(x, y, rr(1, 4), rr(1, 3)); }
  // dish: rust ring at the corner, grime pooled low, sticky stains from the valve
  {
    const yd0 = pyOfK(20), yd1 = pyOfK(23);
    rust(W / 2, pyOfK(20), W, 12, 1500, 0.6);
    rust(W / 2, pyOfK(19), W, 8, 900, 0.6);
    // sticky amber stain around valve and runs out across dish toward the front (u 0.5) and over the skirt
    for (let n = 0; n < 1400; n++) {
      const x = 0.5 * W + (rnd() + rnd() - 1) * 220, y = rr(yd0, yd1);
      g.fillStyle = `rgba(${rnd() < 0.5 ? "92,60,22" : "60,38,14"},${rr(0.08, 0.3)})`;
      g.fillRect(x, y, rr(2, 10), rr(2, 10));
    }
    for (let n = 0; n < 12; n++) {
      const x = 0.5 * W + rr(-90, 90), y0 = yd1, ln = rr(30, 160);
      const gr = g.createLinearGradient(0, y0, 0, y0 - ln);
      gr.addColorStop(0, "rgba(70,44,16,0.6)"); gr.addColorStop(1, "rgba(70,44,16,0)");
      g.fillStyle = gr; g.fillRect(x, y0 - ln, rr(3, 9), ln);
    }
    // sticky stain over the front of the outer top skirt and rib
    for (let n = 0; n < 14; n++) {
      const x = 0.5 * W + rr(-100, 100), y0 = pyOfY(0.585), ln = rr(60, 230);
      const gr = g.createLinearGradient(0, y0, 0, y0 + ln);
      gr.addColorStop(0, "rgba(72,46,16,0.65)"); gr.addColorStop(1, "rgba(72,46,16,0)");
      g.fillStyle = gr; g.fillRect(x, y0, rr(3, 10), ln);
    }
  }
  // hand holes: punched out of both the outer and inner skirt, same u
  const holeU = [0.25, 0.75];
  const hw = 0.085 * pxPerM, hy0 = 0.526, hy1 = 0.568;
  for (const hu of holeU) {
    const x0 = hu * W;
    const ya = pyOfY(hy1), yb = pyOfY(hy0);
    // worn bare rim around the hole on the outside first
    g.fillStyle = "rgba(182,184,180,0.55)";
    g.beginPath(); g.ellipse(x0, (ya + yb) / 2, hw / 2 + 6, (yb - ya) / 2 + 6, 0, 0, 7); g.fill();
    g.fillStyle = "rgba(90,50,24,0.5)";
    for (let n = 0; n < 160; n++) { const t = rr(0, 6.28); g.fillRect(x0 + Math.cos(t) * (hw / 2 + rr(2, 10)), (ya + yb) / 2 + Math.sin(t) * ((yb - ya) / 2 + rr(2, 10)), rr(2, 6), rr(2, 5)); }
    // inner skirt wall hole at the same u: inner is mirrored? inner uses same u, v from pyOfK
    const iya = pyOfK(NOUT + 0), iyb = pyOfK(NOUT + 1);
    g.globalCompositeOperation = "destination-out";
    g.fillStyle = "#000";
    g.beginPath(); g.ellipse(x0, (ya + yb) / 2, hw / 2, (yb - ya) / 2, 0, 0, 7); g.fill();
    const iy = pyOfK(NOUT) + (pyOfK(NOUT + 1) - pyOfK(NOUT)) * 0.5 * 0; // inner wall spans k17..18 = y 0.59..0.53
    const iyTop = pyOfK(NOUT), iyBot = pyOfK(NOUT + 1);
    const i1 = iyTop + (iyBot - iyTop) * ((0.59 - hy1) / 0.06), i2 = iyTop + (iyBot - iyTop) * ((0.59 - hy0) / 0.06);
    const iA = Math.min(i1, i2), iB = Math.max(i1, i2);
    g.beginPath(); g.ellipse(x0, (iA + iB) / 2, hw / 2, (iB - iA) / 2, 0, 0, 7); g.fill();
    g.globalCompositeOperation = "source-over";
  }
  // valve patch (dull brass/steel, grimy), reserved at v 0.95..1.0 -> canvas y 0..51
  g.fillStyle = "#5f5e56"; g.fillRect(0, 0, W, 52);
  for (let n = 0; n < 1500; n++) { g.fillStyle = `rgba(${rnd() < 0.5 ? "20,16,10" : "190,180,140"},${rr(0.05, 0.25)})`; g.fillRect(rr(0, W), rr(0, 52), rr(1, 4), rr(1, 3)); }
  rust(W / 2, 26, W, 14, 900, 0.5);
  // make the reserved patch fully opaque
  g.globalCompositeOperation = "destination-over"; g.fillStyle = "#5f5e56"; g.fillRect(0, 0, W, 52); g.globalCompositeOperation = "source-over";
  // everything except the holes must be opaque: put solid behind all (holes were cleared after, so only re-fill NOT holes)
  // (handled by painting the base opaque first; holes are cut last)

  // the underside: the old disc's colour (read from its patch) with the foot's ground lip painted round it,
  // in a spare corner of the patch strip
  const UX = 920, UY = 26, UR = 22;
  const [dr, dg, db] = g.getImageData(512, 25, 1, 1).data;
  g.fillStyle = `rgb(${dr},${dg},${db})`;
  g.beginPath(); g.arc(UX, UY, UR + 4, 0, TAU); g.fill();
  for (const [r, wd, col] of [[UR + 2.5, 3, "rgb(92,62,44)"], [UR, 2.6, "rgb(150,146,136)"]]) {
    g.strokeStyle = col; g.lineWidth = wd; g.beginPath(); g.arc(UX, UY, r, 0, TAU); g.stroke();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.wrapS = THREE.RepeatWrapping;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0.45, side: THREE.DoubleSide, alphaTest: 0.5 });

  // ---------- the shell ----------
  const normal = detailedNormals();
  const pos = [], nor = [], uv = [], idx = [], seen = new Map();
  const add = (v) => {
    const key = [...v.p, ...v.n, ...v.t].map((x) => x.toFixed(5)).join(",");
    if (!seen.has(key)) { seen.set(key, pos.length / 3); pos.push(...v.p); nor.push(...v.n); uv.push(...v.t); }
    return seen.get(key);
  };
  const tri = (a, b, c) => idx.push(add(a), add(b), add(c));
  const vert = (k, u, out = 0, y = null) => {
    const [r, ys] = shape(k, u);
    return { u, p: at(r + out, y ?? ys, u), n: normal(k, u).toArray(), t: [u, vOf(k)] };
  };
  // fewer corners are pushed out a little, so the average width stays that of the 20
  const wide = SEG * Math.sin(Math.PI / SEG) / (NB * Math.sin(Math.PI / NB)) - 1;
  const ring = (k, n, out = 0) => Array.from({ length: n }, (_, i) => vert(k, i / n, out + (n === NB ? P[k][0] * wide : 0)));
  const turned = (v, turns) => ({ ...v, u: v.u + turns, t: [v.t[0] + turns, v.t[1]] });
  const get = (r, i) => turned(r[((i % r.length) + r.length) % r.length], Math.floor(i / r.length));
  // joins two chains of corners running the same way round
  const zip = (lo, hi) => {
    for (let i = 0, j = 0; i < lo.length - 1 || j < hi.length - 1; ) {
      if (j >= hi.length - 1 || (i < lo.length - 1 && lo[i + 1].u <= hi[j + 1].u)) { tri(lo[i], lo[i + 1], hi[j]); i++; }
      else { tri(lo[i], hi[j + 1], hi[j]); j++; }
    }
  };
  // joins two whole rings of any counts
  const hoopBand = (lo, hi) => {
    const a = Array.from({ length: lo.length + 1 }, (_, i) => get(lo, i));
    const b = Array.from({ length: hi.length + 1 }, (_, i) => get(hi, i));
    zip(a, b);
  };
  // a rib keeps its four rings: two would sharpen its flat crown to a point
  const rib = (k0) => [0, 1, 2, 3].map((d) => ring(k0 + d, NB, d === 1 || d === 2 ? 0.0005 : 0));
  // the foot: one ring on the ground, then up to the lower rib, with two corners more for the dent
  const foot = Array.from({ length: SEG }, (_, i) => {
    const u = i / SEG, f = dentF(u, 0.02);
    return { u, p: at(0.1885 - 0.019 * f, 0.005 * f, u), n: normal(2, u).toArray(), t: [u, vOf(1)] };
  });
  const r1 = rib(6), r2 = rib(10);
  // the long plain stretches above and below lost their in-between rings, so their ends are shaded
  // nearly upright, as those rings were, and don't smear a highlight over the whole stretch
  const upright = (r, k, to) => r.map((v) => ({ ...v, n: normal(k, v.u).lerp(normal(to, v.u), 0.7).normalize().toArray() }));
  {
    const a = Math.floor(0.5 * NB + 1e-6), b = Math.ceil(0.64 * NB - 1e-6);
    const dent = [0.55, 0.6].map((u) => vert(4, u));
    const low = upright(r1[0], 6, 5);
    const top = Array.from({ length: NB + 1 }, (_, i) => get(low, i));
    const chain = [...top.slice(0, a + 1), ...dent, ...top.slice(b)];
    zip(Array.from({ length: SEG + 1 }, (_, i) => get(foot, i)), chain);
    zip([top[a], ...dent, top[b]], top.slice(a, b + 1));
  }
  hoopBand(r1[0], r1[1]); hoopBand(r1[1], r1[2]); hoopBand(r1[2], r1[3]);
  hoopBand(r1[3], r2[0]);
  hoopBand(r2[0], r2[1]); hoopBand(r2[1], r2[2]); hoopBand(r2[2], r2[3]);
  // the collar: up to the rim, over its thickness and down inside
  const lipOut = ring(17, SEG, 0.0015), // 1.5 mm out, so the straight collar wall keeps the old step's width
     lipIn = ring(18, SEG), deep = ring(19, NB);
  hoopBand(upright(r2[3], 13, 14), upright(lipOut, 17, 16));
  hoopBand(lipOut, lipIn);
  hoopBand(lipIn, deep);
  // the dish: a cone whose point is under the valve
  // (its shading is the flat part's, not the corner's, so it doesn't turn into a bowl)
  const flat = deep.map((v) => ({ ...v, n: normal(21, v.u).toArray() }));
  for (let i = 0; i < NB; i++) {
    const a = get(flat, i), b = get(flat, i + 1), u = (a.u + b.u) / 2;
    tri(a, b, { u, p: [0, 0.465, 0], n: [0, 1, 0], t: [u, vOf(23)] });
  }
  // the underside, set up inside the foot
  {
    const c = Array.from({ length: SEG }, (_, i) => {
      const u = i / SEG, r = 0.1892 - 0.02 * dentF(u, 0.03);
      const p = at(r, 0.03, u);
      return { u, p, n: [0, -1, 0], t: [(UX + (p[0] / 0.19) * (UR + 3)) / W, 1 - (UY + (p[2] / 0.19) * (UR + 3)) / H] };
    });
    for (let a = 0, b = SEG - 1, flip = false; b - a > 1; flip = !flip) {
      if (!flip) { tri(c[a], c[b], c[a + 1]); a++; } else { tri(c[b], c[b - 1], c[a]); b--; } // facing down
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const body = new THREE.Mesh(geo, mat);
  body.name = "keg";
  group.add(body);

  // ---------- the broken valve ----------
  // each piece is a tube with a top, or none: the ends that sit inside their neighbour are left open
  const patch = (gg) => { const u = gg.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, 0.35 + 0.3 * ((i * 37) % 11) / 11, 0.975); return gg; };
  const cyl = (r0, r1, h, y, sides, top) => {
    const gg = new THREE.CylinderGeometry(r1, r0, h, sides, 1, true); gg.translate(0, y + h / 2, 0);
    const p = [...gg.attributes.position.array], n = [...gg.attributes.normal.array], ix = [...gg.index.array];
    if (top) {
      const first = p.length / 3;
      for (let i = 0; i < sides; i++) { const a = (i / sides) * TAU; p.push(r1 * Math.sin(a), y + h, r1 * Math.cos(a)); n.push(0, 1, 0); }
      for (let i = 1; i < sides - 1; i++) ix.push(first, first + i, first + i + 1);
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    out.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3));
    out.setAttribute("uv", new THREE.Float32BufferAttribute(new Array((p.length / 3) * 2).fill(0), 2));
    out.setIndex(ix);
    return patch(out);
  };
  const boss = cyl(0.0585, 0.0505, 0.03, 0.478, 10, true);
  const collar = cyl(0.0405, 0.0405, 0.012, 0.506, 9, true);
  const neck = cyl(0.027, 0.025, 0.04, 0.518, 7, false);
  const stub = cyl(0.031, 0.031, 0.022, 0.558, 7, true);
  // snapped top: tilt it
  {
    const p = stub.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.57) p.setY(i, p.getY(i) + 0.008 * (p.getX(i) / 0.031));
    stub.computeVertexNormals();
  }
  const pin = cyl(0.009, 0.009, 0.03, 0.57, 4, true);
  for (const [gg, name] of [[boss, "valve boss"], [collar, "valve collar"], [neck, "valve neck"], [stub, "valve stub"], [pin, "valve pin"]]) {
    const m = new THREE.Mesh(gg, mat); m.name = name; group.add(m);
  }
  return group;
}
