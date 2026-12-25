import * as THREE from "three";

// Baseline of the plastic trash can: the same tapered can, pale lip, slump, dent, channels, foot step,
// handles, stencil and dirt, on far fewer corners. The lip has 17 sides; the wall has 12, two on each
// channel and one down the dent; the inside is one band; each handle is two bars and two posts.

function rngMaker(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export default function make(step) {
  const rnd = rngMaker(4711);
  const N = 20; // sides
  const RIB_H = 0.022;
  const SLUMP = 0.026;
  const rOf = (y) => 0.214 + (y - 0.05) * 0.0842;


  const outer = [
    { r: 0.222, y: 0 },
    { r: 0.227, y: 0.028 },
    { r: 0.214, y: 0.05, rib: 0.25 },
    { r: rOf(0.18), y: 0.18, rib: 1, dent: 0.026 },
    { r: rOf(0.33), y: 0.33, rib: 1, dent: 0.052 },
    { r: rOf(0.48), y: 0.48, rib: 1, dent: 0.034 },
    { r: rOf(0.62), y: 0.62, rib: 0.8, dent: 0.006 },
    { r: 0.264, y: 0.632, slump: 0.6 },
    { r: 0.279, y: 0.646, slump: 1, pull: 0.01 },
    { r: 0.28, y: 0.68, slump: 1, pull: 0.012 },
    { r: 0.268, y: 0.69, slump: 1, pull: 0.012 },
    { r: 0.254, y: 0.69, slump: 1, pull: 0.012 },
  ];
  const inner = [
    { r: 0.254, y: 0.69, slump: 1, pull: 0.012 },
    { r: 0.252, y: 0.655, slump: 0.7, pull: 0.01, dent: 0.006 },
    { r: 0.2385, y: 0.4, dent: 0.045 },
    { r: 0.205, y: 0.06 },
  ];

  // texture layout (px)
  const OUT_Y1 = 400, IN_Y0 = 420, IN_Y1 = 730;
  const FLOOR = { x: 480, y: 890, s: 640 };
  const BASE = { x: 810, y: 890, s: 640 };

  // rows of each ring by arc length
  function rowsFor(list, y0, y1) {
    const arc = [0];
    for (let k = 1; k < list.length; k++) {
      arc.push(arc[k - 1] + Math.hypot(list[k].r - list[k - 1].r, list[k].y - list[k - 1].y));
    }
    const tot = arc[arc.length - 1];
    return arc.map((a) => y0 + (a / tot) * (y1 - y0));
  }
    // outer: bottom (ring 0) at OUT_Y1, rim top inner edge at 0
  const outArc = [0];
  for (let k = 1; k < outer.length; k++)
    outArc.push(outArc[k - 1] + Math.hypot(outer[k].r - outer[k - 1].r, outer[k].y - outer[k - 1].y));
  const outPy = outArc.map((a) => OUT_Y1 - (a / outArc[outArc.length - 1]) * OUT_Y1);
  const inPy = rowsFor(inner, IN_Y0, IN_Y1);

  // the picture's row for a height on the outer wall (the detailed model's own layout)
  function rowYOf(y) {
    for (let k = 0; k < outer.length - 1; k++) {
      if (y >= outer[k].y && y <= outer[k + 1].y && outer[k + 1].y > outer[k].y) {
        const t = (y - outer[k].y) / (outer[k + 1].y - outer[k].y);
        return outPy[k] + (outPy[k + 1] - outPy[k]) * t;
      }
    }
    return outPy[outPy.length - 1];
  }
  const under = step === "under";

  // ---------- the detailed shell, only to read its smooth shading ----------
  const RIB_AT = [36, 54, 126, 144];
  const ribP = (d) => (RIB_AT.includes(Math.abs(Math.round(d))) ? 1 : 0);
  const DENT = [1, 0.6, 0], SLP = [1, 0.5, 0];
  const at = (list, steps) => { const i = Math.floor(steps + 1e-6), t = steps - i; return i >= 2 ? 0 : list[i] + (list[i + 1] - list[i]) * t; };
  const dentP = (d) => at(DENT, Math.abs(d) / 18);
  const slumpP = (d) => at(SLP, Math.abs(d + 90) / 18);
  function place(s, d) {
    const phi = (d * Math.PI) / 180;
    let r = s.r + (s.rib || 0) * RIB_H * ribP(d) - (s.dent || 0) * dentP(d), y = s.y;
    if (s.slump) { const p = slumpP(d); r -= (s.pull || 0) * p; y -= SLUMP * s.slump * p; }
    return [r * Math.sin(phi), y, r * Math.cos(phi)];
  }
  const sm = new Map();
  const key = (p) => p.map((v) => Math.round(v * 2e4)).join(",");
  function addN(a, b, c) {
    const u = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), v = new THREE.Vector3(...c).sub(new THREE.Vector3(...b));
    u.cross(v);
    for (const p of [a, b, c]) { const k = key(p); if (!sm.has(k)) sm.set(k, new THREE.Vector3()); sm.get(k).add(u); }
  }
  const DEG = Array.from({ length: 21 }, (_, c) => 18 * c - 180);
  const bandsOf = (rows) => {
    for (let k = 0; k < rows.length - 1; k++)
      for (let c = 0; c < 20; c++) {
        const a = place(rows[k], DEG[c]), a1 = place(rows[k], DEG[(c + 1) % 20]), b = place(rows[k + 1], DEG[c]), b1 = place(rows[k + 1], DEG[(c + 1) % 20]);
        addN(a, a1, b); addN(a1, b1, b);
      }
  };
  bandsOf(outer); bandsOf(inner);
  for (let c = 0; c < 20; c++) {
    addN(place(inner[3], DEG[c]), place(inner[3], DEG[(c + 1) % 20]), [0, 0.05, 0]);
    addN(place(outer[0], DEG[(c + 1) % 20]), place(outer[0], DEG[c]), [0, 0, 0]);
  }
  // the detailed shading of ring s at any angle: between its two nearest columns
  function shade(s, d) {
    const f = (d + 180) / 18, i = Math.floor(f + 1e-6), t = f - i;
    const n = sm.get(key(place(s, DEG[i % 20]))).clone().normalize();
    if (t > 1e-3) n.lerp(sm.get(key(place(s, DEG[(i + 1) % 20]))).clone().normalize(), t).normalize();
    return n;
  }

  // ---------- geometry ----------
  const pos = [], uvp = [], nor = [], idx = [];
  function vert(p, uv, n) {
    pos.push(...p); uvp.push(uv[0], uv[1]); nor.push(n.x, n.y, n.z);
    return pos.length / 3 - 1;
  }
  const tri = (a, b, c) => idx.push(a, b, c);
  // a ring: columns (degrees, -180 to 180), its shape, its row in the picture, the detailed ring that shades it
  const ring = (deg, s, py, sh) => deg.map((d) => ({ d, i: vert(place(s, d), [((d + 180) / 360) * 1024, py], shade(sh, d)) }));
  // joins two rings with different column counts (same winding as the detailed bands)
  // "mid" leans each corner of ring a to the nearest corner of ring b instead of the next one.
  // "mirror" turns the diagonals of the right half the other way, so a dent folds the same on both sides
  function zip(a, b, out = tri, mid = false, mirror = false) {
    let i = 0, j = 0;
    while (i < a.length - 1 || j < b.length - 1) {
      if (j === b.length - 1 || (i < a.length - 1 && (mirror && a[i + 1].d > 0 && a[i + 1].d <= 36 ? a[i + 1].d < b[j + 1].d : a[i + 1].d <= (mid ? (b[j].d + b[j + 1].d) / 2 + (a[i + 1].d > 0 ? 24 : 0) : b[j + 1].d)))) { out(a[i].i, a[i + 1].i, b[j].i); i++; }
      else { out(a[i].i, b[j + 1].i, b[j].i); j++; }
    }
  }
  // a zip with more corners on the front column of ring "low" (a lower ring), from low to high: the dent
  function zipDent(a, b, low, corners, mid = false) {
    const list = [];
    zip(a, b, (...t) => list.push(t), mid, !mid);
    const c = low.findIndex((v) => v.d === 0), f = low[c].i, top = corners[corners.length - 1];
    for (const t of list) {
      if (!t.includes(f)) { tri(...t); continue; }
      tri(...t.map((v) => (v === f ? top : v)));
      // the two neighbours along the low ring: fill down from the top corner to the ring
      for (const n of [low[c - 1].i, low[c + 1].i]) {
        if (!t.includes(n)) continue;
        const chain = [f, ...corners], other = t.find((v) => v !== f && v !== n);
        for (let k = 0; k < chain.length - 1; k++) { const w = t.map((v) => (v === f ? chain[k] : v === other ? chain[k + 1] : v)); tri(...w); }
      }
    }
  }
  const cols = (n) => Array.from({ length: n + 1 }, (_, c) => (360 / n) * c - 180);

  // the lip: 18 degree columns round the sag, about 23 degrees elsewhere
  const SAG = [-180, -162, -144, -126, -108, -90, -72, ...Array.from({ length: 11 }, (_, c) => -54 + 23.4 * c)];
  const TOP = under ? cols(14) : SAG;
  const FOOT = under ? cols(14) : cols(16);
  // the wall: two columns on each channel's ridge, one on the front dent and one under each handle
  const WALL = [-180, -144, -126, -90, -54, -36, 0, 36, 54, 90, 126, 144, 180];

  const rOfY = (y) => rOf(y);
  const low = { r: 0.214, y: 0.05, rib: 0.4 };
  const lowSh = outer[2];
  const mid = { r: rOfY(0.17), y: 0.17, rib: 1, dent: 0.024 };
  const top = { r: 0.264, y: 0.634, rib: 0.7, slump: 0.6 };
  const floorS = { r: 0.205, y: 0.06 };

  // foot: ground edge, its top, the step in
  const F0 = ring(FOOT, outer[0], outPy[0], outer[0]);
  const F1 = ring(FOOT, outer[1], outPy[1], outer[1]);
  const W0 = ring(WALL, low, outPy[2], lowSh);
  zip(F0, F1); zip(F1, W0);
  // wall
  const W1 = ring(WALL, mid, rowYOf(0.17), outer[3]);
  const W2 = ring(WALL, top, rowYOf(0.634), outer[6]);
  zip(W0, W1);
  // the dent: two corners on the front column, its deepest point and the bend above it
  const dent = [{ r: rOfY(0.33), y: 0.33, dent: 0.052 }, { r: rOfY(0.48), y: 0.48, dent: 0.034 }].map((s, k) =>
    vert(place(s, 0), [512, rowYOf(s.y)], shade(outer[4 + k], 0)));
  zipDent(W1, W2, W1, dent);
  // one corner beside the dent, high up on the right: without it the outline there takes a sharp notch under the lip
  {
    const from = dent[dent.length - 1], to = W2.find((v) => v.d === 36).i;
    const m = vert(place({ r: rOfY(0.56), y: 0.56 }, 26), [((26 + 180) / 360) * 1024, rowYOf(0.56)], shade(outer[5], 26));
    for (let k = idx.length - 3; k >= 0; k -= 3) {
      const t = idx.slice(k, k + 3);
      // the edge the two share is halved at the new corner
      if (t.includes(from) && t.includes(to)) idx.splice(k, 3, ...t.map((v) => (v === from ? m : v)), ...t.map((v) => (v === to ? m : v)));
    }
  }
  // under the lip, the lip and its top
  const U = ring(WALL, top, rowYOf(0.634), outer[7]);
  const L0 = ring(TOP, outer[8], outPy[8], outer[8]);
  const L1 = ring(TOP, outer[9], outPy[9], outer[9]);
  const L2 = ring(TOP, outer[10], outPy[10], outer[10]);
  const L3 = ring(TOP, outer[11], outPy[11], outer[11]);
  zip(U, L0); zip(L0, L1); zip(L1, L2); zip(L2, L3);
  // inside: one band from the lip to the floor, with one corner for the dent
  const I0 = ring(TOP, inner[0], inPy[0], inner[0]);
  const I3 = ring(WALL, floorS, inPy[3], inner[3]);
  const inDent = { r: 0.2385, y: 0.4, dent: 0.058 };
  const ic = vert(place(inDent, 0), [512, inPy[2]], shade(inner[2], 0));
  zipDent(I0, I3, I3, [ic], true);
  // a flat round face, no centre point
  function disc(deg, s, up, F) {
    const n = new THREE.Vector3(0, up, 0);
    const v = deg.slice(0, -1).map((d) => {
      const p = place(s, d);
      return vert(p, [F.x + p[0] * F.s, F.y + p[2] * F.s], n);
    });
    let a = 0, b = v.length - 1, turn = true;
    while (b - a > 1) {
      const t = turn ? [v[a], v[a + 1], v[b]] : [v[a], v[b - 1], v[b]];
      if (turn) a++; else b--;
      turn = !turn;
      if (up > 0) tri(t[0], t[1], t[2]); else tri(t[0], t[2], t[1]);
    }
  }
  disc(WALL, floorS, 1, FLOOR);
  disc(FOOT, outer[0], -1, BASE);

  // ---------- handles: real bars, two long ones and two posts, with no face against the can; the left one broken ----------
  const H_RAW = { x0: 160, x1: 280, y0: 770, y1: 1000 };
  const H_PLAIN = { x0: 20, x1: 140, y0: 770, y1: 1000 };
  const HW = 0.085, Z1 = 0.292, POST = HW - 0.024;
  function handle(deg, broken) {
    const phi = (deg * Math.PI) / 180;
    const tx = new THREE.Vector3(Math.cos(phi), 0, -Math.sin(phi)), oz = new THREE.Vector3(Math.sin(phi), 0, Math.cos(phi));
    const up = new THREE.Vector3(0, 1, 0);
    // how far in a face reaches at x: just inside the outer wall, which stands out most under the middle
    const back = (x) => 0.247 - (0.011 * Math.abs(x)) / HW;
    // a flat face: corners as [x, y, z] on the handle, its normal, and where each corner lies on the picture
    function face(pts, n, at, Rg = H_PLAIN) {
      const world = pts.map(([x, y, z]) => new THREE.Vector3().addScaledVector(tx, x).addScaledVector(oz, z).setY(y));
      const uvs = pts.map((q) => { const [a, b, h] = at(q); return [Rg.x0 + a * 620, Rg.y0 + (h - b) * 620]; });
      const turn = new THREE.Vector3().subVectors(world[1], world[0]).cross(new THREE.Vector3().subVectors(world[2], world[0]));
      const v = world.map((p, k) => vert(p.toArray(), uvs[k], n));
      for (let k = 1; k < v.length - 1; k++) turn.dot(n) > 0 ? tri(v[0], v[k], v[k + 1]) : tri(v[0], v[k + 1], v[k]);
    }
    // the front of a piece
    const front = (x0, x1, y0, y1) => face([[x0, y0, Z1], [x1, y0, Z1], [x1, y1, Z1], [x0, y1, Z1]], oz,
      ([x, y]) => [x - x0, y - y0, y1 - y0]);
    // a level face, seen from above (+1) or below (-1); its back edge follows the wall
    function level(x0, x1, y, way, Rg) {
      const mid = x0 < 0 && x1 > 0 ? [[0, y, back(0)]] : [];
      face([...mid, [x0, y, back(x0)], [x0, y, Z1], [x1, y, Z1], [x1, y, back(x1)]], up.clone().multiplyScalar(way),
        ([x, , z]) => [x - x0, way > 0 ? Z1 - z : z - 0.235, Z1 - 0.235], Rg);
    }
    // an upright face across the handle, looking right (+1) or left (-1)
    const side = (x, y0, y1, way, Rg) => face([[x, y0, back(x)], [x, y1, back(x)], [x, y1, Z1], [x, y0, Z1]], tx.clone().multiplyScalar(way),
      ([, y, z]) => [y - y0, way > 0 ? z - 0.235 : Z1 - z, Z1 - 0.235], Rg);

    // top bar
    front(-HW, HW, 0.575, 0.6);
    level(-HW, HW, 0.6, 1);
    level(-HW, HW, 0.575, -1);
    // right post, and the right end over all three
    front(POST, HW, 0.54, 0.575);
    side(POST, 0.54, 0.575, -1);
    side(HW, 0.515, 0.6, 1);
    // bottom bar: only its outer half is left on the broken one
    const from = broken ? 0.012 : -HW;
    front(from, HW, 0.515, 0.54);
    level(from, HW, 0.54, 1);
    level(from, HW, 0.515, -1);
    if (!broken) {
      front(-HW, -POST, 0.54, 0.575);
      side(-POST, 0.54, 0.575, 1);
      side(-HW, 0.515, 0.6, -1);
    } else {
      // the snapped end, and the left post sheared short, both raw and pale where they broke
      side(from, 0.515, 0.54, -1, H_RAW);
      front(-HW, -POST, 0.557, 0.575);
      side(-POST, 0.557, 0.575, 1);
      level(-HW, -POST, 0.557, -1, H_RAW);
      side(-HW, 0.557, 0.6, -1);
    }
  }
  handle(90, false);
  handle(-90, true);

  // ---------- texture ----------
  const cv = document.createElement("canvas");
  cv.width = cv.height = 1024;
  const g = cv.getContext("2d");
  const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const R = (a, b) => a + rnd() * (b - a);
  g.fillStyle = "#3d3e3a";
  g.fillRect(0, 0, 1024, 1024);

  function clipTo(x0, y0, x1, y1, fn) {
    g.save();
    g.beginPath();
    g.rect(x0, y0, x1 - x0, y1 - y0);
    g.clip();
    fn();
    g.restore();
  }
  function dab(x, y, r, col, a, sy = 1) {
    for (const dx of [0, -1024, 1024]) {
      const cx = x + dx;
      if (cx + r < 0 || cx - r > 1024) continue;
      g.save();
      g.translate(cx, y);
      g.scale(1, sy);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
      gr.addColorStop(0, rgba(col, a));
      gr.addColorStop(1, rgba(col, 0));
      g.fillStyle = gr;
      g.beginPath();
      g.arc(0, 0, r, 0, 7);
      g.fill();
      g.restore();
    }
  }
  function streak(x, y, len, w, col, a) {
    for (const dx of [0, -1024, 1024]) {
      const cx = x + dx;
      if (cx + w < 0 || cx > 1024) continue;
      const gr = g.createLinearGradient(0, y, 0, y + len);
      gr.addColorStop(0, rgba(col, a));
      gr.addColorStop(0.7, rgba(col, a * 0.5));
      gr.addColorStop(1, rgba(col, 0));
      g.fillStyle = gr;
      g.fillRect(cx, y, w, len);
    }
  }
  function grain(x0, y0, x1, y1, n, amax) {
    for (let i = 0; i < n; i++) {
      const s = 1 + ((rnd() * 3.2) | 0);
      g.fillStyle = rnd() < 0.5 ? `rgba(255,255,248,${R(0.03, amax)})` : `rgba(0,0,0,${R(0.04, amax * 1.2)})`;
      g.fillRect(R(x0, x1), R(y0, y1), s, s);
    }
  }
  function line(pts, w, col, a) {
    g.strokeStyle = rgba(col, a);
    g.lineWidth = w;
    g.lineCap = "round";
    g.beginPath();
    pts.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.stroke();
  }
  function crack(x, y, dx, dy, len, w, col = [18, 16, 14], halo = true) {
    const pts = [[x, y]];
    let px = x, py = y;
    const steps = Math.ceil(len / 7);
    for (let k = 0; k < steps; k++) {
      px += dx * 7 + R(-3.5, 3.5);
      py += dy * 7 + R(-3.5, 3.5);
      pts.push([px, py]);
      if (rnd() < 0.18) crack(px, py, dx + R(-0.8, 0.8), dy + R(-0.6, 0.6), len * 0.3, w * 0.6, col, false);
    }
    if (halo) line(pts, w * 4, [225, 225, 215], 0.18);
    line(pts, w, col, 0.85);
  }
  const rowY = rowYOf;
  const colPhi = (deg) => ((deg + 180) / 360) * 1024;

  // ===== outer wall =====
  clipTo(0, 0, 1024, OUT_Y1 + 4, () => {
    // 1 base colour: chalky grey, paler on top and on the sun side
    const gr = g.createLinearGradient(0, 0, 0, OUT_Y1);
    gr.addColorStop(0, "#b4b7b0");
    gr.addColorStop(0.2, "#989c97");
    gr.addColorStop(0.55, "#7e827e");
    gr.addColorStop(1, "#4f524d");
    g.fillStyle = gr;
    g.fillRect(0, 0, 1024, OUT_Y1 + 4);
    const hg = g.createLinearGradient(0, 0, 1024, 0);
    hg.addColorStop(0, "rgba(10,12,10,0.20)");
    hg.addColorStop(0.28, "rgba(10,12,10,0)");
    hg.addColorStop(0.5, "rgba(255,255,240,0.09)");
    hg.addColorStop(0.72, "rgba(10,12,10,0)");
    hg.addColorStop(1, "rgba(10,12,10,0.20)");
    g.fillStyle = hg;
    g.fillRect(0, 0, 1024, OUT_Y1 + 4);
    // soft blotches of fade and dirt
    for (let i = 0; i < 110; i++) {
      const lightB = rnd() < 0.45;
      dab(R(0, 1024), R(0, OUT_Y1), R(30, 140), lightB ? [205, 208, 198] : (rnd() < 0.5 ? [58, 62, 54] : [92, 80, 60]), R(0.07, 0.2), R(0.5, 1));
    }
    // moulding flow lines
    for (let i = 0; i < 260; i++) {
      streak(R(0, 1024), R(0, 300), R(60, 260), R(1, 2), rnd() < 0.5 ? [255, 255, 245] : [0, 0, 0], R(0.015, 0.035));
    }
    // ribs: light on the left slope, dark on the right
    for (const deg of [-135, -45, 45, 135]) {
      const cx = colPhi(deg);
      const w = 1024 / N; // one segment
      for (const dx of [0, -1024, 1024]) {
        const x = cx + dx;
        const yb = rowY(0.05), yt = rowY(0.62);
        let gr2 = g.createLinearGradient(x - w * 1.2, 0, x - w * 0.4, 0);
        gr2.addColorStop(0, "rgba(255,255,245,0)");
        gr2.addColorStop(1, "rgba(255,255,245,0.24)");
        g.fillStyle = gr2;
        g.fillRect(x - w * 1.2, yt, w * 0.8, yb - yt);
        gr2 = g.createLinearGradient(x + w * 0.4, 0, x + w * 1.2, 0);
        gr2.addColorStop(0, "rgba(0,0,0,0.34)");
        gr2.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = gr2;
        g.fillRect(x + w * 0.4, yt, w * 0.8, yb - yt);
        // rib crest: slightly paler, wear shows through
        g.fillStyle = "rgba(255,255,245,0.06)";
        g.fillRect(x - w * 0.4, yt, w * 0.8, yb - yt);
      }
    }
    // under-lip shadow and lip faces
    const yl = rowY(0.632);
    const sh = g.createLinearGradient(0, yl, 0, yl + 36);
    sh.addColorStop(0, "rgba(10,10,8,0.45)");
    sh.addColorStop(1, "rgba(10,10,8,0)");
    g.fillStyle = sh;
    g.fillRect(0, yl, 1024, 36);
    // 2 fine grain
    grain(0, 0, 1024, OUT_Y1, 70000, 0.12);
    // 3 grime: low third, base of ribs, drips under the lip
    const gl = g.createLinearGradient(0, rowY(0.3), 0, OUT_Y1);
    gl.addColorStop(0, "rgba(46,40,30,0)");
    gl.addColorStop(0.5, "rgba(46,40,30,0.5)");
    gl.addColorStop(1, "rgba(28,24,18,0.85)");
    g.fillStyle = gl;
    g.fillRect(0, rowY(0.3), 1024, OUT_Y1 - rowY(0.3) + 4);
    // water-stain tongues running down from the rim into the grime
    for (let i = 0; i < 24; i++) streak(R(0, 1024), rowY(0.6), R(120, 330), R(6, 22), [60, 50, 36], R(0.08, 0.2));
    for (let i = 0; i < 140; i++) {
      const x = R(0, 1024);
      streak(x, yl + R(2, 12), R(30, 260), R(1, 4.5), [38, 33, 26], R(0.14, 0.4));
    }
    for (let i = 0; i < 60; i++) {
      dab(R(0, 1024), R(rowY(0.25), OUT_Y1), R(12, 55), [48, 40, 28], R(0.1, 0.28), R(0.5, 1));
    }
    // mud splash up the lower side
    for (let i = 0; i < 160; i++) {
      const y = OUT_Y1 - Math.pow(rnd(), 2.2) * 180;
      g.fillStyle = `rgba(52,42,30,${R(0.15, 0.5)})`;
      g.beginPath();
      g.arc(R(0, 1024), y, R(0.8, 3.2), 0, 7);
      g.fill();
    }
    // algae in the foot groove
    for (let i = 0; i < 40; i++) {
      dab(R(0, 1024), R(rowY(0.02), rowY(0.07)), R(8, 30), [66, 84, 46], R(0.12, 0.26), 0.6);
    }
    // dirt-choked vents: a row of slots above the foot, filled with dirt
    for (let k = 0; k < 14; k++) {
      const cx = ((k + 0.5) / 14) * 1024;
      const fromRib = [-135, -45, 45, 135].some((d) => Math.abs(colPhi(d) - cx) < 36);
      if (fromRib) continue;
      const y0 = rowY(0.07), y1 = rowY(0.145);
      g.fillStyle = "#1c1a16";
      g.beginPath();
      g.roundRect(cx - 11, y0, 22, y1 - y0, 9);
      g.fill();
      g.fillStyle = "rgba(255,255,245,0.14)";
      g.fillRect(cx - 9, y0 - 1, 18, 2);
      // dirt fill
      const fill = R(0.35, 0.8);
      g.fillStyle = "rgba(64,56,42,0.95)";
      g.beginPath();
      g.roundRect(cx - 10, y1 - (y1 - y0) * fill, 20, (y1 - y0) * fill, 8);
      g.fill();
      grain(cx - 10, y0, cx + 10, y1, 40, 0.3);
    }
    // 4 worn edges: pale broken bands on lip, foot and rib crests
    function worn(row, th, col, cover, a) {
      let x = 0;
      while (x < 1024) {
        const len = R(8, 70);
        if (rnd() < cover) {
          g.fillStyle = rgba(col, R(a * 0.5, a));
          g.fillRect(x, row + R(-th * 0.5, th * 0.3), len, th * R(0.4, 1.2));
        }
        x += len + R(0, 24);
      }
    }
    const lipTop = rowY(0.688);
    worn(lipTop + 3, 6, [200, 200, 190], 0.6, 0.4);
    worn(rowY(0.646), 6, [208, 208, 198], 0.5, 0.45); // lip underside corner
    worn(rowY(0.678), 6, [200, 200, 190], 0.6, 0.4);
    worn(rowY(0.028), 8, [150, 148, 134], 0.7, 0.3); // foot ring
    worn(rowY(0.002), 6, [130, 126, 112], 0.7, 0.3);
    for (const deg of [-135, -45, 45, 135]) {
      for (let i = 0; i < 22; i++) {
        g.fillStyle = `rgba(220,220,208,${R(0.1, 0.3)})`;
        g.fillRect(colPhi(deg) + R(-8, 8), R(rowY(0.1), rowY(0.62)), R(1.5, 3), R(6, 30));
      }
    }
    // chalk on top: bleached patches, paler where the sun hits
    for (let i = 0; i < 40; i++) dab(R(0, 1024), R(40, 150), R(25, 90), [225, 226, 216], R(0.06, 0.14), R(0.4, 0.9));
    // 5 no rust on plastic, but orange-brown iron stains from something that stood against it
    for (let i = 0; i < 26; i++) {
      streak(R(300, 760), R(rowY(0.45), rowY(0.2)), R(20, 110), R(2, 7), [112, 66, 36], R(0.07, 0.17));
    }
    // handle pockets: a darker recess behind each hole
    for (const deg of [-90, 90]) {
      const cx = colPhi(deg);
      const y0 = rowY(0.543), y1 = rowY(0.572);
      g.fillStyle = "rgba(18,17,14,0.85)";
      g.fillRect(cx - 40, y1, 80, y0 - y1);
      const sh2 = g.createLinearGradient(0, y1, 0, y0);
      sh2.addColorStop(0, "rgba(0,0,0,0.5)");
      sh2.addColorStop(1, "rgba(60,52,40,0.4)");
      g.fillStyle = sh2;
      g.fillRect(cx - 40, y1, 80, y0 - y1);
      // dirt-stained skirt above/below the lug
      for (let i = 0; i < 6; i++) streak(cx + R(-60, 60), rowY(0.515), R(40, 120), R(2, 6), [36, 30, 22], R(0.15, 0.3));
    }
    // 6 stencilled number, faded and chipped, and a spray scrawl
    g.save();
    g.font = "bold 74px Arial, Helvetica, sans-serif";
    g.textAlign = "center";
    g.fillStyle = "rgba(226,222,200,0.62)";
    g.fillText("47-B", colPhi(0), rowY(0.5));
    g.fillStyle = "rgba(226,222,200,0.5)";
    g.fillRect(colPhi(0) - 104, rowY(0.5) - 80, 6, 80);
    g.restore();
    // chip the stencil away
    g.save();
    g.globalCompositeOperation = "source-over";
    for (let i = 0; i < 260; i++) {
      const x = colPhi(0) + R(-110, 110), y = rowY(0.5) - R(0, 90);
      const k0 = R(-16, 16);
      const c = [122 + k0, 125 + k0, 120 + k0];
      dab(x, y, R(2, 9), c, R(0.4, 0.9));
    }
    g.restore();
    // scrawl: dull red spray, two sweeping strokes and a ring
    g.strokeStyle = "rgba(150,70,50,0.35)";
    g.lineWidth = 5;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(colPhi(22), rowY(0.4)); g.bezierCurveTo(colPhi(30), rowY(0.3), colPhi(36), rowY(0.5), colPhi(42), rowY(0.38));
    g.stroke();
    g.beginPath();
    g.moveTo(colPhi(24), rowY(0.28)); g.lineTo(colPhi(34), rowY(0.43));
    g.stroke();
    for (let i = 0; i < 90; i++) dab(colPhi(R(20, 44)), R(rowY(0.46), rowY(0.26)), R(2, 6), [140, 70, 52], R(0.04, 0.12));
    // 7 cracks: the left handle, stress whitening round its break
    const lx = colPhi(-90), ly = rowY(0.515);
    crack(lx + 6, ly, -0.15, 1, 120, 2.0);
    crack(lx + 36, ly - 4, 0.25, 1, 80, 1.6);
    crack(lx - 40, rowY(0.54), -0.6, 0.8, 56, 1.4);
    crack(lx + 40, rowY(0.6), 0.2, -1, 36, 1.4);
    dab(lx, rowY(0.53), 60, [235, 235, 225], 0.28, 0.7);
    dab(lx - 8, rowY(0.5), 40, [238, 238, 228], 0.18, 1);
    // crazing: hairline cracks round the slump in the rim, and one on the dent
    for (let i = 0; i < 14; i++) crack(lx + R(-50, 50), rowY(R(0.60, 0.65)), R(-0.3, 0.3), R(0.6, 1), R(10, 34), 0.8);
    crack(colPhi(2), rowY(0.31), 0.6, 0.3, 40, 1.1);
    crack(colPhi(-4), rowY(0.37), -0.8, 0.2, 30, 1.0);
    // dent: pale whitening ring, dirty on its low edge
    dab(colPhi(0), rowY(0.33), 54, [230, 230, 220], 0.2, 0.9);
    dab(colPhi(0), rowY(0.28), 36, [40, 34, 26], 0.2, 0.7);
    // 8 scuffs and scratches, mostly low, mostly on the dragged side (right, back)
    for (let i = 0; i < 150; i++) {
      const low = Math.pow(rnd(), 1.8);
      const y = rowY(0.02 + low * 0.6);
      const x = rnd() < 0.65 ? R(540, 1024) : R(0, 1024);
      const len = R(8, 46) * (rnd() < 0.1 ? 3 : 1);
      const ang = R(-0.25, 0.25) + (rnd() < 0.5 ? 0 : Math.PI / 2 * 0.15);
      line([[x, y], [x + Math.cos(ang) * len, y + Math.sin(ang) * len]], R(0.6, 1.3), rnd() < 0.4 ? [214, 214, 202] : [24, 22, 18], R(0.12, 0.34));
    }
    // rim top face is the strip's top rows: chalk it, then dirt
    for (let i = 0; i < 24; i++) dab(R(0, 1024), R(0, 24), R(8, 34), [60, 54, 44], R(0.04, 0.1), 0.5);
    g.fillStyle = 'rgba(150,152,144,0.38)';
    g.fillRect(0, 0, 1024, 34);
    for (let i = 0; i < 70; i++) dab(R(0, 1024), R(2, 32), R(6, 22), rnd() < 0.6 ? [50, 46, 38] : [225, 226, 216], R(0.08, 0.2), 0.6);
    grain(0, 0, 1024, 34, 900, 0.05);
  });

  // ===== inside wall =====
  clipTo(0, IN_Y0 - 2, 1024, IN_Y1 + 3, () => {
    const gr = g.createLinearGradient(0, IN_Y0, 0, IN_Y1);
    gr.addColorStop(0, "#5a5c55");
    gr.addColorStop(0.25, "#44453f");
    gr.addColorStop(1, "#1d1b17");
    g.fillStyle = gr;
    g.fillRect(0, IN_Y0 - 2, 1024, IN_Y1 - IN_Y0 + 5);
    for (let i = 0; i < 90; i++) {
      dab(R(0, 1024), R(IN_Y0, IN_Y1), R(25, 110), rnd() < 0.5 ? [96, 98, 88] : [18, 16, 12], R(0.07, 0.16), R(0.5, 1));
    }
    grain(0, IN_Y0, 1024, IN_Y1, 60000, 0.14);
    // streaks of run-down rain dirt from the rim
    for (let i = 0; i < 200; i++) {
      streak(R(0, 1024), IN_Y0 + R(0, 30), R(60, 300), R(1, 5), rnd() < 0.7 ? [24, 20, 14] : [120, 116, 100], R(0.12, 0.38));
    }
    // tide marks where water stood
    for (const [row, a] of [[IN_Y0 + 200, 0.4], [IN_Y0 + 245, 0.35], [IN_Y0 + 280, 0.4]]) {
      for (let x = 0; x < 1024; x += 14) {
        g.fillStyle = `rgba(80,66,44,${a * R(0.2, 1)})`;
        g.fillRect(x, row + R(-5, 5), R(10, 24), R(1.5, 4));
      }
    }
    // worn upper inside edge under the rim, pale
    for (let x = 0; x < 1024; ) {
      const len = R(10, 60);
      if (rnd() < 0.6) {
        g.fillStyle = `rgba(190,190,178,${R(0.15, 0.4)})`;
        g.fillRect(x, IN_Y0 + R(0, 5), len, R(3, 8));
      }
      x += len + R(0, 20);
    }
    const bot = g.createLinearGradient(0, IN_Y0 + 180, 0, IN_Y1);
    bot.addColorStop(0, "rgba(30,24,16,0)");
    bot.addColorStop(1, "rgba(24,18,10,0.7)");
    g.fillStyle = bot;
    g.fillRect(0, IN_Y0 + 180, 1024, IN_Y1 - IN_Y0 - 170);
    // scuffs
    for (let i = 0; i < 120; i++) {
      const x = R(0, 1024), y = R(IN_Y0 + 20, IN_Y1), len = R(8, 40);
      line([[x, y], [x + len, y + R(-6, 6)]], R(0.8, 1.6), rnd() < 0.6 ? [150, 150, 138] : [8, 8, 6], R(0.12, 0.35));
    }
    // inside the broken handle pocket the plastic is raw and pale
    for (let i = 0; i < 12; i++) crack(colPhi(-90) + R(-60, 60), IN_Y0 + R(40, 120), R(-0.2, 0.2), 1, R(30, 80), 1, [8, 8, 6]);
  });

  // the detailed model has a small groove where the wall meets the lip: here it is a soft dark line, painted,
  // strongest behind, where the groove shows, and faint in front
  clipTo(0, 0, 1024, OUT_Y1, () => {
    const top = rowY(0.646), foot = rowY(0.618);
    for (let x = 0; x < 1024; x += 8) {
      const turned = (Math.abs(x + 4 - 512) / 512) * 180;
      const a = 0.16 + 0.3 * Math.min(1, Math.max(0, (turned - 60) / 70));
      const gr = g.createLinearGradient(0, top, 0, foot);
      gr.addColorStop(0, "rgba(24,24,20,0)");
      gr.addColorStop(0.4, `rgba(24,24,20,${a})`);
      gr.addColorStop(1, "rgba(24,24,20,0)");
      g.fillStyle = gr;
      g.fillRect(x, top, 8, foot - top);
    }
  });

  // ===== floor =====
  clipTo(FLOOR.x - 140, FLOOR.y - 140, FLOOR.x + 140, FLOOR.y + 140, () => {
    g.fillStyle = "#2a2722";
    g.fillRect(FLOOR.x - 140, FLOOR.y - 140, 280, 280);
    for (let i = 0; i < 70; i++) dab(FLOOR.x + R(-130, 130), FLOOR.y + R(-130, 130), R(10, 55), rnd() < 0.5 ? [64, 52, 36] : [12, 10, 8], R(0.15, 0.4));
    // dried puddle ring
    g.strokeStyle = "rgba(90,76,52,0.5)";
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(FLOOR.x + 12, FLOOR.y + 6, 78, 66, 0.4, 0, 7);
    g.stroke();
    for (let i = 0; i < 6000; i++) {
      g.fillStyle = rnd() < 0.6 ? `rgba(150,138,110,${R(0.1, 0.5)})` : `rgba(0,0,0,${R(0.2, 0.5)})`;
      g.fillRect(FLOOR.x + R(-135, 135), FLOOR.y + R(-135, 135), R(1, 3.5), R(1, 3.5));
    }
    // loose dirt: leaf scraps and grit painted on
    for (let i = 0; i < 10; i++) {
      g.fillStyle = `rgba(${R(70, 100)},${R(60, 80)},${R(36, 50)},0.85)`;
      g.beginPath();
      g.ellipse(FLOOR.x + R(-90, 90), FLOOR.y + R(-90, 90), R(3, 10), R(2, 5), R(0, 3), 0, 7);
      g.fill();
    }
  });

  // ===== underside =====
  clipTo(BASE.x - 145, BASE.y - 145, BASE.x + 145, BASE.y + 145, () => {
    g.fillStyle = "#4a4943";
    g.fillRect(BASE.x - 145, BASE.y - 145, 290, 290);
    for (let i = 0; i < 60; i++) dab(BASE.x + R(-140, 140), BASE.y + R(-140, 140), R(10, 50), rnd() < 0.6 ? [34, 28, 20] : [120, 118, 106], R(0.12, 0.3));
    g.strokeStyle = "rgba(20,18,14,0.5)";
    g.lineWidth = 5;
    for (const rr of [40, 80, 120]) {
      g.beginPath();
      g.arc(BASE.x, BASE.y, rr, 0, 7);
      g.stroke();
    }
    grain(BASE.x - 145, BASE.y - 145, BASE.x + 145, BASE.y + 145, 8000, 0.25);
  });

  // ===== handle plates =====
  for (const [Rg, raw] of [[H_PLAIN, false], [H_RAW, true]]) {
    clipTo(Rg.x0 - 6, Rg.y0 - 6, Rg.x1 + 6, Rg.y1 + 6, () => {
      const hgr = g.createLinearGradient(0, Rg.y0, 0, Rg.y1);
      if (raw) {
        hgr.addColorStop(0, "#d4d4cb");
        hgr.addColorStop(1, "#b0afa4");
      } else {
        hgr.addColorStop(0, "#8b8e88");
        hgr.addColorStop(1, "#4d504b");
      }
      g.fillStyle = hgr;
      g.fillRect(Rg.x0 - 6, Rg.y0 - 6, Rg.x1 - Rg.x0 + 12, Rg.y1 - Rg.y0 + 12);
      for (let i = 0; i < 24; i++) dab(R(Rg.x0, Rg.x1), R(Rg.y0, Rg.y1), R(10, 40), rnd() < 0.5 ? [220, 220, 210] : [52, 46, 36], R(0.1, 0.25));
      grain(Rg.x0, Rg.y0, Rg.x1, Rg.y1, 4000, 0.18);
      if (raw) for (let i = 0; i < 30; i++) line([[R(Rg.x0, Rg.x1), R(Rg.y0, Rg.y1)], [R(Rg.x0, Rg.x1), R(Rg.y0, Rg.y1)]], 1, [120, 118, 106], 0.4);
      
    });
  }


  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.86, metalness: 0 });
  const group = new THREE.Group();
  group.name = "plastic-trash-can";
  function mesh(name, m, from, to) {
    const map = new Map(), P = [], N = [], T = [], I = [];
    for (const v of idx.slice(from, to)) {
      if (!map.has(v)) {
        map.set(v, map.size);
        P.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]);
        N.push(nor[v * 3], nor[v * 3 + 1], nor[v * 3 + 2]);
        T.push(uvp[v * 2] / 1024, 1 - uvp[v * 2 + 1] / 1024);
      }
      I.push(map.get(v));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(T, 2));
    geo.setIndex(I);
    const me = new THREE.Mesh(geo, m);
    me.name = name;
    group.add(me);
  }
  mesh("plastic trash can", mat, 0, idx.length);
  return group;
}
