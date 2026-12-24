import * as THREE from "three";

// A slanted, laminated knife block on a flat foot. One 512 px atlas, painted per pixel from
// the 3D point each pixel lands on, so grain, stains and grease run across the edges.

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------------- layout (metres) ----------------
const LEAN = THREE.MathUtils.degToRad(62);
const U = V(0, Math.sin(LEAN), Math.cos(LEAN));        // up the block, and out of the slots
const N = V(0, Math.cos(LEAN), -Math.sin(LEAN));       // across the block, front face to back face
const FOOT = 0.022, THICK = 0.095, LEN = 0.19;         // foot height, block thickness, front face length
const HW = 0.05, XS = 0.03;                            // half width, the glue line that let go
const Z3 = -0.004;                                     // where the front face meets the foot
const S0 = THICK / Math.tan(LEAN);

const P3 = V(0, FOOT, Z3);
const at = (s, t, x = 0) => P3.clone().addScaledVector(U, s).addScaledVector(N, t).setX(x);
const P4 = at(LEN, 0), P5 = at(LEN, THICK), P6 = at(-S0, THICK);
const P0 = V(0, 0, P6.z), P1 = V(0, 0, Z3 + 0.084), P2 = V(0, FOOT, P1.z);
const ZB = P0.z, ZF = P1.z;

// the break of the outer lamination: [across t, up s]
const BREAK = [[0, 0.074], [0.036, 0.097], [0.054, 0.137], [0.064, 0.096], [THICK, 0.082]];
const DROP = 0.009;                                    // the outer face tears a little lower
const brkIn = BREAK.map(([t, s]) => at(s, t, XS));
const brkOut = BREAK.map(([t, s]) => at(s - DROP, t, HW));

// ---------------- atlas regions [x, y, w, h] ----------------
const R = {
  left: [0, 0, 238, 270], right: [240, 0, 238, 270],
  torn: [480, 0, 32, 126], tang: [480, 130, 32, 106], bolster: [480, 240, 32, 28],
  front: [2, 272, 102, 196], footFront: [2, 472, 102, 24],
  top: [108, 272, 152, 144], ledge: [108, 420, 100, 90],
  back: [264, 272, 244, 92], bottom: [264, 368, 120, 60],
  cap: [392, 368, 40, 56], handle: [214, 432, 296, 78],
};
const uvOf = (r, a, b) => [(r[0] + 1 + a * (r[2] - 2)) / 512, 1 - (r[1] + 1 + b * (r[3] - 2)) / 512];

const SIDE_Z0 = ZB - 0.002, PPM = 1000;
const sideUV = (r) => (p) => [(r[0] + 2 + (p.z - SIDE_Z0) * PPM) / 512, 1 - (268 - p.y * PPM) / 512];
const X01 = (x) => (x + HW) / (2 * HW);
const sOf = (p) => (p.y - FOOT) * U.y + (p.z - Z3) * U.z;
const tOf = (p) => (p.y - FOOT) * N.y + (p.z - Z3) * N.z;
const frontUV = (p) => uvOf(R.front, X01(p.x), 1 - sOf(p) / LEN);
const backUV = (p) => uvOf(R.back, (sOf(p) + S0) / (LEN + S0), X01(p.x));
const topUV = (p) => uvOf(R.top, X01(p.x), 1 - tOf(p) / THICK);
const ledgeUV = (p) => uvOf(R.ledge, X01(p.x), (p.z - Z3) / (ZF - Z3));
const footUV = (p) => uvOf(R.footFront, X01(p.x), 1 - p.y / FOOT);
const botUV = (p) => uvOf(R.bottom, (p.z - ZB) / (ZF - ZB), X01(p.x));
const endUV = footUV;

// ---------------- mesh building ----------------
function builder() {
  const pos = [], nor = [], uv = [];
  const tri = (a, b, c, ua, ub, uc, na, nb, nc) => {
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    uv.push(...ua, ...ub, ...uc);
    if (!na) {
      const f = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
      na = nb = nc = f;
    }
    nor.push(na.x, na.y, na.z, nb.x, nb.y, nb.z, nc.x, nc.y, nc.z);
  };
  // flat polygon or quad, wound to face "out"
  const face = (pts, map, out) => {
    const e1 = V(1, 0, 0), ref = Math.abs(out.x) > 0.9 ? V(0, 0, 1) : e1;
    const a = ref.clone().addScaledVector(out, -ref.dot(out)).normalize();
    const b = out.clone().cross(a);
    const flat = pts.map((p) => new THREE.Vector2(p.dot(a), p.dot(b)));
    for (const ix of THREE.ShapeUtils.triangulateShape(flat, [])) {
      let [i, j, k] = ix;
      const n = pts[j].clone().sub(pts[i]).cross(pts[k].clone().sub(pts[i]));
      if (n.dot(out) < 0) [j, k] = [k, j];
      tri(pts[i], pts[j], pts[k], map(pts[i]), map(pts[j]), map(pts[k]));
    }
  };
  const geo = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return g;
  };
  return { tri, face, geo };
}

function blockGeometry() {
  const B = builder();
  const X = (p, x) => p.clone().setX(x);
  const down = V(0, -1, 0), up = V(0, 1, 0), fwd = V(0, 0, 1), aft = V(0, 0, -1);
  const front = N.clone().negate();

  // sides
  B.face([P0, P1, P2, P3, P4, P5, P6].map((p) => X(p, -HW)), sideUV(R.left), V(-1, 0, 0));
  B.face([...[P0, P1, P2, P3].map((p) => X(p, HW)), ...brkOut, X(P6, HW)], sideUV(R.right), V(1, 0, 0));
  // the bared glue face
  B.face([brkIn[0], X(P4, XS), X(P5, XS), ...brkIn.slice(1).reverse()], sideUV(R.right), V(1, 0, 0));

  const span = (a, b, x0, x1, map, out) => B.face([X(a, x0), X(a, x1), X(b, x1), X(b, x0)], map, out);
  for (const [x0, x1] of [[-HW, XS], [XS, HW]]) {
    span(P0, P1, x0, x1, botUV, down);
    span(P1, P2, x0, x1, footUV, fwd);
    span(P2, P3, x0, x1, ledgeUV, up);
    span(P6, P0, x0, x1, endUV, aft);
  }
  B.face([X(P3, -HW), X(P3, XS), brkIn[0], X(P4, XS), X(P4, -HW)], frontUV, front);
  B.face([X(P3, XS), X(P3, HW), brkOut[0], brkIn[0]], frontUV, front);
  B.face([X(P5, -HW), X(P5, XS), brkIn[4], X(P6, XS), X(P6, -HW)], backUV, N);
  B.face([brkIn[4], brkOut[4], X(P6, HW), X(P6, XS)], backUV, N);
  span(P4, P5, -HW, XS, topUV, U);

  // torn end of the lamination that came away
  const tornUV = (i, side) => uvOf(R.torn, side, i / (BREAK.length - 1));
  for (let i = 0; i < BREAK.length - 1; i++) {
    const a = brkIn[i], b = brkIn[i + 1], c = brkOut[i + 1], d = brkOut[i];
    const q = [[a, tornUV(i, 0)], [b, tornUV(i + 1, 0)], [c, tornUV(i + 1, 1)], [d, tornUV(i, 1)]];
    for (let [i0, i1, i2] of [[0, 1, 2], [0, 2, 3]]) {
      const n = q[i1][0].clone().sub(q[i0][0]).cross(q[i2][0].clone().sub(q[i0][0]));
      if (n.dot(U) < 0) [i1, i2] = [i2, i1];
      B.tri(q[i0][0], q[i1][0], q[i2][0], q[i0][1], q[i1][1], q[i2][1]);
    }
  }
  return B.geo();
}

// ---------------- knives ----------------
// eight-sided grip section: broad faces to the sides, narrow ones to front and back
const RING = [[1, -0.6], [1, 0.6], [0.58, 1], [-0.58, 1], [-1, 0.6], [-1, -0.6], [-0.58, -1], [0.58, -1]];
const RV = (() => {
  const w = RING.map(([a, b]) => [a * 0.0095, b * 0.015]);
  const l = w.map((p, i) => Math.hypot(w[(i + 1) % 8][0] - p[0], w[(i + 1) % 8][1] - p[1]));
  const tot = l.reduce((a, b) => a + b);
  const out = [0];
  for (const e of l) out.push(out[out.length - 1] + e / tot);
  return out;
})();

// sections: [d along the knife, half width, half depth, drift across]
function tube(B, base, secs, mapUV, lift = null) {
  const rings = secs.map(([d, hx, hn, off = 0], k) =>
    RING.map(([a, b], i) => base.clone().addScaledVector(V(1, 0, 0), a * hx)
      .addScaledVector(N, b * hn + off)
      .addScaledVector(U, d + (lift && k === secs.length - 1 ? lift[i] : 0))));
  const norms = rings.map((ring, k) => ring.map((p, i) => {
    const prev = ring[(i + 7) % 8], next = ring[(i + 1) % 8];
    const along = rings[Math.min(k + 1, rings.length - 1)][i].clone().sub(rings[Math.max(k - 1, 0)][i]).normalize();
    const n = next.clone().sub(prev).cross(along).normalize();
    if (n.dot(p.clone().sub(base).sub(U.clone().multiplyScalar(p.clone().sub(base).dot(U)))) < 0) n.negate();
    return n;
  }));
  for (let k = 0; k < rings.length - 1; k++) {
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      const q = [[k, i, i], [k, j, i + 1], [k + 1, j, i + 1], [k + 1, i, i]].map(([kk, vi, vv]) =>
        ({ p: rings[kk][vi], n: norms[kk][vi], t: mapUV(secs[kk][0], vv) }));
      let order = [[0, 1, 2], [0, 2, 3]];
      const test = q[1].p.clone().sub(q[0].p).cross(q[2].p.clone().sub(q[0].p));
      if (test.dot(q[0].n.clone().add(q[1].n)) < 0) order = order.map(([a, b, c]) => [a, c, b]);
      for (const [a, b, c] of order)
        B.tri(q[a].p, q[b].p, q[c].p, q[a].t, q[b].t, q[c].t, q[a].n, q[b].n, q[c].n);
    }
  }
  return rings[rings.length - 1];
}

const topPoint = (x, t) => at(LEN, t, x);

function bolster(B, base, k) {
  tube(B, base, [[0, 0.0086 * k, 0.0138 * k], [0.011, 0.0097 * k, 0.0152 * k]],
    (d, i) => uvOf(R.bolster, RV[i], 1 - d / 0.011));
}

function knife(x, t, len, k, mats) {
  const base = topPoint(x, t);
  const S = builder(), H = builder();
  bolster(S, base, k);
  const gripUV = (d, i) => uvOf(R.handle, (d - 0.011) / (len - 0.011), RV[i]);
  const end = tube(H, base, [
    [0.011, 0.0097 * k, 0.0152 * k],
    [len * 0.4, 0.0086 * k, 0.0134 * k, -0.0004],
    [len * 0.82, 0.0104 * k, 0.0168 * k, -0.0022],
    [len, 0.0082 * k, 0.0135 * k, -0.0034],
  ], gripUV);
  H.face(end, (p) => {
    const q = p.clone().sub(base);
    return uvOf(R.cap, 0.5 + q.x / 0.024, 0.5 - (q.dot(N) + 0.0034) / 0.036);
  }, U);
  const g = new THREE.Group();
  g.add(new THREE.Mesh(H.geo(), mats.grip), new THREE.Mesh(S.geo(), mats.steel));
  g.children[0].name = "handle";
  g.children[1].name = "bolster";
  return g;
}

function brokenKnife(x, t, mats) {
  const base = topPoint(x, t);
  const S = builder(), H = builder();
  bolster(S, base, 0.95);
  // what is left of the grip: a short ragged collar
  const lift = [0.006, -0.002, 0.009, 0.001, -0.004, 0.003, -0.003, -0.001];
  const gripUV = (d, i) => uvOf(R.handle, (d - 0.011) / 0.1, RV[i]);
  const end = tube(H, base, [[0.011, 0.0092, 0.0145], [0.026, 0.0086, 0.0134]], gripUV, lift);
  const mid = base.clone().addScaledVector(U, 0.024);
  for (let i = 0; i < 8; i += 1) {
    const a = end[i], b = end[(i + 1) % 8];
    const tc = uvOf(R.torn, 0.5, 0.5);
    const uvs = [uvOf(R.cap, 0.3, 0.3), uvOf(R.cap, 0.7, 0.3), uvOf(R.cap, 0.5, 0.7)];
    const n = a.clone().sub(mid).cross(b.clone().sub(mid));
    if (n.dot(U) > 0) H.tri(mid, a, b, uvs[2], uvs[0], uvs[1]);
    else H.tri(mid, b, a, uvs[2], uvs[1], uvs[0]);
  }
  // the bare tang, a flat strip of steel with its rivet holes
  const outline = [[0.02, -0.0105], [0.064, -0.0085], [0.090, -0.0095], [0.098, -0.003], [0.095, 0.0095], [0.02, 0.0105]];
  const pt = (d, n, sx) => base.clone().addScaledVector(U, d).addScaledVector(N, n).add(V(sx * 0.0017, 0, 0));
  const tangUV = (p) => {
    const q = p.clone().sub(base);
    return uvOf(R.tang, 0.5 + q.dot(N) / 0.024, 1 - (q.dot(U) - 0.016) / 0.084);
  };
  for (const sx of [-1, 1]) S.face(outline.map(([d, n]) => pt(d, n, sx)), tangUV, V(sx, 0, 0));
  for (let i = 0; i < outline.length - 1; i++) {
    const [d0, n0] = outline[i], [d1, n1] = outline[i + 1];
    const out = U.clone().multiplyScalar(n1 - n0).addScaledVector(N, -(d1 - d0)).normalize();
    const mapEdge = (p) => uvOf(R.tang, p.x > x ? 0.1 : 0.2, 1 - (p.clone().sub(base).dot(U) - 0.016) / 0.084);
    const c = U.clone().multiplyScalar((d0 + d1) / 2 - 0.058).addScaledVector(N, (n0 + n1) / 2);
    if (out.dot(c) < 0) out.negate();
    S.face([pt(d0, n0, -1), pt(d0, n0, 1), pt(d1, n1, 1), pt(d1, n1, -1)], mapEdge, out);
  }
  const g = new THREE.Group();
  g.add(new THREE.Mesh(H.geo(), mats.grip), new THREE.Mesh(S.geo(), mats.steel));
  g.children[0].name = "handle-stub";
  g.children[1].name = "tang";
  return g;
}

// ---------------- paint ----------------
const hash = (x, y, z) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
function noise(x, y, z = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (v) => v * v * (3 - 2 * v);
  const a = f(x - xi), b = f(y - yi), c = f(z - zi);
  const l = (p, q, t) => p + (q - p) * t;
  const h = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return l(l(l(h(0, 0, 0), h(1, 0, 0), a), l(h(0, 1, 0), h(1, 1, 0), a), b),
    l(l(h(0, 0, 1), h(1, 0, 1), a), l(h(0, 1, 1), h(1, 1, 1), a), b), c);
}
const fbm = (x, y, z) => noise(x, y, z) * 0.55 + noise(x * 2.3 + 7, y * 2.3, z * 2.3) * 0.3 + noise(x * 5.1, y * 5.1 + 3, z * 5.1) * 0.15;
const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, k) => [c[0] + (d[0] - c[0]) * k, c[1] + (d[1] - c[1]) * k, c[2] + (d[2] - c[2]) * k];
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

const WOOD = [113, 78, 52];
const LAM = [1.0, 0.91, 1.05, 0.94, 1.02];

function wood(p, face) {
  const inFoot = p.y < FOOT - 0.0001 || face === "ledge" || face === "bottom";
  const g = inFoot ? p.z : sOf(p), c = inFoot ? p.y : tOf(p);
  const lam = inFoot ? 0 : Math.max(0, Math.min(4, (p.x < -0.031 ? 0 : p.x < -0.012 ? 1 : p.x < 0.01 ? 2 : p.x < XS ? 3 : 4)));
  let col = mul(WOOD, inFoot ? (face === "ledge" ? 0.82 : 0.9) : LAM[face === "glue" ? 3 : lam]);
  // fine grain along the wood, and a slow unevenness
  const wob = noise(g * 22, p.x * 40, c * 40) * 2.2;
  const grain = noise(g * 55, c * 520 + wob, p.x * 520 + wob) - 0.5;
  const fine = noise(p.x * 800, p.y * 800, p.z * 800) - 0.5;
  const slow = fbm(p.x * 28 + 3, p.y * 28, p.z * 28) - 0.5;
  col = mul(col, 1 + grain * 0.17 + fine * 0.07 + slow * 0.2);
  return col;
}

// tapered hairline through points [a, b] in a face's own plane
function crack(a, b, pts, width) {
  let best = 9, along = 0, side = 0, total = 0;
  const lens = [];
  for (let i = 0; i < pts.length - 1; i++) { lens.push(Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1])); total += lens[i]; }
  let run = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], dx = pts[i + 1][0] - x0, dy = pts[i + 1][1] - y0;
    const t = clamp(((a - x0) * dx + (b - y0) * dy) / (dx * dx + dy * dy));
    const d = Math.hypot(a - x0 - dx * t, b - y0 - dy * t);
    if (d < best) { best = d; along = (run + lens[i] * t) / total; side = b - (y0 + dy * t); }
    run += lens[i];
  }
  const w = width * Math.pow(1 - along, 0.7) * (0.75 + noise(a * 500, b * 500) * 0.5);
  return { dark: (1 - smooth(w * 0.5, w + 0.0007, best)) * smooth(1, 0.85, along), lit: side < 0 ? (1 - smooth(w, w + 0.0022, best)) * (1 - along) : 0 };
}

const SIDE_CRACKS = {
  left: [
    [[ZF, 0.0125], [ZF - 0.022, 0.0108], [ZF - 0.038, 0.0135], [ZF - 0.066, 0.0126]],
    [[ZB, 0.008], [ZB + 0.018, 0.0096], [ZB + 0.036, 0.0082]],
  ],
  right: [
    [[ZF, 0.010], [ZF - 0.026, 0.0122], [ZF - 0.046, 0.0096], [ZF - 0.078, 0.0112]],
    [[ZB, 0.015], [ZB + 0.024, 0.0128], [ZB + 0.044, 0.0142]],
  ],
};

// slots in the top: [x, t, half width, half length] in metres
const SLOTS = [
  [-0.029, 0.066, 0.0028, 0.0165], [-0.003, 0.066, 0.0028, 0.0155], [0.018, 0.064, 0.0032, 0.018],
  [-0.029, 0.028, 0.0028, 0.013], [-0.012, 0.028, 0.0028, 0.0135], [0.002, 0.028, 0.0028, 0.0135],
  [0.0175, 0.027, 0.0078, 0.0078],
];
const slotDist = (x, t) => {
  let best = 9, which = null;
  for (const s of SLOTS) {
    const r = Math.min(s[2], s[3]);
    const qx = Math.abs(x - s[0]) - s[2] + r, qt = Math.abs(t - s[1]) - s[3] + r;
    const d = Math.hypot(Math.max(qx, 0), Math.max(qt, 0)) + Math.min(Math.max(qx, qt), 0) - r;
    if (d < best) { best = d; which = s; }
  }
  return [best, which];
};

function aged(p, face) {
  let col = wood(p, face);
  const n1 = fbm(p.x * 60, p.y * 60 + 11, p.z * 60);
  const n2 = fbm(p.x * 190 + 5, p.y * 190, p.z * 190);

  // glue lines between the laminations
  if (["front", "back", "top"].includes(face)) {
    for (const [x, k] of [[-0.031, 0.24], [-0.012, 0.15], [0.01, 0.2], [0.03, 0.3]]) {
      const d = p.x - x;
      col = mul(col, 1 - k * (1 - smooth(0.0003, 0.0014, Math.abs(d))) + k * 0.3 * (1 - smooth(0.0002, 0.0012, Math.abs(d - 0.0016))));
    }
  }
  // the joint between block and foot
  if (face !== "ledge" && face !== "bottom" && face !== "top") {
    const d = p.y - FOOT;
    col = mul(col, 1 - 0.42 * (1 - smooth(0.0004, 0.0018, Math.abs(d))) + 0.13 * (1 - smooth(0.0003, 0.0014, Math.abs(d - 0.002))));
  }

  // pale water stain climbing from the foot, with a soft ragged tide edge
  if (face !== "top" && face !== "glue") {
    const line = 0.008 + n1 * 0.048 + (n2 - 0.5) * 0.012 + 0.012 * smooth(0.0, 0.08, p.z);
    const inside = face === "bottom" ? smooth(0.42, 0.62, n1) : smooth(line + 0.004, line - 0.006, p.y);
    col = mix(col, [162, 144, 122], face === "ledge" ? 0 : inside * (0.24 + 0.34 * n2) * (face === "bottom" ? 0.55 : 1));
    if (face !== "bottom") {
      const tide = face === "ledge" ? 0 : 1 - smooth(0.0002, 0.0035 + n2 * 0.004, Math.abs(p.y - line));
      col = mix(col, [66, 46, 31], tide * (0.05 + 0.6 * noise(p.x * 70, p.y * 70, p.z * 70)));
      // dirt held where it stood on the floor
      col = mix(col, [52, 38, 27], smooth(0.006, 0.0, p.y - (n2 - 0.5) * 0.006) * 0.65);
    }
  }

  // hand grease round the slots and over the top edges
  if (face !== "bottom" && face !== "ledge") {
    const depth = LEN - sOf(p);
    const grip = smooth(0.012, 0.05, Math.abs(p.x + 0.012));
    const reach = -0.012 + n1 * 0.06 + grip * 0.022 + noise(p.x * 34, p.y * 34, p.z * 34) * 0.034 + (n2 - 0.5) * 0.018;
    let gr = smooth(reach + 0.024, reach - 0.014, depth);
    if (face === "glue") gr *= 0.55;
    if (face === "top") {
      const [d] = slotDist(p.x, tOf(p));
      gr = 0.55 + 0.55 * smooth(0.018, 0.001, d + (n2 - 0.5) * 0.02);
      gr *= 0.8 + 0.45 * n1;
    }
    col = mix(col, [37, 24, 16], clamp(gr * (0.62 + 0.45 * n2)) * 0.94);
  }
  return col;
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 512;
  const ctx = cv.getContext("2d");
  const img = ctx.createImageData(512, 512);
  const put = (r, fn) => {
    for (let j = 0; j < r[3]; j++) for (let i = 0; i < r[2]; i++) {
      const a = clamp((i - 0.5) / (r[2] - 2)), b = clamp((j - 0.5) / (r[3] - 2));
      const c = fn(a, b, r[0] + i, r[1] + j);
      const k = ((r[1] + j) * 512 + r[0] + i) * 4;
      img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2]; img.data[k + 3] = 255;
    }
  };
  put([0, 0, 512, 512], () => WOOD);

  // sides, pixel -> (z, y)
  for (const [name, r, x] of [["left", R.left, -HW], ["right", R.right, HW]]) {
    put(r, (a, b, px, py) => {
      const z = SIDE_Z0 + (px + 0.5 - r[0] - 2) / PPM, y = (268 - py - 0.5) / PPM;
      const p = V(x, y, z);
      // above the tear, the right side shows the old glue face
      let glue = false;
      if (name === "right") {
        const t = tOf(p), s = sOf(p);
        const tc = Math.max(0, Math.min(THICK, t));
        let i = 0;
        while (i < BREAK.length - 2 && tc > BREAK[i + 1][0]) i++;
        const [t0, s0] = BREAK[i], [t1, s1] = BREAK[i + 1];
        glue = y > FOOT && s > s0 + (s1 - s0) * (tc - t0) / (t1 - t0) - DROP * 0.5;
        if (glue) p.x = XS;
      }
      let col = aged(p, glue ? "glue" : "side");
      if (glue) {
        const blot = fbm(y * 75, z * 75, 4.2);
        const fibre = noise(sOf(p) * 90, tOf(p) * 650, 2) - 0.5;
        col = mix(col, [160, 134, 104], 0.6);
        col = mul(col, 1 + fibre * 0.22);
        col = mix(col, [100, 68, 40], smooth(0.46, 0.72, blot) * 0.6);   // dried glue
        const gr = smooth(0.04, 0.004, LEN - sOf(p) + (blot - 0.5) * 0.04);
        col = mix(col, [58, 40, 26], gr * 0.6);
        col = mul(col, 0.74 + 0.26 * smooth(0.0, 0.022, sOf(p) - 0.075));  // dirt in the crotch of the tear
      } else {
        for (const pts of SIDE_CRACKS[name]) {
          const k = crack(z, y, pts, 0.00125);
          col = mix(col, [180, 150, 116], k.lit * 0.28);
          col = mix(col, [28, 17, 10], k.dark * 0.95);
        }
        // worn light arris along the long edges
        const e = Math.min(Math.abs(tOf(p)), Math.abs(THICK - tOf(p)), Math.abs(LEN - sOf(p)));
        if (y > FOOT + 0.001) col = mul(col, 1 + 0.16 * (1 - smooth(0.0005, 0.0032, e)));
        else col = mul(col, 1 + 0.16 * (1 - smooth(0.0005, 0.003, FOOT - y)));
      }
      return col;
    });
  }

  const edge = (col, d) => mul(col, 1 + 0.15 * (1 - smooth(0.0004, 0.003, d)));
  const sidesD = (x) => HW - Math.abs(x);
  put(R.front, (a, b) => {
    const x = -HW + a * 2 * HW, s = (1 - b) * LEN, p = at(s, 0, x);
    return edge(aged(p, "front"), Math.min(sidesD(x), LEN - s));
  });
  put(R.back, (a, b) => {
    const x = -HW + b * 2 * HW, s = -S0 + a * (LEN + S0), p = at(s, THICK, x);
    return edge(aged(p, "back"), Math.min(sidesD(x), LEN - s));
  });
  put(R.top, (a, b) => {
    const x = -HW + a * 2 * HW, t = (1 - b) * THICK, p = at(LEN, t, x);
    let col = edge(aged(p, "top"), Math.min(x + HW, XS - x > 0 ? XS - x : 1, t, THICK - t));
    const [d, s] = slotDist(x, t);
    if (s) {
      // lit lip on the far side, shaded lip on the near side, black inside
      const lip = 1 - smooth(0.0002, 0.0022, Math.abs(d - 0.0012));
      const facing = (x - s[0]) / s[2] * 0.5 - (t - s[1]) / s[3] * 0.5;
      col = mix(col, facing > 0 ? [100, 76, 54] : [18, 11, 7], lip * (0.28 + 0.4 * noise(x * 300, t * 300, 3)));
      col = mix(col, [9, 6, 4], smooth(0.001, -0.0002, d));
    }
    return col;
  });
  put(R.ledge, (a, b) => {
    const x = -HW + a * 2 * HW, z = Z3 + b * (ZF - Z3), p = V(x, FOOT, z);
    let col = aged(p, "ledge");
    const n1 = fbm(x * 60, z * 60, 9), n2 = fbm(x * 190, z * 190, 2);
    const reach = Math.hypot((x - 0.04) * 1.15, z - ZF) + (n1 - 0.5) * 0.05 + (n2 - 0.5) * 0.012;
    const wet = smooth(0.066, 0.052, reach);
    col = mix(col, [172, 154, 132], wet * (0.3 + 0.3 * n2));
    col = mix(col, [58, 40, 27], (1 - smooth(0.0, 0.006, Math.abs(reach - 0.06))) * 0.5 * noise(x * 80, z * 80, 1));
    col = mix(col, [48, 32, 20], smooth(0.012, 0.0, z - Z3 + (n2 - 0.5) * 0.012) * 0.6);
    for (const [pts, w] of [[[[ZF, -0.022], [ZF - 0.022, -0.0205], [ZF - 0.05, -0.0232]], 0.0012], [[[ZF, 0.027], [ZF - 0.015, 0.0285], [ZF - 0.03, 0.027]], 0.001]]) {
      const k = crack(z, x, pts, w);
      col = mix(col, [28, 17, 10], k.dark * 0.95);
    }
    return edge(col, Math.min(sidesD(x), ZF - z));
  });
  put(R.footFront, (a, b) => {
    const x = -HW + a * 2 * HW, y = (1 - b) * FOOT, p = V(x, y, ZF);
    let col = mul(aged(p, "footFront"), 0.9);
    // end grain: faint bowed rings
    col = mul(col, 1 + (noise(Math.hypot(x - 0.014, y + 0.03) * 650, 3) - 0.5) * 0.2);
    for (const pts of [[[-0.022, 0], [-0.0205, 0.008], [-0.0225, 0.017]], [[0.027, 0], [0.0285, 0.007], [0.0272, 0.013]], [[-0.05, 0.0118], [-0.039, 0.0108], [-0.03, 0.012]]]) {
      const k = crack(x, y, pts, 0.0012);
      col = mix(col, [28, 17, 10], k.dark * 0.95);
    }
    return edge(col, Math.min(sidesD(x), FOOT - y));
  });
  put(R.bottom, (a, b) => aged(V(-HW + b * 2 * HW, 0, ZB + a * (ZF - ZB)), "bottom"));

  // torn wood at the break: pale splinters, greyed with age
  put(R.torn, (a, b) => {
    const f = noise(a * 17, b * 9, 3), g = fbm(a * 4, b * 8, 1);
    let col = mix([134, 104, 76], [72, 49, 32], smooth(0.35, 0.72, g));
    return mul(col, 0.86 + f * 0.28);
  });

  // black grip: fine grain, dull worn patches, the tang showing front and back, three rivets a side
  const black = (a, b) => {
    const f = noise(a * 150, b * 60, 7) - 0.5, s = fbm(a * 7, b * 5, 2) - 0.5;
    return mul([37, 33, 30], 1 + f * 0.22 + s * 0.45);
  };
  put(R.handle, (a, b) => {
    let col = black(a, b);
    // narrow faces sit at these v's
    for (const k of [2, 6]) {
      const mid = (RV[k] + RV[k + 1]) / 2, d = Math.abs(b - mid);
      const strip = smooth(0.026, 0.015, d);
      let steel = mul([92, 89, 83], 0.9 + noise(a * 90, b * 30) * 0.2);
      steel = mix(steel, [96, 70, 44], smooth(0.45, 0.75, fbm(a * 14, b * 20, 5)) * 0.8);
      col = mix(col, steel, strip);
    }
    for (const k of [0, 4]) {
      const mid = (RV[k] + RV[k + 1]) / 2;
      for (const c of [0.17, 0.48, 0.77]) {
        const dx = (a - c) * 0.1, dy = (b - mid) * 0.087;    // metres, roughly
        const r = Math.hypot(dx, dy);
        col = mix(col, [12, 10, 9], smooth(0.0058, 0.0046, r) * 0.8);
        let steel = mul([150, 144, 132], 1 + (dy - dx) * -55 + (noise(a * 200, b * 80) - 0.5) * 0.2);
        steel = mix(steel, [98, 70, 44], smooth(0.0022, 0.0042, r) * 0.6);
        col = mix(col, steel, smooth(0.0046, 0.0036, r));
      }
    }
    // grime packed against the bolster
    return mix(col, [66, 48, 34], smooth(0.09, 0.0, a + (fbm(b * 20, a * 30, 8) - 0.5) * 0.09) * 0.75);
  });
  put(R.cap, (a, b) => {
    let col = mul(black(a, b), 0.72);
    col = mix(col, [62, 57, 50], smooth(0.075, 0.045, Math.abs(a - 0.5)) * smooth(0.45, 0.36, Math.abs(b - 0.5)));
    return col;
  });

  // steel: dull grey with brown tea stains at the seams
  const steel = (a, b) => mul([150, 148, 141], 1 + (noise(a * 9, b * 120, 4) - 0.5) * 0.14 + (fbm(a * 3, b * 6, 9) - 0.5) * 0.22);
  put(R.bolster, (a, b) => {
    let col = steel(a, b);
    const n = fbm(a * 14, b * 4, 6);
    col = mix(col, [100, 71, 43], smooth(0.5, 1.0, b + (n - 0.5) * 0.9) * 0.85);
    col = mix(col, [96, 72, 48], smooth(0.25, 0.0, b - (n - 0.5) * 0.3) * 0.6);
    return col;
  });
  put(R.tang, (a, b) => {
    let col = steel(a, b);
    const d = 0.016 + (1 - b) * 0.084, n = (a - 0.5) * 0.024;
    const nz = fbm(n * 300, d * 180, 3);
    col = mix(col, [99, 68, 40], smooth(0.018, -0.006, d - 0.029 - (nz - 0.5) * 0.034) * 0.9);
    col = mix(col, [118, 92, 64], smooth(0.52, 0.72, nz) * 0.5);
    for (const h of [0.046, 0.072]) {
      const r = Math.hypot(d - h, n);
      col = mix(col, [104, 74, 46], smooth(0.0072, 0.0035, r + (nz - 0.5) * 0.004) * 0.75);
      col = mix(col, [20, 15, 11], smooth(0.0037, 0.0027, r));
    }
    return col;
  });

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  const map = paint();
  const mats = {
    wood: new THREE.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0 }),
    grip: new THREE.MeshStandardMaterial({ map, roughness: 0.56, metalness: 0 }),
    steel: new THREE.MeshStandardMaterial({ map, roughness: 0.38, metalness: 0.55 }),
  };
  mats.wood.name = "wood";
  mats.grip.name = "grip";
  mats.steel.name = "steel";

  const group = new THREE.Group();
  group.name = "knife block";
  const block = new THREE.Mesh(blockGeometry(), mats.wood);
  block.name = "block";

  const chef = knife(-0.029, 0.066, 0.119, 1.0, mats);
  chef.name = "knife-chef";
  const carver = knife(-0.003, 0.066, 0.104, 0.9, mats);
  carver.name = "knife-carver";
  const broken = brokenKnife(-0.029, 0.028, mats);
  broken.name = "knife-broken";
  group.add(block, chef, carver, broken);

  // centre the whole thing over the origin
  const box = new THREE.Box3().setFromObject(group);
  const dz = -(box.min.z + box.max.z) / 2;
  group.traverse((o) => o.isMesh && o.geometry.translate(0, 0, dz));
  return group;
}
