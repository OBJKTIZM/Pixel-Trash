import * as THREE from "three";

// Car tire, 205/55R16, lying flat (axle = Y), as found in a dead tire shop's yard.
// One spun ring: bead -> sidewall bulge -> rounded shoulder -> crown -> mirrored back to the other bead,
// closed by a thin inner liner seen through the hole. Tread, lettering, cracks and the cut are in the maps.

const N = 24; // sides
const W = 1024, CH = 1024; // texture
const WID = 0.205; // section width = height lying flat
// lower half (r, y) from the bead toe outward to the shoulder
const LOW = [
  [0.203, 0.034], // bead toe (hole edge)
  [0.217, 0.021],
  [0.238, 0.008],
  [0.268, 0.001], // widest bulge of the sidewall
  [0.298, 0.014],
  [0.316, 0.046], // shoulder, the tread's outer edge
];
const top = LOW.map(([r, y]) => [r, WID - y]);
const bot = LOW.slice().reverse();
// rings: 0 short liner stub inside the top bead, 1..6 top bead->shoulder, 7..12 bottom shoulder->bead,
// 13 liner stub inside the bottom bead. The ring is open between the beads: no liner across the hole.
const RING = [[0.226, WID - 0.062], ...top, ...bot, [0.226, 0.062]];
const sAt = [0];
for (let k = 1; k < RING.length; k++) {
  sAt.push(sAt[k - 1] + Math.hypot(RING[k][0] - RING[k - 1][0], RING[k][1] - RING[k - 1][1]));
}
const L = sAt[sAt.length - 1];

// ---- damage in the mesh -------------------------------------------------------------
const BUBBLE_COL = 3; // phi 45 deg, front right on the upper sidewall
const CUT_COL = 22; // phi 330 deg, front left
function disp(k, col) {
  k -= 1; // rings 1..6 are the top sidewall (bead..shoulder)
  let dr = 0, dy = 0;
  // bubble: the upper sidewall puffed up
  const bw = col === BUBBLE_COL ? 1 : Math.abs(col - BUBBLE_COL) === 1 ? 0.65 : 0;
  if (bw) {
    if (k === 1) { dy += 0.002 * bw; }
    if (k === 2) { dy += 0.012 * bw; }
    if (k === 3) { dy += 0.021 * bw; dr += 0.003 * bw; }
    if (k === 4) { dy += 0.014 * bw; dr += 0.002 * bw; }
    if (k === 5) { dy += 0.003 * bw; }
  }
  // cut: a notch in the upper sidewall
  const cw = col === CUT_COL ? 1 : Math.abs(col - CUT_COL) === 1 ? 0.3 : 0;
  if (cw) {
    if (k === 3) { dy -= 0.006 * cw; }
    if (k === 2 || k === 4) { dy -= 0.002 * cw; }
  }
  // bald upper shoulder: the tread is worn down on this side
  if (k === 5) dr -= 0.0022;
  if (k === 4) dr -= 0.0008;
  return [dr, dy];
}

function buildGeometry() {
  const pos = [], uv = [], idx = [];
  for (let k = 0; k < RING.length; k++) {
    for (let i = 0; i <= N; i++) {
      const phi = (i * Math.PI * 2) / N;
      const [dr, dy] = disp(k, i % N);
      const r = RING[k][0] + dr, y = RING[k][1] + dy;
      pos.push(r * Math.sin(phi), y, r * Math.cos(phi));
      uv.push(1 - i / N, sAt[k] / L);
    }
  }
  const S = N + 1;
  // a thin dark liner band inside the tread, seen only through the gap between the beads (faces the axis)
  const LINER = [[0.283, 0.030], [0.302, WID / 2], [0.283, WID - 0.030]];
  const base = RING.length;
  for (const [r, y] of LINER) {
    for (let i = 0; i <= N; i++) {
      const phi = (i * Math.PI * 2) / N;
      pos.push(r * Math.sin(phi), y, r * Math.cos(phi));
      uv.push(1 - i / N, 0.985);
    }
  }
  for (let k = 0; k < 2; k++) {
    for (let i = 0; i < N; i++) {
      const a = (base + k) * S + i, b = (base + k + 1) * S + i, c = a + 1, d = b + 1;
      idx.push(a, b, c, c, b, d);
    }
  }
  for (let k = 0; k < RING.length - 1; k++) {
    for (let i = 0; i < N; i++) {
      const a = k * S + i, b = (k + 1) * S + i, c = a + 1, d = b + 1;
      idx.push(a, b, c, c, b, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // close the seams in the normals: column 0 = column N
  const n = g.attributes.normal;
  const v = new THREE.Vector3(), w = new THREE.Vector3();
  const join = (p, q) => {
    v.fromBufferAttribute(n, p); w.fromBufferAttribute(n, q); v.add(w).normalize();
    n.setXYZ(p, v.x, v.y, v.z); n.setXYZ(q, v.x, v.y, v.z);
  };
  for (let k = 0; k < RING.length; k++) join(k * S, k * S + N);
  return g;
}

// ---- texture ------------------------------------------------------------------------
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeMaps() {
  const rng = mulberry32(20261211);
  let v;
  const R = (a, b) => (b === undefined ? rng() * a : a + rng() * (b - a));
  const MX = W / (2 * Math.PI * 0.27); // texture px per metre round the tyre
  const MY = CH / L; // texture px per metre across the section
  const K = MY / MX;
  const sy = (s) => (1 - s / L) * CH;
  const yu = (s) => sy(s) / K; // y in "square" units (1 unit = 1/MX m both ways)
  const uPhi = (deg) => ((360 - deg) / 360) * W; // x for an angle round the tyre
  const mk = () => {
    const c = document.createElement("canvas");
    c.width = W; c.height = CH;
    return [c, c.getContext("2d", { willReadFrequently: true })];
  };
  const [cc, c] = mk(); // colour
  const [hc, h] = mk(); // height
  const gray = (v, a = 1) => `rgba(${v},${v},${v},${a})`;

  const sq = (ctx) => ctx.setTransform(1, 0, 0, K, 0, 0);
  const px = (ctx) => ctx.setTransform(1, 0, 0, 1, 0, 0);

  // zones, in s
  const S0 = sAt[1], sTop0 = 0, sShoulderT = sAt[5], sShoulderB = sAt[8], sBotEnd = sAt[12];
  const tw = sShoulderB - sShoulderT; // tread width incl. shoulders
  const sTread = (f) => sShoulderT + f * tw;

  // ---- base colour -------------------------------------------------------------
  px(c);
  const g = c.createLinearGradient(0, 0, 0, CH);
  const stop = (s, col) => g.addColorStop(Math.min(1, Math.max(0, 1 - s / L)), col);
  stop(L, "#080808"); stop(sBotEnd + 0.012, "#0c0c0c");
  stop(sBotEnd - 0.005, "#141415"); stop(sShoulderB + 0.01, "#161617");
  stop(sShoulderB - 0.01, "#19191a"); stop(sShoulderT + 0.02, "#1b1b1c");
  stop(sShoulderT - 0.015, "#202021"); stop(S0 + 0.03, "#222223"); stop(S0 + 0.005, "#18181a"); stop(S0 - 0.004, "#0c0c0c"); stop(0, "#080808");
  c.fillStyle = g; c.fillRect(0, 0, W, CH);
  px(h); h.fillStyle = gray(128); h.fillRect(0, 0, W, CH);

  // blotch helper (wraps round the seam)
  const blot = (ctx, x, y, rx, ry, rgb, a) => {
    for (const dx of [-W, 0, W]) {
      if (x + dx + rx < 0 || x + dx - rx > W) continue;
      ctx.save();
      ctx.translate(x + dx, y); ctx.scale(rx, ry);
      const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, 1, 0, 6.2832); ctx.fill();
      ctx.restore();
    }
  };

  sq(c);
  // 1 faded: chalky bloom where the sun hits (upper sidewall, shoulder, crown), dust on the top face
  for (let i = 0; i < 90; i++) {
    const s = R(S0, sTread(0.7));
    blot(c, R(W), yu(s), R(30, 110), R(10, 40), "150,150,148", R(0.04, 0.10));
  }
  for (let i = 0; i < 60; i++) {
    blot(c, R(W), yu(R(S0, sTread(0.5))), R(40, 140), R(14, 50), "150,150,148", R(0.02, 0.05));
  }
  // darker patches of old dirt
  for (let i = 0; i < 50; i++) {
    blot(c, R(W), yu(R(0, L)), R(30, 100), R(8, 30), "6,5,5", R(0.2, 0.5));
  }
  // 3 mud low down: lower tread, underside, round the lower bead
  for (let i = 0; i < 80; i++) {
    const s = R(sTread(0.62), sBotEnd);
    blot(c, R(W), yu(s), R(20, 90), R(8, 26), "50,45,40", R(0.10, 0.26));
  }
  // dried mud splashes up the lower shoulder
  for (let i = 0; i < 40; i++) {
    blot(c, R(W), yu(R(sTread(0.8), sAt[10])), R(30, 110), R(10, 24), "58,52,46", R(0.08, 0.2));
  }
  // liner
  for (let i = 0; i < 40; i++) {
    blot(c, R(W), yu(R(sBotEnd, L)), R(30, 120), R(14, 40), "36,36,38", R(0.05, 0.14));
  }

  // ---- height: tread --------------------------------------------------------------------
  sq(h);
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const wearAt = (f) => 0.08 + 0.92 * smooth(0.28, 0.72, f); // upper (small f) side is bald
  // worn, smooth surface noise
  const gv = (v) => gray(Math.round(v));
  const grooves = [0.265, 0.425, 0.575, 0.735];
  const gw = 0.0078; // m
  for (let gi = 0; gi < grooves.length; gi++) {
    const f = grooves[gi];
    const w = wearAt(f);
    const sc = sTread(f);
    const y0 = yu(sc + gw / 2), y1 = yu(sc - gw / 2);
    // groove, drawn in short pieces so its edges wander a little
    for (let x = 0; x < W; x += 4) {
      const wob = Math.sin(x * 0.05 + gi * 2) * 0.4 + R(-0.3, 0.3);
      h.fillStyle = gv(128 - 95 * w);
      h.fillRect(x, y0 + wob, 4.5, y1 - y0 + 0.4);
    }
  }
  // ribs between the grooves, with slanted slots and sipes
  const edges = [0.0, 0.265, 0.425, 0.575, 0.735, 1.0];
  const pitchBase = W / 58;
  for (let ri = 0; ri < 5; ri++) {
    const fa = edges[ri] + (ri === 0 ? 0 : gw / 2 / tw), fb = edges[ri + 1] - (ri === 4 ? 0 : gw / 2 / tw);
    const fc = (fa + fb) / 2;
    const w = wearAt(fc);
    const shoulder = ri === 0 || ri === 4;
    const yA = yu(sTread(fa)), yB = yu(sTread(fb));
    const slant = (ri < 2 ? 1 : -1) * (shoulder ? 7 : 5);
    for (let x0 = R(pitchBase); x0 < W + 20; x0 += pitchBase * R(0.85, 1.2)) {
      h.strokeStyle = gv(128 - (shoulder ? 86 : 52) * w);
      h.lineWidth = shoulder ? 3.4 : 1.5;
      h.beginPath(); h.moveTo(x0, yA); h.lineTo(x0 + slant, yB); h.stroke();
      if (x0 > W - 20) { h.beginPath(); h.moveTo(x0 - W, yA); h.lineTo(x0 - W + slant, yB); h.stroke(); }
    }
    // shoulder blocks: a step cut into the outer edge of the shoulder ribs
    if (shoulder) {
      h.fillStyle = gv(128 - 18 * w);
      for (let x0 = 0; x0 < W; x0 += pitchBase * 2) {
        h.fillRect(x0, ri === 0 ? yA : yB - 5, pitchBase * 0.9, 5);
      }
    }
  }
  // the bald side: worn shiny and smooth, only faint ghosts of the pattern remain
  // cracks in the bottom of the grooves (colour + height later)

  // ---- height: sidewalls ----------------------------------------------------------------
  // rim guard ridges near the bead and fine ribs
  const ridge = (s, hh, lw) => {
    h.strokeStyle = gv(128 + hh); h.lineWidth = lw;
    h.beginPath(); h.moveTo(0, yu(s)); h.lineTo(W, yu(s)); h.stroke();
  };
  ridge(S0 + 0.023, 14, 1.3); ridge(S0 + 0.030, 12, 1.3); ridge(S0 + 0.036, 12, 2.2);
  ridge(sAt[12] - 0.023, 14, 1.3); ridge(sAt[12] - 0.03, 12, 1.3);
  // sidewall edge rings under the shoulder
  ridge(sAt[5] - 0.006, 14, 1.2); ridge(sAt[8] + 0.006, 14, 1.2);

  // moulded lettering
  const sBrand = sAt[4] + 0.012;
  const text = (str, deg, s, size, font, spacing, hgt, sx = 1, bold = 0) => {
    for (const ctx of [h, c]) {
      sq(ctx);
      ctx.translate(uPhi(deg), yu(s)); ctx.scale(sx, 1);
      ctx.font = `${font} ${size}px Impact, "Arial Black", "Helvetica Neue", Arial, sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.letterSpacing = `${spacing}px`;
      ctx.lineJoin = "round";
    }
    h.fillStyle = gv(128 + hgt); h.strokeStyle = gv(128 + hgt); h.lineWidth = bold;
    if (bold) h.strokeText(str, 0, 0);
    h.fillText(str, 0, 0);
    // the letters are the rubber's own colour, a hair paler, with a grey-white dust line round their edges
    if (bold) { c.strokeStyle = "rgba(150,150,148,0.30)"; c.lineWidth = bold + 0.8; c.strokeText(str, 0, 0); }
    c.fillStyle = "rgba(48,48,50,0.9)";
    c.fillText(str, 0, 0);
    px(h); px(c);
  };
  text("VANTREX", 180, sBrand, 27, "bold", 3, 125, 1.55, 1.3);
  text("ALL-SEASON RADIAL", 180, sBrand - 0.032, 11, "bold", 2, 95, 1.2, 0.4);
  text("TOURING PLUS", 180, sBrand + 0.034, 9, "bold", 3, 90, 1.2, 0.3);
  text("205/55R16 91H", 250, sBrand - 0.004, 14, "bold", 1, 100, 1.2, 0.5);
  text("TUBELESS  M+S", 250, sBrand - 0.022, 8, "bold", 2, 75);
  text("TREADWEAR 420  A  B", 250, sBrand + 0.020, 7, "bold", 1, 75);
  // a small moulded arrow and an indicator triangle at the shoulder
  sq(h);
  h.fillStyle = gv(128 + 50);
  const tri = (x, y, s) => { h.beginPath(); h.moveTo(x, y - s * 0.9); h.lineTo(x - s * 0.55, y + s * 0.5); h.lineTo(x + s * 0.55, y + s * 0.5); h.closePath(); h.fill(); };
  tri(uPhi(120), yu(sAt[5] - 0.012), 7); tri(uPhi(240), yu(sAt[5] - 0.012), 7); tri(uPhi(0.1), yu(sAt[5] - 0.012), 7);
  px(h);

  // ---- bubble -----------------------------------------------------------------------------
  {
    const bx = uPhi(45), by = yu(sAt[4]);
    sq(h);
    for (const [rad, add] of [[56, 20], [38, 20], [22, 14]]) blot(h, bx, by, rad, rad, "255,255,255", add / 255 * 1.0);
    sq(c);
    blot(c, bx, by, 44, 44, "92,86,78", 0.28);
    blot(c, bx, by, 24, 24, "70,66,60", 0.25);
    // stretched rubber: radial hairline cracks and a pale stressed rim
    c.lineWidth = 0.5;
    for (let i = 0; i < 40; i++) {
      const a = R(6.28), r0 = R(8, 22), r1 = r0 + R(8, 22);
      c.strokeStyle = `rgba(0,0,0,${R(0.35, 0.7)})`;
      c.beginPath(); c.moveTo(bx + Math.cos(a) * r0, by + Math.sin(a) * r0);
      c.lineTo(bx + Math.cos(a + R(-0.2, 0.2)) * r1, by + Math.sin(a + R(-0.2, 0.2)) * r1); c.stroke();
    }
    px(c); px(h);
  }

  // ---- cut with cords -----------------------------------------------------------------
  {
    const cx = uPhi(330), cy = yu(sAt[4] + 0.002);
    const half = 40, hw = 6.4;
    const lens = (ctx, hwid, tilt) => {
      ctx.beginPath();
      ctx.moveTo(cx - half, cy + tilt);
      ctx.quadraticCurveTo(cx, cy - hwid * 2 - tilt, cx + half, cy - tilt);
      ctx.quadraticCurveTo(cx, cy + hwid * 2 + tilt, cx - half, cy + tilt);
      ctx.closePath();
    };
    sq(h);
    h.fillStyle = gv(190); lens(h, hw + 1.6, 1); h.fill(); // torn lips stand a little proud
    h.fillStyle = gv(36); lens(h, hw, 1); h.fill();
    sq(c);
    c.fillStyle = "rgba(120,112,100,0.55)"; lens(c, hw + 1.8, 1); c.fill(); // pale torn lips
    c.fillStyle = "#050404"; lens(c, hw, 1); c.fill();
    // cords: steel wires and rotted fabric, running along the cut
    h.save(); c.save();
    h.beginPath(); lens(h, hw - 0.5, 1); h.clip();
    c.beginPath(); lens(c, hw - 0.5, 1); c.clip();
    for (let i = 0; i < 16; i++) {
      const yy = cy + R(-hw * 0.9, hw * 0.9);
      const x0 = cx - half + R(0, 18), x1 = cx + half - R(0, 18);
      const rustc = rng() < 0.45;
      c.strokeStyle = rustc ? `rgba(${R(78, 105)},${R(50, 62)},${R(34, 42)},0.9)` : `rgba(${R(130, 175)},${R(125, 160)},${R(110, 140)},0.85)`;
      c.lineWidth = R(0.5, 0.9);
      c.beginPath(); c.moveTo(x0, yy); c.lineTo(x1, yy + R(-0.6, 0.6)); c.stroke();
      h.strokeStyle = gv(R(150, 200)); h.lineWidth = 0.9;
      h.beginPath(); h.moveTo(x0, yy); h.lineTo(x1, yy); h.stroke();
    }
    // fabric fluff
    for (let i = 0; i < 90; i++) {
      c.fillStyle = `rgba(${R(120, 170)},${R(105, 140)},${R(80, 110)},${R(0.25, 0.6)})`;
      c.fillRect(cx + R(-half, half), cy + R(-hw, hw), R(1, 3), 0.5);
    }
    h.restore(); c.restore();
    // rust bleeding out of the lips and dust in the cut
    for (let i = 0; i < 30; i++) blot(c, cx + R(-half, half), cy + R(-hw, hw + 6), R(2, 7), R(1.5, 5), "90,56,34", R(0.12, 0.3));
    for (let i = 0; i < 20; i++) blot(c, cx + R(-half, half), cy + R(-2, hw * 1.7), R(3, 8), R(2, 4), "140,128,108", R(0.1, 0.18));
    // radial tears at the ends
    c.strokeStyle = "rgba(0,0,0,0.7)"; c.lineWidth = 0.6;
    h.strokeStyle = gv(70); h.lineWidth = 0.8;
    for (const sgn of [-1, 1]) for (let i = 0; i < 4; i++) {
      const a = R(-0.8, 0.8), l = R(5, 12);
      for (const ctx of [c, h]) { ctx.beginPath(); ctx.moveTo(cx + sgn * (half - 2), cy); ctx.lineTo(cx + sgn * (half - 2 + Math.cos(a) * l), cy + Math.sin(a) * l); ctx.stroke(); }
    }
    px(c); px(h);
  }

  // ---- crazing cracks: fine cracks running round the sidewalls, and in the groove bottoms --------
  const skip = (x, y) => (Math.abs(x - uPhi(180)) < 125 && Math.abs(y - yu(sBrand)) < 0.045 * MX) || (Math.abs(x - uPhi(250)) < 62 && Math.abs(y - yu(sBrand)) < 0.035 * MX);
  const crack = (x, y, len, jit, dark, lift) => {
    if (skip(x, y) || skip(x + len, y)) return;
    const pts = [[x, y]];
    let cx = x, cy = y;
    while (cx < x + len) {
      cx += R(2, 6); cy += R(-jit, jit);
      pts.push([cx, cy]);
    }
    for (const ctx of [c, h]) {
      ctx.beginPath();
      pts.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)));
      if (ctx === c) { ctx.strokeStyle = `rgba(0,0,0,${dark})`; ctx.lineWidth = 0.55; }
      else { ctx.strokeStyle = gv(128 - 24 * dark); ctx.lineWidth = 0.6; }
      ctx.stroke();
    }
    // dust caught on the lower lip
    c.beginPath();
    pts.forEach(([a, b], i) => (i ? c.lineTo(a, b + 0.7) : c.moveTo(a, b + 0.7)));
    c.strokeStyle = `rgba(100,100,98,${lift * 0.3})`; c.lineWidth = 0.4; c.stroke();
    // branch
    if (rng() < 0.4 && pts.length > 3) {
      const [bx0, by0] = pts[Math.floor(pts.length / 2)];
      const ex = bx0 + R(2, 6), ey = by0 + R(-2.5, 2.5);
      for (const ctx of [c, h]) { ctx.beginPath(); ctx.moveTo(bx0, by0); ctx.lineTo(ex, ey); ctx.stroke(); }
    }
  };
  sq(c); sq(h);
  for (let i = 0; i < 900; i++) { // upper sidewall, worst: short fine rings
    crack(R(-30, W), yu(R(S0 + 0.006, sAt[5])), R(6, 30), 0.7, R(0.45, 0.85), 0.14);
  }
  for (let i = 0; i < 380; i++) { // lower sidewall
    crack(R(-30, W), yu(R(sAt[8], sAt[12] - 0.005)), R(6, 26), 0.7, R(0.4, 0.7), 0.12);
  }
  for (let i = 0; i < 140; i++) { // crown, fine
    crack(R(-30, W), yu(R(sTread(0.1), sTread(0.9))), R(6, 22), 0.6, R(0.3, 0.6), 0.1);
  }
  for (const f of grooves) for (let i = 0; i < 26; i++) { // in the groove bottoms
    crack(R(-30, W), yu(sTread(f) + R(-0.002, 0.002)), R(8, 30), 0.4, R(0.6, 0.9), 0.1);
  }
  px(c); px(h);

  // ---- pixel pass: grain, dust in the low places, dust on raised edges, normal map -----------
  const ci = c.getImageData(0, 0, W, CH);
  const hi = h.getImageData(0, 0, W, CH);
  const cd = ci.data, hd = hi.data;
  const n = W * CH;
  const H0 = new Float32Array(n);
  for (let i = 0; i < n; i++) H0[i] = hd[i * 4];
  // fine grain in the height: tooth in the rubber, finer in the worn side
  for (let y = 0; y < CH; y++) {
    const s = (1 - y / CH) * L;
    const inTread = s > sShoulderT && s < sShoulderB;
    const f = (s - sShoulderT) / tw;
    const amp = inTread ? 5 * (0.3 + 0.7 * smooth(0.3, 0.7, f)) : 4;
    for (let x = 0; x < W; x++) H0[y * W + x] += (rng() - 0.5) * amp;
  }
  // blur 3x3
  const HB = new Float32Array(n);
  for (let y = 0; y < CH; y++) {
    const ym = Math.max(0, y - 1) * W, y0 = y * W, yp = Math.min(CH - 1, y + 1) * W;
    for (let x = 0; x < W; x++) {
      const xm = (x + W - 1) % W, xp = (x + 1) % W;
      HB[y0 + x] = (H0[ym + xm] + H0[ym + x] + H0[ym + xp] + H0[y0 + xm] + 4 * H0[y0 + x] + H0[y0 + xp] + H0[yp + xm] + H0[yp + x] + H0[yp + xp]) / 12;
    }
  }
  // normal map from the blurred height
  const nc = document.createElement("canvas"); nc.width = W; nc.height = CH;
  const nctx = nc.getContext("2d");
  const nim = nctx.createImageData(W, CH);
  const nd = nim.data;
  const STR = 3.2;
  const G = new Float32Array(n);
  for (let y = 0; y < CH; y++) {
    const ym = Math.max(0, y - 1) * W, y0 = y * W, yp = Math.min(CH - 1, y + 1) * W;
    for (let x = 0; x < W; x++) {
      const xm = (x + W - 1) % W, xp = (x + 1) % W;
      const dx = (HB[y0 + xm] - HB[y0 + xp]) / 255 * STR;
      const dy = (HB[yp + x] - HB[ym + x]) / 255 * STR;
      const l = Math.hypot(dx, dy, 1);
      const o = (y0 + x) * 4;
      nd[o] = (dx / l * 0.5 + 0.5) * 255;
      nd[o + 1] = (dy / l * 0.5 + 0.5) * 255;
      nd[o + 2] = (1 / l * 0.5 + 0.5) * 255;
      nd[o + 3] = 255;
      G[y0 + x] = Math.min(1, Math.hypot(dx, dy) * 0.9);
    }
  }
  nctx.putImageData(nim, 0, 0);

  // colour: dust in sunk places, bright dust on raised edges, grain
  for (let y = 0; y < CH; y++) {
    const s = (1 - y / CH) * L;
    const lowDown = smooth(sTread(0.55), sTread(0.95), s > sShoulderT && s < sShoulderB ? s : sShoulderB * 2) ;
    const inTread = s > sShoulderT && s < sShoulderB;
    const f = (s - sShoulderT) / tw;
    const mudy = inTread ? smooth(0.5, 0.95, f) : 0;
    for (let x = 0; x < W; x++) {
      const i = y * W + x, o = i * 4;
      let r = cd[o], gg = cd[o + 1], b = cd[o + 2];
      const sunk = Math.max(0, (122 - HB[i]) / 70);
      if (sunk > 0) {
        // groove bottoms go near black, with only a little grey dust settled in them
        const k = Math.min(1, sunk * 1.1);
        r += (5 - r) * k * 0.7; gg += (5 - gg) * k * 0.7; b += (6 - b) * k * 0.7;
        const a = Math.min(0.3, sunk * 0.3) * (0.3 + 0.9 * rng());
        const dv = 78 - 14 * mudy;
        r += (dv + 2 - r) * a; gg += (dv - gg) * a; b += (dv - 3 * mudy - b) * a;
      }
      const e = G[i];
      if (e > 0.14) {
        const a = Math.min(0.24, e * 0.34);
        r += (132 - r) * a; gg += (132 - gg) * a; b += (130 - b) * a;
      }
      // grain: thousands of specks, light and dark
      const t = (rng() - 0.5) * 18;
      cd[o] = Math.max(0, Math.min(255, r + t));
      cd[o + 1] = Math.max(0, Math.min(255, gg + t * 0.95));
      cd[o + 2] = Math.max(0, Math.min(255, b + t * 0.9));
    }
  }
  c.putImageData(ci, 0, 0);

  // ---- over-grain, worn edges, scratches, stains (colour only) -----------------------------
  px(c);
  for (let i = 0; i < 26000; i++) {
    const x = R(W), y = R(CH), sz = R(1, 3.6);
    const light = rng() < 0.5;
    c.fillStyle = light ? `rgba(${(v = R(80, 130))},${v},${v},${R(0.05, 0.2)})` : `rgba(0,0,0,${R(0.08, 0.3)})`;
    c.fillRect(x, y, sz, sz * R(0.6, 1));
  }
  sq(c);
  // worn edges: the bead lips, the shoulder lines and the guard ridges rubbed to grey in broken bands
  const wornBand = (s, thick, alpha, rgb) => {
    for (let x = 0; x < W; x += 2) {
      if (rng() < 0.25) continue;
      const t = thick * (0.4 + rng());
      c.fillStyle = `rgba(${rgb},${alpha * R(0.4, 1)})`;
      c.fillRect(x, yu(s) - t / 2, R(2, 8), t);
    }
  };
  wornBand(S0 + 0.004, 2.4, 0.5, "96,94,90"); wornBand(sBotEnd - 0.004, 2.4, 0.4, "86,80,72");
  wornBand(S0 + 0.023, 1.2, 0.22, "104,102,98"); wornBand(S0 + 0.03, 1.2, 0.18, "104,102,98");
  wornBand(S0 + 0.036, 1.8, 0.18, "104,102,98");
  wornBand(sAt[5] - 0.003, 1.6, 0.34, "100,94,84"); wornBand(sAt[8] + 0.003, 1.6, 0.3, "90,84,76");
  // the bald side: a smooth, slightly lifted grey sheen where the pattern is gone
  for (let i = 0; i < 70; i++) blot(c, R(W), yu(sTread(R(0.05, 0.38))), R(30, 90), R(5, 12), "110,110,108", R(0.04, 0.10));
  // wear streaks round the tread
  for (let i = 0; i < 40; i++) {
    c.strokeStyle = `rgba(${(v = R(70, 110))},${v},${v},${R(0.05, 0.14)})`;
    c.lineWidth = R(0.5, 1.6);
    const y = yu(sTread(R(0.03, 0.97)));
    const x = R(W);
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + R(10, 50), y + R(-0.8, 0.8)); c.stroke();
  }
  // scratches and scuffs, most low down and on the underside
  for (let i = 0; i < 260; i++) {
    const low = rng() < 0.7;
    const s = low ? R(sTread(0.5), sBotEnd) : R(S0, sTread(0.5));
    const x = R(W), a = R(-0.7, 0.7), l = R(5, 40);
    c.strokeStyle = rng() < 0.7 ? `rgba(${(v = R(90, 130))},${v},${v},${R(0.12, 0.3)})` : `rgba(0,0,0,${R(0.2, 0.5)})`;
    c.lineWidth = R(0.3, 0.8);
    c.beginPath(); c.moveTo(x, yu(s)); c.lineTo(x + Math.cos(a) * l, yu(s) + Math.sin(a) * l / 1.5); c.stroke();
  }
  // rust at the exposed bead wire and the cords: the brown stain bleeding out of the cut
  {
    const cx = uPhi(330), cy = yu(sAt[4] + 0.002);
    for (let i = 0; i < 18; i++) {
      const x = cx + R(-30, 30), y0 = cy + R(4, 8);
      c.strokeStyle = `rgba(${R(80, 110)},${R(48, 62)},${R(28, 36)},${R(0.08, 0.22)})`;
      c.lineWidth = R(0.6, 2);
      c.beginPath(); c.moveTo(x, y0); c.lineTo(x + R(-1, 2), y0 + R(6, 24)); c.stroke();
    }
  }
  // bubble: pale sun-bleached skin on top of the bulge
  blot(c, uPhi(45), yu(sAt[4] + 0.006), 26, 20, "140,140,138", 0.14);
  // dust that settled on the top face, heavy on the flat upper sidewall and the crown
  for (let i = 0; i < 140; i++) {
    blot(c, R(W), yu(R(S0, sTread(0.45))), R(14, 60), R(3, 12), "150,150,148", R(0.03, 0.07));
  }
  px(c);

  const colTex = new THREE.CanvasTexture(cc);
  colTex.colorSpace = THREE.SRGBColorSpace;
  colTex.wrapS = THREE.RepeatWrapping; colTex.wrapT = THREE.ClampToEdgeWrapping;
  colTex.anisotropy = 8;
  const nTex = new THREE.CanvasTexture(nc);
  nTex.colorSpace = THREE.NoColorSpace;
  nTex.wrapS = THREE.RepeatWrapping; nTex.wrapT = THREE.ClampToEdgeWrapping;
  nTex.anisotropy = 8;
  return { colTex, nTex };
}

export default function make() {
  const group = new THREE.Group();
  group.name = "car-tire";
  const { colTex, nTex } = makeMaps();
  const mat = new THREE.MeshStandardMaterial({
    map: colTex,
    normalMap: nTex,
    normalScale: new THREE.Vector2(1, 1),
    roughness: 0.94,
    metalness: 0,
  });
  const mesh = new THREE.Mesh(buildGeometry(), mat);
  mesh.name = "tire";
  group.add(mesh);
  return group;
}
