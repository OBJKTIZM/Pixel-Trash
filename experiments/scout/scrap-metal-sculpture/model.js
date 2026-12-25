// Home-made scrap metal wading bird: gas-bottle body, shovel-blade wings, bent-pipe neck,
// plier head, rebar legs, spike toes, table-fork tail. Built facing +X, then turned 3/4 on.
import * as THREE from "three";

const TEX = 1024;
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);

// atlas regions [x, y, w, h] in canvas pixels
const R = {
  body: [0, 0, 1024, 384],
  wingA: [8, 400, 368, 232],   // loose wing (dusty blue remains)
  wingB: [392, 400, 368, 232], // folded wing (bare)
  boss: [776, 400, 112, 112],
  nut: [900, 400, 112, 112],
  hole: [776, 528, 64, 64],
  sock: [856, 528, 160, 104],
  neck: [0, 648, 1024, 88],
  rod: [0, 752, 1024, 64],
  steel: [0, 832, 512, 80],    // small parts: weld end at u = 0
  jaw: [0, 928, 512, 80],
  fork: [528, 832, 488, 88],
  grip: [528, 936, 488, 72],
};

/* ---------------- geometry ---------------- */
class Builder {
  constructor() { this.p = []; this.n = []; this.t = []; }
  push(v, n, uv) {
    this.p.push(v.x, v.y, v.z); this.n.push(n.x, n.y, n.z);
    this.t.push(uv[0] / TEX, 1 - uv[1] / TEX);
  }
  // winding is set to agree with the normals given
  tri(a, b, c, na, nb, nc, ua, ub, uc) {
    const g = b.clone().sub(a).cross(c.clone().sub(a));
    if (g.lengthSq() < 1e-14) return;
    const m = na.clone().add(nb).add(nc);
    if (g.dot(m) < 0) { this.push(a, na, ua); this.push(c, nc, uc); this.push(b, nb, ub); }
    else { this.push(a, na, ua); this.push(b, nb, ub); this.push(c, nc, uc); }
  }
  flat(a, b, c, out, ua, ub, uc) {
    const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    if (n.dot(out) < 0) n.negate();
    this.tri(a, b, c, n, n, n, ua, ub, uc);
  }
  quad(a, b, c, d, out, ua, ub, uc, ud) {
    this.flat(a, b, c, out, ua, ub, uc); this.flat(a, c, d, out, ua, uc, ud);
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    return g;
  }
}
const at = (r, u, v) => [r[0] + 2 + u * (r[2] - 4), r[1] + 2 + v * (r[3] - 4)];

// tube along a path with parallel-transported frames; radius 0 at an end makes a point
function tube(B, pts, radii, sides, rect, o = {}) {
  const n = pts.length, rings = [];
  const len = [0];
  for (let i = 1; i < n; i++) len.push(len[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const u0 = o.u0 ?? 0, u1 = o.u1 ?? 1;
  let nrm = null;
  for (let i = 0; i < n; i++) {
    const t = pts[Math.min(n - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize();
    if (!nrm) { nrm = Math.abs(t.z) < 0.9 ? V(0, 0, 1) : V(1, 0, 0); }
    nrm = nrm.clone().sub(t.clone().multiplyScalar(nrm.dot(t))).normalize();
    const bi = t.clone().cross(nrm);
    const ring = [];
    for (let k = 0; k <= sides; k++) {
      const a = (k % sides) / sides * Math.PI * 2 + (o.phase ?? 0);
      const d = nrm.clone().multiplyScalar(Math.cos(a)).addScaledVector(bi, Math.sin(a));
      const p = pts[i].clone().addScaledVector(d, radii[i]);
      ring.push({ p, n: d, uv: at(rect, u0 + (u1 - u0) * len[i] / len[n - 1], k / sides) });
    }
    rings.push({ ring, t });
  }
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < sides; k++) {
    const a = rings[i].ring[k], b = rings[i].ring[k + 1], c = rings[i + 1].ring[k + 1], d = rings[i + 1].ring[k];
    if (radii[i + 1] > 0) B.tri(a.p, b.p, c.p, a.n, b.n, c.n, a.uv, b.uv, c.uv);
    else B.tri(a.p, b.p, c.p, a.n, b.n, a.n.clone().add(b.n).normalize(), a.uv, b.uv, c.uv);
    if (radii[i] > 0 && radii[i + 1] > 0) B.tri(a.p, c.p, d.p, a.n, c.n, d.n, a.uv, c.uv, d.uv);
  }
  const cap = (i, sign, r) => {
    const { ring, t } = rings[i], nn = t.clone().multiplyScalar(sign);
    for (let k = 1; k < sides - 1; k++) {
      const uv = (j) => at(r, 0.5 + 0.4 * Math.cos(j / sides * 6.283), 0.5 + 0.4 * Math.sin(j / sides * 6.283));
      B.tri(ring[0].p, ring[k].p, ring[k + 1].p, nn, nn, nn, uv(0), uv(k), uv(k + 1));
    }
  };
  if (o.cap0) cap(0, -1, o.cap0);
  if (o.cap1) cap(n - 1, 1, o.cap1);
}

// surface of revolution: profile [[s, r], ...] along axis
function revolve(B, c, axis, e1, prof, sides, uvf, theta0 = 0) {
  const e2 = axis.clone().cross(e1).normalize();
  const arc = [0];
  for (let i = 1; i < prof.length; i++) arc.push(arc[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
  const vert = (i, k, nn2) => {
    const th = theta0 + k / sides * Math.PI * 2, [s, r] = prof[i];
    const rad = e1.clone().multiplyScalar(Math.cos(th)).addScaledVector(e2, Math.sin(th));
    const p = c.clone().addScaledVector(axis, s).addScaledVector(rad, r);
    const n = rad.multiplyScalar(nn2[1]).addScaledVector(axis, nn2[0]).normalize();
    return { p, n, uv: uvf(k / sides, arc[i] / arc[arc.length - 1], th, r, s) };
  };
  const segN = (i) => { const ds = prof[i + 1][0] - prof[i][0], dr = prof[i + 1][1] - prof[i][1], l = Math.hypot(ds, dr); return [-dr / l, ds / l]; };
  const ringN = (i, seg) => {
    if (prof[i][1] === 0) return [i === 0 ? -1 : 1, 0];
    const me = segN(seg), j = seg === i ? i - 1 : i;
    if (j < 0 || j >= prof.length - 1) return me;
    const other = segN(j);
    if (me[0] * other[0] + me[1] * other[1] < 0.6) return me; // hard fold
    return [me[0] + other[0], me[1] + other[1]];
  };
  for (let i = 0; i < prof.length - 1; i++) {
    const n0 = ringN(i, i), n1 = ringN(i + 1, i);
    for (let k = 0; k < sides; k++) {
      const a = vert(i, k, n0), b = vert(i, k + 1, n0), cc = vert(i + 1, k + 1, n1), d = vert(i + 1, k, n1);
      if (prof[i][1] === 0) B.tri(a.p, cc.p, d.p, a.n, cc.n, d.n, [(a.uv[0] + b.uv[0]) / 2, a.uv[1]], cc.uv, d.uv);
      else if (prof[i + 1][1] === 0) B.tri(a.p, b.p, d.p, a.n, b.n, d.n, a.uv, b.uv, [(d.uv[0] + cc.uv[0]) / 2, d.uv[1]]);
      else { B.tri(a.p, b.p, cc.p, a.n, b.n, cc.n, a.uv, b.uv, cc.uv); B.tri(a.p, cc.p, d.p, a.n, cc.n, d.n, a.uv, cc.uv, d.uv); }
    }
  }
}

// the two flat faces of a short drum lying along z
function disc(B, c, r, half, sides, rect, span) {
  for (const sg of [1, -1]) {
    const pt = (k) => { const th = k / sides * Math.PI * 2; return V(c.x + Math.cos(th) * r, c.y + Math.sin(th) * r, c.z + sg * half); };
    const uv = (p) => at(rect, 0.5 + (p.x - c.x) / span, 0.5 - (p.y - c.y) / span);
    for (let k = 1; k < sides - 1; k++) { const a = pt(0), b = pt(k), d = pt(k + 1); B.flat(a, b, d, V(0, 0, sg), uv(a), uv(b), uv(d)); }
  }
}

/* ---------------- layout ---------------- */
const C = V(-0.035, 0.43, 0);
const TILT = 28 * Math.PI / 180;
const AX = V(Math.cos(TILT), Math.sin(TILT), 0);
const UP = V(-Math.sin(TILT), Math.cos(TILT), 0);
const PROF = [[-0.168, 0], [-0.142, 0.078], [-0.076, 0.121], [0.002, 0.136], [0.010, 0.124], [0.084, 0.111], [0.142, 0.064], [0.166, 0]];
const PARC = (() => { const a = [0]; for (let i = 1; i < PROF.length; i++) a.push(a[i - 1] + Math.hypot(PROF[i][0] - PROF[i - 1][0], PROF[i][1] - PROF[i - 1][1])); return a; })();
const BODY_T0 = Math.PI; // texture seam underneath

const bodyPt = (th, s, r) => C.clone().addScaledVector(AX, s)
  .addScaledVector(UP, Math.cos(th) * r).addScaledVector(AX.clone().cross(UP), Math.sin(th) * r);

const NECK = new THREE.CatmullRomCurve3([
  V(0.022, 0.528), V(0.092, 0.598), V(0.118, 0.672), V(0.078, 0.738), V(0.036, 0.798), V(0.048, 0.864), V(0.096, 0.890), V(0.130, 0.890),
], false, "centripetal");

const HEAD = V(0.136, 0.890, 0);
const SHOULDER = C.clone().addScaledVector(AX, 0.082).addScaledVector(UP, 0.034);
const HIP = [V(0.006, 0.345, 0.062), V(-0.010, 0.345, -0.062)];
const KNEE = [V(-0.038, 0.176, 0.074), V(-0.080, 0.182, -0.074)];
const ANKLE = [V(0.030, 0.024, 0.078), V(-0.030, 0.024, -0.078)];
const TAIL0 = V(-0.150, 0.358, 0), TAIL1 = V(-0.208, 0.262, 0);

/* ---------------- texture ---------------- */
const hash = (x, y, z) => {
  let h = (x | 0) * 374761393 + (y | 0) * 668265263 + (z | 0) * 1442695041;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const xf = f(x - xi), yf = f(y - yi), zf = f(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  const q = (dz) => l(l(hash(xi, yi, zi + dz), hash(xi + 1, yi, zi + dz), xf), l(hash(xi, yi + 1, zi + dz), hash(xi + 1, yi + 1, zi + dz), xf), yf);
  return l(q(0), q(1), zf);
}
const fbm = (p, f) => noise(p.x * f, p.y * f, p.z * f) * 0.55 + noise(p.x * f * 2.3 + 7, p.y * f * 2.3, p.z * f * 2.3) * 0.29 + noise(p.x * f * 5.7, p.y * f * 5.7 + 3, p.z * f * 5.7) * 0.16;
const clamp = (x) => Math.max(0, Math.min(1, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];

const STEEL = hex(0x63615c), STEEL2 = hex(0x706e68), RUST = hex(0x4c382b), RUST2 = hex(0x543f31);
const RED = hex(0x4e241c), BLUE = hex(0x3b4a57);

// rust strength near a weld; the film creeps further downwards than up
function weld(P, W, rad, run = 2.2) {
  const dy = P.y - W.y;
  const d = Math.hypot(P.x - W.x, dy < 0 ? dy / run : dy * 1.25, P.z - W.z);
  return d / rad;
}
// d is distance in units of the film's radius
function film(d, P) {
  const e = d + (fbm(P, 55) - 0.5) * 0.9 + (noise(P.x * 260, P.y * 260, P.z * 260) - 0.5) * 0.22;
  return clamp((1 - ss(0.55, 1.1, e)) * 0.93 + (1 - ss(0.8, 2.0, e)) * 0.28);
}

function metal(P, rust, paint) {
  let c = mix(STEEL, STEEL2, ss(0.35, 0.72, fbm(P, 11)));
  if (paint) {
    const [col, amt, rim] = paint;
    if (rim > 0) c = mix(c, hex(0x7f7c74), rim * 0.25);
    const pc = mix(col, mix(col, hex(0x80706a), 0.25), ss(0.35, 0.75, fbm(P, 17)));
    c = mix(c, pc, amt);
  }
  if (rust > 0) {
    let rc = mix(RUST, RUST2, ss(0.3, 0.7, fbm(P, 38)));
    if (noise(P.x * 420, P.y * 420, P.z * 420) > 0.7) rc = mix(rc, hex(0x3e2c20), 0.35);
    // streaks running down
    const st = noise(P.x * 150, P.y * 14, P.z * 150);
    const r = clamp(rust * (0.82 + 0.4 * st));
    c = mix(c, rc, r);
  }
  return c;
}
const paintMask = (field, col) => {
  const amt = ss(-0.035, 0.035, field);
  return [col, amt * 0.94, (1 - amt) * ss(-0.12, -0.03, field)];
};

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d");
  g.fillStyle = "#6a6863"; g.fillRect(0, 0, TEX, TEX);
  const img = g.getImageData(0, 0, TEX, TEX), D = img.data;
  const region = (r, fn) => {
    for (let y = r[1] - 6; y < r[1] + r[3] + 6; y++) for (let x = r[0] - 6; x < r[0] + r[2] + 6; x++) {
      if (x < 0 || y < 0 || x >= TEX || y >= TEX) continue;
      const u = clamp((x - r[0] - 2) / (r[2] - 4)), v = clamp((y - r[1] - 2) / (r[3] - 4));
      const c = fn(u, v, x, y);
      const gr = 1 + (noise(x / 1.7, y / 1.7, 3) - 0.5) * 0.11 + (hash(x, y, 9) - 0.5) * 0.035;
      const i = (y * TEX + x) * 4;
      D[i] = c[0] * gr; D[i + 1] = c[1] * gr; D[i + 2] = c[2] * gr; D[i + 3] = 255;
    }
  };

  // ---- body (gas-bottle end)
  const neckBase = NECK.getPoint(0.06);
  const zAxis = AX.clone().cross(UP);
  const stubN = SHOULDER.clone().addScaledVector(zAxis, 0.116);
  const stubF = SHOULDER.clone().addScaledVector(zAxis, -0.116);
  region(R.body, (u, v) => {
    const th = BODY_T0 + u * Math.PI * 2;
    const t = v * PARC[PARC.length - 1];
    let i = 0; while (i < PROF.length - 2 && t > PARC[i + 1]) i++;
    const k = clamp((t - PARC[i]) / (PARC[i + 1] - PARC[i]));
    const s = PROF[i][0] + (PROF[i + 1][0] - PROF[i][0]) * k, r = PROF[i][1] + (PROF[i + 1][1] - PROF[i][1]) * k;
    const P = bodyPt(th, s, r);
    let d = Math.min(
      weld(P, neckBase, 0.076), weld(P, stubN, 0.054, 3.2), weld(P, stubF, 0.046),
      weld(P, HIP[0], 0.064, 1.4), weld(P, HIP[1], 0.064, 1.4), weld(P, TAIL0, 0.072),
    );
    // weld round the lap joint, running a little down the sides
    const low = ss(0.5, -0.9, Math.cos(th));
    const ds = s - 0.004;
    d = Math.min(d, Math.abs(ds) / (ds < 0 ? 0.008 + 0.018 * low : 0.010 + 0.006 * low));
    // one area of brick red left on the crown of the dome, soft at its edge
    const top = Math.atan2(Math.sin(th), Math.cos(th)); // 0 = straight up
    const reach = 1 - Math.hypot((s + 0.015) / 0.130, top / 1.45);
    const field = reach + (noise(P.x * 19, P.y * 19, P.z * 19) - 0.5) * 0.34 + (noise(P.x * 75, P.y * 75, P.z * 75) - 0.5) * 0.14;
    const red = ss(-0.07, 0.17, field) * (1 - ss(1.35, 1.6, Math.abs(top)));
    let c = metal(P, film(d, P), [RED, red * 0.93, 0]);
    // weld bead on the joint, lit edge and shadow edge
    const b = (s - 0.004) / 0.006 + (noise(u * 90, 1, 2) - 0.5) * 0.35;
    if (Math.abs(b) < 1) c = mix(c, b > 0 ? hex(0x7c766c) : hex(0x3f342a), 0.3 * (1 - Math.abs(b)) + 0.06);
    return c;
  });

  // ---- shovel blades: p along (0 = socket end), q across
  const blade = (rect, seed, hang, blue) => region(rect, (u, v) => {
    const p = u * 0.33 - 0.005, q = (0.5 - v) * 0.21;
    const P = V(p, q, seed);
    const hw = halfW(clamp(p / 0.32) * 0.32);
    const edge = hw - Math.abs(q);
    let d = Math.hypot(p - 0.0, q) / 0.046;                       // socket weld
    if (hang) d = Math.min(d, Math.hypot(p * 0.55, q - 0.012) / 0.040); // runs down from it
    d = Math.min(d, p / 0.011 + 0.15);                            // turned tread
    d = Math.min(d, edge / 0.005 + 0.75 - ss(0.2, 0.3, p) * 0.35); // thin film round the edge and point
    let paint = null;
    if (blue) paint = [BLUE, 0.93 * ss(-0.02, 0.025, 0.17 - p + (noise(p * 24, q * 24, 2) - 0.5) * 0.07 + (noise(p * 90, q * 90, 5) - 0.5) * 0.025) * ss(0.0, 0.012, edge), 0];
    let c = metal(V(P.x, hang ? -P.x : P.y, P.z), film(d, P), paint);
    // pressed rib carrying the socket into the blade
    const rw = 0.024 * (1 - p / 0.17);
    if (rw > 0) {
      const a = q / rw;
      if (Math.abs(a) < 1.5) c = mix(c, a > 0 ? hex(0x9a968d) : hex(0x35302a), 0.34 * (1 - Math.abs(Math.abs(a) - 1) * 2 > 0 ? 1 - Math.abs(Math.abs(a) - 1) * 2 : 0));
    }
    // worn working edge
    if (p > 0.2) c = mix(c, hex(0x8b877e), (1 - ss(0.0, 0.006, Math.abs(edge - 0.009))) * ss(0.2, 0.27, p) * 0.6);
    return c;
  });
  blade(R.wingA, 1.3, true, true);
  blade(R.wingB, 4.1, false, false);

  // ---- bent pipe neck
  const L = NECK.getLength();
  region(R.neck, (u, v) => {
    const a = v * Math.PI * 2;
    const P = V(u * L, Math.cos(a) * 0.019, Math.sin(a) * 0.019);
    const d = Math.min((u * L) / 0.095, ((1 - u) * L) / 0.075);
    // film pooled in the two bends
    const bend = Math.min(Math.abs(u - 0.33), Math.abs(u - 0.66)) * L;
    return metal(P, Math.max(film(d, P), 0.42 * (1 - ss(0.0, 0.05, bend + (fbm(P, 60) - 0.5) * 0.04))), null);
  });

  // ---- reinforcing rod: hip (u=0), knee (u=.5), foot (u=1)
  region(R.rod, (u, v) => {
    const s = u * 0.34, a = v * Math.PI * 2;
    const P = V(s, Math.cos(a) * 0.012, Math.sin(a) * 0.012);
    const d = Math.min(s / 0.040, Math.abs(u - 0.5) * 0.34 / 0.045, (1 - u) * 0.34 / 0.055);
    let c = metal(P, Math.max(film(d, P), 0.2), null);
    const rib = ((s + Math.abs(v - 0.5) * 0.016) / 0.015) % 1;
    if (rib < 0.22) c = mix(c, hex(0x989286), 0.22);
    else if (rib < 0.44) c = mix(c, hex(0x332c25), 0.3);
    return c;
  });

  // ---- small parts, weld at u = 0
  region(R.steel, (u, v) => {
    const P = V(u * 0.12, v * 0.05, 2.2);
    return metal(P, film(u / 0.3, P), null);
  });

  // ---- plier jaws: grip teeth near the tip
  region(R.jaw, (u, v) => {
    const P = V(u * 0.15, v * 0.07, 5.5);
    let c = metal(P, film(Math.min(u / 0.2, 1.6), P), null);
    const f = (v * 4) % 1;
    if (u > 0.62 && u < 0.92 && (v < 0.25 || v > 0.5)) { const t = (u * 18) % 1; if (t < 0.3) c = mix(c, hex(0x34302b), 0.35); }
    if (f < 0.1 || f > 0.9) c = mix(c, hex(0x97938a), 0.28);
    return c;
  });

  // ---- pivot boss with rivet ring
  region(R.boss, (u, v) => {
    const x = u - 0.5, y = 0.5 - v, r = Math.hypot(x, y);
    const P = V(x * 0.07, y * 0.07, 6.1);
    let c = metal(P, film(1.55 - r * 2.2 + (y > 0 ? 0.35 : 0), P), null);
    if (r > 0.38) c = mix(c, y > 0 ? hex(0x97938a) : hex(0x39322b), 0.3);
    return c;
  });

  // ---- big nut: chamfer ring, lit above, rust round the hole
  region(R.nut, (u, v) => {
    const x = u - 0.5, y = 0.5 - v, r = Math.hypot(x, y);
    const P = V(x * 0.05, y * 0.05, 7.7);
    let c = mix(metal(P, film(Math.abs(r - 0.24) / 0.09 + 0.15, P), null), hex(0x8e8a81), 0.22);
    if (r < 0.23) c = mix(hex(0x27211c), hex(0x4a3527), clamp(0.5 - y * 2.2));
    if (r < 0.29 && r >= 0.23) c = mix(c, y < 0 ? hex(0x9b978d) : hex(0x2f2a24), 0.5 * (1 - Math.abs(r - 0.25) / 0.04 > 0 ? 1 - Math.abs(r - 0.25) / 0.04 : 0));
    if (r > 0.34) c = mix(c, y > 0 ? hex(0xaaa59a) : hex(0x3b342d), 0.34 * ss(0.34, 0.42, r));
    return c;
  });

  region(R.hole, (u, v) => mix(hex(0x27211c), hex(0x4a3527), v * 0.8));
  region(R.sock, (u, v) => {
    const P = V(u * 0.09, v * 0.13, 8.8);
    return metal(P, film((1 - u) / 0.45, P), null);
  });

  // ---- forks: u along from weld to tine tips, v across
  region(R.fork, (u, v) => {
    const P = V(u * 0.28, v * 0.09, 9.9);
    let c = mix(metal(P, film(u / 0.3, P), null), hex(0x85827a), 0.08);
    c = mix(c, RUST, 0.5 * (1 - ss(0.0, 0.07, Math.abs(u - 0.60) + (fbm(P, 70) - 0.5) * 0.08)));
    // raised line down the handle
    if (u < 0.45) { const a = (v - 0.5) / 0.2; if (Math.abs(a) < 1) c = mix(c, a > 0 ? hex(0x38322b) : hex(0xa19d93), 0.26 * ss(0.45, 1, Math.abs(a))); }
    return c;
  });

  // ---- plier handles: brick-red dip left on the back half
  region(R.grip, (u, v) => {
    const P = V(u * 0.14, v * 0.05, 3.3);
    const field = (u - 0.45) * 1.6 + (noise(P.x * 60, P.y * 60, P.z * 60) - 0.5) * 0.5;
    return metal(P, film(u / 0.25, P), paintMask(field, RED));
  });

  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* ---------------- shovel blade ---------------- */
const STN = [[0, 0.088], [0.028, 0.101], [0.175, 0.095], [0.242, 0.074], [0.294, 0.042], [0.325, 0]];
function halfW(p) {
  for (let i = 0; i < STN.length - 1; i++) if (p <= STN[i + 1][0]) {
    return STN[i][1] + (STN[i + 1][1] - STN[i][1]) * (p - STN[i][0]) / (STN[i + 1][0] - STN[i][0]);
  }
  return 0;
}
// origin = shoulder point, dir = along blade, out = away from body
function shovel(sheet, solid, origin, dir, out, rect) {
  dir = dir.clone().normalize();
  out = out.clone().sub(dir.clone().multiplyScalar(out.dot(dir))).normalize();
  const across = out.clone().cross(dir).normalize();
  if (across.y < -0.2 || (Math.abs(across.y) <= 0.2 && across.x < 0)) across.negate();
  const QS = [-1, -0.52, 0, 0.52, 1];
  const pos = (p, f) => {
    const hw = halfW(p), q = f * hw;
    const bulge = 0.026 * (q / 0.100) ** 2; // the scoop faces out
    return origin.clone().addScaledVector(dir, p).addScaledVector(across, q).addScaledVector(out, bulge);
  };
  const uv = (p, q) => at(rect, (p + 0.005) / 0.33, 0.5 - q / 0.21);
  const grid = STN.map(([p, hw]) => QS.map((f) => ({ p: pos(p, f), uv: uv(p, f * hw), n: V(0, 0, 0) })));
  const faces = [];
  for (let i = 0; i < STN.length - 1; i++) for (let k = 0; k < 4; k++) {
    const a = grid[i][k], b = grid[i][k + 1], c = grid[i + 1][k + 1], d = grid[i + 1][k];
    if (i === STN.length - 2) faces.push([a, b, d]);
    else if (k < 2) faces.push([a, b, c], [a, c, d]);
    else faces.push([a, b, d], [b, c, d]);
  }
  // the point of the blade is one vertex
  const tip = grid[STN.length - 1][2];
  for (const f of faces) for (let j = 0; j < 3; j++) if (grid[STN.length - 1].includes(f[j])) f[j] = tip;
  for (const f of faces) {
    const n = f[1].p.clone().sub(f[0].p).cross(f[2].p.clone().sub(f[0].p));
    if (n.dot(out) < 0) n.negate();
    for (const v of f) v.n.add(n);
  }
  for (const row of grid) for (const v of row) v.n.normalize();
  tip.n.normalize();
  for (const [a, b, c] of faces) sheet.tri(a.p, b.p, c.p, a.n, b.n, c.n, a.uv, b.uv, c.uv);
  // turned tread along the top of the blade
  for (let k = 0; k < 4; k++) {
    const a = grid[0][k], b = grid[0][k + 1];
    const lip = (v) => v.p.clone().addScaledVector(out, 0.019).addScaledVector(dir, -0.004);
    sheet.quad(a.p, b.p, lip(b), lip(a), dir.clone().negate(), uv(0.001, -0.08 + k * 0.04), uv(0.001, -0.04 + k * 0.04), uv(0.014, -0.04 + k * 0.04), uv(0.014, -0.08 + k * 0.04));
  }
  // handle socket running down into the blade, its mouth empty
  const s0 = pos(0, 0).addScaledVector(dir, -0.070).addScaledVector(out, 0.012);
  const s1 = pos(0, 0).addScaledVector(out, 0.012);
  const s2 = pos(0.095, 0).addScaledVector(out, 0.001);
  tube(solid, [s0, s1, s2], [0.018, 0.024, 0.003], 6, R.sock, { cap0: R.hole });
}

/* ---------------- fork ---------------- */
function fork(solid, sheet, root, tip, roll) {
  const d = tip.clone().sub(root), L = d.length(); d.normalize();
  let inPlane = V(-d.y, d.x, 0).normalize(); if (inPlane.x < 0) inPlane.negate();
  const zed = d.clone().cross(inPlane).normalize();
  const W = inPlane.clone().multiplyScalar(Math.cos(roll)).addScaledVector(zed, Math.sin(roll)).normalize(); // width
  const N = d.clone().cross(W).normalize(); // thickness
  const bow = V(-d.y, d.x, 0).normalize(); if (bow.x < 0) bow.negate();
  const P = (t, w = 0, bend = 0) => root.clone().addScaledVector(d, t * L).addScaledVector(W, w).addScaledVector(bow, bend);
  const uv = (t, w) => at(R.fork, t, 0.5 + w / 0.066);
  // handle, a flat bar
  const st = [[0, 0.0130, 0.0055, 0], [0.26, 0.0170, 0.0050, 0.012], [0.60, 0.0080, 0.0050, 0.016]];
  const ring = ([t, w, th, b]) => [P(t, -w, b), P(t, 0, b).addScaledVector(N, th * 1.6), P(t, w, b)];
  const rings = st.map(ring);
  const ws = (j, w) => [-w, 0, w, -w][j];
  for (let i = 0; i < 2; i++) for (let k = 0; k < 3; k++) {
    const a = rings[i][k], b = rings[i][(k + 1) % 3], c = rings[i + 1][(k + 1) % 3], e = rings[i + 1][k];
    const mid = P((st[i][0] + st[i + 1][0]) / 2, 0, (st[i][3] + st[i + 1][3]) / 2).addScaledVector(N, 0.004);
    const out = a.clone().add(b).add(c).add(e).multiplyScalar(0.25).sub(mid);
    solid.quad(a, b, c, e, out, uv(st[i][0], ws(k, st[i][1])), uv(st[i][0], ws(k + 1, st[i][1])), uv(st[i + 1][0], ws(k + 1, st[i + 1][1])), uv(st[i + 1][0], ws(k, st[i + 1][1])));
  }
  // head and four tines, one surface
  const flat = (a, b, c, ua, ub, uc) => sheet.flat(a, b, c, N, ua, ub, uc);
  const n0 = 0.60, h = 0.72, hw = 0.029;
  const na = P(n0, -0.008, 0.016), nb = P(n0, 0.008, 0.016), ha = P(h, -hw, 0.010), hb = P(h, hw, 0.010);
  flat(na, nb, hb, uv(n0, -0.008), uv(n0, 0.008), uv(h, hw));
  flat(na, hb, ha, uv(n0, -0.008), uv(h, hw), uv(h, -hw));
  for (let k = 0; k < 4; k++) {
    const w0 = -hw + k * 0.0162, w1 = w0 + 0.0094, m = (w0 + w1) / 2;
    const a = P(h, w0, 0.010), b = P(h, w1, 0.010);
    const c = P(0.86, w1 * 0.98, 0.002), e = P(0.86, w0 * 0.98 + 0.001, 0.002), t = P(1, m * 0.95, 0);
    if (t.y < 0.02) t.y = 0;
    flat(a, b, c, uv(h, w0), uv(h, w1), uv(0.86, w1));
    flat(a, c, e, uv(h, w0), uv(0.86, w1), uv(0.86, w0));
    flat(e, c, t, uv(0.86, w0), uv(0.86, w1), uv(1, m));
  }
}

/* ---------------- assembly ---------------- */
export default function make() {
  const tex = makeTexture();
  const solidMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.66, metalness: 0.32 });
  const sheetMat = solidMat.clone();
  sheetMat.side = THREE.DoubleSide;
  const S = new Builder(), T = new Builder(), WS = new Builder(), WT = new Builder();
  const zAxis = AX.clone().cross(UP).normalize();

  // body
  revolve(S, C, AX, UP, PROF, 14, (u, v) => at(R.body, u, v), BODY_T0);

  // valve boss the neck is welded into
  {
    const base = NECK.getPoint(0), dir = NECK.getTangent(0.02).normalize();
    const e1 = V(-dir.y, dir.x, 0).normalize();
    revolve(S, base, dir, e1, [[-0.012, 0.040], [0.022, 0.037], [0.031, 0.020]], 8, (u, v) => at(R.sock, 0.15 + v * 0.8, u));
  }
  // neck
  {
    const n = 12, pts = NECK.getSpacedPoints(n);
    tube(S, pts, pts.map((_, i) => 0.0205 - 0.003 * i / n), 6, R.neck);
  }

  // head: plier pivot
  revolve(S, HEAD, V(0, 0, 1), V(1, 0, 0),
    [[-0.020, 0.0355], [0.020, 0.0355]], 8, (u, v) => at(R.steel, 0.3 + v * 0.3, u));
  disc(S, HEAD, 0.0355, 0.020, 8, R.boss, 0.074);
  // jaws (beak)
  {
    const a = -13 * Math.PI / 180, d = V(Math.cos(a), Math.sin(a)), up = V(-Math.sin(a), Math.cos(a));
    for (const sg of [1, -1]) {
      const st = sg > 0
        ? [[0.018, 0.0015, 0.031, 0.0140], [0.080, 0.0012, 0.019, 0.0095], [0.152, 0.0006, 0.0065, 0.0045]]
        : [[0.018, 0.0015, 0.026, 0.0130], [0.080, 0.0012, 0.015, 0.0088], [0.146, 0.0006, 0.0055, 0.0042]];
      const ring = ([s, y0, y1, w]) => {
        const P = (y, z) => HEAD.clone().addScaledVector(d, s).addScaledVector(up, sg * y).add(V(0, 0, z));
        return [P(y0, w), P(y1, w * 0.7), P(y1, -w * 0.7), P(y0, -w)];
      };
      const rr = st.map(ring);
      for (let i = 0; i < 2; i++) for (let k = 0; k < 4; k++) {
        const p = rr[i][k], q = rr[i][(k + 1) % 4], r = rr[i + 1][(k + 1) % 4], s = rr[i + 1][k];
        const out = [V(0, 0, 1), up.clone().multiplyScalar(sg), V(0, 0, -1), up.clone().multiplyScalar(-sg)][k];
        S.quad(p, q, r, s, out, at(R.jaw, i / 2, k / 4), at(R.jaw, i / 2, (k + 1) / 4), at(R.jaw, (i + 1) / 2, (k + 1) / 4), at(R.jaw, (i + 1) / 2, k / 4));
      }
      const e = rr[2];
      S.quad(e[0], e[1], e[2], e[3], d, at(R.jaw, 0.95, 0.3), at(R.jaw, 0.95, 0.5), at(R.jaw, 1, 0.5), at(R.jaw, 1, 0.3));
    }
  }
  // handles, sweeping back as a crest
  for (const [pts, ph] of [
    [[V(0.118, 0.905, 0), V(0.052, 0.928, 0), V(-0.010, 0.944, 0)], 0],
    [[V(0.116, 0.877, 0), V(0.058, 0.889, 0), V(-0.002, 0.894, 0)], 0.5],
  ]) tube(S, pts, [0.0115, 0.0100, 0.0118], 3, R.grip, { cap1: R.hole, phase: ph });
  // eyes: a big hex nut each side
  for (const sg of [1, -1]) {
    const R0 = 0.0255, z0 = sg * 0.018, z1 = sg * 0.032;
    const c = HEAD.clone().add(V(0.002, 0.003, 0));
    const P = (k, r, z) => V(c.x + Math.cos(k / 6 * 6.2832 + 0.26) * r, c.y + Math.sin(k / 6 * 6.2832 + 0.26) * r, z);
    const uv = (k, r) => at(R.nut, 0.5 + Math.cos(k / 6 * 6.2832 + 0.26) * r / 0.052, 0.5 - Math.sin(k / 6 * 6.2832 + 0.26) * r / 0.052);
    const front = V(0, 0, sg);
    for (let k = 0; k < 6; k++) {
      const out = P(k + 0.5, R0, 0).sub(V(c.x, c.y, 0));
      S.quad(P(k, R0, z0), P(k + 1, R0, z0), P(k + 1, R0, z1), P(k, R0, z1), out, at(R.steel, 0.5, k / 6), at(R.steel, 0.5, (k + 1) / 6), at(R.steel, 0.62, (k + 1) / 6), at(R.steel, 0.62, k / 6));
    }
    for (let k = 1; k < 5; k++) S.flat(P(0, R0, z1), P(k, R0, z1), P(k + 1, R0, z1), front, uv(0, R0), uv(k, R0), uv(k + 1, R0));
  }

  // legs, round knees, spike toes
  for (let i = 0; i < 2; i++) {
    const h = HIP[i], k = KNEE[i], a = ANKLE[i];
    tube(S, [h, k], [0.0120, 0.0120], 4, R.rod, { u0: 0, u1: 0.5 });
    tube(S, [k, V(a.x, a.y - 0.008, a.z)], [0.0120, 0.0120], 4, R.rod, { u0: 0.5, u1: 1 });
    revolve(S, k, V(0, 0, 1), V(1, 0, 0), [[-0.019, 0.031], [0.019, 0.031]], 8, (u, v) => at(R.steel, 0.02 + v * 0.3, u));
    disc(S, k, 0.031, 0.019, 8, R.boss, 0.066);
    const sz = i === 0 ? 1 : -1;
    const toes = [[34 * sz, 0.100], [-30 * sz, 0.108], [180 - 8 * sz, 0.074]];
    toes.forEach(([deg, len], j) => {
      const r = deg * Math.PI / 180, d = V(Math.cos(r), 0, Math.sin(r));
      const root = V(a.x, a.y, a.z);
      const P = (t, y) => V(a.x + d.x * len * t, y, a.z + d.z * len * t);
      if (i === 0 && j === 0) { // the lost toe: a torn stub
        tube(S, [root, P(0.22, 0.015)], [0.0105, 0.0085], 3, R.steel, { cap1: R.hole, u0: 0, u1: 0.25 });
        return;
      }
      const n0 = S.p.length;
      tube(S, [root, P(0.55, 0.0075), P(1, 0.0005)], [0.0115, 0.0085, 0], 3, R.steel, { phase: Math.PI });
      for (let q = n0 + 1; q < S.p.length; q += 3) S.p[q] = Math.max(0, S.p[q]);
    });
  }

  // tail: a stem of rod and three old forks spread on the ground
  tube(S, [TAIL0, TAIL1], [0.015, 0.013], 4, R.rod, { u0: 0, u1: 0.3, cap1: R.hole });
  {
    const root = TAIL1.clone().add(V(0.004, 0.008, 0));
    fork(S, T, root.clone().add(V(0, 0, 0.004)), V(-0.245, 0, 0.082), 0.55);
    fork(S, T, root.clone().add(V(-0.004, 0, 0)), V(-0.285, 0, 0.000), 0.30);
    fork(S, T, root.clone().add(V(0, 0, -0.004)), V(-0.245, 0, -0.082), -0.45);
  }

  // wing pins, hidden behind the blades
  const pin = (a, b) => tube(S, [a, b], [0.015, 0.013], 4, R.steel);
  const side = (p, z) => p.clone().addScaledVector(zAxis, z);
  const farO = side(SHOULDER, -0.143);
  pin(side(SHOULDER, -0.095), side(farO, 0.003));
  shovel(T, S, farO, V(-0.85, -0.53, 0), zAxis.clone().negate(), R.wingB);
  // loose wing: slipped down and swung out from its last tack
  const nearO = side(SHOULDER, 0.147).add(V(-0.004, -0.022, 0));
  pin(side(SHOULDER, 0.095), side(nearO, -0.003));
  shovel(WT, WS, nearO, V(-0.69, -0.72, 0.085), zAxis, R.wingA);

  const g = new THREE.Group();
  g.name = "scrap_metal_bird";
  const bird = new THREE.Group();
  const add = (b, m, name) => { const mesh = new THREE.Mesh(b.geo(), m); mesh.name = name; mesh.castShadow = mesh.receiveShadow = true; return mesh; };
  bird.add(add(S, solidMat, "body"), add(T, sheetMat, "wing_folded_and_tines"));
  const loose = new THREE.Group();
  loose.name = "wing_loose";
  loose.add(add(WT, sheetMat, "wing_loose_blade"), add(WS, solidMat, "wing_loose_socket"));
  bird.add(loose);
  bird.rotation.y = 12 * Math.PI / 180; // head to the right and a little nearer
  g.add(bird);
  return g;
}
