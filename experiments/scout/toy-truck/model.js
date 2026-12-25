// Toy tipper truck, pressed steel, found as junk. 0.42 long, 0.17 wide, 0.19 tall. Front faces +Z.
import * as THREE from "three";

const TEX = 1024;
const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- noise ----------
const hash = (x, y, z) => {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const sm = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
const noise = (x, y, z) => {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const u = sm(x - xi), v = sm(y - yi), w = sm(z - zi);
  const at = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return lerp(
    lerp(lerp(at(0, 0, 0), at(1, 0, 0), u), lerp(at(0, 1, 0), at(1, 1, 0), u), v),
    lerp(lerp(at(0, 0, 1), at(1, 0, 1), u), lerp(at(0, 1, 1), at(1, 1, 1), u), v), w);
};
// fractal noise around 0, roughly -1..1; f is features per metre
const fbm = (P, f, oct = 4) => {
  let a = 1, s = 0, n = 0;
  for (let i = 0; i < oct; i++) {
    s += a * (noise(P[0] * f + i * 17.3, P[1] * f + i * 5.1, P[2] * f + i * 9.7) - 0.5);
    n += a; a *= 0.6; f *= 2.1;
  }
  return (s / n) * 2.6;
};
const step = (a, b, x) => sm(Math.min(1, Math.max(0, (x - a) / (b - a))));

// ---------- colour ----------
const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

const RED = hex(0x773d2f), RED_PALE = hex(0x80493b);
const CREAM = hex(0xa5a192), CREAM_PALE = hex(0xb1aea1);
const STEEL = hex(0x88867e), DARK = hex(0x4a4641), TYRE = hex(0x242322);
const DUST = hex(0xaaa79e), DIRT = hex(0x5f564a), MUD = hex(0x6c604f), MUD_PALE = hex(0x7f7361);
const RUST = hex(0x553a2c), RUST_WARM = hex(0x694532), RUST_DARK = hex(0x3f2d27), STAIN = hex(0x80604a);

// old paint: slow soft fading and unevenness
const paintBase = (base, pale, P, fade = 0) => {
  let c = mix(base, pale, Math.min(1, Math.max(0, 0.32 + 0.55 * fbm(P, 16, 3) + fade)));
  return mul(c, 1 + 0.075 * fbm(P, 45, 3));
};
const dirt = (c, P, amount) => mix(c, DIRT, Math.max(0, Math.min(0.75, amount * (0.75 + 0.7 * fbm(P, 110, 3)))));
const dust = (c, P, amount) => mix(c, DUST, Math.max(0, amount * (0.8 + 0.4 * fbm(P, 30, 2))));
// a ragged band of rust: d = distance from the edge it starts at, w = its mean reach
const rust = (c, P, d, w) => {
  const reach = w * (1 + 0.75 * fbm(P, 55, 3)) + 0.0042 * fbm(P, 210, 3) + 0.0016 * fbm(P, 700, 2);
  const halo = 1 - step(reach - 0.001, reach + 0.009 + 0.004 * fbm(P, 90, 2), d);
  c = mix(c, STAIN, 0.55 * halo);
  const a = 1 - step(reach - 0.0026, reach + 0.0012, d);
  if (a <= 0) return c;
  let r = mix(RUST, RUST_WARM, step(-0.4, 0.55, fbm(P, 120, 3)));
  r = mix(r, RUST_DARK, step(0.1, 0.8, fbm(P, 75, 3)));
  r = mul(r, 1 + 0.14 * fbm(P, 420, 2));
  if (noise(P[0] * 900, P[1] * 900, P[2] * 900) > 0.76) r = mul(r, 0.86); // tiny pits
  return mix(c, r, a * 0.97);
};
// painted groove: d = signed distance from its middle line, light on one side, dark on the other
const groove = (c, d, w, k = 1) => {
  const a = Math.abs(d) < w ? 1 - Math.abs(d) / w : 0;
  if (!a) return c;
  return mul(c, 1 + (d < 0 ? -0.34 : 0.2) * k * Math.min(1, a * 2));
};
const boxDist = (s, t, x0, x1, y0, y1, r = 0) => { // signed distance to a rounded rectangle
  const qx = Math.abs(s - (x0 + x1) / 2) - (x1 - x0) / 2 + r, qy = Math.abs(t - (y0 + y1) / 2) - (y1 - y0) / 2 + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
};

// ---------- charts and meshes ----------
const charts = [];
// a rectangle of the atlas, in metres; paint(s, t) gives a colour
const chart = (s0, s1, t0, t1, paint) => {
  const c = { s0, s1, t0, t1, paint };
  charts.push(c);
  return c;
};
const makeMesh = (name) => ({ name, pos: [], nor: [], st: [], ch: [] });
// one triangle; its winding is turned to agree with the normals given
const tri = (m, c, p, st, n) => {
  const g = V().subVectors(p[1], p[0]).cross(V().subVectors(p[2], p[0]));
  const avg = V().add(n[0]).add(n[1]).add(n[2]);
  const order = g.dot(avg) < 0 ? [0, 2, 1] : [0, 1, 2];
  for (const i of order) {
    m.pos.push(p[i].x, p[i].y, p[i].z);
    const k = n[i].clone().normalize();
    m.nor.push(k.x, k.y, k.z);
    m.st.push(st[i]);
    m.ch.push(c);
  }
};
const quad = (m, c, p, st, n) => {
  tri(m, c, [p[0], p[1], p[2]], [st[0], st[1], st[2]], [n[0], n[1], n[2]]);
  tri(m, c, [p[0], p[2], p[3]], [st[0], st[2], st[3]], [n[0], n[2], n[3]]);
};
// flat quad whose chart coordinates come from a function of the point
const flat = (m, c, p, f, n) => quad(m, c, p, p.map(f), [n, n, n, n]);
// box with chosen faces; all faces share one paint of the 3D point
const box = (m, x0, x1, y0, y1, z0, z1, paint, skip = "") => {
  const face = (key, pts, n, f, s0, s1, t0, t1, at) => {
    if (skip.includes(key)) return;
    const c = chart(s0, s1, t0, t1, (s, t) => paint(at(s, t), n));
    flat(m, c, pts, f, n);
  };
  face("R", [V(x1, y0, z0), V(x1, y1, z0), V(x1, y1, z1), V(x1, y0, z1)], V(1, 0, 0), (p) => [p.z, p.y], z0, z1, y0, y1, (s, t) => [x1, t, s]);
  face("L", [V(x0, y0, z0), V(x0, y1, z0), V(x0, y1, z1), V(x0, y0, z1)], V(-1, 0, 0), (p) => [p.z, p.y], z0, z1, y0, y1, (s, t) => [x0, t, s]);
  face("T", [V(x0, y1, z0), V(x1, y1, z0), V(x1, y1, z1), V(x0, y1, z1)], V(0, 1, 0), (p) => [p.x, p.z], x0, x1, z0, z1, (s, t) => [s, y1, t]);
  face("B", [V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1)], V(0, -1, 0), (p) => [p.x, p.z], x0, x1, z0, z1, (s, t) => [s, y0, t]);
  face("F", [V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1)], V(0, 0, 1), (p) => [p.x, p.y], x0, x1, y0, y1, (s, t) => [s, t, z1]);
  face("K", [V(x0, y0, z0), V(x1, y0, z0), V(x1, y1, z0), V(x0, y1, z0)], V(0, 0, -1), (p) => [p.x, p.y], x0, x1, y0, y1, (s, t) => [s, t, z0]);
};
// a prism with few sides between two points, no caps
const rod = (m, a, b, r, sides, paint, turn = 0) => {
  const d = V().subVectors(b, a), len = d.length();
  d.normalize();
  const u = V(0, 1, 0).cross(d);
  if (u.lengthSq() < 1e-6) u.set(1, 0, 0);
  u.normalize();
  const w = V().crossVectors(d, u);
  const c = chart(0, len, 0, 2 * PI * r, (s, t) => paint([a.x + d.x * s, a.y + d.y * s + r * Math.sin(t / r), a.z + d.z * s + r * Math.cos(t / r)]));
  for (let i = 0; i < sides; i++) {
    const a0 = turn + (i / sides) * 2 * PI, a1 = turn + ((i + 1) / sides) * 2 * PI;
    const n0 = u.clone().multiplyScalar(Math.cos(a0)).addScaledVector(w, Math.sin(a0));
    const n1 = u.clone().multiplyScalar(Math.cos(a1)).addScaledVector(w, Math.sin(a1));
    quad(m, c,
      [a.clone().addScaledVector(n0, r), b.clone().addScaledVector(n0, r), b.clone().addScaledVector(n1, r), a.clone().addScaledVector(n1, r)],
      [[0, (i / sides) * 2 * PI * r], [len, (i / sides) * 2 * PI * r], [len, ((i + 1) / sides) * 2 * PI * r], [0, ((i + 1) / sides) * 2 * PI * r]],
      [n0, n0, n1, n1]);
  }
};

// ---------- cab ----------
const CAB = { hw: 0.062, zf: 0.098, zb: 0.022, c: 0.012, y0: 0.055, ye: 0.170 };
function buildCab(m) {
  const { hw, zf, zb, c, y0, ye } = CAB;
  const ring = (inset, y) => {
    const w = hw - inset, f = zf - inset, b = zb + inset, a = hw - c - inset * 0.6;
    const cz = c - inset * 0.4;
    return [V(-a, y, f), V(a, y, f), V(w, y, f - cz), V(w, y, b + cz), V(a, y, b), V(-a, y, b), V(-w, y, b + cz), V(-w, y, f - cz)];
  };
  const low = ring(0, y0), eave = ring(0, ye), mid = ring(0.0045, 0.1835), top = ring(0.017, 0.190);
  const wallN = [V(0, 0, 1), V(1, 0, 0), V(0, 0, -1), V(-1, 0, 0)];
  const nOf = (i) => wallN[i >> 1];

  // paint shared by the whole cab; h = colour before details
  const red = (P, up = 0) => {
    let col = paintBase(RED, RED_PALE, P, up * 0.45);
    col = dirt(col, P, 0.55 * (1 - step(0.056, 0.082, P[1])));
    return col;
  };
  // walls: s runs to the viewer's right
  const wall = (i, iR, paintFn) => {
    const n = nOf(i), right = V(n.z, 0, -n.x);
    const s = (p) => p.dot(right);
    const s0 = s(low[i]), s1 = s(low[iR]);
    const lo = Math.min(s0, s1), hi = Math.max(s0, s1);
    const at = (ss, t) => {
      const p = low[i].clone().addScaledVector(right, ss - s0);
      return [p.x, t, p.z];
    };
    const ch = chart(lo, hi, y0, ye, (ss, t) => paintFn(ss, t, at(ss, t), lo, hi));
    return { ch, n, s, f: (p) => [s(p), p.y], lo, hi };
  };
  // wall with an eight-cornered window
  const windowed = (i, x0, x1, wy0, wy1, k, paintFn) => {
    const i2 = i + 1;
    const w = wall(i, i2, (s, t, P, lo, hi) => paintFn(s, t, P, lo, hi, boxDist(s, t, x0, x1, wy0, wy1, k)));
    const right = V(w.n.z, 0, -w.n.x);
    const base = low[i].clone().addScaledVector(right, -w.s(low[i])); // point at s = 0
    const pt = (s, y) => base.clone().addScaledVector(right, s).setY(y);
    const R = [pt(w.lo, y0), pt(w.hi, y0), pt(w.hi, ye), pt(w.lo, ye)];
    const O = [ // bottom edge, right edge, top edge, left edge
      pt(x0 + k, wy0), pt(x1 - k, wy0), pt(x1, wy0 + k), pt(x1, wy1 - k),
      pt(x1 - k, wy1), pt(x0 + k, wy1), pt(x0, wy1 - k), pt(x0, wy0 + k)];
    const T = (a, b, d) => tri(m, w.ch, [a, b, d], [w.f(a), w.f(b), w.f(d)], [w.n, w.n, w.n]);
    for (let e = 0; e < 4; e++) {
      const a = R[e], b = R[(e + 1) % 4], oa = O[2 * e], ob = O[2 * e + 1];
      T(a, b, ob); T(a, ob, oa);
      T(b, O[(2 * e + 2) % 8], ob); // corner
    }
  };

  // front wall
  windowed(0, -0.041, 0.041, 0.127, 0.163, 0.009, (s, t, P, lo, hi, d) => {
    let col = red(P);
    col = groove(col, d - 0.0042, 0.0024);
    col = mul(col, 1 - 0.25 * (1 - step(0, 0.0022, d)));
    col = dirt(col, P, 0.5 * (1 - step(0.002, 0.012, Math.abs(boxDist(s, t, -0.042, 0.042, 0.0, 0.121, 0.012))))); // round the bonnet
    return col;
  });
  // sides
  const side = (i) => {
    const n = nOf(i), right = V(n.z, 0, -n.x);
    const a = low[i].dot(right), b = low[i + 1].dot(right);
    const lo = Math.min(a, b), hi = Math.max(a, b), mc = (lo + hi) / 2;
    windowed(i, lo + 0.005, hi - 0.005, 0.127, 0.163, 0.009, (s, t, P, l, h, d) => {
      let col = red(P);
      col = groove(col, d - 0.0036, 0.0022);
      col = mul(col, 1 - 0.25 * (1 - step(0, 0.0022, d)));
      // door seam and handle
      col = groove(col, boxDist(s, t, lo + 0.0015, hi - 0.0015, 0.062, 0.1225, 0.008), 0.0019, 1.25);
      const front = i === 2 ? 1 : -1; // viewer's right is the back on the +X side
      const hx = mc + front * 0.013;
      const hd = boxDist(s, t, hx - 0.0065, hx + 0.0065, 0.110, 0.1145, 0.002);
      if (hd < 0) col = mix(STEEL, DARK, step(0.1125, 0.1105, t) * 0.8);
      else col = mul(col, 1 - 0.3 * (1 - step(0, 0.0025, boxDist(s, t, hx - 0.0065, hx + 0.0065, 0.1078, 0.113, 0.002))));
      // invented fleet number
      const ink = number4(s - mc, t - 0.086);
      if (ink > 0) col = mix(col, CREAM, ink * step(-0.75, 0.1, fbm(P, 260, 3)) * 0.85);
      return col;
    });
  };
  side(2);
  side(6);
  // back
  {
    const w = wall(4, 5, (s, t, P) => {
      let col = red(P);
      col = groove(col, boxDist(s, t, -0.034, 0.034, 0.130, 0.160, 0.008), 0.002);
      if (boxDist(s, t, -0.032, 0.032, 0.132, 0.158, 0.007) < 0) col = mix(col, DARK, 0.75);
      return dust(col, P, 0.14);
    });
    flat(m, w.ch, [low[4], low[5], eave[5], eave[4]], w.f, w.n);
  }
  // rounded corners
  for (const i of [1, 3, 5, 7]) {
    const j = (i + 1) % 8, len = low[i].distanceTo(low[j]);
    const ch = chart(0, len, y0, ye, (s, t) => {
      const p = low[i].clone().lerp(low[j], s / len);
      return red([p.x, t, p.z]);
    });
    quad(m, ch, [low[i], low[j], eave[j], eave[i]], [[0, y0], [len, y0], [len, ye], [0, ye]], [nOf(i), nOf(j), nOf(j), nOf(i)]);
  }
  // roof: one chart seen from above
  const roofPaint = (s, t) => {
    const P = [s, 0.188, t];
    let col = red(P, 0.55);
    col = groove(col, boxDist(s, t, -0.040, 0.040, zb + 0.022, zf - 0.022, 0.012), 0.0022, 0.8);
    col = dust(col, P, 0.13 * (1 - step(zb + 0.01, zf - 0.02, t)) + 0.05);
    return col;
  };
  const roof = chart(-hw, hw, zb, zf, roofPaint);
  const top45 = (i) => nOf(i).clone().add(V(0, 1.1, 0)).normalize();
  const up = V(0, 1, 0);
  const xz = (p) => [p.x, p.z];
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    // the eave band keeps the wall paint, seen as a narrow strip
    const len = eave[i].distanceTo(eave[j]);
    const strip = chart(0, len, 0, 0.015, (s, t) => {
      const p = eave[i].clone().lerp(eave[j], s / len);
      let col = red([p.x, 0.170 + t, p.z], t * 25);
      col = groove(col, t - 0.0026, 0.0019, 0.9); // roof seam
      return col;
    });
    quad(m, strip, [eave[i], eave[j], mid[j], mid[i]], [[0, 0], [len, 0], [len, 0.015], [0, 0.015]], [nOf(i), nOf(j), top45(j), top45(i)]);
    quad(m, roof, [mid[i], mid[j], top[j], top[i]], [xz(mid[i]), xz(mid[j]), xz(top[j]), xz(top[i])], [top45(i), top45(j), up, up]);
  }
  for (let i = 1; i < 7; i++) tri(m, roof, [top[0], top[i], top[i + 1]], [xz(top[0]), xz(top[i]), xz(top[i + 1])], [up, up, up]);
  // floor
  const floor = chart(-hw, hw, zb, zf, (s, t) => dirt(mul(paintBase(RED, RED_PALE, [s, y0, t]), 0.7), [s, y0, t], 0.4));
  for (let i = 1; i < 7; i++) tri(m, floor, [low[0], low[i], low[i + 1]], [xz(low[0]), xz(low[i]), xz(low[i + 1])], [V(0, -1, 0), V(0, -1, 0), V(0, -1, 0)]);
}
// "No.4" in simple strokes, centred, letters about 17 mm tall
function number4(x, y) {
  const seg = (ax, ay, bx, by) => {
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(x - ax - dx * t, y - ay - dy * t);
  };
  let d = Math.min(
    seg(-0.0175, -0.008, -0.0175, 0.008), seg(-0.0175, 0.008, -0.0095, -0.008), seg(-0.0095, -0.008, -0.0095, 0.008), // N
    Math.abs(boxDist(x, y, -0.006, 0.0012, -0.008, 0.0015, 0.0035)), // o
    Math.hypot(x - 0.0045, y + 0.0073) - 0.0004, // .
    seg(0.0145, -0.0085, 0.0145, 0.0085), seg(0.0145, 0.0085, 0.0078, -0.003), seg(0.0078, -0.003, 0.0178, -0.003)); // 4
  return 1 - step(0.0009, 0.0016, d);
}

// ---------- bonnet ----------
const LAMP = { x: 0.0255, y: 0.0975, r: 0.0108 };
const MISSING = 1; // side of the lost headlamp
function buildBonnet(m) {
  const z0 = CAB.zf, z1 = 0.190, y0 = 0.055;
  const prof = (w, lift) => [
    [-w, y0, -1, 0], [-w, 0.101 + lift, -1, 0.05], [-w * 0.72, 0.1165 + lift, -0.55, 0.83], [-w * 0.27, 0.122 + lift, -0.05, 1],
    [w * 0.27, 0.122 + lift, 0.05, 1], [w * 0.72, 0.1165 + lift, 0.55, 0.83], [w, 0.101 + lift, 1, 0.05], [w, y0, 1, 0]];
  const back = prof(0.042, 0), front = prof(0.0385, -0.004);
  const along = [0];
  for (let i = 1; i < 8; i++) along.push(along[i - 1] + Math.hypot(back[i][0] - back[i - 1][0], back[i][1] - back[i - 1][1]));
  const total = along[7];
  const at = (s, t) => {
    let i = 1;
    while (i < 7 && along[i] < t) i++;
    const k = (t - along[i - 1]) / (along[i] - along[i - 1]);
    return [lerp(back[i - 1][0], back[i][0], k), lerp(back[i - 1][1], back[i][1], k), s];
  };
  const ch = chart(z0, z1, 0, total, (s, t) => {
    const P = at(s, t);
    let col = paintBase(RED, RED_PALE, P, step(0.105, 0.122, P[1]) * 0.4);
    const e = Math.min(t, total - t); // height up the flank
    // louvres on the flanks
    for (let k = 0; k < 4; k++) {
      const d = boxDist(s, e, 0.124 + k * 0.012, 0.128 + k * 0.012, 0.017, 0.038, 0.002);
      if (d < 0) col = mul(col, 0.55);
      else if (d < 0.0018 && s > 0.126 + k * 0.012) col = mul(col, 1.18);
    }
    col = groove(col, t - total / 2, 0.0017, 0.9); // centre seam
    col = groove(col, e - 0.047, 0.0018, 0.8); // lid seam
    col = groove(col, s - 0.183, 0.0018);
    col = dirt(col, P, 0.5 * (1 - step(z0, z0 + 0.008, s)) + 0.45 * (1 - step(0.056, 0.075, P[1])));
    return dust(col, P, 0.08 * step(0.11, 0.122, P[1]));
  });
  const P3 = (pr, i, z) => V(pr[i][0], pr[i][1], z);
  const N = (i) => V(back[i][2], back[i][3], 0);
  for (let i = 0; i < 7; i++) {
    quad(m, ch, [P3(back, i, z0), P3(front, i, z1), P3(front, i + 1, z1), P3(back, i + 1, z0)],
      [[z0, along[i]], [z1, along[i]], [z1, along[i + 1]], [z0, along[i + 1]]], [N(i), N(i), N(i + 1), N(i + 1)]);
  }
  // nose: grille and headlamps
  const nose = chart(-0.040, 0.040, y0, 0.119, (s, t) => {
    const P = [s, t, z1];
    let col = paintBase(RED, RED_PALE, P);
    const g = boxDist(s, t, -0.0125, 0.0125, 0.063, 0.110, 0.008);
    col = mul(col, 1 - 0.3 * (1 - step(0.0005, 0.004, g)) * step(0, 0.0005, g));
    if (g < 0) {
      col = paintBase(STEEL, CREAM, P, -0.2);
      if (g < -0.0028) {
        const u = ((s + 0.0125) / 0.0062) % 1; // slats
        col = u > 0.2 && u < 0.68 ? mix(DARK, TYRE, 0.5) : mul(col, u < 0.2 ? 0.8 : 1.08);
      }
      col = dirt(col, P, 0.35 * (1 - step(0.065, 0.085, t)) + 0.12);
    }
    // seats of the two headlamps; one is gone
    for (const sx of [-1, 1]) {
      const r = Math.hypot(s - sx * LAMP.x, t - LAMP.y);
      if (sx === MISSING) {
        if (r < LAMP.r) {
          const up = (t - LAMP.y) / LAMP.r;
          col = mix(hex(0x3b322d), hex(0x6a625a), step(0.5, -0.9, up) * step(0.1, 0.9, r / LAMP.r) * 0.8);
          col = mul(col, 1 + 0.12 * fbm(P, 400, 2));
          col = mix(col, DUST, 0.22 * step(-0.2, -0.95, up));
          if (Math.hypot(s - sx * LAMP.x - 0.001, t - LAMP.y) < 0.0022) col = mix(RUST_DARK, TYRE, 0.5); // socket
        } else if (r < LAMP.r + 0.0026) col = mix(STEEL, col, step(LAMP.r + 0.001, LAMP.r + 0.0026, r));
      } else if (r < LAMP.r + 0.004) col = mul(col, 0.72);
    }
    col = dirt(col, P, 0.45 * (1 - step(0.056, 0.074, t)));
    return col;
  });
  const up = V(0, 0, 1), xy = (p) => [p.x, p.y];
  for (let i = 1; i < 7; i++) {
    const a = P3(front, 0, z1), b = P3(front, i, z1), c = P3(front, i + 1, z1);
    tri(m, nose, [a, b, c], [xy(a), xy(b), xy(c)], [up, up, up]);
  }
  const under = chart(-0.042, 0.042, z0, z1, (s, t) => dirt(mul(paintBase(RED, RED_PALE, [s, y0, t]), 0.7), [s, y0, t], 0.4));
  flat(m, under, [V(-0.042, y0, z0), V(0.042, y0, z0), V(0.0385, y0, z1), V(-0.0385, y0, z1)], (p) => [p.x, p.z], V(0, -1, 0));
}

// the headlamp that is left
function buildLamp(m) {
  const cx = -MISSING * LAMP.x, cy = LAMP.y, r = LAMP.r, z0 = 0.190, z1 = 0.1985, n = 10;
  rod(m, V(cx, cy, z0), V(cx, cy, z1), r, n, (P) => dirt(paintBase(STEEL, CREAM, P), P, 0.3));
  const face = chart(-r, r, -r, r, (s, t) => {
    const d = Math.hypot(s, t), P = [cx + s, cy + t, z1];
    let col = paintBase(STEEL, CREAM_PALE, P);
    if (d < r * 0.74) {
      col = mix(hex(0x97998f), hex(0xc4c3b5), step(-0.7, 0.8, (t - s) / r / 1.4));
      col = mul(col, 1 - 0.16 * step(0.4, 0.74, d / r));
      if (Math.abs((s / 0.0026) % 1) < 0.18) col = mul(col, 0.93);
    } else if (d < r * 0.82) col = mul(col, 0.55);
    return dirt(col, P, 0.3 * step(0.2, 0.9, d / r));
  });
  const pt = (i) => V(cx + r * Math.sin((i / n) * 2 * PI), cy - r * Math.cos((i / n) * 2 * PI), z1);
  // same corners as the rod's
  const d = V(0, 0, 1), u = V(0, 1, 0).cross(d).normalize(), w = V().crossVectors(d, u);
  const corner = (i) => V(cx, cy, z1).addScaledVector(u, r * Math.cos((i / n) * 2 * PI)).addScaledVector(w, r * Math.sin((i / n) * 2 * PI));
  const st = (p) => [p.x - cx, p.y - cy];
  for (let i = 1; i < n - 1; i++) {
    const a = corner(0), b = corner(i), c = corner(i + 1);
    tri(m, face, [a, b, c], [st(a), st(b), st(c)], [d, d, d]);
  }
}

// ---------- mudguards, chassis, bumper ----------
function buildUnder(m) {
  // mudguards over the front wheels: a bent strip with a turned-down lip
  const path = [[0.1875, 0.052], [0.172, 0.0755], [0.141, 0.0835], [0.111, 0.0765], [0.102, 0.0555]]; // z, y
  const len = [0];
  for (let i = 1; i < path.length; i++) len.push(len[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const L = len[len.length - 1];
  const normal = (i) => {
    const seg = (a, b) => V(0, -(path[b][0] - path[a][0]), path[b][1] - path[a][1]).normalize();
    const n = V();
    if (i > 0) n.add(seg(i - 1, i));
    if (i < path.length - 1) n.add(seg(i, i + 1));
    if (n.y < 0 && i > 0 && i < path.length - 1) n.negate();
    n.normalize();
    return n;
  };
  const zy = (s) => {
    let i = 1;
    while (i < path.length - 1 && len[i] < s) i++;
    const k = (s - len[i - 1]) / (len[i] - len[i - 1]);
    return [lerp(path[i - 1][0], path[i][0], k), lerp(path[i - 1][1], path[i][1], k)];
  };
  const inner = [0.0375, 0.038, 0.0392, 0.0405, 0.041];
  for (const sx of [-1, 1]) {
    const xo = sx * 0.0825, drop = 0.0085;
    const top = chart(0, L, 0, 0.046, (s, t) => {
      const [z, y] = zy(s), x = xo - sx * t, P = [x, y, z];
      let col = paintBase(RED, RED_PALE, P, 0.25);
      col = groove(col, t - 0.0085, 0.0018, 0.8);
      col = dirt(col, P, 0.4 * step(0.030, 0.044, t));
      col = dust(col, P, 0.1);
      return rust(col, P, Math.min(t + 0.004, s + 0.001, L - s + 0.001), 0.0095);
    });
    const lip = chart(0, L, 0, drop, (s, t) => {
      const [z, y] = zy(s), P = [xo, y - t, z];
      return rust(paintBase(RED, RED_PALE, P), P, Math.min(drop - t, s, L - s) - 0.001, 0.0062);
    });
    for (let i = 0; i < path.length - 1; i++) {
      const j = i + 1;
      const o = (k) => V(xo, path[k][1], path[k][0]), n_ = (k) => V(sx * inner[k], path[k][1], path[k][0]);
      quad(m, top, [n_(i), o(i), o(j), n_(j)],
        [[len[i], 0.0825 - inner[i]], [len[i], 0], [len[j], 0], [len[j], 0.0825 - inner[j]]],
        [normal(i), normal(i), normal(j), normal(j)]);
      const low = (k) => o(k).setY(path[k][1] - drop);
      flat(m, lip, [o(i), low(i), low(j), o(j)], (p) => {
        const k = Math.abs(p.z - path[i][0]) < 1e-6 ? i : j;
        return [len[k], path[k][1] - p.y];
      }, V(sx, 0, 0));
    }
    // running board
    const board = chart(0.040, 0.104, 0.040, 0.084, (s, t) => {
      const P = [sx * t, 0.0555, s];
      let col = paintBase(RED, RED_PALE, P, 0.15);
      for (let k = 0; k < 3; k++) col = groove(col, t - 0.063 - k * 0.0065, 0.0016, 0.9);
      col = dirt(col, P, 0.45);
      return rust(col, P, Math.min(0.0825 - t, s - 0.045) + 0.002, 0.005);
    });
    flat(m, board, [V(sx * 0.040, 0.0555, 0.045), V(sx * 0.0825, 0.0555, 0.045), V(sx * 0.0825, 0.0555, 0.102), V(sx * 0.041, 0.0555, 0.102)],
      (p) => [p.z, Math.abs(p.x)], V(0, 1, 0));
  }
  // chassis
  const frame = (P, n) => {
    let col = paintBase(DARK, hex(0x5b5750), P);
    if (n && Math.abs(n.x) > 0.5) {
      col = groove(col, P[1] - 0.050, 0.0016, 0.8);
      for (const z of [-0.116, -0.040, -0.006, 0.028]) {
        const d = boxDist(P[2], P[1], z - 0.011, z + 0.011, 0.0345, 0.046, 0.0055);
        if (d < 0) col = mul(col, 0.52);
        else if (d < 0.0022) col = mul(col, P[1] < 0.04 ? 1.3 : 0.85);
      }
    }
    return dirt(col, P, 0.35);
  };
  box(m, -0.030, 0.030, 0.029, 0.0555, -0.188, 0.196, frame, "F");
  // bumper
  box(m, -0.072, 0.072, 0.040, 0.059, 0.1955, 0.210, (P, n) => {
    let col = paintBase(STEEL, hex(0x9c9a92), P, n.y > 0 ? 0.3 : 0);
    if (n.z > 0.5) {
      col = groove(col, P[1] - 0.0495, 0.0024);
      for (const x of [-0.056, 0.056]) {
        const d = Math.hypot(P[0] - x, P[1] - 0.0495);
        col = d < 0.0034 ? mul(col, P[1] > 0.0495 ? 1.15 : 0.8) : d < 0.0048 ? mul(col, 0.65) : col;
      }
    }
    return dirt(col, P, 0.2 + 0.35 * step(0.052, 0.04, P[1]));
  });
  // tipping hinge
  box(m, -0.042, 0.042, 0.055, 0.0765, -0.190, -0.173, (P) => dirt(paintBase(DARK, hex(0x5b5750), P), P, 0.3), "B");
  // axles
  for (const z of [0.140, -0.075, -0.150]) {
    rod(m, V(-0.053, 0.034, z), V(0.053, 0.034, z), 0.0046, 3, (P) => dirt(paintBase(STEEL, CREAM, P, -0.3), P, 0.45));
  }
  // lifting strut under the bed
  rod(m, V(0, 0.052, -0.030), V(0, 0.104, -0.056), 0.0055, 3, (P) => dirt(paintBase(STEEL, CREAM, P, -0.2), P, 0.25), PI / 6);
}

// ---------- tipper bed ----------
const BED = { L: 0.214, H: 0.052, wb: 0.0685, wt: 0.0765, hinge: V(0, 0.076, -0.188), tilt: (15 * PI) / 180 };
function buildBed(m) {
  const { L, H, wb, wt } = BED;
  const flare = Math.atan2(wt - wb, H);
  const cream = (P, up = 0) => paintBase(CREAM, CREAM_PALE, P, up);

  // floor: s across, t along from the hinge
  const floor = chart(-wb, wb, 0, L, (s, t) => {
    const P = [s, 0, t];
    let col = mul(cream(P), 0.97);
    for (const x of [-0.030, 0, 0.030]) col = groove(col, boxDist(s, t, x - 0.0045, x + 0.0045, 0.028, L - 0.026, 0.0045), 0.0024, 0.9);
    col = dirt(col, P, 0.4 * (1 - step(0.008, 0.050, t)));
    col = dust(col, P, 0.08);
    const edge = Math.min(wb - Math.abs(s), L - t + 0.003);
    col = rust(col, P, edge, 0.0105 + 0.006 * (1 - t / L));
    return rust(col, P, t, 0.026);
  });
  flat(m, floor, [V(-wb, 0, 0), V(wb, 0, 0), V(wb, 0, L), V(-wb, 0, L)], (p) => [p.x, p.z], V(0, 1, 0));

  // sides: s along the length, t up
  for (const sx of [-1, 1]) {
    const dented = sx === 1;
    const paint = (s, t) => {
      const P = [sx * lerp(wb, wt, t / H), t, s];
      let col = cream(P);
      // pressed panel
      col = groove(col, boxDist(s, t, 0.013, L - 0.013, 0.011, H - 0.010, 0.008), 0.0026);
      col = dirt(col, P, 0.35 * (1 - step(0.002, 0.020, t)));
      if (dented) { // shade under the upper lip of the hollow, light on the lower
        const x = (s - 0.44 * L) / 0.055;
        const up = (t - 0.68 * H) / 0.014, low = (t - 0.27 * H) / 0.010;
        col = mul(col, 1 - 0.3 * Math.exp(-x * x - up * up) + 0.16 * Math.exp(-x * x - low * low));
      }
      return rust(col, P, t, 0.0112 + 0.004 * (1 - step(0, 0.06, s)));
    };
    const c = chart(0, L, 0, H, paint);
    const out = V(sx * Math.cos(flare), -Math.sin(flare), 0);
    if (!dented) {
      flat(m, c, [V(sx * wb, 0, 0), V(sx * wt, H, 0), V(sx * wt, H, L), V(sx * wb, 0, L)], (p) => [p.z, p.y], out);
      continue;
    }
    const us = [0, 0.2, 0.44, 0.71, 1], vs = [0, 0.3, 0.68, 1];
    const push = [[0, 0, 0, 0], [0, 0.0085, 0.0095, 0], [0, 0.0165, 0.018, 0], [0, 0.0070, 0.0085, 0], [0, 0, 0, 0]];
    const grid = us.map((u, i) => vs.map((v, j) => V(sx * (lerp(wb, wt, v) - push[i][j]), v * H, u * L)));
    const normals = grid.map((col) => col.map(() => V()));
    const cells = [];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
      for (const t of [[[i, j], [i + 1, j], [i + 1, j + 1]], [[i, j], [i + 1, j + 1], [i, j + 1]]]) {
        const [a, b, d] = t.map(([x, y]) => grid[x][y]);
        const n = V().subVectors(b, a).cross(V().subVectors(d, a));
        if (n.x * sx < 0) n.negate();
        for (const [x, y] of t) normals[x][y].add(n);
        cells.push(t);
      }
    }
    // the rim and the floor seam stay true
    for (let i = 0; i <= 4; i++) for (const j of [0, 3]) normals[i][j].normalize().lerp(out, 0.3);
    for (let j = 0; j <= 3; j++) for (const i of [0, 4]) normals[i][j].normalize().lerp(out, 0.3);
    for (const t of cells) {
      const p = t.map(([x, y]) => grid[x][y]);
      tri(m, c, p, t.map(([x, y]) => [us[x] * L, vs[y] * H]), t.map(([x, y]) => normals[x][y].clone().normalize()));
    }
  }
  // headboard
  const head = chart(-wt, wt, 0, H, (s, t) => {
    const P = [s, t, L];
    let col = cream(P);
    col = groove(col, boxDist(s, t, -0.055, 0.055, 0.012, H - 0.010, 0.008), 0.0026);
    col = dirt(col, P, 0.3 * (1 - step(0.002, 0.018, t)));
    return rust(col, P, t, 0.0105);
  });
  flat(m, head, [V(-wb, 0, L), V(wb, 0, L), V(wt, H, L), V(-wt, H, L)], (p) => [p.x, p.y], V(0, 0, 1));

  // rolled rim round the top: a three-sided bead with mitred corners
  const path = [V(-wt, H, 0.001), V(-wt, H, L), V(wt, H, L), V(wt, H, 0.001)];
  const out = [V(-1, 0, 0), V(-1, 0, 1), V(1, 0, 1), V(1, 0, 0)];
  const prof = [[0.0042, -0.0016], [0, 0.0040], [-0.0032, -0.0022]]; // outward, up
  const P3 = (i, k) => path[i].clone().addScaledVector(out[i], prof[k][0]).add(V(0, prof[k][1], 0));
  const nrm = (i, k) => out[i].clone().normalize().multiplyScalar(prof[k][0]).add(V(0, prof[k][1], 0)).normalize();
  for (let i = 0; i < 3; i++) {
    const len = path[i].distanceTo(path[i + 1]);
    for (let k = 0; k < 3; k++) {
      const j = (k + 1) % 3;
      const c = chart(0, len, 0, 0.0075, (s, t) => {
        const p = path[i].clone().lerp(path[i + 1], s / len);
        let col = cream([p.x, p.y + t, p.z], 0.25);
        col = mul(col, 1.05 - 0.1 * step(0, 0.0075, t));
        return dust(col, [p.x, p.y, p.z], 0.1);
      });
      quad(m, c, [P3(i, k), P3(i + 1, k), P3(i + 1, j), P3(i, j)],
        [[0, 0], [len, 0], [len, 0.0075], [0, 0.0075]], [nrm(i, k), nrm(i + 1, k), nrm(i + 1, j), nrm(i, j)]);
    }
  }
  for (const i of [0, 3]) {
    const c = chart(-0.006, 0.006, -0.006, 0.006, (s, t) => mul(cream([path[i].x + s, t, 0]), 0.8));
    tri(m, c, [P3(i, 0), P3(i, 1), P3(i, 2)], prof, [V(0, 0, -1), V(0, 0, -1), V(0, 0, -1)]);
  }
}

// tailgate, hung by its one good pin; origin at that pin
const GATE = { w: 0.0745, h: 0.053, pin: -0.066 };
function buildGate(m) {
  const { w, h, pin } = GATE, th = 0.0045;
  const x0 = -w - pin, x1 = w - pin, y0 = -h, y1 = 0.002; // origin at the pin
  const wb = BED.wb + 0.001;
  const corners = [[-wb - pin, y0], [wb - pin, y0], [x1, y1], [x0, y1]];
  const paint = (inside) => (s, t) => {
    const P = [s + pin, t + h + (inside ? 0.3 : 0), 0];
    let col = paintBase(CREAM, CREAM_PALE, P);
    col = groove(col, boxDist(s, t, -pin - 0.056, -pin + 0.056, y0 + 0.012, y1 - 0.012, 0.007), 0.0026);
    for (const x of [-0.047, 0.047]) { // hinge straps; the far one has lost its pin
      const d = boxDist(s, t, -pin + x - 0.006, -pin + x + 0.006, y1 - 0.016, y1 + 0.004, 0.003);
      col = groove(col, d, 0.0018);
      const r = Math.hypot(s + pin - x, t - (y1 - 0.008));
      if (r < 0.0032) col = x < 0 ? mix(STEEL, DARK, step(0.0012, 0.003, r)) : mix(RUST_DARK, TYRE, 0.4);
    }
    col = dirt(col, P, 0.35 * (1 - step(y0 + 0.002, y0 + 0.022, t)));
    return rust(col, P, t - y0, 0.0115);
  };
  const front = chart(x0, x1, y0, y1, paint(false)), back = chart(x0, x1, y0, y1, paint(true));
  const at = (i, z) => V(corners[i][0], corners[i][1], z);
  const st = (p) => [p.x, p.y];
  flat(m, back, [at(0, -th), at(1, -th), at(2, -th), at(3, -th)], st, V(0, 0, -1));
  flat(m, front, [at(0, 0), at(1, 0), at(2, 0), at(3, 0)], st, V(0, 0, 1));
  const normals = [V(0, -1, 0), V(1, 0, 0), V(0, 1, 0), V(-1, 0, 0)];
  for (let i = 0; i < 4; i++) {
    const a = at(i, 0), b = at((i + 1) % 4, 0), len = a.distanceTo(b);
    const c = chart(0, len, -th, 0, (s, t) => {
      const p = a.clone().lerp(b, s / len);
      const P = [p.x + pin, p.y + h, t];
      let col = paintBase(CREAM, CREAM_PALE, P, 0.2);
      return i === 2 ? col : rust(col, P, i === 0 ? 0 : p.y - y0, 0.011);
    });
    quad(m, c, [at(i, -th), at((i + 1) % 4, -th), b, a], [[0, -th], [len, -th], [len, 0], [0, 0]], [normals[i], normals[i], normals[i], normals[i]]);
  }
}

// ---------- wheels ----------
const R = 0.034, W = 0.033, SIDES = 12;
// dried mud: one soft, thin-edged film; k = how thick it lies here (0 to 1)
const mud = (col, P, k) => {
  const m = mul(mix(MUD, MUD_PALE, 0.5 + 0.35 * fbm(P, 60, 2)), 1 + 0.05 * fbm(P, 420, 2));
  return mix(col, m, Math.max(0, Math.min(0.9, k * (1 + 0.16 * fbm(P, 55, 3)))));
};
function wheelCharts(seed) {
  const C = 2 * PI * R;
  const tread = chart(0, C, 0, W, (s, t) => { // t = 0 at the inner edge
    const a = s / R, P = [R * Math.cos(a) + seed, R * Math.sin(a), t];
    let col = mul(TYRE, 1 + 0.14 * fbm(P, 60, 3));
    const low = 0.5 + 0.5 * Math.cos(a); // 1 at the ground (s = 0), 0 on top
    col = mud(col, P, 0.5 + 0.34 * sm(low));
    const u = (s / (C / 24) + Math.abs(t - W / 2) / 0.012) % 1; // chevron blocks, cut through the mud
    if (t > 0.004 && t < W - 0.004) {
      if (u < 0.2) col = mul(col, 0.62);
      else if (u < 0.34) col = mul(col, 1.15);
    }
    return groove(col, t - W / 2, 0.0022, 1.2);
  });
  const face = (outer) => chart(-R, R, -R, R, (s, t) => {
    const r = Math.hypot(s, t), P = [s + seed, t, outer ? 0.05 : -0.05];
    let col = mul(TYRE, 1.06 + 0.12 * fbm(P, 60, 3));
    col = groove(col, r - 0.0275, 0.0025, 1.1);
    col = mud(col, P, step(0.019, R, r) * (0.26 + 0.62 * step(0.6 * R, -R, t)));
    if (r < 0.0185) {
      col = paintBase(CREAM, CREAM_PALE, P, -0.25);
      col = mul(col, 0.9 + 0.14 * step(0.017, 0.006, r));
      col = groove(col, r - 0.0122, 0.002);
      if (r < 0.0052) col = mix(STEEL, DARK, step(0.0022, 0.005, r) * 0.7);
      col = dirt(col, P, 0.2 + 0.3 * step(0.012, 0.018, r));
    } else if (r < 0.0205) col = mul(col, 0.62);
    return col;
  });
  return { tread, outer: face(true), inner: face(false) };
}
// wheel about its own centre, axle along X, outer face towards +X (side = 1) or -X
function buildWheel(m, side, ch) {
  const xo = (side * W) / 2, xi = -xo, soft = 0.75;
  const ang = (i) => -PI / 2 + (i / SIDES) * 2 * PI; // a corner at the bottom
  const pt = (x, i) => V(x, R * Math.sin(ang(i)), R * Math.cos(ang(i)));
  const n = (i, k) => V(k * soft, Math.sin(ang(i)), Math.cos(ang(i)));
  for (let i = 0; i < SIDES; i++) {
    const s0 = (i / SIDES) * 2 * PI * R, s1 = ((i + 1) / SIDES) * 2 * PI * R;
    quad(m, ch.tread, [pt(xi, i), pt(xo, i), pt(xo, i + 1), pt(xi, i + 1)],
      [[s0, 0], [s0, W], [s1, W], [s1, 0]], [n(i, -side), n(i, side), n(i + 1, side), n(i + 1, -side)]);
  }
  for (const [x, c, dir] of [[xo, ch.outer, side], [xi, ch.inner, -side]]) {
    const st = (p) => [-p.z * dir, p.y];
    const nn = V(dir, 0, 0);
    for (let i = 1; i < SIDES - 1; i++) {
      const a = pt(x, 0), b = pt(x, i), d = pt(x, i + 1);
      tri(m, c, [a, b, d], [st(a), st(b), st(d)], [nn, nn, nn]);
    }
  }
}

// ---------- atlas ----------
function atlas() {
  const pad = 3;
  const order = [...charts].sort((a, b) => (b.t1 - b.t0) - (a.t1 - a.t0));
  const pack = (D) => {
    // skyline packing
    const sky = new Int32Array(TEX);
    for (const c of order) {
      const w = Math.ceil((c.s1 - c.s0) * D) + pad * 2, h = Math.ceil((c.t1 - c.t0) * D) + pad * 2;
      if (w > TEX) return false;
      let best = 1e9, bx = 0;
      for (let x = 0; x <= TEX - w; x += 2) {
        let y = 0;
        for (let i = x; i < x + w && y < best; i++) if (sky[i] > y) y = sky[i];
        if (y < best) { best = y; bx = x; }
      }
      if (best + h > TEX) return false;
      sky.fill(best + h, bx, bx + w);
      c.px = bx + pad; c.py = best + pad; c.w = w - pad * 2; c.h = h - pad * 2; c.D = D;
    }
    return true;
  };
  let D = 2600;
  while (!pack(D)) D *= 0.97;
  pack(D);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const g = canvas.getContext("2d");
  const img = g.createImageData(TEX, TEX), px = img.data;
  for (let i = 0; i < px.length; i += 4) { px[i] = 110; px[i + 1] = 95; px[i + 2] = 85; px[i + 3] = 255; }
  for (const c of order) {
    for (let y = -pad; y < c.h + pad; y++) {
      const t = Math.min(c.t1, Math.max(c.t0, c.t0 + (y + 0.5) / c.D));
      for (let x = -pad; x < c.w + pad; x++) {
        const s = Math.min(c.s1, Math.max(c.s0, c.s0 + (x + 0.5) / c.D));
        const X = c.px + x, Y = c.py + y;
        const col = c.paint(s, t);
        // fine grain, 1 to 3 px
        const k = 1 + 0.07 * (hash(X, Y, 3) - 0.5) + 0.07 * (noise(X / 2.6, Y / 2.6, 7.5) - 0.5);
        const o = (Y * TEX + X) * 4;
        px[o] = col[0] * k; px[o + 1] = col[1] * k; px[o + 2] = col[2] * k;
      }
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  charts.length = 0;
  const body = makeMesh("body"), lamp = makeMesh("headlamp"), bed = makeMesh("bed"), gate = makeMesh("tailgate");
  buildCab(body);
  buildBonnet(body);
  buildUnder(body);
  buildLamp(lamp);
  buildBed(bed);
  buildGate(gate);
  const sets = [wheelCharts(0), wheelCharts(0.37)];
  const wheels = [];
  const spots = [["front", 0.140], ["middle", -0.075], ["rear", -0.150]];
  let k = 0;
  for (const [where, z] of spots) {
    for (const side of [-1, 1]) {
      const m = makeMesh(`wheel_${where}_${side > 0 ? "left" : "right"}`);
      buildWheel(m, side, sets[k % 2]);
      wheels.push({ m, x: side * (0.085 - W / 2), z, });
      k++;
    }
  }

  const map = atlas();
  const material = new THREE.MeshStandardMaterial({ map, roughness: 0.66, metalness: 0.12, side: THREE.DoubleSide });
  material.name = "old pressed steel";
  const mesh = (m) => {
    const uv = [];
    for (let i = 0; i < m.st.length; i++) {
      const c = m.ch[i], [s, t] = m.st[i];
      uv.push((c.px + (s - c.s0) * c.D) / TEX, 1 - (c.py + (t - c.t0) * c.D) / TEX);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(m.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(m.nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const o = new THREE.Mesh(g, material);
    o.name = m.name;
    o.castShadow = o.receiveShadow = true;
    return o;
  };

  const truck = new THREE.Group();
  truck.name = "toyTruck";
  truck.add(mesh(body), mesh(lamp));
  const bedMesh = mesh(bed);
  bedMesh.position.copy(BED.hinge);
  bedMesh.rotation.x = -BED.tilt;
  truck.add(bedMesh);
  // the gate hangs plumb from its one pin and has swung down
  const gateMesh = mesh(gate);
  const pinAt = V(GATE.pin, BED.H + 0.001, -0.001).applyAxisAngle(V(1, 0, 0), -BED.tilt).add(BED.hinge);
  gateMesh.position.copy(pinAt).z -= 0.0015;
  gateMesh.rotation.z = (-30 * PI) / 180;
  truck.add(gateMesh);
  for (const w of wheels) {
    const o = mesh(w.m);
    o.position.set(w.x, R, w.z);
    truck.add(o);
  }
  return truck;
}
