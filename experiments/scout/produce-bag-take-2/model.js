import * as THREE from "three";

// Produce bag, take 2: crinkles in the mesh. Lying along X, knot at +X, torn mouth at -X.
export default function make() {
  let seed = 7;
  const rnd = () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const R = (a, b) => a + (b - a) * rnd();

  // ---------- geometry ----------
  const SIDES = 10;
  // x, half width (Z), half height (Y), twist, wind
  const rings = [
    [-0.118, 0.050, 0.014, 0.0, 1.0],
    [-0.098, 0.060, 0.022, 0.0, 1.0],
    [-0.072, 0.062, 0.028, 0.1, 1.0],
    [-0.044, 0.054, 0.030, 0.0, 1.0],
    [-0.016, 0.058, 0.027, -0.1, 1.0],
    [0.012, 0.046, 0.024, 0.0, 0.9],
    [0.036, 0.030, 0.018, 0.3, 0.6],
    [0.056, 0.017, 0.012, 1.0, 0.3],
    [0.070, 0.010, 0.009, 2.2, 0.0],
    [0.082, 0.011, 0.011, 3.4, 0.0],
    [0.094, 0.019, 0.019, 4.2, 0.0],
    [0.108, 0.010, 0.010, 4.8, 0.0],
  ];
  const XMIN = -0.132, XMAX = 0.128;
  const U = (x) => (x - XMIN) / (XMAX - XMIN);

  const pos = [], uv = [], col = [];
  const tri = (a, b, c) => {
    for (const p of [a, b, c]) {
      pos.push(p.x, p.y, p.z);
      uv.push(p.u, p.v);
      col.push(p.w, 0, 0);
    }
  };

  const grid = rings.map((r, i) => {
    const [x, rw, rh, tw, w] = r;
    const body = i <= 6;
    const cy = 0.010 + rh * 0.3 + (i >= 7 ? 0.004 * (i - 6) : 0);
    const cz = 0.014 * Math.sin(i * 0.55) + (i >= 8 ? 0.008 : 0);
    const row = [];
    for (let j = 0; j <= SIDES; j++) {
      const jj = j % SIDES;
      const a0 = (jj / SIDES) * Math.PI * 2;
      // crinkle: every point pushed in or out, so the facets catch light as creases
      const k = body ? R(-0.30, 0.22) : R(-0.12, 0.12);
      const ey = rh * Math.sin(a0) * (1 + k) * (body ? 1.25 : 1);
      const ez = rw * Math.cos(a0) * (1 + k);
      const c = Math.cos(tw), s = Math.sin(tw);
      let y = cy + ey * c - ez * s;
      const z = cz + ey * s + ez * c;
      // lying on the ground: the underside is pressed flat
      y = Math.max(y, 0.0);
      // torn mouth: ragged lip
      const xj = x + (i === 0 ? R(-0.010, 0.008) : i === 1 ? R(-0.004, 0.004) : body ? R(-0.003, 0.003) : 0);
      row.push({ x: xj, y, z, u: U(x), v: j / SIDES, w });
    }
    // seam closes on the first point
    row[SIDES].x = row[0].x; row[SIDES].y = row[0].y; row[SIDES].z = row[0].z;
    return row;
  });

  for (let i = 0; i < grid.length - 1; i++) {
    for (let j = 0; j < SIDES; j++) {
      const a = grid[i][j], b = grid[i][j + 1], c = grid[i + 1][j + 1], d = grid[i + 1][j];
      // split the quad along the shorter diagonal
      tri(a, b, c);
      tri(a, c, d);
    }
  }

  // closed knot end
  const last = grid[grid.length - 1];
  const cen = { x: 0.113, y: 0, z: 0, u: U(0.113), v: 0.5, w: 0 };
  for (const p of last.slice(0, SIDES)) { cen.y += p.y / SIDES; cen.z += p.z / SIDES; }
  for (let j = 0; j < SIDES; j++) tri(last[j], last[j + 1], cen);

  // two ears at the knot
  const ear = (s, t0y, t1y) => {
    const base = (dy, dz, v) => ({ x: 0.108, y: cen.y + dy, z: cen.z + dz, u: 0.97, v, w: 0 });
    const tip = (dx, dy, dz, v) => ({ x: 0.108 + dx, y: cen.y + dy, z: cen.z + dz, u: 0.99, v, w: 0 });
    const p0 = base(0.004, s * 0.003, 0.2), p1 = base(-0.004, s * 0.005, 0.3);
    const t0 = tip(0.018, t0y, s * 0.016, 0.2), t1 = tip(0.011, t1y, s * 0.022, 0.3);
    tri(p0, p1, t1); tri(p0, t1, t0);
  };
  ear(1, 0.010, 0.002);
  ear(-1, 0.004, 0.012);

  // a torn tongue left from the roll
  {
    const r0 = grid[0];
    const tp = { x: -0.131, y: 0.004, z: r0[3].z + 0.012, u: 0.004, v: 0.3, w: 1 };
    tri(r0[2], r0[3], tp);
    const tp2 = { x: -0.128, y: 0.002, z: r0[8].z - 0.010, u: 0.006, v: 0.8, w: 1 };
    tri(r0[7], r0[8], tp2);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals(); // non-indexed: each face its own normal, flat-lit crumples
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);

  // ---------- texture ----------
  const S = 512;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  const V = (v) => (1 - v) * S; // v up -> canvas y down
  const rgba = (r, gg, b, a) => `rgba(${r | 0},${gg | 0},${b | 0},${a})`;

  // 1. base: faint green-white, paler on top (v 0.25), darker underneath (v 0.75)
  const grad = g.createLinearGradient(0, 0, 0, S);
  grad.addColorStop(0.0, "rgb(126,128,104)");   // v=1 (round the underside)
  grad.addColorStop(0.25, "rgb(150,154,126)");
  grad.addColorStop(0.5, "rgb(196,208,184)");   // v=0.5 side
  grad.addColorStop(0.75, "rgb(212,222,200)");  // v=0.25 top
  grad.addColorStop(1.0, "rgb(138,142,116)");
  g.fillStyle = grad; g.fillRect(0, 0, S, S);
  // broad blotches of fade and dirt
  for (let n = 0; n < 70; n++) {
    const x = R(0, S), y = R(0, S), r = R(30, 110);
    const dark = rnd() < 0.55;
    const c = dark ? [R(120, 150), R(125, 150), R(100, 125)] : [R(228, 244), R(236, 248), R(226, 240)];
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, rgba(c[0], c[1], c[2], dark ? 0.42 : 0.26));
    rg.addColorStop(1, rgba(c[0], c[1], c[2], 0));
    g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // a green-yellow cast that stays readable: pale mint patches
  for (let n = 0; n < 14; n++) {
    const x = R(0, S), y = R(0, S), r = R(40, 100);
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, "rgba(150,200,140,0.22)"); rg.addColorStop(1, "rgba(150,200,140,0)");
    g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // print: faded green produce print on the top side, cracked and flaking
  const pc = document.createElement("canvas"); pc.width = pc.height = S;
  const p = pc.getContext("2d");
  p.fillStyle = "rgba(70,130,80,0.75)";
  for (let row = 0; row < 3; row++) {
    let x = 120 + row * 12; const y = V(0.40) + 14 + row * 22;
    while (x < 330) { const w = R(8, 30); p.fillRect(x, y, w, 9); x += w + R(4, 9); }
  }
  p.fillStyle = "rgba(60,120,70,0.8)";
  p.beginPath(); p.ellipse(380, V(0.22), 38, 15, -0.5, 0, Math.PI * 2); p.fill();
  p.fillStyle = "rgba(60,120,70,0.8)"; p.fillRect(335, V(0.22) + 8, 24, 3);
  p.fillStyle = "rgba(150,90,60,0.5)"; p.fillRect(150, V(0.14), 90, 5);
  // flaking
  p.globalCompositeOperation = "destination-out";
  for (let n = 0; n < 1800; n++) {
    p.fillStyle = `rgba(0,0,0,${R(0.4, 1)})`;
    p.fillRect(R(100, 430), R(V(0.5), V(0.05)), R(1, 5), R(1, 4));
  }
  for (let n = 0; n < 30; n++) { // crazing cracks
    p.strokeStyle = "rgba(0,0,0,0.9)"; p.lineWidth = 1; p.beginPath();
    let x = R(100, 430), y = R(V(0.5), V(0.05)); p.moveTo(x, y);
    for (let k = 0; k < 4; k++) { x += R(-9, 9); y += R(-9, 9); p.lineTo(x, y); }
    p.stroke();
  }
  g.drawImage(pc, 0, 0);

  // 2. fine grain: specks and fibres
  for (let n = 0; n < 22000; n++) {
    const l = rnd() < 0.5;
    g.fillStyle = l ? `rgba(255,255,245,${R(0.06, 0.2)})` : `rgba(70,62,44,${R(0.04, 0.12)})`;
    g.fillRect(R(0, S), R(0, S), R(1, 3), R(1, 2));
  }
  g.lineWidth = 1;
  for (let n = 0; n < 700; n++) {
    g.strokeStyle = rnd() < 0.5 ? "rgba(90,80,60,0.25)" : "rgba(255,255,255,0.25)";
    const x = R(0, S), y = R(0, S);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(-10, 10), y + R(-5, 5)); g.stroke();
  }

  // 3. dirt packed where it collects: underside, the neck and knot, ring creases, lip
  const dirt = (x, y, r, a) => {
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, rgba(78, 66, 44, a)); rg.addColorStop(1, rgba(78, 66, 44, 0));
    g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  for (let n = 0; n < 90; n++) dirt(R(0, S), R(V(1.0), V(0.62)), R(8, 30), R(0.12, 0.35));
  for (let n = 0; n < 40; n++) dirt(R(0.62, 0.99) * S, R(0, S), R(6, 18), R(0.15, 0.4));
  for (let n = 0; n < 40; n++) dirt(R(0, 0.10) * S, R(0, S), R(6, 16), R(0.15, 0.35));
  // crease lines painted along the ring joins and along the length
  // heavy dirt wash on the neck, knot, ears and tail rim
  for (let n = 0; n < 60; n++) dirt(R(0.93, 1.0) * S, R(0, S), R(10, 26), R(0.35, 0.6));
  for (let n = 0; n < 50; n++) dirt(R(0, S), R(0, S), R(12, 40), R(0.08, 0.2));
  for (let n = 0; n < 24; n++) {
    g.strokeStyle = `rgba(70,62,44,${R(0.08, 0.2)})`; g.lineWidth = R(1, 2);
    let x = R(0, S * 0.8), y = R(0, S); g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 5; k++) { x += R(10, 36); y += R(-8, 8); g.lineTo(x, y); }
    g.stroke();
  }

  // 5. water spots on film: a pale centre, a darker rim
  for (let n = 0; n < 16; n++) {
    const x = R(0, S), y = R(0, S), r = R(5, 18);
    g.strokeStyle = "rgba(95,88,60,0.4)"; g.lineWidth = 1.5;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke();
    g.fillStyle = "rgba(225,228,205,0.2)"; g.fill();
  }

  // 6. scuffs: milky pale patches, worn streaks
  for (let n = 0; n < 40; n++) {
    g.strokeStyle = `rgba(248,250,240,${R(0.15, 0.4)})`; g.lineWidth = R(2, 7);
    const x = R(0, S), y = R(0, S); g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(-40, 40), y + R(-12, 12)); g.stroke();
  }

  // 4. broken edges: ragged torn mouth, shredded brittle edge, pinholes
  g.globalCompositeOperation = "destination-out";
  g.fillStyle = "#000";
  g.beginPath(); g.moveTo(0, 0);
  for (let y = 0; y <= S; y += 5) g.lineTo(R(6, 30) + (Math.sin(y / 38) * 8), y);
  g.lineTo(0, S); g.closePath(); g.fill();
  for (let n = 0; n < 26; n++) { // brittle shreds at the lip
    const y = R(0, S), x = R(20, 60);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(10, 30), y + R(-2, 2)); g.lineTo(x, y + R(2, 5)); g.closePath(); g.fill();
  }
  for (let n = 0; n < 7; n++) { // pinholes and splits
    g.beginPath(); g.ellipse(R(80, 380), R(30, 480), R(1, 4), R(2, 8), R(0, 3), 0, Math.PI * 2); g.fill();
  }
  g.globalCompositeOperation = "source-over";

  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;

  const mat = new THREE.MeshStandardMaterial({
    map,
    roughness: 0.5,
    metalness: 0.0,
    side: THREE.DoubleSide,
    alphaTest: 0.5,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "produce bag take 2";
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
