import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Heating oil tank: a long flat-oval steel tank on four pipe legs.
// Metres. Y up, origin on the ground under the middle, long axis along X, front +Z.

const TAU = Math.PI * 2;
const SW = 2048;

// body profile (flat oval: straight sides, round top and bottom)
const RAD = 0.345, HA = 0.13, YC = 0.865, NS = 3, NA = 10;
const HL = 0.72; // half length of the shell
const P = 4 * HA + 2 * Math.PI * RAD; // perimeter
const YTOP = YC + HA + RAD, YBOT = YC - HA - RAD;
const BEAD = 0.035;

// atlas layout
const STRIP = { x: 0, y: 0, w: 2048, h: 1100, wrap: true };
const CAPL = { x: 8, y: 1112, w: 548, h: 750 };
const CAPR = { x: 566, y: 1112, w: 548, h: 750 };
const LEG = { x: 1130, y: 1120, w: 230, h: 660, wrap: true };
const STEEL = { x: 1380, y: 1120, w: 320, h: 320, wrap: true };
const DOME = { x: 1720, y: 1120, w: 320, h: 320, wrap: true };
const COPPER = { x: 1130, y: 1800, w: 230, h: 230, wrap: true };

const spx = (s) => (1 - s / P) * SW;
const xpy = (x) => ((x + HL) / (2 * HL)) * STRIP.h;
const capPix = (p, side, z, y) => {
  const u = side > 0 ? (RAD - z) / (2 * RAD) : (z + RAD) / (2 * RAD);
  return [p.x + u * p.w, p.y + ((YTOP - y) / (YTOP - YBOT)) * p.h];
};

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = SW;
  const g = cv.getContext("2d");
  let seed = 0x51ed270b;
  const R = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const gauss = () => (R() + R() + R() - 1.5) / 0.5;
  const col = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const jit = (c, j) => c.map((v) => Math.max(0, Math.min(255, v + (R() - 0.5) * j)));
  const dot = (x, y, r, c, a) => { g.fillStyle = col(c, a); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  const soft = (x, y, r, c, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, col(c, a)); gr.addColorStop(1, col(c, 0));
    g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  const line = (x0, y0, x1, y1, w, c, a) => {
    g.strokeStyle = col(c, a); g.lineWidth = w; g.lineCap = "round";
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  };
  const noise1 = (x, ph) => 0.5 + 0.25 * Math.sin(x * 0.021 + ph) + 0.15 * Math.sin(x * 0.057 + ph * 2.1) + 0.1 * Math.sin(x * 0.13 + ph * 0.7);

  function paint(p, fn) {
    const offs = p.wrap ? [0, -p.w, p.w] : [0];
    const s0 = seed;
    for (const dx of offs) {
      g.save(); g.beginPath(); g.rect(p.x, p.y, p.w, p.h); g.clip(); g.translate(dx, 0);
      seed = s0; fn(); g.restore();
    }
  }
  function grain(p, n) {
    const cnt = ((p.w * p.h) / 1e5) * n | 0;
    for (let i = 0; i < cnt; i++) {
      const x = p.x + R() * p.w, y = p.y + R() * p.h, s = 1 + R() * 3;
      const r = R();
      if (r < 0.46) g.fillStyle = `rgba(255,250,232,${0.03 + R() * 0.08})`;
      else if (r < 0.92) g.fillStyle = `rgba(10,8,4,${0.04 + R() * 0.1})`;
      else g.fillStyle = `rgba(110,64,34,${0.05 + R() * 0.1})`;
      g.fillRect(x, y, s, s * (0.6 + R() * 0.8));
    }
  }
  function blotches(p, light, dark, warm, n) {
    for (let i = 0; i < n; i++) {
      const r = 30 + R() * Math.min(220, p.w * 0.4);
      const q = R();
      soft(p.x + R() * p.w, p.y + R() * p.h, r, q < 0.3 ? light : q < 0.65 ? dark : warm, 0.06 + R() * 0.14);
    }
  }
  function rustPatch(x, y, r, k = 1) {
    const ph1 = R() * 6, ph2 = R() * 6, ph3 = R() * 6;
    const n = Math.round((r * r) / 14 * k) + 14;
    for (let i = 0; i < n; i++) {
      const a = R() * TAU;
      const sc = 0.62 + 0.22 * Math.sin(3 * a + ph1) + 0.12 * Math.sin(5 * a + ph2) + 0.08 * Math.sin(9 * a + ph3);
      const d = Math.pow(R(), 0.65) * r * sc;
      const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.85;
      const f = d / (r * sc);
      const rad = 1.3 + R() * Math.max(2, r * 0.06);
      if (f < 0.35) dot(px, py, rad, jit([58, 32, 19], 14), 0.18 + R() * 0.22);
      else if (f < 0.7) dot(px, py, rad, jit([92, 50, 27], 16), 0.14 + R() * 0.2);
      else dot(px, py, rad, R() < 0.22 ? jit([176, 96, 40], 18) : jit([116, 66, 34], 18), 0.1 + R() * 0.2);
    }
    for (let i = 0; i < n / 5; i++) {
      const a = R() * TAU, d = Math.sqrt(R()) * r * 0.8;
      dot(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.85, 0.7 + R() * 1.1, [22, 12, 8], 0.45);
    }
  }
  function run(x, y, dx, dy, len, w, k = 1) {
    const steps = Math.max(4, Math.round(len / 2));
    const nx = -dy, ny = dx;
    let lat = 0, vel = 0;
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      vel += (R() - 0.5) * 0.35; vel *= 0.9; lat += vel;
      const px = x + dx * i * 2 + nx * lat, py = y + dy * i * 2 + ny * lat;
      const rad = (w * (1.2 - 0.7 * t) * 0.5) + 0.35;
      const a = 0.42 * k * Math.pow(1 - t, 1.1) * (0.6 + 0.4 * R());
      dot(px, py, rad, mix3([66, 36, 21], [150, 80, 36], t * 0.8 + R() * 0.2), a);
      if (R() < 0.4) dot(px + nx * rad * 0.6, py + ny * rad * 0.6, rad * 0.5, [40, 24, 16], a * 0.7);
    }
  }
  const mix3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  function poly(x, y, r, c, a, grow) {
    const n = 5 + (R() * 4 | 0), ph = R() * TAU;
    g.fillStyle = col(c, a); g.beginPath();
    for (let k = 0; k < n; k++) {
      const an = ph + (k / n) * TAU + (R() - 0.5) * 0.6, rr = (r + grow) * (0.45 + R() * 0.75);
      const px = x + Math.cos(an) * rr, py = y + Math.sin(an) * rr * 0.8;
      k ? g.lineTo(px, py) : g.moveTo(px, py);
    }
    g.closePath(); g.fill();
  }
  function chip(x, y, r) {
    const n = 1 + (R() * 3 | 0), q = [];
    for (let k = 0; k < n; k++) q.push([x + gauss() * r * 0.5, y + gauss() * r * 0.4, r * (0.6 + R() * 0.6)]);
    for (const c of q) poly(c[0] + 0.7, c[1] - 0.7, c[2], [214, 218, 204], 0.4, 1.8);
    for (const c of q) poly(c[0], c[1], c[2], jit([92, 52, 30], 18), 0.92, 0);
    for (const c of q) { poly(c[0], c[1], c[2] * 0.5, [56, 33, 21], 0.55, 0); if (R() < 0.3) dot(c[0] + 1, c[1], 0.9, [176, 98, 42], 0.7); }
  }
  // chips gathered low and round fittings
  function lowChip(r) {
    const s = R() < 0.7 ? 1.5 + Math.pow(R(), 0.7) * 1.18 : R() * 1.5;
    chip(spx(s), R() * STRIP.h, r);
  }
  function scratches(p, n, lowBias) {
    for (let i = 0; i < n; i++) {
      const x = p.x + R() * p.w;
      const y = p.y + (lowBias ? (1 - Math.pow(R(), 1.6)) : R()) * p.h;
      const a = R() < 0.6 ? (Math.PI / 2 + (R() - 0.5) * 0.7) : R() * TAU;
      const l = 6 + R() * 36;
      const pale = R() < 0.62;
      line(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, 0.7 + R() * 1.0, pale ? [214, 218, 204] : [26, 18, 12], pale ? 0.18 + R() * 0.2 : 0.25 + R() * 0.3);
    }
  }
  function wearBand(p, y, half, dens, x0, x1, kRust, ph) {
    for (let i = 0; i < dens; i++) {
      const x = x0 + R() * (x1 - x0);
      if (R() > 0.3 + 0.7 * noise1(x, ph)) continue;
      const yy = y + gauss() * half * 0.5;
      const r = 0.9 + R() * 2.6;
      const t = R();
      dot(x, yy, r, t < kRust ? jit([88, 50, 29], 26) : jit([126, 118, 104], 24), 0.18 + R() * 0.3);
      if (R() < 0.1) dot(x + R() * 3, yy, r * 0.5, [170, 94, 40], 0.4);
    }
  }
  function oil(x, y, rx, ry, k = 1) {
    const n = Math.round(rx * ry / 8 * k);
    for (let i = 0; i < n; i++) {
      const a = R() * TAU, d = Math.sqrt(R());
      const px = x + Math.cos(a) * d * rx * (0.75 + 0.25 * Math.sin(a * 4 + x)), py = y + Math.sin(a) * d * ry;
      const rad = 2 + R() * 6;
      if (d > 0.7) dot(px, py, rad, [48, 30, 18], 0.3 + R() * 0.25);
      else dot(px, py, rad, [9, 7, 6], 0.6 + R() * 0.35);
    }
  }
  function steelTex(p) {
    g.fillStyle = col([84, 80, 72]); g.fillRect(p.x, p.y, p.w, p.h);
    blotches(p, [150, 144, 130], [36, 34, 30], [110, 64, 34], 40);
    grain(p, 1500);
    for (let i = 0; i < 7; i++) rustPatch(p.x + R() * p.w, p.y + R() * p.h, 30 + R() * 50, 1.3);
    for (let i = 0; i < 14; i++) run(p.x + R() * p.w, p.y + R() * p.h * 0.5, 0, 1, 60 + R() * 140, 3 + R() * 4, 1);
    for (let i = 0; i < 40; i++) chip(p.x + R() * p.w, p.y + R() * p.h, 3 + R() * 5);
    scratches(p, 80, false);
    grain(p, 500);
  }

  // ---------------- strip (the shell) ----------------
  const sLow = 1.604, sBotMid = 2.146;
  const legS = (sz) => { const th = Math.acos(0.17 / RAD); return sz > 0 ? sLow + RAD * th : sLow + RAD * (Math.PI - th); };
  const rows = [xpy(-0.69), xpy(-0.26), xpy(0.26), xpy(0.69)];
  paint(STRIP, () => {
    const gr = g.createLinearGradient(0, 0, SW, 0);
    const stops = [[0, [66, 74, 62]], [0.26, [92, 102, 86]], [0.802, [128, 138, 116]], [1.344, [104, 114, 94]], [1.604, [78, 86, 70]], [2.146, [48, 52, 44]], [P, [66, 74, 62]]];
    for (let i = stops.length - 1; i >= 0; i--) gr.addColorStop(1 - stops[i][0] / P, col(stops[i][1]));
    g.fillStyle = gr; g.fillRect(0, 0, SW, STRIP.h);
    blotches(STRIP, [190, 196, 172], [30, 32, 26], [96, 74, 44], 240);
    for (let i = 0; i < 90; i++) soft(R() * SW, R() * STRIP.h, 60 + R() * 160, [70, 52, 32], 0.08 + R() * 0.12);

    // sun fade: chalky and pale on top, dirty low
    for (let i = 0; i < 170; i++) soft(spx(0.15 + R() * 1.3), R() * STRIP.h, 30 + R() * 110, [206, 210, 190], 0.06 + R() * 0.1);
    for (let i = 0; i < 160; i++) soft(spx(1.55 + R() * 1.1), R() * STRIP.h, 30 + R() * 110, [34, 30, 22], 0.08 + R() * 0.12);
    for (let i = 0; i < 70; i++) soft(spx(1.5 + R() * 1.2), R() * STRIP.h, 20 + R() * 60, [88, 70, 44], 0.1 + R() * 0.12);
    // stencilled print on the front side (chipped later)
    g.save();
    g.translate(spx(1.435), xpy(0.0)); g.rotate(Math.PI / 2);
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "rgba(66,68,60,0.7)"; g.font = "bold 48px Arial, Helvetica, sans-serif";
    g.fillText("HEATING OIL", 0, 0);
    g.font = "bold 24px Arial, Helvetica, sans-serif";
    g.fillText("NO FLAME  NO SPARKS", 0, (1.54 - 1.435) * (SW / P));
    g.restore();
    g.save();
    g.translate(spx(1.46), xpy(-0.45)); g.rotate(Math.PI / 2);
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "rgba(66,68,60,0.65)"; g.font = "bold 40px Arial, Helvetica, sans-serif";
    g.fillText("250 GAL", 0, 0);
    g.restore();

    grain(STRIP, 1100);
    // grime low down
    const g2 = g.createLinearGradient(0, 0, SW, 0);
    const al = [[0, 0.16], [0.26, 0.05], [0.8, 0], [1.344, 0.06], [1.6, 0.22], [2.146, 0.45], [P, 0.16]];
    for (let i = al.length - 1; i >= 0; i--) g2.addColorStop(1 - al[i][0] / P, `rgba(40,34,26,${al[i][1]})`);
    g.fillStyle = g2; g.fillRect(0, 0, SW, STRIP.h);
    // grime in seams, ridges and round the fittings
    for (const y of rows) for (let i = 0; i < 260; i++) soft(R() * SW, y + gauss() * 8, 9 + R() * 22, [30, 27, 21], 0.05 + R() * 0.09);
    for (const fx of [-0.46, 0.05, 0.44]) for (let i = 0; i < 60; i++) soft(spx(P * 0.0 + 0.802) + gauss() * 36, xpy(fx) + gauss() * 36, 14 + R() * 24, [30, 26, 20], 0.07);
    // the tank's end seams: the whole of each end bead is dirty
    for (let i = 0; i < 200; i++) soft(R() * SW, (R() < 0.5 ? 0 : STRIP.h) + gauss() * 14, 12 + R() * 20, [28, 24, 18], 0.1);
    // fade patches where paint has gone dusty
    for (let i = 0; i < 40; i++) soft(spx(0.6 + R() * 0.5), R() * STRIP.h, 40 + R() * 90, [196, 200, 180], 0.05 + R() * 0.06);

    // peeling paint on top where water sat: big angular flakes with lifted rims
    for (let i = 0; i < 70; i++) chip(spx(0.45 + R() * 0.7), R() * STRIP.h, 9 + R() * 16);
    // dirt over the print
    for (let i = 0; i < 40; i++) soft(spx(1.35 + R() * 0.3), xpy(-0.3 + R() * 0.6), 12 + R() * 20, [40, 36, 28], 0.1);
    for (let i = 0; i < 70; i++) { const x = spx(1.36 + R() * 0.25), y = xpy(-0.3 + R() * 0.6); poly(x, y, 3 + R() * 6, [100, 98, 88], 0.5, 0); }
    // chips all through, more near seams and low down
    for (let i = 0; i < 240; i++) lowChip(2 + R() * 4);
    for (let i = 0; i < 40; i++) { const s0 = 1.5 + R() * 1.1, cy = R() * STRIP.h; for (let k = 0; k < 8; k++) chip(spx(s0) + gauss() * 26, cy + gauss() * 26, 2 + R() * 4); }
    for (const fx of [-0.46, 0.05, 0.44]) for (let k = 0; k < 30; k++) chip(spx(0.802) + gauss() * 70, xpy(fx) + gauss() * 55, 3 + R() * 7);
    for (let k = 0; k < 60; k++) chip(spx(0.35 + R() * 0.9), R() * STRIP.h, 6 + R() * 14);
    for (let i = 0; i < 260; i++) {
      const y = rows[(R() * 4) | 0] + gauss() * 12;
      chip(R() < 0.6 ? spx(1.3 + R() * 1.4) : R() * SW, y, 2.5 + R() * 5);
    }
        for (let i = 0; i < 26; i++) chip(R() * SW, rows[(R() * 4) | 0] + gauss() * 14, 10 + R() * 14);

    // worn bands along the end beads, the pressed ridges
    wearBand(STRIP, xpy(-0.69), 40, 9000, 0, SW, 0.7, 1);
    wearBand(STRIP, xpy(0.69), 40, 9000, 0, SW, 0.7, 2);
    wearBand(STRIP, xpy(-0.26), 30, 6000, 0, SW, 0.62, 3);
    wearBand(STRIP, xpy(0.26), 30, 6000, 0, SW, 0.62, 4);
    wearBand(STRIP, 4, 22, 3000, 0, SW, 0.85, 5);
    wearBand(STRIP, STRIP.h - 4, 22, 3000, 0, SW, 0.85, 6);
    for (const y of rows) for (let i = 0; i < 26; i++) rustPatch(R() * SW, y + gauss() * 10, 16 + R() * 34, 0.9);
    // top and foot of the shell: mostly rust
    for (const y of [xpy(-0.69), xpy(0.69), 2, STRIP.h - 2]) {
      for (let i = 0; i < 24; i++) rustPatch(spx(1.75 + R() * 0.8), y + gauss() * 8, 28 + R() * 50, 1);
      for (let i = 0; i < 10; i++) rustPatch(spx(0.7 + R() * 0.2), y + gauss() * 8, 20 + R() * 36, 0.8);
    }
    // rust under the leg flanges
    for (const sz of [-1, 1]) for (const lx of [-0.55, 0.55]) {
      const cx = spx(legS(sz)), cy = xpy(lx);
      rustPatch(cx, cy, 70, 1.6);
      for (let i = 0; i < 6; i++) rustPatch(cx + gauss() * 30, cy + gauss() * 30, 26 + R() * 26, 1);
      for (let i = 0; i < 7; i++) run(cx + gauss() * 30, cy + gauss() * 30, R() < 0.5 ? 1 : -1, 0, 60 + R() * 130, 4, 0.8);
    }
    // rust round the fittings on top and the pipe stubs on the ends
    for (const fx of [-0.46, 0.05, 0.44]) {
      rustPatch(spx(0.802), xpy(fx), 46, 1.2);
      for (let i = 0; i < 22; i++) {
        const dir = R() < 0.5 ? 1 : -1;
        run(spx(0.802) + dir * (20 + R() * 30), xpy(fx) + gauss() * 22, dir, 0, 160 + R() * 560, 2 + R() * 4, 1.3);
      }
    }
    // runs from every seam and ridge, following gravity down the sides
    const downDir = (x) => { const s = (1 - x / SW) * P; if (s < 0.802) return 1; if (s < sLow) return -1; return s < sBotMid ? -1 : 1; };
    for (const y of rows) for (let i = 0; i < 70; i++) {
      const x = R() < 0.75 ? spx(R() * 1.6) : R() * SW;
      run(x, y + gauss() * 9, downDir(x), 0, 120 + R() * 520, 2 + R() * 5, 1.2);
    }
    for (let i = 0; i < 70; i++) {
      const x = spx(R() * 2.0);
      const y = R() * STRIP.h;
      run(x, y, downDir(x), 0, 40 + R() * 160, 1.6 + R() * 3, 0.6);
    }
    // a few big rust blooms where water sat
    for (let i = 0; i < 12; i++) rustPatch(spx(2.0 + R() * 0.6), R() * STRIP.h, 24 + R() * 40, 1);

    // oil: a black stain at the +X end, on the bottom and front-low
    oil(spx(1.9), STRIP.h - 100, 200, 130, 1.2);
    oil(spx(2.1), STRIP.h - 40, 260, 90, 1.3);
    for (let i = 0; i < 14; i++) { const x = spx(1.6 + R() * 0.9), y = STRIP.h - 20 - R() * 150; line(x, y, x + 20 + R() * 40, y + (R() - 0.5) * 4, 1.5, [150, 160, 170], 0.3); }
    for (let i = 0; i < 8; i++) { const x = spx(1.75 + R() * 0.4); run(x, STRIP.h - 140 + R() * 40, 1, 0, 60 + R() * 60, 5, 1.6); }
    // a few drag scrapes, long
    for (let i = 0; i < 20; i++) {
      const x = spx(1.65 + R() * 1.0), y = R() * STRIP.h, l = 40 + R() * 120;
      line(x, y, x + (R() - 0.5) * 12, y + l, 1.5 + R() * 1.5, [216, 214, 200], 0.18);
      line(x + 2, y + 1, x + 2 + (R() - 0.5) * 12, y + l, 1, [24, 16, 10], 0.3);
    }
    scratches(STRIP, 330, true);
    grain(STRIP, 420);
  });

  // ---------------- end caps ----------------
  function capPaint(p, side) {
    g.fillStyle = "#566450"; g.fillRect(p.x, p.y, p.w, p.h);
    const gr = g.createLinearGradient(0, p.y, 0, p.y + p.h);
    gr.addColorStop(0, "rgba(180,190,170,0.5)"); gr.addColorStop(0.45, "rgba(120,132,110,0.15)"); gr.addColorStop(1, "rgba(30,28,22,0.5)");
    g.fillStyle = gr; g.fillRect(p.x, p.y, p.w, p.h);
    blotches(p, [200, 206, 186], [38, 42, 34], [100, 82, 52], 60);
    // label on the -X end
    if (side < 0) {
      const [lx, ly] = capPix(p, side, 0.02, 1.08);
      g.save(); g.translate(lx, ly); g.rotate(-0.03);
      g.fillStyle = "rgba(206,196,160,0.9)"; g.fillRect(-110, -70, 220, 140);
      g.strokeStyle = "rgba(90,60,40,0.7)"; g.lineWidth = 3; g.strokeRect(-104, -64, 208, 128);
      g.fillStyle = "rgba(50,40,30,0.8)"; g.textAlign = "center"; g.textBaseline = "middle";
      g.font = "bold 28px Arial, Helvetica, sans-serif"; g.fillText("FILL FROM TOP", 0, -34);
      g.font = "bold 22px Arial, Helvetica, sans-serif"; g.fillText("NO. 2 FUEL OIL ONLY", 0, 0);
      g.font = "18px Arial, Helvetica, sans-serif"; g.fillText("CHECK GAUGE BEFORE", 0, 30); g.fillText("FILLING  250 GAL", 0, 52);
      g.restore();
      // torn corners and stains: the label is bleached and peeling
      for (let i = 0; i < 90; i++) { const a = R() * TAU; const e = R() < 0.5 ? 1 : -1; dot(lx + e * (95 + R() * 25), ly + (R() - 0.5) * 140, 3 + R() * 9, [108, 120, 100], 0.55); }
      for (let i = 0; i < 40; i++) dot(lx + (R() - 0.5) * 220, ly + 70 + R() * 16, 2 + R() * 7, [110, 122, 102], 0.6);
      for (let i = 0; i < 80; i++) soft(lx + (R() - 0.5) * 200, ly + (R() - 0.5) * 130, 10 + R() * 22, R() < 0.6 ? [150, 130, 90] : [70, 50, 30], 0.12);
      run(lx - 60, ly + 70, 0, 1, 150, 4, 0.8); run(lx + 40, ly + 70, 0, 1, 210, 5, 1);
    }
    grain(p, 1100);
    // grime low, in the bead corner
    const g2 = g.createLinearGradient(0, p.y, 0, p.y + p.h);
    g2.addColorStop(0.55, "rgba(40,34,26,0)"); g2.addColorStop(1, "rgba(40,34,26,0.5)");
    g.fillStyle = g2; g.fillRect(p.x, p.y, p.w, p.h);
    // the outline: wear, mostly rust at the top and foot
    const ring = [];
    for (let i = 0; i < NS; i++) ring.push([-RAD, YC - HA + (i / NS) * 2 * HA]);
    for (let i = 0; i < NA; i++) { const th = Math.PI - Math.PI * i / NA; ring.push([RAD * Math.cos(th), YC + HA + RAD * Math.sin(th)]); }
    for (let i = 0; i < NS; i++) ring.push([RAD, YC + HA - (i / NS) * 2 * HA]);
    for (let i = 0; i < NA; i++) { const th = -Math.PI * i / NA; ring.push([RAD * Math.cos(th), YC - HA + RAD * Math.sin(th)]); }
    const outline = [];
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      for (let k = 0; k < 6; k++) {
        const t = k / 6;
        const z = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
        const dz = z, dy = y - YC; // approx inward direction
        const l = Math.hypot(dz, dy) || 1;
        outline.push([z, y, dz / l, dy / l]);
      }
    }
    outline.forEach((o, idx) => {
      const [px, py] = capPix(p, side, o[0], o[1]);
      const tt = (o[1] - YBOT) / (YTOP - YBOT);
      const kRust = 0.45 + 0.5 * Math.abs(2 * tt - 1);
      const sx = side > 0 ? -1 : 1; // z->px direction
      for (let i = 0; i < 18; i++) {
        if (R() > 0.35 + 0.65 * noise1(idx * 9 + i, side + 3)) continue;
        const d = Math.abs(gauss()) * 12 + 2;
        const x = px + sx * (-o[2]) * d * 1.0 + gauss() * 2.5;
        const y = py + (o[3]) * d * 1.0 * (-1) + gauss() * 2.5;
        const r = 1.3 + R() * 4.2;
        dot(x, y, r + 1.2, [200, 204, 190], 0.15);
        dot(x, y, r, R() < kRust ? jit([84, 46, 27], 22) : jit([124, 116, 102], 22), 0.45 + R() * 0.4);
        if (R() < 0.25) dot(x, y, r * 0.5, [170, 94, 40], 0.55);
      }
      if (idx % 5 === 0 && o[1] > YC && R() < 0.8) {
        run(px + gauss() * 4, py + 8, 0, 1, 40 + R() * 240, 2 + R() * 5, 1);
      }
    });
    // pressed ring (the stiffening step), lighter on top, dark under
    g.lineWidth = 3;
    g.beginPath();
    ring.forEach((q, i) => {
      const [x, y] = capPix(p, side, q[0] * 0.55, YC + (q[1] - YC) * 0.55);
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    });
    g.closePath(); g.strokeStyle = "rgba(20,18,14,0.28)"; g.stroke();
    g.lineWidth = 2; g.strokeStyle = "rgba(210,214,196,0.18)";
    g.translate(0, -3); g.stroke(); g.translate(0, 3);
    // chips, rust and flecks over the whole cap
    for (let i = 0; i < 160; i++) chip(p.x + R() * p.w, p.y + R() * p.h, 2.5 + R() * 5);
    for (let i = 0; i < 18; i++) rustPatch(p.x + 40 + R() * (p.w - 80), p.y + 40 + R() * (p.h - 80), 14 + R() * 24, 0.8);
    for (let i = 0; i < 16; i++) { const x = p.x + 30 + R() * (p.w - 60); run(x, p.y + 30 + R() * 120, 0, 1, 80 + R() * 280, 2 + R() * 4, 0.9); }
    // fitting: rust halo and drips
    const f = side > 0 ? capPix(p, 1, 0.10, 0.60) : capPix(p, -1, -0.06, 0.47);
    rustPatch(f[0], f[1], 34, 1.3);
    for (let i = 0; i < 7; i++) run(f[0] + gauss() * 14, f[1] + 12, 0, 1, 50 + R() * 150, 3 + R() * 3, 1);
    if (side > 0) {
      // the black oil stain: from the valve down the end into the bead
      
      oil(f[0], f[1] + 20, 40, 40, 1.4);
      let x = f[0], y = f[1] + 20;
      for (let i = 0; i < 130; i++) {
        x += gauss() * 1.6; y += 2.8;
        const w = 34 + 14 * Math.sin(i * 0.2) + (i > 60 ? (i - 60) * 3 : 0);
        dot(x, y, w * (0.8 + 0.3 * R()), [48, 30, 18], 0.2);
        dot(x, y, w * 0.55 * (0.8 + 0.3 * R()), [8, 6, 5], 0.55);
        if (R() < 0.35) dot(x + gauss() * 6, y, 2 + R() * 3, [8, 6, 5], 0.4);
      }
      oil(f[0] + 10, p.y + p.h - 130, 150, 110, 1.3);
      oil(f[0] + 30, p.y + p.h - 40, 230, 60, 1.4);
      for (let i = 0; i < 6; i++) { const hx = f[0] - 20 + i * 9; line(hx, f[1] + 60, hx + gauss() * 3, f[1] + 60 + 100 + R() * 120, 1.6, [150, 160, 172], 0.3); }
      for (let i = 0; i < 8; i++) line(f[0] - 70 + R() * 160, p.y + p.h - 70 + R() * 40, f[0] - 40 + R() * 200, p.y + p.h - 70 + R() * 40, 1.6, [150, 160, 172], 0.28);
      oil(f[0] + 30, p.y + p.h - 50, 160, 50, 1.3);
    }
    scratches(p, 60, true);
    grain(p, 400);
  }
  paint(CAPL, () => capPaint(CAPL, -1));
  paint(CAPR, () => capPaint(CAPR, 1));

  // ---------------- legs ----------------
  paint(LEG, () => {
    g.fillStyle = col([76, 86, 70]); g.fillRect(LEG.x, LEG.y, LEG.w, LEG.h);
    blotches(LEG, [170, 178, 160], [36, 40, 32], [100, 80, 50], 40);
    grain(LEG, 1500);
    const g3 = g.createLinearGradient(0, LEG.y, 0, LEG.y + LEG.h);
    g3.addColorStop(0, "rgba(20,16,10,0.2)"); g3.addColorStop(0.5, "rgba(20,16,10,0.05)"); g3.addColorStop(1, "rgba(20,16,10,0.4)");
    g.fillStyle = g3; g.fillRect(LEG.x, LEG.y, LEG.w, LEG.h);
    for (let i = 0; i < 70; i++) chip(LEG.x + R() * LEG.w, LEG.y + R() * LEG.h, 2.5 + R() * 5);
    for (let i = 0; i < 2600; i++) {
      const x = LEG.x + R() * LEG.w, y = LEG.y + LEG.h - Math.pow(R(), 1.7) * 290;
      if (R() > 0.3 + 0.7 * noise1(x * 3 + y, 4)) continue;
      dot(x, y, 1.2 + R() * 3.5, R() < 0.8 ? jit([86, 48, 27], 22) : jit([150, 82, 36], 20), 0.25 + R() * 0.4);
    }
    for (let i = 0; i < 14; i++) rustPatch(LEG.x + R() * LEG.w, LEG.y + LEG.h - R() * 180, 22 + R() * 34, 1.2);
    for (let i = 0; i < 1200; i++) {
      const x = LEG.x + R() * LEG.w, y = LEG.y + R() * 70;
      dot(x, y, 1.2 + R() * 3, jit([86, 48, 27], 22), 0.3 + R() * 0.4);
    }
    for (let i = 0; i < 18; i++) run(LEG.x + R() * LEG.w, LEG.y + R() * 90, 0, 1, 80 + R() * 400, 2 + R() * 4, 1);
    for (let i = 0; i < 7; i++) rustPatch(LEG.x + R() * LEG.w, LEG.y + 200 + R() * 260, 14 + R() * 20, 0.8);
    scratches(LEG, 90, true);
    grain(LEG, 400);
  });

  // ---------------- steel fittings, dome, copper ----------------
  paint(STEEL, () => steelTex(STEEL));
  paint(DOME, () => {
    g.fillStyle = col([176, 174, 152]); g.fillRect(DOME.x, DOME.y, DOME.w, DOME.h);
    blotches(DOME, [226, 224, 204], [96, 94, 76], [150, 130, 80], 70);
    grain(DOME, 900);
    for (let i = 0; i < 70; i++) {
      let x = DOME.x + R() * DOME.w, y = DOME.y + R() * DOME.h;
      g.strokeStyle = col([60, 56, 44], 0.25); g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 5; k++) { x += gauss() * 8; y += gauss() * 8; g.lineTo(x, y); }
      g.stroke();
    }
    for (let i = 0; i < 12; i++) soft(DOME.x + R() * DOME.w, DOME.y + DOME.h * (0.6 + R() * 0.4), 40, [60, 50, 30], 0.12);
    scratches(DOME, 60, false);
  });
  paint(COPPER, () => {
    g.fillStyle = col([112, 82, 52]); g.fillRect(COPPER.x, COPPER.y, COPPER.w, COPPER.h);
    blotches(COPPER, [168, 124, 80], [50, 34, 22], [88, 130, 104], 40);
    grain(COPPER, 1500);
    for (let i = 0; i < 700; i++) dot(COPPER.x + R() * COPPER.w, COPPER.y + R() * COPPER.h, 1 + R() * 3.5, R() < 0.6 ? [84, 126, 100] : [58, 40, 26], 0.2 + R() * 0.3);
    for (let i = 0; i < 6; i++) rustPatch(COPPER.x + R() * COPPER.w, COPPER.y + R() * COPPER.h, 20 + R() * 20, 0.6);
    scratches(COPPER, 50, false);
  });

  return cv;
}

// ---------------- geometry ----------------
function uvRect(geom, r, ix = 2, iy = 2) {
  const uv = geom.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    uv.setXY(i, (r.x + ix + u * (r.w - 2 * ix)) / SW, 1 - (r.y + iy + (1 - v) * (r.h - 2 * iy)) / SW);
  }
  return geom;
}

function profile() {
  const pts = [];
  for (let i = 0; i < NS; i++) pts.push({ z: -RAD, y: YC - HA + (i / NS) * 2 * HA, nz: -1, ny: 0 });
  for (let i = 0; i < NA; i++) { const th = Math.PI - Math.PI * i / NA; pts.push({ z: RAD * Math.cos(th), y: YC + HA + RAD * Math.sin(th), nz: Math.cos(th), ny: Math.sin(th) }); }
  for (let i = 0; i < NS; i++) pts.push({ z: RAD, y: YC + HA - (i / NS) * 2 * HA, nz: 1, ny: 0 });
  for (let i = 0; i < NA; i++) { const th = -Math.PI * i / NA; pts.push({ z: RAD * Math.cos(th), y: YC - HA + RAD * Math.sin(th), nz: Math.cos(th), ny: Math.sin(th) }); }
  let s = 0;
  pts[0].s = 0;
  for (let i = 1; i < pts.length; i++) { s += Math.hypot(pts[i].z - pts[i - 1].z, pts[i].y - pts[i - 1].y); pts[i].s = s; }
  return pts;
}

const DENTS = [
  { x: -0.40, y: 0.90, z: 0.345, sg: 0.09, depth: 0.05 },
  { x: 0.45, y: 1.26, z: -0.17, sg: 0.085, depth: 0.022 },
  { x: 0.56, y: 0.50, z: 0.30, sg: 0.06, depth: 0.018 },
];

function buildBody() {
  const pts = profile();
  const N = pts.length;
  const half = [[0.72, -BEAD], [0.708, -0.004], [0.69, 0.012], [0.672, 0.002], [0.62, 0], [0.52, 0], [0.40, 0], [0.295, 0], [0.26, 0.012], [0.225, 0], [0.12, 0]];
  const rings = [];
  for (const h of half) rings.push([-h[0], h[1]]);
  rings.push([0, 0]);
  for (let i = half.length - 1; i >= 0; i--) rings.push([half[i][0], half[i][1]]);
  const pos = [], uv = [], idx = [];
  const cols = N + 1;
  for (let r = 0; r < rings.length; r++) {
    const [x, d] = rings[r];
    for (let j = 0; j < cols; j++) {
      const p = pts[j % N];
      let px = x, py = p.y + p.ny * d, pz = p.z + p.nz * d;
      for (const dn of DENTS) {
        if (p.nz * Math.sign(dn.z) < 0.35 && !(dn.y > 1.2 && p.ny > 0.3)) continue;
        const dd = (px - dn.x) ** 2 + (py - dn.y) ** 2 + (pz - dn.z) ** 2;
        const gs = Math.exp(-dd / (2 * dn.sg * dn.sg)) * dn.depth;
        pz -= p.nz * gs; py -= p.ny * gs;
      }
      pos.push(px, py, pz);
      const s = j === N ? P : p.s;
      uv.push(1 - s / P, 1 - (x + HL) / (2 * HL));
    }
  }
  for (let r = 0; r < rings.length - 1; r++) {
    for (let j = 0; j < N; j++) {
      const a = r * cols + j, b = r * cols + j + 1, c = (r + 1) * cols + j, d = (r + 1) * cols + j + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geom.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geom.setIndex(idx);
  geom.computeVertexNormals();
  // close the normal seam
  const n = geom.attributes.normal;
  for (let r = 0; r < rings.length; r++) {
    const a = r * cols, b = r * cols + N;
    const nx = n.getX(a) + n.getX(b), ny = n.getY(a) + n.getY(b), nz = n.getZ(a) + n.getZ(b);
    const l = Math.hypot(nx, ny, nz) || 1;
    n.setXYZ(a, nx / l, ny / l, nz / l); n.setXYZ(b, nx / l, ny / l, nz / l);
  }
  uvRect(geom, STRIP, 0, 1);
  return geom;
}

function capUVAdd(arr, p, side, z, y) {
  const [px, py] = capPix(p, side, z, y);
  arr.push(px / SW, 1 - py / SW);
}

function buildCap(side) {
  const pts = profile();
  const N = pts.length;
  const p = side > 0 ? CAPR : CAPL;
  const pos = [], uv = [], idx = [];
  const xo = side * HL;
  for (let j = 0; j < N; j++) {
    const q = pts[j];
    pos.push(xo, q.y - q.ny * BEAD, q.z - q.nz * BEAD);
    capUVAdd(uv, p, side, q.z - q.nz * BEAD, q.y - q.ny * BEAD);
  }
  for (let j = 0; j < N; j++) {
    const q = pts[j];
    const z = (q.z - q.nz * BEAD) * 0.55, y = YC + ((q.y - q.ny * BEAD) - YC) * 0.55;
    pos.push(xo + side * 0.008, y, z);
    capUVAdd(uv, p, side, z, y);
  }
  pos.push(xo + side * 0.014, YC, 0);
  capUVAdd(uv, p, side, 0, YC);
  const c = 2 * N;
  for (let j = 0; j < N; j++) {
    const j1 = (j + 1) % N;
    idx.push(j, j1, N + j, j1, N + j1, N + j);
    idx.push(N + j, N + j1, c);
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geom.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geom.setIndex(idx);
  geom.computeVertexNormals();
  // make sure faces point outward
  const nrm = geom.attributes.normal;
  if (nrm.getX(c) * side < 0) {
    const ix = geom.index.array;
    for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
    geom.computeVertexNormals();
  }
  return geom;
}

export default function make() {
  const cv = makeTexture();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82, metalness: 0.12, side: THREE.DoubleSide });

  const geoms = [buildBody(), buildCap(1), buildCap(-1)];
  const add = (geom, sw, px, py, pz, rx = 0, ry = 0, rz = 0) => {
    geom.rotateX(rx); geom.rotateY(ry); geom.rotateZ(rz);
    geom.translate(px, py, pz);
    uvRect(geom, sw);
    geoms.push(geom);
  };
  const cyl = (rt, rb, h, seg, open = false) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);

  // legs: pipe, collar, tilted flange plate against the curved bottom, foot plate
  const tilt = Math.asin(0.17 / RAD);
  const yS = (YC - HA) - Math.sqrt(RAD * RAD - 0.17 * 0.17);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = 0.55 * sx, z = 0.17 * sz;
    const nz = sz * Math.sin(tilt), ny = -Math.cos(tilt);
    add(cyl(0.056, 0.056, 0.024, 12), LEG === null ? STEEL : STEEL, x, yS + ny * 0.008, z + nz * 0.008, Math.atan2(nz, ny), 0, 0);
    add(cyl(0.034, 0.034, 0.05, 8), STEEL, x, 0.405, z);
    if (sx > 0 && sz > 0) {
      // the bent leg: kinked low, foot swung outward
      add(cyl(0.024, 0.024, 0.19, 8), LEG, x, 0.305, z);
      add(new THREE.SphereGeometry(0.029, 8, 5), STEEL, x, 0.21, z);
      const lo = cyl(0.024, 0.024, 0.2, 8); lo.translate(0, -0.1, 0); lo.rotateX(-0.17); lo.translate(x, 0.215, z);
      uvRect(lo, LEG); geoms.push(lo);
      const ft = cyl(0.05, 0.05, 0.012, 12); ft.translate(0, -0.206, 0); ft.rotateX(-0.17); ft.translate(x, 0.215, z);
      uvRect(ft, STEEL); geoms.push(ft);
    } else {
      add(cyl(0.024, 0.024, 0.388, 8), LEG, x, 0.206, z);
      add(cyl(0.05, 0.05, 0.012, 12), STEEL, x, 0.006, z);
    }
  }

  // top fittings
  const xf = -0.46, xg = 0.05, xv = 0.44;
  // filler
  add(cyl(0.062, 0.066, 0.04, 10), STEEL, xf, 1.335, 0);
  add(cyl(0.04, 0.04, 0.025, 8), STEEL, xf, 1.3665, 0);
  add(cyl(0.05, 0.05, 0.022, 6), STEEL, xf, 1.389, 0);
  add(new THREE.BoxGeometry(0.075, 0.008, 0.012), STEEL, xf, 1.404, 0, 0, 0.35);
  // gauge
  add(cyl(0.05, 0.054, 0.035, 10), STEEL, xg, 1.3325, 0);
  add(cyl(0.022, 0.022, 0.016, 8), STEEL, xg, 1.357, 0);
  add(cyl(0.044, 0.044, 0.012, 10), STEEL, xg, 1.37, 0);
  add(new THREE.SphereGeometry(0.034, 10, 5, 0, TAU, 0, Math.PI / 2), DOME, xg, 1.376, 0);
  // vent with a bent elbow and bell
  add(cyl(0.045, 0.049, 0.035, 8), STEEL, xv, 1.3325, 0);
  add(cyl(0.018, 0.018, 0.038, 8), STEEL, xv, 1.369, 0);
  add(new THREE.SphereGeometry(0.024, 8, 6), STEEL, xv, 1.388, 0);
  add(cyl(0.017, 0.017, 0.06, 8), STEEL, xv, 1.388, 0.03, Math.PI / 2);
  add(cyl(0.016, 0.032, 0.032, 8, true), STEEL, xv, 1.372, 0.062);

  // outlet valve and cut copper line on the +X end
  add(cyl(0.02, 0.02, 0.03, 8), STEEL, 0.725, 0.6, 0.1, 0, 0, Math.PI / 2);
  add(cyl(0.029, 0.029, 0.034, 8), STEEL, 0.745, 0.6, 0.1, 0, 0, Math.PI / 2);
  add(cyl(0.007, 0.007, 0.044, 6), STEEL, 0.745, 0.642, 0.1);
  add(cyl(0.03, 0.03, 0.006, 10), STEEL, 0.745, 0.666, 0.1);
  add(cyl(0.009, 0.009, 0.115, 8), COPPER, 0.745, 0.5375, 0.1);
  add(cyl(0.015, 0.015, 0.014, 6), STEEL, 0.745, 0.578, 0.1);
  // drain plug on the -X end
  add(cyl(0.021, 0.021, 0.026, 8), STEEL, -0.727, 0.47, -0.06, 0, 0, Math.PI / 2);
  add(cyl(0.03, 0.03, 0.018, 6), STEEL, -0.745, 0.47, -0.06, 0, 0, Math.PI / 2);

  const merged = mergeGeometries(geoms.map((gm) => { gm.deleteAttribute && 0; return gm; }), false);
  const mesh = new THREE.Mesh(merged, mat);
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
