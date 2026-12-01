/* A chip bag that takes an age from 0 (new) to 1 (ruined). One number drives every process, each on its own curve. */
import * as THREE from "three";
import { TAU, canvas, clamp, fbm, grain, mix, normalsFor, once, random, smooth, texture, tri, twoFaced } from "./b10-kit.js";

// When each process starts and finishes, along the age.
export const PROCESSES = [
  ["open", "Opened", (a) => smooth(0.04, 0.12, a)],
  ["crumple", "Crumpled", (a) => smooth(0.05, 0.5, a)],
  ["dirt", "Dirty", (a) => smooth(0.1, 0.85, a)],
  ["fade", "Faded by sun", (a) => smooth(0.2, 0.78, a)],
  ["flake", "Print lost", (a) => smooth(0.36, 1, a)],
  ["tear", "Torn", (a) => smooth(0.42, 1, a)],
];
export const stateAt = (age) => Object.fromEntries(PROCESSES.map(([k, , f]) => [k, f(age)]));

const TW = 1024, TH = 704, HALF = 512;                       // front on the left half of the texture, back on the right
const NX = 20, NY = 28, W = 0.078, L = 0.108, THICK = 0.027;

/* ---------- Artwork ---------- */
const FONT = "Arial, Helvetica, sans-serif";
const art = once(() => {
  const [el, c] = canvas(TW, TH), rnd = random(12, "bag");
  const say = (t, x, y, size, max, color, { weight = 800, turn = 0, line } = {}) => {
    c.save(); c.translate(x, y); c.rotate(turn); c.font = `${weight} ${size}px ${FONT}`;
    const w = c.measureText(t).width; if (w > max) c.font = `${weight} ${(size * max) / w}px ${FONT}`;
    c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
    if (line) { c.lineWidth = size * 0.2; c.strokeStyle = line; c.strokeText(t, 0, 0); }
    c.fillStyle = color; c.fillText(t, 0, 0); c.restore();
  };
  for (const x of [0, HALF]) {
    const g = c.createLinearGradient(0, 0, 0, TH);
    g.addColorStop(0, "#d4202c"); g.addColorStop(0.55, "#c5161f"); g.addColorStop(1, "#8f0d1c");
    c.fillStyle = g; c.fillRect(x, 0, HALF, TH);
  }
  // Front: a sunburst, the name, and a pile of crisps
  c.save(); c.beginPath(); c.rect(0, 46, HALF, TH - 92); c.clip();
  for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; c.fillStyle = "rgba(255,196,40,.28)"; c.beginPath(); c.moveTo(256, 250); c.arc(256, 250, 620, a, a + TAU / 36); c.fill(); }
  c.fillStyle = "#f7b81a"; c.beginPath(); c.moveTo(0, 540); c.bezierCurveTo(150, 480, 330, 600, 512, 500); c.lineTo(512, 704); c.lineTo(0, 704); c.fill();
  c.fillStyle = "#1c3f94"; c.beginPath(); c.ellipse(256, 222, 222, 104, -0.1, 0, 7); c.fill();
  c.strokeStyle = "#fff4d8"; c.lineWidth = 9; c.stroke();
  for (const [x, y, r, t] of [[150, 520, 88, 0.4], [360, 530, 94, -0.5], [255, 480, 100, 0.1], [215, 570, 82, -0.2], [330, 590, 78, 0.6]]) {
    c.save(); c.translate(x, y); c.rotate(t); c.scale(1, 0.7);
    c.fillStyle = "#8a4a0c"; c.beginPath(); c.arc(0, 8, r, 0, 7); c.fill();
    const q = c.createRadialGradient(-r * 0.3, -r * 0.3, 5, 0, 0, r); q.addColorStop(0, "#ffe596"); q.addColorStop(0.7, "#f0b840"); q.addColorStop(1, "#c57f1b");
    c.fillStyle = q; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
    for (let k = 0; k < 26; k++) { c.fillStyle = `rgba(140,74,12,${0.15 + rnd() * 0.3})`; c.beginPath(); c.ellipse((rnd() - 0.5) * r * 1.4, (rnd() - 0.5) * r * 1.4, 2 + rnd() * 6, 2 + rnd() * 4, rnd() * 3, 0, 7); c.fill(); }
    c.restore();
  }
  c.restore();
  say("DUNKETT'S", 256, 206, 92, 372, "#fff4d8", { turn: -0.1, line: "#0f2358" });
  say("RIDGED CRISPS", 262, 272, 30, 250, "#f7b81a", { turn: -0.1 });
  c.fillStyle = "#14722f"; c.beginPath(); c.roundRect(96, 352, 320, 62, 31); c.fill();
  say("SPRING ONION", 256, 384, 36, 290, "#fff4d8");
  say("40 g", 448, 650, 26, 80, "#8f0d1c");
  // Back: facts and a barcode
  const bx = HALF;
  say("DUNKETT'S", bx + 256, 110, 54, 300, "#fff4d8", { line: "#0f2358" });
  c.fillStyle = "#fff4d8"; c.fillRect(bx + 60, 160, 240, 260); c.fillRect(bx + 330, 160, 130, 180);
  c.fillStyle = "#222"; for (let i = 0; i < 11; i++) { c.fillRect(bx + 72, 176 + i * 22, 100 + rnd() * 40, 7); c.fillRect(bx + 240, 176 + i * 22, 46, 7); }
  for (let y = 172; y < 326;) { const h = 2 + rnd() * 6; c.fillRect(bx + 342, y, 106, h); y += h + 2 + rnd() * 5; }
  c.fillStyle = "rgba(255,244,216,.8)"; for (let i = 0; i < 9; i++) c.fillRect(bx + 60, 450 + i * 18, 300 + rnd() * 90, 7);
  // Crimped seals
  for (const y of [0, TH - 44]) { c.fillStyle = "#b9bcbf"; c.fillRect(0, y, TW, 44); for (let x = 0; x < TW; x += 9) { c.fillStyle = "rgba(40,44,50,.35)"; c.fillRect(x, y, 4, 44); } }
  return el;
});

/* ---------- Fields that never change: where creases run, where paint is weak, and the age at which each bit tears away ---------- */
const FIELD = { w: TW, h: TH };
const fields = once(() => {
  const n = TW * TH, edge = new Float32Array(n), blot = new Float32Array(n), dirt = new Float32Array(n), gone = new Float32Array(n).fill(9), lid = new Float32Array(n).fill(9), tilt = new Uint8Array(n * 4);
  const cells = (size, seed) => { const rnd = random(seed, "cell"), cols = Math.ceil(TW / size) + 3, rows = Math.ceil(TH / size) + 3; return { size, cols, list: Array.from({ length: cols * rows }, (_, i) => ({ x: ((i % cols) - 1 + rnd()) * size, y: (Math.floor(i / cols) - 1 + rnd()) * size, u: (rnd() - 0.5) * 2, v: (rnd() - 0.5) * 2 })) }; };
  const big = cells(74, 2), small = cells(27, 5);
  const near = (C, x, y) => {
    const ci = Math.floor(x / C.size) + 1, cj = Math.floor(y / C.size) + 1;
    let a = 1e9, b = 1e9, best = null;
    for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) { const q = C.list[j * C.cols + i]; if (!q) continue; const d = (q.x - x) ** 2 + (q.y - y) ** 2; if (d < a) { b = a; a = d; best = q; } else if (d < b) b = d; }
    return [best, Math.sqrt(b) - Math.sqrt(a)];
  };
  for (let y = 0; y < TH; y += 1) for (let x = 0; x < TW; x += 1) {
    const i = y * TW + x, wx = x + (grain(x >> 2, y >> 2) - 0.5) * 12, [p, e] = near(big, wx, y), [q, f] = near(small, wx, y);
    edge[i] = Math.max(1 - clamp(e / 7), 0.7 * (1 - clamp(f / 4)));
    tilt[i * 4] = 128 + 127 * clamp(p.u * 0.42 + q.u * 0.2, -1, 1); tilt[i * 4 + 1] = 128 + 127 * clamp(p.v * 0.42 + q.v * 0.2, -1, 1); tilt[i * 4 + 2] = 255; tilt[i * 4 + 3] = 255;
  }
  // Slow noise on a quarter-size grid is plenty.
  const qw = TW / 4 + 1, qh = TH / 4 + 1, coarse = [new Float32Array(qw * qh), new Float32Array(qw * qh), new Float32Array(qw * qh)];
  for (let j = 0; j < qh; j++) for (let i = 0; i < qw; i++) { const k = j * qw + i; coarse[0][k] = fbm(i * 0.05, j * 0.05, 1.7, 4); coarse[1][k] = fbm(i * 0.035 + 9, j * 0.035, 5.2, 4); coarse[2][k] = fbm(i * 0.16, j * 0.16, 8.8, 3); }
  const read = (a, x, y) => { const u = x / 4, v = y / 4, i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * qw + i; return (a[k] * (1 - f) + a[k + 1] * f) * (1 - g) + (a[k + qw] * (1 - f) + a[k + qw + 1] * f) * g; };
  // Tears: [side of the bag, start u, start v, end u, end v, width, starts at]. u and v from -1 to 1. Holes have the same start and end.
  const TEARS = [["f", 1.02, 0.2, 0.15, 0.42, 0.17, 0.0], ["f", -1.02, -0.35, -0.1, -0.1, 0.16, 0.16], ["f", -0.35, 1.05, -0.2, 0.1, 0.2, 0.1], ["f", 0.5, -0.42, 0.5, -0.42, 0.34, 0.42], ["f", -0.55, 0.45, -0.55, 0.45, 0.22, 0.55], ["f", 0.3, -1.04, 0.1, -0.55, 0.12, 0.3],
    ["b", -1.02, 0.2, -0.2, 0.35, 0.15, 0.1], ["b", 1.02, -0.35, 0.3, -0.15, 0.15, 0.3], ["b", 0.4, 1.05, 0.2, 0.3, 0.2, 0.2], ["b", -0.4, -0.5, -0.4, -0.5, 0.3, 0.5], ["f", 0.1, 0.0, 0.1, 0.0, 0.16, 0.75], ["f", 0.75, 0.75, 0.75, 0.75, 0.4, 0.5], ["b", -0.75, 0.75, -0.75, 0.75, 0.4, 0.5]];
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
    const i = y * TW + x, back = x >= HALF, u = ((x % HALF) + 0.5) / HALF * 2 - 1, v = 1 - ((y + 0.5) / TH) * 2, rag = read(coarse[2], x, y) - 0.5, fine = grain(x, y) - 0.5;
    blot[i] = read(coarse[0], x, y); dirt[i] = read(coarse[1], x, y);
    const ragged = rag * 0.55 + fine * 0.12;
    for (const [side, u0, v0, u1, v1, w, t0] of TEARS) {
      if ((side === "b") !== back) continue;
      const du = u1 - u0, dv = (v1 - v0) * 1.38, l2 = du * du + dv * dv, pu = u - u0, pv = (v - v0) * 1.38;
      const s = l2 ? clamp((pu * du + pv * dv) / l2, -0.1, 1) : 0, d = Math.hypot(pu - du * s, pv - dv * s);
      if (d > w * 2) continue;
      const wide = l2 ? w * 1.25 * (1.05 - s) : w * 1.15, k = Math.max(l2 ? s : 0, d / Math.max(0.01, wide * (1 + ragged * 1.6)));
      if (k < 1.4) gone[i] = Math.min(gone[i], t0 + (1 - t0) * Math.max(0.03, k));
    }
    // The opening: the top is ripped off along an uneven line, lower on the front.
    const line = (back ? 0.9 : 0.8) + 0.07 * Math.sin(u * 2.4 + (back ? 2 : 0.4)) + ragged * 0.07 - (back ? 0 : 0.14 * smooth(0.1, 0.5, u) * (1 - smooth(0.5, 0.95, u)));
    lid[i] = v > line ? 0 : (line - v) * 6;
  }
  return { edge, blot, dirt, gone, lid, tilt };
});
const crinkle = once(() => { const [el, c] = canvas(TW, TH); c.putImageData(new ImageData(new Uint8ClampedArray(fields().tilt.buffer), TW, TH), 0, 0); return el; });
const artData = once(() => art().getContext("2d").getImageData(0, 0, TW, TH).data);

/* ---------- Painting one age. step 2 paints at half size. ---------- */
function paint(c, o, s, step) {
  const { edge, blot, dirt, gone, lid } = fields(), src = artData(), w = TW / step, h = TH / step, img = c.createImageData(w, h), orm = o.createImageData(w / 2, h / 2), out = img.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * step * TW + x * step, q = (y * w + x) * 4, p = i * 4, g = grain(x * step, y * step), e = edge[i], b = blot[i], v = y / h;
    // Sunlight takes yellow and red ink first, and leaves the blue.
    const f = clamp(s.fade * (0.82 + (b - 0.5) * 0.9 + (x < w / 2 ? 0.1 : -0.25)));
    let r = 1 - (1 - src[p] / 255) * (1 - 0.34 * f), gg = 1 - (1 - src[p + 1] / 255) * (1 - 0.7 * f), bb = 1 - (1 - src[p + 2] / 255) * (1 - 0.9 * f);
    const seal = y * step < 44 || y * step >= TH - 44;
    let rough = 92 + 70 * f, metal = seal ? 205 : 90 * (1 - f);
    // Creases crack the ink, then it flakes away from them and shows the metal film, which turns dull and clear with time.
    const worn = s.crumple * 0.3 * e * (0.5 + g), loss = s.flake * 0.98 - 0.76 + e * 0.3 * s.crumple + (b - 0.5) * 1.25 + (g - 0.5) * 0.3, bare = Math.max(smooth(0, 0.07, loss), worn * 0.8);
    const dull = smooth(0.35, 1, s.flake), film = [mix(0.76, 0.6, dull), mix(0.77, 0.585, dull), mix(0.78, 0.54, dull)];
    r = mix(r, film[0], bare); gg = mix(gg, film[1], bare); bb = mix(bb, film[2], bare);
    metal = mix(metal, 225 * (1 - dull * 0.92), bare); rough = mix(rough, mix(72, 150, dull), bare);
    // Dirt: a thin dusty film, mud in the creases and along the lower half, then whole smears.
    const mud = smooth(0.06, 0.34, s.dirt * 0.62 - 0.46 + (dirt[i] - 0.5) * 1.9 + e * (0.3 - 0.16 * s.tear) + (g - 0.5) * 0.22 + (v - 0.5) * 0.12), dust = s.dirt * (0.14 + 0.5 * (1 - e) * b);
    r = mix(r, 0.58, dust); gg = mix(gg, 0.5, dust); bb = mix(bb, 0.39, dust);
    const tone = 0.75 + g * 0.5;
    r = mix(r, 0.3 * tone, mud * 0.88); gg = mix(gg, 0.225 * tone, mud * 0.88); bb = mix(bb, 0.145 * tone, mud * 0.88);
    rough = mix(rough, 238, Math.max(mud, dust)); metal *= 1 - Math.max(mud, dust * 1.4 > 1 ? 1 : dust * 1.4);
    // Tears: what is gone, and the pale stretched edge around it.
    let alpha = 255;
    const left = gone[i] - s.tear, rim = Math.min(s.tear > 0.01 ? left * 3.2 : 9, s.open > 0.5 ? lid[i] : 9);
    if ((s.tear > 0.01 && left < 0) || (s.open > 0.5 && lid[i] <= 0)) alpha = 0;
    else if (rim < 0.22) { const k = (1 - rim / 0.22) * 0.75; r = mix(r, 0.86, k); gg = mix(gg, 0.85, k); bb = mix(bb, 0.81, k); metal *= 1 - k; }
    out[q] = r * 255; out[q + 1] = gg * 255; out[q + 2] = bb * 255; out[q + 3] = alpha;
    if (!(x & 1) && !(y & 1)) { const k = ((y >> 1) * (w / 2) + (x >> 1)) * 4; orm.data[k] = 255; orm.data[k + 1] = rough; orm.data[k + 2] = metal; orm.data[k + 3] = 255; }
  }
  c.putImageData(img, 0, 0); o.putImageData(orm, 0, 0);
}

/* ---------- Shape ---------- */
const grid = once(() => {
  const uv = [], index = [], groups = [], at = [], n = NX + 1, per = n * (NY + 1);
  for (const side of [0, 1]) for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
    const u = (i / NX) * 2 - 1, v = (j / NY) * 2 - 1;
    at.push([side ? -u : u, v, side]);                       // the back runs the other way, so its print reads correctly
    uv.push((i / NX) * 0.498 + 0.001 + side * 0.5, j / NY);
    groups.push(side * per + j * n + i);
  }
  for (const s of [0, per]) for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = s + j * n + i, b = a + 1, c = a + n, d = c + 1; (i + j) % 2 ? index.push(a, b, c, b, d, c) : index.push(a, b, d, a, d, c); }
  return { uv, index, groups, at };
});
const folds = once(() => { const r = random(21, "folds"); return [[1.1, 0.5], [1.7, 0.34], [2.6, 0.22], [3.9, 0.14]].map(([f, w]) => { const a = r() * TAU; return { x: Math.cos(a) * f, z: Math.sin(a) * f, w, p: r() * 9, bend: 0.25 + r() * 0.3, k: 1.3 + r() * 2 }; }); });
const field = (u, v) => folds().reduce((s, f) => s + f.w * tri((u * f.x + v * 1.38 * f.z) + f.p + f.bend * Math.sin(f.k * (u * f.z - v * f.x) + f.p)), 0);
function place(u, v, side, s, late) {
  const c = s.crumple, inside = Math.max(0, 1 - Math.abs(u) ** 2.6) ** 0.6 * Math.max(0, 1 - Math.abs(v / 0.93) ** 3) ** 0.62, puff = mix(1, 0.6, s.open) * mix(1, 0.5, c);
  // Full bag: a pillow whose seams are pulled in, with small puckers at the seals.
  let x = u * W * (1 - 0.07 * (1 - Math.abs(v) ** 4) * puff), z = -v * L, y = (side ? -0.55 : 1) * THICK * inside * puff;
  const pucker = smooth(0.45, 0.9, Math.abs(v)) * (1 - smooth(0.9, 1, Math.abs(v))) * 0.0022 * puff * Math.sin(u * 17 + v * 2);
  y += pucker * (side ? -0.5 : 1);
  y += s.open * (side ? 0 : 0.017) * smooth(0.45, 0.9, v) * Math.max(0, 1 - (u * 1.05) ** 2);          // the mouth gapes
  // Crumpling: both layers fold together, the bag gets smaller, and its edges lift.
  const F = field(u, v), G = field(u * 0.7 + 3, v * 0.7 - 2);
  y += c * 0.0185 * F + (side ? 0 : c * 0.006 * Math.abs(G) * inside);
  x *= 1 - c * (0.24 + 0.1 * Math.sin(v * 3 + 1)); z *= 1 - c * 0.2;
  x += c * (0.011 * Math.sin(v * 3.4 + 0.6) + 0.006 * G); z += c * (0.008 * Math.sin(u * 4.4 + 1) + 0.006 * F);
  y += c * 0.015 * smooth(0.5, 1, Math.abs(u)) * (0.45 + 0.55 * Math.sin(v * 4.2 + (u > 0 ? 2.1 : 0)));
  // Pulled out of shape and trodden flat in the end.
  x *= 1 - late * 0.1 * Math.sin(v * 2.2 + 2); z += late * 0.016 * Math.sin(u * 2.6 + 0.4); x += late * 0.018 * Math.sin(v * 2.3 - 0.5);
  y *= mix(1, 0.55, late);
  // A corner folds over.
  const fold = smooth(0.18, 0.62, c) * 2.45, nx = 0.78, nz = -0.63, d = x * nx + z * nz - 0.071 + 0.004 * F;
  if (d > 0 && fold > 0) { const a = Math.min(fold, (d / 0.011) * fold), k = d * Math.cos(a * 0.82), up = d * Math.sin(a * 0.82); x += nx * (k - d); z += nz * (k - d); y += up + 0.003 * smooth(0, 0.01, d); }
  return [x, y, z];
}
function shape(s, late) {
  const { uv, index, groups, at } = grid(), pos = [];
  let low = Infinity;
  for (const [u, v, side] of at) { const p = place(u, v, side, s, late); pos.push(...p); low = Math.min(low, p[1]); }
  // It settles onto the ground: what would hang below the resting height is pressed up to it.
  const rest = low * 0.55;
  for (let i = 1; i < pos.length; i += 3) { const y = pos[i] - rest; pos[i] = y > 0.004 ? y : 0.0012 + 0.0028 * Math.exp((y - 0.004) / 0.004) + (groups[(i - 1) / 3] < at.length / 2 ? 0.0006 : 0); }
  // Soil covers part of it.
  if (late) for (let i = 0; i < pos.length; i += 3) pos[i + 1] -= late * 0.011 * smooth(0.5, 0.68, fbm(pos[i] * 22 + 3, pos[i + 2] * 22, 2.2, 2) + 0.06);
  // The layers meet along the sides and the bottom seal, and share normals there only by being close, so each keeps its own.
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(normalsFor(pos, index, groups), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return g;
}
export const TRIANGLES = NX * NY * 4;

// A bag that can be set to any age. step 2 keeps its textures at half size.
export function makeBag(age, step = 1) {
  const [el, c] = canvas(TW / step, TH / step), [orm, o] = canvas(TW / step / 2, TH / step / 2), map = texture(el), rm = texture(orm, true), nm = texture(crinkle(), true);
  const m = twoFaced(new THREE.MeshStandardMaterial({ map, roughnessMap: rm, metalnessMap: rm, normalMap: nm, roughness: 1, metalness: 1, alphaTest: 0.5 }), 0xb4b4ae, { rough: 0.5, metal: 0.35 });
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), m);
  mesh.castShadow = mesh.receiveShadow = true;
  const set = (a) => {
    const s = stateAt(a), late = smooth(0.6, 1, a);
    paint(c, o, s, step);
    map.needsUpdate = rm.needsUpdate = true;
    m.normalScale.setScalar(0.06 + 0.62 * s.crumple);
    mesh.geometry.dispose();
    mesh.geometry = shape(s, late);
  };
  set(age);
  return { mesh, set };
}
