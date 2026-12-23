import * as THREE from "three";

// A school fume hood, found as junk. 1.5 x 0.85 x 2.3 m.
// Every surface is a flat (or banded) patch with its own place in one 2048 atlas,
// painted in metres so wear follows that patch's real edges, seams and height.

const SIZE = 2048;
const PAD = 4;

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// tiling fractal noise, spread to about 0..1
function makeNoise(rand) {
  const N = 512;
  const out = new Float32Array(N * N);
  let amp = 1, total = 0;
  for (let cells = 8; cells <= 256; cells *= 2) {
    const g = new Float32Array(cells * cells).map(() => rand());
    const step = N / cells;
    for (let y = 0; y < N; y++) {
      const fy = y / step, y0 = fy | 0, ty = fy - y0, sy = ty * ty * (3 - 2 * ty);
      for (let x = 0; x < N; x++) {
        const fx = x / step, x0 = fx | 0, tx = fx - x0, sx = tx * tx * (3 - 2 * tx);
        const x1 = (x0 + 1) % cells, y1 = (y0 + 1) % cells;
        const a = g[y0 * cells + x0] + (g[y0 * cells + x1] - g[y0 * cells + x0]) * sx;
        const b = g[y1 * cells + x0] + (g[y1 * cells + x1] - g[y1 * cells + x0]) * sx;
        out[y * N + x] += (a + (b - a) * sy) * amp;
      }
    }
    total += amp;
    amp *= 0.62;
  }
  for (let i = 0; i < out.length; i++) out[i] = (out[i] / total - 0.5) * 1.6 + 0.5;
  // u, v in metres; scale = metres covered by one tile of the noise
  return (u, v, scale) => {
    let x = ((u / scale) * N) % N, y = ((v / scale) * N) % N;
    if (x < 0) x += N;
    if (y < 0) y += N;
    const x0 = x | 0, y0 = y | 0, tx = x - x0, ty = y - y0;
    const x1 = (x0 + 1) & 511, y1 = (y0 + 1) & 511;
    const a = out[y0 * N + x0] + (out[y0 * N + x1] - out[y0 * N + x0]) * tx;
    const b = out[y1 * N + x0] + (out[y1 * N + x1] - out[y1 * N + x0]) * tx;
    return a + (b - a) * ty;
  };
}

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

/* ------------------------------------------------------------------ styles */

const ENAMEL = [216, 209, 178];
const S = {
  enamel: (o = {}) => ({ type: "enamel", base: ENAMEL, edge: 0.85, bottom: 0.7, runs: 16, scratch: 26, ...o }),
  inner: (o = {}) => ({ type: "inner", base: [154, 146, 118], edge: 0.8, bottom: 0.8, runs: 14, scratch: 10, density: 0.75, ...o }),
  cavity: (o = {}) => ({ type: "inner", base: [98, 90, 70], edge: 0.9, bottom: 1.0, runs: 14, scratch: 8, density: 0.45, ...o }),
  top: (o = {}) => ({ type: "top", base: [62, 66, 68], edge: 0, bottom: 0, runs: 0, scratch: 55, ...o }),
  stone: (o = {}) => ({ type: "stone", base: [128, 124, 114], edge: 0, bottom: 0, runs: 0, scratch: 0, ...o }),
  steel: (o = {}) => ({ type: "steel", base: [132, 136, 132], edge: 0.8, bottom: 0.3, runs: 10, scratch: 40, ...o }),
  brass: (o = {}) => ({ type: "brass", base: [132, 104, 56], edge: 0.3, bottom: 0.2, runs: 0, scratch: 20, ...o }),
  knob: (base) => ({ type: "enamel", base, edge: 0.7, bottom: 0.3, runs: 0, scratch: 6, density: 1.2 }),
  paper: (o = {}) => ({ type: "paper", base: [196, 178, 132], edge: 0, bottom: 0, runs: 0, scratch: 4, ...o }),
  glass: (o = {}) => ({ type: "glass", density: 0.8, ...o }),
};

export default function make() {
  const rand = rng(41);
  const R = (a, b) => a + rand() * (b - a);
  const noise = makeNoise(rand);

  const regions = [];
  const parts = { body: [], sash: [], door: [] };
  const offsetY = { body: 0, sash: 1.33, door: 0.765 };

  /* ---------------------------------------------------------- geometry */

  const V = (p) => new THREE.Vector3(p[0], p[1], p[2]);

  function region(style, W, H, extra) {
    const r = { W: Math.max(W, 0.004), H: Math.max(H, 0.004), style, ...extra };
    regions.push(r);
    return r;
  }

  function frameOf(pts, hint) {
    const n = new THREE.Vector3();
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      n.x += (a.y - b.y) * (a.z + b.z);
      n.y += (a.z - b.z) * (a.x + b.x);
      n.z += (a.x - b.x) * (a.y + b.y);
    }
    n.normalize();
    if (n.dot(V(hint)) < 0) n.negate();
    let up = new THREE.Vector3(0, 1, 0);
    if (Math.abs(n.y) > 0.9) up = new THREE.Vector3(0, 0, -1);
    const v = up.addScaledVector(n, -up.dot(n)).normalize();
    const u = new THREE.Vector3().crossVectors(v, n);
    return { n, u, v };
  }

  function tri(part, P, uv, r, mat, normals) {
    const e1 = new THREE.Vector3().subVectors(P[1], P[0]);
    const e2 = new THREE.Vector3().subVectors(P[2], P[0]);
    const n = e1.cross(e2);
    const want = normals.reduce((s, x) => s.add(x), new THREE.Vector3());
    const order = n.dot(want) < 0 ? [0, 2, 1] : [0, 1, 2];
    parts[part].push({ p: order.map((i) => P[i]), uv: order.map((i) => uv[i]), n: order.map((i) => normals[i]), r, mat });
  }

  // one flat polygon. style may be a style (gets its own patch) or an existing swatch region.
  function face(part, points, hint, style, holes = []) {
    const pts = points.map(V);
    const hs = holes.map((h) => h.map(V));
    const { n, u, v } = frameOf(pts, hint);
    const to2 = (p) => [p.dot(u), p.dot(v)];
    const a = pts.map(to2);
    const umin = Math.min(...a.map((q) => q[0])), vmin = Math.min(...a.map((q) => q[1]));
    const W = Math.max(...a.map((q) => q[0])) - umin, H = Math.max(...a.map((q) => q[1])) - vmin;
    const all = pts.concat(...hs);
    let r, local;
    if (style.swatch) {
      r = style;
      const turn = H > W; // swatches lie flat, so tall faces take them sideways
      const w = turn ? H : W, h = turn ? W : H;
      const s = Math.min(1, r.W / w, r.H / h);
      const ou = R(0, Math.max(0, r.W - w * s)), ov = R(0, Math.max(0, r.H - h * s));
      local = all.map((p) => {
        const a = (p.dot(u) - umin) * s, b = (p.dot(v) - vmin) * s;
        return turn ? [ou + b, ov + a] : [ou + a, ov + b];
      });
    } else {
      r = region(style, W, H, {
        to2: (p) => [p.x * u.x + p.y * u.y + p.z * u.z - umin, p.x * v.x + p.y * v.y + p.z * v.z - vmin],
        poly: pts.map((p) => [p.dot(u) - umin, p.dot(v) - vmin]),
        wy0: pts[0].y - (pts[0].dot(v) - vmin) * v.y + offsetY[part],
        wdy: v.y,
      });
      local = all.map((p) => r.to2(p));
    }
    const contour = pts.map((p) => new THREE.Vector2(p.dot(u), p.dot(v)));
    const holes2 = hs.map((h) => h.map((p) => new THREE.Vector2(p.dot(u), p.dot(v))));
    const mat = r.style.type === "glass" ? 1 : 0;
    for (const f of THREE.ShapeUtils.triangulateShape(contour, holes2)) {
      tri(part, f.map((i) => all[i]), f.map((i) => local[i]), r, mat, [n, n, n]);
    }
    return r;
  }

  function quad(part, a, b, c, d, hint, style) {
    return face(part, [a, b, c, d], hint, style);
  }

  // box from min to max; faces: which of +x -x +y -y +z -z, each with a style
  function box(part, a, b, styles, skip = "") {
    const [x0, y0, z0] = a, [x1, y1, z1] = b;
    const F = {
      X: [[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [1, 0, 0]],
      x: [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]],
      Y: [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0]],
      y: [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]],
      Z: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]],
      z: [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, -1]],
    };
    const out = {};
    for (const k in F) {
      if (skip.includes(k)) continue;
      const [p, q, s, t, n] = F[k];
      const st = styles[k] || styles.all;
      out[k] = face(part, [p, q, s, t], n, st);
    }
    return out;
  }

  // a band between two rows of points, sharing one patch. normalOf(point, row) gives smooth normals.
  function band(part, rowA, rowB, style, normalOf, hintOf) {
    const A = rowA.map(V), B = rowB.map(V);
    const along = [0];
    for (let i = 1; i < A.length; i++) along.push(along[i - 1] + Math.max(A[i].distanceTo(A[i - 1]), B[i].distanceTo(B[i - 1])));
    const h = Math.max(...A.map((p, i) => p.distanceTo(B[i])));
    const W = along[along.length - 1];
    const sw = style.swatch;
    const r = sw ? style : region(style, W, h, {
      poly: [[-1, 0], [W + 1, 0], [W + 1, h], [-1, h]],
      wy0: offsetY[part] + A[0].y,
      wdy: Math.abs(B[0].y - A[0].y) / h,
    });
    const su = sw ? Math.min(1, r.W / W) : 1, sv = sw ? Math.min(1, r.H / h) : 1;
    for (let i = 0; i + 1 < A.length; i++) {
      const P = [A[i], A[i + 1], B[i + 1], B[i]];
      const uv = [[along[i] * su, 0], [along[i + 1] * su, 0], [along[i + 1] * su, h * sv], [along[i] * su, h * sv]];
      let normals;
      if (normalOf) normals = P.map((p, k) => normalOf(p, k < 2 ? 0 : 1, i).clone().normalize());
      else {
        const n = new THREE.Vector3().subVectors(P[2], P[0]).cross(new THREE.Vector3().subVectors(P[3], P[1])).normalize();
        if (n.dot(V(hintOf(i))) < 0) n.negate();
        normals = [n, n, n, n];
      }
      tri(part, [P[0], P[1], P[2]], [uv[0], uv[1], uv[2]], r, 0, [normals[0], normals[1], normals[2]]);
      tri(part, [P[0], P[2], P[3]], [uv[0], uv[2], uv[3]], r, 0, [normals[0], normals[2], normals[3]]);
    }
    return r;
  }

  /* ---------------------------------------------------- shared swatches */

  const swatch = (style, W, H) => region(style, W, H, {
    swatch: true,
    poly: [[0, 0], [W, 0], [W, H], [0, H]],
    wy0: 0.8, wdy: 1,
  });
  const METAL = swatch(S.steel({ edge: 0.5, runs: 6 }), 0.6, 0.2);
  const RUSTY = swatch(S.steel({ base: [104, 92, 78], edge: 1.3, bottom: 1 }), 0.6, 0.16);
  const FRAME = swatch(S.steel({ base: [150, 156, 150], edge: 0.75, runs: 14, density: 0.9 }), 1.34, 0.13);
  const BRASS = swatch(S.brass(), 0.45, 0.1);
  const TRIM = swatch(S.enamel({ base: [190, 184, 158], edge: 1.1 }), 0.7, 0.12);
  const STONE = swatch(S.stone(), 0.4, 0.1);

  // pictures painted before the wear goes on
  const prints = new Map();
  const onPrint = (r, fn) => prints.set(r, [...(prints.get(r) || []), fn]);

  /* -------------------------------------------------------------- plinth */

  {
    const st = () => S.steel({ base: [78, 76, 68], edge: 1.0, bottom: 1.2, runs: 8, density: 0.55 });
    box("body", [-0.71, 0, -0.4], [0.71, 0.1, 0.34], { all: st(), y: S.cavity({ density: 0.2 }) }, "Y");
  }

  /* ------------------------------------------------------------- cabinet */

  const cabX = 0.735, cabF = 0.385, back = -0.425;
  for (const s of [-1, 1]) {
    const r = quad("body", [s * cabX, 0.1, back], [s * cabX, 0.1, cabF], [s * cabX, 0.86, cabF], [s * cabX, 0.86, back],
      [s, 0, 0], S.enamel({ bottom: 1.0, runs: 22, density: 0.8 }));
    r.screws = [[s * cabX, 0.15, -0.39], [s * cabX, 0.15, 0.35], [s * cabX, 0.8, -0.39], [s * cabX, 0.8, 0.35], [s * cabX, 0.47, 0.35]];
    // stile
    quad("body", [s * 0.69, 0.14, cabF], [s * cabX, 0.14, cabF], [s * cabX, 0.76, cabF], [s * 0.69, 0.76, cabF], [0, 0, 1], TRIM);
    // cabinet inside wall, running out to the face frame
    quad("body", [s * 0.69, 0.14, -0.39], [s * 0.69, 0.14, cabF], [s * 0.69, 0.76, cabF], [s * 0.69, 0.76, -0.39], [-s, 0, 0], S.cavity());
  }
  // top rail with the service taps
  const rail = quad("body", [-cabX, 0.76, cabF], [cabX, 0.76, cabF], [cabX, 0.86, cabF], [-cabX, 0.86, cabF], [0, 0, 1],
    S.enamel({ edge: 0.75, runs: 24, density: 1.1 }));
  const bottomRail = quad("body", [-cabX, 0.1, cabF], [cabX, 0.1, cabF], [cabX, 0.14, cabF], [-cabX, 0.14, cabF], [0, 0, 1], S.enamel({ edge: 1.0, bottom: 1.0, runs: 6 }));
  rail.screws = [[-0.70, 0.81, cabF], [0.70, 0.81, cabF], [-0.24, 0.81, cabF], [0.24, 0.81, cabF]];
  bottomRail.screws = [[-0.5, 0.12, cabF], [0.5, 0.12, cabF]];

  quad("body", [-0.69, 0.14, -0.39], [0.69, 0.14, -0.39], [0.69, 0.14, cabF], [-0.69, 0.14, cabF], [0, 1, 0], S.cavity({ bottom: 0, edge: 1.3, density: 0.55 }));
  quad("body", [-0.69, 0.76, -0.39], [0.69, 0.76, -0.39], [0.69, 0.76, cabF], [-0.69, 0.76, cabF], [0, -1, 0], S.cavity({ density: 0.3 }));
  quad("body", [-0.69, 0.14, -0.39], [0.69, 0.14, -0.39], [0.69, 0.76, -0.39], [-0.69, 0.76, -0.39], [0, 0, 1], S.cavity({ density: 0.55, runs: 26 }));
  quad("body", [-cabX, 0.1, back], [cabX, 0.1, back], [cabX, 0.86, back], [-cabX, 0.86, back], [0, 0, -1], S.enamel({ base: [186, 180, 154], bottom: 1.0, density: 0.45 }));
  quad("body", [-cabX, 0.1, back], [cabX, 0.1, back], [cabX, 0.1, cabF], [-cabX, 0.1, cabF], [0, -1, 0], S.cavity({ density: 0.15 }));

  // sagging shelf
  {
    const xs = [-0.69, 0.18, 0.69], ys = [0.455, 0.405, 0.455];
    const row = (dy, z) => xs.map((x, i) => [x, ys[i] + dy, z]);
    band("body", row(0, -0.39), row(0, 0.33), S.cavity({ base: [116, 106, 82], density: 0.5 }), null, () => [0, 1, 0]);
    band("body", row(-0.022, 0.33), row(0, 0.33), RUSTY, null, () => [0, 0, 1]);
    band("body", row(-0.022, -0.39), row(-0.022, 0.33), S.cavity({ density: 0.2 }), null, () => [0, -1, 0]);
  }

  /* --------------------------------------------------------------- doors */

  const handle = (part, x, y0, y1, z) => {
    box(part, [x - 0.011, y0, z + 0.022], [x + 0.011, y1, z + 0.038], { all: METAL });
    for (const y of [y0 + 0.008, y1 - 0.03]) box(part, [x - 0.009, y, z], [x + 0.009, y + 0.022, z + 0.022], { all: METAL }, "zZ");
  };
  const doorArt = (r, x0, y0, w, h, z, label) => {
    onPrint(r, (c, T) => {
      const rect = (ax, ay, bx, by) => {
        const [px, py] = T.p([ax, by, z]), [qx, qy] = T.p([bx, ay, z]);
        return [px, py, qx - px, qy - py];
      };
      // pressed panel
      const panel = rect(x0 + 0.055, y0 + 0.055, x0 + w - 0.055, y0 + h - 0.055);
      c.lineWidth = 0.012 * T.k;
      c.strokeStyle = "rgba(70,56,34,0.45)";
      c.strokeRect(...panel);
      c.lineWidth = 0.004 * T.k;
      c.strokeStyle = "rgba(255,250,225,0.7)";
      c.strokeRect(panel[0] + 0.008 * T.k, panel[1] + 0.008 * T.k, panel[2], panel[3]);
      // louvres
      for (let i = 0; i < 4; i++) {
        const yy = y0 + 0.1 + i * 0.032;
        c.fillStyle = "rgb(48,36,24)";
        c.fillRect(...rect(x0 + w * 0.3, yy, x0 + w * 0.7, yy + 0.012));
        c.fillStyle = "rgba(255,248,222,0.8)";
        c.fillRect(...rect(x0 + w * 0.3, yy - 0.006, x0 + w * 0.7, yy));
      }
      if (label) label(c, T, rect);
    });
  };

  const hazard = (cx, cy, z, word) => (c, T) => {
    const [px, py] = T.p([cx, cy, z]), s = 0.085 * T.k;
    c.save();
    c.translate(px, py);
    c.rotate(-0.03);
    c.fillStyle = "#cfa62c";
    c.fillRect(-s * 1.5, -s, s * 3, s * 2);
    c.strokeStyle = "#2a2218";
    c.lineWidth = s * 0.09;
    c.strokeRect(-s * 1.38, -s * 0.88, s * 2.76, s * 1.76);
    c.fillStyle = "#2a2218";
    if (word === "CORROSIVE") { // a tipped tube dripping onto a slab it has eaten into
      c.save();
      c.translate(-s * 0.3, -s * 0.52);
      c.rotate(0.35);
      c.fillRect(-s * 0.42, -s * 0.11, s * 0.8, s * 0.22);
      c.restore();
      for (const [x, y, r] of [[0.17, -0.24, 0.07], [0.2, -0.05, 0.085]]) {
        c.beginPath();
        c.arc(s * x, s * y, s * r, 0, Math.PI * 2);
        c.fill();
      }
      c.beginPath();
      c.moveTo(-s * 0.7, s * 0.06);
      c.lineTo(-s * 0.02, s * 0.06);
      c.quadraticCurveTo(s * 0.2, s * 0.26, s * 0.42, s * 0.06);
      c.lineTo(s * 0.7, s * 0.06);
      c.lineTo(s * 0.7, s * 0.27);
      c.lineTo(-s * 0.7, s * 0.27);
      c.closePath();
      c.fill();
    } else {
      c.beginPath(); // a flame
      c.moveTo(0, -s * 0.74);
      c.bezierCurveTo(s * 0.55, -s * 0.2, s * 0.4, s * 0.25, 0, s * 0.25);
      c.bezierCurveTo(-s * 0.45, s * 0.25, -s * 0.45, -s * 0.15, -s * 0.12, -s * 0.34);
      c.bezierCurveTo(-s * 0.08, -s * 0.1, s * 0.12, -s * 0.3, 0, -s * 0.74);
      c.fill();
    }
    c.font = `bold ${s * 0.44}px sans-serif`;
    c.textAlign = "center";
    c.fillText(word, 0, s * 0.72);
    c.restore();
  };

  // left door: still shut
  {
    const d = box("body", [-0.7, 0.125, cabF], [-0.004, 0.765, 0.407], {
      Z: S.enamel({ edge: 0.8, bottom: 1.0, runs: 14, density: 1.1 }), all: TRIM,
    }, "z");
    doorArt(d.Z, -0.7, 0.125, 0.696, 0.64, 0.407, hazard(-0.35, 0.55, 0.407, "FLAMMABLE"));
    d.Z.screws = [[-0.68, 0.66, 0.407], [-0.68, 0.22, 0.407]];
    handle("body", -0.055, 0.48, 0.64, 0.407);
    for (const y of [0.2, 0.62]) box("body", [-0.722, y, 0.38], [-0.69, y + 0.07, 0.412], { all: RUSTY }, "z");
  }
  // right door: bottom hinge gone, hangs from the top one. Local origin at that hinge.
  {
    const d = box("door", [-0.696, -0.64, 0], [0, 0, 0.022], {
      Z: S.enamel({ edge: 0.9, bottom: 0.3, runs: 18, density: 1.1 }),
      z: S.cavity({ base: [150, 140, 112], density: 0.55 }), all: TRIM,
    });
    // wear is painted by the door's height as it hung when whole
    doorArt(d.Z, -0.696, -0.64, 0.696, 0.64, 0.022, hazard(-0.35, -0.215, 0.022, "CORROSIVE"));
    d.Z.screws = [[-0.018, -0.1, 0.022], [-0.018, -0.54, 0.022]];
    handle("door", -0.645, -0.29, -0.13, 0.022);
    box("door", [-0.012, -0.11, -0.006], [0.02, -0.035, 0.028], { all: RUSTY });
    box("body", [0.7, 0.68, 0.38], [0.722, 0.76, 0.41], { all: RUSTY }, "z"); // top hinge
    box("body", [0.69, 0.2, 0.384], [0.722, 0.265, 0.398], { all: RUSTY }, "z"); // torn leaf
  }

  /* ----------------------------------------------- taps under the worktop */

  const ring = (cx, cy, cz, r, sides, axis, turn = 0) => {
    const pts = [];
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * Math.PI * 2 + turn;
      const c = Math.cos(a) * r, s = Math.sin(a) * r;
      pts.push(axis === "z" ? [cx + c, cy + s, cz] : axis === "x" ? [cx, cy + c, cz + s] : [cx + c, cy, cz + s]);
    }
    return pts;
  };
  const knobs = [[-0.56, [190, 152, 40]], [-0.42, [66, 112, 76]], [0.42, [60, 96, 130]], [0.56, [150, 58, 44]]];
  knobs.forEach(([x, col], i) => {
    const y = 0.808;
    const a = ring(x, y, cabF, 0.033, 8, "z", i), b = ring(x, y, 0.424, 0.027, 8, "z", i);
    const radial = (p) => new THREE.Vector3(p.x - x, p.y - y, 0.008);
    band("body", a, b, S.knob(col), radial);
    const cap = face("body", b.slice(0, 8), [0, 0, 1], S.knob(col));
    onPrint(cap, (c, T) => {
      const [px, py] = T.p([x, y, 0.424]);
      c.fillStyle = "rgba(230,224,200,0.8)";
      c.beginPath(); c.arc(px, py, 0.009 * T.k, 0, 7); c.fill();
    });
  });
  onPrint(rail, (c, T) => {
    const text = (s, x, y, size, col = "#33291c") => {
      const [px, py] = T.p([x, y, cabF]);
      c.fillStyle = col;
      c.font = `bold ${size * T.k}px sans-serif`;
      c.textAlign = "center";
      c.fillText(s, px, py);
    };
    ["GAS", "WATER", "AIR", "VAC"].forEach((s, i) => text(s, knobs[i][0], 0.762 + 0.004, 0.018));
    // vent slots
    for (let i = 0; i < 15; i++) {
      const [px, py] = T.p([-0.17 + i * 0.024, 0.835, cabF]);
      c.fillStyle = "rgb(52,40,26)";
      c.fillRect(px, py, 0.01 * T.k, 0.05 * T.k);
      c.fillStyle = "rgba(255,246,220,0.7)";
      c.fillRect(px + 0.01 * T.k, py, 0.003 * T.k, 0.05 * T.k);
    }
  });

  /* ------------------------------------------------------------- worktop */

  {
    const y0 = 0.86, y1 = 0.91;
    // front left corner broken off
    const o = [[-0.75, -0.425], [-0.75, 0.3], [-0.718, 0.318], [-0.708, 0.372], [-0.662, 0.368], [-0.628, 0.425], [0.75, 0.425], [0.75, -0.425]];
    const top = face("body", o.map(([x, z]) => [x, y1, z]), [0, 1, 0], S.top({ density: 0.9 }));
    face("body", o.map(([x, z]) => [x, y0, z]), [0, -1, 0], S.top({ density: 0.25 }));
    o.forEach((a, i) => {
      const b = o[(i + 1) % o.length];
      const n = [-(b[1] - a[1]), 0, b[0] - a[0]];
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (n[0] * mid[0] + n[2] * mid[1] < 0) { n[0] *= -1; n[2] *= -1; }
      const broken = i >= 1 && i <= 4;
      quad("body", [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], n,
        broken ? STONE : S.top({ base: [72, 76, 76], scratch: 30, density: i === 7 ? 0.4 : 0.9 }));
    });
    onPrint(top, (c, T) => {
      const at = (x, z) => T.p([x, y1, z]);
      // acid burns, dried pools, rings left by flasks
      stain(c, at(-0.34, 0.02), 0.15 * T.k, [178, 150, 86], 0.8);
      stain(c, at(-0.27, -0.06), 0.07 * T.k, [96, 158, 140], 0.9);
      stain(c, at(0.4, 0.12), 0.11 * T.k, [150, 82, 36], 0.85);
      stain(c, at(0.14, -0.2), 0.09 * T.k, [204, 200, 178], 0.5);
      stain(c, at(0.56, -0.18), 0.08 * T.k, [120, 140, 60], 0.7);
      for (const [x, z, r] of [[0.05, 0.16, 0.06], [0.11, 0.19, 0.055], [-0.5, 0.2, 0.045], [0.3, -0.05, 0.075]]) {
        const [px, py] = at(x, z);
        for (let i = 0; i < 260; i++) {
          const a = R(0, 6.28);
          if (noise(Math.cos(a) * 0.1 + x, Math.sin(a) * 0.1 + z, 0.3) < 0.4) continue;
          c.fillStyle = rgba([186, 180, 156], R(0.08, 0.28));
          c.fillRect(px + Math.cos(a) * (r + R(-0.004, 0.004)) * T.k, py + Math.sin(a) * (r + R(-0.004, 0.004)) * T.k, 3, 3);
        }
      }
      // cup drain
      const [dx, dy] = at(0.52, 0.0);
      c.fillStyle = "#96998f";
      c.beginPath(); c.ellipse(dx, dy, 0.065 * T.k, 0.065 * T.k, 0, 0, 7); c.fill();
      c.fillStyle = "#17140f";
      c.beginPath(); c.ellipse(dx, dy, 0.048 * T.k, 0.048 * T.k, 0, 0, 7); c.fill();
    });
  }

  // airfoil sill along the front, with a dent where something fell on it
  {
    const xs = [-0.66, -0.25, 0.1, 0.21, 0.34, 0.66];
    const dent = [0, 0, 0, 1, 0.1, 0];
    const prof = [[0.418, 0.91], [0.424, 0.938], [0.41, 0.955], [0.385, 0.958], [0.358, 0.944], [0.35, 0.91]];
    const rows = prof.map(([z, y], j) => xs.map((x, i) => {
      const lift = j > 0 && j < 5 ? 1 : 0;
      return [x, y - dent[i] * lift * 0.028, z - dent[i] * lift * 0.012];
    }));
    const hints = [[0, 0, 1], [0, 0.6, 0.8], [0, 1, 0.1], [0, 1, -0.4], [0, 0.3, -1]];
    for (let j = 0; j < 5; j++) band("body", rows[j], rows[j + 1], S.steel({ base: [158, 160, 148], edge: 0.55, scratch: 30, runs: 0 }), null, () => hints[j]);
    for (const [i, s] of [[0, -1], [xs.length - 1, 1]]) face("body", rows.map((r) => r[i]), [s, 0, 0], METAL);
  }

  /* --------------------------------------------- chamber and hood shell */

  const W2 = 0.74, FZ = 0.41, TOPY = 2.2, FY0 = 1.78, FY1 = 1.97, SZ = 0.08, CH = 0.016;
  const XF = W2 - CH; // the flat front stops here and turns the corner
  // the front profile, bottom to top: flat fascia, rounded shoulder, slope
  const lip = [[FZ, 0.91], [FZ, FY0], [FZ, FY1], [0.398, 2.012], [0.366, 2.047], [SZ, TOPY]];
  const slopeZ = (y) => 0.366 - (y - 2.047) * ((0.366 - SZ) / (TOPY - 2.047));
  for (const s of [-1, 1]) {
    const side = face("body", [[s * W2, 0.91, back], ...lip.filter((_, i) => i !== 1).map(([z, y]) => [s * W2, y, z - CH]), [s * W2, TOPY, back]], [s, 0, 0],
      S.enamel({ runs: 40, edge: 0.82, density: 0.85, scratch: 40 }));
    side.screws = [[s * W2, 0.95, 0.355], [s * W2, 1.4, 0.355], [s * W2, 1.85, 0.355], [s * W2, 0.95, -0.39], [s * W2, 1.55, -0.39], [s * W2, 2.14, -0.39]];
    side.seams = [[[s * W2, 1.78, back], [s * W2, 1.78, FZ - CH]], [[s * W2, 0.93, -0.12], [s * W2, 1.78, -0.12]]];

    const post = quad("body", [s * 0.7, 0.91, FZ], [s * XF, 0.91, FZ], [s * XF, FY0, FZ], [s * 0.7, FY0, FZ], [0, 0, 1],
      S.enamel({ edge: 1.0, runs: 0, density: 1.1 }));
    post.screws = [[s * 0.712, 1.02, FZ], [s * 0.712, 1.7, FZ]];
    quad("body", [s * 0.66, 0.91, 0.365], [s * 0.7, 0.91, FZ], [s * 0.7, FY0, FZ], [s * 0.66, FY0, 0.365], [-s, 0, 1], TRIM);

    const inner = quad("body", [s * 0.66, 0.91, -0.39], [s * 0.66, 0.91, 0.365], [s * 0.66, FY0, 0.365], [s * 0.66, FY0, -0.39], [-s, 0, 0],
      S.inner({ soot: [[s * 0.66, 1.78, -0.2, 0.55]], acid: s < 0 ? [[s * 0.66, 1.2, -0.08, 0.1]] : [[s * 0.66, 1.06, 0.1, 0.08]] }));
    inner.screws = [[s * 0.66, 1.0, 0.3], [s * 0.66, 1.7, 0.3], [s * 0.66, 1.35, -0.28]];
  }

  // fascia above the opening
  const fascia = quad("body", [-XF, FY0, FZ], [XF, FY0, FZ], [XF, FY1, FZ], [-XF, FY1, FZ], [0, 0, 1],
    S.enamel({ edge: 0.6, bottom: 0.55, runs: 34, density: 1.25, scratch: 40 }));
  fascia.screws = [[-0.7, 1.81, FZ], [0.7, 1.81, FZ], [-0.7, 1.945, FZ], [0.7, 1.945, FZ], [0.02, 1.95, FZ]];
  quad("body", [-W2, FY0, 0.365], [W2, FY0, 0.365], [W2, FY0, FZ], [-W2, FY0, FZ], [0, -1, 0], TRIM);

  for (const j of [2, 3]) {
    const row = (i) => [-XF, XF].map((x) => [x, lip[i][1], lip[i][0]]);
    band("body", row(j), row(j + 1), S.enamel({ edge: 0.3, bottom: 0, runs: 0, scratch: 10 }), null, () => [0, 0.5, 1]);
  }
  const slope = quad("body", [-XF, lip[4][1], lip[4][0]], [XF, lip[4][1], lip[4][0]], [XF, TOPY, SZ], [-XF, TOPY, SZ], [0, 1, 1],
    S.enamel({ edge: 0.7, bottom: 0.5, runs: 24, scratch: 20 }));
  for (const s of [-1, 1]) {
    band("body", lip.map(([z, y]) => [s * XF, y, z]), lip.map(([z, y]) => [s * W2, y, z - CH]),
      TRIM, null, () => [s, 0.3, 1]);
  }
  slope.screws = [[-0.69, 2.075, slopeZ(2.075)], [0.69, 2.075, slopeZ(2.075)], [-0.69, 2.17, slopeZ(2.17)], [0.69, 2.17, slopeZ(2.17)]];
  onPrint(slope, (c, T) => {
    // damp from the leaking roof
    for (const [x, y, r] of [[-0.45, 2.15, 0.14], [0.38, 2.1, 0.1]]) stain(c, T.p([x, y, slopeZ(y)]), r * T.k, [150, 116, 66], 0.5);
  });
  const roof = quad("body", [-W2, TOPY, SZ], [W2, TOPY, SZ], [W2, TOPY, back], [-W2, TOPY, back], [0, 1, 0],
    S.enamel({ base: [188, 180, 148], edge: 1.0, runs: 0, density: 0.6, soot: [[0.1, TOPY, -0.1, 0.4]] }));
  onPrint(roof, (c, T) => {
    for (let i = 0; i < 6; i++) stain(c, T.p([R(-0.65, 0.65), TOPY, R(-0.35, 0.05)]), R(0.04, 0.13) * T.k, [118, 96, 58], 0.55);
  });
  const rear = quad("body", [-W2, 0.91, back], [W2, 0.91, back], [W2, TOPY, back], [-W2, TOPY, back], [0, 0, -1],
    S.enamel({ base: [186, 180, 154], runs: 26, density: 0.45 }));
  rear.seams = [[[-0.45, 1.1, back], [0.45, 1.1, back]], [[-0.45, 1.6, back], [0.45, 1.6, back]], [[-0.45, 1.1, back], [-0.45, 1.6, back]], [[0.45, 1.1, back], [0.45, 1.6, back]]];

  // chamber: back, baffle, ceiling
  quad("body", [-0.66, 0.91, -0.39], [0.66, 0.91, -0.39], [0.66, FY0, -0.39], [-0.66, FY0, -0.39], [0, 0, 1], S.cavity({ base: [70, 62, 48], density: 0.3 }));
  // the baffle has sprung at its lower left corner
  const baffle = face("body", [[-0.645, 0.975, -0.285], [-0.3, 1.02, -0.335], [0.645, 1.02, -0.335], [0.645, 1.72, -0.335], [-0.645, 1.72, -0.335]], [0, 0, 1],
    S.inner({ edge: 0.95, runs: 30, density: 0.9, soot: [[-0.2, 1.7, -0.33, 0.62], [-0.24, 1.18, -0.33, 0.24], [0.5, 1.75, -0.33, 0.3]], acid: [[0.22, 1.42, -0.33, 0.12], [-0.45, 1.3, -0.33, 0.07]] }));
  baffle.screws = [[-0.6, 1.68, -0.335], [0.6, 1.68, -0.335], [0.6, 1.06, -0.335], [0, 1.68, -0.335], [0, 1.06, -0.335]];
  onPrint(baffle, (c, T) => {
    for (const y of [1.09, 1.52]) for (const x of [-0.3, 0.3]) {
      const [px, py] = T.p([x, y, -0.335]);
      c.fillStyle = "#14110c";
      c.fillRect(px - 0.23 * T.k, py - 0.016 * T.k, 0.46 * T.k, 0.032 * T.k);
      c.fillStyle = "rgba(230,222,190,0.6)";
      c.fillRect(px - 0.23 * T.k, py + 0.016 * T.k, 0.46 * T.k, 0.006 * T.k);
    }
  });
  quad("body", [-0.66, FY0, -0.39], [0.66, FY0, -0.39], [0.66, FY0, 0.365], [-0.66, FY0, 0.365], [0, -1, 0],
    S.inner({ base: [116, 106, 84], density: 0.35, soot: [[-0.2, FY0, -0.2, 0.5]] }));

  /* --------------------------------------------- fittings in the chamber */

  // swan neck tap and a gas nozzle
  const tube = (path, rad, sides, style, part = "body") => {
    const P = path.map(V);
    const rows = P.map((p, i) => {
      const d = new THREE.Vector3().subVectors(P[Math.min(i + 1, P.length - 1)], P[Math.max(i - 1, 0)]).normalize();
      const a = new THREE.Vector3(1, 0, 0);
      if (Math.abs(d.x) > 0.9) a.set(0, 1, 0);
      a.addScaledVector(d, -a.dot(d)).normalize();
      const b = new THREE.Vector3().crossVectors(d, a);
      const out = [];
      for (let k = 0; k <= sides; k++) {
        const t = (k / sides) * Math.PI * 2;
        out.push(p.clone().addScaledVector(a, Math.cos(t) * rad).addScaledVector(b, Math.sin(t) * rad).toArray());
      }
      return out;
    });
    for (let i = 0; i + 1 < rows.length; i++) {
      band(part, rows[i], rows[i + 1], style, (p, row) => new THREE.Vector3().subVectors(p, P[i + row]));
    }
    const end = new THREE.Vector3().subVectors(P[P.length - 1], P[P.length - 2]);
    face(part, rows[rows.length - 1].slice(0, sides), end.toArray(), style);
  };
  tube([[0.4, 1.12, -0.335], [0.4, 1.13, -0.27], [0.4, 1.25, -0.235], [0.4, 1.3, -0.17], [0.4, 1.27, -0.11], [0.4, 1.2, -0.095]], 0.014, 7, BRASS);
  tube([[0.66, 1.08, 0.13], [0.6, 1.08, 0.13], [0.57, 1.11, 0.13]], 0.015, 6, BRASS);
  box("body", [0.365, 1.105, -0.335], [0.435, 1.135, -0.31], { all: BRASS }, "z");
  box("body", [0.29, 1.107, -0.315], [0.365, 1.127, -0.3], { all: BRASS });

  /* -------------------------------------------------- the fascia fittings */

  onPrint(fascia, (c, T) => {
    const at = (x, y) => T.p([x, y, FZ]);
    const text = (s, x, y, size, col = "#322a1e", font = "bold", align = "center") => {
      const [px, py] = at(x, y);
      c.fillStyle = col;
      c.font = `${font} ${size * T.k}px sans-serif`;
      c.textAlign = align;
      c.fillText(s, px, py);
    };
    const plate = (x0, y0, x1, y1, col) => {
      const [px, py] = at(x0, y1), [qx, qy] = at(x1, y0);
      c.fillStyle = col;
      c.fillRect(px, py, qx - px, qy - py);
    };
    // pressed line
    plate(-0.72, 1.803, 0.72, 1.81, "rgba(80,62,36,0.5)");
    plate(-0.72, 1.797, 0.72, 1.803, "rgba(255,246,216,0.6)");
    // maker's plate (invented)
    plate(-0.66, 1.885, -0.42, 1.955, "#34515a");
    text("CALDMERE", -0.54, 1.919, 0.036, "#d8d8c4");
    text("LABORATORY FITTINGS · FC5", -0.54, 1.896, 0.0135, "#d8d8c4");
    // warning strip
    plate(-0.66, 1.818, -0.42, 1.87, "#c9a02e");
    for (let i = 0; i < 4; i++) {
      c.fillStyle = "#2b2318";
      c.beginPath();
      const x = -0.66 + i * 0.012;
      const y0 = 1.818, y1 = 1.87;
      c.moveTo(...at(x, y0)); c.lineTo(...at(x + 0.006, y0)); c.lineTo(...at(x + 0.03, y1)); c.lineTo(...at(x + 0.024, y1));
      c.fill();
    }
    text("KEEP SASH LOW", -0.51, 1.836, 0.023);
    // switch plate
    plate(0.53, 1.835, 0.69, 1.94, "#8d9088");
    text("FAN", 0.575, 1.912, 0.019);
    text("LAMP", 0.65, 1.912, 0.019);
    text("AIRFLOW", 0.41, 1.813, 0.022);
    text("4", 0.2, 1.845, 0.1, "rgba(44,34,24,0.85)");
  });

  // airflow gauge
  {
    const x = 0.41, y = 1.9;
    const a = ring(x, y, FZ, 0.064, 12, "z"), b = ring(x, y, 0.428, 0.056, 12, "z");
    band("body", a, b, METAL, (p) => new THREE.Vector3(p.x - x, p.y - y, 0.02));
    const dial = face("body", b.slice(0, 12), [0, 0, 1], S.paper({ base: [204, 198, 168], density: 1.6 }));
    onPrint(dial, (c, T) => {
      const [px, py] = T.p([x, y, 0.428]), k = T.k;
      c.strokeStyle = "#5d625c"; c.lineWidth = 0.012 * k;
      c.beginPath(); c.arc(px, py, 0.053 * k, 0, 7); c.stroke();
      c.strokeStyle = "#a4432c"; c.lineWidth = 0.01 * k;
      c.beginPath(); c.arc(px, py + 0.01 * k, 0.036 * k, Math.PI * 1.15, Math.PI * 1.45); c.stroke();
      c.strokeStyle = "#2a251c"; c.lineWidth = 2;
      for (let i = 0; i <= 8; i++) {
        const t = Math.PI * (1.12 + (i / 8) * 0.76);
        c.beginPath();
        c.moveTo(px + Math.cos(t) * 0.03 * k, py + 0.01 * k + Math.sin(t) * 0.03 * k);
        c.lineTo(px + Math.cos(t) * 0.042 * k, py + 0.01 * k + Math.sin(t) * 0.042 * k);
        c.stroke();
      }
      c.lineWidth = 0.004 * k;
      c.beginPath(); c.moveTo(px, py + 0.012 * k); c.lineTo(px - 0.034 * k, py - 0.006 * k); c.stroke();
      c.fillStyle = "#2a251c";
      c.beginPath(); c.arc(px, py + 0.012 * k, 0.007 * k, 0, 7); c.fill();
      c.strokeStyle = "rgba(255,255,255,0.7)"; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(px + 0.045 * k, py - 0.03 * k); c.lineTo(px + 0.008 * k, py - 0.002 * k); c.lineTo(px + 0.02 * k, py + 0.05 * k); c.stroke();
    });
  }
  box("body", [0.565, 1.852, FZ], [0.585, 1.887, 0.432], { all: METAL }, "z");
  box("body", [0.64, 1.843, FZ], [0.66, 1.866, 0.425], { all: RUSTY }, "z");

  // a hand-written sign, one corner come unstuck
  {
    const P = [[-0.34, 1.8, 0.413], [-0.02, 1.788, 0.413], [0.0, 1.95, 0.414], [-0.29, 1.964, 0.414], [-0.335, 1.925, 0.44]];
    const sheet = region(S.paper({ density: 1.3 }), 0.35, 0.185, {
      poly: [[0.005, 0.015], [0.325, 0.003], [0.345, 0.165], [0.055, 0.179], [0.01, 0.14]],
      wy0: 1.785, wdy: 1,
      to2: (p) => [p.x + 0.345, p.y - 1.785],
    });
    const at = P.map((p) => V(p));
    const n = new THREE.Vector3(0, 0, 1);
    for (const f of [[0, 1, 2], [0, 2, 3], [0, 3, 4]]) tri("body", f.map((i) => at[i]), f.map((i) => sheet.to2(at[i])), sheet, 0, [n, n, n]);
    onPrint(sheet, (c, T) => {
      const [px, py] = T.p([-0.17, 1.872, FZ]), k = T.k;
      c.save();
      c.translate(px, py);
      c.rotate(-0.045);
      c.textAlign = "center";
      c.fillStyle = "#7d2a1e";
      c.font = `bold ${0.052 * k}px "Marker Felt", "Comic Sans MS", cursive`;
      c.fillText("DO NOT USE", 0, -0.02 * k);
      c.fillStyle = "#2e2a26";
      c.font = `${0.031 * k}px "Marker Felt", "Comic Sans MS", cursive`;
      c.fillText("fan is dead,", 0, 0.022 * k);
      c.fillText("roof is leaking", 0, 0.056 * k);
      c.restore();
      c.fillStyle = "rgba(150,130,80,0.55)"; // old tape
      c.fillRect(px + 0.09 * k, py - 0.09 * k, 0.07 * k, 0.035 * k);
      stain(c, [px + 0.1 * k, py + 0.05 * k], 0.07 * k, [130, 90, 44], 0.55);
    });
  }

  /* --------------------------------------------------------- duct collar */

  {
    const cz = -0.16, N = 12, y0 = TOPY, y1 = 2.3;
    const galv = S.steel({ base: [128, 134, 132], edge: 0.85, runs: 14, scratch: 16 });
    const circle = (r, y, bent) => {
      const pts = ring(0, y, cz, r, N, "y");
      if (bent) {
        // knocked in at the front left
        for (const [i, d] of [[3, 0.55], [4, 1], [5, 0.5]]) {
          pts[i] = [pts[i][0] * (1 - 0.3 * d), pts[i][1] - 0.052 * d, cz + (pts[i][2] - cz) * (1 - 0.34 * d)];
        }
      }
      return pts;
    };
    const out = (p) => new THREE.Vector3(p.x, 0, p.z - cz);
    const inw = (p) => new THREE.Vector3(-p.x, 0, cz - p.z);
    const up = () => new THREE.Vector3(0, 1, 0);
    // flange
    band("body", circle(0.215, y0), circle(0.215, y0 + 0.016), RUSTY, out);
    band("body", circle(0.215, y0 + 0.016), circle(0.175, y0 + 0.016), galv, up);
    band("body", circle(0.17, y0 + 0.016), circle(0.17, y1, true), galv, out);
    band("body", circle(0.17, y1, true), circle(0.152, y1, true), RUSTY, up);
    band("body", circle(0.152, y1, true), circle(0.152, y0 + 0.004), S.cavity({ base: [64, 54, 40], density: 0.45 }), inw);
    face("body", circle(0.152, y0 + 0.004).slice(0, N), [0, 1, 0], S.cavity({ base: [28, 22, 16], density: 0.3 }));
  }

  /* ---------------------------------------------------------------- sash */

  {
    const X = 0.668, H = 0.65, T = 0.013;
    const bar = (a, b, skip = "") => box("sash", a, b, { all: FRAME }, skip);
    bar([-X, 0, -T], [-0.622, H, T], "x");
    bar([0.622, 0, -T], [X, H, T], "X");
    const low = box("sash", [-0.622, 0, -T], [0.622, 0.058, T], { Z: S.steel({ base: [150, 156, 150], edge: 0.8, runs: 10, density: 1.2 }), all: FRAME }, "xX");
    low.Z.screws = [[-0.59, 0.03, T], [0.59, 0.03, T], [0, 0.03, T]];
    bar([-0.622, H - 0.05, -T], [0.622, H, T], "xX");
    bar([-0.02, 0.058, -T], [0.02, H - 0.05, T], "yY");
    // long pull under the bottom rail, bent down at one end
    const zs = [T, T + 0.028];
    const xs = [-0.46, 0.22, 0.46], ys = [0.006, 0.006, -0.012];
    const row = (dy, z) => xs.map((x, i) => [x, ys[i] + dy, z]);
    band("sash", row(0, zs[1]), row(0.024, zs[1]), METAL, null, () => [0, 0, 1]);
    band("sash", row(0.024, zs[0]), row(0.024, zs[1]), METAL, null, () => [0, 1, 0]);
    band("sash", row(0, zs[0]), row(0, zs[1]), RUSTY, null, () => [0, -1, 0]);
    for (const i of [0, 2]) face("sash", [[xs[i], ys[i], zs[0]], [xs[i], ys[i], zs[1]], [xs[i], ys[i] + 0.024, zs[1]], [xs[i], ys[i] + 0.024, zs[0]]], [i ? 1 : -1, 0, 0], RUSTY);

    // panes: the left one is smashed
    // most of the pane is out; long shards still stand in the frame
    const hole = [[-0.592, 0.49], [-0.535, 0.345], [-0.594, 0.215], [-0.556, 0.092], [-0.452, 0.128], [-0.382, 0.268], [-0.322, 0.104],
      [-0.19, 0.082], [-0.062, 0.122], [-0.135, 0.215], [-0.05, 0.305], [-0.058, 0.55], [-0.2, 0.575], [-0.262, 0.43], [-0.35, 0.56], [-0.51, 0.58]];
    const holeP = hole.map(([x, y]) => [x, y, 0]);
    const holeCracks = [[-0.594, 0.215, 3.3, 0.04], [-0.556, 0.092, 3.9, 0.07], [-0.452, 0.128, 4.6, 0.08], [-0.19, 0.082, 4.9, 0.05],
      [-0.062, 0.122, -0.6, 0.07], [-0.135, 0.215, 0.1, 0.11]];
    face("sash", [[-0.625, 0.055, 0], [-0.018, 0.055, 0], [-0.018, 0.605, 0], [-0.625, 0.605, 0]], [0, 0, 1], S.glass({ hole, cracks: holeCracks }), [holeP]);
    face("sash", [[0.018, 0.055, 0], [0.625, 0.055, 0], [0.625, 0.605, 0], [0.018, 0.605, 0]], [0, 0, 1], S.glass({ cracks: [[0.62, 0.06, 2.45, 0.26]] }));
  }

  /* ------------------------------------------------------------ outer sides */

  // right: isolator box and its conduit, pulled out of the roof end
  {
    const b = box("body", [0.74, 1.13, 0.06], [0.775, 1.33, 0.2], { all: TRIM, X: S.steel({ base: [128, 134, 126], edge: 1.0, density: 1 }) }, "x");
    b.X.screws = [[0.775, 1.15, 0.08], [0.775, 1.31, 0.18]];
    onPrint(b.X, (c, T) => {
      const [px, py] = T.p([0.775, 1.245, 0.13]), k = T.k;
      c.fillStyle = "#a63a28";
      c.beginPath(); c.arc(px, py, 0.033 * k, 0, 7); c.fill();
      c.fillStyle = "#262019";
      c.fillRect(px - 0.009 * k, py - 0.032 * k, 0.018 * k, 0.064 * k);
      c.font = `bold ${0.024 * k}px sans-serif`;
      c.textAlign = "center";
      c.fillText("ISOLATE", px, py + 0.066 * k);
    });
    tube([[0.757, 1.33, 0.1], [0.757, 1.98, 0.1], [0.757, 2.07, 0.05], [0.757, 2.09, -0.1], [0.79, 2.135, -0.17]], 0.015, 6, RUSTY);
    tube([[0.757, 0.93, 0.15], [0.757, 1.13, 0.15]], 0.015, 6, RUSTY);
    for (const y of [1.55, 1.86]) box("body", [0.74, y, 0.075], [0.776, y + 0.024, 0.125], { all: METAL }, "x");
  }
  // left: a screwed-on access plate with vent slots, hanging by three screws
  {
    const x = -0.752;
    const plate = face("body", [[x, 1.08, -0.3], [x, 1.045, 0.03], [x, 1.43, 0.058], [x, 1.465, -0.272]], [-1, 0, 0],
      S.enamel({ base: [200, 194, 166], edge: 1.0, runs: 10, density: 0.85 }));
    plate.screws = [[x, 1.11, -0.27], [x, 1.41, 0.035], [x, 1.435, -0.248]];
    const rim = [[1.08, -0.3], [1.045, 0.03], [1.43, 0.058], [1.465, -0.272]];
    rim.forEach(([y, z], i) => {
      const [y2, z2] = rim[(i + 1) % 4];
      quad("body", [-W2, y, z], [-W2, y2, z2], [x, y2, z2], [x, y, z], [0, y + y2 - 2.51, z + z2 + 0.242], RUSTY);
    });
    onPrint(plate, (c, T) => {
      for (let i = 0; i < 7; i++) {
        const y = 1.16 + i * 0.034;
        c.strokeStyle = "rgb(46,34,22)";
        c.lineWidth = 0.012 * T.k;
        c.beginPath(); c.moveTo(...T.p([x, y - 0.012, -0.23])); c.lineTo(...T.p([x, y + 0.012, -0.01])); c.stroke();
      }
    });
  }
  rear.screws = [[-0.43, 1.12, back], [0.43, 1.12, back], [-0.43, 1.58, back], [0.43, 1.58, back], [-0.68, 2.14, back], [0.68, 2.14, back], [0, 2.14, back], [-0.68, 0.96, back], [0.68, 0.96, back]];

  /* --------------------------------------------------------------- atlas */

  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.fillStyle = "#8a826a";
  ctx.fillRect(0, 0, SIZE, SIZE);

  // shelf packing at the biggest scale that fits
  function pack(k) {
    const list = regions.map((r) => {
      const d = k * (r.style.density ?? 1);
      let w = Math.ceil(r.W * d), h = Math.ceil(r.H * d);
      w = Math.max(w, 4); h = Math.max(h, 4);
      return { r, d, w: w + PAD * 2, h: h + PAD * 2 };
    }).sort((a, b) => b.h - a.h || b.w - a.w);
    const shelves = [];
    let bottom = 0;
    for (const it of list) {
      if (it.w > SIZE) return null;
      let s = shelves.find((s) => s.h >= it.h && s.x + it.w <= SIZE && it.h > s.h * 0.45);
      if (!s) {
        if (bottom + it.h <= SIZE) {
          s = { y: bottom, h: it.h, x: 0 };
          bottom += it.h;
          shelves.push(s);
        } else {
          s = shelves.find((s) => s.h >= it.h && s.x + it.w <= SIZE);
          if (!s) return null;
        }
      }
      it.x = s.x; it.y = s.y;
      s.x += it.w;
    }
    return list;
  }
  let k = 900, packed = null;
  while (!(packed = pack(k))) k *= 0.975;
  for (const it of packed) Object.assign(it.r, { px: it.x, py: it.y, pw: it.w, ph: it.h, k: it.d });

  /* ------------------------------------------------------------ painting */

  function stain(c, [px, py], rad, col, strength) {
    const ox = R(0, 9), oy = R(0, 9);
    const edge = (a) => rad * (0.45 + 0.95 * noise(ox + Math.cos(a) * 0.12, oy + Math.sin(a) * 0.12, 0.6));
    const n = Math.min(900, Math.floor(rad * rad * 0.09) + 120);
    for (let i = 0; i < n; i++) {
      const a = R(0, 6.283), t = Math.sqrt(rand());
      const d = edge(a) * t;
      c.fillStyle = rgba(col, R(0.03, 0.14) * strength);
      c.beginPath();
      c.arc(px + Math.cos(a) * d, py + Math.sin(a) * d, R(0.06, 0.2) * rad, 0, 7);
      c.fill();
    }
    for (let i = 0; i < 420; i++) {
      const a = (i / 420) * 6.283;
      const d = edge(a) + R(-0.05, 0.05) * rad;
      c.fillStyle = rgba([col[0] * 0.5 | 0, col[1] * 0.48 | 0, col[2] * 0.45 | 0], R(0.1, 0.45) * strength);
      c.fillRect(px + Math.cos(a) * d, py + Math.sin(a) * d, R(1, 3.5), R(1, 3.5));
    }
  }

  function drip(c, x, y, len, w, col, a) {
    const g = c.createLinearGradient(0, y, 0, y + len);
    g.addColorStop(0, rgba(col, a));
    g.addColorStop(0.55, rgba(col, a * 0.55));
    g.addColorStop(1, rgba(col, 0));
    c.strokeStyle = g;
    c.lineCap = "round";
    let cx = x, cy = y;
    const steps = 6;
    for (let i = 0; i < steps; i++) {
      const nx = cx + R(-1, 1), ny = cy + len / steps;
      c.lineWidth = Math.max(1, w * (1 - (i / steps) * 0.7));
      c.beginPath(); c.moveTo(cx, cy); c.lineTo(nx, ny); c.stroke();
      cx = nx; cy = ny;
    }
  }

  function soft(c, x, y, rad, col, a) {
    const g = c.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, rgba(col, a));
    g.addColorStop(1, rgba(col, 0));
    c.fillStyle = g;
    c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  function toolsFor(r) {
    const x0 = r.px + PAD, y0 = r.py + PAD, hpx = r.H * r.k;
    return {
      k: r.k,
      x: (u) => x0 + u * r.k,
      y: (v) => y0 + hpx - v * r.k,
      p: (w) => {
        const q = r.to2(V(w));
        return [x0 + q[0] * r.k, y0 + hpx - q[1] * r.k];
      },
    };
  }

  function segDist(u, v, s) {
    const dx = s[2] - s[0], dy = s[3] - s[1];
    let t = ((u - s[0]) * dx + (v - s[1]) * dy) / (dx * dx + dy * dy || 1);
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    return Math.hypot(u - s[0] - dx * t, v - s[1] - dy * t);
  }

  function weather(r, T) {
    const st = r.style;
    const img = ctx.getImageData(r.px, r.py, r.pw, r.ph);
    const d = img.data;
    const edges = [];
    const poly = r.poly;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      edges.push([a[0], a[1], b[0], b[1]]);
    }
    const seams = (r.seams || []).map(([a, b]) => [...r.to2(V(a)), ...r.to2(V(b))]);
    const spots = (r.screws || []).map((s) => r.to2(V(s)));
    const soots = (st.soot || []).map(([x, y, z, rad]) => [...r.to2(V([x, y, z])), rad]);
    const ou = R(0, 20), ov = R(0, 20);
    const type = st.type;
    const paint = type === "enamel" || type === "inner";
    const hpx = r.H * r.k;

    for (let j = 0; j < r.ph; j++) {
      const v = (hpx - (j - PAD + 0.5)) / r.k;
      const wy = r.wy0 + v * r.wdy;
      for (let i = 0; i < r.pw; i++) {
        const u = (i - PAD + 0.5) / r.k;
        const o = (j * r.pw + i) * 4;
        let cr = d[o], cg = d[o + 1], cb = d[o + 2];
        const U = u + ou, W = v + ov;

        // 1. faded base: broad blotches, darker low down
        const broad = noise(U, W, 3.1);
        const mid = noise(U + 7, W + 3, 0.9);
        let shade = 1 + (broad - 0.5) * 0.24 + (mid - 0.5) * 0.14 + (clamp(wy / 2.3) - 0.55) * 0.12;
        cr *= shade; cg *= shade; cb *= shade;
        if (paint) {
          const yellow = smooth(0.42, 0.75, noise(U + 13, W + 17, 1.7));
          cr += yellow * 2; cg -= yellow * 7; cb -= yellow * 22;
        }

        let dEdge = 9;
        for (const e of edges) dEdge = Math.min(dEdge, segDist(u, v, e));
        let dSeam = 9;
        for (const e of seams) dSeam = Math.min(dSeam, segDist(u, v, e));
        let dSpot = 9;
        for (const s of spots) dSpot = Math.min(dSpot, Math.hypot(u - s[0], v - s[1]));

        // 3. grime where water and dirt sit
        const low = smooth(1.0, 0.0, wy);
        let grime = low * 0.44 + Math.exp(-dEdge / 0.035) * 0.3 + Math.exp(-dSeam / 0.016) * 0.55 + Math.exp(-dSpot / 0.026) * 0.4;
        grime *= 0.35 + 1.3 * noise(U + 3, W + 9, 0.55);
        grime = Math.min(grime, 0.72) * (type === "paper" ? 0.4 : 1);
        cr += (78 - cr) * grime; cg += (64 - cg) * grime; cb += (42 - cb) * grime;

        // 2. fine grain
        const g = (noise(U, W, 0.16) - 0.5) * 26 + (rand() - 0.5) * 20;
        cr += g; cg += g; cb += g * 0.92;
        const speck = rand();
        if (speck < 0.012) { cr *= 0.66; cg *= 0.64; cb *= 0.6; }
        else if (speck > 0.993) { cr += 30; cg += 28; cb += 22; }

        // 4 and 5. worn edges, chips, rust
        const wu = u + (noise(U + 5, W, 0.35) - 0.5) * 0.05;
        const wv = v + (noise(U, W + 5, 0.35) - 0.5) * 0.05;
        if (paint || type === "steel") {
          let dE = 9;
          for (const e of edges) dE = Math.min(dE, segDist(wu, wv, e));
          const foot = r.wdy > 0.3 ? Math.exp(-Math.max(0, wy - 0.1) / 0.11) : 0;
          const rim = r.wdy > 0.3 ? Math.exp(-Math.abs(wy - 0.91) / 0.035) * 0.35 : 0;
          const heat = st.edge * Math.exp(-dE / 0.019) * (0.55 + 0.9 * noise(U + 9, W + 2, 1.1))
            + st.bottom * (Math.exp(-Math.max(0, wv) / 0.05) * 0.4 + foot * 0.85)
            + rim + Math.exp(-dSeam / 0.011) * 0.7 + Math.exp(-dSpot / 0.017) * 0.95;
          const n = noise(wu * 1 + ou, wv + ov, 0.62) * 0.7 + noise(wv + ou, wu + ov, 0.19) * 0.3;
          const c = n + heat * 0.36 - 0.808;
          if (c > 0) {
            const depth = smooth(0, 0.09, c);
            const tone = noise(U + 1, W + 11, 0.23);
            // brown, umber heart, orange flecks
            let rr = 134 - 66 * depth, rg = 82 - 45 * depth, rb = 44 - 23 * depth;
            rr += (tone - 0.5) * 70; rg += (tone - 0.5) * 44; rb += (tone - 0.5) * 20;
            if (noise(U * 1.7, W * 1.7, 0.09) > 0.7) { rr = 172; rg = 96; rb = 36; }
            const pit = rand();
            if (pit < 0.09) { rr *= 0.5; rg *= 0.5; rb *= 0.5; }
            cr = rr + g * 0.7; cg = rg + g * 0.5; cb = rb + g * 0.3;
          } else if (c > -0.014) {
            if (paint) { cr = cr * 0.4 + 236 * 0.6; cg = cg * 0.4 + 228 * 0.6; cb = cb * 0.4 + 198 * 0.6; }
          } else if (c > -0.1) {
            const a = (1 + (c + 0.014) / 0.086) * 0.5 * noise(U + 2, W + 4, 0.28);
            cr += (150 - cr) * a; cg += (98 - cg) * a; cb += (42 - cb) * a;
          }
        } else if (type === "top") {
          if (noise(wu + ou, wv + ov, 0.4) + Math.exp(-dEdge / 0.008) * 0.3 > 0.86) { cr += 62; cg += 60; cb += 54; }
          // damp dust
          const dust = smooth(0.4, 0.78, noise(U + 4, W + 8, 0.8)) * 0.42;
          cr += (138 - cr) * dust; cg += (128 - cg) * dust; cb += (102 - cb) * dust;
        } else if (type === "stone") {
          const s = (noise(U, W, 0.07) - 0.5) * 80;
          cr += s; cg += s; cb += s;
        } else if (type === "brass") {
          const green = smooth(0.48, 0.72, noise(U + 6, W + 1, 0.22));
          cr += (80 - cr) * green * 0.85; cg += (128 - cg) * green * 0.85; cb += (102 - cb) * green * 0.85;
          const brown = smooth(0.5, 0.75, noise(U + 16, W + 21, 0.3));
          cr += (70 - cr) * brown * 0.7; cg += (44 - cg) * brown * 0.7; cb += (26 - cb) * brown * 0.7;
        } else if (type === "paper") {
          const age = Math.exp(-dEdge / 0.022) * 0.55 + smooth(0.55, 0.8, noise(U, W, 0.2)) * 0.35;
          cr += (132 - cr) * age; cg += (96 - cg) * age; cb += (48 - cb) * age;
          if (noise(U + 8, W + 8, 0.12) > 0.77) { cr -= 36; cg -= 46; cb -= 44; }
        }
        for (const [su, sv, rad] of soots) {
          const dx = (u - su) * 1.15, dy = (v - sv) * (v > sv ? 0.6 : 1.3);
          const q = Math.hypot(dx, dy) / rad + (noise(U * 1.3, W * 0.55, 0.5) - 0.5) * 1.3 + (noise(U + 31, W, 0.11) - 0.5) * 0.45;
          const a = smooth(1.05, 0.05, q) * 0.8;
          cr += (24 - cr) * a; cg += (19 - cg) * a; cb += (13 - cb) * a;
        }
        d[o] = cr; d[o + 1] = cg; d[o + 2] = cb; d[o + 3] = 255;
      }
    }
    ctx.putImageData(img, r.px, r.py);
  }

  function dress(r, T) {
    const st = r.style;
    const area = r.W * r.H;
    const paint = st.type === "enamel" || st.type === "inner" || st.type === "steel";
    const vertical = r.wdy > 0.3;

    // acid stains and their runs
    for (const [x, y, z, rad] of st.acid || []) {
      const [px, py] = T.p([x, y, z]);
      stain(ctx, [px, py], rad * T.k, [170, 112, 30], 1);
      stain(ctx, [px + rad * 0.15 * T.k, py - rad * 0.1 * T.k], rad * 0.45 * T.k, [214, 206, 150], 0.75);
      for (let i = 0; i < 11; i++) drip(ctx, px + R(-0.8, 0.8) * rad * T.k, py + R(0, 0.7) * rad * T.k, R(0.06, 0.34) * T.k, R(0.004, 0.012) * T.k, i % 3 ? [140, 88, 26] : [88, 108, 50], R(0.4, 0.8));
    }

    if (paint && st.runs && vertical) {
      const sources = [];
      const n = Math.ceil(st.runs * Math.min(1.6, r.W / 0.7));
      for (let i = 0; i < n; i++) sources.push([R(0, r.W), r.H - R(0, 0.012), R(0.03, 0.3)]);
      for (const s of r.screws || []) {
        const q = r.to2(V(s));
        for (let i = 0; i < 3; i++) sources.push([q[0] + R(-0.006, 0.006), q[1], R(0.04, 0.2)]);
      }
      for (const [a, b] of r.seams || []) {
        const p = r.to2(V(a)), q = r.to2(V(b));
        for (let i = 0; i < 9; i++) {
          const t = rand();
          sources.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, R(0.03, 0.18)]);
        }
      }
      for (const [u, v, len] of sources) {
        const long = rand() < 0.12 ? 2 : 1;
        const col = rand() < 0.3 ? [156, 86, 30] : [104, 62, 30];
        drip(ctx, T.x(u), T.y(v), len * long * T.k, R(0.002, 0.007) * T.k, col, R(0.25, 0.7));
        if (rand() < 0.5) soft(ctx, T.x(u), T.y(v), R(0.008, 0.02) * T.k, [96, 52, 24], 0.55);
      }
    }

    // 6. scratches and scuffs
    const count = Math.ceil((st.scratch || 0) * Math.min(1.5, 0.25 + area));
    for (let i = 0; i < count; i++) {
      const u = R(0, r.W), v = vertical ? r.H * Math.pow(rand(), 1.6) : R(0, r.H);
      const a = R(-0.5, 0.5) + (rand() < 0.2 ? 1.4 : 0), len = R(0.008, 0.07) * T.k;
      const pale = rand() < (st.type === "top" ? 0.7 : 0.55);
      const soften = st.type === "top" ? 0.55 : 1;
      ctx.strokeStyle = pale ? `rgba(252,246,224,${R(0.25, 0.6) * soften})` : `rgba(52,40,26,${R(0.25, 0.6)})`;
      ctx.lineWidth = R(0.8, 1.8);
      ctx.beginPath();
      ctx.moveTo(T.x(u), T.y(v));
      ctx.quadraticCurveTo(T.x(u) + Math.cos(a) * len * 0.5 + R(-2, 2), T.y(v) + Math.sin(a) * len * 0.5, T.x(u) + Math.cos(a) * len, T.y(v) + Math.sin(a) * len);
      ctx.stroke();
    }

    // screws
    for (const s of r.screws || []) {
      const [px, py] = T.p(s);
      const rad = Math.max(2.5, 0.008 * T.k);
      ctx.fillStyle = "rgba(40,24,12,0.8)";
      ctx.beginPath(); ctx.arc(px + 1, py + 1.5, rad * 1.15, 0, 7); ctx.fill();
      ctx.fillStyle = "#8b6b48";
      ctx.beginPath(); ctx.arc(px, py, rad, 0, 7); ctx.fill();
      ctx.strokeStyle = "rgba(30,20,10,0.9)";
      ctx.lineWidth = Math.max(1, rad * 0.3);
      const a = R(0, 3);
      ctx.beginPath(); ctx.moveTo(px - Math.cos(a) * rad * 0.8, py - Math.sin(a) * rad * 0.8); ctx.lineTo(px + Math.cos(a) * rad * 0.8, py + Math.sin(a) * rad * 0.8); ctx.stroke();
    }
    // pressed seams
    for (const [a, b] of r.seams || []) {
      const p = T.p(a), q = T.p(b);
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = "rgba(48,30,16,0.75)";
      ctx.beginPath(); ctx.moveTo(...p); ctx.lineTo(...q); ctx.stroke();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = "rgba(246,238,208,0.5)";
      ctx.beginPath(); ctx.moveTo(p[0] + 2, p[1] + 2); ctx.lineTo(q[0] + 2, q[1] + 2); ctx.stroke();
    }
  }

  function glassPaint(r, T) {
    const st = r.style, x = r.px, y = r.py, w = r.pw, h = r.ph, c = ctx;
    c.clearRect(x, y, w, h);
    c.fillStyle = "rgba(150,172,154,0.21)";
    c.fillRect(x, y, w, h);
    // cloud
    for (let i = 0; i < 46; i++) soft(c, x + R(0, w), y + h * Math.pow(rand(), 0.7), R(0.03, 0.13) * T.k, [180, 180, 150], R(0.05, 0.17));
    // grime in the frame's edges, thickest along the bottom
    for (let i = 0; i < 1500; i++) {
      const side = rand();
      let px, py;
      if (side < 0.55) { px = x + R(0, w); py = y + h - Math.pow(rand(), 2) * 0.1 * T.k * (0.3 + 1.8 * noise(px / T.k, 3, 0.5)); }
      else if (side < 0.85) { px = side < 0.7 ? x + Math.pow(rand(), 3) * 0.06 * T.k : x + w - Math.pow(rand(), 3) * 0.06 * T.k; py = y + R(0, h); }
      else { px = x + R(0, w); py = y + Math.pow(rand(), 2) * 0.05 * T.k; }
      c.fillStyle = rgba(rand() < 0.3 ? [120, 92, 50] : [146, 134, 96], R(0.04, 0.16));
      c.beginPath(); c.arc(px, py, R(0.004, 0.018) * T.k, 0, 7); c.fill();
    }
    // runs from the leak
    for (let i = 0; i < 18; i++) drip(c, x + R(0, w), y + R(0, h * 0.55), R(0.08, 0.34) * T.k, R(0.003, 0.009) * T.k, [160, 140, 92], R(0.2, 0.45));
    // wiped smears
    c.lineCap = "round";
    for (let i = 0; i < 40; i++) {
      const cx = x + R(0.15, 0.55) * w, cy = y + R(0.62, 0.92) * h, len = R(0.05, 0.16) * T.k;
      c.strokeStyle = `rgba(214,220,206,${R(0.02, 0.055)})`;
      c.lineWidth = R(0.004, 0.016) * T.k;
      c.beginPath(); c.moveTo(cx, cy); c.quadraticCurveTo(cx + len * 0.5, cy - len * 0.45, cx + len, cy - len * R(0.4, 0.6)); c.stroke();
    }
    // soft glints
    for (const [f, wd, a] of [[0.16, 0.035, 0.16], [0.23, 0.012, 0.2], [0.78, 0.022, 0.13]]) {
      const g = c.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0.05, "rgba(240,248,244,0)");
      g.addColorStop(0.5, `rgba(240,248,244,${a})`);
      g.addColorStop(0.95, "rgba(240,248,244,0)");
      c.strokeStyle = g;
      c.lineWidth = wd * T.k;
      c.beginPath(); c.moveTo(x + w * f + 0.05 * T.k, y); c.lineTo(x + w * f - 0.05 * T.k, y + h); c.stroke();
    }
    const line = (a, b, col, width) => {
      c.strokeStyle = col; c.lineWidth = width;
      c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
    };
    const crack = (from, ang, len, depth) => {
      let p = from, a = ang;
      for (let i = 0; i < 5; i++) {
        a += R(-0.45, 0.45);
        const q = [p[0] + Math.cos(a) * len * 0.2, p[1] - Math.sin(a) * len * 0.2];
        line([p[0] + 1.2, p[1] + 1.2], [q[0] + 1.2, q[1] + 1.2], "rgba(30,42,34,0.5)", 1);
        line(p, q, "rgba(218,236,226,0.7)", 1);
        if (depth && i === 2) crack(q, a + (rand() < 0.5 ? 0.8 : -0.8), len * 0.5, 0);
        p = q;
      }
    };
    for (const [cx, cy, a, len] of st.cracks || []) crack(T.p([cx, cy, 0]), a, len * T.k, 1);
    if (st.hole) {
      const pts = st.hole.map(([hx, hy]) => T.p([hx, hy, 0]));
      pts.forEach((p, i) => {
        const q = pts[(i + 1) % pts.length];
        line(p, q, "rgba(112,154,134,0.6)", 0.024 * T.k);
        line(p, q, "rgba(218,242,228,0.95)", 0.0075 * T.k);
      });
    }
    // glass edge in the frame reads a little darker
    c.strokeStyle = "rgba(96,116,100,0.5)";
    c.lineWidth = 0.02 * T.k;
    c.strokeRect(x + PAD, y + PAD, w - PAD * 2, h - PAD * 2);
  }

  for (const r of regions) {
    const T = toolsFor(r);
    ctx.save();
    ctx.beginPath();
    ctx.rect(r.px, r.py, r.pw, r.ph);
    ctx.clip();
    if (r.style.type === "glass") {
      glassPaint(r, T);
    } else {
      ctx.fillStyle = rgba(r.style.base, 1);
      ctx.fillRect(r.px, r.py, r.pw, r.ph);
      for (const fn of prints.get(r) || []) fn(ctx, T);
      weather(r, T);
      dress(r, T);
    }
    ctx.restore();
  }

  /* -------------------------------------------------------------- meshes */

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const solid = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.68, metalness: 0.08 });
  const glass = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.1, metalness: 0, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  solid.name = "hood";
  glass.name = "sash glass";

  function mesh(name) {
    const list = parts[name].slice().sort((a, b) => a.mat - b.mat);
    const pos = [], nor = [], uv = [];
    for (const t of list) {
      const r = t.r;
      for (let i = 0; i < 3; i++) {
        pos.push(t.p[i].x, t.p[i].y, t.p[i].z);
        nor.push(t.n[i].x, t.n[i].y, t.n[i].z);
        const x = r.px + PAD + t.uv[i][0] * r.k;
        const y = r.py + PAD + r.H * r.k - t.uv[i][1] * r.k;
        uv.push(x / SIZE, 1 - y / SIZE);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const solidCount = list.filter((t) => t.mat === 0).length * 3;
    let material = solid;
    if (solidCount < list.length * 3) {
      geo.addGroup(0, solidCount, 0);
      geo.addGroup(solidCount, list.length * 3 - solidCount, 1);
      material = [solid, glass];
    }
    const m = new THREE.Mesh(geo, material);
    m.name = name;
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  const group = new THREE.Group();
  group.name = "fume hood";
  const body = mesh("body");
  const sash = mesh("sash");
  sash.position.set(0, 1.33, 0.335); // on its slide; jammed crooked, half up
  sash.rotation.z = THREE.MathUtils.degToRad(-6.5);
  const door = mesh("door");
  door.position.set(0.7, 0.765, 0.388); // the one hinge left
  door.rotation.set(0, THREE.MathUtils.degToRad(15), THREE.MathUtils.degToRad(11.3));
  group.add(body, sash, door);
  return group;
}
