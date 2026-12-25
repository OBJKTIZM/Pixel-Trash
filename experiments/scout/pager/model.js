import * as THREE from "three";

// A belt pager lying on its clip. Millimetres while building, metres on output.
// Front +Z is the pager's lower edge (the empty battery bay); its top edge, with
// the window, is at -Z, so the print reads from the front.

const HW = 37.5, HD = 26;           // half width, half depth
const Y0 = 4, YS = 17.6, Y1 = 20;   // underside, top of side wall, top face
const R = 7, CH = 2.4;              // corner radius, top chamfer
const SIZE = 256;
const S = 2.8;                      // top face, px per mm
const ROW_A = 148, ROW_B = 186;     // side strips in the atlas
const CHPX = 7.2;

// outline of the case seen from above, 12 points
const OUT = [];
for (const [sx, sz, a0] of [[-1, 1, 180], [1, 1, 90], [1, -1, 0], [-1, -1, -90]]) {
  for (let i = 0; i < 3; i++) {
    const a = (a0 - i * 45) * Math.PI / 180;
    OUT.push({ c: Math.cos(a), s: Math.sin(a), cx: sx * (HW - R), cz: sz * (HD - R) });
  }
}
const at = (i, r, y) => { const p = OUT[i % 12]; return [p.cx + p.c * r, y, p.cz + p.s * r]; };
const RUN = [0];
for (let i = 1; i <= 12; i++) {
  const a = at(i - 1, R, 0), b = at(i, R, 0);
  RUN.push(RUN[i - 1] + Math.hypot(b[0] - a[0], b[2] - a[2]));
}
const HALF = RUN[6];
const K = SIZE / HALF;              // side strips, px per mm

// the battery bay: a round-ended mouth in the front wall
const BX = 24, BY = 10.5, BR = 5.1, DEPTH = 9;
const MOUTH = [];
for (let i = 0; i <= 4; i++) { const a = (-90 + i * 45) * Math.PI / 180; MOUTH.push([BX - BR + Math.cos(a) * BR, BY + Math.sin(a) * BR, -Math.cos(a), -Math.sin(a)]); }
for (let i = 0; i <= 4; i++) { const a = (90 + i * 45) * Math.PI / 180; MOUTH.push([-BX + BR + Math.cos(a) * BR, BY + Math.sin(a) * BR, -Math.cos(a), -Math.sin(a)]); }

function builder() {
  const pos = [], nor = [], uv = [];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  function tri(v0, v1, v2) {
    const e = sub(v1.p, v0.p), f = sub(v2.p, v0.p);
    const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    const d = [0, 1, 2].reduce((t, k) => t + n[k] * (v0.n[k] + v1.n[k] + v2.n[k]), 0);
    for (const v of d < 0 ? [v0, v2, v1] : [v0, v1, v2]) {
      pos.push(v.p[0] / 1000, v.p[1] / 1000, v.p[2] / 1000);
      const l = Math.hypot(...v.n);
      nor.push(v.n[0] / l, v.n[1] / l, v.n[2] / l);
      uv.push(v.t[0] / SIZE, 1 - v.t[1] / SIZE);
    }
  }
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  function geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return g;
  }
  return { tri, quad, geo };
}

function body() {
  const b = builder();
  const sidePy = (row, y) => row + CHPX + (YS - y) * K;
  for (let i = 0; i < 12; i++) {
    const j = i + 1, row = i < 6 ? ROW_A : ROW_B, base = i < 6 ? 0 : HALF;
    const u0 = (RUN[i] - base) * K, u1 = (RUN[j] - base) * K;
    const p0 = OUT[i], p1 = OUT[j % 12];
    const n0 = [p0.c, 0, p0.s], n1 = [p1.c, 0, p1.s];
    if (i !== 2) { // the front wall is built with the bay
      b.quad(
        { p: at(i, R, Y0), n: n0, t: [u0, sidePy(row, Y0)] },
        { p: at(j, R, Y0), n: n1, t: [u1, sidePy(row, Y0)] },
        { p: at(j, R, YS), n: n1, t: [u1, sidePy(row, YS)] },
        { p: at(i, R, YS), n: n0, t: [u0, sidePy(row, YS)] });
    }
    const m0 = [p0.c, 1, p0.s], m1 = [p1.c, 1, p1.s];
    b.quad(
      { p: at(i, R, YS), n: m0, t: [u0, row + CHPX] },
      { p: at(j, R, YS), n: m1, t: [u1, row + CHPX] },
      { p: at(j, R - CH, Y1), n: m1, t: [u1, row + 0.3] },
      { p: at(i, R - CH, Y1), n: m0, t: [u0, row + 0.3] });
  }
  // top and underside
  for (const top of [true, false]) {
    const ring = OUT.map((_, i) => at(i, top ? R - CH : R, top ? Y1 : Y0));
    const tris = THREE.ShapeUtils.triangulateShape(ring.map(p => new THREE.Vector2(p[0], p[2])), []);
    for (const t of tris) {
      b.tri(...t.map(k => {
        const p = ring[k];
        return { p, n: [0, top ? 1 : -1, 0], t: top ? [(p[0] + HW) * S, (p[2] + HD) * S] : [212 + (p[2] + HD) * 0.84, (p[0] + HW) * 0.84] };
      }));
    }
  }
  // front wall with the bay cut in it (outline points 2 and 3 are its ends)
  const face = [[-HW + R, Y0], [HW - R, Y0], [HW - R, YS], [-HW + R, YS]];
  const all = face.concat(MOUTH.map(m => [m[0], m[1]]));
  const tris = THREE.ShapeUtils.triangulateShape(face.map(p => new THREE.Vector2(...p)), [MOUTH.map(m => new THREE.Vector2(m[0], m[1]))]);
  for (const t of tris) {
    b.tri(...t.map(k => {
      const [x, y] = all[k];
      return { p: [x, y, HD], n: [0, 0, 1], t: [(RUN[2] + x + HW - R) * K, sidePy(ROW_A, y)] };
    }));
  }
  // bay walls slope in to a flat floor
  const FX = 19, FB = 7.6, FT = 13.4, zf = HD - DEPTH;
  const floor = [[FX, FB], [FX, FT], [-FX, FT], [-FX, FB]];
  const len = [0];
  for (let i = 1; i <= 10; i++) { const a = MOUTH[i - 1], c = MOUTH[i % 10]; len.push(len[i - 1] + Math.hypot(c[0] - a[0], c[1] - a[1])); }
  const wu = i => len[i] / len[10] * 200;
  const mv = i => { const m = MOUTH[i % 10]; return { p: [m[0], m[1], HD], n: [m[2], m[3], 0.45], t: [wu(i), 224.3] }; };
  const fv = (k, i) => ({ p: [floor[k][0], floor[k][1], zf], n: [MOUTH[i % 10][2], MOUTH[i % 10][3], 0.9], t: [wu(i), 239.5] });
  // which floor corner each mouth point runs to
  const own = [0, 0, 0, 1, 1, 2, 2, 2, 3, 3];
  for (let i = 0; i < 10; i++) {
    const j = (i + 1) % 10, a = own[i], c = own[j];
    b.tri(mv(i), mv(i + 1), fv(a, i));
    if (a !== c) b.tri(mv(i + 1), fv(c, i + 1), fv(a, i));
  }
  const ft = k => ({ p: [floor[k][0], floor[k][1], zf], n: [0, 0, 1], t: [(floor[k][0] + FX) / (2 * FX) * 200, 241 + (FT - floor[k][1]) / (FT - FB) * 15] });
  b.quad(ft(0), ft(1), ft(2), ft(3));
  return b.geo();
}

// spring clip: a hinge block at the top end and a strap with a turned-up lip
function clip() {
  const b = builder(), W = 15;
  const pr = [[-26, 4], [-25, 0], [17, 0], [23.5, 3], [17.5, 1.8], [-19, 1.8], [-19, 4]]; // z, y
  const uvz = (x, v) => [212 + (x + W) / (2 * W) * 44, 66 + v * 1.45]; // v: mm along the strap
  const uvs = (y, z) => [213 + y * 2, 72 + (z + 26) * 1.45];
  let run = 0;
  for (let i = 0; i < pr.length - 1; i++) {
    const [z0, y0] = pr[i], [z1, y1] = pr[i + 1];
    const n = [0, -(z1 - z0), (y1 - y0)];
    // underside runs on from the hinge; the faces above sit under the body
    const s0 = i < 3 ? run : z0 + 26, s1 = i < 3 ? (run += Math.hypot(z1 - z0, y1 - y0)) : z1 + 26;
    const v = (x, z, y, t) => ({ p: [x, y, z], n, t: uvz(x, t) });
    b.quad(v(-W, z0, y0, s0), v(W, z0, y0, s0), v(W, z1, y1, s1), v(-W, z1, y1, s1));
  }
  const tris = THREE.ShapeUtils.triangulateShape(pr.map(p => new THREE.Vector2(...p)), []);
  for (const sx of [-1, 1]) {
    for (const t of tris) b.tri(...t.map(k => ({ p: [sx * W, pr[k][1], pr[k][0]], n: [sx, 0, 0], t: uvs(pr[k][1], pr[k][0]) })));
  }
  return b.geo();
}

// ---------------------------------------------------------------- paint

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = SIZE;
  const g = cv.getContext("2d", { willReadFrequently: true });
  let seed = 7;
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const lattice = Array.from({ length: 4096 }, rnd);
  const noise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const h = (i, j) => lattice[((i & 63) + (j & 63) * 64)];
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    return (h(xi, yi) * (1 - sx) + h(xi + 1, yi) * sx) * (1 - sy) + (h(xi, yi + 1) * (1 - sx) + h(xi + 1, yi + 1) * sx) * sy;
  };
  // a soft spot made of flat discs: canvas gradients dither, and many stacked ones show a grid
  const dab = (x, y, r, rgb, a) => {
    g.fillStyle = `rgba(${rgb},${a * 0.36})`;
    for (const k of [0.9, 0.64, 0.38]) { g.beginPath(); g.arc(x, y, r * k, 0, Math.PI * 2); g.fill(); }
  };
  const box = (x, y, w, h, r, fill) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); };
  const WEAR = "124,122,117", DIRT = "112,94,70";

  // black plastic: soft unevenness, then fine grain
  g.fillStyle = "rgb(35,34,33)";
  g.fillRect(0, 0, SIZE, SIZE);
  const img = g.getImageData(0, 0, SIZE, SIZE), d = img.data;
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const i = (y * SIZE + x) * 4;
    const soft = (noise(x / 34, y / 34) - 0.5) * 11 + (noise(x / 13 + 9, y / 13) - 0.5) * 4;
    const grain = (rnd() - 0.5) * 7 + (noise((x + y * 0.43) / 2.1, (y - x * 0.43) / 2.1 + 31) - 0.5) * 5;
    const brown = Math.max(0, noise(x / 48 + 20, y / 48 + 5) - 0.4) * 11; // dulled, greyed plastic
    d[i] += soft + grain + brown; d[i + 1] += soft + grain + brown * 0.75; d[i + 2] += soft + grain + brown * 0.3;
  }
  g.putImageData(img, 0, 0);

  // ---- top face
  const X = mm => (mm + HW) * S, Z = mm => (mm + HD) * S;

  // window
  box(X(-30), Z(-20.6), 60 * S, 14.4 * S, 7, "rgb(96,92,86)");
  box(X(-30), Z(-20.6), 60 * S, 13.9 * S, 7, "rgb(17,17,17)");
  const gx = X(-27.6), gy = Z(-18.7), gw = 55.2 * S, gh = 10.6 * S;
  box(gx, gy, gw, gh, 3, "rgb(43,58,48)");
  g.save();
  g.beginPath(); g.roundRect(gx, gy, gw, gh, 3); g.clip();
  const haze = g.createLinearGradient(0, gy, 0, gy + gh);
  haze.addColorStop(0, "rgba(20,26,22,0.45)");
  haze.addColorStop(0.3, "rgba(100,108,92,0.02)");
  haze.addColorStop(1, "rgba(124,120,98,0.55)");
  g.fillStyle = haze;
  g.fillRect(gx, gy, gw, gh);
  for (let i = 0; i < 260; i++) {
    const x = gx + rnd() * gw, y = gy + gh - Math.pow(rnd(), 2.6) * gh * 0.8;
    dab(x, y, 1.2 + rnd() * 2.6, "150,144,120", 0.08 + rnd() * 0.1);
  }
  // crack across the right end: starts at the top edge and thins to nothing
  const hair = (pts, w0, a) => {
    for (let i = 1; i < pts.length; i++) {
      const t = (i - 1) / (pts.length - 1);
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      g.lineCap = "round";
      g.strokeStyle = `rgba(8,12,9,${a * 0.8 * (1 - t * 0.5)})`;
      g.lineWidth = w0 * (1 - t * 0.7) + 0.5;
      g.beginPath(); g.moveTo(x0 + 1.1, y0 + 0.5); g.lineTo(x1 + 1.1, y1 + 0.5); g.stroke();
      g.strokeStyle = `rgba(196,206,188,${a * (1 - t * 0.55)})`;
      g.lineWidth = w0 * (1 - t * 0.7) + 0.2;
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    }
  };
  const R0 = gx + gw;
  hair([[R0 - 38, gy], [R0 - 33, gy + 5], [R0 - 29, gy + 9], [R0 - 23, gy + 15], [R0 - 19, gy + 21], [R0 - 13, gy + gh]], 1.4, 0.98);
  hair([[R0 - 38, gy], [R0 - 29, gy + 4], [R0 - 20, gy + 7], [R0 - 10, gy + 9], [R0, gy + 13]], 1.1, 0.9);
  hair([[R0 - 29, gy + 9], [R0 - 37, gy + 14], [R0 - 45, gy + 17], [R0 - 54, gy + 18]], 0.7, 0.65);
  dab(R0 - 38, gy + 1, 5, "190,200,182", 0.45);
  g.restore();

  // maker's name and model number
  g.textBaseline = "middle";
  g.textAlign = "left";
  g.fillStyle = "rgb(136,132,123)";
  g.font = "bold 11px Arial, sans-serif";
  g.letterSpacing = "2px";
  g.fillText("TELVARA", X(-27), Z(-1.3));
  g.letterSpacing = "0px";
  g.font = "bold 9px Arial, sans-serif";
  g.textAlign = "right";
  g.fillStyle = "rgb(128,124,116)";
  g.fillText("TV-80", X(27), Z(-1.1));
  for (let i = 0; i < 16; i++) dab(X(-27 + rnd() * 54), Z(-3 + rnd() * 3.6), 1.5 + rnd() * 2.5, "37,36,35", 0.6);

  // three buttons with their words, grime gathered round them
  const names = ["MENU", "SELECT", "READ"];
  [-19, 0, 19].forEach((mx, n) => {
    const cx = X(mx), cy = Z(13.4), w = 13 * S, h = 8 * S;
    for (let i = 0; i < 130; i++) {
      const a = rnd() * Math.PI * 2, low = Math.sin(a) > 0;
      const k = 1.02 + rnd() * rnd() * (low ? 0.55 : 0.25);
      const px = cx + Math.max(-1, Math.min(1, Math.cos(a) * 1.35)) * w / 2 * k;
      const py = cy + Math.max(-1, Math.min(1, Math.sin(a) * 1.35)) * h / 2 * (k + 0.08);
      dab(px, py, 1.5 + rnd() * 3, DIRT, 0.14 + rnd() * 0.2);
    }
    box(cx - w / 2 - 2, cy - h / 2 - 2, w + 4, h + 4, 9, "rgb(17,16,15)");
    box(cx - w / 2, cy - h / 2, w, h, 7, "rgb(146,143,135)");
    box(cx - w / 2, cy - h / 2 + 2, w, h - 2, 7, "rgb(60,58,54)");
    box(cx - w / 2 + 1, cy - h / 2 + 1.6, w - 2, h - 5, 6, "rgb(104,103,99)");
    g.save();
    g.beginPath(); g.roundRect(cx - w / 2, cy - h / 2, w, h, 7); g.clip();
    for (let i = 0; i < 55; i++) {
      const e = rnd() < 0.5 ? -1 : 1;
      dab(cx + e * (w / 2 - rnd() * rnd() * w * 0.35), cy + (rnd() - 0.4) * h, 1.5 + rnd() * 3, DIRT, 0.25);
    }
    dab(cx - 3 + rnd() * 6, cy - 2, 9, "150,148,142", 0.3); // thumb polish
    g.restore();
    g.textAlign = "center";
    g.font = "bold 9px Arial, sans-serif";
    g.fillStyle = "rgb(138,134,126)";
    g.fillText(names[n], cx, Z(6.6));
  });

  // top face rim rubbed grey where it meets the chamfer
  const rim = [];
  for (let i = 0; i < 12; i++) {
    const a = at(i, R - CH, 0), b = at(i + 1, R - CH, 0), L = Math.hypot(b[0] - a[0], b[2] - a[2]);
    for (let t = 0; t < L; t += 0.45) rim.push([a[0] + (b[0] - a[0]) * t / L, a[2] + (b[2] - a[2]) * t / L]);
  }
  rim.forEach(([x, z], i) => {
    const corner = Math.pow(Math.min(1, Math.hypot(x / HW, z / HD) / 1.22), 6);
    const w = Math.max(0, noise(i / 14, 3.3) - 0.42) * 1.5 + corner * 0.9;
    if (w <= 0.05) return;
    for (let k = 0; k < 2; k++) {
      const inw = rnd() * rnd() * 1.7 * w;
      const px = x - Math.sign(x) * inw * (Math.abs(x) > HW - R ? 1 : 0), pz = z - Math.sign(z) * inw * (Math.abs(z) > HD - R ? 1 : 0);
      dab(X(px) + rnd() - 0.5, Z(pz) + rnd() - 0.5, 2 + rnd() * 1.6, WEAR, Math.min(0.6, 0.14 + w * 0.36) * (0.75 + rnd() * 0.25));
    }
  });

  // ---- sides: seam with grime, chamfer and corners worn shiny grey
  const seamY = 9.6;
  [ROW_A, ROW_B].forEach((row, r) => {
    g.save();
    g.beginPath(); g.rect(0, row, SIZE, 37); g.clip();
    const sy = row + CHPX + (YS - seamY) * K;
    for (let x = 0; x < SIZE; x += 0.8) {
      const m = noise(x / 19 + r * 7, 11);
      if (rnd() < 0.3 + m) dab(x, sy + (rnd() - 0.35) * 5.5 * m, 1 + rnd() * 2.8 * m, DIRT, 0.12 + m * 0.32);
    }
    g.fillStyle = "rgb(14,13,12)";
    g.fillRect(0, sy - 1, SIZE, 1.8);
    g.fillStyle = "rgba(150,142,128,0.4)";
    g.fillRect(0, sy + 0.8, SIZE, 1.1);

    const corners = [[0, RUN[2]], [RUN[3], RUN[5]]].map(([a, b]) => [a * K, b * K]);
    // the chamfer: one ragged band, heavy at the corners, broken in places
    for (let x = 0; x < SIZE; x += 0.6) {
      let c = 0;
      for (const [a, b] of corners) c = Math.max(c, 1 - Math.max(0, Math.abs(x - (a + b) / 2) - (b - a) / 2) / 14);
      const w = Math.max(0, noise(x / 17 + r * 13, 1.7) - 0.33) * 1.5 + c * 0.75;
      if (w <= 0.05) continue;
      dab(x, row + CHPX + (rnd() - 0.55) * 3 * w, 2 + rnd() * 1.8, WEAR, Math.min(0.65, 0.14 + w * 0.4) * (0.7 + rnd() * 0.3));
      if (rnd() < w * 0.12) dab(x, row + CHPX + (rnd() - 0.5) * 3, 1.2 + rnd() * 1.6, "160,157,150", 0.35);
    }
    // vertical corners and the lower edge
    for (const [a, b] of corners) {
      for (let i = 0; i < 260; i++) {
        const y = rnd() * 29, taper = 1 - y / 42;
        const x = (a + b) / 2 + (rnd() + rnd() - 1) * (b - a) * 0.36 * taper + (noise(y / 6, a) - 0.5) * 5;
        dab(x, row + CHPX + y, 1.5 + rnd() * 3, WEAR, (0.05 + rnd() * 0.13) * (0.4 + noise(x / 5, y / 7)));
      }
      for (let i = 0; i < 90; i++) dab((a + b) / 2 + (rnd() - 0.5) * (b - a) * 2, row + 36 - rnd() * rnd() * 5, 1 + rnd() * 2.4, WEAR, 0.18 + rnd() * 0.3);
    }
    g.restore();
  });

  // ---- the bay mouth on the front wall: a pale moulded lip
  const fx = x => (RUN[2] + x + HW - R) * K, fy = y => ROW_A + CHPX + (YS - y) * K;
  const mouthPath = grow => { g.beginPath(); g.roundRect(fx(-BX - grow), fy(BY + BR + grow), (BX + grow) * 2 * K, (BR + grow) * 2 * K, (BR + grow) * K); };
  mouthPath(1.3); g.fillStyle = "rgb(20,19,18)"; g.fill();
  mouthPath(0.75); g.fillStyle = "rgb(92,88,81)"; g.fill();
  for (let i = 0; i < 150; i++) {
    const x = -BX + rnd() * BX * 2;
    dab(fx(x), fy(BY - BR - 0.2 - rnd() * 0.8), 1 + rnd() * 2.2, DIRT, 0.3);
  }

  // ---- inside the bay: pale wall edge, then dim and dusty
  const wall = g.createLinearGradient(0, 224, 0, 240);
  wall.addColorStop(0, "rgb(112,107,97)");
  wall.addColorStop(0.18, "rgb(96,91,82)");
  wall.addColorStop(0.28, "rgb(41,38,33)");
  wall.addColorStop(1, "rgb(22,20,18)");
  g.fillStyle = wall;
  g.fillRect(0, 224, 201, 16);
  for (let i = 0; i < 300; i++) dab(rnd() * 200, 229 + rnd() * 11, 1 + rnd() * 2.6, rnd() < 0.45 ? "104,92,72" : "16,14,12", 0.1 + rnd() * 0.16);
  // dust lies on the bay's lower wall (the last stretch of the strip)
  for (let i = 0; i < 150; i++) dab(132 + rnd() * 68, 229 + rnd() * 11, 1.5 + rnd() * 3, "118,104,80", 0.12 + rnd() * 0.14);
  g.fillStyle = "rgb(40,36,30)";
  g.fillRect(0, 240, 201, 16);
  for (let i = 0; i < 380; i++) dab(rnd() * 200, 241 + Math.sqrt(rnd()) * 15, 1 + rnd() * 3, rnd() < 0.55 ? "108,96,74" : "20,17,14", 0.12 + rnd() * 0.18);
  // spring at one end, flat contact at the other
  box(3, 242, 27, 13, 2, "rgb(30,27,23)");
  g.lineCap = "round";
  for (let i = 0; i < 4; i++) {
    g.strokeStyle = "rgb(170,164,150)"; g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(8 + i * 5.5, 243.5 + i * 0.5); g.lineTo(11 + i * 5.5, 253.5 - i * 0.5); g.stroke();
  }
  for (let i = 0; i < 14; i++) dab(5 + rnd() * 10, 249 + rnd() * 6, 1.5 + rnd() * 2, "112,74,46", 0.35);
  box(178, 242.5, 17, 12, 2, "rgb(146,140,128)");
  box(182, 245.5, 8, 6, 2, "rgb(104,99,90)");
  for (let i = 0; i < 12; i++) dab(178 + rnd() * 17, 250 + rnd() * 5, 1.5 + rnd() * 2, "112,74,46", 0.35);
  g.fillStyle = "rgba(150,142,124,0.7)";
  g.font = "bold 9px Arial, sans-serif";
  g.textAlign = "center";
  g.fillText("\u2212", 42, 251.5);
  g.fillText("1.5V  AAA", 100, 251.5);
  g.fillText("+", 165, 251.5);

  // ---- clip strap: rubbed edges and lip, the steel spring roll at its hinge
  for (let i = 0; i < 90; i++) {
    const e = rnd() < 0.5 ? 213 + rnd() * rnd() * 4 : 255 - rnd() * rnd() * 4;
    dab(e, 68 + rnd() * 76, 1 + rnd() * 2, WEAR, 0.2 + rnd() * 0.3);
  }
  for (let i = 0; i < 60; i++) dab(213 + rnd() * 42, 107 + rnd() * rnd() * 7, 1 + rnd() * 2.4, WEAR, 0.25 + rnd() * 0.3);
  box(219, 66.5, 30, 5, 2, "rgb(112,108,100)");
  g.fillStyle = "rgb(30,28,26)";
  for (let x = 223; x < 247; x += 4) g.fillRect(x, 66.5, 1.2, 5);
  for (let i = 0; i < 22; i++) dab(219 + rnd() * 30, 69 + rnd() * 4, 1 + rnd() * 2, "112,76,48", 0.45);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  const mat = new THREE.MeshStandardMaterial({ map: paint(), roughness: 0.55, metalness: 0 });
  const group = new THREE.Group();
  group.name = "pager";
  const a = new THREE.Mesh(body(), mat);
  a.name = "body";
  const c = new THREE.Mesh(clip(), mat);
  c.name = "clip";
  group.add(a, c);
  return group;
}
