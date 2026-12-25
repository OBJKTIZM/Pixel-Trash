// Baseline of the recycling bin, from experiments/scout/recycling-bin (660 triangles).
// The detailed model's rings are worked out first, as before, and the baseline picks its corners out of them:
// same places, same places on the texture, same shading. Same paint.
import * as THREE from "three";

// make() is the baseline. make("under") also drops the bevel round the foot, which shows at the bottom corners.
export default function make(step) {
  const under = step === "under";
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

  // ---------- the detailed shape's normals ----------
  const source = new THREE.BufferGeometry();
  source.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  source.setIndex(idx);
  source.computeVertexNormals();
  const sn = source.attributes.normal;
  for (let j = 0; j < rings.length; j++) {          // joined across the seam where there is no split
    if (rowGw[j] > 0) continue;
    for (const r0 of new Set([rowLow[j], rowHigh[j]])) {
      const n = new THREE.Vector3().fromBufferAttribute(sn, r0).add(new THREE.Vector3().fromBufferAttribute(sn, r0 + N)).normalize();
      sn.setXYZ(r0, n.x, n.y, n.z); sn.setXYZ(r0 + N, n.x, n.y, n.z);
    }
  }

  // ---------- the baseline: every corner is one of the detailed model's ----------
  const P = [], U = [], Nm = [], I = [];
  const add = (p, t, n) => { P.push(...p); U.push(...t); Nm.push(...n); return P.length / 3 - 1; };
  const at = (arr, k, s) => arr.slice(k * s, k * s + s);
  // the plan corner `sym` (0 = the middle of the +x end, going toward +z) is column i of the detailed rings; 3 is the split
  const col22 = (sym, end) => (sym === 3 && end ? N : (sym + N - 3) % N);
  // corner `sym` of ring j; hi: the side of a hard ring facing the next band; end: the split corner's other flap
  function v(j, sym, { hi = false, end = false, p, n } = {}) {
    const k = (hi ? rowHigh : rowLow)[j] + col22(sym, end);
    return add(p || at(pos, k, 3), at(uv, k, 2), n || [sn.getX(k), sn.getY(k), sn.getZ(k)]);
  }
  const tri = (...list) => { for (const [a, b, c] of list) I.push(a, b, c); };
  const fan = (f) => { for (let i = 1; i < f.length - 1; i++) I.push(f[0], f[i], f[i + 1]); };
  // a band between two rows of corners (Maps by sym), from each corner to the next
  const band = (a, b, syms) => { for (let s = 0; s < syms.length - 1; s++) fan([a.get(syms[s]), b.get(syms[s]), b.get(syms[s + 1]), a.get(syms[s + 1])]); };

  // round the tub from the split corner: the 12 corners of the plan, and the two the dent needs on the back
  const LOW = [3, 4, 7, 8, 9, 13, 14, 15, 18, 19, 20, 2, 3];
  const HIGH = [3, 4, 7, 8, 9, 13, 14, 15, 16, 17, 18, 19, 20, 2, 3];
  // the last entry is the split corner again, on its other flap
  function loop(j, syms, opt = {}, make = v) {
    const m = new Map();
    syms.forEach((s, k) => m.set(k === syms.length - 1 ? "end" : s, make(j, s, { ...opt, end: k === syms.length - 1 })));
    const keys = [...syms.slice(0, -1), "end"];
    return { get: (s) => m.get(s), keys };
  }

  // the rim: under the lip, its outer face, its top
  // Its outer face's two corners stand between the detailed model's rings, so it keeps their width.
  // Ring j at its own height (ky lowers it a little), part of the way (f) out to the widest ring.
  const moved = (j, f, ky) => (jj, s, o) => {
    const i = col22(s, o.end), a = at(pos, rowLow[j] + i, 3), b = at(pos, rowLow[7] + i, 3);
    return v(j, s, { ...o, p: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * ky, a[2] + (b[2] - a[2]) * f] });
  };
  const TOP = loop(5, HIGH, { hi: true });
  // the wall's own top edge: the same places, shaded as wall and not as the underside of the lip
  const W = loop(5, HIGH);
  const L1a = loop(6, HIGH, {}, moved(6, 0.6, 0)), L1b = loop(6, HIGH, { hi: true }, moved(6, 0.6, 0));
  const L2 = loop(8, HIGH, {}, moved(8, 0.35, 0));
  band(TOP, L1a, TOP.keys);
  band(L1b, L2, L2.keys);
  // the top's inner edge: the detailed model's inner lip, at the height of its top
  const inner = basePts(rings[9].y, -0.0145, 0);
  const D = loop(9, HIGH, {}, (j, s, o) => {
    const i = col22(s, o.end), k = rowLow[10] + i;
    const p = at(pos, k, 3);
    p[1] = 0.6 * pos[(rowLow[10] + i) * 3 + 1] + 0.4 * pos[(rowLow[9] + i) * 3 + 1];
    // its picture and shading are those of the foot of the roll into the tub, so the top band rounds off and darkens
    return add(p, at(uv, k, 2), [sn.getX(k), sn.getY(k), sn.getZ(k)]);
  });
  band(L2, D, D.keys);

  // the foot: a bevel round the bottom edge
  const at1 = basePts(rings[1].y, 0.0015, 0);            // 2.5 mm in, as the detailed wall is just above it
  const G1 = loop(1, LOW, { hi: true }, (j, s, o) => v(1, s, { ...o, p: [at1[col22(s)][0], rings[1].y, at1[col22(s)][1]] }));
  if (!under) {
    const G0 = loop(0, LOW), G1a = loop(1, LOW, {}, (j, s, o) => v(1, s, { ...o, p: at(P, G1.get(o.end ? "end" : s), 3) }));
    band(G0, G1a, G0.keys);
  }
  else for (const k of G1.keys) P[G1.get(k) * 3 + 1] = 0;          // "under": the wall runs straight down to the floor
  fan(LOW.slice(0, -1).map((s) => {
    const p = at(pos, rowLow[under ? 1 : 0] + col22(s), 3);
    if (under) p[1] = 0;
    return add(p, [1016 / 1024, 1 - 1016 / 1024], [0, -1, 0]);
  }));

  // ---------- outer wall ----------
  const mid = (j, sym) => {                              // the split's foot: one point for both flaps, on each side's texture
    const a = at(pos, rowLow[j] + col22(sym, false), 3), b = at(pos, rowLow[j] + col22(sym, true), 3);
    return a.map((c, k) => (c + b[k]) / 2);
  };
  const S = mid(3, 3), Sa = v(3, 3, { p: S }), Sb = v(3, 3, { p: S, end: true });
  const G = G1;
  tri([G.get(3), Sa, G.get(4)], [Sa, W.get(3), W.get(4)], [Sa, W.get(4), G.get(4)]);             // split, the front's flap
  tri([G.get(2), W.get(2), Sb], [W.get(2), W.get("end"), Sb], [G.get(2), Sb, G.get("end")]);     // split, the end's flap
  for (const [a, b] of [[4, 7], [7, 8], [8, 9], [13, 14], [14, 15], [18, 19], [19, 20]]) fan([G.get(a), W.get(a), W.get(b), G.get(b)]);
  // an end with its hand grip: two corners pushed in under the lip
  const grip = (ya, yb, j, a, b, qa, qb) => {
    const A = v(j, qa), B = v(j, qb);
    tri([ya.get(a), yb.get(a), A], [yb.get(a), yb.get(b), B], [yb.get(a), B, A], [yb.get(b), ya.get(b), B], [ya.get(b), ya.get(a), A], [ya.get(b), A, B]);
  };
  grip(G, W, 4, 9, 13, 10, 12);
  grip(G, W, 4, 20, 2, 21, 1);
  // the long back side: one more point where the dent bows the wall
  const M = v(3, 16);
  tri([G.get(15), W.get(15), M], [W.get(15), W.get(16), M], [W.get(16), W.get(17), M], [M, W.get(17), G.get(18)], [W.get(17), W.get(18), G.get(18)], [M, G.get(18), G.get(15)]);

  // ---------- inner wall ----------
  const up = (k) => new THREE.Vector3(sn.getX(k), sn.getY(k) + 0.35, sn.getZ(k)).normalize().toArray();
  const Di = loop(9, HIGH, {}, (j, s, o) => {
    const i = col22(s, o.end), d = D.get(o.end ? "end" : s);
    return add(at(P, d, 3), at(uv, rowLow[10] + i, 2), up(rowLow[12] + i));
  });
  const F = loop(14, LOW);
  const Si = mid(12, 3), Ia = v(12, 3, { p: Si }), Ib = v(12, 3, { p: Si, end: true });
  tri([Di.get(3), Ia, Di.get(4)], [Ia, F.get(3), F.get(4)], [Ia, F.get(4), Di.get(4)]);
  tri([Di.get(2), F.get(2), Ib], [F.get(2), F.get("end"), Ib], [Di.get(2), Ib, Di.get("end")]);
  fan([Di.get(4), F.get(4), F.get(7), Di.get(7)]);
  for (const [a, b, c] of [[7, 8, 9], [13, 14, 15], [18, 19, 20]]) tri([Di.get(a), F.get(a), Di.get(b)], [Di.get(b), F.get(a), F.get(c)], [Di.get(b), F.get(c), Di.get(c)]);
  grip(Di, F, 11, 9, 13, 10, 12);
  grip(Di, F, 11, 20, 2, 21, 1);
  const Mi = v(12, 16);
  tri([Di.get(15), F.get(15), Mi], [F.get(15), F.get(18), Mi], [F.get(18), Di.get(18), Di.get(17)], [F.get(18), Di.get(17), Mi], [Di.get(17), Di.get(16), Mi], [Di.get(16), Di.get(15), Mi]);

  // ---------- the floor ----------
  fan(LOW.slice(0, -1).filter((s) => s !== 8 && s !== 14 && s !== 19).reverse().map((s) => {
    const p = at(pos, rowLow[14] + col22(s), 3);
    return add(p, [fcol(p[0]) / 1024, 1 - frow(p[2]) / 1024], [0, 1, 0]);
  }));

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(Nm, 3));
  geo.setIndex(I);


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
