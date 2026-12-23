// Upright vacuum, baseline of experiments/scout/upright-vacuum/model.js (1,444 triangles).
// make() is the baseline, make("under") one step too far. Metres, Y up, front +Z.
import * as THREE from "three";

// ---------- the detailed model's painting (copied) ----------
const REG = [[0, 0], [512, 0], [0, 512], [512, 512]];
let seed = 11;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const rr = (a, b) => a + (b - a) * rnd();
function px(reg, u) { return REG[reg][0] + 8 + (1 - u) * 496; }
function py(reg, t) { return REG[reg][1] + 8 + (1 - t) * 496; }
function paintSource() {
  const c = document.createElement("canvas");
  c.width = c.height = 1024;
  const g = c.getContext("2d");

  const blob = (x, y, r, col, a) => {
    for (const dx of [-512, 0, 512]) {
      const gr = g.createRadialGradient(x + dx, y, 0, x + dx, y, r);
      gr.addColorStop(0, `rgba(${col},${a})`);
      gr.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = gr;
      g.fillRect(x + dx - r, y - r, r * 2, r * 2);
    }
  };
  const inRegion = (reg, fn) => {
    g.save();
    g.beginPath();
    g.rect(REG[reg][0], REG[reg][1], 512, 512);
    g.clip();
    fn(REG[reg][0], REG[reg][1]);
    g.restore();
  };
  const wrapBlob = (reg, x, y, r, col, a) => {
    // wrap in x inside the region so the seam is clean
    const rx = REG[reg][0];
    for (const dx of [-512, 0, 512]) {
      const gr = g.createRadialGradient(x + dx, y, 0, x + dx, y, r);
      gr.addColorStop(0, `rgba(${col},${a})`);
      gr.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = gr;
      g.fillRect(x + dx - r, y - r, r * 2, r * 2);
    }
  };

  // --- 0: yellowed cream plastic ---
  inRegion(0, (rx, ry) => {
    g.fillStyle = "#c8ba93"; g.fillRect(rx, ry, 512, 512);
    for (let i = 0; i < 160; i++) wrapBlob(0, rx + rnd() * 512, ry + rnd() * 512, rr(20, 70), rnd() < 0.5 ? "176,160,118" : "222,210,172", rr(0.1, 0.25));
    // grime thickens toward the bottom of each part
    for (let i = 0; i < 90; i++) wrapBlob(0, rx + rnd() * 512, ry + 380 + rnd() * 132, rr(25, 60), "92,80,58", rr(0.12, 0.3));
    // faded teal accent band
    g.fillStyle = "rgba(96,140,138,0.55)"; g.fillRect(rx, py(0, 0.16), 512, 22);
    g.fillStyle = "rgba(96,140,138,0.35)"; g.fillRect(rx, py(0, 0.16) + 30, 512, 6);
    // invented label, front and back
    g.fillStyle = "rgba(70,100,100,0.7)"; g.font = "bold 40px sans-serif"; g.textAlign = "center";
    g.fillText("SWIRLAIR", px(0, 0.25), py(0, 0.55));
    g.fillText("SWIRLAIR", px(0, 0.75), py(0, 0.55));
    g.font = "22px sans-serif"; g.fillText("400 UPRIGHT", px(0, 0.25), py(0, 0.55) + 28);
    g.fillText("400 UPRIGHT", px(0, 0.75), py(0, 0.55) + 28);
    // scuffs and scratches
    for (let i = 0; i < 70; i++) {
      g.strokeStyle = rnd() < 0.5 ? "rgba(70,60,44,0.35)" : "rgba(238,230,200,0.4)";
      g.lineWidth = rr(0.6, 1.8);
      const x = rx + rnd() * 512, y = ry + rnd() * 512, l = rr(8, 40), a = rr(-0.5, 0.5);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    // dust settled in the grooves low down
    for (let i = 0; i < 60; i++) wrapBlob(0, rx + rnd() * 512, ry + 440 + rnd() * 72, rr(12, 30), "150,146,136", rr(0.15, 0.35));
  });

  // --- 1: grey dust bag cloth ---
  inRegion(1, (rx, ry) => {
    g.fillStyle = "#8d887c"; g.fillRect(rx, ry, 512, 512);
    for (let i = 0; i < 200; i++) wrapBlob(1, rx + rnd() * 512, ry + rnd() * 512, rr(15, 60), rnd() < 0.5 ? "112,108,98" : "168,164,152", rr(0.12, 0.3));
    // weave
    g.lineWidth = 1;
    for (let y = ry; y < ry + 512; y += 3) { g.strokeStyle = "rgba(60,58,50,0.12)"; g.beginPath(); g.moveTo(rx, y); g.lineTo(rx + 512, y); g.stroke(); }
    for (let x = rx; x < rx + 512; x += 3) { g.strokeStyle = "rgba(190,186,172,0.10)"; g.beginPath(); g.moveTo(x, ry); g.lineTo(x, ry + 512); g.stroke(); }
    // darker dirt toward the bottom, pale dust high up
    for (let i = 0; i < 70; i++) wrapBlob(1, rx + rnd() * 512, ry + 400 + rnd() * 112, rr(25, 55), "64,60,52", rr(0.2, 0.4));
    for (let i = 0; i < 60; i++) wrapBlob(1, rx + rnd() * 512, ry + rnd() * 130, rr(20, 50), "186,182,170", rr(0.15, 0.3));
    // stitched seams
    g.strokeStyle = "rgba(48,44,38,0.55)"; g.setLineDash([5, 4]); g.lineWidth = 1.5;
    for (const t of [0.12, 0.9]) { g.beginPath(); g.moveTo(rx, py(1, t)); g.lineTo(rx + 512, py(1, t)); g.stroke(); }
    for (const u of [0.0, 0.5]) { g.beginPath(); g.moveTo(px(1, u) + 3, ry); g.lineTo(px(1, u) + 3, ry + 512); g.stroke(); }
    g.setLineDash([]);
    // faded printed patch, front
    g.fillStyle = "rgba(120,150,146,0.45)"; g.fillRect(px(1, 0.25) - 70, py(1, 0.92) - 4, 140, 34);
    g.fillStyle = "rgba(60,80,78,0.6)"; g.font = "bold 24px sans-serif"; g.textAlign = "center";
    g.fillText("SWIRLAIR BAG", px(1, 0.25), py(1, 0.92) + 20);
    // the split: a jagged gash up the front, with frayed edges and dust running out
    const x0 = px(1, 0.25), y0 = py(1, 0.45), y1 = py(1, 0.82);
    for (let k = 0; k <= 46; k++) {
      const f = k / 46;
      const x = x0 + Math.sin(f * 9) * 7 + (f - 0.5) * 26;
      const y = y0 + (y1 - y0) * f;
      const w = 4 + Math.sin(f * Math.PI) * 11;
      wrapBlob(1, x, y, w + 4, "176,172,160", 0.6); // fluff halo
    }
    for (let k = 0; k <= 46; k++) {
      const f = k / 46;
      const x = x0 + Math.sin(f * 9) * 7 + (f - 0.5) * 26;
      const y = y0 + (y1 - y0) * f;
      const w = 2 + Math.sin(f * Math.PI) * 8;
      wrapBlob(1, x, y, w + 2, "22,19,16", 0.95);
    }
    for (let k = 0; k < 40; k++) wrapBlob(1, x0 + rr(-22, 22), rr(y0 + 20, y1), rr(2, 6), "200,196,184", rr(0.4, 0.8)); // frayed threads
    for (let k = 0; k < 36; k++) wrapBlob(1, x0 + rr(-8, 30), y0 + rr(0, 110), rr(5, 12), "200,196,184", 0.4); // dust below the split
    for (let k = 0; k < 8; k++) { // streaks
      const sx = x0 + rr(-10, 26);
      for (let j = 0; j < 14; j++) wrapBlob(1, sx, y0 + 10 + j * 9, rr(3, 6), "196,192,180", 0.3);
    }
  });

  // --- 2: dark grey plastic and rubber ---
  inRegion(2, (rx, ry) => {
    g.fillStyle = "#3c3d3f"; g.fillRect(rx, ry, 512, 512);
    for (let i = 0; i < 160; i++) wrapBlob(2, rx + rnd() * 512, ry + rnd() * 512, rr(12, 50), rnd() < 0.5 ? "28,28,30" : "78,78,80", rr(0.15, 0.3));
    for (let i = 0; i < 90; i++) wrapBlob(2, rx + rnd() * 512, ry + rnd() * 512, rr(5, 18), "126,122,112", rr(0.1, 0.25)); // dust
    for (let i = 0; i < 60; i++) {
      g.strokeStyle = "rgba(150,148,140,0.35)"; g.lineWidth = rr(0.6, 1.5);
      const x = rx + rnd() * 512, y = ry + rnd() * 512, l = rr(6, 28), a = rr(-0.6, 0.6);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
  });

  // --- 3: dull chrome with rust haze ---
  inRegion(3, (rx, ry) => {
    g.fillStyle = "#8c8e8c"; g.fillRect(rx, ry, 512, 512);
    for (let i = 0; i < 120; i++) wrapBlob(3, rx + rnd() * 512, ry + rnd() * 512, rr(14, 50), rnd() < 0.5 ? "120,122,120" : "176,178,174", rr(0.12, 0.28));
    // brown haze gathering near the low end (small t), and in a band partway up
    for (let i = 0; i < 90; i++) wrapBlob(3, rx + rnd() * 512, ry + 420 + rnd() * 92, rr(10, 28), "104,70,44", rr(0.15, 0.35));
    for (let i = 0; i < 40; i++) wrapBlob(3, rx + rnd() * 512, ry + 300 + rnd() * 120, rr(6, 16), "112,78,50", rr(0.1, 0.22));
    // thin streaks running down from the haze
    for (let k = 0; k < 18; k++) {
      const sx = rx + rnd() * 512, sy = ry + 330 + rnd() * 120;
      for (let j = 0; j < 12; j++) wrapBlob(3, sx, sy + j * 9, rr(1.5, 3.5), "100,66,40", 0.22 * (1 - j / 12));
    }
    // fine pitting
    for (let i = 0; i < 500; i++) {
      g.fillStyle = rnd() < 0.7 ? "rgba(70,52,38,0.5)" : "rgba(150,100,60,0.4)";
      g.fillRect(rx + rnd() * 512, ry + 380 + rnd() * rnd() * 132, rr(0.8, 2), rr(0.8, 2));
    }
  });

  return c;
}

// ---------- the detailed shape, kept only to read places, texture coordinates and normals from ----------
const HC = 0.04, TAU = Math.PI * 2;
const HEAD = [
  { y: 0.006, cz: HC, w: 0.29, d: 0.2, e: 3.5 }, { y: 0.022, cz: HC, w: 0.318, d: 0.218, e: 4 }, { y: 0.056, cz: HC, w: 0.32, d: 0.22, e: 4 },
  { y: 0.076, cz: HC - 0.004, w: 0.28, d: 0.19, e: 3.5 }, { y: 0.09, cz: HC - 0.014, w: 0.2, d: 0.12, e: 3 }];
const BUMPER = [{ y: 0.0, cz: HC, w: 0.322, d: 0.222, e: 4 }, { y: 0.02, cz: HC, w: 0.326, d: 0.226, e: 4 }, { y: 0.044, cz: HC, w: 0.326, d: 0.226, e: 4 }];
const COVER = [{ y: 0.074, cz: HC + 0.05, w: 0.2, d: 0.07, e: 3 }, { y: 0.083, cz: HC + 0.048, w: 0.17, d: 0.055, e: 3 }];
const HOUSING = [
  { y: 0.07, cz: -0.058, w: 0.17, d: 0.12, e: 2.8 }, { y: 0.16, cz: -0.064, w: 0.205, d: 0.132, e: 2.6 }, { y: 0.3, cz: -0.074, w: 0.195, d: 0.126, e: 2.6 },
  { y: 0.45, cz: -0.088, w: 0.18, d: 0.12, e: 2.6 }, { y: 0.55, cz: -0.098, w: 0.17, d: 0.11, e: 2.4 }, { y: 0.605, cz: -0.102, w: 0.125, d: 0.085, e: 2.2 },
  { y: 0.635, cz: -0.104, w: 0.06, d: 0.05, e: 2 }];
const BAG = [
  { y: 0.19, cz: 0.012, w: 0.12, d: 0.07, e: 2.2 }, { y: 0.25, cz: 0.034, w: 0.2, d: 0.12, e: 2.3 }, { y: 0.4, cz: 0.044, w: 0.245, d: 0.15, e: 2.4 },
  { y: 0.56, cz: 0.04, w: 0.235, d: 0.152, e: 2.4 }, { y: 0.68, cz: 0.03, w: 0.2, d: 0.13, e: 2.3 }, { y: 0.74, cz: 0.012, w: 0.12, d: 0.085, e: 2.1 },
  { y: 0.77, cz: -0.004, w: 0.06, d: 0.05, e: 2 }];
const FRAME = [{ y: 0.17, cz: 0.012, w: 0.13, d: 0.08, e: 2.4 }, { y: 0.2, cz: 0.014, w: 0.15, d: 0.095, e: 2.4 }, { y: 0.225, cz: 0.02, w: 0.17, d: 0.11, e: 2.4 }];

const CLIPFOOT = { y: 0.762, cz: 0.002, w: 0.072, d: 0.062, e: 2 };   // where the bag stops and the clip starts
const lerp = (a, b, f) => a + (b - a) * f;
// A ring's section at angle a.
function onRing(r, a) {
  const e = r.e || 2, c = Math.cos(a), s = Math.sin(a);
  return new THREE.Vector3(Math.sign(c) * Math.pow(Math.abs(c), 2 / e) * r.w / 2, r.y, (r.cz || 0) + Math.sign(s) * Math.pow(Math.abs(s), 2 / e) * r.d / 2);
}
// The ring a loft has at height y, and the detailed texture's t there (it runs by ring number, not by distance).
function at(rings, y) {
  let j = 0;
  while (j < rings.length - 2 && y > rings[j + 1].y) j++;
  const A = rings[j], B = rings[j + 1], f = Math.min(1, Math.max(0, (y - A.y) / (B.y - A.y)));
  return { ring: { y, cz: lerp(A.cz, B.cz, f), w: lerp(A.w, B.w, f), d: lerp(A.d, B.d, f), e: lerp(A.e, B.e, f) }, t: (j + f) / (rings.length - 1) };
}
// Smooth normals of the detailed loft, looked up by angle and height.
function normals(rings, sides) {
  const n = rings.length, P = rings.map((r) => Array.from({ length: sides }, (_, i) => onRing(r, (TAU * i) / sides)));
  const N = P.map((row) => row.map(() => new THREE.Vector3()));
  const face = (a, b, c) => {
    const f = new THREE.Vector3().subVectors(P[c[0]][c[1]], P[b[0]][b[1]]).cross(new THREE.Vector3().subVectors(P[a[0]][a[1]], P[b[0]][b[1]]));
    for (const [j, i] of [a, b, c]) N[j][i].add(f);
  };
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < sides; i++) {
    const k = (i + 1) % sides;
    face([j, i], [j + 1, i], [j, k]); face([j, k], [j + 1, i], [j + 1, k]);
  }
  N.flat().forEach((v) => v.normalize());
  return (a, y) => {
    let j = 0;
    while (j < n - 2 && y > rings[j + 1].y) j++;
    const f = Math.min(1, Math.max(0, (y - rings[j].y) / (rings[j + 1].y - rings[j].y)));
    const s = ((((a / TAU) % 1) + 1) % 1) * sides, i = Math.floor(s) % sides, g = s - Math.floor(s), k = (i + 1) % sides;
    const lo = N[j][i].clone().lerp(N[j][k], g), hi = N[j + 1][i].clone().lerp(N[j + 1][k], g);
    return lo.lerp(hi, f).normalize();
  };
}

// ---------- the atlas: same 1024 canvas, laid out again for the low shape ----------
const AT = {
  cream: { x: 0, y: 0, w: 512, h: 512, y0: 0.07, y1: 0.655, m: 0 },   // housing, v by height
  bag: { x: 512, y: 0, w: 512, h: 512, y0: 0.17, y1: 0.79, m: 0 },   // bag with its dark frame, v by height
  dark: { x: 0, y: 640, w: 256, h: 384 },
  wheel: { x: 0, y: 512, w: 128, h: 128 },
  chrome: { x: 256, y: 512, w: 192, h: 512 },
  top: { x: 448, y: 512, w: 576, h: 320 },                            // the floor head's top, seen from above
  lip: { x: 448, y: 832, w: 576, h: 128, y0: 0.056, y1: 0.076, m: 0.1 }, // its rounded edge with the name, as sharp as the source
  side: { x: 448, y: 960, w: 576, h: 64, y0: 0, y1: 0.056, m: 0.1 },  // its wall with the bumper painted on
};
const BR = { x: 128, y: 512, w: 128, h: 128 };
const TOPX = 0.146, TOPZ0 = -0.064, TOPZ1 = 0.138;
const topPx = (p) => [AT.top.x + ((p.x + TOPX) / (2 * TOPX)) * AT.top.w, AT.top.y + ((p.z - TOPZ0) / (TOPZ1 - TOPZ0)) * AT.top.h];
const uvOf = (x, y) => [x / 1024, 1 - y / 1024];
const flatUV = (R, u, t) => uvOf(R.x + 4 + (1 - u) * (R.w - 8), R.y + 4 + (1 - t) * (R.h - 8));
// for the regions whose v is a height: u may run a margin past 0..1
const highUV = (R, u, y) => uvOf(R.x + (1 - (u + R.m) / (1 + 2 * R.m)) * R.w, R.y + R.h - 2 - ((y - R.y0) / (R.y1 - R.y0)) * (R.h - 4));

let ATLAS = null;
function makeAtlas() {
  if (ATLAS) return ATLAS;
  seed = 11;
  const src = paintSource(), S = src.getContext("2d").getImageData(0, 0, 1024, 1024).data;
  const c = document.createElement("canvas");
  c.width = c.height = 1024;
  const g = c.getContext("2d");
  g.fillStyle = "#3c3d3f"; g.fillRect(0, 0, 1024, 1024);
  g.drawImage(src, 0, 512, 512, 512, AT.dark.x, AT.dark.y, AT.dark.w, AT.dark.h);
  g.drawImage(src, 512, 512, 512, 512, AT.chrome.x, AT.chrome.y, AT.chrome.w, AT.chrome.h);
  const out = g.getImageData(0, 0, 1024, 1024), D = out.data;
  // copy one texel of the source (bilinear) from region reg at (u, t)
  const copy = (X, Y, reg, u, t) => {
    const x = px(reg, ((u % 1) + 1) % 1) - 0.5, y = py(reg, t) - 0.5, x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, o = (Y * 1024 + X) * 4;
    for (let k = 0; k < 3; k++) {
      const s = (i, j) => S[((y0 + j) * 1024 + x0 + i) * 4 + k];
      D[o + k] = lerp(lerp(s(0, 0), s(1, 0), fx), lerp(s(0, 1), s(1, 1), fx), fy);
    }
    D[o + 3] = 255;
  };
  const shade = (X, Y, f) => { const o = (Y * 1024 + X) * 4; for (let k = 0; k < 3; k++) D[o + k] = Math.min(255, D[o + k] * f); };
  const eachHigh = (R, fn) => {
    for (let j = 0; j < R.h; j++) for (let i = 0; i < R.w; i++) {
      const u = (1 - (i + 0.5) / R.w) * (1 + 2 * R.m) - R.m, y = R.y0 + ((R.h - 2 - (j + 0.5)) / (R.h - 4)) * (R.y1 - R.y0);
      fn(R.x + i, R.y + j, u, y);
    }
  };
  // housing, with the pivot barrel painted where the detailed one pokes through the shell
  eachHigh(AT.cream, (X, Y, u, y) => {
    copy(X, Y, 0, u, at(HOUSING, y).t);
    const p = onRing(at(HOUSING, y).ring, u * TAU), x = Math.abs(p.x);
    const r = x > 0.085 ? 0 : x > 0.075 ? 0.047 - ((x - 0.075) / 0.01) * 0.013 : 0.047;
    if (Math.hypot(p.y - 0.088, p.z + 0.056) < r) copy(X, Y, 2, u, (p.x + 0.085) / 0.17);
  });
  eachHigh(AT.bag, (X, Y, u, y) => {
    if (y > 0.224) copy(X, Y, 1, u, at(BAG, y).t);
    else { copy(X, Y, 2, u, at(FRAME, y).t); if (y > 0.219) shade(X, Y, 1.25); }
  });
  eachHigh(AT.side, (X, Y, u, y) => {
    if (y > 0.044) copy(X, Y, 0, u, at(HEAD, y).t);
    else { copy(X, Y, 2, u, at(BUMPER, y).t); if (y > 0.0405) shade(X, Y, 1.3); }
  });
  eachHigh(AT.lip, (X, Y, u, y) => copy(X, Y, 0, u, at(HEAD, y).t));
  // The head's top: everything above the rounded edge, and the belt cover, seen from above. The higher one wins.
  const height = new Float32Array(AT.top.w * AT.top.h).fill(-1);
  const tri = (V, reg) => {
    const [a, b, d] = V.map((v) => topPx(v.p)), den = (b[1] - d[1]) * (a[0] - d[0]) + (d[0] - b[0]) * (a[1] - d[1]);
    if (Math.abs(den) < 1e-6) return;
    const lo = (k) => Math.floor(Math.min(a[k], b[k], d[k])), hi = (k) => Math.ceil(Math.max(a[k], b[k], d[k]));
    for (let Y = lo(1); Y <= hi(1); Y++) for (let X = lo(0); X <= hi(0); X++) {
      const l0 = ((b[1] - d[1]) * (X + 0.5 - d[0]) + (d[0] - b[0]) * (Y + 0.5 - d[1])) / den;
      const l1 = ((d[1] - a[1]) * (X + 0.5 - d[0]) + (a[0] - d[0]) * (Y + 0.5 - d[1])) / den, l2 = 1 - l0 - l1;
      if (l0 < -0.002 || l1 < -0.002 || l2 < -0.002) continue;
      const i = (Y - AT.top.y) * AT.top.w + X - AT.top.x, h = l0 * V[0].p.y + l1 * V[1].p.y + l2 * V[2].p.y;
      if (X < AT.top.x || X >= AT.top.x + AT.top.w || i < 0 || i >= height.length || h <= height[i]) continue;
      height[i] = h;
      copy(X, Y, reg, l0 * V[0].u + l1 * V[1].u + l2 * V[2].u, l0 * V[0].t + l1 * V[1].t + l2 * V[2].t);
      if (reg === 2) shade(X, Y, l0 + l1 + l2 > 0 ? 0.9 : 1);
    }
  };
  const loftTris = (rings, sides, from, reg) => {
    const V = (j, i) => ({ p: onRing(rings[j], (TAU * i) / sides), u: i / sides, t: j / (rings.length - 1) });
    for (let j = from; j < rings.length - 1; j++) for (let i = 0; i < sides; i++) {
      tri([V(j, i), V(j + 1, i), V(j, i + 1)], reg); tri([V(j, i + 1), V(j + 1, i), V(j + 1, i + 1)], reg);
    }
    const r = rings[rings.length - 1], C = { p: new THREE.Vector3(0, r.y, r.cz), u: 0.5, t: 0.5 };
    const R = (i) => { const a = (TAU * i) / sides; return { p: onRing(r, a), u: 0.5 + 0.4 * Math.cos(a), t: 0.5 + 0.4 * Math.sin(a) }; };
    for (let i = 0; i < sides; i++) tri([C, R(i + 1), R(i)], reg);
  };
  loftTris(HEAD, 16, 3, 0);
  loftTris(COVER, 12, 0, 2);
  // carry the paint a few texels past the baked outline, where the low shape reaches a little further
  const T = AT.top;
  for (let pass = 0; pass < 24; pass++) {
    const grown = [];
    for (let i = 0; i < height.length; i++) {
      if (height[i] >= 0) continue;
      const x = i % T.w, y = (i / T.w) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = x + dx, Y = y + dy, k = Y * T.w + X;
        if (X < 0 || Y < 0 || X >= T.w || Y >= T.h || height[k] < 0) continue;
        const a = ((T.y + y) * 1024 + T.x + x) * 4, b = ((T.y + Y) * 1024 + T.x + X) * 4;
        for (let c = 0; c < 3; c++) D[a + c] = D[b + c];
        grown.push(i);
        break;
      }
    }
    for (const i of grown) height[i] = 0;
  }
  g.putImageData(out, 0, 0);
  // a strip of the cream as the brackets wore it, grime and teal stripe
  g.drawImage(src, 0, 0, 128, 512, BR.x, BR.y, BR.w, BR.h);
  // the wheel's face: the tyre's edge and the stepped hub
  const W = AT.wheel, cx = W.x + W.w / 2, cy = W.y + W.h / 2;
  g.drawImage(src, 40, 552, 300, 300, W.x, W.y, W.w, W.h);
  const disc = (r, style, fill) => { g.beginPath(); g.arc(cx, cy, r, 0, TAU); if (fill) { g.fillStyle = style; g.fill(); } else { g.strokeStyle = style; g.lineWidth = 4; g.stroke(); } };
  disc(54, "rgba(150,148,140,0.3)"); disc(27, "rgba(0,0,0,0.45)"); disc(24, "rgba(120,118,112,0.15)", true); disc(15, "rgba(140,138,132,0.22)", true);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return (ATLAS = tex);
}

// ---------- low shapes ----------
function Mesh() {
  const pos = [], nor = [], uv = [], idx = [];
  return {
    vert(p, n, t) { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push(t[0], t[1]); return pos.length / 3 - 1; },
    tri(a, b, c) { idx.push(a, b, c); },
    // a flat face with n corners, given going anticlockwise as seen from outside: n - 2 triangles
    face(P, T) {
      const n = new THREE.Vector3().subVectors(P[1], P[0]).cross(new THREE.Vector3().subVectors(P[2], P[0])).normalize();
      const I = P.map((p, i) => this.vert(p, n, T[i]));
      let l = 0, h = I.length - 1, up = true;   // zigzag, so no long slivers
      while (h - l > 1) { if (up) { this.tri(I[l], I[l + 1], I[h]); l++; } else { this.tri(I[l], I[h - 1], I[h]); h--; } up = !up; }
    },
    done(name, mat) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      const m = new THREE.Mesh(g, mat);
      m.name = name;
      return m;
    },
  };
}
// The band between two rings of a loft, which may have different corner counts. Rings go by angle, anticlockwise seen from below.
function band(M, A, B) {
  const va = A.map((v) => M.vert(v.p, v.n, v.uv)), vb = B.map((v) => M.vert(v.p, v.n, v.uv));
  let i = 0, j = 0;
  while (i < A.length - 1 || j < B.length - 1) {
    if (j === B.length - 1 || (i < A.length - 1 && A[i + 1].a <= B[j + 1].a)) { M.tri(va[i], vb[j], va[i + 1]); i++; }
    else { M.tri(va[i], vb[j], vb[j + 1]); j++; }
  }
}
// A ring of corners on a detailed section, closed by repeating the first. grow keeps the average width with fewer sides.
function ring(sec, angles, grow, nAt, uvAt) {
  const r = { ...sec, w: sec.w * grow, d: sec.d * grow };
  return [...angles, angles[0] + 360].map((deg) => { const a = (deg * Math.PI) / 180, p = onRing(r, a); return { a, p, n: nAt(a, p.y), uv: uvAt(a / TAU, a, p) }; });
}
const grow = (n) => 1 + (1 - Math.cos(Math.PI / n)) * 0.45;

// A thin bar along a path in a plane, mitred at the bends. ref is a direction across the plane.
// lean: how far each corner's normal turns back to its flat face.
function bar(M, path, R, sides, turn, lean, uvAt, capStart, capEnd, ref = new THREE.Vector3(1, 0, 0), cut = []) {
  const n = path.length, rings = [];
  for (let j = 0; j < n; j++) {
    const din = j > 0 ? path[j].clone().sub(path[j - 1]).normalize() : null, dout = j < n - 1 ? path[j + 1].clone().sub(path[j]).normalize() : null;
    const t = new THREE.Vector3().add(din || dout).add(dout || din).normalize();
    const e1 = ref.clone().addScaledVector(t, -ref.dot(t)).normalize(), e2 = new THREE.Vector3().crossVectors(t, e1);
    const mitre = din && dout ? 1 / Math.max(0.6, din.dot(t)) - 1 : 0;
    const bend = din && dout ? din.clone().sub(dout).normalize() : null;
    rings.push(Array.from({ length: sides + 1 }, (_, i) => {
      const r = R.length ? R[j] : R, a = turn + (TAU * i) / sides, off = e1.clone().multiplyScalar(Math.cos(a) * r).addScaledVector(e2, Math.sin(a) * r);
      if (bend) off.addScaledVector(bend, off.dot(bend) * mitre);
      return { p: path[j].clone().add(off), e1, e2, a, t };
    }));
  }
  for (const [j, z] of [[0, cut[0]], [n - 1, cut[1]]]) if (z !== undefined) for (const c of rings[j]) c.p.addScaledVector(c.t, (z - c.p.z) / c.t.z);
  const dir = (r, a) => r.e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(r.e2, Math.sin(a));
  for (let i = 0; i < sides; i++) {
    let prev = null;
    for (let j = 0; j < n; j++) {
      const I = [i, i + 1].map((k, s) => {
        const c = rings[j][k], mid = c.a + (s ? -1 : 1) * (Math.PI / sides);
        const nn = dir(c, c.a).lerp(dir(c, mid), lean).normalize();
        return M.vert(c.p, nn, uvAt((i + s) / sides, j / (n - 1)));
      });
      if (prev) { M.tri(prev[0], prev[1], I[0]); M.tri(prev[1], I[1], I[0]); }
      prev = I;
    }
  }
  const cap = (j, flip) => {
    const P = rings[j].slice(0, sides).map((c) => c.p);
    if (flip) P.reverse();
    M.face(P, P.map(() => uvAt(0.5, 0.5)));
  };
  if (capStart) cap(0, true);
  if (capEnd) cap(n - 1, false);
}

// ---------- the model ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export default function make(step) {
  const under = step === "under";   // the floor head's back corners cut to one piece each
  const tex = makeAtlas();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82, metalness: 0.0, side: THREE.FrontSide });
  const group = new THREE.Group();
  const darkUV = (u, t) => flatUV(AT.dark, u, t), chromeUV = (u, t) => flatUV(AT.chrome, u, t), creamUV = (u, t) => flatUV(AT.cream, u, t);

  // ---- floor head, its bumper and belt window painted on ----
  {
    const M = Mesh();
    // twelve corners round the rounded rectangle, three to a corner; the hidden crown gets eight
    const corners = under ? [20, 45, 70, 110, 135, 160, 200, 250, 290, 340] : [12, 45, 78, 102, 135, 168, 192, 225, 258, 282, 315, 348], few = [20, 70, 110, 160, 200, 250, 290, 340];
    const lowA = corners, topA = few;
    const nHead = normals(HEAD, 16), nBump = normals(BUMPER, 16);
    const side = (u, a, p) => highUV(AT.side, u, p.y), edge = (u, a, p) => highUV(AT.lip, u, p.y), top = (u, a, p) => uvOf(...topPx(p));
    const wide = under ? 1.03 : 1.012;
    const foot = ring(BUMPER[0], lowA, wide - 0.004, (a) => nBump(a, 0.01), side);
    const wall = ring(HEAD[2], lowA, wide, (a) => nBump(a, 0.03).lerp(nHead(a, 0.056), 0.6).normalize(), side);
    wall.forEach((v) => (v.n = nHead(v.a, 0.056)));
    band(M, foot, wall);
    const lip = ring(HEAD[2], lowA, wide, nHead, edge), brow = ring(HEAD[3], lowA, wide, nHead, edge), shoulder = ring(HEAD[3], lowA, wide, nHead, top), crown = ring(HEAD[4], topA, 1.012, nHead, top);
    band(M, lip, brow);
    band(M, shoulder, crown);
    const cap = crown.slice(0, -1).map((v) => v.p).reverse();
    M.face(cap, cap.map((p) => uvOf(...topPx(p))));

    const sole = foot.slice(0, -1).map((v) => v.p);
    M.face(sole, sole.map((p) => darkUV(0.5 + p.x * 1.8, 0.5 + (p.z - HC) * 1.8)));
    group.add(M.done("floor-head", mat));
  }

  // ---- bag, joined to its dark frame ----
  {
    const M = Mesh();
    const A = [0, 42, 90, 138, 180, 225, 270, 315];   // eight: the two sides, front ridge and back ridge kept
    const g = grow(A.length), nBag = normals(BAG, 12), nFr = normals(FRAME, 12);
    const uvAt = (u, a, p) => highUV(AT.bag, u, p.y);
    const R = [ring(FRAME[0], A, g, (a) => nFr(a, 0.18), uvAt), ...[0.25, 0.4, 0.56, 0.68].map((y) => ring(at(BAG, y).ring, A, g, nBag, uvAt)), ring(CLIPFOOT, A, 1, nBag, uvAt)];
    for (let j = 0; j < R.length - 1; j++) band(M, R[j], R[j + 1]);
    const base = R[0].slice(0, -1).map((v) => v.p);
    M.face(base, base.map((p) => darkUV(0.5 + p.x * 3, 0.5 + p.z * 3)));
    group.add(M.done("bag", mat));
  }

  // ---- clip on the bag's top: its lower edge is the bag's top ring, five corners above ----
  {
    const M = Mesh();
    const foot = [0, 42, 90, 138, 180, 225, 270, 315, 360].map((deg) => {
      const a = (deg * Math.PI) / 180, p = onRing(CLIPFOOT, a);
      return { a, p, n: V(Math.cos(a), 0.35, Math.sin(a)).normalize(), uv: darkUV(deg / 400, 0) };
    });
    const top = [18, 90, 162, 234, 306, 378].map((deg) => {
      const a = (deg * Math.PI) / 180;
      return { a, p: V(Math.cos(a) * 0.022, 0.8, -0.008 + Math.sin(a) * 0.0198), n: V(Math.cos(a), 0.35, Math.sin(a)).normalize(), uv: darkUV(deg / 400, 1) };
    });
    band(M, foot, top);
    const cap = top.slice(0, -1).map((v) => v.p).reverse();
    M.face(cap, cap.map((p) => darkUV(0.5 + p.x * 8, 0.5 + p.z * 8)));
    group.add(M.done("bag-clip", mat));
  }

  // ---- housing ----
  {
    const M = Mesh();
    const A = [0, 55, 125, 180, 217, 251, 289, 323];
    const g = 1.015, nH = normals(HOUSING, 12);
    const uvAt = (u, a, p) => highUV(AT.cream, u, p.y);
    const R = [0.07, 0.16, 0.55, 0.605].map((y) => ring(at(HOUSING, y).ring, A, g, nH, uvAt));
    for (let j = 0; j < R.length - 1; j++) band(M, R[j], R[j + 1]);
    const last = R[R.length - 1], apex = V(0, 0.655, -0.104);
    for (let i = 0; i < A.length; i++) {
      const u = (last[i].a + last[i + 1].a) / 2 / TAU;
      M.tri(M.vert(last[i].p, last[i].n, last[i].uv), M.vert(apex, V(0, 1, 0), highUV(AT.cream, u, 0.655)), M.vert(last[i + 1].p, last[i + 1].n, last[i + 1].uv));
    }
    const base = R[0].slice(0, -1).map((v) => v.p);
    M.face(base, base.map((p) => creamUV(0.1 + p.x, 0.05 + (p.z + 0.06) * 0.5)));
    group.add(M.done("housing", mat));
  }

  // ---- collar where the stem goes in ----
  {
    const M = Mesh();
    bar(M, [V(0, 0.622, -0.103), V(0, 0.665, -0.106)], 0.022, 4, Math.PI / 4 + 0.25, 0.4, chromeUV, false, true);
    group.add(M.done("collar", mat));
  }

  // ---- pivot barrel: only the part that hangs below the housing ----
  {
    const M = Mesh();
    const sec = [[0.09, -0.102], [0.048, -0.082], [0.048, -0.032], [0.09, -0.012]];  // y, z
    const x = 0.08, P = (s, i) => V(s * x, sec[i][0], sec[i][1]);
    for (let i = 0; i < 3; i++) M.face([P(-1, i), P(-1, i + 1), P(1, i + 1), P(1, i)].reverse(), [[0, i / 3], [1, i / 3], [1, (i + 1) / 3], [0, (i + 1) / 3]].map((q) => darkUV(q[1], q[0])));
    for (const s of [-1, 1]) {
      const end = [0, 1, 2, 3].map((i) => P(s, i));
      if (s > 0) end.reverse();
      M.face(end, end.map((p) => darkUV(0.5 + p.z * 3, 0.3 + p.y * 3)));
    }
    group.add(M.done("pivot-knuckle", mat));
  }

  // ---- stem and grip ----
  {
    const M = Mesh();
    bar(M, [V(0, 0.64, -0.104), V(0, 1.081, -0.125)], 0.0169, 3, Math.PI / 12, 0.45, chromeUV, false, true);
    group.add(M.done("stem", mat));
    const G = Mesh();
    // the detailed model's D curve, sampled where it turns
    const curve = new THREE.CatmullRomCurve3([V(0, 0.9, -0.118), V(0, 0.935, -0.07), V(0, 0.99, -0.037), V(0, 1.05, -0.04), V(0, 1.09, -0.075), V(0, 1.095, -0.125)], false, "catmullrom", 0.5);
    // four flat sides; both ends are a little wider and cut off flat inside the back of the stem
    bar(G, curve.getSpacedPoints(7), [0.022, 0.0195, 0.019, 0.019, 0.019, 0.019, 0.0195, 0.022], 4, Math.PI / 4, 0.3, darkUV, true, true, V(1, 0, 0), [-0.120, -0.133]);
    group.add(G.done("grip", mat));
  }

  // ---- the one rear wheel ----
  {
    const M = Mesh();
    const n = 8, y = 0.04, z = -0.11, r = 0.04 * grow(n) * 1.0;
    const pt = (i, x, rad) => { const a = (TAU * i) / n; return V(x, y + Math.cos(a) * rad, z + Math.sin(a) * rad); };
    for (let i = 0; i < n; i++) {
      const I = [i, i + 1].flatMap((k) => {
        const a = (TAU * k) / n, nn = V(0, Math.cos(a), Math.sin(a));
        return [M.vert(pt(k, 0.117, r), nn, darkUV(k / n, 0.1)), M.vert(pt(k, 0.15, r), nn, darkUV(k / n, 0.6))];
      });
      M.tri(I[0], I[2], I[1]); M.tri(I[1], I[2], I[3]);
    }
    const wheelUV = (p) => uvOf(AT.wheel.x + 64 + ((p.z - z) / r) * 62, AT.wheel.y + 64 - ((p.y - y) / r) * 62);
    for (const [x, flip] of [[0.15, false], [0.117, true]]) {
      const P = Array.from({ length: n }, (_, i) => pt(i, x, r));
      if (flip) P.reverse();
      M.face(P, P.map(wheelUV));
    }
    group.add(M.done("wheel", mat));
  }

  // ---- axle, both ends buried: left in the bare bracket, right in the wheel ----
  {
    const M = Mesh();
    bar(M, [V(-0.12, 0.04, -0.11), V(0.125, 0.04, -0.11)], 0.0097, 3, Math.PI / 4, 0.3, chromeUV, false, false, V(0, 1, 0));
    group.add(M.done("axle", mat));
  }

  // ---- the two wheel brackets ----
  {
    const M = Mesh();
    for (const s of [-1, 1]) {
      const cx = s * 0.113, w = 0.0122, d = 0.0142;
      const q = (y, cz) => [V(cx + w, y, cz + d), V(cx + w, y, cz - d), V(cx - w, y, cz - d), V(cx - w, y, cz + d)];
      const lo = q(0.012, -0.105), hi = q(0.075, -0.09);
      for (let i = 0; i < 4; i++) {
        const k = (i + 1) % 4;
        M.face([lo[i], lo[k], hi[k], hi[i]], [flatUV(BR, i / 4, 0), flatUV(BR, (i + 1) / 4, 0), flatUV(BR, (i + 1) / 4, 1), flatUV(BR, i / 4, 1)]);
      }
      const cuv = (p) => flatUV(BR, 0.5 + (p.x - cx) * 8, 0.7 + (p.z + 0.1) * 4);
      M.face(hi, hi.map(cuv));
      const b = [...lo].reverse();
      M.face(b, b.map(cuv));
    }
    group.add(M.done("wheel-brackets", mat));
  }

  // ---- cord stub ----
  {
    const M = Mesh();
    bar(M, [V(0.02, 0.201, -0.122), V(0.021, 0.192, -0.1435), V(0.025, 0.163, -0.1505), V(0.03, 0.1, -0.145)], 0.0079, 3, Math.PI / 2, 0.45, darkUV, false, true);
    group.add(M.done("cord", mat));
  }

  return group;
}
