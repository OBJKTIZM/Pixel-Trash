import * as THREE from "three";

// A supermarket coupon page, 270 x 210 mm, folded once and sprung open.
// Page coordinates are in mm: u left to right, v from the head (-Z) to the foot (+Z).

const W = 270, H = 210;
const MM = 0.001;
const TEX = 512, HALF = 256;

const PAPER = [172, 167, 142];
const RED = "#9c3f34", BLUE = "#3a5878", INK = "#3a352c", GREY = "#6c665a";

/* ---------- noise ---------- */
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash(x, y, s) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
}
const fbm = (x, y, s) => noise(x, y, s) * 0.57 + noise(x * 2.3, y * 2.3, s + 1) * 0.29 + noise(x * 5.1, y * 5.1, s + 2) * 0.14;
const clamp = (t) => Math.min(1, Math.max(0, t));
const smooth = (a, b, t) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };

/* ---------- print ---------- */
function text(c, s, x, y, size, color, opt = {}) {
  c.font = `${opt.weight || 700} ${size}px ${opt.font || "Arial, Helvetica, sans-serif"}`;
  c.fillStyle = color;
  c.textAlign = opt.align || "left";
  c.textBaseline = "alphabetic";
  if (opt.max) c.fillText(s, x, y, opt.max); else c.fillText(s, x, y);
}
const HEAVY = '"Arial Black", Impact, Arial, sans-serif';
const rect = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };

// small grey copy: fine uneven lines broken into words
function copy(c, r, x, y, w, n, gap = 3.6) {
  c.fillStyle = GREY;
  for (let i = 0; i < n; i++) {
    let px = x;
    const end = x + w * (i === n - 1 ? 0.45 + r() * 0.25 : 0.85 + r() * 0.15);
    while (px < end - 2) {
      const len = Math.min(end - px, 2.5 + r() * 8);
      c.fillRect(px, y + i * gap, len, 1.25);
      px += len + 1.3;
    }
  }
}
function dashed(c, x, y, w, h) {
  c.strokeStyle = INK; c.lineWidth = 1.15; c.setLineDash([3.6, 2.4]);
  c.strokeRect(x, y, w, h); c.setLineDash([]);
}
function barcode(c, r, x, y, w, h) {
  let px = x;
  c.fillStyle = INK;
  while (px < x + w) {
    const b = r() < 0.3 ? 1.5 : 0.7;
    c.fillRect(px, y, Math.min(b, x + w - px), h);
    px += b + (r() < 0.3 ? 1.5 : 0.8);
  }
}
function scissors(c, x, y) {
  c.strokeStyle = INK; c.lineWidth = 0.9;
  c.beginPath(); c.moveTo(x - 4, y - 2.4); c.lineTo(x + 4.5, y + 1.3); c.moveTo(x - 4, y + 2.4); c.lineTo(x + 4.5, y - 1.3); c.stroke();
  for (const s of [-1, 1]) { c.beginPath(); c.ellipse(x - 5.6, y + s * 2.7, 2, 1.7, 0, 0, 7); c.stroke(); }
}

// little invented packs, drawn inside a box of w x h with its foot at (x, y)
function pack(c, type, x, y, w, h, col, label) {
  c.fillStyle = col;
  c.beginPath();
  if (type === "can") {
    c.roundRect(x, y - h * 0.82, w, h * 0.82, 2.5); c.fill();
    rect(c, x + 0.8, y - h * 0.86, w - 1.6, h * 0.08, INK);
  } else if (type === "box") {
    c.rect(x, y - h, w, h); c.fill();
    c.fillStyle = "rgba(40,30,20,0.35)"; c.fillRect(x + w * 0.82, y - h, w * 0.18, h);
  } else if (type === "bottle") {
    c.roundRect(x + w * 0.08, y - h * 0.68, w * 0.84, h * 0.68, 4); c.fill();
    rect(c, x + w * 0.34, y - h * 0.9, w * 0.32, h * 0.26, col);
    rect(c, x + w * 0.31, y - h, w * 0.38, h * 0.11, INK);
  } else { // bag
    c.moveTo(x + w * 0.1, y - h); c.lineTo(x + w * 0.9, y - h); c.lineTo(x + w, y); c.lineTo(x, y); c.fill();
    rect(c, x + w * 0.1, y - h * 0.9, w * 0.8, 1.2, INK);
  }
  c.fillStyle = `rgb(${PAPER})`;
  c.beginPath(); c.ellipse(x + w * 0.45, y - h * 0.38, w * 0.36, h * 0.16, 0, 0, 7); c.fill();
  text(c, label, x + w * 0.45, y - h * 0.38 + 2, 5.6, INK, { align: "center", weight: 900, max: w * 0.66 });
}

function coupon(c, r, x, y, w, h, d) {
  dashed(c, x, y, w, h);
  const col = d.col;
  if (d.band) {
    rect(c, x + 2, y + 2, w - 4, 15, col);
    text(c, d.deal, x + w / 2, y + 14.6, 13.5, `rgb(${PAPER})`, { align: "center", font: HEAVY, weight: 900, max: w - 8 });
  } else {
    text(c, d.deal, x + 3.5, y + 15.5, 16, col, { font: HEAVY, weight: 900, max: w - 7 });
  }
  text(c, d.name, x + 3.5, y + 24, 7, INK, { weight: 900, max: w - 7 });
  text(c, d.sub, x + 3.5, y + 30, 4.6, GREY, { weight: 400, max: w - 30 });
  pack(c, d.type, x + w - 23, y + h - 5, 19, 25, col === RED ? BLUE : RED, d.tag);
  copy(c, r, x + 3.5, y + 34.5, w - 31, 2, 4);
  barcode(c, r, x + 3.5, y + h - 11, 22, 7);
  text(c, "exp. 6/30", x + 28, y + h - 4.5, 4, GREY, { weight: 400, max: w - 53 });
}

function drawFront(c) {
  const r = rng(11);
  // masthead: one red band across the fold, so the rubbing shows
  rect(c, 7, 6, 256, 27, RED);
  text(c, "SUPER SAVERS", 12, 27.5, 24, `rgb(${PAPER})`, { font: HEAVY, weight: 900, max: 170 });
  text(c, "BRINDLE'S", 258, 18, 11.5, `rgb(${PAPER})`, { align: "right", font: HEAVY, weight: 900, max: 68 });
  text(c, "FAMILY MARKET", 258, 28, 7, `rgb(${PAPER})`, { align: "right", max: 68 });
  text(c, "CLIP AND SAVE  ·  ONE COUPON PER SHOPPER  ·  NO CASH VALUE", 135, 38.6, 4.6, INK, { align: "center", max: 230 });

  const deals = [
    [["50¢ OFF", "KETTLEBY", "ground coffee 12 oz", "can", "KB", RED, false],
     ["2 FOR $1", "PIPWELL PEAS", "garden sweet, 15 oz", "can", "PEAS", BLUE, true],
     ["30¢ OFF", "CRISPO OATS", "quick cooking", "box", "OATS", RED, true],
     ["$1 OFF", "SUDLOW", "laundry powder", "box", "SUDS", BLUE, false]],
    [["25¢ OFF", "GLINTO", "window spray", "bottle", "GLINT", BLUE, true],
     ["FREE!", "MALLOW ROLLS", "when you buy two", "bag", "ROLLS", RED, false],
     ["40¢ OFF", "NIMBA TISSUE", "soft, 4 rolls", "bag", "NIMBA", BLUE, false],
     ["60¢ OFF", "SUNPIP", "orange drink", "bottle", "PIP", RED, false]],
    [["3 FOR 99¢", "DOLLY BEANS", "in tomato sauce", "can", "BEANS", RED, false],
     ["75¢ OFF", "VELVA SOAP", "bath size, 3 bars", "box", "VELVA", BLUE, true],
     ["20¢ OFF", "TUMBLE CHIPS", "salted, big bag", "bag", "CHIPS", RED, true],
     ["35¢ OFF", "OLD MILL", "pancake mix", "box", "MILL", BLUE, false]],
  ];
  deals.forEach((row, j) => row.forEach((d, i) => {
    coupon(c, r, 7 + i * 64 + 1.6, 41.5 + j * 54.5, 60.8, 52, { deal: d[0], name: d[1], sub: d[2], type: d[3], tag: d[4], col: d[5], band: d[6] });
  }));
  scissors(c, 30, 95);
  scissors(c, 96, 149.5);
}

function drawBack(c) {
  const r = rng(29);
  text(c, "WEEKEND SPECIALS", 135, 27, 22, BLUE, { align: "center", font: HEAVY, weight: 900, max: 250 });
  rect(c, 10, 32, 250, 2.2, BLUE);
  text(c, "Friday through Sunday at every Brindle's", 135, 42, 7, INK, { align: "center", weight: 400 });

  rect(c, 10, 50, 120, 92, RED);
  text(c, "CHICKEN", 17, 69, 18, `rgb(${PAPER})`, { font: HEAVY, weight: 900, max: 106 });
  text(c, "whole fryers, per lb", 17, 78, 6.5, `rgb(${PAPER})`, {});
  text(c, "59¢", 122, 132, 50, `rgb(${PAPER})`, { align: "right", font: HEAVY, weight: 900, max: 105 });

  const list = [["BANANAS", "3 lb $1"], ["WHITE BREAD", "2 for 89¢"], ["LARGE EGGS", "doz. 79¢"], ["BUTTER", "1 lb $1.29"], ["ICE CREAM", "half gal $1.99"], ["ONIONS", "5 lb 99¢"]];
  list.forEach(([a, b], i) => {
    const y = 60 + i * 17;
    text(c, a, 146, y, 8.5, INK, { weight: 900, max: 64 });
    text(c, b, 259, y, 9, RED, { align: "right", weight: 900, max: 46 });
    copy(c, r, 146, y + 3.5, 70, 1);
    rect(c, 146, y + 8, 114, 0.9, GREY);
  });

  for (let i = 0; i < 3; i++) {
    const x = 10 + i * 85;
    dashed(c, x, 156, 80, 45);
    text(c, ["10¢ OFF", "$1 OFF", "15¢ OFF"][i], x + 5, 172, 14, i === 1 ? RED : BLUE, { font: HEAVY, weight: 900, max: 52 });
    text(c, ["ANY BREAD", "DELI HAM", "FRESH MILK"][i], x + 5, 181, 6.5, INK, { weight: 900, max: 50 });
    copy(c, r, x + 5, 186, 46, 3);
    pack(c, ["bag", "box", "bottle"][i], x + 57, 197, 18, 27, i === 1 ? BLUE : RED, ["LOAF", "HAM", "MILK"][i]);
  }
}

// the rip beside the cut coupon, mouth to tip to mouth, ragged
const RIP = [[270, 157], [258, 160.5], [252, 159.5], [242, 164], [230, 164.5], [244, 167.5], [250, 166.5], [261, 170], [270, 169]];

/* ---------- ageing, pixel by pixel ---------- */
function age(print, back) {
  const img = new ImageData(TEX, HALF);
  const o = img.data;
  for (let py = 0; py < HALF; py++) for (let px = 0; px < TEX; px++) {
    const k = (py * TEX + px) * 4;
    const u = ((px + 0.5) / TEX) * W, v = ((py + 0.5) / HALF) * H;
    const su = back ? W - u : u; // the same spot seen from the front, for soak-through
    const seed = back ? 90 : 40;

    // paper: slow unevenness and fine grain
    const slow = (fbm(u / 38, v / 38, seed) - 0.5) * 0.13;
    const grain = (noise(px / 1.7, py / 1.7, seed + 5) - 0.5) * 0.085 + (hash(px, py, seed + 6) - 0.5) * 0.05;
    let col = PAPER.map((p) => p * (1 + slow + grain));

    // yellowing in from the edges, the notch included
    let edge = Math.min(u, W - u, v, H - v);
    const dn = Math.hypot(Math.max(199 - su, 0), Math.max(93 - v, 0, v - 148));
    edge = Math.min(edge, dn + 4);
    const yel = 1 - smooth(0, 17, edge + (fbm(u / 13, v / 13, 7) - 0.5) * 14);
    col = [col[0] * (1 - 0.08 * yel), col[1] * (1 - 0.14 * yel), col[2] * (1 - 0.26 * yel)];

    // the ink: faded all over a little, rubbed right off along the fold
    let a = print[k + 3] / 255;
    const fold = Math.abs(u - 135 + (fbm(v / 9, 0.5, 3) - 0.5) * 7);
    const wide = 5 + 9 * fbm(v / 24, 3.5, 4) + 5 * (1 - smooth(0, 45, Math.min(v, H - v)));
    const rub = (1 - smooth(wide * 0.2, wide, fold)) * smooth(0.18, 0.62, fbm(u / 2.6, v / 5.5, 8) + 0.14);
    a *= (0.93 - 0.13 * fbm(u / 22, v / 22, 9)) * (1 - 0.9 * rub);
    for (let i = 0; i < 3; i++) col[i] = col[i] * (1 - a) + print[k + i] * a;
    // bare fibres where the crease has worn white
    const white = (1 - smooth(0.4, 4.2, fold)) * (0.25 + 0.75 * fbm(u / 1.8, v / 7, 12));
    const lift = [208, 204, 184];
    for (let i = 0; i < 3; i++) col[i] += (lift[i] - col[i]) * white * (back ? 0.35 : 0.72);

    // torn fibres along the lips of the rip
    let dt = 99;
    for (let i = 1; i < RIP.length; i++) {
      const [ax, ay] = RIP[i - 1], [bx, by] = RIP[i];
      const t = clamp(((su - ax) * (bx - ax) + (v - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2));
      dt = Math.min(dt, Math.hypot(su - ax - (bx - ax) * t, v - ay - (by - ay) * t));
    }
    const torn = 1 - smooth(0.2, 0.8 + 2.6 * fbm(su / 2.2, v / 2.2, 31), dt);
    for (let i = 0; i < 3; i++) col[i] += (lift[i] - col[i]) * torn * 0.8;

    // damp along the foot edge, deepest at the left: a soft wash and one darker tide mark
    const reach = (40 * Math.exp(-Math.pow((su - 42) / 62, 2)) + 17 * (1 - smooth(150, 225, su)))
      + (fbm(su / 21, 1.5, 21) - 0.5) * 26 * (1 - smooth(170, 225, su));
    const d = reach - (H - v) + (fbm(su / 6, v / 6, 22) - 0.5) * 8; // > 0 inside
    const here = 1 - smooth(185, 228, su);
    const wash = smooth(-1.5, 2.5, d) * here * (0.72 + 0.56 * fbm(su / 15, v / 15, 23));
    const rim = Math.exp(-Math.pow((d - 2) / (d < 2 ? 1.4 : 4.5), 2)) * here * (0.45 + 0.85 * fbm(su / 17, v / 17, 24));
    const stain = [132, 101, 60];
    const s = clamp(wash * 0.34 + rim * 0.5) * (back ? 0.85 : 1);
    for (let i = 0; i < 3; i++) col[i] += (stain[i] * (col[i] / PAPER[i]) - col[i]) * s;

    o[k] = col[0]; o[k + 1] = col[1]; o[k + 2] = col[2]; o[k + 3] = 255;
  }
  return img;
}

function texture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const ctx = cv.getContext("2d");
  [drawFront, drawBack].forEach((draw, side) => {
    const layer = document.createElement("canvas");
    layer.width = TEX; layer.height = HALF;
    const c = layer.getContext("2d", { willReadFrequently: true });
    c.scale(TEX / W, HALF / H); // draw in mm, at true proportions
    draw(c);
    ctx.putImageData(age(c.getImageData(0, 0, TEX, HALF).data, side === 1), 0, side * HALF);
  });
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* ---------- shape ---------- */
// profile across the page: [u, x, height] in mm
function profile() {
  const pts = [[0, 0], [62, 1.6], [100, 12], [135, 35], [199, 19.5], [270, 0]];
  let x = 0;
  const out = [[0, 0, 0]];
  for (let i = 1; i < pts.length; i++) {
    const s = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1];
    x += Math.sqrt(s * s - dy * dy);
    out.push([pts[i][0], x, pts[i][1]]);
  }
  return out;
}
const PROFILE = profile();
const SPAN = PROFILE[PROFILE.length - 1][1];
function at(u, v, lift = 0, pull = 0) {
  let i = 1;
  while (i < PROFILE.length - 1 && u > PROFILE[i][0]) i++;
  const [u0, x0, y0] = PROFILE[i - 1], [u1, x1, y1] = PROFILE[i];
  const t = (u - u0) / (u1 - u0);
  const sprung = 0.84 + 0.16 * (v / H); // the fold stands a little higher at the foot
  return new THREE.Vector3(
    (x0 + (x1 - x0) * t - SPAN / 2 + pull) * MM,
    ((y0 + (y1 - y0) * t) * sprung + lift) * MM,
    (v - H / 2) * MM
  );
}

function geometry() {
  // [u, v, lift, pull]
  const P = (u, v, lift = 0, pull = 0) => [u, v, lift, pull];
  const A = P(0, 46), B = P(48, 0), c1 = P(0, 5, 11, 2.5), c2 = P(5, 0, 11.5, 2.5);
  const m0 = P(62, 0), m1 = P(62, 210), e = P(5, 210), f = P(0, 205);
  const n0 = P(100, 0), n1 = P(100, 210), r0 = P(135, 0), r1 = P(135, 210);
  const a0 = P(199, 0), a1 = P(199, 93), a2 = P(199, 148), a3 = P(199, 210);
  const q0 = P(265, 0), q1 = P(270, 5), q2 = P(270, 93);
  const p2 = P(270, 148, 8, -1.2), p5 = P(270, 205), p6 = P(265, 210);
  const lip = [9, 6, 5, 2, 0, 0, 0, 0, 0]; // the strip above the rip curls up
  const rip = RIP.map(([u, v], i) => P(u, v, lip[i], i ? 0 : -1.5));

  const groups = [
    [[A, c1, c2], [A, c2, B]], // curled head corner
    [[A, B, m0], [A, m0, m1], [A, m1, e], [A, e, f],
     [m0, n0, n1], [m0, n1, m1], [n0, r0, r1], [n0, r1, n1]], // left half
    [[r0, a0, a1], [r0, a1, a2], [r0, a2, r1], [r1, a2, a3],
     [a0, q0, q1], [a0, q1, q2], [a0, q2, a1]], // right half
    [[a2, p2, rip[0]], [a2, rip[0], rip[1]], [a2, rip[1], rip[2]], [a2, rip[2], rip[3]], [a2, rip[3], rip[4]],
     [a2, rip[4], a3], [rip[4], rip[5], a3], [rip[5], rip[6], a3], [rip[6], rip[7], a3],
     [rip[7], rip[8], p5], [rip[7], p5, p6], [rip[7], p6, a3]], // notch foot and tear
  ];

  const pos = [], nor = [], uv = [];
  for (const tris of groups) {
    const sum = new Map();
    const list = tris.map((t) => {
      const p = t.map(([u, v, l, s]) => at(u, v, l, s));
      const n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0]));
      let q = t, w = p;
      if (n.y < 0) { q = [t[0], t[2], t[1]]; w = [p[0], p[2], p[1]]; n.negate(); }
      n.normalize();
      for (const k of q) {
        if (!sum.has(k)) sum.set(k, new THREE.Vector3());
        sum.get(k).add(n);
      }
      return { q, w };
    });
    sum.forEach((n) => n.normalize());
    for (const { q, w } of list) {
      // front face, a hair above the back one
      for (let i = 0; i < 3; i++) {
        const n = sum.get(q[i]);
        pos.push(w[i].x, w[i].y + 0.00006, w[i].z);
        nor.push(n.x, n.y, n.z);
        uv.push(q[i][0] / W, 1 - (q[i][1] / H) * 0.5);
      }
      // back face, its picture turned over like a page
      for (const i of [0, 2, 1]) {
        const n = sum.get(q[i]);
        pos.push(w[i].x, w[i].y, w[i].z);
        nor.push(-n.x, -n.y, -n.z);
        uv.push(1 - q[i][0] / W, 0.5 - (q[i][1] / H) * 0.5);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

export default function make() {
  const mat = new THREE.MeshStandardMaterial({ map: texture(), roughness: 0.93, metalness: 0 });
  const sheet = new THREE.Mesh(geometry(), mat);
  sheet.name = "coupon_sheet";
  sheet.castShadow = sheet.receiveShadow = true;
  const group = new THREE.Group();
  group.name = "coupon sheet";
  group.add(sheet);
  return group;
}
