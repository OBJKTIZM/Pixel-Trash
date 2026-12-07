import * as THREE from "three";

// A crushed, faded cola can found in the ruins. 66 mm wide, 122 mm tall.
// Texture layout (512 x 512): the body strip fills canvas rows 212..512,
// the top lid disc sits at (90,100), the bottom disc at (230,100),
// and a plain tab patch at (400,100).

const N = 16; // sides
const H = 0.1185; // top of the lip
const STRIP_TOP = 212; // canvas row of y = H
const STRIP_H = 300; // rows of the strip
const PLAN = 2600; // px per metre on the discs
const LID_C = [90, 100];
const BOT_C = [230, 100];
const TAB_UV = [400 / 512, 1 - 100 / 512];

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

function angDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}

// ---------- texture ----------
function makeTexture() {
  const S = 512;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  const R = rng(7);
  const yOf = (y) => S - (y / H) * STRIP_H; // model height -> canvas row

  g.fillStyle = "#8d9092";
  g.fillRect(0, 0, S, S);

  // --- body strip ---
  const bodyTop = yOf(0.1045);
  const bodyBot = yOf(0.0085);
  // aluminium neck band
  let grad = g.createLinearGradient(0, STRIP_TOP, 0, bodyTop);
  grad.addColorStop(0, "#b4b7b8");
  grad.addColorStop(1, "#8f9395");
  g.fillStyle = grad;
  g.fillRect(0, STRIP_TOP, S, bodyTop - STRIP_TOP);
  // base band
  g.fillStyle = "#8c8f90";
  g.fillRect(0, bodyBot, S, S - bodyBot);

  // painted body: faded red
  grad = g.createLinearGradient(0, bodyTop, 0, bodyBot);
  grad.addColorStop(0, "#a82a22");
  grad.addColorStop(0.5, "#b3342a");
  grad.addColorStop(1, "#8f2a22");
  g.fillStyle = grad;
  g.fillRect(0, bodyTop, S, bodyBot - bodyTop);

  // big white swoosh across the front
  g.save();
  g.beginPath();
  g.rect(0, bodyTop, S, bodyBot - bodyTop);
  g.clip();
  g.fillStyle = "#e6dccb";
  g.beginPath();
  g.moveTo(90, bodyBot - 20);
  g.bezierCurveTo(190, bodyBot - 120, 340, bodyTop + 150, 470, bodyTop + 30);
  g.lineTo(470, bodyTop + 75);
  g.bezierCurveTo(350, bodyTop + 190, 210, bodyBot - 70, 90, bodyBot + 10);
  g.closePath();
  g.fill();
  // dark stripes top and bottom of the label
  g.fillStyle = "#2a1a17";
  g.fillRect(0, bodyTop + 6, S, 7);
  g.fillRect(0, bodyBot - 14, S, 8);
  g.fillStyle = "#d8c9a8";
  g.fillRect(0, bodyTop + 16, S, 3);
  g.fillRect(0, bodyBot - 20, S, 3);

  // brand name, centred on the front (x = 256)
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "italic 900 80px Impact, 'Arial Black', sans-serif";
  g.fillStyle = "#3a0f0c";
  g.fillText("FIZZ", 261, 316);
  g.fillStyle = "#f2ead8";
  g.fillText("FIZZ", 256, 311);
  g.font = "bold 19px Arial, sans-serif";
  g.fillStyle = "#2a1a17";
  g.fillText("ORIGINAL COLA", 256, 382);
  g.font = "bold 16px Arial, sans-serif";
  g.fillStyle = "#f0e4cc";
  g.fillText("355 ml", 256, 408);

  // back details: barcode and recycle panel
  g.fillStyle = "#e9e1d0";
  g.fillRect(410, 300, 80, 62);
  g.fillStyle = "#1c1412";
  for (let x = 416; x < 484; x += 3 + ((x * 7) % 4)) g.fillRect(x, 306, 1 + (x % 3), 42);
  g.font = "bold 9px Arial";
  g.fillStyle = "#1c1412";
  g.fillText("0 12345 67890 5", 450, 355);
  g.fillStyle = "#e9e1d0";
  g.font = "bold 14px Arial";
  g.fillText("RECYCLE ME", 76, 320);
  g.font = "10px Arial";
  g.fillText("NUTRITION", 76, 345);
  for (let i = 0; i < 4; i++) g.fillRect(46, 352 + i * 8, 60 - i * 6, 2);
  g.restore();

  // ridges on the neck
  g.strokeStyle = "rgba(60,64,66,0.45)";
  g.lineWidth = 2;
  for (const y of [STRIP_TOP + 14, STRIP_TOP + 30]) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(S, y);
    g.stroke();
  }

  // --- wear on the strip: scuffs, rust, dirt ---
  const blob = (x, y, r, col, a) => {
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, col.replace("A", a));
    rg.addColorStop(1, col.replace("A", 0));
    g.fillStyle = rg;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  g.save();
  g.beginPath();
  g.rect(0, STRIP_TOP, S, STRIP_H);
  g.clip();
  // grime rising from the base
  grad = g.createLinearGradient(0, S, 0, bodyBot - 70);
  grad.addColorStop(0, "rgba(40,28,18,0.75)");
  grad.addColorStop(1, "rgba(40,28,18,0)");
  g.fillStyle = grad;
  g.fillRect(0, bodyBot - 70, S, S - bodyBot + 70);
  // rust blooms
  for (let i = 0; i < 22; i++) {
    const x = R() * S;
    const y = R() < 0.8 ? bodyBot - R() * 50 : bodyTop + 40 + R() * 40;
    blob(x, y, 12 + R() * 24, "rgba(130,60,20,A)", 0.55);
  }
  // dent site (front-right, row of the middle ring): scraped to bare metal
  const dx = 0.5625 * S, dy = yOf(0.058);
  for (let i = 0; i < 38; i++) {
    const x = dx + (R() - 0.5) * 90;
    const y = dy + (R() - 0.5) * 70;
    g.strokeStyle = R() < 0.7 ? "rgba(190,192,190,0.75)" : "rgba(60,30,20,0.6)";
    g.lineWidth = 1 + R() * 1.6;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (R() - 0.2) * 34, y + (R() - 0.5) * 12);
    g.stroke();
  }
  blob(dx, dy - 22, 46, "rgba(20,8,6,A)", 0.55);
  blob(dx, dy + 30, 30, "rgba(235,200,190,A)", 0.3);
  blob(dx, dy, 30, "rgba(150,150,145,A)", 0.45);
  blob(dx + 6, dy + 10, 18, "rgba(120,55,20,A)", 0.55);
  // long drips of dirt
  for (let i = 0; i < 14; i++) {
    const x = R() * S;
    const y0 = bodyTop + R() * 40;
    g.strokeStyle = "rgba(50,38,28," + (0.12 + R() * 0.15) + ")";
    g.lineWidth = 2 + R() * 4;
    g.beginPath();
    g.moveTo(x, y0);
    g.lineTo(x + (R() - 0.5) * 8, y0 + 40 + R() * 120);
    g.stroke();
  }
  // pitting and speckle
  for (let i = 0; i < 700; i++) {
    const x = R() * S, y = STRIP_TOP + R() * STRIP_H;
    g.fillStyle = R() < 0.5 ? "rgba(30,20,15,0.35)" : "rgba(210,205,190,0.3)";
    g.fillRect(x, y, 1 + R() * 2, 1 + R() * 2);
  }
  // worn edge on the neck band
  g.fillStyle = "rgba(110,60,25,0.5)";
  for (let i = 0; i < 12; i++) g.fillRect(R() * S, STRIP_TOP + R() * 30, 8 + R() * 20, 2 + R() * 3);
  g.restore();

  // --- discs ---
  const disc = (cx, cy) => {
    g.save();
    g.beginPath();
    g.arc(cx, cy, 63, 0, Math.PI * 2);
    g.clip();
    const rg = g.createRadialGradient(cx - 14, cy - 14, 4, cx, cy, 63);
    rg.addColorStop(0, "#b8bbbc");
    rg.addColorStop(1, "#85898b");
    g.fillStyle = rg;
    g.fillRect(cx - 64, cy - 64, 128, 128);
    return () => g.restore();
  };

  // lid
  let done = disc(LID_C[0], LID_C[1]);
  g.strokeStyle = "rgba(60,64,66,0.55)";
  g.lineWidth = 2;
  for (const r of [60, 50, 28]) {
    g.beginPath();
    g.arc(LID_C[0], LID_C[1], r, 0, Math.PI * 2);
    g.stroke();
  }
  // drink opening (toward -Z, i.e. up the canvas), dark and rimmed
  g.fillStyle = "#2b2420";
  g.beginPath();
  g.ellipse(LID_C[0], LID_C[1] - 30, 14, 11, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "rgba(210,212,210,0.8)";
  g.lineWidth = 2;
  g.stroke();
  // rivet
  g.fillStyle = "#6d7173";
  g.beginPath();
  g.arc(LID_C[0], LID_C[1], 5, 0, Math.PI * 2);
  g.fill();
  // grime and rust at the rim
  for (let i = 0; i < 10; i++) {
    const a = R() * Math.PI * 2;
    blob(LID_C[0] + Math.cos(a) * 52, LID_C[1] + Math.sin(a) * 52, 12 + R() * 10, "rgba(120,58,22,A)", 0.55);
  }
  blob(LID_C[0] + 20, LID_C[1] + 22, 30, "rgba(40,30,20,A)", 0.3);
  done();

  // bottom
  done = disc(BOT_C[0], BOT_C[1]);
  g.strokeStyle = "rgba(60,64,66,0.5)";
  g.lineWidth = 2;
  for (const r of [56, 40, 22, 8]) {
    g.beginPath();
    g.arc(BOT_C[0], BOT_C[1], r, 0, Math.PI * 2);
    g.stroke();
  }
  blob(BOT_C[0], BOT_C[1], 64, "rgba(60,40,25,A)", 0.45);
  for (let i = 0; i < 14; i++) {
    const a = R() * Math.PI * 2;
    blob(BOT_C[0] + Math.cos(a) * 48, BOT_C[1] + Math.sin(a) * 48, 10 + R() * 10, "rgba(130,60,20,A)", 0.7);
  }
  g.fillStyle = "#3c3a38";
  g.font = "bold 11px Arial";
  g.textAlign = "center";
  g.fillText("12", BOT_C[0] + 24, BOT_C[1] + 6);
  done();

  // tab patch: bare aluminium, a little tarnished
  g.fillStyle = "#a6a9aa";
  g.fillRect(380, 80, 40, 40);
  blob(400, 100, 22, "rgba(110,70,40,A)", 0.4);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

// ---------- geometry ----------
function makeCanGeometry() {
  const pos = [];
  const uv = [];
  const idx = [];
  const rings = []; // {start} of each ring (N+1 vertices)

  const leanX = (y) => 0.006 * Math.pow(y / H, 2);

  // dent shape per ring: [angle of dent centre, depth, width]
  const dents = {
    mid: [[0.393, 0.5, 0.45, 0.012], [-2.35, 0.08, 0.5, 0.002]],
    low: [[0.393, 0.12, 0.6, 0.004]],
    high: [[0.393, 0.2, 0.6, 0.006], [-2.35, 0.1, 0.55, 0.0]],
  };

  // returns [radius, height drop]
  function radius(r, th, list, oval = 0) {
    let k = 1, dy = 0;
    if (list)
      for (const [a, d, w, drop] of list) {
        const e = Math.exp(-Math.pow(angDiff(th, a) / w, 2));
        k -= d * e;
        dy += drop * e;
      }
    k *= 1 + oval * Math.cos(2 * th + 0.9);
    return [r * k, dy];
  }

  // strip ring: wraps with u, v from height
  function stripRing(r, y, list, shiftX = 0, oval = 0) {
    const start = pos.length / 3;
    for (let j = 0; j <= N; j++) {
      const th = 2 * Math.PI * (j / N - 0.5);
      const [rr, dy] = radius(r, th, list, oval);
      pos.push(rr * Math.sin(th) + leanX(y) + shiftX, y - dy, rr * Math.cos(th));
      uv.push(j / N, ((y / H) * STRIP_H) / 512);
    }
    rings.push(start);
    return start;
  }
  // planar ring on a disc
  function discRing(r, y, c, oval = 0) {
    const start = pos.length / 3;
    for (let j = 0; j <= N; j++) {
      const th = 2 * Math.PI * (j / N - 0.5);
      const rr = r * (1 + oval * Math.cos(2 * th + 0.9));
      const x = rr * Math.sin(th), z = rr * Math.cos(th);
      pos.push(x + leanX(y), y, z);
      uv.push((c[0] + x * PLAN) / 512, 1 - (c[1] + z * PLAN) / 512);
    }
    rings.push(start);
    return start;
  }
  function discCenter(y, c) {
    const i = pos.length / 3;
    pos.push(leanX(y), y, 0);
    uv.push(c[0] / 512, 1 - c[1] / 512);
    return i;
  }
  function band(a, b) {
    for (let j = 0; j < N; j++) {
      idx.push(a + j, a + j + 1, b + j, a + j + 1, b + j + 1, b + j);
    }
  }
  function fanUp(c, p) {
    for (let j = 0; j < N; j++) idx.push(c, p + j, p + j + 1);
  }
  function fanDown(c, p) {
    for (let j = 0; j < N; j++) idx.push(c, p + j + 1, p + j);
  }

  // bottom: domed base seen from below
  const bc = discCenter(0.0085, BOT_C);
  const bf = discRing(0.0265, 0.0, BOT_C);
  fanDown(bc, bf);

  // side wall, bottom to top
  // rings are [radius, height, dents, shiftX, oval, hard]; a hard ring is made
  // twice (same place) so the bands either side of it shade as a crease
  const spec = [
    [0.0265, 0.0, null, 0, 0, false],
    [0.0315, 0.008, dents.low, 0, 0, true],
    [0.033, 0.058, dents.mid, 0.0012, 0, true],
    [0.033, 0.1, dents.high, 0, 0, true],
    [0.0295, 0.108, null, 0, 0.02, false],
    [0.0262, 0.1145, null, 0, 0.05, true],
    [0.0272, 0.1185, null, 0, 0.07, true],
    [0.0235, 0.1135, null, 0, 0.07, false],
  ];
  let prev = null;
  for (const [r, y, d, sx, ov, hard] of spec) {
    const lo = stripRing(r, y, d, sx, ov);
    const hi = hard ? stripRing(r, y, d, sx, ov) : lo;
    if (prev !== null) band(prev, lo);
    prev = hi;
  }

  // lid floor
  const lf = discRing(0.0235, 0.1135, LID_C, 0.07);
  const lc = discCenter(0.1135, LID_C);
  fanUp(lc, lf);

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();

  // close the shading seam: average first and last vertex of every ring
  const n = g.getAttribute("normal");
  for (const s of rings) {
    const a = s, b = s + N;
    const v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z);
    n.setXYZ(b, v.x, v.y, v.z);
  }
  return g;
}

// the pull tab: a flat shape lying on the lid, ring end toward the front (+Z)
function makeTabGeometry() {
  const sh = new THREE.Shape();
  const pts = [
    [-0.004, -0.0165], [0.004, -0.0165], [0.0085, -0.0115], [0.0085, -0.005],
    [0.0035, 0.0], [0.0035, 0.012], [-0.0035, 0.012], [-0.0035, 0.0],
    [-0.0085, -0.005], [-0.0085, -0.0115],
  ];
  sh.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
  sh.closePath();
  const hole = new THREE.Path();
  const hc = [0, -0.0105], hr = 0.0042;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const x = hc[0] + Math.cos(a) * hr, y = hc[1] + Math.sin(a) * hr * 0.9;
    if (i === 0) hole.moveTo(x, y);
    else hole.lineTo(x, y);
  }
  hole.closePath();
  sh.holes.push(hole);
  const g = new THREE.ShapeGeometry(sh);
  g.rotateX(-Math.PI / 2); // shape y -> -z, normal up
  const p = g.getAttribute("position");
  const lean = 0.006 * Math.pow(0.1139 / H, 2);
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + lean, 0.1143 + 0.0009 * (p.getZ(i) > 0 ? 1.0 : 0.6), p.getZ(i));
  const uv = g.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setXY(i, TAB_UV[0], TAB_UV[1]);
  g.computeVertexNormals();
  // ShapeGeometry has its normals flipped after the rotation if needed; ensure upward
  const nrm = g.getAttribute("normal");
  if (nrm.getY(0) < 0) {
    const ix = g.getIndex();
    if (ix) {
      for (let i = 0; i < ix.count; i += 3) {
        const t = ix.getX(i + 1);
        ix.setX(i + 1, ix.getX(i + 2));
        ix.setX(i + 2, t);
      }
    }
    g.computeVertexNormals();
  }
  return g;
}

export default function make() {
  const group = new THREE.Group();
  group.name = "drink-can";
  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    roughness: 0.55,
    metalness: 0.4,
    side: THREE.DoubleSide,
  });
  const can = new THREE.Mesh(makeCanGeometry(), mat);
  can.name = "can";
  const tab = new THREE.Mesh(makeTabGeometry(), mat);
  tab.name = "pull-tab";
  group.add(can, tab);
  return group;
}
