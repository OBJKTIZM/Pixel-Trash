import * as THREE from "three";

// One-gallon antifreeze jug, junked. Built in millimetres, scaled to metres at the end.
const TEX = 1024;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

const hash = (x, y, z) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
function noise(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const f = t => t * t * (3 - 2 * t);
  const fx = f(x - ix), fy = f(y - iy), fz = f(z - iz);
  const l = (a, b, t) => a + (b - a) * t;
  const at = (i, j, k) => hash(ix + i, iy + j, iz + k);
  return l(
    l(l(at(0, 0, 0), at(1, 0, 0), fx), l(at(0, 1, 0), at(1, 1, 0), fx), fy),
    l(l(at(0, 0, 1), at(1, 0, 1), fx), l(at(0, 1, 1), at(1, 1, 1), fx), fy), fz);
}
const fbm = (x, y, z, s) =>
  noise(x / s, y / s, z / s) * 0.55 + noise(x / s * 2.3 + 7, y / s * 2.3, z / s * 2.3) * 0.3 +
  noise(x / s * 5.1, y / s * 5.1 + 3, z / s * 5.1) * 0.15;

// ---------------- shape ----------------
// Front outline, anticlockwise: x, y, normal into the point, normal out of it, front depth, back depth
const R = Math.SQRT1_2;
const L = [-1, 0], D = [0, -1], Rt = [1, 0], U = [0, 1], CR = [0.63, -0.78];
const outer = [
  [-95, 16, L, L], [-89.5, 4.5, [-R, -R], [-R, -R]], [-78, 0, D, D],
  [55, 0, D, CR, 0.74, 0.94], [93, 31, CR, Rt, 0.72, 0.94],        // the flattened corner
  [95, 140, Rt, Rt, 0.9, 0.9], [95, 236, Rt, Rt, 0.63, 0.63], [89, 255, [0.75, 0.66], [0.75, 0.66], 0.64, 0.64],
  [73, 265, U, U, 0.65, 0.65], [12, 264, U, U, 0.86, 0.86], [-22, 276, [0.2, 0.98], U, 0.97, 0.97],
  [-80, 276, U, U], [-90.5, 269, [-R, R], [-R, R]], [-95, 254, L, L],
];
// The hand hole, also anticlockwise; its normals point into the hole
const hole = [
  [45, 150, 0.86], [66, 153, 0.86], [71, 228, 0.63], [62, 239, 0.65], [28, 238, 0.67], [19, 225, 0.69], [40, 163, 0.86],
].map(([x, y, s = 1]) => ({ x, y, sf: s, sb: s }));
const out = outer.map(([x, y, n0, n1, sf = 1, sb = 1]) => ({ x, y, n0, n1, sf, sb }));

function offsets(loop, isHole) {
  const n = loop.length;
  const edgeN = i => {
    const a = loop[i], b = loop[(i + 1) % n];
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
    return [dy / len, -dx / len]; // outward for an anticlockwise loop
  };
  loop.forEach((p, i) => {
    const a = edgeN((i + n - 1) % n), b = edgeN(i);
    const k = 1 + a[0] * b[0] + a[1] * b[1];
    const m = [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
    const s = isHole ? 1 : -1; // into the plastic
    p.mx = m[0] * s; p.my = m[1] * s;
    if (isHole) {
      const l = Math.hypot(a[0] + b[0], a[1] + b[1]);
      p.n0 = p.n1 = [-(a[0] + b[0]) / l, -(a[1] + b[1]) / l];
    }
  });
}
offsets(out, false);
offsets(hole, true);

const INSET = 10, ZF = 60, ZS = 47;
const facePt = (p, side) => [p.x + p.mx * INSET, p.y + p.my * INSET, side * ZF * (side > 0 ? p.sf : p.sb)];
const sidePt = (p, side) => [p.x, p.y, side * ZS * (side > 0 ? p.sf : p.sb)];
const dentPt = { x: 36, y: 36, mx: 0, my: 0, sf: 1, sb: 1 };

// ---------------- texture layout (pixels) ----------------
const FS = 2.1;
const frontUV = (x, y) => [6 + (x + 95) * FS, 592 - y * FS];
const backUV = (x, y) => [414 + (95 - x) * FS, 592 - y * FS];
const ROWS = [[600, 808], [814, 1022]];
const edgeLen = out.map((p, i) => { const q = out[(i + 1) % out.length]; return Math.hypot(q.x - p.x, q.y - p.y); });
const total = edgeLen.reduce((a, b) => a + b, 0);
const rowEdges = [[], []];
{
  // start the walk at the bottom left so the two rows come out even
  let s = 0, r = 0;
  for (let k = 0; k < out.length; k++) {
    const i = (k + 1) % out.length;
    if (r === 0 && s + edgeLen[i] / 2 > total / 2) { r = 1; s = 0; }
    rowEdges[r].push({ i, s }); s += edgeLen[i];
    if (r === 0) rowEdges.len0 = s; else rowEdges.len1 = s;
  }
}
const US = 1012 / Math.max(rowEdges.len0, rowEdges.len1);
const holeLen = hole.map((p, i) => { const q = hole[(i + 1) % hole.length]; return Math.hypot(q.x - p.x, q.y - p.y); });
const HS = 462 / holeLen.reduce((a, b) => a + b, 0);
const HX = [826, 1020];
// across a side wall: back face edge, back side edge, front side edge, front face edge
const PROFILE = [0, 0.13, 0.87, 1];

// ---------------- geometry ----------------
function builder() {
  const pos = [], nor = [], uv = [];
  const tri = (a, b, c) => {
    for (const v of [a, b, c]) {
      pos.push(v.p[0], v.p[1], v.p[2]);
      const l = Math.hypot(...v.n) || 1;
      nor.push(v.n[0] / l, v.n[1] / l, v.n[2] / l);
      uv.push(v.t[0] / TEX, 1 - v.t[1] / TEX);
    }
  };
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  const geo = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return g;
  };
  return { tri, quad, geo };
}

function bodyGeometry() {
  const B = builder();
  const all = [...out, ...hole, dentPt];
  const o = i => i, h = i => out.length + i, d = out.length + hole.length;
  const faces = [
    [o(0), o(1), o(2)], [o(0), o(2), d], [o(2), o(3), d], [o(3), o(4), d], [o(4), o(5), d], [o(0), d, o(5)],
    [o(0), o(5), h(0)], [o(0), h(0), h(6)], [o(0), h(6), o(13)], [o(13), h(6), h(5)], [o(13), h(5), o(9)],
    [o(13), o(9), o(10)], [o(13), o(10), o(11)], [o(13), o(11), o(12)],
    [o(5), h(1), h(0)], [o(5), h(2), h(1)], [o(5), o(6), h(2)], [o(6), o(7), h(2)], [o(7), h(3), h(2)],
    [o(7), o(8), h(3)], [o(8), h(4), h(3)], [o(8), o(9), h(4)], [o(9), h(5), h(4)],
  ];
  const creased = new Set([2, 3, 4]); // the dent keeps hard folds
  const faceNormals = {};
  for (const side of [1, -1]) {
    const P = all.map(p => facePt(p, side));
    const sum = all.map(() => new THREE.Vector3());
    const flat = faces.map((f, fi) => {
      const [a, b, c] = f.map(i => new THREE.Vector3(...P[i]));
      const n = b.sub(a).cross(c.sub(a));
      if (n.z < 0) n.negate();
      if (side < 0) n.negate();
      if (!(side > 0 && creased.has(fi))) f.forEach(i => sum[i].add(n));
      return n.clone().normalize();
    });
    // leaned towards straight out, so the narrow strips by the handle do not shade as creases
    all.forEach((_, i) => { sum[i].normalize(); sum[i].z += side * 0.9; sum[i].normalize(); });
    faceNormals[side] = sum;
    faces.forEach((f, fi) => {
      const v = f.map(i => ({
        p: P[i],
        n: (side > 0 && creased.has(fi)) ? flat[fi].toArray() : sum[i].toArray(),
        t: (side > 0 ? frontUV : backUV)(P[i][0], P[i][1]),
      }));
      if (side > 0) B.tri(v[0], v[1], v[2]); else B.tri(v[0], v[2], v[1]);
    });
  }
  // walls round the outline and the hole
  const wall = (p, q, np, nq, ip, iq, uvAt, flip) => {
    const col = (pt, n2, idx, u) => [
      { p: facePt(pt, -1), n: faceNormals[-1][idx].toArray(), t: uvAt(u, PROFILE[0]) },
      { p: sidePt(pt, -1), n: [n2[0], n2[1], 0], t: uvAt(u, PROFILE[1]) },
      { p: sidePt(pt, 1), n: [n2[0], n2[1], 0], t: uvAt(u, PROFILE[2]) },
      { p: facePt(pt, 1), n: faceNormals[1][idx].toArray(), t: uvAt(u, PROFILE[3]) },
    ];
    const a = col(p, np, ip, 0), b = col(q, nq, iq, 1);
    for (let k = 0; k < 3; k++) {
      if (flip) B.quad(a[k], a[k + 1], b[k + 1], b[k]);
      else B.quad(a[k], b[k], b[k + 1], a[k + 1]);
    }
  };
  rowEdges.forEach((row, r) => row.forEach(({ i, s }) => {
    const j = (i + 1) % out.length;
    const uvAt = (u, v) => [6 + (s + u * edgeLen[i]) * US, ROWS[r][0] + v * (ROWS[r][1] - ROWS[r][0])];
    wall(out[i], out[j], out[i].n1, out[j].n0, i, j, uvAt, false);
  }));
  let s = 0;
  hole.forEach((p, i) => {
    const j = (i + 1) % hole.length, s0 = s;
    const uvAt = (u, v) => [HX[0] + v * (HX[1] - HX[0]), 6 + (s0 + u * holeLen[i]) * HS];
    // corners of the hole stay soft
    wall(p, hole[j], p.n1, hole[j].n0, out.length + i, out.length + j, uvAt, true);
    s += holeLen[i];
  });
  return B;
}

const NECK = { x: -52, r: 21.5, y0: 276, y1: 284.5 };
const CAP = { r: 27, y1: 301.5, y2: 305, rt: 23.5 };
const SIDES = 12;
const ring = (r, y, i) => {
  const a = (i + 0.5) / SIDES * Math.PI * 2;
  return [NECK.x + Math.sin(a) * r, y, Math.cos(a) * r];
};
const radial = i => { const a = (i + 0.5) / SIDES * Math.PI * 2; return [Math.sin(a), 0, Math.cos(a)]; };

function addNeck(B) {
  for (let i = 0; i < SIDES; i++) {
    const v = (j, y, u, t) => ({ p: ring(NECK.r, y, j), n: radial(j), t: [906 + u / SIDES * 112, t] });
    B.quad(v(i, NECK.y0, i, 562), v(i + 1, NECK.y0, i + 1, 562), v(i + 1, NECK.y1, i + 1, 542), v(i, NECK.y1, i, 542));
  }
  // the mouth, seen only with the cap off
  const m = i => { const p = ring(NECK.r, NECK.y1, i); return { p, n: [0, 1, 0], t: [962 + (p[0] - NECK.x) * 0.5, 580 + p[2] * 0.5] }; };
  for (let i = 1; i < SIDES - 1; i++) B.tri(m(0), m(i), m(i + 1));
}

function capGeometry() {
  const B = builder();
  const sideT = (u, y) => [HX[0] + u / SIDES * (HX[1] - HX[0]), 518 - (y - NECK.y1) / (CAP.y1 - NECK.y1) * 40];
  const topT = p => [866 + (p[0] - NECK.x) * 1.35, 560 + p[2] * 1.35];
  for (let i = 0; i < SIDES; i++) {
    const j = i + 1;
    const s = (k, y) => ({ p: ring(CAP.r, y, k), n: radial(k), t: sideT(k, y) });
    B.quad(s(i, NECK.y1), s(j, NECK.y1), s(j, CAP.y1), s(i, CAP.y1));
    const bv = (k, r, y, n) => { const p = ring(r, y, k); return { p, n, t: topT(p) }; };
    const soft = k => { const q = radial(k); return [q[0], 0.7, q[2]]; };
    B.quad(bv(i, CAP.r, CAP.y1, soft(i)), bv(j, CAP.r, CAP.y1, soft(j)), bv(j, CAP.rt, CAP.y2, [0, 1, 0]), bv(i, CAP.rt, CAP.y2, [0, 1, 0]));
    const un = (k, r) => { const p = ring(r, NECK.y1, k); return { p, n: [0, -1, 0], t: topT(p) }; };
    B.quad(un(i, NECK.r), un(j, NECK.r), un(j, CAP.r), un(i, CAP.r));
  }
  const t = i => { const p = ring(CAP.rt, CAP.y2, i); return { p, n: [0, 1, 0], t: topT(p) }; };
  for (let i = 1; i < SIDES - 1; i++) B.tri(t(0), t(i), t(i + 1));
  return B.geo();
}

// ---------------- paint ----------------
const YELLOW = [166, 142, 68], CHALK = [196, 186, 147], DIRT = [88, 67, 43], GREEN = [36, 66, 49], WHITE = [203, 199, 182];
const LAB = { x0: -82, x1: 80, y0: 37, y1: 139, s: 4 };

function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return c;
}

function drawLabel(back) {
  const W = (LAB.x1 - LAB.x0) * LAB.s, H = (LAB.y1 - LAB.y0) * LAB.s;
  const c = canvas(W, H), g = c.getContext("2d", { willReadFrequently: true });
  const green = `rgb(${GREEN})`, white = `rgb(${WHITE})`;
  const text = (s, x, y, size, color, o = {}) => {
    g.font = `${o.weight || 900} ${size}px "Arial Narrow", Arial, Helvetica, sans-serif`;
    g.fillStyle = color; g.textAlign = o.align || "left"; g.textBaseline = "alphabetic";
    g.fillText(s, x, y, o.max || W);
  };
  g.fillStyle = white; g.fillRect(0, 0, W, H);
  if (!back) {
    g.fillStyle = green; g.fillRect(0, 0, W, H * 0.73);
    text("FROSTHOLM", 30, 82, 74, white, { max: 440 });
    g.fillStyle = white; g.fillRect(30, 100, 440, 8);
    text("ANTIFREEZE", 30, 204, 108, white, { max: W - 60 });
    text("+ COOLANT  ·  ALL SEASON", 32, 260, 40, white, { weight: 700, max: W - 70 });
    // snowflake
    g.strokeStyle = white; g.lineWidth = 9; g.lineCap = "round";
    const cx = W - 92, cy = 68;
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3, ux = Math.cos(a), uy = Math.sin(a);
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + ux * 46, cy + uy * 46);
      for (const s of [-1, 1]) {
        g.moveTo(cx + ux * 26, cy + uy * 26);
        g.lineTo(cx + ux * 26 + Math.cos(a + s * 0.8) * 16, cy + uy * 26 + Math.sin(a + s * 0.8) * 16);
      }
      g.stroke();
    }
    text("50/50 PREMIXED", 30, H * 0.73 + 52, 48, green, { max: 370 });
    text("READY TO USE", 30, H - 20, 34, green, { weight: 700 });
    g.fillStyle = green; g.fillRect(W - 206, H * 0.73 + 16, 178, H * 0.27 - 32);
    text("1 GAL", W - 117, H - 46, 50, white, { align: "center" });
    text("3.78 L", W - 117, H - 22, 24, white, { align: "center", weight: 700 });
  } else {
    g.fillStyle = green; g.fillRect(0, 0, W, 76);
    text("FROSTHOLM  ANTIFREEZE", 26, 54, 46, white, { max: W - 52 });
    const col = "rgb(46,52,46)";
    text("DIRECTIONS", 26, 114, 30, green);
    ["Let engine cool fully before opening.", "Drain old coolant into a sealed pan.",
      "Fill to the COLD line on the tank.", "Run engine, then check level again.",
      "Do not add water to premix."].forEach((s, i) => text(s, 26, 148 + i * 30, 23, col, { weight: 700, max: 350 }));
    text("PROTECTS TO", 420, 114, 30, green);
    g.fillStyle = green;
    [["FREEZE", "-34°F"], ["BOIL", "265°F"]].forEach(([a, b], i) => {
      g.fillRect(420, 130 + i * 70, 200, 4);
      text(a, 424, 174 + i * 70, 28, col, { weight: 700 });
      text(b, 618, 176 + i * 70, 36, col, { align: "right" });
    });
    g.strokeStyle = green; g.lineWidth = 4; g.strokeRect(26, 300, 370, 94);
    text("DANGER: HARMFUL IF SWALLOWED", 40, 334, 25, col, { max: 342 });
    text("Keep from children and pets.", 40, 366, 22, col, { weight: 700 });
    g.fillStyle = col;
    let x = 436;
    for (let i = 0; x < 610; i++) { const w = 2 + Math.floor(hash(i, 3, 9) * 3) * 2; g.fillRect(x, 298, w, 80); x += w + 3 + Math.floor(hash(i, 5, 1) * 2) * 2; }
    text("0 48213 77510 6", 524, 400, 22, col, { align: "center", weight: 700 });
  }
  return { data: g.getImageData(0, 0, W, H).data, W, H };
}

function paintTexture() {
  const c = canvas(TEX, TEX), g = c.getContext("2d");
  const img = g.createImageData(TEX, TEX), px = img.data;
  const labels = { front: drawLabel(false), back: drawLabel(true) };

  // the yellow plastic with its age, at a point on the jug
  function plastic(x, y, z, where) {
    const even = (fbm(x, y, z, 42) - 0.5) * 0.17 + (fbm(x + 90, y, z, 13) - 0.5) * 0.06;
    let col = [YELLOW[0] * (1 + even), YELLOW[1] * (1 + even), YELLOW[2] * (1 + even * 0.7)];
    // sun chalk: shoulders and handle
    const shoulder = smooth(212, 266, y + (fbm(x, y, z, 26) - 0.5) * 46);
    const grip = smooth(62, 82, x + (fbm(x, y + 40, z, 17) - 0.5) * 30) * smooth(142, 182, y);
    const chalk = Math.max(shoulder, grip * 0.9) * (0.55 + 0.75 * fbm(x, y, z, 11));
    col = mix(col, CHALK, clamp(chalk) * 0.88);
    // dirt along the foot
    const reach = 14 + 40 * fbm(x, 0, z, 30) + smooth(50, 90, x) * 10;
    const patch = fbm(x, y * 1.4, z, 8);
    let dirt = smooth(reach + 8, reach * 0.15, y + (patch - 0.5) * 26);
    dirt *= 0.6 + 0.55 * fbm(x, y, z + 5, 5);
    // and caught in the lower corner of the handle
    const hd = Math.hypot(x - 52, (y - 153) * 1.15);
    let corner = smooth(36, 8, hd + (patch - 0.5) * 30);
    if (where === "hole") corner = Math.max(corner, smooth(195, 150, y + (patch - 0.5) * 34));
    dirt = clamp(Math.max(dirt, corner * (0.7 + 0.5 * fbm(x, y, z, 4))));
    col = mix(col, DIRT, dirt * 0.93);
    return col;
  }

  function face(x, y, side) {
    let col = plastic(x, y, side * 60, "face");
    // label, read from that side
    const lx = side > 0 ? x : -x;
    const x0 = side > 0 ? LAB.x0 : -LAB.x1, x1 = side > 0 ? LAB.x1 : -LAB.x0;
    // a shallow moulded step round the label
    const dx = Math.max(x0 - 3 - lx, lx - x1 - 3), dy = Math.max(LAB.y0 - 3 - y, y - LAB.y1 - 3), dd = Math.max(dx, dy);
    if (Math.abs(dd) < 1.6) {
      const lit = (dy > dx ? (y > 88 ? -1 : 1) : (lx < (x0 + x1) / 2 ? -1 : 1));
      const k = 1 + lit * 0.11 * (1 - Math.abs(dd) / 1.6);
      col = col.map(v => v * k);
    }
    const u = (lx - x0) / (x1 - x0), v = (LAB.y1 - y) / (LAB.y1 - LAB.y0);
    if (u >= 0 && u <= 1 && v >= 0 && v <= 1) {
      // peeled away along the +x edge of the jug: viewer's right in front, left behind
      const fromEdge = side > 0 ? x1 - lx : lx - x0;
      const tear = 3 + 26 * Math.pow(fbm(3, y, side * 9, 27), 1.7) + 8 * smooth(95, 40, y) * (side > 0 ? 1 : 0.3)
        + (fbm(x, y, side, 7) - 0.5) * 16 + (fbm(x, y, side, 2.2) - 0.5) * 4;
      if (fromEdge > tear) {
        const lab = side > 0 ? labels.front : labels.back;
        const i = (Math.min(lab.H - 1, v * lab.H | 0) * lab.W + Math.min(lab.W - 1, u * lab.W | 0)) * 4;
        let ink = [lab.data[i], lab.data[i + 1], lab.data[i + 2]];
        const bleach = clamp(smooth(75, 4, fromEdge - tear + (fbm(x, y, 2, 22) - 0.5) * 40) * 0.72 + 0.1 + (fbm(x, y, 8, 30) - 0.5) * 0.22);
        ink = mix(ink, [186, 184, 158], bleach);
        const soil = smooth(68, 34, y + (fbm(x, y, 4, 9) - 0.5) * 30);
        ink = mix(ink, DIRT, soil * 0.68);
        const even = (fbm(x, y, 11, 24) - 0.5) * 0.12;
        col = ink.map(q => q * (1 + even));
        // torn paper shows pale here and there along the tear
        const fr = smooth(3.2, 0.3, fromEdge - tear) * smooth(0.32, 0.62, fbm(x, y, 6, 6));
        col = mix(col, [198, 190, 160], fr * 0.85);
      } else {
        // glue left behind, in faint patches
        const glue = smooth(0.46, 0.68, fbm(x, y, 21, 9)) * 0.5;
        col = mix(col, [150, 134, 90], glue);
        const scrap = smooth(0.69, 0.76, fbm(x * 1.4, y * 0.7, 33, 6)) * smooth(16, 2, tear - fromEdge);
        col = mix(col, [194, 188, 164], scrap * 0.9);
      }
    }
    return col;
  }

  // stress crack: a hairline running out from the upper inner corner of the hand hole
  const CRACK = [[19, 225, 0.75], [1, 216.5, 0.55], [-19, 211, 0]];
  const CRACK_LEN = [Math.hypot(18, 8.5), Math.hypot(20, 5.5)];
  function crack(x, y, col) {
    let best = 99, along = 0, w = 0, s = 0;
    for (let i = 0; i < CRACK_LEN.length; i++) {
      const [ax, ay, aw] = CRACK[i], [bx, by, bw] = CRACK[i + 1];
      const t = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2));
      const d = Math.hypot(x - ax - (bx - ax) * t, y - ay - (by - ay) * t);
      if (d < best) { best = d; w = aw + (bw - aw) * t; along = (s + CRACK_LEN[i] * t) / (CRACK_LEN[0] + CRACK_LEN[1]); }
      s += CRACK_LEN[i];
    }
    if (best > 6) return col;
    // whitened plastic either side, then the split itself as a shade of what it runs through
    const haze = smooth(5.5, 0.5, best) * (1 - along * along) * (0.55 + 0.6 * fbm(x, y, 3, 5));
    col = mix(col, [220, 211, 172], clamp(haze) * 0.5);
    const line = smooth(w + 0.35, w * 0.3, best) * smooth(1, 0.7, along);
    return col.map(v => v * (1 - line * 0.55));
  }

  function put(ix, iy, col) {
    const grain = 1 + (noise(ix / 1.7, iy / 1.7, 0.5) - 0.5) * 0.11 + (hash(ix, iy, 77) - 0.5) * 0.045;
    const i = (iy * TEX + ix) * 4;
    px[i] = col[0] * grain; px[i + 1] = col[1] * grain; px[i + 2] = col[2] * grain; px[i + 3] = 255;
  }
  const region = (x0, y0, x1, y1, fn) => {
    for (let iy = y0; iy < y1; iy++) for (let ix = x0; ix < x1; ix++) put(ix, iy, fn(ix + 0.5, iy + 0.5));
  };

  region(0, 0, TEX, TEX, () => YELLOW);
  region(0, 0, 410, 596, (u, v) => { const x = (u - 6) / FS - 95, y = (592 - v) / FS; return crack(x, y, face(x, y, 1)); });
  region(410, 0, 822, 596, (u, v) => face(95 - (u - 414) / FS, (592 - v) / FS, -1));

  // outer walls
  ROWS.forEach(([v0, v1], r) => region(0, v0 - 3, TEX, Math.min(TEX, v1 + 3), (u, v) => {
    const row = rowEdges[r];
    const s = (u - 6) / US;
    let e = row[0];
    for (const q of row) if (s >= q.s) e = q;
    const p = out[e.i], q = out[(e.i + 1) % out.length], t = clamp((s - e.s) / edgeLen[e.i]);
    const x = p.x + (q.x - p.x) * t, y = p.y + (q.y - p.y) * t;
    const f = clamp((v - v0) / (v1 - v0));
    const z = -60 + 120 * f;
    let col = plastic(x, y, z, "side");
    // parting line from the mould
    const off = z - 1;
    if (Math.abs(off) < 2.2) col = col.map(c => c * (1 + (off < 0 ? 0.12 : -0.15) * (1 - Math.abs(Math.abs(off) - 1) / 1.2)));
    return col;
  }));

  // inside the hand hole
  region(824, 0, 1024, 472, (u, v) => {
    const total = holeLen.reduce((a, b) => a + b, 0);
    let s = clamp((v - 6) / HS, 0, total - 0.01), i = 0;
    while (s > holeLen[i]) s -= holeLen[i++];
    const p = hole[i], q = hole[(i + 1) % hole.length], t = s / holeLen[i];
    const z = -60 + 120 * clamp((u - HX[0]) / (HX[1] - HX[0]));
    const x = p.x + (q.x - p.x) * t, y = p.y + (q.y - p.y) * t;
    let col = plastic(x, y, z, "hole");
    if (Math.abs(z) < 1.8) col = col.map(c => c * 0.87);
    // the crack carries over the rounded front edge of the hole
    const lean = clamp(((u - HX[0]) / (HX[1] - HX[0]) - PROFILE[2]) / (1 - PROFILE[2])) * INSET;
    if (lean > 0) col = crack(x + (p.mx + (q.mx - p.mx) * t) * lean, y + (p.my + (q.my - p.my) * t) * lean, col);
    return col;
  });

  const cap = [47, 46, 43];
  const even = (u, v) => 1 + (fbm(u, v, 40, 22) - 0.5) * 0.2;
  region(824, 473, 1024, 520, (u, v) => {
    let k = even(u, v);
    // grip ribs
    const rib = ((u - HX[0]) / (HX[1] - HX[0]) * 36) % 1;
    if (v > 482 && v < 516) k *= rib < 0.34 ? 1.42 : rib < 0.64 ? 1.0 : 0.66;
    else if (v <= 482) k *= 1.25;
    return cap.map(c => c * k);
  });
  region(824, 521, 904, 600, (u, v) => {
    const r = Math.hypot(u - 866, v - 560) / 1.35;
    let k = even(u, v);
    if (r > 15 && r < 17) k *= 0.7; else if (r >= 17 && r < 19) k *= 1.3;
    if (r > 23) k *= 1.14;
    return cap.map(c => c * k);
  });
  region(904, 538, 1024, 566, (u, v) => {
    const k = v < 547 ? 0.72 : v < 551 ? 1.14 : 1;
    return mix(YELLOW, CHALK, 0.45).map(c => c * k);
  });
  region(940, 567, 985, 596, () => [42, 36, 24]);

  g.putImageData(img, 0, 0);
  return c;
}

export default function make() {
  const tex = new THREE.CanvasTexture(paintTexture());
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0 });

  const group = new THREE.Group();
  group.name = "antifreeze-jug";

  const B = bodyGeometry();
  addNeck(B);
  const body = new THREE.Mesh(B.geo(), mat);
  body.name = "body";
  body.geometry.scale(0.001, 0.001, 0.001);

  const cg = capGeometry();
  cg.translate(-NECK.x, -NECK.y1, 0);
  cg.scale(0.001, 0.001, 0.001);
  const capMesh = new THREE.Mesh(cg, mat);
  capMesh.name = "cap";
  capMesh.position.set(NECK.x * 0.001, NECK.y1 * 0.001, 0);

  group.add(body, capMesh);
  return group;
}
