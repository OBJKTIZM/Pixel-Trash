/* Material-based damage: four containers of one size, pressed from above by the same amount, each answering in its own way.
   The responses are shape rules written for this card, not a physics simulation. */
import * as THREE from "three";
import { renderStill } from "../viewer.js";
import { mountCard } from "../lesson.js";
import { TAU, canvas, clamp, fbm, geometry, glassMaterial, grain, mix, normalsFor, num, once, outdoors, random, reshape, shadows, smooth, texture, tri, twoFaced } from "./lib/b10-kit.js";
import { layFlat, scatter, shatter, sitesFor } from "./lib/b10-shards.js";

const W = 0.056, H = 0.15;                                   // half width and height of every container, in metres
// The press: how far it pushes at full force, more on the side nearest the arrow.
const PRESS = 0.5, lean = (x, z) => 1 + 0.32 * ((x + z) / (2 * W));
const FONT = "Arial, Helvetica, sans-serif";

/* ---------- Square tubes: rows of a ring around the box ---------- */
// Points around a rounded square, counterclockwise from above's back: [x, z, normal x, normal z, distance along].
function ringOf(perSide, corner) {
  const out = [], flat = W - corner, arc = corner ? 3 : 0;
  let at = 0;
  for (let s = 0; s < 4; s++) {
    const a = s * Math.PI / 2, nx = Math.sin(a), nz = Math.cos(a), tx = Math.cos(a), tz = -Math.sin(a);
    for (let i = 0; i <= perSide; i++) { const t = mix(-flat, flat, i / perSide); out.push([nx * W + tx * t, nz * W + tz * t, nx, nz, at + (flat * 2 * i) / perSide]); }
    at += flat * 2;
    for (let k = 1; k < arc; k++) { const b = a + (k / arc) * Math.PI / 2; out.push([(nx + tx) * flat + Math.sin(b) * corner, (nz + tz) * flat + Math.cos(b) * corner, Math.sin(b), Math.cos(b), at + (corner * Math.PI / 2) * (k / arc)]); }
    at += corner * Math.PI / 2;
  }
  out.push([...out[0].slice(0, 4), at]);
  return out.map((p) => [...p.slice(0, 4), p[4] / at]);
}
/* Walls as a grid: rows of heights by points around. move(x, y, z, nx, nz, u) gives where a point goes.
   flat: every triangle keeps its own straight face. cap: rows of [scale, height] that close the top. */
function tube(ring, rows, move, { flat = false, caps = [] } = {}) {
  const P = [], T = [], G = [], I = [], n = ring.length, shared = new Map();
  const put = (x, y, z, u, v, key) => { P.push(x, y, z); T.push(u, v); if (!shared.has(key)) shared.set(key, shared.size); G.push(shared.get(key)); return P.length / 3 - 1; };
  rows.forEach((y, j) => ring.forEach(([x, z, nx, nz, u], i) => put(...move(x, y, z, nx, nz, u), u, 0.28 + 0.72 * (y / H), `w${j}:${i % (n - 1)}`)));
  for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i + 1 < n; i++) {
    if (ring[i][0] === ring[i + 1][0] && ring[i][1] === ring[i + 1][1]) continue;
    const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
    (i + j) % 2 && flat ? I.push(a, b, c, b, d, c) : I.push(a, b, d, a, d, c);
  }
  caps.forEach(({ list, key, up }) => {
    const start = P.length / 3;
    list.forEach(([k, y], j) => ring.forEach(([x, z, nx, nz, u], i) => put(...move(x * k, y, z * k, nx, nz, u), 0.14 + (x * k) / W * 0.12 + (up ? 0 : 0.5), 0.14 + (z * k) / W * 0.12, `${key}${j}:${i % (n - 1)}`)));
    for (let j = 0; j + 1 < list.length; j++) for (let i = 0; i + 1 < n; i++) { const a = start + j * n + i, b = a + 1, c = a + n, d = c + 1; up ? I.push(a, b, d, a, d, c) : I.push(a, d, b, a, c, d); }
  });
  let g = geometry(P, T, I);
  if (flat) { g = g.toNonIndexed(); g.computeVertexNormals(); return g; }
  g.setAttribute("normal", new THREE.BufferAttribute(normalsFor(P, I, G), 3));
  return g;
}
const pressed = (f, share = 1) => (x, z) => PRESS * f * share * lean(x, z);      // part of the height that is gone above (x, z)
const strip = (g, at) => { let top = 0; const p = g.attributes.position; for (let i = 0; i < p.count; i++) top = Math.max(top, p.getY(i)); return top; };

/* ---------- Cardboard: straight creases, flat panels ---------- */
const CARD_ROWS = [0, 0.16, 0.42, 0.62, 0.84, 1];
function cardShape(f, flat = true) {
  // Alternate rows go out and in, by the distance that uses up the lost height. Faces take opposite sides at the corners.
  const lost = pressed(f), rnd = random(3, "card"), jig = CARD_ROWS.map(() => [0, 1, 2, 3].map(() => rnd() - 0.5));
  const ring = ringOf(2, 0);
  const move = (x, y, z, nx, nz) => {
    const j = CARD_ROWS.findIndex((r) => Math.abs(r * H - y) < 1e-6), face = Math.round(Math.atan2(nx, nz) / (Math.PI / 2) + 4) % 4, t = y / H, q = lost(x, z);
    const gap = H * 0.22, fold = gap * Math.sqrt(Math.max(0, 1 - (1 - q) ** 2)), mid = Math.abs(x * nz) + Math.abs(z * nx) < 1e-4;
    const way = j > 0 && j < 5 ? (j % 2 ? -1 : 1) * (face % 2 ? -1 : 1) : 0;
    const amount = way * fold * (mid ? 0.75 + jig[j][face] * 0.5 : 0);
    const corner = j > 0 && j < 5 && !mid ? (j % 2 ? -0.42 : 0.2) * fold : 0, sx = Math.sign(x), sz = Math.sign(z);
    const skew = j > 0 && j < 5 ? (0.5 - Math.abs(t - 0.5)) * q * 0.03 * (1 + jig[j][face]) : 0;
    const dy = j > 0 && j < 5 ? jig[j][mid ? face : 0] * 0.028 * smooth(0, 0.3, q) : 0;
    return [x + nx * amount + sx * corner + skew, y * (1 - q) + dy, z + nz * amount + sz * corner - skew * 0.6];
  };
  return tube(ring, CARD_ROWS.map((r) => r * H), move, { flat });
}
// Four lid flaps, hinged on the top edge. They spring open as the tape gives way.
function flaps(f) {
  const lost = pressed(f), P = [], T = [], open = smooth(0.12, 0.75, f), th = 0.0022;
  const corner = (sx, sz) => { const x = sx * W, z = sz * W; return new THREE.Vector3(x, H * (1 - lost(x, z)), z); };
  for (let s = 0; s < 4; s++) {
    const a = s * Math.PI / 2, n = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), t = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)), minor = s % 2;
    const A = corner(Math.sign(n.x - t.x), Math.sign(n.z - t.z)), B = corner(Math.sign(n.x + t.x), Math.sign(n.z + t.z));
    const lift = open * [1.2, 0.5, 1.95, 0.85][s] + (minor ? -0.06 : 0.02), len = W * 0.985, d = n.clone().multiplyScalar(-Math.cos(lift) * len).add(new THREE.Vector3(0, Math.sin(lift) * len, 0));
    const bend = open * 0.02, C = B.clone().add(d).addScaledVector(t, -0.002 - bend * 0.2), D = A.clone().add(d).addScaledVector(t, 0.002 + bend * 0.1);
    if (minor) for (const v of [A, B, C, D]) v.y -= 0.0024;
    const up = new THREE.Vector3().subVectors(B, A).cross(new THREE.Vector3().subVectors(D, A)).normalize().multiplyScalar(th), low = [A, B, C, D].map((v) => v.clone().sub(up));
    const quad = (p, q, r, u, uv) => { for (const [v, w] of [[p, 0], [q, 1], [r, 2], [p, 0], [r, 2], [u, 3]]) { P.push(v.x, v.y, v.z); T.push(...uv[w]); } };
    const x0 = 0.02 + s * 0.06, art = minor ? [[0.02, 0.02], [0.12, 0.02], [0.12, 0.12], [0.02, 0.12]] : s ? [[0.49, 0.235], [0.27, 0.235], [0.27, 0.125], [0.49, 0.125]] : [[0.27, 0.015], [0.49, 0.015], [0.49, 0.125], [0.27, 0.125]];
    quad(A, B, C, D, art);
    quad(low[3], low[2], low[1], low[0], [[x0, 0.02], [x0 + 0.05, 0.02], [x0 + 0.05, 0.1], [x0, 0.1]]);
    for (const [p, q, lp, lq] of [[B, A, low[1], low[0]], [C, B, low[2], low[1]], [D, C, low[3], low[2]], [A, D, low[0], low[3]]]) quad(q, p, lp, lq, [[0.6, 0.02], [0.7, 0.02], [0.7, 0.03], [0.6, 0.03]]);
  }
  const g = geometry(P, T);
  g.computeVertexNormals();
  return g;
}
const cardArt = once(() => {
  const [el, c] = canvas(1024), rnd = random(8, "kraft");
  c.fillStyle = "#b58a58"; c.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 5200; i++) { c.strokeStyle = rnd() > 0.5 ? `rgba(92,62,30,${rnd() * 0.16})` : `rgba(226,192,146,${rnd() * 0.18})`; c.lineWidth = 1; const x = rnd() * 1024, y = rnd() * 1024, a = (rnd() - 0.5) * 1.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12); c.stroke(); }
  for (let x = 0; x < 1024; x += 9) { c.fillStyle = "rgba(80,52,24,.05)"; c.fillRect(x, 0, 4, 737); }      // flutes showing through
  const say = (t, x, y, s) => { c.font = `800 ${s}px ${FONT}`; c.textAlign = "center"; c.fillText(t, x, y); };
  for (let s = 0; s < 4; s++) {
    const x = 128 + s * 256;
    c.fillStyle = "#274b63";
    if (s % 2 === 0) { c.fillRect(x - 100, 250, 200, 5); c.fillRect(x - 100, 440, 200, 5); say("OSTERBY", x, 330, 46); say("SPARE PARTS", x, 376, 25); say("4 x 250", x, 424, 30); }
    else { c.lineWidth = 8; c.strokeStyle = "#274b63"; for (const k of [-46, 46]) { c.beginPath(); c.moveTo(x + k, 430); c.lineTo(x + k, 290); c.moveTo(x + k - 24, 322); c.lineTo(x + k, 286); c.lineTo(x + k + 24, 322); c.stroke(); } c.fillRect(x - 90, 444, 180, 8); say("THIS WAY UP", x, 500, 26); }
  }
  // Flap art, where the two big flaps meet under the tape
  c.fillStyle = "rgba(222,206,170,.75)"; c.fillRect(276, 1024 - 0.15 * 1024, 226, 0.05 * 1024);
  c.fillStyle = "#274b63"; say("OSTERBY", 389, 1024 - 0.045 * 1024, 30);
  c.fillStyle = "#8f6a3e"; c.fillRect(610, 990, 120, 20); for (let x = 612; x < 730; x += 5) { c.fillStyle = "#5c3f20"; c.fillRect(x, 994, 2, 12); }
  return el;
});
// Worn white lines where the panels folded, drawn along the mesh's own edges.
function drawCard(c, f) {
  c.drawImage(cardArt(), 0, 0);
  const k = smooth(0.03, 0.5, f);
  if (!k) return;
  const us = []; for (let i = 0; i <= 8; i++) us.push(i / 8);
  const y = (r) => 1024 * (1 - (0.28 + 0.72 * r));
  const line = (x0, y0, x1, y1, a) => { c.lineCap = "round"; for (const [w, s] of [[9, `rgba(60,36,14,${a * 0.3})`], [3.2, `rgba(238,216,178,${a * 0.85})`]]) { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); } };
  for (let j = 1; j < 5; j++) line(0, y(CARD_ROWS[j]), 1024, y(CARD_ROWS[j]), k);
  for (const u of us) if (u * 8 % 2) line(u * 1024, y(0.16), u * 1024, y(0.84), k * 0.5);
}

/* ---------- Metal: many small sharp ridges that stay ---------- */
const METAL_ROWS = [...Array(19)].map((_, i) => (i / 18) * (H - 0.012));
function metalShape(f) {
  const lost = pressed(f, 0.92), k = TAU / 0.056;
  const move = (x, y, z, nx, nz, u) => {
    const t = y / H, q = lost(x, z) * smooth(0, 0.08, f), s = smooth(0.02, 0.2, t) * (1 - smooth(0.74, 0.93, t)) * smooth(W * 0.5, W * 0.98, Math.max(Math.abs(x), Math.abs(z)));
    const fold = (Math.SQRT2 * Math.sqrt(Math.max(0, 1 - (1 - q) ** 2))) / k;
    const warp = 1.5 * Math.sin(u * TAU * 2 + 0.7) + 1.1 * Math.sin(u * TAU * 3 + 2.2) + (fbm(x * 40, y * 40, z * 40, 2) - 0.5) * 3;
    const ridge = tri((k * y + warp) / TAU) * 0.6 + tri(u * 10 + y * 22) * 0.5 + (fbm(x * 80 + 3, y * 80, z * 80, 3) - 0.5) * 2.3;
    const out = fold * s * (ridge - 0.28), shove = q * 0.02 * Math.sin(Math.PI * t);
    return [x + nx * out + shove, y * (1 - q), z + nz * out - shove];
  };
  return tube(ringOf(9, 0.008), METAL_ROWS, move, { caps: [
    { key: "t", up: true, list: [[1, H - 0.012], [1.028, H - 0.0118], [1.028, H - 0.0015], [1.01, H], [0.9, H], [0.88, H - 0.002], [0.5, H - 0.002], [0, H - 0.002]] },
    { key: "b", up: false, list: [[1, 0], [0, 0.0004]] },
  ] });
}
const metalArt = once(() => {
  const [el, c] = canvas(1024), [orm, o] = canvas(512), rnd = random(4, "tin");
  c.fillStyle = "#b9bbba"; c.fillRect(0, 0, 1024, 1024);
  c.fillStyle = "#7c1f1b"; c.fillRect(0, 56, 1024, 682);
  for (let s = 0; s < 4; s++) {
    const x = 128 + s * 256;
    c.strokeStyle = "#d8ab52"; c.lineWidth = 5; c.strokeRect(x - 104, 84, 208, 620); c.lineWidth = 2; c.strokeRect(x - 94, 94, 188, 600);
    c.fillStyle = "#efe0b8"; c.beginPath(); c.ellipse(x, 330, 82, 128, 0, 0, 7); c.fill(); c.stroke();
    c.fillStyle = "#7c1f1b"; c.textAlign = "center"; c.font = "700 34px Georgia, serif"; c.fillText("QUENBY", x, 300); c.font = "italic 24px Georgia, serif"; c.fillText("black tea", x, 340);
    c.fillStyle = "#3f5a34"; for (const k of [-1, 1]) { c.beginPath(); c.ellipse(x + k * 18, 394, 25, 9, k * 0.7, 0, 7); c.fill(); }
    c.fillStyle = "#d8ab52"; c.font = "700 28px Georgia, serif"; c.fillText("No. 14", x, 600); c.fillText("250 g", x, 650);
    for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(x - 72 + i * 18, 520, 3.4, 0, 7); c.fill(); }
  }
  c.fillStyle = "#c9cac8"; c.fillRect(0, 738, 1024, 286); c.fillStyle = "#7c1f1b"; c.fillRect(0, 0, 1024, 56);
  c.fillStyle = "#7c1f1b"; c.beginPath(); c.arc(0.14 * 1024, 0.86 * 1024, 108, 0, 7); c.fill(); c.strokeStyle = "#d8ab52"; c.lineWidth = 4; c.beginPath(); c.arc(0.14 * 1024, 0.86 * 1024, 78, 0, 7); c.stroke();
  for (let i = 0; i < 160; i++) { c.strokeStyle = `rgba(240,236,224,${rnd() * 0.2})`; c.lineWidth = 1; const x = rnd() * 1024, y = rnd() * 738, a = rnd() * 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 24, y + Math.sin(a) * 24); c.stroke(); }
  o.fillStyle = "rgb(255,84,150)"; o.fillRect(0, 0, 512, 512); o.fillStyle = "rgb(255,78,235)"; o.fillRect(0, 369, 512, 143);
  return { el, orm };
});

/* ---------- Plastic: smooth bulges, white where it bent, and it partly comes back ---------- */
const PLASTIC_ROWS = [...Array(13)].map((_, i) => (i / 12) * (H - 0.014)), BACK = 0.55;     // BACK: share of the squash it recovers
const plasticBuckle = (u, y) => Math.exp(-(((y - H * 0.5 - 0.016 * Math.sin(u * TAU * 2 + 0.4)) / 0.02) ** 2));
function plasticShape(f) {
  const lost = pressed(f, 1 - BACK);
  const move = (x, y, z, nx, nz, u) => {
    const t = y / H, q = lost(x, z), s = Math.sin(Math.PI * clamp(t)) * smooth(W * 0.5, W * 0.98, Math.max(Math.abs(x), Math.abs(z))), face = Math.round(Math.atan2(nx, nz) / (Math.PI / 2) + 4) % 4;
    const side = Math.max(0, 1 - ((x * nz - z * nx) / W) ** 2), way = [-1, 0.9, 0.8, -0.75][face];
    const out = q * 0.075 * s * side * way + plasticBuckle(u, y) * q * -0.055 * (0.35 + side) * (way < 0 ? 1.2 : -0.35) * smooth(W * 0.5, W * 0.98, Math.max(Math.abs(x), Math.abs(z)));
    return [x + nx * out + q * 0.03 * t, y * (1 - q), z + nz * out - q * 0.025 * t];
  };
  return tube(ringOf(6, 0.012), PLASTIC_ROWS, move, { caps: [
    { key: "t", up: true, list: [[1, H - 0.014], [1.045, H - 0.0138], [1.045, H - 0.002], [1.02, H], [0.86, H], [0.84, H - 0.003], [0, H - 0.003]] },
    { key: "b", up: false, list: [[1, 0], [0.96, -0.0001], [0, 0.0004]] },
  ] });
}
const plasticArt = once(() => {
  const [el, c] = canvas(1024), rnd = random(6, "tub");
  c.fillStyle = "#1f5f8f"; c.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${rnd() > 0.5 ? "255,255,255" : "0,20,40"},${rnd() * 0.03})`; c.beginPath(); c.ellipse(rnd() * 1024, rnd() * 1024, 4 + rnd() * 40, 3 + rnd() * 20, rnd() * 3, 0, 7); c.fill(); }
  for (let s = 0; s < 4; s += 2) {
    const x = 128 + s * 256;
    c.fillStyle = "#f2efe4"; c.beginPath(); c.roundRect(x - 92, 190, 184, 330, 16); c.fill();
    c.fillStyle = "#e0662a"; c.fillRect(x - 92, 226, 184, 84);
    c.fillStyle = "#fff"; c.textAlign = "center"; c.font = `800 40px ${FONT}`; c.fillText("KELDAP", x, 283);
    c.fillStyle = "#1f3c52"; c.font = `700 25px ${FONT}`; c.fillText("pool tablets", x, 356); c.font = `700 22px ${FONT}`; c.fillText("1 kg", x, 480);
    for (let i = 0; i < 4; i++) c.fillRect(x - 66, 384 + i * 18, 132 - (i % 2) * 24, 6);
  }
  c.fillStyle = "#c9541f"; c.fillRect(0, 737, 1024, 287);
  return el;
});
function drawPlastic(c, f) {
  c.drawImage(plasticArt(), 0, 0);
  const k = smooth(0.1, 0.9, f);
  if (!k) return;
  const img = c.getImageData(0, 60, 1024, 660);
  for (let y = 0; y < 660; y++) for (let x = 0; x < 1024; x++) {
    const u = x / 1024, h = ((1 - (y + 60) / 1024) - 0.28) / 0.72 * H, b = plasticBuckle(u, h), edge = 4 * b * (1 - b), corner = Math.exp(-((((u * 4 + 0.5) % 1 - 0.5) / 0.07) ** 2)), g = grain(x * 2, y);
    const w = clamp((edge * 0.75 + b * corner * 1.3) * k * (0.35 + g * 1.1) - 0.12) * 0.85, o = (y * 1024 + x) * 4;
    if (w <= 0) continue;
    img.data[o] = mix(img.data[o], 206, w); img.data[o + 1] = mix(img.data[o + 1], 224, w); img.data[o + 2] = mix(img.data[o + 2], 236, w);
  }
  c.putImageData(img, 0, 60);
}

/* ---------- Glass: nothing, then everything ---------- */
const CRACK = 0.2, BREAK = 0.34, THICK = 0.0045;
const jar = once(() => {
  const ring = ringOf(4, 0.012), rows = [[0, 0.006, 0, 0.012], [0.9, 0, 0.86, 0.008], [0.975, 0.001, 0.9, 0.0095], [1, 0.008, 0.92, 0.014], ...[0.2, 0.36, 0.52, 0.68, 0.82, 0.93].map((t) => [1, t * H, 1 - THICK / W, t * H]), [1.035, 0.955 * H, 0.92, 0.955 * H], [1.035, 0.99 * H, 0.92, 0.99 * H], [1, H, 0.95, H]];
  const outer = [], inner = [], nOut = [], nIn = [], uv = [], index = [], edge = [], tag = [], n = ring.length;
  rows.forEach(([a, y, b, yi], j) => ring.forEach(([x, z, nx, nz, u]) => {
    const p = rows[Math.max(0, j - 1)], q = rows[Math.min(rows.length - 1, j + 1)], d = [(q[0] - p[0]) * W, q[1] - p[1]], l = Math.hypot(...d) || 1;
    outer.push(x * a, y, z * a); inner.push(x * b, yi, z * b); nOut.push(nx * d[1] / l, -d[0] / l, nz * d[1] / l); nIn.push(-nx * d[1] / l, d[0] / l, -nz * d[1] / l); uv.push(u, y);
  }));
  for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i + 1 < n; i++) {
    if (ring[i][0] === ring[i + 1][0] && ring[i][1] === ring[i + 1][1]) continue;
    const a = j * n + i, b = a + 1, c = a + n, d = c + 1, top = j + 2 === rows.length ? 1 : 0;
    if (j) { index.push(a, b, d); edge.push(0, 0, 0); tag.push(0); }
    index.push(a, d, c); edge.push(0, top, 0); tag.push(0);
  }
  return { outer, inner, nOut, nIn, uv, index, edge, tag };
});
const HIT = [W * 0.9, H * 0.9, W * 0.9];
const onJar = (rnd) => { const ring = ringOf(4, 0.012), p = ring[Math.floor(rnd() * (ring.length - 1))], q = rnd(); return q < 0.12 ? [p[0] * rnd(), 0.003, p[1] * rnd()] : [p[0], rnd() * H, p[1]]; };
const broken = new Map();
function jarPieces(count) {
  if (!broken.has(count)) broken.set(count, shatter(jar(), count > 1 ? sitesFor(count, 5, onJar, HIT, [[0, 0.012, 0]]) : [[0, 0, 0]], { wobble: 0.006, scale: 34, seed: 2 }));
  return broken.get(count);
}
const glass = (edge) => (edge ? glassMaterial({ color: 0x1f6b52, opacity: 0.5, roughness: 0.15, edge: 0.5, shine: 0.7 }) : glassMaterial({ color: 0x2f5a4d, opacity: 0.1, edge: 0.7, shine: 0.55 }));
function glassModel(f) {
  const g = new THREE.Group(), count = f < BREAK ? 1 : f < 0.55 ? 16 : f < 0.8 ? 28 : 44, list = jarPieces(count), look = [glass(false), glass(true)];
  const rnd = random(9 + count, "glass"), placed = [[0, 0, W * 1.1]], base = list.reduce((a, p) => (p.center[1] < a.center[1] && Math.hypot(p.center[0], p.center[2]) < W * 0.7 ? p : a), list[0]);
  for (const p of [...list].sort((a, b) => b.outside - a.outside)) {
    const m = new THREE.Mesh(p.geometry.clone(), look);
    m.renderOrder = 3; m.castShadow = true;
    // The bottom, and low corners held by it, stay where they are.
    if (count > 1 && p !== base && !(p.center[1] < 0.03 && f < 0.8)) {
      const { matrix, reach } = layFlat(p, rnd, { tilt: 0.16 }), [x, z] = scatter(placed, reach, rnd, 0.075, 0.094 + 0.028 * f);
      m.applyMatrix4(new THREE.Matrix4().makeTranslation(x, 0, z).multiply(matrix));
    }
    g.add(m);
  }
  if (f >= CRACK && count === 1) {                             // cracks: the edges the first break will follow
    const pts = [], grow = smooth(CRACK - 0.02, BREAK, f) * 0.15 + 0.035;
    for (const p of jarPieces(16)) {
      const { position, normal } = p.geometry.attributes, ix = p.geometry.index, part = p.geometry.groups[1];
      const a = new THREE.Vector3(), b = new THREE.Vector3(), hit = new THREE.Vector3(...HIT), edges = [[0, 1], [1, 2], [2, 0]];
      for (let t = part.start; t < part.start + part.count; t += 3) for (const [i, j] of edges) {
        a.fromBufferAttribute(position, ix.getX(t + i)); b.fromBufferAttribute(position, ix.getX(t + j));
        const onWall = (v) => Math.max(Math.abs(v.x), Math.abs(v.z)) > W * 0.985;
        if (onWall(a) && onWall(b) && a.distanceTo(hit) < grow && b.distanceTo(hit) < grow) pts.push(a.x * 1.002, a.y, a.z * 1.002, b.x * 1.002, b.y, b.z * 1.002);
      }
    }
    const lines = new THREE.LineSegments(geometry(pts), new THREE.LineBasicMaterial({ color: 0x24403a, transparent: true, opacity: 0.85 }));
    lines.renderOrder = 5;
    g.add(lines);
  }
  return { g, count: list.length };
}

/* ---------- Panels ---------- */
const trianglesOf = (o) => { let t = 0; o.traverse((m) => { if (m.isMesh) t += (m.geometry.index ?? m.geometry.attributes.position).count / 3; }); return num(t); };
const heightOf = (g) => `${num(strip(g) * 1000)} mm tall`;
function make(f) {
  const solid = (g, material) => new THREE.Mesh(g, material), list = [];
  {
    const [el, c] = canvas(1024); drawCard(c, f);
    const map = texture(el), m = twoFaced(new THREE.MeshStandardMaterial({ map, roughness: 0.88 }), 0x9a744a, { rough: 0.95 });
    const wall = solid(cardShape(f), m), lid = solid(flaps(f), new THREE.MeshStandardMaterial({ map, roughness: 0.88 }));
    list.push({ label: "Cardboard", parts: [wall, lid], set(v) { drawCard(c, v); map.needsUpdate = true; reshape(wall, cardShape(v)); reshape(lid, flaps(v)); }, note: () => heightOf(wall.geometry) });
  }
  {
    const { el, orm } = metalArt(), o = texture(orm, true), wall = solid(metalShape(f), new THREE.MeshStandardMaterial({ map: texture(el), roughnessMap: o, metalnessMap: o, metalness: 1, roughness: 1 }));
    list.push({ label: "Metal", parts: [wall], set(v) { reshape(wall, metalShape(v)); }, note: () => heightOf(wall.geometry) });
  }
  {
    const [el, c] = canvas(1024); drawPlastic(c, f);
    const map = texture(el), wall = solid(plasticShape(f), new THREE.MeshStandardMaterial({ map, roughness: 0.42 }));
    list.push({ label: "Plastic", parts: [wall], set(v) { drawPlastic(c, v); map.needsUpdate = true; reshape(wall, plasticShape(v)); }, note: () => heightOf(wall.geometry) });
  }
  list.push({ label: "Glass", glass: true, parts: [] });
  return list;
}
function arrow(table, y) {
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0xd8372a });
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.016, 20), m), bar = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.03, 12), m);
  head.rotation.x = Math.PI; head.position.y = 0.008; bar.position.y = 0.03;
  g.add(head, bar);
  g.position.set(W * 0.8, y + H + 0.008, W * 0.8);
  table.add(g);
  return { dispose() { head.geometry.dispose(); bar.geometry.dispose(); m.dispose(); } };
}
const GROUND = -0.083, FRAME = { reach: 0.105, rise: 0.096 };
function entry(item, f) {
  const object = new THREE.Group();
  let made = null;
  if (item.glass) { made = glassModel(f); object.add(made.g); } else object.add(...item.parts);
  if (!item.glass) shadows(object);
  object.userData.item = true;
  const e = {
    label: item.label, object, item, count: false, frame: FRAME,
    note: "", setup: outdoors({ half: 0.16, disc: 0.16, ground: GROUND, power: 2, add: (table, y) => { object.position.set(0, y, 0); return arrow(table, y); } }),
  };
  e.note = noteFor(e, f, made);
  return e;
}
function noteFor(e, f, made) {
  const t = `${trianglesOf(e.object)} triangles`;
  if (!e.item.glass) return `${t}. ${e.item.note()}`;
  return made.count > 1 ? `${t}. ${made.count} pieces` : `${t}. 1 piece${f >= CRACK ? ", cracked" : ""}`;
}
const tierOf = (f) => (f < CRACK ? 0 : f < BREAK ? 1 + Math.round(f * 50) : f < 0.55 ? 100 + Math.round(f * 10) : f < 0.8 ? 200 + Math.round(f * 10) : 300 + Math.round(f * 10));

const START = { force: 0.7 }, VIEW = { shadows: true, yaw: -0.5, pitch: 0.34 };
let queued = 0;
const lesson = {
  id: "material-based-damage",
  title: "Material-based damage",
  intro: "Four containers of the same size, pressed from above at the same corner with the same force. The red arrow marks the corner.",
  look: "Drag the force up from zero and watch which ones react first. Which one goes from fine to ruined with nothing in between? Which would you still use? Cover the labels with your hand: could you name each material from its damage alone? The responses are rules made for this card, not a simulation, so compare their character and not their numbers.",
  viewer: VIEW,
  spin: false,
  distances: [2, 5],
  controls: [{ key: "force", label: "Force", type: "range", min: 0, max: 1, step: 0.02, value: START.force, format: (v) => `${Math.round(v * 100)}%` }],
  update(state, { panels: list, viewer }) {
    cancelAnimationFrame(queued);
    queued = requestAnimationFrame(() => {
      const f = state.force;
      if (!list[0].object.parent) return;
      list.forEach((e, i) => {
        if (!e.item.glass) { e.item.set(f); viewer.replace(i, { note: noteFor(e, f) }); }
        else if (tierOf(f) !== e.tier) { const next = entry(e.item, f); Object.assign(e, next, { tier: tierOf(f) }); viewer.replace(i, next); }
      });
      viewer.refresh();
    });
  },
  panels: async () => make(START.force).map((item) => entry(item, START.force)),
};

// Two rows of two, so each is large enough to read on the card.
async function makeStill() {
  const [sheet, c] = canvas(640, 400), list = make(START.force).map((item) => entry(item, START.force));
  for (const row of [0, 1]) {
    const img = new Image();
    img.src = renderStill(list.slice(row * 2, row * 2 + 2).map((e) => ({ ...e, frame: { reach: 0.1, rise: 0.08 } })), { ...VIEW, width: 640, height: 200 });
    await img.decode();
    c.drawImage(img, 0, row * 200);
  }
  return sheet.toDataURL("image/png");
}
let still = null;
export async function mount(stage) {
  still ??= makeStill();
  mountCard(stage, await still, lesson);
}
