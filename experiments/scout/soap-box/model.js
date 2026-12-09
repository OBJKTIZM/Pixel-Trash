import * as THREE from "three";

// Soap box: a paperboard carton for one bar of soap, found empty.
// Lies flat, long side along X. Carton 95 x 65 (Z) x 35 (Y) mm, squashed a little,
// the +X end open with its tuck flap sprung up and the two dust flaps half folded.
// Built in millimetres, scaled to metres at the end.

const W = 47.5, D = 32.5, H = 35, T = 0.8;

// Atlas regions (px) on one 512 canvas, ~3 px per mm.
const R = {
  top: { x: 0, y: 0, w: 285, h: 195 },
  front: { x: 0, y: 198, w: 285, h: 105 },
  back: { x: 0, y: 306, w: 285, h: 105 },
  end: { x: 288, y: 0, w: 195, h: 105 },
  flapOut: { x: 288, y: 108, w: 195, h: 78 },
  flapIn: { x: 288, y: 190, w: 195, h: 78 },
  board: { x: 288, y: 272, w: 195, h: 120 },
  rim: { x: 300, y: 280, w: 8, h: 8 },
  dust: { x: 292, y: 30, w: 12, h: 60 },
};

const PINK = "#d4868f", CREAM = "#f0e4d2", WINE = "#7b2d3d", LEAF = "#6f8f6a";

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  let seed = 11;
  const rnd = () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  g.fillStyle = "#cfc6b6";
  g.fillRect(0, 0, 512, 512);

  const region = (r, fn) => {
    g.save();
    g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip();
    fn(r.x, r.y, r.w, r.h);
    g.restore();
  };
  const spaced = (px) => { if ("letterSpacing" in g) g.letterSpacing = px + "px"; };

  function rose(cx, cy, r) {
    g.fillStyle = LEAF;
    for (const a of [-0.9, 0.9, 2.3, 4.0]) {
      g.save(); g.translate(cx, cy); g.rotate(a);
      g.beginPath(); g.ellipse(r * 0.95, 0, r * 0.6, r * 0.22, 0, 0, 7); g.fill();
      g.restore();
    }
    g.fillStyle = "#b84a5c";
    g.beginPath(); g.arc(cx, cy, r * 0.82, 0, 7); g.fill();
    g.strokeStyle = "#6e2434"; g.lineWidth = Math.max(1.5, r * 0.07); g.lineCap = "round";
    for (let k = 0; k < 5; k++) {
      g.beginPath(); g.arc(cx, cy, r * (0.74 - k * 0.14), k * 1.3, k * 1.3 + 4.2); g.stroke();
    }
    g.fillStyle = "#e8a0aa";
    g.beginPath(); g.arc(cx - r * 0.12, cy - r * 0.1, r * 0.1, 0, 7); g.fill();
  }

  function fit(text, font, maxW) {
    let s = 60;
    for (; s > 6; s -= 1) { g.font = font.replace("#", s); if (g.measureText(text).width <= maxW) break; }
    return s;
  }

  // ---- printed panels ----
  region(R.top, (x, y, w, h) => {
    g.fillStyle = CREAM; g.fillRect(x, y, w, h);
    g.fillStyle = PINK;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 92, y);
    g.quadraticCurveTo(x + 112, y + h / 2, x + 92, y + h); g.lineTo(x, y + h); g.fill();
    rose(x + 52, y + 98, 40);
    g.textAlign = "center"; g.fillStyle = WINE;
    spaced(0);
    const f = "bold #px Georgia, 'Times New Roman', serif";
    const s = fit("Rosemilk", f, 150); g.font = f.replace("#", s);
    g.fillText("Rosemilk", x + 196, y + 92);
    g.fillRect(x + 128, y + 106, 136, 2);
    g.font = "italic 21px Georgia, serif"; g.fillText("gentle bar soap", x + 196, y + 132);
    g.font = "13px Georgia, serif"; g.fillText("oat milk and wild rose", x + 196, y + 154);
    g.font = "bold 11px Arial, sans-serif"; spaced(1);
    g.fillText("NET WT 100 g (3.5 oz)", x + 196, y + 177);
    spaced(0);
    g.strokeStyle = WINE; g.lineWidth = 2; g.strokeRect(x + 6, y + 6, w - 12, h - 12);
  });

  const side = (r, flip) => region(r, (x, y, w, h) => {
    g.fillStyle = PINK; g.fillRect(x, y, w, h);
    g.fillStyle = CREAM; g.fillRect(x, y + 6, w, 3); g.fillRect(x, y + h - 9, w, 3);
    g.fillStyle = WINE; g.textAlign = "center";
    spaced(3);
    const sf = "bold #px Georgia, serif";
    g.font = sf.replace("#", fit("ROSEMILK", sf, 160));
    g.fillText("ROSEMILK", x + w / 2, y + 56);
    spaced(1); g.font = "italic 15px Georgia, serif";
    g.fillText("gentle bar soap with oat milk", x + w / 2, y + 80);
    spaced(0);
    rose(x + 24, y + 52, 15); rose(x + w - 24, y + 52, 15);
  });
  side(R.front);

  region(R.back, (x, y, w, h) => {
    g.fillStyle = CREAM; g.fillRect(x, y, w, h);
    g.fillStyle = PINK; g.fillRect(x, y, w, 20);
    g.fillStyle = WINE; g.textAlign = "left";
    g.font = "bold 12px Arial, sans-serif"; spaced(2);
    g.fillText("INGREDIENTS", x + 12, y + 15); spaced(0);
    g.font = "9px Arial, sans-serif";
    const lines = ["Sodium palmate, sodium cocoate, water, oat milk,",
      "glycerin, rose extract, fragrance, titanium dioxide.",
      "Keep dry. For external use only. Best before", "end of the batch year. Made for the sink."];
    lines.forEach((l, i) => g.fillText(l, x + 12, y + 38 + i * 12));
    g.fillStyle = "#fff"; g.fillRect(x + w - 92, y + 30, 80, 62);
    g.fillStyle = "#222";
    let bx = x + w - 88;
    while (bx < x + w - 16) { const bw = 1 + Math.floor(rnd() * 3); g.fillRect(bx, y + 36, bw, 40); bx += bw + 1 + Math.floor(rnd() * 3); }
    g.font = "8px Arial, sans-serif"; g.textAlign = "center";
    g.fillText("4 710482 005913", x + w - 52, y + 87);
  });

  region(R.end, (x, y, w, h) => {
    g.fillStyle = PINK; g.fillRect(x, y, w, h);
    g.fillStyle = CREAM; g.fillRect(x + 24, y + 8, w - 48, 3); g.fillRect(x + 24, y + h - 11, w - 48, 3);
    rose(x + w / 2 - 44, y + 52, 24);
    g.fillStyle = WINE; g.textAlign = "left";
    g.font = "bold 26px Georgia, serif"; g.fillText("100 g", x + w / 2 - 6, y + 50);
    g.font = "italic 13px Georgia, serif"; g.fillText("oat milk soap", x + w / 2 - 6, y + 70);
  });

  region(R.flapOut, (x, y, w, h) => {
    g.fillStyle = PINK; g.fillRect(x, y, w, h);
    g.fillStyle = CREAM; g.fillRect(x + 8, y + 8, w - 16, 3);
    g.fillStyle = WINE; g.textAlign = "center";
    g.font = "bold 14px Arial, sans-serif"; spaced(3);
    g.fillText("OPEN HERE", x + w / 2, y + 36);
    spaced(0);
    g.beginPath(); g.moveTo(x + w / 2 - 12, y + 48); g.lineTo(x + w / 2 + 12, y + 48); g.lineTo(x + w / 2, y + 62); g.fill();
  });

  // ---- plain board (inside, flap back, bottom) ----
  const board = (r) => region(r, (x, y, w, h) => {
    g.fillStyle = "#e4dccb"; g.fillRect(x, y, w, h);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(${rnd() < 0.5 ? "120,100,70" : "255,250,240"},${0.04 + rnd() * 0.05})`;
      g.fillRect(x + rnd() * w, y + rnd() * h, 20 + rnd() * 50, 6 + rnd() * 20);
    }
  });
  board(R.flapIn); board(R.board);

  // ---- wear on every region ----
  const wear = (r, o = {}) => region(r, (x, y, w, h) => {
    g.fillStyle = "rgba(235,224,204,0.20)"; g.fillRect(x, y, w, h); // sun-fade
    const n = (w * h) / 22;
    for (let i = 0; i < n; i++) {
      const dark = rnd() < 0.55;
      g.fillStyle = dark ? `rgba(70,50,30,${0.03 + rnd() * 0.07})` : `rgba(255,252,245,${0.05 + rnd() * 0.1})`;
      const s = 1 + rnd() * 2.5;
      g.fillRect(x + rnd() * w, y + rnd() * h, s, s);
    }
    for (let i = 0; i < (o.stains ?? 2); i++) {
      const cx = x + rnd() * w, cy = y + rnd() * h, rr = Math.min(w, h) * (0.25 + rnd() * 0.3);
      const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rr);
      gr.addColorStop(0, "rgba(150,110,60,0.03)"); gr.addColorStop(0.8, "rgba(140,100,55,0.08)");
      gr.addColorStop(0.93, "rgba(110,75,40,0.17)"); gr.addColorStop(1, "rgba(110,75,40,0)");
      g.fillStyle = gr; g.fillRect(cx - rr, cy - rr, rr * 2, rr * 2);
    }
    const eg = (x0, y0, x1, y1, a) => {
      const gr = g.createLinearGradient(x0, y0, x1, y1);
      gr.addColorStop(0, `rgba(90,65,40,${a})`); gr.addColorStop(1, "rgba(90,65,40,0)");
      g.fillStyle = gr; g.fillRect(x, y, w, h);
    };
    eg(x, y, x + 12, y, 0.30); eg(x + w, y, x + w - 12, y, 0.30);
    eg(x, y, x, y + 12, 0.30); eg(x, y + h, x, y + h - 12, 0.35);
    g.strokeStyle = "rgba(255,250,240,0.25)"; g.lineWidth = 1;
    for (let i = 0; i < (o.scuffs ?? 8); i++) {
      const sx = x + rnd() * w, sy = y + rnd() * h, a = rnd() * 6;
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + Math.cos(a) * (6 + rnd() * 24), sy + Math.sin(a) * (6 + rnd() * 24)); g.stroke();
    }
    // worn white corners and edge nibbles
    g.fillStyle = "rgba(246,240,228,0.75)";
    for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
      if (rnd() < 0.8) { const k = 3 + rnd() * 7; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + sx * k, cy); g.lineTo(cx, cy + sy * k); g.fill(); }
    }
    if (o.after) o.after(x, y, w, h);
  });

  const crease = (x0, y0, x1, y1) => {
    g.lineCap = "round";
    g.strokeStyle = "rgba(60,40,30,0.55)"; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.strokeStyle = "rgba(255,250,240,0.35)"; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x0 + 1.5, y0 + 1); g.lineTo(x1 + 1.5, y1 + 1); g.stroke();
  };

  wear(R.top, { stains: 3, scuffs: 14, after: (x, y) => {
    crease(x + 8, y + 52, x + 90, y + 20); crease(x + 14, y + 26, x + 78, y + 62);
    crease(x + 40, y + 70, x + 66, y + 18); crease(x + 6, y + 80, x + 70, y + 98);
  } });
  wear(R.front, { stains: 2, after: (x, y) => {
    crease(x + 36, y + 2, x + 52, y + 60); crease(x + 22, y + 8, x + 60, y + 24);
  } });
  wear(R.back, { stains: 2 });
  wear(R.end, { stains: 1, scuffs: 5, after: (x, y) => { crease(x + 4, y + 10, x + 60, y + 4); } });
  wear(R.flapOut, { stains: 1, scuffs: 6, after: (x, y) => { crease(x + 10, y + 48, x + 185, y + 52); } });
  wear(R.flapIn, { stains: 2, scuffs: 4 });
  wear(R.board, { stains: 3, scuffs: 6 });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---- shape ----
const lerp = (a, b, s) => a + (b - a) * s;
const grid = (nr, nc, fn) => {
  const P = [];
  for (let j = 0; j <= nr; j++) { const row = []; for (let i = 0; i <= nc; i++) row.push(fn(i / nc, j / nr)); P.push(row); }
  return P;
};

// The squash: one top corner (-X, +Z) crushed, the top sagging, the box leaning.
function deform([x, y, z]) {
  const gx = Math.exp(-((x + 36) ** 2) / (2 * 17 * 17));
  const gz = Math.exp(-((z - 20) ** 2) / (2 * 13 * 13));
  const sq = 0.03 + 0.27 * gx * gz;
  const f = Math.max(0, Math.min(1.2, y / H));
  let y1 = y * (1 - sq);
  y1 -= 0.9 * f * Math.max(0, 1 - (x / W) ** 2) * Math.max(0, 1 - (z / D) ** 2);
  const z1 = z + Math.max(0, z / D) * 1.8 * gx * f;
  const x1 = x - Math.max(0, -x / W) * 1.8 * gz * f + 1.4 * (y1 / H);
  return [x1, y1, z1];
}

export default function make() {
  const pos = [], uvs = [], idx = [];

  function addGrid(P, rect, hint) {
    const nr = P.length - 1, nc = P[0].length - 1;
    const base = pos.length / 3;
    const Q = P.map((row) => row.map(deform));
    for (let j = 0; j <= nr; j++) for (let i = 0; i <= nc; i++) {
      pos.push(...Q[j][i]);
      uvs.push((rect.x + 1.5 + (rect.w - 3) * (i / nc)) / 512, 1 - (rect.y + 1.5 + (rect.h - 3) * (j / nr)) / 512);
    }
    const a = Q[0][0], b = Q[0][1], c = Q[1][0];
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const flip = n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0; // (A,B,C) faces u x v
    for (let j = 0; j < nr; j++) for (let i = 0; i < nc; i++) {
      const A = base + j * (nc + 1) + i, B = A + 1, C = A + nc + 1, Dd = C + 1;
      if (flip) { idx.push(A, C, B, B, C, Dd); } else { idx.push(A, B, C, B, Dd, C); }
    }
  }

  // --- outer skin (printed) ---
  addGrid(grid(4, 6, (s, t) => [lerp(-W, W, s), H, lerp(-D, D, t)]), R.top, [0, 1, 0]);
  addGrid(grid(1, 6, (s, t) => [lerp(-W, W, s), lerp(H, 0, t), D]), R.front, [0, 0, 1]);
  addGrid(grid(1, 6, (s, t) => [lerp(W, -W, s), lerp(H, 0, t), -D]), R.back, [0, 0, -1]);
  addGrid(grid(1, 4, (s, t) => [-W, lerp(H, 0, t), lerp(-D, D, s)]), R.end, [-1, 0, 0]);
  addGrid(grid(1, 2, (s, t) => [lerp(-W, W, s), 0, lerp(-D, D, t)]), R.board, [0, -1, 0]);
  // --- inner skin (plain board) ---
  addGrid(grid(4, 6, (s, t) => [lerp(-W + T, W, s), H - T, lerp(-D + T, D - T, t)]), R.board, [0, -1, 0]);
  addGrid(grid(1, 6, (s, t) => [lerp(-W + T, W, s), lerp(H - T, T, t), D - T]), R.board, [0, 0, -1]);
  addGrid(grid(1, 6, (s, t) => [lerp(W, -W + T, s), lerp(H - T, T, t), -D + T]), R.board, [0, 0, 1]);
  addGrid(grid(1, 4, (s, t) => [-W + T, lerp(H - T, T, t), lerp(-D + T, D - T, s)]), R.board, [1, 0, 0]);
  addGrid(grid(1, 2, (s, t) => [lerp(-W + T, W, s), T, lerp(-D + T, D - T, t)]), R.board, [0, 1, 0]);
  // --- cut edges of the open end ---
  addGrid(grid(1, 1, (s, t) => [W, lerp(H, H - T, t), lerp(-D + T, D - T, s)]), R.rim, [1, 0, 0]);
  addGrid(grid(1, 1, (s, t) => [W, lerp(T, 0, t), lerp(-D + T, D - T, s)]), R.rim, [1, 0, 0]);
  addGrid(grid(1, 1, (s, t) => [W, lerp(H, 0, t), lerp(D - T, D, s)]), R.rim, [1, 0, 0]);
  addGrid(grid(1, 1, (s, t) => [W, lerp(H, 0, t), lerp(-D, -D + T, s)]), R.rim, [1, 0, 0]);

  // --- the tuck flap, hinged on the top edge, sprung up and out, tip curled and twisted ---
  const ang = (deg) => [Math.sin((deg * Math.PI) / 180), -Math.cos((deg * Math.PI) / 180)]; // along the flap
  const d1 = ang(95), d2 = ang(128);
  const rows = [
    [W, H], [W + 13 * d1[0], H + 13 * d1[1]],
    [W + 13 * d1[0] + 13 * d2[0], H + 13 * d1[1] + 13 * d2[1]],
  ];
  const zs = [[D, -D], [D, -D], [D - 6, -D + 3]];
  const lift = [[0, 0], [0, 0], [2.2, 0]];
  const nrm = [[-d1[1], d1[0]], [-(d1[1] + d2[1]) / 2, (d1[0] + d2[0]) / 2], [-d2[1], d2[0]]];
  const flapPts = (off) => grid(2, 1, (s, t) => {
    const j = Math.round(t * 2), i = Math.round(s);
    return [rows[j][0] + nrm[j][0] * off, rows[j][1] + lift[j][i] + nrm[j][1] * off, zs[j][i]];
  });
  const flapHint = [nrm[1][0], nrm[1][1], 0];
  addGrid(flapPts(0), R.flapOut, flapHint);
  addGrid(flapPts(-0.5), R.flapIn, flapHint.map((v) => -v));

  // --- the two dust flaps, folded half way in ---
  const dust = (zHinge, deg, side) => {
    const a = (deg * Math.PI) / 180, len = 12;
    const dir = [Math.cos(a), -side * Math.sin(a)];       // x, z
    const n = [Math.sin(a), side * Math.cos(a)];          // outward face normal, x, z
    const mk = (off) => grid(1, 1, (s, t) => {
      const y = lerp(lerp(1.5, 4, t), lerp(H - 1.5, H - 6, t), s);
      return [W + dir[0] * len * t + n[0] * off, y, zHinge + dir[1] * len * t + n[1] * off];
    });
    addGrid(mk(0), R.dust, [n[0], 0, n[1]]);
    addGrid(mk(-0.4), R.dust, [-n[0], 0, -n[1]]);
  };
  dust(D - T, 62, 1);
  dust(-D + T, 76, -1);

  const geo = new THREE.BufferGeometry();
  const scaled = pos.map((v) => v * 0.001);
  geo.setAttribute("position", new THREE.Float32BufferAttribute(scaled, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.92, metalness: 0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "soap box";
  const group = new THREE.Group();
  group.name = "soap box";
  group.add(mesh);
  return group;
}
