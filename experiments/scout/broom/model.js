// A corn broom lying on the ground: red-painted handle, wire-bound neck,
// flat flared head with three lines of stitching, worn at a slant, one corner gone.
import * as THREE from "three";

// ---------- layout, in millimetres; x runs from the handle's end to the straw tips ----------
const END_X = -670;            // free end of the handle
const NECK_X = 204;            // top of the straw neck; n = distance down from here
const HANDLE_R = 14;
const HANDLE_LEN = NECK_X - END_X;
const HEAD_SPAN = 480;         // n covered by the head texture

// head rings: round neck, then the shoulder and the flat flare
const RINGS = [
  { n: 0, r: 15.2 },
  { n: 20, r: 30 },
  { n: 108, r: 31 },
  { n: 138, hw: 66, ht: 37 },
  { n: 178, hw: 96, ht: 35 },
  { n: 268, hw: 118, ht: 28 },
  { n: 312, hw: 128, ht: 24 },
];
// the worn end, front (+z) to back: [z as a part of END_HW, n]
const END_HW = 150, END_HT = 13;
const END = [
  [0.88, 320],   // what is left of the front corner
  [0.58, 352],
  [0.43, 448],   // where the break starts
  [-0.14, 424],
  [-0.62, 412],
  [-1.0, 368],   // the worn, short side
];
const FLAT_Z = [1, 0.84, 0.32, -0.32, -0.84, -1];
const FLAT_H = [0, 0.82, 1, 1, 0.82, 0];

// atlas, in pixels
const S = 1024;
const HEAD = { x: 2, y: 2, w: 1020, h: 596 };
const HAND = { x: 2, y: 610, w: 1020, h: 112 };
const TUFT = { y: 734, w: 256, h: 164 };
const ENDF = { x: 2, y: 910, w: 508, h: 110 };

// ---------- noise ----------
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash(x, y) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------- cross-sections ----------
// ten points: front edge, four on top, back edge, four underneath
function ringPoints(def) {
  const pts = [];
  const x = NECK_X + def.n;
  if (def.r !== undefined) {
    const cy = 36;
    for (let j = 0; j < 10; j++) {
      const a = (j / 10) * Math.PI * 2;
      pts.push([x, cy + Math.sin(a) * def.r, Math.cos(a) * def.r]);
    }
    return pts;
  }
  for (let k = 0; k < 6; k++) pts.push([x, def.ht * (1 + FLAT_H[k]), def.hw * FLAT_Z[k]]);
  for (let k = 4; k >= 1; k--) pts.push([x, def.ht * (1 - FLAT_H[k]), def.hw * FLAT_Z[k]]);
  return pts;
}
function endPoints() {
  const pts = [];
  const at = (k, side) => [NECK_X + END[k][1] - (side < 0 ? 4 : 0), END_HT * (1 + side * FLAT_H[k]), END_HW * END[k][0]];
  for (let k = 0; k < 6; k++) pts.push(at(k, k === 0 || k === 5 ? 0 : 1));
  for (let k = 4; k >= 1; k--) pts.push(at(k, -1));
  return pts;
}

// where each ring point sits around the texture; the join is underneath
const SEAM = 7;
function aroundFractions(pts) {
  const acc = [0];
  for (let i = 1; i <= 10; i++) {
    const a = pts[(SEAM + i - 1) % 10], b = pts[(SEAM + i) % 10];
    acc.push(acc[i - 1] + Math.hypot(b[1] - a[1], b[2] - a[2]));
  }
  return acc.map((d) => d / acc[10]);
}

// the end of the straw, as a function of the way around the texture
function endProfile() {
  const pts = endPoints();
  const f = aroundFractions(pts);
  const table = f.map((v, i) => [v, pts[(SEAM + i) % 10][0] - NECK_X]);
  return (v) => {
    for (let i = 1; i < table.length; i++) {
      if (v <= table[i][0]) {
        const [v0, n0] = table[i - 1], [v1, n1] = table[i];
        return n0 + (n1 - n0) * clamp((v - v0) / (v1 - v0 || 1));
      }
    }
    return table[table.length - 1][1];
  };
}

// ---------- texture ----------
function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  const rand = rng(41);
  const nx = (n) => HEAD.x + (n / HEAD_SPAN) * HEAD.w;

  const soft = (x, y, r, rgb, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const stroke = (x0, y0, x1, y1, w, style) => {
    g.strokeStyle = style; g.lineWidth = w; g.lineCap = "round";
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  };

  // --- straw ---
  g.save();
  g.beginPath(); g.rect(0, 0, S, HEAD.y + HEAD.h + 4); g.clip();
  g.fillStyle = "rgb(110,98,80)";
  g.fillRect(0, 0, S, HEAD.y + HEAD.h + 4);
  // long straws, running from the neck to the tips
  const straws = ["140,127,103", "80,69,54", "128,119,101", "96,83,64", "148,138,116", "66,58,46"];
  for (let i = 0; i < 1500; i++) {
    const y = rand() * (HEAD.h + 6);
    const x = rand() * 1150 - 180;
    const len = 90 + rand() * 300;
    const c = straws[(rand() * straws.length) | 0];
    stroke(x, y, x + len, y + (rand() - 0.5) * 7, 1.4 + rand() * 2.4, `rgba(${c},${0.3 + rand() * 0.4})`);
  }

  // --- wire binding: two tight coils round the neck ---
  const coil = (n0, n1) => {
    const x0 = nx(n0), x1 = nx(n1);
    g.fillStyle = "rgba(40,32,24,0.55)";
    g.fillRect(x0 - 7, 0, x1 - x0 + 14, HEAD.h + 6);
    const turns = Math.round((n1 - n0) / 5.2);
    const w = (x1 - x0) / turns;
    for (let i = 0; i < turns; i++) {
      const x = x0 + i * w;
      g.fillStyle = "rgb(48,44,39)"; g.fillRect(x, 0, w, HEAD.h + 6);
      g.fillStyle = "rgb(90,85,77)"; g.fillRect(x + w * 0.14, 0, w * 0.62, HEAD.h + 6);
      g.fillStyle = "rgb(124,118,107)"; g.fillRect(x + w * 0.24, 0, w * 0.22, HEAD.h + 6);
    }
    for (let i = 0; i < 70; i++) soft(x0 + rand() * (x1 - x0), rand() * HEAD.h, 8 + rand() * 18, "82,70,56", 0.16);
  };
  coil(23, 52);
  coil(80, 106);

  // --- three lines of string ---
  for (const n of [186, 236, 286]) {
    const x = nx(n);
    const gr = g.createLinearGradient(x - 24, 0, x + 26, 0);
    gr.addColorStop(0, "rgba(52,40,28,0)");
    gr.addColorStop(0.3, "rgba(52,40,28,0.5)");
    gr.addColorStop(0.72, "rgba(52,40,28,0.6)");
    gr.addColorStop(1, "rgba(52,40,28,0)");
    g.fillStyle = gr;
    g.fillRect(x - 24, 0, 50, HEAD.h + 6);
    let y = -rand() * 10;
    while (y < HEAD.h + 6) {
      const h = 21 + rand() * 6;
      const j = (rand() - 0.5) * 2.4;
      stroke(x + j - 2, y + 4, x + j + 2, y + h - 5, 13, "rgb(66,40,33)");
      stroke(x + j - 3.5, y + 6, x + j, y + h - 8, 5, "rgba(124,86,72,0.8)");
      y += h;
    }
  }
  g.restore();

  // --- dirt over the last 80 mm, and the grain that keeps plain straw from looking new ---
  const endN = endProfile();
  const img = g.getImageData(0, 0, S, HEAD.y + HEAD.h + 4);
  const d = img.data;
  for (let y = 0; y < img.height; y++) {
    const v = clamp((y - HEAD.y) / HEAD.h);
    const tip = endN(v);
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      const n = ((x - HEAD.x) / HEAD.w) * HEAD_SPAN;
      const slow = (noise(x / 130, y / 90) - 0.5) * 0.17 + (noise(x / 45, y / 28) - 0.5) * 0.08;
      const grain = (noise(x / 5, y / 1.8) - 0.5) * 0.11 + (hash(x, y) - 0.5) * 0.05;
      let k = 1 + slow + grain;
      // ragged start of the dirt: broad tongues plus fine streaks running up the straw
      const wob = (noise(y / 41, x / 150) - 0.5) * 20 + (noise(y / 11, x / 90) - 0.5) * 18 + (noise(y / 3, x / 45) - 0.5) * 20;
      const dirt = smooth(tip - 90, tip - 46, n + wob) * 0.74 + smooth(tip - 40, tip, n + wob * 0.5) * 0.26;
      const mud = clamp(dirt * (0.84 + 0.22 * noise(x / 37, y / 13) + 0.12 * noise(x / 70, y / 2.5)));
      for (let c = 0; c < 3; c++) {
        const base = d[i + c] * k;
        d[i + c] = clamp(base + (base * 0.36 + [16, 11, 6][c] - base) * mud, 0, 255);
      }
    }
  }
  g.putImageData(img, 0, 0);

  // --- handle: x is the distance from the free end ---
  const sx = (s) => HAND.x + (s / HANDLE_LEN) * HAND.w;
  const half = HANDLE_LEN * 0.5;
  g.save();
  g.beginPath(); g.rect(0, HAND.y - 6, S, HAND.h + 12); g.clip();
  // bare, greyed wood
  g.fillStyle = "rgb(122,105,82)";
  g.fillRect(0, HAND.y - 6, S, HAND.h + 12);
  for (let i = 0; i < 170; i++) {
    const y = HAND.y + rand() * HAND.h, x = rand() * S;
    stroke(x, y, x + 40 + rand() * 190, y + (rand() - 0.5) * 4, 1 + rand() * 1.8,
      rand() < 0.65 ? "rgba(90,70,50,0.3)" : "rgba(176,157,126,0.3)");
  }
  // faded red paint on the top half
  const edge = sx(half);
  g.fillStyle = "rgb(106,58,50)";
  g.fillRect(0, HAND.y - 6, edge, HAND.h + 12);
  g.fillStyle = "rgba(60,26,20,0.55)"; g.fillRect(edge - 3, HAND.y - 6, 4, HAND.h + 12);
  g.fillStyle = "rgba(160,112,96,0.45)"; g.fillRect(edge - 7, HAND.y - 6, 4, HAND.h + 12);
  g.restore();

  const him = g.getImageData(0, HAND.y - 6, S, HAND.h + 12);
  const h = him.data;
  for (let y = 0; y < him.height; y++) {
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      const s = ((x - HAND.x) / HAND.w) * HANDLE_LEN;
      // the paint has faded more on the side turned to the sky
      const painted = s < half ? 1 : 0;
      const sun = painted * smooth(0.45, 0.8, noise(x / 110, y / 36)) * 0.38;
      for (let c = 0; c < 3; c++) h[i + c] += ([128, 95, 84][c] - h[i + c]) * sun;
      // paint worn off where the two hands held it
      const around = ((y - 6) / HAND.h) * Math.PI * 2;
      const wob = (noise(x / 26, y / 15) - 0.5) * 0.85 + (noise(x / 7, y / 5) - 0.5) * 0.5;
      const grip = (mid, len) => {
        const q = Math.abs(s - mid) / len + wob + 0.16 * Math.sin(around + mid);
        return 1 - smooth(0.66, 1.06, q);
      };
      const worn = painted * Math.max(grip(104, 66), grip(336, 58) * 0.97);
      if (worn > 0) {
        const wood = [106, 84, 61];
        const gr = (noise(x / 40, y / 3) - 0.5) * 0.3;
        const rim = worn * (1 - worn) * 4; // a lifted, pale edge of old primer
        for (let c = 0; c < 3; c++) {
          let t = h[i + c] + (wood[c] * (1 + gr) - h[i + c]) * worn;
          t += ([152, 128, 108][c] - t) * rim * 0.12;
          // hand grease in the middle of each worn patch
          t *= 1 - 0.3 * smooth(0.75, 1, worn) * noise(x / 60, y / 22);
          h[i + c] = t;
        }
      }
      const k = 1 + (noise(x / 80, y / 30) - 0.5) * 0.15 + (noise(x / 9, y / 2) - 0.5) * 0.09 + (hash(x, y + 700) - 0.5) * 0.05;
      for (let c = 0; c < 3; c++) h[i + c] = clamp(h[i + c] * k, 0, 255);
    }
  }
  g.putImageData(him, 0, HAND.y - 6);
  // hang hole near the end, on the side that faces up
  {
    const x = sx(34), y = HAND.y + HAND.h * HOLE_V;
    g.fillStyle = "rgba(184,140,116,0.8)";
    g.beginPath(); g.ellipse(x + 1.5, y + 2, 8, 17, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = "rgb(36,24,18)";
    g.beginPath(); g.ellipse(x, y, 6, 14, 0, 0, Math.PI * 2); g.fill();
  }

  // --- four cut-out tufts: straws leave the left side and end raggedly ---
  for (let t = 0; t < 4; t++) {
    const x0 = t * TUFT.w;
    g.save();
    g.beginPath(); g.rect(x0 + 1, TUFT.y, TUFT.w - 2, TUFT.h); g.clip();
    for (let i = 0; i < 17; i++) {
      const y = TUFT.y + 10 + ((i + rand() * 0.8) / 17) * (TUFT.h - 20);
      const len = TUFT.w * (0.3 + rand() * rand() * 0.65);
      const bend = (rand() - 0.5) * 28;
      const c = ["66,54,40", "86,73,55", "49,39,29", "104,90,69"][(rand() * 4) | 0];
      g.fillStyle = `rgb(${c})`;
      const w = 6 + rand() * 4.5;
      g.beginPath();
      g.moveTo(x0, y - w);
      g.lineTo(x0 + len, y + bend - 1.2);
      g.lineTo(x0 + len, y + bend + 1.2);
      g.lineTo(x0, y + w);
      g.fill();
    }
    g.fillStyle = "rgb(56,46,34)";
    g.fillRect(x0, TUFT.y + 8, 16, TUFT.h - 16);
    g.restore();
  }

  // --- cut ends of the straw ---
  g.fillStyle = "rgb(70,57,42)";
  g.fillRect(0, ENDF.y - 6, ENDF.x + ENDF.w + 4, ENDF.h + 12);
  for (let i = 0; i < 1100; i++) {
    const x = ENDF.x + rand() * ENDF.w, y = ENDF.y + rand() * ENDF.h;
    const c = ["112,94,70", "52,41,30", "134,115,88", "90,74,54"][(rand() * 4) | 0];
    g.fillStyle = `rgb(${c})`;
    g.beginPath(); g.ellipse(x, y, 2 + rand() * 3, 2.5 + rand() * 4, 0, 0, Math.PI * 2); g.fill();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// the handle's seven sides start underneath; the hang hole sits on the upper front one
const HAND_A0 = (270 - 180 / 7) * (Math.PI / 180);
const HOLE_V = (() => {
  const a = 70 * (Math.PI / 180);
  return (((a - HAND_A0) / (Math.PI * 2)) % 1 + 1) % 1;
})();

// ---------- mesh ----------
function makeGeometry() {
  const tris = []; // { p: [a,b,c], uv: [a,b,c], g: smoothing group }
  const tri = (a, b, c, ua, ub, uc, group) => tris.push({ p: [a, b, c], uv: [ua, ub, uc], g: group });
  const quad = (a, b, c, d, ua, ub, uc, ud, group) => {
    tri(a, b, c, ua, ub, uc, group);
    tri(a, c, d, ua, uc, ud, group);
  };
  const px = (x, y) => [x / S, 1 - y / S];

  // --- head ---
  const rings = RINGS.map(ringPoints);
  rings.push(endPoints());
  const fr = rings.map(aroundFractions);
  const headUV = (ri, i) => {
    const p = rings[ri][(SEAM + i) % 10];
    return px(HEAD.x + ((p[0] - NECK_X) / HEAD_SPAN) * HEAD.w, HEAD.y + fr[ri][i] * HEAD.h);
  };
  for (let ri = 0; ri < rings.length - 1; ri++) {
    for (let i = 0; i < 10; i++) {
      const j = (SEAM + i) % 10, k = (j + 1) % 10;
      const a = rings[ri][j], b = rings[ri + 1][j], c = rings[ri + 1][k], e = rings[ri][k];
      const ua = headUV(ri, i), ub = headUV(ri + 1, i), uc = headUV(ri + 1, i + 1), ue = headUV(ri, i + 1);
      if (a[2] + e[2] >= 0) quad(a, b, c, e, ua, ub, uc, ue, "head");
      else quad(b, c, e, a, ub, uc, ue, ua, "head");
    }
  }

  // the worn end: a strip from top to bottom
  const end = rings[rings.length - 1];
  const top = [0, 1, 2, 3, 4, 5].map((k) => end[k]);
  const bot = [end[0], end[9], end[8], end[7], end[6], end[5]];
  const euv = (p) => px(ENDF.x + ((END_HW - p[2]) / (2 * END_HW)) * ENDF.w, ENDF.y + (1 - p[1] / (2 * END_HT)) * ENDF.h);
  for (let k = 0; k < 5; k++) {
    const t0 = top[k], t1 = top[k + 1], b0 = bot[k], b1 = bot[k + 1];
    if (k === 0) tri(t0, b1, t1, euv(t0), euv(b1), euv(t1), "end");
    else if (k === 4) tri(t0, b0, t1, euv(t0), euv(b0), euv(t1), "end");
    else quad(t0, b0, b1, t1, euv(t0), euv(b0), euv(b1), euv(t1), "end");
  }

  // --- handle ---
  const axisY = (x) => 12.7 + ((x - (END_X + 7)) / (NECK_X - (END_X + 7))) * (36 - 12.7);
  const hr = (x, r) => {
    const pts = [];
    for (let j = 0; j < 7; j++) {
      const a = HAND_A0 + (j / 7) * Math.PI * 2;
      pts.push([x, axisY(x) + Math.sin(a) * r, Math.cos(a) * r]);
    }
    return pts;
  };
  const hRings = [hr(END_X, 10.5), hr(END_X + 7, HANDLE_R), hr(NECK_X + 14, HANDLE_R)];
  const huv = (x, j) => px(HAND.x + (Math.min(x - END_X, HANDLE_LEN) / HANDLE_LEN) * HAND.w, HAND.y + (j / 7) * HAND.h);
  for (let ri = 0; ri < 2; ri++) {
    for (let j = 0; j < 7; j++) {
      const a = hRings[ri][j], b = hRings[ri + 1][j], c = hRings[ri + 1][(j + 1) % 7], e = hRings[ri][(j + 1) % 7];
      quad(a, b, c, e, huv(a[0], j), huv(b[0], j), huv(c[0], j + 1), huv(e[0], j + 1), "handle");
    }
  }
  const cuv = (p) => px(HAND.x + 40 + p[2] * 1.6, HAND.y + 26 + (p[1] - axisY(END_X)) * 1.6);
  for (let j = 1; j < 6; j++) {
    const a = hRings[0][0], b = hRings[0][j], c = hRings[0][j + 1];
    tri(a, b, c, cuv(a), cuv(b), cuv(c), "cap");
  }

  // --- tufts ---
  const tuv = (t, u, v) => px(t * TUFT.w + 3 + u * (TUFT.w - 6), TUFT.y + 3 + v * (TUFT.h - 6));
  let card = 0;
  const tuft = (a, b, c, d) => { // a, b on the straw; d, c their outer ends
    const t = card++ % 4;
    quad(a, d, c, b, tuv(t, 0, 0), tuv(t, 1, 0), tuv(t, 1, 1), tuv(t, 0, 1), "tuft" + card);
  };
  // across the end: one row from the middle of the cut face, resting on the ground
  const mid = (k) => [(top[k][0] + bot[k][0]) / 2, (top[k][1] + bot[k][1]) / 2, top[k][2]];
  const reach = [30, 24, 48, 40, 42];
  const drift = [6, 10, 4, -5, -9];
  for (let k = 0; k < 5; k++) {
    const a = mid(k), b = mid(k + 1);
    tuft(a, b,
      [b[0] + reach[k] * (k === 4 ? 0.8 : 1.05), 1.5, b[2] + drift[k] - 3],
      [a[0] + reach[k] * 0.85, 1.5, a[2] + drift[k] + 3]);
  }
  // a second, shorter row lifting from the upper edge of the long part
  for (const [k, len, lift] of [[2, 28, 4], [3, 22, 3]]) {
    const a = top[k], b = top[k + 1];
    tuft(a, b,
      [b[0] + len, b[1] - 6 + lift, b[2] - 6],
      [a[0] + len * 0.8, a[1] - 8 + lift, a[2] - 2]);
  }
  // strays along both flanks
  const flank = (ri, j, t0, t1, out, along, side) => {
    const p = rings[ri][j], q = rings[ri + 1][j];
    const at = (t) => [0, 1, 2].map((c) => p[c] + (q[c] - p[c]) * t);
    const a = at(t0), b = at(t1), u = card++ % 4;
    const tip = [b[0] + along, Math.max(2, a[1] - 14), b[2] + side * out];
    tri(a, tip, b, tuv(u, 0, 0.1), tuv(u, 0.95, 0.5), tuv(u, 0, 0.9), "stray" + card);
  };
  flank(5, 0, 0.1, 0.55, 26, 42, 1);
  flank(4, 5, 0.45, 0.9, 20, 46, -1);
  flank(6, 5, 0.0, 0.7, 19, 34, -1);
  // two snapped straws left in the break
  for (const [k, t, len, z] of [[0, 0.55, 46, 12], [1, 0.35, 36, 10]]) {
    const a = mid(k), b = mid(k + 1);
    const at = (s) => [0, 1, 2].map((c) => a[c] + (b[c] - a[c]) * s);
    const u = card++ % 4;
    tri(at(t - 0.3), [at(t)[0] + len, 2, at(t)[2] + z], at(t + 0.3),
      tuv(u, 0, 0.1), tuv(u, 0.95, 0.5), tuv(u, 0, 0.9), "snap" + card);
  }

  // normals: smooth inside a group, hard between groups
  const key = (t, p) => t.g + "|" + p.map((v) => v.toFixed(2)).join(",");
  const sum = new Map();
  const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3();
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  for (const t of tris) {
    va.fromArray(t.p[0]); vb.fromArray(t.p[1]); vc.fromArray(t.p[2]);
    const n = new THREE.Vector3().crossVectors(e1.subVectors(vb, va), e2.subVectors(vc, va));
    for (const p of t.p) {
      const k = key(t, p);
      if (!sum.has(k)) sum.set(k, new THREE.Vector3());
      sum.get(k).add(n);
    }
  }
  const pos = [], nor = [], uv = [];
  for (const t of tris) {
    for (let i = 0; i < 3; i++) {
      const p = t.p[i];
      const n = sum.get(key(t, p)).clone().normalize();
      // thin cards are lit as if they faced the sky, so they match the straw
      if (/^(tuft|stray|snap)/.test(t.g)) n.set(0.15, 1, 0).normalize();
      pos.push(p[0] / 1000, p[1] / 1000, p[2] / 1000);
      nor.push(n.x, n.y, n.z);
      uv.push(t.uv[i][0], t.uv[i][1]);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return geo;
}

export default function make() {
  const material = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    roughness: 0.88,
    metalness: 0,
    alphaTest: 0.45,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(makeGeometry(), material);
  mesh.name = "broom";
  const group = new THREE.Group();
  group.name = "broom";
  group.add(mesh);
  return group;
}
