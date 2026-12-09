import * as THREE from "three";

// Deodorant stick, as found: the cap gone, the stick worn down below the rim, scuffed.
// Metres. Y up, origin on the ground under the middle, front faces +Z.
// Oval 70 x 40 mm at the twist wheel, 140 mm tall to the rim.

const N = 20; // sides around the oval; 4 | N so the ends and faces sit on vertices
const TEX = 512;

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

// ---- the oval rings -------------------------------------------------------
const NOM_RX = 0.0338;
const NOM_RZ = 0.0189;

// arc length fraction around the nominal oval, at each vertex (F[N] = 1)
const F = [];
let PERIM = 0;
{
  const steps = 4000;
  const cum = [0];
  let px = NOM_RX, pz = 0;
  for (let s = 1; s <= steps; s++) {
    const t = (s / steps) * Math.PI * 2;
    const x = NOM_RX * Math.cos(t), z = NOM_RZ * Math.sin(t);
    cum.push(cum[s - 1] + Math.hypot(x - px, z - pz));
    px = x; pz = z;
  }
  PERIM = cum[steps];
  for (let i = 0; i <= N; i++) F.push(cum[Math.round((i / N) * steps)] / PERIM);
}
const PPM = TEX / PERIM; // texture pixels per metre around the band

function ring(y, rx, rz, rib = 1) {
  const pts = [];
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2;
    const k = i % 2 ? rib : 1;
    pts.push({
      x: rx * k * Math.cos(t),
      y,
      z: rz * k * Math.sin(t),
      nx: Math.cos(t) / rx,
      nz: Math.sin(t) / rz,
    });
  }
  for (const p of pts) {
    const l = Math.hypot(p.nx, p.nz);
    p.nx /= l; p.nz /= l;
  }
  return pts;
}

// ---- the texture ----------------------------------------------------------
const SW = { // small swatches at the bottom of the atlas: x, y, w, h
  stick: [4, 434, 120, 74],
  rim: [132, 434, 120, 74],
  inner: [260, 434, 120, 74],
  base: [388, 434, 120, 74],
};
const STRIP_H = 347;      // the body strip: rim at the top
const WHEEL_Y = 352;      // the wheel strip starts here

function paintTexture() {
  const rand = rng(7);
  const c = makeCanvas(TEX, TEX);
  const g = c.getContext("2d");

  // --- body strip: pale plastic, teal bands, invented print
  g.fillStyle = "#d6dad8";
  g.fillRect(0, 0, TEX, STRIP_H + 2);
  g.fillStyle = "#3b7a82";
  g.fillRect(0, 0, TEX, 44);
  g.fillRect(0, 312, TEX, STRIP_H - 312 + 2);
  g.fillStyle = "#e8ecea";
  g.fillRect(0, 44, TEX, 5);
  g.fillRect(0, 307, TEX, 5);

  function fit(text, cx, y, maxW, size, weight, color, spacing = 0) {
    let s = size;
    g.textAlign = "center";
    g.textBaseline = "middle";
    for (;;) {
      g.font = `${weight} ${s}px Arial, Helvetica, sans-serif`;
      if ("letterSpacing" in g) g.letterSpacing = `${spacing}px`;
      if (g.measureText(text).width <= maxW || s < 8) break;
      s -= 2;
    }
    g.fillStyle = color;
    g.fillText(text, cx, y);
    if ("letterSpacing" in g) g.letterSpacing = "0px";
  }

  // front, centred at x = 384
  const fx = 384;
  fit("OLMARE", fx, 100, 152, 54, "bold", "#1f4f57", 3);
  g.fillStyle = "#3b7a82";
  g.fillRect(fx - 72, 136, 144, 3);
  fit("DEODORANT", fx, 160, 144, 24, "bold", "#2c6770", 4);
  fit("INVISIBLE SOLID", fx, 186, 140, 16, "normal", "#4a6c70", 2);
  g.strokeStyle = "#3b7a82";
  g.lineWidth = 4;
  for (let k = 0; k < 3; k++) {
    g.beginPath();
    for (let x = -48; x <= 48; x += 4) {
      const y = 232 + k * 11 + Math.sin(x / 9 + k) * 4;
      if (x === -48) g.moveTo(fx + x, y); else g.lineTo(fx + x, y);
    }
    g.stroke();
  }
  g.fillStyle = "#3b7a82";
  g.beginPath(); g.arc(fx - 52, 270, 15, 0, Math.PI * 2); g.fill();
  fit("48H", fx - 52, 270, 24, 14, "bold", "#e8ecea");
  fit("FRESH LINEN", fx + 22, 266, 82, 15, "bold", "#2c6770", 1);
  fit("NET WT 2.6 OZ (75 g)", fx, 292, 130, 12, "normal", "#4a6c70");

  // back, centred at x = 128
  const bx = 128;
  fit("DIRECTIONS", bx, 76, 150, 20, "bold", "#2c6770", 2);
  g.fillStyle = "#7d8a89";
  for (let k = 0; k < 7; k++) {
    g.fillRect(bx - 78, 96 + k * 12, 150 - (k % 3) * 22, 4);
  }
  fit("WARNING", bx, 196, 120, 16, "bold", "#2c6770", 2);
  for (let k = 0; k < 4; k++) {
    g.fillRect(bx - 78, 212 + k * 11, 140 - (k % 2) * 30, 3);
  }
  // barcode
  g.fillStyle = "#2a3335";
  let bxp = bx - 60;
  for (let k = 0; k < 34; k++) {
    const w = 1 + Math.floor(rand() * 3);
    g.fillRect(bxp, 262, w, 38);
    bxp += w + 1 + Math.floor(rand() * 2);
  }

  // the wear: faded print, bare patches, scuffs, grime
  g.fillStyle = "rgba(200,194,172,0.20)";
  g.fillRect(0, 0, TEX, STRIP_H);
  for (let k = 0; k < 10; k++) {
    const x = rand() * TEX, y = 70 + rand() * 230, r = 20 + rand() * 38;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, "rgba(206,206,196,0.65)");
    gr.addColorStop(1, "rgba(206,206,196,0)");
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // dried product crusted below the rim, front left
  g.fillStyle = "rgba(214,204,168,0.85)";
  for (const [x, w, h] of [[318, 12, 72], [338, 8, 40], [356, 14, 58], [296, 7, 30]]) {
    g.fillRect(x, 40, w, h);
    g.beginPath(); g.arc(x + w / 2, 40 + h, w / 2, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = "rgba(190,176,130,0.5)";
  g.fillRect(300, 40, 70, 8);
  // bottom grime
  const gg = g.createLinearGradient(0, 270, 0, STRIP_H);
  gg.addColorStop(0, "rgba(70,62,48,0)");
  gg.addColorStop(1, "rgba(70,62,48,0.45)");
  g.fillStyle = gg;
  g.fillRect(0, 270, TEX, STRIP_H - 270);

  // --- wheel strip: slate plastic with a rib shadow at each odd vertex
  g.fillStyle = "#56656b";
  g.fillRect(0, WHEEL_Y, TEX, 80);
  for (let i = 1; i < N; i += 2) {
    const x = (1 - F[i]) * TEX;
    for (const ox of [0, TEX]) {
      const gr = g.createLinearGradient(x - 9 + ox, 0, x + 9 + ox, 0);
      gr.addColorStop(0, "rgba(20,26,28,0)");
      gr.addColorStop(0.5, "rgba(20,26,28,0.75)");
      gr.addColorStop(1, "rgba(20,26,28,0)");
      g.fillStyle = gr;
      g.fillRect(x - 9 + ox, WHEEL_Y, 18, 80);
    }
  }
  g.fillStyle = "rgba(190,200,200,0.22)";
  g.fillRect(0, WHEEL_Y, TEX, 9); // the worn lip at the top
  g.fillStyle = "rgba(60,52,40,0.4)";
  g.fillRect(0, WHEEL_Y + 62, TEX, 18);

  // --- swatches
  const [sx, sy, sw, sh] = SW.stick;
  g.fillStyle = "#e4dcc4";
  g.fillRect(sx, sy, sw, sh);
  for (let k = 0; k < 40; k++) {
    g.fillStyle = rand() < 0.5 ? "rgba(150,140,110,0.35)" : "rgba(255,250,235,0.5)";
    const w = 3 + rand() * 14, h = 2 + rand() * 6;
    g.fillRect(sx + rand() * (sw - w), sy + rand() * (sh - h), w, h);
  }
  g.fillStyle = "rgba(120,100,70,0.35)"; // grit stuck in the wax
  for (let k = 0; k < 60; k++) g.fillRect(sx + rand() * sw, sy + rand() * sh, 2, 2);

  const [rx0, ry0, rw, rh] = SW.rim;
  g.fillStyle = "#c4cac8";
  g.fillRect(rx0, ry0, rw, rh);
  const [ix, iy, iw, ih] = SW.inner;
  g.fillStyle = "#3a4043";
  g.fillRect(ix, iy, iw, ih);
  g.fillStyle = "rgba(230,222,190,0.5)"; // dried residue on the inside wall
  for (let k = 0; k < 8; k++) g.fillRect(ix + rand() * iw, iy + rand() * 20, 4 + rand() * 8, 6 + rand() * 24);
  const [bx0, by0, bw, bh] = SW.base;
  g.fillStyle = "#4a585d";
  g.fillRect(bx0, by0, bw, bh);

  // --- speckle and scratches over everything
  for (let k = 0; k < 900; k++) {
    g.fillStyle = rand() < 0.6 ? "rgba(60,54,44,0.22)" : "rgba(255,255,250,0.22)";
    g.fillRect(rand() * TEX, rand() * 500, 1 + rand() * 2, 1 + rand() * 2);
  }
  g.lineWidth = 1;
  for (let k = 0; k < 90; k++) {
    const x = rand() * TEX, y = rand() * 425;
    const a = rand() * Math.PI, l = 8 + rand() * 40;
    g.strokeStyle = rand() < 0.55 ? "rgba(250,250,245,0.55)" : "rgba(40,36,30,0.35)";
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---- geometry builder -----------------------------------------------------
function build() {
  const out = [{ p: [], n: [], uv: [] }, { p: [], n: [], uv: [] }]; // body, stick

  const norm = (v) => {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  };
  const toUV = (px, py) => [px / TEX, 1 - py / TEX];

  // one triangle; the winding follows the hint normals
  function tri(m, P, Nn, UV, flat) {
    const a = P[0], b = P[1], c = P[2];
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let fn = [
      e1[1] * e2[2] - e1[2] * e2[1],
      e1[2] * e2[0] - e1[0] * e2[2],
      e1[0] * e2[1] - e1[1] * e2[0],
    ];
    const len = Math.hypot(fn[0], fn[1], fn[2]);
    if (len < 1e-12) return;
    const h = [Nn[0][0] + Nn[1][0] + Nn[2][0], Nn[0][1] + Nn[1][1] + Nn[2][1], Nn[0][2] + Nn[1][2] + Nn[2][2]];
    let idx = [0, 1, 2];
    if (fn[0] * h[0] + fn[1] * h[1] + fn[2] * h[2] < 0) {
      idx = [0, 2, 1];
      fn = [-fn[0], -fn[1], -fn[2]];
    }
    const fnn = norm(fn);
    const o = out[m];
    for (const i of idx) {
      o.p.push(...P[i]);
      o.n.push(...(flat ? fnn : Nn[i]));
      o.uv.push(...UV[i]);
    }
  }

  // a band of quads between two rings; uvFn(point, f) gives pixel coordinates
  function band(A, B, { m = 0, flat = false, uvFn }) {
    const hint = [];
    for (let i = 0; i < N; i++) {
      const a = A[i], b = B[i];
      const dxz = (b.x - a.x) * a.nx + (b.z - a.z) * a.nz;
      const dy = b.y - a.y;
      hint.push(norm([a.nx * dy, -dxz, a.nz * dy]));
    }
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      const fi = F[i], fj = F[i + 1];
      const pa0 = A[i], pa1 = A[j], pb0 = B[i], pb1 = B[j];
      const P = (p) => [p.x, p.y, p.z];
      const U = (p, f) => toUV(...uvFn(p, f));
      tri(m, [P(pa0), P(pa1), P(pb1)], [hint[i], hint[j], hint[j]], [U(pa0, fi), U(pa1, fj), U(pb1, fj)], flat);
      tri(m, [P(pa0), P(pb1), P(pb0)], [hint[i], hint[j], hint[i]], [U(pa0, fi), U(pb1, fj), U(pb0, fi)], flat);
    }
  }

  // a flat fan from a centre point to a ring
  function fan(R, center, up, { m = 0, uvFn }) {
    const P = (p) => [p.x, p.y, p.z];
    const hint = [0, up, 0];
    for (let i = 0; i < N; i++) {
      const a = R[i], b = R[(i + 1) % N];
      tri(m, [P(center), P(a), P(b)], [hint, hint, hint], [toUV(...uvFn(center)), toUV(...uvFn(a)), toUV(...uvFn(b))], true);
    }
  }

  // uv helpers
  const swMap = (key, u, t) => {
    const [x, y, w, h] = SW[key];
    return [x + 8 + u * (w - 16), y + 8 + Math.min(1, Math.max(0, t)) * (h - 16)];
  };
  const swPlan = (key, p, rx, rz) => {
    const [x, y, w, h] = SW[key];
    return [x + 8 + ((p.x + rx) / (2 * rx)) * (w - 16), y + 8 + ((p.z + rz) / (2 * rz)) * (h - 16)];
  };

  // ---- rings (y, rx, rz)
  const W0 = ring(0, 0.0350, 0.0208, 0.962);
  const W1 = ring(0.0235, 0.0350, 0.0208, 0.962);
  const S = ring(0.0255, NOM_RX, NOM_RZ);
  const T = ring(0.140, 0.0333, 0.0185);   // rim, outside
  const R = ring(0.140, 0.0310, 0.0162);   // rim, inside
  const K = ring(0.1225, 0.0305, 0.0157);  // where the stick meets the collar

  // a chip broken out of the rim, front left
  for (const [i, d] of [[6, 0.0025], [7, 0.0065], [8, 0.0025]]) {
    T[i].y -= d;
    R[i].y -= d;
  }

  // the stick, worn at a slant: higher at the front, a dished top
  const jit = rng(11);
  const ST = ring(0.1295, 0.0298, 0.0150);
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2;
    ST[i].y = 0.1292 + 0.0040 * Math.sin(t) + (jit() - 0.5) * 0.0012;
  }
  const centre = { x: 0.002, y: 0.1268, z: 0.001 };

  const wheelFn = (p, f) => [(1 - f) * TEX, WHEEL_Y + (0.0255 - p.y) * PPM];
  const bodyFn = (p, f) => [(1 - f) * TEX, Math.min(STRIP_H, Math.max(0, (0.14 - p.y) * PPM))];

  band(W0, W1, { flat: true, uvFn: wheelFn });
  band(W1, S, { flat: true, uvFn: wheelFn });
  band(S, T, { uvFn: bodyFn });
  band(T, R, { uvFn: (p) => swPlan("rim", p, 0.034, 0.019) });
  band(R, K, { uvFn: (p, f) => swMap("inner", 1 - f, (0.14 - p.y) / 0.0175) });
  band(K, ST, { m: 1, uvFn: (p, f) => swMap("stick", 1 - f, (p.y - 0.1225) / 0.011) });
  fan(ST, centre, 1, { m: 1, uvFn: (p) => swPlan("stick", p, 0.031, 0.016) });
  fan(W0, { x: 0, y: 0, z: 0 }, -1, { uvFn: (p) => swPlan("base", p, 0.036, 0.021) });

  const pos = [...out[0].p, ...out[1].p];
  const nor = [...out[0].n, ...out[1].n];
  const uv = [...out[0].uv, ...out[1].uv];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.addGroup(0, out[0].p.length / 3, 0);
  geo.addGroup(out[0].p.length / 3, out[1].p.length / 3, 1);
  return geo;
}

export default function make() {
  const tex = paintTexture();
  const plastic = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0 });
  const wax = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0 });
  const mesh = new THREE.Mesh(build(), [plastic, wax]);
  mesh.name = "deodorant-stick";
  const group = new THREE.Group();
  group.name = "deodorant stick";
  group.add(mesh);
  return group;
}
