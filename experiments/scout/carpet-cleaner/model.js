import * as THREE from "three";

// Carpet cleaner, found as junk. Metres, Y up, front +Z, origin on the ground under the middle.
// One mesh, one 1024 atlas of 4x4 tiles of 256 px.

let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

const TILE = { body: 0, dark: 1, front: 2, rear: 3, bristle: 4, tape: 5, rubber: 6, tube: 7, head: 8 };

function paintAtlas() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 1024;
  const g = cv.getContext("2d");
  const T = 256;
  const tile = (i, fn) => {
    g.save();
    g.translate((i % 4) * T, Math.floor(i / 4) * T);
    g.beginPath(); g.rect(0, 0, T, T); g.clip();
    fn();
    g.restore();
  };
  const fill = (c) => { g.fillStyle = c; g.fillRect(0, 0, T, T); };
  const speck = (col, n, a, s) => {
    g.fillStyle = col; g.globalAlpha = a;
    for (let k = 0; k < n; k++) g.fillRect(rnd() * T, rnd() * T, s * (0.5 + rnd()), s * (0.5 + rnd()));
    g.globalAlpha = 1;
  };
  const dabs = (cx, cy, rx, ry, cols, n, a) => {
    for (let k = 0; k < n; k++) {
      const ang = rnd() * 6.283, d = Math.sqrt(rnd());
      g.globalAlpha = a * (0.4 + rnd() * 0.6);
      g.fillStyle = cols[Math.floor(rnd() * cols.length)];
      const r = 1.5 + rnd() * 3.5;
      g.beginPath(); g.arc(cx + Math.cos(ang) * rx * d, cy + Math.sin(ang) * ry * d, r, 0, 6.283); g.fill();
    }
    g.globalAlpha = 1;
  };
  const line = (pts, col, w, a = 1) => {
    g.strokeStyle = col; g.lineWidth = w; g.globalAlpha = a; g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.stroke(); g.globalAlpha = 1;
  };
  // v runs up the tile from the bottom: canvas y = T at v=0 (bottom), so "bottom" art sits at large y.

  tile(TILE.body, () => { // aged cream plastic, grimy
    fill("#c9c0a2"); speck("#a99f82", 900, 0.18, 3); speck("#e2dcc4", 500, 0.15, 2);
    const gr = g.createLinearGradient(0, 0, 0, T);
    gr.addColorStop(0, "rgba(90,80,55,0)"); gr.addColorStop(1, "rgba(80,70,50,0.35)");
    g.fillStyle = gr; g.fillRect(0, 0, T, T);
    for (let k = 0; k < 14; k++) { const x = rnd() * T; line([[x, 60 + rnd() * 100], [x + rnd() * 6 - 3, 200 + rnd() * 56]], "#7a6e52", 2 + rnd() * 3, 0.12); }
    line([[0, 8], [T, 8]], "#8c8268", 3, 0.4);
  });
  tile(TILE.dark, () => { // dark grey plastic
    fill("#58585a"); speck("#3f3f41", 700, 0.3, 3); speck("#7c7c7e", 400, 0.2, 2);
    for (let k = 0; k < 6; k++) { const y = rnd() * T; line([[0, y], [T, y + rnd() * 6]], "#8a8a8c", 1, 0.2); }
  });
  tile(TILE.front, () => { // cracked clear clean tank, now cloudy, dried tide marks
    fill("#a9b0a6"); speck("#c2c8bf", 600, 0.3, 4); speck("#9aa39c", 300, 0.2, 3);
    // dried water line, brown scum below
    for (let k = 0; k < 40; k++) {
      const x = k * 6.5; const y = 150 + Math.sin(k * 0.9) * 7 + rnd() * 6;
      g.fillStyle = "rgba(120,92,48,0.30)"; g.fillRect(x, y, 7, T - y);
    }
    line([[0, 150], [60, 146], [120, 154], [190, 148], [T, 152]], "#85693a", 2.5, 0.7);
    line([[0, 156], [90, 158], [160, 160], [T, 156]], "#a58a56", 2, 0.5);
    dabs(128, 215, 120, 35, ["#5a4426", "#6b5430", "#4a3a20"], 220, 0.25);
    // cracks
    line([[150, 10], [138, 60], [150, 90], [126, 140], [134, 180], [112, 222]], "#2c2c28", 2, 0.9);
    line([[138, 60], [100, 78], [86, 112]], "#2c2c28", 1.5, 0.8);
    line([[126, 140], [170, 150], [196, 190]], "#2c2c28", 1.5, 0.8);
    line([[151, 10], [139, 60], [151, 90], [127, 140]], "#eef2ee", 1, 0.6);
    // faded blue stripe near the top
    g.fillStyle = "rgba(92,118,140,0.55)"; g.fillRect(0, 14, T, 12);
  });
  tile(TILE.rear, () => { // dirty-water tank, smoky grey, dirt line
    fill("#6d706c"); speck("#575a56", 800, 0.3, 3); speck("#8d908a", 400, 0.2, 2);
    g.fillStyle = "rgba(70,56,34,0.45)"; g.fillRect(0, 120, T, 136);
    line([[0, 120], [70, 117], [150, 124], [T, 119]], "#4a3a24", 3, 0.7);
    dabs(128, 200, 120, 50, ["#3c2f1c", "#54432a"], 200, 0.25);
    g.fillStyle = "rgba(92,118,140,0.5)"; g.fillRect(0, 14, T, 10);
  });
  tile(TILE.bristle, () => { // brush roll clogged with fibres and hair
    fill("#3a3a3c");
    for (let k = 0; k < 80; k++) { const x = rnd() * T; line([[x, 0], [x + rnd() * 4 - 2, T]], k % 3 ? "#d2cdb4" : "#8b7f66", 2 + rnd() * 2, 0.8); }
    for (let k = 0; k < 60; k++) { const y = rnd() * T; const x = rnd() * T; line([[x, y], [x + 40 + rnd() * 80, y + rnd() * 16 - 8]], rnd() < 0.5 ? "#4a3c2c" : "#b8b2a0", 1.2, 0.7); }
    speck("#6c6a62", 400, 0.5, 3);
  });
  tile(TILE.tape, () => { // grey cloth tape, wound spiral, scruffy
    fill("#8c8e90"); speck("#6a6c6e", 500, 0.3, 3);
    for (let k = -4; k < 14; k++) { line([[0, k * 22 + 20], [T, k * 22 - 10]], "#5f6163", 1.5, 0.6); line([[0, k * 22 + 22], [T, k * 22 - 8]], "#b4b6b8", 1, 0.5); }
    dabs(128, 128, 128, 128, ["#4e4a40", "#6b655a"], 120, 0.15);
  });
  tile(TILE.rubber, () => { fill("#26262a"); speck("#3e3e44", 500, 0.4, 3); speck("#12121a", 300, 0.4, 2); });
  tile(TILE.tube, () => { // dull chrome handle, rust haze at both ends (v=0 and v=1)
    fill("#a7a9aa"); speck("#868889", 700, 0.3, 2); speck("#d0d2d2", 300, 0.3, 2);
    for (const y0 of [T - 1, 1]) {
      const sgn = y0 > 10 ? -1 : 1;
      for (let k = 0; k < 400; k++) {
        const y = y0 + sgn * Math.pow(rnd(), 2.2) * 62; const x = rnd() * T;
        g.globalAlpha = 0.18 * (1 - Math.abs(y - y0) / 70) + 0.05;
        g.fillStyle = ["#4a3220", "#5b3d25", "#6e4a2a", "#3b2a1c"][Math.floor(rnd() * 4)];
        g.beginPath(); g.arc(x, y, 1 + rnd() * 3, 0, 6.283); g.fill();
      }
      g.globalAlpha = 1;
      for (let k = 0; k < 5; k++) { const x = rnd() * T; line([[x, y0], [x + rnd() * 6 - 3, y0 + sgn * (30 + rnd() * 50)]], "#5a3d26", 2, 0.25); }
      speck("#b0612c", 14, 0.7, 2);
    }
  });
  tile(TILE.head, () => { // floor head: grey-cream, faded teal band, chipped and rusty low edge
    fill("#b8b4a0"); speck("#9a9684", 900, 0.2, 3); speck("#d6d2bc", 400, 0.15, 2);
    g.fillStyle = "rgba(78,116,116,0.55)"; g.fillRect(0, 70, T, 26);
    g.fillStyle = "rgba(60,50,35,0.35)"; g.fillRect(0, 200, T, 56);
    // chip at the bottom edge with rust growing from it
    for (const cx of [60, 170, 230]) {
      dabs(cx, 250, 20, 6, ["#4a3220", "#5b3d25", "#6e4a2a"], 70, 0.35);
      for (let k = 0; k < 3; k++) line([[cx + k * 8 - 8, 246], [cx + k * 8 - 6, 190 + rnd() * 30]], "#5b3d25", 2 + rnd() * 2, 0.2);
      speck("#a85a2a", 6, 0.6, 2);
    }
    line([[0, 4], [T, 4]], "#6a5a3c", 3, 0.5);
  });
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function builder() {
  const P = [], UV = [], I = [];
  const uvOf = (tile, u, v) => {
    const c = tile % 4, r = Math.floor(tile / 4), pad = 0.004;
    return [(c + pad * 4 + u * (1 - 8 * pad)) / 4, 1 - (r + 1 - pad * 4 - v * (1 - 8 * pad)) / 4 + 0];
  };
  const vert = (p, tile, u, v) => { P.push(p[0], p[1], p[2]); const t = uvOf(tile, u, v); UV.push(t[0], t[1]); return P.length / 3 - 1; };

  // loft of horizontal superellipse rings
  function loft(secs, tile, N = 12, n = 2, capBottom = true, capTop = true) {
    const rings = secs.map((s, j) => {
      const row = [];
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
        const x = s.rx * Math.sign(c) * Math.pow(Math.abs(c), 2 / (s.n || n));
        const z = s.rz * Math.sign(sn) * Math.pow(Math.abs(sn), 2 / (s.n || n));
        row.push(vert([s.x + x, s.y, s.z + z], tile, i / N, j / (secs.length - 1)));
      }
      return row;
    });
    for (let j = 0; j < secs.length - 1; j++)
      for (let i = 0; i < N; i++) {
        const A = rings[j][i], B = rings[j][i + 1], C = rings[j + 1][i + 1], D = rings[j + 1][i];
        I.push(A, D, B, B, D, C);
      }
    const cap = (j, down) => {
      const s = secs[j], ctr = vert([s.x, s.y, s.z], tile, 0.5, down ? 0 : 1);
      const ring = [];
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
        const x = s.rx * Math.sign(c) * Math.pow(Math.abs(c), 2 / (s.n || n));
        const z = s.rz * Math.sign(sn) * Math.pow(Math.abs(sn), 2 / (s.n || n));
        ring.push(vert([s.x + x, s.y, s.z + z], tile, 0.5 + c * 0.1, down ? 0.02 : 0.98));
      }
      for (let i = 0; i < N; i++) down ? I.push(ctr, ring[i], ring[(i + 1) % N]) : I.push(ctr, ring[(i + 1) % N], ring[i]);
    };
    if (capBottom) cap(0, true);
    if (capTop) cap(secs.length - 1, false);
  }

  // tube swept along a polyline
  function tube(path, r, sides, tile, caps = true) {
    const pts = path.map((p) => new THREE.Vector3(...p));
    const tans = pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      return b.clone().sub(a).normalize();
    });
    let nrm = new THREE.Vector3(0, 0, 1);
    if (Math.abs(tans[0].dot(nrm)) > 0.9) nrm.set(1, 0, 0);
    nrm.sub(tans[0].clone().multiplyScalar(nrm.dot(tans[0]))).normalize();
    const rings = [];
    pts.forEach((p, j) => {
      nrm.sub(tans[j].clone().multiplyScalar(nrm.dot(tans[j]))).normalize();
      const bn = new THREE.Vector3().crossVectors(tans[j], nrm);
      const row = [];
      for (let i = 0; i <= sides; i++) {
        const a = (i / sides) * Math.PI * 2;
        const q = p.clone().addScaledVector(nrm, Math.cos(a) * r).addScaledVector(bn, Math.sin(a) * r);
        row.push(vert([q.x, q.y, q.z], tile, i / sides, j / (pts.length - 1)));
      }
      rings.push(row);
    });
    for (let j = 0; j < pts.length - 1; j++)
      for (let i = 0; i < sides; i++) {
        const A = rings[j][i], B = rings[j][i + 1], C = rings[j + 1][i + 1], D = rings[j + 1][i];
        I.push(A, B, D, B, C, D);
      }
    if (caps) {
      [0, pts.length - 1].forEach((j) => {
        const ctr = vert([pts[j].x, pts[j].y, pts[j].z], tile, 0.5, j ? 1 : 0);
        for (let i = 0; i < sides; i++) {
          const a = rings[j][i], b = rings[j][i + 1];
          j ? I.push(ctr, a, b) : I.push(ctr, b, a);
        }
      });
    }
  }
  const build = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2));
    g.setIndex(I);
    g.computeVertexNormals();
    return g;
  };
  return { loft, tube, build };
}

export default function make() {
  const b = builder();
  const spine = (y) => -0.03 - 0.07 * ((y - 0.08) / 0.7); // z of the body's centre line at height y

  // Floor head: wide, low, rounded; front lip swells a little
  b.loft([
    { x: 0, y: 0.012, z: 0.06, rx: 0.155, rz: 0.125, n: 4 },
    { x: 0, y: 0.03, z: 0.06, rx: 0.165, rz: 0.14, n: 4 },
    { x: 0, y: 0.06, z: 0.06, rx: 0.165, rz: 0.14, n: 4 },
    { x: 0, y: 0.092, z: 0.045, rx: 0.14, rz: 0.1, n: 3.4 },
  ], TILE.head, 16);

  // Brush roll with its clogged fibres, visible along the front underside
  b.loft([
    { x: 0, y: 0.0, z: 0.172, rx: 0.145, rz: 0.03, n: 4 },
    { x: 0, y: 0.03, z: 0.172, rx: 0.15, rz: 0.034, n: 4 },
  ], TILE.bristle, 12, 4, true, false);

  // Upright core, leaning back, with a neck at the top
  const core = [0.08, 0.2, 0.45, 0.62, 0.74, 0.8].map((y, i) => ({
    x: 0, y, z: spine(y), n: 3,
    rx: [0.1, 0.105, 0.1, 0.085, 0.065, 0.055][i], rz: [0.09, 0.085, 0.075, 0.065, 0.055, 0.045][i],
  }));
  b.loft(core, TILE.body, 12);

  // Clean tank set into the front: swells out of the core, shoulders into the neck
  b.loft([
    { x: 0, y: 0.13, z: spine(0.13) + 0.045, rx: 0.1, rz: 0.06, n: 3 },
    { x: 0, y: 0.2, z: spine(0.2) + 0.062, rx: 0.118, rz: 0.075, n: 3 },
    { x: 0, y: 0.4, z: spine(0.4) + 0.058, rx: 0.118, rz: 0.075, n: 3 },
    { x: 0, y: 0.58, z: spine(0.58) + 0.045, rx: 0.1, rz: 0.062, n: 3 },
    { x: 0, y: 0.64, z: spine(0.64) + 0.03, rx: 0.075, rz: 0.045, n: 3 },
  ], TILE.front, 12);

  // Dirty tank on the back, a darker bulge sharing the core's lean
  b.loft([
    { x: 0, y: 0.12, z: spine(0.12) - 0.05, rx: 0.1, rz: 0.075, n: 3 },
    { x: 0, y: 0.18, z: spine(0.18) - 0.06, rx: 0.115, rz: 0.08, n: 3 },
    { x: 0, y: 0.4, z: spine(0.4) - 0.052, rx: 0.115, rz: 0.08, n: 3 },
    { x: 0, y: 0.54, z: spine(0.54) - 0.05, rx: 0.095, rz: 0.07, n: 3 },
    { x: 0, y: 0.6, z: spine(0.6) - 0.03, rx: 0.07, rz: 0.05, n: 3 },
  ], TILE.rear, 12);

  // Tank cap on the front tank top and a dark collar where the handle seats
  b.loft([
    { x: 0, y: 0.78, z: spine(0.78), rx: 0.075, rz: 0.058, n: 3 },
    { x: 0, y: 0.83, z: spine(0.83), rx: 0.07, rz: 0.052, n: 3 },
  ], TILE.dark, 12);

  // Handle: one loop of tube rising out of the collar, leaning back
  const hz = (y) => spine(y);
  const hx = 0.058, top = 1.034, r = 0.016;
  const loopPts = [];
  loopPts.push([-hx, 0.82, hz(0.82)], [-hx - 0.004, 0.9, hz(0.9)], [-hx - 0.006, 0.96, hz(0.96)]);
  const rr = 0.045;
  for (let k = 0; k <= 4; k++) {
    const a = Math.PI - (k / 4) * Math.PI;
    loopPts.push([Math.cos(a) * (hx + 0.008), top - 0.006 - rr * 0.6 + Math.sin(a) * rr * 0.6, hz(1.0)]);
  }
  loopPts.push([hx + 0.006, 0.96, hz(0.96)], [hx + 0.004, 0.9, hz(0.9)], [hx, 0.82, hz(0.82)]);
  b.tube(loopPts, r, 6, TILE.tube);
  // Taped grip across the top
  b.tube([[-0.052, top - 0.017, hz(1.0)], [0.0, top - 0.0095, hz(1.0)], [0.052, top - 0.017, hz(1.0)]], 0.022, 6, TILE.tape);

  // Cross brace of the handle (trigger bar) lower down
  b.tube([[-0.06, 0.9, hz(0.9)], [0.06, 0.9, hz(0.9)]], 0.011, 6, TILE.dark);

  // Rear wheels (rubber) on the head
  for (const sx of [-1, 1])
    b.tube([[sx * 0.145, 0.036, -0.045], [sx * 0.163, 0.036, -0.045]], 0.036, 12, TILE.rubber);

  // Cord stub cut short, hanging down the back
  const cz = spine(0.7) - 0.045;
  b.tube([[0.03, 0.7, cz + 0.02], [0.04, 0.7, cz - 0.02], [0.05, 0.62, cz - 0.035], [0.05, 0.56, cz - 0.03]], 0.007, 6, TILE.dark);

  const tex = paintAtlas();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, metalness: 0.05 });
  const mesh = new THREE.Mesh(b.build(), mat);
  mesh.name = "carpet-cleaner";
  const group = new THREE.Group();
  group.name = "carpet cleaner";
  group.add(mesh);
  return group;
}
