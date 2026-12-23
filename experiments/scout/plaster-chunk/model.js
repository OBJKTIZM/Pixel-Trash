import * as THREE from "three";

// A fallen piece of old wall plaster: 260 x 190 x 24 mm, lying flat on three strips of wood lath.
// Everything is laid out in millimetres with the underside at y = 0 and the strips below it.

const TS = 512;          // texture size
const T = 24;            // slab thickness, mm
const LATH = { w: 35, t: 7, gap: 8, mid: 10, yaw: 0.05 };   // strips run along x, side by side

// Outline of the painted face (x, z), back edge first. P7-P8-P9 is the snapped corner.
// d = [mid ring offset, mid height, bottom ring offset]; offsets are outward, mm.
const OUT = [
  [-126, -90, -3, 13, -7],   // 0 back-left corner
  [ -64, -95,  1, 16, -5],
  [ -22, -85, -4, 10, -3],   // 2 notch
  [  42, -93,  2, 15, -8],
  [ 124, -89, -4,  9, -5],   // 4 back-right corner
  [ 130, -34,  0, 14, -9],
  [ 120, -12, -3, 11, -4],
  [ 128,  34, -4, 12, -9],   // 7 corner snapped off from here
  [ 101,  62, -4, 12, -9],
  [  76,  93, -4, 12, -9],   // 9 ...to here
  [  28,  87,  0, 15, -5],
  [ -40,  95, -3, 12, -7],
  [-121,  91,  0, 14, -6],   // 12 front-left corner
  [-130,  36, -5, 10, -4],
  [-122, -24,  1, 15, -8],
];
const ZS = 0.92;                                            // depth, so strips and slab fit the size
for (const p of OUT) p[1] *= ZS;
const N = OUT.length;

// ---------------------------------------------------------------- noise
const hash = (x, y, s) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const smooth = t => t * t * (3 - 2 * t);
const vnoise = (x, y, s) => {
  const ix = Math.floor(x), iy = Math.floor(y), fx = smooth(x - ix), fy = smooth(y - iy);
  const a = hash(ix, iy, s), b = hash(ix + 1, iy, s), c = hash(ix, iy + 1, s), d = hash(ix + 1, iy + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
};
const fbm = (x, y, s) => vnoise(x, y, s) * 0.55 + vnoise(x * 2.1, y * 2.1, s + 1) * 0.28 + vnoise(x * 4.3, y * 4.3, s + 2) * 0.17;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const step = (a, b, v) => smooth(clamp((v - a) / (b - a)));
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];
const segDist = (px, pz, a, b) => {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = clamp(((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz));
  return Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t);
};

// ---------------------------------------------------------------- rings
function rings() {
  const top = OUT.map(p => [p[0], T, p[1]]);
  const normals = OUT.map((p, i) => {
    const a = OUT[(i + N - 1) % N], b = OUT[(i + 1) % N];
    // outline runs back edge left to right, so outward is (dz, -dx)
    const n1 = new THREE.Vector2(p[1] - a[1], a[0] - p[0]).normalize();
    const n2 = new THREE.Vector2(b[1] - p[1], p[0] - b[0]).normalize();
    return n1.add(n2).normalize();
  });
  const mid = OUT.map((p, i) => [p[0] + normals[i].x * p[2], p[3], p[1] + normals[i].y * p[2]]);
  const bot = OUT.map((p, i) => [p[0] + normals[i].x * p[4], 0, p[1] + normals[i].y * p[4]]);
  return { top, mid, bot };
}

// x of the underside's right-hand edge at a given z
function edgeX(bot, z) {
  let best = -Infinity;
  for (let i = 0; i < N; i++) {
    const a = bot[i], b = bot[(i + 1) % N];
    if ((a[2] - z) * (b[2] - z) > 0 || a[2] === b[2]) continue;
    best = Math.max(best, a[0] + (b[0] - a[0]) * (z - a[2]) / (b[2] - a[2]));
  }
  return best;
}

export default function make() {
  const { top, mid, bot } = rings();
  const pos = [], uv = [];
  const V = a => new THREE.Vector3(a[0], a[1], a[2]);
  const tri = (p, t, hint) => {
    const n = V(p[1]).sub(V(p[0])).cross(V(p[2]).sub(V(p[0])));
    const order = n.dot(V(hint)) < 0 ? [0, 2, 1] : [0, 1, 2];
    for (const k of order) { pos.push(...p[k]); uv.push(t[k][0] / TS, 1 - t[k][1] / TS); }
  };
  const quad = (p, t, hint) => {
    tri([p[0], p[1], p[2]], [t[0], t[1], t[2]], hint);
    tri([p[0], p[2], p[3]], [t[0], t[2], t[3]], hint);
  };
  const poly = (pts, flat, t, hint) => {
    const f = THREE.ShapeUtils.triangulateShape(flat.map(q => new THREE.Vector2(q[0], q[1])), []);
    for (const [a, b, c] of f) tri([pts[a], pts[b], pts[c]], [t[a], t[b], t[c]], hint);
  };

  // ---- painted face and underside
  const faceUV = p => [(p[0] + 133) * 1.45, (p[2] + 98) * 1.45];
  const underUV = p => [394 + (p[2] + 98) * 0.58, 4 + (p[0] + 133) * 0.58];
  poly(top, top.map(p => [p[0], p[2]]), top.map(faceUV), [0, 1, 0]);
  poly(bot, bot.map(p => [p[0], p[2]]), bot.map(underUV), [0, -1, 0]);

  // ---- broken edges: two bands, unrolled into rows of the texture
  const SC = 1.45, ROW = [292, 334, 376], H = 38;
  let row = 0, cur = 2;
  const sideAt = [];                                        // where each segment landed
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    const len = Math.hypot(top[j][0] - top[i][0], top[j][2] - top[i][2]) * SC;
    if (cur + len > TS - 4) { row++; cur = 2; }
    const u0 = cur, u1 = cur + len;
    sideAt[i] = { u0, u1, y: ROW[row] };
    cur = u1 + 1;
    const v = y => ROW[row] + 1 + (T - y) * (H - 2) / T;
    const hint = [top[j][2] - top[i][2], 0, top[i][0] - top[j][0]];
    for (const [a, b] of [[top, mid], [mid, bot]]) {
      quad([a[i], a[j], b[j], b[i]], [[u0, v(a[i][1])], [u1, v(a[j][1])], [u1, v(b[j][1])], [u0, v(b[i][1])]], hint);
    }
  }

  // ---- three laths flat against the underside, broken off past the right-hand edge
  const lathU = x => (x + 150) * 1.6;
  const exits = [];
  function pointIn(pts, x, y) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const a = pts[i], b = pts[j];
      if ((a[1] > y) !== (b[1] > y) && x < a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])) inside = !inside;
    }
    return inside;
  }
  // a plan shape of [x, across 0..1], one lath thick
  function lath({ z, tip, tail, rowY }) {
    const zAt = (x, a) => z + x * LATH.yaw + (a - 0.5) * LATH.w;
    const P = (q, side) => [q[0], -side * LATH.t, zAt(q[0], q[1])];
    const outline = [...tip, [tail[1], 1], [tail[0], 0]];
    const flat = outline.map(q => [q[0], q[1] * LATH.w]);
    const faceT = q => [lathU(q[0]), rowY + 1 + q[1] * 18];
    poly(outline.map(q => P(q, 1)), flat, outline.map(faceT), [0, -1, 0]);
    for (let i = 0; i < outline.length; i++) {
      const p = outline[i], q = outline[(i + 1) % outline.length];
      const dx = q[0] - p[0], da = (q[1] - p[1]) * LATH.w, L = Math.hypot(dx, da);
      const mx = (p[0] + q[0]) / 2, ma = (p[1] + q[1]) / 2 * LATH.w;
      let ox = da / L, oa = -dx / L;                        // outward, in plan
      if (pointIn(flat, mx + ox * 0.3, ma + oa * 0.3)) { ox = -ox; oa = -oa; }
      const t = i < tip.length - 1
        ? [[4 + p[1] * 56, 486], [4 + q[1] * 56, 486], [4 + q[1] * 56, 508], [4 + p[1] * 56, 508]]
        : [[lathU(p[0]), rowY + 2], [lathU(q[0]), rowY + 2], [lathU(q[0]), rowY + 9], [lathU(p[0]), rowY + 9]];
      quad([P(p, 0), P(q, 0), P(q, 1), P(p, 1)], t, [ox, 0, oa + ox * LATH.yaw]);
    }
    // the face against the slab, only where it shows past the edge
    const xAt = a => {
      let x = 100;
      for (let k = 0; k < 3; k++) x = edgeX(bot, zAt(x, a)) - 2;
      return x;
    };
    const xa = xAt(0), xb = xAt(1);
    const cap = [[xa, 0], ...tip, [xb, 1]];
    poly(cap.map(q => P(q, 0)), cap.map(q => [q[0], q[1] * LATH.w]), cap.map(faceT), [0, 1, 0]);
    exits.push({ row: rowY, x: (xa + xb) / 2 });
  }
  const pitch = LATH.w + LATH.gap;
  lath({ z: LATH.mid - pitch, rowY: 418, tail: [-117, -106], tip: [[150, 0], [147, 0.48], [127, 0.56], [137, 1]] });
  lath({ z: LATH.mid,         rowY: 439, tail: [-104, -116], tip: [[131, 0], [135, 0.52], [151, 0.78], [129, 1]] });
  lath({ z: LATH.mid + pitch, rowY: 460, tail: [-112, -101], tip: [[152, 0], [130, 0.3], [138, 0.64], [120, 1]] });

  // ---------------------------------------------------------------- texture
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TS;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(TS, TS);
  const put = (x, y, c) => {
    const k = (y * TS + x) * 4;
    img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2]; img.data[k + 3] = 255;
  };
  const grain = (x, y, c, amt = 1) => {
    const g = 1 + ((hash(x, y, 7) - 0.5) * 0.06 + (vnoise(x / 2.3, y / 2.3, 8) - 0.5) * 0.05) * amt;
    return [c[0] * g, c[1] * g, c[2] * g];
  };
  const CHALK = [198, 191, 174], SAGE = [112, 128, 101], BASE = [154, 141, 119];
  const TEA = [116, 88, 60], DIRT = [112, 98, 78];

  // painted face
  const back = OUT.slice(0, 5), right = OUT.slice(4, 8);
  const distLine = (x, z, line) => Math.min(...line.slice(1).map((b, i) => segDist(x, z, line[i], b)));
  const paintAt = (x, z) => {                               // > 0 where paint has gone (mm)
    const rag = (fbm(x / 17, z / 17, 21) - 0.5) * 32 + (fbm(x / 6, z / 6, 31) - 0.5) * 13;
    const dB = distLine(x, z, back);
    const depthB = 38 * step(-92, -5, x) * (0.45 + 1.1 * vnoise(x / 34, 3.3, 4));
    const dR = distLine(x, z, right);
    const depthR = 30 * (1 - step(0, 44, z)) * (0.55 + 0.9 * vnoise(z / 26, 8.1, 5));
    const b = depthB > 2 ? depthB - dB + rag : -20;
    const r = depthR > 2 ? depthR - dR + rag : -20;
    return Math.max(b, r);
  };
  const flake = (x, z) => {                                 // centre of the paint flake under a point
    const C = 11, ix = Math.floor(x / C), iz = Math.floor(z / C);
    let best = 1e9, at;
    for (let i = ix - 1; i <= ix + 1; i++) for (let k = iz - 1; k <= iz + 1; k++) {
      const cx = (i + hash(i, k, 23)) * C, cz = (k + hash(i, k, 24)) * C, d = (cx - x) ** 2 + (cz - z) ** 2;
      if (d < best) { best = d; at = [cx, cz]; }
    }
    return at;
  };
  for (let py = 0; py < 288; py++) for (let px = 0; px < 390; px++) {
    const x = px / 1.45 - 133, z = py / 1.45 - 98;
    const slow = (fbm(x / 55, z / 55, 11) - 0.5);
    const f = flake(x + (vnoise(x / 4, z / 4, 25) - 0.5) * 3, z + (vnoise(x / 4, z / 4, 26) - 0.5) * 3);
    const gone = paintAt(x + (f[0] - x) * 0.6, z + (f[1] - z) * 0.6);
    let paint = mix(SAGE, [134, 143, 120], step(0.45, 0.75, fbm(x / 40, z / 40, 13)) * 0.6);
    paint = paint.map(v => v * (1 + slow * 0.12));
    let white = CHALK.map(v => v * (1 + (fbm(x / 22, z / 22, 15) - 0.5) * 0.13));
    // the paint film has a little thickness: it shades the chalk beside it
    const lip = step(-2.6, 0, gone) * (1 - step(-0.3, 0.3, gone));
    paint = paint.map(v => v * (1 + lip * 0.1));
    white = white.map(v => v * (1 - 0.22 * (1 - step(0.3, 3.4, gone))));
    let c = mix(paint, white, step(-0.35, 0.35, gone));

    // water stain from the front-left corner
    const warp = (fbm(x / 26, z / 26, 41) - 0.5) * 44 + (fbm(x / 8, z / 8, 43) - 0.5) * 10;
    const r = Math.hypot((x + 126) * 0.85, z - 87) + warp;
    const body = (1 - step(62, 82, r)) * (0.2 + 0.3 * fbm(x / 18, z / 18, 45));
    const tide = Math.exp(-Math.pow((r - 71) / (3 + 5 * vnoise(x / 14, z / 14, 46)), 2)) * (0.25 + 0.55 * fbm(x / 12, z / 12, 47));
    const inner = Math.exp(-Math.pow((r - 41) / 6, 2)) * 0.22 * fbm(x / 10, z / 10, 48);
    c = mix(c, TEA, clamp(body + tide + inner, 0, 0.78));
    // old grime settled along the broken rim
    let dEdge = 1e9;
    for (let i = 0; i < N; i++) dEdge = Math.min(dEdge, segDist(x, z, OUT[i], OUT[(i + 1) % N]));
    c = mix(c, DIRT, (1 - step(0, 11, dEdge)) * 0.4 * fbm(x / 13, z / 13, 51));
    const bite = (fbm(x / 9, z / 9, 52) - 0.45) * 30 * step(0.48, 0.68, vnoise(x / 40, z / 40, 54)) - 0.9 - dEdge;   // crumbled away along the rim
    c = mix(c, mix(CHALK, BASE, step(0.4, 0.62, fbm(x / 7, z / 7, 53))), step(-0.3, 0.5, bite));
    c = c.map(v => v * (1 - 0.16 * step(-1.8, -0.2, bite) * (1 - step(-0.2, 0.5, bite))));
    put(px, py, grain(px, py, c));
  }

  // underside: coarse base coat, with the hollows where other strips tore away
  for (let py = 0; py < 160; py++) for (let px = 390; px < TS; px++) {
    const z = (px - 394) / 0.58 - 98, x = (py - 4) / 0.58 - 133;
    const zz = z - x * LATH.yaw;
    let c = BASE.map(v => v * (1 + (fbm(x / 30, z / 30, 61) - 0.5) * 0.2));
    for (const lz of [-76, 96]) {
      const d = Math.abs(zz - lz + (fbm(x / 20, lz, 62) - 0.5) * 6);
      const inStrip = 1 - step(13, 17, d);
      c = mix(c, [146, 130, 106], inStrip * 0.6);
      c = mix(c, CHALK, Math.exp(-Math.pow((d - 19) / 3, 2)) * 0.45);
    }
    put(px, py, grain(px, py, c, 1.6));
  }

  // broken edges: white skim coat over the greyer, sandier base coat
  for (const y0 of ROW) for (let j = 0; j < H + 2; j++) for (let px = 0; px < TS; px++) {
    const py = y0 - 1 + j, mm = (j - 1) / 1.5;              // depth below the face
    const line = 7 + (fbm(px / 26, y0, 71) - 0.5) * 5;
    let c = mix(CHALK, BASE, step(line - 1.5, line + 1.5, mm));
    c = c.map(v => v * (1 + (fbm(px / 15, py / 9, 72) - 0.5) * 0.22));
    c = mix(c, DIRT, step(11, 24, mm) * 0.55 * fbm(px / 20, y0, 73));
    // hollows left by grit that fell out of the sandy coat
    const pit = fbm(px / 5, py / 4, 74);
    if (mm > line) c = c.map(v => v * (1 - 0.2 * step(0.62, 0.75, pit) + 0.1 * (1 - step(0.25, 0.38, pit))));
    c = c.map(v => v * (1 - 0.13 * Math.exp(-Math.pow((mm - line - 1) / 1.3, 2))));
    put(px, py, grain(px, py, c, mm > line ? 2 : 1));
  }

  // wood: long grain, greyed by age
  for (let py = 416; py < 482; py++) for (let px = 0; px < TS; px++) {
    const wav = (vnoise(px / 70, py / 40, 81) - 0.5) * 7;
    const g = fbm(px / 60, (py + wav) / 2.6, 82);
    let c = mix([82, 66, 48], [128, 108, 80], step(0.3, 0.7, g));
    c = mix(c, [112, 106, 95], step(0.45, 0.75, fbm(px / 45, py / 17, 83)) * 0.65);
    put(px, py, grain(px, py, c));
  }
  // broken ends: pale torn fibre
  for (let py = 482; py < TS; py++) for (let px = 0; px < TS; px++) {
    const g = fbm(px / 2.6, py / 14, 84);
    put(px, py, grain(px, py, mix([108, 85, 59], [146, 122, 87], step(0.25, 0.75, g))));
  }
  // rest of the sheet
  for (let py = 160; py < 290; py++) for (let px = 390; px < TS; px++) put(px, py, grain(px, py, BASE));

  // plaster still stuck to the strips where they leave the slab
  const blend = (px, py, c, a) => {
    if (px < 0 || py < 0 || px >= TS || py >= TS) return;
    const k = (py * TS + px) * 4;
    for (let q = 0; q < 3; q++) img.data[k + q] += (c[q] - img.data[k + q]) * a;
  };
  for (const e of exits) {
    const u = lathU(e.x);
    for (let py = e.row; py < e.row + 20; py++) for (let px = Math.floor(u - 40); px < u + 40; px++) {
      const d = Math.abs(px - u) + (fbm(px / 16, py / 13, 91) - 0.5) * 22;
      blend(px, py, CHALK, (1 - step(3, 24, d)) * (0.25 + 0.6 * step(0.35, 0.65, fbm(px / 5, py / 5, 93))));
    }
  }

  // snapped corner: a fresher, cleaner break
  for (const i of [7, 8]) {
    const s = sideAt[i];
    for (let py = s.y; py < s.y + H; py++) for (let px = Math.floor(s.u0); px < s.u1 + 1; px++)
      blend(px, py, [214, 208, 192], 0.45);
  }
  // the stain runs down the edge at its corner
  for (const [i, from] of [[11, 1], [12, 0]]) {
    const s = sideAt[i], len = (s.u1 - s.u0) / SC;
    for (let py = s.y; py < s.y + H; py++) for (let px = Math.floor(s.u0); px < s.u1 + 1; px++) {
      const along = (px - s.u0) / SC;
      const d = (from ? len - along : along) + (fbm(px / 11, py / 11, 92) - 0.5) * 30;
      blend(px, py, TEA, (1 - step(40, 76, d)) * 0.42);
    }
  }

  // one hairline crack from the front edge, thinning to nothing
  const crack = [[-6, 93], [-3, 80], [-5, 68], [4, 55], [7, 41], [6, 27], [13, 15], [14, 1], [21, -10], [20, -24], [25, -35], [32, -45], [33, -56]].map(p => [p[0], p[1] * ZS]);
  for (let i = 0; i < crack.length - 1; i++) {
    const a = crack[i], b = crack[i + 1];
    const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 3);
    for (let s = 0; s < steps; s++) {
      const t = (i + s / steps) / (crack.length - 1);
      const jx = (vnoise((i + s / steps) * 3.7, 0.5, 95) - 0.5) * 3;
      const cx = (a[0] + (b[0] - a[0]) * s / steps + jx + 133) * 1.45;
      const cz = (a[1] + (b[1] - a[1]) * s / steps + 98) * 1.45;
      const rad = 1.35 * (1 - t) + 0.25;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const px = Math.round(cx) + dx, py = Math.round(cz) + dy;
        const cover = clamp(rad + 0.4 - Math.hypot(px - cx, py - cz));
        blend(px, py, [78, 68, 54], cover * 0.5 * (1 - t * t * 0.8));
      }
    }
  }
  // ...and its notch in the front edge
  {
    const s = sideAt[10];
    const a = OUT[10], b = OUT[11];
    const u = s.u0 + (s.u1 - s.u0) * (a[0] - crack[0][0]) / (a[0] - b[0]);
    for (let j = 1; j < 26; j++) {
      const cx = u + (vnoise(j / 5, 2, 96) - 0.5) * 6;
      for (let dx = -2; dx <= 2; dx++)
        blend(Math.round(cx) + dx, s.y + j, [86, 74, 58], clamp(1.6 - Math.abs(Math.round(cx) + dx - cx)) * 0.5 * (1 - j / 28));
    }
  }
  ctx.putImageData(img, 0, 0);

  // ---------------------------------------------------------------- into metres
  for (let i = 0; i < pos.length; i++) pos[i] /= 1000;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  geo.computeVertexNormals();

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, roughness: 0.94, metalness: 0 }));
  mesh.name = "plaster_chunk";
  const group = new THREE.Group();
  group.name = "plaster chunk";
  group.add(mesh);
  return group;
}
