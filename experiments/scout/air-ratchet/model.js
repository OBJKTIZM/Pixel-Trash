import * as THREE from "three";

// Air ratchet, about 260 mm long. Modelled in millimetres with the tool along +X
// (head at +X), then settled on the ground and scaled to metres.

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const RAD = Math.PI / 180;
const TEX = 512;

// ---------- layout shared by geometry and paint ----------
const PHI = 40 * RAD;                       // drive axis, tipped up from +Z
const D = V(0, Math.sin(PHI), Math.cos(PHI)); // out of the head's front face
const E1 = V(1, 0, 0);                      // head face "right"
const E2 = V(0, Math.cos(PHI), -Math.sin(PHI)); // head face "up"
const HEAD_X = 106, HEAD_R = 23.5, HEAD_F = 12.5, HEAD_B = -12.5, BEV = 2.4;

// revolved body profile: x, radius
const P = [
  [-106, 18.4], // 0 butt face
  [-92, 19.6],  // 1 butt collar end
  [-91, 23.0],  // 2 grip sleeve rear lip
  [-56, 24.2],  // 3 grip swell
  [4, 21.0],    // 4 grip front lip
  [5.5, 18.0],  // 5 aluminium body
  [40, 18.0],   // 6
  [41, 20.6],   // 7 lock nut
  [52, 20.6],   // 8
];
const NECK = [[52, 11.6, 11.6], [93, 15.5, 10.6]]; // x, half width, half thickness

const ARC = [0];
for (let i = 1; i < P.length; i++) ARC.push(ARC[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
const NECK_LEN = NECK[1][0] - NECK[0][0];
const SU = 498 / (ARC[8] + NECK_LEN);       // px per mm along the body
const uArc = (mm) => 4 + mm * SU;
const NECK_U0 = uArc(ARC[8]) + 6;
const SEAM = 225;                           // body wrap seam, back and low
const wrapY = (deg) => ((SEAM - deg) % 360 + 360) % 360; // canvas y = 1 px per degree
const uAtX = (x) => {
  for (let i = 1; i < P.length; i++) {
    if (x <= P[i][0]) return uArc(ARC[i - 1] + (ARC[i] - ARC[i - 1]) * (x - P[i - 1][0]) / (P[i][0] - P[i - 1][0]));
  }
  return uArc(ARC[8]);
};

// the split in the sleeve: between columns 15 and 45 degrees
const SPLIT_A = 15, SPLIT_B = 45;
const SPLIT = { // fraction across the facet of the two edges, lift of each, floor radius
  2: { a: 0.11, b: 0.88, la: 0.6, lb: 2.8, floor: 19.6 },
  3: { a: 0.31, b: 0.8, la: 0.3, lb: 1.8, floor: 20.9 },
  4: { a: 0.54, b: 0.54, la: 0, lb: 0, floor: 0 },
};

// ---------- mesh builder ----------
class Part {
  constructor() { this.p = []; this.n = []; this.uv = []; }
  // pts: 3 Vector3, uvs: 3 [px,py] canvas pixels, out: rough outward direction, ns: optional normals
  tri(pts, uvs, out, ns) {
    const fn = pts[1].clone().sub(pts[0]).cross(pts[2].clone().sub(pts[0]));
    if (fn.lengthSq() < 1e-9) return;
    let order = [0, 1, 2];
    if (fn.dot(out) < 0) { order = [0, 2, 1]; fn.negate(); }
    fn.normalize();
    for (const i of order) {
      const q = pts[i], m = ns ? ns[i] : fn;
      this.p.push(q.x, q.y, q.z);
      this.n.push(m.x, m.y, m.z);
      this.uv.push(uvs[i][0] / TEX, 1 - uvs[i][1] / TEX);
    }
  }
  quad(a, b, c, d, ua, ub, uc, ud, out, ns) {
    this.tri([a, b, c], [ua, ub, uc], out, ns && [ns[0], ns[1], ns[2]]);
    this.tri([a, c, d], [ua, uc, ud], out, ns && [ns[0], ns[2], ns[3]]);
  }
  fan(pts, uvs, out) {
    for (let i = 1; i < pts.length - 1; i++) this.tri([pts[0], pts[i], pts[i + 1]], [uvs[0], uvs[i], uvs[i + 1]], out);
  }
  mesh(mat, name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    return m;
  }
}

const rad3 = (deg) => V(0, Math.sin(deg * RAD), Math.cos(deg * RAD));
const at = (x, r, deg) => rad3(deg).multiplyScalar(r).setX(x);

// ---------- body, grip, butt and lock nut ----------
function segNormal(i) { // 2D normal (along x, radial) of profile segment i -> i+1
  const dx = P[i + 1][0] - P[i][0], dr = P[i + 1][1] - P[i][1], l = Math.hypot(dx, dr);
  return [-dr / l, dx / l];
}

function buildBody(metal, rubber) {
  const cols = [];
  for (let k = 0; k <= 12; k++) cols.push(SEAM - k * 30); // 225 downwards
  for (let i = 0; i < 8; i++) {
    const grip = i >= 1 && i <= 4;
    const part = grip ? rubber : metal;
    // smooth only over the swell of the grip
    let n0 = segNormal(i), n1 = segNormal(i);
    if (i === 3) { const m = segNormal(2); n0 = [(n0[0] + m[0]) / 2, (n0[1] + m[1]) / 2]; }
    if (i === 2) { const m = segNormal(3); n1 = [(n1[0] + m[0]) / 2, (n1[1] + m[1]) / 2]; }
    const nv = (n, deg) => rad3(deg).multiplyScalar(n[1]).setX(n[0]).normalize();
    for (let k = 0; k < 12; k++) {
      const hi = cols[k], lo = cols[k + 1];
      const mid = (hi + lo) / 2;
      const out = nv(segNormal(i), mid);
      const isSplit = Math.abs(((mid % 360) + 360) % 360 - 30) < 1 && i >= 1 && i <= 3;
      const u0 = uArc(ARC[i]), u1 = uArc(ARC[i + 1]);
      const y0 = wrapY(hi), y1 = y0 + 30;
      if (!isSplit) {
        part.quad(
          at(P[i][0], P[i][1], lo), at(P[i + 1][0], P[i + 1][1], lo), at(P[i + 1][0], P[i + 1][1], hi), at(P[i][0], P[i][1], hi),
          [u0, y1], [u1, y1], [u1, y0], [u0, y0], out,
          [nv(n0, lo), nv(n1, lo), nv(n1, hi), nv(n0, hi)]);
        continue;
      }
      splitFacet(rubber, metal, i, out);
    }
  }
  // flat butt face and nut face
  for (const [i, dir, cx] of [[0, -1, 270], [8, 1, 334]]) {
    const pts = [], uvs = [];
    for (let k = 0; k < 12; k++) {
      const p = at(P[i][0], P[i][1], 15 + 30 * k);
      pts.push(p);
      uvs.push([cx + p.z * 1.4 * -dir, 474 - p.y * 1.4]);
    }
    metal.fan(pts, uvs, V(dir, 0, 0));
  }
}

// a point across the split facet at profile ring i
function facetPoint(i, f, lift) {
  const a = at(P[i][0], P[i][1], SPLIT_A), b = at(P[i][0], P[i][1], SPLIT_B);
  const p = a.lerp(b, f);
  return p.add(rad3(30).multiplyScalar(lift));
}
const facetUV = (i, f) => [uArc(ARC[i]), wrapY(SPLIT_A + 30 * f)];
function floorPoint(i, f) {
  const p = facetPoint(i, f, 0), s = SPLIT[i].floor / P[i][1];
  return V(p.x, p.y * s, p.z * s);
}
const floorUV = (i, f) => [134 + (P[i][0] + 91) * 1.0, 478 + 28 * (1 - f)];

function splitFacet(rubber, metal, i, out) {
  const lo = (j) => at(P[j][0], P[j][1], SPLIT_A), hi = (j) => at(P[j][0], P[j][1], SPLIT_B);
  const up = rad3(30);
  if (i === 1) { // lip face at the rear, with the sleeve's wall showing in the notch
    const s = SPLIT[2], back = V(-1, 0, 0);
    const c0 = lo(1), c1 = hi(1), d0 = lo(2), d1 = hi(2);
    const a = facetPoint(2, s.a, s.la), b = facetPoint(2, s.b, s.lb), fa = floorPoint(2, s.a), fb = floorPoint(2, s.b);
    const u = uArc(ARC[1]), w = uArc(ARC[2]);
    const uc0 = [u, wrapY(SPLIT_A)], uc1 = [u, wrapY(SPLIT_B)], ud0 = [w, wrapY(SPLIT_A)], ud1 = [w, wrapY(SPLIT_B)];
    const ua = facetUV(2, s.a), ub = facetUV(2, s.b);
    rubber.tri([c0, a, d0], [uc0, ua, ud0], back);
    rubber.tri([c0, fa, a], [uc0, [u, ua[1]], ua], back);
    rubber.tri([c0, c1, fa], [uc0, uc1, [u, ua[1]]], back);
    rubber.tri([c1, fb, fa], [uc1, [u, ub[1]], [u, ua[1]]], back);
    rubber.tri([c1, b, fb], [uc1, ub, [u, ub[1]]], back);
    rubber.tri([c1, d1, b], [uc1, ud1, ub], back);
    return;
  }
  const j = i, k = i + 1, s = SPLIT[j], t = SPLIT[k];
  const aj = facetPoint(j, s.a, s.la), bj = facetPoint(j, s.b, s.lb);
  const ak = facetPoint(k, t.a, t.la), bk = facetPoint(k, t.b, t.lb);
  const u0 = uArc(ARC[j]), u1 = uArc(ARC[k]);
  rubber.quad(lo(j), lo(k), ak, aj, [u0, wrapY(SPLIT_A)], [u1, wrapY(SPLIT_A)], facetUV(k, t.a), facetUV(j, s.a), out);
  rubber.quad(bj, bk, hi(k), hi(j), facetUV(j, s.b), facetUV(k, t.b), [u1, wrapY(SPLIT_B)], [u0, wrapY(SPLIT_B)], out);
  const faj = floorPoint(j, s.a), fbj = floorPoint(j, s.b);
  const fak = t.floor ? floorPoint(k, t.a) : ak, fbk = t.floor ? floorPoint(k, t.b) : bk;
  // the sleeve's cut wall, then the aluminium seen under it
  const wu = (p, q) => [134 + (p + 91), 446 + q];
  const sideB = up.clone().cross(V(1, 0, 0)); // across the facet
  if (sideB.dot(floorPoint(2, 1).sub(floorPoint(2, 0))) < 0) sideB.negate();
  const wallUV = (x, d) => [uAtX(x), wrapY(SPLIT_A) - d];
  const xj = P[j][0], xk = P[k][0];
  if (t.floor) {
    rubber.quad(aj, ak, fak, faj, wallUV(xj, 0), wallUV(xk, 0), wallUV(xk, 4), wallUV(xj, 4), sideB);
    rubber.quad(fbj, fbk, bk, bj, wallUV(xj, 4), wallUV(xk, 4), wallUV(xk, 0), wallUV(xj, 0), sideB.clone().negate());
    metal.quad(faj, fak, fbk, fbj, floorUV(j, s.a), floorUV(k, t.a), floorUV(k, t.b), floorUV(j, s.b), up);
  } else {
    rubber.tri([aj, ak, faj], [wallUV(xj, 0), wallUV(xk, 0), wallUV(xj, 4)], sideB);
    rubber.tri([fbj, bk, bj], [wallUV(xj, 4), wallUV(xk, 0), wallUV(xj, 0)], sideB.clone().negate());
    metal.tri([faj, ak, fbj], [floorUV(j, s.a), floorUV(k, 0.54), floorUV(j, s.b)], up);
  }
}

// ---------- neck and ratchet head ----------
function buildHead(metal) {
  const N = 10;
  const ring = ([x, w, t], a) => E2.clone().multiplyScalar(w * Math.cos(a)).addScaledVector(D, t * Math.sin(a)).setX(x);
  const nrm = ([, w, t], a) => E2.clone().multiplyScalar(Math.cos(a) / w).addScaledVector(D, Math.sin(a) / t).normalize();
  for (let k = 0; k < N; k++) {
    const a0 = k / N * Math.PI * 2, a1 = (k + 1) / N * Math.PI * 2;
    const y0 = k * 360 / N, y1 = (k + 1) * 360 / N;
    const u0 = NECK_U0, u1 = NECK_U0 + NECK_LEN * SU - 4;
    metal.quad(ring(NECK[0], a0), ring(NECK[1], a0), ring(NECK[1], a1), ring(NECK[0], a1),
      [u0, y0], [u1, y0], [u1, y1], [u0, y1], nrm(NECK[0], (a0 + a1) / 2),
      [nrm(NECK[0], a0), nrm(NECK[1], a0), nrm(NECK[1], a1), nrm(NECK[0], a1)]);
  }

  const S = 16;
  const C = V(HEAD_X, 0, 0);
  const radial = (a) => E1.clone().multiplyScalar(Math.cos(a)).addScaledVector(E2, Math.sin(a));
  const hp = (r, h, a) => radial(a).multiplyScalar(r).addScaledVector(D, h).add(C);
  const front = [], frontUV = [], back = [], backUV = [];
  for (let k = 0; k < S; k++) {
    const a0 = (k + 0.5) / S * Math.PI * 2, a1 = (k + 1.5) / S * Math.PI * 2, am = (a0 + a1) / 2;
    const u0 = 242 + k * 264 / S, u1 = 242 + (k + 1) * 264 / S;
    const top = HEAD_F - BEV;
    metal.quad(hp(HEAD_R, HEAD_B, a0), hp(HEAD_R, HEAD_B, a1), hp(HEAD_R, top, a1), hp(HEAD_R, top, a0),
      [u0, 438], [u1, 438], [u1, 414], [u0, 414], radial(am), [radial(a0), radial(a1), radial(a1), radial(a0)]);
    const bn = (a) => radial(a).add(D).normalize();
    metal.quad(hp(HEAD_R, top, a0), hp(HEAD_R, top, a1), hp(HEAD_R - BEV, HEAD_F, a1), hp(HEAD_R - BEV, HEAD_F, a0),
      [u0, 412], [u1, 412], [u1, 405], [u0, 405], bn(am), [bn(a0), bn(a1), bn(a1), bn(a0)]);
    const f = HEAD_R - BEV;
    front.push(hp(f, HEAD_F, a0));
    frontUV.push([64 + f * Math.cos(a0) * 2.7, 432 - f * Math.sin(a0) * 2.7]);
    back.push(hp(HEAD_R, HEAD_B, a0));
    backUV.push([184 - HEAD_R * Math.cos(a0) * 2.1, 420 - HEAD_R * Math.sin(a0) * 2.1]);
  }
  metal.fan(front, frontUV, D);
  metal.fan(back, backUV, D.clone().negate());

  // square drive stub, turned a little on its spindle
  const turn = 14 * RAD;
  const sq = (half, h, k) => {
    const a = turn + Math.PI / 4 + k * Math.PI / 2;
    return hp(half * Math.SQRT2, h, a);
  };
  const h0 = HEAD_F, h1 = HEAD_F + 11, h2 = HEAD_F + 13;
  for (let k = 0; k < 4; k++) {
    const out = radial(turn + (k + 1) * Math.PI / 2);
    const u = k === 3 ? 446 : 468; // only one side carries the ball detent
    metal.quad(sq(5.6, h0, k), sq(5.6, h0, k + 1), sq(5.6, h1, k + 1), sq(5.6, h1, k),
      [u, 482], [u + 16, 482], [u + 16, 450], [u, 450], out);
    metal.quad(sq(5.6, h1, k), sq(5.6, h1, k + 1), sq(4.0, h2, k + 1), sq(4.0, h2, k),
      [466, 454], [482, 454], [480, 447], [468, 447], out.clone().add(D));
  }
  metal.quad(sq(4, h2, 0), sq(4, h2, 1), sq(4, h2, 2), sq(4, h2, 3), [466, 462], [482, 462], [482, 478], [466, 478], D);
}

// ---------- trigger lever (bent up) and its pivot block ----------
function buildLever(lever, metal) {
  const ang = 98;
  const n = rad3(ang), side = V(1, 0, 0).cross(n).normalize();
  // x, height off the axis, half width, sideways bend
  const st = [[35, 22.6, 6.2, 0], [6, 25.6, 8, 0], [-27, 28.6, 8.6, 0], [-58, 39.5, 8, 1.4], [-72, 40.6, 6.4, 2.4]];
  const T = 1.8;
  const ring = st.map(([x, h, w, z]) => {
    const c = n.clone().multiplyScalar(h).setX(x).addScaledVector(side, z);
    return [
      c.clone().addScaledVector(side, -w).addScaledVector(n, T), c.clone().addScaledVector(side, w).addScaledVector(n, T),
      c.clone().addScaledVector(side, w).addScaledVector(n, -T), c.clone().addScaledVector(side, -w).addScaledVector(n, -T)];
  });
  const u = (x) => 244 + (35 - x) * 2.4;
  const vs = [[370, 396], [396, 399], [396, 370], [399, 396]];
  const outs = [n, side, n.clone().negate(), side.clone().negate()];
  for (let i = 0; i < st.length - 1; i++) {
    for (let f = 0; f < 4; f++) {
      const g = (f + 1) % 4, ua = u(st[i][0]), ub = u(st[i + 1][0]);
      const edge = f === 1 || f === 3;
      const va = edge ? 398 : vs[f][0], vb = edge ? 392 : vs[f][1];
      lever.quad(ring[i][f], ring[i + 1][f], ring[i + 1][g], ring[i][g], [ua, va], [ub, va], [ub, vb], [ua, vb], outs[f]);
    }
  }
  const end = (r, dir, x) => lever.quad(r[0], r[1], r[2], r[3], [u(x), 372], [u(x) + 8, 372], [u(x) + 8, 380], [u(x), 380], dir);
  end(ring[0], V(1, 0, 0), 35);
  end(ring[4], V(-1, 0, 0), -68);

  // clevis block the lever hangs on
  const b = (x, h, s) => n.clone().multiplyScalar(h).setX(x).addScaledVector(side, s);
  const x0 = 26, x1 = 37, w0 = 5.2, h0 = 16.8, h1 = 21.8;
  const q = (p0, p1, p2, p3, out) => metal.quad(p0, p1, p2, p3, [uAtX(x0), 130], [uAtX(x1), 130], [uAtX(x1), 142], [uAtX(x0), 142], out);
  q(b(x0, h0, w0), b(x1, h0, w0), b(x1, h1, w0), b(x0, h1, w0), side);
  q(b(x0, h0, -w0), b(x1, h0, -w0), b(x1, h1, -w0), b(x0, h1, -w0), side.clone().negate());
  q(b(x1, h0, -w0), b(x1, h0, w0), b(x1, h1, w0), b(x1, h1, -w0), V(1, 0, 0));
  q(b(x0, h0, -w0), b(x0, h0, w0), b(x0, h1, w0), b(x0, h1, -w0), V(-1, 0, 0));
}

// ---------- air inlet fitting ----------
function buildFitting(part) {
  const hexR = 11.4, x0 = -116, x1 = -106;
  const face = [], faceUV = [];
  for (let k = 0; k < 6; k++) {
    const a = k * 60, b = a + 60;
    part.quad(at(x0, hexR, a), at(x1, hexR, a), at(x1, hexR, b), at(x0, hexR, b),
      [370 + k * 12, 466], [370 + k * 12, 446], [382 + k * 12, 446], [382 + k * 12, 466], rad3(a + 30));
    face.push(at(x0, hexR, a));
    faceUV.push([388 + 9 * Math.cos(a * RAD), 456 + 9 * Math.sin(a * RAD)]);
  }
  part.fan(face, faceUV, V(-1, 0, 0));
  const end = [], endUV = [];
  for (let k = 0; k < 6; k++) {
    const a = k * 60 + 30, b = a + 60, r = 7;
    part.quad(at(-130, r, a), at(x0, r, a), at(x0, r, b), at(-130, r, b),
      [370, 472 + k * 3], [438, 472 + k * 3], [438, 475 + k * 3], [370, 475 + k * 3], rad3(a + 30),
      [rad3(a), rad3(a), rad3(b), rad3(b)]);
    end.push(at(-130, r, a));
    endUV.push([420 + 8 * Math.cos(a * RAD), 456 + 8 * Math.sin(a * RAD)]);
  }
  part.fan(end, endUV, V(-1, 0, 0));
}

// ---------- paint ----------
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d");
  const R = rng(41);
  const ALU = "#807e78", STEEL = "#5d5b57", RUB = "#232220", LEV = "#63615c";
  const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const dab = (x, y, r, c, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${c},${a})`);
    gr.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  // a groove across the body at u, with a soft dark side and a soft light side
  const groove = (u, y = 0, h = 360, dark = 0.45, light = 0.16) => {
    rect(u - 1.4, y, 2.2, h, `rgba(20,19,17,${dark})`);
    rect(u + 0.8, y, 1.4, h, `rgba(215,212,200,${light})`);
  };

  rect(0, 0, TEX, TEX, STEEL);
  // --- body wrap ---
  rect(0, 0, uArc(ARC[1]) , 360, ALU);
  rect(uArc(ARC[1]), 0, uArc(ARC[5]) - uArc(ARC[1]), 360, RUB);
  rect(uArc(ARC[5]), 0, uArc(ARC[6]) - uArc(ARC[5]) + 1, 360, ALU);
  rect(uArc(ARC[6]) + 1, 0, uArc(ARC[8]) - uArc(ARC[6]) + 3, 360, STEEL);

  // butt collar: a seam and short exhaust slots round the back and underside
  groove(uAtX(-97));
  for (let k = 0; k < 12; k++) {
    const y = wrapY(135 + k * 13);
    rect(uAtX(-104), y - 2.2, uAtX(-99.5) - uAtX(-104), 4.4, "rgba(24,23,21,0.75)");
    rect(uAtX(-104), y + 2.2, uAtX(-99.5) - uAtX(-104), 1.4, "rgba(210,207,196,0.22)");
  }

  // fine ribs round the grip
  for (let x = -83; x <= -21; x += 4.4) {
    const u = uAtX(x);
    rect(u - 2.6, 0, 3.4, 360, "rgba(0,0,0,0.55)");
    rect(u + 1.2, 0, 2.4, 360, "rgba(176,172,160,0.14)");
  }
  groove(uAtX(-87), 0, 360, 0.5, 0.14);
  groove(uAtX(-15), 0, 360, 0.5, 0.14);
  // the sleeve's lips
  rect(uArc(ARC[2]) - 1, 0, 2.4, 360, "rgba(180,176,164,0.22)");
  rect(uArc(ARC[4]) - 1, 0, 2.4, 360, "rgba(180,176,164,0.22)");

  // thin, barely paler broken edges of the split
  const edge = (key) => {
    g.strokeStyle = "rgba(150,145,134,0.36)";
    g.lineWidth = 2;
    g.beginPath();
    [2, 3, 4].forEach((i, n) => {
      const [u, y] = facetUV(i, SPLIT[i][key]);
      n ? g.lineTo(u, y) : g.moveTo(u, y);
    });
    g.stroke();
  };
  edge("a"); edge("b");
  // and a hairline running on from where it closes
  {
    const [u, y] = facetUV(4, SPLIT[4].a);
    g.strokeStyle = "rgba(8,8,7,0.8)";
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(u - 14, y + 0.5);
    g.lineTo(u - 6, y - 0.5);
    g.lineTo(u - 1, y + 0.5);
    g.stroke();
  }

  // aluminium body: joint lines and the rating stamp, facing the viewer
  groove(uAtX(7.6));
  groove(uAtX(36.5));
  const text = (str, x, y, size, sx, col) => {
    g.save();
    g.translate(x, y);
    g.scale(sx, 1);
    g.font = `bold ${size}px Arial, Helvetica, sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "rgba(225,222,210,0.25)";
    g.fillText(str, 0.8, 1.1);
    g.fillStyle = col;
    g.fillText(str, 0, 0);
    g.restore();
  };
  const cx = uAtX(23.6);
  text("3/8 DR", cx, wrapY(40), 25, 0.78, "rgba(34,33,30,0.9)");
  text("90 PSI MAX", cx, wrapY(17), 16, 0.72, "rgba(34,33,30,0.88)");

  // lock nut: straight knurl
  for (let y = 4; y < 360; y += 9) {
    rect(uAtX(42.6), y, uAtX(50.6) - uAtX(42.6), 3.2, "rgba(22,21,19,0.45)");
    rect(uAtX(42.6), y + 3.2, uAtX(50.6) - uAtX(42.6), 2, "rgba(212,209,198,0.18)");
  }

  // neck: dull oil film, heaviest at the two joints
  {
    const a = NECK_U0 - 3, b = NECK_U0 + NECK_LEN * SU;
    rect(a, 0, b - a, 360, "#6c6a65");
    const gr = g.createLinearGradient(a, 0, b, 0);
    gr.addColorStop(0, "rgba(27,23,17,0.84)");
    gr.addColorStop(0.28, "rgba(32,27,19,0.58)");
    gr.addColorStop(0.55, "rgba(40,34,24,0.14)");
    gr.addColorStop(0.8, "rgba(32,27,19,0.56)");
    gr.addColorStop(1, "rgba(27,23,17,0.8)");
    g.fillStyle = gr;
    g.fillRect(a, 0, b - a, 360);
    // soft ragged edge of the film
    for (let k = 0; k < 110; k++) dab(a + (b - a) * (0.1 + 0.34 * R()), R() * 360, 5 + R() * 9, "30,25,17", 0.1);
  }

  // --- head front face ---
  rect(0, 368, 128, 128, "#595753");
  const circle = (x, y, r, w, c) => {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.stroke();
  };
  const disc = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  // bearing ring round the drive, with its snap ring
  disc(64, 432, 31, "#4f4e4a");
  circle(64, 432, 31, 3, "rgba(20,19,17,0.6)");
  circle(64, 432, 33.4, 1.8, "rgba(220,217,206,0.25)");
  circle(64, 432, 22, 2.4, "rgba(20,19,17,0.45)");
  circle(64, 432, 19.8, 1.6, "rgba(220,217,206,0.24)");
  dab(64, 432, 24, "26,23,18", 0.45);
  text("3/8", 64, 477, 13, 1, "rgba(30,29,26,0.9)");
  for (const [x, y] of [[23, 432], [105, 432]]) {
    disc(x + 0.6, y + 0.8, 4.6, "rgba(220,217,206,0.3)");
    disc(x, y, 4.2, "rgba(28,27,24,0.85)");
  }
  // rubbed outer edge of the face
  for (let k = 0; k < 420; k++) {
    const a = R() * Math.PI * 2, rr = 54.5 + R() * 3.5;
    dab(64 + Math.cos(a) * rr, 432 - Math.sin(a) * rr, 2.2 + R() * 3, "178,174,164", 0.13);
  }

  // --- head back face: reversing knob ---
  rect(132, 368, 104, 104, "#5c5a56");
  circle(184, 420, 24, 3, "rgba(20,19,17,0.6)");
  disc(184, 420, 22, "#51504c");
  rect(166, 416, 36, 8, "rgba(205,202,190,0.28)");
  rect(166, 424, 36, 3, "rgba(20,19,17,0.55)");
  text("F    R", 184, 455, 12, 1, "rgba(30,29,26,0.85)");
  for (let k = 0; k < 300; k++) {
    const a = R() * Math.PI * 2, rr = 45 + R() * 3;
    dab(184 + Math.cos(a) * rr, 420 - Math.sin(a) * rr, 2 + R() * 3, "176,172,162", 0.13);
  }

  // --- head rim and bevel, edges rubbed paler ---
  rect(240, 402, 272, 40, STEEL);
  rect(240, 402, 272, 11, "rgba(172,168,158,0.34)");
  groove2(421);
  function groove2(y) {
    rect(240, y, 272, 1.8, "rgba(20,19,17,0.4)");
    rect(240, y + 1.8, 272, 1.4, "rgba(215,212,200,0.16)");
  }
  for (let k = 0; k < 260; k++) {
    const x = 242 + R() * 264;
    dab(x, 413 + R() * 2.5, 2 + R() * 3.5, "176,172,162", 0.14);
    dab(242 + R() * 264, 438 - R() * 2.5, 2 + R() * 3.5, "176,172,162", 0.15);
  }

  // --- lever ---
  rect(240, 368, 272, 32, LEV);
  rect(244, 391, 268, 9, "#605e5a");
  disc(256, 383, 5, "rgba(28,27,24,0.8)");
  circle(256, 383, 6.2, 1.4, "rgba(220,217,206,0.3)");
  g.strokeStyle = "rgba(22,21,19,0.3)";
  g.lineWidth = 2;
  g.strokeRect(276, 374, 196, 18);
  // the fold where it was bent
  dab(uBend(), 383, 13, "30,26,20", 0.3);
  function uBend() { return 244 + (35 + 27) * 2.4; }

  // --- butt face, nut face ---
  rect(240, 442, 62, 66, ALU);
  circle(270, 474, 19, 2.6, "rgba(20,19,17,0.45)");
  circle(270, 474, 16.8, 1.5, "rgba(220,217,206,0.22)");
  rect(304, 442, 62, 66, "#595753");
  dab(334, 474, 25, "33,27,18", 0.55);

  // --- fitting ---
  rect(366, 442, 76, 58, "#6a6762");
  for (let k = 0; k <= 6; k++) rect(369.4 + k * 12, 446, 1.4, 20, "rgba(212,209,198,0.22)");
  circle(420, 456, 4.2, 4, "rgba(18,17,15,0.85)");
  // plug grooves: u runs from the tip (370) to the hex (438)
  rect(384, 470, 9, 22, "rgba(20,19,17,0.5)");
  rect(393, 470, 2.5, 22, "rgba(215,212,200,0.25)");
  rect(424, 470, 5, 22, "rgba(20,19,17,0.4)");

  // --- drive stub ---
  rect(442, 444, 44, 42, "#76746e");
  disc(454, 462, 3.6, "rgba(28,27,24,0.7)");
  circle(454.5, 463, 4.2, 1.2, "rgba(220,217,206,0.4)");

  // --- aluminium seen under the split sleeve, and the sleeve's shadow on it ---
  rect(132, 475, 106, 36, "#605e56");
  rect(132, 475, 106, 9, "rgba(12,11,9,0.55)");
  rect(132, 498, 106, 13, "rgba(12,11,9,0.55)");
  groove(152, 475, 36, 0.35, 0.18);

  // --- grain and slow unevenness over everything ---
  const img = g.getImageData(0, 0, TEX, TEX), px = img.data;
  const lattice = (cell, seed) => {
    const r = rng(seed), n = Math.ceil(TEX / cell) + 2, v = new Float32Array(n * n);
    for (let i = 0; i < v.length; i++) v[i] = r() * 2 - 1;
    return (x, y) => {
      const fx = x / cell, fy = y / cell, ix = fx | 0, iy = fy | 0;
      let tx = fx - ix, ty = fy - iy;
      tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
      const a = v[iy * n + ix], b = v[iy * n + ix + 1], c = v[(iy + 1) * n + ix], d = v[(iy + 1) * n + ix + 1];
      return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
    };
  };
  const slow = lattice(44, 7), midn = lattice(17, 8), fine = lattice(1.7, 9);
  for (let y = 0; y < TEX; y++) {
    for (let x = 0; x < TEX; x++) {
      const i = (y * TEX + x) * 4;
      const k = 1 + slow(x, y) * 0.07 + midn(x, y) * 0.03 + fine(x, y) * 0.065;
      const warm = slow(x + 0, (y + 190) % TEX) * 1.6;
      px[i] = px[i] * k + warm;
      px[i + 1] = px[i + 1] * k;
      px[i + 2] = px[i + 2] * k - warm;
    }
  }
  g.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  const map = paint();
  const metalMat = new THREE.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0.38 });
  metalMat.name = "dull metal";
  const rubberMat = new THREE.MeshStandardMaterial({ map, roughness: 0.86, metalness: 0 });
  rubberMat.name = "black rubber";

  const body = new Part(), grip = new Part(), head = new Part(), lever = new Part(), fitting = new Part();
  buildBody(body, grip);
  buildHead(head);
  buildLever(lever, body);
  buildFitting(fitting);
  const parts = [body.mesh(metalMat, "body"), grip.mesh(rubberMat, "grip"), head.mesh(metalMat, "head"),
    lever.mesh(metalMat, "lever"), fitting.mesh(metalMat, "air_fitting")];

  // settle: tip about Z until the grip and the head both touch the ground
  const lows = (a) => {
    const c = Math.cos(a), s = Math.sin(a);
    let back = Infinity, front = Infinity;
    for (const m of parts) {
      const p = m.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const y = p.getX(i) * s + p.getY(i) * c;
        if (p.getX(i) < 0) back = Math.min(back, y); else front = Math.min(front, y);
      }
    }
    return back - front;
  };
  let lo = -0.2, hi = 0.2;
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2;
    // raising the +X end lifts the front and drops the back
    if (lows(m) > 0) lo = m; else hi = m;
  }
  const pitch = (lo + hi) / 2;
  const box = new THREE.Box3();
  for (const m of parts) {
    m.geometry.rotateZ(pitch);
    m.geometry.rotateY(-15 * RAD);
    m.geometry.computeBoundingBox();
    box.union(m.geometry.boundingBox);
  }
  const c = box.getCenter(new THREE.Vector3());
  const group = new THREE.Group();
  group.name = "air_ratchet";
  for (const m of parts) {
    m.geometry.translate(-c.x, -box.min.y, -c.z);
    m.geometry.scale(0.001, 0.001, 0.001);
    m.geometry.computeBoundingBox();
    m.geometry.computeBoundingSphere();
    group.add(m);
  }
  return group;
}
