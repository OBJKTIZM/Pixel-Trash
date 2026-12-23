import * as THREE from "three";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

// Pressed bale of drink cans, 0.80 x 0.55 x 0.60 m. Front faces +Z, straps run
// front to back over the top, the front right top corner is broken away.

let seed = 11;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const range = (a, b) => a + (b - a) * rand();
const pick = (a) => a[Math.floor(rand() * a.length)];

const HX = 0.39, H = 0.55, HZ = 0.283, R = 0.07;
const XS = [-HX, -HX + R, -0.175, 0, 0.175, HX - R, HX];
const YS = [0, 0.075, 0.34, H - R, H];
const ZS = [-HZ, -HZ + R, 0.015, HZ - R, HZ];
const BITE = { c: new THREE.Vector3(0.42, 0.58, 0.313), r: 0.262 };
const STRAPS = [-0.175, 0.175];

// ---------------------------------------------------------------- atlas layout
const S = 580; // pixels per metre
const T = 1024;
const CHART = {
  front: { x: 0, y: 0, w: 464, h: 319 },
  back: { x: 472, y: 0, w: 464, h: 319 },
  top: { x: 0, y: 327, w: 464, h: 348 },
  left: { x: 472, y: 327, w: 348, h: 319 },
  right: { x: 0, y: 683, w: 348, h: 319 },
  bottom: { x: 828, y: 327, w: 190, h: 140 },
  bite: { x: 820, y: 476, w: 200, h: 200 },
};
const CANSIDE = [0, 1, 2, 3].map((n) => ({ x: 360 + (n % 2) * 168, y: 690 + Math.floor(n / 2) * 104, w: 160, h: 96 }));
const CANEND = [0, 1].map((n) => ({ x: 700 + n * 104, y: 690, w: 96, h: 96 }));

// ---------------------------------------------------------------- painting
const rgba = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const shade = (c, k) => c.map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
const BASE = [130, 133, 132];
const PRINT = [[140, 88, 78], [80, 103, 129], [92, 121, 86], [140, 88, 78], [80, 103, 129]];
const DUST = [130, 126, 116];
const GRIME = [94, 81, 66];
const DIRT = [72, 68, 61];
const RUST = [108, 77, 53];

function dab(g, x, y, r, c, a, sy = 1) {
  g.save();
  g.translate(x, y);
  g.scale(1, sy);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
  gr.addColorStop(0, rgba(c, a));
  gr.addColorStop(1, rgba(c, 0));
  g.fillStyle = gr;
  g.fillRect(-r, -r, r * 2, r * 2);
  g.restore();
}

function blob(g, pts) {
  g.beginPath();
  pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
  g.closePath();
}

// a can pressed flat, seen on its side
function canSide(g, x, y, w, h, ang, k, print) {
  g.save();
  g.translate(x, y);
  g.rotate(ang);
  const j = () => range(-0.12, 0.12);
  const pts = [
    [-w / 2, -h * (0.3 + j())], [-w * (0.3 + j() / 2), -h / 2], [w * j(), -h * (0.36 + j())],
    [w * 0.34, -h / 2], [w / 2, -h * (0.22 + j())], [w * (0.46 + j() / 3), h * (0.36 + j())],
    [w * 0.22, h / 2], [w * j(), h * (0.38 + j())], [-w * 0.36, h / 2], [-w / 2, h * (0.24 + j())],
  ];
  // shadow in the gap under it
  g.save();
  g.translate(1.5, 4);
  blob(g, pts);
  g.fillStyle = rgba(DIRT, 0.55);
  g.fill();
  g.restore();
  blob(g, pts);
  const col = shade(BASE, k);
  const gr = g.createLinearGradient(0, -h / 2, 0, h / 2);
  gr.addColorStop(0, rgba(shade(col, 1.26)));
  gr.addColorStop(0.42, rgba(col));
  gr.addColorStop(1, rgba(shade(col, 0.8)));
  g.fillStyle = gr;
  g.fill();
  g.save();
  g.clip();
  // rolled rims at the two ends of the can
  for (const s of [-1, 1]) {
    g.fillStyle = rgba([184, 187, 185], 0.55);
    g.fillRect(s * w * 0.37 - 2, -h, 4, h * 2);
    g.fillStyle = rgba(DIRT, 0.3);
    g.fillRect(s * w * 0.37 - s * 4 - 1, -h, 2.5, h * 2);
  }
  // one crumple fold
  const a = [range(-w * 0.3, 0), range(-h * 0.45, -h * 0.1)], m = [a[0] + range(5, w * 0.25), range(-h * 0.1, h * 0.2)], b = [m[0] + range(4, w * 0.25), range(-h * 0.2, h * 0.4)];
  if (print) {
    // what is left of the wrap: it starts at the fold and is torn everywhere else
    const t = () => range(-4, 4);
    const side = a[1] + m[1] + b[1] > 0 ? -1 : 1; // the roomier side of the fold
    const x0 = -w * range(0.32, 0.38), x1 = rand() < 0.5 ? w * range(0.32, 0.38) : b[0] + range(1, 6);
    // one side of it is the fold, the rest is the can's own outline
    const scrap = [
      [x0 + t(), a[1] + side * range(1, 7)], a, m, b, [x1, b[1] + t()],
      [x1 + range(-6, 3), (b[1] + side * h * 0.6) / 2], [x1 + t(), side * h],
      [x0 + t(), side * h], [x0 + range(-3, 5), (a[1] + side * h * 0.6) / 2],
    ];
    const tint = shade(print, 0.55 + k * 0.45);
    blob(g, scrap);
    g.fillStyle = rgba(tint, 0.82);
    g.fill();
    // silver showing through the creases
    for (let i = 0; i < 5; i++) dab(g, m[0] + range(-18, 18), range(-h / 2, h / 2), range(4, 10), col, 0.55, 0.5);
  }
  blob(g, [a, m, b, [a[0], h * 0.5]]);
  g.fillStyle = rgba(DIRT, 0.14);
  g.fill();
  g.lineWidth = 1.6;
  g.strokeStyle = rgba([190, 192, 189], rand() < 0.5 ? 0.38 : 0);
  g.beginPath();
  g.moveTo(...a);
  g.lineTo(...m);
  g.lineTo(...b);
  g.stroke();
  g.restore();
  g.restore();
}

// a can end, 66 mm across, squashed a little
function canEnd(g, x, y, r, ang, sq, k) {
  g.save();
  g.translate(x, y);
  g.rotate(ang);
  g.scale(1, sq);
  const disc = (dx, dy, rr, style) => {
    g.beginPath();
    g.arc(dx, dy, rr, 0, Math.PI * 2);
    g.fillStyle = style;
    g.fill();
  };
  disc(1.5, 3.5, r + 2, rgba(DIRT, 0.6));
  const col = shade(BASE, k);
  disc(0, 0, r, rgba(shade(col, 1.13)));
  disc(0.6, 1.2, r * 0.8, rgba(shade(col, 0.74)));
  disc(0, 2.4, r * 0.7, rgba(col));
  g.fillStyle = rgba(shade(col, 1.1));
  g.beginPath();
  g.ellipse(0, -r * 0.14, r * 0.17, r * 0.32, 0, 0, Math.PI * 2);
  g.fill();
  disc(0, r * 0.28, r * 0.15, rgba(shade(col, 0.55)));
  g.restore();
}

function inChart(g, c, fn) {
  g.save();
  g.beginPath();
  g.rect(c.x - 3, c.y - 3, c.w + 6, c.h + 6);
  g.clip();
  g.translate(c.x, c.y);
  fn(c.w, c.h);
  g.restore();
}

// the packed cans of one face
function paintCans(g, w, h) {
  g.fillStyle = rgba(shade(BASE, 0.9));
  g.fillRect(-4, -4, w + 8, h + 8);
  // slow unevenness under everything
  for (let i = 0; i < 26; i++) dab(g, range(0, w), range(0, h), range(40, 110), rand() < 0.5 ? DIRT : [186, 188, 184], 0.2);
  // pressed layers of cans, jumbled
  const pieces = [], wraps = [];
  let y = range(8, 18);
  while (y < h + 18) {
    const rowH = range(30, 42);
    let x = range(-40, 0);
    while (x < w + 20) {
      const k = range(0.88, 1.13);
      if (rand() < 0.14) {
        const r = range(16, 20), cx = x + r, cy = y + range(-9, 9), ang = range(-1.2, 1.2), sq = range(0.55, 0.98);
        pieces.push(() => canEnd(g, cx, cy, r, ang, sq, k));
        x += r * 2 + range(-2, 4);
      } else {
        const len = range(54, 80), turn = rand();
        const ang = turn < 0.33 ? (rand() < 0.5 ? -1 : 1) * range(0.75, 1.57) : turn < 0.66 ? (rand() < 0.5 ? -1 : 1) * range(0.25, 0.6) : range(-0.14, 0.14);
        const thick = rowH * range(0.55, 1.3);
        const print = rand() < 0.22 ? pick(PRINT) : null;
        const along = Math.max(30, len * Math.abs(Math.cos(ang)) + thick * Math.abs(Math.sin(ang)) * 0.6);
        const cx = x + along / 2, cy = y + range(-9, 9);
        (print ? wraps : pieces).push(() => canSide(g, cx, cy, len, thick, ang, k, print));
        x += along + range(-7, 2);
      }
    }
    y += rowH * 0.9;
  }
  // laid down in any order, so no course lines up
  for (let i = pieces.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pieces[i], pieces[j]] = [pieces[j], pieces[i]];
  }
  // the printed ones go on top, so a wrap reads as part of a whole can
  pieces.concat(wraps).forEach((draw) => draw());
  // grey dirt packed in the gaps
  for (let i = 0; i < 46; i++) {
    const x = range(0, w), yy = range(0, h);
    for (let n = 0; n < 5; n++) dab(g, x + range(-14, 14), yy + range(-3, 3), range(3, 9), DIRT, 0.42, 0.6);
  }
  // grey dust and brown grime flooding large areas, ragged at the edges
  const cells = [[0.18, 0.26], [0.74, 0.16], [0.42, 0.66], [0.9, 0.7]];
  cells.forEach(([u, v], n) => {
    const cx = (u + range(-0.09, 0.09)) * w, cy = (v + range(-0.09, 0.09)) * h;
    const c = n % 2 ? GRIME : DUST;
    const rx = w * range(0.17, 0.23), ry = h * range(0.15, 0.22);
    dab(g, cx, cy, rx * 1.25, c, 0.52, ry / rx);
    for (let i = 0; i < 34; i++) {
      const t = range(0, Math.PI * 2), d = Math.sqrt(rand());
      dab(g, cx + Math.cos(t) * d * rx, cy + Math.sin(t) * d * ry, range(14, 30), shade(c, range(0.9, 1.1)), 0.26);
    }
  });
}

// ragged brown stain along a strap: one band of many faint dabs
function rustBand(g, x, y0, y1, spread) {
  let wob = 1;
  for (let y = y0; y <= y1; y += 2.2) {
    wob = Math.max(0.35, Math.min(1.7, wob + range(-0.18, 0.18)));
    for (let n = 0; n < 3; n++) dab(g, x + range(-1, 1) * spread * wob * 0.7, y + range(-3, 3), range(3, 9) * wob, RUST, range(0.16, 0.3));
  }
}

// a dried run, soft at both ends
function run(g, x, y, len, wid) {
  for (let t = 0; t < 1; t += 0.03) dab(g, x + range(-1, 1), y + t * len, wid * (1 - t * 0.7), RUST, 0.2 * (1 - t), 1.8);
}

function strap(g, x, y0, y1) {
  g.fillStyle = rgba(DIRT, 0.55);
  g.fillRect(x - 8, y0, 19, y1 - y0);
  g.fillStyle = rgba([98, 87, 77]);
  g.fillRect(x - 7, y0, 14, y1 - y0);
  g.fillStyle = rgba([157, 148, 136], 0.8);
  g.fillRect(x - 6, y0, 3, y1 - y0);
  g.fillStyle = rgba([52, 45, 40], 0.7);
  g.fillRect(x + 4, y0, 3, y1 - y0);
  for (let y = y0; y < y1; y += 3) dab(g, x + range(-5, 5), y, range(3, 8), rand() < 0.6 ? RUST : [66, 52, 42], range(0.2, 0.55));
}

function dampFoot(g, w, h) {
  let top = 50;
  for (let x = -6; x < w + 6; x += 4) {
    top = Math.max(30, Math.min(76, top + range(-6, 6)));
    const gr = g.createLinearGradient(0, h - top - 14, 0, h - 8);
    gr.addColorStop(0, "rgba(44,40,34,0)");
    gr.addColorStop(1, "rgba(38,34,29,0.66)");
    g.fillStyle = gr;
    g.fillRect(x, h - top - 14, 4, top + 18);
    for (let n = 0; n < 3; n++) dab(g, x + range(-4, 4), h - top + range(-6, 14), range(4, 11), [48, 43, 36], 0.22);
    dab(g, x, h - range(0, 14), range(7, 15), [32, 29, 25], 0.46);
  }
}

// dark, loose cans inside the broken corner
function hollow(g, x, y) {
  for (let i = 0; i < 60; i++) dab(g, x + range(-75, 75), y + range(-75, 75), range(18, 42), [44, 41, 36], 0.24);
  for (let i = 0; i < 13; i++) {
    const px = x + range(-70, 70), py = y + range(-70, 70);
    if (rand() < 0.45) canEnd(g, px, py, range(16, 19), range(-1, 1), range(0.6, 0.95), range(0.72, 1.0));
    else canSide(g, px, py, range(50, 70), range(24, 34), range(-1.1, 1.1), range(0.72, 1.02), rand() < 0.35 ? pick(PRINT) : null);
  }
  for (let i = 0; i < 16; i++) dab(g, x + range(-55, 55), y + range(-55, 55), range(6, 14), [34, 31, 28], 0.6, 0.6);
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = T;
  const g = cv.getContext("2d");
  g.fillStyle = rgba(shade(BASE, 0.85));
  g.fillRect(0, 0, T, T);

  const px = (x) => (x + HX) * S, nx = (x) => (HX - x) * S;

  inChart(g, CHART.front, (w, h) => {
    paintCans(g, w, h);
    hollow(g, px(BITE.c.x) - 30, 36);
    STRAPS.forEach((x, i) => {
      rustBand(g, px(x), 0, h, 15);
      run(g, px(x) + (i ? -16 : 15), range(4, 24), range(110, 170), 10);
      run(g, px(x) + (i ? 14 : -18), range(30, 80), range(60, 110), 7);
      strap(g, px(x), -4, h + 4);
    });
    rustBand(g, 0, 0, 0, 0);
    dampFoot(g, w, h);
  });
  inChart(g, CHART.back, (w, h) => {
    paintCans(g, w, h);
    STRAPS.forEach((x, i) => {
      rustBand(g, nx(x), 0, h, 16);
      run(g, nx(x) + (i ? 17 : -15), range(4, 30), range(100, 180), 10);
      strap(g, nx(x), -4, h + 4);
    });
    dampFoot(g, w, h);
  });
  inChart(g, CHART.top, (w, h) => {
    paintCans(g, w, h);
    hollow(g, px(BITE.c.x) - 40, h - 40);
    STRAPS.forEach((x) => {
      rustBand(g, px(x), 0, h, 17);
      for (let n = 0; n < 16; n++) dab(g, px(x) + range(-24, 24), (rand() < 0.5 ? 14 : h - 14) + range(-18, 18), range(8, 18), RUST, 0.2);
      strap(g, px(x), -4, h + 4);
    });
  });
  for (const key of ["left", "right"]) {
    inChart(g, CHART[key], (w, h) => {
      paintCans(g, w, h);
      if (key === "right") hollow(g, 40, 36);
      dampFoot(g, w, h);
    });
  }
  inChart(g, CHART.bottom, (w, h) => {
    g.fillStyle = "rgb(76,72,64)";
    g.fillRect(-4, -4, w + 8, h + 8);
    for (let i = 0; i < 90; i++) dab(g, range(0, w), range(0, h), range(6, 20), rand() < 0.5 ? [44, 40, 34] : [120, 116, 106], 0.35);
  });

  inChart(g, CHART.bite, (w, h) => {
    g.fillStyle = "rgb(82,79,73)";
    g.fillRect(-4, -4, w + 8, h + 8);
    // a jumble, packed edge to edge
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 5; col++) {
        const x = col * 44 + (row % 2) * 20 + range(-6, 6), y = row * 28 + range(-5, 5);
        if (rand() < 0.22) canEnd(g, x, y, range(13, 16), range(-1, 1), range(0.6, 0.95), range(0.74, 1.04));
        else canSide(g, x, y, range(44, 58), range(22, 30), range(-0.9, 0.9), range(0.74, 1.1), rand() < 0.3 ? pick(PRINT) : null);
      }
    }
    for (let i = 0; i < 14; i++) dab(g, range(0, w), range(0, h), range(8, 16), [34, 31, 27], 0.6, 0.7);
    dab(g, w / 2, h / 2, w * 0.4, [30, 27, 23], 0.28);
  });

  // single cans: the side wraps round, the rims run along top and bottom
  CANSIDE.forEach((c, n) => {
    inChart(g, c, (w, h) => {
      g.fillStyle = rgba([156, 159, 158]);
      g.fillRect(-4, -4, w + 8, h + 8);
      for (let i = 0; i < 10; i++) dab(g, range(0, w), range(0, h), range(16, 40), rand() < 0.5 ? DIRT : [196, 198, 194], 0.25);
      const col = [PRINT[0], PRINT[1], PRINT[2], null][n];
      if (col) {
        const torn = [];
        for (let x = -4; x <= w + 4; x += 14) torn.push([x + range(-5, 5), range(14, 34)]);
        for (let x = w + 4; x >= -4; x -= 14) torn.push([x + range(-5, 5), h - range(14, 34)]);
        blob(g, torn);
        g.fillStyle = rgba(col, 0.62);
        g.fill();
        for (const x of [w * 0.12, w * 0.62]) for (let i = 0; i < 14; i++) dab(g, x + range(-13, 13), range(16, h - 16), range(6, 14), [164, 166, 164], 0.4);
      }
      for (const y of [3, h - 9]) {
        g.fillStyle = rgba([194, 196, 193], 0.85);
        g.fillRect(-4, y, w + 8, 6);
      }
      g.fillStyle = rgba(DIRT, 0.35);
      g.fillRect(-4, 10, w + 8, 3);
      g.fillRect(-4, h - 13, w + 8, 3);
      for (let i = 0; i < 5; i++) {
        const x = range(10, w - 10), y = range(18, h - 18);
        for (const [dy, c2] of [[0, [212, 214, 210]], [2.5, DIRT]]) {
          g.strokeStyle = rgba(c2, 0.45);
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(x - 16, y + dy - 7);
          g.lineTo(x, y + dy);
          g.lineTo(x + 14, y + dy - 4);
          g.stroke();
        }
      }
      for (let i = 0; i < 16; i++) dab(g, range(0, w), h - range(0, 14), range(5, 13), DIRT, 0.3);
    });
  });
  CANEND.forEach((c, n) => {
    inChart(g, c, (w, h) => {
      g.fillStyle = rgba([168, 171, 170]);
      g.fillRect(-4, -4, w + 8, h + 8);
      canEnd(g, w / 2, h / 2, w * 0.46, n * 2.2, 1, 1.02);
      for (let i = 0; i < 6; i++) dab(g, w / 2 + range(-30, 30), h / 2 + range(0, 32), range(8, 16), DIRT, 0.35);
    });
  });

  // fine grain
  const img = g.getImageData(0, 0, T, T);
  const d = img.data;
  const coarse = Array.from({ length: 512 * 512 }, () => range(-1, 1));
  for (let y = 0; y < T; y++) {
    for (let x = 0; x < T; x++) {
      const i = (y * T + x) * 4;
      const n = coarse[(y >> 1) * 512 + (x >> 1)] * 6 + range(-3, 3);
      d[i] += n;
      d[i + 1] += n;
      d[i + 2] += n;
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------------------------------------------------------------- the block
const points = new Map();
const bite = new Set();
function P(i, j, k) {
  const key = `${i},${j},${k}`;
  if (points.has(key)) return points.get(key);
  const p = new THREE.Vector3(XS[i], YS[j], ZS[k]);
  const onX = i === 0 || i === 6, onTop = j === 4, onZ = k === 0 || k === 4;
  // rounded top and upright edges
  if (j > 0) {
    const c = new THREE.Vector3(
      THREE.MathUtils.clamp(p.x, -HX + R, HX - R),
      Math.min(p.y, H - R),
      THREE.MathUtils.clamp(p.z, -HZ + R, HZ - R)
    );
    const d = p.clone().sub(c);
    if (d.length() > 1e-6) p.copy(c).addScaledVector(d.normalize(), R);
  }
  const out = new THREE.Vector3(onX ? Math.sign(XS[i]) : 0, onTop ? 1 : 0, onZ ? Math.sign(ZS[k]) : 0).normalize();
  if (j > 0) {
    // the straps bite in, the cans bulge between them
    if (i === 2 || i === 4) p.addScaledVector(out, -0.024);
    else p.addScaledVector(out, range(-0.009, 0.012) + (i === 3 ? 0.008 : 0));
    // crumbling edges
    if ((onX && onZ) || (onTop && (onX || onZ))) p.addScaledVector(out, range(-0.016, 0.004));
    // real hollows and ledges
    const dent = {
      "1,4,2": 0.04, "3,2,4": 0.028, "1,2,4": -0.008, "0,2,2": 0.036, "0,3,1": -0.01,
      "3,4,1": 0.022, "4,4,4": 0.02, "6,2,4": 0.022, "6,4,1": -0.012, "5,2,0": 0.03, "1,3,0": 0.026, "6,2,1": 0.026,
    }[key];
    if (dent) p.addScaledVector(out, -dent);
    // the broken corner
    const d = p.clone().sub(BITE.c);
    if (d.length() < BITE.r) {
      p.copy(BITE.c).addScaledVector(d.normalize(), BITE.r * range(0.86, 1.16));
      bite.add(p);
    }
  } else {
    // uneven foot, wider where things have slid
    const flat = new THREE.Vector3(out.x, 0, out.z);
    let spread = range(-0.01, 0.016);
    if (k === 4 && (i === 4 || i === 5)) spread += 0.018;
    if (i === 0 && k === 2) spread += 0.016;
    p.addScaledVector(flat, spread);
  }
  points.set(key, p);
  return p;
}

const uvAt = (c, x, y) => [(c.x + x) / T, 1 - (c.y + y) / T];

function block() {
  const pos = [], uv = [];
  const eu = new THREE.Vector3(1, 0, -1).normalize(), ev = new THREE.Vector3(-1, 2, -1).normalize();
  const tri = (vs) => {
    const bitten = vs.filter(([p]) => bite.has(p)).length >= 2;
    vs.forEach(([p, t]) => {
      pos.push(p.x, p.y, p.z);
      const d = p.clone().sub(BITE.c);
      uv.push(...(bitten ? uvAt(CHART.bite, 100 + d.dot(eu) * 430, 100 - d.dot(ev) * 430) : t));
    });
  };
  const face = (na, nb, at, map, flip) => {
    for (let a = 0; a < na; a++) {
      for (let b = 0; b < nb; b++) {
        const q = [[a, b], [a + 1, b], [a + 1, b + 1], [a, b + 1]].map(([m, n]) => {
          const id = at(m, n);
          return [P(...id), map(XS[id[0]], YS[id[1]], ZS[id[2]])];
        });
        const short = q[0][0].distanceTo(q[2][0]) <= q[1][0].distanceTo(q[3][0]);
        for (const t of short ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]]) {
          const v = t.map((n) => q[n]);
          tri(flip ? [v[0], v[2], v[1]] : v);
        }
      }
    }
  };
  face(6, 4, (a, b) => [a, b, 4], (x, y) => uvAt(CHART.front, (x + HX) * S, (H - y) * S), false);
  face(6, 4, (a, b) => [a, b, 0], (x, y) => uvAt(CHART.back, (HX - x) * S, (H - y) * S), true);
  face(4, 4, (a, b) => [6, b, a], (x, y, z) => uvAt(CHART.right, (HZ - z) * S, (H - y) * S), true);
  face(4, 4, (a, b) => [0, b, a], (x, y, z) => uvAt(CHART.left, (z + HZ) * S, (H - y) * S), false);
  face(6, 4, (a, b) => [a, 4, b], (x, y, z) => uvAt(CHART.top, (x + HX) * S, (z + HZ) * S), true);

  // the face it rests on
  const ring = [];
  for (let i = 0; i < 6; i++) ring.push([i, 0, 0]);
  for (let k = 0; k < 4; k++) ring.push([6, 0, k]);
  for (let i = 6; i > 0; i--) ring.push([i, 0, 4]);
  for (let k = 4; k > 0; k--) ring.push([0, 0, k]);
  const rp = ring.map((id) => P(...id));
  const faces = THREE.ShapeUtils.triangulateShape(rp.map((p) => new THREE.Vector2(p.x, p.z)), []);
  for (const f of faces) {
    let v = f.map((n) => [rp[n], uvAt(CHART.bottom, ((rp[n].x + 0.45) / 0.9) * CHART.bottom.w, ((rp[n].z + 0.35) / 0.7) * CHART.bottom.h)]);
    const n = new THREE.Vector3().subVectors(v[1][0], v[0][0]).cross(new THREE.Vector3().subVectors(v[2][0], v[0][0]));
    if (n.y > 0) v = [v[0], v[2], v[1]];
    tri(v);
  }
  return finish(pos, uv, 40);
}

function finish(pos, uv, crease) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return toCreasedNormals(geo, THREE.MathUtils.degToRad(crease));
}

// ---------------------------------------------------------------- single cans
// from: the end buried in the bale (left open). to: the end that shows.
function can({ from, to, sides, flatA = 0.85, flatB = 0.6, roll = 0, twist = 0.5, look = 0, lift = false }) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
  const axis = b.clone().sub(a).normalize();
  const u = new THREE.Vector3(0, 1, 0).cross(axis);
  if (u.lengthSq() < 1e-4) u.set(1, 0, 0);
  u.normalize();
  const w = axis.clone().cross(u).normalize();
  const radius = 0.035;
  const ring = (c, flat, turn) =>
    Array.from({ length: sides }, (_, n) => {
      const t = (n / sides) * Math.PI * 2;
      const x = Math.cos(t) * radius * (2 - flat) ** 0.35, y = Math.sin(t) * radius * flat;
      const s = Math.sin(roll + turn), co = Math.cos(roll + turn);
      return c.clone().addScaledVector(u, x * co - y * s).addScaledVector(w, x * s + y * co);
    });
  const r0 = ring(a, flatA, 0), r1 = ring(b, flatB, twist);
  r1[1].addScaledVector(axis, -0.014); // a kink in the rim
  if (lift) {
    // lying on the ground
    const low = Math.min(...r0.concat(r1).map((p) => p.y));
    r0.concat(r1).forEach((p) => (p.y -= low));
  }
  const pos = [], uv = [];
  const add = (p, t) => (pos.push(p.x, p.y, p.z), uv.push(...t));
  const side = CANSIDE[look];
  for (let n = 0; n < sides; n++) {
    const m = (n + 1) % sides;
    const u0 = (n / sides) * side.w, u1 = ((n + 1) / sides) * side.w;
    const q = [
      [r0[n], uvAt(side, u0, side.h)], [r0[m], uvAt(side, u1, side.h)],
      [r1[m], uvAt(side, u1, 0)], [r1[n], uvAt(side, u0, 0)],
    ];
    for (const i of [0, 1, 2, 0, 2, 3]) add(...q[i]);
  }
  const end = CANEND[look % 2];
  const cuv = (n) => {
    const t = (n / sides) * Math.PI * 2;
    return uvAt(end, end.w * (0.5 + 0.46 * Math.cos(t)), end.h * (0.5 - 0.46 * Math.sin(t)));
  };
  for (let n = 1; n < sides - 1; n++) for (const i of [0, n, n + 1]) add(r1[i], cuv(i));
  return finish(pos, uv, 62);
}

export default function make() {
  seed = 11;
  points.clear();
  bite.clear();
  const map = paint();
  seed = 455264622; // the shape has its own run of numbers, whatever the paint uses
  const parts = [
    block(),
    // loose in the broken corner, lying on the floor of the hollow
    can({ from: [0.212, 0.37, 0.175], to: [0.337, 0.405, 0.24], sides: 7, look: 0, roll: 0.3, flatB: 0.62 }),
    can({ from: [0.202, 0.43, 0.19], to: [0.242, 0.52, 0.285], sides: 7, look: 3, roll: 1.2, flatB: 0.5 }),
    can({ from: [0.292, 0.355, 0.095], to: [0.397, 0.42, 0.16], sides: 7, look: 1, roll: -0.4, flatB: 0.7 }),
    // whole cans caught in the edges
    can({ from: [-0.282, 0.47, -0.17], to: [-0.362, 0.545, -0.225], sides: 6, look: 2, roll: 0.9 }),
    can({ from: [-0.327, 0.285, 0.205], to: [-0.412, 0.315, 0.275], sides: 6, look: 0, roll: -0.7 }),
    can({ from: [0.332, 0.21, -0.2], to: [0.412, 0.18, -0.267], sides: 6, look: 1, roll: 0.5 }),
    // one slid out at the foot
    can({ from: [0.19, 0.045, 0.29], to: [0.31, 0.035, 0.32], sides: 6, look: 3, roll: 0.15, flatB: 0.65, twist: 0.3, lift: true }),
  ];
  const geo = mergeGeometries(parts);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, roughness: 0.58, metalness: 0.28 }));
  mesh.name = "can_bale";
  mesh.castShadow = mesh.receiveShadow = true;
  const group = new THREE.Group();
  group.name = "can bale";
  group.add(mesh);
  return group;
}
