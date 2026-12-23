import * as THREE from "three";

// A faded teal bath towel dropped on the ground: one even grid, thick at the hem.
// The half at +X lies flat; the rest is shoved up toward the middle into four
// soft rolls, the second leaning over the first. Millimetres here; metres in the mesh.

const NU = 18, NV = 11; // cells along the towel and across it
const WIDE = 408, THICK = 12;
const TW = 1024, TH = 1024, SHEET_H = 900; // plain thread colour under SHEET_H

// The cut through the middle, from the flat end: [x, y, ridge it belongs to].
// Each roll is three corners round its top, then a valley.
const PROFILE = [
  [274, 12], [172, 12], [76, 13],
  [56, 49, 0], [32, 68, 0], [8, 50, 0], [-12, 15],
  [8, 82, 1], [-22, 110, 1], [-58, 94, 1], [-82, 17],
  [-88, 68, 2], [-116, 90, 2], [-146, 68, 2], [-166, 16],
  [-180, 58, 3], [-212, 78, 3], [-244, 55, 3], [-274, 12],
];
// across the width (w = 0 front, 1 back) each roll swells, sinks, runs askew and
// slumps lower towards the sides
const SWELL = [
  (w) => 0.96 + 0.18 * Math.sin(5.2 * w + 0.2),
  (w) => 0.88 + 0.13 * Math.sin(4.4 * w - 0.6),
  (w) => 0.92 + 0.18 * Math.sin(6.0 * w + 2.4),
  (w) => 0.86 + 0.22 * Math.sin(4.6 * w + 1.4),
];
const SLUMP = [0.5, 0.54, 0.5, 0.44];
const WANDER = [
  (w) => 26 * (w - 0.5) + 10 * Math.sin(5.5 * w + 0.6),
  (w) => -6 * (w - 0.5) + 11 * Math.sin(4.2 * w + 2.9),
  (w) => 30 * (w - 0.5) + 12 * Math.sin(5.0 * w + 3.4),
  (w) => -12 * (w - 0.5) + 8 * Math.sin(4.2 * w + 4.0),
];

// ---------- noise ----------
const hash = (x, y, z) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const smooth = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sstep = (a, b, x) => smooth(clamp((x - a) / (b - a)));
function noise(x, y, z = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const u = smooth(x - xi), v = smooth(y - yi), w = smooth(z - zi);
  const L = (k) => lerp(
    lerp(hash(xi, yi, k), hash(xi + 1, yi, k), u),
    lerp(hash(xi, yi + 1, k), hash(xi + 1, yi + 1, k), u), v);
  return lerp(L(zi), L(zi + 1), w);
}
const fbm = (x, y, z = 0) =>
  (noise(x, y, z) * 0.55 + noise(x * 2.13, y * 2.13, z * 2.13) * 0.3 + noise(x * 4.7, y * 4.7, z * 4.7) * 0.15);

// ---------- the sheet ----------
function place(i, w) {
  const [x, y, r] = PROFILE[i];
  let px = x, py = y, pz = (0.5 - w) * WIDE;
  if (r !== undefined) {
    const k = SWELL[r](w) * (1 - SLUMP[r] * Math.abs(2 * w - 1) ** 3.2);
    px += WANDER[r](w);
    if (i === 7) px -= 24 * Math.abs(2 * w - 1) ** 2; // the lean lets go at the sides
    py = THICK + (y - THICK) * k;
  } else if (i > 2 && i < NU) {
    // a valley moves with the rolls on both sides of it
    const a = PROFILE[i - 1][2], b = PROFILE[i + 1][2];
    px += (WANDER[a](w) + WANDER[b](w)) / 2;
    py += 13 * Math.abs(2 * w - 1) ** 2; // shallow at the sides, so the hem waves softly
  } else if (i === NU) {
    px += 5 * (Math.sin(5 * w + 1) - 1) * Math.sin(Math.PI * w);
  }
  // the sides draw in a little, in long soft curves, where the cloth is shoved up
  const shoved = clamp((i - 2) / 4);
  pz *= 1 - shoved * (0.025 + 0.02 * Math.sin(i * 0.75));
  return new THREE.Vector3(px, py, pz);
}

function buildSheet() {
  const P = Array.from({ length: NU + 1 }, (_, i) => Array.from({ length: NV + 1 }, (_, k) => place(i, k / NV)));
  // flat coordinates on the cloth, in mm: s along the towel, t across it
  const S = [0];
  for (let i = 1; i <= NU; i++) S.push(S[i - 1] + P[i].reduce((a, p, k) => a + p.distanceTo(P[i - 1][k]), 0) / (NV + 1));
  const verts = [], tris = [];
  const add = (p, s, t) => verts.push({ p, s, t }) - 1;
  const id = P.map((col, i) => col.map((p, k) => add(p, S[i], (k / NV - 0.5) * WIDE)));
  for (let i = 0; i < NU; i++)
    for (let k = 0; k < NV; k++) {
      const a = id[i][k], b = id[i + 1][k], c = id[i + 1][k + 1], d = id[i][k + 1];
      // wound so the top faces up; split along the shorter diagonal
      if (verts[a].p.distanceTo(verts[c].p) < verts[b].p.distanceTo(verts[d].p)) tris.push([a, c, b], [a, d, c]);
      else tris.push([a, d, b], [b, d, c]);
    }
  const normals = vertexNormals(verts, tris);
  // the hem: a rolled edge that gives the cloth its thickness
  const loop = []; // [along, across]
  for (let i = 0; i < NU; i++) loop.push([i, 0]);
  for (let k = 0; k < NV; k++) loop.push([NU, k]);
  for (let i = NU; i > 0; i--) loop.push([i, NV]);
  for (let k = NV; k > 0; k--) loop.push([0, k]);
  const rim = loop.map(([i, k]) => {
    const v = id[i][k], n = normals[v], p0 = P[i][k];
    // outwards, square to each edge, so the corners of the flat end stay square
    const out = new THREE.Vector3();
    if (i === 0) out.x += 1; if (i === NU) out.x -= 1;
    if (k === 0) out.z += 1; if (k === NV) out.z -= 1;
    const down = n.clone().negate().add(new THREE.Vector3(0, -2.2, 0)).normalize();
    const p = p0.clone().addScaledVector(out, 6).addScaledVector(down, THICK);
    if (p0.y < 16) p.y = 0;
    p.y = Math.max(0, p.y);
    return add(p, S[i] - out.x * 14, (k / NV - 0.5) * WIDE - out.z * 14);
  });
  const has = new Set(tris.flatMap(([a, b, c]) => [`${a},${b}`, `${b},${c}`, `${c},${a}`]));
  for (let j = 0; j < loop.length; j++) {
    const m = (j + 1) % loop.length;
    const a = id[loop[j][0]][loop[j][1]], b = id[loop[m][0]][loop[m][1]];
    const ra = rim[j], rb = rim[m];
    if (has.has(`${a},${b}`)) tris.push([b, a, ra], [b, ra, rb]);
    else tris.push([a, b, rb], [a, rb, ra]);
  }
  return { verts, tris, S, id, rim, loop };
}

function vertexNormals(verts, tris) {
  const n = verts.map(() => new THREE.Vector3());
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), f = new THREE.Vector3();
  for (const [a, b, c] of tris) {
    e1.subVectors(verts[b].p, verts[a].p); e2.subVectors(verts[c].p, verts[a].p);
    f.crossVectors(e1, e2);
    n[a].add(f); n[b].add(f); n[c].add(f);
  }
  return n.map((v) => v.normalize());
}

// ---------- soft shade baked from the folds ----------
const DIRS = Array.from({ length: 40 }, (_, k) => {
  const z = (k + 0.5) / 40, r = Math.sqrt(1 - z * z), a = k * 2.39996;
  return [r * Math.cos(a), r * Math.sin(a), z];
});
function makeOccluder(verts, tris) {
  const T = tris.map(([a, b, c]) => {
    const A = verts[a].p;
    return { A, e1: verts[b].p.clone().sub(A), e2: verts[c].p.clone().sub(A) };
  });
  const pv = new THREE.Vector3(), tv = new THREE.Vector3(), qv = new THREE.Vector3();
  const d = new THREE.Vector3(), o = new THREE.Vector3(), tx = new THREE.Vector3(), ty = new THREE.Vector3();
  return (p, n) => {
    const N = n.clone();
    tx.set(Math.abs(N.y) < 0.9 ? 0 : 1, Math.abs(N.y) < 0.9 ? 1 : 0, 0).cross(N).normalize();
    ty.crossVectors(N, tx);
    o.copy(p).addScaledVector(N, 2.5);
    let blocked = 0, total = 0;
    for (const [x, y, z] of DIRS) {
      d.set(0, 0, 0).addScaledVector(tx, x).addScaledVector(ty, y).addScaledVector(N, z);
      total += z;
      let best = 1e9;
      if (d.y < -0.02) best = (0.5 - o.y) / d.y;
      for (const t of T) {
        pv.crossVectors(d, t.e2);
        const det = t.e1.dot(pv); if (Math.abs(det) < 1e-6) continue;
        tv.subVectors(o, t.A);
        const u = tv.dot(pv) / det; if (u < 0 || u > 1) continue;
        qv.crossVectors(tv, t.e1);
        const v = d.dot(qv) / det; if (v < 0 || u + v > 1) continue;
        const dist = t.e2.dot(qv) / det;
        if (dist > 0.5 && dist < best) best = dist;
      }
      if (best < 140) blocked += z * (1 - best / 140);
    }
    return 1 - blocked / total;
  };
}

// ---------- paint ----------
function paint(sheet, toPx, info) {
  const { verts, tris } = sheet;
  const canvas = document.createElement("canvas"); canvas.width = TW; canvas.height = TH;
  const hcan = document.createElement("canvas"); hcan.width = TW; hcan.height = TH;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(TW, TH), D = img.data;
  const height = new Float32Array(TW * TH);

  const normals = vertexNormals(verts, tris);
  const occ = makeOccluder(verts, tris);
  const LV = 4;

  const BASE = [88, 112, 111], BAND = [139, 151, 143], HEM = [98, 121, 118];
  const mix = (c, d, a) => { c[0] += (d[0] - c[0]) * a; c[1] += (d[1] - c[1]) * a; c[2] += (d[2] - c[2]) * a; };
  const { sMax, valleys } = info;

  // bleach: a few faded areas gathered on the flat end [s, t, radius along, radius across, strength]
  const pale = [[52, -92, 52, 74, 0.55], [150, -40, 58, 62, 0.46], [118, 88, 34, 48, 0.36]];
  function colourAt(s, t, p, ao, out) {
    const X = p.x, Y = p.y, Z = p.z;
    // plain cloth: slow unevenness and a fine pile
    const slow = fbm(s / 120, t / 120, 3) - 0.5;
    const grain = noise(s / 2.2, t / 2.2, 1) - 0.5, grain2 = noise(s / 5, t / 5, 2) - 0.5;
    const c = [BASE[0] + slow * 16, BASE[1] + slow * 14, BASE[2] + slow * 9];
    let h = grain * 1.3 + grain2 * 0.8;

    // hem along both long sides and both ends
    const edgeT = Math.min(t - info.tLo(s), info.tHi(s) - t);
    const hem = 1 - sstep(16, 20, edgeT);
    if (hem > 0) mix(c, HEM, hem * 0.8);
    const stitch = Math.exp(-(((edgeT - 18) / 2.4) ** 2));
    mix(c, [58, 74, 74], stitch * 0.55);
    h += hem * 1.2 - stitch * 1.6;

    // the woven band, paler, ribbed, near each end
    for (const b0 of [58, sMax - 108]) {
      const b = s - b0;
      if (b > -10 && b < 66) {
        const inside = sstep(-1.5, 1.5, b) * (1 - sstep(54.5, 57.5, b)) * (1 - hem);
        mix(c, BAND, inside * 0.95);
        const rib = Math.sin((b / 7) * Math.PI * 2);
        const k = inside * sstep(9, 12, b) * (1 - sstep(44, 47, b));
        mix(c, rib > 0 ? [156, 166, 157] : [112, 128, 122], k * Math.abs(rib) * 0.55);
        h += inside * (-0.6) + k * rib * 1.2;
        for (const l of [-4, 4.5, 51, 60]) {
          const g = Math.exp(-(((b - l) / 2.3) ** 2)) * (1 - hem);
          mix(c, [66, 86, 86], g * 0.55); h -= g;
        }
      }
    }

    // paler worn fold tops, darker valleys
    const top = sstep(35, 115, Y) * sstep(0.6, 1, ao);
    mix(c, [137, 156, 150], top * 0.56);
    const shade = clamp((0.96 - ao) * 1.45);
    mix(c, [30, 39, 40], shade * 0.76);

    // contact shadow along the valleys, deepest under the leaning roll
    for (const [at, k, wide] of valleys) mix(c, [28, 36, 37], Math.exp(-(((s - at) / wide) ** 2)) * k);

    // one soft brown stain over about a third, its dried rim a little darker
    const wob = (fbm(s / 75, t / 75, 9) - 0.5) * 0.55 + (noise(s / 17, t / 17, 6) - 0.5) * 0.09;
    const dist = Math.hypot((s - 455) / 215, (t - 55) / 175) + wob;
    const stain = 1 - sstep(0.88, 1.03, dist);
    if (stain > 0) mix(c, [92, 73, 52], stain * clamp(0.6 + (fbm(s / 55, t / 55, 4) - 0.5) * 0.7, 0.4, 0.76));
    const rimW = Math.exp(-(((dist - 0.93) / (0.035 + 0.04 * noise(s / 30, t / 30, 3))) ** 2));
    mix(c, [70, 53, 36], rimW * (0.22 + 0.3 * noise(s / 70, t / 70, 5)));

    // bleach, one end only: faded, with soft broken edges
    const fray = (fbm(s / 26, t / 26, 8) - 0.5) * 0.9 + (noise(s / 6, t / 6, 9) - 0.5) * 0.14;
    for (const [ss, tt, rs, rt, k] of pale) {
      const dd = Math.hypot((s - ss) / rs, (t - tt) / rt) + fray;
      mix(c, [156, 162, 146], (1 - sstep(0.25, 1.15, dd)) * k);
    }

    // black mildew, low down, in two colonies
    const low = 1 - sstep(20, 58, Y);
    if (low > 0) {
      const where = Math.max(
        1 - sstep(60, 155, Math.hypot(X + 215, Z - 200)),
        1 - sstep(30, 110, Math.hypot(X - 20, Z - 205)),
        1 - sstep(40, 120, Math.hypot(X + 120, Z + 200)));
      const m = low * where;
      if (m > 0) {
        const haze = sstep(0.36, 0.72, fbm(X / 22, Y / 22, Z / 22 + 2));
        mix(c, [48, 54, 45], m * haze * 0.72);
        const dot = sstep(0.6, 0.86, noise(X / 3, Y / 3, Z / 3)) * sstep(0.2, 0.7, m * (0.3 + haze));
        mix(c, [30, 34, 28], dot * 0.8);
      }
    }

    const g = 1 + grain * 0.13 + grain2 * 0.07;
    out[0] = c[0] * g; out[1] = c[1] * g; out[2] = c[2] * g;
    return h;
  }

  // background
  for (let i = 0; i < TW * TH; i++) D.set([BASE[0], BASE[1], BASE[2], 255], i * 4);

  const out = [0, 0, 0];
  const bary = new THREE.Vector3(), P = new THREE.Vector3();
  for (const [a, b, c] of tris) {
    // shade sampled on a small grid over the triangle
    const grid = [];
    for (let i = 0; i <= LV; i++) {
      grid[i] = [];
      for (let j = 0; j <= LV - i; j++) {
        const u = i / LV, v = j / LV, w = 1 - u - v;
        const p = new THREE.Vector3().addScaledVector(verts[a].p, w).addScaledVector(verts[b].p, u).addScaledVector(verts[c].p, v);
        const n = new THREE.Vector3().addScaledVector(normals[a], w).addScaledVector(normals[b], u).addScaledVector(normals[c], v).normalize();
        grid[i][j] = occ(p, n);
      }
    }
    const aoAt = (u, v) => {
      let x = clamp(u) * LV, y = clamp(v) * LV;
      if (x + y > LV) { const k = LV / (x + y); x *= k; y *= k; }
      let i = Math.min(Math.floor(x), LV - 1), j = Math.min(Math.floor(y), LV - 1 - i);
      j = Math.max(j, 0);
      const fx = x - i, fy = y - j;
      if (fx + fy <= 1 || i + j >= LV - 1) return grid[i][j] * (1 - fx - fy) + grid[i + 1][j] * fx + grid[i][j + 1] * fy;
      return grid[i + 1][j + 1] * (fx + fy - 1) + grid[i + 1][j] * (1 - fy) + grid[i][j + 1] * (1 - fx);
    };
    const q = [a, b, c].map((k) => toPx(verts[k].s, verts[k].t));
    const [[x0, y0], [x1, y1], [x2, y2]] = q;
    const den = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2);
    if (Math.abs(den) < 1e-6) continue;
    const pad = 2;
    const minx = Math.max(0, Math.floor(Math.min(x0, x1, x2)) - pad), maxx = Math.min(TW - 1, Math.ceil(Math.max(x0, x1, x2)) + pad);
    const miny = Math.max(0, Math.floor(Math.min(y0, y1, y2)) - pad), maxy = Math.min(SHEET_H - 1, Math.ceil(Math.max(y0, y1, y2)) + pad);
    const len = [Math.hypot(x2 - x1, y2 - y1), Math.hypot(x0 - x2, y0 - y2), Math.hypot(x1 - x0, y1 - y0)];
    const alt = len.map((l) => Math.abs(den) / (l || 1));
    for (let y = miny; y <= maxy; y++)
      for (let x = minx; x <= maxx; x++) {
        const l0 = ((y1 - y2) * (x + 0.5 - x2) + (x2 - x1) * (y + 0.5 - y2)) / den;
        const l1 = ((y2 - y0) * (x + 0.5 - x2) + (x0 - x2) * (y + 0.5 - y2)) / den;
        const l2 = 1 - l0 - l1;
        // a couple of pixels of bleed past the edges, never over real texels
        const off = Math.max(-l0 * alt[0], -l1 * alt[1], -l2 * alt[2]);
        if (off > pad) continue;
        const k = y * TW + x;
        if (off > 0 && height[k] !== 0) continue;
        bary.set(l0, l1, l2);
        P.set(0, 0, 0).addScaledVector(verts[a].p, l0).addScaledVector(verts[b].p, l1).addScaledVector(verts[c].p, l2);
        const s = verts[a].s * l0 + verts[b].s * l1 + verts[c].s * l2;
        const t = verts[a].t * l0 + verts[b].t * l1 + verts[c].t * l2;
        const h = colourAt(s, t, P, aoAt(l1, l2), out);
        D[k * 4] = out[0]; D[k * 4 + 1] = out[1]; D[k * 4 + 2] = out[2]; D[k * 4 + 3] = 255;
        height[k] = h || 1e-4;
      }
  }
  ctx.putImageData(img, 0, 0);

  ctx.fillStyle = "#6c8481"; ctx.fillRect(0, SHEET_H, TW, TH - SHEET_H);

  // normal map from the height of pile, hem, band
  const hc = hcan.getContext("2d"), nm = hc.createImageData(TW, TH);
  const at = (x, y) => height[clamp(y, 0, TH - 1) * TW + clamp(x, 0, TW - 1)];
  for (let y = 0; y < TH; y++)
    for (let x = 0; x < TW; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * 0.34, dy = (at(x, y + 1) - at(x, y - 1)) * 0.34;
      const l = Math.hypot(dx, dy, 1);
      nm.data.set([128 - (dx / l) * 127, 128 + (dy / l) * 127, 128 + 127 / l, 255], (y * TW + x) * 4);
    }
  hc.putImageData(nm, 0, 0);
  return [canvas, hcan];
}

export default function make() {
  const sheet = buildSheet();
  const { verts, tris, S, rim, loop } = sheet;
  const sMax = S[NU], sMin = -14, sHi = sMax + 14, tMin = -WIDE / 2 - 14, tMax = WIDE / 2 + 14;
  const toPx = (s, t) => [4 + ((s - sMin) / (sHi - sMin)) * (TW - 8), 4 + ((t - tMin) / (tMax - tMin)) * (SHEET_H - 10)];
  const [canvas, ncanvas] = paint(sheet, toPx, { sMax, tLo: () => -WIDE / 2, tHi: () => WIDE / 2,
    valleys: [[S[6], 0.62, 26], [S[10], 0.4, 17], [S[14], 0.36, 17]] });

  // ---------- geometry out ----------
  const pos = [], uv = [], index = [];
  const push = (p, px, py) => { pos.push(p.x, p.y, p.z); uv.push(px / TW, 1 - py / TH); return pos.length / 3 - 1; };
  for (const v of verts) push(v.p, ...toPx(v.s, v.t));
  for (const t of tris) index.push(...t);

  // a few short threads pulled out of the hem, each two flat pieces
  const thread = (i, k, ...steps) => {
    const start = verts[rim[loop.findIndex(([a, b]) => a === i && b === k)]].p;
    const pts = [start.clone().setY(start.y + 3), ...steps.map(([x, y, z]) => new THREE.Vector3(start.x + x, y, start.z + z))];
    let prev = null;
    pts.forEach((p, n) => {
      const dir = pts[Math.min(n + 1, pts.length - 1)].clone().sub(pts[Math.max(n - 1, 0)]).normalize();
      const side = dir.clone().cross(new THREE.Vector3(0.2, 1, 0.3)).normalize();
      const half = n === pts.length - 1 ? 1 : 2.3;
      const a = push(p.clone().addScaledVector(side, half), 40 + n * 30, SHEET_H + 30);
      const b = push(p.clone().addScaledVector(side, -half), 40 + n * 30, SHEET_H + 70);
      if (prev) index.push(prev[0], prev[1], b, prev[0], b, a);
      prev = [a, b];
    });
  };
  thread(0, 2, [7, 1.2, 3], [11, 1, 12]);
  thread(0, 3, [6, 1.2, -5], [12, 1, -5]);
  thread(0, 8, [8, 1.2, 1], [10, 1, -12]);
  thread(1, 0, [3, 1.2, 11], [14, 1, 17]);
  thread(14, 0, [-5, 4, 9], [-3, 1, 20]);
  thread(18, 4, [-6, 1.2, 4], [-9, 1, 14]);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos.map((v) => v / 1000), 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(ncanvas);
  normalMap.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.96, metalness: 0, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "towel";
  const group = new THREE.Group();
  group.name = "towel";
  group.add(mesh);
  return group;
}
