import * as THREE from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

// Caulk gun, built in millimetres in its held pose (x forward, y up, z right),
// then laid on its side.

const DEG = Math.PI / 180;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- texture ----------------------------------------------------------

const W = 512;
const px = (x, y) => [x / W, 1 - y / W];

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function noise(seed) {
  const r = rng(seed), g = Array.from({ length: 4096 }, r);
  const at = (i, j) => g[((i & 63) << 6) | (j & 63)];
  const s = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), a = s(x - i), b = s(y - j);
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
  };
}

function texture() {
  const c = document.createElement("canvas");
  c.width = c.height = W;
  const g = c.getContext("2d");
  const rand = rng(11);

  const RED = "#6f3a33", CREAM = "#aaa28d", STEEL = "#6d6b67", CAULK = "#807e78";
  const rect = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  rect(RED, 0, 0, 512, 128);
  rect(CREAM, 0, 128, 512, 256);
  rect(RED, 0, 384, 256, 128);
  rect(STEEL, 256, 384, 192, 128);
  rect(CAULK, 448, 384, 64, 64);
  rect("#938d7c", 320, 448, 128, 64);
  rect("#4b463f", 448, 448, 64, 64);

  // fine grain and a slow unevenness everywhere
  const img = g.getImageData(0, 0, W, W), d = img.data;
  const fine = noise(1), slow = noise(2), mid = noise(3);
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const k = 1 + (fine(x / 1.7, y / 1.7) - 0.5) * 0.11 + (slow(x / 47, y / 41) - 0.5) * 0.1 + (mid(x / 13, y / 13) - 0.5) * 0.05;
    const i = (y * W + x) * 4;
    d[i] *= k; d[i + 1] *= k; d[i + 2] *= k;
  }
  g.putImageData(img, 0, 0);

  const dab = (x, y, r, rgb, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(0.55, `rgba(${rgb},${a * 0.7})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const cloud = (n, x, y, sx, sy, r0, r1, rgb, a) => {
    for (let i = 0; i < n; i++) {
      const q = rand() * Math.PI * 2, m = Math.sqrt(rand());
      dab(x + Math.cos(q) * m * sx, y + Math.sin(q) * m * sy, r0 + rand() * (r1 - r0), rgb, a * (0.5 + rand() * 0.5));
    }
  };
  const clip = (x, y, w, h, fn) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fn(); g.restore(); };

  // straps (top 60 px = outer face): worn through to dull steel along both edges
  clip(0, 0, 512, 72, () => {
    for (let x = 0; x < 512; x += 2.2) {
      const n = 0.5 + 0.5 * Math.sin(x / 37) * Math.sin(x / 13 + 1);
      for (const y of [0, 60]) dab(x, y, 5 + n * 6 + rand() * 2, "122,117,108", 0.62);
    }
    for (let x = 0; x < 512; x += 2) dab(x, 67, 4, "118,112,104", 0.3 + 0.2 * Math.sin(x / 29));
  });
  // tube: dusty blue-grey stripe
  const tx = (u) => ((u + 75.5) / 206.5) * 512;
  rect("rgba(102,114,124,0.95)", tx(58), 128, tx(94) - tx(58), 256);
  rect("rgba(60,55,45,0.3)", tx(94) + 4, 128, 2, 256);
  // card seam at each end
  for (const u of [-68, 122]) {
    rect("rgba(70,62,48,0.35)", tx(u), 128, 3, 256);
    rect("rgba(215,207,186,0.25)", tx(u) + 3, 128, 2, 256);
  }
  // print, at true proportions
  const print = (text, u, y, size, weight) => {
    g.save();
    g.translate(tx(u), y);
    g.scale((512 / 206.5) / (256 / 147.7), 1);
    g.fillStyle = "rgba(52,50,46,0.82)";
    g.font = `${weight} ${size}px "Helvetica Neue", Arial, sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, 0, 0);
    g.restore();
  };
  print("SEALANT", 2, 236, 26, "bold");
  print("GUTTER & ROOF  300 ml", 2, 257, 12, "bold");
  clip(0, 128, 512, 256, () => {
    cloud(40, 135, 240, 110, 30, 3, 9, "170,162,141", 0.2);
    // the light falling into the hollow: shaded upper wall, paler lower lip
    cloud(70, tx(-8), 236, 74, 11, 6, 13, "72,66,52", 0.075);
    cloud(50, tx(-6), 274, 70, 9, 5, 11, "214,206,184", 0.09);
    // one soft grey stain
    cloud(130, tx(44), 250, 34, 30, 5, 13, "112,111,104", 0.13);
  });

  // red parts: plate face round the slot
  clip(0, 384, 128, 128, () => {
    g.strokeStyle = "rgba(40,18,15,0.22)"; g.lineWidth = 3;
    g.beginPath(); g.arc(64, 448, 47, 0, Math.PI * 2); g.stroke();
    cloud(150, 64, 450, 32, 32, 3, 11, "128,126,120", 0.34);
    cloud(60, 74, 466, 24, 22, 2, 8, "132,130,123", 0.36);
  });
  // rivets on the frame and trigger pivot
  const rivet = (x, y, r) => {
    g.fillStyle = "rgba(40,20,16,0.55)"; g.beginPath(); g.arc(x + 1, y + 1.5, r + 1, 0, 7); g.fill();
    g.fillStyle = "#77706a"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    dab(x - 1.5, y - 1.5, r, "185,178,168", 0.6);
  };
  rivet(150, 420, 5); rivet(177, 429, 4);

  // steel rod (x runs from the pusher to the hook): rust in two places
  clip(256, 384, 192, 64, () => {
    g.fillStyle = "rgba(160,156,146,0.14)"; g.fillRect(256, 402, 192, 8);
    cloud(220, 444, 416, 60, 46, 3, 10, "98,66,46", 0.46);
    cloud(70, 436, 420, 30, 34, 2, 6, "92,66,50", 0.42);
    cloud(150, 298, 416, 30, 40, 3, 9, "102,70,48", 0.42);
    cloud(80, 370, 434, 80, 14, 2, 7, "99,73,55", 0.3);
    for (let i = 0; i < 70; i++) dab(392 + rand() * 56, 386 + rand() * 60, 1.4, "70,50,40", 0.45);
  });
  // pusher plate: a little rust round its edge
  clip(256, 448, 64, 64, () => {
    for (let i = 0; i < 150; i++) {
      const q = rand() * 7, m = 19 + rand() * 9;
      dab(288 + Math.cos(q) * m, 480 + Math.sin(q) * m, 3 + rand() * 4, "101,73,54", 0.2);
    }
  });

  // caulk: soft light and shade inside the lumps
  clip(448, 384, 64, 64, () => {
    cloud(30, 480, 416, 30, 30, 6, 13, "164,161,152", 0.22);
    cloud(30, 480, 416, 30, 30, 5, 11, "104,100,92", 0.18);
  });
  // nozzle: ridges, and caulk dried on it
  clip(320, 448, 128, 64, () => {
    for (const x of [344, 356, 368]) {
      rect("rgba(70,64,52,0.3)", x, 448, 3, 64);
      rect("rgba(225,218,196,0.3)", x + 3, 448, 2, 64);
    }
    cloud(100, 326, 480, 30, 40, 3, 10, "132,130,123", 0.4);
    cloud(30, 440, 470, 10, 20, 2, 5, "126,122,112", 0.35);
  });

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------- geometry helpers -------------------------------------------------

class Tris {
  constructor() { this.p = []; this.t = []; }
  tri(a, b, c, ua, ub, uc) {
    for (const v of [a, b, c]) this.p.push(v.x, v.y, v.z);
    this.t.push(...ua, ...ub, ...uc);
  }
  quad(a, b, c, d, ua, ub, uc, ud) { this.tri(a, b, c, ua, ub, uc); this.tri(a, c, d, ua, uc, ud); }
  // rings run along an axis, their points turning right-handed about it
  loft(rings, uv, closed = true) {
    const n = rings[0].length, m = closed ? n : n - 1;
    for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < m; i++) {
      const j = (i + 1) % n, a = rings[k], b = rings[k + 1];
      this.quad(a[i], a[j], b[j], b[i], uv(i, k), uv(i + 1, k), uv(i + 1, k + 1), uv(i, k + 1));
    }
  }
  cap(ring, uv, back = false) {
    for (let i = 1; i < ring.length - 1; i++) {
      const [a, b, c] = back ? [ring[0], ring[i + 1], ring[i]] : [ring[0], ring[i], ring[i + 1]];
      this.tri(a, b, c, uv(a), uv(b), uv(c));
    }
  }
  geometry(crease) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    return toCreasedNormals(g, crease * DEG);
  }
}

// circle about the gun's long axis; angle 0 is up (+y), 90 is +z
const around = (x, cy, r, deg, cz = 0) => V(x, cy + r * Math.cos(deg * DEG), cz + r * Math.sin(deg * DEG));
const circle = (x, cy, r, n, start = 0) => Array.from({ length: n }, (_, i) => around(x, cy, r, start + (i * 360) / n));

// oval rings swept along a path: sections are [across-the-bend, sideways] half sizes
function sweep(path, sizes, n, start = 0) {
  return path.map((c, k) => {
    const a = k > 0 ? c.clone().sub(path[k - 1]).normalize() : null;
    const b = k < path.length - 1 ? path[k + 1].clone().sub(c).normalize() : null;
    const t = (a && b ? a.clone().add(b) : (a || b).clone()).normalize();
    const miter = a && b ? 1 / Math.max(0.6, a.dot(t)) : 1;
    const e1 = V(0, 0, 1).cross(t).normalize();
    const e2 = t.clone().cross(e1);
    const [s1, s2] = sizes[k];
    return Array.from({ length: n }, (_, i) => {
      const q = (start + (i * 360) / n) * DEG;
      return c.clone().addScaledVector(e1, Math.cos(q) * s1 * miter).addScaledVector(e2, Math.sin(q) * s2);
    });
  });
}

// a flat polygon given thickness along an axis
function prism(T, poly, to3, t0, t1, faceUV, sideUV) {
  const a = poly.map((p) => to3(p, t0)), b = poly.map((p) => to3(p, t1));
  T.loft([a, b], (i, k) => sideUV(i / poly.length, k));
  const faces = THREE.ShapeUtils.triangulateShape(poly.map((p) => new THREE.Vector2(p[0], p[1])), []);
  for (const f of faces) {
    let [i, j, k] = f;
    const [p, q, r] = [poly[i], poly[j], poly[k]];
    if ((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) < 0) [j, k] = [k, j];
    T.tri(b[i], b[j], b[k], faceUV(b[i]), faceUV(b[j]), faceUV(b[k]));
    T.tri(a[i], a[k], a[j], faceUV(a[i]), faceUV(a[k]), faceUV(a[j]));
  }
}

// ---------- the gun ----------------------------------------------------------

export default function make() {
  const map = texture();
  const paint = new THREE.MeshStandardMaterial({ map, roughness: 0.66, metalness: 0.2 });
  const steel = new THREE.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0.4 });
  const matte = new THREE.MeshStandardMaterial({ map, roughness: 0.88, metalness: 0 });

  const parts = [];
  const add = (name, T, mat, crease) => {
    const m = new THREE.Mesh(T.geometry(crease), mat);
    m.name = name;
    parts.push(m);
    return m;
  };

  const AXIS = 0; // tube, nozzle and rod axis
  const redPlain = (s, k) => px(132 + s * 120, 387 + k * 10);

  const R = 27.6; // both end plates
  const disc3 = ([y, z], x) => V(x, y, z);

  // round back plate
  {
    const T = new Tris();
    const poly = Array.from({ length: 14 }, (_, i) => {
      const a = ((i * 360) / 14) * DEG;
      return [R * Math.cos(a), R * Math.sin(a)];
    });
    prism(T, poly, disc3, -99, -96, (p) => px(480 + p.z * 1.1, 98 - p.y * 1.1), redPlain);
    add("back plate", T, paint, 40);
  }

  // two flat straps, 14 x 2 mm, from plate to plate: one under the tube, one low on the grip side
  {
    const T = new Tris();
    for (const a of [270, 208]) {
      const c = Math.cos(a * DEG), s = Math.sin(a * DEG);
      const at = (x, r, t) => V(x, r * c - t * s, r * s + t * c);
      const section = (x) => [at(x, 23.5, -7), at(x, 25.5, -7), at(x, 25.5, 7), at(x, 23.5, 7)];
      const p = section(-97.5), q = section(133);
      [[62, 71], [0, 60], [71, 62], [128, 76]].forEach(([v0, v1], i) => {
        const j = (i + 1) % 4;
        T.quad(p[i], p[j], q[j], q[i], px(0, v0), px(0, v1), px(512, v1), px(512, v0));
      });
    }
    add("straps", T, paint, 40);
  }

  // slotted front plate
  {
    const T = new Tris();
    const arc = (a) => [R * Math.cos(a * DEG), R * Math.sin(a * DEG)]; // [y, z]
    const top = Math.sqrt(R * R - 100);
    const poly = [
      ...Array.from({ length: 13 }, (_, i) => arc(45 + i * 22.5)),
      [top, -10], [AXIS - 10, -10], [AXIS - 10, 10], [top, 10],
    ];
    prism(T, poly, disc3, 131, 135.5, (p) => px(64 + p.z * 2, 448 - p.y * 2), redPlain);
    add("front plate", T, paint, 40);
  }

  // rear frame and pistol grip
  {
    const T = new Tris();
    const poly = [[-98.5, 12], [-111, 11], [-115, -38], [-91, -43], [-98.5, -23]];
    prism(T, poly, ([x, y], z) => V(x, y, z), -12, 12,
      (p) => px(150 + (p.x + 108) * 2, 420 - (p.y + 8) * 1.6), redPlain);
    add("frame", T, paint, 30);

    const G = new Tris();
    const path = [V(-102, -36, 0), V(-108, -80, 0), V(-118, -134, 0), V(-129, -183, 0)];
    const rings = sweep(path, [[15, 10.5], [14.5, 11], [19, 14.5], [15, 11]], 8, 22.5);
    // path runs downward, so the rings already turn the right way about it
    G.loft(rings, (i, k) => px(132 + (k / 3) * 120, 450 + (i / 8) * 58));
    G.cap(rings[3], (p) => px(150 + (p.x + 129), 480 + p.z));
    add("grip", G, paint, 60);
  }

  // trigger, bent sideways (towards +z, which ends up on top)
  {
    const T = new Tris();
    const path = [V(-96, -35, 0), V(-73, -60, 1), V(-70, -94, 8), V(-77, -126, 22), V(-85, -145, 36)];
    const rings = sweep(path, [[6.5, 9.5], [6, 8.5], [5.4, 7.5], [5, 7.5], [4.6, 7.5]], 4, 45);
    T.loft(rings, (i, k) => px(132 + (k / 4) * 120, 438 + (i / 4) * 10));
    T.cap(rings[4], () => px(240, 443));
    add("trigger", T, paint, 40);
  }

  // plunger: rod with a hooked end, and the round pusher plate
  {
    const T = new Tris();
    const path = [V(-76, AXIS, 0), V(-215, AXIS, 0), V(-226, AXIS - 10, 0), V(-227, AXIS - 40, 0)];
    const len = [0];
    for (let k = 1; k < path.length; k++) len.push(len[k - 1] + path[k].distanceTo(path[k - 1]));
    const rings = sweep(path, path.map(() => [4.6, 4.6]), 6);
    T.loft(rings, (i, k) => px(256 + (len[k] / len.at(-1)) * 192, 386 + (i / 6) * 60));
    T.cap(rings.at(-1), () => px(440, 420));

    const disc = [circle(-80, AXIS, 21, 10), circle(-75.5, AXIS, 21, 10)]; // front face lies on the tube
    const face = (p) => px(288 + p.z * 1.4, 480 - (p.y - AXIS) * 1.4);
    T.loft(disc, (i, k) => px(262 + (i / 10) * 50, 452 + k * 6));
    T.cap(disc[0], face, true);
    add("plunger", T, steel, 65);
  }

  // card tube with one smooth hollow crushed into it
  {
    const T = new Tris();
    const n = 14, start = -45;
    const xs = [-75.5, -34, 28, 131], deep = [0, 15, 12, 0];
    const rings = xs.map((x, k) => Array.from({ length: n }, (_, i) => {
      const a = start + (i * 360) / n;
      const c = Math.max(0, Math.cos((a - 132) * DEG));
      return around(x, AXIS, 23.6 - deep[k] * c * c, a);
    }));
    T.loft(rings, (i, k) => px(((xs[k] + 75.5) / 206.5) * 512, 128 + (i / n) * 256));
    const end = (p) => px(((p.x < 0 ? -72 : 128) + 75.5) / 206.5 * 512, 250 + p.z);
    T.cap(rings[0], end, true);
    T.cap(rings.at(-1), end);
    add("tube", T, matte, 50);
  }

  // cone nozzle, snapped short
  {
    const T = new Tris();
    const n = 8;
    const back = circle(131, AXIS, 9.6, n);
    const snap = [3.5, 2, -1, 0.5, -3, -1.5, 1, 0];
    const tip = circle(167, AXIS, 6.6, n).map((p, i) => (p.x += snap[i], p));
    const bore = circle(167, AXIS, 3.8, n).map((p, i) => (p.x += snap[i] - 0.6, p));
    T.loft([back, tip], (i, k) => px(322 + k * 124, 450 + (i / n) * 60));
    T.loft([tip, bore], (i, k) => px(440 + k * 5, 450 + (i / n) * 60));
    T.cap(bore, (p) => px(480 + p.z * 3, 480 - (p.y - AXIS) * 3));
    add("nozzle", T, matte, 55);
  }

  // dried caulk: a soft collar round the nozzle and a lump run down the plate
  {
    const T = new Tris();
    const n = 8;
    const ring = (x, r, wob, cy = AXIS) => Array.from({ length: n }, (_, i) => around(x, cy, r + wob[i], (i * 360) / n));
    const collar = [
      ring(135.3, 15.5, [1, 3.5, 4.5, 1, -1.5, -2.5, 1.5, 3]),
      ring(142, 13, [0, 2.5, 3, 0.5, -1, -2, 0.5, 1.5]),
      ring(147.5, 8.2, [0, 0, 0, 0, 0, 0, 0, 0]),
    ];
    const uv = (i, k) => px(450 + (i / n) * 60, 386 + k * 26);
    T.loft(collar, uv);

    const lump = (x, y, z, ry, rz, h) => {
      const m = 6, w = [1, 1.2, 0.85, 1.1, 0.9, 1.25];
      const r = (dx, s) => Array.from({ length: m }, (_, i) => {
        const a = ((i * 360) / m) * DEG;
        return V(x + dx, y + Math.cos(a) * ry * s * w[i], z + Math.sin(a) * rz * s * w[i]);
      });
      const base = r(0, 1), mid = r(h * 0.75, 0.66), apex = V(x + h, y, z);
      T.loft([base, mid], (i, k) => px(450 + (i / m) * 60, 392 + k * 20));
      for (let i = 0; i < m; i++) T.tri(mid[i], mid[(i + 1) % m], apex, px(455, 420), px(475, 425), px(465, 440));
    };
    lump(135.4, -14, 13, 11.5, 10, 8.5);
    add("caulk", T, matte, 75);
  }

  // ---------- lay it on its side ----------

  // roll about its own length until the grip's butt and the barrel both touch
  const low = (names, q) => {
    let min = Infinity;
    for (const m of parts) {
      if (!names.includes(m.name)) continue;
      const p = m.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) min = Math.min(min, p.getY(i) * Math.cos(q) - p.getZ(i) * Math.sin(q));
    }
    return min;
  };
  let lo = -120 * DEG, hi = -60 * DEG;
  for (let i = 0; i < 40; i++) {
    const q = (lo + hi) / 2;
    if (low(["grip"], q) > low(["front plate", "back plate"], q)) lo = q; else hi = q;
  }

  const lay = new THREE.Matrix4().makeRotationY(-15 * DEG).multiply(new THREE.Matrix4().makeRotationX(lo));
  const box = new THREE.Box3();
  for (const m of parts) {
    m.geometry.applyMatrix4(lay);
    m.geometry.computeBoundingBox();
    box.union(m.geometry.boundingBox);
  }
  const mid = box.getCenter(new THREE.Vector3());
  const group = new THREE.Group();
  group.name = "caulk gun";
  for (const m of parts) {
    m.geometry.translate(-mid.x, -box.min.y, -mid.z);
    m.geometry.scale(0.001, 0.001, 0.001);
    m.castShadow = m.receiveShadow = true;
    group.add(m);
  }
  return group;
}
