import * as THREE from "three";

// A wooden cooking spoon, 310 long. Built in millimetres, scaled at the end.
// Bowl toward +X, handle toward -X. d = distance back from the bowl's tip.
const XT = 155;
const TEX = 512;
const PXD = (TEX - 8) / 310; // texture px per mm along the spoon
const PXS = 2.7;             // texture px per mm around it
const LOW = 128, UP = 384;   // centre rows: underside chart, top chart

// bowl sections: distance, half width, rim height, underside, hollow, rim thickness
const BOWL = [
  [15, 23.0, 20.8, 8.0, 13.0, 4.4],
  [30, 29.6, 21.5, 2.2, 9.6, 4.4],
  [48, 31.0, 22.0, 0.0, 8.4, 4.4],
  [69, 25.6, 21.4, 1.7, 10.0, 4.2],
  [87, 12.6, 19.9, 5.4, 13.6, 3.4],
];
// round sections: distance, centre height, radius
const ROUND = [
  [105, 13.3, 6.4],
  [302, 7.5, 7.5],
  [310, 7.5, 4.7],
];

export default function make() {
  const tris = []; // {p:[3], uv:[3], g}
  const V = (d, y, z) => ({ d, p: new THREE.Vector3(XT - d, y, z) });
  const uvAt = (v, row, s) => [4 + v.d * PXD, row + s * PXS];

  // Every section is the same ten-point loop:
  // 0-4 underside (-z to +z), 5-9 top (+z to -z). Round sections double 4/5 and 9/0.
  const bowlRing = ([d, w, yr, yb, yi, t]) => {
    const h = yr - yb, iw = w - t;
    return [
      V(d, yr - 0.7, -w), V(d, yb + h * 0.34, -w * 0.79), V(d, yb, 0),
      V(d, yb + h * 0.34, w * 0.79), V(d, yr - 0.7, w),
      V(d, yr, iw), V(d, yi + (yr - yi) * 0.3, iw * 0.7), V(d, yi, 0),
      V(d, yi + (yr - yi) * 0.3, -iw * 0.7), V(d, yr, -iw),
    ];
  };
  const roundRing = ([d, yc, r]) => {
    const a = [180, 225, 270, 315, 360, 360, 45, 90, 135, 180];
    return a.map((deg) => {
      const q = THREE.MathUtils.degToRad(deg);
      return V(d, yc + r * Math.sin(q), r * Math.cos(q));
    });
  };
  const rings = [...BOWL.map(bowlRing), ...ROUND.map(roundRing)];

  // signed distance round the loop, from the underside's middle and the top's middle
  const arcs = rings.map((r) => {
    const L = (i, j) => r[i].p.distanceTo(r[j % 10].p);
    const low = [-L(0, 1) - L(1, 2), -L(1, 2), 0, L(2, 3), L(2, 3) + L(3, 4)];
    const up = {
      7: 0, 6: L(6, 7), 5: L(6, 7) + L(5, 6), 4: L(6, 7) + L(5, 6) + L(4, 5),
      8: -L(7, 8), 9: -L(7, 8) - L(8, 9), 0: -L(7, 8) - L(8, 9) - L(9, 10),
    };
    return { low, up };
  });

  const push = (verts, uvs, g, hint) => {
    const [a, b, c] = verts.map((v) => v.p);
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    if (n.length() < 1e-4) return; // collapsed rim at the neck
    const t = { p: [a, b, c], uv: uvs, g };
    if (hint && n.dot(hint) < 0) {
      t.p = [a, c, b];
      t.uv = [uvs[0], uvs[2], uvs[1]];
    }
    tris.push(t);
  };

  for (let k = 0; k < rings.length - 1; k++) {
    const A = rings[k], B = rings[k + 1];
    for (let i = 0; i < 10; i++) {
      const j = (i + 1) % 10;
      const under = i < 4;
      const row = under ? LOW : UP;
      const s = (r, n) => (under ? arcs[r].low[n] : arcs[r].up[n]);
      const rim = (i === 4 || i === 9) && k < BOWL.length - 2; // the lip fades out into the neck
      const g = rim ? "rim" : under ? "under" : "top";
      const q = [A[i], A[j], B[j], B[i]];
      const u = [
        uvAt(A[i], row, s(k, i)), uvAt(A[j], row, s(k, j)),
        uvAt(B[j], row, s(k + 1, j)), uvAt(B[i], row, s(k + 1, i)),
      ];
      // split each quad the same way on both sides of the middle
      if (i === 2 || i === 3 || i === 7 || i === 8) {
        push([q[0], q[1], q[3]], [u[0], u[1], u[3]], g);
        push([q[1], q[2], q[3]], [u[1], u[2], u[3]], g);
      } else {
        push([q[0], q[1], q[2]], [u[0], u[1], u[2]], g);
        push([q[0], q[2], q[3]], [u[0], u[2], u[3]], g);
      }
    }
  }

  // The tip, with the split opened in its edge. o = outer edge, i = inner edge,
  // p/q = the two rounding points on the +z and -z sides.
  const Q1o = V(8, 20.7, -19), Q1i = V(11.2, 20.8, -15.6);
  const Q2o = V(2.2, 20.4, -11.2), Q2i = V(6.3, 20.5, -9.3);
  const Nbo = V(0.1, 20.1, 2.4), Nbi = V(4.5, 20.3, 3.1);
  const Nao = V(0.4, 20.1, 6.3), Nai = V(4.8, 20.3, 5.8);
  const P2o = V(2.2, 20.4, 11.2), P2i = V(6.3, 20.5, 9.3);
  const P1o = V(8, 20.7, 19), P1i = V(11.2, 20.8, 15.6);
  const Vo = V(13.6, 9.6, 4.4), Vi = V(13.2, 14.4, 4.3);

  const r1 = rings[0];
  const O = (n) => ({ v: r1[n], uv: uvAt(r1[n], LOW, arcs[0].low[n]) });
  const Iv = (n) => ({ v: r1[n], uv: uvAt(r1[n], UP, arcs[0].up[n]) });
  const lo = (v, s) => ({ v, uv: uvAt(v, LOW, s) });
  const hi = (v, s) => ({ v, uv: uvAt(v, UP, s) });
  const tri = (a, b, c, g, hint) => push([a.v, b.v, c.v], [a.uv, b.uv, c.uv], g, hint);

  {
    const o0 = O(0), o1 = O(1), o2 = O(2), o3 = O(3), o4 = O(4);
    const p1 = lo(P1o, 23), p2 = lo(P2o, 15), na = lo(Nao, 9), v = lo(Vo, 6), nb = lo(Nbo, 3);
    const q2 = lo(Q2o, -15), q1 = lo(Q1o, -23);
    const down = new THREE.Vector3(0.6, -1, 0);
    for (const [a, b, c] of [
      [o4, p1, o3], [o3, p1, p2], [o3, p2, v], [p2, na, v], [o3, v, o2],
      [o2, v, o1], [o1, v, nb], [o1, nb, q2], [o1, q2, q1], [o1, q1, o0],
    ]) tri(a, b, c, "under", down);
  }
  {
    const i0 = Iv(9), i1 = Iv(8), i2 = Iv(7), i3 = Iv(6), i4 = Iv(5);
    const p1 = hi(P1i, 17), p2 = hi(P2i, 12), na = hi(Nai, 8), v = hi(Vi, 6), nb = hi(Nbi, 4);
    const q2 = hi(Q2i, -12), q1 = hi(Q1i, -17);
    const up = new THREE.Vector3(-0.2, 1, 0);
    for (const [a, b, c] of [
      [i4, p1, i3], [i3, p1, p2], [i3, p2, v], [p2, na, v], [i3, v, i2],
      [i2, v, i1], [i1, v, nb], [i1, nb, q2], [i1, q2, q1], [i1, q1, i0],
    ]) tri(a, b, c, "top", up);
  }
  {
    const up = new THREE.Vector3(0.2, 1, 0);
    const quad = (a, b, c, d) => { tri(a, b, c, "rim", up); tri(a, c, d, "rim", up); };
    const e4 = hi(r1[4], arcs[0].up[4]), e0 = hi(r1[0], arcs[0].up[0]);
    quad(hi(P1o, 21), e4, Iv(5), hi(P1i, 17));
    quad(hi(P2o, 14.5), hi(P1o, 21), hi(P1i, 17), hi(P2i, 12));
    quad(hi(Nao, 9.5), hi(P2o, 14.5), hi(P2i, 12), hi(Nai, 8));
    quad(hi(Q2o, -14.5), hi(Nbo, 2.5), hi(Nbi, 4), hi(Q2i, -12));
    quad(hi(Q1o, -21), hi(Q2o, -14.5), hi(Q2i, -12), hi(Q1i, -17));
    quad(e0, hi(Q1o, -21), hi(Q1i, -17), Iv(9));
  }
  { // the two walls of the split
    const at = (v, u, w) => ({ v, uv: [300 + u, 8 + w] });
    const a = at(Nao, 0, 0), b = at(Nai, 0, 10), c = at(Vi, 22, 10), d = at(Vo, 22, 0);
    const e = at(Nbo, 0, 0), f = at(Nbi, 0, 10);
    const toB = new THREE.Vector3(0, 0, -1), toA = new THREE.Vector3(0, 0, 1);
    tri(a, b, c, "slot", toB); tri(a, c, d, "slot", toB);
    tri(e, f, c, "slot", toA); tri(e, c, d, "slot", toA);
  }
  { // sawn end of the handle
    const end = rings[rings.length - 1];
    const ids = [0, 1, 2, 3, 4, 6, 7, 8];
    const P = ids.map((n) => ({ v: end[n], uv: [380 + end[n].p.z * 4.5, 30 + (end[n].p.y - 7.5) * 4.5] }));
    for (let n = 1; n < P.length - 1; n++) tri(P[0], P[n], P[n + 1], "end", new THREE.Vector3(-1, 0, 0));
  }

  // normals: smooth over the wood, hard at the rim's two edges, the split and the sawn end
  const key = (p) => `${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}`;
  const at = new Map();
  const family = (g) => (g === "under" || g === "top" ? "skin" : g);
  for (const t of tris) {
    t.n = new THREE.Vector3().subVectors(t.p[1], t.p[0])
      .cross(new THREE.Vector3().subVectors(t.p[2], t.p[0]));
    t.u = t.n.clone().normalize();
    t.p.forEach((p, c) => {
      const a = t.p[(c + 1) % 3].clone().sub(p), b = t.p[(c + 2) % 3].clone().sub(p);
      const k = key(p);
      if (!at.has(k)) at.set(k, []);
      at.get(k).push({ t, w: a.angleTo(b) });
    });
  }
  const pos = [], nor = [], uv = [];
  for (const t of tris) {
    t.p.forEach((p, c) => {
      const n = new THREE.Vector3();
      for (const { t: o, w } of at.get(key(p))) {
        if (family(o.g) === family(t.g) && o.u.dot(t.u) > (t.g === "slot" ? 0.7 : 0.2)) n.addScaledVector(o.u, w);
      }
      n.normalize();
      pos.push(p.x / 1000, p.y / 1000, p.z / 1000);
      nor.push(n.x, n.y, n.z);
      uv.push(t.uv[c][0] / TEX, 1 - t.uv[c][1] / TEX);
    });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));

  const map = new THREE.CanvasTexture(paint(tris));
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, roughness: 0.82, metalness: 0 }));
  mesh.name = "spoon";
  mesh.castShadow = mesh.receiveShadow = true;
  const group = new THREE.Group();
  group.name = "cooking spoon";
  group.add(mesh);
  return group;
}

// ---------- paint: every texel takes its colour from where it sits on the spoon ----------

function hash(x, y, z) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - X), v = f(y - Y), w = f(z - Z);
  const l = (a, b, t) => a + (b - a) * t;
  return l(
    l(l(hash(X, Y, Z), hash(X + 1, Y, Z), u), l(hash(X, Y + 1, Z), hash(X + 1, Y + 1, Z), u), v),
    l(l(hash(X, Y, Z + 1), hash(X + 1, Y, Z + 1), u), l(hash(X, Y + 1, Z + 1), hash(X + 1, Y + 1, Z + 1), u), v),
    w
  );
}
const fbm = (x, y, z) =>
  noise(x, y, z) * 0.57 + noise(x * 2.1 + 7, y * 2.1, z * 2.1) * 0.29 + noise(x * 4.3, y * 4.3 + 3, z * 4.3) * 0.14;
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mix = (c, to, t) => { for (let k = 0; k < 3; k++) c[k] += (to[k] - c[k]) * t; };
const scale = (c, s) => { c[0] *= s; c[1] *= s; c[2] *= s; };

// half width and rim height of the bowl at distance d
const EDGE = [[0, 6, 20.2], [2.2, 11.2, 20.4], [8, 19, 20.7], ...BOWL.map((b) => [b[0], b[1], b[2]]), [105, 6.4, 13.3]];
function edgeAt(d) {
  let k = 0;
  while (k < EDGE.length - 2 && d > EDGE[k + 1][0]) k++;
  const a = EDGE[k], b = EDGE[k + 1];
  const t = Math.min(1, Math.max(0, (d - a[0]) / (b[0] - a[0])));
  return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function colour(p, g) {
  const x = p.x, y = p.y, z = p.z, d = XT - x;
  if (g === "end") {
    const r = Math.hypot(z - 2.2, y - 5.6) + noise(y * 0.6, z * 0.6, 2) * 0.7;
    const c = [120, 100, 80];
    scale(c, 1 + (noise(r * 1.25, 4, 9) - 0.5) * 0.3 + (noise(y * 1.7, z * 1.7, 5) - 0.5) * 0.12);
    return c;
  }
  const c = [128, 110, 90];
  // slow unevenness: greyer and browner drifts
  mix(c, [115, 108, 98], smooth(0.4, 0.75, fbm(x * 0.028, y * 0.05, z * 0.05)) * 0.7);
  mix(c, [131, 101, 74], smooth(0.5, 0.8, fbm(x * 0.022 + 9, y * 0.06, z * 0.06)) * 0.55);
  // grain, long with the handle
  const gy = y * 0.83 + z * 0.19, gz = z * 0.83 - y * 0.19;
  const g1 = noise(x * 0.028, gy * 0.62, gz * 0.62);
  const g2 = noise(x * 0.11 + 4, gy * 1.35, gz * 1.35);
  let grain = (g1 - 0.5) * 0.17 + (g2 - 0.5) * 0.11 + (noise(x * 0.9, y * 0.9, z * 0.9) - 0.5) * 0.06;
  grain -= smooth(0.68, 0.86, noise(x * 0.07 + 11, gy * 0.95, gz * 0.95)) * 0.09;
  scale(c, 1 + grain);
  if (g === "slot") {
    const s = [66, 46, 31];
    scale(s, 1 + grain * 1.5);
    return s;
  }

  const [w, yr] = edgeAt(d);
  // the hollow sits a little in its own shade
  if (g === "top" && d < 100) {
    const deep = yr - y, keep = 1 - smooth(78, 100, d);
    scale(c, 1 - (0.17 * smooth(0, 1.6, deep) * (1 - 0.6 * smooth(4, 11, deep))) * keep);
  }
  if (g === "rim") scale(c, 1 + 0.17 * (1 - smooth(52, 69, d)));

  // the stained tip
  const s = d + (fbm(x * 0.085, y * 0.1, z * 0.085) - 0.5) * 30 + (noise(x * 0.33, y * 0.33, z * 0.33) - 0.5) * 6;
  const stain = 1 - smooth(20, 39, s);
  if (stain > 0) {
    const tone = [78, 50, 32];
    mix(tone, [52, 34, 23], 1 - smooth(5, 23, s));
    scale(tone, 1 + grain * 1.3 + (fbm(x * 0.2, y * 0.2, z * 0.2) - 0.5) * 0.22);
    mix(c, tone, stain * 0.93);
  }
  // a faint tide past it
  mix(c, [108, 77, 50], (1 - smooth(28, 49, s)) * (1 - stain) * 0.35);

  // the scorch along the front edge
  const env = smooth(17, 42, d) * (1 - smooth(60, 87, d));
  if (env > 0 && z > 0) {
    const r = Math.hypot(z - w, (y - yr) * (g === "under" ? 1.25 : 0.85)) +
      (fbm(x * 0.12 + 3, y * 0.14, z * 0.12) - 0.5) * 15 + (noise(x * 0.45, y * 0.45, z * 0.45) - 0.5) * 3.5;
    const R = 2 + 12 * env;
    mix(c, [84, 52, 30], (1 - smooth(R * 0.55, R * 1.45, r)) * 0.9 * smooth(0, 0.25, env));
    const char = [33, 26, 22];
    mix(char, [62, 42, 29], smooth(0.45, 0.75, fbm(x * 0.17, y * 0.2 + 5, z * 0.17)));
    scale(char, 1 + grain * 1.6 + (noise(x * 0.4, y * 0.4, z * 0.4) - 0.5) * 0.35);
    mix(c, char, (1 - smooth(R * 0.5, R * 0.95, r)) * smooth(0.02, 0.35, env));
  }

  // the split: a hairline running on from the opened edge, thinning to nothing
  const end = g === "top" ? 70 : g === "under" ? 40 : 0;
  if (d < end) {
    const t = smooth(12, end, d);
    const zc = 4.35 - 2.2 * t + (noise(d * 0.09, 3, 1) - 0.5) * 1.4 * smooth(13, 24, d) + (noise(d * 0.45, 8, 1) - 0.5) * 0.7 * smooth(13, 18, d);
    const half = 1.25 * Math.pow(1 - t, 1.3);
    const off = z - zc;
    const fade = 1 - smooth(0.45, 1, t);
    mix(c, [166, 138, 108], (1 - smooth(half + 0.3, half + 1.6, off)) * smooth(half * 0.4, half + 0.4, off) * 0.5 * fade);
    mix(c, [28, 19, 13], (1 - smooth(half * 0.55, half + 0.4, Math.abs(off))) * fade);
  }
  return c;
}

function paint(tris) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const ctx = cv.getContext("2d");
  const img = ctx.createImageData(TEX, TEX);
  const px = img.data;
  const done = new Uint8Array(TEX * TEX);
  const p = new THREE.Vector3();
  // first the texels inside each triangle, then a 2.5 px margin round the islands
  for (const margin of [0.01, 2.5]) {
    for (const t of tris) {
      const [a, b, c] = t.uv;
      const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
      if (Math.abs(den) < 1e-6) continue;
      const len = (u, v) => Math.hypot(u[0] - v[0], u[1] - v[1]);
      const ha = Math.abs(den) / len(b, c), hb = Math.abs(den) / len(c, a), hc = Math.abs(den) / len(a, b);
      const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]) - margin));
      const x1 = Math.min(TEX - 1, Math.ceil(Math.max(a[0], b[0], c[0]) + margin));
      const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]) - margin));
      const y1 = Math.min(TEX - 1, Math.ceil(Math.max(a[1], b[1], c[1]) + margin));
      for (let j = y0; j <= y1; j++) {
        for (let i = x0; i <= x1; i++) {
          const at = j * TEX + i;
          if (done[at]) continue;
          const X = i + 0.5, Y = j + 0.5;
          let l1 = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / den;
          let l2 = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / den;
          let l3 = 1 - l1 - l2;
          if (l1 * ha < -margin || l2 * hb < -margin || l3 * hc < -margin) continue;
          l1 = Math.max(0, l1); l2 = Math.max(0, l2); l3 = Math.max(0, l3);
          const sum = l1 + l2 + l3;
          p.set(0, 0, 0).addScaledVector(t.p[0], l1 / sum).addScaledVector(t.p[1], l2 / sum).addScaledVector(t.p[2], l3 / sum);
          const col = colour(p, t.g);
          px[at * 4] = col[0]; px[at * 4 + 1] = col[1]; px[at * 4 + 2] = col[2]; px[at * 4 + 3] = 255;
          done[at] = 1;
        }
      }
    }
  }
  for (let at = 0; at < TEX * TEX; at++) {
    if (!done[at]) { px[at * 4] = 138; px[at * 4 + 1] = 118; px[at * 4 + 2] = 96; px[at * 4 + 3] = 255; }
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}
