import * as THREE from "three";

// Stand mixer, tilt head: the baseline. Built in millimetres, scaled to metres at the end.
// Z is front (+) to back (-), Y up, X across. The head is tilted up about its back hinge.
// The corners of the body and the head sit on the detailed model's own curves, so its painting keeps its place.

const T = 1024;
const PAD = 4;
const TILT = (27 * Math.PI) / 180;
const PIV = { y: 222, z: -152 };
const FIX = { x: 2.83, y: -0.4, z: -16.16 }; // the detailed model's own origin, in mm

const REG_ENAMEL = [0, 0, 512, 512];
const REG_STEEL = [512, 0, 512, 512];
const REG_BADGE = [512, 512, 256, 128];
const REG_HEAD = [0, 768, 512, 256];
const REG_NOSE = [512, 640, 256, 128];
const REG_TIP = [768, 512, 128, 64];
const REG_HINGE = [768, 576, 128, 64];
const REG_FLOOR = [896, 512, 128, 128];
const patch = (i) => [(i % 4) * 128, 512 + Math.floor(i / 4) * 128, 128, 128];
// patches: 0 rubber, 1 dark plastic, 2 raw steel, 3 rust, 4 black dusty, 5 light chrome, 6 copper, 7 cord

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rad = (d) => (d * Math.PI) / 180;
const lerp = (a, b, t) => a + (b - a) * t;

function uvAt(r, u, v) {
  return [(r[0] + PAD + u * (r[2] - 2 * PAD)) / T, 1 - (r[1] + PAD + v * (r[3] - 2 * PAD)) / T];
}

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- Mesh helpers ----------
// A corner is { p, n, uv }. Triangles are turned to face the way their corners' normals point.
class Skin {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.idx = []; this.ids = new Map(); }
  id(c) {
    if (!this.ids.has(c)) {
      this.ids.set(c, this.pos.length / 3);
      this.pos.push(c.p.x, c.p.y, c.p.z);
      this.nor.push(c.n.x, c.n.y, c.n.z);
      this.uv.push(...c.uv);
    }
    return this.ids.get(c);
  }
  tri(a, b, c) {
    const f = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
    const n = a.n.clone().add(b.n).add(c.n);
    this.idx.push(...(f.dot(n) >= 0 ? [a, b, c] : [a, c, b]).map((k) => this.id(k)));
  }
  // a flat face: corners in order round its edge
  face(cs) { for (let i = 1; i < cs.length - 1; i++) this.tri(cs[0], cs[i], cs[i + 1]); }
  // a flat round face, cut across in strips rather than from one corner
  disc(cs) {
    let i = 0, j = cs.length - 1;
    while (j - i > 1) {
      this.tri(cs[i], cs[i + 1], cs[j]);
      i++;
      if (j - i > 1) { this.tri(cs[i], cs[j - 1], cs[j]); j--; }
    }
  }
  // join two rings with any number of corners each; k is the place round the ring
  band(A, B, center) {
    const far = (a, b) => a.p.clone().add(b.p).multiplyScalar(0.5).distanceTo(center);
    let i = 0, j = 0;
    while (i < A.length - 1 || j < B.length - 1) {
      const ka = i < A.length - 1 ? A[i + 1].k : 9, kb = j < B.length - 1 ? B[j + 1].k : 9;
      let stepA = ka < kb;
      if (Math.abs(ka - kb) < 1e-4) stepA = far(A[i + 1], B[j]) >= far(A[i], B[j + 1]);
      if (stepA) { this.tri(A[i], B[j], A[i + 1]); i++; } else { this.tri(A[i], B[j], B[j + 1]); j++; }
    }
  }
  // the same, with a few extra corners M halfway: they go only where the outline turns, not all the way round
  bandWith(A, M, B, center) {
    for (let i = 0; i < A.length - 1; i++) {
      const j = i + 1;
      if (M[i] && M[j]) { this.band([A[i], A[j]], [M[i], M[j]], center); this.band([M[i], M[j]], [B[i], B[j]], center); }
      else if (M[i]) { this.tri(A[i], M[i], A[j]); this.tri(M[i], B[i], B[j]); this.tri(M[i], B[j], A[j]); }
      else if (M[j]) { this.tri(A[j], M[j], A[i]); this.tri(M[j], B[j], B[i]); this.tri(M[j], B[i], A[i]); }
      else this.band([A[i], A[j]], [B[i], B[j]], center);
    }
  }
  geo(matrix) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    if (matrix) g.applyMatrix4(matrix);
    return g;
  }
}

const sgnPow = (c, p) => Math.sign(c) * Math.pow(Math.abs(c), p);
const P_BOX = 0.75;

// The detailed model's lofted shape as a smooth surface: at(t, angle) gives a point, and vOf(t) its row in the painting.
function loftShape(ctrl, samples) {
  const A = new THREE.CatmullRomCurve3(ctrl.map((c) => V(c[0], c[1], c[2])), false, "catmullrom", 0.5);
  const B = new THREE.CatmullRomCurve3(ctrl.map((c) => V(c[3], 0, 0)), false, "catmullrom", 0.5);
  const frame = (t) => {
    const a = A.getPoint(t), t0 = A.getPoint(Math.max(0, t - 0.01)), t1 = A.getPoint(Math.min(1, t + 0.01));
    const l = Math.hypot(t1.x - t0.x, t1.y - t0.y);
    return { z: a.x, y: a.y, hw: a.z, ht: B.getPoint(t).x, tz: (t1.x - t0.x) / l, ty: (t1.y - t0.y) / l };
  };
  const at = (t, ang, sx = 1, sy = 1) => {
    const f = frame(t), off = f.ht * sgnPow(Math.sin(ang), P_BOX) * sy;
    return V(f.hw * sgnPow(Math.cos(ang), P_BOX) * sx, f.y + f.tz * off, f.z - f.ty * off);
  };
  const dist = [0];
  for (let i = 1; i < samples; i++) {
    let d = 0;
    for (let j = 0; j <= 12; j++) {
      const a = -Math.PI / 2 + (j / 12) * Math.PI * 2;
      d += at(i / (samples - 1), a).distanceTo(at((i - 1) / (samples - 1), a));
    }
    dist.push(dist[i - 1] + d / 13);
  }
  const vOf = (t) => {
    const q = Math.min(t, 1) * (samples - 1), i = Math.min(Math.floor(q), samples - 2);
    return lerp(dist[i], dist[i + 1], q - i) / dist[samples - 1];
  };
  const normal = (t, ang) => {
    const a = at(Math.min(1, t + 0.02), ang).sub(at(Math.max(0, t - 0.02), ang));
    const b = at(t, ang + 0.05).sub(at(t, ang - 0.05));
    const n = a.cross(b).normalize(), f = frame(t);
    return n.dot(at(t, ang).sub(V(0, f.y, f.z))) < 0 ? n.negate() : n;
  };
  return { frame, at, vOf, normal };
}

// Corners round a section, in degrees from its side: 8 (or 9, with one along the crown), or the 4 of a blunt end.
// The painting's own edge runs along the first corner, so no face crosses it.
const CUT = 1 / 12;
const EIGHT = [-60, -20, 20, 60, 120, 160, 200, 240];
const NINE = [-60, -20, 20, 60, 90, 120, 160, 200, 240];
const FOUR = [-60, 60, 120, 240];
const isSide = (d) => Math.abs(Math.cos(rad(d))) > 0.9;

function loftRing(S, region, { t, at = EIGHT, sx = 1, sy = 1, lean = 0, move }) {
  const f = S.frame(t), end = V(0, f.ty, f.tz).multiplyScalar(lean);
  return [...at, at[0] + 360].map((d) => {
    const a = rad(d), side = isSide(d);
    // corners stand a little outside the round shape, so that the faces between them lie on it
    const kx = d === 90 ? 1 : side ? 1.035 : 1.06, ky = d === 90 ? 1 : side ? 1.035 : 1.07;
    const p = S.at(t, a, kx * sx, ky * sy), k = (d + 90) / 360 - CUT;
    let v = S.vOf(t);
    if (move) v = move(p, v);
    return { p, n: S.normal(t, a).add(end).normalize(), k, uv: uvAt(region, k, v), a: d };
  });
}

// A blunt end's own face: the same corners with their place on the end's picture, which is a flat view of it.
const END_SPAN = 1.15;
function loftEnd(S, ring, t, region, dir) {
  const f = S.frame(t);
  return ring.slice(0, -1).map((c) => {
    const x = c.p.x / f.hw, y = ((c.p.y - f.y) * f.tz - (c.p.z - f.z) * f.ty) / f.ht;
    return { p: c.p, n: c.n.clone().lerp(V(0, f.ty, f.tz).multiplyScalar(dir), 0.35).normalize(), uv: uvAt(region, 0.5 + x / END_SPAN / 2, 0.5 - y / END_SPAN / 2) };
  });
}

// ---------- Bowl ----------
// 4.5 L steel, dented. The first seven rows are the outside, then the lip, then the inside.
const BOWL_PROFILE = [
  [46, 0], [54, 6], [78, 24], [94, 52], [103, 90], [108, 126], [109, 133], [107, 137],
  [104, 133], [102, 126], [98, 90], [89, 52], [74, 24], [52, 8],
];
const DENTS = [
  // [degrees from +z toward +x, y, radius mm, sigma, depth]
  [60, 72, 100, 36, 16],
  [330, 40, 88, 26, 9],
  [30, 135, 109, 22, 8],
  [180, 100, 104, 28, 6],
];
function bowlPoint(k, r, y) {
  const al = Math.PI + k * Math.PI * 2, v = V(r * Math.sin(al), y, r * Math.cos(al));
  for (const [deg, y0, r0, sig, depth] of DENTS) {
    const P0 = V(r0 * Math.sin(rad(deg)), y0, r0 * Math.cos(rad(deg)));
    const w = Math.exp(-Math.pow(v.distanceTo(P0) / sig, 2));
    if (w >= 0.01) v.addScaledVector(V(v.x, 0, v.z).normalize(), -depth * w);
  }
  return v;
}
const profileAt = (q) => {
  const i = Math.min(Math.floor(q), BOWL_PROFILE.length - 2), a = BOWL_PROFILE[i], b = BOWL_PROFILE[i + 1];
  return [lerp(a[0], b[0], q - i), lerp(a[1], b[1], q - i)];
};
const bowlFrac = (() => {
  const dist = [0];
  for (let i = 1; i < BOWL_PROFILE.length; i++) {
    let d = 0;
    for (let j = 0; j <= 12; j++) d += bowlPoint(j / 12, ...BOWL_PROFILE[i]).distanceTo(bowlPoint(j / 12, ...BOWL_PROFILE[i - 1]));
    dist.push(dist[i - 1] + d / 13);
  }
  return dist.map((d) => d / dist[dist.length - 1]);
})();
const bowlV = (q) => { const i = Math.min(Math.floor(q), 12); return lerp(bowlFrac[i], bowlFrac[i + 1], q - i); };

// ---------- Texture ----------
function blob(c, x, y, r, col) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col);
  g.addColorStop(1, "rgba(0,0,0,0)");
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

// A rust patch that grows from a spot where water sits or the paint is broken: an irregular
// flake where the paint is gone (thin pale lifted edge), dull umber rust inside and bleeding
// a little past it, built from many small low-opacity dabs so the edge breaks up.
// (x, y) is its heart in the region, r its size, run the length of the streaks that run down
// (toward smaller y). Drawn again one width over so it wraps across the strip's seam.
function rustPatch(c, rnd, R, x, y, r, run, sx = 1.2, sy = 0.8) {
  const [x0, y0, w, h] = R;
  const ph = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28];
  const wob = (a) => 1 + 0.32 * Math.sin(2 * a + ph[0]) + 0.22 * Math.sin(3 * a + ph[1]) + 0.14 * Math.sin(5 * a + ph[2]);
  const flake = [];
  for (let k = 0; k < 34; k++) {
    const a = (k / 34) * Math.PI * 2;
    const rr = r * wob(a) * (0.9 + rnd() * 0.2);
    flake.push([Math.cos(a) * rr * sx, Math.sin(a) * rr * sy]);
  }
  const path = (pts, k = 1) => {
    c.beginPath();
    pts.forEach(([px, py], i) => (i ? c.lineTo(px * k, py * k) : c.moveTo(px * k, py * k)));
    c.closePath();
  };
  const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
  const umber = ["rgba(90,58,34,", "rgba(110,70,38,", "rgba(138,90,50,", "rgba(74,46,28,"];
  const dabs = [];
  for (let k = 0; k < 90; k++) dabs.push([gauss() * r * 1.4 * sx, gauss() * r * 1.4 * sy, 1 + rnd() * 3.2, umber[Math.floor(rnd() * 4)] + (0.12 + rnd() * 0.22) + ")"]);
  const flecks = [];
  for (let k = 0; k < 9; k++) {
    const a = rnd() * 6.28;
    const rr = r * wob(a) * (0.85 + rnd() * 0.5);
    flecks.push([Math.cos(a) * rr * sx, Math.sin(a) * rr * sy, 0.8 + rnd() * 1.6]);
  }
  const streaks = [];
  const ns = 2 + Math.floor(rnd() * 3);
  for (let k = 0; k < ns; k++) streaks.push([(rnd() - 0.5) * r * 1.4 * sx, run * 1.7 * (0.45 + rnd() * 0.55), 1.6 + rnd() * 2.2, (rnd() - 0.5) * 3]);
  for (const ox of [0, -w, w]) {
    c.save();
    c.beginPath();
    c.rect(x0, y0, w, h);
    c.clip();
    c.translate(x + ox, y);
    // streaks: thin brown runs, wider at the top and fading to nothing
    for (const [dx, len, wd, drift] of streaks) {
      const gl = c.createLinearGradient(0, 0, 0, -len);
      gl.addColorStop(0, "rgba(92,60,34,0.38)");
      gl.addColorStop(0.5, "rgba(100,66,38,0.16)");
      gl.addColorStop(1, "rgba(100,66,38,0)");
      c.fillStyle = gl;
      c.beginPath();
      c.moveTo(dx - wd, 0);
      c.lineTo(dx + wd, 0);
      c.lineTo(dx + drift + 0.3, -len);
      c.lineTo(dx + drift - 0.3, -len);
      c.closePath();
      c.fill();
    }
    // faint stain feathering into the paint
    for (const d of dabs.slice(0, 40)) blob(c, d[0], d[1], d[2] * 4, "rgba(110,72,40,0.1)");
    // the lifted edge of the paint, pale, thin and broken
    path(flake, 1.07);
    c.strokeStyle = "rgba(222,226,206,0.55)";
    c.lineWidth = 1.4;
    c.setLineDash([5, 2, 3, 3]);
    c.stroke();
    c.setLineDash([]);
    // bare metal inside the flake, dull rust brown
    path(flake);
    c.fillStyle = "rgba(96,62,36,0.82)";
    c.fill();
    path(flake, 0.6);
    c.fillStyle = "rgba(70,44,26,0.55)";
    c.fill();
    // dabs build the texture and bleed past the edge
    for (const [dx, dy, dr, col] of dabs) {
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(dx, dy, dr * 1.3, dr * 0.9, rnd() * 3, 0, 6.28);
      c.fill();
    }
    // orange only as a thin broken rim and a few flecks
    for (const [fx, fy, fr] of flecks) {
      c.fillStyle = "rgba(160,96,48,0.5)";
      c.fillRect(fx, fy, fr * 1.6, fr);
    }
    for (let k = 0; k < 26; k++) {
      c.fillStyle = rnd() < 0.6 ? "rgba(30,18,10,0.6)" : "rgba(150,96,52,0.4)";
      c.fillRect(gauss() * r * sx, gauss() * r * sy, 0.8 + rnd() * 1.2, 0.8 + rnd() * 1.2);
    }
    c.restore();
  }
}

function paintEnamel(c, rnd, x0, y0, w, h, kind, clean) {
  const R = [x0, y0, w, h];
  c.save();
  c.beginPath();
  c.rect(x0, y0, w, h);
  c.clip();
  c.fillStyle = "#b6c8b3";
  c.fillRect(x0, y0, w, h);
  for (let i = 0; i < 200; i++) {
    const col = rnd() < 0.5 ? "rgba(225,232,214,0.22)" : rnd() < 0.5 ? "rgba(170,165,110,0.2)" : "rgba(80,85,70,0.12)";
    blob(c, x0 + rnd() * w, y0 + rnd() * h, 20 + rnd() * 60, col);
  }
  // yellowed, grimy: dirt sinks toward the underside (the strip's edges) and the base
  for (const [ex, dir] of [[x0, 1], [x0 + w, -1]]) {
    const gr = c.createLinearGradient(ex, 0, ex + dir * w * 0.2, 0);
    gr.addColorStop(0, "rgba(70,62,40,0.38)");
    gr.addColorStop(1, "rgba(70,62,40,0)");
    c.fillStyle = gr;
    c.fillRect(Math.min(ex, ex + dir * w * 0.2), y0, w * 0.2, h);
  }
  for (let i = 0; i < 2200; i++) {
    c.fillStyle = rnd() < 0.5 ? "rgba(40,40,30,0.18)" : "rgba(255,255,240,0.16)";
    c.fillRect(x0 + rnd() * w, y0 + rnd() * h, 1 + rnd() * 1.5, 1 + rnd() * 1.5);
  }
  // light hairline scratches
  for (let i = 0; i < 40; i++) {
    const sx = x0 + rnd() * w;
    const sy = y0 + rnd() * h;
    c.strokeStyle = "rgba(235,235,220,0.3)";
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(sx, sy);
    c.lineTo(sx + (rnd() - 0.5) * 30, sy + (rnd() - 0.5) * 12);
    c.stroke();
  }
  // Rust: a few patches, only where water sits or the paint broke. Most of the paint stays clean.
  // u runs round the section (0 and 1 are the underside, 0.25 and 0.75 the sides, 0.5 the top);
  // y runs along the spine from front/hinge (top of strip) to back/nose (bottom of strip).
  const P = (u, v, r, run, sx, sy) => rustPatch(c, rnd, R, x0 + u * w, y0 + v * h, r, run, sx, sy);
  if (clean) { /* the same paint with no rust */ } else if (kind === "body") {
    // the foot's front edge and the underside seam, where the base sits in damp
    P(0.04, 0.07, 22, 60);
    P(0.93, 0.1, 26, 70);
    P(0.07, 0.4, 24, 55);
    // where the foot bends up into the column, water pools in the corner
    P(0.9, 0.55, 30, 90, 1.5, 1);
    P(0.12, 0.6, 20, 50);
    // round the tilt-lock lever on the left side of the column and its screws
    P(0.74, 0.8, 20, 120, 1, 1.2);
    // top of the column, under the hinge where the head's edge rubs and wets it
    P(0.2, 0.96, 18, 60);
    P(0.55, 0.97, 16, 40);
    P(0.8, 0.96, 24, 80);
    // one chip on the rear, a knock
    P(0.5, 0.7, 14, 70);
  } else {
    // hinge end of the head
    P(0.15, 0.04, 20, 20);
    P(0.78, 0.05, 22, 20);
    // lower side edges and underside seam along the head
    P(0.92, 0.3, 20, 60);
    P(0.06, 0.45, 18, 60);
    // round the hub on the underside and the speed lever on the right side
    P(0.0, 0.7, 26, 60);
    P(0.27, 0.55, 18, 70);
    // badge corners and the nose collar
    P(0.74, 0.35, 12, 40);
    P(0.5, 0.97, 16, 20);
    P(0.9, 0.96, 18, 40);
  }
  c.restore();
}

function paintSteel(c, rnd, x0, y0, w, h, frac) {
  c.save();
  c.beginPath();
  c.rect(x0, y0, w, h);
  c.clip();
  c.fillStyle = "#a9adb0";
  c.fillRect(x0, y0, w, h);
  // brushed streaks run around the bowl (horizontal in the strip)
  for (let i = 0; i < 700; i++) {
    const yy = y0 + rnd() * h;
    c.strokeStyle = rnd() < 0.5 ? "rgba(255,255,255,0.1)" : "rgba(60,65,70,0.09)";
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(x0, yy);
    c.lineTo(x0 + w, yy + (rnd() - 0.5) * 2);
    c.stroke();
  }
  // tarnish patches
  for (let i = 0; i < 40; i++) blob(c, x0 + rnd() * w, y0 + rnd() * h, 20 + rnd() * 50, rnd() < 0.6 ? "rgba(120,100,70,0.22)" : "rgba(70,75,80,0.2)");
  // dried gunk lines: a brown ring inside, near the bottom, and a band under the lip
  const yIn = y0 + h * (frac[11] * 0.5 + frac[12] * 0.5);
  for (let i = 0; i < 60; i++) blob(c, x0 + rnd() * w, yIn + (rnd() - 0.5) * 40, 25 + rnd() * 25, "rgba(95,65,35,0.3)");
  const yLip = y0 + h * (frac[9] + 0.01);
  c.fillStyle = "rgba(110,85,50,0.35)";
  c.fillRect(x0, yLip, w, 8 + rnd() * 6);
  // scratches
  for (let i = 0; i < 140; i++) {
    const sx = x0 + rnd() * w;
    const sy = y0 + rnd() * h;
    const a = rnd() * Math.PI;
    const l = 8 + rnd() * 40;
    c.strokeStyle = rnd() < 0.5 ? "rgba(240,240,240,0.5)" : "rgba(50,50,55,0.4)";
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(sx, sy);
    c.lineTo(sx + Math.cos(a) * l, sy + Math.sin(a) * l);
    c.stroke();
  }
  // rust on steel is fine pitting and a brown haze gathered at the foot ring and the rolled lip
  for (const vv of [frac[1], frac[2], frac[8], frac[9]]) {
    const yy = y0 + h * vv;
    const hz = c.createLinearGradient(0, yy - 14, 0, yy + 14);
    hz.addColorStop(0, "rgba(125,70,30,0)");
    hz.addColorStop(0.5, "rgba(125,70,30,0.32)");
    hz.addColorStop(1, "rgba(125,70,30,0)");
    c.fillStyle = hz;
    c.fillRect(x0, yy - 14, w, 28);
    for (let i = 0; i < 90; i++) {
      c.fillStyle = rnd() < 0.5 ? "rgba(90,42,16,0.7)" : "rgba(170,95,42,0.55)";
      c.fillRect(x0 + rnd() * w, yy + (rnd() - 0.5) * 16, 1 + rnd() * 1.5, 1 + rnd() * 1.5);
    }
  }
  c.restore();
}

function paintPatches(c, rnd) {
  const cols = ["#262626", "#33353a", "#8a8d8f", "#7a3d1e", "#1b1b1c", "#cfd2d3", "#b8672e", "#2a2a2c"];
  for (let i = 0; i < 8; i++) {
    const [x, y, w, h] = patch(i);
    c.fillStyle = cols[i];
    c.fillRect(x, y, w, h);
    for (let k = 0; k < 40; k++) blob(c, x + rnd() * w, y + rnd() * h, 10 + rnd() * 25, rnd() < 0.5 ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.12)");
    for (let k = 0; k < 160; k++) {
      c.fillStyle = rnd() < 0.5 ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.15)";
      c.fillRect(x + rnd() * w, y + rnd() * h, 2, 1);
    }
  }
  // rust on the raw steel patch edges
  const [sx, sy, sw, sh] = patch(2);
  for (let k = 0; k < 6; k++) blob(c, sx + rnd() * sw, sy + rnd() * sh, 12, "rgba(120,60,25,0.5)");
}

function paintBadge(c, rnd) {
  const [x, y, w, h] = REG_BADGE;
  const g = c.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, "#d6d8d6");
  g.addColorStop(1, "#aeb2b0");
  c.fillStyle = g;
  c.fillRect(x, y, w, h);
  c.strokeStyle = "#4b4f50";
  c.lineWidth = 4;
  c.strokeRect(x + 8, y + 8, w - 16, h - 16);
  c.fillStyle = "#28403d";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = "bold 44px sans-serif";
  c.fillText("HALCYON", x + w / 2, y + 48);
  c.font = "bold 18px sans-serif";
  c.fillText("10 SPEED  4.5 L", x + w / 2, y + 90);
  for (let k = 0; k < 20; k++) {
    c.strokeStyle = "rgba(40,40,40,0.45)";
    c.lineWidth = 1;
    const sx = x + rnd() * w;
    const sy = y + rnd() * h;
    c.beginPath();
    c.moveTo(sx, sy);
    c.lineTo(sx + 10 + rnd() * 20, sy + (rnd() - 0.5) * 12);
    c.stroke();
  }
  for (let k = 0; k < 4; k++) blob(c, x + rnd() * w, y + rnd() * h, 10 + rnd() * 10, "rgba(120,60,25,0.55)");
}

// Slide a strip sideways, so that its edge runs along a row of corners, and wrap it past both edges.
function slideStrip(c, [x0, y0, w, h]) {
  const iw = w - 2 * PAD, cut = Math.round(iw * CUT), old = document.createElement("canvas");
  old.width = iw; old.height = h;
  old.getContext("2d").drawImage(c.canvas, x0 + PAD, y0, iw, h, 0, 0, iw, h);
  c.save();
  c.beginPath();
  c.rect(x0, y0, w, h);
  c.clip();
  for (const k of [-1, 0, 1]) c.drawImage(old, x0 + PAD - cut + k * iw, y0);
  c.restore();
}

// Paint a flat end from the strip it closes: the strip carries on over the edge and mirrors toward the middle.
// Further in it is plain paint, laid flat. from(x, y) gives, for a place on the end (each -1 to 1), the mirrored place
// [u, v], how much of it to use, and the flat place [u, v].
function paintEnd(c, clean, strip, [x0, y0, w, h], from) {
  const get = (cv) => cv.getContext("2d").getImageData(strip[0], strip[1], strip[2], strip[3]).data;
  const A = get(c.canvas), B = get(clean), out = c.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const [u, v, m, u2, v2] = from(((i + 0.5 - PAD) / (w - 2 * PAD)) * 2 - 1, 1 - ((j + 0.5 - PAD) / (h - 2 * PAD)) * 2);
    const spot = (a, b) => (Math.round(PAD + Math.min(1, Math.max(0, b)) * (strip[3] - 2 * PAD - 1)) * strip[2] + Math.round(PAD + (((a % 1) + 1) % 1) * (strip[2] - 2 * PAD - 1))) * 4;
    const s = spot(u, v), s2 = spot(u2, v2), d = (j * w + i) * 4;
    for (let k = 0; k < 3; k++) out.data[d + k] = lerp(B[s2 + k], A[s + k], m);
    out.data[d + 3] = 255;
  }
  c.putImageData(out, x0, y0);
}
const loftEndFrom = (end, depth) => (x, y) => {
  const X = sgnPow(x * END_SPAN, 1 / P_BOX), Y = sgnPow(y * END_SPAN, 1 / P_BOX);
  const inward = Math.max(0, 1 - Math.pow(Math.hypot(X, Y), P_BOX));
  return [(Math.atan2(Y, X) + Math.PI / 2) / (Math.PI * 2), Math.abs(end - inward * depth), Math.max(0, 1 - inward * 4), 0.5 + x * 0.13, Math.abs(end - 0.1 + y * 0.06)];
};

// The inside floor of the bowl: steel brushed in rings, with the brown band closing in from its edge.
function paintFloor(c, rnd, x, y, w, h) {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.fillStyle = "#a3a5a5";
  c.fillRect(x, y, w, h);
  c.translate(x + w / 2, y + h / 2);
  c.lineWidth = 1;
  for (let i = 0; i < 90; i++) {
    c.strokeStyle = rnd() < 0.5 ? "rgba(255,255,255,0.05)" : "rgba(60,65,70,0.05)";
    c.beginPath();
    c.arc(0, 0, 3 + rnd() * 60, 0, 6.29);
    c.stroke();
  }
  for (let i = 0; i < 8; i++) blob(c, (rnd() - 0.5) * 90, (rnd() - 0.5) * 90, 14 + rnd() * 22, "rgba(110,90,60,0.2)");
  const g = c.createRadialGradient(0, 0, 34, 0, 0, 60);
  g.addColorStop(0, "rgba(95,68,40,0)");
  g.addColorStop(1, "rgba(95,68,40,0.3)");
  c.fillStyle = g;
  c.fillRect(-w / 2, -h / 2, w, h);
  c.restore();
}

function paint() {
  const sheet = (clean) => {
    const cv = document.createElement("canvas");
    cv.width = cv.height = T;
    const c = cv.getContext("2d", { willReadFrequently: true });
    c.fillStyle = "#777";
    c.fillRect(0, 0, T, T);
    paintEnamel(c, rng(11), ...REG_ENAMEL, "body", clean);
    paintEnamel(c, rng(17), ...REG_HEAD, "head", clean);
    return cv;
  };
  const cv = sheet(false), clean = sheet(true), c = cv.getContext("2d");
  paintSteel(c, rng(23), ...REG_STEEL, bowlFrac);
  // the two shallow dents that have no corner of their own: shaded above, lit below
  for (const [deg, y] of [[330, 40], [180, 100]]) {
    const u = (deg / 360 + 0.5) % 1, v = bowlV(y < 52 ? 2 + (y - 24) / 28 : 4 + (y - 90) / 36);
    for (const ox of [-1, 0, 1]) for (const [dy, col] of [[8, "rgba(35,38,42,0.15)"], [-13, "rgba(255,255,255,0.1)"]]) {
      const x = 512 + PAD + (u + ox) * 504, yy = PAD + v * 504 + dy;
      if (x < 480 || x > 1056) continue;
      c.save();
      c.beginPath();
      c.rect(...REG_STEEL);
      c.clip();
      c.translate(x, yy);
      c.scale(1, 0.75);
      blob(c, 0, 0, 24, col);
      c.restore();
    }
  }
  paintPatches(c, rng(5));
  paintBadge(c, rng(9));
  paintEnd(c, clean, REG_HEAD, REG_NOSE, loftEndFrom(1, 0.12));
  paintEnd(c, clean, REG_HEAD, REG_HINGE, loftEndFrom(0, 0.1));
  paintEnd(c, clean, REG_ENAMEL, REG_TIP, loftEndFrom(0, 0.06));
  paintFloor(c, rng(31), ...REG_FLOOR);
  slideStrip(c, REG_ENAMEL);
  slideStrip(c, REG_HEAD);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------- Parts ----------
const BODY = [
  [167, 17, 40, 7], [160, 18, 72, 12], [146, 19, 98, 17], [110, 19, 108, 19], [40, 19, 110, 19], [-50, 20, 106, 20],
  [-105, 32, 98, 26], [-140, 70, 88, 32], [-152, 120, 84, 36], [-152, 175, 82, 36], [-152, 205, 78, 35], [-152, 222, 58, 26],
];
const HEAD = [
  [-36, 0, 36, 12], [-30, 2, 72, 26], [0, 5, 94, 36], [60, 6, 98, 38], [130, 5, 99, 38], [190, 1, 96, 36],
  [235, -5, 88, 32], [262, -9, 80, 29], [276, -11, 66, 24], [281, -12, 50, 18],
];

function lofted(S, region, rows) {
  const skin = new Skin(), rings = rows.map((r) => loftRing(S, region, r));
  for (let i = 1; i < rings.length; i++) {
    const f = S.frame((rows[i].t + rows[i - 1].t) / 2);
    const mid = rows[i].extra, M = mid && loftRing(S, region, { ...rows[i], ...mid }).map((c) => (mid.only.includes(((c.a % 360) + 360) % 360) ? c : null));
    if (mid) skin.bandWith(rings[i - 1], M, rings[i], V(0, f.y, f.z));
    else skin.band(rings[i - 1], rings[i], V(0, f.y, f.z));
  }
  return { skin, rings };
}

function bodyPart() {
  const S = loftShape(BODY, 17);
  const flat = (p, v) => { if (p.y < 4) p.y = -0.4; return v; }; // the foot stands flat
  const { skin, rings } = lofted(S, REG_ENAMEL, [
    { t: 0, at: FOUR, sx: 1.8, sy: 1.1, lean: -0.6 },
    { t: 0.135 },
    { t: 0.275, move: flat, extra: { t: 0.2, only: [20, 160, 200, 340] } },
    { t: 0.455, move: flat },
    { t: 0.55, extra: { t: 0.505, only: [240, 300] } },
    { t: 0.62, extra: { t: 0.585, only: [240, 300] } },
    { t: 0.705 },
    { t: 0.895 },
    { t: 1 }, // open: it ends inside the head
  ]);
  skin.disc(loftEnd(S, rings[0], 0, REG_TIP, -1));
  return skin.geo();
}

function headPart(HM) {
  const S = loftShape(HEAD, 12);
  const { skin, rings } = lofted(S, REG_HEAD, [
    { t: 0, at: FOUR, sx: 1.45, lean: -0.6 },
    { t: 0.1, at: NINE, sx: 0.95, sy: 0.95 },
    { t: 0.185, at: NINE, sx: 0.97, sy: 0.98 },
    { t: 0.29, at: NINE },
    { t: 0.455, at: NINE },
    { t: 0.636, at: NINE },
    { t: 0.78, at: NINE },
    { t: 0.91, at: NINE, sx: 0.98, sy: 0.98 },
    { t: 1, sx: 0.98, sy: 0.98, lean: 0.35 },
  ]);
  skin.disc(loftEnd(S, rings[0], 0, REG_HINGE, -1));
  skin.disc(loftEnd(S, rings[8], 1, REG_NOSE, 1));
  // the name plates lie on the flat side between the fourth and fifth rings
  const plates = new Skin();
  for (const s of [1, -1]) {
    const [i, j] = s > 0 ? [1, 2] : [6, 7];
    const pick = (r, y) => { const a = r[i].p, b = r[j].p; return lerp(a.x, b.x, (y - a.y) / (b.y - a.y)); };
    const za = rings[3][i].p.z, zb = rings[4][i].p.z;
    const corner = (z, y, u, v) => ({ p: V(lerp(pick(rings[3], y), pick(rings[4], y), (z - za) / (zb - za)) + s * 1.2, y, z), n: V(s, 0, 0), uv: uvAt(REG_BADGE, u, v) });
    const [l, r] = s > 0 ? [117, 53] : [53, 117];
    plates.face([corner(l, 22, 0, 0), corner(r, 22, 1, 0), corner(r, -10, 1, 1), corner(l, -10, 0, 1)]);
  }
  return [skin.geo(HM), plates.geo(HM)];
}

function bowlPart() {
  const s = new Skin(), axis = (y) => V(0, y, 0);
  const ring = (n, q, { r, y, flip = 1, up = 0, grow = 1, nq = q } = {}) => Array.from({ length: n + 1 }, (_, i) => {
    const k = i / n, [r1, y1] = profileAt(q);
    const p = bowlPoint(i === n ? 0 : k, (r ?? r1) * grow, y ?? y1);
    const a = bowlPoint(k, ...profileAt(nq + 0.5)).sub(bowlPoint(k, ...profileAt(nq - 0.5)));
    const b = bowlPoint(k + 0.015, r1, y1).sub(bowlPoint(k - 0.015, r1, y1));
    const m = a.cross(b).normalize();
    if (m.dot(V(p.x, 0, p.z)) * flip < 0) m.negate();
    m.y += up;
    return { p, n: m.normalize(), k, uv: uvAt(REG_STEEL, k, bowlV(q)) };
  });
  const dull = patch(2);
  // the foot ring it stands on, flaring out from the waist, closed underneath
  const foot = (y, r, v) => Array.from({ length: 11 }, (_, i) => {
    const a = Math.PI + ((i % 10) / 10) * Math.PI * 2, d = V(Math.sin(a), 0, Math.cos(a));
    return { p: d.clone().multiplyScalar(r).setY(y), n: d.clone().setY(0.15).normalize(), k: i / 10, uv: uvAt(REG_STEEL, i / 10, v) };
  });
  const f0 = foot(-6.6, 62.5, 0.23), f1 = foot(0, 54.5, 0.26);
  s.band(f0, f1, axis(-3));
  s.disc(f0.slice(0, -1).map((c) => ({ p: c.p, n: V(0, -1, 0), uv: uvAt(dull, 0.5 + c.p.x / 135, 0.5 + c.p.z / 135) })));
  // outside
  const a = ring(10, 1, { r: 54.5, y: 0 }), b = ring(10, 2, { grow: 1.03 }), d = ring(12, 3.35, { grow: 1.015 }), e = ring(12, 5.6, { r: 109, y: 133.5 });
  s.band(a, b, axis(20));
  s.band(b, d, axis(40));
  s.band(d, e, axis(95));
  // the rolled lip
  const lip = (q, r, y, out) => ring(12, q, { r, y }).map((c) => ({ ...c, n: V(c.p.x, 0, c.p.z).normalize().multiplyScalar(out).setY(1).normalize(), uv: uvAt(REG_STEEL, c.k, bowlV(q)) }));
  s.band(lip(6, 109, 133.5, 5), lip(7.6, 105.3, 137, 1.6), axis(120));
  // inside
  const g = ring(12, 8.2, { r: 105.3, y: 137, flip: -1, nq: 9.5 }), h = ring(12, 10.79, { flip: -1 }), j = ring(8, 12.5, { r: 66, y: 11, flip: -1, up: 0.3 });
  s.band(g, h, axis(100));
  s.band(h, j, axis(35));
  s.disc(j.slice(0, -1).map((c) => ({ p: c.p, n: c.n.clone().add(V(0, 1.6, 0)).normalize(), uv: uvAt(REG_FLOOR, 0.5 + c.p.x / 140, 0.5 + c.p.z / 140) })));
  return s.geo(new THREE.Matrix4().makeTranslation(0, 44, 38));
}

// A round post along Y with one end closed.
function post(s, n, rTop, rEnd, yTop, yEnd, region, place, turn = 0) {
  const at = (i, r, y) => { const a = turn + (i / n) * Math.PI * 2; return V(Math.sin(a) * r, y, Math.cos(a) * r); };
  const out = V(0, Math.sign(yEnd - yTop), 0).transformDirection(place);
  const ring = (r, y, v) => Array.from({ length: n + 1 }, (_, i) => ({ p: at(i % n, r, y).applyMatrix4(place), n: at(i, 1, 0).transformDirection(place), k: i / n, uv: uvAt(region, i / n, v) }));
  const a = ring(rTop, yTop, 0.1), b = ring(rEnd, yEnd, 0.6);
  s.band(a, b, V(0, (yTop + yEnd) / 2, 0).applyMatrix4(place));
  s.disc(b.slice(0, -1).map((c, i) => { const q = at(i, 0.45, 0); return { p: c.p, n: out, uv: uvAt(region, 0.5 + q.x, 0.5 + q.z) }; }));
}

// A box with some of its faces left out. skip: names such as "-x".
function box(s, [w, h, d], [x, y, z], region, skip = []) {
  for (const [ax, sg] of [["x", 1], ["x", -1], ["y", 1], ["y", -1], ["z", 1], ["z", -1]]) {
    if (skip.includes((sg > 0 ? "+" : "-") + ax)) continue;
    const n = V(ax === "x" ? sg : 0, ax === "y" ? sg : 0, ax === "z" ? sg : 0);
    s.face([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => {
      const [i, j, k] = ax === "x" ? [sg, a, b] : ax === "y" ? [a, sg, b] : [a, b, sg];
      return { p: V(x + (i * w) / 2, y + (j * h) / 2, z + (k * d) / 2), n, uv: uvAt(region, 0.5 + a / 2, 0.5 + b / 2) };
    }));
  }
}

// The cut cord: three sides, one joint wherever it turns, its copper end showing.
function cordPart() {
  const P = [V(30, 57, -152), V(30, 46, -185), V(45, 34, -196.5), V(70, 28, -192.5), V(88, 26, -181), V(97, 26.5, -169), V(100, 28, -157)];
  const s = new Skin(), R = 5.5;
  let len = 0, prev = null, side = V(1, 0, 0), last;
  P.forEach((p, i) => {
    const d = P[Math.min(i + 1, P.length - 1)].clone().sub(P[Math.max(i - 1, 0)]).normalize();
    side.addScaledVector(d, -side.dot(d)).normalize();
    const up = d.clone().cross(side);
    if (i) len += p.distanceTo(P[i - 1]);
    const ring = [0, 1, 2, 3].map((j) => {
      const a = rad(30 + j * 120), n = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a));
      return { p: p.clone().addScaledVector(n, R), n, k: j / 3, uv: uvAt(patch(7), j / 3, len / 150) };
    });
    if (prev) s.band(prev, ring, p.clone().add(P[i - 1]).multiplyScalar(0.5));
    prev = ring;
    last = d;
  });
  s.face(prev.slice(0, 3).map((c, j) => ({ p: c.p, n: last, uv: uvAt(patch(6), 0.3 + 0.2 * j, 0.3 + 0.4 * (j % 2)) })));
  return s.geo();
}

// ---------- Model ----------
export default function make(step) {
  if (step === "under") return null;
  const HM = new THREE.Matrix4().makeTranslation(0, PIV.y, PIV.z).multiply(new THREE.Matrix4().makeRotationX(-TILT));
  const map = paint();
  const mats = {
    enamel: new THREE.MeshStandardMaterial({ map, roughness: 0.6, metalness: 0.1 }),
    steel: new THREE.MeshStandardMaterial({ map, roughness: 0.42, metalness: 0.5 }),
    dark: new THREE.MeshStandardMaterial({ map, roughness: 0.75, metalness: 0.05 }),
  };
  const group = new THREE.Group();
  group.name = "stand mixer";
  const fix = new THREE.Matrix4().makeScale(0.001, 0.001, 0.001).multiply(new THREE.Matrix4().makeTranslation(-FIX.x, -FIX.y, -FIX.z));
  const add = (name, mat, geo) => {
    geo.applyMatrix4(fix);
    const m = new THREE.Mesh(geo, mats[mat]);
    m.name = name;
    group.add(m);
  };
  const made = (fn, matrix) => { const s = new Skin(); fn(s); return s.geo(matrix); };
  const I = new THREE.Matrix4(), tr = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);

  const [head, plates] = headPart(HM);
  add("body", "enamel", bodyPart());
  add("head", "enamel", head);
  add("name plates", "steel", plates);
  add("hub cap", "dark", made((s) => post(s, 10, 17.3, 17.3, 0, 8, patch(1), tr(0, -12, 278).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2))), HM));
  add("beater shaft", "steel", made((s) => {
    post(s, 10, 22.3, 24.4, -30, -48, patch(2), tr(0, 0, 190));
    post(s, 5, 7.5, 7.5, -47, -76, patch(2), tr(0, 0, 190));
  }, HM));
  add("speed lever", "steel", made((s) => {
    box(s, [16, 7, 7], [103, -14, 150], patch(5), ["-x", "+x"]);
    box(s, [5, 14, 12], [113, -14, 150], patch(5));
  }, HM));
  add("tilt lock", "steel", made((s) => box(s, [15, 10, 34], [-86.5, 168, -150], patch(5), ["+x"]), I));
  add("bowl", "steel", bowlPart());
  add("cord", "dark", cordPart());
  return group;
}
