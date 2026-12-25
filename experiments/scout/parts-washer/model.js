import * as THREE from "three";

// Parts washer, found in an abandoned garage. Metres, Y up, front faces +Z.

const TEX = 1024;
const RIM_Y = 0.707, FLOOR_Y = 0.49, BASE_Y = 0.455;
const SA = 0.405, SB = 0.218, SR = 0.058, SCZ = 0.04; // sink outline: half width, half depth, corner, centre z
const PPM = 590; // pixels per metre on the sink strips

// texture areas: [x, y, w, h] in pixels
const T = {
  sinkF: [4, 4, 724, 302],
  sinkB: [4, 314, 724, 302],
  floor: [736, 4, 284, 170],
  lidIn: [4, 624, 500, 250],
  lidOut: [514, 624, 500, 250],
  steel: [736, 182, 284, 130],
  rubber: [736, 320, 284, 70],
  wood: [736, 398, 136, 90],
  bristle: [882, 398, 138, 90],
  dark: [736, 498, 284, 118],
  drum: [4, 884, 530, 136],
  drumTop: [544, 884, 136, 136],
  lidEdge: [690, 884, 330, 40],
  leg: [690, 932, 330, 88],
};

export default function make() {
  const tex = paint();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.18 });
  const all = new THREE.Group();
  const add = (name, b) => {
    const m = new THREE.Mesh(b.geometry(), mat);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    all.add(m);
    return m;
  };

  add("sink", sink());
  add("legs", legs());
  add("shelf", shelf());
  add("drum", drum());
  const { lid, pivot } = lidPart();
  add("lid", lid);
  add("link", links(pivot));
  add("hinges", hinges());
  add("spout", spout());
  add("brush", brush());
  add("hoses", hoses());

  // turned a little, then centred on the ground
  all.rotation.y = THREE.MathUtils.degToRad(-15);
  all.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(all, true);
  const c = box.getCenter(new THREE.Vector3());
  all.position.set(-c.x, -box.min.y, -c.z);
  const root = new THREE.Group();
  root.name = "parts washer";
  root.add(all);
  return root;
}

// ---------------------------------------------------------------- geometry

class Builder {
  constructor() { this.p = []; this.n = []; this.uv = []; }
  // points are Vector3, uvs are [px, py] on the canvas, normals optional
  tri(a, b, c, ua, ub, uc, na, nb, nc) {
    if (!na) {
      const f = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
      na = nb = nc = f;
    }
    for (const [v, u, n] of [[a, ua, na], [b, ub, nb], [c, uc, nc]]) {
      this.p.push(v.x, v.y, v.z);
      this.n.push(n.x, n.y, n.z);
      this.uv.push(u[0] / TEX, 1 - u[1] / TEX);
    }
  }
  quad(a, b, c, d, ua, ub, uc, ud, na, nb, nc, nd) {
    this.tri(a, b, c, ua, ub, uc, na, nb, nc);
    this.tri(a, c, d, ua, uc, ud, na, nc, nd);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    return g;
  }
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const at = (r, u, v) => [r[0] + u * r[2], r[1] + v * r[3]];

// flat-shaded loft of closed outlines; each outline runs anticlockwise seen from the last one
function loft(b, rings, area, { capStart = true, capEnd = true } = {}) {
  const n = rings[0].length, m = rings.length;
  const lens = [0];
  for (let i = 1; i < m; i++) lens.push(lens[i - 1] + rings[i][0].distanceTo(rings[i - 1][0]));
  const L = lens[m - 1] || 1;
  for (let i = 0; i < m - 1; i++) {
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n;
      const u0 = lens[i] / L, u1 = lens[i + 1] / L, v0 = j / n, v1 = (j + 1) / n;
      b.quad(rings[i][j], rings[i][k], rings[i + 1][k], rings[i + 1][j],
        at(area, u0, v0), at(area, u0, v1), at(area, u1, v1), at(area, u1, v0));
    }
  }
  const capUV = (ring, j) => at(area, 0.02 + 0.06 * (j / ring.length), 0.3 + 0.4 * ((j * 2) % ring.length) / ring.length);
  for (let j = 1; j < n - 1; j++) {
    const f = rings[0], e = rings[m - 1];
    if (capStart) b.tri(f[0], f[j + 1], f[j], capUV(f, 0), capUV(f, j + 1), capUV(f, j));
    if (capEnd) b.tri(e[0], e[j], e[j + 1], capUV(e, 0), capUV(e, j), capUV(e, j + 1));
  }
}

// round tube along a path, smooth
function tube(b, pts, radii, sides, area, { capStart = false, capEnd = false, phase = 0 } = {}) {
  const tang = pts.map((p, i) => new THREE.Vector3()
    .subVectors(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]).normalize());
  let nrm = Math.abs(tang[0].y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0);
  const rings = [], norms = [];
  for (let i = 0; i < pts.length; i++) {
    nrm = nrm.clone().addScaledVector(tang[i], -nrm.dot(tang[i])).normalize();
    const bi = new THREE.Vector3().crossVectors(tang[i], nrm);
    const r = Array.isArray(radii) ? radii[i] : radii;
    const ring = [], nn = [];
    for (let j = 0; j < sides; j++) {
      const a = phase + (j / sides) * Math.PI * 2;
      const d = nrm.clone().multiplyScalar(Math.cos(a)).addScaledVector(bi, Math.sin(a));
      nn.push(d);
      ring.push(pts[i].clone().addScaledVector(d, r));
    }
    rings.push(ring); norms.push(nn);
  }
  const lens = [0];
  for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const L = lens[lens.length - 1];
  for (let i = 0; i < pts.length - 1; i++) {
    for (let j = 0; j < sides; j++) {
      const k = (j + 1) % sides;
      const u0 = lens[i] / L, u1 = lens[i + 1] / L, v0 = j / sides, v1 = (j + 1) / sides;
      b.quad(rings[i][j], rings[i][k], rings[i + 1][k], rings[i + 1][j],
        at(area, u0, v0), at(area, u0, v1), at(area, u1, v1), at(area, u1, v0),
        norms[i][j], norms[i][k], norms[i + 1][k], norms[i + 1][j]);
    }
  }
  const last = rings.length - 1;
  for (let j = 1; j < sides - 1; j++) {
    if (capStart) b.tri(rings[0][0], rings[0][j + 1], rings[0][j], at(area, 0.02, 0.2), at(area, 0.05, 0.6), at(area, 0.05, 0.2));
    if (capEnd) b.tri(rings[last][0], rings[last][j], rings[last][j + 1], at(area, 0.96, 0.2), at(area, 0.99, 0.2), at(area, 0.99, 0.6));
  }
}

// rounded rectangle, anticlockwise: starts at the lower left corner
function outline(cx, cy, a, bb, r, seg) {
  const corners = [
    [cx - a + r, cy - bb + r, Math.PI, 1.5 * Math.PI],
    [cx + a - r, cy - bb + r, 1.5 * Math.PI, 2 * Math.PI],
    [cx + a - r, cy + bb - r, 0, 0.5 * Math.PI],
    [cx - a + r, cy + bb - r, 0.5 * Math.PI, Math.PI],
  ];
  const out = [];
  for (const [x, y, a0, a1] of corners) {
    for (let s = 0; s <= seg; s++) {
      const t = a0 + ((a1 - a0) * s) / seg;
      out.push({ x, y, nx: Math.cos(t), ny: Math.sin(t), r });
    }
  }
  return out;
}

// the sink: one profile swept round the rounded outline
function sink() {
  const b = new Builder();
  // outline in (x, -z), so it runs front left, front right, back right, back left
  const ring = outline(0, -SCZ, SA, SB, SR, 3);
  const prof = [[-0.008, BASE_Y], [0, 0.681], [0.017, 0.691], [0.007, RIM_Y], [-0.012, 0.697], [-0.022, FLOOR_Y]];
  const hard = [true, true, false, false, false, true];
  const segN = [];
  for (let i = 0; i < prof.length - 1; i++) {
    const do_ = prof[i + 1][0] - prof[i][0], dy = prof[i + 1][1] - prof[i][1];
    const l = Math.hypot(do_, dy);
    segN.push([dy / l, -do_ / l]);
  }
  const pn = (seg, i) => {
    if (hard[i]) return segN[seg];
    const a = segN[i - 1], c = segN[i];
    const x = a[0] + c[0], y = a[1] + c[1], l = Math.hypot(x, y);
    return [x / l, y / l];
  };
  const P = (j, i) => {
    const q = ring[j % ring.length], o = prof[i][0];
    return V(q.x + (q.r + o) * q.nx, prof[i][1], -(q.y + (q.r + o) * q.ny));
  };
  const N = (j, seg, i) => {
    const q = ring[j % ring.length], [no, ny] = pn(seg, i);
    return V(no * q.nx, ny, -no * q.ny);
  };
  const s = [0];
  for (let i = 1; i < prof.length; i++) s.push(s[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
  const total = s[s.length - 1];

  // front strip: lower-left corner, front, lower-right corner, right side; back strip: the rest
  const strips = [[0, 8, T.sinkF], [8, 16, T.sinkB]];
  for (const [j0, j1, area] of strips) {
    const u = [0];
    for (let j = j0; j < j1; j++) u.push(u[u.length - 1] + P(j + 1, 1).distanceTo(P(j, 1)));
    const uv = (j, i) => [area[0] + u[j - j0] * PPM, area[1] + (total - s[i]) * PPM];
    for (let j = j0; j < j1; j++) {
      for (let i = 0; i < prof.length - 1; i++) {
        b.quad(P(j, i), P(j + 1, i), P(j + 1, i + 1), P(j, i + 1),
          uv(j, i), uv(j + 1, i), uv(j + 1, i + 1), uv(j, i + 1),
          N(j, i, i), N(j + 1, i, i), N(j + 1, i, i + 1), N(j, i, i + 1));
      }
    }
  }
  // floor inside, and the underside
  const fuv = (p) => at(T.floor, (p.x + SA) / (2 * SA), (p.z - SCZ + SB) / (2 * SB));
  const last = prof.length - 1;
  for (let j = 1; j < ring.length - 1; j++) {
    const a = P(0, last), c = P(j, last), d = P(j + 1, last);
    b.tri(a, c, d, fuv(a), fuv(c), fuv(d));
    const e = P(0, 0), f = P(j, 0), g = P(j + 1, 0);
    const duv = (p) => at(T.dark, 0.1 + 0.8 * (p.x + SA) / (2 * SA), 0.1 + 0.8 * (p.z - SCZ + SB) / (2 * SB));
    b.tri(e, g, f, duv(e), duv(g), duv(f));
  }
  return b;
}

const LEG_X = SA - 0.02, LEG_Z = SB - 0.02;

function legs() {
  const b = new Builder();
  const w = 0.046, t = 0.007;
  let k = 0;
  for (const [sx, sz] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) {
    const cx = sx * LEG_X, cz = SCZ + sz * LEG_Z;
    const section = (y, dx, dz) => {
      let pts = [[-t, -t], [-w, -t], [-w, 0], [0, 0], [0, -w], [-t, -w]]
        .map(([x, z]) => V(cx + sx * x + dx, y, cz + sz * z + dz));
      // keep the run anticlockwise seen from above, starting at the inner corner
      let area = 0;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], q = pts[(i + 1) % pts.length];
        area += p.x * -q.z - q.x * -p.z;
      }
      if (area < 0) pts = [pts[0], ...pts.slice(1).reverse()];
      return pts;
    };
    const bent = sx === 1 && sz === 1;
    const rings = bent
      ? [section(0, 0.085, 0.035), section(0.15, 0, 0), section(BASE_Y, 0, 0)]
      : [section(0, 0, 0), section(BASE_Y, 0, 0)];
    // texture runs foot to top so rust sits at the feet
    const area = [T.leg[0], T.leg[1] + (k % 2) * 44, T.leg[2] * (BASE_Y / 0.46), 44];
    loft(b, rings, area, { capEnd: false });
    k++;
  }
  return b;
}

const SHELF_TOP = 0.19;

function shelf() {
  const b = new Builder();
  const x = LEG_X - 0.007, z0 = SCZ - LEG_Z + 0.007, z1 = SCZ + LEG_Z - 0.007;
  const y0 = SHELF_TOP - 0.026, y1 = SHELF_TOP;
  const flat = (u, v) => at(T.dark, 0.02 + 0.96 * (u + x) / (2 * x), 0.02 + 0.96 * v);
  const face = (p, q) => b.quad(...p, ...p.map(q));
  const top = (c) => flat(c.x, (c.z - z0) / (z1 - z0));
  face([V(-x, y1, z1), V(x, y1, z1), V(x, y1, z0), V(-x, y1, z0)], top);
  face([V(-x, y0, z0), V(x, y0, z0), V(x, y0, z1), V(-x, y0, z1)], top);
  const lip = (c) => flat(c.x, (y1 - c.y) * 3);
  face([V(-x, y0, z1), V(x, y0, z1), V(x, y1, z1), V(-x, y1, z1)], lip);
  face([V(x, y0, z0), V(-x, y0, z0), V(-x, y1, z0), V(x, y1, z0)], lip);
  const end = (c) => flat(-x + (c.z - z0), (y1 - c.y) * 3);
  face([V(x, y0, z1), V(x, y0, z0), V(x, y1, z0), V(x, y1, z1)], end);
  face([V(-x, y0, z0), V(-x, y0, z1), V(-x, y1, z1), V(-x, y1, z0)], end);
  return b;
}

const DRUM = { x: -0.13, z: SCZ + 0.005, r: 0.148, y0: SHELF_TOP, y1: 0.425 };

function drum() {
  const b = new Builder();
  const N = 18;
  const rows = [[DRUM.y0, DRUM.r], [DRUM.y0 + 0.125, DRUM.r - 0.003], [DRUM.y1, DRUM.r + 0.004]];
  const P = (j, i) => {
    const a = -Math.PI + (j / N) * Math.PI * 2;
    let r = rows[i][1];
    // the dent, front right
    if (i === 1) r -= ({ 9: 0.012, 10: 0.042, 11: 0.034, 12: 0.008 })[j % N] || 0;
    return V(DRUM.x + Math.sin(a) * r, rows[i][0], DRUM.z + Math.cos(a) * r);
  };
  // normals averaged round each point, so the dent is a soft hollow and not facets
  const sums = Array.from({ length: N * 3 }, () => new THREE.Vector3());
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < 2; i++) {
      const c = [[j, i], [j + 1, i], [j + 1, i + 1], [j, i + 1]];
      const p = c.map(([a, r]) => P(a, r));
      const f = new THREE.Vector3().subVectors(p[2], p[0]).cross(new THREE.Vector3().subVectors(p[3], p[1])).normalize();
      for (const [a, r] of c) sums[(a % N) * 3 + r].add(f);
    }
  }
  sums.forEach((v) => v.normalize());
  const uv = (j, i) => at(T.drum, j / N, 1 - (rows[i][0] - DRUM.y0) / (DRUM.y1 - DRUM.y0));
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < 2; i++) {
      const c = [[j, i], [j + 1, i], [j + 1, i + 1], [j, i + 1]];
      b.quad(...c.map(([a, r]) => P(a, r)), ...c.map(([a, r]) => uv(a, r)), ...c.map(([a, r]) => sums[(a % N) * 3 + r]));
    }
  }
  const tuv = (p) => at(T.drumTop, 0.5 + (p.x - DRUM.x) / 0.32, 0.5 + (p.z - DRUM.z) / 0.32);
  for (let j = 1; j < N - 1; j++) {
    const a = P(0, 2), c = P(j, 2), d = P(j + 1, 2);
    b.tri(a, c, d, tuv(a), tuv(c), tuv(d));
  }
  return b;
}

// the lid: a shallow pressed pan, open and leaning back, knocked crooked
const LID = { a: 0.405, h: 0.41, lean: -11, roll: 5, px: -0.1 };

function lidMatrix() {
  const d = THREE.MathUtils.degToRad;
  return new THREE.Matrix4().makeTranslation(0, RIM_Y + 0.001, SCZ - SB - 0.022)
    .multiply(new THREE.Matrix4().makeRotationX(d(LID.lean)))
    .multiply(new THREE.Matrix4().makeTranslation(LID.px, 0, 0))
    .multiply(new THREE.Matrix4().makeRotationZ(d(LID.roll)))
    .multiply(new THREE.Matrix4().makeTranslation(-LID.px, 0, 0));
}

function lidPart() {
  const b = new Builder();
  const M = lidMatrix(), R = new THREE.Matrix3().setFromMatrix4(M);
  const ring = outline(0, LID.h / 2, LID.a, LID.h / 2, 0.05, 2);
  const prof = [[-0.008, -0.032], [0, 0], [-0.022, -0.012]];
  const n = ring.length;
  const local = (j, i) => {
    const q = ring[j % n], o = prof[i][0];
    return V(q.x + (q.r + o) * q.nx, q.y + (q.r + o) * q.ny, prof[i][1]);
  };
  const P = (j, i) => local(j, i).applyMatrix4(M);
  const faceUV = (area, flip) => (j, i) => {
    const p = local(j, i);
    const u = (p.x + LID.a) / (2 * LID.a);
    return at(area, flip ? 1 - u : u, 1 - p.y / LID.h);
  };
  const inUV = faceUV(T.lidIn, false), outUV = faceUV(T.lidOut, true);
  // side flange
  const flangeN = (j) => {
    const q = ring[j % n];
    return V(q.nx, q.ny, -0.2).normalize().applyMatrix3(R);
  };
  for (let j = 0; j < n; j++) {
    const u0 = j / n, u1 = (j + 1) / n;
    b.quad(P(j, 0), P(j + 1, 0), P(j + 1, 1), P(j, 1),
      at(T.lidEdge, u0, 1), at(T.lidEdge, u1, 1), at(T.lidEdge, u1, 0), at(T.lidEdge, u0, 0),
      flangeN(j), flangeN(j + 1), flangeN(j + 1), flangeN(j));
    b.quad(P(j, 1), P(j + 1, 1), P(j + 1, 2), P(j, 2),
      inUV(j, 1), inUV(j + 1, 1), inUV(j + 1, 2), inUV(j, 2));
  }
  for (let j = 1; j < n - 1; j++) {
    b.tri(P(0, 2), P(j, 2), P(j + 1, 2), inUV(0, 2), inUV(j, 2), inUV(j + 1, 2));
    b.tri(P(0, 0), P(j + 1, 0), P(j, 0), outUV(0, 0), outUV(j + 1, 0), outUV(j, 0));
  }
  // where the link was pinned, on the right flange
  const pivot = V(LID.a, LID.h * 0.5, -0.014).applyMatrix4(M);
  return { lid: b, pivot };
}

// the snapped link arm: each half still on its own pin, the broken ends touching
function links(pivot) {
  const b = new Builder();
  const w = 0.014;
  const bar = (pin, tip, x, skew) => {
    const dir = V(0, tip.y - pin.y, tip.z - pin.z), len = dir.length() - 0.016;
    dir.normalize();
    const side = V(0, -dir.z, dir.y);
    const pts = [[-0.016, -w], [-0.016, w], [len - 0.012 * skew, w], [len + 0.016, 0.002], [len - 0.028 * skew, -w]];
    const ring = (dx) => pts.map(([s, t]) => V(x + dx, pin.y, pin.z).addScaledVector(dir, s).addScaledVector(side, t));
    let r0 = ring(-0.0045), r1 = ring(0.0045);
    const f = new THREE.Vector3().subVectors(r0[1], r0[0]).cross(new THREE.Vector3().subVectors(r0[2], r0[0]));
    if (f.x < 0) { r0 = [r0[0], ...r0.slice(1).reverse()]; r1 = [r1[0], ...r1.slice(1).reverse()]; }
    loft(b, [r0, r1], T.steel);
  };
  const pinAt = (from, toX, r) => tube(b, [from, V(toX, from.y, from.z)], r, 4, T.steel, { capEnd: true });
  // lower half: hangs from its pin under the rim on the right wall
  const low = V(SA - 0.004, 0.686, -0.105);
  bar(low, V(0, 0.535, -0.13), SA + 0.0215, -0.6);
  pinAt(low, SA + 0.032, 0.011);
  // upper half: swings from the pin on the lid, its broken end come to rest on the rim by the other
  bar(pivot, V(0, 0.722, -0.103), SA + 0.0115, 1);
  pinAt(V(pivot.x - 0.006, pivot.y, pivot.z), SA + 0.022, 0.01);
  return b;
}

// two plain strap hinges: a leaf on the lid's lower edge, a leaf on the back rim, one barrel
function hinges() {
  const b = new Builder();
  const M = lidMatrix();
  const half = 0.032, thick = 0.008;
  const strap = (...path) => {
    const ring = (p, i) => {
      const dir = new THREE.Vector3().subVectors(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)]).normalize();
      const out = V(1, 0, 0).cross(dir).normalize().multiplyScalar(thick);
      if (out.z < 0 && out.y <= 0 || out.y < -Math.abs(out.z)) out.negate();
      let r = [[-half, 0], [half, 0], [half, 1], [-half, 1]].map(([x, t]) => V(p.x + x, p.y, p.z).addScaledVector(out, t));
      const n = new THREE.Vector3().subVectors(r[1], r[0]).cross(new THREE.Vector3().subVectors(r[2], r[0]));
      if (n.dot(dir) < 0) r = [r[0], r[3], r[2], r[1]];
      return r;
    };
    loft(b, path.map(ring), T.dark);
  };
  for (const x of [-0.27, 0.27]) {
    const onLid = V(x, 0.065, -0.01).applyMatrix4(M);
    const barrel = V(onLid.x, RIM_Y + 0.011, SCZ - SB - 0.012);
    strap(barrel, onLid);
    strap(barrel, V(onLid.x, 0.704, SCZ - SB + 0.012), V(onLid.x, 0.664, SCZ - SB + 0.012));
    tube(b, [V(barrel.x - 0.042, barrel.y, barrel.z), V(barrel.x + 0.042, barrel.y, barrel.z)], 0.015, 4, T.dark, { capStart: true, capEnd: true });
  }
  return b;
}

function spout() {
  const b = new Builder();
  const x = -0.11, z = SCZ - SB - 0.002;
  const pts = [
    V(x, RIM_Y - 0.008, z), V(x, 0.79, z - 0.002), V(x, 0.858, z + 0.022), V(x + 0.006, 0.895, z + 0.075),
    V(x + 0.014, 0.893, z + 0.135), V(x + 0.022, 0.858, z + 0.18), V(x + 0.026, 0.805, z + 0.195),
  ];
  tube(b, pts, [0.017, 0.013, 0.013, 0.013, 0.013, 0.013, 0.018], 5, T.steel, { capEnd: true });
  return b;
}

// scrub brush, its head on the floor and its grip propped up toward the right wall
function brush() {
  const b = new Builder();
  const head = V(-0.015, FLOOR_Y + 0.062, -0.082), end = V(0.175, 0.655, -0.143);
  const dir = new THREE.Vector3().subVectors(end, head).normalize();
  const side = new THREE.Vector3().crossVectors(dir, V(0, 1, 0)).normalize();
  let up = new THREE.Vector3().crossVectors(side, dir).normalize();
  // roll the face toward the viewer
  up.applyAxisAngle(dir, 0.6);
  side.applyAxisAngle(dir, 0.6);
  const rect = (s, t0, t1, w) => [[w, t0], [-w, t0], [-w, t1], [w, t1]]
    .map(([a, t]) => head.clone().addScaledVector(dir, s).addScaledVector(side, a).addScaledVector(up, t));
  const orient = (r) => {
    const n = new THREE.Vector3().subVectors(r[1], r[0]).cross(new THREE.Vector3().subVectors(r[2], r[0]));
    return n.dot(dir) < 0 ? [r[0], r[3], r[2], r[1]] : r;
  };
  loft(b, [orient(rect(-0.07, 0, 0.03, 0.03)), orient(rect(0.05, 0, 0.03, 0.03))], T.wood);
  loft(b, [orient(rect(-0.064, -0.04, 0, 0.033)), orient(rect(0.044, -0.034, 0, 0.033))], T.bristle);
  tube(b, [head.clone().addScaledVector(dir, 0.05).addScaledVector(up, 0.015), end.clone().addScaledVector(up, 0.015)],
    [0.015, 0.018], 6, T.wood, { capEnd: true });
  return b;
}

function hoses() {
  const b = new Builder();
  // brush hose, from the grip down to the floor and up the back wall
  const back = SCZ - SB + 0.018;
  const pts = [
    V(0.17, 0.66, -0.142), V(0.232, 0.648, -0.146), V(0.265, 0.565, back + 0.012), V(0.305, 0.525, back + 0.014),
    V(0.342, 0.55, back + 0.01), V(0.352, 0.625, back - 0.006),
  ];
  tube(b, pts, 0.012, 3, T.rubber);
  // feed from the drum up to the sink's drain
  tube(b, [V(DRUM.x + 0.02, DRUM.y1 - 0.002, DRUM.z + 0.035), V(DRUM.x + 0.05, BASE_Y + 0.002, DRUM.z + 0.03)], 0.022, 4, T.rubber);
  return b;
}

// ---------------------------------------------------------------- texture

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d", { willReadFrequently: true });

  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const hash = (x, y, s) => {
    let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const noise = (x, y, s) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (x, y, s) => noise(x, y, s) * 0.55 + noise(x * 2.3, y * 2.3, s + 1) * 0.3 + noise(x * 5.7, y * 5.7, s + 2) * 0.15;
  const step = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };

  const RED = "#6a3731", DARK = "#363532", STEEL = "#6c6a65", RUST = [82, 61, 47], RUST2 = [95, 74, 60];
  const SLUDGE = [34, 31, 27];
  const fill = (r, c) => { g.fillStyle = c; g.fillRect(r[0] - 4, r[1] - 4, r[2] + 8, r[3] + 8); };

  fill([4, 4, TEX - 8, TEX - 8], RED);
  fill(T.sinkF, RED); fill(T.sinkB, RED); fill(T.lidIn, RED); fill(T.lidOut, "#66342f"); fill(T.lidEdge, "#683530");
  fill(T.floor, "#4a302a"); fill(T.steel, STEEL); fill(T.rubber, "#32312f"); fill(T.wood, "#85704a");
  fill(T.bristle, "#6a5b3c"); fill(T.dark, DARK); fill(T.drum, "#5c5d58"); fill(T.drumTop, "#575853"); fill(T.leg, DARK);

  // blend a colour into an area, pixel by pixel; fn gets (px, py) inside the area and returns [alpha, rgb]
  const film = (r, fn) => {
    const img = g.getImageData(r[0], r[1], r[2], r[3]), d = img.data;
    for (let y = 0; y < r[3]; y++) {
      for (let x = 0; x < r[2]; x++) {
        const res = fn(x, y);
        if (!res || res[0] <= 0) continue;
        const i = (y * r[2] + x) * 4, a = Math.min(1, res[0]), c = res[1];
        for (let k = 0; k < 3; k++) d[i + k] += (c[k] - d[i + k]) * a;
      }
    }
    g.putImageData(img, r[0], r[1]);
  };
  const rustCol = (x, y) => {
    const t = fbm(x / 9, y / 9, 31);
    const pit = hash(x >> 1, y >> 1, 57) > 0.9 ? -10 : 0;
    return RUST.map((c, k) => c + (RUST2[k] - c) * step(0.35, 0.7, t) + pit + (t - 0.5) * 14);
  };

  // sink strips: profile position s runs from the outer bottom (0) over the rim to the floor
  const total = 0.507;
  [T.sinkF, T.sinkB].forEach((r, n) => {
    const off = n * 900;
    // sludge inside, thick at the floor and fading up the wall
    film(r, (x, y) => {
      const s = total - y / PPM;
      if (s < 0.27) return null;
      const depth = (s - 0.286) / 0.22;
      const w = (fbm((x + off) / 55, y / 40, 3) - 0.5) * 0.55;
      const a = step(0.12, 0.85, depth + w) * (0.88 + 0.12 * fbm((x + off) / 14, y / 14, 4));
      return [a, SLUDGE];
    });
    // rim: rust in one ragged band, running down both sides
    film(r, (x, y) => {
      const s = total - y / PPM, X = x + off;
      const big = fbm(X / 70, 1.7, 11), fine = fbm(X / 16, y / 16, 12) - 0.5;
      let a = 0;
      if (s >= 0.2 && s <= 0.32) {
        const hw = 0.008 + 0.026 * step(0.3, 0.75, big);
        a = 1 - step(hw * 0.5, hw + 0.012, Math.abs(s - 0.247) + fine * 0.026);
      }
      // soft runs below the roll on the outside
      if (s < 0.235) {
        const len = 0.008 + 0.085 * Math.pow(step(0.4, 0.8, fbm(X / 26, 0.3, 14)), 1.4);
        const down = (0.232 - s) / len + fine * 0.7;
        a = Math.max(a, 0.85 * (1 - step(0.1, 1.1, down)));
      }
      return [a * (0.82 + 0.3 * fbm(X / 6, y / 6, 15)), rustCol(X, y)];
    });
    // paint rubbed thin off the crown of the roll
    film(r, (x, y) => {
      const s = total - y / PPM, X = x + off;
      const a = 1 - step(0.002, 0.008, Math.abs(s - 0.256 + (fbm(X / 30, 2, 18) - 0.5) * 0.008));
      return [a * step(0.35, 0.7, fbm(X / 80, 5, 19)) * 0.75, [112, 108, 100]];
    });
    // a little grime along the bottom fold outside
    film(r, (x, y) => {
      const s = total - y / PPM;
      return s > 0.05 ? null : [0.3 * (1 - step(0.0, 0.035, s + (fbm((x + off) / 30, y / 12, 21) - 0.5) * 0.03)), SLUDGE];
    });
  });

  // floor: sludge, thinner in places, round a drain
  film(T.floor, (x, y) => [0.78 + 0.25 * step(0.3, 0.7, fbm(x / 45, y / 45, 23)), SLUDGE]);
  {
    const [cx, cy] = at(T.floor, 0.38, 0.55);
    g.fillStyle = "#4e4a43"; g.beginPath(); g.arc(cx, cy, 15, 0, 7); g.fill();
    g.fillStyle = "#14130f";
    for (const [dx, dy] of [[0, 0], [-7, 0], [7, 0], [0, -7], [0, 7]]) { g.beginPath(); g.arc(cx + dx, cy + dy, 2.6, 0, 7); g.fill(); }
  }

  // a pressed step painted as a soft dark and light edge
  const groove = (x, y, w, h, rad) => {
    g.lineWidth = 3;
    g.strokeStyle = "rgba(30,12,10,0.35)";
    g.beginPath(); g.roundRect(x, y, w, h, rad); g.stroke();
    g.strokeStyle = "rgba(190,130,112,0.22)";
    g.beginPath(); g.roundRect(x + 2.5, y + 2.5, w, h, rad); g.stroke();
  };
  const text = (str, x, y, size, col, maxW) => {
    g.fillStyle = col;
    g.font = `bold ${size}px "Arial Narrow", Arial, sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(str, x, y, maxW);
  };
  const plate = (x, y, w, h) => {
    g.fillStyle = "rgba(20,10,8,0.45)"; g.fillRect(x - 2, y - 2, w + 5, h + 5);
    g.fillStyle = "#9d9681"; g.beginPath(); g.roundRect(x, y, w, h, 5); g.fill();
    g.fillStyle = "#4c4942";
    for (const [dx, dy] of [[7, 7], [w - 7, 7], [7, h - 7], [w - 7, h - 7]]) { g.beginPath(); g.arc(x + dx, y + dy, 2.5, 0, 7); g.fill(); }
  };

  // front of the sink: a small rating plate
  {
    const x = T.sinkF[0] + 0.19 * PPM, y = T.sinkF[1] + (total - 0.165) * PPM;
    plate(x, y, 170, 58);
    text("SOLVENT TANK", x + 85, y + 20, 22, "#2d2a26", 148);
    text("MAX FILL 75 L", x + 85, y + 42, 17, "#2d2a26", 140);
    film([x - 4, y - 4, 180, 68], (px, py) => [0.4 * step(0.45, 0.8, fbm(px / 30, py / 22, 41)), [86, 66, 50]]);
  }

  // inside of the lid: warning plate high up
  {
    const r = T.lidIn;
    groove(r[0] + 40, r[1] + 34, r[2] - 80, r[3] - 74, 16);
    const x = r[0] + 110, y = r[1] + 58;
    plate(x, y, 280, 118);
    g.fillStyle = "#4a2b27"; g.fillRect(x + 16, y + 10, 248, 34);
    text("CAUTION", x + 140, y + 28, 30, "#bdb6a0", 230);
    text("KEEP LID CLOSED", x + 140, y + 66, 27, "#2d2a26", 250);
    text("WHEN NOT IN USE", x + 140, y + 96, 27, "#2d2a26", 250);
    film([x, y, 280, 118], (px, py) => [0.34 * step(0.42, 0.78, fbm(px / 48, py / 34, 43)), [96, 76, 56]]);
  }
  groove(T.lidOut[0] + 40, T.lidOut[1] + 34, T.lidOut[2] - 80, T.lidOut[3] - 74, 16);

  // lid edges: a light rust along the foot and lower corners
  for (const r of [T.lidIn, T.lidOut]) {
    film(r, (x, y) => {
      const u = x / r[2];
      const d = Math.min(r[3] - y, x + 34, r[2] - x + 34) + (fbm(x / 24, y / 24, 45) - 0.5) * 34;
      const low = 1 - step(8, 34, d);
      return [low * (0.55 + 0.4 * fbm(x / 60, u, 46)), rustCol(x, y)];
    });
  }
  // the flange strip runs round the outline: 0 = lower left, going anticlockwise
  film(T.lidEdge, (x, y) => {
    const u = x / T.lidEdge[2];
    const low = u < 0.3 || u > 0.93 ? 0.85 : 0.3;
    return [low * step(0.3, 0.65, fbm(x / 22, y / 14, 47)), rustCol(x, y)];
  });

  // legs: rust climbing from the feet (u runs up the leg)
  film(T.leg, (x, y) => {
    const h = (x / T.leg[2]) * 0.46;
    const w = (fbm(x / 22, y / 10, 51) - 0.5) * 0.09;
    const a = 1 - step(0.025, 0.14, h + w);
    const t = fbm(x / 9, y / 9, 53) * 14;
    return [a * (0.9 + 0.2 * fbm(x / 6, y / 6, 52)), [77 + t, 61 + t, 49 + t]];
  });

  // drum: plain grey steel, two faint hoops near the ends, brown film at the foot
  {
    const r = T.drum;
    for (const f of [0.08, 0.9]) {
      const y = r[1] + r[3] * f;
      g.fillStyle = "rgba(20,20,18,0.3)"; g.fillRect(r[0] - 4, y, r[2] + 8, 3);
      g.fillStyle = "rgba(196,196,188,0.16)"; g.fillRect(r[0] - 4, y - 3, r[2] + 8, 3);
    }
    film(r, (x, y) => {
      const v = y / r[3] + (fbm(x / 34, y / 22, 55) - 0.5) * 0.2;
      return [0.8 * step(0.64, 0.98, v), [80, 63, 50]];
    });
    const t = T.drumTop, cx = t[0] + 68, cy = t[1] + 68;
    g.lineWidth = 5; g.strokeStyle = "rgba(20,20,18,0.4)"; g.beginPath(); g.arc(cx, cy, 57, 0, 7); g.stroke();
    g.lineWidth = 3; g.strokeStyle = "rgba(200,200,186,0.2)"; g.beginPath(); g.arc(cx, cy, 61, 0, 7); g.stroke();
  }

  // spout: the close segments of a flexible neck
  for (let x = T.steel[0]; x < T.steel[0] + T.steel[2]; x += 13) {
    g.fillStyle = "rgba(24,22,20,0.4)"; g.fillRect(x, T.steel[1] - 4, 3, T.steel[3] + 8);
    g.fillStyle = "rgba(210,206,194,0.2)"; g.fillRect(x + 3, T.steel[1] - 4, 3, T.steel[3] + 8);
  }
  film(T.steel, (x, y) => [0.65 * (1 - step(0.02, 0.3, x / T.steel[2] + (fbm(x / 20, y / 20, 61) - 0.5) * 0.25)), rustCol(x, y)]);

  // bristles and wood grain
  for (let i = 0; i < 150; i++) {
    g.fillStyle = rnd() < 0.5 ? "rgba(30,24,14,0.4)" : "rgba(170,150,105,0.3)";
    g.fillRect(T.bristle[0] + rnd() * (T.bristle[2] - 2), T.bristle[1], 2, T.bristle[3]);
  }
  film(T.bristle, (x, y) => [0.7 * step(0.4, 0.95, y / T.bristle[3] + (fbm(x / 20, y / 20, 63) - 0.5) * 0.4), SLUDGE]);
  film(T.wood, (x, y) => [0.45 * step(0.45, 0.8, fbm(x / 34, y / 18, 65)), SLUDGE]);

  // the fine grain and slow unevenness of old paint, over everything
  film([0, 0, TEX, TEX], (x, y) => {
    const onDrum = y >= T.drum[1] - 4 && x < T.drumTop[0] + T.drumTop[2];
    const k = (fbm(x / 70, y / 70, 71) - 0.5) * (onDrum ? 0.03 : 0.16) + (hash(x >> 1, y >> 1, 73) - 0.5) * 0.07 + (noise(x / 3, y / 3, 75) - 0.5) * 0.04;
    return k > 0 ? [k * 0.75, [215, 200, 180]] : [-k * 1.1, [10, 6, 4]];
  });

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
