import * as THREE from "three";

// A birthday card standing half open: two leaves 127 x 178 mm joined at a fold.
const W = 127, H = 178;          // leaf size, mm
const CELL = 256, TEX = 512;     // four faces in a 2 x 2 atlas

// ---------- noise ----------
function hash(x, y, s) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y, s) => 0.57 * noise(x, y, s) + 0.29 * noise(x * 2.3, y * 2.3, s + 1) + 0.14 * noise(x * 5.1, y * 5.1, s + 2);
const clamp = (v) => Math.max(0, Math.min(1, v));
const step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

// ---------- painting helpers (all in mm, y down from the top of a leaf) ----------
function shape(g, fill, path, dabs = 0, light = "#fff6e0", dark = "#4a3038") {
  g.beginPath(); path(g); g.closePath(); g.fillStyle = fill; g.fill();
  if (!dabs) return;
  // loose brushwork inside the shape: lit from the upper left
  g.save(); g.clip();
  for (let i = 0; i < dabs; i++) {
    const x = rnd() * W, y = rnd() * H;
    g.globalAlpha = 0.05 + rnd() * 0.08;
    g.fillStyle = rnd() < 0.5 ? light : dark;
    g.beginPath(); g.ellipse(x, y, 2 + rnd() * 5, 0.8 + rnd() * 1.8, -0.5 + rnd(), 0, 7); g.fill();
  }
  g.restore();
}
function soft(g, x, y, rx, ry, color, alpha) {
  g.save(); g.translate(x, y); g.scale(rx, ry);
  const r = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  r.addColorStop(0, `rgba(${color},${alpha})`); r.addColorStop(1, `rgba(${color},0)`);
  g.fillStyle = r; g.fillRect(-1, -1, 2, 2); g.restore();
}
function words(g, text, x, y, size, font, color, maxW, spacing = 0) {
  g.font = font.replace("#", size + "px"); g.fillStyle = color;
  g.textAlign = "center"; g.textBaseline = "alphabetic";
  g.letterSpacing = spacing + "px";
  const w = g.measureText(text).width;
  g.save(); g.translate(x, y);
  if (maxW && w > maxW) g.scale(maxW / w, maxW / w);
  g.fillText(text, 0, 0); g.restore();
  g.letterSpacing = "0px";
}
function leaf(g, x, y, len, ang, color) {
  g.save(); g.translate(x, y); g.rotate(ang);
  shape(g, color, (p) => { p.moveTo(0, 0); p.quadraticCurveTo(len * 0.5, -len * 0.42, len, 0); p.quadraticCurveTo(len * 0.5, len * 0.42, 0, 0); });
  g.strokeStyle = "rgba(214,218,180,0.45)"; g.lineWidth = 0.5;
  g.beginPath(); g.moveTo(1, 0); g.lineTo(len * 0.75, 0); g.stroke();
  g.restore();
}
function flower(g, x, y, r, color, turn = 0) {
  for (let i = 0; i < 5; i++) {
    const a = turn + i * 1.2566;
    g.fillStyle = color;
    g.beginPath(); g.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.55, r * 0.43, a, 0, 7); g.fill();
    soft(g, x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75, r * 0.45, r * 0.45, "250,232,220", 0.5);
  }
  g.fillStyle = "#b08c3e"; g.beginPath(); g.arc(x, y, r * 0.33, 0, 7); g.fill();
  soft(g, x + r * 0.1, y + r * 0.1, r * 0.3, r * 0.3, "90,60,30", 0.6);
}

// ---------- the four faces ----------
function frontArt(g) {
  g.fillStyle = "#6c91a4"; g.fillRect(0, 0, W, H);

  words(g, "Hooray!", 64, 38, 36, "italic bold # Georgia, serif", "#84343f", 110);
  words(g, "it\u2019s your birthday", 64, 55, 12.5, "italic bold # Georgia, serif", "#263f55", 104);

  // plate and foot
  soft(g, 66, 153, 48, 7, "38,62,78", 0.45);
  shape(g, "#d8d2c0", (p) => { p.moveTo(52, 158); p.quadraticCurveTo(60, 154, 59, 147); p.lineTo(68, 147); p.quadraticCurveTo(67, 154, 75, 158); });
  shape(g, "#e3ddca", (p) => p.ellipse(63.5, 146, 45, 5.5, 0, 0, 7), 60);
  // lower tier
  shape(g, "#b4666c", (p) => { p.moveTo(29, 113); p.lineTo(98, 113); p.lineTo(98, 142); p.bezierCurveTo(86, 149, 41, 149, 29, 142); }, 260);
  shape(g, "#e9d6ae", (p) => { p.moveTo(29, 129); p.bezierCurveTo(45, 134, 82, 134, 98, 129); p.lineTo(98, 134); p.bezierCurveTo(82, 139, 45, 139, 29, 134); }, 40);
  // icing with drips
  shape(g, "#eee4cc", (p) => {
    p.moveTo(29, 114); p.bezierCurveTo(33, 105, 94, 105, 98, 114);
    p.lineTo(98, 118);
    const d = [[93, 4], [85, 10], [77, 3], [68, 8], [58, 4], [49, 12], [40, 5], [33, 8]];
    let x = 98;
    for (const [dx, len] of d) {
      p.bezierCurveTo(x - 2, 118, dx + 3.5, 117, dx + 3, 119 + len * 0.6);
      p.bezierCurveTo(dx + 3, 121 + len, dx - 3, 121 + len, dx - 3, 119 + len * 0.6);
      x = dx - 3;
    }
    p.bezierCurveTo(29, 118, 29, 118, 29, 116);
  }, 90, "#fffaea", "#a58a70");
  // upper tier
  shape(g, "#c98f8c", (p) => { p.moveTo(42, 95); p.lineTo(85, 95); p.lineTo(85, 111); p.bezierCurveTo(74, 115, 53, 115, 42, 111); }, 160);
  shape(g, "#eee4cc", (p) => {
    p.moveTo(42, 96); p.bezierCurveTo(46, 88, 81, 88, 85, 96);
    p.bezierCurveTo(85, 104, 80, 105, 78, 99); p.bezierCurveTo(74, 97, 72, 108, 68, 106);
    p.bezierCurveTo(65, 105, 66, 99, 61, 99); p.bezierCurveTo(56, 99, 57, 103, 53, 103);
    p.bezierCurveTo(49, 103, 51, 98, 47, 99); p.bezierCurveTo(43, 101, 42, 99, 42, 96);
  }, 40, "#fffaea", "#a58a70");
  // round shading on both tiers
  for (const [x, y, w, h] of [[29, 113, 69, 33], [42, 93, 43, 20]]) {
    const sh = g.createLinearGradient(x, 0, x + w, 0);
    sh.addColorStop(0, "rgba(90,40,50,0.18)"); sh.addColorStop(0.3, "rgba(255,240,220,0.12)");
    sh.addColorStop(0.65, "rgba(90,40,50,0)"); sh.addColorStop(1, "rgba(80,35,50,0.3)");
    g.fillStyle = sh; g.fillRect(x, y + 1, w, h - 4);
  }
  // cherries
  for (const [x, y] of [[35, 110], [92, 110], [48, 108.5], [79, 108.5]]) {
    shape(g, "#8c2f36", (p) => p.arc(x, y, 3.6, 0, 7));
    soft(g, x - 1.2, y - 1.3, 1.8, 1.8, "240,200,190", 0.8);
  }
  // candles and flames
  for (const [x, top, c] of [[52, 76, "#b59447"], [63.5, 72, "#3f6d70"], [75, 77, "#9a4a52"]]) {
    shape(g, "#e8dfc8", (p) => p.rect(x - 2.3, top, 4.6, 94 - top));
    g.save(); g.beginPath(); g.rect(x - 2.3, top, 4.6, 94 - top); g.clip();
    g.strokeStyle = c; g.lineWidth = 2.6;
    for (let y = top; y < 100; y += 6) { g.beginPath(); g.moveTo(x - 4, y + 3); g.lineTo(x + 4, y - 1.5); g.stroke(); }
    g.restore();
    soft(g, x, top - 7, 10, 12, "246,226,160", 0.55);
    shape(g, "#d8a13c", (p) => { p.moveTo(x, top - 13); p.bezierCurveTo(x + 2, top - 9, x + 4.5, top - 5, x + 2.4, top - 2); p.bezierCurveTo(x, top, x - 4, top - 1, x - 3.2, top - 5); p.bezierCurveTo(x - 2.4, top - 8, x - 0.4, top - 9, x, top - 13); });
    soft(g, x, top - 4, 2.2, 3.5, "255,240,190", 1);
  }
  // sprigs beside the plate
  leaf(g, 26, 145, 17, 3.5, "#55714f"); leaf(g, 27, 146, 15, 2.55, "#65805a"); leaf(g, 25, 143, 13, 4.5, "#55714f");
  flower(g, 25, 145, 9, "#b96f74", 0.3); flower(g, 15, 135, 5.5, "#dcc9a4", 1);
  leaf(g, 103, 129, 16, -0.6, "#55714f"); leaf(g, 103, 130, 14, 0.25, "#65805a"); leaf(g, 105, 126, 14, -1.55, "#55714f");
  flower(g, 104, 128, 8, "#dcc9a4", 0.9); flower(g, 114, 117, 5.5, "#b96f74", 0);
  // a few painted confetti dots around the greeting's lower edge
  for (const [x, y, c] of [[17, 72, "#84343f"], [30, 86, "#e6d8b0"], [110, 74, "#e6d8b0"], [98, 87, "#84343f"], [15, 101, "#b59447"], [112, 96, "#3f5f68"]]) {
    g.fillStyle = c; g.beginPath(); g.ellipse(x, y, 2.4, 1.8, rnd() * 3, 0, 7); g.fill();
  }
}

function insideLeft(g) {
  g.fillStyle = "#d9d0b9"; g.fillRect(0, 0, W, H);
  // a small printed posy in the middle of a plain page
  g.translate(0, -15);
  g.strokeStyle = "#65805a"; g.lineWidth = 1.3; g.lineCap = "round";
  for (const [x, y, cx] of [[48, 70, 50], [65, 58, 62], [81, 73, 78]]) {
    g.beginPath(); g.moveTo(64, 111); g.quadraticCurveTo(cx, 92, x, y); g.stroke();
  }
  leaf(g, 61, 98, 20, 3.7, "#65805a"); leaf(g, 67, 96, 19, -0.5, "#55714f"); leaf(g, 63, 84, 13, 4.2, "#7a9268");
  flower(g, 48, 70, 9.5, "#b96f74", 0.2); flower(g, 65, 57, 11, "#6c91a4", 1); flower(g, 81, 73, 8.5, "#c99a96", 0.7);
  shape(g, "#6c91a4", (p) => { p.moveTo(64, 108); p.quadraticCurveTo(50, 101, 52, 112); p.quadraticCurveTo(58, 115, 64, 109); p.quadraticCurveTo(70, 115, 76, 112); p.quadraticCurveTo(78, 101, 64, 108); });
  words(g, "thinking of you today", 64, 134, 8.5, "italic # Georgia, serif", "#5c5a66", 100);
}

function insideRight(g) {
  g.fillStyle = "#ddd4bd"; g.fillRect(0, 0, W, H);
  words(g, "A Birthday Wish", 64, 30, 13, "italic bold # Georgia, serif", "#84343f", 108);
  g.fillStyle = "#8d7f6c"; g.fillRect(34, 37, 60, 0.9);
  flower(g, 64, 37.5, 3.6, "#b96f74");
  const verse = ["Another candle on the cake,", "another year to share,", "may every wish you make", "be waiting for you there."];
  verse.forEach((t, i) => words(g, t, 64, 55 + i * 12, 8.4, "# Georgia, serif", "#37343c", 112));
  // signature, handwritten
  g.save(); g.translate(72, 122); g.rotate(-0.07);
  words(g, "Lots of love,", -8, 0, 11, "# 'Bradley Hand', 'Segoe Print', cursive", "#2e3d66", 90);
  words(g, "Auntie Mo  x x", 6, 17, 14, "bold # 'Bradley Hand', 'Segoe Print', cursive", "#2e3d66", 90);
  g.restore();
}

function backArt(g) {
  g.fillStyle = "#6c91a4"; g.fillRect(0, 0, W, H);
  flower(g, 64, 116, 6, "#dcc9a4", -0.3);
  leaf(g, 56, 118, 11, 3.0, "#3f5f50"); leaf(g, 72, 118, 11, 0.15, "#3f5f50");
  words(g, "PIPPIN & BRIAR", 64, 134, 8, "bold # Georgia, serif", "#263f55", 90, 0.8);
  words(g, "cards painted by hand", 64, 143, 6, "italic # Georgia, serif", "#263f55", 80);
  // small print as fine uneven lines, and a price code
  g.fillStyle = "rgba(38,63,85,0.6)";
  [[36, 149, 56], [42, 153, 44]].forEach(([x, y, w]) => {
    for (let a = x; a < x + w; ) { const l = 3 + rnd() * 8; g.fillRect(a, y, Math.min(l, x + w - a), 1.3); a += l + 1.6; }
  });
  g.fillStyle = "#d9d3c0"; g.fillRect(83, 156, 33, 16);
  g.fillStyle = "#33323a";
  for (let x = 85.5; x < 113; ) { const w = 0.6 + Math.floor(rnd() * 3) * 0.55; g.fillRect(x, 158, w, 10); x += w + 0.8 + rnd() * 0.7; }
}

// ---------- ageing, per pixel ----------
// Torn bottom corner of the front leaf: u from the fold, v up from the ground (mm).
const TEAR = [[55, -4], [66, 4], [77, 11], [83, 24], [96, 29], [104, 41], [117, 45], [131, 57]];
function tearLine(u) {                // height of the tear above the ground
  if (u < TEAR[0][0]) return TEAR[0][1];
  let i = 0; while (i < TEAR.length - 2 && u > TEAR[i + 1][0]) i++;
  const [a, b] = [TEAR[i], TEAR[i + 1]];
  return a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]);
}
function tearDepth(u, v) {            // > 0 means torn away
  if (u < TEAR[0][0]) return -99;
  return tearLine(u) - v + (fbm(u / 7, v / 7, 41) - 0.5) * 6 + (noise(u / 1.6, v / 1.6, 43) - 0.5) * 1.8;
}

function age(data, face) {
  const outerFront = face === 0;
  for (let py = 0; py < CELL; py++) for (let px = 0; px < CELL; px++) {
    const i = (py * CELL + px) * 4;
    const x = (px + 0.5) * W / CELL, y = (py + 0.5) * H / CELL;
    const u = face === 1 || face === 3 ? W - x : x;   // distance from the fold
    const v = H - y;                                  // height above the ground
    let c = [data[i], data[i + 1], data[i + 2]];
    const mix = (t, k) => { for (let j = 0; j < 3; j++) c[j] += (t[j] - c[j]) * k; };

    if (outerFront) {
      // sun-bleached everywhere but under whatever lay across the top left corner
      const wob = (fbm(x / 9, y / 9, 5) - 0.5) * 3.5;
      const under = Math.min(step(-2.5, 2.5, 80 - x - 0.24 * (62 - y) + wob),
                             step(-2.5, 2.5, 66 - y + 0.30 * (62 - x) + wob));
      const k = 1 - under;
      const grey = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
      mix([grey, grey, grey], 0.2 * k);
      mix([205, 203, 188], (0.36 + 0.12 * (fbm(x / 30, y / 30, 9) - 0.5)) * k);
    } else if (face === 3) {
      mix([214, 212, 198], 0.12);
    }

    // slow unevenness and fine grain
    const slow = (fbm(x / 24, y / 24, 11 + face) - 0.5) * 0.11;
    const grain = (noise(px / 1.4, py / 1.4, 21 + face) - 0.5) * 0.085 + (hash(px, py, 31 + face) - 0.5) * 0.035;
    for (let j = 0; j < 3; j++) c[j] *= 1 + slow + grain;

    // brown damp wicked up from the ground, higher towards the torn corner
    let top = 9 + 22 * fbm(u / 26, 0.3, 51) + 17 * step(55, 115, u);
    if (face < 2) top = Math.max(top, (tearLine(u) + 8 + 13 * fbm(u / 17, 2.7, 52)) * step(48, 80, u));
    top += (fbm(u / 15, v / 15, 53) - 0.5) * 9 + (fbm(u / 4, v / 4, 54) - 0.5) * 3.5;
    const d = top - v;
    if (d > -1.5) {
      const inside = step(-1.2, 1.5, d);
      const low = 1 - step(0, 20, v - (face < 2 ? Math.max(0, tearLine(u)) : 0));
      const blot = fbm(u / 11, v / 11, 55);
      mix([140, 106, 66], inside * clamp(0.29 + 0.34 * low + 0.45 * (blot - 0.5)));
      // sharp on the dry side, bleeding back into the wet side by uneven amounts
      const bleed = 1.2 + 6 * Math.pow(noise(u / 14, 2, 57), 2);
      const rim = d < 1 ? step(-1, 1, d) : Math.exp(-(d - 1) / bleed);
      mix([104, 74, 46], rim * clamp(2.1 * fbm(u / 19, v / 19, 59) - 0.42));
      mix([84, 62, 44], (1 - step(0, 7, v - 4 * fbm(u / 9, 1, 61))) * 0.42);
    }

    if (face < 2) {
      // the limp corner has soaked up more and is creased where it gave way
      const limp = step(52, 0, Math.hypot(u - W, v - 12) - 14 * fbm(u / 9, v / 9, 65));
      mix([122, 94, 62], limp * 0.3);
      const along = clamp((u - 84) / 30);
      const crease = Math.abs(v - (tearLine(u) + 21 - 0.2 * (u - 70) + (fbm(u / 9, 3, 67) - 0.5) * 3));
      if (outerFront && u > 84) mix([224, 214, 192], (1 - step(0, 1.7, crease)) * 0.6 * along ** 0.4);
    }

    // torn edge (a little pale fibre, unevenly) and soft rounded corners
    let alpha = 255;
    const t = tearDepth(u, v);
    if (t > 0) alpha = 0;
    else if (t > -4.5 && face < 2) mix([192, 172, 138], step(-4.5, -1, t) * clamp(fbm(u / 5, v / 5, 63) * 2.2 - 0.6));
    for (const [cu, cv, r] of [[W, H, 5], [W, 0, 5], [0, H, 1.6], [0, 0, 1.6]]) {
      const du = r - Math.abs(u - cu), dv = r - Math.abs(v - cv);
      if (du > 0 && dv > 0 && Math.hypot(du, dv) > r) alpha = 0;
    }
    // the torn corner belongs to the front leaf only
    if (face >= 2 && t > 0) {
      alpha = 255;
      for (const [cu, cv, r] of [[W, H, 5], [W, 0, 5]]) {
        const du = r - Math.abs(u - cu), dv = r - Math.abs(v - cv);
        if (du > 0 && dv > 0 && Math.hypot(du, dv) > r) alpha = 0;
      }
    }
    data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = alpha;
  }
}

function makeTexture() {
  seed = 7;
  const data = new Uint8Array(TEX * TEX * 4);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = CELL;
  const g = canvas.getContext("2d", { willReadFrequently: true });
  // face order: front outer, front inner, back inner, back outer
  [frontArt, insideLeft, insideRight, backArt].forEach((art, face) => {
    g.setTransform(CELL / W, 0, 0, CELL / H, 0, 0);
    g.save(); art(g); g.restore();
    const img = g.getImageData(0, 0, CELL, CELL);
    age(img.data, face);
    const ox = (face % 2) * CELL, oy = Math.floor(face / 2) * CELL;
    for (let row = 0; row < CELL; row++)
      data.set(img.data.subarray(row * CELL * 4, (row + 1) * CELL * 4), ((oy + row) * TEX + ox) * 4);
  });
  const tex = new THREE.DataTexture(data, TEX, TEX, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

// ---------- geometry ----------
export default function make() {
  const fa = THREE.MathUtils.degToRad(-6), ba = THREE.MathUtils.degToRad(-66);  // 60 degrees open
  const dirF = new THREE.Vector3(Math.cos(fa), 0, Math.sin(fa));
  const dirB = new THREE.Vector3(Math.cos(ba), 0, Math.sin(ba));
  const outF = new THREE.Vector3(-Math.sin(fa), 0, Math.cos(fa));   // away from the inside
  const outB = new THREE.Vector3(Math.sin(ba), 0, -Math.cos(ba));
  const bis = dirF.clone().add(dirB).normalize();

  // front leaf points: [u, v, extra push outward] in mm
  const bow = (u) => 9 * Math.sin(Math.PI * u / W);
  const F = [
    [0, 0], [32, 0], [60, 0],                           // 0 1 2  bottom
    [0, H], [32, H], [64, H], [97, H], [W, H, 2],       // 3..7   top
    [97, 66, 1],                                        // 8      where the soft corner starts to bend
    [80, 17, 5], [102, 36, 13], [W, 55, 9],             // 9 10 11  the torn edge
  ];
  const Ft = [
    [0, 1, 4], [0, 4, 3], [1, 2, 5], [1, 5, 4],
    [2, 8, 6], [2, 6, 5], [8, 11, 7], [8, 7, 6],
    [2, 9, 8], [9, 10, 8], [10, 11, 8],
  ];
  const B = [[0, 0], [W, 0], [0, H], [W, H]];
  const Bt = [[0, 1, 3], [0, 3, 2]];

  const pos = [], nor = [], uv = [];
  const HAIR = 0.22;  // mm: the two faces of a sheet, back to back
  function face(pts, tris, dir, out, side, cell) {   // side +1 = outer, -1 = inner
    const P = pts.map(([u, v, e = 0]) => {
      const p = dir.clone().multiplyScalar(u).addScaledVector(out, (pts === F ? bow(u) : 0) + e);
      p.y = v;
      if (u === 0) p.addScaledVector(bis, -side * HAIR); else p.addScaledVector(out, side * HAIR);
      return p;
    });
    // winding so that the face looks towards out * side
    const want = out.clone().multiplyScalar(side);
    const T = tris.map(([a, b, c]) => {
      const n = P[b].clone().sub(P[a]).cross(P[c].clone().sub(P[a]));
      return n.dot(want) >= 0 ? [a, b, c] : [a, c, b];
    });
    const N = P.map(() => new THREE.Vector3());
    for (const [a, b, c] of T) {
      const n = P[b].clone().sub(P[a]).cross(P[c].clone().sub(P[a]));
      N[a].add(n); N[b].add(n); N[c].add(n);
    }
    const ox = (cell % 2) * CELL, oy = Math.floor(cell / 2) * CELL;
    const mirrored = cell === 1 || cell === 3;
    for (const t of T) for (const k of t) {
      const [u, v] = pts[k];
      pos.push(P[k].x / 1000, P[k].y / 1000, P[k].z / 1000);
      const n = N[k].clone().normalize(); nor.push(n.x, n.y, n.z);
      const s = mirrored ? 1 - u / W : u / W;
      uv.push((ox + 0.5 + s * (CELL - 1)) / TEX, (oy + 0.5 + (1 - v / H) * (CELL - 1)) / TEX);
    }
  }
  face(F, Ft, dirF, outF, 1, 0);
  face(F, Ft, dirF, outF, -1, 1);
  face(B, Bt, dirB, outB, -1, 2);
  face(B, Bt, dirB, outB, 1, 3);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);

  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), alphaTest: 0.5, roughness: 0.86, metalness: 0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "card";
  mesh.castShadow = mesh.receiveShadow = true;
  const group = new THREE.Group();
  group.name = "greeting card";
  group.add(mesh);
  return group;
}
