import * as THREE from "three";

// Bread bag, baseline: a sliced loaf in a clear printed plastic bag, lying on its side,
// sealed fin at -X, gathered neck with a twist tie and a twisted tail at +X.
// Metres. Y up, origin on the ground under the middle, printed side faces +Z.

const TEX = 1024;

function drawTexture() {
  const c = document.createElement("canvas");
  c.width = TEX;
  c.height = TEX;
  const g = c.getContext("2d");
  g.clearRect(0, 0, TEX, TEX);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // ---- bag film: rows 0..640. u = along X, v = around (front at y = 320)
  g.fillStyle = "rgba(222,232,238,0.30)";
  g.fillRect(0, 0, TEX, 640);
  // faint frosted streaks in the film
  for (let i = 0; i < 70; i++) {
    g.fillStyle = `rgba(255,255,255,${0.04 + rnd() * 0.08})`;
    g.fillRect(rnd() * 1000, rnd() * 640, 20 + rnd() * 140, 2 + rnd() * 5);
  }
  // fin and tail: crinkled, near opaque
  const fin = (x0, x1) => {
    g.fillStyle = "rgba(226,230,232,0.80)";
    g.fillRect(x0, 0, x1 - x0, 640);
  };
  fin(0, 118);
  fin(840, 1024);
  g.strokeStyle = "rgba(90,95,100,0.55)";
  g.lineWidth = 2;
  for (let x = 6; x < 110; x += 9) {
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 640); g.stroke();
  }
  g.strokeStyle = "rgba(255,255,255,0.7)";
  for (let x = 10; x < 110; x += 9) {
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 640); g.stroke();
  }
  // printed colour bands wrapping the bag, above and below the label
  const band = (y0, y1, col) => {
    g.fillStyle = col;
    g.fillRect(118, y0, 722, y1 - y0);
  };
  band(120, 150, "rgba(176,38,30,0.95)");
  band(150, 160, "rgba(235,185,60,0.95)");
  band(480, 490, "rgba(235,185,60,0.95)");
  band(490, 520, "rgba(176,38,30,0.95)");

  // front label panel
  const rr = (x, y, w, h, r) => {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  };
  rr(190, 185, 570, 270, 28);
  g.fillStyle = "rgba(246,236,205,0.97)";
  g.fill();
  g.lineWidth = 8;
  g.strokeStyle = "rgba(176,38,30,1)";
  g.stroke();
  // sun / wheat emblem
  g.fillStyle = "rgba(233,168,40,1)";
  g.beginPath(); g.arc(300, 300, 62, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "rgba(233,168,40,1)";
  g.lineWidth = 7;
  for (let a = 0; a < 16; a++) {
    const t = (a / 16) * Math.PI * 2;
    g.beginPath();
    g.moveTo(300 + Math.cos(t) * 72, 300 + Math.sin(t) * 72);
    g.lineTo(300 + Math.cos(t) * 90, 300 + Math.sin(t) * 90);
    g.stroke();
  }
  g.fillStyle = "rgba(246,236,205,1)";
  g.fillRect(230, 318, 140, 60);
  g.fillStyle = "rgba(150,90,30,1)";
  rr(250, 296, 100, 52, 22); g.fill();
  g.fillStyle = "rgba(205,150,70,1)";
  rr(256, 300, 88, 20, 10); g.fill();
  g.strokeStyle = "rgba(246,236,205,1)";
  g.lineWidth = 3;
  for (let x = 275; x < 340; x += 16) { g.beginPath(); g.moveTo(x, 302); g.lineTo(x, 345); g.stroke(); }
  // text
  g.fillStyle = "rgba(150,30,25,1)";
  g.font = "bold 92px Georgia, serif";
  g.textBaseline = "alphabetic";
  g.fillText("SUNNY", 400, 272);
  g.font = "bold 80px Georgia, serif";
  g.fillText("LOAF", 440, 345);
  g.fillStyle = "rgba(60,40,25,1)";
  g.font = "italic 34px Georgia, serif";
  g.fillText("soft white  -  thick sliced", 385, 388);
  g.font = "bold 30px Arial, sans-serif";
  g.fillText("800 g", 650, 425);
  // little "fresh" starburst on the upper corner
  g.fillStyle = "rgba(235,185,60,1)";
  g.beginPath();
  for (let a = 0; a < 20; a++) {
    const t = (a / 20) * Math.PI * 2, r = a % 2 ? 34 : 52;
    g.lineTo(700 + Math.cos(t) * r, 215 + Math.sin(t) * r);
  }
  g.closePath(); g.fill();
  g.fillStyle = "rgba(150,30,25,1)";
  g.font = "bold 20px Arial, sans-serif";
  g.fillText("FRESH", 677, 222);

  // back: ingredients text (mirrored so it reads from behind) and barcode
  g.save();
  g.translate(840, 1186);
  g.scale(-1, -1);
  g.fillStyle = "rgba(255,255,255,0.88)";
  g.fillRect(40, 548, 560, 90);
  g.fillStyle = "rgba(40,40,40,0.9)";
  g.font = "bold 18px Arial, sans-serif";
  g.fillText("Ingredients: flour, water, yeast, salt, sugar,", 54, 574);
  g.font = "16px Arial, sans-serif";
  g.fillText("vegetable oil. Best before: see tail. Keep dry.", 54, 598);
  g.fillText("Please recycle this bag where facilities exist.", 54, 622);
  g.restore();
  g.fillStyle = "rgba(250,250,250,0.95)";
  g.fillRect(560, 12, 170, 80);
  g.fillStyle = "rgba(20,20,20,1)";
  for (let x = 570; x < 720; x += 5) g.fillRect(x, 20, 1 + Math.floor(rnd() * 3), 52);

  // grime and age: bottom side is dirtier, scuffs, specks
  const grime = g.createLinearGradient(0, 380, 0, 640);
  grime.addColorStop(0, "rgba(90,70,45,0)");
  grime.addColorStop(1, "rgba(90,70,45,0.28)");
  g.fillStyle = grime;
  g.fillRect(118, 380, 722, 260);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(${70 + rnd() * 50},${55 + rnd() * 30},35,${0.05 + rnd() * 0.14})`;
    g.beginPath();
    g.arc(rnd() * TEX, rnd() * 640, 1 + rnd() * 5, 0, Math.PI * 2);
    g.fill();
  }
  // a pale scuff across the panel
  g.strokeStyle = "rgba(255,255,255,0.45)";
  g.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.moveTo(520 + i * 7, 190);
    g.lineTo(560 + i * 9, 420);
    g.stroke();
  }
  // a brown stain on the label
  g.fillStyle = "rgba(110,75,40,0.22)";
  g.beginPath(); g.ellipse(660, 380, 50, 28, 0.4, 0, Math.PI * 2); g.fill();

  // ---- bread crust band: rows 640..768
  const cr = g.createLinearGradient(0, 640, 0, 768);
  cr.addColorStop(0.0, "rgb(168,108,52)");   // bottom/back
  cr.addColorStop(0.25, "rgb(190,130,66)");
  cr.addColorStop(0.5, "rgb(196,138,70)");   // side
  cr.addColorStop(0.75, "rgb(150,88,36)");   // top
  cr.addColorStop(1.0, "rgb(165,104,50)");
  g.fillStyle = cr;
  g.fillRect(0, 640, TEX, 128);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(${90 + rnd() * 60},${50 + rnd() * 30},20,${0.08 + rnd() * 0.12})`;
    g.fillRect(rnd() * TEX, 640 + rnd() * 128, 3 + rnd() * 10, 2 + rnd() * 4);
  }
  // slice cuts
  g.strokeStyle = "rgba(240,215,160,0.9)";
  g.lineWidth = 3;
  for (let x = 23; x < TEX; x += 46.5) {
    g.beginPath(); g.moveTo(x, 640); g.lineTo(x, 768); g.stroke();
  }
  g.strokeStyle = "rgba(90,50,20,0.45)";
  g.lineWidth = 2;
  for (let x = 25; x < TEX; x += 46.5) {
    g.beginPath(); g.moveTo(x, 640); g.lineTo(x, 768); g.stroke();
  }

  // ---- bread end face (crumb with crust rim): x 0..256, y 768..1024
  g.fillStyle = "rgb(168,108,52)";
  g.fillRect(0, 768, 256, 256);
  g.fillStyle = "rgb(236,210,150)";
  g.fillRect(14, 782, 228, 228);
  for (let i = 0; i < 420; i++) {
    g.fillStyle = `rgba(170,130,70,${0.08 + rnd() * 0.18})`;
    g.beginPath();
    g.ellipse(18 + rnd() * 220, 786 + rnd() * 220, 1 + rnd() * 3, 1 + rnd() * 2, 0, 0, Math.PI * 2);
    g.fill();
  }

  // the crust's edge on the crumb ends: it was a narrow ring of faces
  g.strokeStyle = "rgb(182,124,66)";
  g.lineWidth = 7;
  for (const e of LOAF_ENDS) {
    g.beginPath();
    loafRing(e).slice(0, 8).forEach((p) => g.lineTo(...crumb(p)));
    g.closePath(); g.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// canvas row -> uv v
const vOf = (yc) => 1 - yc / TEX;

// ---------- the detailed bag's surface: only its shape is used, to place corners and to bake the creases ----------
const L0 = -0.225, L1 = 0.205;
const rad = (d) => (d * Math.PI) / 180;
const S = (x, cy, hz, hy, n = 2.6) => ({ x, cy, hz, hy, n });
const ST = [
  S(-0.225, 0.004, 0.058, 0.004, 2), S(-0.205, 0.005, 0.064, 0.005, 2),
  S(-0.188, 0.022, 0.067, 0.021), S(-0.172, 0.046, 0.069, 0.044), S(-0.150, 0.061, 0.0685, 0.059),
  S(-0.090, 0.060, 0.0675, 0.0585), S(-0.020, 0.0595, 0.067, 0.058), S(0.050, 0.0595, 0.067, 0.058),
  S(0.095, 0.059, 0.066, 0.056), S(0.120, 0.056, 0.050, 0.046), S(0.136, 0.052, 0.030, 0.030),
  S(0.148, 0.049, 0.016, 0.016), S(0.158, 0.048, 0.0125, 0.0125),
];
const spow = (a, e) => Math.sign(a) * Math.pow(Math.abs(a), e);
function stationAt(x) {
  let i = 0;
  while (i < ST.length - 2 && x > ST[i + 1].x) i++;
  const a = ST[i], b = ST[i + 1], f = Math.min(1, Math.max(0, (x - a.x) / (b.x - a.x)));
  const m = (k) => a[k] + (b[k] - a[k]) * f;
  return { i, f, cy: m("cy"), hz: m("hz"), hy: m("hy"), n: m("n") };
}
function film(x, th) {
  const st = stationAt(x), ex = 2 / st.n;
  let dz = st.hz * spow(Math.cos(th), ex), dy = st.hy * spow(Math.sin(th), ex);
  const slack = x < -0.14 || x > 0.09 ? 1 : 0.55;
  const w = st.hz < 0.02 ? 0.0012 * Math.sin(th * 3 + x * 400) : slack * 0.0028 *
    (Math.sin(x * 62 + th * 2) + 0.7 * Math.sin(x * 118 - th * 3 + 1.3) + 0.5 * Math.sin(th * 5 + x * 33));
  const len = Math.hypot(dz, dy) || 1;
  return new THREE.Vector3(x, Math.max(0.0008, st.cy + dy + (dy / len) * w), dz + (dz / len) * w);
}

// Area-weighted corner normals. `same` maps a corner onto the one it doubles, so the seam at the back stays smooth.
function smoothNormals(P, idx, same) {
  const N = P.map(() => new THREE.Vector3()), e = new THREE.Vector3(), f = new THREE.Vector3();
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [idx[t], idx[t + 1], idx[t + 2]];
    e.subVectors(P[b], P[a]); f.subVectors(P[c], P[a]); e.cross(f);
    for (const k of [a, b, c]) N[same[k]].add(e);
  }
  return P.map((_, k) => N[same[k]].clone().normalize());
}

// Join two rings with different corner counts. Angles rise from -180 to 180 in both.
function stitch(idx, P, A, B) {
  const v = (k) => P[k];
  // does triangle (a, b, c), facing out, have d behind it?
  const convex = (a, b, c, d) => {
    const n = v(b).clone().sub(v(a)).cross(v(c).clone().sub(v(a)));
    return n.dot(v(d).clone().sub(v(a))) <= 0;
  };
  let i = 0, j = 0;
  while (i < A.length - 1 || j < B.length - 1) {
    const a = A[i], b = B[j], a1 = A[i + 1], b1 = B[j + 1];
    if (a1 && b1 && Math.abs(a1.th - b1.th) < 12) {
      if (convex(a.k, b.k, a1.k, b1.k)) idx.push(a.k, b.k, a1.k, a1.k, b.k, b1.k);
      else idx.push(a.k, b.k, b1.k, a.k, b1.k, a1.k);
      i++; j++;
    } else if (!b1 || (a1 && a1.th < b1.th)) { idx.push(a.k, b.k, a1.k); i++; }
    else { idx.push(a.k, b.k, b1.k); j++; }
  }
}

// The creases between the 17 rings of the detailed bag, as a normal map over the baseline's own faces.
function bakeCreases(P, N, UV, idx) {
  const W = 512, c = document.createElement("canvas");
  c.width = c.height = W;
  const g = c.getContext("2d"), out = g.createImageData(W, W), D = out.data;
  for (let i = 0; i < W * W; i++) { D[i * 4] = D[i * 4 + 1] = 128; D[i * 4 + 2] = D[i * 4 + 3] = 255; }
  // detailed corners and their normals
  const M = 16, dp = [], di = [], same = [];
  ST.forEach((s, i) => { for (let j = 0; j <= M; j++) {
    dp.push(film(s.x, -Math.PI + (2 * Math.PI * j) / M)); same.push(i * (M + 1) + (j % M));
    if (i < ST.length - 1 && j < M) { const a = i * (M + 1) + j, q = a + M + 1; di.push(a, q, a + 1, a + 1, q, q + 1); }
  } });
  const dn = smoothNormals(dp, di, same);
  const want = (x, s) => {
    const { i, f } = stationAt(x), t = Math.min(M - 1e-4, Math.max(0, s * M)), j = Math.floor(t), h = t - j, k = i * (M + 1) + j;
    return new THREE.Vector3().addScaledVector(dn[k], (1 - f) * (1 - h)).addScaledVector(dn[k + 1], (1 - f) * h)
      .addScaledVector(dn[k + M + 1], f * (1 - h)).addScaledVector(dn[k + M + 2], f * h).normalize();
  };
  const T = new THREE.Vector3(), B = new THREE.Vector3(), n = new THREE.Vector3(), q = new THREE.Vector3();
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, d] = [idx[t], idx[t + 1], idx[t + 2]];
    const e1 = P[b].clone().sub(P[a]), e2 = P[d].clone().sub(P[a]);
    const u1 = UV[b][0] - UV[a][0], v1 = UV[b][1] - UV[a][1], u2 = UV[d][0] - UV[a][0], v2 = UV[d][1] - UV[a][1];
    const px = [a, b, d].map((k) => [UV[k][0] * W, (1 - UV[k][1]) * W]);
    const det = (px[1][0] - px[0][0]) * (px[2][1] - px[0][1]) - (px[2][0] - px[0][0]) * (px[1][1] - px[0][1]);
    if (Math.abs(det) < 1e-6) continue;
    const lo = (m) => Math.max(0, Math.floor(Math.min(px[0][m], px[1][m], px[2][m])) - 1);
    const hi = (m) => Math.min(W - 1, Math.ceil(Math.max(px[0][m], px[1][m], px[2][m])) + 1);
    for (let y = lo(1); y <= hi(1); y++) for (let x = lo(0); x <= hi(0); x++) {
      const X = x + 0.5 - px[0][0], Y = y + 0.5 - px[0][1];
      const w1 = (X * (px[2][1] - px[0][1]) - Y * (px[2][0] - px[0][0])) / det;
      const w2 = (Y * (px[1][0] - px[0][0]) - X * (px[1][1] - px[0][1])) / det;
      if (w1 < -0.01 || w2 < -0.01 || w1 + w2 > 1.01) continue;
      n.copy(N[a]).multiplyScalar(1 - w1 - w2).addScaledVector(N[b], w1).addScaledVector(N[d], w2).normalize();
      // the same frame three.js works out on screen
      const p1 = q.crossVectors(e2, n).clone(), p0 = q.crossVectors(n, e1).clone();
      T.copy(p1).multiplyScalar(u1).addScaledVector(p0, u2);
      B.copy(p1).multiplyScalar(v1).addScaledVector(p0, v2);
      const k = 1 / Math.sqrt(Math.max(T.lengthSq(), B.lengthSq()));
      T.multiplyScalar(k); B.multiplyScalar(k);
      const m = want(L0 + ((x + 0.5) / W) * (L1 - L0), (1 - (y + 0.5) / W - 0.375) / 0.625);
      const tt = T.dot(T), bb = B.dot(B), tb = T.dot(B), mt = m.dot(T), mb = m.dot(B), dd = tt * bb - tb * tb;
      let r = (mt * bb - mb * tb) / dd, s = (mb * tt - mt * tb) / dd;
      const z = Math.max(0.35, m.dot(n)), l = Math.hypot(r, s, z), o = (y * W + x) * 4;
      D[o] = (r / l * 0.5 + 0.5) * 255; D[o + 1] = (s / l * 0.5 + 0.5) * 255; D[o + 2] = (z / l * 0.5 + 0.5) * 255;
    }
  }
  g.putImageData(out, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  t.anisotropy = 4;
  return t;
}

function geo(P, N, UV, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P.flatMap((p) => [p.x, p.y, p.z]), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N.flatMap((p) => [p.x, p.y, p.z]), 3));
  if (UV) g.setAttribute("uv", new THREE.Float32BufferAttribute(UV.flat(), 2));
  g.setIndex(idx);
  return g;
}

// ---------- the loaf: 8 sides, no rings, plain ends ----------
const LOAF_TH = [-155, -115, -65, -25, 25, 65, 115, 155, 205];
const BX0 = -0.165, BX1 = 0.105;             // what the slice lines were drawn over
const LOAF_ENDS = [[-0.1565, 0.91], [0.1015, 0.895]];
const loafRing = ([x, s]) => LOAF_TH.map((d) => {
  const c = Math.cos(rad(d)), n = Math.sin(rad(d));
  return new THREE.Vector3(x, 0.0575 + 0.0545 * s * spow(n, 0.625), 0.058 * s * spow(c, 0.625) * (1 + 0.05 * Math.max(0, n)));
});
const crumb = (p) => [((p.z + 0.07) / 0.14) * 256, 768 + (1 - p.y / 0.13) * 256];

function makeLoaf() {
  const P = [], N = [], UV = [], idx = [];
  LOAF_ENDS.forEach((e) => loafRing(e).forEach((p, j) => {
    P.push(p); UV.push([(p.x - BX0) / (BX1 - BX0), vOf(640 + 128 * (1 - Math.min(1, LOAF_TH[j] / 360 + 0.5)))]);
    const a = rad(LOAF_TH[j]);
    N.push(new THREE.Vector3(0, Math.sin(a), Math.cos(a)));
  }));
  for (let j = 0; j < 8; j++) idx.push(j, j + 9, j + 1, j + 1, j + 9, j + 10);
  LOAF_ENDS.forEach((e, m) => {
    const b = P.length;
    loafRing(e).slice(0, 8).forEach((p) => {
      const [x, y] = crumb(p);
      P.push(p); N.push(new THREE.Vector3(m ? 1 : -1, 0, 0)); UV.push([x / TEX, vOf(y)]);
    });
    // a strip across, no long thin fan
    for (const [i, j, k] of [[0, 1, 2], [0, 2, 3], [0, 3, 7], [7, 3, 4], [7, 4, 6], [6, 4, 5]])
      m ? idx.push(b + i, b + k, b + j) : idx.push(b + i, b + j, b + k);
  });
  // a white plug in the neck, just inside the tie: without it the crumb shows through the open neck
  const b = P.length;
  hex(0.1605, 0.0166).slice(0, 6).forEach((p) => {
    P.push(p); N.push(new THREE.Vector3(1, 0, 0)); UV.push([(930 + (p.z - NECK.z) * 1500) / TEX, vOf(300 + (p.y - NECK.y) * 1500)]);
  });
  for (const [i, j, k] of [[0, 1, 2], [0, 2, 3], [0, 3, 5], [5, 3, 4]]) idx.push(b + i, b + k, b + j);
  return geo(P, N, UV, idx);
}

// ---------- the bag ----------
const R12 = [-180, -152, -118, -90, -62, -28, 0, 28, 62, 90, 118, 152, 180];
// one ring for the slump, each corner set where the detailed bag bulges or dips most
const SLUMP = [-0.09, 0.05, -0.02, -0.02, 0.05, 0.05, -0.02, -0.09, 0.05, -0.02, -0.09, 0.05, -0.09];
const RINGS = [
  [-0.225, [-180, -90, 0, 55, 115, 180]],
  [-0.205, [-180, -90, 0, 55, 115, 180]],
  [-0.174, [-180, -140, -90, -40, 0, 32, 60, 90, 120, 148, 180], -0.002],
  [-0.151, R12, -0.002],
  [SLUMP, R12],
  [0.095, R12, 0.003],
  [0.121, [-180, -135, -90, -45, 0, 45, 90, 135, 180]],
];
const HEX = [-180, -120, -60, 0, 60, 120, 180];
// three more corners along the top, [ring before, column, x], so it stays a little uneven
const TOP = [[3, 62, -0.09], [4, 90, -0.02], [4, 118, 0.05]];
const NECK = { y: 0.0482, z: 0.0012 };
const hex = (x, r) => HEX.map((d) => new THREE.Vector3(x, NECK.y + r * Math.sin(rad(d)), NECK.z + r * Math.cos(rad(d))));

function makeBag() {
  const P = [], UV = [], same = [], idx = [], rings = [];
  const ring = (pts, ths) => {
    const first = P.length;
    rings.push(pts.map((p, j) => {
      P.push(p); same.push(j === pts.length - 1 ? first : P.length - 1);
      UV.push([(p.x - L0) / (L1 - L0), 0.375 + 0.625 * (ths[j] / 360 + 0.5)]);
      return { k: P.length - 1, th: ths[j] };
    }));
  };
  RINGS.forEach(([x, ths, slide = 0]) => ring(ths.map((d, j) => {
    const p = film(Array.isArray(x) ? x[j] : x, rad(d));
    p.x += slide;                            // out by 2 or 3 mm, clear of the loaf's ends
    return p;
  }), ths));
  ring(hex(0.1525, 0.0165), HEX);
  for (let i = 0; i < rings.length - 1; i++) stitch(idx, P, rings[i], rings[i + 1]);
  for (const [i, th, x] of TOP) {            // split the edge along that column: 2 triangles each
    const a = rings[i].find((c) => c.th === th).k, b = rings[i + 1].find((c) => c.th === th).k, k = P.length;
    P.push(film(x, rad(th))); same.push(k);
    UV.push([(x - L0) / (L1 - L0), UV[a][1]]);
    for (let t = idx.length - 3; t >= 0; t -= 3) {
      const f = idx.slice(t, t + 3);
      if (!f.includes(a) || !f.includes(b)) continue;
      idx.splice(t, 3, ...f.map((c) => (c === a ? k : c)), ...f.map((c) => (c === b ? k : c)));
    }
  }
  const N = smoothNormals(P, idx, same);
  const creases = bakeCreases(P, N, UV, idx);

  const flat = (a, b, c, uvs, lean) => {      // a face with its own corners
    const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    [a, b, c].forEach((p, i) => {
      idx.push(P.length); P.push(p); UV.push(uvs[i]);
      N.push(lean ? n.clone().lerp(lean[i], 0.5).normalize() : n);
    });
  };
  // the fin's end, closed
  const f = rings[0].slice(0, 5).map((r) => P[r.k]), fu = f.map((p, i) => [0.94 + 0.006 * (i % 2), 0.7 + p.z]);
  for (const [i, j, k] of [[0, 1, 4], [4, 1, 3], [3, 1, 2]]) flat(f[i], f[j], f[k], [fu[i], fu[j], fu[k]]);

  // the tail: a flat strip, twisted out of the tie, pinched, then a fan with a fold down its middle
  const strip = (x, cy, cz, w, h, tw, tip = 0) => [0, 1, 2, 3].map((q) => {
    const z = [w, 0, -w, 0][q], y = [0, h, 0, -h][q], c = Math.cos(tw), s = Math.sin(tw);
    return new THREE.Vector3(x + (q % 2 ? -tip : 0), cy + z * s + y * c, cz + z * c - y * s);
  });
  const tail = [
    strip(0.1631, 0.0480, 0.0014, 0.0200, 0.0190, -0.84),
    strip(0.1685, 0.0468, 0.0040, 0.0175, 0.0095, -0.95),
    strip(0.1745, 0.0455, 0.0070, 0.0095, 0.0070, -0.80),
    strip(0.1865, 0.0420, 0.0135, 0.0215, 0.0105, -0.62),
    strip(0.2060, 0.0290, 0.0255, 0.0300, 0.0085, 0.317, 0.006),
  ];
  const mid = tail.map((r) => r.reduce((a, p) => a.add(p), new THREE.Vector3()).multiplyScalar(0.25));
  const out = (i, q) => tail[i][q].clone().sub(mid[i]).setX(0).normalize();
  const tu = (i, q) => [(tail[i][q].x - L0) / (L1 - L0) - 0.004, 0.42 + q * 0.13];
  for (let i = 0; i < 4; i++) for (let q = 0; q < 4; q++) {
    const r = (q + 1) % 4, A = [i, q], B = [i + 1, q], C = [i, r], D = [i + 1, r];
    for (const t of [[A, B, C], [C, B, D]])
      flat(...t.map(([a, b]) => tail[a][b]), t.map(([a, b]) => (b === 0 && t.some((k) => k[1] === 3) ? [tu(a, 0)[0], 0.94] : tu(a, b))), t.map((k) => out(...k)));
  }
  const e = tail[4];
  for (const t of [[0, 1, 3], [1, 2, 3]]) flat(...t.map((k) => e[k]), t.map((k) => [0.95 + 0.01 * k, 0.6]));
  return { geometry: geo(P, N, UV, idx), creases };
}

export default function make(step) {
  if (step === "under") return null;
  const tex = drawTexture();
  const group = new THREE.Group();
  const add = (name, geometry, material) => {
    const m = new THREE.Mesh(geometry, material);
    m.name = name; group.add(m); return m;
  };
  add("loaf", makeLoaf(), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0 }));

  const { geometry, creases } = makeBag();
  add("bag", geometry, new THREE.MeshStandardMaterial({
    map: tex, normalMap: creases, transparent: true, roughness: 0.22, metalness: 0,
    depthWrite: false, side: THREE.FrontSide,
  })).renderOrder = 2;

  // the tie: a band of 6 sides, one flat yellow end with a narrow edge, two thin wires
  const tieMat = new THREE.MeshStandardMaterial({ color: 0xd9a21b, roughness: 0.55, metalness: 0.1, side: THREE.DoubleSide });
  const TP = [...hex(0.1515, 0.0175).slice(0, 6), ...hex(0.1627, 0.0167).slice(0, 6)], TI = [];
  const TN = TP.map((p) => new THREE.Vector3(0, p.y - NECK.y, p.z - NECK.z).normalize());
  for (let j = 0; j < 6; j++) { const k = (j + 1) % 6; TI.push(j, j + 6, k, k, j + 6, k + 6); }
  const bar = (P, N, I, faces, pos, rot) => {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1));
    for (const q of faces) {                 // four corners each, anticlockwise from outside
      const v = q.map((p) => new THREE.Vector3(...p).applyMatrix4(m)), b = P.length;
      const n = v[1].clone().sub(v[0]).cross(v[3].clone().sub(v[0])).normalize();
      v.forEach((p) => { P.push(p); N.push(n); });
      I.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
  };
  bar(TP, TN, TI, [
    [[-0.0055, 0.0017, 0.017], [0.0055, 0.0017, 0.017], [0.0055, 0.0017, -0.017], [-0.0055, 0.0017, -0.017]],
    [[0.0055, -0.0018, 0.017], [0.0055, -0.0018, -0.017], [0.0055, 0.0017, -0.017], [0.0055, 0.0017, 0.017]],
  ], [0.157, 0.0645, -0.012], [0.45, 0.15, 0]);
  add("tie", geo(TP, TN, null, TI), tieMat);

  const WP = [], WN = [], WI = [];
  const wire = (h) => [[[-0.002, 0.0015, h], [0.002, -0.0015, h], [0.002, -0.0015, -h], [-0.002, 0.0015, -h]]];
  bar(WP, WN, WI, wire(0.015), [0.157, 0.0645, 0.012], [-0.5, 0.2, 0]);
  bar(WP, WN, WI, wire(0.012), [0.159, 0.0635, 0.004], [-0.15, -0.35, 0.1]);
  add("tie wires", geo(WP, WN, null, WI),
    new THREE.MeshStandardMaterial({ color: 0x9a9a9a, roughness: 0.4, metalness: 0.6, side: THREE.DoubleSide }));
  return group;
}
