import * as THREE from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

// A 1970s bench oscilloscope, as found: 330 wide, 170 tall, 430 deep.

const S = 1024;

// ---------------- random and noise ----------------
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const rr = (a, b) => a + (b - a) * rnd();
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];
function hash(x, y, z) {
  let h = (x * 374761393 + y * 668265263 + z * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  const h = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return l(l(l(h(0, 0, 0), h(1, 0, 0), u), l(h(0, 1, 0), h(1, 1, 0), u), v),
    l(l(h(0, 0, 1), h(1, 0, 1), u), l(h(0, 1, 1), h(1, 1, 1), u), v), w);
}
const fbm = (x, y, z) => noise(x, y, z) * 0.55 + noise(x * 2.3, y * 2.3, z * 2.3) * 0.3 + noise(x * 5.7, y * 5.7, z * 5.7) * 0.15;

// ---------------- shape ----------------
// a rounded rectangle, counter-clockwise from the bottom centre: 19 points
function ring(hw, y0, y1, r) {
  const p = [[0, y0]];
  const arc = (cx, cy, a0) => { for (let i = 0; i <= 3; i++) { const a = a0 + (i / 3) * Math.PI / 2; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
  arc(hw - r, y0 + r, -Math.PI / 2);
  arc(hw - r, y1 - r, 0);
  p.push([-hw + 0.052, y1]);
  arc(-hw + r, y1 - r, Math.PI / 2);
  p.push([-hw, y1 - 0.046]);
  arc(-hw + r, y0 + r, Math.PI);
  return p;
}
const CASE = () => ring(0.154, 0.014, 0.147, 0.011);
const FRAME = (i = 0) => ring(0.165 - i, 0.008 + i, 0.156 - i, Math.max(0.005, 0.015 - i * 0.6));
const SECTIONS = [
  { z: -0.206, r: ring(0.144, 0.024, 0.137, 0.008) },
  { z: -0.196, r: CASE() },
  { z: 0.156, r: CASE() },
  { z: 0.160, r: FRAME(0.001) },
  { z: 0.195, r: FRAME(0) },
  { z: 0.200, r: FRAME(0.004) },
  { z: 0.200, r: FRAME(0.012) },
  { z: 0.188, r: FRAME(0.015) },
];
// arc length along the case ring (u) and along the loft (v)
const BASE = CASE(); BASE.push(BASE[0]);
const U = [0];
for (let i = 1; i < BASE.length; i++) U.push(U[i - 1] + Math.hypot(BASE[i][0] - BASE[i - 1][0], BASE[i][1] - BASE[i - 1][1]));
const PER = U[U.length - 1];
const V = [0];
{
  const stepLen = [0.014, 0.352, 0.012, 0.035, 0.008, 0.01, 0.015];
  for (const l of stepLen) V.push(V[V.length - 1] + l);
}
const VT = V[V.length - 1];
const CASE_H = 440;
const casePx = (u, v) => [u / PER * S, v / VT * CASE_H];
const vOfZ = (z) => {
  for (let i = 0; i < 3; i++) if (z <= SECTIONS[i + 1].z) return V[i] + (V[i + 1] - V[i]) * (z - SECTIONS[i].z) / (SECTIONS[i + 1].z - SECTIONS[i].z);
  return V[4];
};
// point on the case ring at arc length u
function atU(u) {
  u = ((u % PER) + PER) % PER;
  let i = 1; while (U[i] < u) i++;
  const t = (u - U[i - 1]) / (U[i] - U[i - 1] || 1);
  const a = BASE[i - 1], b = BASE[i];
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
  return { x: a[0] + dx * t, y: a[1] + dy * t, nx: dy / l, ny: -dx / l };
}
// u of a point on a side wall (s = 1 right, -1 left) at height y, and on the top at x
const uSide = (s, y) => {
  const half = 0.154;
  // bottom half-width, corner, then up the right side
  const rightStart = (half - 0.011) + Math.PI / 2 * 0.011;
  const u = rightStart + (y - 0.025);
  return s > 0 ? u : PER - u;
};
const uTop = (x) => PER / 2 - x;

// ---------------- the texture ----------------
const canvas = document.createElement("canvas");
canvas.width = canvas.height = S;
const g = canvas.getContext("2d");

const BLUE = [103, 128, 148], RUSTD = [58, 33, 22], RUSTM = [108, 62, 34], RUSTO = [166, 92, 38], BARE = [134, 136, 132], DIRT = [66, 59, 46], DUST = [138, 128, 106];
const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

const VENT = { z0: -0.172, z1: -0.052, y0: 0.046, y1: 0.112 };
const SCREWS = [[1, -0.183, 0.130], [1, -0.183, 0.030], [1, 0.138, 0.030], [1, 0.138, 0.128], [-1, -0.183, 0.130], [-1, -0.183, 0.030], [-1, 0.138, 0.030], [-1, 0.138, 0.128]];

function rustColour(t, x, y, z) {
  let c = mix(RUSTM, RUSTD, smooth(0.05, 0.25, t));
  const f = noise(x * 520, y * 520, z * 520);
  if (f > 0.68) c = mix(c, RUSTO, (f - 0.68) * 3);
  if (f < 0.25) c = mix(c, [36, 22, 16], 0.6);
  return c;
}

// case wrap: every pixel knows where it sits on the body
{
  const img = g.createImageData(S, CASE_H);
  const corners = [];
  for (let i = 1; i < BASE.length - 1; i++) {
    const [x, y] = BASE[i];
    if (Math.abs(x) > 0.149 && (y < 0.019 || y > 0.142)) corners.push(U[i]);
  }
  for (let py = 0; py < CASE_H; py++) {
    const v = (py + 0.5) / CASE_H * VT;
    let i = 0; while (i < 6 && V[i + 1] < v) i++;
    const t = (v - V[i]) / (V[i + 1] - V[i]);
    const z = SECTIONS[i].z + (SECTIONS[i + 1].z - SECTIONS[i].z) * t;
    for (let px = 0; px < S; px++) {
      const u = (px + 0.5) / S * PER;
      const p = atU(u);
      const { x, y } = p;
      let c = BLUE.slice();
      // fade: paler on top, darker low
      c = mix(c, [146, 162, 170], p.ny > 0.6 ? 0.45 : smooth(0.07, 0.15, y) * 0.22);
      c = mix(c, [58, 72, 84], smooth(0.075, 0.018, y) * 0.55);
      const b1 = fbm(x * 22 + 3, y * 22, z * 22);
      c = mix(c, [142, 156, 160], smooth(0.56, 0.78, b1) * 0.65);
      const b2 = fbm(x * 31, y * 31 + 9, z * 31);
      c = mix(c, DIRT, smooth(0.52, 0.8, b2) * 0.55);
      // grime: low down, in the step behind the frame, round the back
      const seam = Math.max(Math.exp(-Math.abs(v - V[2]) / 0.008), Math.exp(-Math.abs(v - V[1]) / 0.006), Math.exp(-Math.abs(v - V[6]) / 0.006));
      c = mix(c, DIRT, clamp(seam * 0.8 + smooth(0.055, 0.015, y) * (0.3 + 0.5 * noise(x * 80, y * 80, z * 80))));
      if (p.ny > 0.6) c = mix(c, DUST, smooth(0.38, 0.72, fbm(x * 28, 1, z * 28)) * 0.7);
      // where paint is broken and water sits
      let w = 0;
      for (const cu of corners) w = Math.max(w, Math.exp(-Math.abs(u - cu) / 0.0045) * (y < 0.08 ? 0.5 : 0.31));
      w = Math.max(w, smooth(0.034, 0.012, y) * (0.22 + 0.34 * noise(x * 26, 2, z * 26)));
      w = Math.max(w, Math.exp(-Math.min(Math.abs(v - V[3]), Math.abs(v - V[4]), Math.abs(v - V[5])) / 0.004) * 0.32);
      w = Math.max(w, Math.exp(-Math.min(Math.abs(v - V[2]), Math.abs(v - V[1])) / 0.005) * 0.3);
      if (Math.abs(x) > 0.152) {
        const dz = Math.max(VENT.z0 - z, z - VENT.z1, 0), dy = Math.max(VENT.y0 - y, y - VENT.y1, 0);
        w = Math.max(w, 0.4 * Math.exp(-Math.hypot(dz, dy * (y < VENT.y0 ? 0.6 : 1.4)) / 0.011));
        for (const s of SCREWS) if (s[0] * x > 0) w = Math.max(w, 0.45 * Math.exp(-Math.hypot(z - s[1], y - s[2]) / 0.008));
      }
      if (v > V[2] && y < 0.045) w *= 0.74;
      if (v > V[2]) w = Math.max(w, 0.62 * Math.exp(-Math.hypot(x + 0.154, y - 0.147) / 0.03));
      // one big patch on the top, where the roof dripped
      w = Math.max(w, p.ny > 0.6 ? 0.45 * Math.exp(-Math.hypot(x + 0.095, z + 0.14) / 0.035) : 0);
      const r = w + (fbm(x * 75 + 11, y * 75, z * 75) - 0.5) * 0.95 + (noise(x * 260, y * 260, z * 260) - 0.5) * 0.22 - 0.31;
      if (w > 0.04) {
        if (r > 0) c = rustColour(r, x, y, z);
        else if (r > -0.025) c = mix(c, [190, 196, 190], 0.6);
        else if (r > -0.16) c = mix(c, RUSTM, smooth(-0.16, -0.025, r) * 0.4);
      }
      // worn through to bare steel along the edges
      for (const cu of corners) if (Math.abs(u - cu) < 0.0032 && noise(x * 90, y * 90, z * 90) > 0.5 && r < 0) c = mix(BARE, DIRT, noise(z * 700, x * 700, 1) * 0.5);
      if (Math.min(Math.abs(v - V[4]), Math.abs(v - V[5])) < 0.0028 && noise(x * 70, y * 70, 5) > 0.45 && r < 0) c = mix(BARE, DIRT, noise(x * 600, y * 600, 2) * 0.5);
      const n = (hash(px, py, 1) - 0.5) * 24 + (noise(px / 2.2, py / 2.2, 3) - 0.5) * 18;
      const o = (py * S + px) * 4;
      img.data[o] = c[0] + n; img.data[o + 1] = c[1] + n; img.data[o + 2] = c[2] + n; img.data[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
}

function line(x0, y0, x1, y1, w, col) {
  g.strokeStyle = col; g.lineWidth = w; g.lineCap = "round";
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
}
function dab(x, y, r, col) { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
// a streak that fades out, wider at the top
function run(x0, y0, x1, y1, w, a, col = [92, 52, 28]) {
  const n = 14, wob = rr(0, 6);
  const L = Math.hypot(x1 - x0, y1 - y0) || 1, ox = -(y1 - y0) / L, oy = (x1 - x0) / L;
  let lx = x0, ly = y0;
  for (let i = 1; i <= n; i++) {
    const t = i / n, j = Math.sin(wob + t * 5) * 0.9;
    const x = x0 + (x1 - x0) * t + ox * j, y = y0 + (y1 - y0) * t + oy * j;
    line(lx, ly, x, y, w * (1 - t * 0.65), rgb(col, a * (1 - t * 0.85)));
    lx = x; ly = y;
  }
}

g.save(); g.beginPath(); g.rect(0, 0, S, CASE_H); g.clip();
// vents: slots with a lit lower lip, on both sides
for (const s of [1, -1]) {
  for (let z = VENT.z0 + 0.006; z < VENT.z1; z += 0.0135) {
    const [a, py] = casePx(uSide(s, VENT.y0), vOfZ(z));
    const [b] = casePx(uSide(s, VENT.y1), vOfZ(z));
    line(a, py, b, py, 9, "rgba(74,44,28,0.75)");
    line(a, py - 3.4, b, py - 3.4, 2, "rgba(196,206,206,0.55)");
    line(a, py, b, py, 4.6, "#141716");
    for (let k = 0; k < 10; k++) dab(a + (b - a) * rnd(), py + rr(-6, 6), rr(1, 2.6), rgb(rnd() < 0.3 ? RUSTO : RUSTD, rr(0.3, 0.7)));
    for (let k = 0; k < 2; k++) {
      const y0 = VENT.y0 + rr(-0.003, 0.004);
      const [c0, r0] = casePx(uSide(s, y0), vOfZ(z + rr(-0.003, 0.003)));
      const [c1] = casePx(uSide(s, y0 - rr(0.012, 0.033)), 0);
      run(c0, r0, c1, r0, rr(1.6, 4), rr(0.5, 0.85));
    }
  }
  // screws, the handle pivot, and drips from the top edge
  for (const q of SCREWS) if (q[0] === s) {
    const [x, y] = casePx(uSide(s, q[2]), vOfZ(q[1]));
    const [x1] = casePx(uSide(s, q[2] - rr(0.02, 0.045)), 0);
    run(x, y, x1, y, 4, 0.7);
    dab(x, y, 5.5, "#4a3120"); dab(x, y, 3.6, "#77736a"); line(x - 2.5, y - 2, x + 2.5, y + 2, 1.5, "#1d1813");
  }
  for (let k = 0; k < 16; k++) {
    const z = rr(-0.05, 0.04), y0 = rr(0.07, 0.085);
    const [c0, r0] = casePx(uSide(s, y0), vOfZ(z));
    const [c1] = casePx(uSide(s, y0 - rr(0.02, 0.055)), 0);
    if (Math.abs(z - 0.0) < 0.025) run(c0, r0, c1, r0, rr(1, 3), rr(0.4, 0.75));
  }
  for (let k = 0; k < 34; k++) {
    const z = rr(-0.19, 0.19), y0 = rr(0.128, 0.142);
    const [c0, r0] = casePx(uSide(s, y0), vOfZ(z));
    const [c1] = casePx(uSide(s, y0 - rr(0.015, 0.08)), 0);
    run(c0, r0, c1, r0, rr(0.8, 2.6), rr(0.25, 0.65), rnd() < 0.3 ? [46, 42, 34] : [98, 58, 32]);
    dab(c0, r0, rr(1.5, 3), rgb(RUSTD, 0.8));
  }
  // two long seams pressed into the side
  for (const y of [0.031, 0.127]) {
    const [x] = casePx(uSide(s, y), 0);
    line(x, casePx(0, V[1])[1], x, casePx(0, V[2])[1], 2.4, "rgba(30,34,36,0.6)");
    line(x + s * 2.4, casePx(0, V[1])[1], x + s * 2.4, casePx(0, V[2])[1], 1.4, "rgba(200,210,214,0.35)");
  }
}
// the folds the knock left on the frame
{
  const v = (z) => V[4] - (0.195 - z) / 0.035 * (V[4] - V[3]);
  for (const [a, b] of [[[uTop(-0.114), v(0.192)], [uSide(-1, 0.134), v(0.172)]], [[uTop(-0.130), v(0.170)], [uSide(-1, 0.112), v(0.188)]]]) {
    const [x0, y0] = casePx(...a), [x1, y1] = casePx(...b);
    const mx = (x0 + x1) / 2 + 5, my = (y0 + y1) / 2 - 3;
    for (const [dy, w, c] of [[3, 3.5, "rgba(34,28,22,0.6)"], [0, 1.6, "rgba(196,204,200,0.45)"]]) { line(x0, y0 + dy, mx, my + dy, w, c); line(mx, my + dy, x1, y1 + dy, w * 0.7, c); }
  }
}
// vents in the top, toward the back
for (let i = 0; i < 9; i++) {
  const z = -0.150 + i * 0.012;
  const [a, py] = casePx(uTop(-0.02), vOfZ(z)), [b] = casePx(uTop(0.11), vOfZ(z));
  line(a, py, b, py, 8, "rgba(80,48,30,0.55)");
  line(a, py + 3.2, b, py + 3.2, 1.8, "rgba(206,214,212,0.55)");
  line(a, py, b, py, 4, "#171918");
  for (let k = 0; k < 9; k++) dab(a + (b - a) * rnd(), py + rr(-5, 5), rr(1, 2.4), rgb(rnd() < 0.3 ? RUSTO : RUSTD, rr(0.3, 0.7)));
}
// a torn, bleached school label on the top, read from the front
{
  const [cx, cy] = casePx(uTop(-0.055), vOfZ(0.092));
  g.save(); g.translate(cx, cy); g.scale(-1, 1); g.rotate(0.06);
  g.fillStyle = "rgba(40,32,20,0.45)"; g.fillRect(-55, -26, 114, 58);
  g.fillStyle = "#c6b98f";
  g.beginPath(); g.moveTo(-56, -28); g.lineTo(34, -29); g.lineTo(44, -19); g.lineTo(58, -22); g.lineTo(55, 10); g.lineTo(47, 14); g.lineTo(56, 28); g.lineTo(-20, 29); g.lineTo(-28, 24); g.lineTo(-55, 28); g.closePath(); g.fill();
  g.fillStyle = "#7d3b30"; g.fillRect(-52, -24, 84, 5);
  g.fillStyle = "#2c2a26"; g.font = "bold 15px sans-serif"; g.textAlign = "center";
  g.fillText("SCIENCE DEPT", -4, -3);
  g.font = "bold 20px monospace"; g.fillText("No. 14", -2, 20);
  for (let i = 0; i < 260; i++) dab(rr(-56, 56), rr(-28, 28), rr(0.6, 2.6), rgb(rnd() < 0.55 ? [204, 195, 160] : [112, 90, 54], rr(0.3, 0.75)));
  g.restore();
}
// water rings on the top
for (let k = 0; k < 7; k++) {
  const [cx, cy] = casePx(uTop(rr(-0.12, 0.12)), vOfZ(rr(-0.17, 0.13))), R = rr(10, 30);
  for (let i = 0; i < 90; i++) { const a = rr(0, 6.28); if (Math.sin(a * 2 + k) > -0.4) dab(cx + Math.cos(a) * R * rr(0.9, 1.08), cy + Math.sin(a) * R * 0.8 * rr(0.9, 1.08), rr(0.8, 2.2), "rgba(72,60,38,0.3)"); }
}
// scratches, most of them low and at the corners
for (let k = 0; k < 420; k++) {
  let u = k < 240 ? (rnd() < 0.5 ? 1 : -1) * rr(0.11, 0.2) : rr(0, PER);
  u = (u + PER) % PER;
  const [x, y] = casePx(u, rr(0, VT));
  const a = rr(-0.5, 0.5) + (rnd() < 0.3 ? 1.57 : 1.57 * 0), l = rr(3, 22);
  line(x, y, x + Math.sin(a) * l * 0.5, y + Math.cos(a) * l, rr(0.6, 1.4), rnd() < 0.7 ? `rgba(198,206,206,${rr(0.3, 0.75)})` : `rgba(40,32,26,${rr(0.3, 0.7)})`);
}
g.restore();

// ---- front panel ----
const PY = 440, K = S / 0.3, YTOP = 0.145;
const P = (x, y) => [(x + 0.15) * K, PY + (YTOP - y) * K];
const SCR = { x: -0.082, y: 0.078, w: 0.099, h: 0.079 };
const KNOBS = [
  { x: 0.006, y: 0.116, r: 0.0095, name: "INTENSITY", a: 0.7 },
  { x: 0.006, y: 0.087, r: 0.0095, name: "FOCUS", gone: true },
  { x: 0.006, y: 0.058, r: 0.0095, name: "ILLUM", a: -2.2 },
  { x: 0.057, y: 0.103, r: 0.0180, name: "VOLTS / DIV", a: -0.9, big: true },
  { x: 0.057, y: 0.063, r: 0.0095, name: "Y SHIFT", a: 0.25 },
  { x: 0.116, y: 0.103, r: 0.0180, name: "TIME / DIV", a: 1.9, big: true },
  { x: 0.098, y: 0.063, r: 0.0095, name: "X SHIFT", a: -0.4 },
  { x: 0.134, y: 0.063, r: 0.0095, name: "LEVEL", gone: true },
];
const BNC = [{ x: 0.057, y: 0.0365, name: "INPUT" }, { x: 0.116, y: 0.0365, name: "EXT TRIG" }];
const TOGGLE = { x: 0.006, y: 0.035 };
{
  const H = 430;
  const img = g.createImageData(S, H);
  for (let py = 0; py < H; py++) for (let px = 0; px < S; px++) {
    const x = px / K - 0.15, y = YTOP - py / K;
    let c = [176, 174, 158];
    c = mix(c, [196, 190, 164], smooth(0.08, 0.14, y));
    c = mix(c, [128, 120, 98], smooth(0.07, 0.022, y) * 0.75);
    c = mix(c, [164, 138, 88], smooth(0.5, 0.78, fbm(x * 30, y * 30, 4)) * 0.55);
    c = mix(c, DIRT, smooth(0.55, 0.82, fbm(x * 55, y * 55, 8)) * 0.45);
    const edge = Math.min(0.15 - Math.abs(x), y - 0.023, 0.141 - y);
    c = mix(c, DIRT, clamp(Math.exp(-Math.max(edge, 0) / 0.006) * (0.55 + noise(x * 120, y * 120, 2) * 0.55)));
    let w = Math.max(Math.exp(-Math.max(edge, 0) / 0.0035) * 0.4, smooth(0.033, 0.022, y) * 0.4);
    for (const q of [[-0.143, 0.030], [0.143, 0.030], [-0.01, 0.133], [0.0, 0.028], [0.143, 0.09]]) w = Math.max(w, 0.5 * Math.exp(-Math.hypot(x - q[0], y - q[1]) / 0.006));
    const r = w + (fbm(x * 90, y * 90, 17) - 0.5) * 0.9 + (noise(x * 300, y * 300, 1) - 0.5) * 0.2 - 0.32;
    if (w > 0.04) {
      if (r > 0) c = rustColour(r, x, y, 0.5);
      else if (r > -0.025) c = mix(c, [218, 214, 196], 0.6);
      else if (r > -0.14) c = mix(c, RUSTM, smooth(-0.14, -0.025, r) * 0.35);
    }
    const n = (hash(px, py, 9) - 0.5) * 24 + (noise(px / 2.5, py / 2.5, 7) - 0.5) * 16;
    const o = (py * S + px) * 4;
    img.data[o] = c[0] + n; img.data[o + 1] = c[1] + n; img.data[o + 2] = c[2] + n; img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, PY);
}
g.save(); g.beginPath(); g.rect(0, PY, S, 430); g.clip();
g.textAlign = "center"; g.textBaseline = "middle";
function word(t, x, y, size, col = "#1f211f") {
  const [px, py] = P(x, y);
  g.fillStyle = col; g.font = `bold ${size}px "Arial Narrow", Arial, sans-serif`; g.fillText(t, px, py);
}
// a blue-grey group box behind the two amplifier and time columns
for (const [x0, x1] of [[0.031, 0.082], [0.085, 0.146]]) {
  const [a, b] = P(x0, 0.137), [c, d] = P(x1, 0.025);
  g.strokeStyle = "rgba(52,70,88,0.85)"; g.lineWidth = 4; g.strokeRect(a, b, c - a, d - b);
}
for (const k of KNOBS) {
  const [px, py] = P(k.x, k.y), R = k.r * K;
  // grime ringed round every fitting
  for (let i = 0; i < 140; i++) { const a = rr(0, 6.28), d = R * rr(0.95, 1.3); dab(px + Math.cos(a) * d, py + Math.sin(a) * d + 3, rr(1, 3.5), "rgba(58,46,28,0.2)"); }
  const n = k.big ? 17 : 7;
  for (let i = 0; i < n; i++) {
    const a = Math.PI * (0.75 + 1.5 * i / (n - 1));
    line(px + Math.cos(a) * R * 1.14, py + Math.sin(a) * R * 1.14, px + Math.cos(a) * R * 1.3, py + Math.sin(a) * R * 1.3, 2.2, "#232422");
    if (k.big && i % 4 === 0) { g.fillStyle = "#232422"; g.font = "bold 13px Arial"; g.fillText([".1", ".5", "2", "10", "50"][i / 4], px + Math.cos(a) * R * 1.52, py + Math.sin(a) * R * 1.52); }
  }
  if (k.gone) {
    // where the knob was: paint that never faded, and the nut
    dab(px, py, R * 1.02, "rgba(208,208,196,0.85)");
    g.strokeStyle = "rgba(70,52,32,0.75)"; g.lineWidth = 3; g.beginPath(); g.arc(px, py, R * 1.02, 0, 7); g.stroke();
    dab(px, py, R * 0.55, "#5a3a22"); dab(px, py, R * 0.42, "#6f685c"); dab(px, py, R * 0.24, "#221c16");
    run(px, py + R * 0.4, px + 2, py + R * 2.2, 6, 0.75);
  }
  word(k.name, k.x, k.y - k.r - (k.big ? 0.0022 : 0.0048), k.big ? 22 : 19);
}
for (const b of BNC) {
  const [px, py] = P(b.x, b.y);
  dab(px, py, 30, "rgba(62,46,26,0.6)"); run(px - 8, py + 20, px - 9, py + 55, 5, 0.7);
  word(b.name, b.x + (b.x < 0.08 ? 0.0175 : 0.022), b.y - 0.001, 15);
}
word("POWER", TOGGLE.x, 0.0262, 16);
{ const [px, py] = P(TOGGLE.x + 0.016, TOGGLE.y + 0.004); dab(px, py, 12, "#2c241c"); dab(px, py, 8, "#7c2f22"); dab(px - 2, py - 3, 2.5, "#d98e70"); }
word("HALVEX", 0.052, 0.1325, 27, "#7a2c24");
word("H-214  OSCILLOSCOPE", 0.114, 0.1325, 18);
// screws at the panel's corners
for (const q of [[-0.143, 0.029], [0.143, 0.029], [-0.012, 0.134], [0.143, 0.09], [-0.012, 0.029]]) {
  const [px, py] = P(q[0], q[1]);
  run(px, py, px + rr(-3, 3), py + rr(30, 75), 6, 0.75);
  dab(px, py, 11, "rgba(52,30,18,0.85)"); dab(px, py, 7, "#8a857a"); line(px - 5, py - 3, px + 5, py + 3, 3, "#2a231c");
}
for (let k = 0; k < 55; k++) { const x = rr(0, S), y = PY + rr(0, 60); run(x, y, x + rr(-3, 3), y + rr(25, 130), rr(1.2, 4), rr(0.2, 0.55), rnd() < 0.4 ? [78, 66, 44] : [108, 66, 34]); }
// print chipped all through
for (let k = 0; k < 900; k++) { const x = rr(330, S), y = PY + rr(0, 420); dab(x, y, rr(0.6, 2.1), rgb(y > PY + 250 ? [146, 138, 114] : [184, 180, 160], rr(0.45, 0.9))); }
for (let k = 0; k < 160; k++) {
  const x = rr(0, S), y = PY + (rnd() < 0.6 ? rr(280, 425) : rr(0, 420)), a = rr(-0.6, 0.6), l = rr(4, 30);
  line(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, rr(0.7, 1.6), rnd() < 0.55 ? "rgba(226,224,208,0.7)" : "rgba(60,50,36,0.6)");
}

// the screen: dull green glass, graticule, a burnt-in trace, dust, a crack
{
  const [x0, y0] = P(SCR.x - SCR.w / 2 - 0.002, SCR.y + SCR.h / 2 + 0.002);
  const [x1, y1] = P(SCR.x + SCR.w / 2 + 0.002, SCR.y - SCR.h / 2 - 0.002);
  const w = x1 - x0, h = y1 - y0, cx = x0 + w / 2, cy = y0 + h / 2;
  g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip();
  const gr = g.createRadialGradient(cx - w * 0.1, cy - h * 0.12, 10, cx, cy, w * 0.68);
  gr.addColorStop(0, "#56895a"); gr.addColorStop(0.55, "#376444"); gr.addColorStop(1, "#14291f");
  g.fillStyle = gr; g.fillRect(x0, y0, w, h);
  for (let k = 0; k < 500; k++) dab(x0 + rnd() * w, y0 + rnd() * h, rr(3, 12), rnd() < 0.5 ? "rgba(12,34,22,0.09)" : "rgba(116,150,100,0.07)");
  const d = w / 10.6;
  for (let i = -5; i <= 5; i++) line(cx + i * d, cy - d * 4, cx + i * d, cy + d * 4, i ? 1.6 : 2.8, "rgba(172,204,158,0.4)");
  for (let i = -4; i <= 4; i++) line(cx - d * 5, cy + i * d, cx + d * 5, cy + i * d, i ? 1.6 : 2.8, "rgba(172,204,158,0.4)");
  for (let i = -25; i <= 25; i++) { line(cx + i * d / 5, cy - 4, cx + i * d / 5, cy + 4, 1.2, "rgba(190,218,170,0.5)"); if (Math.abs(i) <= 20) line(cx - 4, cy + i * d / 5, cx + 4, cy + i * d / 5, 1.2, "rgba(190,218,170,0.5)"); }
  for (const [lw, al] of [[11, 0.08], [3.5, 0.3]]) {
    g.strokeStyle = `rgba(176,232,150,${al})`; g.lineWidth = lw; g.beginPath();
    for (let i = 0; i <= 90; i++) { const x = cx - d * 5 + d * 10 * i / 90, y = cy + Math.sin(i / 90 * Math.PI * 5) * d * 1.7; i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
  }
  // dust settled low, and a finger wipe through it
  for (let k = 0; k < 2600; k++) { const t = 1 - Math.pow(rnd(), 2.4); dab(x0 + rnd() * w, y0 + t * h, rr(0.6, 2.2), rgb(DUST, rr(0.12, 0.45))); }
  for (let k = 0; k < 500; k++) { const e = rnd(), t = rnd(); dab(e < 0.5 ? x0 + Math.pow(rnd(), 3) * 40 : x1 - Math.pow(rnd(), 3) * 40, y0 + t * h, rr(1, 5), "rgba(92,80,52,0.22)"); }
  for (let k = 0; k < 4; k++) { g.strokeStyle = "rgba(20,44,30,0.3)"; g.lineWidth = 9; g.beginPath(); g.moveTo(x0 + w * 0.12, y0 + h * (0.78 + k * 0.04)); g.quadraticCurveTo(x0 + w * 0.3, y0 + h * (0.6 + k * 0.045), x0 + w * 0.52, y0 + h * (0.72 + k * 0.05)); g.stroke(); }
  // the crack: from a knock toward the top right, branching to the edges
  const hx = x0 + w * 0.68, hy = y0 + h * 0.31;
  const crack = (x, y, a, len, wid, branch) => {
    for (let s = 0; s < len; s += 16) {
      a += rr(-0.32, 0.32);
      const nx = x + Math.cos(a) * 17, ny = y + Math.sin(a) * 17, t = 1 - s / len * 0.6;
      line(x + 1.8, y + 1.8, nx + 1.8, ny + 1.8, wid * t, "rgba(5,16,10,0.85)");
      line(x, y, nx, ny, wid * t, "rgba(222,240,224,0.9)");
      if (branch && rnd() < 0.12) crack(nx, ny, a + (rnd() < 0.5 ? 1 : -1) * rr(0.6, 1.1), rr(30, 80), wid * 0.6, false);
      x = nx; y = ny;
    }
  };
  for (const [a, l] of [[2.55, 320], [1.75, 260], [-0.35, 130], [-1.9, 120], [0.95, 160]]) crack(hx, hy, a, l, 3.4, true);
  // rings of short breaks round the knock, and the shards it left
  for (const [rad, from, to] of [[30, 0, 6.28], [62, 0.6, 3.6], [98, 1.6, 2.9]]) {
    let lx, ly;
    for (let a = from; a <= to; a += 0.55) {
      const q = rad * rr(0.8, 1.2), x = hx + Math.cos(a) * q, y = hy + Math.sin(a) * q;
      if (lx !== undefined) { line(lx + 1.5, ly + 1.5, x + 1.5, y + 1.5, 2.2, "rgba(5,16,10,0.8)"); line(lx, ly, x, y, 2, "rgba(214,234,218,0.8)"); }
      lx = x; ly = y;
    }
  }
  const shard = (col, pts) => { g.fillStyle = col; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(hx + x, hy + y) : g.moveTo(hx + x, hy + y)); g.closePath(); g.fill(); };
  shard("rgba(210,232,216,0.45)", [[0, 0], [-32, 12], [-19, 28]]);
  shard("rgba(210,232,216,0.3)", [[0, 0], [26, -12], [31, 8]]);
  shard("#08130d", [[-11, -5], [2, -13], [12, -2], [6, 11], [-7, 8]]);
  for (let k = 0; k < 40; k++) { const a = rr(0, 6.28), r = rr(0, 13); line(hx, hy, hx + Math.cos(a) * r, hy + Math.sin(a) * r, 1.4, "rgba(216,236,218,0.7)"); }
  g.restore();
}
g.restore();

// ---- small parts: regions [x, y, w, h] ----
const R = {
  back: [0, 870, 330, 154], plastic: [332, 872, 290, 66], cap: [626, 872, 66, 66],
  metal: [696, 872, 150, 66], bnc: [850, 872, 66, 66], rubber: [332, 942, 290, 80],
  steel: [626, 942, 220, 80], bezel: [850, 942, 172, 80],
};
function patch([x, y, w, h], base, spots, specks = 1) {
  g.save(); g.beginPath(); g.rect(x - 2, y - 2, w + 4, h + 4); g.clip();
  g.fillStyle = rgb(base); g.fillRect(x - 2, y - 2, w + 4, h + 4);
  for (const [col, n, r0, r1, a] of spots) for (let i = 0; i < n; i++) dab(x + rnd() * w, y + rnd() * h, rr(r0, r1), rgb(col, a));
  for (let i = 0; i < w * h * 0.22 * specks; i++) { g.fillStyle = rnd() < 0.5 ? "rgba(0,0,0,0.2)" : "rgba(255,255,255,0.13)"; g.fillRect(x + rnd() * w, y + rnd() * h, rr(1, 2.5), rr(1, 2.5)); }
  g.restore();
}
// knob plastic: chalky charcoal, ribbed, dust caught in the grooves
patch(R.plastic, [50, 49, 47], [[[118, 112, 100], 130, 2, 8, 0.2], [[18, 16, 14], 60, 2, 7, 0.35]]);
for (let x = R.plastic[0] + 3; x < R.plastic[0] + R.plastic[2]; x += 9) { line(x, 874, x, 936, 2.6, "rgba(8,8,8,0.55)"); line(x + 3, 874, x + 3, 936, 1.4, "rgba(170,164,150,0.35)"); }
for (let i = 0; i < 160; i++) dab(rr(334, 620), rr(918, 938), rr(1, 3), rgb(DUST, rr(0.2, 0.55)));
// knob cap: tarnished aluminium with a white pointer
patch(R.cap, [142, 140, 130], [[[92, 78, 56], 40, 3, 10, 0.3], [[186, 188, 180], 14, 3, 9, 0.3], [[88, 52, 30], 26, 1, 3, 0.6]]);
for (let r = 8; r < 32; r += 5) { g.strokeStyle = "rgba(60,56,48,0.35)"; g.lineWidth = 1.2; g.beginPath(); g.arc(659, 905, r, 0, 7); g.stroke(); }
g.strokeStyle = "rgba(38,34,30,0.9)"; g.lineWidth = 5; g.beginPath(); g.arc(659, 905, 31, 0, 7); g.stroke();
line(659, 903, 659, 876, 7, "#1c1a17"); line(659, 900, 659, 877, 3, "#e2dcc4");
patch(R.metal, [128, 124, 114], [[[92, 60, 36], 90, 2, 7, 0.4], [[160, 92, 40], 40, 1, 3, 0.6], [[176, 176, 168], 25, 2, 8, 0.3], [[50, 42, 32], 40, 2, 6, 0.4]]);
for (let i = 0; i < 80; i++) { const x = rr(696, 840), y = rr(872, 936); line(x, y, x + rr(-3, 3), y + rr(3, 14), 1, "rgba(210,210,200,0.45)"); }
// BNC face: brass gone brown and green, with its hole and pin
patch(R.bnc, [128, 108, 66], [[[86, 58, 32], 40, 3, 9, 0.55], [[84, 116, 90], 26, 2, 7, 0.55], [[178, 156, 100], 12, 2, 6, 0.45]]);
dab(883, 905, 21, "#3d3020"); dab(883, 905, 16, "#141009"); dab(883, 905, 6, "#9a8450"); dab(883, 905, 2.2, "#1a140c");
// rubber: perished, dull grey, crazed
patch(R.rubber, [47, 45, 42], [[[116, 108, 92], 90, 3, 12, 0.22], [[26, 24, 20], 60, 2, 9, 0.35]]);
for (let i = 0; i < 110; i++) { const x = rr(334, 620), y = rr(944, 1020), a = rr(0, 6.28), l = rr(3, 7); line(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, 1.1, "rgba(14,12,10,0.8)"); line(x + 1.2, y + 1.2, x + Math.cos(a) * l + 1.2, y + Math.sin(a) * l + 1.2, 0.8, "rgba(160,152,134,0.4)"); }
// handle steel: dull, rust freckled
patch(R.steel, [122, 122, 116], [[[88, 56, 34], 80, 3, 10, 0.4], [[60, 36, 22], 100, 1, 4, 0.7], [[164, 92, 40], 70, 0.8, 2.4, 0.7], [[180, 182, 176], 30, 2, 10, 0.3]]);
for (let i = 0; i < 130; i++) { const x = rr(626, 846), y = rr(942, 1022), l = rr(3, 15); line(x, y, x + l, y + rr(-2, 2), 1, rnd() < 0.7 ? "rgba(214,214,206,0.55)" : "rgba(40,34,26,0.6)"); }
patch(R.bezel, [56, 58, 58], [[[126, 116, 96], 110, 2, 9, 0.22], [[88, 56, 34], 30, 1, 4, 0.55], [[22, 20, 18], 40, 2, 7, 0.4]]);
for (let i = 0; i < 26; i++) { const x = rr(850, 1020), y = rr(942, 1022); line(x, y, x + rr(-6, 6), y + rr(-4, 4), 1, "rgba(190,190,180,0.5)"); }
// back face: the same paint, vents, a maker's plate and the cord socket
{
  const [x, y, w, h] = R.back;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  patch(R.back, BLUE, [[[60, 68, 72], 140, 3, 14, 0.2], [[146, 160, 164], 60, 4, 14, 0.2], [DIRT, 90, 2, 9, 0.3]]);
  const img = g.getImageData(x, y, w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const X = i / w * 0.29, Y = j / h * 0.12;
    const low = smooth(0.6, 1, j / h);
    let wt = Math.max(0.47 * Math.exp(-Math.min(i, w - i, j) / 9), 0.56 * low * (0.4 + 0.8 * noise(X * 28, 4, 2)));
    const r = wt + (fbm(X * 75, Y * 75, 41) - 0.5) * 0.95 + (noise(X * 260, Y * 260, 3) - 0.5) * 0.22 - 0.31;
    const o = (j * w + i) * 4;
    let c = mix([img.data[o], img.data[o + 1], img.data[o + 2]], DIRT, low * 0.45);
    if (wt > 0.04) {
      if (r > 0) c = rustColour(r, X, Y, 0.2);
      else if (r > -0.025) c = mix(c, [190, 196, 190], 0.6);
      else if (r > -0.16) c = mix(c, RUSTM, smooth(-0.16, -0.025, r) * 0.4);
    }
    img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2];
  }
  g.putImageData(img, x, y);
  for (let k = 0; k < 26; k++) { const rx = rr(0, w); run(rx, y + rr(2, 8), rx + rr(-3, 3), y + rr(25, 110), rr(1, 3), rr(0.3, 0.65)); }
  for (let i = 0; i < 7; i++) { const vx = 36 + i * 17; line(vx, y + 32, vx, y + 100, 9, "rgba(84,48,28,0.6)"); line(vx, y + 32, vx, y + 100, 5, "#151716"); run(vx, y + 102, vx + rr(-3, 3), y + rr(125, 154), 4, 0.75); }
  g.fillStyle = "#b4ab8c"; g.fillRect(180, y + 30, 112, 52);
  g.fillStyle = "#2b2a25"; g.textAlign = "center"; g.font = "bold 14px Arial"; g.fillText("HALVEX H-214", 236, y + 45); g.font = "bold 10px Arial"; g.fillText("220 V  50 Hz  45 W", 236, y + 61); g.fillText("SER. 03187", 236, y + 74);
  for (let i = 0; i < 160; i++) dab(rr(180, 292), y + rr(30, 82), rr(0.6, 2.4), rgb(rnd() < 0.5 ? [150, 140, 112] : RUSTM, rr(0.4, 0.8)));
  g.fillStyle = "#191a18"; g.fillRect(230, y + 100, 46, 28); dab(242, y + 114, 4, "#8b7a4a"); dab(264, y + 114, 4, "#8b7a4a");
  dab(196, y + 114, 13, "#2b2a27"); line(188, y + 114, 204, y + 114, 3, "#77746a");
  for (let i = 0; i < 50; i++) { const sx = rr(0, w), sy = y + rr(0, h); line(sx, sy, sx + rr(-14, 14), sy + rr(-6, 6), 1, "rgba(200,208,208,0.55)"); }
  g.restore();
}

// ---------------- geometry ----------------
const groups = { paint: [[], []], glass: [[], []], metal: [[], []] };
function tri(m, a, b, c, ta, tb, tc) {
  groups[m][0].push(...a, ...b, ...c);
  for (const t of [ta, tb, tc]) groups[m][1].push(t[0] / S, 1 - t[1] / S);
}
const quad = (m, a, b, c, d, ta, tb, tc, td) => { tri(m, a, b, c, ta, tb, tc); tri(m, a, c, d, ta, tc, td); };
const inRegion = ([x, y, w, h], u, v) => [x + u * w, y + v * h];
const panelUV = (p) => P(p[0], p[1]);

// the body: one loft from the back face round to the recessed front panel
const DC = [-0.165, 0.156, 0.192];
function dent(p, f = 1) {
  const d = Math.hypot(p[0] - DC[0], p[1] - DC[1], (p[2] - DC[2]) * 0.75);
  if (d > 0.046) return p;
  const k = Math.pow(1 - d / 0.046, 0.55) * f;
  return [p[0] + 0.025 * k, p[1] - 0.031 * k, p[2] - 0.009 * k];
}
{
  const give = [1, 1, 1, 1, 1, 0.96, 0.8, 0.66];
  const pts = SECTIONS.map((s, i) => s.r.map(([x, y]) => dent([x, y, s.z], give[i])));
  const n = pts[0].length;
  for (let i = 0; i < SECTIONS.length - 1; i++) for (let k = 0; k < n; k++) {
    const j = (k + 1) % n;
    const u0 = U[k], u1 = U[k + 1];
    quad("paint", pts[i][k], pts[i][j], pts[i + 1][j], pts[i + 1][k], casePx(u0, V[i]), casePx(u1, V[i]), casePx(u1, V[i + 1]), casePx(u0, V[i + 1]));
  }
  // front panel
  const last = SECTIONS[SECTIONS.length - 1], f = pts[pts.length - 1];
  const mid = [0, 0.082, last.z];
  for (let k = 0; k < n; k++) {
    const j = (k + 1) % n;
    tri("paint", mid, f[k], f[j], panelUV(mid), panelUV(last.r[k]), panelUV(last.r[j]));
  }
  // back face
  const bs = SECTIONS[0], b = pts[0], bm = [0, 0.08, bs.z];
  const bUV = (p) => inRegion(R.back, 0.5 - p[0] / 0.29, (0.139 - p[1]) / 0.117);
  for (let k = 0; k < n; k++) {
    const j = (k + 1) % n;
    tri("paint", bm, b[j], b[k], bUV(bm), bUV(bs.r[j]), bUV(bs.r[k]));
  }
}

// a turned part along any axis: profile is [radius, distance] from the origin
function turned(m, origin, axis, n, profile, region, cap, capRegion, spin = 0) {
  const a = new THREE.Vector3(...axis).normalize();
  const e1 = new THREE.Vector3(0, 1, 0);
  if (Math.abs(a.y) > 0.9) e1.set(0, 0, 1);
  const x = new THREE.Vector3().crossVectors(e1, a).normalize();
  const y = new THREE.Vector3().crossVectors(a, x);
  const pt = (r, d, i) => {
    const t = i / n * Math.PI * 2;
    return new THREE.Vector3(...origin).addScaledVector(a, d).addScaledVector(x, Math.cos(t) * r).addScaledVector(y, Math.sin(t) * r).toArray();
  };
  let len = 0; const L = [0];
  for (let i = 1; i < profile.length; i++) L.push(len += Math.hypot(profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1]));
  for (let s = 0; s < profile.length - 1; s++) for (let i = 0; i < n; i++) {
    const [r0, d0] = profile[s], [r1, d1] = profile[s + 1];
    quad(m, pt(r0, d0, i), pt(r0, d0, i + 1), pt(r1, d1, i + 1), pt(r1, d1, i),
      inRegion(region, i / n, L[s] / len), inRegion(region, (i + 1) / n, L[s] / len), inRegion(region, (i + 1) / n, L[s + 1] / len), inRegion(region, i / n, L[s + 1] / len));
  }
  if (cap) {
    const [r, d] = profile[profile.length - 1];
    const uv = (i) => { const t = i / n * Math.PI * 2 - spin; return inRegion(capRegion, 0.5 + Math.cos(t) * 0.48, 0.5 - Math.sin(t) * 0.48); };
    for (let i = 1; i < n - 1; i++) tri(m, pt(r, d, 0), pt(r, d, i), pt(r, d, i + 1), uv(0), uv(i), uv(i + 1));
  }
}

// knobs, and the two bare shafts
const PZ = 0.188;
for (const k of KNOBS) {
  const o = [k.x, k.y, PZ];
  if (k.gone) {
    const bend = k.name === "LEVEL" ? [0.16, -0.22, 1] : [0, 0, 1];
    turned("metal", o, [0, 0, 1], 6, [[0.0058, 0], [0.0054, 0.0035]], R.metal, true, R.metal);
    turned("metal", [k.x, k.y, PZ + 0.0035], bend, 6, [[0.0031, 0], [0.0029, 0.0155]], R.metal, true, R.metal);
  } else if (k.big) {
    turned("paint", o, [0, 0, 1], 10, [[k.r, 0], [k.r * 0.95, 0.007], [k.r * 0.66, 0.008], [k.r * 0.58, 0.027]], R.plastic, true, R.cap, k.a);
  } else {
    turned("paint", o, [0, 0, 1], 8, [[k.r, 0], [k.r * 0.93, 0.005], [k.r * 0.72, 0.019]], R.plastic, true, R.cap, k.a);
  }
}
for (const b of BNC) turned("metal", [b.x, b.y, PZ], [0, 0, 1], 8, [[0.0085, 0], [0.0068, 0.015]], R.metal, true, R.bnc);
turned("metal", [TOGGLE.x, TOGGLE.y, PZ], [0, 0, 1], 6, [[0.0062, 0], [0.0055, 0.0045]], R.metal, true, R.metal);
turned("metal", [TOGGLE.x, TOGGLE.y, PZ + 0.003], [0, -0.55, 0.83], 5, [[0.0022, 0], [0.0034, 0.021]], R.metal, true, R.metal);

// the screen's surround, standing off the panel, and the curved glass in it
{
  const oct = (w, h, c) => [[w - c, -h], [w, -h + c], [w, h - c], [w - c, h], [-w + c, h], [-w, h - c], [-w, -h + c], [-w + c, -h]];
  const loops = [
    [oct(SCR.w / 2 + 0.010, SCR.h / 2 + 0.010, 0.010), PZ - 0.001],
    [oct(SCR.w / 2 + 0.0075, SCR.h / 2 + 0.0075, 0.009), 0.199],
    [oct(SCR.w / 2 + 0.001, SCR.h / 2 + 0.001, 0.006), 0.199],
    [oct(SCR.w / 2 - 0.0025, SCR.h / 2 - 0.0025, 0.006), 0.1895],
  ].map(([p, z]) => p.map(([x, y]) => [SCR.x + x, SCR.y + y, z]));
  for (let s = 0; s < 3; s++) for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    quad("paint", loops[s][i], loops[s][j], loops[s + 1][j], loops[s + 1][i],
      inRegion(R.bezel, 0, s / 3), inRegion(R.bezel, i % 2 ? 1 : 0.14, s / 3), inRegion(R.bezel, i % 2 ? 1 : 0.14, (s + 1) / 3), inRegion(R.bezel, 0, (s + 1) / 3));
  }
  const e = loops[3], c = [SCR.x, SCR.y, 0.1945];
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    tri("glass", c, e[i], e[j], panelUV(c), panelUV(e[i]), panelUV(e[j]));
  }
}

// the carrying handle: one strap bent over the top, swelling into its grip
{
  const path = [
    [-0.1600, 0.088, 0.0045, 0.012], [-0.1600, 0.147, 0.0045, 0.012], [-0.1475, 0.1615, 0.0045, 0.012],
    [-0.082, 0.1625, 0.0045, 0.012], [-0.072, 0.1625, 0.0080, 0.0145], [0.072, 0.1622, 0.0080, 0.0145],
    [0.082, 0.1620, 0.0045, 0.012], [0.1440, 0.1600, 0.0045, 0.012], [0.1600, 0.1445, 0.0045, 0.012], [0.1600, 0.088, 0.0045, 0.012],
  ];
  const zAt = (y) => 0.018 - (y - 0.088) * 0.28;
  const loops = path.map(([x, y, t, w], i) => {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty); tx /= l; ty /= l;
    // the normal in the x-y plane, pointing out of the bend
    const nx = -ty, ny = tx;
    return [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([p, q]) => [x + nx * p * t, y + ny * p * t, zAt(y) + q * w]);
  });
  for (let s = 0; s < loops.length - 1; s++) {
    const reg = s === 4 ? R.rubber : R.steel;
    const len = Math.hypot(path[s + 1][0] - path[s][0], path[s + 1][1] - path[s][1]);
    const u0 = s === 4 ? 0 : (s % 3) * 0.17, u1 = s === 4 ? 1 : u0 + Math.min(0.66, len / 0.115);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      quad(s === 4 ? "paint" : "metal", loops[s][i], loops[s + 1][i], loops[s + 1][j], loops[s][j],
        inRegion(reg, u0, i / 4), inRegion(reg, u1, i / 4), inRegion(reg, u1, (i + 1) / 4), inRegion(reg, u0, (i + 1) / 4));
    }
  }
}
for (const s of [-1, 1]) turned("metal", [s * 0.152, 0.089, 0.018], [s, 0, 0], 6, [[0.0165, 0], [0.0135, 0.013]], R.steel, true, R.steel);

// rubber feet
for (const [x, z] of [[-0.128, 0.166], [0.128, 0.166], [-0.125, -0.172], [0.125, -0.172]]) turned("paint", [x, 0.017, z], [0, -1, 0], 5, [[0.013, 0], [0.01, 0.017]], R.rubber, true, R.rubber);
// cord posts on the back
for (const x of [-0.112, 0.112]) turned("paint", [x, 0.045, -0.205], [0, 0, -1], 5, [[0.008, 0], [0.011, 0.01]], R.rubber, true, R.rubber);

// ---------------- assemble ----------------
export default function make() {
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const mats = {
    paint: new THREE.MeshStandardMaterial({ map, roughness: 0.68, metalness: 0.12 }),
    glass: new THREE.MeshStandardMaterial({ map, roughness: 0.14, metalness: 0.0 }),
    metal: new THREE.MeshStandardMaterial({ map, roughness: 0.48, metalness: 0.45 }),
  };
  const group = new THREE.Group();
  group.name = "oscilloscope";
  for (const [name, [pos, uv]] of Object.entries(groups)) {
    let geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo = toCreasedNormals(geo, Math.PI / 4.2);
    const mesh = new THREE.Mesh(geo, mats[name]);
    mesh.name = name;
    group.add(mesh);
  }
  return group;
}
