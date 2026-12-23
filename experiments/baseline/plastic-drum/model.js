import * as THREE from "three";

// Baseline of the blue plastic drum: the same profile, rolling rings, crushed rim, dent, label and dirt on
// fewer corners. 14 columns up the wall, the rim and dish keep their own 20, the dead leaves, the grit, the
// empty hole and the plug's bar are painted. One 1024 px texture, one material.

const SIDES = 20; // the detailed model's, kept for the rim and for reading its shading
// profile: [radius, height] from bottom centre up over the rim and down into the dished top
const P = [
  [0, 0.02], [0.20, 0.02], [0.262, 0.004], [0.278, 0.025], [0.275, 0.10], [0.275, 0.215],
  [0.289, 0.25], [0.289, 0.31], [0.275, 0.345], [0.275, 0.45], [0.275, 0.555],
  [0.289, 0.59], [0.289, 0.65], [0.275, 0.685], [0.275, 0.78], [0.28, 0.86],
  [0.282, 0.895], [0.265, 0.905], [0.250, 0.88], [0.235, 0.862], [0.12, 0.858], [0, 0.856],
];

function rng(seed) {
  let a = seed;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// arc length along the profile -> v
const S = [0];
for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
const L = S[S.length - 1];
const vAtY = (y) => { // wall only (points 3..16 rise in y)
  for (let i = 4; i < 17; i++) if (y <= P[i][1] || i === 16) {
    const t = Math.min(1, Math.max(0, (y - P[i - 1][1]) / (P[i][1] - P[i - 1][1])));
    return (S[i - 1] + t * (S[i] - S[i - 1])) / L; }
  return 1;
};

function paint() {
  const W = 1024, H = 1024;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d"); const r = rng(7);
  const X = (u) => u * W, Y = (y) => (1 - vAtY(y)) * H;
  const rowOfS = (i) => (1 - S[i] / L) * H;
  // 1 base colour, faded: dark blue low, pale chalky high and on the front (u=0.5)
  const grd = g.createLinearGradient(0, H, 0, 0);
  grd.addColorStop(0, "#203a5b"); grd.addColorStop(0.3, "#355a86"); grd.addColorStop(0.65, "#597fa6"); grd.addColorStop(1, "#94b0c3");
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
  // sun fade on the front
  const fr = g.createLinearGradient(W * 0.2, 0, W * 0.8, 0);
  fr.addColorStop(0, "rgba(205,214,218,0)"); fr.addColorStop(0.5, "rgba(205,214,218,0.22)"); fr.addColorStop(1, "rgba(205,214,218,0)");
  g.fillStyle = fr; g.fillRect(0, Y(0.9), W, Y(0.5) - Y(0.9));
  // broad blotches of fade and dirt
  for (let i = 0; i < 160; i++) {
    const x = r() * W, y = r() * H, rad = 20 + r() * 70, light = r() < 0.55;
    const b = g.createRadialGradient(x, y, 0, x, y, rad);
    const col = light ? "200,225,235" : "20,35,55";
    b.addColorStop(0, `rgba(${col},${0.08 + r() * 0.12})`); b.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = b; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // powdery bloom: lighter at the top, dirtier lower
  for (let i = 0; i < 260; i++) {
    const x = r() * W, y = Y(0.92) + r() * (Y(0.5) - Y(0.92)), rad = 30 + r() * 70, up = 1 - (y - Y(0.92)) / (Y(0.5) - Y(0.92));
    const b = g.createRadialGradient(x, y, 0, x, y, rad);
    b.addColorStop(0, `rgba(${200 - (1 - up) * 40},${208 - (1 - up) * 45},${210 - (1 - up) * 55},${0.1 + up * 0.14})`); b.addColorStop(1, "rgba(200,208,210,0)");
    g.fillStyle = b; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // 2 fine grain
  for (let i = 0; i < 14000; i++) {
    const l = r() < 0.5; g.fillStyle = l ? `rgba(220,235,245,${0.05 + r() * 0.13})` : `rgba(10,20,35,${0.05 + r() * 0.15})`;
    const s = 1 + r() * 3; g.fillRect(r() * W, r() * H, s, s);
  }
  // 3 grime: dirty band in the lower third, dust on ledges and under rings
  const lowGrime = g.createLinearGradient(0, Y(0.42), 0, Y(0.0));
  lowGrime.addColorStop(0, "rgba(72,60,44,0)"); lowGrime.addColorStop(0.6, "rgba(72,60,44,0.4)"); lowGrime.addColorStop(1, "rgba(52,42,30,0.78)");
  g.fillStyle = lowGrime; g.fillRect(0, Y(0.42), W, Y(0.0) - Y(0.42) + 4);
  for (let i = 0; i < 90; i++) { // soft mud blooms low down
    const x = r() * W, y = Y(0.0) - r() * r() * (Y(0.0) - Y(0.34)), rad = 12 + r() * 40;
    const b = g.createRadialGradient(x, y, 0, x, y, rad); b.addColorStop(0, `rgba(66,52,34,${0.15 + r() * 0.2})`); b.addColorStop(1, "rgba(66,52,34,0)");
    g.fillStyle = b; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (const yc of [0.28, 0.62]) {
    for (const [y0, y1, a] of [[yc - 0.085, yc - 0.035, 0.3], [yc + 0.04, yc + 0.075, 0.34]]) { // under the ring, dust on the ledge above
      const gg = g.createLinearGradient(0, Y(y1), 0, Y(y0));
      gg.addColorStop(0, "rgba(55,46,34,0)"); gg.addColorStop(1, `rgba(55,46,34,${a})`);
      g.fillStyle = gg; g.fillRect(0, Y(y1), W, Y(y0) - Y(y1));
    }
    const sh = g.createLinearGradient(0, Y(yc - 0.02), 0, Y(yc - 0.065)); // deeper blue only under the bulge
    sh.addColorStop(0, "rgba(30,60,100,0)"); sh.addColorStop(1, "rgba(30,60,100,0.2)");
    g.fillStyle = sh; g.fillRect(0, Y(yc - 0.02), W, Y(yc - 0.065) - Y(yc - 0.02));
    // 4 soft worn abrasion along the bulge, dirt ground in
    for (let k = 0; k < 260; k++) {
      const u = r() * W, y = Y(yc + (r() + r() - 1) * 0.04), rx = 14 + r() * 50, ry = 2 + r() * 5, dark = r() < 0.35;
      const b = g.createRadialGradient(u, y, 0, u, y, rx); b.addColorStop(0, dark ? `rgba(70,62,50,${0.08 + r() * 0.12})` : `rgba(222,226,222,${0.07 + r() * 0.13})`); b.addColorStop(1, "rgba(0,0,0,0)");
      g.save(); g.translate(u, y); g.scale(1, ry / rx); g.translate(-u, -y); g.fillStyle = b; g.fillRect(u - rx, y - rx, rx * 2, rx * 2); g.restore();
    }
    for (let k = 0; k < 14; k++) { // a few big pale rubbed patches
      const u = (r() < 0.65 ? 0.1 + r() * 0.35 : r()) * W, y = Y(yc + (r() - 0.5) * 0.06), rx = 25 + r() * 45;
      const b = g.createRadialGradient(u, y, 0, u, y, rx); b.addColorStop(0, `rgba(226,228,222,${0.2 + r() * 0.15})`); b.addColorStop(1, "rgba(226,228,222,0)");
      g.save(); g.translate(u, y); g.scale(1, 0.12); g.translate(-u, -y); g.fillStyle = b; g.fillRect(u - rx, y - rx, rx * 2, rx * 2); g.restore();
    }
  }
  for (const [i0, i1] of [[2, 4], [16, 19]]) { // foot and top rim rubbed pale and dirty
    const ya = rowOfS(i1), yb = rowOfS(i0);
    for (let k = 0; k < 160; k++) {
      const u = r() * W, y = ya + r() * (yb - ya), rx = 10 + r() * 30, dark = r() < 0.4;
      const b = g.createRadialGradient(u, y, 0, u, y, rx); b.addColorStop(0, dark ? `rgba(70,62,50,0.16)` : `rgba(220,224,220,${0.1 + r() * 0.14})`); b.addColorStop(1, "rgba(0,0,0,0)");
      g.save(); g.translate(u, y); g.scale(1, 0.25); g.translate(-u, -y); g.fillStyle = b; g.fillRect(u - rx, y - rx, rx * 2, rx * 2); g.restore();
    }
  }
  // 5 long soft run-off streaks below the top rim and the rings
  for (let k = 0; k < 150; k++) {
    const yc = [0.28, 0.62, 0.9, 0.9][(r() * 4) | 0], x = r() * W, y0 = Y(yc - 0.035), len = 40 + r() * r() * 330, w = 2 + r() * 7;
    const sg = g.createLinearGradient(0, y0, 0, y0 + len);
    sg.addColorStop(0, `rgba(62,52,38,${0.16 + r() * 0.2})`); sg.addColorStop(1, "rgba(62,52,38,0)");
    g.fillStyle = sg; g.fillRect(x, y0, w, len);
    g.fillStyle = sg; g.fillRect(x + w, y0, 1, len * 0.7);
  }
  // 6 scratches and scuffs, mostly low and on the dragged side
  for (let k = 0; k < 260; k++) {
    const low = r() < 0.7, x = (r() < 0.6 ? 0.55 + r() * 0.4 : r()) * W, y = low ? Y(0.0) - r() * (Y(0.0) - Y(0.45)) : r() * H;
    const a = (r() - 0.5) * 1.2, l = 6 + r() * 28;
    g.strokeStyle = r() < 0.7 ? `rgba(215,222,225,${0.1 + r() * 0.2})` : `rgba(15,25,40,${0.25 + r() * 0.3})`;
    g.lineWidth = 0.6 + r() * 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  // sun cracks (crazing) near the top shoulder
  g.strokeStyle = "rgba(40,48,60,0.15)"; g.lineWidth = 0.5;
  for (let k = 0; k < 24; k++) {
    let x = r() * W, y = Y(0.9) + r() * (Y(0.4) - Y(0.9)); g.beginPath(); g.moveTo(x, y);
    for (let j = 0; j < 6; j++) { x += (r() - 0.5) * 18; y += 3 + r() * 9; g.lineTo(x, y); } g.stroke();
  }
  // 7 hazard label on the front, torn and bleached
  {
    const lw = 190, lh = 96, lx = X(0.5) - lw / 2, ly = Y(0.52);
    const lc = document.createElement("canvas"); lc.width = lw; lc.height = lh; const l = lc.getContext("2d");
    l.fillStyle = "#d8cc9e"; l.fillRect(0, 0, lw, lh);
    l.fillStyle = "#7a7a74"; l.fillRect(0, 0, lw, 9); l.fillRect(0, lh - 9, lw, 9);
    l.fillStyle = "#6e6e6a"; l.beginPath(); l.moveTo(34, 16); l.lineTo(64, 16); l.lineTo(49, 17); l.closePath();
    l.beginPath(); l.moveTo(48, 18); l.lineTo(78, 72); l.lineTo(18, 72); l.closePath(); l.fill();
    l.fillStyle = "#d8cc9e"; l.beginPath(); l.moveTo(48, 30); l.lineTo(68, 66); l.lineTo(28, 66); l.closePath(); l.fill();
    l.fillStyle = "#6e6e6a"; l.fillRect(46, 40, 4, 14); l.fillRect(46, 58, 4, 4);
    l.font = "bold 15px sans-serif"; l.fillText("CAUTION", 92, 38);
    l.font = "10px sans-serif"; l.fillText("KEEP SEALED", 92, 54); l.fillText("NOT FOR DRINK", 92, 68);
    for (let k = 0; k < 900; k++) { l.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.18)" : "rgba(40,30,10,0.18)"; l.fillRect(r() * lw, r() * lh, 1 + r() * 2, 1 + r() * 2); }
    l.fillStyle = "rgba(238,236,222,0.45)"; l.fillRect(0, 0, lw * 0.6, lh); // bleach
    for (let k = 0; k < 40; k++) { const gx = r() * lw, gl = l.createLinearGradient(0, 0, 0, lh); gl.addColorStop(0, "rgba(70,58,40,0.05)"); gl.addColorStop(1, "rgba(70,58,40,0.4)"); l.fillStyle = gl; l.fillRect(gx, 0, 2 + r() * 8, lh); }
    l.fillStyle = "rgba(90,78,58,0.25)"; l.fillRect(0, lh * 0.6, lw, lh * 0.4);
    g.save(); g.beginPath(); // ragged torn outline, a bite out of the lower right
    const pts = [];
    for (let i = 0; i <= 14; i++) pts.push([lx + (i / 14) * lw, ly + r() * 4]);
    for (let i = 1; i <= 8; i++) pts.push([lx + lw - (i > 4 ? 40 * Math.sin((i - 4) / 4 * Math.PI) : 0) + r() * 3, ly + (i / 8) * lh]);
    for (let i = 14; i >= 0; i--) pts.push([lx + (i / 14) * lw, ly + lh - r() * 5]);
    for (let i = 8; i >= 1; i--) pts.push([lx + r() * 6 - (i < 3 ? 10 : 0), ly + (i / 8) * lh]);
    g.moveTo(pts[0][0], pts[0][1]); for (const p of pts) g.lineTo(p[0], p[1]); g.closePath(); g.clip();
    g.drawImage(lc, lx, ly); g.restore();
    g.strokeStyle = "rgba(120,108,84,0.6)"; g.lineWidth = 1.6; // lifted pale edges
    for (let k = 0; k < 22; k++) { const x = lx + r() * lw; g.beginPath(); g.moveTo(x, ly + 1); g.lineTo(x + 5 + r() * 9, ly + 1 + r() * 3); g.stroke(); }
    for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(140,150,150,${0.3 + r() * 0.3})`; g.fillRect(lx + r() * lw, ly + r() * lh, 2 + r() * 8, 1 + r() * 2); } // chips
  }
  // dish: dirt, a mud film and dark stains, in the rows for the top's dish
  const dishA = rowOfS(18), dishB = 0;
  const dg = g.createLinearGradient(0, dishA, 0, dishB);
  dg.addColorStop(0, "rgba(60,55,40,0.35)"); dg.addColorStop(0.3, "rgba(52,44,30,0.85)"); dg.addColorStop(1, "rgba(42,34,22,0.92)");
  g.fillStyle = dg; g.fillRect(0, dishB, W, dishA - dishB);
  for (let k = 0; k < 3500; k++) { g.fillStyle = `rgba(${r() < 0.5 ? "25,20,12" : "120,105,78"},${0.2 + r() * 0.4})`; g.fillRect(r() * W, r() * dishA, 1 + r() * 4, 1 + r() * 2); }
  for (let k = 0; k < 40; k++) { const b2 = g.createRadialGradient(0,0,0,0,0,1); g.fillStyle = `rgba(20,30,18,${0.1 + r() * 0.15})`; g.beginPath(); g.ellipse(r() * W, r() * dishA, 10 + r() * 30, 2 + r() * 8, 0, 0, 7); g.fill(); }
  // bottom disc: grubby
  const bB = rowOfS(0), bA = rowOfS(3);
  g.fillStyle = "rgba(30,25,18,0.55)"; g.fillRect(0, bA, W, bB - bA + 2);
  for (let k = 0; k < 1500; k++) { g.fillStyle = `rgba(${r() < 0.5 ? "20,18,12" : "90,80,60"},${0.2 + r() * 0.4})`; g.fillRect(r() * W, bA + r() * (bB - bA), 1 + r() * 3, 1 + r() * 3); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

const TAU = Math.PI * 2;
const DENT = 1.2; // radians round from the front

// the detailed wall's own shape at a ring and an angle: dent and crushed rim
function shape(i, th) {
  let rad = P[i][0], y = P[i][1];
  const wrapped = Math.atan2(Math.sin(th), Math.cos(th));
  const dA = Math.abs(Math.atan2(Math.sin(wrapped - DENT), Math.cos(wrapped - DENT)));
  if (i >= 9 && i <= 11 && dA < 0.8 && rad > 0.2) {
    const f = Math.cos((dA / 0.8) * Math.PI / 2) ** 2 * Math.max(0, 1 - Math.abs(y - 0.48) / 0.14);
    rad -= 0.03 * f;
  }
  const cA = Math.abs(Math.atan2(Math.sin(wrapped + 0.7), Math.cos(wrapped + 0.7)));
  if (i >= 15 && i <= 19 && cA < 0.7) {
    const f = Math.cos((cA / 0.7) * Math.PI / 2) ** 2;
    const w = i === 17 ? 1 : i === 18 ? 0.9 : 0.35;
    y -= 0.04 * f * w; rad -= 0.012 * f * w;
  }
  return [rad, y];
}

// smooth shading is read from the detailed shell's normals, not from the new faces
function detailedNormals() {
  const cols = SIDES + 1, pos = [], idx = [];
  for (let i = 0; i < P.length; i++) for (let j = 0; j < cols; j++) {
    const th = (j / SIDES - 0.5) * TAU, [rad, y] = shape(i, th);
    pos.push(rad * Math.sin(th), y, rad * Math.cos(th));
  }
  for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < SIDES; j++) {
    const a = i * cols + j, b = a + 1, c = a + cols, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  const n = geo.attributes.normal, N = [];
  for (let i = 0; i < P.length; i++) {
    N.push([]);
    for (let j = 0; j < SIDES; j++) {
      const v = new THREE.Vector3().fromBufferAttribute(n, i * cols + j);
      if (j === 0) v.add(new THREE.Vector3().fromBufferAttribute(n, i * cols + SIDES));
      N[i].push(v.normalize());
    }
  }
  return (i, th) => {
    const jf = (((th / TAU + 0.5) % 1) + 1) % 1 * SIDES, j = Math.floor(jf), t = jf - j;
    return N[i][j % SIDES].clone().lerp(N[i][(j + 1) % SIDES], t).normalize();
  };
}

// triangles as corner lists, welded on the way in
function builder() {
  const pos = [], nor = [], uv = [], idx = [], seen = new Map();
  const add = (v) => {
    const k = [...v.p, ...v.n, ...v.t].map((x) => x.toFixed(5)).join(",");
    if (!seen.has(k)) { seen.set(k, pos.length / 3); pos.push(...v.p); nor.push(...v.n); uv.push(...v.t); }
    return seen.get(k);
  };
  return {
    tri: (a, b, c) => idx.push(add(a), add(b), add(c)),
    mesh(name, material) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      const m = new THREE.Mesh(g, material); m.name = name; return m;
    },
  };
}

// where the bung pictures live: in the strip the old underside painting left free (canvas pixels)
const PATCH = { under: [110, 932, 88], collar: [320, 930], plug: [365, 930], open: [455, 932], capped: [575, 932], ring: [695, 932] };
const CAPPX = 1000; // pixels per metre on the two bung tops
const at = (x, y) => [x / 1024, 1 - y / 1024];

// the dead leaves, as the detailed model lays them: [x, z, turn, colour]
const LEAF = [[0, -0.05], [0.022, -0.01], [0.015, 0.04], [-0.01, 0.05], [-0.026, 0], [-0.015, -0.03]];
const LEAVES = [[0.0, -0.02, 0.5, "#3e2c16"], [-0.05, -0.17, 2.2, "#54401f"], [0.15, 0.12, 4.0, "#3e2c16"], [-0.02, 0.17, 1.1, "#54401f"]];
const leafShapes = () => LEAVES.map(([x, z, a, col]) => ({
  col: [1, 3, 5].map((k) => parseInt(col.slice(k, k + 2), 16)),
  pts: LEAF.map(([px, pz]) => { const qx = px * Math.cos(0.06); return [x + qx * Math.cos(a) + pz * Math.sin(a), z - qx * Math.sin(a) + pz * Math.cos(a)]; }),
}));
const inside = (pts, x, z) => {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, zi] = pts[i], [xj, zj] = pts[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
};

// draws the leaves into the dish's picture, texel by texel through the very triangles that show it
function paintLeaves(g, fan) {
  const rows = 180, img = g.getImageData(0, 0, 1024, rows), d = img.data, shapes = leafShapes();
  for (const tri of fan) {
    const q = tri.map((v) => [v.t[0] * 1024, (1 - v.t[1]) * 1024]);
    const [[ax, ay], [bx, by], [cx, cy]] = q, den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    const x0 = Math.floor(Math.min(ax, bx, cx)), x1 = Math.ceil(Math.max(ax, bx, cx));
    for (let y = 0; y < rows; y++) for (let x = x0; x <= x1; x++) {
      let hit = 0, col = null, inTri = false;
      for (const [sx, sy] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) {
        const l1 = ((by - cy) * (x + sx - cx) + (cx - bx) * (y + sy - cy)) / den;
        const l2 = ((cy - ay) * (x + sx - cx) + (ax - cx) * (y + sy - cy)) / den;
        const l3 = 1 - l1 - l2;
        if (l1 < -0.004 || l2 < -0.004 || l3 < -0.004) continue;
        inTri = true;
        const wx = l1 * tri[0].p[0] + l2 * tri[1].p[0] + l3 * tri[2].p[0];
        const wz = l1 * tri[0].p[2] + l2 * tri[1].p[2] + l3 * tri[2].p[2];
        for (const s of shapes) if (inside(s.pts, wx, wz)) { hit++; col = s.col; break; }
      }
      if (!inTri || !hit) continue;
      const o = (y * 1024 + (((x % 1024) + 1024) % 1024)) * 4, a = hit / 4;
      for (let k = 0; k < 3; k++) d[o + k] = d[o + k] * (1 - a) + col[k] * a;
    }
  }
  g.putImageData(img, 0, 0);
}

function paintBungs(g) {
  const sq = (p, s, c) => { g.fillStyle = c; g.fillRect(p[0] - s, p[1] - s, 2 * s, 2 * s); };
  const disc = (x, y, r, c, sides = 24) => {
    g.fillStyle = c; g.beginPath();
    for (let k = 0; k < sides; k++) { const a = (k / sides) * TAU; k ? g.lineTo(x + Math.sin(a) * r, y + Math.cos(a) * r) : g.moveTo(x + Math.sin(a) * r, y + Math.cos(a) * r); }
    g.closePath(); g.fill();
  };
  sq(PATCH.collar, 16, "#5f86a8"); sq(PATCH.plug, 16, "#8aa8bd"); sq(PATCH.ring, 56, "#5f86a8");
  const [ox, oy] = PATCH.open;
  sq(PATCH.open, 56, "#5f86a8");
  disc(ox, oy, 0.034 * CAPPX, "#0c0d0e", 12);
  disc(ox + 0.01 * CAPPX, oy - 0.005 * CAPPX, 0.02 * CAPPX, "#4a3a28", 8);
  const [px, py] = PATCH.capped;
  sq(PATCH.capped, 56, "#8aa8bd");
  g.fillStyle = "rgba(40,60,80,0.45)"; g.fillRect(px - 25, py + 5, 50, 2.5);
  g.fillStyle = "rgba(230,242,250,0.4)"; g.fillRect(px - 25, py - 6, 50, 2);
}

export default function make(step) {
  const under = step === "under";
  const NB = under ? 12 : 13; // columns up the wall
  const grow = under ? 1.0073 : 1.0056; // keeps the average width of the 20-sided original
  const normal = detailedNormals();
  const tex = paint();
  tex.wrapS = THREE.RepeatWrapping;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0 });

  const vert = (i, th, k = 1) => {
    const [rad, y] = shape(i, th);
    return { th, p: [rad * k * Math.sin(th), y, rad * k * Math.cos(th)], n: normal(i, th).toArray(), t: [th / TAU + 0.5, S[i] / L] };
  };
  // columns: one of the wall's sits on the deepest of the dent
  const wallTh = Array.from({ length: NB }, (_, k) => DENT + (k / NB) * TAU);
  const rimTh = Array.from({ length: SIDES }, (_, j) => (j / SIDES - 0.5) * TAU);
  while (rimTh[0] < DENT - 0.35) rimTh.push(rimTh.shift() + TAU);
  const wallRing = (i) => wallTh.map((th) => vert(i, th, grow));
  const rimRing = (i) => rimTh.map((th) => vert(i, th));
  const turned = (v, turns) => ({ ...v, th: v.th + turns * TAU, t: [v.t[0] + turns, v.t[1]] });
  const get = (ring, k) => turned(ring[((k % ring.length) + ring.length) % ring.length], Math.floor(k / ring.length));

  const body = builder();
  // joins two rings, whatever their counts
  const band = (lo, hi) => {
    let shift = 0; // start the upper ring at the corner nearest the lower ring's first
    for (let k = -hi.length; k < hi.length; k++) if (Math.abs(get(hi, k).th - lo[0].th) < Math.abs(get(hi, shift).th - lo[0].th)) shift = k;
    for (let a = 0, b = 0; a < lo.length || b < hi.length; ) {
      const l = get(lo, a), h = get(hi, shift + b);
      if (b >= hi.length || (a < lo.length && get(lo, a + 1).th <= get(hi, shift + b + 1).th)) { body.tri(l, get(lo, a + 1), h); a++; }
      else { body.tri(l, get(hi, shift + b + 1), h); b++; }
    }
  };

  const rows = [2, 3, 5, 6, 7, 8, 10, 11, 12, 13];
  // the bottom edge is an outline too: it keeps the rim's 20
  const rings = rows.map((i) => (i <= 3 ? rimRing(i) : wallRing(i)));
  for (let r = 0; r < rows.length - 1; r++) {
    if (rows[r] !== 8) { band(rings[r], rings[r + 1]); continue; }
    // the wall between the two rolling rings, with three extra corners holding the dent
    const mids = new Map([[NB - 1, vert(9, wallTh[NB - 1], grow)], [0, vert(9, wallTh[0], grow)], [1, vert(9, wallTh[1], grow)]]);
    for (let k = 0; k < NB; k++) {
      const chain = (c) => {
        const turns = Math.floor(c / NB), m = mids.get(c % NB);
        return [get(rings[r], c), ...(m ? [turned(m, turns)] : []), get(rings[r + 1], c)];
      };
      const A = chain(k), B = chain(k + 1);
      for (let a = 0, b = 0; a < A.length - 1 || b < B.length - 1; ) {
        if (b < B.length - 1 && (b <= a || a >= A.length - 1)) { body.tri(A[a], B[b], B[b + 1]); b++; }
        else { body.tri(A[a], B[b], A[a + 1]); a++; }
      }
    }
  }
  const r16 = rimRing(16), r17 = rimRing(17), r19 = rimRing(19);
  band(rings[rings.length - 1], r16);
  band(r16, r17);
  band(r17, r19);
  // the dish: a shallow fan, so the old round-and-outward picture still fits it
  const fan = [];
  for (let k = 0; k < SIDES; k++) {
    const a = get(r19, k), b = get(r19, k + 1), th = (a.th + b.th) / 2;
    const c = { th, p: [0, P[21][1], 0], n: [0, 1, 0], t: [th / TAU + 0.5, 1] };
    body.tri(a, b, c); fan.push([a, b, c]);
  }
  // underside: one flat face
  const [ux, uy, ur] = PATCH.under;
  const foot = rimTh.map((th) => {
    const v = vert(2, th);
    return { p: v.p, n: [0, -1, 0], t: at(ux + (v.p[0] / 0.262) * ur, uy + (v.p[2] / 0.262) * ur) };
  });
  for (let a = 0, b = foot.length - 1, flip = false; b - a > 1; flip = !flip) {
    if (!flip) { body.tri(foot[a + 1], foot[a], foot[b]); a++; }
    else { body.tri(foot[b], foot[b - 1], foot[a]); b--; }
  }

  const g = tex.image.getContext("2d");
  paintLeaves(g, fan);
  paintBungs(g);

  const group = new THREE.Group();
  group.add(body.mesh("drum", mat));

  // a moulded bung: a tapered collar, and on one a plug
  const stub = (b, cx, cz, y0, y1, r0, r1, n, side, top) => {
    const ring = (y, r) => Array.from({ length: n }, (_, k) => {
      const a = (k / n) * TAU, s = Math.sin(a), c = Math.cos(a), slope = (r0 - r1) / (y1 - y0), m = Math.hypot(1, slope);
      return { s, c, p: [cx + r * s, y, cz + r * c], n: [s / m, slope / m, c / m], t: at(side[0], side[1]) };
    });
    const lo = ring(y0, r0), hi = ring(y1, r1);
    for (let k = 0; k < n; k++) { const j = (k + 1) % n; b.tri(lo[k], lo[j], hi[k]); b.tri(lo[j], hi[j], hi[k]); }
    if (top) {
      const cap = hi.map((v) => ({ p: v.p, n: [0, 1, 0], t: at(top[0] + (v.p[0] - cx) * CAPPX, top[1] + (v.p[2] - cz) * CAPPX) }));
      for (let k = 1; k < n - 1; k++) b.tri(cap[0], cap[k], cap[k + 1]);
    }
  };
  const capped = builder();
  stub(capped, -0.13, 0.07, 0.856, 0.888, 0.0548, 0.0467, 9, PATCH.collar, PATCH.ring);
  stub(capped, -0.13, 0.07, 0.888, 0.9005, 0.0388, 0.0348, 8, PATCH.plug, PATCH.capped);
  group.add(capped.mesh("bung with plug", mat));
  const open = builder();
  stub(open, 0.12, -0.11, 0.856, 0.888, 0.0548, 0.0467, 9, PATCH.collar, PATCH.open);
  group.add(open.mesh("open bung", mat));
  return group;
}
