import * as THREE from "three";

// Meat tray: foam tray with ledge, absorbent pad, dried meat scraps, torn film, price sticker.
// Metres, Y up, origin on the ground under the middle, front faces +Z.

const S = 512;
// atlas regions in canvas pixels: [x, y, w, h]
const R_FOAM = [0, 0, 320, 208];
const R_PAD = [0, 224, 256, 160];
const R_MEAT = [272, 224, 128, 128];
const R_LABEL = [416, 224, 96, 64];

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  const r = rng(7);
  g.fillStyle = "#6b5a48";
  g.fillRect(0, 0, S, S);

  // ---- foam ----
  {
    const [x, y, w, h] = R_FOAM;
    g.fillStyle = "#d8d2bf";
    g.fillRect(x, y, w, h);
    // bead speckle
    for (let i = 0; i < 2600; i++) {
      const v = r();
      g.fillStyle = v < 0.5 ? "rgba(255,255,248,0.35)" : "rgba(120,105,80,0.18)";
      g.fillRect(x + r() * w, y + r() * h, 1 + r() * 2, 1 + r() * 2);
    }
    // grime blotches
    for (let i = 0; i < 14; i++) {
      const gx = x + r() * w, gy = y + r() * h, gr = 12 + r() * 36;
      const gd = g.createRadialGradient(gx, gy, 0, gx, gy, gr);
      gd.addColorStop(0, "rgba(110,90,55,0.28)");
      gd.addColorStop(1, "rgba(110,90,55,0)");
      g.fillStyle = gd;
      g.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);
    }
    // blood-brown stain in the well (floor and ledge)
    const sd = g.createRadialGradient(x + w * 0.5, y + h * 0.5, 10, x + w * 0.5, y + h * 0.5, 140);
    sd.addColorStop(0, "rgba(120,35,28,0.65)");
    sd.addColorStop(0.6, "rgba(130,60,40,0.35)");
    sd.addColorStop(1, "rgba(130,70,40,0)");
    g.fillStyle = sd;
    g.fillRect(x, y, w, h);
    // drip streaks toward the front-left wall
    g.strokeStyle = "rgba(110,40,30,0.4)";
    g.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      const sx = x + 60 + r() * 120;
      g.beginPath();
      g.moveTo(sx, y + h * 0.78);
      g.lineTo(sx + (r() - 0.5) * 8, y + h * 0.95);
      g.stroke();
    }
    // rim grime (outer 10 px ring of the map is the rim top) and dark outside edge
    g.strokeStyle = "rgba(90,75,50,0.45)";
    g.lineWidth = 5;
    g.strokeRect(x + 2, y + 2, w - 4, h - 4);
    // scuffs
    g.strokeStyle = "rgba(70,60,45,0.35)";
    g.lineWidth = 1.5;
    for (let i = 0; i < 12; i++) {
      const sx = x + r() * w, sy = y + r() * h;
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(sx + (r() - 0.5) * 30, sy + (r() - 0.5) * 12);
      g.stroke();
    }
  }

  // ---- absorbent pad ----
  {
    const [x, y, w, h] = R_PAD;
    g.fillStyle = "#cfc3ad";
    g.fillRect(x, y, w, h);
    // embossed dot pattern
    g.fillStyle = "rgba(150,130,110,0.35)";
    for (let py = 6; py < h; py += 8)
      for (let px = 6 + ((py / 8) % 2) * 4; px < w; px += 8) g.fillRect(x + px, y + py, 2, 2);
    // soaked blood
    const cx = x + w * 0.42, cy = y + h * 0.5;
    const sd = g.createRadialGradient(cx, cy, 5, cx, cy, 95);
    sd.addColorStop(0, "rgba(105,22,20,0.95)");
    sd.addColorStop(0.5, "rgba(150,50,40,0.7)");
    sd.addColorStop(1, "rgba(190,110,90,0)");
    g.fillStyle = sd;
    g.fillRect(x, y, w, h);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = "rgba(60,15,12,0.25)";
      g.fillRect(x + r() * w, y + r() * h, 2 + r() * 4, 2 + r() * 4);
    }
    // grey mould bloom at one end
    const md = g.createRadialGradient(x + w * 0.86, y + h * 0.2, 2, x + w * 0.86, y + h * 0.2, 28);
    md.addColorStop(0, "rgba(140,150,120,0.7)");
    md.addColorStop(1, "rgba(140,150,120,0)");
    g.fillStyle = md;
    g.fillRect(x, y, w, h);
  }

  // ---- dried meat ----
  {
    const [x, y, w, h] = R_MEAT;
    g.fillStyle = "#4d3029";
    g.fillRect(x, y, w, h);
    for (let i = 0; i < 700; i++) {
      const v = r();
      g.fillStyle = v < 0.45 ? "rgba(25,12,10,0.5)" : v < 0.8 ? "rgba(110,80,65,0.4)" : "rgba(150,140,120,0.3)";
      g.fillRect(x + r() * w, y + r() * h, 1 + r() * 5, 1 + r() * 3);
    }
    // dry grey-green mould dabs
    for (let i = 0; i < 6; i++) {
      const mx = x + r() * w, my = y + r() * h;
      const md = g.createRadialGradient(mx, my, 0, mx, my, 14);
      md.addColorStop(0, "rgba(150,160,135,0.55)");
      md.addColorStop(1, "rgba(150,160,135,0)");
      g.fillStyle = md;
      g.fillRect(mx - 14, my - 14, 28, 28);
    }
  }

  // ---- price sticker (invented) ----
  {
    const [x, y, w, h] = R_LABEL;
    g.fillStyle = "#ece7da";
    g.fillRect(x, y, w, h);
    g.fillStyle = "#b32a22";
    g.fillRect(x, y, w, 18);
    g.fillStyle = "#fff";
    g.font = "bold 13px sans-serif";
    g.fillText("MORROW FARMS", x + 5, y + 14);
    g.fillStyle = "#222";
    g.font = "bold 11px sans-serif";
    g.fillText("PORK CHOPS 640g", x + 5, y + 31);
    g.font = "bold 20px sans-serif";
    g.fillText("$7.49", x + 5, y + 55);
    for (let i = 0; i < 20; i++) {
      g.fillStyle = "#222";
      g.fillRect(x + 54 + i * 2, y + 36, 1 + (i % 3 === 0 ? 1 : 0), 22);
    }
    g.fillStyle = "rgba(110,40,30,0.4)";
    g.fillRect(x + 60, y + 36, 36, 28);
    g.fillStyle = "rgba(90,70,40,0.25)";
    g.fillRect(x, y + 40, w, 24);
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ---------- geometry helpers ----------
class Builder {
  constructor() {
    this.pos = [];
    this.uv = [];
  }
  tri(a, b, c, ua, ub, uc, hint) {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [
      e1[1] * e2[2] - e1[2] * e2[1],
      e1[2] * e2[0] - e1[0] * e2[2],
      e1[0] * e2[1] - e1[1] * e2[0],
    ];
    if (hint && n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0) {
      [b, c] = [c, b];
      [ub, uc] = [uc, ub];
    }
    this.pos.push(...a, ...b, ...c);
    this.uv.push(...ua, ...ub, ...uc);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeVertexNormals();
    return g;
  }
}

function regionUV(reg, fx, fz) {
  const [x, y, w, h] = reg;
  return [(x + fx * w) / S, 1 - (y + fz * h) / S];
}
const FOAM_W = 0.23, FOAM_D = 0.15;
const uvFoam = (p) => regionUV(R_FOAM, p[0] / FOAM_W + 0.5, p[2] / FOAM_D + 0.5);

// rounded-rectangle ring, 12 points, counter-clockwise from +x (x right, z toward viewer)
function ring(hx, hz, r, y) {
  const pts = [];
  const corners = [
    [1, 1, 0],
    [-1, 1, Math.PI / 2],
    [-1, -1, Math.PI],
    [1, -1, Math.PI * 1.5],
  ];
  for (const [sx, sz, a0] of corners) {
    const cx = sx * (hx - r), cz = sz * (hz - r);
    for (let k = 0; k < 3; k++) {
      const a = a0 + (k * Math.PI) / 4;
      const rr = k === 1 ? r * 1.082 : r;
      pts.push([cx + rr * Math.cos(a), y, cz + rr * Math.sin(a)]);
    }
  }
  return pts;
}
// crushed front-left corner
function dent(pts, y) {
  const k = Math.max(0, (y - 0.004) / 0.016);
  [[3, 0.45], [4, 1], [5, 0.45]].forEach(([i, f]) => {
    const p = pts[i];
    p[0] += -p[0] * 0.07 * k * f * 0.6 + 0.0;
    p[2] += -p[2] * 0.06 * k * f * 0.6;
    p[1] -= 0.0042 * k * f;
  });
  return pts;
}

function band(B, A, C, sign, uvf) {
  const n = A.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const mx = (A[i][0] + A[j][0] + C[i][0] + C[j][0]) / 4;
    const mz = (A[i][2] + A[j][2] + C[i][2] + C[j][2]) / 4;
    const hint = [mx * sign, 0, mz * sign];
    B.tri(A[i], A[j], C[i], uvf(A[i]), uvf(A[j]), uvf(C[i]), hint);
    B.tri(A[j], C[j], C[i], uvf(A[j]), uvf(C[j]), uvf(C[i]), hint);
  }
}
function flatBand(B, A, C, sy, uvf) {
  const n = A.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    B.tri(A[i], A[j], C[i], uvf(A[i]), uvf(A[j]), uvf(C[i]), [0, sy, 0]);
    B.tri(A[j], C[j], C[i], uvf(A[j]), uvf(C[j]), uvf(C[i]), [0, sy, 0]);
  }
}
function fan(B, A, cy, sy, uvf) {
  const c = [0, cy, 0];
  for (let i = 0; i < A.length; i++) {
    const j = (i + 1) % A.length;
    B.tri(c, A[i], A[j], uvf(c), uvf(A[i]), uvf(A[j]), [0, sy, 0]);
  }
}

export default function make() {
  const group = new THREE.Group();
  const B = new Builder();

  // ---- tray shell ----
  const Y_TOP = 0.02;
  const rBot = ring(0.1, 0.06, 0.018, 0);
  const rOut = dent(ring(0.115, 0.075, 0.02, Y_TOP), Y_TOP);
  const rIn = dent(ring(0.108, 0.068, 0.013, Y_TOP), Y_TOP);
  const rW1 = dent(ring(0.1015, 0.0615, 0.0105, 0.0105), 0.0105);
  const rLd = dent(ring(0.097, 0.057, 0.008, 0.0105), 0.0105);
  const rFl = ring(0.09, 0.05, 0.006, 0.0045);

  band(B, rBot, rOut, 1, uvFoam); // outer wall
  flatBand(B, rIn, rOut, 1, uvFoam); // rim top (y up)
  band(B, rIn, rW1, -1, uvFoam); // upper inner wall
  flatBand(B, rW1, rLd, 1, uvFoam); // ledge
  band(B, rLd, rFl, -1, uvFoam); // lower inner wall
  fan(B, rFl, 0.0045, 1, uvFoam); // floor
  fan(B, rBot, 0, -1, uvFoam); // underside

  // ---- absorbent pad (slightly askew, rounded top corners by a lifted centre) ----
  {
    const a = 0.05, ca = Math.cos(a), sa = Math.sin(a);
    const hx = 0.078, hz = 0.044, y0 = 0.0045, y1 = 0.0088;
    const rot = (x, z, y) => [x * ca - z * sa + 0.002, y, x * sa + z * ca];
    const uvP = (p) => {
      const lx = (p[0] - 0.002) * ca + p[2] * sa;
      const lz = -(p[0] - 0.002) * sa + p[2] * ca;
      return regionUV(R_PAD, lx / (2 * hx) + 0.5, lz / (2 * hz) + 0.5);
    };
    const bl = [rot(-hx, -hz, y0), rot(hx, -hz, y0), rot(hx, hz, y0), rot(-hx, hz, y0)];
    const tp = [rot(-hx, -hz, y1), rot(hx, -hz, y1), rot(hx, hz, y1), rot(-hx, hz, y1)];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const hint = [(tp[i][0] + tp[j][0]) / 2, 0, (tp[i][2] + tp[j][2]) / 2];
      B.tri(bl[i], bl[j], tp[i], uvP(bl[i]), uvP(bl[j]), uvP(tp[i]), hint);
      B.tri(bl[j], tp[j], tp[i], uvP(bl[j]), uvP(tp[j]), uvP(tp[i]), hint);
    }
    B.tri(tp[0], tp[1], tp[2], uvP(tp[0]), uvP(tp[1]), uvP(tp[2]), [0, 1, 0]);
    B.tri(tp[0], tp[2], tp[3], uvP(tp[0]), uvP(tp[2]), uvP(tp[3]), [0, 1, 0]);
  }

  // ---- dried meat scraps ----
  function scrap(cx, cz, rx, rz, n, y0, h, seed, rot) {
    const rr = rng(seed);
    const bot = [], mid = [];
    for (let i = 0; i < n; i++) {
      const a = rot + (i / n) * Math.PI * 2;
      const k = 0.65 + rr() * 0.7;
      bot.push([cx + Math.cos(a) * rx * k, y0, cz + Math.sin(a) * rz * k]);
      mid.push([cx + Math.cos(a + 0.2) * rx * k * 0.78, y0 + h * (0.55 + rr() * 0.35), cz + Math.sin(a + 0.2) * rz * k * 0.78]);
    }
    const apex = [cx + rx * 0.15, y0 + h, cz - rz * 0.1];
    const uvM = (p) => regionUV(R_MEAT, (p[0] - cx) / (rx * 2.6) + 0.5, (p[2] - cz) / (rz * 2.6) + 0.5 + (p[1] - y0) * 2);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const hint = [bot[i][0] - cx + bot[j][0] - cx, 0.2, bot[i][2] - cz + bot[j][2] - cz];
      B.tri(bot[i], bot[j], mid[i], uvM(bot[i]), uvM(bot[j]), uvM(mid[i]), hint);
      B.tri(bot[j], mid[j], mid[i], uvM(bot[j]), uvM(mid[j]), uvM(mid[i]), hint);
      B.tri(mid[i], mid[j], apex, uvM(mid[i]), uvM(mid[j]), uvM(apex), [mid[i][0] - cx, 1, mid[i][2] - cz]);
    }
  }
  scrap(-0.045, -0.012, 0.034, 0.02, 7, 0.0085, 0.008, 11, 0.3);
  scrap(-0.082, 0.028, 0.016, 0.011, 5, 0.0085, 0.005, 23, 1.0);

  // ---- price sticker, on the film ----
  {
    const cx = 0.074, cz = -0.04, y = 0.0213, w = 0.042, d = 0.026, a = -0.12;
    const ca = Math.cos(a), sa = Math.sin(a);
    const P = (lx, lz) => [cx + lx * ca - lz * sa, y, cz + lx * sa + lz * ca];
    const p = [P(-w / 2, -d / 2), P(w / 2, -d / 2), P(w / 2, d / 2), P(-w / 2, d / 2)];
    const uvs = [
      regionUV(R_LABEL, 0, 0),
      regionUV(R_LABEL, 1, 0),
      regionUV(R_LABEL, 1, 1),
      regionUV(R_LABEL, 0, 1),
    ];
    // label top faces up; its texture top edge toward -z (back)
    B.tri(p[0], p[3], p[2], uvs[0], uvs[3], uvs[2], [0, 1, 0]);
    B.tri(p[0], p[2], p[1], uvs[0], uvs[2], uvs[1], [0, 1, 0]);
  }

  const tex = makeTexture();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0 });
  const trayMesh = new THREE.Mesh(B.geometry(), mat);
  trayMesh.name = "tray";
  group.add(trayMesh);

  // ---- torn plastic film (own material, no texture) ----
  const F = new Builder();
  const noUV = [0, 0];
  const yR = 0.0207;
  const poly = [
    [0.112, yR, -0.072],
    [0.112, yR, 0.072],
    [0.085, yR, 0.0745],
    [0.055, yR, 0.0745],
    [0.046, 0.0235, 0.052],
    [0.014, 0.0225, 0.04],
    [0.03, 0.0215, 0.012],
    [-0.006, 0.0245, -0.004],
    [0.026, 0.0215, -0.03],
    [0.006, 0.0235, -0.052],
    [0.04, yR, -0.0745],
    [0.07, yR, -0.0745],
  ];
  const fc = [0.07, 0.0188, 0.0];
  for (let i = 0; i < poly.length; i++) {
    const j = (i + 1) % poly.length;
    F.tri(fc, poly[i], poly[j], noUV, noUV, noUV, [0, 1, 0]);
  }
  // loose flap hanging off the left end of the rim
  const fl = [
    [-0.114, 0.0208, -0.034],
    [-0.114, 0.0208, 0.03],
    [-0.126, 0.0125, -0.04],
    [-0.124, 0.0105, -0.004],
    [-0.128, 0.0135, 0.034],
    [-0.133, 0.0035, -0.016],
    [-0.131, 0.0045, 0.012],
  ];
  const tris = [[0, 2, 3], [0, 3, 1], [1, 3, 4], [2, 5, 3], [3, 5, 6], [3, 6, 4]];
  for (const [a, b, c] of tris) F.tri(fl[a], fl[b], fl[c], noUV, noUV, noUV, [-1, 1, 0]);

  const fmat = new THREE.MeshStandardMaterial({
    color: 0xcfd8dc,
    roughness: 0.25,
    metalness: 0,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const film = new THREE.Mesh(F.geometry(), fmat);
  film.name = "film";
  group.add(film);

  return group;
}
