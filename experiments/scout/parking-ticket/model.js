import * as THREE from "three";

// Parking fine in its plastic-look envelope, 200 x 100 mm, lying along X.
// Atlas 512 x 512: front (rows 0-223), back (224-447), flap outer and inner (448-511).

const L = 0.2, W = 0.1;              // metres
const SX = 512 / 200, SY = 224 / 100; // texture px per mm on the two big faces
const HAIR = 0.00005;                 // gap between the two faces of the paper

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(x, y) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let u = x - xi, v = y - yi;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// How far in (mm) the torn end reaches, t = mm from the far (-Z) edge.
function tearDepth(t) {
  return 2.5 + 13 * (1 - smooth(8, 72, t))
    + (noise(t / 9, 3.1) - 0.5) * 6
    + (noise(t / 2.6, 7.7) - 0.5) * 2.6
    + (noise(t / 0.9, 1.3) - 0.5) * 1.2;
}

// ---------- painting helpers (all in mm) ----------

function dab(g, x, y, r, rgb, a) {
  const grad = g.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, `rgba(${rgb},${a})`);
  grad.addColorStop(0.5, `rgba(${rgb},${a * 0.65})`);
  grad.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grad;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

function text(g, s, x, y, size, width, color, weight = "bold") {
  g.save();
  g.font = `${weight} 40px "Helvetica Neue", Helvetica, Arial, sans-serif`;
  const natural = g.measureText(s).width;
  const k = size / 40;
  const kx = width ? width / natural : k;
  g.translate(x, y);
  g.scale(kx, k);
  g.fillStyle = color;
  g.fillText(s, 0, 0);
  g.restore();
}

// small grey body text: word-sized strokes of uneven length
function fineLines(g, r, x, y, w, rows, pitch, color) {
  g.fillStyle = color;
  for (let i = 0; i < rows; i++) {
    let cx = x;
    const end = x + (i === rows - 1 ? w * (0.35 + r() * 0.3) : w * (0.88 + r() * 0.12));
    while (cx < end - 2) {
      const word = Math.min(1.6 + r() * 6, end - cx);
      g.fillRect(cx, y + i * pitch, word, 0.9);
      cx += word + 1.1;
    }
  }
}

// ballpoint capitals and figures, each in a 1 x 1 box
const GLYPHS = {
  K: [[[0.08, 0], [0.04, 1]], [[0.9, 0.02], [0.1, 0.58], [0.95, 1]]],
  X: [[[0.05, 0.02], [0.92, 1]], [[0.95, 0], [0.02, 0.98]]],
  R: [[[0.08, 1], [0.1, 0.02], [0.7, 0], [0.9, 0.24], [0.7, 0.48], [0.1, 0.52]], [[0.4, 0.52], [0.95, 1]]],
  P: [[[0.08, 1], [0.1, 0.02], [0.75, 0], [0.95, 0.26], [0.7, 0.52], [0.1, 0.56]]],
  M: [[[0.02, 1], [0.12, 0], [0.5, 0.62], [0.88, 0.02], [0.98, 1]]],
  "4": [[[0.68, 0], [0.02, 0.68], [0.98, 0.66]], [[0.72, 0.32], [0.68, 1]]],
  "8": [[[0.55, 0.47], [0.15, 0.24], [0.5, 0], [0.85, 0.2], [0.55, 0.47], [0.1, 0.76], [0.45, 1], [0.9, 0.78], [0.55, 0.47]]],
  "2": [[[0.1, 0.22], [0.5, 0], [0.88, 0.18], [0.76, 0.46], [0.08, 0.98], [0.95, 0.95]]],
  "7": [[[0.05, 0.04], [0.94, 0], [0.38, 1]]],
  "1": [[[0.25, 0.22], [0.62, 0], [0.55, 1]]],
  ":": [[[0.45, 0.3], [0.5, 0.36]], [[0.4, 0.78], [0.45, 0.84]]],
};

function handwrite(g, r, s, x, base, h, color) {
  g.strokeStyle = color;
  g.lineCap = "round";
  g.lineJoin = "round";
  for (const ch of s) {
    if (ch === " ") { x += h * 0.42; continue; }
    const w = ch === ":" ? h * 0.24 : ch === "1" ? h * 0.38 : h * 0.6;
    const lift = (r() - 0.5) * 0.7;
    for (const stroke of GLYPHS[ch]) {
      const pts = stroke.map(([u, v]) => {
        const px = u + (r() - 0.5) * 0.08, py = v + (r() - 0.5) * 0.05;
        return [x + px * w + (1 - py) * h * 0.18, base - h + py * h + lift];
      });
      g.lineWidth = 0.85 + r() * 0.25;
      g.beginPath();
      g.moveTo(...pts[0]);
      const rounded = "8R2P".includes(ch) && pts.length > 3;
      for (let i = 1; i < pts.length; i++) {
        if (rounded && i < pts.length - 1) {
          const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
          g.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
        } else g.lineTo(...pts[i]);
      }
      g.stroke();
    }
    x += w + h * 0.17;
  }
}

// ---------- the two faces ----------

const BASE = "#ae9a66";
const INK = "rgba(33,29,24,0.92)";
const GREY = "rgba(70,62,46,0.55)";
const PEN = "rgba(34,40,78,0.9)";

function paintFront(g) {
  const r = rng(11);
  g.fillStyle = BASE;
  g.fillRect(0, 0, 200, 100);

  text(g, "CITY PARKING AUTHORITY", 23, 12.5, 4.6, 0, INK);
  text(g, "No. 482 0731", 128, 12.5, 4.6, 29, "rgba(104,46,34,0.85)");
  text(g, "VIOLATION", 22, 34, 25, 135, INK, "900");
  g.fillStyle = INK;
  g.fillRect(22, 38, 135, 1.5);

  const boxes = ["EXPIRED METER", "NO STANDING ZONE", "BLOCKED DRIVEWAY", "OVER TIME LIMIT"];
  boxes.forEach((label, i) => {
    const y = 44.5 + i * 9;
    g.strokeStyle = INK;
    g.lineWidth = 0.7;
    g.strokeRect(22, y, 5.6, 5.6);
    text(g, label, 30.5, y + 4.7, 4.9, 0, INK);
  });
  // ticks, by hand, running past the boxes
  g.strokeStyle = PEN;
  g.lineCap = "round";
  g.lineJoin = "round";
  g.lineWidth = 1.4;
  for (const i of [0, 3]) {
    const y = 44.5 + i * 9;
    g.beginPath();
    g.moveTo(22.6, y + 2.8);
    g.quadraticCurveTo(24, y + 3.6, 24.8, y + 5);
    g.quadraticCurveTo(27, y + 0.4, 31, y - 1.8);
    g.stroke();
  }

  text(g, "PLATE NO.", 89, 45.5, 3.8, 0, INK);
  g.fillStyle = INK;
  g.fillRect(89, 60.5, 68, 0.6);
  handwrite(g, r, "KXR 4827", 95, 58.8, 11, PEN);
  text(g, "TIME", 89, 66, 3.8, 0, INK);
  g.fillStyle = INK;
  g.fillRect(89, 77.5, 68, 0.6);
  handwrite(g, r, "4:17 PM", 103, 76, 10, PEN);

  g.fillStyle = INK;
  g.fillRect(22, 82, 135, 0.7);
  text(g, "PAY WITHIN 14 DAYS", 22, 91.5, 6, 0, INK);
  fineLines(g, r, 95, 85.8, 62, 3, 3.1, GREY);

  // under the flap: paper kept cleaner, with a ragged line of old gum
  g.fillStyle = "rgba(220,200,130,0.25)";
  g.fillRect(170, 0, 30, 100);
  for (let i = 0; i < 260; i++) {
    const y = r() * 100;
    dab(g, 174 + (noise(y / 8, 4) - 0.5) * 3 + (r() - 0.5) * 4, y, 0.8 + r() * 1.8, "112,92,58", 0.2);
  }

  // wear 1: rain at the torn end. A tide mark with one darker rim...
  const cx = 30, cy = 66;
  for (let i = 0; i < 2600; i++) {
    const a = r() * Math.PI * 2;
    const k = 1 + (noise(Math.cos(a) * 2.2 + 5, Math.sin(a) * 2.2 + 5) - 0.5) * 0.6;
    if (i < 1700) {
      const rim = 1 - Math.abs(r() - r()) * 0.1;
      const strength = 0.03 + 0.14 * smooth(0.35, 0.75, noise(a * 2.4, 9));
      dab(g, cx + Math.cos(a) * 24 * k * rim, cy + Math.sin(a) * 31 * k * rim, 0.6 + r() * 1.3, "104,80,46", strength);
    } else {
      const q = Math.sqrt(r()) * 0.9;
      dab(g, cx + Math.cos(a) * 24 * k * q, cy + Math.sin(a) * 31 * k * q, 3 + r() * 4, "112,94,60", 0.022);
    }
  }
  // ...and ink carried down from the ticks and print
  const runs = [
    [24.5, 49, 25, 1.9, 1], [29, 50, 15, 1.2, 0.7], [37, 61, 24, 1.5, 0.65], [46, 71, 14, 1.1, 0.55],
    [24, 77, 21, 2.0, 1], [33, 33, 17, 1.7, 0.75], [52, 34, 10, 1.3, 0.55], [18, 58, 22, 1.4, 0.4],
  ];
  for (const [x, y, len, w, s] of runs) {
    for (let i = 0; i < 200; i++) {
      const q = i / 200;
      const wx = x + (noise(q * 4, x) - 0.5) * 2.4 - q * 2.2;
      const ww = w * (1 - q * 0.6) * (0.7 + noise(q * 7, y) * 0.7);
      dab(g, wx + (r() - 0.5) * ww, y + q * len, ww, "40,42,70", 0.1 * s * (1 - q * q));
    }
    for (let i = 0; i < 30; i++)
      dab(g, x - 2.2 + (r() - 0.5) * 3, y + len * (0.82 + r() * 0.16), 0.5 + r() * 1.1, "46,44,66", 0.1 * s);
  }
  for (let i = 0; i < 90; i++) // ticks bleeding into the damp paper
    dab(g, 25 + (r() - 0.5) * 9, (i % 2 ? 48 : 75) + (r() - 0.5) * 7, 1.5 + r() * 2.5, "46,52,104", 0.05);

  // wear 2: the wiper's dirty stripe, streaked along its sweep
  for (let i = 0; i < 7600; i++) {
    const q = -0.05 + r() * 1.1;
    const across = r() + r() - 1; // -1..1, denser in the middle
    const half = 15 * (0.72 + noise(q * 3.3, 2) * 0.56);
    const x = 134 - 56 * q + 13 * Math.sin(q * Math.PI) + across * half;
    const y = q * 100 + (r() - 0.5) * 2;
    const strand = smooth(0.3, 0.85, noise(across * 4 + 8, q * 1.2));
    dab(g, x, y, 0.9 + r() * 2.4, "78,66,48", 0.022 + 0.055 * strand);
  }
}

function paintBack(g) {
  const r = rng(29);
  g.fillStyle = BASE;
  g.fillRect(0, 0, 200, 100);
  text(g, "HOW TO PAY OR APPEAL", 56, 17, 7, 0, INK);
  g.fillStyle = INK;
  g.fillRect(56, 21, 132, 0.9);
  text(g, "BY POST", 56, 30, 4, 0, INK);
  fineLines(g, r, 56, 34, 62, 7, 3.4, GREY);
  text(g, "IN PERSON", 126, 30, 4, 0, INK);
  fineLines(g, r, 126, 34, 62, 5, 3.4, GREY);
  g.strokeStyle = GREY;
  g.lineWidth = 0.6;
  g.strokeRect(56, 66, 132, 17);
  text(g, "DO NOT SEND CASH", 61, 77, 5, 0, INK);
  fineLines(g, r, 126, 71, 56, 3, 3.4, GREY);

  // the sticky patch that held it to the glass, furred with grit and torn fibre
  for (let i = 0; i < 900; i++) {
    const x = 5 + r() * 29, y = 10 + r() * 80;
    const edge = smooth(0, 7, Math.min(x - 3, 36 - x, y - 8, 92 - y)) * 0.6 + 0.4;
    const clump = noise(x / 5, y / 5);
    dab(g, x + (noise(y / 6, 1) - 0.5) * 7, y, 1 + r() * 2.4, "110,96,72", 0.11 * edge * (0.4 + clump));
  }
  for (let i = 0; i < 220; i++) {
    const x = 10 + r() * 22, y = 14 + r() * 72;
    if (noise(x / 6 + 20, y / 9) > 0.58) dab(g, x, y, 0.7 + r() * 1.5, "214,200,160", 0.3);
  }
}

// flap: 100 mm wide, 32 mm deep; image top is the free edge
function paintFlapOuter(g) {
  const r = rng(41);
  g.fillStyle = BASE;
  g.fillRect(0, 0, 100, 32);
  text(g, "NOTICE ENCLOSED", 22, 19, 5.4, 56, INK);
  g.fillStyle = GREY;
  g.fillRect(22, 23, 56, 0.8);
  for (let i = 0; i < 80; i++) // rubbed pale along the fold
    dab(g, r() * 100, 31 + r(), 0.8 + r() * 1.4, "226,212,166", 0.16);
}

function paintFlapInner(g) {
  const r = rng(53);
  g.fillStyle = "#a59262";
  g.fillRect(0, 0, 100, 32);
  for (let i = 0; i < 800; i++) {
    const x = 4 + r() * 92;
    dab(g, x, 8 + (noise(x / 9, 6) - 0.5) * 4 + (r() - 0.5) * 9, 0.8 + r() * 2, "108,86,52", 0.13);
  }
  for (let i = 0; i < 90; i++) {
    const x = 8 + r() * 84;
    if (noise(x / 7, 14) > 0.5) dab(g, x, 6 + r() * 6, 0.6 + r() * 1.2, "214,200,160", 0.3);
  }
}

// grain, soft unevenness, browned edges, torn fibre and the cut-out outline
function age(img, W0, H0, kx, ky, wmm, hmm, seed, edgeInfo) {
  const d = img.data;
  for (let py = 0; py < H0; py++) {
    for (let px = 0; px < W0; px++) {
      const i = (py * W0 + px) * 4;
      const x = (px + 0.5) / kx, y = (py + 0.5) / ky;
      const { edge, torn } = edgeInfo(x, y);
      const grain = (noise(px / 1.7 + seed, py / 1.7) - 0.5) * 0.085 + (hash(px + seed * 97, py) - 0.5) * 0.035;
      const slow = (noise(x / 26 + seed, y / 26) - 0.5) * 0.13 + (noise(x / 9, y / 9 + seed) - 0.5) * 0.05;
      const k = 1 + grain + slow;
      let c = [d[i] * k, d[i + 1] * k, d[i + 2] * k];
      const reach = 4 + 11 * noise(x / 11 + 3, y / 11 + seed);
      const brown = (1 - smooth(0, reach, edge)) * 0.55;
      c = c.map((v, n) => v + ([124, 94, 52][n] - v) * brown);
      if (torn < 0.4 + 2.4 * noise(x / 1.4, y / 1.4 + 5)) {
        const f = 0.42 * (0.5 + noise(x * 1.8, y * 0.9));
        c = c.map((v, n) => v + ([220, 208, 170][n] - v) * clamp01(f));
      }
      d[i] = c[0];
      d[i + 1] = c[1];
      d[i + 2] = c[2];
      // alpha 60 (not 0) outside keeps the paper colour for the mipmaps
      d[i + 3] = edge > 0 ? 255 : 60;
    }
  }
}

function roundRect(x, y, w, h, rad) {
  const dx = Math.min(x, w - x), dy = Math.min(y, h - y);
  if (dx < rad && dy < rad) return rad - Math.hypot(rad - dx, rad - dy);
  return Math.min(dx, dy);
}

function makeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const out = canvas.getContext("2d");

  const panel = (ox, oy, w, h, kx, ky, paint, seed, edgeInfo) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d", { willReadFrequently: true });
    g.save();
    g.scale(kx, ky);
    paint(g);
    g.restore();
    const img = g.getImageData(0, 0, w, h);
    age(img, w, h, kx, ky, w / kx, h / ky, seed, edgeInfo);
    out.putImageData(img, ox, oy);
  };

  // x = mm from the torn end, t = mm from the far (-Z) edge
  const sheet = (x, t) => {
    const torn = x - tearDepth(t);
    return { edge: Math.min(torn, roundRect(x, t, 200, 100, 4)), torn };
  };
  panel(0, 0, 512, 224, SX, SY, paintFront, 1, sheet);
  panel(0, 224, 512, 224, SX, SY, paintBack, 2, (x, y) => sheet(x, 100 - y));
  const flap = (x, y) => ({ edge: roundRect(x, y, 100, 32, y < 16 ? 9 : 3), torn: 99 });
  panel(0, 448, 256, 64, 2.56, 2, paintFlapOuter, 3, flap);
  panel(256, 448, 256, 64, 2.56, 2, paintFlapInner, 4, flap);

  // the bent corner's crease, rubbed white on both faces
  const r = rng(71);
  for (const back of [false, true]) {
    for (let i = 0; i < 130; i++) {
      const q = r();
      const x = 34 * q + (r() - 0.5) * 0.8;
      const t = 57 + 43 * q;
      const px = x * SX, py = back ? 224 + (100 - t) * SY : t * SY;
      if (x > tearDepth(t) + 1) dab(out, px, py, 1.2 + r() * 1.6, "232,220,180", 0.2 * (0.3 + noise(q * 8, 2)));
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------- geometry ----------

const uv = (px, py) => [px / 512, 1 - py / 512];

// verts: [{p:[x,y,z], a:[u,v] top face, b:[u,v] underside}], faces wound to face up
function sheetMesh(name, verts, faces, material) {
  const pos = [], uvs = [], idx = [];
  for (const v of verts) { pos.push(...v.p); uvs.push(...v.a); }
  const n = verts.length;
  for (const v of verts) { pos.push(v.p[0], v.p[1] - HAIR, v.p[2]); uvs.push(...v.b); }
  for (const [a, b, c] of faces) idx.push(a, b, c);
  for (const [a, b, c] of faces) idx.push(a + n, c + n, b + n);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = name;
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

export default function make() {
  const material = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    roughness: 0.56,
    metalness: 0,
    alphaTest: 0.5,
  });

  // the bow: ends on the ground, the far edge sprung a little higher than the near
  const bow = (x, z) => (0.0135 - 0.0015 * (z / (W / 2))) * (1 - (x / (L / 2)) ** 2);

  const at = (x, z, y = bow(x, z)) => {
    const u = ((x + L / 2) / L) * 512, t = ((z + W / 2) / W) * 224;
    return { p: [x, y, z], a: uv(u, t), b: uv(u, 224 + 224 - t) };
  };

  const xs = [-0.1, -0.066, -0.033, 0, 0.033, 0.067, 0.1];
  const zf = -W / 2, zn = W / 2;
  const foldZ = 0.007;

  const verts = [], faces = [];
  const add = (v) => verts.push(v) - 1;
  const far = [], near = [];
  for (let i = 1; i < xs.length; i++) {
    far[i] = add(at(xs[i], zf));
    near[i] = add(at(xs[i], zn));
  }
  // this corner was torn away, so the mesh starts further in and the paper left there rests on the ground
  const A = add(at(-0.088, zf, 0));
  const P = add(at(-0.1, foldZ));
  faces.push([A, P, far[1]], [P, near[1], far[1]]);
  for (let i = 1; i < xs.length - 1; i++)
    faces.push([far[i], near[i], near[i + 1]], [far[i], near[i + 1], far[i + 1]]);

  // bent corner: its own vertices so the crease stays hard
  const flat = at(-0.1, zn);
  const pP = new THREE.Vector3(...verts[P].p), pC = new THREE.Vector3(...verts[near[1]].p);
  const axis = pC.clone().sub(pP).normalize();
  const K = new THREE.Vector3(...flat.p).sub(pP);
  const bend = 34 * Math.PI / 180;
  const k1 = K.clone().applyAxisAngle(axis, bend), k2 = K.clone().applyAxisAngle(axis, -bend);
  const tip = (k1.y > k2.y ? k1 : k2).add(pP);
  const P2 = add({ ...verts[P] }), C2 = add({ ...verts[near[1]] });
  const T = add({ p: tip.toArray(), a: flat.a, b: flat.b });
  faces.push([P2, T, C2]);

  const group = new THREE.Group();
  group.name = "parking-ticket";
  group.add(sheetMesh("envelope", verts, faces, material));

  // glued flap folded back over the +X end, its free edge peeling up
  const fv = [], ff = [];
  const rows = [
    // x, half width, y at far side, y at near side, image row (0 = free edge)
    [0.069, 0.039, 0.0105, 0.0172, 0],
    [0.084, 0.0475, 0.0055, 0.0078, 15],
    [0.1, 0.05, 0.00012, 0.00012, 32],
  ];
  for (const [x, hw, yf, yn, row] of rows) {
    for (const [z, y] of [[-hw, yf], [hw, yn]]) {
      // reads from the +X end: image left is +Z
      const across = (0.05 - z) / 0.1;
      fv.push({
        p: [x, y, z],
        a: uv(across * 256, 448 + row * 2),
        b: uv(256 + (1 - across) * 256, 448 + row * 2),
      });
    }
  }
  for (let i = 0; i < 2; i++) {
    const a = i * 2;
    ff.push([a, a + 1, a + 3], [a, a + 3, a + 2]);
  }
  group.add(sheetMesh("flap", fv, ff, material));

  const box = new THREE.Box3().setFromObject(group);
  for (const m of group.children) m.geometry.translate(0, -box.min.y, 0);
  return group;
}
