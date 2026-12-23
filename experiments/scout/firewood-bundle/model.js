import * as THREE from "three";

// A shop bundle of split firewood lying along X: nine wedges, a strap, torn stretch film.
const S = 1024;

// Cross-sections in mm, (z, y). A third value of 1 means "the edge from here to the next point is bark".
const LOGS = [
  { id: "A", bend: 1, x: [-205, 196], bark: 0, split: 0, mould: 1, growth: "mould", pts: [[-42, 0, 1], [-105, 0, 1], [-146, 38, 1], [-159, 96, 0], [-34, 108, 0]] },
  { id: "B", x: [-188, 212], bark: 1, split: 1, pts: [[-36, 4, 1], [-6, 0, 1], [30, 0, 1], [54, 8, 0], [6, 117, 0]] },
  { id: "C", bend: 1, x: [-212, 186], bark: 2, split: 2, growth: "shelves", pts: [[60, 3, 1], [104, 0, 1], [146, 32, 1], [161, 92, 0], [41, 110, 0]] },
  { id: "D", bend: 1, x: [-196, 209], bark: 3, split: 3, pts: [[-55, 114, 0], [-91, 206, 1], [-138, 194, 1], [-165, 149, 1], [-157, 101, 0]] },
  { id: "E", x: [-210, 174], bark: 0, split: 1, pts: [[-47, 113, 0], [6, 123, 0], [1, 208, 0], [-83, 208, 0]] },
  { id: "F", bend: 1, x: [-196, 198], bark: 4, split: 0, slip: 152, pts: [[58, 114, 0], [160, 99, 1], [165, 146, 1], [142, 190, 1], [97, 208, 0]] },
  { id: "G", x: [-168, 206], bark: 0, split: 2, pts: [[14, 125, 0], [52, 118, 0], [90, 208, 0], [8, 209, 0]] },
  { id: "T1", bend: 1, x: [-189, 200], bark: 4, split: 3, pts: [[-130, 215, 0], [-22, 213, 0], [-19, 281, 1], [-70, 276, 1], [-110, 250, 1]] },
  { id: "T2", bend: 1, x: [-207, 188], bark: 5, split: 0, pts: [[-11, 213, 0], [119, 214, 1], [98, 254, 1], [52, 283, 1], [-9, 290, 0]] },
];

// ---------- atlas layout (pixels) ----------
const END = 190;
const endRect = (i) => [(i % 5) * 200 + 5, Math.floor(i / 5) * 190, END, END];
const barkRect = (i) => [(i % 2) * 512, 382 + Math.floor(i / 2) * 110, 512, 108];
const splitRect = (i) => [(i % 2) * 512, 714 + Math.floor(i / 2) * 108, 512, 106];
const FILM = [0, 932, 1024, 90];
const STRAP = [805, 195, 40, 180];
const TONGUE = [850, 195, 145, 180];

// ---------- noise ----------
const hash = (x, y, s) => {
  let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const noise = (x, y, s) => {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
};
const fbm = (x, y, s) => noise(x, y, s) * 0.55 + noise(x * 2.1, y * 2.1, s + 1) * 0.3 + noise(x * 4.3, y * 4.3, s + 2) * 0.15;
const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];
const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

function rng(seed) {
  let n = 0;
  return () => hash(n++, seed, 77);
}

// distance from point to segment
function segDist(px, py, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const t = clamp(((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy || 1));
  return Math.hypot(px - a[0] - dx * t, py - a[1] - dy * t);
}
// distance to a hairline that thins to nothing along its length
function crackAmount(px, py, path, width) {
  let best = 0;
  const n = path.length - 1;
  for (let i = 0; i < n; i++) {
    const a = path[i], b = path[i + 1];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const t = clamp(((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy || 1));
    const d = Math.hypot(px - a[0] - dx * t, py - a[1] - dy * t);
    const w = width * (1 - (i + t) / n);
    best = Math.max(best, clamp((w + 0.35 - d) / 0.7) * Math.min(1, w * 2));
  }
  return best;
}

function paintRect(img, [x0, y0, w, h], fn) {
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const c = fn(i + 0.5, j + 0.5);
      const o = ((y0 + j) * S + x0 + i) * 4;
      img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2];
      img.data[o + 3] = c.length > 3 ? c[3] : 255;
    }
  }
}

// fine grain plus slow unevenness, shared by everything
const grain = (c, x, y, seed) => shade(c, 1 + (noise(x / 1.6, y / 1.6, seed) - 0.5) * 0.11 + (fbm(x / 55, y / 40, seed + 9) - 0.5) * 0.16);

// soft grey-green mould bloom, mottled and without an edge; d is 0 in the middle, 1 at its reach
function bloom(c, u, v, d, seed) {
  const a = smooth(1.15, 0.25, d + (fbm(u / 17, v / 13, seed) - 0.5) * 1.5);
  const m = mix([112, 124, 96], [164, 170, 144], smooth(0.4, 0.75, fbm(u / 7, v / 6, seed + 3)));
  return mix(c, grain(m, u, v, seed + 6), a * (0.62 + 0.36 * fbm(u / 9, v / 8, seed + 9)));
}

// bracket fungus: half-round shelves [along, height above the first, half width] in mm, lowest first
const SHELVES = [[3, -12, 9], [-17, -6, 12.5], [16, -5, 14], [-2, 0, 17.5], [-15, 11, 8.5], [9, 12, 12]];
function shelves(c, du, dv, seed) {
  // du: mm along the log, dv: mm upward; returns colour and raised height
  let lift = 0;
  SHELVES.forEach(([cx, cy, hw], i) => {
    const wob = (fbm(du / 7, dv / 7, seed + i) - 0.5) * 3;
    const x = du - cx, below = cy - dv;
    const depth = hw * 0.82;
    const d = Math.hypot(x / hw, below / depth) + wob / hw;
    const root = smooth(-2.2, 0.4, below + wob * 0.4);
    const shadow = smooth(1.55, 0.95, Math.hypot(x / hw, (below - 3.5) / depth)) * smooth(-1, 3, below);
    c = shade(c, 1 - 0.34 * shadow);
    const a = smooth(1.08, 0.9, d) * root;
    if (a > 0) {
      let f = mix([112, 99, 81], [152, 139, 116], smooth(0.1, 0.7, d));
      f = shade(f, 1 + (noise(d * 6, i * 3.7, seed + 20) - 0.5) * 0.2); // growth bands
      f = mix(f, [192, 182, 158], smooth(0.68, 0.84, d));
      c = mix(c, grain(f, du * 2, dv * 2, seed + 30 + i), a);
      lift = Math.max(lift * (1 - a), a * (2 + 4.5 * clamp(below / depth)));
    }
  });
  return [c, lift];
}

// ---------- the ends ----------
function paintEnd(img, log, idx) {
  const rect = endRect(idx);
  const P = log.pts;
  const zs = P.map((p) => p[0]), ys = P.map((p) => p[1]);
  const minZ = Math.min(...zs), maxZ = Math.max(...zs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const k = (END - 14) / Math.max(maxZ - minZ, maxY - minY); // px per mm
  const toPx = (z, y) => [END / 2 + (z - (minZ + maxZ) / 2) * k, END / 2 - (y - (minY + maxY) / 2) * k];
  log.uvEnd = (z, y) => { const [px, py] = toPx(z, y); return [(rect[0] + px) / S, 1 - (rect[1] + py) / S]; };

  const Q = P.map((p) => toPx(p[0], p[1]));
  const centre = Q.reduce((s, q) => [s[0] + q[0] / Q.length, s[1] + q[1] / Q.length], [0, 0]);
  const barkEdges = [];
  P.forEach((p, i) => { if (p[2]) barkEdges.push([Q[i], Q[(i + 1) % Q.length]]); });
  // pith: the corner furthest from the bark, pulled a little inside
  let apex = Q[0], far = -1;
  Q.forEach((q) => {
    const d = barkEdges.length ? Math.min(...barkEdges.map(([a, b]) => segDist(q[0], q[1], a, b))) : 0;
    if (d > far) { far = d; apex = q; }
  });
  const r = rng(300 + idx);
  if (!barkEdges.length) apex = Q[Math.floor(r() * Q.length)];
  const pith = [apex[0] + (centre[0] - apex[0]) * 0.12, apex[1] + (centre[1] - apex[1]) * 0.12];

  const cracks = [];
  const toward = (from, to, len, seed) => {
    const path = [from];
    const dx = to[0] - from[0], dy = to[1] - from[1], L = Math.hypot(dx, dy) || 1;
    for (let i = 1; i <= 4; i++) {
      const t = (i / 4) * len, j = (hash(i, seed, 5) - 0.5) * 9;
      path.push([from[0] + dx * t - (dy / L) * j, from[1] + dy * t + (dx / L) * j]);
    }
    return path;
  };
  cracks.push([toward(pith, centre, 1.6, idx), 3]);
  const e = Math.floor(r() * Q.length);
  const em = [(Q[e][0] + Q[(e + 1) % Q.length][0]) / 2, (Q[e][1] + Q[(e + 1) % Q.length][1]) / 2];
  cracks.push([toward(em, pith, 0.65, idx + 20), 1.9]);
  cracks.push([toward(pith, Q[(e + 2) % Q.length], 0.75, idx + 40), 1.5]);

  const greyDir = r() * 6.28;

  paintRect(img, rect, (x, y) => {
    const z = (x - END / 2) / k + (minZ + maxZ) / 2;
    const h = -(y - END / 2) / k + (minY + maxY) / 2;
    let c = [199, 174, 137];
    // weather greying, gathered to one side
    const side = ((x - centre[0]) * Math.cos(greyDir) + (y - centre[1]) * Math.sin(greyDir)) / 80;
    c = mix(c, [140, 134, 121], smooth(0.34, 0.76, fbm(x / 38, y / 38, idx + 60) + side * 0.35) * 0.9);
    // growth rings
    const d = Math.hypot(x - pith[0], y - pith[1]) + (fbm(x / 26, y / 26, idx + 70) - 0.5) * 9;
    const ring = Math.pow(0.5 + 0.5 * Math.cos(d * 0.34 + noise(d / 15, 0.3, idx) * 6), 3);
    c = mix(c, [102, 80, 58], ring * (0.3 + 0.4 * smooth(0.3, 0.7, fbm(x / 30, y / 30, idx + 75))));
    c = mix(c, [128, 98, 68], smooth(26, 4, d) * 0.5); // heartwood
    c = grain(c, x, y, idx + 80);
    // bark rim and soft edge light
    let db = 1e9, de = 1e9;
    for (const [a, b] of barkEdges) db = Math.min(db, segDist(x, y, a, b));
    Q.forEach((q, i) => { if (!P[i][2]) de = Math.min(de, segDist(x, y, q, Q[(i + 1) % Q.length])); });
    c = mix(c, [214, 192, 156], smooth(5, 1, de) * 0.35);
    const rim = 9 + (fbm(x / 17, y / 17, idx + 90) - 0.5) * 17;
    c = mix(c, [128, 100, 72], smooth(rim + 5, rim, db) * 0.55);
    c = mix(c, grain([86, 73, 60], x * 2, y * 2, idx + 91), smooth(rim + 0.8, rim - 1.2, db));
    for (const [path, w] of cracks) c = mix(c, [54, 42, 32], crackAmount(x, y, path, w) * 0.92);
    // damp along the foot
    const damp = smooth(72, 16, h + (fbm(z / 22, h / 22, 44) - 0.5) * 54);
    c = mix(c, [52, 46, 37], damp * 0.76);
    if (log.mould) c = bloom(c, z, h, Math.hypot((z + 112) / 54, (h - 30) / 40), 510 + idx);
    return c;
  });
}

// ---------- bark ----------
// distance between the two nearest of a scatter of points: small along the cracks between plates
function cellGap(x, y, seed) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let a = 9, b = 9, id = 0;
  for (let j = -1; j <= 1; j++) {
    for (let i = -1; i <= 1; i++) {
      const cx = xi + i, cy = yi + j;
      const d = Math.hypot(cx + hash(cx, cy, seed) - x, cy + hash(cx, cy, seed + 1) - y);
      if (d < a) { b = a; a = d; id = hash(cx, cy, seed + 2); } else if (d < b) b = d;
    }
  }
  return [b - a, id];
}

// profile: cumulative (mm along the arc, height) so the damp follows the real height.
// "relief" collects heights in mm for the normal map.
function paintBark(img, i, profile, growth, relief) {
  const rect = barkRect(i);
  const [x0, y0, w, h] = rect;
  const arc = profile[profile.length - 1][0];
  const heightAt = (s) => {
    for (let j = 1; j < profile.length; j++) {
      if (s <= profile[j][0]) {
        const [s0, a] = profile[j - 1], [s1, b] = profile[j];
        return a + ((b - a) * (s - s0)) / (s1 - s0 || 1);
      }
    }
    return profile[profile.length - 1][1];
  };
  const up = heightAt(0) < heightAt(arc) ? 1 : -1; // which way is up across the strip
  const at = (f) => arc * (up > 0 ? f : 1 - f); // f: share of the arc counted from the low side
  paintRect(img, rect, (x, y) => {
    const u = (x / w) * 400, v = (y / h) * arc; // mm
    const warp = (fbm(u / 110, v / 34, i + 100) - 0.5) * 9 + (noise(u / 11, v / 7, i + 101) - 0.5) * 3;
    const [gap, id] = cellGap(u / 105 + (noise(u / 13, v / 6, i + 102) - 0.5) * 0.14, (v + warp) / 19, 40 + i * 5);
    const rough = smooth(0.3, 0.62, fbm(u / 130, v / 55, i + 115));
    const broken = smooth(0.24, 0.44, fbm(u / 48, v / 14, i + 116)); // furrows fade out in places
    const wide = 0.14 + 0.24 * fbm(u / 30, v / 12, i + 119);
    const furrow = smooth(wide, 0.03, gap) * (0.4 + 0.6 * broken);
    // short cross breaks and fine flaking on the plates
    const nick = smooth(0.68, 0.8, noise(u / 3.2, (v + warp) / 9, i + 117)) * rough;
    const flake = fbm(u / 17, (v + warp) / 3.6, i + 118) - 0.5;
    let c = [94, 83, 70];
    c = shade(c, 1 + (id - 0.5) * 0.14 + flake * 0.2); // each plate a touch different
    c = mix(c, [108, 99, 85], smooth(wide, wide + 0.28, gap) * 0.45);
    c = mix(c, [70, 60, 50], nick * 0.55);
    c = mix(c, [69, 59, 49], furrow * 0.78);
    c = mix(c, [50, 42, 34], smooth(wide * 0.5, 0.0, gap) * (0.35 + 0.65 * broken) * (0.55 + 0.45 * rough));
    c = mix(c, [118, 114, 100], smooth(0.6, 0.76, fbm(u / 120, v / 60, i + 120)) * 0.5);
    c = grain(c, x, y, i + 130);
    const edge = Math.min(y, h - y);
    c = mix(c, [132, 116, 95], smooth(4, 1, edge + (noise(x / 9, y, i + 140) - 0.5) * 4) * 0.45);
    let lift = -3 * furrow + 1.2 * smooth(0, 0.5, gap) - 1.2 * nick + flake * 1.8;
    const hy = heightAt(v);
    const damp = smooth(84, 18, hy + (fbm(u / 26, v / 18, 45) - 0.5) * 60);
    c = mix(c, [40, 36, 28], damp * 0.66);
    if (growth === "mould") {
      const d = Math.min(Math.hypot((u - 62) / 66, (v - at(0.7)) / 40), Math.hypot((u - 128) / 40, (v - at(0.6)) / 26));
      c = bloom(c, u, v, d, 610);
    }
    if (growth === "shelves") {
      const [col, rise] = shelves(c, u - 349, (v - at(0.73)) * up, 620);
      c = col; lift += rise;
    }
    relief[(y0 + Math.floor(y)) * S + x0 + Math.floor(x)] = lift;
    return c;
  });
}

// normal map for the bark strips; everything else stays flat
function normalMap(relief, arcs) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(S, S);
  for (let i = 0; i < img.data.length; i += 4) img.data.set([128, 128, 255, 255], i);
  arcs.forEach(([i, arc]) => {
    const [x0, y0, w, h] = barkRect(i);
    const H = (x, y) => relief[(y0 + Math.max(0, Math.min(h - 1, y))) * S + x0 + Math.max(0, Math.min(w - 1, x))];
    paintRect(img, [x0, y0, w, h], (px, py) => {
      const x = Math.floor(px), y = Math.floor(py);
      const nx = -((H(x + 1, y) - H(x - 1, y)) / 2) * (w / 400);
      const ny = ((H(x, y + 1) - H(x, y - 1)) / 2) * (h / arc);
      const l = Math.hypot(nx, ny, 1);
      return [128 + (nx / l) * 127, 128 + (ny / l) * 127, 128 + (1 / l) * 127];
    });
  });
  ctx.putImageData(img, 0, 0);
  return canvas;
}

// ---------- split faces ----------
function paintSplit(img, i) {
  const rect = splitRect(i);
  const [, , w, h] = rect;
  const r = rng(800 + i);
  const crackFrom = (end) => {
    const y = h * (0.25 + r() * 0.5), len = 90 + r() * 110, dir = end ? -1 : 1, x = end ? w : 0;
    return [[x, y], [x + dir * len * 0.3, y + 3], [x + dir * len * 0.65, y - 1], [x + dir * len, y + 4]];
  };
  const cracks = [[crackFrom(i % 2), 2.2], [crackFrom(1 - (i % 2)), 1.3]];
  const knot = [w * (0.25 + r() * 0.5), h * (0.3 + r() * 0.4)];
  paintRect(img, rect, (x, y) => {
    const u = (x / w) * 400, v = (y / h) * 100;
    const bend = 7 * Math.exp(-(((x - knot[0]) / 50) ** 2)) * Math.sign(y - knot[1]) * Math.exp(-(((y - knot[1]) / 30) ** 2));
    const warp = (fbm(u / 90, v / 30, i + 200) - 0.5) * 14 - bend * 0.8;
    let c = [156, 136, 109];
    const fibre = fbm(u / 60, (v + warp) / 3.2, i + 210);
    c = mix(c, [108, 92, 72], smooth(0.47, 0.3, fibre) * 0.65);
    c = mix(c, [182, 165, 138], smooth(0.57, 0.76, fibre) * 0.55);
    // silver-grey weathering, heaviest toward the ends
    const toEnd = smooth(130, 0, Math.min(u, 400 - u));
    const grey = smooth(0.46, 0.68, fbm(u / 85, v / 42, i + 220) + toEnd * 0.2);
    c = mix(c, [126, 122, 113], grey * 0.8);
    c = mix(c, [92, 80, 64], smooth(26, 0, Math.min(u, 400 - u) + (fbm(u / 14, v / 9, i + 230) - 0.5) * 30) * 0.5);
    const kd = Math.hypot((x - knot[0]) / 2.1, y - knot[1]);
    c = mix(c, [88, 66, 47], smooth(10, 4, kd) * 0.85);
    c = mix(c, [112, 92, 70], smooth(3, 0, Math.abs(kd - 13)) * 0.45);
    c = grain(c, x, y, i + 240);
    c = mix(c, [194, 176, 146], smooth(3.5, 0.5, Math.min(y, h - y)) * 0.5);
    for (const [path, cw] of cracks) c = mix(c, [60, 48, 37], crackAmount(x, y, path, cw) * 0.88);
    return c;
  });
}

// ---------- film and strap ----------
function paintFilm(img, heightAtU) {
  paintRect(img, FILM, (x, y) => {
    const [, , w, h] = FILM;
    const fold = fbm(x / 75 + y / 45, (y + (fbm(x / 46, y / 26, 3) - 0.5) * 44) / 13, 901);
    const some = smooth(0.35, 0.65, fbm(x / 90, y / 60, 906));
    const cloud = fbm(x / 48, y / 30, 902);
    let c = [198, 202, 196];
    let a = 0.22 + cloud * 0.3 + smooth(0.56, 0.8, fold) * some * 0.34;
    c = mix(c, [232, 234, 228], smooth(0.56, 0.8, fold) * some);
    // gathered rolls where the film was stretched back on itself
    const edge = Math.min(y, h - y) + (fbm(x / 17, y / 17, 903) - 0.5) * 20;
    a += smooth(15, 7, edge) * 0.22;
    a *= smooth(0, 6, edge);
    const dirt = smooth(70, 5, heightAtU(x / w) + (fbm(x / 30, y / 20, 904) - 0.5) * 60);
    c = mix(c, [108, 96, 76], dirt * 0.65);
    c = grain(c, x, y, 905);
    return [c[0], c[1], c[2], clamp(a) * 255];
  });
  paintRect(img, TONGUE, (x, y) => {
    const [, , w, h] = TONGUE;
    const half = (w / 2) * (1 - y / h);
    const inside = half - Math.abs(x - w / 2) + (fbm(x / 34, y / 26, 907) - 0.55) * 24;
    const fold = fbm(x / 40 + y / 70, y / 12, 908);
    let c = [198, 202, 196];
    c = mix(c, [232, 234, 228], smooth(0.56, 0.8, fold));
    const a = 0.3 + fbm(x / 40, y / 30, 909) * 0.3 + smooth(0.56, 0.8, fold) * 0.3;
    c = grain(c, x, y, 910);
    return [c[0], c[1], c[2], clamp(a) * smooth(-1, 4, inside) * 255];
  });
  paintRect(img, STRAP, (x, y) => {
    const v = x / STRAP[2];
    let c = [42, 48, 46];
    c = mix(c, [96, 98, 88], smooth(0.45, 0.8, fbm(x / 9, y / 40, 911)) * 0.45);
    c = mix(c, [112, 114, 104], smooth(5, 1, Math.min(x, STRAP[2] - x)) * 0.5);
    c = shade(c, 1 - 0.18 * smooth(0.06, 0.02, Math.abs(v - 0.34)) - 0.18 * smooth(0.06, 0.02, Math.abs(v - 0.66)));
    return grain(c, x, y, 912);
  });
}

// ---------- geometry ----------
function builder() {
  const pos = [], nor = [], uv = [];
  const vert = (p, n, t) => { pos.push(...p); nor.push(...n); uv.push(...t); };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
  return {
    // v = [[position, uv, normal?], ...3]; "inside" turns the face to point away from that point
    tri(v, inside) {
      let [a, b, c] = v;
      let n = norm(cross(sub(b[0], a[0]), sub(c[0], a[0])));
      if (inside) {
        const m = [0, 1, 2].map((i) => (a[0][i] + b[0][i] + c[0][i]) / 3 - inside[i]);
        if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) { [b, c] = [c, b]; n = n.map((x) => -x); }
      }
      for (const q of [a, b, c]) vert(q[0], q[2] || n, q[1]);
    },
    quad(a, b, c, d, inside) { this.tri([a, b, c], inside); this.tri([a, c, d], inside); },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      return g;
    },
    cross, sub, norm,
  };
}

const uvIn = ([x0, y0, w, h], u, v) => [(x0 + 1 + u * (w - 2)) / S, 1 - (y0 + 1 + v * (h - 2)) / S];

function addLog(b, log, idx) {
  const P = log.pts, n = P.length;
  const cz = P.reduce((s, p) => s + p[0], 0) / n, cy = P.reduce((s, p) => s + p[1], 0) / n;
  const slip = (log.slip || 0);
  const x0 = log.x[0] + slip, x1 = log.x[1] + slip;
  // saw cuts are never quite square
  const r = rng(40 + idx);
  const tilt = [[(r() - 0.5) * 0.16, (r() - 0.5) * 0.16], [(r() - 0.5) * 0.16, (r() - 0.5) * 0.16]];
  const corner = (i, end) => {
    const [z, y] = P[i];
    const x = (end ? x1 : x0) + (z - cz) * tilt[end][0] + (y - cy) * tilt[end][1];
    const yaw = slip ? Math.max(0, x - x0) * 0.055 : 0; // the slipped log splays a little
    return [x / 1000, y / 1000, (z + yaw) / 1000];
  };
  const A = P.map((_, i) => corner(i, 0)), B = P.map((_, i) => corner(i, 1));
  const t = 0.34 + r() * 0.32;
  const C = log.bend && P.map((p, i) => {
    const q = A[i].map((v, c) => v + (B[i][c] - v) * t);
    const onBark = p[2] || P[(i + n - 1) % n][2];
    const pull = p[1] < 10 ? 0 : onBark ? r() * 3 : 4 + r() * 6; // mm, inwards only
    const dz = cz - p[0], dy = cy - p[1], l = Math.hypot(dz, dy) || 1;
    return [q[0] + (r() - 0.5) * 0.012, q[1] + (dy / l) * pull / 1000, q[2] + (dz / l) * pull / 1000];
  });
  const spans = C ? [[A, C, 0, t], [C, B, t, 1]] : [[A, B, 0, 1]];
  const mid = [(x0 + x1) / 2000, cy / 1000, (cz + (slip ? (x1 - x0) * 0.0275 : 0)) / 1000];

  // outward normal of each long face
  const faceNormals = (E, F) => P.map((p, i) => {
    const j = (i + 1) % n;
    let nn = b.norm(b.cross(b.sub(F[i], E[i]), b.sub(E[j], E[i])));
    const m = [0, (E[i][1] + E[j][1]) / 2 - mid[1], (E[i][2] + E[j][2]) / 2 - cz / 1000];
    if (nn[1] * m[1] + nn[2] * m[2] < 0) nn = nn.map((v) => -v);
    return nn;
  });
  const normals = spans.map(([E, F]) => faceNormals(E, F));

  // bark runs as one strip
  const lens = P.map((p, i) => Math.hypot(P[(i + 1) % n][0] - p[0], P[(i + 1) % n][1] - p[1]));
  let start = P.findIndex((p, i) => p[2] && !P[(i + n - 1) % n][2]);
  const barkLen = P.reduce((s, p, i) => s + (p[2] ? lens[i] : 0), 0);
  let run = 0;
  for (let k = 0; k < n; k++) {
    const i = ((start < 0 ? 0 : start) + k) % n, j = (i + 1) % n;
    const bark = P[i][2];
    const rect = bark ? barkRect(log.bark) : splitRect((log.split + k) % 4);
    let v0 = 0, v1 = 1;
    if (bark) { v0 = run / barkLen; v1 = (run += lens[i]) / barkLen; }
    const flip = !bark && k % 2;
    spans.forEach(([E, F, ta, tb], s) => {
      const u0 = flip ? 1 - ta : ta, u1 = flip ? 1 - tb : tb;
      let ni, nj;
      if (bark) {
        const faceN = normals[s];
        const smoothN = (at, other) => (P[other][2] ? b.norm([0, 1, 2].map((c) => faceN[i][c] + faceN[other][c])) : faceN[i]);
        ni = smoothN(i, (i + n - 1) % n); nj = smoothN(j, j);
      }
      b.quad([E[i], uvIn(rect, u0, v0), ni], [F[i], uvIn(rect, u1, v0), ni], [F[j], uvIn(rect, u1, v1), nj], [E[j], uvIn(rect, u0, v1), nj], mid);
    });
  }
  for (const end of [A, B]) {
    for (let i = 1; i < n - 1; i++) {
      b.tri([0, i, i + 1].map((q) => [end[q], log.uvEnd(P[q][0], P[q][1])]), mid);
    }
  }
}

// convex hull of every log corner, pushed out by "off" mm; (z, y)
function hull(off) {
  const pts = LOGS.flatMap((l) => l.pts.map((p) => [p[0], p[1]])).sort((a, c) => a[0] - c[0] || a[1] - c[1]);
  const turn = (o, a, c) => (a[0] - o[0]) * (c[1] - o[1]) - (a[1] - o[1]) * (c[0] - o[0]);
  const half = (list) => {
    const out = [];
    for (const p of list) {
      while (out.length > 1 && turn(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop();
      out.push(p);
    }
    out.pop();
    return out;
  };
  let H = [...half(pts), ...half([...pts].reverse())]; // counter-clockwise
  // drop corners that barely turn or sit almost on a neighbour
  for (let i = 0; i < H.length && H.length > 12; i++) {
    const a = H[(i + H.length - 1) % H.length], p = H[i], c = H[(i + 1) % H.length];
    if (Math.abs(turn(a, p, c)) / Math.hypot(c[0] - a[0], c[1] - a[1]) < 2.2) { H.splice(i, 1); i--; }
  }
  return H.map((p, i) => {
    const a = H[(i + H.length - 1) % H.length], c = H[(i + 1) % H.length];
    const en = (s, t) => { const l = Math.hypot(t[0] - s[0], t[1] - s[1]); return [(t[1] - s[1]) / l, -(t[0] - s[0]) / l]; };
    const n0 = en(a, p), n1 = en(p, c);
    const k = off / (1 + n0[0] * n1[0] + n0[1] * n1[1]);
    return [p[0] + (n0[0] + n1[0]) * k, Math.max(p[1] + (n0[1] + n1[1]) * k, 0.6)];
  });
}
const around = (H) => {
  const s = [0];
  H.forEach((p, i) => { const q = H[(i + 1) % H.length]; s.push(s[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); });
  return s;
};

export default function make() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(S, S);
  for (let i = 0; i < img.data.length; i += 4) img.data.set([130, 112, 90, 255], i);

  LOGS.forEach((log, i) => paintEnd(img, log, i));

  const done = new Set(), arcs = [], relief = new Float32Array(S * S);
  for (const log of LOGS) {
    const P = log.pts, n = P.length;
    const start = P.findIndex((p, i) => p[2] && !P[(i + n - 1) % n][2]);
    if (start < 0 || done.has(log.bark)) continue;
    done.add(log.bark);
    const profile = [[0, P[start][1]]];
    for (let k = 0; k < n && P[(start + k) % n][2]; k++) {
      const p = P[(start + k) % n], q = P[(start + k + 1) % n];
      profile.push([profile[k][0] + Math.hypot(q[0] - p[0], q[1] - p[1]), q[1]]);
    }
    paintBark(img, log.bark, profile, log.growth, relief);
    arcs.push([log.bark, profile[profile.length - 1][0]]);
  }
  for (let i = 0; i < 4; i++) paintSplit(img, i);

  const filmH = hull(2.6), filmS = around(filmH), N = filmH.length;
  paintFilm(img, (u) => {
    const s = u * filmS[N];
    for (let i = 0; i < N; i++) {
      if (s <= filmS[i + 1]) {
        const t = (s - filmS[i]) / (filmS[i + 1] - filmS[i]);
        return filmH[i][1] + (filmH[(i + 1) % N][1] - filmH[i][1]) * t;
      }
    }
    return filmH[0][1];
  });
  ctx.putImageData(img, 0, 0);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const normal = new THREE.CanvasTexture(normalMap(relief, arcs));
  normal.anisotropy = 8;
  const wood = new THREE.MeshStandardMaterial({ map, normalMap: normal, roughness: 0.92, metalness: 0 });
  const plastic = new THREE.MeshStandardMaterial({ map, roughness: 0.55, metalness: 0, side: THREE.DoubleSide });
  const film = new THREE.MeshStandardMaterial({ map, roughness: 0.28, metalness: 0, side: THREE.DoubleSide, transparent: true, depthWrite: false });

  const group = new THREE.Group();
  group.name = "firewood_bundle";

  const logs = builder();
  LOGS.forEach((log, i) => addLog(logs, log, i));

  // strap: a narrow band pulled tight round the logs
  const strap = builder();
  const sH = hull(4.4), M = sH.length;
  const ss = around(sH);
  const strapX = (i) => 36 + Math.sin((i / M) * 6.283 + 1) * 6; // sits a little askew
  for (let i = 0; i < M; i++) {
    const j = (i + 1) % M, p = sH[i], q = sH[j];
    const t0 = (ss[i] / ss[M]), t1 = (ss[i + 1] / ss[M]);
    const at = (xx, pt, u, t) => [[xx / 1000, pt[1] / 1000, pt[0] / 1000], uvIn(STRAP, u, t)];
    strap.quad(at(strapX(i) - 9, p, 0, t0), at(strapX(j) - 9, q, 0, t1), at(strapX(j) + 9, q, 1, t1), at(strapX(i) + 9, p, 1, t0), [strapX(i) / 1000, 0.15, 0]);
  }

  // stretch film: torn edges, ripped open across the top front, one tail peeled away
  const wrap = builder();
  const jag = rng(61);
  const lo = [], hi = [];
  for (let i = 0; i < N; i++) {
    lo.push(-82 + (jag() - 0.5) * 50);
    hi.push(80 + (jag() - 0.5) * 56);
  }
  const fv = (x, i, u, v) => [[x / 1000, filmH[i][1] / 1000, filmH[i][0] / 1000], uvIn(FILM, u, v)];
  // a bite torn out of one edge across the top front
  let bite = 0, long = 0;
  filmH.forEach((p, i) => {
    const q = filmH[(i + 1) % N], l = filmS[i + 1] - filmS[i];
    if (p[0] + q[0] > 60 && p[1] + q[1] > 300 && l > long) { long = l; bite = i; }
  });
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    const u0 = filmS[i] / filmS[N], u1 = filmS[i + 1] / filmS[N], um = (u0 + u1) / 2;
    // a point half way along each edge breaks the straight line
    const half = (x, v) => [
      [x / 1000, (filmH[i][1] + filmH[j][1]) / 2000, (filmH[i][0] + filmH[j][0]) / 2000],
      uvIn(FILM, um, v),
    ];
    const low = half((lo[i] + lo[j]) / 2 + (jag() - 0.5) * 34, 0);
    const high = half((hi[i] + hi[j]) / 2 + (i === bite ? -56 : (jag() - 0.5) * 34), 1);
    wrap.quad(fv(lo[i], i, u0, 0), low, high, fv(hi[i], i, u0, 1), [0, 0.15, 0]);
    wrap.quad(low, fv(lo[j], j, u1, 0), fv(hi[j], j, u1, 1), high, [0, 0.15, 0]);
  }
  // one short limp tail, lying close against the front
  let k = 0;
  filmH.forEach((p, i) => { if (p[1] < 120 && (filmH[k][1] >= 120 || p[0] > filmH[k][0])) k = i; });
  const [hz, hy] = filmH[k];
  const tail = (x, drop, out, u, v) => [[(lo[k] + x) / 1000, (hy - drop) / 1000, (hz + out) / 1000], uvIn(TONGUE, u, v)];
  const t0 = tail(-20, 0, 0.6, 0, 0), t1 = tail(34, 0, 0.6, 1, 0);
  const m0 = tail(-34, 30, 6, 0.18, 0.5), m1 = tail(8, 36, 7, 0.82, 0.5);
  wrap.quad(t0, t1, m1, m0);
  wrap.tri([m0, m1, tail(-30, 66, 3, 0.5, 1)]);

  const meshes = [
    [logs, wood, "logs"],
    [strap, plastic, "band"],
    [wrap, film, "film"],
  ].map(([b, m, name]) => {
    const mesh = new THREE.Mesh(b.geometry(), m);
    mesh.name = name;
    mesh.castShadow = name !== "film";
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  });

  // origin on the ground under the middle
  const box = new THREE.Box3().setFromObject(group);
  const c = box.getCenter(new THREE.Vector3());
  for (const m of meshes) m.geometry.translate(-c.x, -box.min.y, -c.z);
  return group;
}
