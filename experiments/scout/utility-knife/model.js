import * as THREE from "three";

// Utility knife, lying on its side. Built in millimetres in knife space:
// u runs tail to nose, v up towards the back (slider edge), t through the thickness.
// World: X = u, Z = -v, Y = t, then turned round so the nose is left and a little forward.

const T = 18.5;            // handle thickness
const BT = 3.5;            // bevel height through the thickness
const BI = 3.2;            // bevel width in plan

// handle outline, counter-clockwise, starting at the foot of the nose
const OUT = [
  [143, 6.3], [143, 26.7], [132, 29], [114, 31], [90, 31.8], [60, 31], [34, 28.8], [16, 25], [5, 19.5],
  [1, 13.5], [0, 10], [3, 4], [10, 0.8], [24, 0], [48, 1.8], [78, 3.8], [100, 4.4], [109, 5.8],
  [115, 8.7], [122, 9.4], [129, 7.6], [135, 3.8], [140, 4.6],
];
const N = OUT.length;

const PANEL = [
  [10, 11.5], [13, 18], [22, 22.3], [40, 25.2], [62, 26.3], [90, 26.8], [110, 25.6], [118, 22],
  [117, 15.5], [112, 13], [103, 10.4], [80, 9.6], [50, 7.8], [26, 6], [15, 7],
];

const BLADE = [[143, 7], [164.4, 7], [165.1, 9.6], [167, 11.07], [156, 26], [143, 26]];
const SLIDER = [[93, 30.6], [113, 30], [111.5, 34.2], [106.5, 32.9], [99.5, 33], [94.5, 34.2]];
const SCREW = { u: 58, v: 16.5, r: 5.3 };

// ---------- small maths ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const lerp = (a, b, k) => a + (b - a) * k;
const mix = (c, d, k) => [lerp(c[0], d[0], k), lerp(c[1], d[1], k), lerp(c[2], d[2], k)];
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
function hash(x, y, z) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, z = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (q) => q * q * (3 - 2 * q);
  const a = f(x - xi), b = f(y - yi), c = f(z - zi);
  const at = (i, j, k) => hash(xi + i, yi + j, zi + k);
  const plane = (k) => lerp(lerp(at(0, 0, k), at(1, 0, k), a), lerp(at(0, 1, k), at(1, 1, k), a), b);
  return lerp(plane(0), plane(1), c);
}
const fbm = (x, y, z = 0) => (noise(x, y, z) * 4 + noise(x * 2.3, y * 2.3, z * 2.3) * 2 + noise(x * 5.1, y * 5.1, z * 5.1)) / 7;

function polyDist(poly, u, v) { // signed, negative inside
  let d = 1e9, inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[j], [bx, by] = poly[i];
    const ex = bx - ax, ey = by - ay;
    const k = clamp(((u - ax) * ex + (v - ay) * ey) / (ex * ex + ey * ey));
    d = Math.min(d, Math.hypot(u - ax - ex * k, v - ay - ey * k));
    if ((ay > v) !== (by > v) && u < ax + ((v - ay) / (by - ay)) * ex) inside = !inside;
  }
  return inside ? -d : d;
}

// outward normals of each outline edge, and the mitred inward offset at each corner
const EN = OUT.map((p, i) => {
  const q = OUT[(i + 1) % N];
  const du = q[0] - p[0], dv = q[1] - p[1], l = Math.hypot(du, dv);
  return [dv / l, -du / l];
});
const OFF = OUT.map((p, i) => {
  const a = EN[(i + N - 1) % N], b = EN[i];
  const k = BI / (1 + a[0] * b[0] + a[1] * b[1]);
  return [-(a[0] + b[0]) * k, -(a[1] + b[1]) * k];
});
const INSET = OUT.map((p, i) => [p[0] + OFF[i][0], p[1] + OFF[i][1]]);

function backHeight(u) { // v of the back edge at u
  for (let i = 1; i < 9; i++) {
    const a = OUT[i], b = OUT[i + 1];
    if (u <= a[0] && u >= b[0]) return lerp(b[1], a[1], (u - b[0]) / (a[0] - b[0]));
  }
  return u > 143 ? 25 : 16;
}

// ---------- texture ----------
const W = 512;
const FS = 3.5;                                   // face pixels per mm
const TOP = { y: 0 }, BOT = { y: 130 };
const SS = 3.0;                                   // edge strip pixels per mm
const STRIPS = [
  { y: 262, ids: [1, 2, 3, 4, 5, 6, 7, 8, 9], back: true },
  { y: 346, ids: [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 0, 1], back: false },
];
for (const s of STRIPS) {
  s.len = [0];
  for (let k = 1; k < s.ids.length; k++) {
    const a = OUT[s.ids[k - 1]], b = OUT[s.ids[k]];
    s.len.push(s.len[k - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
}
const WB = 4.75, WW = T - 2 * BT;                 // unrolled widths: bevel, wall

const GREY = [103, 101, 96], OCHRE = [151, 131, 79], BARE = [124, 121, 111], GRIME = [56, 49, 40];

function bodyColour(u, v, t, where) {
  const uneven = (fbm(u / 17, v / 13, t / 13) - 0.5) * 0.65;
  let c = mul(GREY, 1 + uneven * 0.2);
  const face = where === "top" || where === "bottom";

  // faded ochre side panel, sunk very slightly into the casting
  if (face) {
    const d = polyDist(PANEL, u, v);
    if (d < 0.9) {
      const shadow = mul(c, lerp(0.66, 1, clamp(d / 0.9)));
      if (d > 0.35) {
        c = shadow;
      } else {
        let o = mul(OCHRE, 1 + uneven * 0.22);
        o = mix(o, [128, 122, 103], 0.2 + 0.55 * smooth(0.4, 0.7, fbm(u / 26 + 7, v / 15, 3)));
        o = mul(o, 1 - 0.14 * smooth(-0.9, 0, d) * (v > 17 ? 1 : 0.3) + 0.07 * smooth(-1.1, 0, d) * (v <= 17 ? 1 : 0));
        // chipped at the tail: one ragged bite from the end and a small one below it
        const rag = (fbm(u / 4.2, v / 4.2, 9) - 0.5) * 7;
        const bite = Math.min(
          (Math.hypot((u - 10) / 1.25, v - 16) - 6.8) + rag,
          (Math.hypot((u - 22) / 1.7, v - 6.6) - 3.4) + rag * 0.8,
        );
        if (bite < 0) o = mix(mul(GREY, 1.05 + uneven * 0.2), [52, 46, 36], 0.6 * smooth(-0.9, 0, bite));
        else o = mix(o, [170, 153, 108], 0.45 * (1 - smooth(0, 0.8, bite)));
        c = mix(o, shadow, smooth(-0.35, 0.35, d));
      }
    }
    // screw seat
    const r = Math.hypot(u - SCREW.u, v - SCREW.v);
    if (where === "top" && r < SCREW.r + 1.6) c = mul(c, lerp(0.55, 1, smooth(SCREW.r + 0.2, SCREW.r + 1.6, r)));
  }

  // paint rubbed off along the back: a soft strip on each of its two corners
  const depth = backHeight(u) - v;
  if (depth < 6 && u > 2 && u < 141) {
    const corner = Math.min(Math.abs(t - BT), Math.abs(t - (T - BT)));
    const half = 1.6 + 1.3 * smooth(0.3, 0.72, fbm(u / 28, t > T / 2 ? 2 : 7, 21));
    const ragged = (fbm(u / 2.4, v / 2.4, t / 2.4) - 0.5) * 2.6;
    let k = (1 - smooth(half - 1, half + 0.7, corner + ragged)) * (1 - smooth(2.6, 4.6, depth + ragged));
    k *= smooth(2, 14, u) * (1 - smooth(132, 141, u));
    const metal = mul(BARE, 1 + uneven * 0.08 + (fbm(u / 6, t / 0.9, v / 6) - 0.5) * 0.08);
    c = mix(c, metal, k * (t > T / 2 ? 0.95 : 0.6));
  }

  // edges of the casting: parting line between the two halves, slider slot, blade mouth
  if (where === "back" || where === "belly") {
    const m = t - T / 2;
    if (Math.abs(m) < 0.45) c = mul(c, 0.55);
    else if (m > 0 && m < 1.05) c = mul(c, 1.13);
  }
  if (where === "back") {
    const slot = Math.hypot(Math.max(0, Math.abs(u - 103) - 20), t - T / 2);
    if (slot < 4.6) c = mix(slot < 3.4 ? [56, 51, 43] : mul(c, 0.72), c, smooth(3.6, 4.6, slot));
    if (t > T / 2 && slot >= 4.2 && slot < 5.1) c = mul(c, 1.1);
  }
  if (u > 141.5 && v > 6.4 && v < 26.6 && where === "belly") {
    const k = 1 - smooth(1.0, 2.4, Math.abs(t - T / 2));
    c = mix(c, [40, 37, 33], k);
  }

  // grime worked in round the slider
  const g = Math.hypot((u - 103) / 24, (v - 32) / 10) + (fbm(u / 4.5, v / 4.5, t / 4.5) - 0.5) * 0.75;
  if (g < 1.1) c = mix(c, GRIME, 0.82 * (1 - smooth(0.35, 1.1, g)));
  return c;
}

function bladeColour(u, v) {
  const x = u - 143, h = v - 7;
  let c = mul([109, 107, 103], 1 + (fbm(u / 7, v / 5, 40) - 0.5) * 0.18 + (noise(u / 6, v * 2.4, 41) - 0.5) * 0.07);
  // rust film near the nose, running out unevenly
  const n = (fbm(u / 3.6, v / 3.6, 50) - 0.5) * 11 + (fbm(u / 1.3, v / 1.3, 51) - 0.5) * 3;
  let rust = 1 - smooth(5, 15, x - (v - 16) * 0.45 + n);
  rust = Math.max(rust, 0.55 * (1 - smooth(1.2, 4.5, 26 - v + n * 0.3)));
  const brown = mul([105, 76, 54], 1 + (fbm(u / 1.6, v / 1.6, 52) - 0.5) * 0.3);
  c = mix(c, brown, rust * 0.92 * smooth(2.0, 5.2, h + n * 0.12));
  // paler ground strip along the cutting edge, carrying on up the slant
  const slant = (170 - (v - 7) * (14 / 19) - u) * 0.8;   // mm in from the slanted edge
  const d = Math.min(h, slant + 1.0);
  if (d < 3.9) {
    const k = 1 - smooth(3.4, 3.9, d);
    c = mix(c, mix([140, 137, 129], [110, 94, 78], rust * 0.6), k);
    if (d < 0.8) c = mul(c, 1.07);
  }
  if (d > 3.7 && d < 4.4) c = mul(c, 0.82);
  // notch in the spine
  if (Math.hypot((u - 148.5) / 1.25, v - 26) < 1.6) c = mix(c, [52, 46, 39], 0.75);
  // fresh break, barely paler
  if (polyDist(BLADE, u, v) > -0.8 && u > 163.5 && v < 11.6) c = mix(c, [146, 143, 136], 0.6);
  return c;
}

function screwColour(a, b) { // mm from screw centre
  const r = Math.hypot(a, b);
  let c = mul([126, 122, 112], 1 + (fbm(a / 3, b / 3, 60) - 0.5) * 0.22);
  c = mul(c, 1 - 0.28 * smooth(3.7, 5.3, r) + 0.14 * smooth(2.9, 3.7, r) * (1 - smooth(3.7, 4.4, r)));
  const ca = Math.cos(0.55), sa = Math.sin(0.55);
  const p = a * ca + b * sa, q = -a * sa + b * ca;
  if (Math.abs(p) < 4.1) {
    if (Math.abs(q) < 0.85) c = [44, 39, 33];
    else if (q < 0 && q > -1.45) c = mul(c, 1.2);
  }
  return c;
}

function sliderColour(u, v, t, ridged) {
  let c = mul([82, 79, 73], 1 + (fbm(u / 6, v / 4, t / 6) - 0.5) * 0.24);
  if (ridged) {
    const f = ((u - 94.5) / 2.9) % 1;
    c = mul(c, f < 0.34 ? 0.55 : f < 0.62 ? 1.34 : 1.06);
  }
  const g = smooth(33.6, 30.6, v + (fbm(u / 2.5, t / 2.5, 70) - 0.5) * 2);
  return mix(c, GRIME, g * 0.75);
}

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = W;
  const g = cv.getContext("2d");

  // stamped mark, drawn to a mask so it can be worn
  const mc = document.createElement("canvas");
  mc.width = W; mc.height = 128;
  const m = mc.getContext("2d");
  m.font = "bold 28px 'Arial Narrow', Arial, sans-serif";
  m.textAlign = "center"; m.textBaseline = "middle"; m.fillStyle = "#fff";
  m.translate((84 + 1) * FS, (35 - 17.8) * FS);
  m.rotate(Math.PI);                              // upright seen from the front
  m.fillText("No 4", 0, 0);
  const mark = m.getImageData(0, 0, W, 128).data;

  const img = g.createImageData(W, W);
  const put = (x, y, c) => {
    const i = (y * W + x) * 4;
    const gr = 1 + (hash(x, y, 5) - 0.5) * 0.07 + (noise(x / 2.4, y / 2.4, 6) - 0.5) * 0.08;
    img.data[i] = c[0] * gr; img.data[i + 1] = c[1] * gr; img.data[i + 2] = c[2] * gr; img.data[i + 3] = 255;
  };
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) put(x, y, GREY);

  // the two flat sides
  for (const [reg, where, t] of [[TOP, "top", T], [BOT, "bottom", 0]]) {
    for (let y = 0; y < 128; y++) for (let x = 0; x < W; x++) {
      const u = (x + 0.5) / FS - 1, v = 35 - (y + 0.5) / FS;
      let c = bodyColour(u, v, t, where);
      if (where === "top") {
        const a = mark[(y * W + x) * 4 + 3] / 255;
        if (a > 0) c = mix(c, [58, 46, 30], a * (0.62 + 0.34 * smooth(0.3, 0.55, fbm(u / 3, v / 3, 80))));
        const lit = y < 126 ? mark[((y + 2) * W + x) * 4 + 3] / 255 : 0;
        if (a < 0.5 && lit > 0.5) c = mul(c, 1.14);
      }
      put(x, reg.y + y, c);
    }
  }

  // unrolled edges and bevels
  for (const s of STRIPS) {
    for (let y = 0; y < 72; y++) for (let x = 0; x < W; x++) {
      const len = clamp((x + 0.5 - 4) / SS, 0, s.len[s.len.length - 1]);
      let k = 0;
      while (k < s.ids.length - 2 && len > s.len[k + 1]) k++;
      const i = s.ids[k], j = s.ids[k + 1];
      const a = (len - s.len[k]) / (s.len[k + 1] - s.len[k]);
      const w = clamp((y + 0.5 - 4) / SS, 0, 2 * WB + WW);
      let inset = 0, t;
      if (w < WB) { inset = 1 - w / WB; t = BT * w / WB; }
      else if (w < WB + WW) t = BT + (w - WB);
      else { inset = (w - WB - WW) / WB; t = T - BT + BT * inset; }
      const u = lerp(OUT[i][0], OUT[j][0], a) + inset * lerp(OFF[i][0], OFF[j][0], a);
      const v = lerp(OUT[i][1], OUT[j][1], a) + inset * lerp(OFF[i][1], OFF[j][1], a);
      put(x, s.y + y, bodyColour(u, v, t, s.back ? "back" : "belly"));
    }
  }

  // blade (4 px per mm), screw head, screw rim, slider
  for (let y = 432; y < 512; y++) for (let x = 0; x < 116; x++)
    put(x, y, bladeColour(143 + (x - 2) / 4, 26.5 - (y - 433) / 4));
  for (let y = 432; y < 500; y++) for (let x = 120; x < 188; x++)
    put(x, y, screwColour((x + 0.5 - 154) / 5.8, (466 - y - 0.5) / 5.8));
  for (let y = 432; y < 448; y++) for (let x = 192; x < 256; x++)
    put(x, y, mul([84, 80, 72], y < 440 ? 1.18 : 0.8));
  for (let y = 432; y < 468; y++) for (let x = 260; x < 364; x++)
    put(x, y, sliderColour(92 + (x - 260) / 4.5, 35 - (y - 434) / 4.5, 9, false));
  // slider walls: x follows the profile, y runs across its width
  const path = [1, 2, 3, 4, 5, 0];
  for (let y = 470; y < 512; y++) for (let x = 260; x < 420; x++) {
    let len = clamp((x + 0.5 - 263) / 4.5, 0, sliderLen[5] - 0.001), k = 0;
    while (k < 4 && len > sliderLen[k + 1]) k++;
    const p = SLIDER[path[k]], q = SLIDER[path[k + 1]];
    const a = (len - sliderLen[k]) / (sliderLen[k + 1] - sliderLen[k]);
    put(x, y, sliderColour(lerp(p[0], q[0], a), lerp(p[1], q[1], a), (y - 473) / 3.4, k >= 1 && k <= 3));
  }

  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

const sliderLen = [0];
for (let k = 1; k < 6; k++) {
  const p = SLIDER[k], q = SLIDER[(k + 1) % 6];
  sliderLen.push(sliderLen[k - 1] + Math.hypot(q[0] - p[0], q[1] - p[1]));
}

// ---------- geometry ----------
function builder() {
  const pos = [], nor = [], uv = [];
  const vert = (p, n, px) => {
    pos.push((p[0] - 82) / 1000, p[2] / 1000, -(p[1] - 17) / 1000);
    const l = Math.hypot(...n);
    nor.push(n[0] / l, n[2] / l, -n[1] / l);
    uv.push(px[0] / W, 1 - px[1] / W);
  };
  // points are [u, v, t]; counter-clockwise seen from outside
  const tri = (a, b, c) => { vert(...a); vert(...b); vert(...c); };
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  const done = () => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return geo;
  };
  return { tri, quad, done };
}

function triangles(poly) {
  return THREE.ShapeUtils.triangulateShape(poly.map((p) => new THREE.Vector2(p[0], p[1])), []).map((f) => {
    const [a, b, c] = f.map((i) => poly[i]);
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    return area > 0 ? f : [f[0], f[2], f[1]];
  });
}

function handle() {
  const b = builder();
  const facePx = (p, reg) => [(p[0] + 1) * FS, reg.y + (35 - p[1]) * FS];
  for (const f of triangles(INSET)) {
    const top = f.map((i) => [[...INSET[i], T], [0, 0, 1], facePx(INSET[i], TOP)]);
    b.tri(...top);
    const bot = f.map((i) => [[...INSET[i], 0], [0, 0, -1], facePx(INSET[i], BOT)]);
    b.tri(bot[0], bot[2], bot[1]);
  }
  const cornerNormal = (edge, i) => { // smooth round the curves, hard at the nose
    const other = edge === i ? (i + N - 1) % N : i;
    const a = EN[edge], c = EN[other];
    return a[0] * c[0] + a[1] * c[1] > Math.cos(39 * Math.PI / 180) ? [a[0] + c[0], a[1] + c[1], 0] : [a[0], a[1], 0];
  };
  for (const s of STRIPS) {
    for (let k = 0; k < s.ids.length - 1; k++) {
      const i = s.ids[k], j = s.ids[k + 1];
      const px = (kk, w) => [4 + s.len[kk] * SS, s.y + 4 + w * SS];
      const ni = cornerNormal(i, i), nj = cornerNormal(i, j);
      const rings = [
        { t: 0, pts: INSET, w: 0, cap: -1 },
        { t: BT, pts: OUT, w: WB, cap: 0 },
        { t: T - BT, pts: OUT, w: WB + WW, cap: 0 },
        { t: T, pts: INSET, w: 2 * WB + WW, cap: 1 },
      ];
      for (let r = 0; r < 3; r++) {
        const lo = rings[r], hi = rings[r + 1];
        const v = (ring, id, kk, n) => [[...ring.pts[id], ring.t], ring.cap ? [0, 0, ring.cap] : n, px(kk, ring.w)];
        b.quad(v(lo, i, k, ni), v(lo, j, k + 1, nj), v(hi, j, k + 1, nj), v(hi, i, k, ni));
      }
    }
  }
  return b.done();
}

// a flat plate: outline in (u, v), from t0 to t1, with the edge from the last point to the first left open
function plate(poly, t0, t1, capPx, wallPx) {
  const b = builder();
  for (const f of triangles(poly)) {
    const top = f.map((i) => [[...poly[i], t1], [0, 0, 1], capPx(poly[i])]);
    b.tri(...top);
    const bot = f.map((i) => [[...poly[i], t0], [0, 0, -1], capPx(poly[i])]);
    b.tri(bot[0], bot[2], bot[1]);
  }
  return { b, wall(i, j, k) {
    const p = poly[i], q = poly[j];
    const n = [q[1] - p[1], p[0] - q[0], 0];
    b.quad([[...p, t0], n, wallPx(k, 0, p)], [[...q, t0], n, wallPx(k + 1, 0, q)],
           [[...q, t1], n, wallPx(k + 1, 1, q)], [[...p, t1], n, wallPx(k, 1, p)]);
  } };
}

function blade() {
  const px = (p) => [2 + (p[0] - 143) * 4, 433 + (26.5 - p[1]) * 4];
  const pl = plate(BLADE, T / 2 - 0.55, T / 2 + 0.55, px, (k, side, p) => [px(p)[0], px(p)[1] + side * 0.5]);
  for (let i = 0; i < BLADE.length - 1; i++) pl.wall(i, i + 1, i);
  return pl.b.done();
}

function slider() {
  const pl = plate(
    SLIDER, T / 2 - 5.3, T / 2 + 5.3,
    (p) => [260 + (p[0] - 92) * 4.5, 434 + (35 - p[1]) * 4.5],
    (k, side) => [263 + sliderLen[k] * 4.5, 473 + side * 36],
  );
  const path = [1, 2, 3, 4, 5, 0];
  for (let k = 0; k < 5; k++) pl.wall(path[k], path[k + 1], k);
  return pl.b.done();
}

function screw() {
  const b = builder(), S = 12, t0 = T, t1 = 20;
  const at = (i, t) => {
    const a = (i / S) * Math.PI * 2;
    return [SCREW.u + Math.cos(a) * SCREW.r, SCREW.v + Math.sin(a) * SCREW.r, t];
  };
  const n = (i) => { const a = (i / S) * Math.PI * 2; return [Math.cos(a), Math.sin(a), 0.35]; };
  const cap = (i) => [at(i, t1), [0, 0, 1], [154 + (at(i, t1)[0] - SCREW.u) * 5.7, 466 - (at(i, t1)[1] - SCREW.v) * 5.7]];
  const side = (i, t, y) => [at(i, t), n(i), [194 + i * 5, y]];
  for (let i = 0; i < S; i++) b.quad(side(i, t0, 446), side(i + 1, t0, 446), side(i + 1, t1, 434), side(i, t1, 434));
  for (let i = 1; i < S - 1; i++) b.tri(cap(0), cap(i), cap(i + 1));
  return b.done();
}

export default function make() {
  const map = makeTexture();
  const cast = new THREE.MeshStandardMaterial({ map, roughness: 0.7, metalness: 0.25 });
  const steel = new THREE.MeshStandardMaterial({ map, roughness: 0.6, metalness: 0.45 });
  const knife = new THREE.Group();
  for (const [name, geo, mat] of [
    ["handle", handle(), cast], ["slider", slider(), cast], ["blade", blade(), steel], ["screw", screw(), steel],
  ]) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    knife.add(mesh);
  }
  knife.rotation.y = 195 * Math.PI / 180;   // nose to the left and a little forward, slider edge to the front
  const g = new THREE.Group();
  g.name = "utility knife";
  g.add(knife);
  return g;
}
