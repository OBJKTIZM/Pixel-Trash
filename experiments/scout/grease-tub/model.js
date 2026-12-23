import * as THREE from "three";

// One-pound wheel-bearing grease tub, lid gone. Metres, Y up, front +Z.
const MM = 0.001;
const SIDES = 13;
const STEP = (Math.PI * 2) / SIDES;
const SPLIT = 0.9; // angle of the split, from +Z towards +X

// Profile, up the outside, over the rolled rim: radius, height, arc length (mm)
const F = { r: 47.5, y: 0, s: 0 };
const W = { r: 50.4, y: 92.4, s: 92.5 };
const B = { r: 52.8, y: 94.2, s: 95.5 };
const T = { r: 51.8, y: 99.3, s: 100.7 };
const I = { r: 49.0, y: 100, s: 103.6 };

/* ---------------- texture layout (512 px) ---------------- */
const TEX = 512;
const OUT = { base: 262, k: 2.45 };            // outer strip: py = base - s*k
const INNER = { top: 278, bottom: 342, y0: 55, y1: 100 };
const GREASE = { cx: 108, cy: 430, k: 1.6 };   // px per mm, top view
const BOTTOM = { cx: 290, cy: 430, k: 1.5 };
const CIRC = 314;                              // mm round the tub

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas() {
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  return c;
}

// soft round dab; wraps round the outer strip when asked
function dab(g, x, y, rx, ry, rgb, a, rot = 0, wrap = false) {
  const xs = wrap ? [x - TEX, x, x + TEX] : [x];
  for (const px of xs) {
    if (px + rx < 0 || px - rx > TEX) continue;
    g.save();
    g.translate(px, y);
    g.rotate(rot);
    g.scale(rx, ry);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(0.55, `rgba(${rgb},${a * 0.7})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.beginPath();
    g.arc(0, 0, 1, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
}

function valueNoise(seed, cell) {
  const r = rng(seed);
  const n = Math.ceil(TEX / cell) + 1;
  const v = Array.from({ length: n * n }, () => r() * 2 - 1);
  return (x, y) => {
    const fx = x / cell, fy = y / cell;
    const ix = Math.floor(fx), iy = Math.floor(fy);
    let tx = fx - ix, ty = fy - iy;
    tx = tx * tx * (3 - 2 * tx);
    ty = ty * ty * (3 - 2 * ty);
    const w = n - 1; // wraps left to right
    const a = v[(ix % w) + iy * n], b = v[((ix + 1) % w) + iy * n];
    const c = v[(ix % w) + (iy + 1) * n], d = v[((ix + 1) % w) + (iy + 1) * n];
    return (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty;
  };
}

function grain(g) {
  const img = g.getImageData(0, 0, TEX, TEX);
  const fine = rng(11), slow = valueNoise(23, 64), mid = valueNoise(31, 16);
  const d = img.data;
  let prev = 0;
  for (let y = 0; y < TEX; y++) {
    for (let x = 0; x < TEX; x++) {
      const i = (y * TEX + x) * 4;
      const n = fine() - 0.5;
      const m = 1 + (n + prev) * 0.055 + slow(x, y) * 0.07 + mid(x, y) * 0.03;
      prev = n;
      d[i] *= m;
      d[i + 1] *= m;
      d[i + 2] *= m;
    }
  }
  g.putImageData(img, 0, 0);
}

/* ---- print, drawn in millimetres round the tub and up it ---- */
function print(g) {
  const sx = TEX / CIRC, sy = OUT.k;
  const py = (h) => OUT.base - h * sy;
  const cream = "#b9a885", red = "#69302a";

  g.fillStyle = cream;
  g.fillRect(0, py(73), TEX, py(19) - py(73));
  g.fillStyle = red;
  g.fillRect(0, py(70.6), TEX, 3);
  g.fillRect(0, py(21.8), TEX, 3);

  const at = (xmm, h, draw) => {
    g.save();
    g.translate(xmm * sx, py(h));
    g.scale(sx, sy);
    draw();
    g.restore();
  };
  const word = (t, xmm, h, size, width, weight = "900") =>
    at(xmm, h, () => {
      g.font = `${weight} ${size}px "Arial Narrow", "Helvetica Neue", Arial, sans-serif`;
      g.textAlign = "center";
      g.textBaseline = "alphabetic";
      g.fillStyle = red;
      g.fillText(t, 0, 0, width);
    });

  const front = 157;
  word("HOLLIS", front, 54.5, 19, 68);
  at(front, 50.5, () => {
    g.fillStyle = red;
    g.fillRect(-35, -0.8, 70, 1.6);
  });
  word("WHEEL BEARING", front, 41, 10, 70, "800");
  word("GREASE", front, 28.5, 14.5, 66);
  word("HI-TEMP  LITHIUM  •  1 LB", front, 23, 4.6, 66, "700");

  // a roller bearing, left of the name
  at(front - 56, 46, () => {
    g.strokeStyle = red;
    g.fillStyle = red;
    g.lineWidth = 3;
    g.beginPath(); g.arc(0, 0, 14, 0, 7); g.stroke();
    g.beginPath(); g.arc(0, 0, 6, 0, 7); g.stroke();
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      g.beginPath(); g.arc(Math.cos(a) * 10, Math.sin(a) * 10, 2.5, 0, 7); g.fill();
    }
  });

  // back panel
  for (const back of [0, CIRC]) { // it straddles the texture's seam
    word("REPACK BEARINGS", back, 60, 8, 70, "800");
    ["Clean and dry all parts first.", "Work grease in between the",
     "rollers by hand. Do not mix", "with other types of grease.",
     "Keep lid on. Keep clean."].forEach((t, i) => word(t, back, 51 - i * 5.6, 4.6, 70, "600"));
  }
}

// finger swipes, as curves in mm: start, bend, end (x round, h up), width
const TRACKS = [
  [[213, 101], [214, 68], [199, 45], 8.5],
  [[225, 104], [236, 70], [216, 27], 11],
  [[238, 103], [252, 72], [233, 35], 10.5],
  [[249, 99], [261, 82], [252, 59], 8],
];
const along = ([a, b, c], t) => [0, 1].map((i) =>
  (1 - t) * (1 - t) * a[i] + 2 * t * (1 - t) * b[i] + t * t * c[i]);

function smears(g) {
  const sx = TEX / CIRC, sy = OUT.k;
  const py = (h) => OUT.base - h * sy;
  const r = rng(5);
  const g2 = () => (r() + r() + r()) / 1.5 - 1;
  const mm = (x, h, rx, ry, rgb, a, rot = 0) => dab(g, x * sx, py(h), rx * sx, ry * sy, rgb, a, rot, true);

  // print scuffed and faded where the hand has been
  for (let i = 0; i < 460; i++) {
    const x = 213 + g2() * 34, h = 46 + g2() * 38;
    mm(x, h, 2 + r() * 5, 1.5 + r() * 4, "116,58,46", 0.17);
  }
  // thin brown film round the swipes
  for (let i = 0; i < 300; i++) {
    const x = 221 + g2() * 30, h = 76 + g2() * 36;
    mm(x, h, 3 + r() * 7, 3 + r() * 7, "54,36,22", 0.085);
  }
  // over the rim, thick on the far side of the split, a thumb on the near side
  for (let i = 0; i < 520; i++) {
    const x = 224 + g2() * 30, h = 100 + g2() * 9;
    if (x < 204) continue;
    mm(x, h, 1.5 + r() * 4.5, 1.2 + r() * 3.5, "22,15,9", 0.21);
  }
  // a thumb print dragged down off the rim, the near side of the split
  for (let i = 0; i < 70; i++) {
    const t = i / 69;
    mm(188 + t * 6 + g2() * 2.5, 101 - t * 17, 1.5 + r() * 2.5, 1.2 + r() * 2, "30,21,13", 0.11 * (1 - t * 0.6));
  }

  // the swipes: a soft body and broken streaks dragged along it
  for (const [a, b, c, w] of TRACKS) {
    const path = [a, b, c];
    for (let i = 0; i < 70; i++) {
      const t = i / 69;
      const [x, h] = along(path, t);
      const fade = 1 - t * t * 0.7;
      mm(x + g2(), h + g2(), w * 0.52, w * 0.46, "24,17,11", 0.075 * fade);
    }
    for (let s = 0; s < 9; s++) {
      const off = (s / 8 - 0.5) * w * 0.9 + g2() * 0.6;
      const stop = 0.6 + r() * 0.42;
      const dark = 0.08 + r() * 0.24;
      for (let i = 0; i < 80; i++) {
        const t = (i / 79) * stop;
        const [x, h] = along(path, t);
        mm(x + off * (1 - t * 0.3) + g2() * 0.4, h + g2(), 0.8 + r() * 0.8, 1.2 + r() * 1.8,
          "17,12,8", dark * (1 - t * t * 0.6));
      }
    }
    // where the finger pressed and lifted
    for (let i = 0; i < 40; i++) {
      const [x, h] = along(path, 0.9);
      mm(x + g2() * w * 0.5, h + g2() * 6, 1.5 + r() * 3, 1.5 + r() * 3.5, "24,17,11", 0.08);
    }
  }

  // the heel of the hand: a broken wipe joining the swipes under the rim
  for (let i = 0; i < 170; i++) {
    const t = r();
    mm(212 + t * 40 + g2() * 4, 90 - Math.sin(t * Math.PI) * 4 + t * 5 + g2() * 9,
      1.5 + r() * 5, 1 + r() * 3, "26,18,11", 0.12, -0.3);
  }

  // dust stuck in the grease, in little drifts
  const stuck = [[216, 92], [228, 100], [229, 66], [240, 84], [209, 52], [222, 36]];
  for (let i = 0; i < 300; i++) {
    const [x, h] = stuck[Math.floor(r() * stuck.length)];
    const s = 0.3 + r() * 0.55;
    mm(x + g2() * 8, h + g2() * 9, s, s * 0.8, r() < 0.5 ? "140,120,94" : "108,94,76", 0.6);
  }
  for (let i = 0; i < 50; i++) {
    const [x, h] = stuck[Math.floor(r() * stuck.length)];
    mm(x + g2() * 7, h + g2() * 7, 2 + r() * 3, 2 + r() * 3, "132,112,86", 0.1);
  }

  // the split runs on a little as a hairline
  const us = (SPLIT / (Math.PI * 2) + 0.5) * TEX;
  for (let i = 0; i < 30; i++) {
    const t = i / 29;
    dab(g, us + 3 - t * 2 + (r() - 0.5) * 2, py(59 - t * 13), 1.5, 2.6, "34,14,10", 0.85 * (1 - t), 0, true);
  }
}

function paintOuter(g) {
  const py = (s) => OUT.base - s * OUT.k;
  print(g);

  const line = (s, w, rgb, a) => {
    const gr = g.createLinearGradient(0, py(s) - w, 0, py(s) + w);
    gr.addColorStop(0, `rgba(${rgb},0)`);
    gr.addColorStop(0.5, `rgba(${rgb},${a})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(0, py(s) - w, TEX, w * 2);
  };
  // snap ledge under the rim, the roll of the rim, a foot ring
  line(84.5, 4, "222,150,128", 0.3);
  line(82.2, 4, "25,6,4", 0.45);
  line(91.2, 5, "25,6,4", 0.4);
  line(100, 5, "226,160,136", 0.32);
  line(6.5, 4, "222,150,128", 0.22);
  line(4.6, 4, "25,6,4", 0.3);

  smears(g);
}

function paintInner(g) {
  const { top, bottom, y0, y1 } = INNER;
  const py = (y) => bottom - ((y - y0) / (y1 - y0)) * (bottom - top);
  g.fillStyle = "#6a2a25";
  g.fillRect(0, top - 6, TEX, bottom - top + 12);
  const r = rng(8);
  // old grease left clinging above the surface: patchy, never a band
  const high = valueNoise(41, 37), thick = valueNoise(43, 73);
  for (let i = 0; i < 1100; i++) {
    const x = r() * TEX;
    const t = Math.max(0, 0.5 + thick(x, 0));
    const reach = 71 + high(x, 0) * 8;
    dab(g, x, py(reach - r() * r() * 14 + r() * 3), 2 + r() * 8, 2 + r() * 5,
      r() < 0.6 ? "54,30,10" : "84,48,14", 0.2 * t, 0, true);
  }
  // smear carried over the rim
  const us = (222 / CIRC) * TEX;
  for (let i = 0; i < 260; i++) {
    const g2 = (r() + r() + r()) / 1.5 - 1;
    dab(g, us + g2 * 62, py(100 - r() * r() * 20), 2 + r() * 8, 2 + r() * 6, "20,14,9", 0.24, 0, true);
  }
}

// finger gouges in the grease: a curve in mm (x, z) from start to end, width
const GOUGES = [
  [[-27, -4], [-14, -26], [12, -22], 13],
  [[-18, 8], [-2, -8], [21, -9], 11],
  [[-6, 22], [12, 16], [24, 3], 8],
];

function paintGrease(g, hg) {
  const { cx, cy, k } = GREASE;
  g.fillStyle = "#44270e";
  g.beginPath();
  g.arc(cx, cy, 52 * k, 0, 7);
  g.fill();
  const r = rng(14);
  const at = (x, z) => [cx + x * k, cy + z * k];
  const g2 = () => (r() + r() + r()) / 1.5 - 1;
  const mm = (ctx, x, z, rx, rz, rgb, a) => dab(ctx, ...at(x, z), rx * k, rz * k, rgb, a);

  // slow mottling: amber where thin, near black where deep
  for (let i = 0; i < 320; i++) {
    const x = (r() - 0.5) * 94, z = (r() - 0.5) * 94;
    mm(g, x, z, 2 + r() * 8, 2 + r() * 6, r() < 0.5 ? "104,62,18" : "30,16,6", 0.19);
    mm(hg, x, z, 2 + r() * 6, 2 + r() * 5, r() < 0.5 ? "255,255,255" : "0,0,0", 0.11);
  }
  // gouges: a rough-edged trough with a torn lip to one side
  for (const [a, b, c, w] of GOUGES) {
    for (let i = 0; i < 70; i++) {
      const t = i / 69;
      const [x, z] = along([a, b, c], t);
      const s = w * (0.25 + 0.75 * Math.sin(Math.PI * (0.1 + t * 0.75)));
      mm(g, x + g2() * 2, z + g2() * 2, s * 0.42, s * 0.42, "24,12,3", 0.14);
      mm(hg, x + g2(), z + g2(), s * 0.6, s * 0.6, "0,0,0", 0.11);
      const lz = z - s * 0.55 + g2() * 2.4;
      mm(g, x + g2() * 2, lz, s * 0.2, s * 0.17, "148,94,28", 0.17 * r() + 0.04);
      mm(hg, x + g2() * 2, lz, s * 0.3, s * 0.26, "255,255,255", 0.13);
    }
  }
  // dust skin, gathered to one side
  for (let i = 0; i < 160; i++) {
    mm(g, -16 + g2() * 30, 10 + g2() * 30, 2 + r() * 6, 2 + r() * 5, "124,106,80", 0.08);
  }
  // grit sunk in it
  const clumps = [[-22, 6], [15, -27], [24, 14], [-6, 24], [-30, -14], [6, 6]];
  for (let i = 0; i < 230; i++) {
    const c = clumps[Math.floor(r() * clumps.length)];
    const x = c[0] + g2() * 17, z = c[1] + g2() * 14;
    const s = r() < 0.08 ? 1 + r() * 0.7 : 0.35 + r() * 0.45;
    mm(g, x + 0.4, z + 0.5, s, s, "12,7,2", 0.6);
    mm(g, x, z, s, s * 0.8, r() < 0.5 ? "158,134,98" : "104,92,74", 0.8);
    mm(hg, x, z, s, s, "255,255,255", 0.16);
  }
}

function paintBottom(g) {
  const { cx, cy, k } = BOTTOM;
  g.fillStyle = "#6e2b25";
  g.beginPath();
  g.arc(cx, cy, 51 * k, 0, 7);
  g.fill();
  g.lineWidth = 2;
  for (const [rad, col] of [[40, "rgba(25,6,4,0.4)"], [38.5, "rgba(222,150,128,0.3)"]]) {
    g.strokeStyle = col;
    g.beginPath();
    g.arc(cx, cy, rad * k, 0, 7);
    g.stroke();
  }
  g.fillStyle = "rgba(30,8,5,0.45)";
  g.font = "700 14px Arial, sans-serif";
  g.textAlign = "center";
  g.fillText("HDPE 2", cx, cy + 5);
}

function normalFromHeight(h) {
  const src = h.getContext("2d").getImageData(0, 0, TEX, TEX).data;
  const out = canvas();
  const g = out.getContext("2d");
  const img = g.createImageData(TEX, TEX);
  const H = (x, y) => src[(Math.min(TEX - 1, Math.max(0, y)) * TEX + ((x + TEX) % TEX)) * 4] / 255;
  const strength = 7;
  for (let y = 0; y < TEX; y++) {
    for (let x = 0; x < TEX; x++) {
      const nx = -(H(x + 1, y) - H(x - 1, y)) * strength * 0.5;
      const ny = (H(x, y + 1) - H(x, y - 1)) * strength * 0.5;
      const l = Math.hypot(nx, ny, 1);
      const i = (y * TEX + x) * 4;
      img.data[i] = ((nx / l) * 0.5 + 0.5) * 255;
      img.data[i + 1] = ((ny / l) * 0.5 + 0.5) * 255;
      img.data[i + 2] = ((1 / l) * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return out;
}

function textures() {
  const c = canvas(), g = c.getContext("2d");
  const h = canvas(), hg = h.getContext("2d");
  g.fillStyle = "#6d332d";
  g.fillRect(0, 0, TEX, TEX);
  hg.fillStyle = "#808080";
  hg.fillRect(0, 0, TEX, TEX);
  paintOuter(g);
  paintInner(g);
  paintGrease(g, hg);
  paintBottom(g);
  grain(g);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.anisotropy = 8;
  map.name = "grease-tub";
  const normal = new THREE.CanvasTexture(normalFromHeight(h));
  normal.wrapS = THREE.RepeatWrapping;
  normal.name = "grease-tub-normal";
  return { map, normal };
}

/* ---------------- geometry ---------------- */
function builder() {
  const pos = [], nor = [], uv = [];
  return {
    tri(a, b, c) {
      for (const v of [a, b, c]) {
        pos.push(v.p.x, v.p.y, v.p.z);
        nor.push(v.n.x, v.n.y, v.n.z);
        uv.push(v.u, v.v);
      }
    },
    quad(a, b, c, d) {
      this.tri(a, b, c);
      this.tri(a, c, d);
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      return g;
    },
  };
}

const point = (r, a, y) => new THREE.Vector3(Math.sin(a) * r * MM, y * MM, Math.cos(a) * r * MM);
const normalAt = (a, nr, ny) => new THREE.Vector3(Math.sin(a) * nr, ny, Math.cos(a) * nr).normalize();
const uOf = (a) => a / (Math.PI * 2) + 0.5;
const vOut = (s) => 1 - (OUT.base - s * OUT.k) / TEX;
const vIn = (y) => 1 - (INNER.bottom - ((y - INNER.y0) / (INNER.y1 - INNER.y0)) * (INNER.bottom - INNER.top)) / TEX;

export default function make() {
  const { map, normal } = textures();
  const plastic = new THREE.MeshStandardMaterial({
    map, normalMap: normal, roughness: 0.55, metalness: 0, name: "faded red plastic",
  });
  const greaseMat = new THREE.MeshStandardMaterial({
    map, normalMap: normal, roughness: 0.45, metalness: 0, name: "old grease",
  });

  const body = builder();

  // height of the grease where it meets the wall, column by column (0 = split)
  const GH = [69, 66, 67, 71, 74, 76, 73, 69, 66, 68, 72, 74, 72];
  const inner = (y) => F.r + (W.r - F.r) * (y / W.y) - 2;

  // a column of the profile. side: the split's two edges are moved apart
  const column = (k, a, edge) => {
    const rad = edge === "A" ? 3.8 : 0;
    const da = edge === "A" ? -0.075 : edge === "B" ? 0.026 : 0;
    const at = a + da;
    const v = (p, nr, ny, lift = 1) => ({
      p: point(p.r + rad * lift, at, p.y), n: normalAt(at, nr, ny), u: uOf(at), v: vOut(p.s),
    });
    const gy = GH[k];
    return {
      F: { p: point(F.r, a, 0), n: normalAt(a, 1, -0.03), u: uOf(a), v: vOut(0) },
      W: v(W, 1, -0.03),
      W2: v(W, 0.56, -0.83),
      B2: v(B, 0.56, -0.83),
      B: v(B, 0.98, 0.05),
      T: v(T, 0.75, 0.66),
      I: v(I, 0.15, 1),
      In: { p: point(I.r + rad, at, I.y), n: normalAt(at, -1, 0.1), u: uOf(at), v: vIn(I.y) },
      G: { p: point(inner(gy), a, gy), n: normalAt(a, -1, 0.05), u: uOf(a), v: vIn(gy) },
    };
  };

  const cols = [];
  for (let k = 0; k < SIDES; k++) {
    // angles kept continuous for the texture: facet k runs from column k to k+1
    const a = SPLIT + k * STEP;
    cols.push({ a, k });
  }
  const wrapA = (a) => (a > Math.PI ? a - Math.PI * 2 : a);

  const splitTip = { y: 57 };
  const pr = F.r + (W.r - F.r) * (splitTip.y / W.y);
  const tipA = SPLIT + 0.028;
  const P = {
    p: point(pr, tipA, splitTip.y), n: normalAt(tipA, 1, -0.03),
    u: uOf(tipA), v: vOut(splitTip.y),
  };

  for (let k = 0; k < SIDES; k++) {
    const j = (k + 1) % SIDES;
    const a0 = wrapA(cols[k].a);
    const a1 = a0 + STEP;
    const L = column(k, a0, k === 0 ? "B" : null);
    const R = column(j, a1, j === 0 ? "A" : null);

    // outer wall, with the split cut into the two facets beside it
    if (k === 0) {
      const tip = { ...P, u: uOf(a0 + 0.028) };
      body.tri(R.W, L.W, tip);
      body.tri(R.W, tip, L.F);
      body.tri(R.W, L.F, R.F);
    } else if (j === 0) {
      const tip = { ...P, u: uOf(a1 + 0.028) };
      body.tri(L.W, L.F, R.F);
      body.tri(L.W, R.F, tip);
      body.tri(L.W, tip, R.W);
    } else {
      body.quad(L.F, R.F, R.W, L.W);
    }
    body.quad(L.W2, R.W2, R.B2, L.B2); // under the roll
    body.quad(L.B, R.B, R.T, L.T);     // face of the roll
    body.quad(L.T, R.T, R.I, L.I);     // top of the rim
    body.quad(L.In, R.In, R.G, L.G);   // inside wall
  }

  // the two cut edges of the split, showing the wall's thickness
  for (const edge of ["A", "B"]) {
    const c = column(0, SPLIT, edge);
    const pts = [P, c.W, c.B, c.T, c.In, c.G];
    const flat = pts.map((q) => new THREE.Vector2(Math.hypot(q.p.x, q.p.z) / MM, q.p.y / MM));
    const n = new THREE.Vector3(Math.cos(SPLIT), 0, -Math.sin(SPLIT)).multiplyScalar(edge === "A" ? 1 : -1);
    const verts = pts.map((q, i) => ({
      p: q.p, n, u: uOf(SPLIT) + (flat[i].x - 50) * 0.002, v: vOut(flat[i].y),
    }));
    for (const f of THREE.ShapeUtils.triangulateShape(flat, [])) {
      const [a, b, d] = f.map((i) => verts[i]);
      const face = new THREE.Vector3().subVectors(b.p, a.p).cross(new THREE.Vector3().subVectors(d.p, a.p));
      if (face.dot(n) > 0) body.tri(a, b, d);
      else body.tri(a, d, b);
    }
  }

  // bottom
  const bv = (k) => {
    const a = cols[k % SIDES].a;
    const p = point(F.r, a, 0);
    return {
      p, n: new THREE.Vector3(0, -1, 0),
      u: (BOTTOM.cx + (p.x / MM) * BOTTOM.k) / TEX,
      v: 1 - (BOTTOM.cy - (p.z / MM) * BOTTOM.k) / TEX,
    };
  };
  for (let k = 1; k < SIDES - 1; k++) body.tri(bv(0), bv(k + 1), bv(k));

  /* grease: the wall ring, a ring round the scoop, and its floor */
  const gPos = [], gUv = [], idx = [];
  const add = (p) => {
    gPos.push(p.x, p.y, p.z);
    gUv.push((GREASE.cx + (p.x / MM) * GREASE.k) / TEX, 1 - (GREASE.cy + (p.z / MM) * GREASE.k) / TEX);
    return gPos.length / 3 - 1;
  };
  const TAU = Math.PI * 2;
  const outerRing = cols
    .map(({ a, k }) => ({ a: ((a % TAU) + TAU) % TAU, i: add(point(inner(GH[k]), a, GH[k])) }))
    .sort((p, q) => p.a - q.a);
  // x, z, height (mm): a ridge at the front, a deep gouge towards the back
  const innerRing = [
    [3, 24, 74], [26, -1, 67], [9, -24, 55], [-20, -17, 58], [-23, 11, 73],
  ]
    .map(([x, z, y]) => ({
      a: (Math.atan2(x, z) + TAU) % TAU,
      i: add(new THREE.Vector3(x * MM, y * MM, z * MM)),
    }))
    .sort((p, q) => p.a - q.a);
  {
    const no = outerRing.length, ni = innerRing.length;
    const A = (ring, n, i) => ring[i % n].a + (i >= n ? TAU : 0);
    let o = 0, n = 0;
    while (o < no || n < ni) {
      const takeOuter = o < no && (n >= ni || A(outerRing, no, o + 1) <= A(innerRing, ni, n + 1));
      if (takeOuter) {
        idx.push(outerRing[o % no].i, outerRing[(o + 1) % no].i, innerRing[n % ni].i);
        o++;
      } else {
        idx.push(outerRing[o % no].i, innerRing[(n + 1) % ni].i, innerRing[n % ni].i);
        n++;
      }
    }
    for (let i = 1; i < ni - 1; i++) idx.push(innerRing[0].i, innerRing[i].i, innerRing[i + 1].i);
  }
  const grease = new THREE.BufferGeometry();
  grease.setAttribute("position", new THREE.Float32BufferAttribute(gPos, 3));
  grease.setAttribute("uv", new THREE.Float32BufferAttribute(gUv, 2));
  grease.setIndex(idx);
  grease.computeVertexNormals();

  const group = new THREE.Group();
  group.name = "grease tub";
  const tub = new THREE.Mesh(body.geometry(), plastic);
  tub.name = "tub";
  const fill = new THREE.Mesh(grease, greaseMat);
  fill.name = "grease";
  group.add(tub, fill);
  return group;
}
