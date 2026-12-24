import * as THREE from "three";

// Rat bait station, 240 x 150 x 90 mm. All working numbers are millimetres.
const SIZE = 512;
const Z0 = 3;                       // lid body sits forward; the hinge takes the back 6 mm
const SLOPE = 40 / 134;
const topY = (z) => 90 - SLOPE * (z - Z0 + 67);   // lid top plane
const seamY = (z) => topY(z) - 15;                // lid / tub joint plane

// ---------- atlas charts (canvas pixels) ----------
const TS = 1.6, SS = 1.28;
const topPx = (x, z) => [4 + (x + 120) * TS, 4 + (z - Z0 + 72) * TS];
const STRIP = { A1: { x: 3, base: 364 }, A2: { x: 3, base: 486 }, B: { x: 180, base: 486 } };
const sidePx = (s, u, y) => [STRIP[s].x + u * SS, STRIP[s].base - y * SS];

// ---------- octagon rings ----------
// 0 front-right, 1 right-front, 2 right-back, 3 back-right, 4 back-left, 5 left-back, 6 left-front, 7 front-left
function lidRing(hx, hz, c, yf) {
  return [[hx - c, hz], [hx, hz - c], [hx, -hz + c], [hx - c, -hz], [-hx + c, -hz], [-hx, -hz + c], [-hx, hz - c], [-hx + c, hz]]
    .map(([x, z]) => [x, yf(z + Z0), z + Z0]);
}
const LB = lidRing(120, 72, 18, seamY);   // lid lower edge
const LT = lidRing(115, 67, 16, topY);    // lid top edge

// Tub: walls lean out 1 in 20, top edge lies in the seam plane
const C = 15;
function tubPoint(sx, sz, cx, cz, y) {
  return [sx * (111 + 0.05 * y - cx), y, Z0 + sz * (63 + 0.05 * y - cz)];
}
const tubSpec = [[1, 1, C, 0], [1, 1, 0, C], [1, -1, 0, C], [1, -1, C, 0], [-1, -1, C, 0], [-1, -1, 0, C], [-1, 1, 0, C], [-1, 1, C, 0]];
const TT = tubSpec.map(([sx, sz, cx, cz]) => {
  let y = 50;
  for (let i = 0; i < 8; i++) y = seamY(tubPoint(sx, sz, cx, cz, y)[2]);
  return tubPoint(sx, sz, cx, cz, y);
});
const TB = tubSpec.map(([sx, sz, cx, cz]) => tubPoint(sx, sz, cx, cz, 0));

// strip u (mm) of each corner, per wall segment i -> i+1
const SEG = [
  ["A2", 0, 25.5], ["A2", 25.5, 133.5], ["B", 0, 25.5], ["B", 25.5, 229.5],
  ["B", 229.5, 255], ["A1", 0, 108], ["A1", 108, 133.5], ["A1", 133.5, 337.5],
];
const frontU = (x) => 133.5 + (x + 102);           // front wall, strip A1
const rightU = (z) => 25.5 + (54 - (z - Z0));      // right end, strip A2

// ---------- the bite out of the front-right corner of the lid ----------
const tp = (x, z) => [x, topY(z + Z0), z + Z0];
const Q = [
  [70, seamY(72 + Z0), 72 + Z0],
  [66, topY(67 + Z0), 67 + Z0],
  tp(73, 45),
  tp(90, 46),
  tp(93, 29),
  [115, topY(25 + Z0), 25 + Z0],
  [120, seamY(31 + Z0), 31 + Z0],
];
// ---------- geometry ----------
class Builder {
  constructor() { this.p = []; this.uv = []; }
  // tri with UVs in canvas pixels, turned to face along `dir`
  tri(a, b, c, ua, ub, uc, dir) {
    const A = new THREE.Vector3(...a), n = new THREE.Vector3(...b).sub(A).cross(new THREE.Vector3(...c).sub(A));
    if (n.dot(new THREE.Vector3(...dir)) < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; }
    for (const [v, t] of [[a, ua], [b, ub], [c, uc]]) {
      this.p.push(v[0] / 1000, v[1] / 1000, v[2] / 1000);
      this.uv.push(t[0] / SIZE, 1 - t[1] / SIZE);
    }
  }
  quad(a, b, c, d, ua, ub, uc, ud, dir) {
    this.tri(a, b, c, ua, ub, uc, dir);
    this.tri(a, c, d, ua, uc, ud, dir);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeVertexNormals();
    return g;
  }
}
const outward = [[1, 0, 1], [1, 0, 0], [1, 0, -1], [0, 0, -1], [-1, 0, -1], [-1, 0, 0], [-1, 0, 1], [0, 0, 1]];

const HOLE = { z: -19 + Z0, y: 29, r: 22 };

function buildTub() {
  const b = new Builder();
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8, [s, u0, u1] = SEG[i];
    b.quad(TB[i], TB[j], TT[j], TT[i],
      sidePx(s, u0, 0), sidePx(s, u1, 0), sidePx(s, u1, TT[j][1]), sidePx(s, u0, TT[i][1]), outward[i]);
  }
  // bottom
  const flat = (p) => [396 + (p[0] + 120) * 0.46, 4 + (p[2] - Z0 + 72) * 0.46];
  for (let i = 1; i < 7; i++) b.tri(TB[0], TB[i], TB[i + 1], flat(TB[0]), flat(TB[i]), flat(TB[i + 1]), [0, -1, 0]);

  // Inside faces are lit as if they faced the opening; the depth is painted.
  const facing = [];                              // [first vertex, normal]
  const at = () => b.p.length / 3;

  // dim chambers behind the two entry holes
  for (const s of [1, -1]) {
    facing.push([at(), [s, 0, 0]]);
    const xo = (y) => s * (110.7 + 0.05 * y), xi = s * 74, z0 = HOLE.z - 25, z1 = HOLE.z + 26, y0 = 3, y1 = 52;
    const o = [[xo(y0), y0, z0], [xo(y0), y0, z1], [xo(y1), y1, z1], [xo(y1), y1, z0]];
    const n = [[xi, y0, z0], [xi, y0, z1], [xi, y1, z1], [xi, y1, z0]];
    const inDir = [[0, 1, 0], [0, 0, -1], [0, -1, 0], [0, 0, 1]];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, v = 326 + i * 9;
      b.quad(o[i], o[j], n[j], n[i], [443, v], [443, v + 8], [505, v + 8], [505, v], inDir[i]);
    }
    b.quad(n[0], n[1], n[2], n[3], [488, 326], [506, 326], [506, 360], [488, 360], [s, 0, 0]);
  }

  // the hollow under the bite: rim just under the lid skin, straight walls, a floor
  facing.push([at(), [0, 1, 0]]);
  const rim = (x, z) => [x, topY(z + Z0) - 1, z + Z0];
  const top = [rim(55, TT[0][2] - Z0), rim(47, 42), rim(80, 13), rim(113.5, 13), TT[1], TT[0]];
  const low = top.map(([x, , z]) => [Math.min(x, 110.5), 5, Math.min(z, Z0 + 62)]);
  const area = top.reduce((a, p, i) => { const q = top[(i + 1) % top.length]; return a + p[0] * q[2] - q[0] * p[2]; }, 0);
  const turn = Math.sign(area);
  for (let i = 0; i < top.length; i++) {
    const j = (i + 1) % top.length, u = 397 + i * 18.6;
    const inward = [-(top[j][2] - top[i][2]) * turn, 0, (top[j][0] - top[i][0]) * turn];
    b.quad(top[i], top[j], low[j], low[i], [u + 2, 170], [u + 16, 170], [u + 16, 236], [u + 2, 236], inward);
  }
  const floor = ([x, , z]) => [442 + (x - 45) / 70 * 64, 250 + (z - 14) / 58 * 64];
  for (let i = 1; i < top.length - 1; i++) b.tri(low[0], low[i], low[i + 1], floor(low[0]), floor(low[i]), floor(low[i + 1]), [0, 1, 0]);

  const g = b.geometry(), normals = g.attributes.normal;
  facing.forEach(([first, n], k) => {
    const end = k + 1 < facing.length ? facing[k + 1][0] : normals.count;
    for (let i = first; i < end; i++) normals.setXYZ(i, ...n);
  });
  return g;
}

function buildLid() {
  const b = new Builder();
  const down = [0, -1, 0];
  const sb = (i, k) => { const [s, u0, u1] = SEG[i]; return sidePx(s, k ? u1 : u0, k ? LB[(i + 1) % 8][1] : LB[i][1]); };
  const st = (i, k) => { const [s, u0, u1] = SEG[i]; return sidePx(s, k ? u1 : u0, k ? LT[(i + 1) % 8][1] : LT[i][1]); };
  const led = (s, u, p) => sidePx(s, u, p[1] - 2);
  for (let i = 2; i < 8; i++) {
    const j = (i + 1) % 8, [s, u0, u1] = SEG[i];
    const bitten = i === 7;                       // front wall stops at the bite
    const endB = bitten ? Q[0] : LB[j];
    const endBu = bitten ? sidePx("A1", frontU(Q[0][0]), Q[0][1]) : sb(i, 1);
    const endT = bitten ? Q[1] : LT[j];
    const endTu = bitten ? sidePx("A1", frontU(Q[1][0]), Q[1][1]) : st(i, 1);
    b.quad(LB[i], endB, endT, LT[i], sb(i, 0), endBu, endTu, st(i, 0), outward[i]);
    b.quad(LB[i], endB, TT[bitten ? 0 : j], TT[i], led(s, u0, LB[i]), led(s, bitten ? frontU(Q[0][0]) : u1, endB),
      led(s, u1, TT[bitten ? 0 : j]), led(s, u0, TT[i]), down);
  }
  // right end wall, from the bite back to the corner
  {
    const q6 = sidePx("A2", rightU(Q[6][2]), Q[6][1]), q5 = sidePx("A2", rightU(Q[5][2]), Q[5][1]);
    b.quad(Q[6], LB[2], LT[2], Q[5], q6, sb(1, 1), st(1, 1), q5, [1, 0, 0]);
    b.quad(Q[6], LB[2], TT[2], TT[1], led("A2", rightU(Q[6][2]), Q[6]), led("A2", 133.5, LB[2]),
      led("A2", 133.5, TT[2]), led("A2", 25.5, TT[1]), down);
  }
  // top
  const poly = [Q[1], Q[2], Q[3], Q[4], Q[5], LT[2], LT[3], LT[4], LT[5], LT[6], LT[7]];
  const faces = THREE.ShapeUtils.triangulateShape(poly.map((p) => new THREE.Vector2(p[0], p[2])), []);
  for (const f of faces) {
    const [a, c, d] = f.map((i) => poly[i]);
    b.tri(a, c, d, topPx(a[0], a[2]), topPx(c[0], c[2]), topPx(d[0], d[2]), [0, 1, 0]);
  }
  // hinge barrel along the back
  const skirtZ = (y) => Z0 - 72 + 5 * (y - seamY(Z0 - 72)) / (topY(Z0 - 67) - seamY(Z0 - 72));
  const y0 = seamY(Z0 - 72);
  const prof = [[y0 + 12, skirtZ(y0 + 12)], [y0 + 9.5, Z0 - 78], [y0 + 3, Z0 - 78], [y0 + 0.5, skirtZ(y0 + 0.5)]];
  const L = 74;
  const bar = (x, k) => [398 + (x + L) / (2 * L) * 110, 118 + 8 + k * 12];
  const nd = [[0, 1, -0.4], [0, 0, -1], [0, -1, -0.4]];
  for (let k = 0; k < 3; k++) {
    const [ya, za] = prof[k], [yb, zb] = prof[k + 1];
    b.quad([-L, ya, za], [L, ya, za], [L, yb, zb], [-L, yb, zb], bar(-L, k), bar(L, k), bar(L, k + 1), bar(-L, k + 1), nd[k]);
  }
  for (const s of [1, -1]) {
    const e = prof.map(([y, z]) => [s * L, y, z]);
    b.quad(e[0], e[1], e[2], e[3], bar(-L + 2, 0), bar(-L + 8, 0), bar(-L + 8, 1), bar(-L + 2, 1), [s, 0, 0]);
  }
  return b.geometry();
}

// ---------- painting ----------
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const range = (a, b) => a + (b - a) * rnd();
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

function canvas() {
  const c = document.createElement("canvas");
  c.width = c.height = SIZE;
  return [c, c.getContext("2d", { willReadFrequently: true })];
}
function dab(g, x, y, r, col, a) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, rgba(col, a));
  gr.addColorStop(0.55, rgba(col, a * 0.7));
  gr.addColorStop(1, rgba(col, 0));
  g.fillStyle = gr;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}
function line(g, pts, w, style) {
  g.strokeStyle = style; g.lineWidth = w; g.lineCap = "round"; g.lineJoin = "round";
  g.beginPath();
  pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
  g.stroke();
}

const BASE = [50, 50, 47], TOPC = [67, 67, 62];
const MUD = [110, 95, 73], MUDD = [82, 69, 52], DUST = [112, 104, 86];

// wall outlines in strip space, to lay edge shading and mud along them
function wallChains() {
  const chains = { A1: [], A2: [], B: [] };
  for (const i of [5, 6, 7, 0, 1, 2, 3, 4]) {
    const [s, u0, u1] = SEG[i], j = (i + 1) % 8;
    if (!chains[s].length) chains[s].push({ u: u0, i });
    chains[s].push({ u: u1, i: j });
  }
  return chains;
}

function paint() {
  const [col, g] = canvas();
  const [hgt, h] = canvas();
  g.fillStyle = rgba(BASE, 1); g.fillRect(0, 0, SIZE, SIZE);
  h.fillStyle = "rgb(128,128,128)"; h.fillRect(0, 0, SIZE, SIZE);

  // chalky, sun-greyed top
  g.fillStyle = rgba(TOPC, 1); g.fillRect(0, 0, 394, 240);
  for (let i = 0; i < 90; i++) dab(g, range(10, 380), range(8, 230), range(14, 44), rnd() < 0.7 ? [94, 93, 86] : [68, 62, 49], range(0.04, 0.11));

  const chains = wallChains();
  const px = (s, ring, pt) => sidePx(s, pt.u, ring[pt.i][1]);
  for (const s of ["A1", "A2", "B"]) {
    const ch = chains[s];
    // lid skirt a little greyer than the tub
    g.fillStyle = rgba([80, 79, 73], 0.45);
    g.beginPath();
    ch.forEach((p, k) => g[k ? "lineTo" : "moveTo"](...px(s, LT, p)));
    [...ch].reverse().forEach((p) => g.lineTo(...px(s, LB, p)));
    g.fill();
    // moulded edges
    line(g, ch.map((p) => { const [x, y] = px(s, LT, p); return [x, y + 1.6]; }), 2.4, "rgba(128,127,117,0.45)");
    line(g, ch.map((p) => { const [x, y] = px(s, LB, p); return [x, y - 1.4]; }), 1.8, "rgba(120,119,109,0.35)");
    line(g, ch.map((p) => { const [x, y] = px(s, TT, p); return [x, y + 2.5]; }), 4, "rgba(16,16,14,0.5)");
    line(h, ch.map((p) => px(s, LB, p)), 2.5, "rgb(100,100,100)");
    // dust lodged under the lid
    for (let k = 0; k < ch.length - 1; k++) {
      const a = px(s, TT, ch[k]), b = px(s, TT, ch[k + 1]);
      for (let n = 0; n < Math.abs(b[0] - a[0]) / 5; n++) {
        const t = rnd();
        dab(g, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + range(3, 6), range(2, 6), DUST, range(0.05, 0.16));
      }
    }
    for (const p of ch.slice(1, -1)) {
      line(g, [px(s, TB, p), px(s, TT, p)], 2, "rgba(132,131,122,0.28)");
      line(g, [px(s, LB, p), px(s, LT, p)], 2, "rgba(150,149,138,0.35)");
    }
  }

  // hinge barrel swatch: knuckles
  g.fillStyle = rgba([60, 59, 54], 1); g.fillRect(396, 116, 116, 48);
  for (let i = 1; i < 5; i++) {
    const x = 398 + (i / 5) * 110;
    g.fillStyle = "rgba(14,14,12,0.85)"; g.fillRect(x - 1.2, 116, 2.4, 48);
    g.fillStyle = "rgba(118,116,104,0.4)"; g.fillRect(x + 1.2, 116, 1.4, 48);
  }
  g.fillStyle = "rgba(160,157,142,0.3)"; g.fillRect(396, 136, 116, 3);
  for (let i = 0; i < 40; i++) dab(g, range(398, 508), range(124, 130), range(2, 5), DUST, 0.12);
  // hinge seen from above on the lid: shadow along the back edge
  line(g, [topPx(-74, Z0 - 66), topPx(74, Z0 - 66)], 3, "rgba(20,20,18,0.35)");

  // ----- lid top -----
  const outline = LT.map((p) => topPx(p[0], p[2]));
  line(g, [...outline, outline[0]], 6, "rgba(122,121,110,0.4)");
  // shallow moulded panel
  const panel = lidRing(104, 57, 13, topY).map((p) => topPx(p[0], p[2]));
  line(g, [...panel, panel[0]], 2.2, "rgba(26,26,23,0.45)");
  line(g, [...panel.map(([x, y]) => [x, y + 2.2]), [panel[0][0], panel[0][1] + 2.2]], 1.6, "rgba(128,126,114,0.4)");
  line(h, [...panel, panel[0]], 3, "rgb(92,92,92)");

  label(g, h);
  lock(g, h);
  crack(g, h);
  gnaw(g);
  seed = 1997222289;                              // fixed, so the mud keeps the layout already approved
  mud(g, chains);
  holes(g, h);
  const after = seed;
  insides(g);
  seed = after;

  // bottom swatch
  g.fillStyle = rgba(BASE, 1); g.fillRect(394, 0, 118, 74);
  for (let i = 0; i < 260; i++) {
    const x = range(396, 510), y = range(2, 72);
    if (Math.min(x - 396, 510 - x, y - 2, 72 - y) < 16) dab(g, x, y, range(3, 9), rnd() < 0.5 ? MUD : MUDD, 0.2);
  }


  grain(g);
  cut(g);

  return [col, normalFrom(h)];
}

// fine grain and slow unevenness over everything
function grain(g) {
  const img = g.getImageData(0, 0, SIZE, SIZE), d = img.data;
  const lattice = (cell) => {
    const n = Math.ceil(SIZE / cell) + 2, v = Array.from({ length: n * n }, () => rnd() * 2 - 1);
    return (x, y) => {
      const fx = x / cell, fy = y / cell, ix = fx | 0, iy = fy | 0;
      const sx = (fx - ix) ** 2 * (3 - 2 * (fx - ix)), sy = (fy - iy) ** 2 * (3 - 2 * (fy - iy));
      const at = (i, j) => v[j * n + i];
      return (at(ix, iy) * (1 - sx) + at(ix + 1, iy) * sx) * (1 - sy) + (at(ix, iy + 1) * (1 - sx) + at(ix + 1, iy + 1) * sx) * sy;
    };
  };
  const slow = lattice(38), mid = lattice(13), fine = lattice(2);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const i = (y * SIZE + x) * 4;
    const k = 1 + slow(x, y) * 0.075 + mid(x, y) * 0.035 + fine(x, y) * 0.065 + (rnd() - 0.5) * 0.05;
    const warm = slow(y, x) * 2.5;
    d[i] = d[i] * k + warm; d[i + 1] = d[i + 1] * k + warm * 0.5; d[i + 2] = d[i + 2] * k - warm;
  }
  g.putImageData(img, 0, 0);
}

function label(g, h) {
  // 96 x 56 mm paper, back-left of the lid
  const [cx, cy] = topPx(-50, Z0 - 20), w = 96 * TS, ht = 56 * TS;
  const [p, q] = canvas();
  const x0 = 10, y0 = 10;
  q.beginPath();
  q.moveTo(x0 + 3, y0);
  q.lineTo(x0 + w - 2, y0 + 1);
  q.lineTo(x0 + w, y0 + ht - 22);                  // lower-right corner torn away
  [[w - 5, ht - 17], [w - 8, ht - 12], [w - 15, ht - 10], [w - 17, ht - 4], [w - 26, ht]].forEach(([a, b]) => q.lineTo(x0 + a, y0 + b));
  q.lineTo(x0 + 2, y0 + ht - 1);
  q.lineTo(x0, y0 + 3);
  q.closePath();
  q.fillStyle = "rgb(170,160,131)"; q.fill();
  q.globalCompositeOperation = "source-atop";
  q.fillStyle = "rgb(132,80,64)"; q.fillRect(x0, y0 + 4, w, 27);
  q.textAlign = "center"; q.textBaseline = "middle";
  q.fillStyle = "rgb(204,193,162)";
  q.font = "bold 24px Arial, sans-serif";
  q.fillText("WARNING", x0 + w / 2 + 11, y0 + 18.5);
  // hazard triangle
  q.beginPath(); q.moveTo(x0 + 18, y0 + 7); q.lineTo(x0 + 30, y0 + 28); q.lineTo(x0 + 6, y0 + 28); q.closePath(); q.fill();
  q.fillStyle = "rgb(132,80,64)"; q.fillRect(x0 + 16.5, y0 + 14, 3, 7); q.fillRect(x0 + 16.5, y0 + 23, 3, 3);
  q.fillStyle = "rgb(46,40,32)";
  q.font = "bold 17px Arial, sans-serif";
  q.fillText("RAT BAIT INSIDE", x0 + w / 2, y0 + 43);
  q.font = "bold 8.5px Arial, sans-serif";
  q.fillText("DO NOT OPEN OR MOVE", x0 + w / 2, y0 + 58);
  q.fillText("KEEP CHILDREN AND PETS AWAY", x0 + w / 2, y0 + 70);
  q.fillRect(x0 + 8, y0 + 76, w - 34, 1);
  q.font = "7.5px Arial, sans-serif";
  q.textAlign = "left";
  q.fillText("MARLOW & FINCH VERMIN CO.", x0 + 8, y0 + 83);
  // sun-faded, water-stained
  for (let i = 0; i < 45; i++) dab(q, range(x0, x0 + w), range(y0, y0 + ht), range(6, 22), [188, 179, 150], range(0.08, 0.3));
  for (let i = 0; i < 70; i++) {
    const t = rnd();
    dab(q, x0 + w * (0.62 + 0.38 * t) + range(-6, 6), y0 + ht - range(0, 26) * t, range(3, 10), [112, 88, 56], range(0.06, 0.2));
  }
  for (let i = 0; i < 80; i++) {
    const a = rnd() * (w + ht) * 2;
    const [ex, ey] = a < w ? [a, 0] : a < w + ht ? [w, a - w] : a < 2 * w + ht ? [a - w - ht, ht] : [0, a - 2 * w - ht];
    dab(q, x0 + ex, y0 + ey, range(3, 8), [104, 90, 66], 0.2);
  }

  g.save();
  g.translate(cx, cy); g.rotate(-0.035);
  g.shadowColor = "rgba(10,10,8,0.6)"; g.shadowBlur = 3; g.shadowOffsetY = 1.5;
  g.drawImage(p, -x0 - w / 2, -y0 - ht / 2);
  g.restore();
  h.save();
  h.translate(cx, cy); h.rotate(-0.035);
  h.fillStyle = "rgb(138,138,138)"; h.fillRect(-w / 2, -ht / 2, w, ht);
  h.restore();
}

function lock(g, h) {
  const [x, y] = topPx(8, Z0 + 37), r = 25;
  const box = (c, rr, dy = 0) => { c.beginPath(); c.roundRect(x - rr, y - rr + dy, rr * 2, rr * 2, rr * 0.3); };
  // raised lip below, pocket, shadowed far wall
  g.fillStyle = "rgba(170,168,153,0.75)"; box(g, r + 2.5, 1.5); g.fill();
  g.fillStyle = "rgb(20,20,18)"; box(g, r + 1, -0.5); g.fill();
  const gr = g.createLinearGradient(0, y - r, 0, y + r);
  gr.addColorStop(0, "rgb(14,14,12)"); gr.addColorStop(0.45, "rgb(40,39,35)"); gr.addColorStop(1, "rgb(66,63,54)");
  g.fillStyle = gr; box(g, r - 3, 1); g.fill();
  // lock cylinder
  g.fillStyle = "rgb(8,8,7)"; g.beginPath(); g.arc(x, y + 1, 14, 0, 7); g.fill();
  const m = g.createLinearGradient(x - 10, y - 8, x + 10, y + 12);
  m.addColorStop(0, "rgb(168,162,142)"); m.addColorStop(1, "rgb(82,76,62)");
  g.fillStyle = m; g.beginPath(); g.arc(x, y + 3, 11.5, 0, 7); g.fill();
  g.fillStyle = "rgb(20,17,12)"; g.fillRect(x - 2.5, y - 5, 5, 16);
  for (let i = 0; i < 40; i++) dab(g, x + range(-r, r), y + range(r * 0.4, r), range(2, 5), DUST, 0.2);
  h.filter = "blur(1.5px)";
  h.fillStyle = "rgb(30,30,30)"; box(h, r); h.fill();
  h.fillStyle = "rgb(100,100,100)"; h.beginPath(); h.arc(x, y + 2, 12, 0, 7); h.fill();
  h.filter = "none";
}

function crack(g, h) {
  const run = (from, to, w) => {
    let prev = topPx(from[0], from[1] + Z0);
    const n = 14;
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const p = topPx(from[0] + (to[0] - from[0]) * t + (i < n ? range(-1.3, 1.3) : 0), from[1] + (to[1] - from[1]) * t + (i < n ? range(-1.3, 1.3) : 0) + Z0);
      const k = w * (1 - t) + 0.35;
      line(g, [[prev[0] + 1.2, prev[1] + 1.2], [p[0] + 1.2, p[1] + 1.2]], k * 0.7, `rgba(140,135,118,${0.6 * (1 - t * 0.7)})`);
      line(g, [prev, p], k, `rgba(8,8,7,${1 - t * 0.55})`);
      line(h, [prev, p], k, "rgb(70,70,70)");
      prev = p;
    }
  };
  run([63.5, 33], [32, 6], 2.6);
  run([54, 25], [57, 6], 1.5);
}

// The bitten outline, drawn by hand: [point] is a straight stretch, [control, point] a scoop.
const BITE = {
  top: [[65, 67], [[57, 60], [69, 51]], [73, 44.5], [68, 39], [63, 32.5], [69.5, 37], [76.5, 42.5],
    [[80, 34], [86, 45]], [89.5, 44], [91, 39], [[82, 31], [93, 27]], [99, 26.5], [[108, 17], [115, 23]]],
  front: [[72, 0], [[64, 2], [68, 8]], [66.5, 10.5], [[60, 13], [65, 16]]],     // x, height above the joint
  right: [[28, 0], [[23.5, 3], [26, 8]], [[18, 13], [23, 19]]],        // z, height above the joint
};
function outline(path, map) {
  let last = path[0];
  const out = [map(last)];
  for (const step of path.slice(1)) {
    const [c, to] = Array.isArray(step[0]) ? step : [null, step];
    for (let i = 1; i <= 8; i++) {
      const t = i / 8;
      const p = [0, 1].map((k) => c ? (1 - t) ** 2 * last[k] + 2 * t * (1 - t) * c[k] + t * t * to[k] : last[k] + (to[k] - last[k]) * t);
      const [x, y] = map(p);
      const nick = i < 8 ? 0.7 : 0;
      out.push([x + range(-nick, nick), y + range(-nick, nick)]);
    }
    last = to;
  }
  return out;
}
// each run: the edge in atlas pixels, the far corner of the piece that is gone, the lowest row it may touch
function biteRuns() {
  seed = 4242;
  const skirt = (path, x, z, far) => {
    const floor = sidePx(x, 0, seamY(z))[1] - 3.5;                    // the tub uses the atlas just below
    const edge = outline(path, ([a, h]) => { const [px, py] = sidePx(x, far.u(a), seamY(z) + h); return [px, Math.min(py, floor)]; });
    const cx = sidePx(x, far.u(far.a), 0)[0];
    return { edge, far: [[cx, edge.at(-1)[1] - 2], [cx, floor]], floor };
  };
  return [
    { edge: outline(BITE.top, ([x, z]) => topPx(x, z + Z0)), far: [topPx(117, 23 + Z0), topPx(117, 75), topPx(65, 75)], floor: 242 },
    skirt(BITE.front, "A1", 72 + Z0, { u: frontU, a: 108 }),
    skirt(BITE.right, "A2", 30 + Z0, { u: (z) => rightU(z + Z0), a: 60 }),
  ];
}

// chewed rim: scraped pale plastic 3 to 6 mm wide, crossed by short tooth scratches
function gnaw(g) {
  const runs = biteRuns();
  g.save();
  g.globalCompositeOperation = "source-atop";
  for (const { edge, floor } of runs) {
    g.save();
    g.beginPath(); g.rect(0, 0, SIZE, floor + 2); g.clip();
    const marks = [];
    let width = 7, since = 0, next = 3, bunch = 3, lean = 0;
    for (let i = 0; i < edge.length - 1; i++) {
      const [a, b] = [edge[i], edge[i + 1]], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let d = 0; d < len; d += 1.6) {
        const x = a[0] + (b[0] - a[0]) * d / len, y = a[1] + (b[1] - a[1]) * d / len;
        width = Math.max(5, Math.min(9.5, width + range(-0.9, 0.9)));
        dab(g, x + range(-1, 1), y + range(-1, 1), width, [112, 108, 96], 0.23);
        since += 1.6;
        if (since < next) continue;
        since = 0;
        next = range(1.8, 3.2);
        if (--bunch < 0) { bunch = 1 + (rnd() * 4 | 0); lean = range(-0.6, 0.6); next = range(5, 13); }
        marks.push([x, y, Math.atan2(b[0] - a[0], a[1] - b[1]) + lean + range(-0.12, 0.12), width]);
      }
    }
    // scratches go on last, so the scraped band does not veil them
    for (const [x, y, turn, w] of marks) {
      const dx = Math.cos(turn), dy = Math.sin(turn), l = range(0.45, 1.05) * w, k = range(-1.5, 1.5);
      const ends = [[x - dx * l + k, y - dy * l], [x + dx * l + k, y + dy * l]];
      line(g, ends, range(0.9, 1.4), `rgba(38,35,29,${range(0.55, 0.85)})`);
      line(g, ends.map(([px, py]) => [px - dy * 1.3, py + dx * 1.3]), 0.8, "rgba(156,151,134,0.55)");
    }
    g.restore();
  }
  g.restore();
}

// inside of the box: dim grey-brown, lighter at the opening, a little dirt
function insides(g) {
  const fade = (x, y, w, h, across, stops) => {
    const gr = across ? g.createLinearGradient(x, 0, x + w, 0) : g.createLinearGradient(0, y, 0, y + h);
    stops.forEach(([t, c]) => gr.addColorStop(t, c));
    g.fillStyle = gr; g.fillRect(x, y, w, h);
  };
  [1, 0.8, 0.9, 0.66, 0.72, 0.84].forEach((tone, i) => {
    const c = (r, gr, b) => `rgb(${r * tone | 0},${gr * tone | 0},${b * tone | 0})`;
    fade(397 + i * 18.6, 166, 18.6, 74, false, [[0, c(100, 89, 72)], [0.35, c(68, 60, 48)], [1, c(36, 32, 26)]]);
  });
  fade(440, 246, 72, 72, false, [[0, "rgb(40,35,28)"], [1, "rgb(56,49,39)"]]);
  dab(g, 496, 306, 44, [94, 82, 63], 0.6);                               // light falls in by the corner
  for (let i = 0; i < 70; i++) dab(g, range(442, 510), range(248, 316), range(1.2, 5), rnd() < 0.55 ? [104, 88, 62] : [20, 17, 12], range(0.25, 0.6));
  for (let i = 0; i < 50; i++) dab(g, range(398, 508), range(208, 236), range(2, 6), rnd() < 0.6 ? [96, 80, 56] : [22, 19, 14], range(0.15, 0.4));
  // entry holes, fainter
  fade(440, 322, 72, 42, true, [[0, "rgb(50,44,36)"], [0.5, "rgb(28,25,20)"], [1, "rgb(15,13,11)"]]);
  for (let i = 0; i < 40; i++) dab(g, range(442, 480), range(324, 362), range(1, 3.5), [74, 63, 46], range(0.15, 0.4));
}

// cutouts: tooth scallops and the two entry holes
function cut(g) {
  g.save();
  g.globalCompositeOperation = "destination-out";
  g.fillStyle = "#000";
  for (const { edge, far } of biteRuns()) {
    g.beginPath();
    [...edge, ...far].forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
    g.fill();
  }
  for (const [x, y] of holeCentres()) { g.beginPath(); g.arc(x, y, HOLE.r * SS, 0, 7); g.fill(); }
  g.restore();
}
const holeCentres = () => [
  sidePx("A2", rightU(HOLE.z), HOLE.y),
  sidePx("A1", HOLE.z - Z0 + 54, HOLE.y),
];
function holes(g, h) {
  const R = HOLE.r * SS;
  for (const [x, y] of holeCentres()) {
    // moulded collar, lit from above
    const gr = g.createLinearGradient(0, y - R - 6, 0, y + R + 6);
    gr.addColorStop(0, "rgb(142,140,128)"); gr.addColorStop(0.5, "rgb(92,90,81)"); gr.addColorStop(1, "rgb(48,46,39)");
    g.strokeStyle = gr; g.lineWidth = 9;
    g.beginPath(); g.arc(x, y, R + 3.5, 0, 7); g.stroke();
    g.strokeStyle = "rgba(14,14,12,0.6)"; g.lineWidth = 1.8;
    g.beginPath(); g.arc(x, y, R + 8.5, 0, 7); g.stroke();
    // grubby sill where rats pass
    for (let i = 0; i < 60; i++) {
      const a = range(0.15, Math.PI - 0.15);
      dab(g, x + Math.cos(a) * (R + range(0, 6)), y + Math.sin(a) * (R + range(0, 5)), range(2, 6), rnd() < 0.5 ? MUD : [50, 40, 28], 0.28);
    }
    h.strokeStyle = "rgb(186,186,186)"; h.lineWidth = 8; h.filter = "blur(1.5px)";
    h.beginPath(); h.arc(x, y, R + 3.5, 0, 7); h.stroke();
    h.filter = "none";
  }
}

// dried mud splashed round the foot: one ragged band, spatter above it
function mud(g, chains) {
  for (const s of ["A1", "A2", "B"]) {
    const x0 = STRIP[s].x, len = chains[s].at(-1).u * SS, base = STRIP[s].base;
    g.save();
    g.beginPath(); g.rect(x0 - 2, base - 58, len + 4, 60); g.clip();
    // height wanders between random knots, so the band never repeats
    const knots = [];
    for (let x = 0; x <= len + 60; x += range(9, 30)) knots.push([x, range(5, 25)]);
    const height = (x) => {
      const i = Math.max(1, knots.findIndex((k) => k[0] >= x));
      const [a, b] = [knots[i - 1], knots[i]];
      return a[1] + (b[1] - a[1]) * Math.max(0, x - a[0]) / (b[0] - a[0]);
    };
    for (let i = 0; i < len * 7; i++) {
      const u = range(0, len), t = rnd() ** 1.25;
      dab(g, x0 + u, base - t * height(u) + range(-2.5, 2.5), range(1.5, 5.5), rnd() < 0.6 ? MUD : rnd() < 0.7 ? MUDD : [134, 119, 91], range(0.14, 0.4));
    }
    // thrown spatter, thickest in a few bursts
    for (let n = 0; n < len / 45; n++) {
      const u = range(0, len);
      for (let i = 0; i < 38; i++) {
        const du = range(-16, 16), up = rnd() ** 1.5 * 26 * (1 - Math.abs(du) / 24);
        const x = x0 + u + du, y = base - height(u + du) * 0.8 - up, r = range(0.8, 2.6);
        dab(g, x, y, r * 1.25, rnd() < 0.7 ? MUD : MUDD, range(0.45, 0.85));
      }
    }
    for (let i = 0; i < len / 3; i++) dab(g, x0 + range(0, len), base - range(0, 4), range(2, 6), [62, 51, 38], 0.3);
    g.restore();
  }
}

function normalFrom(h) {
  const src = h.getImageData(0, 0, SIZE, SIZE).data;
  const [c, g] = canvas();
  const img = g.createImageData(SIZE, SIZE), d = img.data;
  const at = (x, y) => src[(Math.max(0, Math.min(SIZE - 1, y)) * SIZE + Math.max(0, Math.min(SIZE - 1, x))) * 4];
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const nx = -(at(x + 1, y) - at(x - 1, y)) / 90, ny = (at(x, y + 1) - at(x, y - 1)) / 90;
    const l = Math.hypot(nx, ny, 1), i = (y * SIZE + x) * 4;
    d[i] = (nx / l) * 127.5 + 127.5;
    d[i + 1] = (ny / l) * 127.5 + 127.5;
    d[i + 2] = (1 / l) * 127.5 + 127.5;
    d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}

export default function make() {
  seed = 7;
  const [colour, normal] = paint();
  const map = new THREE.CanvasTexture(colour);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(normal);
  normalMap.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.72, metalness: 0, alphaTest: 0.5 });
  mat.name = "bait_station_plastic";

  const group = new THREE.Group();
  group.name = "bait_station";
  const body = new THREE.Mesh(buildTub(), mat);
  body.name = "body";

  // lid pivots on the hinge line
  const hinge = new THREE.Vector3(0, (seamY(Z0 - 72) + 6) / 1000, (Z0 - 73) / 1000);
  const lidGeo = buildLid().translate(-hinge.x, -hinge.y, -hinge.z);
  const lid = new THREE.Mesh(lidGeo, mat);
  lid.name = "lid";
  lid.position.copy(hinge);
  group.add(body, lid);
  return group;
}
