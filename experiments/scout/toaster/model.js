import * as THREE from "three";

// Two-slice toaster, found as junk. Metres, Y up, front +Z, origin on the ground under the middle.
// One mesh, one material, one 512 px canvas texture laid out as an atlas:
//   body wrap   px 0..512, py 0..200   (chrome shell, rust, plinth band, dial scale)
//   top plate   px 0..290, py 210..370 (planar from above)
//   toast       px 300..400, py 210..310
//   bakelite    px 410..510, py 210..310 (dial, lever, with a pointer circle)
//   slot black  px 300..320, py 350..370
//   cord rubber px 300..330, py 320..340 ; copper px 340..360, py 320..340

const A = 0.145, B = 0.08, R = 0.035; // body half length, half depth, corner radius
const HT = 0.19;                       // height the body texture row covers
const BW = 512, BH = 200;              // body wrap region in px

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// ---- ring of the rounded rectangle (12 points, 3 per corner) ----
function ringPoints() {
  const pts = [];
  const cs = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  for (let k = 0; k < 4; k++) {
    const cx = cs[k][0] * (A - R), cz = cs[k][1] * (B - R);
    for (let j = 0; j < 3; j++) {
      const f = ((90 * k + 45 * j) * Math.PI) / 180;
      pts.push([cx + R * Math.cos(f), cz + R * Math.sin(f)]);
    }
  }
  return pts;
}
const BASE = ringPoints();
// cumulative arc length of the base ring -> u of each column
const CUM = [0];
for (let i = 1; i <= 12; i++) {
  const p = BASE[i - 1], q = BASE[i % 12];
  CUM.push(CUM[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1]));
}
const PERIM = CUM[12];
// u (0..1) of a point on the shell, by closest base-ring segment
function uAt(x, z) {
  let best = 1e9, u = 0;
  for (let i = 0; i < 12; i++) {
    const p = BASE[i], q = BASE[(i + 1) % 12];
    const dx = q[0] - p[0], dz = q[1] - p[1];
    const t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz)));
    const d = Math.hypot(p[0] + dx * t - x, p[1] + dz * t - z);
    if (d < best) { best = d; u = (CUM[i] + t * Math.hypot(dx, dz)) / PERIM; }
  }
  return u;
}

const DIAL = { x: -0.07, y: 0.098 };
const LEVER_Y = 0.142; // lever is up: the toast has popped (or stuck)

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  const rand = rng(7);
  g.fillStyle = "#222";
  g.fillRect(0, 0, 512, 512);

  // ---------- body wrap ----------
  const sx = BW / PERIM, sy = BH / HT;
  g.save();
  g.beginPath(); g.rect(0, 0, BW, BH); g.clip();
  // chrome with a fake sky/horizon reflection
  const v = g.createLinearGradient(0, 0, 0, BH);
  v.addColorStop(0, "#a9acab");
  v.addColorStop(0.28, "#8f9291");
  v.addColorStop(0.46, "#6c706f");
  v.addColorStop(0.5, "#3a3d3e");
  v.addColorStop(0.62, "#74777a");
  v.addColorStop(0.8, "#5c6063");
  v.addColorStop(1, "#45484a");
  g.fillStyle = v; g.fillRect(0, 0, BW, BH);
  // darker faces, bright strips on the rounded corners
  for (let i = 0; i < 12; i++) {
    const u = (CUM[i] / PERIM) * BW;
    const mid = i % 3 === 1;
    const w = mid ? 20 : 8;
    const gr = g.createLinearGradient(u - w, 0, u + w, 0);
    gr.addColorStop(0, "rgba(255,255,255,0)");
    gr.addColorStop(0.5, mid ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.1)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(u - w, 0, 2 * w, BH);
    g.fillRect(u - w + BW, 0, 2 * w, BH);
    g.fillRect(u - w - BW, 0, 2 * w, BH);
  }
  // heat tarnish at the top
  const ht = g.createLinearGradient(0, 0, 0, 55);
  ht.addColorStop(0, "rgba(120,80,30,0.38)");
  ht.addColorStop(1, "rgba(120,80,30,0)");
  g.fillStyle = ht; g.fillRect(0, 0, BW, 55);
  // grime blotches
  for (let i = 0; i < 70; i++) {
    const x = rand() * BW, y = rand() * 160 + (rand() < 0.5 ? 0 : 30), r = 6 + rand() * 24;
    for (const o of [-BW, 0, BW]) {
      const gg = g.createRadialGradient(x + o, y, 0, x + o, y, r);
      gg.addColorStop(0, `rgba(35,28,20,${0.1 + rand() * 0.16})`);
      gg.addColorStop(1, "rgba(35,28,20,0)");
      g.fillStyle = gg; g.fillRect(x + o - r, y - r, 2 * r, 2 * r);
    }
  }
  // dripped grease / rust streaks from the top edge
  for (let i = 0; i < 26; i++) {
    const x = rand() * BW, y0 = rand() * 20, len = 20 + rand() * 90;
    const gg = g.createLinearGradient(0, y0, 0, y0 + len);
    const rust = rand() < 0.55;
    gg.addColorStop(0, rust ? "rgba(120,60,22,0.4)" : "rgba(25,20,15,0.28)");
    gg.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gg; g.fillRect(x, y0, 1 + rand() * 2.5, len);
  }
  // rust clusters, heavier near the bottom
  for (let k = 0; k < 16; k++) {
    const cx = rand() * BW, cy = 70 + rand() * 90, n = 25 + rand() * 40, sp = 8 + rand() * 18;
    for (let i = 0; i < n; i++) {
      const x = cx + (rand() - 0.5) * sp * 2, y = cy + (rand() - 0.5) * sp * 1.4, r = 0.8 + rand() * 3.2;
      g.fillStyle = ["#7a3a14", "#9a4e1c", "#5a2a12", "#b0662a"][(rand() * 4) | 0];
      g.globalAlpha = 0.5 + rand() * 0.45;
      for (const o of [-BW, 0, BW]) { g.beginPath(); g.arc(x + o, y, r, 0, 7); g.fill(); }
    }
  }
  g.globalAlpha = 1;
  // scratches
  for (let i = 0; i < 70; i++) {
    const x = rand() * BW, y = rand() * 190, a = rand() * 3.14, l = 6 + rand() * 30;
    g.strokeStyle = rand() < 0.5 ? "rgba(240,240,240,0.35)" : "rgba(20,20,20,0.3)";
    g.lineWidth = 0.7;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 0.4); g.stroke();
  }
  // plinth band: black bakelite, worn
  const pyTop = (1 - 0.046 / HT) * BH;
  const pg = g.createLinearGradient(0, pyTop, 0, BH);
  pg.addColorStop(0, "#3a322c"); pg.addColorStop(0.15, "#231e1a"); pg.addColorStop(1, "#14110f");
  g.fillStyle = pg; g.fillRect(0, pyTop, BW, BH - pyTop);
  g.fillStyle = "rgba(150,140,125,0.35)"; g.fillRect(0, pyTop, BW, 2);
  for (let i = 0; i < 160; i++) {
    g.fillStyle = rand() < 0.5 ? "rgba(120,105,90,0.35)" : "rgba(0,0,0,0.4)";
    g.fillRect(rand() * BW, pyTop + 3 + rand() * (BH - pyTop - 3), 1 + rand() * 4, 1 + rand() * 2);
  }
  // dial scale, printed on the front around the dial
  {
    const px = uAt(DIAL.x, B) * BW, py = (1 - DIAL.y / HT) * BH;
    g.save();
    g.translate(px, py); g.scale(sx, sy);
    g.strokeStyle = "rgba(25,22,20,0.85)"; g.lineCap = "round";
    for (let i = 0; i <= 8; i++) {
      const a = (-135 + i * 33.75) * Math.PI / 180 - Math.PI / 2;
      const big = i % 2 === 0;
      g.lineWidth = big ? 0.0022 : 0.0014;
      g.beginPath();
      g.moveTo(Math.cos(a) * 0.027, Math.sin(a) * 0.027);
      g.lineTo(Math.cos(a) * (big ? 0.038 : 0.034), Math.sin(a) * (big ? 0.038 : 0.034));
      g.stroke();
    }
    // darker toast patch sizes: small to large dots
    g.fillStyle = "rgba(25,22,20,0.8)";
    for (let i = 0; i < 5; i++) {
      const a = (-135 + i * 67.5) * Math.PI / 180 - Math.PI / 2;
      g.beginPath(); g.arc(Math.cos(a) * 0.045, Math.sin(a) * 0.045, 0.0016 + i * 0.0006, 0, 7); g.fill();
    }
    g.restore();
  }
  g.restore();

  // ---------- top plate (px 0..290, py 210..370) ----------
  g.save();
  g.beginPath(); g.rect(0, 210, 290, 160); g.clip();
  const tg = g.createLinearGradient(0, 210, 0, 370);
  tg.addColorStop(0, "#8f9391"); tg.addColorStop(0.5, "#7f8382"); tg.addColorStop(1, "#6d7170");
  g.fillStyle = tg; g.fillRect(0, 210, 290, 160);
  for (let i = 0; i < 260; i++) { // brushed lines
    g.strokeStyle = rand() < 0.5 ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)";
    const y = 210 + rand() * 160, x = rand() * 290;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 20 + rand() * 60, y); g.stroke();
  }
  // soot and scorch around the slots (z = +-0.032, x +-0.06)
  for (const zc of [-0.032, 0.032]) {
    const cx = 145, cy = 210 + (zc + 0.08) * 1000;
    const sg = g.createRadialGradient(cx, cy, 5, cx, cy, 90);
    sg.addColorStop(0, "rgba(30,20,12,0.65)"); sg.addColorStop(1, "rgba(30,20,12,0)");
    g.save(); g.translate(cx, cy); g.scale(1.5, 0.35); g.translate(-cx, -cy);
    g.fillStyle = sg; g.fillRect(cx - 110, cy - 110, 220, 220);
    g.restore();
  }
  for (let i = 0; i < 40; i++) {
    const x = rand() * 290, y = 210 + rand() * 160, r = 3 + rand() * 12;
    const gg = g.createRadialGradient(x, y, 0, x, y, r);
    gg.addColorStop(0, "rgba(40,30,20,0.25)"); gg.addColorStop(1, "rgba(40,30,20,0)");
    g.fillStyle = gg; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  for (let k = 0; k < 6; k++) {
    const cx = rand() * 290, cy = 210 + rand() * 160;
    for (let i = 0; i < 22; i++) {
      g.fillStyle = ["#7a3a14", "#9a4e1c", "#b0662a"][(rand() * 3) | 0];
      g.globalAlpha = 0.6;
      g.beginPath(); g.arc(cx + (rand() - 0.5) * 24, cy + (rand() - 0.5) * 18, 0.8 + rand() * 2.4, 0, 7); g.fill();
    }
  }
  g.globalAlpha = 1;
  g.restore();

  // ---------- toast (px 300..400, py 210..310) ----------
  g.save();
  g.beginPath(); g.rect(300, 210, 100, 100); g.clip();
  g.fillStyle = "#3a2210"; g.fillRect(300, 210, 100, 100);
  const tgx = g.createRadialGradient(348, 245, 4, 348, 245, 60);
  tgx.addColorStop(0, "#0e0805"); tgx.addColorStop(0.6, "#1c1008"); tgx.addColorStop(1, "#3e2610");
  g.fillStyle = tgx; g.fillRect(300, 210, 96, 96);
  for (let i = 0; i < 160; i++) {
    g.fillStyle = rand() < 0.5 ? "rgba(10,6,3,0.55)" : "rgba(120,80,40,0.35)";
    g.fillRect(300 + rand() * 96, 210 + rand() * 96, 1 + rand() * 3, 1 + rand() * 3);
  }
  g.fillStyle = "#3a2410"; g.fillRect(392, 302, 8, 8); // crust edge colour
  g.restore();

  // ---------- bakelite (px 410..510, py 210..310) ----------
  g.save();
  g.beginPath(); g.rect(410, 210, 100, 100); g.clip();
  g.fillStyle = "#26211e"; g.fillRect(410, 210, 100, 100);
  for (let i = 0; i < 300; i++) {
    g.fillStyle = rand() < 0.5 ? "rgba(130,115,100,0.25)" : "rgba(0,0,0,0.35)";
    g.fillRect(410 + rand() * 100, 210 + rand() * 100, 1 + rand() * 3, 1 + rand() * 2);
  }
  // dial face: circle centre (460,260) radius 40 with a cream pointer, worn
  const dg = g.createRadialGradient(455, 252, 2, 460, 260, 40);
  dg.addColorStop(0, "#4a413a"); dg.addColorStop(1, "#1e1a17");
  g.fillStyle = dg; g.beginPath(); g.arc(460, 260, 40, 0, 7); g.fill();
  g.strokeStyle = "#cfc4a8"; g.lineWidth = 6; g.lineCap = "round";
  g.beginPath(); g.moveTo(460, 258); g.lineTo(460, 228); g.stroke();
  g.strokeStyle = "rgba(0,0,0,0.5)"; g.lineWidth = 1.5;
  g.beginPath(); g.arc(460, 260, 34, 0, 7); g.stroke();
  g.restore();

  // slot black, cord rubber, copper
  g.fillStyle = "#050403"; g.fillRect(300, 350, 20, 20);
  g.fillStyle = "#141414"; g.fillRect(300, 320, 30, 20);
  g.fillStyle = "#8a4a22"; g.fillRect(340, 320, 20, 20);
  g.fillStyle = "#c27a3a"; g.fillRect(346, 324, 8, 12);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const P = [], UV = [], IDX = [];
  const vtx = (x, y, z, px, py) => { P.push(x, y, z); UV.push(px / 512, 1 - py / 512); return P.length / 3 - 1; };
  const a3 = new THREE.Vector3(), b3 = new THREE.Vector3(), n3 = new THREE.Vector3();
  const tri = (a, b, c, ref) => {
    if (ref) {
      a3.set(P[b * 3] - P[a * 3], P[b * 3 + 1] - P[a * 3 + 1], P[b * 3 + 2] - P[a * 3 + 2]);
      b3.set(P[c * 3] - P[a * 3], P[c * 3 + 1] - P[a * 3 + 1], P[c * 3 + 2] - P[a * 3 + 2]);
      n3.crossVectors(a3, b3);
      if (n3.x * ref[0] + n3.y * ref[1] + n3.z * ref[2] < 0) { const t = b; b = c; c = t; }
    }
    IDX.push(a, b, c);
  };

  // ---------- body shell ----------
  const rings = [
    { y: 0.012, s: 0.97 },
    { y: 0.042, s: 1.02 },
    { y: 0.048, s: 0.995 },
    { y: 0.165, s: 1.0 },
    { y: 0.18, s: 0.95 },
    { y: 0.186, s: 0.9 },
  ];
  // dent at the front-left top corner (points 3,4,5)
  const dent = { 3: { 4: [0.5, 0.35] , 5: [0.2, 0.15] }, };
  const ringPos = rings.map((rg, ri) => BASE.map((p, i) => {
    let x = p[0] * rg.s, z = p[1] * rg.s, y = rg.y;
    if (ri >= 4 && i >= 3 && i <= 5) {
      const w = i === 4 ? 1 : 0.45;
      const k = ri === 5 ? 1 : 0.55;
      x += 0.016 * w * k;           // pushed in toward +x
      z -= 0.014 * w * k;           // pushed in toward -z
      y -= 0.014 * w * k;           // and down
    }
    return [x, y, z];
  }));
  const bodyStart = P.length / 3;
  const colIdx = (r, c) => bodyStart + r * 13 + c;
  rings.forEach((rg, r) => {
    for (let c = 0; c <= 12; c++) {
      const p = ringPos[r][c % 12];
      vtx(p[0], p[1], p[2], (CUM[c] / PERIM) * BW, (1 - rg.y / HT) * BH);
    }
  });
  for (let r = 0; r < rings.length - 1; r++) {
    for (let c = 0; c < 12; c++) {
      const a = colIdx(r, c), b = colIdx(r, c + 1), d = colIdx(r + 1, c), e = colIdx(r + 1, c + 1);
      const m = ringPos[r][c], rf = [m[0], 0, m[2]];
      tri(a, b, e, rf); tri(a, e, d, rf);
    }
  }
  const bodyEnd = P.length / 3;

  // ---------- top plate with two slot holes ----------
  const top = ringPos[5];
  const topY = rings[5].y;
  const SLOT = { x: 0.06, hw: 0.011, zc: [-0.032, 0.032] };
  const topPx = (x, z) => [(x + 0.145) * 1000, 210 + (z + 0.08) * 1000];
  const contour = top.map(p => new THREE.Vector2(p[0], p[2]));
  const holes = SLOT.zc.map(zc => [
    new THREE.Vector2(-SLOT.x, zc - SLOT.hw), new THREE.Vector2(SLOT.x, zc - SLOT.hw),
    new THREE.Vector2(SLOT.x, zc + SLOT.hw), new THREE.Vector2(-SLOT.x, zc + SLOT.hw),
  ]);
  const all = contour.concat(...holes);
  const tIdx = all.map(p => { const [px, py] = topPx(p.x, p.y); return vtx(p.x, topY, p.y, px, py); });
  THREE.ShapeUtils.triangulateShape(contour, holes).forEach(t => tri(tIdx[t[0]], tIdx[t[1]], tIdx[t[2]], [0, 1, 0]));

  // slot walls and black bottoms
  const slotBot = 0.15;
  const dark = [310, 360];
  for (const zc of SLOT.zc) {
    const x0 = -SLOT.x, x1 = SLOT.x, z0 = zc - SLOT.hw, z1 = zc + SLOT.hw;
    const q = (pa, pb, pc, pd, ref) => {
      const i0 = vtx(...pa, ...dark), i1 = vtx(...pb, ...dark), i2 = vtx(...pc, ...dark), i3 = vtx(...pd, ...dark);
      tri(i0, i1, i2, ref); tri(i0, i2, i3, ref);
    };
    q([x0, topY, z0], [x1, topY, z0], [x1, slotBot, z0], [x0, slotBot, z0], [0, 0, 1]);  // wall at z0 faces +z
    q([x0, topY, z1], [x1, topY, z1], [x1, slotBot, z1], [x0, slotBot, z1], [0, 0, -1]);
    q([x0, topY, z0], [x0, topY, z1], [x0, slotBot, z1], [x0, slotBot, z0], [1, 0, 0]);
    q([x1, topY, z0], [x1, topY, z1], [x1, slotBot, z1], [x1, slotBot, z0], [-1, 0, 0]);
    q([x0, slotBot, z0], [x1, slotBot, z0], [x1, slotBot, z1], [x0, slotBot, z1], [0, 1, 0]);
  }

  // ---------- burnt toast stuck in the front slot ----------
  {
    const zc = 0.032, ht = 0.007;
    const poly = [[-0.05, 0.17], [0.05, 0.17], [0.054, 0.206], [0.025, 0.216], [0, 0.208], [-0.025, 0.216], [-0.054, 0.206]];
    const tp = (x, y) => [300 + (x + 0.06) * 800, 210 + (0.22 - y) * 800];
    const contourT = poly.map(p => new THREE.Vector2(p[0], p[1]));
    const tris = THREE.ShapeUtils.triangulateShape(contourT, []);
    for (const side of [1, -1]) {
      const ids = poly.map(p => vtx(p[0], p[1], zc + side * ht, ...tp(p[0], p[1])));
      tris.forEach(t => tri(ids[t[0]], ids[t[1]], ids[t[2]], [0, 0, side]));
    }
    for (let i = 1; i < poly.length; i++) { // edges except the hidden bottom (0 -> 1 is bottom, i from 1)
      const p = poly[i], q = poly[(i + 1) % poly.length];
      const ex = q[0] - p[0], ey = q[1] - p[1];
      const rf = [ey, -ex, 0];
      const uvp = [397, 305];
      const i0 = vtx(p[0], p[1], zc - ht, ...uvp), i1 = vtx(q[0], q[1], zc - ht, ...uvp);
      const i2 = vtx(q[0], q[1], zc + ht, ...uvp), i3 = vtx(p[0], p[1], zc + ht, ...uvp);
      tri(i0, i1, i2, rf); tri(i0, i2, i3, rf);
    }
    // the first poly edge (index 0 -> 1) is the bottom, hidden in the slot; the closing edge (6 -> 0) is the left side
  }

  // ---------- helpers for boxes ----------
  const bake = [415, 215];
  const box = (x0, x1, y0, y1, z0, z1, skip = {}) => {
    const faces = {
      px: [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0]],
      nx: [[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1], [-1, 0, 0]],
      py: [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0]],
      ny: [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]],
      pz: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]],
      nz: [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, -1]],
    };
    for (const k in faces) {
      if (skip[k]) continue;
      const f = faces[k];
      const ids = f.slice(0, 4).map(p => vtx(...p, ...bake));
      tri(ids[0], ids[1], ids[2], f[4]); tri(ids[0], ids[2], ids[3], f[4]);
    }
  };

  // ---------- lever on the +X end: track + stem + flat knob ----------
  {
    // dark track slot
    const tx = A + 0.0008;
    const t0 = vtx(tx, 0.075, -0.006, ...dark), t1 = vtx(tx, 0.075, 0.006, ...dark);
    const t2 = vtx(tx, 0.155, 0.006, ...dark), t3 = vtx(tx, 0.155, -0.006, ...dark);
    tri(t0, t1, t2, [1, 0, 0]); tri(t0, t2, t3, [1, 0, 0]);
    box(A - 0.002, A + 0.016, LEVER_Y - 0.005, LEVER_Y + 0.005, -0.005, 0.005, { nx: 1 });
    box(A + 0.016, A + 0.027, LEVER_Y - 0.012, LEVER_Y + 0.012, -0.017, 0.017, { nx: 1, ny: 0 });
  }

  // ---------- dial on the front face (8-sided drum, axis +Z) ----------
  {
    const seg = 8, rad = 0.02, z0 = B - 0.003, z1 = B + 0.017;
    const ring0 = [], ring1 = [];
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      const x = DIAL.x + Math.cos(a) * rad, y = DIAL.y + Math.sin(a) * rad;
      ring0.push([x, y, z0]); ring1.push([x, y, z1]);
    }
    for (let i = 0; i < seg; i++) {
      const j = (i + 1) % seg;
      const rf = [ring0[i][0] - DIAL.x, ring0[i][1] - DIAL.y, 0];
      const sp = [420 + (i % 2) * 10, 305];
      const i0 = vtx(...ring0[i], ...sp), i1 = vtx(...ring0[j], ...sp), i2 = vtx(...ring1[j], ...sp), i3 = vtx(...ring1[i], ...sp);
      tri(i0, i1, i2, rf); tri(i0, i2, i3, rf);
    }
    // cap, polar uv around (460,260) radius 40
    const c = vtx(DIAL.x, DIAL.y, z1, 460, 260);
    const ids = ring1.map(p => vtx(...p, 460 + ((p[0] - DIAL.x) / rad) * 40, 260 - ((p[1] - DIAL.y) / rad) * 40));
    for (let i = 0; i < seg; i++) tri(c, ids[i], ids[(i + 1) % seg], [0, 0, 1]);
  }

  // ---------- cord, cut off and frayed ----------
  {
    const path = [
      new THREE.Vector3(0.085, 0.058, -0.07),
      new THREE.Vector3(0.088, 0.05, -0.115),
      new THREE.Vector3(0.095, 0.014, -0.15),
      new THREE.Vector3(0.06, 0.0055, -0.2),
      new THREE.Vector3(0.0, 0.0055, -0.215),
    ];
    const seg = 6, rad = 0.0055;
    const ringsC = path.map((p, i) => {
      const t = (path[Math.min(i + 1, path.length - 1)].clone().sub(path[Math.max(i - 1, 0)])).normalize();
      const up = Math.abs(t.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
      const n1 = new THREE.Vector3().crossVectors(t, up).normalize();
      const n2 = new THREE.Vector3().crossVectors(t, n1).normalize();
      const pts = [];
      for (let k = 0; k < seg; k++) {
        const a = (k / seg) * Math.PI * 2;
        pts.push({ p: p.clone().addScaledVector(n1, Math.cos(a) * rad).addScaledVector(n2, Math.sin(a) * rad), d: n1.clone().multiplyScalar(Math.cos(a)).addScaledVector(n2, Math.sin(a)) });
      }
      return { pts, t };
    });
    const cu = [312, 330];
    for (let s = 0; s < path.length - 1; s++) {
      for (let k = 0; k < seg; k++) {
        const k2 = (k + 1) % seg;
        const A0 = ringsC[s].pts[k], B0 = ringsC[s].pts[k2], C0 = ringsC[s + 1].pts[k2], D0 = ringsC[s + 1].pts[k];
        const i0 = vtx(A0.p.x, A0.p.y, A0.p.z, ...cu), i1 = vtx(B0.p.x, B0.p.y, B0.p.z, ...cu);
        const i2 = vtx(C0.p.x, C0.p.y, C0.p.z, ...cu), i3 = vtx(D0.p.x, D0.p.y, D0.p.z, ...cu);
        const rf = [A0.d.x, A0.d.y, A0.d.z];
        tri(i0, i1, i2, rf); tri(i0, i2, i3, rf);
      }
    }
    // frayed copper end cap
    const last = ringsC[path.length - 1], cp = [350, 330];
    const ids = last.pts.map(q => vtx(q.p.x, q.p.y, q.p.z, ...cp));
    const t = [last.t.x, last.t.y, last.t.z];
    for (let k = 1; k < seg - 1; k++) tri(ids[0], ids[k], ids[k + 1], t);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2));
  geo.setIndex(IDX);
  geo.computeVertexNormals();
  // smooth the wrap seam of the shell
  const nrm = geo.attributes.normal;
  for (let r = 0; r < rings.length; r++) {
    const i0 = colIdx(r, 0), i1 = colIdx(r, 12);
    const v = new THREE.Vector3(nrm.getX(i0) + nrm.getX(i1), nrm.getY(i0) + nrm.getY(i1), nrm.getZ(i0) + nrm.getZ(i1)).normalize();
    nrm.setXYZ(i0, v.x, v.y, v.z); nrm.setXYZ(i1, v.x, v.y, v.z);
  }

  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), metalness: 0.3, roughness: 0.55 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "toaster";
  const group = new THREE.Group();
  group.name = "toaster";
  group.add(mesh);
  return group;
}
