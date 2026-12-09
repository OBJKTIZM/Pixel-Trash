import * as THREE from "three";

// Juice pouch, empty, lying flat and crumpled, printed side up, its straw poked through.
// Units: metres. Y up, origin on the ground under the middle, front faces +Z.
// It lies along X: the pouch's base is at -X, its top (with the straw hole) at +X.

const MM = 0.001;
const L = 158; // pouch length, base to top, mm
const W = 105; // pouch width, mm

// grid, base (0) to top (L) and across (0..W)
const XS = [0, 8, 28, 56, 84, 108, 128, 148, 158];
const ZS = [0, 6, 28, 52.5, 77, 99, 105];

// how far the back layer is lifted off the ground by crumpling (mm), [x index][z index]
const LIFT = [
  [0, 1, 2, 1, 3, 2, 0],
  [1, 2, 4, 3, 5, 3, 1],
  [2, 3, 8, 10, 6, 3, 2],
  [1, 4, 8, 6, 10, 6, 2],
  [2, 6, 4, 14, 6, 3, 1],
  [3, 6, 9, 8, 5, 4, 2],
  [2, 4, 7, 6, 8, 5, 3],
  [3, 5, 6, 10, 6, 3, 1],
  [1, 3, 4, 5, 3, 2, 0],
];
// gap between the two layers (mm): 0 along the sealed edge, fuller at the base gusset
const GAP = [
  [0, 0, 0, 0, 0, 0, 0],
  [0, 1, 1, 1, 1, 1, 0],
  [0, 1, 6, 7, 6, 1, 0],
  [0, 1, 3, 3, 2, 1, 0],
  [0, 1, 2, 3, 2, 1, 0],
  [0, 1, 3, 2, 2, 1, 0],
  [0, 1, 2, 3, 2, 1, 0],
  [0, 1, 1, 1, 1, 1, 0],
  [0, 0, 0, 0, 0, 0, 0],
];
// the outline is not square: edge vertices slide in the plane (mm)
const DX = { // along the top edge (i = 8) and base edge (i = 0), by z index
  8: [-3, -1, 0, 1, 0, -4, -13],
  0: [2, 0, -1, 0, 1, 0, 3],
};
const DZ = { // along the side edges (j = 0, j = 6), by x index
  0: [3, 1, -2, -3, -1, 0, 2, 3, 4],
  6: [-2, 0, 2, 3, 1, -1, -2, -4, -9],
};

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

function makeCanvas(w, h) {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }
  return new OffscreenCanvas(w, h);
}

// ---------------------------------------------------------------- texture
// Atlas 512 x 512. Front art (portrait 252 x 384, 2.4 px/mm, top of the pouch up)
// is turned a quarter and laid at the top left; the back art below it.
const PW = 252;
const PH = 384;
const PX = PW / W; // px per mm across
const PY = PH / L; // px per mm along

function drawFin(ctx, y0, y1, vertical, rand) {
  // silver crimped seal
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, "#d8dce0");
  g.addColorStop(0.5, "#aeb3b9");
  g.addColorStop(1, "#cfd3d8");
  ctx.fillStyle = g;
  ctx.fillRect(0, y0, PW, y1 - y0);
  ctx.strokeStyle = "rgba(60,64,72,0.45)";
  ctx.lineWidth = 1;
  for (let y = y0 + 2; y < y1; y += 3) {
    ctx.beginPath();
    ctx.moveTo(0, y + rand() * 0.6);
    ctx.lineTo(PW, y + rand() * 0.6);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  for (let y = y0 + 3.5; y < y1; y += 3) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(PW, y);
    ctx.stroke();
  }
}

function drawFront(ctx) {
  const rand = rng(11);
  // base silver film
  ctx.fillStyle = "#b9bec4";
  ctx.fillRect(0, 0, PW, PH);

  // printed body
  const bx0 = 6 * PX, bx1 = PW - 6 * PX;
  const by0 = 10 * PY, by1 = PH - 8 * PY;
  const g = ctx.createLinearGradient(0, by0, 0, by1);
  g.addColorStop(0, "#3d1659");
  g.addColorStop(0.55, "#7d1f6b");
  g.addColorStop(1, "#c4264f");
  ctx.fillStyle = g;
  ctx.fillRect(bx0, by0, bx1 - bx0, by1 - by0);

  // light rays from lower centre
  ctx.save();
  ctx.beginPath();
  ctx.rect(bx0, by0, bx1 - bx0, by1 - by0);
  ctx.clip();
  ctx.translate(PW / 2, 300);
  for (let i = 0; i < 14; i++) {
    ctx.rotate((Math.PI * 2) / 14);
    ctx.fillStyle = i % 2 ? "rgba(255,170,90,0.10)" : "rgba(255,90,140,0.08)";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-30, -400);
    ctx.lineTo(30, -400);
    ctx.fill();
  }
  ctx.restore();

  // wave band with the name
  ctx.save();
  ctx.beginPath();
  ctx.rect(bx0, by0, bx1 - bx0, by1 - by0);
  ctx.clip();
  ctx.fillStyle = "#fff4e0";
  ctx.beginPath();
  ctx.moveTo(0, 150);
  for (let x = 0; x <= PW; x += 8) ctx.lineTo(x, 148 + Math.sin(x / 26) * 7);
  for (let x = PW; x >= 0; x -= 8) ctx.lineTo(x, 238 + Math.sin(x / 30 + 1.2) * 7);
  ctx.fill();
  ctx.fillStyle = "#ffb03a";
  ctx.beginPath();
  ctx.moveTo(0, 240);
  for (let x = 0; x <= PW; x += 8) ctx.lineTo(x, 241 + Math.sin(x / 30 + 1.2) * 7);
  for (let x = PW; x >= 0; x -= 8) ctx.lineTo(x, 250 + Math.sin(x / 30 + 1.2) * 7);
  ctx.fill();
  ctx.restore();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#6a1553";
  ctx.font = "italic 900 52px Arial Black, Impact, sans-serif";
  ctx.fillText("BERRY", PW / 2, 178);
  ctx.fillStyle = "#c4264f";
  ctx.font = "italic 900 50px Arial Black, Impact, sans-serif";
  ctx.fillText("BOP", PW / 2, 220);
  ctx.fillStyle = "#ffe9b0";
  ctx.font = "bold 15px Arial, sans-serif";
  ctx.fillText("WILD BERRY JUICE DRINK", PW / 2, 124);

  // berry cluster
  const berries = [
    [96, 300, 24], [136, 308, 26], [172, 296, 22], [118, 276, 21],
    [156, 270, 19], [78, 272, 17], [192, 266, 15],
  ];
  for (const [bx, by, r] of berries) {
    const bg = ctx.createRadialGradient(bx - r * 0.35, by - r * 0.4, r * 0.1, bx, by, r);
    bg.addColorStop(0, "#9a8cff");
    bg.addColorStop(0.5, "#3b2a9a");
    bg.addColorStop(1, "#1a1050");
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.beginPath();
    ctx.arc(bx - r * 0.4, by - r * 0.45, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#12083a";
    ctx.beginPath();
    ctx.arc(bx + r * 0.05, by + r * 0.5, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  // leaves
  ctx.fillStyle = "#58b24a";
  for (const [lx, ly, a] of [[112, 252, -0.7], [140, 250, 0.5], [166, 246, 0.9]]) {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(0, -10, 8, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // drops
  ctx.fillStyle = "#ffdca0";
  for (const [dx, dy, s] of [[40, 90, 9], [210, 100, 7], [48, 330, 8], [208, 336, 6]]) {
    ctx.beginPath();
    ctx.moveTo(dx, dy - s * 1.6);
    ctx.quadraticCurveTo(dx + s * 1.2, dy, dx, dy + s * 0.8);
    ctx.quadraticCurveTo(dx - s * 1.2, dy, dx, dy - s * 1.6);
    ctx.fill();
  }

  // straw hole target near the top (pouch x = 128 from base)
  const hy = (L - 128) * PY;
  ctx.strokeStyle = "#ffe9b0";
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.arc(PW / 2, hy, 20, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#c9cdd2";
  ctx.beginPath();
  ctx.arc(PW / 2, hy, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffe9b0";
  ctx.font = "bold 10px Arial, sans-serif";
  ctx.fillText("STRAW HERE", PW / 2, hy - 30);

  // small print
  ctx.fillStyle = "#ffe9b0";
  ctx.font = "bold 11px Arial, sans-serif";
  ctx.fillText("6 FL OZ  (177 mL)", PW / 2, 352);

  // side seals: vertical crimp
  ctx.fillStyle = "#b4b9bf";
  ctx.fillRect(0, 0, 6 * PX, PH);
  ctx.fillRect(PW - 6 * PX, 0, 6 * PX, PH);
  ctx.strokeStyle = "rgba(70,74,82,0.45)";
  ctx.lineWidth = 1;
  for (let x = 2; x < 6 * PX; x += 3) {
    for (const ox of [0, PW - 6 * PX]) {
      ctx.beginPath();
      ctx.moveTo(ox + x, 0);
      ctx.lineTo(ox + x, PH);
      ctx.stroke();
    }
  }
  // top and base fins
  drawFin(ctx, 0, 10 * PY, false, rand);
  drawFin(ctx, PH - 8 * PY, PH, false, rand);
  // tear notch in top fin
  ctx.fillStyle = "#6a6e75";
  ctx.beginPath();
  ctx.moveTo(PW - 6 * PX - 6, 0);
  ctx.lineTo(PW - 6 * PX + 4, 0);
  ctx.lineTo(PW - 6 * PX - 1, 10);
  ctx.fill();

  // gusset fold lines near the base
  ctx.strokeStyle = "rgba(255,230,200,0.55)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(10, PH - 28 * PY);
  ctx.lineTo(PW / 2, PH - 8 * PY - 14);
  ctx.lineTo(PW - 10, PH - 28 * PY);
  ctx.stroke();

  weather(ctx, rand, true);
}

function drawBack(ctx) {
  const rand = rng(23);
  const g = ctx.createLinearGradient(0, 0, PW, PH);
  g.addColorStop(0, "#d4d8dc");
  g.addColorStop(0.5, "#aeb3b9");
  g.addColorStop(1, "#c8ccd1");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, PW, PH);
  // printed bands
  ctx.fillStyle = "#7d1f6b";
  ctx.fillRect(6 * PX, 12 * PY, PW - 12 * PX, 20);
  ctx.fillRect(6 * PX, PH - 22 * PY, PW - 12 * PX, 14);
  ctx.fillStyle = "#fff4e0";
  ctx.font = "bold 14px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("BERRY BOP", PW / 2, 12 * PY + 10);
  // nutrition-ish block
  ctx.fillStyle = "rgba(245,245,245,0.85)";
  ctx.fillRect(34, 120, 90, 120);
  ctx.fillStyle = "#333";
  for (let y = 128; y < 236; y += 7) ctx.fillRect(38, y, 30 + rand() * 50, 2.5);
  // barcode
  ctx.fillStyle = "#f4f4f4";
  ctx.fillRect(140, 250, 80, 62);
  ctx.fillStyle = "#111";
  for (let x = 146; x < 214; x += 2 + Math.floor(rand() * 3)) ctx.fillRect(x, 256, 1 + rand() * 1.5, 40);
  ctx.font = "8px Arial, sans-serif";
  ctx.fillStyle = "#111";
  ctx.fillText("0 00000 00000 0", 180, 304);
  // little scribbled text
  ctx.fillStyle = "rgba(40,40,50,0.7)";
  for (let y = 130; y < 220; y += 8) ctx.fillRect(140, y, 40 + rand() * 40, 2);
  drawFin(ctx, 0, 10 * PY, false, rand);
  drawFin(ctx, PH - 8 * PY, PH, false, rand);
  weather(ctx, rand, false);
}

function weather(ctx, rand, front) {
  // creases: pale and dark pairs
  for (let i = 0; i < 16; i++) {
    const x = rand() * PW, y = rand() * PH;
    const a = rand() * Math.PI, len = 30 + rand() * 90;
    const dx = Math.cos(a) * len, dy = Math.sin(a) * len;
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dx, y + dy);
    ctx.stroke();
    ctx.strokeStyle = "rgba(20,10,30,0.35)";
    ctx.beginPath();
    ctx.moveTo(x + 1.5, y + 1.5);
    ctx.lineTo(x + dx + 1.5, y + dy + 1.5);
    ctx.stroke();
  }
  // scuffs where ink wore off to silver
  if (front) {
    ctx.fillStyle = "rgba(180,185,191,0.55)";
    for (const [cx, cy, r] of [[30, 140, 9], [226, 300, 11], [40, 360, 8], [200, 56, 7], [20, 250, 6]]) {
      ctx.beginPath();
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * Math.PI * 2;
        const rr = r * (0.55 + rand() * 0.7);
        ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
      }
      ctx.fill();
    }
  }
  // scratches
  ctx.strokeStyle = "rgba(235,235,240,0.5)";
  ctx.lineWidth = 0.8;
  for (let i = 0; i < 30; i++) {
    const x = rand() * PW, y = rand() * PH, a = rand() * Math.PI * 2, len = 6 + rand() * 24;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }
  // dirt and stains
  for (let i = 0; i < 14; i++) {
    const x = rand() * PW, y = rand() * PH, r = 8 + rand() * 26;
    const sg = ctx.createRadialGradient(x, y, 0, x, y, r);
    sg.addColorStop(0, "rgba(70,50,28,0.30)");
    sg.addColorStop(1, "rgba(70,50,28,0)");
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "rgba(60,48,34,0.12)";
  ctx.fillRect(0, 0, PW, PH);
}

function makeTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#808488";
  ctx.fillRect(0, 0, 512, 512);

  for (const [oy, fn] of [[0, drawFront], [256, drawBack]]) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, oy, 384, 252);
    ctx.clip();
    ctx.translate(384, oy);
    ctx.rotate(Math.PI / 2);
    fn(ctx);
    ctx.restore();
  }
  // dark patch for the torn hole
  ctx.fillStyle = "#4a4a52";
  ctx.fillRect(400, 0, 112, 60);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------------------------------------------------------------- geometry
function uvFront(x, z) {
  return [(x / L * 384) / 512, 1 - (z / W * 252) / 512];
}
function uvBack(x, z) {
  return [(x / L * 384) / 512, 1 - (256 + (1 - z / W) * 252) / 512];
}

function buildSurfaces() {
  const nI = XS.length, nJ = ZS.length;
  const front = [], back = [], fUV = [], bUV = [];
  const pos = (i, j) => {
    let x = XS[i], z = ZS[j];
    if ((i === 8 || i === 0) && DX[i]) x += DX[i][j];
    if ((j === 0 || j === 6) && DZ[j]) z += DZ[j][i];
    if (i === 8 && j === 6) z -= 7; // folded corner
    if (i === 8 && j === 6) x += 0;
    const yb = LIFT[i][j];
    return { x, z, yb, yf: yb + GAP[i][j] };
  };
  const grid = [];
  for (let i = 0; i < nI; i++) {
    grid.push([]);
    for (let j = 0; j < nJ; j++) grid[i].push(pos(i, j));
  }
  // the folded corner stands up a little
  grid[8][6].yb += 5; grid[8][6].yf += 5;
  grid[7][6].yb += 2; grid[7][6].yf += 2;

  for (let i = 0; i < nI; i++) {
    for (let j = 0; j < nJ; j++) {
      const p = grid[i][j];
      front.push(p.x, p.yf, p.z);
      back.push(p.x, p.yb, p.z);
      fUV.push(...uvFront(XS[i], ZS[j]));
      bUV.push(...uvBack(XS[i], ZS[j]));
    }
  }
  const fi = [], bi = [];
  const id = (i, j) => i * nJ + j;
  for (let i = 0; i < nI - 1; i++) {
    for (let j = 0; j < nJ - 1; j++) {
      const a = id(i, j), b = id(i + 1, j), c = id(i + 1, j + 1), d = id(i, j + 1);
      if ((i + j) % 2 === 0) {
        fi.push(a, d, b, b, d, c);
        bi.push(a, b, d, b, c, d);
      } else {
        fi.push(a, d, c, a, c, b);
        bi.push(a, c, d, a, b, c);
      }
    }
  }
  const mk = (p, uv, idx) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return g;
  };
  return { front: mk(front, fUV, fi), back: mk(back, bUV, bi), grid };
}

function tube(points, radii, sides) {
  // rings at each point, perpendicular to the local direction
  const pos = [], idx = [];
  const up = new THREE.Vector3(0, 1, 0);
  for (let k = 0; k < points.length; k++) {
    const dir = new THREE.Vector3();
    if (k > 0) dir.add(points[k].clone().sub(points[k - 1]).normalize());
    if (k < points.length - 1) dir.add(points[k + 1].clone().sub(points[k]).normalize());
    dir.normalize();
    const u = new THREE.Vector3().crossVectors(dir, up);
    if (u.lengthSq() < 1e-6) u.set(1, 0, 0);
    u.normalize();
    const v = new THREE.Vector3().crossVectors(dir, u).normalize();
    for (let s = 0; s < sides; s++) {
      const a = (s / sides) * Math.PI * 2;
      const p = points[k].clone()
        .addScaledVector(u, Math.cos(a) * radii[k])
        .addScaledVector(v, Math.sin(a) * radii[k]);
      pos.push(p.x, p.y, p.z);
    }
  }
  for (let k = 0; k < points.length - 1; k++) {
    for (let s = 0; s < sides; s++) {
      const a = k * sides + s, b = k * sides + ((s + 1) % sides);
      const c = (k + 1) * sides + s, d = (k + 1) * sides + ((s + 1) % sides);
      idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export default function make() {
  const group = new THREE.Group();
  group.name = "juice pouch";

  const { front, back, grid } = buildSurfaces();

  // straw through the hole (grid i = 6, j = 3)
  const h = grid[6][3];
  const H = new THREE.Vector3(h.x, h.yf, h.z);
  const d1 = new THREE.Vector3(0.38, 1.0, 0.55).normalize();
  const d2 = new THREE.Vector3(0.6, 0.35, 0.72).normalize();
  const P0 = H.clone().addScaledVector(d1, -2.2);
  const P1 = H.clone().addScaledVector(d1, 34);
  const P2 = P1.clone().addScaledVector(d2, 22);
  const straw = tube([P0, P1, P2], [3.0, 3.1, 3.0], 8);

  // torn foil collar around the straw
  const cuv = [];
  const cpos = [], cidx = [];
  {
    const u = new THREE.Vector3().crossVectors(d1, new THREE.Vector3(0, 0, 1)).normalize();
    const v = new THREE.Vector3().crossVectors(d1, u).normalize();
    const ringO = H.clone().addScaledVector(d1, 0.8);
    const ringI = H.clone().addScaledVector(d1, -2.4);
    for (let s = 0; s < 6; s++) {
      const a = (s / 6) * Math.PI * 2;
      const ro = 5.4 + (s % 2) * 1.4;
      const po = ringO.clone().addScaledVector(u, Math.cos(a) * ro).addScaledVector(v, Math.sin(a) * ro);
      cpos.push(po.x, po.y, po.z);
    }
    for (let s = 0; s < 6; s++) {
      const a = (s / 6) * Math.PI * 2;
      const pi = ringI.clone().addScaledVector(u, Math.cos(a) * 3.1).addScaledVector(v, Math.sin(a) * 3.1);
      cpos.push(pi.x, pi.y, pi.z);
    }
    for (let s = 0; s < 6; s++) {
      const n = (s + 1) % 6;
      cidx.push(s, s + 6, n, n, s + 6, n + 6);
    }
    for (let k = 0; k < 12; k++) cuv.push(456 / 512, 1 - 30 / 512);
  }
  const collar = new THREE.BufferGeometry();
  collar.setAttribute("position", new THREE.Float32BufferAttribute(cpos, 3));
  collar.setAttribute("uv", new THREE.Float32BufferAttribute(cuv, 2));
  collar.setIndex(cidx);

  // centre on the box, sit on the ground, convert mm to m
  const all = [front, back, straw, collar];
  const box = new THREE.Box3();
  for (const g of all) {
    g.computeBoundingBox();
    box.union(g.boundingBox);
  }
  const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
  for (const g of all) {
    g.translate(-cx, -box.min.y, -cz);
    g.scale(MM, MM, MM);
  }

  const foil = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    metalness: 0.35,
    roughness: 0.4,
    side: THREE.DoubleSide,
    flatShading: true,
  });
  const plastic = new THREE.MeshStandardMaterial({
    color: 0xc2352c,
    roughness: 0.5,
    metalness: 0.0,
    side: THREE.DoubleSide,
    flatShading: true,
  });

  for (const g of [front, back, collar]) {
    g.computeVertexNormals();
  }
  const f = new THREE.Mesh(front, foil); f.name = "front";
  const b = new THREE.Mesh(back, foil); b.name = "back";
  const c = new THREE.Mesh(collar, foil); c.name = "collar";
  const s = new THREE.Mesh(straw, plastic); s.name = "straw";
  group.add(f, b, c, s);
  return group;
}
