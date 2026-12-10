import * as THREE from "three";

// Chipped, stained ceramic soap dish with a faded blue rim stripe,
// a drain notch in the front, ribbed floor and a dried-out sliver of soap.

const W = 0.125, D = 0.088, H = 0.024, R = 0.016;
const TOPH = 360; // canvas rows used by the top-down map
const SOAPROW = 366; // canvas row holding the soap colour
const WALL0 = 380; // canvas row of the wall strip top (y = H)
const WALLH = 130;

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

// rounded rectangle outline, optional extra point on the front edge
function rr(hw, hd, r, n, mid) {
  const out = [];
  const corners = [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]];
  corners.forEach(([sx, sz, a0], ci) => {
    for (let k = 0; k <= n; k++) {
      const a = ((a0 + (90 * k) / n) * Math.PI) / 180;
      out.push([sx * (hw - r) + r * Math.cos(a), sz * (hd - r) + r * Math.sin(a)]);
    }
    if (ci === 0 && mid) out.push([0, hd]);
  });
  return out;
}

const topUV = (x, z) => [x / W + 0.5, 1 - ((z / D + 0.5) * TOPH) / 512];
const wallUV = (u, y) => [u, 1 - (512 - 2 - (y / H) * WALLH) / 512];

function makeTexture() {
  const S = 512;
  const cv = typeof document !== "undefined" ? document.createElement("canvas") : new OffscreenCanvas(S, S);
  cv.width = S; cv.height = S;
  const g = cv.getContext("2d");
  const rand = rng(1234);
  const tp = (x, z) => [(x / W + 0.5) * S, (z / D + 0.5) * TOPH];
  const path = (inset, r) => {
    const pts = rr(W / 2 - inset, D / 2 - inset, Math.max(R - inset, 0.003), 6, false);
    g.beginPath();
    pts.forEach(([x, z], i) => {
      const [px, py] = tp(x, z);
      i ? g.lineTo(px, py) : g.moveTo(px, py);
    });
    g.closePath();
  };

  // ---------- top-down region ----------
  g.save();
  g.beginPath(); g.rect(0, 0, S, TOPH); g.clip();
  g.fillStyle = "#c9bfa2"; g.fillRect(0, 0, S, TOPH);
  for (let i = 0; i < 160; i++) {
    g.fillStyle = `rgba(${120 + rand() * 50},${95 + rand() * 40},${60 + rand() * 30},${0.1 + rand() * 0.18})`;
    g.beginPath(); g.arc(rand() * S, rand() * TOPH, 10 + rand() * 40, 0, 7); g.fill();
  }
  // faded blue stripe on the rim
  path(0.0045); g.lineWidth = 12; g.strokeStyle = "rgba(78,110,142,0.8)"; g.stroke();
  path(0.0045); g.lineWidth = 12; g.strokeStyle = "rgba(60,50,40,0.12)"; g.setLineDash([9, 14]); g.stroke(); g.setLineDash([]);
  // inner wall and floor
  path(0.009); g.fillStyle = "#aaa189"; g.fill();
  path(0.0155); g.fillStyle = "#8f8770"; g.fill();
  // drain stain toward the notch
  let gr = g.createRadialGradient(S / 2, TOPH, 4, S / 2, TOPH, 150);
  gr.addColorStop(0, "rgba(92,66,36,0.75)"); gr.addColorStop(1, "rgba(92,66,36,0)");
  g.fillStyle = gr; g.fillRect(0, 0, S, TOPH);
  // ribs, lighter ceramic with grimy ends
  const ribZ = [-0.019, -0.0095, 0, 0.0095, 0.019];
  const ribL = [0.034, 0.04, 0.042, 0.04, 0.034];
  ribZ.forEach((z, i) => {
    const [x0, y0] = tp(-ribL[i] - 0.001, z - 0.0032);
    const [x1, y1] = tp(ribL[i] + 0.001, z + 0.0032);
    g.fillStyle = "#b3a88b"; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.fillStyle = "rgba(80,60,35,0.25)"; g.fillRect(x0, y0, 18, y1 - y0); g.fillRect(x1 - 18, y0, 18, y1 - y0);
    g.fillStyle = "rgba(255,250,230,0.25)"; g.fillRect(x0, y0 + 2, x1 - x0, 3);
  });
  // soap scum smears
  for (let i = 0; i < 40; i++) {
    const [px, py] = tp((rand() - 0.5) * 0.09, (rand() - 0.5) * 0.05);
    g.fillStyle = `rgba(225,215,170,${0.08 + rand() * 0.12})`;
    g.beginPath(); g.ellipse(px, py, 8 + rand() * 24, 3 + rand() * 6, rand() * 0.6 - 0.3, 0, 7); g.fill();
  }
  // mould clusters
  const clusters = [[-0.05, -0.028], [0.052, 0.026], [-0.052, 0.03], [0.03, -0.03]];
  clusters.forEach(([cx, cz]) => {
    const [px, py] = tp(cx, cz);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(${55 + rand() * 25},${75 + rand() * 30},${45 + rand() * 20},${0.35 + rand() * 0.4})`;
      g.beginPath(); g.arc(px + (rand() - 0.5) * 36, py + (rand() - 0.5) * 22, 1 + rand() * 4, 0, 7); g.fill();
    }
  });
  // rust drips from the rim ring and dark grime on the outer edge
  path(0.0); g.lineWidth = 6; g.strokeStyle = "rgba(70,55,40,0.35)"; g.stroke();
  // chipped corner (back right): bare clay
  {
    const [cx, cy] = tp(0.0535, -0.0345);
    g.fillStyle = "#a58c66"; g.beginPath(); g.ellipse(cx, cy, 18, 14, 0.7, 0, 7); g.fill();
    g.strokeStyle = "rgba(50,35,20,0.6)"; g.lineWidth = 2; g.stroke();
  }
  // cracks
  g.strokeStyle = "rgba(48,36,24,0.75)"; g.lineWidth = 1.6;
  for (let c = 0; c < 4; c++) {
    let [x, y] = c === 0 ? tp(0.052, -0.03) : tp((rand() - 0.5) * 0.1, (rand() - 0.5) * 0.06);
    let a = c === 0 ? 2.2 : rand() * 6.28;
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 14; k++) {
      a += (rand() - 0.5) * 0.9;
      x += Math.cos(a) * (6 + rand() * 9); y += Math.sin(a) * (6 + rand() * 9);
      g.lineTo(x, y);
    }
    g.stroke();
  }
  // speckles
  for (let i = 0; i < 500; i++) {
    g.fillStyle = `rgba(${40 + rand() * 40},${30 + rand() * 30},20,${0.2 + rand() * 0.4})`;
    g.fillRect(rand() * S, rand() * TOPH, 1 + rand() * 2, 1 + rand() * 2);
  }
  g.restore();

  // ---------- soap row ----------
  g.save();
  g.beginPath(); g.rect(0, TOPH + 2, S, 12); g.clip();
  gr = g.createLinearGradient(0, 0, S, 0);
  gr.addColorStop(0, "#bfae78"); gr.addColorStop(0.5, "#a89664"); gr.addColorStop(1, "#b9a76f");
  g.fillStyle = gr; g.fillRect(0, TOPH, S, 14);
  g.strokeStyle = "rgba(70,55,30,0.8)"; g.lineWidth = 2;
  [240, 258, 300].forEach((x) => { g.beginPath(); g.moveTo(x, TOPH); g.lineTo(x + 4, TOPH + 14); g.stroke(); });
  for (let i = 0; i < 120; i++) {
    g.fillStyle = `rgba(90,75,45,${0.2 + rand() * 0.3})`; g.fillRect(rand() * S, TOPH + rand() * 14, 2, 2);
  }
  g.restore();

  // ---------- wall strip ----------
  g.save();
  g.beginPath(); g.rect(0, WALL0 - 6, S, S - WALL0 + 6); g.clip();
  g.fillStyle = "#c6bb9e"; g.fillRect(0, WALL0 - 6, S, S);
  for (let i = 0; i < 120; i++) {
    g.fillStyle = `rgba(${110 + rand() * 50},${90 + rand() * 40},${60 + rand() * 30},${0.12 + rand() * 0.2})`;
    g.beginPath(); g.ellipse(rand() * S, WALL0 + rand() * WALLH, 15 + rand() * 40, 5 + rand() * 20, 0, 0, 7); g.fill();
  }
  // faded blue stripe (two lines)
  g.fillStyle = "rgba(78,110,142,0.82)"; g.fillRect(0, 394, S, 13);
  g.fillRect(0, 413, S, 4);
  for (let i = 0; i < 90; i++) { // worn gaps in the stripe
    g.fillStyle = `rgba(205,195,170,${0.3 + rand() * 0.4})`; g.fillRect(rand() * S, 394, 3 + rand() * 12, 13);
  }
  // drips of rust and grime from the rim
  for (let i = 0; i < 110; i++) {
    const x = rand() * S, len = 20 + rand() * 80;
    const rusty = rand() < 0.5;
    g.fillStyle = rusty ? `rgba(130,75,38,${0.2 + rand() * 0.3})` : `rgba(70,60,45,${0.15 + rand() * 0.25})`;
    g.fillRect(x, WALL0, 1 + rand() * 3, len);
  }
  // heavy grime toward the foot
  gr = g.createLinearGradient(0, 430, 0, S);
  gr.addColorStop(0, "rgba(70,55,35,0)"); gr.addColorStop(1, "rgba(60,48,32,0.75)");
  g.fillStyle = gr; g.fillRect(0, 430, S, S);
  for (let i = 0; i < 140; i++) {
    g.fillStyle = `rgba(${55 + rand() * 25},${75 + rand() * 25},${45 + rand() * 20},${0.3 + rand() * 0.4})`;
    g.beginPath(); g.arc(rand() * S, 470 + rand() * 40, 1 + rand() * 3.5, 0, 7); g.fill();
  }
  // chipped glaze on the foot ring
  for (let i = 0; i < 14; i++) {
    g.fillStyle = "#a58c66"; g.fillRect(rand() * S, 488 + rand() * 20, 4 + rand() * 12, 3 + rand() * 6);
  }
  g.strokeStyle = "rgba(48,36,24,0.7)"; g.lineWidth = 1.5;
  { let x = 40, y = WALL0; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 10; k++) { x += (rand() - 0.5) * 8; y += 8 + rand() * 6; g.lineTo(x, y); } g.stroke(); }
  g.restore();

  // grain over everything
  const img = g.getImageData(0, 0, S, S);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rand() - 0.5) * 16;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  g.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const pos = [], uvs = [], idx = [], seams = [];

  // add one element: verts [x,y,z], uv [u,v], tris [a,b,c], ref(centroid)->direction for outward facing
  function add(verts, uv, tris, ref, seamPairs = []) {
    const base = pos.length / 3;
    const v = (i) => new THREE.Vector3(...verts[i]);
    const [a, b, c] = tris[0];
    const pa = v(a), pb = v(b), pc = v(c);
    const nrm = new THREE.Vector3().subVectors(pb, pa).cross(new THREE.Vector3().subVectors(pc, pa));
    const cen = pa.clone().add(pb).add(pc).divideScalar(3);
    const flip = nrm.dot(ref(cen)) < 0;
    verts.forEach((p, i) => { pos.push(...p); uvs.push(...uv[i]); });
    tris.forEach(([x, y, z]) => (flip ? idx.push(base + x, base + z, base + y) : idx.push(base + x, base + y, base + z)));
    seamPairs.forEach(([i, j]) => seams.push([base + i, base + j]));
  }

  const out = (c) => new THREE.Vector3(c.x, 0, c.z);
  const inn = (c) => new THREE.Vector3(-c.x, 0, -c.z);
  const up = () => new THREE.Vector3(0, 1, 0);
  const down = () => new THREE.Vector3(0, -1, 0);

  // closed strip between two rings (arrays of [x,y,z], same length N)
  function strip(A, B, uA, uB, ref) {
    const N = A.length;
    const verts = [], uv = [], tris = [], sp = [];
    for (let i = 0; i <= N; i++) { verts.push(A[i % N]); uv.push(uA[i]); }
    for (let i = 0; i <= N; i++) { verts.push(B[i % N]); uv.push(uB[i]); }
    const o = N + 1;
    for (let i = 0; i < N; i++) {
      tris.push([i, i + 1, o + i + 1]);
      tris.push([i, o + i + 1, o + i]);
    }
    sp.push([0, N], [o, o + N]);
    add(verts, uv, tris, ref, sp);
  }
  function fan(C, ring, uC, uR, ref) {
    const N = ring.length;
    const verts = [C], uv = [uC], tris = [], sp = [];
    for (let i = 0; i <= N; i++) { verts.push(ring[i % N]); uv.push(uR[i]); }
    for (let i = 0; i < N; i++) tris.push([0, 1 + i, 2 + i]);
    sp.push([1, 1 + N]);
    add(verts, uv, tris, ref, sp);
  }

  // ---------- dish rings ----------
  const ring = (inset, y, rr_) => rr(W / 2 - inset, D / 2 - inset, Math.max(R - inset, 0.003), 3, true).map(([x, z]) => [x, y, z]);
  const A = ring(0.010, 0);
  const B = ring(0.002, 0.011);
  const C = ring(0.001, H);
  const Dd = ring(0.009, H - 0.0005);
  const F = ring(0.0155, 0.0085);
  // drain notch in the front rim, chipped back-right corner
  const drop = (arr, i, dy) => (arr[i][1] -= dy);
  [[4, 0.0078], [3, 0.0035], [5, 0.0035]].forEach(([i, dy]) => { drop(C, i, dy); drop(Dd, i, dy); });
  [[14, 0.0065], [15, 0.0035], [13, 0.001]].forEach(([i, dy]) => { drop(C, i, dy); drop(Dd, i, dy); });
  // slight irregularity of the hand-made rim
  C[9][1] -= 0.0008; Dd[9][1] -= 0.0008; C[1][1] -= 0.0005; Dd[1][1] -= 0.0005;

  const N = A.length;
  const cum = [0];
  for (let i = 1; i <= N; i++) {
    const p = B[i % N], q = B[i - 1];
    cum.push(cum[i - 1] + Math.hypot(p[0] - q[0], p[2] - q[2]));
  }
  const total = cum[N];
  const uWall = (ringArr, k) => Array.from({ length: N + 1 }, (_, i) => wallUV(cum[i] / total, ringArr[i % N][1] * 0 + k));
  const uTop = (ringArr) => Array.from({ length: N + 1 }, (_, i) => topUV(ringArr[i % N][0], ringArr[i % N][2]));

  // outer wall
  strip(A, B, uWall(A, 0), uWall(B, 0.011), out);
  strip(B, C, uWall(B, 0.011), Array.from({ length: N + 1 }, (_, i) => wallUV(cum[i] / total, C[i % N][1])), out);
  // rim top, inner wall
  strip(C, Dd, uTop(C), uTop(Dd), up);
  strip(Dd, F, uTop(Dd), uTop(F), inn);
  // floor and underside
  fan([0, 0.0085, 0], F, topUV(0, 0), uTop(F), up);
  fan([0, 0, 0], A, wallUV(0.5, 0), Array.from({ length: N + 1 }, (_, i) => wallUV(cum[i] / total, 0)), down);

  // ---------- ribs on the floor ----------
  const ribZ = [-0.019, -0.0095, 0, 0.0095, 0.019];
  const ribL = [0.034, 0.04, 0.042, 0.04, 0.034];
  function box(x0, x1, y0, y1, z0, z1, uvf, bottom) {
    const P = (x, y, z) => [x, y, z];
    const faces = [
      [P(x0, y1, z0), P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0)], // top
      [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], // front
      [P(x1, y0, z0), P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0)], // back
      [P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0)], // left
      [P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1)], // right
    ];
    const c = new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    faces.forEach((f) => add(f, f.map((p) => uvf(p)), [[0, 1, 2], [0, 2, 3]], (cn) => cn.clone().sub(c)));
  }
  ribZ.forEach((z, i) => box(-ribL[i], ribL[i], 0.0083, 0.013, z - 0.0027, z + 0.0027, (p) => topUV(p[0], p[2])));

  // ---------- dried sliver of soap ----------
  {
    const m = new THREE.Matrix4().makeRotationY(0.35).setPosition(0.008, 0.0128, -0.003);
    const mk = (hw, hd, y) => rr(hw, hd, 0.005, 1, false).map(([x, z]) => [x, y, z]);
    const s0 = mk(0.021, 0.0115, 0), s1 = mk(0.0225, 0.0125, 0.0048), s2 = mk(0.0165, 0.0085, 0.0088);
    const T = (arr) => arr.map((p) => { const v = new THREE.Vector3(...p).applyMatrix4(m); return [v.x, v.y, v.z]; });
    const su = (arr) => Array.from({ length: arr.length + 1 }, (_, i) => {
      const p = arr[i % arr.length];
      return [Math.min(0.98, Math.max(0.02, 0.5 + p[0] * 3)), 1 - SOAPROW / 512];
    });
    const cx = new THREE.Vector3(0.008, 0.0128 + 0.004, -0.003);
    const outS = (c) => c.clone().sub(cx).setY(0);
    strip(T(s0), T(s1), su(s0), su(s1), outS);
    strip(T(s1), T(s2), su(s1), su(s2), (c) => c.clone().sub(cx).setY(0.4));
    const topC = new THREE.Vector3(0, 0.0088, 0).applyMatrix4(m);
    fan([topC.x, topC.y, topC.z], T(s2), [0.5, 1 - SOAPROW / 512], su(s2), up);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const nA = geo.attributes.normal;
  seams.forEach(([i, j]) => {
    const n = new THREE.Vector3().fromBufferAttribute(nA, i).add(new THREE.Vector3().fromBufferAttribute(nA, j)).normalize();
    nA.setXYZ(i, n.x, n.y, n.z); nA.setXYZ(j, n.x, n.y, n.z);
  });

  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.6, metalness: 0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "soap-dish";
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
