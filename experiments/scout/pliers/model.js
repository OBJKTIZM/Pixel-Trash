// Slip-joint pliers, junk from an abandoned workshop. Work units are mm:
// u along the tool (jaws +), v across (in plan), y up. World: x = u, z = -v.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const OPEN = 6.2 * Math.PI / 180;           // each half, about the pivot
const YAW = -15 * Math.PI / 180;            // working end comes towards +Z
const TEX = 512;

/* ---------- atlas regions (px) ---------- */
const BAR = { neckA: 0, neckB: 172, bare: 344, y: 0, h: 112, s: 4 };
const RIM = { x: 0, y: 116, w: 512, h: 32 };               // joint side
const JOINT = { x: 0, y: 152, s: 4.75, r: 20 };            // joint top, 190 px
const JAW = { x: 194, y: 152, s: 4.8, u0: 6, v0: 19 };     // both jaws, top
const BOLT = { x: 458, y: 154, w: 52 };
const DIM = { x: 458, y: 214, w: 52 };
const WALL = { y: 344, h: 16, s: 4.4 };                    // jaw outer walls
const TEETH = { y: 360, h: 16, s: 8 };                     // jaw inner walls
const GRIP = { a: 0, b: 256, y: 376, h: 136, s: 2.6 };

/* ---------- noise ---------- */
function hash(x, y, s) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const fbm = (x, y, s) => noise(x, y, s) * 0.55 + noise(x * 2.1, y * 2.1, s + 1) * 0.3 + noise(x * 4.3, y * 4.3, s + 2) * 0.15;
const sat = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];

const STEEL = [100, 98, 93], PALE = [124, 121, 113], RUST = [95, 70, 54], RUST2 = [107, 81, 64];
const RED = [125, 68, 60], GREASE = [48, 36, 32], DARK = [52, 46, 41];

// base colour with fine grain and slow unevenness; X,Y are atlas px
function grain(c, X, Y, amp = 1) {
  const k = 1 + ((noise(X / 1.6, Y / 1.6, 7) - 0.5) * 0.09 + (fbm(X / 34, Y / 34, 11) - 0.5) * 0.17) * amp;
  return [c[0] * k, c[1] * k, c[2] * k];
}
// soft, ragged brown film over steel
function rust(c, X, Y, amt) {
  if (amt <= 0) return c;
  const n = fbm(X / 11, Y / 11, 23), fine = noise(X / 2.4, Y / 2.4, 29);
  const a = sat(amt * 1.3 + (n - 0.5) * 1.0 * sat(amt * 3) + (fine - 0.5) * 0.18 * sat(amt * 3));
  let col = mix(RUST, RUST2, smooth(0.35, 0.7, fbm(X / 14, Y / 14, 31)));
  const pit = smooth(0.72, 0.9, noise(X / 1.7, Y / 1.7, 37));
  col = mix(col, DARK, pit * 0.18);
  return mix(c, col, a * 0.86);
}

/* ---------- the jaw plan outline (closed pose, upper half, v >= 0) ---------- */
// [u, v, chamfer]  counter-clockwise seen from above
const JAWPTS = [
  [9, 0.9, 0], [16, 0.7, 0], [20, 5, 0], [28.5, 5.5, 0], [34, 0.6, 0],
  [55, 0.6, 0], [56.5, 4.2, 1.7], [45, 9.8, 1.7], [30, 13.2, 1.8], [7, 13.6, 1.2],
];
const innerV = (u) => {                       // the biting edge at a given u
  for (let i = 0; i < 5; i++) {
    const [a, va] = JAWPTS[i], [b, vb] = JAWPTS[i + 1];
    if (u >= a && u <= b) return va + (vb - va) * (u - a) / (b - a);
  }
  return 0.6;
};

/* ---------- texture ---------- */
function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d");
  const img = g.createImageData(TEX, TEX);
  const region = (x0, y0, w, h, fn) => {
    for (let y = y0; y < y0 + h && y < TEX; y++)
      for (let x = x0; x < x0 + w && x < TEX; x++) {
        const c = fn(x + 0.5, y + 0.5, x - x0 + 0.5, y - y0 + 0.5), i = (y * TEX + x) * 4;
        img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
      }
  };
  region(0, 0, TEX, TEX, (X, Y) => grain(STEEL, X, Y));

  // flat bars: necks (rust creeps out from the pivot) and the bare end
  region(0, BAR.y, TEX, BAR.h, (X, Y) => {
    let c = grain(STEEL, X, Y);
    if (X < BAR.bare) {
      const along = (X % 172) / BAR.s;          // mm from the joint
      c = rust(c, X, Y, 0.55 * (1 - smooth(1, 17, along)));
    } else {
      // bare end: held clean under the dip for years, now dull and a bit greasy
      const along = (X - BAR.bare) / BAR.s;
      c = grain(mix(STEEL, PALE, 0.6), X, Y, 0.9);
      c = mix(c, GREASE, 0.35 * (1 - smooth(4, 16, along + (fbm(X / 11, Y / 11, 5) - 0.5) * 8)));
    }
    return c;
  });

  // joint side, with the lap seam between the two halves
  region(RIM.x, RIM.y, RIM.w, RIM.h, (X, Y, x, y) => {
    let c = grain(STEEL, X, Y);
    const d = y - RIM.h * 0.52;
    c = rust(c, X, Y, 0.5 * (1 - smooth(2, 9, Math.abs(d))) * smooth(0.35, 0.65, fbm(X / 40, 3, 41)));
    c = mix(c, DARK, 0.6 * (1 - smooth(0.5, 1.9, Math.abs(d))));
    c = mix(c, PALE, 0.35 * (1 - smooth(0.4, 1.6, Math.abs(d - 3))));
    return c;
  });

  // joint top: slot, rust round the pivot, rubbed rim
  region(JOINT.x, JOINT.y, 190, 190, (X, Y, x, y) => {
    const u = x / JOINT.s - JOINT.r, v = JOINT.r - y / JOINT.s;
    const r = Math.hypot(u, v);
    let c = grain(STEEL, X, Y);
    c = mix(c, PALE, 0.55 * smooth(12.5, 16.5, r) * smooth(0.3, 0.7, fbm(X / 30, Y / 30, 43)));
    // slip slot: two holes joined
    const sd = Math.min(
      Math.hypot(u - 6.2, v) - 3.6, Math.hypot(u + 8.6, v) - 3.9,
      Math.max(Math.abs(u + 1.2) - 7.6, Math.abs(v) - 2.9));
    const wob = (fbm(X / 13, Y / 13, 47) - 0.5) * 4.5;
    c = rust(c, X, Y, 1.05 * (1 - smooth(8, 14, r + wob)));
    c = mix(c, [44, 36, 31], 1 - smooth(-0.3, 0.35, sd));
    c = mix(c, PALE, 0.75 * (1 - smooth(0.15, 0.7, Math.abs(sd - 0.75))) * smooth(0.5, -1.5, v));
    c = mix(c, DARK, 0.6 * (1 - smooth(0.1, 0.6, Math.abs(sd - 0.65))) * smooth(-0.5, 1.5, v));
    // shadow ring under the bolt head
    c = mix(c, DARK, 0.55 * (1 - smooth(0.2, 1.3, Math.abs(r - 7.4))));
    return c;
  });

  // jaw tops and chamfers: teeth, toothed hollow, rust between the jaws
  region(JAW.x, JAW.y, 260, 184, (X, Y, x, y) => {
    const u = x / JAW.s + JAW.u0, v = JAW.v0 - y / JAW.s, av = Math.abs(v);
    let c = grain(STEEL, X, Y);
    const d = av - innerV(u);                 // distance in from the biting edge
    c = mix(c, PALE, 0.65 * smooth(36, 52, u) * smooth(2.5, 5, d));
    const film = (1 - smooth(2, 8, d)) * (1 - 0.35 * smooth(36, 55, u));
    c = rust(c, X, Y, 0.95 * film);
    c = rust(c, X, Y, 0.8 * (1 - smooth(15, 26, u + (fbm(X / 10, Y / 10, 53) - 0.5) * 8)));
    // flat teeth at the tip
    if (u > 34.5 && u < 54 && d < 3.6) {
      const p = ((u - 34.5 + av * 0.25) / 2.5) % 1, k = 1 - smooth(2.6, 3.6, d);
      c = mix(c, [48, 39, 32], 0.7 * k * (1 - smooth(0.18, 0.34, Math.abs(p - 0.28))));
      c = mix(c, PALE, 0.55 * k * (1 - smooth(0.1, 0.26, Math.abs(p - 0.68))));
    }
    // coarser teeth round the pipe hollow
    if (u > 16.5 && u < 33.5 && d < 3.8) {
      const ang = Math.atan2(av + 3.5, u - 25);
      const p = (ang * 11 / 3.1 + 40) % 1, k = 1 - smooth(2.6, 3.8, d);
      c = mix(c, [46, 37, 31], 0.7 * k * (1 - smooth(0.16, 0.34, Math.abs(p - 0.28))));
      c = mix(c, [128, 116, 103], 0.45 * k * (1 - smooth(0.1, 0.27, Math.abs(p - 0.7))));
    }
    return c;
  });

  region(BOLT.x, BOLT.y, BOLT.w, BOLT.w, (X, Y, x, y) => {
    const r = Math.hypot(x - 26, y - 26) / 26;
    let c = grain(PALE, X, Y, 0.8);
    c = mix(c, STEEL, smooth(0.3, 0.75, r));
    c = rust(c, X, Y, 0.75 * smooth(0.55, 0.98, r + (fbm(X / 8, Y / 8, 59) - 0.5) * 0.45));
    return c;
  });
  region(DIM.x, DIM.y, DIM.w, DIM.w, (X, Y) => grain([44, 34, 31], X, Y, 1.4));

  region(0, WALL.y, TEX, WALL.h, (X, Y, x, y) => {
    let c = grain(STEEL, X, Y);
    c = rust(c, X, Y, 0.25 * smooth(8, 16, y));
    c = mix(c, PALE, 0.5 * (1 - smooth(0.5, 3, y)));
    return c;
  });
  region(0, TEETH.y, TEX, TEETH.h, (X, Y, x) => {
    const u = x / TEETH.s + JAW.u0;
    let c = rust(grain(STEEL, X, Y), X, Y, 0.55);
    if (u > 17) {
      const p = ((u - 34.5) / 2.5 + 40) % 1;
      c = mix(c, [50, 39, 31], 0.45 * (1 - smooth(0.18, 0.34, Math.abs(p - 0.28))));
      c = mix(c, PALE, 0.3 * (1 - smooth(0.1, 0.26, Math.abs(p - 0.68))));
    }
    return c;
  });

  // dipped grips. x: mm back from the dip line, y: round the grip (top at middle)
  for (const [x0, torn] of [[GRIP.a, true], [GRIP.b, false]]) {
    region(x0, GRIP.y, 256, GRIP.h, (X, Y, x, y) => {
      const s = x / GRIP.s, t = y / GRIP.h;
      let c = grain(RED, X, Y, 0.8);
      // grease: one soft even darkening along the inner side and towards the pivot
      const inner = smooth(-0.9, 0.75, Math.cos((t - (torn ? 0.75 : 0.25)) * Math.PI * 2));
      c = mix(c, GREASE, sat(0.64 * inner * (1 - 0.3 * smooth(45, 95, s)) + 0.4 * (1 - smooth(4, 68, s))));
      if (torn) {                              // thin, barely paler broken edge
        const edge = -49 - TEAR + tornAt(t);   // mm from the dip line
        c = mix(c, [140, 88, 79], 0.4 * smooth(edge - 2.4, edge - 0.6, s));
      }
      return c;
    });
  }
  g.putImageData(img, 0, 0);

  // stamps, pressed in: light lower lip, dark body
  const stamp = (text, u, v, px) => {
    const x = JOINT.x + (u + JOINT.r) * JOINT.s, y = JOINT.y + (JOINT.r - v) * JOINT.s;
    g.font = `bold ${px}px Arial, sans-serif`;
    g.textAlign = "center"; g.textBaseline = "middle";
    if ("letterSpacing" in g) g.letterSpacing = "1.5px";
    g.fillStyle = "rgba(158,152,140,0.75)"; g.fillText(text, x + 0.8, y + 1.4);
    g.fillStyle = "rgba(38,32,28,0.85)"; g.fillText(text, x, y);
  };
  stamp("FORGED", -0.5, -11.6, 15);
  stamp("No 8", 0, 11.6, 15);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* torn end of the dip: mm along the grip, by position round it (0..1) */
const TEAR = -108;                              // u where the dip gave way
const TORN = [4, -6, -1, -7.5, 2, 8, -4.5, 0.5];
function tornAt(t) {
  const k = ((t * 8) % 8 + 8) % 8, i = Math.floor(k), f = k - i;
  return TORN[i] * (1 - f) + TORN[(i + 1) % 8] * f;
}

/* ---------- geometry helpers ---------- */
const V = (u, y, v) => new THREE.Vector3(u / 1000, y / 1000, -v / 1000);
const UV = (x, y) => [x / TEX, 1 - y / TEX];

class Mesh3 {
  constructor() { this.p = []; this.n = []; this.t = []; }
  // a,b,c = {p, uv, n?}; out = a rough outward direction, fixes the winding
  tri(a, b, c, out) {
    const e1 = b.p.clone().sub(a.p), e2 = c.p.clone().sub(a.p), f = e1.cross(e2);
    if (f.lengthSq() < 1e-18) return;
    if (out && f.dot(out) < 0) { [b, c] = [c, b]; f.negate(); }
    f.normalize();
    for (const q of [a, b, c]) {
      this.p.push(q.p.x, q.p.y, q.p.z);
      const n = q.n || f; this.n.push(n.x, n.y, n.z);
      this.t.push(q.uv[0], q.uv[1]);
    }
  }
  quad(a, b, c, d, out) { this.tri(a, b, c, out); this.tri(a, c, d, out); }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    return g;
  }
}

// one jaw: chamfered plate, thinner towards the tip. side = 1 upper half, -1 lower
function jaw(m, side) {
  let pts = JAWPTS.map(([u, v, c], i) => ({ u, v: v * side, c, i }));
  if (side < 0) pts.reverse();                       // keep counter-clockwise
  const N = pts.length;
  const h = (u) => 6.8 - 2.3 * smooth(16, 56, u);
  const inset = pts.map((p, i) => {
    const a = pts[(i + N - 1) % N], b = pts[(i + 1) % N];
    const nrm = (p0, p1) => { const du = p1.u - p0.u, dv = p1.v - p0.v, l = Math.hypot(du, dv); return [-dv / l, du / l]; };
    const n1 = nrm(a, p), n2 = nrm(p, b);
    let x = n1[0] + n2[0], y = n1[1] + n2[1];
    const k = p.c / Math.max(0.6, 1 + n1[0] * n2[0] + n1[1] * n2[1]);
    return { u: p.u + x * k, v: p.v + y * k };
  });
  const top = (i) => {
    const q = inset[i];
    return { p: V(q.u, h(pts[i].u), q.v), uv: UV(JAW.x + (q.u - JAW.u0) * JAW.s, JAW.y + (JAW.v0 - q.v) * JAW.s) };
  };
  const sh = (i) => {
    const q = pts[i];
    return { p: V(q.u, h(q.u) - q.c * 0.85, q.v), uv: UV(JAW.x + (q.u - JAW.u0) * JAW.s, JAW.y + (JAW.v0 - q.v) * JAW.s) };
  };
  const up = new THREE.Vector3(0, 1, 0), down = new THREE.Vector3(0, -1, 0);
  const T = THREE.ShapeUtils.triangulateShape(inset.map((q) => new THREE.Vector2(q.u, q.v)), []);
  for (const [a, b, c] of T) m.tri(top(a), top(b), top(c), up);
  const low = (i) => {
    const q = pts[i];
    return { p: V(q.u, -h(q.u), q.v), uv: UV(JAW.x + (q.u - JAW.u0) * JAW.s, JAW.y + (JAW.v0 - q.v) * JAW.s) };
  };
  const B = THREE.ShapeUtils.triangulateShape(pts.map((q) => new THREE.Vector2(q.u, q.v)), []);
  for (const [a, b, c] of B) m.tri(low(a), low(b), low(c), down);
  let run = 0;
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N, a = pts[i], b = pts[j];
    const len = Math.hypot(b.u - a.u, b.v - a.v);
    const lo = Math.min(a.i, b.i), hi = Math.max(a.i, b.i);
    if (lo === 0 && hi === N - 1) continue;          // root, inside the joint
    const out = new THREE.Vector3(b.v - a.v, 0, b.u - a.u);
    m.quad(sh(i), sh(j), top(j), top(i), out.clone().normalize().add(up));
    const inner = hi <= 5;                           // biting faces
    const wuv = (q, y) => inner
      ? UV((q.u - JAW.u0) * TEETH.s, TEETH.y + 1 + (1 - (y + 6) / 12) * (TEETH.h - 2))
      : UV(2 + (run + (q === b ? len : 0)) * WALL.s, WALL.y + 1 + (1 - (y + 6) / 12) * (WALL.h - 2));
    const w = (q, y) => ({ p: V(q.u, y, q.v), uv: wuv(q, y) });
    m.quad(w(a, -h(a.u)), w(b, -h(b.u)), w(b, h(b.u) - b.c * 0.85), w(a, h(a.u) - a.c * 0.85), out);
    if (!inner) run += len;
  }
}

// swept oval / flat bar along a plan path. st = [{u, v, w, h, du}] (du: per-vertex shift along path)
function sweep(m, st, sides, phase, uvf, smoothN, caps = {}) {
  const rings = st.map((s, i) => {
    const a = st[Math.max(0, i - 1)], b = st[Math.min(st.length - 1, i + 1)];
    const tu = b.u - a.u, tv = b.v - a.v, l = Math.hypot(tu, tv), t = [tu / l, tv / l], n = [-t[1], t[0]];
    const ring = [];
    for (let k = 0; k <= sides; k++) {
      const f = phase + (k / sides) * Math.PI * 2, cs = Math.cos(f), sn = Math.sin(f);
      const d = s.torn ? tornAt(k / sides) : 0;
      const p = V(s.u + n[0] * cs * s.w + t[0] * d, sn * s.h, s.v + n[1] * cs * s.w + t[1] * d);
      const nr = V(n[0] * cs / s.w, sn / s.h, n[1] * cs / s.w).normalize();
      ring.push({ p, n: smoothN ? nr : null, uv: uvf(s, i, k / sides) });
    }
    return { ring, c: V(s.u, 0, s.v), t: V(t[0], 0, t[1]).normalize() };
  });
  for (let i = 0; i < rings.length - 1; i++)
    for (let k = 0; k < sides; k++) {
      const A = rings[i].ring, B = rings[i + 1].ring;
      const mid = A[k].p.clone().add(A[k + 1].p).add(B[k].p).add(B[k + 1].p).multiplyScalar(0.25);
      const out = mid.sub(rings[i].c.clone().add(rings[i + 1].c).multiplyScalar(0.5));
      m.quad(A[k], B[k], B[k + 1], A[k + 1], out);
    }
  const cap = (r, dir, uvc) => {
    const q = r.ring.slice(0, sides).map((a, k) => ({ p: a.p, uv: uvc(k) }));
    for (let k = 1; k < sides - 1; k++) m.tri(q[0], q[k], q[k + 1], dir);
  };
  if (caps.start) cap(rings[0], rings[0].t.clone().negate(), caps.start);
  if (caps.end) cap(rings[rings.length - 1], rings[rings.length - 1].t, caps.end);
  return rings;
}

export default function make() {
  const tex = paint();
  const steel = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0.35, name: "steel" });
  const dip = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.74, metalness: 0, name: "dipped grip" });

  const upper = new Mesh3(), lower = new Mesh3(), upGrip = new Mesh3(), loGrip = new Mesh3(), bolt = new Mesh3();
  const up = new THREE.Vector3(0, 1, 0), down = new THREE.Vector3(0, -1, 0);

  jaw(upper, 1);
  jaw(lower, -1);

  /* joint: the upper half's round boss, both laps in one */
  {
    const n = 12, H = 7.6, c = 1.7;
    const P = (k, r, y) => {
      const f = (k / n) * Math.PI * 2 + Math.PI / n;
      return [Math.cos(f) * 16.8 * r, y, Math.sin(f) * 16.8 * r];
    };
    const rim = (k, r, y, vv) => { const [u, yy, v] = P(k, r, y); return { p: V(u, yy, v), uv: UV(RIM.x + 2 + (k / n) * (RIM.w - 4), RIM.y + 1 + vv * (RIM.h - 2)) }; };
    const flat = (k, r, y) => { const [u, yy, v] = P(k, r, y); return { p: V(u, yy, v), uv: UV(JOINT.x + (u + JOINT.r) * JOINT.s, JOINT.y + (JOINT.r - v) * JOINT.s) }; };
    const R = 1 - c / 16.8;
    for (let k = 0; k < n; k++) {
      const out = V(Math.cos(((k + 1) / n) * Math.PI * 2), 0, Math.sin(((k + 1) / n) * Math.PI * 2)).normalize();
      const sm = (q, j) => { const f = (j / n) * Math.PI * 2 + Math.PI / n; q.n = V(Math.cos(f), 0, Math.sin(f)).normalize(); return q; };
      upper.quad(sm(rim(k, 1, -H + 1.2, 1), k), sm(rim(k + 1, 1, -H + 1.2, 1), k + 1), sm(rim(k + 1, 1, H - c, 0.12), k + 1), sm(rim(k, 1, H - c, 0.12), k), out);
      upper.quad(flat(k, 1, H - c), flat(k + 1, 1, H - c), flat(k + 1, R, H), flat(k, R, H), out.clone().add(up));
    }
    for (let k = 1; k < n - 1; k++) {
      upper.tri(flat(0, R, H), flat(k, R, H), flat(k + 1, R, H), up);
      upper.tri(flat(0, 1, -H + 1.2), flat(k, 1, -H + 1.2), flat(k + 1, 1, -H + 1.2), down);
    }
  }

  /* pivot bolt: a low domed head; the underside is peened flush */
  for (const s of [1]) {
    const n = 10, y0 = 7.6, y1 = 11.6;
    const P = (k, r, y) => {
      const f = (k / n) * Math.PI * 2;
      return { p: V(Math.cos(f) * r, y, Math.sin(f) * r), uv: UV(BOLT.x + 26 + Math.cos(f) * r / 7 * 25, BOLT.y + 26 - Math.sin(f) * r / 7 * 25) };
    };
    const dir = s > 0 ? up : down;
    for (let k = 0; k < n; k++) {
      const f = ((k + 0.5) / n) * Math.PI * 2;
      bolt.quad(P(k, 7, y0), P(k + 1, 7, y0), P(k + 1, 5.6, y1), P(k, 5.6, y1), V(Math.cos(f), 0, Math.sin(f)).normalize().add(dir.clone().multiplyScalar(0.3)));
    }
    for (let k = 1; k < n - 1; k++) bolt.tri(P(0, 5.6, y1), P(k, 5.6, y1), P(k + 1, 5.6, y1), dir);
  }

  /* handle necks: flat bars with eased edges */
  const neck = (m, side, x0) => {
    const st = [[-8, 6, 6.8, 7.6], [-32, 9.2, 6.3, 6.8], [-54, 15.6, 5.4, 5.8]].map(([u, v, w, h]) => ({ u, v: v * side, w, h }));
    const len = [0, 20, 43];
    sweep(m, st, 4, Math.PI / 4, (s, i, t) => UV(x0 + 1 + len[i] * BAR.s * 0.98, BAR.y + 1 + t * (BAR.h - 2)), false);
  };
  neck(upper, -1, BAR.neckA);
  neck(lower, 1, BAR.neckB);

  /* grips */
  const G = [ // u, v, half width, half height
    [-49, 14.2, 6.2, 7.2], [-60, 16.5, 7.7, 9.0], [-84, 18.6, 8.8, 10.2],
    [-113, 17.3, 8.6, 10.0], [-139.5, 13.4, 7.6, 9.0], [-146.5, 12, 4.4, 5.2],
  ];
  const guv = (x0) => (s, i, t) => UV(x0 + 1 + Math.min(254, Math.max(0, (-49 - s.u + (s.torn ? tornAt(t) : 0)) * GRIP.s)), GRIP.y + 1 + t * (GRIP.h - 2));
  const capuv = (x0, mm) => (k) => UV(x0 + 1 + mm * GRIP.s + Math.cos(k / 8 * Math.PI * 2) * 4, GRIP.y + 68 + Math.sin(k / 8 * Math.PI * 2) * 12);
  const DOWN = -Math.PI / 2;           // seam underneath, top at the middle of the strip

  // lower half keeps its whole grip
  sweep(loGrip, G.map(([u, v, w, h]) => ({ u, v, w, h })), 8, DOWN, guv(GRIP.b), true,
    { start: capuv(GRIP.b, 3), end: capuv(GRIP.b, 94) });

  // upper half's grip is torn off for its last third
  {
    const st = G.slice(0, 3).map(([u, v, w, h]) => ({ u, v: -v, w, h }));
    st.push({ u: TEAR, v: -17.8, w: 8.6, h: 10, torn: true });
    const rings = sweep(upGrip, st, 8, DOWN, guv(GRIP.a), true, { start: capuv(GRIP.a, 3) });
    const last = rings[rings.length - 1];
    // 2 mm wall, then a dim hollow round the steel
    const innerP = last.ring.map((a, k) => {
      const off = a.p.clone().sub(last.c);
      const along = last.t.clone().multiplyScalar(off.dot(last.t));
      const rad = off.clone().sub(along);
      return last.c.clone().add(along).add(rad.multiplyScalar(0.8));
    });
    const wall = (p, k, r) => ({ p, uv: UV(GRIP.a + 1 + (-49 - TEAR + tornAt(k / 8)) * GRIP.s - r, GRIP.y + 1 + (k / 8) * (GRIP.h - 2)) });
    const dim = (p, k) => ({ p, uv: UV(DIM.x + 26 + Math.cos(k / 8 * Math.PI * 2) * 22, DIM.y + 26 + Math.sin(k / 8 * Math.PI * 2) * 22) });
    for (let k = 0; k < 8; k++)
      upGrip.quad(wall(last.ring[k].p, k, 0), wall(last.ring[k + 1].p, k + 1, 0), wall(innerP[k + 1], k + 1, 3), wall(innerP[k], k, 3), last.t);
    // the dim hollow round the steel
    const floor = last.c.clone().addScaledVector(last.t, -0.016);
    for (let k = 0; k < 8; k++) upGrip.tri(dim(innerP[k], k), dim(innerP[k + 1], k + 1), { p: floor, uv: UV(DIM.x + 26, DIM.y + 26) }, last.t);
  }

  /* the bare steel handle left where the dip tore away */
  {
    const st = [[-100, 18.3, 4.2, 3.6], [-141, 13, 3.8, 3.1], [-146, 12, 2.2, 2.0]]
      .map(([u, v, w, h]) => ({ u, v: -v, w, h }));
    const len = [0, 41, 46];
    sweep(upper, st, 6, 0, (s, i, t) => UV(BAR.bare + 1 + len[i] * BAR.s * 0.97, BAR.y + 1 + t * (BAR.h - 2)), false,
      { end: (k) => UV(BAR.bare + 140 + Math.cos(k) * 6, 40 + Math.sin(k) * 6) });
  }

  /* open the halves about the pivot (handles go outwards with the jaws) */
  const parts = [
    ["upper_half", upper, steel, 1], ["lower_half", lower, steel, -1],
    ["upper_grip", upGrip, dip, 1], ["lower_grip", loGrip, dip, -1], ["pivot_bolt", bolt, steel, 1],
  ].map(([name, m, mat, side]) => {
    const g = m.geo();
    g.rotateY(side * OPEN);
    const mesh = new THREE.Mesh(g, mat);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  });

  /* settle it: lowest centre of weight over the ground */
  const pts = [];
  for (const m of parts) {
    const a = m.geometry.attributes.position;
    for (let i = 0; i < a.count; i++) pts.push(new THREE.Vector3().fromBufferAttribute(a, i));
  }
  const com = new THREE.Vector3(-0.030, 0, 0);
  const q = new THREE.Quaternion(), e = new THREE.Euler(), tmp = new THREE.Vector3();
  const height = (rx, rz) => {
    q.setFromEuler(e.set(rx, 0, rz));
    let low = Infinity;
    for (const p of pts) low = Math.min(low, tmp.copy(p).applyQuaternion(q).y);
    return tmp.copy(com).applyQuaternion(q).y - low;
  };
  let best = [0, 0], bh = height(0, 0);
  for (let step = 0.04; step > 0.0002; step *= 0.6)
    for (let moved = true, it = 0; moved && it < 60; it++) {
      moved = false;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
        const x = best[0] + dx * step, z = best[1] + dz * step;
        if (Math.abs(x) > 0.35 || Math.abs(z) > 0.2) continue;
        const h = height(x, z);
        if (h < bh - 1e-9) { bh = h; best = [x, z]; moved = true; }
      }
    }
  const settle = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(best[0], 0, best[1]));
  const turn = new THREE.Matrix4().makeRotationY(YAW).multiply(settle);
  const box = new THREE.Box3();
  for (const m of parts) { m.geometry.applyMatrix4(turn); m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox); }
  const c = box.getCenter(new THREE.Vector3());
  const group = new THREE.Group();
  group.name = "pliers";
  for (const m of parts) {
    m.geometry.translate(-c.x, -box.min.y, -c.z);
    m.geometry.computeBoundingBox(); m.geometry.computeBoundingSphere();
    group.add(m);
  }
  group.userData.settle = best.map((r) => +(r * 180 / Math.PI).toFixed(2));
  return group;
}
