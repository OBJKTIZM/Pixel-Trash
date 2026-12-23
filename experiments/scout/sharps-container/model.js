import * as THREE from "three";

// A small sharps bin, 200 x 130 x 260 mm, left out after the end of the world.
const HB = 0.208;     // body rim
const HS = 0.196;     // foot of the lid's skirt
const HT = 0.219;     // top of the skirt
const HD = 0.226;     // lid deck
const LIFT = 0.026;   // the popped front right corner

const BODY_FOOT = [0.083, 0.051, 0.018], BODY_RIM = [0.093, 0.0585, 0.021];
const LID_OUT = [0.1, 0.065, 0.025], LID_TOP = [0.099, 0.064, 0.0245], LID_DECK = [0.093, 0.058, 0.019];

// hood over the slot: [z, height above deck, half width]
const P0 = [-0.041, 0, 0.078], P1 = [-0.033, 0.025, 0.072], P2 = [-0.011, 0.034, 0.071],
  P3 = [0.014, 0.03, 0.073], P5 = [0.029, 0, 0.077], DEEP = [-0.012, 0.008];
const SLOT = 0.06;

/* ---------- outlines ---------- */
// Rounded rectangle, 4 points a corner, from the front right going toward the front. `mid` adds a hinge point on the front edge.
function outline([hw, hd, r], mid = false) {
  const pts = [];
  const corners = [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]];
  corners.forEach(([sx, sz, a0], k) => {
    for (let i = 0; i < 4; i++) {
      const a = (a0 + i * 30) * Math.PI / 180;
      pts.push({ x: sx * (hw - r) + r * Math.cos(a), z: sz * (hd - r) + r * Math.sin(a), nx: Math.cos(a), nz: Math.sin(a) });
    }
    if (mid && k === 0) pts.push({ x: 0.006, z: hd, nx: 0, nz: 1 });
  });
  return pts;
}
// u runs left to right seen from outside; the seam is where the back right corner starts.
function wrapU(ring) {
  const n = ring.length, start = n - 4, s = new Array(n + 1);
  let run = 0;
  for (let k = 0; k <= n; k++) {
    const i = (start + k) % n, j = (start + k - 1 + n) % n;
    if (k) run += Math.hypot(ring[i].x - ring[j].x, ring[i].z - ring[j].z);
    s[k] = run;
  }
  const u = (i, atEnd) => { let k = (i - start + n) % n; if (k === 0 && atEnd) k = n; return 1 - s[k] / run; };
  return { u, length: run };
}

/* ---------- mesh builder ---------- */
function builder() {
  const pos = [], nor = [], uv = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  function tri(v0, v1, v2) {
    a.fromArray(v0.p); b.fromArray(v1.p); c.fromArray(v2.p);
    const face = b.sub(a).cross(c.sub(a)).normalize().toArray();
    for (const v of [v0, v1, v2]) {
      pos.push(...v.p);
      nor.push(...(v.n || face));
      uv.push(v.t[0] / 1024, 1 - v.t[1] / 1024);
    }
  }
  return {
    tri,
    quad(v0, v1, v2, v3) { tri(v0, v1, v2); tri(v0, v2, v3); },
    geometry(origin = [0, 0, 0]) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.translate(-origin[0], -origin[1], -origin[2]);
      return g;
    },
  };
}
const norm = (x, y, z) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };
const earcut = (pts) => THREE.ShapeUtils.triangulateShape(pts.map(([x, z]) => new THREE.Vector2(x, z)), []);
// a flat (or bent) cap over a ring of vertices, turned to face the asked way
function cap(m, verts, up) {
  for (const f of earcut(verts.map((v) => [v.p[0], v.p[2]]))) {
    const [a, b, c] = f.map((i) => verts[i]);
    const ny = (b.p[2] - a.p[2]) * (c.p[0] - a.p[0]) - (b.p[0] - a.p[0]) * (c.p[2] - a.p[2]);
    if ((ny > 0) === up) m.tri(a, b, c); else m.tri(a, c, b);
  }
}
// a band between two rings of the same count, facing outward when `hi` is above `lo`
function band(m, lo, hi, only) {
  const n = lo.length;
  for (let i = 0; i < n; i++) {
    if (only && !only(i)) continue;
    const j = (i + 1) % n;
    const a = lo(i), b = lo(j, true), c = hi(j, true), d = hi(i);
    m.tri(a, c, b);
    m.tri(a, d, c);
  }
}
const ringFn = (length, f) => Object.defineProperty(f, "length", { value: length });

/* ---------- texture ---------- */
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function valueNoise(seed) {
  const r = rng(seed), size = 256, g = Float32Array.from({ length: size * size }, () => r() * 2 - 1);
  const at = (x, y) => g[((y & 255) << 8) | (x & 255)];
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    let fx = x - xi, fy = y - yi;
    fx *= fx * (3 - 2 * fx); fy *= fy * (3 - 2 * fy);
    const top = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * fx;
    const bot = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * fx;
    return top + (bot - top) * fy;
  };
}

function paint(info) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const g = canvas.getContext("2d", { willReadFrequently: true });
  const rand = rng(71);
  const fill = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };

  const BODY = "#8d3b34", LID = "#6e2523", PINK = [182, 116, 102], DIRT = [74, 55, 36], BROWN = [62, 36, 20];

  // soft dab
  function dab(x, y, r, rgb, alpha, sy = 1) {
    g.save();
    g.translate(x, y);
    g.scale(1, sy);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
    gr.addColorStop(0, `rgba(${rgb},${alpha})`);
    gr.addColorStop(0.6, `rgba(${rgb},${alpha * 0.6})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(-r, -r, r * 2, r * 2);
    g.restore();
  }
  // a patch with a ragged soft edge, built from many faint dabs
  function patch(cx, cy, rx, ry, rgb, alpha, count, r) {
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2, d = Math.pow(rand(), 0.6);
      dab(cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, r * (0.45 + rand()), rgb, alpha * (0.4 + rand() * 0.9));
    }
  }
  const wob = valueNoise(5);
  function inside(x, y, w, h, fn) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fn(); g.restore(); }

  // grounds
  fill(BODY, 0, 0, 1024, 388);
  fill(LID, 0, 388, 1024, 116);
  fill(LID, 0, 504, 604, 396);
  fill(LID, 604, 504, 420, 396);
  fill("#1c100e", 0, 896, 1024, 128);

  /* body wrap: x = 1024 * u, y = 384 at the foot, 0 at the rim */
  const by = (h) => 384 * (1 - h / HB);
  const fx = info.bodyFrontU * 1024, sx = 1024 / info.bodyLength, sy = 384 / HB;
  inside(0, 0, 1024, 388, () => {
    // moulded step under the rim zone and two ribs on each side
    fill("rgba(255,215,200,0.13)", 0, by(0.172) - 3, 1024, 3);
    fill("rgba(40,5,5,0.22)", 0, by(0.172), 1024, 4);
    for (const off of [0.142, -0.142]) {
      for (const d of [-0.018, 0.018]) {
        const x = (fx + (off + d) * sx + 1024) % 1024;
        fill("rgba(255,215,200,0.11)", x - 4, by(0.15), 4, by(0.03) - by(0.15));
        fill("rgba(40,5,5,0.2)", x, by(0.15), 4, by(0.03) - by(0.15));
      }
    }
    // bleached front top
    patch(fx + 35, by(0.178), 150, 30, PINK, 0.16, 300, 19);
    patch(fx + 120, by(0.165), 60, 46, PINK, 0.13, 90, 20);
  });

  /* warning label, laid out in millimetres */
  g.save();
  g.translate(fx + 0.004 * sx, by(0.154));
  g.scale(sx / 1000, sy / 1000);
  g.fillStyle = "rgba(45,8,5,0.35)";
  g.beginPath(); g.roundRect(-58, 1.2, 117, 101, 5); g.fill();
  g.fillStyle = "#d3c7a0";
  g.beginPath(); g.roundRect(-58, 0, 116, 100, 5); g.fill();
  g.save();
  g.clip();
  for (let i = 0; i < 70; i++) dab(-58 + rand() * 116, rand() * 100, 6 + rand() * 16, [150, 116, 58], 0.07);
  for (let i = 0; i < 40; i++) dab(-58 + rand() * 116, rand() * 100, 5 + rand() * 10, [232, 226, 204], 0.12);
  patch(46, 94, 22, 14, [112, 78, 40], 0.14, 80, 5);
  patch(-52, 86, 8, 18, [112, 78, 40], 0.11, 40, 4);
  g.restore();
  const ink = "#1d1916";
  g.fillStyle = g.strokeStyle = ink;
  // invented mark: a warning triangle with a slanted needle and a drop
  g.lineWidth = 4.4; g.lineJoin = "round";
  g.beginPath(); g.moveTo(0, 7); g.lineTo(24, 44); g.lineTo(-24, 44); g.closePath(); g.stroke();
  g.beginPath(); g.moveTo(-10, 39); g.lineTo(2.5, 22.5); g.lineTo(6, 25.5); g.closePath(); g.fill();
  g.lineWidth = 2.4; g.lineCap = "round";
  g.beginPath(); g.moveTo(2, 22); g.lineTo(8, 29); g.moveTo(5, 24.5); g.lineTo(8.5, 20.5); g.stroke();
  g.beginPath(); g.moveTo(9, 33); g.quadraticCurveTo(15, 40, 9, 40); g.quadraticCurveTo(3, 40, 9, 33); g.fill();
  g.textAlign = "center"; g.textBaseline = "alphabetic";
  g.font = "900 27px Arial, Helvetica, sans-serif";
  g.fillText("SHARPS", 0, 70, 104);
  g.fillRect(-50, 74, 100, 2.2);
  g.font = "700 9px Arial, Helvetica, sans-serif";
  g.fillText("USED NEEDLES AND BLADES", 0, 85, 104);
  g.fillText("DO NOT OPEN OR REFILL", 0, 95, 104);
  // fill line above the label
  g.restore();
  g.save();
  g.translate(fx + 0.004 * sx, by(0.163));
  g.scale(sx / 1000, sy / 1000);
  g.fillStyle = "rgba(25,8,6,0.72)";
  for (let x = -56; x < 56; x += 1) if (Math.abs(x) > 19 && ((x + 56) % 9) < 6) g.fillRect(x, -1, 1.1, 1.8);
  g.font = "700 7px Arial, Helvetica, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("FILL LINE", 0, 0);
  g.restore();

  inside(0, 0, 1024, 388, () => {
    // grime under the overhang: deepest at the back and in places
    for (let x = 0; x < 1024; x += 3) {
      const n = wob(x / 55, 3.3) * 0.6 + wob(x / 17, 9.1) * 0.4;
      const depth = Math.max(4, 20 + n * 46);
      const thick = Math.max(0.15, 0.75 + wob(x / 38, 21.5) * 1.3);
      for (let k = 0; k < 5; k++) {
        const t = Math.pow(rand(), 1.3);
        dab(x + rand() * 10 - 5, by(HS) - 16 + t * (depth + 10), 4 + rand() * 10, DIRT, 0.11 * thick * (1 - t * 0.55));
      }
    }
    // dirt along the foot
    for (let x = 0; x < 1024; x += 3) {
      const n = wob(x / 70, 1.7) * 0.65 + wob(x / 19, 6.2) * 0.45;
      const h = Math.max(8, 34 + n * 46);
      for (let k = 0; k < 8; k++) {
        const d = Math.pow(rand(), 1.7);
        dab(x + rand() * 8 - 4, 388 - d * h, 5 + rand() * 11, DIRT, 0.13 * (1.15 - d * 0.5));
      }
    }
    for (const [ox, w, h] of [[-150, 60, 46], [185, 48, 58], [430, 70, 40]]) patch((fx + ox + 1024) % 1024, 384, w, h, DIRT, 0.12, 180, 10);
  });

  /* lid side: y 390 top of bevel, 414 top of skirt, 478 foot of skirt, 502 inner edge of the lip */
  const lx = info.lidFrontU * 1024, lsx = 1024 / info.lidLength;
  inside(0, 388, 1024, 116, () => {
    fill("rgba(255,205,190,0.13)", 0, 411, 1024, 4);
    fill("rgba(35,5,5,0.2)", 0, 415, 1024, 3);
    fill("rgba(255,205,190,0.1)", 0, 462, 1024, 3);
    fill("rgba(35,5,5,0.25)", 0, 465, 1024, 4);
    patch(lx + 40, 405, 180, 18, PINK, 0.11, 260, 16);
    patch(lx + 100, 430, 70, 26, PINK, 0.075, 90, 16);
    for (let x = 0; x < 1024; x += 4) {
      const n = wob(x / 45, 12.4);
      dab(x + rand() * 6, 476 + rand() * 6, 5 + rand() * 7 + Math.max(0, n) * 8, DIRT, 0.14);
      for (let k = 0; k < 3; k++) dab(x + rand() * 5, 486 + rand() * 18, 7 + rand() * 7, DIRT, 0.24);
    }
  });

  /* lid deck: 3000 px a metre, front at the bottom */
  const dx = (x) => (x + 0.1) * 3000, dz = (z) => 506 + (z + 0.065) * 3000;
  inside(0, 504, 604, 396, () => {
    patch(dx(0.03), dz(0.047), 230, 50, PINK, 0.095, 460, 30);
    patch(dx(-0.077), dz(0.025), 40, 90, PINK, 0.08, 110, 24);
    patch(dx(0.07), dz(-0.045), 80, 40, PINK, 0.07, 100, 24);
    // the groove under the flap, so the sill reads apart from the deck
    fill("rgba(35,5,5,0.4)", dx(-SLOT), dz(P5[0]), dx(SLOT) - dx(-SLOT), 8);
    fill("rgba(255,205,190,0.2)", dx(-SLOT), dz(P5[0]) + 8, dx(SLOT) - dx(-SLOT), 5);
    // a little grime where the hood meets the deck
    for (let x = -0.078; x < 0.078; x += 0.003) {
      dab(dx(x), dz(P0[0]) - 2 - rand() * 8, 7 + rand() * 9, DIRT, 0.13);
      dab(dx(x), dz(P5[0]) + rand() * 5, 5 + rand() * 7, DIRT, 0.1);
    }
  });

  /* hood: top unrolled at 610..1024 x 510..724, ends at 610..824, flap at 830..1020 */
  inside(604, 504, 420, 226, () => {
    patch(830, 660, 170, 38, PINK, 0.095, 240, 24);
    patch(930, 600, 50, 40, PINK, 0.07, 60, 20);
    fill("rgba(255,205,190,0.16)", 604, info.hoodLipY - 9, 420, 4);
    fill("rgba(35,5,5,0.18)", 604, info.hoodLipY - 4, 420, 3);
    for (let x = 604; x < 1024; x += 5) dab(x, 512 + rand() * 5, 6 + rand() * 7, DIRT, 0.14);
  });
  inside(604, 732, 220, 164, () => {
    for (let x = 610; x < 824; x += 4) dab(x, 884 + rand() * 8, 7 + rand() * 9, DIRT, 0.15);
  });
  fill("#541c1b", 828, 732, 196, 70);
  inside(828, 732, 196, 70, () => {
    patch(960, 750, 50, 18, PINK, 0.08, 50, 10);
    fill("rgba(255,205,190,0.3)", 828, 736, 196, 3);
    fill("rgba(35,5,5,0.3)", 828, 741, 196, 3);
    for (let x = 828; x < 1024; x += 5) dab(x, 776 + rand() * 6, 4 + rand() * 6, DIRT, 0.18);
  });

  /* body top: a red rim round a dark mouth (0..200 x 898..1022) */
  g.fillStyle = "#6c2824";
  g.fillRect(0, 898, 200, 126);
  g.fillStyle = "#130a09";
  g.beginPath(); g.roundRect(9, 906, 182, 108, 18); g.fill();
  /* inside of the slot (210..330): black at the back, a dull red at the mouth */
  const slotGr = g.createLinearGradient(0, 900, 0, 1020);
  slotGr.addColorStop(0, "#3a1512");
  slotGr.addColorStop(0.45, "#0d0605");
  slotGr.addColorStop(1, "#2a100e");
  fill(slotGr, 208, 896, 126, 128);
  /* bottom (340..540), inside of the lid's skirt (550..750) */
  fill("#732c27", 340, 896, 204, 128);
  patch(440, 960, 100, 60, DIRT, 0.14, 260, 16);
  g.strokeStyle = "rgba(35,8,6,0.35)"; g.lineWidth = 3;
  g.beginPath(); g.roundRect(356, 910, 168, 98, 14); g.stroke();
  fill("#3d1614", 548, 896, 208, 128);

  /* the one dried run, from the slot, over the deck, down the lid and onto the body */
  const RUN = -0.043;
  function run(x0, y0, x1, y1, w0, w1, alpha, seed, scaleX = 1) {
    const len = Math.hypot(x1 - x0, y1 - y0), steps = Math.ceil(len / 1.6);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const w = (w0 + (w1 - w0) * t) * (1 + 0.4 * wob(i / 9, seed) + 0.18 * wob(i / 3, seed + 4));
      const x = x0 + (x1 - x0) * t + (wob(i / 19, seed + 9) * 6 + wob(i / 5, seed + 2) * 1.6) * scaleX * Math.sin(Math.PI * t);
      const y = y0 + (y1 - y0) * t;
      dab(x, y, w, BROWN, alpha);
      if (rand() < 0.5) dab(x + (rand() < 0.5 ? -1 : 1) * w * 0.55, y, w * 0.55, BROWN, alpha * 0.55);
    }
  }
  inside(0, 504, 604, 396, () => {
    patch(dx(RUN), dz(0.031), 26, 10, BROWN, 0.2, 60, 7);
    run(dx(RUN), dz(P5[0]), dx(RUN - 0.004), dz(0.062), 14, 12, 0.3, 21);
  });
  inside(0, 388, 1024, 116, () => run(lx + (RUN - 0.004) * lsx, 388, lx + (RUN - 0.005) * lsx, 504, 7.5, 7, 0.34, 33, 0.6));
  inside(0, 0, 1024, 388, () => {
    const x = fx + (RUN - 0.0045) * sx;
    run(x, by(HS) - 8, x + 3, by(0.128), 9, 4.5, 0.3, 45);
    dab(x + 3, by(0.126), 8, BROWN, 0.55, 1.25);
    dab(x + 3, by(0.1255), 4, BROWN, 0.5, 1.2);
  });
  inside(828, 732, 196, 70, () => patch(874, 764, 14, 12, BROWN, 0.22, 36, 6));

  /* fine grain and a slow unevenness everywhere */
  const img = g.getImageData(0, 0, 1024, 1024), d = img.data;
  const fine = valueNoise(11), slow = valueNoise(23), mid = valueNoise(37);
  for (let y = 0; y < 1024; y++) {
    for (let x = 0; x < 1024; x++) {
      const i = (y * 1024 + x) * 4;
      const k = 1 + fine(x / 1.7, y / 1.7) * 0.065 + slow(x / 85, y / 85) * 0.075 + mid(x / 27, y / 27) * 0.035;
      d[i] *= k; d[i + 1] *= k; d[i + 2] *= k;
    }
  }
  g.putImageData(img, 0, 0);
  return canvas;
}

/* ---------- the model ---------- */
export default function make() {
  const foot = outline(BODY_FOOT), rim = outline(BODY_RIM);
  const lidOut = outline(LID_OUT, true), lidTop = outline(LID_TOP, true), lidDeck = outline(LID_DECK, true);
  const atHS = BODY_FOOT.map((v, i) => v + (BODY_RIM[i] - v) * (HS / HB) + (i < 2 ? 0.0006 : 0));
  const inner = outline(atHS, true);
  const bodyW = wrapU(rim), lidW = wrapU(lidOut);
  const n = lidOut.length;

  // the front edge runs from point 3 to 5; point 4 between them bends it, barely up
  const lift = lidOut.map((p) => LIFT * THREE.MathUtils.clamp((p.x / 0.1 + p.z / 0.065 - 1.1) / 0.6, 0, 1));
  lift[4] = LIFT * 0.22;

  const hoodLen = [0];
  [P0, P1, P2, P3].reduce((a, b) => (hoodLen.push(hoodLen.at(-1) + Math.hypot(b[0] - a[0], b[1] - a[1])), b));
  const hoodTotal = hoodLen.at(-1);
  const hoodY = (k) => 514 + (hoodLen[k] / hoodTotal) * 200;

  // front centre of the wraps: x = 0 on the front edge
  const frontU = (ring, w, i) => w.u(i) - ring[i].x / w.length;
  const texture = new THREE.CanvasTexture(paint({
    bodyFrontU: frontU(rim, bodyW, 3), bodyLength: bodyW.length,
    lidFrontU: frontU(lidOut, lidW, 3), lidLength: lidW.length, hoodLipY: 714,
  }));
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const material = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.62, metalness: 0 });
  const thin = material.clone();
  thin.side = THREE.DoubleSide;

  const group = new THREE.Group();
  group.name = "sharps container";

  /* body */
  const body = builder();
  const slope = (BODY_RIM[0] - BODY_FOOT[0]) / HB;
  const wall = (ring, y) => ringFn(ring.length, (i, end) => ({
    p: [ring[i].x, y, ring[i].z], n: norm(ring[i].nx, -slope, ring[i].nz),
    t: [bodyW.u(i, end) * 1024, 384 * (1 - y / HB)],
  }));
  band(body, wall(foot, 0), wall(rim, HB));
  cap(body, foot.map((p) => ({ p: [p.x, 0, p.z], n: [0, -1, 0], t: [442 + p.x * 1100, 960 - p.z * 1100] })), false);
  cap(body, rim.map((p) => ({ p: [p.x, HB, p.z], n: [0, 1, 0], t: [100 + p.x * 1070, 961 + p.z * 1070] })), true);
  const bodyMesh = new THREE.Mesh(body.geometry(), material);
  bodyMesh.name = "body";
  group.add(bodyMesh);

  /* lid */
  const lid = builder();
  const Y = (y, i) => y + lift[i];
  const deckT = (x, z) => [(x + 0.1) * 3000, 506 + (z + 0.065) * 3000];
  // normals of the deck lean with the popped corner
  const deckN = lidDeck.map((p, i) => norm(-lift[i] * p.nx * 9, 1, -lift[i] * p.nz * 9));
  const side = (ring, y, py, normal) => ringFn(n, (i, end) => ({
    p: [ring[i].x, Y(y, i), ring[i].z], n: normal(ring[i], i), t: [lidW.u(i, end) * 1024, py],
  }));
  const flat = (p) => [p.nx, 0, p.nz];
  // underside of the overhang
  band(lid, side(inner, HS, 502, () => [0, -1, 0]), side(lidOut, HS, 478, () => [0, -1, 0]));
  band(lid, side(lidOut, HS, 478, flat), side(lidTop, HT, 414, flat));
  band(lid, side(lidTop, HT, 414, flat), side(lidDeck, HD, 390, (p, i) => deckN[i]));
  // inside of the skirt, only where the lid has come up off its rim
  const darkT = (i, y) => [556 + i * 11, 900 + (HD - y) * 3000];
  const insideRing = (y) => ringFn(n, (i) => ({ p: [inner[i].x, Y(y, i), inner[i].z], n: [-inner[i].nx, 0, -inner[i].nz], t: darkT(i, y) }));
  band(lid, insideRing(HB + 0.006), insideRing(HS), (i) => lift[i] > 0 || lift[(i + 1) % n] > 0);
  cap(lid, inner.map((p, i) => ({ p: [p.x, Y(HB + 0.006, i), p.z], t: [100 + p.x * 700, 961 + p.z * 700] })), false);

  // deck: a ring from the lid's edge to the foot of the hood
  const deck = lidDeck.map((p, i) => ({ p: [p.x, Y(HD, i), p.z], n: deckN[i], t: deckT(p.x, p.z) }));
  const hole = [[-P0[2], P0[0]], [P0[2], P0[0]], [P5[2], P5[0]], [SLOT, P5[0]], [-SLOT, P5[0]], [-P5[2], P5[0]]]
    .map(([x, z]) => ({ p: [x, HD, z], n: [0, 1, 0], t: deckT(x, z) }));
  const flatPts = (l) => l.map((v) => new THREE.Vector2(v.p[0], v.p[2]));
  const all = deck.concat(hole);
  for (const f of THREE.ShapeUtils.triangulateShape(flatPts(deck), [flatPts(hole)])) {
    const [a, b, c] = f.map((i) => all[i]);
    const ny = (b.p[2] - a.p[2]) * (c.p[0] - a.p[0]) - (b.p[0] - a.p[0]) * (c.p[2] - a.p[2]);
    if (ny > 0) lid.tri(a, b, c); else lid.tri(a, c, b);
  }

  /* hood */
  const hv = (x, P, k, normal) => ({ p: [x, HD + P[1], P[0]], n: normal, t: [817 + x * 2600, hoodY(k)] });
  const nb = norm(0, 0.35, -1), n1 = norm(0, 0.8, -0.6), n2 = norm(0, 1, 0.02), n3 = norm(0, 0.85, 0.5);
  lid.quad(hv(P0[2], P0, 0, nb), hv(-P0[2], P0, 0, nb), hv(-P1[2], P1, 1, n1), hv(P1[2], P1, 1, n1));
  lid.quad(hv(P1[2], P1, 1, n1), hv(-P1[2], P1, 1, n1), hv(-P2[2], P2, 2, n2), hv(P2[2], P2, 2, n2));
  {
    const a = hv(P2[2], P2, 2, n2), b = hv(-P2[2], P2, 2, n2);
    const c = hv(-P3[2], P3, 3, n3), d = hv(-SLOT, P3, 3, n3), e = hv(SLOT, P3, 3, n3), f = hv(P3[2], P3, 3, n3);
    lid.tri(a, b, d); lid.tri(b, c, d); lid.tri(a, d, e); lid.tri(a, e, f);
  }
  // cheeks either side of the slot
  const front = (x, P, t) => ({ p: [x, HD + P[1], P[0]], t });
  for (const [outer3, outer5, s] of [[P3[2], P5[2], 1], [-P3[2], -P5[2], -1]]) {
    const t = (x, y) => [717 + x * 1300, 880 - y * 3000];
    const a = front(s * SLOT, P5, t(s * SLOT, 0)), b = front(outer5, P5, t(outer5, 0));
    const c = front(outer3, P3, t(outer3, P3[1])), d = front(s * SLOT, P3, t(s * SLOT, P3[1]));
    if (s > 0) lid.quad(a, b, c, d); else lid.quad(b, a, d, c);
  }
  // ends
  for (const s of [1, -1]) {
    const v = [P0, P1, P2, P3, P5].map((P) => ({ p: [s * P[2], HD + P[1], P[0]], t: [717 - s * P[0] * 2600, 884 - P[1] * 3000] }));
    for (const [i, j, k] of [[0, 4, 3], [0, 3, 2], [0, 2, 1]]) {
      if (s > 0) lid.tri(v[i], v[k], v[j]); else lid.tri(v[i], v[j], v[k]);
    }
  }
  // the dark mouth
  const cav = (x, z, y, tx, ty) => ({ p: [x, HD + y, z], t: [tx, ty] });
  const lipL = cav(-SLOT, P3[0], P3[1], 215, 902), lipR = cav(SLOT, P3[0], P3[1], 325, 902);
  const deepL = cav(-SLOT, DEEP[0], DEEP[1], 215, 956), deepR = cav(SLOT, DEEP[0], DEEP[1], 325, 956);
  const sillL = cav(-SLOT, P5[0], 0, 215, 1016), sillR = cav(SLOT, P5[0], 0, 325, 1016);
  lid.quad(lipL, deepL, deepR, lipR);
  lid.quad(deepL, sillL, sillR, deepR);
  lid.tri(lipL, sillL, deepL);
  lid.tri(lipR, deepR, sillR);

  const lidMesh = new THREE.Mesh(lid.geometry([0, HB, 0]), material);
  lidMesh.name = "lid";
  lidMesh.position.y = HB;
  group.add(lidMesh);

  /* flap: a thin sheet hinged at the sill, caught half open */
  const flap = builder();
  const hinge = [HD + 0.0006, P5[0] - 0.0025];
  const bend = [HD + 0.0095, 0.0145], tip = [HD + 0.012, 0.0025];
  const W = SLOT - 0.001; // meets the slot's sides, so it hangs from something
  const fv = (x, [y, z], ty) => ({ p: [x, y, z], t: [926 + x * 1650, ty] });
  flap.quad(fv(-W, hinge, 796), fv(W, hinge, 796), fv(W, bend, 752), fv(-W, bend, 752));
  flap.quad(fv(-W, bend, 752), fv(W, bend, 752), fv(W, tip, 733), fv(-W, tip, 733));
  const flapMesh = new THREE.Mesh(flap.geometry([0, hinge[0], hinge[1]]), thin);
  flapMesh.name = "flap";
  flapMesh.position.set(0, hinge[0] - HB, hinge[1]);
  lidMesh.add(flapMesh);

  return group;
}
