// Folding engine hoist, junked in an abandoned garage.
// Metres, Y up, boom reaching to +Z, one painted atlas, one material.
import * as THREE from "three";

const S = 1024;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
const YAW = THREE.MathUtils.degToRad(-15);

// ---------- atlas regions [x, y, w, h] in px ----------
const R = {
  legA: [4, 4, 1016, 120], legB: [4, 132, 1016, 120], post: [4, 260, 1016, 120],
  boomR: [4, 388, 1016, 88], boomL: [4, 484, 1016, 88], boomT: [4, 580, 1016, 56],
  cyl: [4, 644, 632, 124], rod: [644, 644, 376, 124],
  red: [4, 776, 504, 120], cross: [516, 776, 504, 120],
  chain: [4, 904, 248, 116], fork: [260, 904, 120, 116], tyre: [388, 904, 188, 116],
  cap: [584, 904, 116, 116], end: [708, 904, 116, 116], mplate: [832, 904, 116, 116],
  bolt: [956, 904, 64, 116],
};

// ---------- texture ----------
function rng(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}
function hash(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.3 + 17, y * 2.3 + 5) * 0.3 + noise(x * 5.7 + 3, y * 5.7 + 29) * 0.15;
const clamp = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

const RED = "#6b342d", STEEL = "#625f5a", ROD = "#817e76", BLACK = "#343332", RUBBER = "#2e2d2c";
const BARE = [119, 112, 101], RUST = [97, 70, 52], OIL = [36, 29, 23];

function mix(d, i, col, a) {
  d[i] += (col[0] - d[i]) * a;
  d[i + 1] += (col[1] - d[i + 1]) * a;
  d[i + 2] += (col[2] - d[i + 2]) * a;
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.fillStyle = RED;
  g.fillRect(0, 0, S, S);
  const fill = (r, col) => { g.fillStyle = col; g.fillRect(r[0] - 4, r[1] - 4, r[2] + 8, r[3] + 8); };
  for (const k of ["legA", "legB", "post", "boomR", "boomL", "boomT", "red", "cross", "end", "mplate", "bolt"]) fill(R[k], RED);
  fill(R.cyl, STEEL); fill(R.rod, ROD); fill(R.chain, STEEL);
  fill(R.fork, BLACK); fill(R.tyre, RUBBER); fill(R.cap, RUBBER);

  const disc = (x, y, rad, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill(); };

  // boom sides: canvas spans s = -0.08 .. 1.24 along the boom, 0.07 m high
  const pxm = R.boomR[2] / 1.32, pym = R.boomR[3] / 0.085;
  for (const [r, flip] of [[R.boomR, true], [R.boomL, false]]) {
    g.save();
    g.translate(r[0], r[1]);
    g.scale(pxm, pym);
    const at = (s) => (flip ? 1.24 - s : s + 0.08);
    const hole = (s, rad) => {
      disc(at(s), 0.0445, rad, "#9a6256");
      disc(at(s), 0.042, rad, "#241a17");
    };
    for (const s of [1.12, 1.18]) hole(s, 0.0105);
    // pin that holds the extension
    disc(at(1.035), 0.046, 0.017, "#3c201c");
    disc(at(1.035), 0.042, 0.015, "#8a8579");
    disc(at(1.035), 0.042, 0.007, "#55524d");
    // rating plate
    const cx = at(0.72), w = 0.3, h = 0.052;
    g.fillStyle = "#3a201c"; g.fillRect(cx - w / 2 - 0.002, 0.0165, w + 0.004, h + 0.004);
    g.fillStyle = "#a89f89"; g.fillRect(cx - w / 2, 0.0165, w, h);
    g.fillStyle = "#2e2b27";
    g.textAlign = "center"; g.textBaseline = "middle";
    g.save();
    g.translate(cx, 0.043);
    g.scale(0.001, 0.001);
    g.font = "bold 38px Arial, Helvetica, sans-serif";
    g.fillText("MAX 1000 KG", 0, 1, 280);
    g.restore();
    // ratings beside the extension holes
    g.fillStyle = "#b5ac96";
    for (const [s, t] of [[1.12, "750"], [1.18, "500"]]) {
      g.save(); g.translate(at(s), 0.068); g.scale(0.001, 0.001);
      g.font = "bold 20px Arial, Helvetica, sans-serif";
      g.fillText(t, 0, 0);
      g.restore();
    }
    g.restore();
  }

  // open square-tube end: thin wall round a dim bore
  {
    const [x, y, w, h] = R.end;
    g.fillStyle = "#7b6259"; g.fillRect(x + 7, y + 7, w - 14, h - 14);
    g.fillStyle = "#2a201d"; g.fillRect(x + 15, y + 15, w - 30, h - 30);
    g.fillStyle = "#3a2a25"; g.fillRect(x + 15, y + h - 34, w - 30, 19);
  }
  // caster plate with its four bolt holes
  {
    const [x, y, w, h] = R.mplate;
    for (const [a, b] of [[0.13, 0.13], [0.87, 0.13], [0.13, 0.87], [0.87, 0.87]]) {
      disc(x + a * w, y + b * h + 2, 9, "#95655a");
      disc(x + a * w, y + b * h, 9, "#201815");
    }
  }
  // wheel face: tyre, hub, axle nut
  {
    const cx = R.cap[0] + 58, cy = R.cap[1] + 58;
    disc(cx, cy, 45, "#22211f");
    disc(cx, cy, 33, "#66635d");
    disc(cx, cy, 27, "#514f4a");
    disc(cx, cy + 2, 13, "#2c2b29");
    disc(cx, cy, 12, "#7c786f");
    disc(cx, cy, 5, "#48453f");
  }
  // tyre tread: a soft shoulder line each side
  {
    const [x, y, w, h] = R.tyre;
    g.fillStyle = "#1f1e1d"; g.fillRect(x - 4, y + 12, w + 8, 6); g.fillRect(x - 4, y + h - 18, w + 8, 6);
    g.fillStyle = "#454442"; g.fillRect(x - 4, y + 18, w + 8, 4); g.fillRect(x - 4, y + h - 12, w + 8, 4);
  }
  // pin head for the ram brackets, centred in its region
  {
    const cx = R.bolt[0] + 32, cy = R.bolt[1] + 58;
    disc(cx, cy + 2, 12, "#3b1f1b");
    disc(cx, cy, 10, "#8a857a");
    disc(cx, cy, 5, "#4f4c46");
    disc(cx, cy + 43, 7, "#3b1f1b");
    disc(cx, cy + 42, 6, "#85827b");
    disc(cx, cy + 42, 3, "#4f4c46");
  }

  // ---------- grain, unevenness and wear, pixel by pixel ----------
  const img = g.getImageData(0, 0, S, S);
  const d = img.data;
  const grain = rng(9173);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      const k = 1 + (grain() - 0.5) * 0.065 + (fbm(x / 70, y / 45) - 0.5) * 0.15 + (noise(x / 3, y / 3) - 0.5) * 0.035;
      d[i] *= k; d[i + 1] *= k; d[i + 2] *= k;
      // faded paint: a slow chalky patchiness
      mix(d, i, [132, 112, 102], smooth(0.5, 0.85, fbm(x / 160 + 40, y / 90)) * 0.09);
    }
  }
  const each = (r, fn) => {
    for (let y = r[1] - 3; y < r[1] + r[3] + 3; y++)
      for (let x = r[0] - 3; x < r[0] + r[2] + 3; x++)
        fn((y * S + x) * 4, clamp((x - r[0]) / r[2]), clamp((y - r[1]) / r[3]), x, y);
  };

  // legs: paint rubbed to steel along the two top edges
  // unroll order: right side, chamfer, top, chamfer, left side, bottom
  const per = [0.063, 0.0099, 0.056, 0.0099, 0.063, 0.07];
  const tot = per.reduce((a, b) => a + b);
  const e1 = (per[0] + per[1] / 2) / tot, e2 = (per[0] + per[1] + per[2] + per[3] / 2) / tot;
  for (const [r, seed] of [[R.legA, 0], [R.legB, 61]]) {
    each(r, (i, u, v, x, y) => {
      for (const [e, o] of [[e1, seed], [e2, seed + 23]]) {
        // worn more toward the front, where feet and engines knock it
        const run = smooth(0.12, 0.45, fbm(x / 190 + o, o) + (u - 0.5) * 0.3);
        const half = 0.03 + 0.035 * run * fbm(x / 60 + o, 3.1) + (fbm(x / 9 + o, y / 6) - 0.5) * 0.028;
        const dist = Math.abs(v - e);
        const halo = (1 - smooth(half, half + 0.06, dist)) * run;
        mix(d, i, [120, 76, 62], halo * 0.35);
        const a = (1 - smooth(half * 0.55, half * 1.15, dist)) * run;
        mix(d, i, BARE, a * (0.68 + 0.2 * noise(x / 9 + o, y / 5)));
      }
    });
  }

  // oil below the ram: one soft dull film, fading out
  const oil = (i, a, x, y) => mix(d, i, OIL, clamp(a * (0.85 + 0.3 * fbm(x / 40, y / 30))) * 0.72);
  // post: u runs up from 0.20 to 1.40 m; face 2 (front) is the top of the unroll's middle
  const pf = 0.33; // v of the front face's middle
  each(R.post, (i, u, v, x, y) => {
    const h = 0.2 + u * 1.2;
    const side = 1 - smooth(0.1, 0.42, Math.abs(v - pf) + (fbm(x / 22, y / 18) - 0.5) * 0.16);
    const run = 1 - smooth(0.4, 0.6, h + (fbm(x / 30 + 9, y / 14) - 0.5) * 0.12);
    const foot = 1 - smooth(0.22, 0.34, h + (fbm(x / 18, y / 16) - 0.5) * 0.1);
    oil(i, Math.max(side * run, foot * 0.75), x, y);
  });
  each(R.cross, (i, u, v, x, y) => {
    const a = 1 - smooth(0.06, 0.34, Math.abs(u - 0.5) + (fbm(x / 26, y / 20) - 0.5) * 0.14);
    oil(i, a * 0.9, x, y);
  });
  // ram: v = 0 at the foot; film round the foot and a little under the gland
  each(R.cyl, (i, u, v, x, y) => {
    const n = (fbm(x / 34, y / 22) - 0.5) * 0.3;
    oil(i, Math.max(1 - smooth(0.04, 0.55, v + n), (smooth(0.72, 1.0, v + n * 0.6)) * 0.55), x, y);
    // a soft weld seam at each end of the barrel
    for (const s of [0.1, 0.9]) {
      mix(d, i, [20, 18, 16], (1 - smooth(0.0, 0.025, Math.abs(v - s - 0.012))) * 0.45);
      mix(d, i, [150, 146, 136], (1 - smooth(0.0, 0.025, Math.abs(v - s + 0.015))) * 0.28);
    }
  });
  each(R.rod, (i, u, v, x, y) => oil(i, (1 - smooth(0.0, 0.35, v + (fbm(x / 20, y / 16) - 0.5) * 0.2)) * 0.6, x, y));

  // chain and hook: dull brown rust, a little steel left on the rubbed parts
  each(R.chain, (i, u, v, x, y) => {
    const a = smooth(0.2, 0.55, fbm(x / 26, y / 20) + 0.08);
    const tone = fbm(x / 11 + 31, y / 11);
    mix(d, i, [RUST[0] + (tone - 0.5) * 36, RUST[1] + (tone - 0.5) * 26, RUST[2] + (tone - 0.5) * 18], 0.35 + 0.62 * a);
    if (noise(x / 3.3, y / 3.3) > 0.78) mix(d, i, [58, 42, 32], 0.3 * a);
  });
  g.putImageData(img, 0, 0);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------- geometry helpers ----------
function Part() {
  const pos = [], nor = [], uv = [];
  return {
    // one triangle; uvs in atlas pixels; flipped to face `out`
    tri(p, t, out, n) {
      const f = V(0, 0, 0).subVectors(p[1], p[0]).cross(V(0, 0, 0).subVectors(p[2], p[0]));
      const order = f.dot(out) >= 0 ? [0, 1, 2] : [0, 2, 1];
      if (order[1] === 2) f.negate();
      f.normalize();
      for (const k of order) {
        pos.push(p[k].x, p[k].y, p[k].z);
        const m = n ? n[k] : f;
        nor.push(m.x, m.y, m.z);
        uv.push(t[k][0] / S, 1 - t[k][1] / S);
      }
    },
    poly(p, t, out) {
      for (let i = 1; i < p.length - 1; i++) this.tri([p[0], p[i], p[i + 1]], [t[0], t[i], t[i + 1]], out);
    },
    mesh(name, mat) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      const m = new THREE.Mesh(g, mat);
      m.name = name;
      m.castShadow = m.receiveShadow = true;
      return m;
    },
  };
}
const at = (r, u, v) => [r[0] + u * r[2], r[1] + v * r[3]];

// cross-sections in (a, b)
const boxSec = (w, h) => [[w, -h], [w, h], [-w, h], [-w, -h]];
const topSec = (w, h, c) => [[w, -h], [w, h - c], [w - c, h], [-w + c, h], [-w, h - c], [-w, -h]];
const octSec = (w, h, c) => [[w, -h + c], [w, h - c], [w - c, h], [-w + c, h], [-w, h - c], [-w, -h + c], [-w + c, -h], [w - c, -h]];

// straight tube from p0 to p1, section axes a and b. uvf(face, t, vFrac, pt) -> atlas px
function prism(part, p0, p1, a, b, sec, uvf, caps = [R.end, R.end], skip = -1) {
  const n = sec.length;
  const len = sec.map((q, i) => Math.hypot(sec[(i + 1) % n][0] - q[0], sec[(i + 1) % n][1] - q[1]));
  const total = len.reduce((x, y) => x + y);
  const P = (end, q) => end.clone().addScaledVector(a, q[0]).addScaledVector(b, q[1]);
  let cum = 0;
  for (let i = 0; i < n; i++) {
    const q = sec[i], r = sec[(i + 1) % n];
    const v0 = cum / total, v1 = (cum + len[i]) / total;
    cum += len[i];
    if (i === skip) continue;
    const pts = [P(p0, q), P(p1, q), P(p1, r), P(p0, r)];
    const t = [uvf(i, 0, v0, q, 0), uvf(i, 1, v1 - (v1 - v0), q, 0), uvf(i, 1, v1, r, 1), uvf(i, 0, v1, r, 1)];
    const out = V(0, 0, 0).addScaledVector(a, (q[0] + r[0]) / 2).addScaledVector(b, (q[1] + r[1]) / 2);
    part.poly(pts, t, out);
  }
  const d = V(0, 0, 0).subVectors(p1, p0).normalize();
  const mw = Math.max(...sec.map((q) => Math.abs(q[0]))), mh = Math.max(...sec.map((q) => Math.abs(q[1])));
  [p0, p1].forEach((end, k) => {
    const reg = caps[k];
    if (!reg) return;
    part.poly(sec.map((q) => P(end, q)), sec.map((q) => at(reg, 0.5 + q[0] / mw / 2.04, 0.5 - q[1] / mh / 2.04)),
      d.clone().multiplyScalar(k ? 1 : -1));
  });
}
// plain red box mapping: a piece of region r
const plain = (r, u0, u1) => (i, t, v) => at(r, u0 + (u1 - u0) * t, v);

// flat plate in the z-y plane, x0..x1, outline [[z,y],...]; uvf(z,y) -> px
function plate(part, x0, x1, pts, uvf, edge = R.red) {
  const cz = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  for (const [x, s] of [[x0, -1], [x1, 1]])
    part.poly(pts.map((p) => V(x, p[1], p[0])), pts.map((p) => uvf(p[0], p[1], s)), V(s, 0, 0));
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length];
    part.poly([V(x0, p[1], p[0]), V(x1, p[1], p[0]), V(x1, q[1], q[0]), V(x0, q[1], q[0])],
      [at(edge, 0.1, 0.1), at(edge, 0.1, 0.25), at(edge, 0.3, 0.25), at(edge, 0.3, 0.1)],
      V(0, (p[1] + q[1]) / 2 - cy, (p[0] + q[0]) / 2 - cz));
  });
}

// smooth cylinder from p0 to p1
function cyl(part, p0, p1, rad, n, side, caps = [null, null], v01 = [0, 1], phase = 0) {
  const d = V(0, 0, 0).subVectors(p1, p0).normalize();
  const a = Math.abs(d.y) > 0.99 ? X.clone() : V(0, 0, 0).crossVectors(Y, d).normalize();
  const b = V(0, 0, 0).crossVectors(d, a).normalize();
  const dir = (i) => {
    const th = phase - Math.PI / 2 + (i / n) * Math.PI * 2;
    return V(0, 0, 0).addScaledVector(a, Math.cos(th)).addScaledVector(b, Math.sin(th));
  };
  for (let i = 0; i < n; i++) {
    const m = dir(i), k = dir(i + 1);
    const P = (p, e) => p.clone().addScaledVector(e, rad);
    const pts = [P(p0, m), P(p1, m), P(p1, k), P(p0, k)];
    const t = [at(side, i / n, v01[0]), at(side, i / n, v01[1]), at(side, (i + 1) / n, v01[1]), at(side, (i + 1) / n, v01[0])];
    const ns = [m, m, k, k], out = m.clone().add(k);
    for (const j of [[0, 1, 2], [0, 2, 3]]) part.tri(j.map((q) => pts[q]), j.map((q) => t[q]), out, j.map((q) => ns[q]));
  }
  [p0, p1].forEach((p, e) => {
    const c = caps[e];
    if (!c) return;
    const pts = [], t = [];
    for (let i = 0; i < n; i++) {
      pts.push(p.clone().addScaledVector(dir(i), rad));
      const th = (i / n) * Math.PI * 2;
      t.push([c[0] + Math.cos(th) * c[2], c[1] + Math.sin(th) * c[2]]);
    }
    part.poly(pts, t, d.clone().multiplyScalar(e ? 1 : -1));
  });
}

// round wire swept along a path (closed loop or open)
function wire(part, path, radii, sides, normal, closed, reg, shift = 0) {
  const n = path.length;
  const rings = path.map((p, i) => {
    const prev = path[closed ? (i + n - 1) % n : Math.max(0, i - 1)];
    const next = path[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    const t = next.clone().sub(prev).normalize();
    const o = t.clone().cross(normal).normalize();
    const r = Array.isArray(radii) ? radii[i] : radii;
    return Array.from({ length: sides }, (_, k) => {
      const th = (k / sides) * Math.PI * 2;
      const e = normal.clone().multiplyScalar(Math.cos(th)).addScaledVector(o, Math.sin(th));
      return { p: p.clone().addScaledVector(e, r), n: e };
    });
  });
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const A = rings[i], B = rings[(i + 1) % n];
    for (let k = 0; k < sides; k++) {
      const j = (k + 1) % sides;
      const q = [A[k], B[k], B[j], A[j]];
      const u0 = shift + (i / segs) * 0.45, u1 = shift + ((i + 1) / segs) * 0.45;
      const t = [at(reg, u0, k / sides), at(reg, u1, k / sides), at(reg, u1, (k + 1) / sides), at(reg, u0, (k + 1) / sides)];
      const out = A[k].n.clone().add(A[j].n);
      for (const tri of [[0, 1, 2], [0, 2, 3]])
        part.tri(tri.map((m) => q[m].p), tri.map((m) => t[m]), out, tri.map((m) => q[m].n));
    }
  }
  if (!closed) {
    for (const [ring, i, s] of [[rings[0], 0, -1], [rings[n - 1], n - 1, 1]]) {
      const t = path[Math.min(n - 1, i + 1)].clone().sub(path[Math.max(0, i - 1)]).multiplyScalar(s);
      part.poly(ring.map((v) => v.p), ring.map((v, k) => at(reg, 0.4 + 0.1 * (k % 2), 0.4 + 0.1 * (k >> 1))), t);
    }
  }
}

export default function make() {
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.68, metalness: 0.18 });
  const group = new THREE.Group();
  group.name = "engine hoist";
  const add = (part, name) => group.add(part.mesh(name, mat));

  const LY = 0.165, HW = 0.035; // leg centre height and half width
  const ZB = -0.6;              // rear cross tube and post

  // ----- base: cross tube and the two folding-leg sockets -----
  const frame = Part();
  prism(frame, V(-0.265, LY, ZB), V(0.265, LY, ZB), Z.clone().negate(), Y, topSec(HW, HW, 0.008), plain(R.cross, 0, 1), [null, null]);

  // ----- legs. The left (-X) one has lost its caster and dropped on its hinge -----
  const legs = [];
  for (const sx of [1, -1]) {
    const hinge = V(sx * 0.248, LY, -0.585);
    const tip = V(sx * 0.41, LY, 0.755);
    const gone = sx < 0;
    let d, a, b;
    const axes = () => {
      d = tip.clone().sub(hinge).normalize();
      a = Y.clone().cross(d).normalize();
      b = d.clone().cross(a).normalize();
    };
    axes();
    const plateAt = () => tip.clone().addScaledVector(d, -0.055).addScaledVector(b, -(HW + 0.005));
    if (gone) {
      // lower the tip until the old caster plate's front edge is on the floor
      for (let n = 0; n < 6; n++) {
        const low = plateAt().addScaledVector(d, 0.052).addScaledVector(b, -0.005);
        tip.y -= low.y;
        axes();
      }
    }
    const leg = Part();
    prism(leg, hinge, tip, a, b, topSec(HW, HW, 0.007), plain(sx > 0 ? R.legA : R.legB, 0, 1), [null, R.end]);
    const c = plateAt();
    prism(leg, c.clone().addScaledVector(d, -0.052), c.clone().addScaledVector(d, 0.052), a, b, boxSec(0.052, 0.005),
      (i, t, v, q) => at(R.mplate, 0.5 + q[0] / 0.108, 0.04 + 0.92 * t), [R.red, R.red]);
    add(leg, sx > 0 ? "leg_right" : "leg_left");
    legs.push({ hinge, tip, d: d.clone(), a: a.clone(), b: b.clone(), sx });

    // socket with the hinge pin
    const h0 = hinge.clone().setY(LY);
    const flat = V(tip.x - hinge.x, 0, tip.z - hinge.z).normalize();
    const side = Y.clone().cross(flat).normalize();
    const outer = sx > 0 ? 0 : 2;
    prism(frame, h0.clone().addScaledVector(flat, -0.055), h0.clone().addScaledVector(flat, 0.085), side, Y, boxSec(0.047, 0.046),
      (i, t, v, q) => i === outer
        ? [R.bolt[0] + 32 + (t * 0.14 - 0.09) * 340 * sx, R.bolt[1] + 100 - q[1] * 340]
        : at(R.red, (sx > 0 ? 0.05 : 0.5) + 0.35 * t, v),
      [R.end, R.red]);
  }

  // ----- post, with the yoke that carries the boom -----
  const P0 = V(0, 0.2, ZB), P1 = V(0, 1.385, ZB);
  prism(frame, P0, P1, X, Z, octSec(0.043, 0.043, 0.008), (i, t, v) => at(R.post, t, v), [null, null]);
  const PY = 1.4;
  for (const [x0, x1] of [[0.036, 0.051], [-0.051, -0.036]])
    plate(frame, x0, x1, [[ZB - 0.043, 1.29], [ZB + 0.043, 1.29], [ZB + 0.075, 1.42], [ZB + 0.02, 1.462], [ZB - 0.043, 1.44]],
      (z, y) => at(R.red, 0.3 + (z - ZB) * 1.4, 0.5 - (y - 1.37) * 4));
  cyl(frame, V(-0.064, PY, ZB), V(0.064, PY, ZB), 0.022, 6, R.fork,
    [[R.bolt[0] + 32, R.bolt[1] + 58, 11], [R.bolt[0] + 32, R.bolt[1] + 58, 11]]);

  // ----- boom and its sliding extension -----
  const ang = THREE.MathUtils.degToRad(5.6);
  const bd = V(0, Math.sin(ang), Math.cos(ang));
  const bu = V(0, Math.cos(ang), -Math.sin(ang));
  const B = (s, up = 0) => V(0, PY, ZB).addScaledVector(bd, s).addScaledVector(bu, up);
  const boomUV = (s0, s1, sec) => {
    const hw = Math.max(...sec.map((q) => Math.abs(q[0]))), hh = Math.max(...sec.map((q) => q[1]));
    return (i, t, v, q) => {
      const s = s0 + (s1 - s0) * t, u = (s + 0.08) / 1.32;
      if (i === 0) return at(R.boomR, 1 - u, 0.5 - q[1] / 0.085);
      if (i === 4) return at(R.boomL, u, 0.5 - q[1] / 0.085);
      return at(R.boomT, u, 0.5 + (q[0] / hw) * 0.45);
    };
  };
  const boom = Part();
  const bsec = octSec(0.035, 0.0425, 0.008);
  prism(boom, B(-0.075), B(1.07), X, bu, bsec, boomUV(-0.075, 1.07, bsec));
  const esec = octSec(0.027, 0.033, 0.006);
  prism(boom, B(1.069), B(1.24), X, bu, esec, boomUV(1.069, 1.24, esec), [null, R.end]);
  // ram lugs under the boom
  const RT = B(0.43, -0.092);
  const boltUV = (p) => (z, y, s) => [R.bolt[0] + 32 + (z - p.z) * 480 * -s, R.bolt[1] + 58 - (y - p.y) * 480];
  for (const [x0, x1] of [[0.022, 0.034], [-0.034, -0.022]]) {
    const u0 = B(0.34, -0.04), u1 = B(0.52, -0.04);
    plate(boom, x0, x1, [[u0.z, u0.y], [u1.z, u1.y], [RT.z + 0.026, RT.y - 0.03], [RT.z - 0.026, RT.y - 0.03]], boltUV(RT));
  }
  // eye plate under the tip for the chain
  const eye = B(1.205, -0.033);
  plate(boom, -0.008, 0.008, [[eye.z - 0.032, eye.y + 0.002], [eye.z + 0.032, eye.y + 0.002], [eye.z + 0.016, eye.y - 0.04], [eye.z - 0.016, eye.y - 0.04]],
    (z, y) => at(R.fork, 0.5 + (z - eye.z) * 6, 0.3 - (y - eye.y) * 6), R.fork);
  add(boom, "boom");

  // ----- hydraulic ram -----
  const RB = V(0, 0.53, ZB + 0.11);
  const rd = RT.clone().sub(RB);
  const L = rd.length();
  rd.normalize();
  const Q = (t) => RB.clone().addScaledVector(rd, t);
  for (const [x0, x1] of [[0.038, 0.052], [-0.052, -0.038]])
    plate(frame, x0, x1, [[ZB + 0.03, 0.43], [RB.z + 0.035, RB.y - 0.035], [RB.z + 0.035, RB.y + 0.035], [ZB + 0.03, 0.63]], boltUV(RB));
  const ram = Part();
  const rsd = X.clone(), rup = rd.clone().cross(X).normalize();
  if (rup.z < 0) rup.negate();
  prism(ram, Q(-0.035), Q(0.085), rsd, rup, boxSec(0.038, 0.052),
    (i, t, v) => at(R.cyl, 0.05 + v * 0.9, 0.01 + t * 0.14), [R.fork, R.fork]);
  cyl(ram, Q(0.075), Q(0.52), 0.054, 14, R.cyl, [[R.cyl[0] + 300, R.cyl[1] + 26, 22], null]);
  const capC = [R.cyl[0] + 300, R.cyl[1] + 26, 22];
  cyl(ram, Q(0.5), Q(0.565), 0.064, 14, R.cyl, [capC, capC], [0.84, 0.97]);
  // pump block and the socket its handle fitted, off the left of the foot
  const k0 = Q(0.1).addScaledVector(X, -0.06);
  const k1 = k0.clone().add(V(-0.075, 0.115, -0.02));
  cyl(ram, k0.clone().add(V(0.012, -0.018, 0)), k1, 0.022, 6, R.fork, [null, [R.fork[0] + 60, R.fork[1] + 58, 14]]);
  // release valve knob, facing forward
  const v0 = Q(0.035).addScaledVector(rup, 0.048);
  cyl(ram, v0, v0.clone().addScaledVector(rup, 0.035), 0.027, 6, R.fork, [null, [R.bolt[0] + 32, R.bolt[1] + 58, 14]]);
  add(ram, "ram");
  const rod = Part();
  cyl(rod, Q(0.555), Q(L - 0.02), 0.029, 8, R.rod);
  cyl(rod, RT.clone().setX(-0.023), RT.clone().setX(0.023), 0.036, 6, R.rod,
    [[R.rod[0] + 60, R.rod[1] + 60, 30], [R.rod[0] + 160, R.rod[1] + 60, 30]], [0.5, 0.8]);
  add(rod, "ram_rod");

  // ----- brace bars; the left one is bent -----
  const braces = Part();
  for (const lg of legs) {
    const top = V(lg.sx * 0.05, 0.8, ZB);
    const t = (-0.33 - lg.hinge.z) / (lg.tip.z - lg.hinge.z);
    const foot = lg.hinge.clone().lerp(lg.tip, t).addScaledVector(lg.b, HW - 0.004);
    const d = foot.clone().sub(top).normalize();
    const a = Y.clone().cross(d).normalize(), b = d.clone().cross(a).normalize();
    const path = [top, foot];
    if (lg.sx < 0) path.splice(1, 0, top.clone().lerp(foot, 0.52).add(V(-0.078, -0.025, 0.04)));
    const sec = boxSec(0.019, 0.013);
    // mitred rings so the kink stays one bar
    const rings = path.map((p) => sec.map((q) => p.clone().addScaledVector(a, q[0]).addScaledVector(b, q[1])));
    for (let i = 0; i < path.length - 1; i++)
      for (let k = 0; k < 4; k++) {
        const j = (k + 1) % 4;
        const u0 = 0.05 + i * 0.4 + (lg.sx < 0 ? 0 : 0.1), u1 = u0 + 0.4;
        const out = V(0, 0, 0).addScaledVector(a, sec[k][0] + sec[j][0]).addScaledVector(b, sec[k][1] + sec[j][1]);
        braces.poly([rings[i][k], rings[i + 1][k], rings[i + 1][j], rings[i][j]],
          [at(R.red, u0, k / 4), at(R.red, u1, k / 4), at(R.red, u1, (k + 1) / 4), at(R.red, u0, (k + 1) / 4)], out);
      }
  }
  add(braces, "brace_bars");

  // ----- short chain and hook, hanging plumb -----
  const chain = Part();
  const cx = 0, cz = eye.z;
  let y = eye.y - 0.052;
  for (let i = 0; i < 3; i++) {
    const e = i % 2 ? Z : X, nrm = i % 2 ? X : Z;
    const pts = [[0, 0.043], [0.025, 0.022], [0.025, -0.022], [0, -0.043], [-0.025, -0.022], [-0.025, 0.022]]
      .map(([u, v]) => V(cx, y + v, cz).addScaledVector(e, u));
    wire(chain, pts, 0.0085, 3, nrm, true, R.chain, i * 0.17);
    y -= 0.064;
  }
  add(chain, "chain");
  const hook = Part();
  const top = y + 0.022;
  const H = [[0, 0], [0, -0.05], [-0.032, -0.085], [-0.032, -0.132], [0.004, -0.158], [0.043, -0.137], [0.053, -0.092]]
    .map(([u, v]) => V(cx + u * 1.05, top + v, cz));
  wire(hook, H, [0.012, 0.017, 0.018, 0.021, 0.022, 0.017, 0.008], 4, Z, false, R.chain, 0.5);
  add(hook, "hook");

  // ----- casters: two at the back, one left at the front -----
  function caster(name, x, z, under, yaw) {
    const part = Part();
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const W = (lx, ly, lz) => V(x + lx * c + lz * s, ly, z - lx * s + lz * c);
    // swivel plate
    prism(part, W(0, under - 0.007, -0.043), W(0, under - 0.007, 0.043), V(c, 0, -s), Y, boxSec(0.043, 0.008),
      (i, t, v) => at(R.fork, v, t), [R.fork, R.fork], 1);
    // fork cheeks
    for (const sx of [-1, 1]) {
      const prof = [[0.032, under - 0.012], [-0.036, under - 0.012], [-0.047, 0.047], [-0.012, 0.038]];
      const x0 = sx * 0.025, x1 = sx * 0.035;
      part.poly(prof.map((p) => W(x1, p[1], p[0])), prof.map((p) => at(R.fork, 0.5 + p[0] * 5, 1 - p[1] * 6)), V(sx * c, 0, -sx * s));
      prof.forEach((p, i) => {
        if (i === 0) return;
        const q = prof[(i + 1) % 4];
        const out = W(0, (p[1] + q[1]) / 2 - 0.085, (p[0] + q[0]) / 2 + 0.015).sub(V(x, 0, z));
        part.poly([W(x0, p[1], p[0]), W(x1, p[1], p[0]), W(x1, q[1], q[0]), W(x0, q[1], q[0])],
          [at(R.fork, 0.1, 0.1), at(R.fork, 0.1, 0.2), at(R.fork, 0.5, 0.2), at(R.fork, 0.5, 0.1)], out);
      });
    }
    // wheel: axle along the caster's own x, a corner at the bottom
    const R0 = 0.052, n = 14;
    const rim = (i, lx) => {
      const th = -Math.PI / 2 + (i / n) * Math.PI * 2;
      return W(lx, R0 + Math.sin(th) * R0, -0.028 + Math.cos(th) * R0);
    };
    for (let i = 0; i < n; i++) {
      const nm = (k) => rim(k, 0).sub(W(0, R0, -0.028)).normalize();
      const q = [rim(i, -0.023), rim(i, 0.023), rim(i + 1, 0.023), rim(i + 1, -0.023)];
      const t = [at(R.tyre, i / n, 0), at(R.tyre, i / n, 1), at(R.tyre, (i + 1) / n, 1), at(R.tyre, (i + 1) / n, 0)];
      const ns = [nm(i), nm(i), nm(i + 1), nm(i + 1)];
      for (const tr of [[0, 1, 2], [0, 2, 3]])
        part.tri(tr.map((m) => q[m]), tr.map((m) => t[m]), ns[0].clone().add(ns[2]), tr.map((m) => ns[m]));
    }
    for (const sx of [-1, 1])
      part.poly(Array.from({ length: n }, (_, i) => rim(i, sx * 0.023)),
        Array.from({ length: n }, (_, i) => {
          const th = -Math.PI / 2 + (i / n) * Math.PI * 2;
          return [R.cap[0] + 58 + Math.cos(th) * 46, R.cap[1] + 58 + Math.sin(th) * 46];
        }), V(sx * c, 0, -sx * s));
    add(part, name);
  }
  caster("caster_rear_left", -0.285, ZB - 0.008, LY - HW, 0.5);
  caster("caster_rear_right", 0.285, ZB - 0.008, LY - HW, -0.2);
  const fr = legs[0];
  const fp = fr.tip.clone().addScaledVector(fr.d, -0.055);
  caster("caster_front_right", fp.x, fp.z, LY - HW - 0.01, 0.35);
  add(frame, "frame");

  // turn it a little, then put the middle of its footprint on the origin
  for (const m of group.children) m.geometry.rotateY(YAW);
  const box = new THREE.Box3();
  for (const m of group.children) { m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox); }
  const mid = box.getCenter(V(0, 0, 0));
  for (const m of group.children) m.geometry.translate(-mid.x, -box.min.y, -mid.z);
  return group;
}
