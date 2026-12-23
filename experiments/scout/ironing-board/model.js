import * as THREE from "three";

// A folded-out ironing board fallen on its side.
// Built standing (x length, y up, z width), painted in that space, then tipped over.

const TEX = 1024;
const H = 0.6;                 // top of the pad above the floor, standing
const YU = H - 0.044;          // underside of the board
const NOSE = 0.625, TAIL = -0.625;

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const mix = (c, d, t) => [lerp(c[0], d[0], t), lerp(c[1], d[1], t), lerp(c[2], d[2], t)];
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

function hash(x, y, z) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const n = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return lerp(
    lerp(lerp(n(0, 0, 0), n(1, 0, 0), u), lerp(n(0, 1, 0), n(1, 1, 0), u), v),
    lerp(lerp(n(0, 0, 1), n(1, 0, 1), u), lerp(n(0, 1, 1), n(1, 1, 1), u), v), w);
}
const fbm = (p, s, o = 0) =>
  noise(p.x * s + o, p.y * s + o, p.z * s + o) * 0.6 +
  noise(p.x * s * 2.7 + o, p.y * s * 2.7, p.z * s * 2.7) * 0.28 +
  noise(p.x * s * 7 + o, p.y * s * 7, p.z * s * 7) * 0.12;

// fine grain plus slow unevenness, for every plain area
const aged = (c, p, grain = 0.07) =>
  mul(c, 1 + (noise(p.x * 420, p.y * 420, p.z * 420) - 0.5) * grain * 2
         + (fbm(p, 9, 3) - 0.5) * 0.22);

/* ---------------- paint ---------------- */

const BLUE = [105, 128, 147], CREAM = [198, 189, 161], FOAM = [204, 170, 78];

function stripes(s) {
  // ticking: broad blue, a cream band, a thin blue line, a cream band
  const P = 0.062;
  const t = (((s + 0.012) % P) + P) % P;
  const edge = (a, b) => smooth(a - 0.0012, a + 0.0012, t) - smooth(b - 0.0012, b + 0.0012, t);
  return mix(BLUE, CREAM, clamp(edge(0.033, 0.045) + edge(0.050, 0.060)));
}

function cloth(p) {
  const drop = Math.max(0, H - p.y);
  const s = p.z * (1 + drop * 6);          // stripes run on over the edge
  let c = stripes(s);
  // weave
  const weave = (noise(p.x * 650, p.y * 300, s * 130) - 0.5) * 0.09 +
                (noise(p.x * 130, p.y * 300, s * 650) - 0.5) * 0.07;
  return mul(aged(c, p, 0.035), 1 + weave);
}

function scorch(c, p) {
  if (p.y < H - 0.03) return c;
  const cx = -0.05, cz = -0.008, an = -0.2;
  const dx = p.x - cx, dz = p.z - cz;
  const a = dx * Math.cos(an) + dz * Math.sin(an);
  const b = -dx * Math.sin(an) + dz * Math.cos(an);
  const front = clamp((a + 0.04) / 0.20);
  const w = 0.069 * (1 - Math.pow(front, 1.8));
  let d = Math.max((Math.abs(b) - w) * 0.9, -0.13 - a, a - 0.17);
  d = Math.max(d, (-a - 0.13) + (Math.abs(b) - 0.069) + 0.022);      // rounded heel corners
  d += (fbm(p, 55, 11) - 0.5) * 0.011;
  // tan halo, then the burn, hottest round the rim of the sole plate
  c = mix(c, [146, 112, 68], (1 - smooth(-0.004, 0.034, d)) * 0.5);
  const inside = 1 - smooth(-0.007, 0.005, d);
  const rim = smooth(-0.036, -0.008, d);
  const mott = fbm(p, 34, 5);
  const burn = mix([128, 87, 49], [66, 42, 27], clamp(rim * 0.85 + (mott - 0.5) * 1.3));
  c = mix(c, mul(burn, 1 + (noise(p.x * 520, p.y * 520, p.z * 520) - 0.5) * 0.2),
          inside * clamp(0.7 + rim * 0.25 + (mott - 0.5) * 0.5));
  return c;
}

function waterStain(c, p) {
  const dx = (p.x + 0.50) / 0.14, dz = (p.z - 0.045) / 0.135, dy = (H - p.y) / 0.14;
  const r = Math.hypot(dx, dz, dy) + (fbm(p, 17, 21) - 0.5) * 0.95;
  const inside = 1 - smooth(0.82, 1.14, r);
  c = mix(c, [c[0] * 0.95, c[1] * 0.88, c[2] * 0.73], inside * (0.4 + fbm(p, 26, 8) * 0.8));
  const tide = smooth(0.66, 0.95, r) * (1 - smooth(0.97, 1.12, r));
  c = mix(c, [120, 102, 74], tide * clamp((fbm(p, 14, 31) - 0.16) * 1.7) * 0.9);
  return c;
}

function tear(c, p) {
  const dx = (p.x - 0.60) / 0.118, dz = (p.z + 0.004) / 0.082;
  const dy = (H - p.y) / 0.085;
  const r = Math.hypot(dx, dz, dy) + (fbm(p, 40, 41) - 0.5) * 1.05;
  if (r < 1) {
    let f = aged(FOAM, p, 0.09);
    f = mul(f, 1 - smooth(0.58, 0.8, noise(p.x * 260, p.y * 260, p.z * 260)) * 0.2);
    // shade under the lip of the torn cloth
    return mix(f, [92, 70, 34], smooth(0.68, 1.0, r) * 0.7);
  }
  // frayed pale threads and handling grime round the hole
  if (r < 1.14) {
    const th = noise(p.x * 500, p.y * 500, p.z * 140);
    return mix(c, th > 0.45 ? [220, 212, 188] : [120, 112, 92], (1 - smooth(1.02, 1.14, r)) * 0.85);
  }
  return mix(c, [128, 114, 86], (1 - smooth(1.14, 1.55, r)) * 0.3);
}

function coverPaint(p) {
  let c = cloth(p);
  c = waterStain(c, p);
  c = scorch(c, p);
  // stitched hem and drawstring channel low on the edge
  const hem = Math.abs(p.y - (H - 0.029));
  if (hem < 0.005) c = mul(c, 1 - (1 - hem / 0.005) * 0.22);
  const lip = Math.abs(p.y - (H - 0.023));
  if (lip < 0.003) c = mul(c, 1 + (1 - lip / 0.003) * 0.12);
  return tear(c, p);
}

function underPaint(p) {
  const half = halfWidth(p.x);
  const edge = Math.min(half - Math.abs(p.z), p.x - TAIL, NOSE - p.x);
  const wrap = 0.036 + (noise(p.x * 40, 0, p.z * 40) - 0.5) * 0.012;
  if (edge < wrap) {
    let c = cloth(V(p.x, H - 0.035, p.z * 0.8));
    c = waterStain(c, V(p.x, H - 0.02, p.z));
    c = mul(c, 1 + (noise(p.x * 75, 0, p.z * 75) - 0.5) * 0.3);       // gathers
    if (edge > wrap - 0.006) c = mul(c, 0.68);                       // drawstring
    return c;
  }
  let c = aged([172, 171, 161], p, 0.05);
  if (edge < wrap + 0.008) c = mul(c, 0.78);
  // expanded-metal holes
  if (edge > wrap + 0.022) {
    const row = Math.floor(p.z / 0.026);
    const hx = (((p.x + (row & 1) * 0.018) % 0.036) + 0.036) % 0.036 - 0.018;
    const hz = (((p.z % 0.026) + 0.026) % 0.026) - 0.013;
    const d = Math.abs(hx) / 0.013 + Math.abs(hz) / 0.009;
    if (d < 1) c = mul([82, 79, 72], 1 + (hz > 0 ? -0.15 : 0.15));
    else if (d < 1.3) c = mul(c, hz > 0 ? 1.14 : 0.86);
  }
  return c;
}

const WHITE = [200, 197, 185];
let JOINT = V(0, 0, 0);

function tubePaint(p) {
  let c = aged(WHITE, p, 0.05);
  const down = p.y < JOINT.y;
  const d = Math.hypot(p.x - JOINT.x, p.y - JOINT.y) * (down ? 0.72 : 1.1);
  const n = fbm(p, 60, 61), n2 = fbm(p, 150, 7);
  const e = d + (n - 0.5) * 0.11 + (n2 - 0.5) * 0.035;
  // yellow-brown creep, then one ragged band of rust
  c = mix(c, [160, 132, 92], (1 - smooth(0.07, 0.15, e)) * 0.7);
  const rust = 1 - smooth(0.062, 0.074, e);
  if (rust > 0) {
    let r = mix([116, 78, 52], [78, 53, 39], smooth(0.35, 0.65, fbm(p, 85, 2)));
    r = mul(r, 1 + (noise(p.x * 380, p.y * 380, p.z * 380) - 0.5) * 0.24);
    c = mix(c, r, rust);
  }
  // grime above the feet
  return mix(c, [126, 115, 92], (1 - smooth(0.0, 0.085, p.y + (n - 0.5) * 0.04)) * 0.5);
}

function footPaint(p) {
  const c = aged([74, 76, 78], p, 0.08);
  return mix(c, [128, 116, 94], smooth(0.4, 0.75, fbm(p, 38, 71)) * 0.65);
}
function pinPaint(p) {
  return mul(mix([108, 76, 54], [70, 52, 42], fbm(p, 110, 4)), 1 + (noise(p.x * 400, p.y * 400, p.z * 400) - 0.5) * 0.25);
}
function bracketPaint(p) {
  let c = aged([166, 163, 151], p, 0.05);
  if (p.y < YU - 0.02) c = mul(c, 0.92);
  return c;
}
function foamPaint(p) {
  let c = aged(FOAM, p, 0.1);
  c = mul(c, 1 - smooth(0.58, 0.8, noise(p.x * 230, p.y * 230, p.z * 230)) * 0.22);
  c = mul(c, 1 - (1 - smooth(0.0, 0.09, Math.abs(fbm(p, 42, 13) - 0.5))) * 0.22);   // creases
  return mul(c, 0.72 + smooth(H - 0.014, H + 0.014, p.y) * 0.3);
}
function flapPaint(p) {
  const n = fbm(p, 70, 91);
  if (p.z > 0.08 && p.y < H + 0.001) {                                // the rag over the lower edge
    const rag = mul(cloth(V(p.x, H, p.z * 0.9 + 0.01)), 0.86);
    return p.z > 0.132 + (n - 0.5) * 0.04 ? mix(rag, [196, 186, 160], 0.6) : rag;
  }
  let c = aged([158, 148, 124], p, 0.09);                              // plain inside of the cover
  c = mul(c, 0.7 + smooth(H, H + 0.055, p.y) * 0.38);                 // shaded in the fold
  if (p.y > H + 0.058 + (n - 0.5) * 0.034) c = mix(c, stripes(p.z), 0.8);       // the striped edge turns into view
  return c;
}

/* ---------------- geometry ---------------- */

const half = [
  [-0.625, 0.128], [-0.592, 0.17], [0.13, 0.17], [0.33, 0.15],
  [0.48, 0.12], [0.575, 0.087], [0.615, 0.047], [0.625, 0.0],
];
function halfWidth(x) {
  for (let i = 1; i < half.length; i++) {
    if (x <= half[i][0]) {
      const [a, b] = [half[i - 1], half[i]];
      return lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0])));
    }
  }
  return 0;
}

// smooth shading that stops at folds sharper than the given angle
function soften(list, angle) {
  const fn = list.map((t) => t.p[1].clone().sub(t.p[0]).cross(t.p[2].clone().sub(t.p[0])));
  const key = (v) => v.x.toFixed(4) + "," + v.y.toFixed(4) + "," + v.z.toFixed(4);
  const at = new Map();
  list.forEach((t, i) => t.p.forEach((v) => {
    if (!at.has(key(v))) at.set(key(v), []);
    at.get(key(v)).push(i);
  }));
  list.forEach((t, i) => {
    const own = fn[i].clone().normalize();
    t.n = t.p.map((v) => {
      const s = V(0, 0, 0);
      for (const j of at.get(key(v))) if (fn[j].clone().normalize().dot(own) > Math.cos(angle)) s.add(fn[j]);
      return s.normalize();
    });
  });
}

export default function make() {
  const tris = [];      // { p:[3], uv:[3] (pixels), n:[3]|null, paint, mesh }
  const add = (mesh, paint, p, uv, n = null, out = null) => {
    const face = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0]));
    const hint = out || (n && n[0].clone().add(n[1]).add(n[2]));
    if (hint && face.dot(hint) < 0) {
      p = [p[0], p[2], p[1]]; uv = [uv[0], uv[2], uv[1]];
      if (n) n = [n[0], n[2], n[1]];
    }
    tris.push({ mesh, paint, p, uv, n });
  };
  const quad = (mesh, paint, p, uv, n, out) => {
    add(mesh, paint, [p[0], p[1], p[2]], [uv[0], uv[1], uv[2]], n && [n[0], n[1], n[2]], out);
    add(mesh, paint, [p[0], p[2], p[3]], [uv[0], uv[2], uv[3]], n && [n[0], n[2], n[3]], out);
  };

  /* board and padded cover */
  const loop = [...half.map(([x, z]) => [x, z]), ...half.slice(0, -1).reverse().map(([x, z]) => [x, -z])];
  const N = loop.length;
  const normal2 = loop.map((q, i) => {
    const a = loop[(i + N - 1) % N], b = loop[(i + 1) % N];
    const e1 = new THREE.Vector2(q[0] - a[0], q[1] - a[1]).normalize();
    const e2 = new THREE.Vector2(b[0] - q[0], b[1] - q[1]).normalize();
    const n1 = new THREE.Vector2(-e1.y, e1.x), n2 = new THREE.Vector2(-e2.y, e2.x);
    let n = n1.clone().add(n2).normalize();
    if (n.x * q[0] * 0.3 + n.y * q[1] < 0) n.negate();
    return { n, k: 1 / Math.max(0.6, Math.abs(n.dot(n1))) };
  });
  const ring = (inset, y) => loop.map((q, i) => {
    const { n, k } = normal2[i];
    return V(q[0] - n.x * inset * k, y, q[1] - n.y * inset * k);
  });
  const rings = [ring(0.019, H), ring(0, H - 0.014), ring(0, H - 0.033), ring(0.017, YU)];

  const topUV = (p) => [12 + (p.x - TAIL) * 795, 148 + p.z * 795];
  const underUV = (p) => [12 + (p.x - TAIL) * 560, 494 + p.z * 560];
  const dist = [0];
  for (let i = 0; i < N; i++) {
    const a = loop[i], b = loop[(i + 1) % N];
    dist.push(dist[i] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const cut = N >> 1;
  const sideUV = (i, p, second) => [12 + (dist[i] - (second ? dist[cut] : 0)) * 690,
    (second ? 346 : 298) + (H - 0.014 - p.y) * 1100];

  const boardTris0 = tris.length;
  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      const p = [rings[r][i], rings[r][j], rings[r + 1][j], rings[r + 1][i]];
      const o = normal2[i].n.clone().add(normal2[j].n);
      const out = V(o.x, [1.2, 0, -1.6][r], o.y);
      const uv = r === 0 ? p.map(topUV)
        : [sideUV(i, p[0], i >= cut), sideUV(i + 1, p[1], i >= cut), sideUV(i + 1, p[2], i >= cut), sideUV(i, p[3], i >= cut)];
      quad("board", coverPaint, p, uv, null, out);
    }
  }
  // caps as strips across the width
  const M = half.length;
  const cap = (R, paint, uvf, up) => {
    const L = (k) => R[k], Rr = (k) => R[N - 1 - k];   // k = 0 .. M-1, nose shared
    for (let k = 0; k < M - 1; k++) {
      const pts = k === M - 2 ? [L(k), L(k + 1), Rr(k)] : [L(k), L(k + 1), Rr(k + 1), Rr(k)];
      for (let t = 1; t < pts.length - 1; t++) {
        const p = [pts[0], pts[t], pts[t + 1]];
        add("board", paint, p, p.map(uvf), null, V(0, up, 0));
      }
    }
  };
  cap(rings[0], coverPaint, topUV, 1);
  cap(rings[3], underPaint, underUV, -1);
  // smooth the padding, keep the real folds hard
  soften(tris.slice(boardTris0), 1.03);

  /* tubes */
  const tube = (mesh, paint, a, b, r0, r1, sides, rect, caps = "", turn = 0) => {
    const axis = b.clone().sub(a).normalize();
    const u = (Math.abs(axis.z) > 0.9 ? V(0, 1, 0) : V(0, 0, 1)).cross(axis).normalize();
    const w = axis.clone().cross(u);
    const dir = (i) => {
      const t = turn + (i / sides) * Math.PI * 2;
      return u.clone().multiplyScalar(Math.cos(t)).addScaledVector(w, Math.sin(t));
    };
    const [x, y, W, h] = rect;
    for (let i = 0; i < sides; i++) {
      const d0 = dir(i), d1 = dir(i + 1);
      const p = [a.clone().addScaledVector(d0, r0), b.clone().addScaledVector(d0, r1),
                 b.clone().addScaledVector(d1, r1), a.clone().addScaledVector(d1, r0)];
      const v0 = y + (i / sides) * h, v1 = y + ((i + 1) / sides) * h;
      quad(mesh, paint, p, [[x, v0], [x + W, v0], [x + W, v1], [x, v1]], [d0, d0, d1, d1]);
    }
    for (const [end, c, r, s] of [["a", a, r0, -1], ["b", b, r1, 1]]) {
      if (!caps.includes(end)) continue;
      const pts = [...Array(sides)].map((_, i) => c.clone().addScaledVector(dir(i), r));
      const uv = [...Array(sides)].map((_, i) => {
        const t = (i / sides) * Math.PI * 2;
        return [x + h / 2 + Math.cos(t) * h * 0.45, y + h / 2 + Math.sin(t) * h * 0.45];
      });
      const n = axis.clone().multiplyScalar(s);
      for (let i = 1; i < sides - 1; i++)
        add(mesh, paint, [pts[0], pts[i], pts[i + 1]], [uv[0], uv[i], uv[i + 1]], [n, n, n]);
    }
  };

  // two crossed legs: a twin-tube one and a single one passing between
  const aTop = V(0.235, YU - 0.022, 0), aFoot = V(-0.40, 0, 0);
  const bTop = V(-0.30, YU - 0.022, 0), bFoot = V(0.37, 0, 0);
  {
    const d1 = aFoot.clone().sub(aTop), d2 = bFoot.clone().sub(bTop), r = bTop.clone().sub(aTop);
    const t = (r.x * d2.y - r.y * d2.x) / (d1.x * d2.y - d1.y * d2.x);
    JOINT = aTop.clone().addScaledVector(d1, t);
  }
  const side = (v, z) => v.clone().setZ(z);
  tube("legs", tubePaint, side(aTop, 0.047), side(aFoot, 0.047), 0.0145, 0.0145, 5, [12, 602, 760, 34]);
  tube("legs", tubePaint, side(aTop, -0.047), side(aFoot, -0.047), 0.0145, 0.0145, 5, [12, 640, 760, 34]);
  tube("legs", tubePaint, bTop, bFoot, 0.02, 0.02, 6, [12, 678, 760, 42]);

  // foot bars with tapered rubber ends
  [[aFoot, 724], [bFoot, 762]].forEach(([f, row], k) => {
    tube("legs", tubePaint, side(f, -0.212), side(f, 0.212), 0.0165, 0.0165, 6, [12, row, 560, 34]);
    for (const s of [-1, 1])
      tube("feet", footPaint, side(f, s * 0.205), side(f, s * 0.25), 0.019, 0.025, 6,
        [590 + (s > 0 ? 70 : 0), row, 60, 34], "b");
  });

  // pivot pin through the joint
  tube("pin", pinPaint, side(JOINT, -0.072), side(JOINT, 0.072), 0.0095, 0.0095, 4, [800, 724, 150, 34], "ab", Math.PI / 4);

  // brackets under the board where the legs hang
  const box = (x, sx, sz, rect) => {
    const y0 = YU - 0.044, y1 = YU;
    const c = (i, j, k) => V(x + i * sx / 2, j ? y1 : y0, k * sz / 2);
    const [u, v, W, h] = rect;
    const uv = [[u, v], [u + W, v], [u + W, v + h], [u, v + h]];
    const face = (p, out) => quad("brackets", bracketPaint, p, uv, [out, out, out, out]);
    face([c(-1, 0, -1), c(1, 0, -1), c(1, 0, 1), c(-1, 0, 1)], V(0, -1, 0));
    for (const i of [-1, 1]) face([c(i, 0, -1), c(i, 0, 1), c(i, 1, 1), c(i, 1, -1)], V(i, 0, 0));
    for (const k of [-1, 1]) face([c(-1, 0, k), c(1, 0, k), c(1, 1, k), c(-1, 1, k)], V(0, 0, k));
  };
  box(aTop.x, 0.075, 0.19, [800, 602, 100, 50]);
  box(bTop.x - 0.01, 0.15, 0.13, [910, 602, 100, 50]);

  /* foam bulging from the torn nose */
  const foamUV = (p) => [720 + (p.x - 0.50) * 1300, 494 + p.z * 1300];
  {
    const base = [
      [0.640, H - 0.022, -0.016], [0.622, H - 0.012, 0.050], [0.585, H - 0.004, 0.040],
      [0.515, H - 0.002, 0.030], [0.552, H - 0.004, -0.036], [0.592, H - 0.010, -0.074],
    ].map((q) => V(...q));
    const crest = [V(0.626, H + 0.015, -0.010), V(0.565, H + 0.014, 0.010)];
    const f = (p) => add("foam", foamPaint, p, p.map(foamUV), null, V((p[0].x + p[1].x + p[2].x) / 3 - 0.59, 0.05, (p[0].z + p[1].z + p[2].z) / 3));
    f([base[0], base[1], crest[0]]);
    f([base[1], base[2], crest[0]]);
    f([base[2], crest[1], crest[0]]);
    f([base[2], base[3], crest[1]]);
    f([base[3], base[4], crest[1]]);
    f([base[4], base[5], crest[1]]);
    f([base[5], crest[0], crest[1]]);
    f([base[5], base[0], crest[0]]);
    soften(tris.filter((t) => t.mesh === "foam"), 1.25);
  }

  /* the torn flap of cover, curled back */
  {
    const flapUV = (p) => [800 + (p.x - 0.40) * 1100, 900 + p.z * 700];
    const h0 = V(0.545, H + 0.001, -0.092), h1 = V(0.522, H + 0.002, -0.030), h2 = V(0.505, H + 0.001, 0.034);
    const m0 = V(0.478, H + 0.040, -0.108), m1 = V(0.470, H + 0.046, -0.036);
    const t0 = V(0.458, H + 0.078, -0.098), t1 = V(0.490, H + 0.062, -0.050);
    for (const p of [[h0, h1, m1], [h0, m1, m0], [h1, h2, m1], [m0, m1, t1], [m0, t1, t0]])
      add("flap", flapPaint, p, p.map(flapUV), null, V(0.6, 1, 0));
    // a torn strip that has dropped over the lower edge
    const hangUV = (p) => [930 + (p.x - 0.52) * 800, 940 + (p.z - 0.09) * 600];
    const a = V(0.535, H - 0.013, 0.103), b = V(0.585, H - 0.013, 0.082);
    const c = V(0.581, H - 0.008, 0.130), d = V(0.541, H - 0.003, 0.150);
    for (const p of [[a, b, c], [a, c, d]]) add("flap", flapPaint, p, p.map(hangUV), null, V(0, 1, 0));
  }

  /* bake the one texture in model space */
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(TEX, TEX);
  const best = new Float32Array(TEX * TEX).fill(1e9);
  const PAD = 3;
  const tmp = V(0, 0, 0);
  for (const t of tris) {
    const [[ax, ay], [bx, by], [cx, cy]] = t.uv;
    const det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(det) < 1e-6) continue;
    const ha = Math.abs(det) / Math.hypot(cx - bx, cy - by);
    const hb = Math.abs(det) / Math.hypot(ax - cx, ay - cy);
    const hc = Math.abs(det) / Math.hypot(bx - ax, by - ay);
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx) - PAD)), x1 = Math.min(TEX - 1, Math.ceil(Math.max(ax, bx, cx) + PAD));
    const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy) - PAD)), y1 = Math.min(TEX - 1, Math.ceil(Math.max(ay, by, cy) + PAD));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + 0.5, py = y + 0.5;
      const l0 = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / det;
      const l1 = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / det;
      const l2 = 1 - l0 - l1;
      const out = Math.max(0, -l0 * ha, -l1 * hb, -l2 * hc);
      const i = y * TEX + x;
      if (out > PAD || out >= best[i]) continue;
      best[i] = out;
      tmp.set(0, 0, 0).addScaledVector(t.p[0], l0).addScaledVector(t.p[1], l1).addScaledVector(t.p[2], l2);
      const c = t.paint(tmp);
      img.data.set([c[0], c[1], c[2], 255], i * 4);
    }
  }
  for (let i = 0; i < TEX * TEX; i++) if (best[i] === 1e9) img.data.set([150, 150, 140, 255], i * 4);
  ctx.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.flipY = false;
  map.anisotropy = 8;

  const material = new THREE.MeshStandardMaterial({ map, roughness: 0.85, metalness: 0.03 });
  const sheet = new THREE.MeshStandardMaterial({ map, roughness: 0.92, metalness: 0, side: THREE.DoubleSide });

  /* tip it onto its side: cover to the front, resting on one long edge and two feet */
  const lowest = (angle, feet) => {
    const s = Math.sin(angle), c = Math.cos(angle);
    let m = Infinity;
    for (const t of tris) if ((t.mesh === "feet") === feet) for (const p of t.p) m = Math.min(m, p.y * c - p.z * s);
    return m;
  };
  let lo = Math.PI / 2 - 0.1, hi = Math.PI / 2 + 0.5;
  const gap = (a) => lowest(a, true) - lowest(a, false);
  const sign = Math.sign(gap(lo));
  for (let i = 0; i < 50; i++) {
    const mid = (lo + hi) / 2;
    if (Math.sign(gap(mid)) === sign) lo = mid; else hi = mid;
  }
  const rot = new THREE.Matrix4().makeRotationX(lo);
  const all = new THREE.Box3();
  for (const t of tris) for (const p of t.p) all.expandByPoint(p.clone().applyMatrix4(rot));
  const mid = all.getCenter(V(0, 0, 0));
  const move = new THREE.Matrix4().makeTranslation(-mid.x, -all.min.y, -mid.z).multiply(rot);

  const group = new THREE.Group();
  group.name = "ironing board";
  for (const name of ["board", "foam", "flap", "brackets", "legs", "pin", "feet"]) {
    const pos = [], nor = [], uv = [];
    for (const t of tris) {
      if (t.mesh !== name) continue;
      const fn = t.p[1].clone().sub(t.p[0]).cross(t.p[2].clone().sub(t.p[0])).normalize();
      t.p.forEach((p, k) => {
        pos.push(p.x, p.y, p.z);
        const n = t.n ? t.n[k] : fn;
        nor.push(n.x, n.y, n.z);
        uv.push(t.uv[k][0] / TEX, t.uv[k][1] / TEX);
      });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.applyMatrix4(move);
    const mesh = new THREE.Mesh(g, name === "flap" ? sheet : material);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
