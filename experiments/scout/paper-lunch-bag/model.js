import * as THREE from "three";

// Paper lunch bag, found as junk: standing, top rolled down twice, crumpled,
// grease spots, water stain up from the bottom, one side torn.
// Units: metres. Y up, origin on the ground under the middle, front is +Z.

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- texture --------------------------------------------------------------
// Layout: u runs round the bag (front, right, back, left), v up it.
// Canvas rows 135..512 are the body (222 mm at 1.7 px/mm); rows 0..130 hold the rolled log:
// its side at x 0..180, its left end at x 196..322, its right end at x 328..454.
const S = 512;
const K = 1.7;
const U = [0, 0.31, 0.405, 0.5, 0.81, 0.905, 1.0]; // vertex columns: FL FR Rm BR BL Lm FL
const BODY_TOP_PX = 135;
const LOG_V0 = 0.746;

function makeTexture() {
  const R = rng(7331);
  const cv = document.createElement("canvas");
  cv.width = S; cv.height = S;
  const c = cv.getContext("2d");
  const bodyY = (mm) => S - mm * K; // mm up the body -> canvas y

  // 1. base kraft, faded paler near the top, darker low down
  const g = c.createLinearGradient(0, 0, 0, S);
  g.addColorStop(0, "#bf9a66");
  g.addColorStop(0.2, "#b08a58");
  g.addColorStop(0.6, "#a07a4a");
  g.addColorStop(1, "#7f5c36");
  c.fillStyle = g; c.fillRect(0, 0, S, S);

  const blob = (x, y, r, rgb, a) => {
    for (const dx of [-S, 0, S]) {
      const gr = c.createRadialGradient(x + dx, y, 0, x + dx, y, r);
      gr.addColorStop(0, `rgba(${rgb},${a})`);
      gr.addColorStop(1, `rgba(${rgb},0)`);
      c.fillStyle = gr; c.fillRect(x + dx - r, y - r, r * 2, r * 2);
    }
  };
  // broad soft blotches of fade and dirt
  for (let i = 0; i < 46; i++) {
    const light = R() < 0.5;
    blob(R() * S, R() * S, 30 + R() * 90, light ? "214,180,124" : "84,56,30", 0.12 + R() * 0.2);
  }

  // 2. fine grain: kraft's fibre is very fine and barely visible
  const id = c.getImageData(0, 0, S, S);
  for (let i = 0; i < id.data.length; i += 4) {
    const n = (R() - 0.5) * 11;
    id.data[i] += n; id.data[i + 1] += n * 0.9; id.data[i + 2] += n * 0.8;
  }
  c.putImageData(id, 0, 0);
  for (let i = 0; i < 3200; i++) {
    c.fillStyle = R() < 0.5 ? `rgba(70,46,24,${0.06 + R() * 0.1})` : `rgba(225,195,145,${0.06 + R() * 0.1})`;
    c.fillRect(R() * S, R() * S, 1, 1);
  }

  // 3. print, painted apart so it can be eroded: faded, cracked, flaking all through
  const pr = document.createElement("canvas"); pr.width = S; pr.height = S;
  const p = pr.getContext("2d");
  const px = (u) => u * S;
  p.save();
  // front: ring-and-leaf mark with a stripe under the roll (canvas squashed 2x tall)
  p.translate(px(0.155), bodyY(92)); p.scale(1, 1.5);
  p.strokeStyle = "rgba(56,104,84,0.9)"; p.lineWidth = 5;
  p.beginPath(); p.arc(0, 0, 36, 0, Math.PI * 2); p.stroke();
  p.fillStyle = "rgba(168,58,40,0.92)";
  p.beginPath(); p.moveTo(-16, 10); p.quadraticCurveTo(-4, -34, 22, -22); p.quadraticCurveTo(14, 8, -16, 10); p.fill();
  p.strokeStyle = "rgba(56,104,84,0.9)"; p.lineWidth = 3;
  p.beginPath(); p.moveTo(-22, 20); p.lineTo(6, -4); p.stroke();
  p.restore();
  // back: a small mark and a short block of ticks
  p.save(); p.translate(px(0.65), bodyY(110)); p.scale(1, 1.5);
  p.strokeStyle = "rgba(56,104,84,0.85)"; p.lineWidth = 3;
  p.beginPath(); p.arc(0, 0, 16, 0, Math.PI * 2); p.stroke();
  p.fillStyle = "rgba(168,58,40,0.85)"; p.fillRect(-6, -5, 12, 10);
  p.restore();
  p.save(); p.scale(1, 1.5);
  p.fillStyle = "rgba(56,104,84,0.8)";
  for (let i = 0; i < 9; i++) p.fillRect(px(0.6 + i * 0.011), bodyY(52) / 1.5, 2 + (i % 3), 8);
  p.restore();
  // side: a small leaf on the right gusset
  p.save(); p.translate(px(0.355), bodyY(96)); p.scale(1, 1.5);
  p.fillStyle = "rgba(168,58,40,0.85)";
  p.beginPath(); p.moveTo(-8, 8); p.quadraticCurveTo(-2, -16, 12, -10); p.quadraticCurveTo(6, 6, -8, 8); p.fill();
  p.restore();
  // erode the print: flakes, cracks and scratches
  p.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 4200; i++) {
    const s = 1 + R() * 4;
    p.fillStyle = `rgba(0,0,0,${0.5 + R() * 0.5})`; p.fillRect(R() * S, R() * S, s, s * (0.4 + R()));
  }
  p.lineWidth = 1;
  for (let i = 0; i < 160; i++) {
    const x = R() * S, y = R() * S;
    p.strokeStyle = "rgba(0,0,0,0.9)"; p.beginPath(); p.moveTo(x, y);
    p.lineTo(x + (R() - 0.5) * 40, y + (R() - 0.5) * 20); p.stroke();
  }
  for (let i = 0; i < 30; i++) blob2(p, R() * S, R() * S, 8 + R() * 22);
  c.drawImage(pr, 0, 0);
  function blob2(ctx, x, y, r) {
    const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, "rgba(0,0,0,0.7)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gr; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // 4. water stain up from the bottom: wavy tide line, dark rim above it
  const tn = [];
  for (let i = 0; i <= 32; i++) tn.push((R() - 0.5) * 2);
  const tideY = (x) => {
    const t = (x / S) * Math.PI * 2, f = (x / S) * 32, i = Math.floor(f) % 32, w = f - Math.floor(f);
    return bodyY(74) + Math.sin(t * 3 + 0.6) * 14 + Math.sin(t * 7 + 2) * 6 + (tn[i] * (1 - w) + tn[i + 1] * w) * 7;
  };
  c.save();
  c.beginPath(); c.moveTo(0, S);
  for (let x = 0; x <= S; x += 4) c.lineTo(x, tideY(x));
  c.lineTo(S, S); c.closePath();
  c.fillStyle = "rgba(92,60,30,0.36)"; c.fill();
  c.clip();
  for (let i = 0; i < 40; i++) blob(R() * S, S - R() * 190, 18 + R() * 40, R() < 0.5 ? "70,44,22" : "190,160,112", 0.14 + R() * 0.14);
  c.restore();
  c.lineJoin = "round";
  for (const [w, a, off] of [[8, 0.14, 0], [2.5, 0.4, -1], [1.2, 0.3, -7]]) {
    c.strokeStyle = `rgba(62,38,18,${a})`; c.lineWidth = w;
    c.beginPath();
    for (let x = 0; x <= S; x += 4) { const y = tideY(x) + off + Math.sin(x * 0.31) * 1.2; x ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.stroke();
  }
  // salt-pale halo just above the rim
  c.strokeStyle = "rgba(220,190,140,0.18)"; c.lineWidth = 8;
  c.beginPath();
  for (let x = 0; x <= S; x += 4) { const y = tideY(x) - 12; x ? c.lineTo(x, y) : c.moveTo(x, y); }
  c.stroke();

  // 5. grease spots soaked through: dark, translucent, haloed
  const grease = (x, y, r) => {
    blob(x, y, r * 1.7, "150,112,60", 0.2);
    for (let k = 0; k < 5; k++) blob(x + (R() - 0.5) * r * 0.8, y + (R() - 0.5) * r * 0.9, r * (0.5 + R() * 0.5), "52,30,12", 0.4);
    blob(x, y, r * 0.5, "36,20,8", 0.35);
  };
  grease(70, bodyY(120), 26); grease(110, bodyY(36), 20); grease(140, bodyY(70), 12);
  grease(300, bodyY(90), 14); grease(345, bodyY(28), 22); grease(380, bodyY(135), 11);
  grease(210, bodyY(118), 17); grease(238, bodyY(56), 10); grease(25, bodyY(60), 15);
  grease(436, bodyY(40), 12); grease(60, 70, 11); grease(130, 40, 9);

  // 6. folds: soft bent panels, short crossing crumple lines, the roll's pinch and lobes
  // vertical folds at the corners, short and soft
  for (let k = 1; k < 6; k++) {
    const x = U[k] * S;
    c.fillStyle = "rgba(52,34,16,0.13)"; c.fillRect(x - 4, BODY_TOP_PX, 8, S - BODY_TOP_PX);
    for (let y = BODY_TOP_PX; y < S; y += 40 + R() * 50) {
      c.strokeStyle = `rgba(48,30,14,${0.22 + R() * 0.15})`; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + 1.5, y + 40 + R() * 40); c.stroke();
    }
  }
  // soft bent panels: broad light/dark pairs where the paper was crushed and dried
  const ell = (x, y, rx, ry, rot, rgb, a) => {
    for (const dx of [-S, 0, S]) {
      c.save(); c.translate(x + dx, y); c.rotate(rot); c.scale(1, ry / rx);
      const gr = c.createRadialGradient(0, 0, 0, 0, 0, rx);
      gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
      c.fillStyle = gr; c.fillRect(-rx, -rx, rx * 2, rx * 2); c.restore();
    }
  };
  for (let i = 0; i < 26; i++) {
    const x = R() * S, y = BODY_TOP_PX + 20 + R() * (S - BODY_TOP_PX - 30), rot = (R() - 0.5) * 2.2, r = 28 + R() * 40;
    ell(x, y, r, r * 0.45, rot, "46,30,14", 0.2);
    ell(x + Math.sin(rot + 1.57) * r * 0.45, y + Math.cos(rot + 1.57) * r * 0.45 * -1, r, r * 0.4, rot, "232,204,156", 0.2);
  }
  // crumple bursts: several short creases crossing from one point
  const crease = (x, y, a, l, dark) => {
    c.strokeStyle = `rgba(48,30,14,${dark})`; c.lineWidth = 1 + R() * 0.8;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l * 0.5 + (R() - 0.5) * 3, y + Math.sin(a) * l * 0.5 + (R() - 0.5) * 3);
    c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
    c.strokeStyle = "rgba(232,206,160,0.3)"; c.lineWidth = 1;
    c.beginPath(); c.moveTo(x + 1.5, y + 2); c.lineTo(x + 1.5 + Math.cos(a) * l, y + 2 + Math.sin(a) * l); c.stroke();
  };
  for (let i = 0; i < 24; i++) {
    const x = R() * S, y = BODY_TOP_PX + 10 + R() * (S - BODY_TOP_PX - 20), n = 3 + Math.floor(R() * 4), a0 = R() * Math.PI;
    for (let j = 0; j < n; j++) crease(x, y, a0 + j * (Math.PI / n) + (R() - 0.5) * 0.5, 9 + R() * 20, 0.16 + R() * 0.2);
  }
  for (let i = 0; i < 70; i++) crease(R() * S, BODY_TOP_PX + R() * (S - BODY_TOP_PX), R() * Math.PI * 2, 6 + R() * 14, 0.12 + R() * 0.18);
  const band = (y, h, rgb, a) => {
    const gr = c.createLinearGradient(0, y - h, 0, y + h);
    gr.addColorStop(0, `rgba(${rgb},0)`); gr.addColorStop(0.5, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = gr; c.fillRect(0, y - h, S, h * 2);
  };
  // the folded top: a shadow where the log overhangs the pinched front, the log itself, its two ends
  band(S - 184 * K, 16, "40,24,10", 0.5);
  band(S - 120 * K, 10, "40,24,10", 0.12);
  // log side: pale sun-faded paper, soft turns, short slanted wrinkles
  c.save(); c.beginPath(); c.rect(0, 0, 182, 132); c.clip();
  const lg = c.createLinearGradient(0, 0, 0, 132);
  lg.addColorStop(0, "#c2a06f"); lg.addColorStop(0.5, "#cba978"); lg.addColorStop(1, "#b2905f");
  c.fillStyle = lg; c.fillRect(0, 0, 182, 132);
  for (let i = 0; i < 16; i++) ell(R() * 182, R() * 130, 20 + R() * 30, 10 + R() * 12, (R() - 0.5), R() < 0.5 ? "64,42,20" : "232,206,158", 0.14 + R() * 0.12);
  for (let i = 0; i < 1400; i++) {
    c.fillStyle = R() < 0.5 ? `rgba(70,46,24,${0.06 + R() * 0.1})` : `rgba(225,195,145,${0.06 + R() * 0.1})`;
    c.fillRect(R() * 182, R() * 132, 1, 1);
  }
  // the turns: soft dark folds along the log, broken, not ruled
  for (const fy of [33, 66, 99]) {
    let x = 0;
    while (x < 182) {
      const len = 20 + R() * 40;
      c.strokeStyle = `rgba(50,32,14,${0.07 + R() * 0.1})`; c.lineWidth = 1 + R();
      c.beginPath(); c.moveTo(x, fy + (R() - 0.5) * 5);
      c.lineTo(x + len * 0.5, fy + (R() - 0.5) * 7); c.lineTo(x + len, fy + (R() - 0.5) * 5); c.stroke();
      x += len + (R() < 0.5 ? 8 + R() * 18 : 0);
    }
  }
  for (let i = 0; i < 40; i++) crease(R() * 182, R() * 130, (R() - 0.5) * 2.4 + (R() < 0.5 ? 0 : Math.PI / 2), 6 + R() * 14, 0.14 + R() * 0.2);
  grease(70, 60, 14); grease(150, 100, 9);
  // a fragment of the print on the fold
  c.fillStyle = "rgba(160,60,42,0.35)"; c.fillRect(24, 48, 70, 7);
  c.restore();
  // log ends: the spiral of the turns in the paper edge
  for (const cx0 of [196, 328]) {
    c.save(); c.beginPath(); c.rect(cx0, 0, 126, 132); c.clip();
    const ccx = cx0 + 63, ccy = 66;
    c.fillStyle = "#cdaa76"; c.fillRect(cx0, 0, 126, 132);
    for (let i = 0; i < 12; i++) ell(cx0 + R() * 126, R() * 132, 18 + R() * 20, 14, R() * 3, R() < 0.5 ? "70,46,22" : "236,212,166", 0.2);
    c.lineCap = "round";
    for (const [w, col, off] of [[2.2, "rgba(66,44,22,0.5)", 0], [1.4, "rgba(244,224,178,0.55)", 2.4]]) {
      c.strokeStyle = col; c.lineWidth = w; c.beginPath();
      for (let t = 0.3; t <= Math.PI * 2 * 3.1; t += 0.12) {
        const r = 6 + t * 3.3 + off + Math.sin(t * 2.3) * 1.8 + Math.sin(t * 5.1) * 0.9, x = ccx + Math.cos(t) * r * 1.05 * (1 + 0.04 * Math.sin(t * 3)), y = ccy + Math.sin(t) * r;
        t ? c.lineTo(x, y) : c.moveTo(x, y);
      }
      c.stroke();
    }
    for (let i = 0; i < 700; i++) {
      c.fillStyle = R() < 0.5 ? `rgba(70,46,24,${0.1 + R() * 0.15})` : `rgba(240,215,170,${0.1 + R() * 0.15})`;
      c.fillRect(cx0 + R() * 126, R() * 132, 1 + R() * 2, 1);
    }
    c.strokeStyle = "rgba(40,26,12,0.35)"; c.lineWidth = 8;
    c.strokeRect(cx0 + 3, 3, 120, 126);      // dirt where the end meets the side
    c.restore();
  }
  // dirt along the lower edge
  const dg = c.createLinearGradient(0, S - 70, 0, S);
  dg.addColorStop(0, "rgba(44,30,16,0)"); dg.addColorStop(1, "rgba(44,30,16,0.5)");
  c.fillStyle = dg; c.fillRect(0, S - 70, S, 70);
  // 7. cut-outs: ragged rim, the tear down the left side, soft frayed corners
  c.globalCompositeOperation = "destination-out";
  c.fillStyle = "#000";
  // the tear: from under the roll down the left gusset, jagged, with a wedge near its tip
  const tear = [[428, 104], [440, 118], [434, 134], [448, 150], [441, 168], [456, 190], [450, 214], [462, 240],
    [458, 266], [468, 300], [478, 262], [476, 236], [490, 214], [486, 188], [500, 166], [494, 146], [506, 126], [498, 112], [506, 104]].map(([x, y]) => [x - 262, S - (S - y) * 0.745]);
  c.beginPath(); c.moveTo(tear[0][0], tear[0][1]);
  for (const t of tear) c.lineTo(t[0], t[1]);
  c.closePath(); c.fill();
  // a small bite out of the back-right bottom corner and a nibbled roll corner
  c.beginPath(); c.moveTo(200, S); c.lineTo(212, S - 10); c.lineTo(224, S - 3); c.lineTo(232, S); c.closePath(); c.fill();
  c.globalCompositeOperation = "source-over";
  // torn edge: pale fibres and a dark wet rim along the tear
  c.strokeStyle = "rgba(225,198,150,0.85)"; c.lineWidth = 2;
  c.beginPath(); c.moveTo(tear[0][0] - 2, tear[0][1]);
  for (let i = 1; i < 10; i++) c.lineTo(tear[i][0] - 2, tear[i][1]);
  c.lineTo(tear[9][0], tear[9][1]); c.stroke();
  c.beginPath(); c.moveTo(tear[10][0] + 2, tear[10][1]);
  for (let i = 11; i < tear.length; i++) c.lineTo(tear[i][0] + 2, tear[i][1]);
  c.stroke();
  blob(208, 160, 50, "70,44,22", 0.0);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---- mesh -----------------------------------------------------------------
// Body rings: y, [x,z] x6 (vertex order FL FR Rm BR BL Lm). The top ring is the fold: the gussets
// pinch in toward it and the front folds over onto the roll, so the front vertices sit just
// in front of the back panel and are hidden inside the roll.
const RINGS = [
  { y: 0,   p: [[-66, 41], [66, 41], [55, 0], [66, -41], [-66, -41], [-55, 0]] },
  { y: 75,  p: [[-62, 40], [64, 29], [44, -3], [63, -40], [-65, -37], [-36, 6]] },    // the crush
  { y: 150, p: [[-61, 34], [62, 28], [44, -1], [61, -32], [-62, -32], [-34, 5]] },
  { y: 222, p: [[-60, 10], [61, 8], [50, -2], [61, -13], [-60, -13], [-42, -3]] },    // the fold, gussets pinched
];
// The log: a squashed roll lying along X on top and leaning over the front, three rings
// (left end, middle, right end), eight points round each, slightly uneven and crushed.
const LOGN = 8;
const LOG = [
  { x: -70, cy: 202, cz: 15, ry: 23, rz: 23, j: [[0, 0], [1, -1], [0, 0], [-1, 1], [0, 0], [1, 0], [0, -1], [-1, 0]] },
  { x: 0,   cy: 205, cz: 18, ry: 25, rz: 26, j: [[0, 0], [0, 0], [-1, 1], [0, 0], [0, 0], [1, -1], [0, 0], [0, 1]] },
  { x: 70,  cy: 208, cz: 20, ry: 25, rz: 24, j: [[0, 0], [-4, -3], [-2, -2], [0, 0], [1, 1], [0, 0], [1, 0], [0, -1]] },  // front-top corner crushed
];
const logPoint = (r, i) => {
  const L = LOG[r], th = (i / LOGN) * Math.PI * 2, diag = i % 2 ? 1.14 : 1;   // a rounded square, not a circle
  const [dy, dz] = L.j[i];
  return new THREE.Vector3(L.x / 1000, (L.cy + L.ry * Math.sin(th) * diag + dy) / 1000, (L.cz + L.rz * Math.cos(th) * diag + dz) / 1000);
};

function makeGeometry() {
  const V = (r, k) => new THREE.Vector3(RINGS[r].p[k][0] / 1000, RINGS[r].y / 1000, RINGS[r].p[k][1] / 1000);
  const vOf = (y) => (y * K) / 512;
  const faceN = (a, b, c) => new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
  const pos = [], nor = [], uv = [];
  const push = (P, N, u, v) => { pos.push(P.x, P.y, P.z); nor.push(N.x, N.y, N.z); uv.push(u, v); };

  // ---- body: flat panels, softened a little so the crush bends instead of facets
  const tris = [], acc = new Map();
  for (let a = 0; a < RINGS.length - 1; a++) {
    const b = a + 1;
    for (let k = 0; k < 6; k++) {
      const k2 = (k + 1) % 6;
      const c = [[a, k, U[k]], [a, k2, U[k + 1]], [b, k2, U[k + 1]], [b, k, U[k]]];
      for (const idx of [[0, 1, 2], [0, 2, 3]]) {
        const cs = idx.map((i) => c[i]);
        const P = cs.map(([r, vk]) => V(r, vk));
        const n = faceN(P[0], P[1], P[2]);
        const keys = cs.map(([r, vk]) => `${r}_${vk}_${k}`);
        keys.forEach((kk) => acc.set(kk, (acc.get(kk) || new THREE.Vector3()).add(n)));
        tris.push({ P, n, keys, uv: cs.map(([r, , u]) => [u, vOf(RINGS[r].y)]) });
      }
    }
  }
  for (const t of tris) t.P.forEach((P, i) => {
    const N = acc.get(t.keys[i]).clone().normalize().multiplyScalar(0.6).add(t.n.clone().multiplyScalar(0.4)).normalize();
    push(P, N, t.uv[i][0], t.uv[i][1]);
  });
  // bottom: a fan, facing down
  const d = new THREE.Vector3(0, -1, 0);
  const b0 = V(0, 0);
  for (const [i, j] of [[1, 2], [2, 3], [3, 4], [4, 5]]) {
    for (const v of [b0, V(0, j), V(0, i)]) push(v, d, 0.2 + v.x * 2, 0.02);
  }

  // ---- the log: smooth round and along, flat ends
  const lt = [], lacc = new Map();
  const ctr = LOG.map((L) => new THREE.Vector3(L.x / 1000, L.cy / 1000, L.cz / 1000));
  for (let r = 0; r < LOG.length - 1; r++) {
    for (let i = 0; i < LOGN; i++) {
      const i2 = (i + 1) % LOGN;
      const c = [[r, i, i], [r, i2, i + 1], [r + 1, i2, i + 1], [r + 1, i, i]];   // [ring, point, v-step]
      for (const idx of [[0, 1, 2], [0, 2, 3]]) {
        const cs = idx.map((q) => c[q]);
        const P = cs.map(([rr, ii]) => logPoint(rr, ii));
        const n = faceN(P[0], P[1], P[2]);
        const keys = cs.map(([rr, ii]) => `${rr}_${ii}`);
        keys.forEach((kk, q) => lacc.set(kk, (lacc.get(kk) || new THREE.Vector3()).add(n)));
        lt.push({ P, keys, cs });
      }
    }
  }
  for (const t of lt) t.P.forEach((P, q) => {
    const [rr, ii, step] = t.cs[q];
    let N = lacc.get(t.keys[q]).clone().normalize();
    const out = P.clone().sub(ctr[rr]);
    if (N.dot(out) < 0) N.negate();
    const u = ((LOG[rr].x + 70) / 140) * 0.35;
    const v = 1 - (step / LOGN) * (1 - LOG_V0);
    push(P, N, u, v);
  });
  // ends: a fan each, flat, the spiral painted on
  [[0, -1, 196 / 512, 322 / 512], [2, 1, 328 / 512, 454 / 512]].forEach(([r, sx, u0, u1]) => {
    const pts = Array.from({ length: LOGN }, (_, i) => logPoint(r, i));
    const zs = pts.map((p) => p.z), ys = pts.map((p) => p.y);
    const zmin = Math.min(...zs), zmax = Math.max(...zs), ymin = Math.min(...ys), ymax = Math.max(...ys);
    const uvOf = (p) => [u0 + ((p.z - zmin) / (zmax - zmin)) * (u1 - u0), LOG_V0 + ((p.y - ymin) / (ymax - ymin)) * (1 - LOG_V0)];
    const N = new THREE.Vector3(sx, 0, 0);
    for (let i = 1; i < LOGN - 1; i++) for (const p of [pts[0], pts[i], pts[i + 1]]) push(p, N, ...uvOf(p));
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

export default function make() {
  const group = new THREE.Group();
  group.name = "paper lunch bag";
  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    roughness: 0.92,
    metalness: 0,
    side: THREE.DoubleSide,
    alphaTest: 0.5,
  });
  const mesh = new THREE.Mesh(makeGeometry(), mat);
  mesh.name = "bag";
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return group;
}
