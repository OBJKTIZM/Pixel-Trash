import * as THREE from "three";

// Two bottles slumped into one lump. X runs along the lump: the clean break at -X,
// the surviving neck at +X, the other bottle's base on the front (+Z).

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TEX = 512;

// ---------- shape ----------
// Body rings run: bottom front, front, up over the top, back, bottom middle (index 9).
const R0 = [ // the break edge: a slanting cut that shows from the front and above, its outline curved so the face is too
  [-0.074, 0, 0.024], [-0.062, 0.012, 0.039], [-0.047, 0.035, 0.032], [-0.043, 0.051, 0.014], [-0.055, 0.060, -0.009],
  [-0.074, 0.053, -0.028], [-0.090, 0.035, -0.042], [-0.096, 0.014, -0.048], [-0.092, 0, -0.033],
];
const R1 = [
  [-0.029, 0, 0.037], [-0.031, 0.010, 0.048], [-0.033, 0.038, 0.040], [-0.033, 0.058, 0.019], [-0.035, 0.060, -0.009],
  [-0.040, 0.056, -0.033], [-0.046, 0.033, -0.052], [-0.047, 0.010, -0.060], [-0.043, 0, -0.048], [-0.045, 0, -0.008],
];
const R2 = [ // the hump where one bottle lies over the other
  [0.026, 0, 0.033], [0.031, 0.011, 0.043], [0.030, 0.038, 0.035], [0.019, 0.064, 0.017], [0.010, 0.070, -0.008],
  [0.006, 0.060, -0.031], [0.006, 0.037, -0.048], [0.008, 0.012, -0.055], [0.010, 0, -0.043], [0.010, 0, -0.006],
];

// The neck droops to rest on its lip, bent a little toward the back.
const lipEnd = V(0.096, 0.0180, -0.015);
const neckAxis = V(1, -0.085, -0.07).normalize();
const side = V(0, 0, 1).addScaledVector(neckAxis, -neckAxis.z).normalize();
const up = new THREE.Vector3().crossVectors(side, neckAxis).normalize();
function neckRing(centre, r) {
  return Array.from({ length: 8 }, (_, k) => {
    const a = (k / 8) * Math.PI * 2;
    return centre.clone().addScaledVector(up, -Math.cos(a) * r).addScaledVector(side, Math.sin(a) * r);
  });
}
const along = (d) => lipEnd.clone().addScaledVector(neckAxis, -d);
const N0 = neckRing(V(0.043, 0.0255, -0.0110), 0.0215);
const N1 = neckRing(along(0.0135), 0.0136);
const L0 = neckRing(along(0.0120), 0.0181);
const L1 = neckRing(lipEnd, 0.0176);
const bore = along(0.008);

// The other bottle's base: a ten-sided disc leaning back, so it shows from above.
const DC = V(-0.001, 0.0300, 0.0610);
const Dn = V(-0.04, 0.42, 0.905).normalize();
const Da = V(1, 0, 0).addScaledVector(Dn, -Dn.x).normalize();
const Db = new THREE.Vector3().crossVectors(Dn, Da).normalize();
const DRx = 0.0300, DRy = 0.0276;
const DISC = Array.from({ length: 10 }, (_, k) => {
  const a = Math.PI * 1.5 - (k / 10) * Math.PI * 2;
  return DC.clone().addScaledVector(Da, Math.cos(a) * DRx).addScaledVector(Db, Math.sin(a) * DRy);
});

// ---------- texture layout ----------
// Chart A (left): the lump unrolled. u = along it, t = around it.
const A = { x: 4, y: 4, w: 340, h: 504, s0: -0.096, s1: 0.108 };
const uvA = (s, t) => [A.x + ((s - A.s0) / (A.s1 - A.s0)) * A.w, A.y + (1 - t) * A.h];
// Charts on the right: break face, base disc, mouth.
const Bn = V(-0.70, 0.45, 0.55).normalize();
const Bu = V(0, 1, 0).cross(Bn).normalize();
const Bv = new THREE.Vector3().crossVectors(Bn, Bu);
const uvBreak = (p) => { const d = p.clone().sub(V(-0.069, 0.029, -0.004)); return [430 + d.dot(Bu) * 1500, 110 - d.dot(Bv) * 1500]; };
const uvDisc = (p) => { const d = p.clone().sub(DC); return [430 + d.dot(Da) * 2300, 282 - d.dot(Db) * 2300]; };
const uvMouth = (p) => { const d = p.clone().sub(lipEnd); return [430 + d.dot(side) * 2500, 430 - d.dot(up) * 2500]; };

// ---------- mesh ----------
const tris = [];
const tri = (group, a, b, c) => tris.push({ group, c: [a, b, c] });
const vert = (p, uv) => ({ p, uv });

// Stitch two closed rings by their position around (t).
function zip(group, ra, rb) {
  const n = ra.length, m = rb.length;
  const at = (r, i) => (i < r.length ? r[i] : { ...r[0], uv: r[0].wrap || r[0].uv });
  let i = 0, k = 0;
  while (i < n || k < m) {
    const na = i < n ? (i + 1) / n : 9, nb = k < m ? (k + 1) / m : 9;
    if (na <= nb) { tri(group, at(ra, i), at(rb, k), at(ra, i + 1)); i++; }
    else { tri(group, at(ra, i), at(rb, k), at(rb, k + 1)); k++; }
  }
}

// Body rings reordered to start at the bottom middle.
const order = [9, 0, 1, 2, 3, 4, 5, 6, 7, 8];
function bodyRing(R) {
  return order.map((idx, i) => {
    const p = V(...R[idx]);
    const o = vert(p, uvA(p.x, i / 10));
    if (i === 0) o.wrap = uvA(p.x, 1);
    return o;
  });
}
const b1 = bodyRing(R1), b2 = bodyRing(R2);
// the break ring has nine corners: it has no bottom middle
const b0 = R0.map((r, idx) => {
  const i = idx + 1, p = V(...r);
  return vert(p, uvA(p.x, i / 10));
});

// Body side faces, leaving a window for the base on the front.
function quad(ra, rb, i) {
  const j = (i + 1) % 10;
  const wrapped = (o) => (j === 0 ? { p: o.p, uv: o.wrap } : o);
  const g = i === 0 || i === 1 || i === 9 ? "under" : "body";
  // turn the diagonal on the back half so the facets don't all lean one way
  if (i >= 6) { tri(g, ra[i], rb[i], wrapped(ra[j])); tri(g, rb[i], wrapped(rb[j]), wrapped(ra[j])); }
  else { tri(g, ra[i], rb[i], wrapped(rb[j])); tri(g, ra[i], wrapped(rb[j]), wrapped(ra[j])); }
}
for (let i = 0; i < 10; i++) if (i !== 2 && i !== 3) quad(b1, b2, i);

// break ring (9) to the first full ring (10)
const c0 = [null, ...b0]; // same numbering as the full rings
for (let i = 1; i < 9; i++) quad(c0, b1, i);
tri("under", b0[8], b1[9], { p: b1[0].p, uv: b1[0].wrap });
tri("under", b0[8], { p: b1[0].p, uv: b1[0].wrap }, { p: b0[0].p, uv: uvA(b0[0].p.x, 1) });
tri("under", b0[0], b1[0], b1[1]);

// Flare from the window out to the base rim.
const hole = [b1[2], b1[3], b1[4], b2[4], b2[3], b2[2]];
const discBand = DISC.map((p, k) => {
  const a = Math.PI * 1.5 - (k / 10) * Math.PI * 2;
  return vert(p, uvA(-0.001 + Math.cos(a) * 0.019, 0.3 + Math.sin(a) * 0.07));
});
zip("body", hole, discBand);
// base face: strip across the disc
const disc = DISC.map((p) => vert(p, uvDisc(p)));
for (const [a, b, c] of [[0, 1, 9], [1, 2, 9], [2, 8, 9], [2, 3, 8], [3, 7, 8], [3, 4, 7], [4, 6, 7], [4, 5, 6]])
  tri("disc", disc[a], disc[c], disc[b]);

// The broken face, in level strips.
const cap = R0.map((r) => vert(V(...r), uvBreak(V(...r))));
for (const [a, b, c] of [[0, 1, 8], [1, 7, 8], [1, 2, 7], [2, 6, 7], [2, 3, 6], [3, 5, 6], [3, 4, 5]])
  tri("break", cap[a], cap[b], cap[c]);

// Shoulder, neck and lip.
function neckVerts(ring, s) {
  return ring.map((p, k) => {
    const o = vert(p, uvA(s, k / 8));
    if (k === 0) o.wrap = uvA(s, 1);
    return o;
  });
}
zip("body", b2, neckVerts(N0, 0.043));
zip("body", neckVerts(N0, 0.043), neckVerts(N1, 0.0825));
zip("step", neckVerts(N1, 0.0825), neckVerts(L0, 0.0895));
zip("lip", neckVerts(L0, 0.0895), neckVerts(L1, 0.105));
const mouth = L1.map((p) => vert(p, uvMouth(p)));
for (let k = 0; k < 8; k++) tri("mouth", mouth[k], vert(bore, uvMouth(bore)), mouth[(k + 1) % 8]);

// Smooth normals within a group, hard edges between groups.
const key = (g, p) => `${g}|${p.x.toFixed(5)},${p.y.toFixed(5)},${p.z.toFixed(5)}`;
const sums = new Map();
for (const t of tris) {
  const [a, b, c] = t.c.map((v) => v.p);
  t.n = new THREE.Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize();
  [[a, b, c], [b, c, a], [c, a, b]].forEach(([p, q, r]) => {
    const w = q.clone().sub(p).angleTo(r.clone().sub(p));
    const k = key(t.group, p);
    if (!sums.has(k)) sums.set(k, new THREE.Vector3());
    sums.get(k).addScaledVector(t.n, w);
  });
}
for (const t of tris) t.normals = t.c.map((v) => sums.get(key(t.group, v.p)).clone().normalize());

// ---------- paint (every texel is coloured from its place in space) ----------
const hash = (x, y, z) => {
  let h = (x * 374761393 + y * 668265263 + z * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
function noise(p, scale, seed = 0) {
  const x = p.x / scale + seed * 17.3, y = p.y / scale + seed * 5.1, z = p.z / scale + seed * 9.7;
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const s = (t) => t * t * (3 - 2 * t);
  const fx = s(x - xi), fy = s(y - yi), fz = s(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return l(l(l(c(0, 0, 0), c(1, 0, 0), fx), l(c(0, 1, 0), c(1, 1, 0), fx), fy),
    l(l(c(0, 0, 1), c(1, 0, 1), fx), l(c(0, 1, 1), c(1, 1, 1), fx), fy), fz);
}
const fbm = (p, scale, seed) => noise(p, scale, seed) * 0.55 + noise(p, scale * 0.42, seed + 1) * 0.3 + noise(p, scale * 0.17, seed + 2) * 0.15;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];

const edge = R0.map((r) => V(...r));
function breakDistance(p) {
  let best = 1;
  const l = new THREE.Line3(), q = new THREE.Vector3();
  for (let i = 0; i < 9; i++) {
    l.set(edge[i], edge[(i + 1) % 9]).closestPointToPoint(p, true, q);
    best = Math.min(best, q.distanceTo(p));
  }
  return best;
}

function paint(p, n, group) {
  // two bottles, two greens, run into each other
  const join = p.x - 0.004 + p.z * 0.55 + (fbm(p, 0.035, 3) - 0.5) * 0.034;
  let col = mix([39, 63, 45], [61, 74, 39], sm(-0.007, 0.007, join));
  // slow unevenness and dragged flow streaks
  const flow = V(p.x * 0.22, p.y, p.z);
  col = mix(col, [23, 39, 27], sm(0.5, 0.82, fbm(p, 0.030, 7)) * 0.65);
  col = mix(col, [76, 92, 50], sm(0.58, 0.85, noise(flow, 0.009, 11)) * 0.26);
  let grain = 1 + (noise(p, 0.0016, 21) - 0.5) * 0.11 + (noise(p, 0.022, 23) - 0.5) * 0.14;

  if (group === "body" || group === "under") {
    // the fold where one bottle slumped over the other
    const fade = sm(0.010, 0.030, p.y) * (1 - sm(0.022, 0.042, -p.z)) * (0.75 + 0.25 * noise(p, 0.03, 31));
    const w = 0.0018 + noise(p, 0.018, 33) * 0.0028;
    col = mix(col, [18, 32, 20], Math.exp(-((join / w) ** 2)) * fade * 0.8);
    col = mix(col, [126, 145, 82], Math.exp(-(((join - w * 1.7) / w) ** 2)) * fade * 0.55);
    // faint mould seam left along the neck
    if (p.x > 0.048) {
      const seam = (p.z + 0.011 + (p.x - 0.045) * 0.07 - 0.009) / 0.0013;
      col = mix(col, [118, 138, 76], Math.exp(-seam * seam) * sm(0.02, 0.03, p.y) * 0.55);
    }
  }

  if (group === "disc") {
    const d = p.clone().sub(DC);
    const a = d.dot(Da) / DRx, b = d.dot(Db) / DRy;
    const r = Math.hypot(a, b), lit = r > 0 ? b / r : 0; // +1 at the top
    col = mix(col, [38, 59, 39], 0.55);
    // punt: hollow, dark above and catching light below
    col = mix(col, lit > 0 ? [17, 30, 19] : [88, 108, 62], (1 - sm(0.36, 0.5, r)) * sm(0.06, 0.4, r) * Math.abs(lit) * 0.75);
    // standing ring, raised and rubbed pale
    const ring = Math.exp(-(((r - 0.68) / 0.075) ** 2));
    col = mix(col, [104, 120, 84], ring * (0.28 + 0.42 * Math.max(0, lit) + 0.15 * noise(p, 0.01, 39)));
    col = mix(col, [15, 27, 17], Math.exp(-(((r - 0.55) / 0.055) ** 2)) * (0.3 + 0.35 * Math.max(0, lit)));
    col = mix(col, [17, 29, 19], Math.exp(-(((r - 0.82) / 0.055) ** 2)) * (0.4 - 0.3 * lit));
    // the thin heel lets light through
    col = mix(col, [104, 134, 62], sm(0.86, 0.98, r) * (0.2 + 0.55 * noise(p, 0.012, 41)));
  }

  if (group === "break") {
    // fresh glass: clean, deep, with shell ripples running from where it was struck
    col = mix([20, 44, 29], [56, 90, 45], sm(0.0, 0.052, p.y + (noise(p, 0.02, 43) - 0.5) * 0.022));
    // hollowed like a shell: a soft dark dish with one broad gleam under it
    col = mix(col, [11, 27, 18], (1 - sm(0.008, 0.038, Math.hypot(p.y - 0.033, p.z - 0.004))) * 0.6);
    const d = Math.hypot(p.y - 0.004, p.z + 0.037) + (noise(p, 0.022, 45) - 0.5) * 0.009;
    for (const [r, w, k] of [[0.022, 0.0026, 0.7], [0.037, 0.0042, 1], [0.064, 0.0032, 0.55]]) {
      const fade = k * sm(0.3, 0.7, noise(p, 0.026, 47));
      col = mix(col, [108, 146, 88], Math.exp(-(((d - r) / w) ** 2)) * fade * 0.6);
      col = mix(col, [10, 24, 16], Math.exp(-(((d - r - w * 1.7) / w) ** 2)) * fade * 0.45);
    }
    grain = 1 + (grain - 1) * 0.4;
  }

  if (group === "lip" || group === "step") {
    const s = lipEnd.clone().sub(p).dot(neckAxis); // distance back from the mouth
    if (group === "step") col = mix(col, [20, 35, 20], 0.6);
    else {
      col = mix(col, [85, 112, 55], 0.5);
      col = mix(col, [150, 176, 104], Math.exp(-((s / 0.0022) ** 2)) * 0.85);
      col = mix(col, [20, 36, 21], Math.exp(-(((s - 0.0062) / 0.0013) ** 2)) * 0.7);
      col = mix(col, [142, 166, 94], Math.exp(-(((s - 0.0098) / 0.0017) ** 2)) * 0.7);
    }
  }

  if (group === "mouth") {
    const d = p.clone().sub(lipEnd);
    const x = d.dot(side), y = d.dot(up);
    d.addScaledVector(neckAxis, -d.dot(neckAxis));
    const r = d.length() / 0.0174;
    const rim = mix([96, 126, 62], [160, 188, 112], sm(-0.012, 0.014, y - x * 0.4));
    return mix([13, 18, 10], rim, sm(0.50, 0.62, r)).map((c) => c * grain);
  }

  // dull white bloom lying over the top
  const top = sm(0.30, 0.85, n.y) * sm(0.018, 0.052, p.y);
  let bloom = group === "break" ? 0 : top * sm(0.44, 0.68, fbm(p, 0.034, 51) + (top - 0.6) * 0.12);
  if (group === "disc") bloom *= 0.15;
  const milk = mix([139, 147, 129], [172, 175, 160], noise(p, 0.009, 53));
  col = mix(col, milk, bloom * (0.66 + 0.26 * noise(p, 0.0028, 55)));

  // ash and grit baked into the underside, creeping up in a ragged band
  const h = p.y - (fbm(p, 0.026, 61) - 0.5) * 0.034 - (noise(p, 0.005, 63) - 0.5) * 0.006;
  let ash = Math.max(1 - sm(0.014, 0.028, h), sm(0.5, 0.9, -n.y));
  if (group === "break") ash = (1 - sm(0.001, 0.008, h)) * 0.6;
  if (ash > 0) {
    let soot = mix([108, 94, 72], [60, 48, 33], sm(0.35, 0.68, fbm(p, 0.013, 65)));
    soot = mix(soot, [140, 132, 115], sm(0.55, 0.8, fbm(p, 0.008, 67)) * 0.65);
    const grit = noise(p, 0.0022, 69);
    soot = mix(soot, [130, 118, 96], sm(0.72, 0.92, grit) * 0.8);
    soot = mix(soot, [40, 33, 25], sm(0.74, 0.93, 1 - grit) * 0.6);
    col = mix(col, soot, ash * 0.95);
  }

  // the sharp bright edge of the break
  const bd = breakDistance(p);
  const wide = 0.0010 + noise(p, 0.012, 71) * 0.0013;
  const sharp = (1 - sm(wide, wide + 0.0012, bd)) * sm(0.003, 0.014, p.y);
  col = mix(col, mix([146, 190, 116], [222, 238, 202], noise(p, 0.016, 73)), sharp * (0.62 + 0.38 * sm(0.3, 0.65, noise(p, 0.021, 75))));
  if (group === "break") col = mix(col, [104, 150, 70], (1 - sm(0.002, 0.011, bd)) * sm(0.004, 0.02, p.y) * 0.55);

  return col.map((c) => c * grain);
}

function makeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(TEX, TEX);
  const done = new Uint8Array(TEX * TEX); // 2 = inside a face, 1 = bleed
  const p = new THREE.Vector3(), nn = new THREE.Vector3();
  for (const t of tris) {
    const [a, b, c] = t.c.map((v) => v.uv);
    const det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(det) < 1e-6) continue;
    const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]) - 3)), x1 = Math.min(TEX - 1, Math.ceil(Math.max(a[0], b[0], c[0]) + 3));
    const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]) - 3)), y1 = Math.min(TEX - 1, Math.ceil(Math.max(a[1], b[1], c[1]) + 3));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      let u = ((b[1] - c[1]) * (x + 0.5 - c[0]) + (c[0] - b[0]) * (y + 0.5 - c[1])) / det;
      let v = ((c[1] - a[1]) * (x + 0.5 - c[0]) + (a[0] - c[0]) * (y + 0.5 - c[1])) / det;
      let w = 1 - u - v;
      const inside = u >= -1e-4 && v >= -1e-4 && w >= -1e-4;
      const i = y * TEX + x;
      if (done[i] === 2 || (!inside && done[i] === 1)) continue;
      if (!inside) { // bleed: take the nearest point of this face
        u = Math.max(0, u); v = Math.max(0, v); w = Math.max(0, w);
        const s = u + v + w; u /= s; v /= s; w /= s;
        const qx = u * a[0] + v * b[0] + w * c[0], qy = u * a[1] + v * b[1] + w * c[1];
        if (Math.hypot(qx - x - 0.5, qy - y - 0.5) > 3) continue;
      }
      p.set(0, 0, 0).addScaledVector(t.c[0].p, u).addScaledVector(t.c[1].p, v).addScaledVector(t.c[2].p, w);
      nn.set(0, 0, 0).addScaledVector(t.normals[0], u).addScaledVector(t.normals[1], v).addScaledVector(t.normals[2], w).normalize();
      const col = paint(p, nn, t.group);
      img.data.set([col[0], col[1], col[2], 255], i * 4);
      done[i] = inside ? 2 : 1;
    }
  }
  for (let i = 0; i < TEX * TEX; i++) if (!done[i]) img.data.set([56, 72, 44, 255], i * 4);
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const pos = [], nor = [], uv = [];
  for (const t of tris) t.c.forEach((v, i) => {
    pos.push(v.p.x, v.p.y, v.p.z);
    nor.push(t.normals[i].x, t.normals[i].y, t.normals[i].z);
    uv.push(v.uv[0] / TEX, 1 - v.uv[1] / TEX);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.34, metalness: 0 }));
  mesh.name = "fused glass blob";
  mesh.castShadow = mesh.receiveShadow = true;
  const group = new THREE.Group();
  group.name = "fused glass blob";
  group.add(mesh);
  return group;
}
