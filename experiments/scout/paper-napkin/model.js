import * as THREE from "three";

// Paper napkin, folded in four then crumpled loosely. ~160 mm across, 8-30 mm tall.
function rng(seed) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeTexture() {
  const S = 512;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  const r = rng(7);
  g.fillStyle = "#e9e5d8";
  g.fillRect(0, 0, S, S);

  // top face: x 0..400, y 0..400
  g.save();
  g.beginPath(); g.rect(0, 0, 400, 400); g.clip();
  // paper tone
  const gr = g.createRadialGradient(200, 190, 20, 200, 200, 280);
  gr.addColorStop(0, "#d9d4c4"); gr.addColorStop(1, "#c4bdab");
  g.fillStyle = gr; g.fillRect(0, 0, 400, 400);
  // embossed diamond dots
  g.fillStyle = "rgba(150,140,120,0.22)";
  for (let y = 0; y < 400; y += 14) for (let x = 0; x < 400; x += 14) {
    g.beginPath(); g.arc(x + (((y / 14) | 0) % 2 ? 7 : 0), y, 1.7, 0, 6.3); g.fill();
  }
  // embossed border line
  g.strokeStyle = "rgba(150,140,120,0.35)"; g.lineWidth = 2;
  g.strokeRect(22, 22, 356, 356);
  // fold creases (folded in four: cross at middle)
  g.strokeStyle = "rgba(120,110,95,0.45)"; g.lineWidth = 2;
  g.beginPath(); g.moveTo(200, 0); g.lineTo(200, 400); g.moveTo(0, 200); g.lineTo(400, 200); g.stroke();
  // random crumple creases
  g.lineWidth = 1.5;
  for (let i = 0; i < 22; i++) {
    g.strokeStyle = `rgba(110,100,85,${0.15 + r() * 0.25})`;
    let x = r() * 400, y = r() * 400, a = r() * 6.28;
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 4; k++) { a += (r() - 0.5) * 0.8; x += Math.cos(a) * 30; y += Math.sin(a) * 30; g.lineTo(x, y); }
    g.stroke();
  }
  // ketchup/sauce smear
  const sm = (cx, cy, rx, ry, col, al) => {
    for (let i = 0; i < 9; i++) {
      g.fillStyle = col.replace("A", (al * (0.35 + 0.1 * i)).toFixed(2));
      g.beginPath();
      g.ellipse(cx + (r() - 0.5) * 12, cy + (r() - 0.5) * 12, rx * (1 - i * 0.09), ry * (1 - i * 0.09), r() * 3, 0, 6.3);
      g.fill();
    }
  };
  g.lineCap = "round";
  g.strokeStyle = "rgba(150,45,28,0.55)"; g.lineWidth = 26;
  g.beginPath(); g.moveTo(80, 270); g.quadraticCurveTo(120, 230, 165, 262); g.stroke();
  g.strokeStyle = "rgba(125,30,20,0.75)"; g.lineWidth = 12;
  g.beginPath(); g.moveTo(95, 268); g.quadraticCurveTo(125, 245, 150, 262); g.stroke();
  g.fillStyle = "rgba(140,40,25,0.6)";
  for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(60 + r() * 130, 230 + r() * 70, 2 + r() * 4, 0, 6.3); g.fill(); }
  // grease / coffee ring
  g.strokeStyle = "rgba(120,85,45,0.55)"; g.lineWidth = 5;
  g.beginPath(); g.ellipse(290, 110, 48, 44, 0.4, 0.3, 5.6); g.stroke();
  g.strokeStyle = "rgba(140,100,55,0.3)"; g.lineWidth = 12;
  g.beginPath(); g.ellipse(290, 110, 40, 36, 0.4, 0.5, 5.2); g.stroke();
  sm(290, 112, 36, 32, "rgba(170,130,80,A)", 0.25);
  // grey dirt blotches
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(90,85,75,${0.03 + r() * 0.07})`;
    g.beginPath(); g.arc(r() * 400, r() * 400, 8 + r() * 30, 0, 6.3); g.fill();
  }
  // dark edges
  for (const [x0, y0, x1, y1] of [[0, 0, 0, 40], [0, 0, 40, 0], [400, 0, 360, 0], [0, 400, 0, 360]]) {
    const e = g.createLinearGradient(x0, y0, x1, y1);
    e.addColorStop(0, "rgba(90,80,60,0.35)"); e.addColorStop(1, "rgba(90,80,60,0)");
    g.fillStyle = e; g.fillRect(0, 0, 400, 400);
  }
  g.restore();

  // side strip: y 420..500, layered folded edges
  g.fillStyle = "#cfc9b8"; g.fillRect(0, 416, 512, 96);
  g.strokeStyle = "rgba(110,100,85,0.35)"; g.lineWidth = 1.5;
  for (let k = 1; k < 4; k++) {
    g.beginPath(); g.moveTo(0, 424 + k * 20);
    for (let x = 0; x <= 512; x += 16) g.lineTo(x, 424 + k * 20 + (r() - 0.5) * 4);
    g.stroke();
  }
  const eg = g.createLinearGradient(0, 420, 0, 506);
  eg.addColorStop(0, "rgba(90,75,50,0.0)"); eg.addColorStop(1, "rgba(60,50,35,0.55)");
  g.fillStyle = eg; g.fillRect(0, 416, 512, 96);
  g.fillStyle = "rgba(150,70,40,0.35)"; g.fillRect(70, 424, 60, 80);
  g.fillStyle = "rgba(120,90,50,0.3)"; g.fillRect(310, 424, 50, 80);

  // underside patch: x 420..510, y 20..110
  g.fillStyle = "#bdb7a5"; g.fillRect(410, 0, 102, 410);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const N = 8;                  // grid cells per side
  const HALF = 0.083;           // half width
  const r = rng(11);
  const pos = [], uv = [], col = [], idx = [];
  const grid = [];              // [x,y,z] of top vertices

  const ridge = (x, z, ax, az, ph, k) => 1 - Math.abs(Math.sin((x * ax + z * az) * k + ph));
  const height = (x, z) => {
    const u = x / HALF, v = z / HALF;
    const m = Math.max(Math.abs(u), Math.abs(v));
    let h = 0.0085 + 0.005 * (1 - m * m);                       // dome: edges are thinner
    h += 0.003 * ridge(x, z, 0.8, 0.6, 0.4, 70);
    h += 0.0025 * ridge(x, z, -0.5, 0.85, 1.9, 85);
    h += 0.002 * ridge(x, z, 0.95, -0.3, 3.1, 55);
    // loose corner flaring up (the free corner of the fold)
    const cx = u + 0.9, cz = v - 0.9;
    h += 0.011 * Math.exp(-(cx * cx + cz * cz) * 3.2);
    // a pinched crumple hump
    const dx = u - 0.25, dz = v + 0.35;
    h += 0.007 * Math.exp(-(dx * dx + dz * dz) * 6);
    return h;
  };

  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    let x = (i / N - 0.5) * 2 * HALF, z = (j / N - 0.5) * 2 * HALF;
    const border = i === 0 || j === 0 || i === N || j === N;
    const corner = (i === 0 || i === N) && (j === 0 || j === N);
    if (border) {
      const s = corner ? 0.9 : 0.97 + (r() - 0.5) * 0.05;
      x *= s; z *= s;
      if (!corner) { x += (r() - 0.5) * 0.005; z += (r() - 0.5) * 0.005; }
    } else {
      x += (r() - 0.5) * 0.012; z += (r() - 0.5) * 0.012;
    }
    // squash/skew a little, as crumpled paper isn't square
    const sk = z * 0.06;
    x += sk;
    const y = height(x, z) + (border ? -0.0015 : 0);
    grid.push([x, y, z]);
    pos.push(x, y, z);
    uv.push((i / N) * 400 / 512 * 0.98 + 0.004, 1 - (j / N * 400 / 512 * 0.98 + 0.004));
    // baked shade: valleys darker
    col.push(1, 1, 1);
  }
  const gid = (i, j) => j * (N + 1) + i;
  // baked cavity shade by height vs neighbours
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    let s = 0, n = 0;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = i + di, b = j + dj;
      if (a < 0 || b < 0 || a > N || b > N) continue;
      s += grid[gid(a, b)][1]; n++;
    }
    const d = grid[gid(i, j)][1] - s / n;
    const k = Math.max(0.78, Math.min(1.08, 1 + d * 22));
    const o = gid(i, j) * 3;
    col[o] = col[o + 1] = col[o + 2] = k;
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const a = gid(i, j), b = gid(i, j + 1), c = gid(i + 1, j + 1), d = gid(i + 1, j);
    if ((i + j) % 2 === 0) idx.push(a, b, d, b, c, d);
    else idx.push(a, b, c, a, c, d);
  }

  // border ring, clockwise from above
  const ring = [];
  for (let i = 0; i < N; i++) ring.push(gid(i, 0));
  for (let j = 0; j < N; j++) ring.push(gid(N, j));
  for (let i = N; i > 0; i--) ring.push(gid(i, N));
  for (let j = N; j > 0; j--) ring.push(gid(0, j));
  const R = ring.length;

  // skirt: R+1 columns for UV seam
  const base = pos.length / 3;
  for (let k = 0; k <= R; k++) {
    const [x, y, z] = grid[ring[k % R]];
    const u = (k / R) * 508 / 512 + 2 / 512;
    pos.push(x, y, z); uv.push(u, 1 - 424 / 512); col.push(1, 1, 1);
    const inset = 0.995;
    pos.push(x * inset, 0, z * inset); uv.push(u, 1 - 506 / 512); col.push(0.85, 0.85, 0.85);
  }
  for (let k = 0; k < R; k++) {
    const t0 = base + k * 2, b0 = t0 + 1, t1 = base + (k + 1) * 2, b1 = t1 + 1;
    idx.push(t0, t1, b0, t1, b1, b0);
  }

  // underside fan
  const fb = pos.length / 3;
  pos.push(0, 0, 0); uv.push(460 / 512, 1 - 200 / 512); col.push(0.8, 0.8, 0.8);
  for (let k = 0; k < R; k++) {
    const [x, , z] = grid[ring[k]];
    pos.push(x * 0.985, 0, z * 0.985); uv.push(460 / 512, 1 - 200 / 512); col.push(0.8, 0.8, 0.8);
  }
  for (let k = 0; k < R; k++) idx.push(fb, fb + 1 + k, fb + 1 + ((k + 1) % R));

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(), vertexColors: true, roughness: 0.95, metalness: 0,
    side: THREE.DoubleSide, flatShading: true,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "paper napkin";
  const group = new THREE.Group();
  group.name = "paper napkin";
  group.add(mesh);
  return group;
}
