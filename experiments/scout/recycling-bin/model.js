import * as THREE from "three";

// Recycling bin: an open curbside tub, lofted as one shape from the foot, up the
// outside, over a rolled rim and down the inside to the floor.
export default function make() {
  let seed = 90210;
  const rnd = () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const rr = (a, b) => a + (b - a) * rnd();

  const N = 22;
  const wallX = (y) => 0.208 + 0.058 * (y / 0.34);
  const wallZ = (y) => 0.128 + 0.052 * (y / 0.34);
  const wallR = (y) => 0.05 + 0.012 * (y / 0.34);

  // ring specs: outside from the foot, over the rim, down the inside
  const rings = [
    { y: 0.0, e: -0.004, p: 0 },
    { y: 0.02, e: 0.004, p: 0, hard: true },
    { y: 0.14, e: 0, p: 0 },
    { y: 0.24, e: 0, p: 0.02 },
    { y: 0.3, e: 0, p: 0.035 },
    { y: 0.336, e: 0.002, p: 0.032, hard: true },
    { y: 0.346, e: 0.016, p: 0, hard: true },
    { y: 0.366, e: 0.018, p: 0 },
    { y: 0.381, e: 0.011, p: 0 },
    { y: 0.383, e: -0.01, p: 0 },
    { y: 0.366, e: -0.016, p: 0.02 },
    { y: 0.3, e: -0.007, p: 0.035 },
    { y: 0.2, e: -0.007, p: 0.01 },
    { y: 0.1, e: -0.007, p: 0 },
    { y: 0.04, e: -0.012, p: 0, hard: true },
  ];

  function basePts(y, e, p) {
    const hx = wallX(y) + e, hz = wallZ(y) + e;
    const r = Math.max(wallR(y) + e * 0.8, 0.03);
    const cx = hx - r, cz = hz - r, c = Math.SQRT1_2;
    const a = r * c;
    let pts = [
      [hx, 0], [hx, cz / 2], [hx, cz], [cx + a, cz + a], [cx, hz], [cx / 2, hz],
      [-cx / 2, hz], [-cx, hz], [-cx - a, cz + a], [-hx, cz], [-hx, cz / 2], [-hx, 0],
      [-hx, -cz / 2], [-hx, -cz], [-cx - a, -cz - a], [-cx, -hz], [-cx / 2, -hz],
      [cx / 2, -hz], [cx, -hz], [cx + a, -cz - a], [hx, -cz], [hx, -cz / 2],
    ];
    if (p) {
      const f = { 0: 1, 1: 1, 21: 1, 2: 0.3, 20: 0.3 };
      for (const k in f) pts[k] = [pts[k][0] - f[k] * p, pts[k][1]];
      const g = { 11: 1, 10: 1, 12: 1, 9: 0.3, 13: 0.3 };
      for (const k in g) pts[k] = [pts[k][0] + g[k] * p, pts[k][1]];
    }
    // start at the corner diagonal (index 3), where the split is
    return pts.map((_, i) => pts[(i + 3) % N]);
  }

  // reference ring for the texture's column layout
  const ref = basePts(0.2, 0, 0);
  ref.push(ref[0]);
  const cum = [0];
  for (let i = 1; i <= N; i++) cum.push(cum[i - 1] + Math.hypot(ref[i][0] - ref[i - 1][0], ref[i][1] - ref[i - 1][1]));
  const T = cum[N];
  const sc = 1024 / T; // pixels per metre, both ways
  function sAt(x, z) {
    let best = 1e9, bs = 0;
    for (let i = 0; i < N; i++) {
      const [ax, az] = ref[i], [bx, bz] = ref[i + 1];
      const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
      let t = ((x - ax) * dx + (z - az) * dz) / L2; t = Math.max(0, Math.min(1, t));
      const d = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
      if (d < best) { best = d; bs = cum[i] + t * Math.sqrt(L2); }
    }
    return bs;
  }
  const colOf = (s) => (1 - s / T) * 1024;

  // profile arc length t for each ring
  const tR = [0];
  for (let j = 1; j < rings.length; j++) {
    const a = rings[j - 1], b = rings[j];
    tR.push(tR[j - 1] + Math.hypot(b.y - a.y, (wallX(b.y) + b.e) - (wallX(a.y) + a.e)));
  }
  const R0 = Math.ceil(tR[14] * sc) + 10;
  const row = (t) => R0 - t * sc;
  const tOut = (y) => {
    for (let j = 0; j < 8; j++) if (y <= rings[j + 1].y + 1e-9) {
      const a = rings[j], b = rings[j + 1];
      return tR[j] + (tR[j + 1] - tR[j]) * (y - a.y) / (b.y - a.y);
    }
    return tR[8];
  };
  const tIn = (y) => {
    for (let j = 10; j < 14; j++) if (y >= rings[j + 1].y - 1e-9) {
      const a = rings[j], b = rings[j + 1];
      return tR[j] + (tR[j + 1] - tR[j]) * (a.y - y) / (a.y - b.y);
    }
    return tR[14];
  };

  // split at the corner: half-width of the gap by height
  const gwTab = [[0.2, 0], [0.28, 0.004], [0.336, 0.011], [0.366, 0.015], [0.383, 0.016]];
  const gw = (y) => {
    if (y <= 0.2) return 0;
    for (let i = 1; i < gwTab.length; i++) if (y <= gwTab[i][0]) {
      const [y0, g0] = gwTab[i - 1], [y1, g1] = gwTab[i];
      return g0 + (g1 - g0) * (y - y0) / (y1 - y0);
    }
    return 0.016;
  };

  // ---- geometry ----
  const pos = [], uv = [], idx = [];
  const rowLow = [], rowHigh = []; // vertex row start for band below / above each ring
  const rowGw = [];
  function pushRow(j) {
    const s = rings[j];
    const pts = basePts(s.y, s.e, s.p);
    const g = gw(s.y), start = pos.length / 3;
    const vTex = 1 - row(tR[j]) / 1024;
    for (let i = 0; i <= N; i++) {
      let [x, z] = pts[i % N];
      if (g > 0 && (i === 0 || i === N)) {
        const a = i === 0 ? pts[0] : pts[N - 1], b = i === 0 ? pts[1] : pts[0];
        let tx = b[0] - a[0], tz = b[1] - a[1]; const tl = Math.hypot(tx, tz); tx /= tl; tz /= tl;
        const nl = Math.hypot(x, z), nx = x / nl, nz = z / nl;
        const k = g / 0.016;
        if (i === 0) { x -= tx * g; z -= tz * g; x -= nx * 0.004 * k; z -= nz * 0.004 * k; }
        else { x += tx * g; z += tz * g; x += nx * 0.014 * k; z += nz * 0.014 * k; }
      }
      pos.push(x, s.y, z);
      uv.push(1 - cum[i] / T, vTex);
    }
    return start;
  }
  for (let j = 0; j < rings.length; j++) {
    rowLow[j] = pushRow(j);
    rowHigh[j] = rings[j].hard ? pushRow(j) : rowLow[j];
    rowGw[j] = gw(rings[j].y);
  }
  for (let j = 0; j < rings.length - 1; j++) {
    const a = rowHigh[j], b = rowLow[j + 1];
    for (let i = 0; i < N; i++) {
      idx.push(a + i, b + i + 1, a + i + 1, a + i, b + i, b + i + 1);
    }
  }
  // floor
  const floorRow = rowHigh[14];
  const fc = pos.length / 3;
  pos.push(0, 0.04, 0);
  const floorSc = 1100;
  const fcol = (x) => 40 + 235 + x * floorSc, frow = (z) => 700 - z * floorSc;
  // floor ring copy with flat normals
  const fr = pos.length / 3;
  for (let i = 0; i <= N; i++) pos.push(pos[(floorRow + i) * 3], pos[(floorRow + i) * 3 + 1], pos[(floorRow + i) * 3 + 2]);
  // uvs for floor
  const uvFloor = [];
  uv.push(fcol(0) / 1024, 1 - frow(0) / 1024);
  for (let i = 0; i <= N; i++) uv.push(fcol(pos[(fr + i) * 3]) / 1024, 1 - frow(pos[(fr + i) * 3 + 2]) / 1024);
  for (let i = 0; i < N; i++) idx.push(fc, fr + i + 1, fr + i);
  // underside cap
  const cc = pos.length / 3;
  pos.push(0, 0, 0); uv.push(1016 / 1024, 1 - 1016 / 1024);
  const cr = pos.length / 3;
  for (let i = 0; i <= N; i++) { pos.push(pos[(rowLow[0] + i) * 3], 0, pos[(rowLow[0] + i) * 3 + 2]); uv.push(1016 / 1024, 1 - 1016 / 1024); }
  for (let i = 0; i < N; i++) idx.push(cc, cr + i, cr + i + 1);

  // dent: the rim slumps and bows in on one long side
  for (let v = 0; v < pos.length / 3; v++) {
    const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
    if (z < -0.04 && y > 0.1) {
      const w = Math.exp(-((x + 0.11) ** 2) / (2 * 0.085 ** 2)) * Math.exp(-((y - 0.37) ** 2) / (2 * 0.075 ** 2));
      pos[v * 3 + 2] = z + 0.032 * w;
      if (y > 0.28) pos[v * 3 + 1] = y - 0.024 * w;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // join the normals across the seam where there is no split
  const nrm = geo.attributes.normal;
  for (let j = 0; j < rings.length; j++) {
    if (rowGw[j] > 0) continue;
    for (const r0 of new Set([rowLow[j], rowHigh[j]])) {
      const a = r0, b = r0 + N;
      const nx = nrm.getX(a) + nrm.getX(b), ny = nrm.getY(a) + nrm.getY(b), nz = nrm.getZ(a) + nrm.getZ(b);
      const l = Math.hypot(nx, ny, nz) || 1;
      nrm.setXYZ(a, nx / l, ny / l, nz / l); nrm.setXYZ(b, nx / l, ny / l, nz / l);
    }
  }

  // ---- texture ----
  const cv = document.createElement("canvas");
  cv.width = cv.height = 1024;
  const ctx = cv.getContext("2d");
  const rgba = (r, g, b, a) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;
  const hex = (h, a = 1) => { const n = parseInt(h.slice(1), 16); return rgba(n >> 16, (n >> 8) & 255, n & 255, a); };
  function blot(x, y, rx, ry, col, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, rx);
    g.addColorStop(0, col.replace("A", a)); g.addColorStop(1, col.replace("A", 0));
    ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx); ctx.translate(-x, -y);
    ctx.fillStyle = g; ctx.fillRect(x - rx, y - rx, 2 * rx, 2 * rx); ctx.restore();
  }
  const col = (h) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},A)`; };
  const clipRows = (r0, r1, fn) => { ctx.save(); ctx.beginPath(); ctx.rect(0, r0, 1024, r1 - r0); ctx.clip(); fn(); ctx.restore(); };
  const wob = (x, k) => Math.sin(x * 0.011 * k + k) * 0.5 + Math.sin(x * 0.029 * k + 2 * k) * 0.3 + Math.sin(x * 0.071 * k) * 0.2;

  ctx.fillStyle = "#1a2430"; ctx.fillRect(0, 0, 1024, 1024);

  // 1 base colour: faded blue, chalky where the sun hits
  const g0 = ctx.createLinearGradient(0, R0, 0, 0);
  const stop = (t, c) => g0.addColorStop(Math.min(1, Math.max(0, t * sc / R0)), c);
  stop(0, "#223f5c"); stop(0.08, "#335a85"); stop(0.22, "#4676a3"); stop(tR[5], "#5887b2");
  stop(tR[6], "#7ba0c3"); stop(tR[8], "#8db0cd"); stop(tR[9], "#86a9c6");
  stop(tR[10], "#3a5878"); stop(tR[11], "#2a4562"); stop(tR[13], "#1f354d"); stop(tR[14], "#16263a");
  ctx.fillStyle = g0; ctx.fillRect(0, 0, 1024, R0 + 4);

  const cFront = colOf(sAt(0, wallZ(0.2))), cBack = colOf(sAt(0, -wallZ(0.2)));
  const cEnd1 = colOf(sAt(wallX(0.2), 0)), cEnd2 = colOf(sAt(-wallX(0.2), 0));
  const rOutTop = row(tR[9]), rOutBot = R0 + 4;

  clipRows(0, R0 + 4, () => {
    // broad fade: sun on the front face, a damp green-dark back
    blot(cFront, row(0.2), 190, 0.17 * sc * 2, col("#a8c6de"), 0.22);
    blot(cFront, row(0.3), 150, 0.1 * sc * 2, col("#b8d2e6"), 0.15);
    blot(cBack, row(0.15), 200, 0.2 * sc * 2, col("#162a30"), 0.3);
    blot(cEnd1, row(0.25), 70, 0.14 * sc * 2, col("#9ab9d2"), 0.14);
    blot(cEnd2, row(0.2), 70, 0.14 * sc * 2, col("#13223a"), 0.18);
    for (let i = 0; i < 70; i++) {
      const pale = rnd() < 0.5;
      blot(rr(0, 1024), rr(10, R0), rr(20, 120), rr(10, 50), pale ? col("#9fbdd5") : col("#1b2e44"), rr(0.05, 0.13));
    }
  });

  // moulded vertical ribs on the long sides, painted with light and shadow
  clipRows(0, R0, () => {
    for (const sgn of [1, -1]) {
      for (let x = -0.19; x <= 0.191; x += 0.0475) {
        const cx = colOf(sAt(x, sgn * wallZ(0.2)));
        const r0 = row(0.31), r1 = row(0.035);
        ctx.fillStyle = hex("#0c1a2b", 0.2); ctx.fillRect(cx, r0, 3, r1 - r0);
        ctx.fillStyle = hex("#c4dcee", 0.16); ctx.fillRect(cx - 2, r0, 2, r1 - r0);
      }
    }
  });

  // 3 grime: lower third, under the rim, drips
  clipRows(0, R0 + 4, () => {
    const gg = ctx.createLinearGradient(0, row(0), 0, row(0.2));
    gg.addColorStop(0, hex("#2b241a", 0.62)); gg.addColorStop(0.45, hex("#33291d", 0.25)); gg.addColorStop(1, hex("#33291d", 0));
    ctx.fillStyle = gg; ctx.fillRect(0, row(0.2), 1024, row(0) - row(0.2) + 4);
    for (let i = 0; i < 700; i++) {
      const t = Math.pow(rnd(), 2.2) * 0.22;
      ctx.fillStyle = hex(rnd() < 0.7 ? "#2a2218" : "#4a4030", rr(0.12, 0.4));
      const w = rr(1.5, 7); ctx.fillRect(rr(0, 1024), row(t), w, w * rr(0.4, 1));
    }
    // dark under the lip
    const lg = ctx.createLinearGradient(0, row(tR[6]), 0, row(tR[5] - 0.04));
    lg.addColorStop(0, hex("#1a1812", 0.65)); lg.addColorStop(1, hex("#1a1812", 0));
    ctx.fillStyle = lg; ctx.fillRect(0, row(tR[6]), 1024, row(tR[5] - 0.04) - row(tR[6]));
    // drips from the lip
    for (let i = 0; i < 90; i++) {
      const x = rr(0, 1024), len = rr(0.03, 0.22) * sc, w = rr(1, 4.5), r0 = row(tR[5]);
      const dg = ctx.createLinearGradient(0, r0, 0, r0 + len);
      dg.addColorStop(0, hex(rnd() < 0.6 ? "#1d1a14" : "#3a2f20", rr(0.18, 0.42))); dg.addColorStop(1, hex("#1d1a14", 0));
      ctx.fillStyle = dg; ctx.fillRect(x, r0, w, len);
    }
    // damp green film low on the back
    blot(cBack, row(0.03), 150, 20, col("#3c5a2a"), 0.3);
    blot(cBack + 220, row(0.05), 110, 16, col("#3c5a2a"), 0.22);
    blot(cEnd2, row(0.04), 60, 14, col("#3c5a2a"), 0.2);
  });

  // hand grips: shadow and dirt in the recess at each end
  clipRows(0, R0, () => {
    for (const ex of [wallX(0.3), -wallX(0.3)]) {
      const c = colOf(sAt(ex, 0)), r0 = row(tOut(0.338)), r1 = row(tOut(0.2));
      const w = 0.085 * sc;
      const pg = ctx.createLinearGradient(0, r0, 0, r1);
      pg.addColorStop(0, hex("#0a121c", 0.75)); pg.addColorStop(0.35, hex("#14202c", 0.45)); pg.addColorStop(1, hex("#14202c", 0));
      ctx.fillStyle = pg; ctx.fillRect(c - w, r0, 2 * w, r1 - r0);
      // pale worn edges of the recess
      for (let i = 0; i < 90; i++) {
        const sd = rnd() < 0.5 ? -1 : 1;
        ctx.fillStyle = hex("#b8cfe0", rr(0.1, 0.35));
        ctx.fillRect(c + sd * w + rr(-3, 3), rr(r0, r1), rr(1, 3), rr(2, 8));
      }
      blot(c, r0 + 8, w, 10, col("#2c2418"), 0.5);
    }
  });

  // 4 worn edges: lip, rim top, foot
  const wear = (r0, r1, n, cl, a0, a1, sx, sy) => {
    for (let i = 0; i < n; i++) {
      const x = rr(0, 1024);
      if (rnd() > 0.35 + 0.65 * (wob(x, 3) * 0.5 + 0.5)) continue;
      ctx.fillStyle = hex(cl[(rnd() * cl.length) | 0], rr(a0, a1));
      ctx.fillRect(x, rr(r0, r1), rr(2, sx), rr(1, sy));
    }
  };
  clipRows(0, R0 + 4, () => {
    wear(row(tR[9]), row(tR[6]), 1000, ["#d9e5ee", "#c3d4e2", "#a9bccd", "#8da3b6"], 0.1, 0.4, 16, 4);
    wear(row(tR[9]) , row(tR[6]), 350, ["#3b4a58", "#2a3440"], 0.1, 0.35, 9, 3);
    wear(row(0.03), row(0), 700, ["#aab8c4", "#c2ced8", "#6f7f8c"], 0.12, 0.5, 11, 4);
    wear(row(0.03), row(0), 500, ["#2b2418", "#1c1810"], 0.1, 0.4, 9, 3);
    // sun chalk haze on the rim
    const hg = ctx.createLinearGradient(0, row(tR[9]), 0, row(tR[6]));
    hg.addColorStop(0, hex("#e6eef4", 0.28)); hg.addColorStop(1, hex("#e6eef4", 0.08));
    ctx.fillStyle = hg; ctx.fillRect(0, row(tR[9]), 1024, row(tR[6]) - row(tR[9]));
  });

  // 7 the moulded loop-of-arrows mark and its words, chipped through
  function layer(w, h, fn) { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); fn(x); return c; }
  function erode(c, n, rmax, bias) {
    const x = c.getContext("2d"); x.globalCompositeOperation = "destination-out";
    for (let i = 0; i < n; i++) {
      const px = rr(0, c.width), py = Math.pow(rnd(), bias) * c.height, r = rr(0.8, rmax);
      x.fillStyle = rgba(0, 0, 0, rr(0.3, 1)); x.beginPath(); x.ellipse(px, py, r * rr(1, 2.5), r, rr(0, 3), 0, 6.3); x.fill();
    }
    for (let i = 0; i < 12; i++) { // wiped streaks
      x.fillStyle = rgba(0, 0, 0, rr(0.3, 0.8)); x.fillRect(rr(0, c.width), rr(0, c.height), rr(10, 60), rr(1, 3));
    }
  }
  function tint(c, color) { const o = layer(c.width, c.height, (x) => { x.drawImage(c, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height); }); return o; }
  function arrows(x, R, w) {
    x.lineWidth = w; x.lineCap = "butt"; x.strokeStyle = x.fillStyle = "#fff";
    for (let k = 0; k < 3; k++) {
      const a0 = k * 2.094 + 0.2, a1 = a0 + 1.55;
      x.beginPath(); x.arc(0, 0, R, a0, a1); x.stroke();
      const px = Math.cos(a1) * R, py = Math.sin(a1) * R, tx = -Math.sin(a1), ty = Math.cos(a1), nx = Math.cos(a1), ny = Math.sin(a1);
      x.beginPath(); x.moveTo(px + nx * w * 1.3, py + ny * w * 1.3); x.lineTo(px - nx * w * 1.3, py - ny * w * 1.3);
      x.lineTo(px + tx * w * 2, py + ty * w * 2); x.closePath(); x.fill();
    }
  }
  function putMark(cx, rw, alpha, wearN) {
    const S = 0.24, W = Math.round(S * sc);
    const m = layer(W, W, (x) => { x.translate(W / 2, W / 2); x.scale(sc, sc); arrows(x, 0.075, 0.019); });
    erode(m, wearN, 4.5, 1.4);
    const dark = tint(m, "#10253b"), light = tint(m, "#cfe3f1");
    const mx = cx - W / 2, my = row(0.2) - W / 2;
    ctx.globalAlpha = alpha * 0.55; ctx.drawImage(light, mx - 1.5, my - 1.5);
    ctx.globalAlpha = alpha * 0.75; ctx.drawImage(dark, mx + 1, my + 1);
    ctx.globalAlpha = alpha * 0.35; ctx.drawImage(m.getContext ? tint(m, "#5a86b0") : m, mx, my);
    ctx.globalAlpha = 1;
    // words under it
    const WW = Math.round(0.34 * sc), HH = Math.round(0.05 * sc);
    const t = layer(WW, HH, (x) => { x.fillStyle = "#fff"; x.font = `bold ${Math.round(0.034 * sc)}px sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("MIXED RECYCLING", WW / 2, HH / 2 + 1); });
    erode(t, wearN * 0.5, 3.2, 1.2);
    const tx = cx - WW / 2, ty = row(0.085) - HH / 2;
    ctx.globalAlpha = alpha * 0.5; ctx.drawImage(tint(t, "#d3e5f2"), tx - 1, ty - 1);
    ctx.globalAlpha = alpha * 0.7; ctx.drawImage(tint(t, "#10253b"), tx + 1, ty + 1);
    ctx.globalAlpha = 1;
  }
  clipRows(0, R0, () => {
    putMark(cFront, 0, 0.95, 380);
    putMark(cBack, 0, 0.6, 650);
  });
  // a torn, bleached label stuck on the front
  clipRows(0, R0, () => {
    const lx = cFront + 0.19 * sc, ly = row(0.19), w = 0.075 * sc, h = 0.06 * sc;
    ctx.beginPath(); ctx.moveTo(lx, ly);
    for (let i = 1; i <= 8; i++) ctx.lineTo(lx + w * i / 8, ly + rr(-3, 3));
    ctx.lineTo(lx + w - 2, ly + h * 0.45);
    for (let i = 1; i < 6; i++) ctx.lineTo(lx + w - 2 - rr(0, 12) - i * 3, ly + h * 0.45 + h * 0.5 * i / 6 + rr(-2, 2));
    for (let i = 8; i >= 0; i--) ctx.lineTo(lx + w * (i / 8) * 0.6 + rr(-2, 2), ly + h - rr(0, 6) * (i / 8));
    ctx.closePath();
    ctx.fillStyle = hex("#c9c6b4", 0.82); ctx.fill();
    ctx.strokeStyle = hex("#6e6a58", 0.5); ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = hex("#6c7a8a", 0.5);
    for (let i = 0; i < 4; i++) ctx.fillRect(lx + 5, ly + 7 + i * 7, w * rr(0.3, 0.7), 2);
    blot(lx + w / 2, ly + h * 0.7, 28, 14, col("#4a3c24"), 0.35);
  });

  // crazing and stress whitening around the split
  clipRows(0, R0, () => {
    for (const side of [0, 1024]) {
      const g = ctx.createLinearGradient(side ? 1024 : 0, 0, side ? 1024 - 0.035 * sc : 0.035 * sc, 0);
      g.addColorStop(0, hex("#e8f0f6", 0.4)); g.addColorStop(1, hex("#e8f0f6", 0));
      ctx.fillStyle = g; ctx.fillRect(side ? 1024 - 0.035 * sc : 0, row(tOut(0.38)), 0.035 * sc, row(tOut(0.2)) - row(tOut(0.38)));
      ctx.fillStyle = hex("#10141a", 0.55); ctx.fillRect(side ? 1022 : 0, row(tOut(0.38)), 2, row(tOut(0.25)) - row(tOut(0.38)));
    }
    ctx.lineWidth = 1;
    for (let i = 0; i < 60; i++) {
      let x = rr(0, 1024), y = rr(row(tR[8]), row(0.15));
      ctx.strokeStyle = hex("#16202c", rr(0.15, 0.35)); ctx.beginPath(); ctx.moveTo(x, y);
      const n = (rnd() * 6 + 3) | 0; let a = rr(0, 6.3);
      for (let k = 0; k < n; k++) { a += rr(-0.7, 0.7); x += Math.cos(a) * rr(3, 8); y += Math.sin(a) * rr(3, 8); ctx.lineTo(x, y); }
      ctx.stroke();
    }
  });

  // 6 scratches and scuffs, most low and on the dragged (back) side
  clipRows(0, R0, () => {
    for (let i = 0; i < 260; i++) {
      const dragged = rnd() < 0.6;
      const x = dragged ? cBack + rr(-230, 230) : rr(0, 1024), y = row(Math.pow(rnd(), 1.8) * 0.34 + 0.004);
      const a = rr(-0.5, 0.5), L = rr(8, 46);
      ctx.strokeStyle = rnd() < 0.8 ? hex("#c4d8e8", rr(0.15, 0.45)) : hex("#0e1824", rr(0.2, 0.45));
      ctx.lineWidth = rr(0.6, 1.6); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); ctx.stroke();
    }
    // scuffed patch where the slumped rim was hit
    const dx = colOf(sAt(-0.11, -wallZ(0.35)));
    for (let i = 0; i < 40; i++) {
      ctx.strokeStyle = hex("#d8e6f0", rr(0.15, 0.45)); ctx.lineWidth = rr(1, 2.5);
      const x = dx + rr(-40, 40), y = row(rr(0.25, 0.37)), a = rr(-0.6, 0.6);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * rr(8, 30), y + Math.sin(a) * rr(8, 30)); ctx.stroke();
    }
  });

  // inside: darker, grimier, tide marks, drips
  const rIn0 = row(tR[14]) - 2, rIn1 = row(tR[9]) + 2;
  clipRows(rIn0, rIn1, () => {
    ctx.fillStyle = hex("#0c141c", 0.28); ctx.fillRect(0, rIn0, 1024, rIn1 - rIn0);
    for (let i = 0; i < 50; i++) blot(rr(0, 1024), rr(rIn0, rIn1), rr(20, 100), rr(8, 30), rnd() < 0.5 ? col("#3a2e20") : col("#1b2a3a"), rr(0.1, 0.25));
    // drips down the inside from the rim (down is towards smaller row)
    for (let i = 0; i < 110; i++) {
      const x = rr(0, 1024), len = rr(0.04, 0.28) * sc, w = rr(1, 4), r0 = row(tIn(0.364));
      const dg = ctx.createLinearGradient(0, r0, 0, r0 - len);
      dg.addColorStop(0, hex(rnd() < 0.6 ? "#0c0d0b" : "#3a2d1c", rr(0.2, 0.5))); dg.addColorStop(1, hex("#0c0d0b", 0));
      ctx.fillStyle = dg; ctx.fillRect(x, r0 - len, w, len);
    }
    // tide marks from standing rainwater
    for (const [yy, a] of [[0.125, 0.55], [0.19, 0.3]]) {
      const r = row(tIn(yy));
      ctx.beginPath(); ctx.moveTo(0, row(tR[14]) - 6);
      for (let x = 0; x <= 1024; x += 8) ctx.lineTo(x, r + wob(x, 2) * 9 - 4);
      ctx.lineTo(1024, row(tR[14]) - 6); ctx.closePath();
      ctx.fillStyle = hex("#2e2416", a * 0.45); ctx.fill();
      ctx.strokeStyle = hex("#8d7c5a", a * 0.55); ctx.lineWidth = 2; ctx.beginPath();
      for (let x = 0; x <= 1024; x += 8) ctx.lineTo(x, r + wob(x, 2) * 9 - 4); ctx.stroke();
    }
    blot(cBack, row(tIn(0.07)), 160, 24, col("#3d5a2b"), 0.35);
    // pale chalky inner rim edge
    wear(row(tR[9]) - 2, row(tR[10]), 700, ["#c5d6e3", "#98aebf"], 0.1, 0.4, 10, 4);
    for (let i = 0; i < 80; i++) { // scrapes inside
      ctx.strokeStyle = hex("#9db6c8", rr(0.1, 0.3)); ctx.lineWidth = rr(0.6, 1.4);
      const x = rr(0, 1024), y = rr(rIn0, rIn1); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + rr(-30, 30), y + rr(-6, 6)); ctx.stroke();
    }
    // a bulge of the grip inside is lit a little
    for (const ex of [wallX(0.3) - 0.04, -wallX(0.3) + 0.04]) {
      const c = colOf(sAt(ex, 0));
      blot(c, row(tIn(0.3)), 0.07 * sc, 0.07 * sc, col("#7aa0c0"), 0.14);
    }
  });

  // floor: dried rainwater mud, leaves, grit
  const fx = 40 + 235 - 0.24 * floorSc, fy = 700 - 0.16 * floorSc, fw = 0.48 * floorSc, fh = 0.32 * floorSc;
  ctx.save(); ctx.beginPath(); ctx.rect(fx, fy, fw, fh); ctx.clip();
  ctx.fillStyle = "#1c2833"; ctx.fillRect(fx, fy, fw, fh);
  for (let i = 0; i < 60; i++) blot(rr(fx, fx + fw), rr(fy, fy + fh), rr(20, 90), rr(15, 60), rnd() < 0.5 ? col("#45351f") : col("#1a2a38"), rr(0.15, 0.4));
  // puddle stains with dried rings
  for (const [px, pz, rx, ry] of [[0.02, 0.0, 0.14, 0.085], [-0.08, 0.04, 0.08, 0.05]]) {
    const cx = fcol(px) - 0, cy = frow(pz);
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      for (let a = 0; a <= 6.4; a += 0.2) {
        const q = 1 + 0.12 * Math.sin(a * 3 + k) + 0.08 * Math.sin(a * 5 + 2 * k);
        const X = cx + Math.cos(a) * rx * floorSc * q * (1 - k * 0.14), Y = cy + Math.sin(a) * ry * floorSc * q * (1 - k * 0.14);
        a ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y);
      }
      ctx.closePath(); ctx.fillStyle = hex("#3b2d1a", 0.18); ctx.fill();
      ctx.strokeStyle = hex("#9a845a", 0.35 - k * 0.06); ctx.lineWidth = 2; ctx.stroke();
    }
  }
  blot(fcol(0.12), frow(-0.07), 70, 40, col("#3d5a2b"), 0.4);
  for (let i = 0; i < 14; i++) { // leaves and litter
    ctx.save(); ctx.translate(rr(fx + 30, fx + fw - 30), rr(fy + 20, fy + fh - 20)); ctx.rotate(rr(0, 6.3));
    ctx.fillStyle = hex(["#4d3a1e", "#5b4a26", "#2f3a1f", "#6a6a58"][(rnd() * 4) | 0], rr(0.55, 0.9));
    ctx.beginPath(); ctx.ellipse(0, 0, rr(6, 16), rr(3, 7), 0, 0, 6.3); ctx.fill(); ctx.restore();
  }
  for (let i = 0; i < 400; i++) { ctx.fillStyle = hex(rnd() < 0.5 ? "#a99f88" : "#0b0e12", rr(0.2, 0.6)); const w = rr(1, 4); ctx.fillRect(rr(fx, fx + fw), rr(fy, fy + fh), w, w); }
  // dirt creeping in from the walls
  const eg = ctx.createRadialGradient(fcol(0), frow(0), 80, fcol(0), frow(0), 270);
  eg.addColorStop(0, hex("#0a0e12", 0)); eg.addColorStop(1, hex("#0a0e12", 0.55));
  ctx.fillStyle = eg; ctx.fillRect(fx, fy, fw, fh);
  ctx.restore();
  // underside: plain dark
  ctx.fillStyle = "#1b1f24"; ctx.fillRect(1000, 1000, 24, 24);

  // 2 fine grain everywhere, so no area is one flat colour
  for (let i = 0; i < 110000; i++) {
    const x = rr(0, 1024), y = rr(0, 1024);
    if (y > R0 + 4 && !(y > fy && y < fy + fh && x > fx && x < fx + fw)) continue;
    ctx.fillStyle = rnd() < 0.5 ? rgba(255, 255, 255, rr(0.04, 0.16)) : rgba(0, 0, 0, rr(0.05, 0.2));
    const w = rr(1, 3.5); ctx.fillRect(x, y, w, rr(1, 3));
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, metalness: 0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "recycling-bin";
  const group = new THREE.Group();
  group.name = "recycling bin";
  group.add(mesh);
  return group;
}
