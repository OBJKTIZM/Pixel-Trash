/* The b07 props, in metres, Y up. Each has a high poly (a distance function, meshed in code) and a low poly (charts).
   No three.js here: this also runs in a web worker. */
import { add, box3, inset, join, lettering, line2, line3, polygon2, rounded, smooth } from "./b07-math.js";
import { band, bar, box, build, disc, face, turned } from "./b07-mesh.js";

/* ---- Steel fuel can, 20 litres ---- */
const CAN = { outline: [[-0.17, 0], [0.17, 0], [0.17, 0.3], [0.105, 0.385], [-0.14, 0.385], [-0.17, 0.355]], r: 0.03, half: 0.082, edge: 0.026 };
CAN.core = inset(CAN.outline, CAN.r);
const SLOPE = [0.7945, 0.6075, 0], SIDE = [-0.6075, 0.7945, 0], SPOUT = [0.1375, 0.3425, 0];           // the sloped corner that carries the spout
const HANDLE = [[-0.115, 0.372], [-0.094, 0.427], [0.04, 0.427], [0.066, 0.372]], HANDLES = [-0.045, 0, 0.045];
const ACROSS = [[-0.108, 0.058], [0.108, 0.292]];
const text1 = lettering("ORVEL", -0.0525, 0.262, 0.017, 0.005), text2 = lettering("20L", -0.034, 0.066, 0.02, 0.007);
const DINGS = [[-0.12, 0.03, 0.08, 0.03, 0.007], [0.09, 0.2, 0.082, 0.026, 0.004], [0.17, 0.12, 0.03, 0.035, 0.008], [-0.17, 0.25, 0.05, 0.03, 0.007], [-0.05, 0.19, -0.082, 0.03, 0.005], [0.14, 0.03, -0.075, 0.035, 0.008]];
// marks: raised lettering and dents. Without them both halves are mirror images.
export const fuelCan = (marks = true) => (x, y, z) => {
  const a = polygon2(x, y, CAN.core) - CAN.r, b = Math.abs(z) - CAN.half;
  const qx = a + CAN.edge, qy = b + CAN.edge;
  let d = Math.min(Math.max(qx, qy), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - CAN.edge;
  if (d < 0.03) {
    if (marks) for (const [dx, dy, dz, r, deep] of DINGS) { const q = ((x - dx) ** 2 + (y - dy) ** 2 + (z - dz) ** 2) / (r * r); if (q < 5) d += deep * Math.exp(-q); }
    if (b > -0.03 && a < -0.01) {
      // Stamped grooves: a frame and a cross.
      const [[x0, y0], [x1, y1]] = ACROSS;
      const g = Math.min(line2(x, y, x0, y0, x1, y1), line2(x, y, x0, y1, x1, y0), Math.abs(a + 0.04));
      d += 0.0065 * (1 - smooth(0.004, 0.015, g));
      if (marks && Math.abs(x) < 0.07 && (y < 0.12 || y > 0.25)) { const s = z > 0 ? x : -x, l = Math.min(text1(s, y), text2(s, y)); d -= 0.0026 * (1 - smooth(0.0014, 0.0034, l)); }
    }
    // Welded seam around the middle.
    d = join(d, Math.max(a - 0.0035, Math.abs(z) - 0.0035) - 0.0005, 0.005);
  }
  if (y > 0.33) for (const hz of HANDLES) for (let i = 1; i < HANDLE.length; i++) d = join(d, line3(x, y, z, [...HANDLE[i - 1], hz], [...HANDLE[i], hz]) - 0.0095, 0.006);
  const px = x - SPOUT[0], py = y - SPOUT[1], h = px * SLOPE[0] + py * SLOPE[1], s = px * SIDE[0] + py * SIDE[1];
  if (h > -0.03 && Math.hypot(px, py, z) < 0.12) {
    const r = Math.hypot(s, z), grip = 0.0013 * Math.cos(26 * Math.atan2(z, s));
    const neck = Math.max(r - 0.027, Math.abs(h - 0.01) - 0.025);
    const cap = Math.hypot(Math.max(r + grip - 0.0335, 0), Math.max(Math.abs(h - 0.036) - 0.011, 0)) + Math.min(0, Math.max(r + grip - 0.0335, Math.abs(h - 0.036) - 0.011)) - 0.002;
    d = join(d, neck, 0.006);
    d = Math.min(d, cap, box3(s, h - 0.051, z, 0.009, 0.005, 0.038, 0.002));
    d = Math.min(d, box3(s, h - 0.028, z - 0.038, 0.012, 0.024, 0.004, 0.0015));
  }
  return d;
};
export const FUEL_BOX = [[-0.185, -0.012, -0.095], [0.212, 0.445, 0.095]];

/* bevel: a chamfer around both faces. Without it the mesh is a plain slab with every normal averaged.
   mirror: the back half reuses the front half's UVs. */
export function fuelCanLow({ corner = 3, bevel = true, mirror = false, size = 1024 } = {}) {
  const e = CAN.edge, loop = (d, z) => rounded(inset(CAN.outline, CAN.r), CAN.r - d, corner).map(([x, y]) => [x, y, z]);
  const closed = (l) => [...l, l[0]];
  const list = [], s = "body", c = [0, 0.19, 0], H = CAN.half;
  const cap = loop(bevel ? e * 0.42 : 0.003, H - 0.0005), mid = loop(0, bevel ? H - e * 0.42 : H - 0.003);
  const ref = (m) => [m[0] * 0.5, 0.19 + (m[1] - 0.19) * 0.5, 0];
  list.push(face(cap, c, { smooth: s, mirror, up: [0, 1, 0] }));
  if (mirror) {
    const rows = [closed(cap), ...(bevel ? [closed(mid)] : []), closed(loop(0, 0))], half = (cap.length + 1) >> 1;
    list.push(band(rows.map((r) => r.slice(0, half + 1)), ref, { smooth: s, mirror }), band(rows.map((r) => r.slice(half)), ref, { smooth: s, mirror }));
  } else {
    const back = (l) => l.map(([x, y, z]) => [x, y, -z]);
    list.push(face(back(cap), c, { smooth: s, up: [0, 1, 0] }));
    const rows = [closed(cap), ...(bevel ? [closed(mid), back(closed(mid))] : []), back(closed(cap))];
    // Two halves, so the strip fits the sheet.
    const n = cap.length + 1, half = n >> 1;
    list.push(band(rows.map((r) => r.slice(0, half + 1)), ref, { smooth: s }), band(rows.map((r) => r.slice(half)), ref, { smooth: s }));
  }
  for (const z of mirror ? [0.045] : HANDLES) list.push(bar(HANDLE.map(([x, y]) => [x, y, z]), 0.01, 6, { smooth: `h${z}`, part: 1, mirror }));
  if (mirror) list.push(bar(HANDLE.map(([x, y]) => [x, y, 0]), 0.01, 6, { smooth: "h0", part: 1 }));
  const spin = { side: [0, 0, 1], part: 2 };
  list.push(turned(SPOUT, SLOPE, [[0.0275, -0.012], [0.0275, 0.024]], 10, { ...spin, smooth: "neck" }));
  list.push(turned(SPOUT, SLOPE, [[0.0275, 0.023], [0.035, 0.024], [0.035, 0.0485]], 12, { ...spin, smooth: "cap" }));
  list.push(disc(SPOUT, SLOPE, 0.035, 0.0485, 12, { ...spin, ref: SPOUT }));
  list.push(...box(add(SPOUT, SLOPE, 0.051), [0.009, 0.005, 0.038], { axes: [SIDE, SLOPE, [0, 0, 1]], part: 2, skip: "y-" }));
  list.push(...box(add(add(SPOUT, SLOPE, 0.028), [0, 0, 1], 0.038), [0.012, 0.024, 0.0042], { axes: [SIDE, SLOPE, [0, 0, 1]], part: 2, skip: "y-" }));
  return build(list, { size });
}

/* ---- Steel ammunition box ---- */
const SHELL = { body: [0, 0.079, 0, 0.14, 0.079, 0.07], lid: [0, 0.168, 0, 0.1455, 0.02, 0.0755] };
const GRIP = [[-0.06, 0.188, 0], [-0.06, 0.214, 0], [-0.048, 0.222, 0], [0.048, 0.222, 0], [0.06, 0.214, 0], [0.06, 0.188, 0]];
const KNOCKS = [[0.145, 0.188, 0.0755, 0.018, 0.006], [-0.14, 0.02, 0.07, 0.02, 0.006], [0.02, 0.188, 0.0755, 0.022, 0.004], [-0.0, 0.0, 0.07, 0.03, 0.004], [0.14, 0.1, 0.07, 0.016, 0.004], [-0.1455, 0.18, 0.0755, 0.02, 0.006], [0.06, 0.06, 0.07, 0.02, 0.004]];
export const ammoBox = (x, y, z) => {
  const [bx, by, bz, hx, hy, hz] = SHELL.body, [lx, ly, lz, kx, ky, kz] = SHELL.lid;
  let d = box3(x - bx, y - by, z - bz, hx, hy, hz, 0.007);
  if (d < 0.02) {
    if (Math.abs(z) > 0.05) {                                                // pressed panel on both long sides
      const p = box3(x, y - 0.074, 0, 0.112, 0.05, 1, 0.014);
      d += 0.004 * (1 - smooth(-0.005, 0.004, p));
      for (const rx of [-0.075, 0.075]) d -= 0.004 * (1 - smooth(0.0035, 0.0075, line2(x, y, rx, 0.044, rx, 0.104)));
    }
    if (Math.abs(x) > 0.12) for (const rz of [-0.04, 0.04]) d -= 0.0035 * (1 - smooth(0.004, 0.008, line2(z, y, rz, 0.022, rz, 0.11)));
    d = join(d, box3(x, y - 0.004, z, 0.134, 0.0065, 0.064, 0.002) , 0.002);
  }
  let lid = box3(x - lx, y - ly, z - lz, kx, ky, kz, 0.006);
  if (lid < 0.02) {
    lid = join(lid, box3(x, y - 0.188, z, 0.118, 0.0035, 0.05, 0.003), 0.006);
    lid += 0.0025 * (1 - smooth(0.0015, 0.005, Math.abs(y - 0.158))) * (Math.abs(z) > 0.07 || Math.abs(x) > 0.14 ? 1 : 0);
  }
  d = Math.min(d, lid);
  if (d < 0.02) for (const [dx, dy, dz, r, deep] of KNOCKS) { const q = ((x - dx) ** 2 + (y - dy) ** 2 + (z - dz) ** 2) / (r * r); if (q < 5) d += deep * Math.exp(-q); }
  if (y > 0.17) {
    for (let i = 1; i < GRIP.length; i++) d = Math.min(d, line3(x, y, z, GRIP[i - 1], GRIP[i]) - 0.0052);
    for (const lx2 of [-0.06, 0.06]) d = Math.min(d, box3(x - lx2, y - 0.192, z, 0.0075, 0.008, 0.016, 0.002));
  }
  if (x > 0.11) {                                                            // latch
    d = Math.min(d, box3(x - 0.15, y - 0.152, z, 0.0045, 0.03, 0.024, 0.0025), box3(x - 0.152, y - 0.124, z, 0.0085, 0.006, 0.03, 0.004));
    d = Math.min(d, box3(x - 0.143, y - 0.098, z, 0.006, 0.012, 0.016, 0.002));
    for (const [ry, rz] of [[0.172, -0.015], [0.172, 0.015]]) d = Math.min(d, Math.hypot(x - 0.1535, y - ry, z - rz) - 0.0042);
  }
  if (x < -0.11) {                                                           // hinge
    const r = Math.hypot(x + 0.149, y - 0.15) - 0.0068 + (Math.abs(((z + 1) / 0.024) % 1 - 0.5) < 0.06 ? 0.0016 : 0);
    d = Math.min(d, Math.max(r, Math.abs(z) - 0.048));
  }
  return d;
};
export const AMMO_BOX = [[-0.166, -0.012, -0.085], [0.172, 0.236, 0.085]];
export function ammoBoxLow({ size = 512 } = {}) {
  const [bx, by, bz, hx, hy, hz] = SHELL.body, [lx, ly, lz, kx, ky, kz] = SHELL.lid, list = [];
  const chamfer = (c, h, k, { top = true, bottom = true, smooth: s }) => {     // a box with chamfered upright and top edges
    const ring = (dy, i) => [[h[0] - i, -h[2] + k], [h[0] - i, h[2] - k], [h[0] - k, h[2] - i], [-h[0] + k, h[2] - i], [-h[0] + i, h[2] - k], [-h[0] + i, -h[2] + k], [-h[0] + k, -h[2] + i], [h[0] - k, -h[2] + i]].map(([x, z]) => [c[0] + x, c[1] + dy, c[2] + z]);
    const rows = [...(bottom ? [ring(-h[1], k), ring(-h[1] + k, 0)] : [ring(-h[1], 0)]), ...(top ? [ring(h[1] - k, 0), ring(h[1], k)] : [ring(h[1], 0)])];
    const wrap = rows.map((r) => [...r, r[0]]);
    list.push(band(wrap.map((r) => r.slice(0, 4)), c, { smooth: s }), band(wrap.map((r) => r.slice(3, 6)), c, { smooth: s }), band(wrap.map((r) => r.slice(5, 8)), c, { smooth: s }), band(wrap.map((r) => r.slice(7, 9)), c, { smooth: s }));
    if (top) list.push(face(rows.at(-1), c, { smooth: s }));
    list.push(face(rows[0], c, { smooth: s }));
  };
  chamfer([bx, by, bz], [hx, hy, hz], 0.003, { top: false, smooth: "b" });
  chamfer([lx, ly, lz], [kx, ky, kz], 0.003, { smooth: "l" });
  list.push(bar(GRIP, 0.0056, 6, { smooth: "g", part: 1 }));
  for (const x of [-0.06, 0.06]) list.push(...box([x, 0.194, 0], [0.0075, 0.0062, 0.016], { part: 1, skip: "y-" }));
  list.push(...box([0.1495, 0.152, 0], [0.0055, 0.03, 0.024], { part: 1, skip: "x-" }));
  list.push(...box([0.152, 0.124, 0], [0.0085, 0.006, 0.03], { part: 1, skip: "x-" }), ...box([0.143, 0.098, 0], [0.006, 0.012, 0.016], { part: 1, skip: "x-" }));
  list.push(turned([-0.149, 0.15, -0.048], [0, 0, 1], [[0.0072, 0], [0.0072, 0.096]], 8, { side: [0, 1, 0], smooth: "hinge", part: 1 }));
  return build(list, { size, pad: 3 });
}

/* ---- Gas bottle: low poly only. part: 0 painted steel, 1 brass, 2 black plastic, 3 bare steel ring ---- */
export function gasBottle({ size = 1024 } = {}) {
  const list = [], up = [0, 1, 0], o = [0, 0, 0], n = 24, side = { side: [0, 0, 1] };
  const wall = [[0.1, 0.028], [0.122, 0.04], [0.13, 0.062], [0.13, 0.25], [0.124, 0.272], [0.104, 0.293], [0.07, 0.308], [0.03, 0.317]];
  const half = Math.PI;
  for (const k of [0, 1]) {
    list.push(turned(o, up, wall, n / 2, { ...side, from: k * half, to: (k + 1) * half, smooth: "wall", upright: true, ref: [0, 0.16, 0] }));
    const ring = (prof, extra) => list.push(turned(o, up, prof, n / 2, { ...side, from: k * half, to: (k + 1) * half, ...extra }));
    ring([[0.104, 0.0], [0.104, 0.04]], { smooth: "foot" });                         // foot ring, outside and inside
    ring([[0.1, 0.0], [0.1, 0.036]], { smooth: "footin", inside: true });
  }
  // Collar that guards the valve: open at the front.
  const gap = 0.75, A = { from: Math.PI / 2 + gap, to: Math.PI * 2.5 - gap }, c = [0.092, 0.089];
  list.push(turned(o, up, [[c[0], 0.29], [c[0], 0.392]], 18, { ...side, ...A, smooth: "col" }));
  list.push(turned(o, up, [[c[1], 0.296], [c[1], 0.392]], 18, { ...side, ...A, smooth: "colin", inside: true }));
  list.push(turned(o, up, [[c[1] - 0.002, 0.392], [c[0] + 0.004, 0.391], [c[0] + 0.004, 0.399], [c[1] - 0.002, 0.399], [c[1] - 0.002, 0.392]], 18, { ...side, ...A, smooth: null, part: 3, ref: (m) => { const r = Math.hypot(m[0], m[2]); return [m[0] / r * 0.0912, 0.395, m[2] / r * 0.0912]; } }));
  // Brass valve, its outlet and a black handwheel.
  list.push(turned(o, up, [[0.026, 0.31], [0.026, 0.328], [0.017, 0.332], [0.017, 0.372], [0.008, 0.376], [0.008, 0.386]], 12, { ...side, smooth: "valve", part: 1, ref: (m) => [0, m[1] - 0.004, 0] }));
  const ax = [0, 0, 1];
  list.push(turned([0, 0.35, 0.008], ax, [[0.011, 0], [0.011, 0.028], [0.0155, 0.029], [0.0155, 0.047]], 6, { side: [0, 1, 0], part: 1, smooth: null, ref: (m) => [0, 0.35, m[2] - 0.003] }));
  list.push(disc([0, 0.35, 0.008], ax, 0.0155, 0.047, 6, { side: [0, 1, 0], part: 1, ref: [0, 0.35, 0] }));
  const wheel = 10;
  list.push(turned(o, up, [[0.026, 0.386], [0.033, 0.39], [0.033, 0.402], [0.027, 0.406]], wheel, { ...side, part: 2, smooth: null, ref: [0, 0.396, 0] }));
  list.push(disc(o, up, 0.027, 0.406, wheel, { ...side, part: 2, ref: [0, 0.3, 0] }), disc(o, up, 0.026, 0.386, wheel, { ...side, part: 2, ref: [0, 0.5, 0] }));
  return build(list, { size, pad: 4 });
}

/* ---- Pile of slatted crates on a floor. Every board has its own place in the sheet, so each can hold its own shading. ----
   uv2 is a second layout, for a wood texture with four rows of planks. */
export function cratePile({ size = 512 } = {}) {
  const list = [];
  let board = 0;
  const L = 0.46, W = 0.32, H = 0.26, T = 0.011;
  const crate = (pos, yaw, tilt = 0, roll = 0, missing = []) => {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt), cr = Math.cos(roll), sr = Math.sin(roll);
    const turn = ([x, y, z]) => { [y, z] = [y * cr - z * sr, y * sr + z * cr]; [x, y] = [x * ct - y * st, x * st + y * ct]; return [x * cy + z * sy, y, -x * sy + z * cy]; };
    const axes = [turn([1, 0, 0]), turn([0, 1, 0]), turn([0, 0, 1])];
    let n = 0;
    const plank = (c, half, kind = 0, outer = -1) => {       // outer: the face that carries the stamp
      const id = n++;
      if (missing.includes(id)) return;
      const seed = board++;
      for (const f of box(add(turn(c), pos), half, { axes, part: kind })) {
        // Wood layout: along the board is u, across is v, one of four rows.
        const s0 = Math.min(...f.st.map((q) => q[0])), t0 = Math.min(...f.st.map((q) => q[1])), w = Math.max(...f.st.map((q) => q[0])) - s0, h = Math.max(...f.st.map((q) => q[1])) - t0;
        const face1 = f.axis === outer, row = face1 ? 0 : 1 + (seed % 3), shift = (seed * 0.371) % 1;
        f.uv2 = f.st.map(([s, t]) => {
          const along = w >= h ? (s - s0) / L : (t - t0) / L, across = w >= h ? (t - t0) / 0.075 : (s - s0) / 0.075;
          return [face1 ? (s - s0) / w : along + shift, (row + 0.04 + 0.92 * Math.min(1, face1 ? (t - t0) / h : across)) / 4];
        });
        list.push(f);
      }
    };
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) plank([sx * (L / 2 - 0.028), H / 2, sz * (W / 2 - T * 2 - 0.016)], [0.016, H / 2, 0.016]);
    const rows = [0.04, 0.13, 0.22];
    for (const sz of [-1, 1]) rows.forEach((y, i) => plank([0, y, sz * (W / 2 - T)], [L / 2, 0.0365, T / 2 + 0.001], i === 1 ? 1 : 0, i === 1 ? (sz > 0 ? 4 : 5) : -1));
    for (const sx of [-1, 1]) for (const y of rows) plank([sx * (L / 2 - 0.006), y, 0], [0.006, 0.0365, W / 2 - T * 1.6]);
    for (let i = 0; i < 4; i++) plank([0, 0.006, -0.108 + i * 0.072], [L / 2 - 0.014, 0.006, 0.031]);
  };
  crate([-0.27, 0, -0.06], 0.06);
  crate([0.27, 0, -0.1], -0.1, 0, 0, [8]);
  crate([0.1, H, -0.1], 0.2);
  crate([-0.44, H, -0.02], -0.35, 0, 0, [13]);
  crate([0.1, 2 * H, -0.08], -0.12, 0, 0, [5]);
  crate([-0.02, 0.16, 0.24], 0.5, 0, Math.PI / 2 + 0.0, [15]);
  // Floor, split so its shading stays sharp under the pile.
  list.push(face([[-1.05, 0, 0.95], [1.05, 0, 0.95], [1.05, 0, -0.85], [-1.05, 0, -0.85]], [0, -1, 0], { part: 9 }));
  return build(list, { size, pad: 2 });
}

/* ---- Food tin ---- part: 0 wall, 1 seams, 2 lid, 3 base, 4 ring pull, 5 left out */
const TIN = { R: 0.0372, H: 0.11, n: 20, dent: [-1.12, 0.06, 0.012] };
// How far the dent pushes the wall in, at an angle and height. The mesh carries it.
export const tinDent = (a, y) => { const [da, dy, deep] = TIN.dent, q = ((a - da) / 0.5) ** 2 + ((y - dy) / 0.021) ** 2; return deep * Math.exp(-q * (1 + 0.25 * Math.sin(a * 5))); };
export function tin({ size = 1024 } = {}) {
  const { R, H, n } = TIN, up = [0, 1, 0], o = [0, 0, 0], side = { side: [-1, 0, 0] };
  const ringOf = (prof, opts) => turned(o, up, prof, n, { ...side, upright: true, ...opts });
  const wall = ringOf([[R, 0.0056], [R, 0.03], [R, 0.047], [R, 0.064], [R, 0.081], [R, 0.104]], { smooth: "w", part: 0 });
  const low = ringOf([[R - 0.002, 0.0003], [R + 0.0016, 0.001], [R + 0.0016, 0.0046], [R, 0.0056]], { smooth: "s1", part: 1 });
  const top = ringOf([[R, 0.104], [R + 0.0016, 0.105], [R + 0.0016, 0.1092], [R - 0.0002, H], [R - 0.0014, 0.1094]], { smooth: "s2", part: 1 });
  const recess = ringOf([[R - 0.0014, 0.1094], [R - 0.002, 0.1052]], { smooth: "s3", part: 1, inside: true });
  const lid = disc(o, up, R - 0.002, 0.1052, n, { ...side, part: 2, ref: o }), base = disc(o, up, R - 0.002, 0.0003, n, { ...side, part: 3, ref: [0, 1, 0] });
  const pull = turned([0, 0.1061, -0.006], up, [[0.0062, 0.0012], [0.0062, 0], [0.0108, 0], [0.0108, 0.0013], [0.0062, 0.0012]], 10, { ...side, part: 4, smooth: null, ref: (m) => { const r = Math.hypot(m[0], m[2] + 0.006); return [m[0] / r * 0.0085, 0.10675, -0.006 + (m[2] + 0.006) / r * 0.0085]; } });
  const nose = box([0, 0.1067, 0.0085], [0.0055, 0.0007, 0.0052], { part: 4, skip: "y-" });
  const charts = [wall, low, top, recess, lid, base, pull, ...nose];
  const flat = build(charts, { size, pad: 4 }), density = flat.density;
  // The finished can: the same charts with the dent pushed in.
  for (const c of [wall]) c.p = c.p.map(([x, y, z]) => { const r = Math.hypot(x, z), k = (r - tinDent(Math.atan2(x, z), y)) / r; return [x * k, y, z * k]; });
  const full = build(charts, { density });
  // A plain cylinder that uses the same texture.
  const plainBand = (c, rows) => {
    const w = n + 1, p = [], uv = [], tris = [];
    rows.forEach(([row, y], j) => { for (let i = 0; i < w; i++) { const q = c.p[row * w + i], a = Math.atan2(q[0], q[2]); p.push([Math.sin(a) * R, y, Math.cos(a) * R]); uv.push(c.uv[row * w + i]); if (j && i) { const b = (j - 1) * w + i - 1; tris.push([b, b + 1, b + w + 1], [b, b + w + 1, b + w]); } } });
    const t = tris[0], nx = p[t[0]], e1 = [0, 1, 2].map((k) => p[t[1]][k] - nx[k]), e2 = [0, 1, 2].map((k) => p[t[2]][k] - nx[k]), cr = [e1[1] * e2[2] - e1[2] * e2[1], 0, e1[0] * e2[1] - e1[1] * e2[0]];
    if (cr[0] * nx[0] + cr[2] * nx[2] < 0) for (const q of tris) q.reverse();
    return { p, uv, tris, smooth: "w", part: c.part };
  };
  const plainDisc = (c, y) => ({ p: c.p.map(([x, , z]) => { const r = Math.hypot(x, z); return [x / r * R, y, z / r * R]; }), uv: c.uv, tris: c.tris, smooth: null, part: c.part });
  const plain = build([plainBand(wall, [[0, 0.0056], [5, 0.104]]), plainBand(low, [[0, 0], [3, 0.0056]]), plainBand(top, [[0, 0.104], [3, H]]), plainDisc(lid, H), plainDisc(base, 0)], { density });
  // What was left out: the rivet, and the rolled edge under each seam. They sit on one patch of the seam's texture.
  const spare = (c) => { c.uv = c.p.map(() => low.uv[n + 1]); return c; };
  const extra = build([
    spare(turned([0, 0.1074, 0.0085], up, [[0.0026, 0], [0.0025, 0.0009], [0.0016, 0.0014], [0, 0.0015]], 12, { ...side, smooth: "r", part: 5 })),
    ...[[0.0052, -1], [0.1046, 1]].map(([y, s]) => spare(ringOf([[R, y], [R + 0.0014, y - s * 0.0002], [R + 0.0021, y + s * 0.0004], [R + 0.0019, y + s * 0.0012], [R + 0.001, y + s * 0.0016]], { smooth: `c${y}`, part: 5, ref: (m) => { const r = Math.hypot(m[0], m[2]); return [m[0] / r * (R + 0.0009), y + s * 0.0007, m[2] / r * (R + 0.0009)]; } }))),
  ], { density });
  return { flat, full, plain, extra, density };
}
