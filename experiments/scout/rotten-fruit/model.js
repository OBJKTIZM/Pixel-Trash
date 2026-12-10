import * as THREE from "three";

// Rotten tomato: one lofted, sagging dome with a split, mould bumps and a dried calyx.
// Metres. Y up, origin under the middle on the ground, front +Z.

const N = 14; // sides
// profile: [radius, height] from base centre up to the top dimple centre
const PROFILE = [
  [0, 0],
  [0.0290, 0.0008],
  [0.0350, 0.0100],
  [0.0345, 0.0215],
  [0.0295, 0.0322],
  [0.0190, 0.0390],
  [0.0075, 0.0358],
  [0, 0.0318],
];
const TH0 = 0.25; // direction of the collapse (+X, a little to the front)
const CREASE = 2; // column of the split
const CREASE_F = [1, 1, 0.92, 0.72, 0.68, 0.80, 0.9, 1];

// mould lumps: skin vertices pushed out (they share the skin's vertices), ring, column, scale
const BUMPS = [
  [3, 1, 1.07], [4, 1, 1.10], [5, 1, 1.07], [3, 3, 1.07], [4, 3, 1.09], [5, 3, 1.06],
  [2, 1, 1.05], [2, 3, 1.05], [2, 6, 1.07], [2, 9, 1.06], [3, 12, 1.07], [3, 5, 1.05],
];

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
const hash = (i, k) => {
  const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
};

// profile length -> v
const SEG = [];
let TOTAL = 0;
for (let i = 1; i < PROFILE.length; i++) {
  const d = Math.hypot(PROFILE[i][0] - PROFILE[i - 1][0], PROFILE[i][1] - PROFILE[i - 1][1]);
  TOTAL += d;
  SEG.push(TOTAL);
}
const VMAX = 0.87;
const ringV = (i) => (i === 0 ? 0 : (VMAX * SEG[i - 1]) / TOTAL);

// the sagging, lopsided squash applied to every point
function deform(r, y, th) {
  const s = Math.pow(Math.max(0, Math.cos(th - TH0)), 1.3);
  const h = y / 0.0388;
  let yy = y * (1 - 0.4 * s);
  let rr = r * 0.95 * (1 + 0.1 * s * (h + 0.3));
  let x = Math.cos(th) * rr - 0.0035 * h;
  let z = Math.sin(th) * rr + 0.0012 * h;
  return [x, yy, z];
}

export default function make() {
  const pos = [];
  const uv = [];
  const idxMatte = [];
  const idxWet = [];
  const ringStart = [];

  // ---- body vertices
  for (let i = 0; i < PROFILE.length; i++) {
    ringStart.push(pos.length / 3);
    for (let k = 0; k <= N; k++) {
      const th = ((k % N) / N) * Math.PI * 2;
      let [r, y] = PROFILE[i];
      let u = k / N;
      if (i > 0 && i < PROFILE.length - 1) {
        // wrinkles and lumps in the mesh
        r *= 1 + 0.035 * hash(i, k % N) + 0.03 * Math.sin((k % N) * 2.3 + i * 1.7);
        y += 0.0012 * hash(k % N, i);
        // the split: a crease pulled in
        for (const [bi_, bk_, bs_] of BUMPS) if (bi_ === i && bk_ === (k % N)) r *= bs_;
        // dents where the flesh has caved in
        if ((i === 4 && (k % N) === 6) || (i === 3 && (k % N) === 11) || (i === 4 && (k % N) === 12)) r *= 0.88;
        if (i === 5 && (k % N) === 8) { r *= 0.9; y -= 0.003; }
        const d = Math.min(Math.abs(k - CREASE), Math.abs(k - CREASE - N), Math.abs(k - CREASE + N));
        const c = CREASE_F[i];
        if (d === 0) { r *= c; y -= (1 - c) * 0.008; }
        else if (d === 1) r *= 1 - (1 - c) * 0.38;
      }
      const p = deform(r, y, i === PROFILE.length - 1 ? TH0 + 1.3 : th);
      if (i === PROFILE.length - 1) { p[0] -= 0.003; }
      pos.push(p[0], p[1], p[2]);
      if (i === 0 || i === PROFILE.length - 1) u = (Math.min(k, N - 1) + 0.5) / N;
      uv.push(u, ringV(i === PROFILE.length - 1 ? PROFILE.length - 1 : i));
    }
  }
  const at = (i, k) => ringStart[i] + k;
  const last = PROFILE.length - 1;
  for (let k = 0; k < N; k++) {
    idxMatte.push(at(0, k), at(1, k), at(1, k + 1)); // base, faces down
    idxMatte.push(at(last, k), at(last - 1, k + 1), at(last - 1, k)); // top dimple, faces up
  }
  for (let i = 1; i < last - 1; i++) {
    for (let k = 0; k < N; k++) {
      const a = at(i, k), b = at(i + 1, k), c = at(i, k + 1), d = at(i + 1, k + 1);
      const wet = i >= 3 && (k === CREASE - 1 || k === CREASE);
      const arr = wet ? idxWet : idxMatte;
      arr.push(a, b, c, c, b, d);
    }
  }
  // dimple ring 6 to top pole: bands up to ring `last-1` already; ring last-2..last-1 band included above (i up to last-2)

  const body = new THREE.BufferGeometry();
  body.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  body.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  body.setIndex([...idxMatte, ...idxWet]);
  body.addGroup(0, idxMatte.length, 0);
  body.addGroup(idxMatte.length, idxWet.length, 1);
  body.computeVertexNormals();
  {
    // close the seam
    const nrm = body.attributes.normal;
    for (let i = 0; i < PROFILE.length; i++) {
      const a = at(i, 0), b = at(i, N);
      const x = nrm.getX(a) + nrm.getX(b), y = nrm.getY(a) + nrm.getY(b), z = nrm.getZ(a) + nrm.getZ(b);
      const l = Math.hypot(x, y, z) || 1;
      nrm.setXYZ(a, x / l, y / l, z / l);
      nrm.setXYZ(b, x / l, y / l, z / l);
    }
  }

  // ---- dried calyx: five curling sepals
  const cp = [], cu = [], ci = [];
  const topP = new THREE.Vector3(pos[at(last, 0) * 3] , pos[at(last, 0) * 3 + 1], pos[at(last, 0) * 3 + 2]);
  const profAt = (rr) => {
    // top surface height by radius
    const pts = [[0, 0.0318], [0.0075, 0.0358], [0.0190, 0.0390], [0.0295, 0.0322]];
    for (let j = 1; j < pts.length; j++) {
      if (rr <= pts[j][0]) {
        const f = (rr - pts[j - 1][0]) / (pts[j][0] - pts[j - 1][0]);
        return pts[j - 1][1] + f * (pts[j][1] - pts[j - 1][1]);
      }
    }
    return pts[3][1];
  };
  for (let s = 0; s < 5; s++) {
    const th = (s / 5) * Math.PI * 2 + 0.5 + 0.2 * hash(s, 3);
    const len = 0.0185 + 0.004 * hash(s, 9);
    const stations = [
      { r: 0.0015, w: 0.0045, lift: 0.0020 },
      { r: len * 0.5, w: 0.0060, lift: 0.0030 + 0.0008 * hash(s, 5) },
      { r: len, w: 0.0010, lift: 0.0010 + 0.0040 * (s % 2) },
    ];
    const base = cp.length / 3;
    stations.forEach((st) => {
      for (const side of [-1, 1]) {
        const a0 = th + (side * st.w) / Math.max(st.r, 0.004);
        const rr = st.r;
        const [x0, y0, z0] = deform(rr, profAt(rr) + st.lift, th);
        // sideways offset
        const tx = -Math.sin(th) * side * st.w * 0.5, tz = Math.cos(th) * side * st.w * 0.5;
        cp.push(x0 + tx - 0.003, y0, z0 + tz);
        cu.push(0.04 + 0.05 * st.r / 0.018 * 3 + 0.02 * (side + 1), 0.95 + 0.02 * side);
      }
    });
    for (let j = 0; j < 2; j++) {
      const a = base + j * 2, b = a + 1, c = a + 2, d = a + 3;
      ci.push(a, c, b, b, c, d);
    }
  }
  const calGeo = new THREE.BufferGeometry();
  calGeo.setAttribute("position", new THREE.Float32BufferAttribute(cp, 3));
  calGeo.setAttribute("uv", new THREE.Float32BufferAttribute(cu, 2));
  calGeo.setIndex(ci);
  calGeo.computeVertexNormals();

  // ---- sit on the ground, centre under the box
  const all = [body, calGeo];
  const box = new THREE.Box3();
  all.forEach((g) => { g.computeBoundingBox(); box.union(g.boundingBox); });
  const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
  all.forEach((g) => g.translate(-cx, -box.min.y, -cz));

  // ---- texture
  const tex = paint();
  const matte = new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 1.2, roughness: 0.86, metalness: 0 });
  const wet = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, metalness: 0 });
  const leaf = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });

  const g = new THREE.Group();
  g.name = "rotten fruit";
  const m1 = new THREE.Mesh(body, [matte, wet]); m1.name = "body";
  const m3 = new THREE.Mesh(calGeo, leaf); m3.name = "calyx";
  g.add(m1, m3);
  return g;
}

function paint() {
  const S = 512;
  const cv = document.createElement("canvas");
  cv.width = S; cv.height = S;
  const c = cv.getContext("2d");
  const R = rng(7);
  const rr = (a, b) => a + (b - a) * R();
  const pick = (arr) => arr[Math.floor(R() * arr.length)];
  const gauss = () => (R() + R() + R() + R() - 2) / 0.58;
  const px = (u) => u * S;
  const py = (v) => (1 - v) * S;
  const wrapDraw = (x, f) => { f(x); if (x < 90) f(x + S); if (x > S - 90) f(x - S); };
  const blob = (x, y, r, col, a) => wrapDraw(x, (xx) => {
    const g = c.createRadialGradient(xx, y, 0, xx, y, r);
    g.addColorStop(0, col); g.addColorStop(1, col);
    c.globalAlpha = a;
    const g2 = c.createRadialGradient(xx, y, r * 0.05, xx, y, r);
    g2.addColorStop(0, col);
    g2.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g2;
    c.fillRect(xx - r, y - r, r * 2, r * 2);
    c.globalAlpha = 1;
  });
  const dot = (x, y, s, col, a) => wrapDraw(x, (xx) => { c.globalAlpha = a; c.fillStyle = col; c.fillRect(xx, y, s, s); c.globalAlpha = 1; });
  const hex = (r, g, b) => `rgb(${r | 0},${g | 0},${b | 0})`;

  // body region is canvas y 61..512 (v 0..0.87)
  // 1. base colour past fresh: dull dark red going brown
  const gr = c.createLinearGradient(0, 56, 0, S);
  gr.addColorStop(0, "#a22e1c"); gr.addColorStop(0.35, "#912c1a"); gr.addColorStop(0.7, "#6a2c18"); gr.addColorStop(1, "#44281a");
  c.fillStyle = gr; c.fillRect(0, 0, S, S);
  for (let i = 0; i < 160; i++) {
    blob(rr(0, S), rr(60, S), rr(18, 70), pick(["#b03a24", "#8a2618", "#7a3a1a", "#9a5a28", "#5a2014", "#b0562c", "#7a2418"]), rr(0.2, 0.45));
  }
  for (let i = 0; i < 90; i++) {
    blob(rr(0, S), rr(70, 440), rr(10, 34), pick(["#4a1a10", "#8a5a2a", "#3a1a0e", "#b0522e", "#7a4a1e"]), rr(0.25, 0.5));
  }
  // dusty dull bloom on the skin
  for (let i = 0; i < 40; i++) blob(rr(0, S), rr(80, 400), rr(15, 45), "#c08a62", rr(0.05, 0.1));

  // 3. browning and bruising, soft patches, darkest at the heart (collapsed side u~0.04, and the split)
  for (let i = 0; i < 26; i++) {
    const x = ((0.04 + gauss() * 0.08 + 1) % 1) * S, y = rr(150, 440);
    const r = rr(25, 60);
    blob(x, y, r, "#7a4412", 0.5);
    blob(x, y, r * 0.5, "#3a1c08", 0.5);
  }

  // 2. fine grain: pores and specks, 1-4 px
  for (let i = 0; i < 14000; i++) {
    const x = rr(0, S), y = rr(58, S);
    const t = R();
    if (t < 0.5) dot(x, y, 1 + (R() < 0.3 ? 1 : 0), "#1c0c08", rr(0.2, 0.55));
    else if (t < 0.8) dot(x, y, 1, "#c8805a", rr(0.15, 0.35));
    else if (t < 0.95) dot(x, y, 2, "#3d2216", rr(0.2, 0.4));
    else dot(x, y, 3, "#a08a70", rr(0.12, 0.25));
  }
  // 5. drying: wrinkles, dark crease with a pale ridge beside it
  for (let i = 0; i < 110; i++) {
    const near = R() < 0.55;
    const x = near ? (((gauss() * 0.14) + 1) % 1) * S : rr(0, S);
    const y0 = rr(120, 470), len = rr(30, 120);
    const sw = rr(-12, 12);
    wrapDraw(x, (xx) => {
      c.beginPath(); c.moveTo(xx, y0);
      c.bezierCurveTo(xx + sw, y0 - len * 0.33, xx - sw * 0.6, y0 - len * 0.66, xx + sw * 0.4, y0 - len);
      c.strokeStyle = "#1e0d09"; c.globalAlpha = rr(0.35, 0.65); c.lineWidth = rr(1, 2.6); c.stroke();
      c.translate(2.5, -0.5);
      c.strokeStyle = "#9a6a58"; c.globalAlpha = rr(0.18, 0.32); c.lineWidth = 1.2; c.stroke();
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalAlpha = 1;
    });
  }
  // wet dark rot patch toward the collapse
  for (let i = 0; i < 12; i++) blob(((0.02 + gauss() * 0.05 + 1) % 1) * S, rr(200, 340), rr(18, 40), "#1c0f0a", 0.4);

  // 4. the split
  const sx = px(CREASE / N);
  const y0 = py(0.74), y1 = py(0.22);
  const wob = (y) => Math.sin(y * 0.045) * 4 + Math.sin(y * 0.11) * 2;
  wrapDraw(sx, (xx) => {
    // lips: dried skin edge
    c.fillStyle = "#7c4c3c"; c.globalAlpha = 0.6;
    c.beginPath();
    for (let y = y0; y <= y1; y += 4) { const t = (y - y0) / (y1 - y0); const w = 4 + 15 * Math.sin(Math.PI * Math.pow(t, 0.8)) ; c.lineTo(xx - 3 - w - 3 + wob(y), y); }
    for (let y = y1; y >= y0; y -= 4) { const t = (y - y0) / (y1 - y0); const w = 4 + 15 * Math.sin(Math.PI * Math.pow(t, 0.8)); c.lineTo(xx + 3 + w + 3 + wob(y), y); }
    c.fill(); c.globalAlpha = 1;
    // dark crease
    c.fillStyle = "#120605";
    c.beginPath();
    for (let y = y0; y <= y1; y += 4) { const t = (y - y0) / (y1 - y0); const w = 2 + 13 * Math.sin(Math.PI * Math.pow(t, 0.8)); c.lineTo(xx - w + wob(y), y); }
    for (let y = y1; y >= y0; y -= 4) { const t = (y - y0) / (y1 - y0); const w = 2 + 13 * Math.sin(Math.PI * Math.pow(t, 0.8)); c.lineTo(xx + w + wob(y), y); }
    c.fill();
    // wet reddish flesh deep inside, pulp and seeds
    for (let y = y0 + 12; y < y1 - 10; y += 3) {
      const t = (y - y0) / (y1 - y0); const w = 7 * Math.sin(Math.PI * t);
      c.fillStyle = R() < 0.5 ? "#4d140f" : "#2e0d0a"; c.globalAlpha = 0.8;
      c.fillRect(xx - w / 2 + wob(y), y, w, 3); c.globalAlpha = 1;
    }
    for (let i = 0; i < 26; i++) {
      const y = rr(y0 + 20, y1 - 20);
      dot(xx + wob(y) + rr(-5, 5), y, 2 + (R() < 0.4 ? 1 : 0), pick(["#8a6a2c", "#b09a58", "#6a4a20"]), 0.85);
    }
  });
  // weeping stains running down from the split and toward the ground
  for (let i = 0; i < 9; i++) {
    const x = sx + rr(-14, 14), ys = rr(y1 - 40, y1 - 5), len = rr(40, 100);
    wrapDraw(x, (xx) => {
      const g = c.createLinearGradient(0, ys, 0, ys + len);
      g.addColorStop(0, "rgba(20,8,6,0.65)"); g.addColorStop(1, "rgba(20,8,6,0)");
      c.fillStyle = g; c.fillRect(xx - rr(1.5, 4), ys, rr(3, 8), len);
    });
  }
  // 4. mould: clusters of soft fuzzy dabs, growing out from the split and where it touches the ground
  const mouldCols = ["#b3b1a2", "#a0a595", "#8a9e90", "#6e8c82", "#a8a99a", "#7f8f78", "#4a524c", "#2f3532"];
  const cluster = (cx, cy, n, sd, scale) => {
    for (let i = 0; i < n; i++) {
      const x = cx + gauss() * sd, y = cy + gauss() * sd * 1.5;
      const col = pick(mouldCols);
      blob(x, y, rr(2.5, 7) * scale, col, rr(0.3, 0.6));
      if (R() < 0.35) blob(x + rr(-2, 2), y + rr(-2, 2), rr(1.2, 2.6) * scale, "#1c1f1c", 0.7);
    }
  };
  for (let i = 0; i < 9; i++) cluster(sx + rr(-18, 18), rr(y0 + 20, y1 - 15), 24, 10, 1.1);
  for (let i = 0; i < 4; i++) cluster(sx + rr(-40, 40), rr(y0 + 30, y1 + 20), 14, 14, 0.9);
  // spots on the collapsed side and near the ground
  for (let i = 0; i < 5; i++) cluster(rr(0, S), rr(300, 470), 10, 8, 0.9);
  cluster(px(6 / N), py(0.14), 26, 14, 1);
  cluster(px(9 / N), py(0.17), 18, 12, 1);
  cluster(px(12 / N), py(0.55), 14, 12, 1);
  cluster(px(11 / N), py(0.4), 12, 10, 0.9);
  cluster(px(5 / N), py(0.5), 10, 9, 0.9);
  cluster(px(1 / N), py(0.65), 10, 9, 0.8);
  // soft fuzz grown over each lump, fading into the skin
  const HAL = ["#a9a998", "#97a58a", "#82a086", "#6f8c78", "#555d52"];
  BUMPS.forEach(([i, k], bi) => {
    const hx = px(k / N), hy = py(ringV(i));
    for (let j = 0; j < 34; j++) {
      const rad = Math.abs(gauss()) * 16, an = rr(0, 6.283);
      blob(hx + Math.cos(an) * rad, hy + Math.sin(an) * rad * 1.3, rr(4, 11), pick(HAL), rr(0.1, 0.3) * (1 - rad / 30));
    }
    blob(hx, hy, 14, "#8f9886", 0.15);
  });
  // a ragged band of fuzz along the split
  for (let j = 0; j < 400; j++) {
    const y = rr(y0 + 4, y1 + 8), side = R() < 0.5 ? -1 : 1;
    const t = (y - y0) / (y1 - y0);
    const x = sx + wob(y) + side * (10 + 10 * Math.sin(Math.PI * Math.min(1, Math.max(0, t))) + Math.abs(gauss()) * 9);
    blob(x, y, rr(2.5, 8), pick(HAL), rr(0.15, 0.5));
    if (R() < 0.15) blob(x, y, rr(1, 2.2), "#1d201e", 0.65);
  }
  // pale mould rims and sparse hairs
  for (let i = 0; i < 260; i++) {
    const x = sx + gauss() * 22, y = rr(y0 + 10, y1 + 10);
    c.strokeStyle = pick(["#b3b1a2", "#a0a595", "#a8a99a"]); c.globalAlpha = rr(0.2, 0.5); c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + rr(-4, 4), y + rr(-5, 1)); c.stroke(); c.globalAlpha = 1;
  }

  // 6. dirt: grit stuck on the underside and low edges, dark wet line where it lay
  const yEdge = py(ringV(1));
  for (let i = 0; i < 60; i++) blob(rr(0, S), rr(yEdge - 6, S), rr(10, 38), pick(["#2b1a10", "#4a3420", "#3a2a1a", "#5a4228"]), rr(0.2, 0.4));
  for (let i = 0; i < 3500; i++) {
    const y = rr(yEdge - 30, S);
    const t = Math.min(1, (y - (yEdge - 30)) / 60);
    if (R() < 0.25 + 0.75 * t) dot(rr(0, S), y, 1 + Math.floor(R() * 3), pick(["#6a5a46", "#8a7a64", "#2a2018", "#4a4034", "#a09480"]), rr(0.4, 0.85));
  }
  c.fillStyle = "#1a0f0a"; c.globalAlpha = 0.55; c.fillRect(0, yEdge - 9, S, 13); c.globalAlpha = 1;
  for (let i = 0; i < 20; i++) blob(rr(0, S), yEdge - 3, rr(8, 18), "#0e0705", 0.4);
  // sticky wet sheen mottling near the ground
  for (let i = 0; i < 20; i++) blob(rr(0, S), rr(yEdge - 40, yEdge + 20), rr(8, 20), "#2a1008", 0.3);

  // calyx region (top left): dried green gone olive-brown, veined
  const cg = c.createLinearGradient(0, 0, S / 2, 56);
  cg.addColorStop(0, "#5c5a1a"); cg.addColorStop(0.5, "#48481a"); cg.addColorStop(1, "#6a5a22");
  c.fillStyle = cg; c.fillRect(0, 0, S / 2, 56);
  for (let i = 0; i < 40; i++) blob(rr(0, S / 2), rr(0, 56), rr(8, 22), pick(["#68691c", "#3a3a10", "#7a6a2a", "#4a5016"]), 0.35);
  for (let i = 0; i < 900; i++) dot(rr(0, S / 2), rr(0, 56), 1 + (R() < 0.25 ? 1 : 0), pick(["#1c150a", "#9a9040", "#2e3a0c", "#b0a458"]), rr(0.25, 0.6));
  for (let i = 0; i < 24; i++) {
    const x = rr(0, S / 2);
    c.strokeStyle = "#241a0c"; c.globalAlpha = 0.6; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(x, 0); c.lineTo(x + rr(-6, 6), 56); c.stroke(); c.globalAlpha = 1;
  }
  // mould region (top right): four swatches, each its own mould: grey-white, grey-green, blue-green, black
  const sw = [
    { base: "#b4b3a4", dabs: ["#d4d2c4", "#9a9c8c", "#c2c2b2", "#7c8478"] },
    { base: "#7e8b72", dabs: ["#a2ab94", "#667a62", "#8f9c80", "#4f5e4c"] },
    { base: "#5f8078", dabs: ["#7ea296", "#4a6a64", "#93b0a0", "#364c48"] },
    { base: "#34393a", dabs: ["#525a58", "#1c2020", "#6a736e", "#262b2b"] },
  ];
  sw.forEach((m, n) => {
    const x0 = S / 2 + n * 64;
    c.fillStyle = m.base; c.fillRect(x0, 0, 64, 56);
    for (let i = 0; i < 90; i++) {
      const x = x0 + rr(0, 64), y = rr(0, 56), r = rr(2, 6);
      const g2 = c.createRadialGradient(x, y, 0, x, y, r);
      g2.addColorStop(0, pick(m.dabs)); g2.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = g2; c.globalAlpha = rr(0.4, 0.85); c.fillRect(x - r, y - r, r * 2, r * 2); c.globalAlpha = 1;
    }
    for (let i = 0; i < 60; i++) dot(x0 + rr(0, 64), rr(0, 56), 1, pick(m.dabs), 0.7);
  });

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
