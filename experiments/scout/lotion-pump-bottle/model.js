import * as THREE from "three";

// Lotion pump bottle, as found: scuffed label, pump head locked down, nozzle snapped short.
// Metres, Y up, origin under the middle of the base, front is +Z. The nozzle stub points to +X.

const SIDES = 12;
const PX_PER_M = 512 / (2 * Math.PI * 0.035); // label strip: 512 px round the body
const TOP = 0.16; // body top; canvas row 0 is this height

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  const rowOf = (y) => (TOP - y) * PX_PER_M;
  // plastic base colour over the whole body strip
  g.fillStyle = "#cfc7b2";
  g.fillRect(0, 0, 512, 512);
  // shoulder, slightly more yellowed
  g.fillStyle = "#c4bb9f";
  g.fillRect(0, 0, 512, rowOf(0.13));
  // label wrap, y 0.02 to 0.125, seam gap at the back (u 0 and 1)
  const top = rowOf(0.125), bot = rowOf(0.02);
  g.fillStyle = "#e9e3d2";
  g.fillRect(14, top, 484, bot - top);
  // faded teal band across the label foot and head
  g.fillStyle = "#3f8f8a";
  g.fillRect(14, top, 484, 34);
  g.fillStyle = "#2f7470";
  g.fillRect(14, bot - 30, 484, 30);
  // big leaf shape behind the name (front, u 0.5 -> x 256)
  g.fillStyle = "#9cc7b3";
  g.beginPath();
  g.ellipse(256, (top + bot) / 2 - 4, 54, 74, 0.5, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "#e9e3d2";
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(232, (top + bot) / 2 + 55);
  g.quadraticCurveTo(256, (top + bot) / 2 - 10, 284, (top + bot) / 2 - 64);
  g.stroke();
  // invented name
  g.textAlign = "center";
  g.fillStyle = "#1f4f4c";
  g.font = "bold 46px sans-serif";
  g.fillText("SOLENE", 256, (top + bot) / 2 + 6);
  g.font = "20px sans-serif";
  g.fillStyle = "#3a5a58";
  g.fillText("hand & body lotion", 256, (top + bot) / 2 + 32);
  g.fillStyle = "#e9e3d2";
  g.font = "bold 20px sans-serif";
  g.fillText("500 ml", 256, top + 25);
  // back of label: small print blocks
  g.fillStyle = "#7d8b88";
  for (let k = 0; k < 7; k++) g.fillRect(24 + (k % 2) * 4, top + 50 + k * 13, 90 - (k * 17) % 40, 5);
  for (let k = 0; k < 7; k++) g.fillRect(398, top + 50 + k * 13, 86 - (k * 23) % 40, 5);
  g.fillStyle = "#222";
  for (let i = 0; i < 24; i++) g.fillRect(36 + i * 3 + (i % 3), bot - 66, 1 + (i % 2), 26);
  // wear: dried lotion, grime, scuffs, torn label corner
  const rnd = mulberry(7);
  g.globalAlpha = 0.22;
  g.fillStyle = "#8a7a52";
  for (let i = 0; i < 40; i++) {
    g.beginPath();
    g.ellipse(rnd() * 512, rnd() * 420, 3 + rnd() * 12, 2 + rnd() * 7, rnd() * 3, 0, 6.3);
    g.fill();
  }
  // dried lotion drips running down from the top
  g.globalAlpha = 0.4;
  g.fillStyle = "#fbf7ea";
  for (const x of [120, 300, 430]) g.fillRect(x, 0, 6 + (x % 5), 90 + (x % 70));
  g.globalAlpha = 0.5;
  g.fillStyle = "#4b4030";
  for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.ellipse(rnd() * 512, rowOf(0.0) - rnd() * 22, 18 + rnd() * 30, 5 + rnd() * 7, 0, 0, 6.3);
    g.fill();
  }
  g.globalAlpha = 0.6;
  g.strokeStyle = "#f4f0e4";
  g.lineWidth = 1.5;
  for (let i = 0; i < 40; i++) {
    const x = rnd() * 512, y = top + rnd() * (bot - top);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (rnd() - 0.5) * 40, y + (rnd() - 0.5) * 14);
    g.stroke();
  }
  g.globalAlpha = 1;
  // torn label patch at the lower right front: bare plastic shows
  g.fillStyle = "#cfc7b2";
  g.beginPath();
  g.moveTo(330, bot + 1);
  g.lineTo(350, bot - 40);
  g.lineTo(372, bot - 24);
  g.lineTo(398, bot - 52);
  g.lineTo(420, bot + 1);
  g.closePath();
  g.fill();
  // swatches for the parts, row 430 down
  const sw = (x, col) => { g.fillStyle = col; g.fillRect(x, 430, 128, 82); };
  sw(0, "#dcd6c6");   // cap collar
  sw(128, "#cbc3ae"); // pump head
  sw(256, "#2a2620"); // dark: base underside and broken nozzle
  sw(384, "#b9b09a"); // nozzle
  // dirt on the cap swatches
  g.globalAlpha = 0.3;
  g.fillStyle = "#6a5a3a";
  for (let i = 0; i < 10; i++) g.fillRect(rnd() * 250, 430 + rnd() * 80, 20 + rnd() * 30, 4 + rnd() * 8);
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function mulberry(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// UV points for the part swatches
const SW = { collar: [0.1, 0.08], head: [0.35, 0.08], dark: [0.6, 0.08], nozzle: [0.85, 0.08] };

// Lathe around Y. pts: [r, y]; bands between consecutive pts. r = 0 makes a fan.
// uvFn(r, y, u) -> [u, v]; each band owns its vertices so edges stay crisp.
function lathe(pts, uvFn, nSides = SIDES, flip = false) {
  const pos = [], nor = [], uv = [], idx = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [r0, y0] = pts[i], [r1, y1] = pts[i + 1];
    let nr = y1 - y0, ny = -(r1 - r0); // outward normal in (r, y)
    const l = Math.hypot(nr, ny) || 1; nr /= l; ny /= l;
    if (flip) { nr = -nr; ny = -ny; }
    const base = pos.length / 3;
    for (let s = 0; s <= nSides; s++) {
      const u = s / nSides, th = (u - 0.5) * Math.PI * 2;
      const sn = Math.sin(th), cs = Math.cos(th);
      for (const [r, y] of [[r0, y0], [r1, y1]]) {
        pos.push(r * sn, y, r * cs);
        nor.push(nr * sn, ny, nr * cs);
        uv.push(...uvFn(r, y, u));
      }
    }
    for (let s = 0; s < nSides; s++) {
      const a = base + s * 2, b = a + 1, c = a + 2, d = a + 3;
      if (r0 > 1e-9) idx.push(a, c, b);     // lower tri
      if (r1 > 1e-9) idx.push(b, c, d);     // upper tri
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

export default function make() {
  const tex = makeTexture();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0 });
  const group = new THREE.Group();

  // body: label strip UVs
  const bodyUV = (r, y, u) => [u, Math.max(0.2, 1 - (TOP - y) * PX_PER_M / 512)];
  const flat = (k) => (r, y, u) => SW[k];

  const body = lathe(
    [[0, 0], [0.031, 0], [0.035, 0.005], [0.035, 0.130], [0.031, 0.141], [0.0185, 0.152]],
    (r, y, u) => (y < 0.0001 ? SW.dark : bodyUV(r, y, u))
  );
  // collar (the locking ring), wider than the neck
  const collar = lathe(
    [[0.0185, 0.152], [0.0225, 0.156], [0.0225, 0.172], [0.0125, 0.174]],
    flat("collar")
  );
  // locked pump head: short stem, a flared head, flat top
  const head = lathe(
    [[0.008, 0.174], [0.008, 0.183], [0.0175, 0.187], [0.0158, 0.22], [0.0, 0.22]],
    flat("head")
  );
  // snapped nozzle stub: 6-sided tube from the head out to +X, end torn at a slant
  const nz = new THREE.BufferGeometry();
  {
    const N = 6, rr = 0.0058, cy = 0.2;
    const pos = [], nor = [], uvs = [], idx = [];
    for (let s = 0; s < N; s++) {
      const a = (s / N) * Math.PI * 2;
      const yy = Math.sin(a) * rr, zz = Math.cos(a) * rr;
      const endX = 0.0345 - (zz > 0 ? 0.004 : 0) - (yy > 0.002 ? 0.002 : 0); // ragged break
      pos.push(0.014, cy + yy, zz, endX, cy + yy, zz);
      nor.push(0, Math.sin(a), Math.cos(a), 0, Math.sin(a), Math.cos(a));
      uvs.push(...SW.nozzle, ...SW.nozzle);
    }
    for (let s = 0; s < N; s++) {
      const n = (s + 1) % N;
      const a = s * 2, b = a + 1, c = n * 2, d = c + 1;
      idx.push(a, d, b, a, c, d);
    }
    // broken end: dark, a fan to the open hole
    const baseEnd = pos.length / 3;
    const ends = [];
    for (let s = 0; s < N; s++) ends.push([pos[(s * 2 + 1) * 3], pos[(s * 2 + 1) * 3 + 1], pos[(s * 2 + 1) * 3 + 2]]);
    for (const e of ends) { pos.push(...e); nor.push(1, 0, 0); uvs.push(...SW.dark); }
    pos.push(0.033, cy, 0); nor.push(1, 0, 0); uvs.push(...SW.dark);
    for (let s = 0; s < N; s++) idx.push(baseEnd + s, baseEnd + N, baseEnd + ((s + 1) % N));
    nz.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    nz.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    nz.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    nz.setIndex(idx);
  }

  for (const g of [body, collar, head, nz]) {
    const m = new THREE.Mesh(g, mat);
    m.side = THREE.FrontSide;
    group.add(m);
  }
  // nozzle triangles may face either way after the ragged break: show both sides
  mat.side = THREE.DoubleSide;
  return group;
}
