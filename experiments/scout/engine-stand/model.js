// Engine stand: I-frame of square tube on four casters, leaning upright, rotating
// head with a square plate and finger arms (one lost, one caster twisted flat).
import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
const RAD = Math.PI / 180;
const TEX = 1024, PAD = 4;

// ---------------------------------------------------------------- layout numbers
const FRAME_Y0 = 0.11, FRAME_Y1 = 0.17;           // square tube of the base
const CROSS_Z = 0.39, CROSS_HALF = 0.36;
const LEAN = 10 * RAD;
const FOOT = V(0, FRAME_Y1, -0.235);              // foot of the upright
const UP = V(0, Math.cos(LEAN), -Math.sin(LEAN)); // along the upright
const UPF = V(0, Math.sin(LEAN), Math.cos(LEAN)); // out of its front face
const HEAD_Y = 0.705;
const PLATE_Z = -0.19;                            // front face of the head plate
const PLATE_H = 0.102;                            // half side of the plate

// ---------------------------------------------------------------- noise
function hash(x, y, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  return l(
    l(l(hash(xi, yi, zi), hash(xi + 1, yi, zi), u), l(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), u), v),
    l(l(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), u), l(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), u), v),
    w);
}
const nz = (p, s, o = 0) => noise(p.x * s + o, p.y * s + o * 1.7, p.z * s + o * 2.3);
const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];
const rgb = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];

const COL = {
  black: rgb(0x32322f), green: rgb(0x525c4a), steel: rgb(0x55534e), arm: rgb(0x605c55),
  bar: rgb(0x57554f), rubber: rgb(0x2b2a29), hub: rgb(0x6c6a64), dim: rgb(0x17150f),
  rust: rgb(0x4c3525), rust2: rgb(0x624633), oil: rgb(0x17110b),
};

// ---------------------------------------------------------------- welds (rust starts here)
const welds = [];
const weld = (a, b, reach, inner) => welds.push({ a, b, reach, inner, ab: b.clone().sub(a) });
for (const s of [-1, 1]) {                        // spine into the two cross bars
  const z = s * (CROSS_Z - 0.03);
  weld(V(-0.03, FRAME_Y1, z), V(0.03, FRAME_Y1, z), 0.06, true);
  for (const x of [-0.03, 0.03]) weld(V(x, FRAME_Y0, z), V(x, FRAME_Y1, z), 0.05, true);
}
{ // round the foot and the head of the upright
  const ring = (c, reach) => {
    const k = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => c.clone().addScaledVector(X, i * 0.036).addScaledVector(UPF, j * 0.036));
    for (let i = 0; i < 4; i++) weld(k[i], k[(i + 1) % 4], reach);
  };
  ring(FOOT.clone(), 0.082);
  ring(FOOT.clone().addScaledVector(UP, 0.483), 0.055);
}
for (const x of [-0.009, 0.009]) {                // gusset seams
  weld(V(x, FRAME_Y1, -0.405), V(x, FRAME_Y1, -0.27), 0.04);
  weld(V(x, FRAME_Y1, -0.272), V(x, 0.37, -0.307), 0.028);
}

function weldRust(p) {
  let best = 0;
  const t = new THREE.Vector3();
  for (const w of welds) {
    const k = clamp(t.copy(p).sub(w.a).dot(w.ab) / w.ab.lengthSq());
    t.copy(w.a).addScaledVector(w.ab, k);
    const dy = (p.y - t.y) * (p.y < t.y ? 0.75 : 1);   // runs a little downward
    const d = Math.hypot(p.x - t.x, dy, p.z - t.z);
    const ragged = d + (nz(p, 60, 3) - 0.5) * w.reach * 0.75 + (nz(p, 170, 9) - 0.5) * w.reach * 0.55 + (nz(p, 390, 4) - 0.5) * w.reach * 0.3;
    let r = 1 - smooth(w.reach * 0.2, w.reach * 1.05, ragged);
    // joint rust dies out before the far face of the cross bar, leaving no spots there
    if (w.inner) r *= 1 - smooth(CROSS_Z - 0.005, CROSS_Z + 0.022, Math.abs(p.z));
    best = Math.max(best, r);
  }
  return best;
}

function rustColour(p) {
  let c = mix(COL.rust, COL.rust2, smooth(0.3, 0.75, nz(p, 38, 21)));
  const pit = nz(p, 420, 5);
  if (pit > 0.66) c = mix(c, [40, 26, 18], (pit - 0.66) * 1.5);
  return c;
}

// ---------------------------------------------------------------- atlas
const patches = [];
function patch(w, h, pos, kind, deco) {
  const p = { mw: w, mh: h, pos, kind, deco };
  patches.push(p);
  return p;
}
// shelf packing at the highest texel density that fits the one texture
function pack() {
  for (let dens = 1200; dens > 200; dens -= 10) {
    for (const p of patches) { p.w = Math.max(8, Math.ceil(p.mw * dens)); p.h = Math.max(8, Math.ceil(p.mh * dens)); }
    const shelves = [];
    let top = 0, ok = true;
    for (const p of [...patches].sort((a, b) => b.h - a.h || b.w - a.w)) {
      const w = p.w + PAD * 2, h = p.h + PAD * 2;
      let row = shelves.find((r) => r.x + w <= TEX && h <= r.h);
      if (!row) {
        if (w > TEX || top + h > TEX) { ok = false; break; }
        row = { x: 0, y: top, h };
        shelves.push(row);
        top += h;
      }
      p.x = row.x + PAD; p.y = row.y + PAD; row.x += w;
    }
    if (ok) return;
  }
}

function shade(patchRef, s, t) {
  const p = patchRef.pos(s, t);
  const kind = patchRef.kind;
  let c = COL[kind] || COL.black;
  const um = (s - 0.5) * patchRef.mw, vm = (t - 0.5) * patchRef.mh;
  // slow unevenness for every material
  const tone = 1 + (nz(p, 7, 40) - 0.5) * 0.11 + (nz(p, 45, 77) - 0.5) * 0.035;
  c = [c[0] * tone, c[1] * tone, c[2] * tone];

  if (kind === "black") {
    const r = weldRust(p);
    if (r > 0) c = mix(c, rustColour(p), clamp(r * 1.2) * 0.95);
  } else if (kind === "green") {
    c = mix(c, [112, 116, 98], smooth(0.42, 0.8, nz(p, 14, 12)) * 0.22); // fade
  } else if (kind === "arm") {
    const n = nz(p, 30, 8) * 0.6 + nz(p, 90, 15) * 0.3 + nz(p, 220, 2) * 0.1;
    const root = 1 - smooth(0.05, 0.17, Math.hypot(p.x, p.y - HEAD_Y));
    const film = smooth(0.3, 0.6, n + root * 0.2);
    c = mix(c, rustColour(p), film * 0.9);
  } else if (kind === "steel" || kind === "bar") {
    const w = weldRust(p);
    if (w > 0) c = mix(c, rustColour(p), w * 0.6);
  }
  if (patchRef.deco) c = patchRef.deco(c, um, vm, p, s, t);
  // fine grain
  const g = 1 + (noise(p.x * 520, p.y * 520, p.z * 520) - 0.5) * 0.11;
  return [c[0] * g, c[1] * g, c[2] * g];
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d");
  g.fillStyle = "#343431";
  g.fillRect(0, 0, TEX, TEX);
  const img = g.getImageData(0, 0, TEX, TEX);
  for (const p of patches) {
    for (let j = -PAD; j < p.h + PAD; j++) for (let i = -PAD; i < p.w + PAD; i++) {
      const px = p.x + i, py = p.y + j;
      if (px < 0 || py < 0 || px >= TEX || py >= TEX) continue;
      const s = clamp((i + 0.5) / p.w), t = clamp(1 - (j + 0.5) / p.h);
      const c = shade(p, s, t), k = (py * TEX + px) * 4;
      img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2]; img.data[k + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// painted soft edge: a light line on the arris, a shade just inside it
const bevel = (w = 0.004, k = 1) => (c, um, vm, p, s, t) => {
  const e = (v, m) => Math.min(v, 1 - v) * m;
  return (mw, mh) => {
    const d = Math.min(e(s, mw), e(t, mh));
    const l = 1 + (1 - smooth(0, w, d)) * 0.22 * k - smooth(0, w, d) * (1 - smooth(w, w * 2.5, d)) * 0.07 * k;
    return [c[0] * l, c[1] * l, c[2] * l];
  };
};
function withBevel(extra, w, k) {
  return (ref) => (c, um, vm, p, s, t) => {
    if (extra) c = extra(c, um, vm, p, s, t);
    return bevel(w, k)(c, um, vm, p, s, t)(ref.mw, ref.mh);
  };
}

// ---------------------------------------------------------------- geometry builder
class Mesh {
  constructor(name) { this.name = name; this.P = []; this.N = []; this.U = []; }
  vert(p, n, ref, st) { this.P.push(p); this.N.push(n); this.U.push([ref, st]); }
  tri(a, b, c, ref, sa, sb, sc, na, nb, nc) {
    const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    this.vert(a, na || n, ref, sa); this.vert(b, nb || n, ref, sb); this.vert(c, nc || n, ref, sc);
  }
  // flat quad given CCW from outside, with its own patch
  quad(a, b, c, d, kind, deco, k = 1, bw = 0.004) {
    const u = b.clone().sub(a), W = u.length(); u.normalize();
    const n = b.clone().sub(a).cross(d.clone().sub(a)).normalize();
    const v = n.clone().cross(u);
    const loc = [a, b, c, d].map((q) => { const r = q.clone().sub(a); return [r.dot(u), r.dot(v)]; });
    const xs = loc.map((l) => l[0]), ys = loc.map((l) => l[1]);
    const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
    const ref = patch(w, h, (s, t) => a.clone().addScaledVector(u, x0 + s * w).addScaledVector(v, y0 + t * h), kind);
    ref.deco = withBevel(deco, bw, k)(ref);
    const st = loc.map((l) => [(l[0] - x0) / w, (l[1] - y0) / h]);
    this.tri(a, b, c, ref, st[0], st[1], st[2]);
    this.tri(a, c, d, ref, st[0], st[2], st[3]);
  }
  // oriented box; skip = faces left out, opt = {face: {kind, deco}}
  box(C, ax, ay, az, hx, hy, hz, kind, skip = "", opt = {}) {
    const P = (i, j, k) => C.clone().addScaledVector(ax, i * hx).addScaledVector(ay, j * hy).addScaledVector(az, k * hz);
    const F = {
      px: [P(1, -1, 1), P(1, -1, -1), P(1, 1, -1), P(1, 1, 1)],
      nx: [P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1)],
      py: [P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1)],
      ny: [P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1)],
      pz: [P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1)],
      nz: [P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1)],
    };
    for (const k in F) {
      if (skip.includes(k)) continue;
      const o = opt[k] || {};
      this.quad(...F[k], o.kind || kind, o.deco);
    }
  }
  // round bar from O along A; caps: "0" start, "1" end
  cyl(O, A, r, len, sides, kind, caps = "01", opt = {}) {
    const e1 = opt.e1 ? opt.e1.clone() : (Math.abs(A.y) > 0.9 ? X.clone() : Y.clone().cross(A).normalize());
    e1.addScaledVector(A, -e1.dot(A)).normalize();
    const e2 = A.clone().cross(e1);
    const ph = opt.phase || 0;
    const dir = (i) => { const a = (i / sides) * Math.PI * 2 + ph; return e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a)); };
    const at = (d, l) => O.clone().addScaledVector(A, l).addScaledVector(d, r);
    const side = patch(2 * Math.PI * r, len, (s, t) => {
      const a = s * Math.PI * 2 + ph;
      return at(e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a)), t * len);
    }, opt.sideKind || kind, opt.side);
    for (let i = 0; i < sides; i++) {
      const d0 = dir(i), d1 = dir(i + 1), s0 = i / sides, s1 = (i + 1) / sides;
      const a = at(d0, 0), b = at(d1, 0), c = at(d1, len), d = at(d0, len);
      this.tri(a, b, c, side, [s0, 0], [s1, 0], [s1, 1], d0, d1, d1);
      this.tri(a, c, d, side, [s0, 0], [s1, 1], [s0, 1], d0, d1, d0);
    }
    for (const end of caps) {
      const l = end === "1" ? len : 0, C = O.clone().addScaledVector(A, l);
      const n = A.clone().multiplyScalar(end === "1" ? 1 : -1);
      const ref = patch(2 * r, 2 * r, (s, t) => C.clone().addScaledVector(e1, (s - 0.5) * 2 * r).addScaledVector(e2, (t - 0.5) * 2 * r), kind, opt["cap" + end]);
      const st = (i) => { const a = (i / sides) * Math.PI * 2 + ph; return [0.5 + Math.cos(a) / 2, 0.5 + Math.sin(a) / 2]; };
      for (let i = 1; i < sides - 1; i++) {
        const j = end === "1" ? i : i + 1, k = end === "1" ? i + 1 : i;
        this.tri(at(dir(0), l), at(dir(j), l), at(dir(k), l), ref, st(0), st(j), st(k), n, n, n);
      }
    }
  }
  build(mat) {
    const g = new THREE.BufferGeometry();
    const uv = [];
    for (const [ref, st] of this.U) uv.push((ref.x + st[0] * ref.w) / TEX, 1 - (ref.y + (1 - st[1]) * ref.h) / TEX);
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.P.flatMap((p) => [p.x, p.y, p.z]), 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.N.flatMap((p) => [p.x, p.y, p.z]), 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.Mesh(g, mat);
    m.name = this.name;
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

// a dot or ring painted in patch metres
const disc = (cx, cy, r, col, soft = 0.0015) => (c, um, vm) => mix(c, col, 1 - smooth(r - soft, r + soft, Math.hypot(um - cx, vm - cy)));
const chain = (...fs) => (c, ...a) => fs.reduce((acc, f) => f(acc, ...a), c);
// a hex bolt head with a lit top and a shaded foot
const bolt = (cx, cy, r) => (c, um, vm) => {
  const dx = um - cx, dy = vm - cy, d = Math.hypot(dx, dy);
  c = mix(c, [18, 14, 10], (1 - smooth(r * 1.1, r * 1.7, Math.hypot(dx, dy + r * 0.35))) * 0.6);
  const a = Math.atan2(dy, dx), hexR = r * 0.866 / Math.cos(((a % (Math.PI / 3)) + Math.PI / 3) % (Math.PI / 3) - Math.PI / 6);
  const inside = 1 - smooth(hexR - 0.001, hexR + 0.001, d);
  const light = 1 + (dy / r) * 0.35;
  return mix(c, [100 * light, 93 * light, 82 * light], inside);
};

export default function make() {
  patches.length = 0;
  const meshes = [];
  const M = (name) => { const m = new Mesh(name); meshes.push(m); return m; };

  // ------------------------------------------------------------ frame
  const frame = M("frame");
  const hy = (FRAME_Y1 - FRAME_Y0) / 2, cy = FRAME_Y0 + hy;
  // open tube ends: thin wall, dim inside
  const tubeEnd = (c, um, vm) => {
    const d = Math.max(Math.abs(um), Math.abs(vm));
    c = mix(c, [78, 70, 60], (1 - smooth(0.028, 0.0295, d)) * 0.8);
    return mix(c, COL.dim, 1 - smooth(0.0235, 0.025, d));
  };
  for (const s of [-1, 1]) {
    frame.box(V(0, cy, s * CROSS_Z), X, Y, Z, CROSS_HALF, hy, 0.03, "black", "",
      { px: { deco: tubeEnd }, nx: { deco: tubeEnd } });
  }
  frame.box(V(0, cy, 0), X, Y, Z, 0.03, hy, CROSS_Z - 0.03, "black", "pz nz");

  // upright, with the oil film down its front face
  const upLen = 0.505;
  const oil = (c, um, vm, p) => {
    const h = p.clone().sub(FOOT).dot(UP) / upLen;            // 0 foot, 1 head
    // runs from under the head, narrowing and thinning as it goes down
    const reach = 0.22 + (nz(p, 30, 61) - 0.5) * 0.12;
    const down = smooth(reach - 0.12, reach + 0.16, h);
    const half = 0.012 + down * 0.02 + (nz(p, 24, 8) - 0.5) * 0.006;
    const across = 1 - smooth(half - 0.011, half + 0.008, Math.abs(um - 0.003));
    const f = down * across + smooth(0.78, 0.98, h) * 0.6;
    return mix(c, mix([32, 22, 10], COL.oil, smooth(0.25, 0.7, f)), clamp(f * 1.15) * 0.95);
  };
  const upC = FOOT.clone().addScaledVector(UP, upLen / 2 - 0.005);
  frame.box(upC, X, UP, UPF, 0.035, upLen / 2 + 0.005, 0.035, "black", "py ny", { pz: { deco: oil } });

  // gusset behind the upright (a thick plate, seen in side view as a triangle)
  {
    const A = [-0.41, FRAME_Y1], B = [-0.27, FRAME_Y1], C = [-0.307, 0.375], t = 0.008;
    const q = (x, p) => V(x, p[1], p[0]);
    for (const s of [-1, 1]) {
      const [a, b, c] = s > 0 ? [q(t, B), q(t, A), q(t, C)] : [q(-t, A), q(-t, B), q(-t, C)];
      const ref = patch(0.14, 0.205, (u, v) => V(s * t, FRAME_Y1 + v * 0.205, -0.41 + u * 0.14), "black");
      const st = (p) => [(p.z + 0.41) / 0.14, (p.y - FRAME_Y1) / 0.205];
      frame.tri(a, b, c, ref, st(a), st(b), st(c));
    }
    frame.quad(q(t, A), q(-t, A), q(-t, C), q(t, C), "black");
  }

  // fixed collar of the head
  const collarZ0 = -0.39, collarLen = 0.165;
  frame.cyl(V(0, HEAD_Y, collarZ0), Z, 0.062, collarLen, 14, "black", "01", {
    e1: X, phase: Math.PI / 14,
    side: (c, um, vm, p) => {
      // weld bead where the upright meets it, and two turned seams near the ends
      const under = (1 - smooth(0.05, 0.075, Math.hypot(p.x, p.y - (HEAD_Y - 0.062)))) * (0.7 + nz(p, 120, 6) * 0.5);
      c = mix(c, rustColour(p), clamp(under));
      for (const e of [-0.063, 0.063]) {
        const d = vm - e;
        c = mix(c, [14, 13, 12], (1 - smooth(0.0015, 0.003, Math.abs(d))) * 0.7);
        c = mix(c, [98, 96, 90], (1 - smooth(0.001, 0.0025, Math.abs(d - 0.0045))) * 0.45);
      }
      return c;
    },
    cap1: (c, um, vm) => mix(c, [100, 97, 90], (1 - smooth(0.002, 0.004, Math.abs(Math.hypot(um, vm) - 0.056))) * 0.5),
  });

  // ------------------------------------------------------------ rotating head
  const head = M("head");
  // boss between collar and plate
  head.cyl(V(0, HEAD_Y, collarZ0 + collarLen), Z, 0.04, PLATE_Z - 0.018 - (collarZ0 + collarLen), 10, "steel", "", { e1: X });
  // tail of the shaft, carrying the handle
  head.cyl(V(0, HEAD_Y, collarZ0 - 0.07), Z, 0.038, 0.07, 10, "black", "0", {
    e1: X,
    cap0: chain(disc(0, 0, 0.022, [20, 18, 15]), bolt(0, 0, 0.012)),
  });

  // square plate, its front pierced by the empty slot of the lost arm
  const ARM = [52, 137, 226, 315];
  const dirA = (a) => V(Math.cos(a * RAD), Math.sin(a * RAD), 0);
  const P2 = (x, y, z = PLATE_Z) => V(x, HEAD_Y + y, z);
  const slotPts = (a, r0, r1, w) => {
    const d = dirA(a), n = V(-d.y, d.x, 0);
    const q = (r, o) => [d.x * r + n.x * o, d.y * r + n.y * o];
    return [q(r0, 0), q(r0 + w * 0.7, -w), q(r1 - w * 0.7, -w), q(r1, 0), q(r1 - w * 0.7, w), q(r0 + w * 0.7, w)];
  };
  const LOST = 315;
  const segDist = (x, y, a, r0, r1) => {
    const d = dirA(a), k = Math.max(r0, Math.min(r1, x * d.x + y * d.y));
    return Math.hypot(x - d.x * k, y - d.y * k);
  };
  const plateFace = (c, um, vm, p) => {
    const x = p.x, y = p.y - HEAD_Y;
    for (const a of ARM) {
      if (a === LOST) continue;
      // grease shadow and a little rust bleeding from under each arm
      const d = segDist(x, y, a, 0.045, 0.16) - 0.024 + (nz(p, 80, 30) - 0.5) * 0.016;
      c = mix(c, rustColour(p), (1 - smooth(-0.002, 0.012, d)) * 0.55);
    }
    // where the lost arm sat: paint never faded there, a thin rusty rim
    const d = segDist(x, y, LOST, 0.04, 0.155) - 0.025 + (nz(p, 150, 31) - 0.5) * 0.004;
    c = mix(c, [52, 68, 48], (1 - smooth(-0.002, 0.002, d)) * 0.85);
    c = mix(c, rustColour(p), (1 - smooth(0.001, 0.007, Math.abs(d))) * 0.55 * smooth(0.3, 0.6, nz(p, 45, 17)));
    // bare rubbed steel round the slot
    const s = segDist(x, y, LOST, 0.062, 0.11);
    c = mix(c, [92, 90, 78], (1 - smooth(0.012, 0.019, s)) * 0.7);
    // hub bolts in the middle
    c = disc(0, 0, 0.024, [52, 56, 46])(c, x, y);
    c = bolt(0, 0, 0.014)(c, x, y);
    return c;
  };
  {
    const sq = [[-PLATE_H, -PLATE_H], [PLATE_H, -PLATE_H], [PLATE_H, PLATE_H], [-PLATE_H, PLATE_H]];
    const hole = slotPts(LOST, 0.046, 0.126, 0.0145);
    const ref = patch(PLATE_H * 2, PLATE_H * 2, (s, t) => P2((s - 0.5) * 2 * PLATE_H, (t - 0.5) * 2 * PLATE_H), "green");
    ref.deco = withBevel(plateFace, 0.005, 1)(ref);
    const st = (q) => [q[0] / (2 * PLATE_H) + 0.5, q[1] / (2 * PLATE_H) + 0.5];
    const all = [...sq, ...hole];
    const faces = THREE.ShapeUtils.triangulateShape(sq.map((q) => new THREE.Vector2(...q)), [hole.map((q) => new THREE.Vector2(...q))]);
    for (const f of faces) {
      let [a, b, c] = f.map((i) => all[i]);
      if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0) [b, c] = [c, b];
      head.tri(P2(...a), P2(...b), P2(...c), ref, st(a), st(b), st(c));
    }
    // slot walls and floor
    const zf = PLATE_Z, zb = PLATE_Z - 0.013;
    const wall = patch(0.17, 0.013, (s, t) => P2(0.06, -0.06, zb + t * 0.013), "dim",
      (c, um, vm, p, s, t) => mix(c, [50, 46, 38], smooth(0.3, 1, t)));
    for (let i = 0; i < hole.length; i++) {
      const a = hole[i], b = hole[(i + 1) % hole.length];
      const s0 = i / 6, s1 = (i + 1) / 6;
      // hole runs one way round; wind each wall to face into the slot
      const A = P2(a[0], a[1], zf), B = P2(b[0], b[1], zf), C = P2(b[0], b[1], zb), D = P2(a[0], a[1], zb);
      const mid = slotPts(LOST, 0.046, 0.126, 0.0145).reduce((m, q) => [m[0] + q[0] / 6, m[1] + q[1] / 6], [0, 0]);
      const n = B.clone().sub(A).cross(C.clone().sub(A));
      const toMid = P2(mid[0], mid[1], zf).sub(A);
      if (n.dot(toMid) > 0) {
        head.tri(A, B, C, wall, [s0, 1], [s1, 1], [s1, 0]); head.tri(A, C, D, wall, [s0, 1], [s1, 0], [s0, 0]);
      } else {
        head.tri(A, C, B, wall, [s0, 1], [s1, 0], [s1, 1]); head.tri(A, D, C, wall, [s0, 1], [s0, 0], [s1, 0]);
      }
    }
    const floor = patch(0.02, 0.02, () => P2(0.06, -0.06, zb), "dim");
    const h = hole.map((q) => P2(q[0], q[1], zb));
    const up = (a, b, c) => {
      const n = b.clone().sub(a).cross(c.clone().sub(a));
      if (n.z > 0) head.tri(a, b, c, floor, [0, 0], [1, 0], [1, 1]); else head.tri(a, c, b, floor, [0, 0], [1, 1], [1, 0]);
    };
    up(h[0], h[1], h[5]); up(h[1], h[2], h[4]); up(h[1], h[4], h[5]); up(h[2], h[3], h[4]);

    // plate edges and back
    const zk = PLATE_Z - 0.018;
    for (let i = 0; i < 4; i++) {
      const a = sq[i], b = sq[(i + 1) % 4];
      head.quad(P2(a[0], a[1], zk), P2(b[0], b[1], zk), P2(b[0], b[1], PLATE_Z), P2(a[0], a[1], PLATE_Z), "green");
    }
    head.quad(P2(PLATE_H, -PLATE_H, zk), P2(-PLATE_H, -PLATE_H, zk), P2(-PLATE_H, PLATE_H, zk), P2(PLATE_H, PLATE_H, zk), "green",
      (c, um, vm, p) => {
        const d = Math.hypot(um, vm) - 0.042 + (nz(p, 90, 2) - 0.5) * 0.02;
        return mix(c, rustColour(p), (1 - smooth(0, 0.024, d)) * 0.9);
      });
  }

  // ------------------------------------------------------------ finger arms
  ARM.filter((a) => a !== LOST).forEach((a, i) => {
    const arm = M("arm_" + (i + 1));
    const d = dirA(a), n = V(-d.y, d.x, 0);
    const r0 = 0.04, r1 = 0.17, t = 0.017;
    const mid = P2(d.x * (r0 + r1) / 2, d.y * (r0 + r1) / 2, PLATE_Z + t / 2);
    // bolt through the plate slot, and the slot's far end showing past it
    const face = chain(
      (c, um, vm) => mix(c, [20, 16, 12], 1 - smooth(0.0065, 0.008, Math.hypot(Math.max(0, Math.abs(um - 0.004) - 0.022), vm))),
      bolt(-0.019, 0, 0.015));
    arm.box(mid, d, n, Z, (r1 - r0) / 2, 0.022, t / 2, "arm", "px", { pz: { deco: face } });
    const tip = P2(d.x * r1, d.y * r1, PLATE_Z);
    arm.cyl(tip, Z, 0.027, 0.088, 10, "arm", "01", {
      e1: d,
      side: (c, um, vm, p) => {
        const g = 1 - smooth(0.0015, 0.0035, Math.abs(vm - 0.024));
        return mix(c, [20, 14, 10], g * 0.7);
      },
      cap1: (c, um, vm, p) => {
        const r = Math.hypot(um, vm);
        c = mix(c, [110, 102, 90], (1 - smooth(0.002, 0.004, Math.abs(r - 0.017))) * 0.6);
        return mix(c, COL.dim, 1 - smooth(0.012, 0.0135, r));
      },
    });
  });

  // ------------------------------------------------------------ handle bar
  const handle = M("handle");
  {
    const A = V(Math.cos(17 * RAD), Math.sin(17 * RAD), 0), L = 0.54;
    const O = V(0, HEAD_Y, collarZ0 - 0.037).addScaledVector(A, -L * 0.56);
    handle.cyl(O, A, 0.0125, L, 6, "bar", "01", {
      side: (c, um, vm, p) => {
        const far = Math.abs(vm);                                    // hand-rubbed ends
        c = mix(c, [128, 124, 115], smooth(0.15, 0.21, far) * 0.55);
        const mid = 1 - smooth(0.02, 0.09, Math.abs(Math.hypot(p.x, p.y - HEAD_Y) - 0.03));
        return mix(c, rustColour(p), mid * 0.65);
      },
    });
  }

  // ------------------------------------------------------------ casters
  const R = 0.045, HW = 0.017;
  const rim = (c, um, vm, p) => {
    const r = Math.hypot(um, vm);
    c = mix(c, [16, 15, 14], (1 - smooth(0.0015, 0.0035, Math.abs(r - 0.033))) * 0.8);
    c = mix(c, [72, 70, 66], (1 - smooth(0.001, 0.003, Math.abs(r - 0.038))) * 0.6);
    c = disc(0, 0, 0.022, COL.hub)(c, um, vm);
    c = mix(c, [40, 36, 30], (1 - smooth(0.0015, 0.0035, Math.abs(r - 0.022))) * 0.8);
    return bolt(0, 0, 0.0095)(c, um, vm);
  };
  const tread = (c, um, vm) => mix(c, [70, 68, 64], (1 - smooth(0.004, 0.012, Math.abs(vm))) * 0.35);
  const wheel = (m, C, axis) => {
    m.cyl(C.clone().addScaledVector(axis, -HW), axis, R, HW * 2, 12, "rubber", "01",
      { e1: Math.abs(axis.y) > 0.9 ? X : axis.clone().cross(Y).normalize(), cap0: rim, cap1: rim, side: tread });
  };
  const mount = (m, cx, cz) => m.box(V(cx, FRAME_Y0 - 0.005, cz), X, Y, Z, 0.042, 0.005, 0.029, "steel", "py");
  const fork = (m, cx, cz, ang) => {
    const f = V(Math.sin(ang * RAD), 0, Math.cos(ang * RAD)), side = V(f.z, 0, -f.x);
    const C = V(cx, R, cz).addScaledVector(f, 0.02);
    wheel(m, C, side);
    for (const s of [-1, 1]) {
      const at = (u, y, th) => V(cx, y, cz).addScaledVector(f, u).addScaledVector(side, s * (HW + 0.0035) + th * 0.0035);
      const top = FRAME_Y0 - 0.009, low = R - 0.014;
      const k = (th) => [at(-0.028, top, th), at(0.006, low, th), at(0.035, low, th), at(0.03, top, th)];
      const o = k(1), i = k(-1);
      const pin = (c, um, vm, p) => {
        const w = p.clone().sub(C);
        return bolt(0, 0, 0.009)(c, w.dot(f), w.y);
      };
      m.quad(o[0], o[1], o[2], o[3], "steel", s > 0 ? pin : null);
      m.quad(i[3], i[2], i[1], i[0], "steel", s < 0 ? pin : null);
      m.quad(i[0], i[1], o[1], o[0], "steel");
      m.quad(i[1], i[2], o[2], o[1], "steel");
      m.quad(i[2], i[3], o[3], o[2], "steel");
    }
  };
  const CX = 0.322;
  [["caster_front_right", CX, CROSS_Z, 28], ["caster_rear_right", CX, -CROSS_Z, 112], ["caster_rear_left", -CX, -CROSS_Z, -68]]
    .forEach(([name, x, z, a]) => { const m = M(name); mount(m, x, z); fork(m, x, z, a); });

  // the twisted one: fork bent out, wheel folded down flat on the floor
  {
    const m = M("caster_front_left");
    mount(m, -CX, CROSS_Z);
    const C = V(-CX - 0.062, HW, CROSS_Z + 0.022);
    wheel(m, C, Y);
    const side = V(C.z - CROSS_Z, 0, -(C.x + CX)).normalize();
    const elbow = V(-CX - 0.028, 0.082, CROSS_Z + 0.01);
    // the bent fork leg, two flat bars with a kink
    const strip = (a, b, w, th) => {
      const d = b.clone().sub(a), L = d.length(); d.normalize();
      const n = d.clone().cross(side).normalize();
      m.box(a.clone().add(b).multiplyScalar(0.5), d, side, n, L / 2, w, th, "steel");
    };
    strip(V(-CX + 0.012, FRAME_Y0 - 0.008, CROSS_Z - 0.004), elbow, 0.026, 0.006);
    strip(elbow, V(C.x, HW * 2 + 0.004, C.z), 0.02, 0.006);
  }

  pack();
  const mat = new THREE.MeshStandardMaterial({ map: paint(), roughness: 0.68, metalness: 0.22 });
  const body = new THREE.Group();
  for (const m of meshes) body.add(m.build(mat));
  body.rotation.y = 15 * RAD;
  body.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(body, true);
  body.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
  const root = new THREE.Group();
  root.name = "engine_stand";
  root.add(body);
  return root;
}
