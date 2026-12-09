import * as THREE from "three";

// A white plastic knife, found as junk. 175 mm long, handle 10 mm wide with a
// raised centre rib, blade 18 mm wide with a sawtooth edge. Lies flat on the
// ground, length along X, blade towards +X. The tip is snapped off, the blade
// is bent up a little at the neck, and it is stained and scuffed.
// All sizes below are in millimetres until the end.

const LEN = 175;
const Z0 = -7; // texture window: z from -7 to 13 mm
const ZH = 20;

// Cross-section columns, from the cutting edge (+Z) across to the spine (-Z).
const FR = [0, 0.3, 0.7, 1];
const H_HANDLE = [1.4, 3.8, 3.8, 1.4];
const H_BLADE = [0, 0.9, 1.5, 1.8];

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function peakZ(x) {
  return x <= 140 ? 13 : 13 - ((x - 140) * 5.5) / 34;
}

function stations() {
  const s = [];
  const h = (x, zE, zS, t, hs) => s.push({ x, zE, zS, t, hs });
  // handle: rounded butt, then straight, 10 mm wide
  h(0, 2.8, -2.8, 0, [1.4, 2.2, 2.2, 1.4]);
  h(1.8, 4.2, -4.2, 0, [1.6, 3.0, 3.0, 1.6]);
  h(4.5, 5, -5, 0);
  h(32, 5, -5, 0);
  h(60, 5, -5, 0);
  h(71, 5, -5, 0);
  // neck widening into the blade
  h(78, 9, -5, 0.5);
  // serrated blade: a sawtooth, drop on the tip side, slow rise back
  const pitch = 10;
  const depth = 1.7;
  for (let k = 0; k < 9; k++) {
    const xp = 84 + k * pitch;
    const pz = peakZ(xp);
    h(xp, pz, -5, 1);
    h(xp + 1.8, pz - depth, -5, 1);
  }
  // the snapped end: a ragged diagonal, so each column has its own x and z
  s.push({
    brk: true,
    cols: [
      [172.2, 7.4],
      [173.6, 3.0],
      [172.6, -1.6],
      [175, -5],
    ],
    hs: [0.3, 1.0, 1.5, 1.8],
  });
  return s;
}

function build() {
  const S = stations();
  const rows = S.map((st) => {
    const pts = [];
    for (let j = 0; j < 4; j++) {
      let x, z;
      if (st.brk) {
        [x, z] = st.cols[j];
      } else {
        x = st.x;
        z = lerp(st.zE, st.zS, FR[j]);
      }
      let hh;
      if (st.hs) hh = st.hs[j];
      else hh = lerp(H_HANDLE[j], H_BLADE[j], st.t);
      pts.push({ x, z, h: hh });
    }
    return pts;
  });

  // bend: handle nearly flat, blade rises after the neck, a little twist at the end
  function yb(x, z) {
    let b;
    if (x < 76) b = 0.5 * Math.pow((76 - x) / 76, 2);
    else b = 0.028 * (x - 76) + 0.0002 * Math.pow(x - 76, 2);
    const roll = x > 100 ? (-0.05 * (x - 100)) / 75 : 0;
    return b + roll * (z - 4);
  }

  // find lowest point to put the object on the ground
  let minY = Infinity;
  for (const r of rows) for (const p of r) minY = Math.min(minY, yb(p.x, p.z));
  const cz = 4; // centre of z range (-5..13)
  const cx = LEN / 2;

  const vert = (p, top) => {
    const y = yb(p.x, p.z) - minY + (top ? p.h : 0);
    return {
      p: [(p.x - cx) / 1000, y / 1000, (p.z - cz) / 1000],
      uv: [p.x / LEN, (p.z - Z0) / ZH],
    };
  };

  const pos = [];
  const uvs = [];
  function tri(a, b, c, expect) {
    const ab = [b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]];
    const ac = [c.p[0] - a.p[0], c.p[1] - a.p[1], c.p[2] - a.p[2]];
    const n = [
      ab[1] * ac[2] - ab[2] * ac[1],
      ab[2] * ac[0] - ab[0] * ac[2],
      ab[0] * ac[1] - ab[1] * ac[0],
    ];
    const len = Math.hypot(...n);
    if (len < 1e-13) return; // degenerate
    if (n[0] * expect[0] + n[1] * expect[1] + n[2] * expect[2] < 0) [b, c] = [c, b];
    for (const v of [a, b, c]) {
      pos.push(...v.p);
      uvs.push(...v.uv);
    }
  }
  const quad = (a, b, c, d, e) => {
    tri(a, b, c, e);
    tri(a, c, d, e);
  };

  const T = rows.map((r) => r.map((p) => vert(p, true)));
  const B = rows.map((r) => r.map((p) => vert(p, false)));
  const UP = [0, 1, 0];
  const DN = [0, -1, 0];

  for (let i = 0; i < rows.length - 1; i++) {
    // top
    for (let j = 0; j < 3; j++) quad(T[i][j], T[i][j + 1], T[i + 1][j + 1], T[i + 1][j], UP);
    // bottom
    quad(B[i][0], B[i][3], B[i + 1][3], B[i + 1][0], DN);
    // edge wall (only where the edge has thickness)
    if (rows[i][0].h + rows[i + 1][0].h > 0.01)
      quad(B[i][0], T[i][0], T[i + 1][0], B[i + 1][0], [0, 0, 1]);
    // spine wall
    quad(B[i][3], T[i][3], T[i + 1][3], B[i + 1][3], [0, 0, -1]);
  }
  // end caps: fan from the bottom corner
  const cap = (i, e) => {
    tri(B[i][0], B[i][3], T[i][3], e);
    tri(B[i][0], T[i][3], T[i][2], e);
    tri(B[i][0], T[i][2], T[i][1], e);
    tri(B[i][0], T[i][1], T[i][0], e);
  };
  cap(0, [-1, 0, 0]);
  cap(rows.length - 1, [1, 0, 0]);

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.computeVertexNormals();
  return g;
}

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeTexture() {
  const W = 512;
  const H = 128;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d");
  const sx = W / LEN;
  const sy = H / ZH;
  const R = rng(7);
  // drawing space: millimetres, x along the knife, z up the canvas
  const mm = () => ctx.setTransform(sx, 0, 0, -sy, 0, (Z0 + ZH) * sy);

  mm();
  ctx.fillStyle = "#e9e6da";
  ctx.fillRect(0, Z0, LEN, ZH);

  // slow mottling
  for (let i = 0; i < 160; i++) {
    const x = R() * LEN;
    const z = Z0 + R() * ZH;
    const r = 3 + R() * 9;
    const g = ctx.createRadialGradient(x, z, 0, x, z, r);
    const dark = R() < 0.55;
    g.addColorStop(0, dark ? "rgba(150,140,115,0.16)" : "rgba(255,255,250,0.22)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, z - r, r * 2, r * 2);
  }

  // handle: the rib's edges, a darker line where the rib steps up
  ctx.lineWidth = 0.35;
  ctx.strokeStyle = "rgba(120,114,96,0.55)";
  for (const z of [2, -2]) {
    ctx.beginPath();
    ctx.moveTo(4, z);
    ctx.lineTo(72, z);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(255,255,250,0.5)";
  for (const z of [1.55, -2.45]) {
    ctx.beginPath();
    ctx.moveTo(4, z);
    ctx.lineTo(72, z);
    ctx.stroke();
  }
  // mould seam along the edges
  ctx.strokeStyle = "rgba(110,104,88,0.35)";
  ctx.lineWidth = 0.25;
  for (const z of [4.7, -4.7]) {
    ctx.beginPath();
    ctx.moveTo(2, z);
    ctx.lineTo(172, z);
    ctx.stroke();
  }
  // ejector pin marks
  ctx.strokeStyle = "rgba(120,114,96,0.6)";
  ctx.lineWidth = 0.28;
  for (const x of [26, 52]) {
    ctx.beginPath();
    ctx.arc(x, 0, 1.1, 0, Math.PI * 2);
    ctx.stroke();
  }

  // blade: a thin darker line along the thick spine, and near the edge
  ctx.strokeStyle = "rgba(120,114,96,0.4)";
  ctx.lineWidth = 0.3;
  ctx.beginPath();
  ctx.moveTo(80, -2.4);
  ctx.lineTo(172, -2.4);
  ctx.moveTo(80, 0.4);
  ctx.lineTo(172, 1.4);
  ctx.stroke();

  // stress whitening where it was bent, a pale band with a grey crease
  let g = ctx.createLinearGradient(70, 0, 84, 0);
  g.addColorStop(0, "rgba(255,255,255,0)");
  g.addColorStop(0.5, "rgba(255,255,255,0.8)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(70, Z0, 14, ZH);
  ctx.strokeStyle = "rgba(130,125,110,0.6)";
  ctx.lineWidth = 0.35;
  ctx.beginPath();
  ctx.moveTo(77, -5);
  ctx.lineTo(78.4, 9);
  ctx.stroke();

  // dried sauce, dull red-brown, smeared across the blade
  const stain = (x, z, rx, ry, col, a) => {
    ctx.save();
    ctx.translate(x, z);
    ctx.scale(rx, ry);
    const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, `rgba(${col},${a})`);
    gr.addColorStop(0.7, `rgba(${col},${a * 0.6})`);
    gr.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  stain(118, 4, 16, 6, "105,45,25", 0.75);
  stain(132, 7, 9, 4, "125,58,28", 0.6);
  stain(104, 1, 7, 2.6, "95,42,24", 0.55);
  stain(144, 2, 5, 2, "100,52,28", 0.6);
  // grease halo, yellowish, around it
  stain(125, 4, 30, 9, "190,160,90", 0.22);
  // a smear along the handle, grey dirt, heavier at the butt
  stain(8, 0, 12, 6, "90,82,66", 0.45);
  stain(40, -2, 14, 3, "110,102,84", 0.3);
  stain(64, 1, 8, 4, "130,118,92", 0.25);
  // grime at the snapped end
  stain(172, 2, 7, 9, "70,60,48", 0.5);
  stain(162, 9, 6, 3, "100,86,60", 0.3);

  // scratches
  for (let i = 0; i < 38; i++) {
    const x = R() * LEN;
    const z = Z0 + 1 + R() * (ZH - 2);
    const a = (R() - 0.5) * 0.7;
    const l = 3 + R() * 12;
    ctx.strokeStyle = R() < 0.5 ? "rgba(255,255,252,0.7)" : "rgba(90,84,70,0.4)";
    ctx.lineWidth = 0.14 + R() * 0.12;
    ctx.beginPath();
    ctx.moveTo(x, z);
    ctx.lineTo(x + Math.cos(a) * l, z + Math.sin(a) * l);
    ctx.stroke();
  }

  // fine grain
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const id = ctx.getImageData(0, 0, W, H);
  const d = id.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (R() - 0.5) * 12;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  ctx.putImageData(id, 0, 0);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const group = new THREE.Group();
  group.name = "plastic knife";
  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    color: 0xffffff,
    roughness: 0.42,
    metalness: 0,
  });
  const mesh = new THREE.Mesh(build(), mat);
  mesh.name = "knife";
  group.add(mesh);
  return group;
}
