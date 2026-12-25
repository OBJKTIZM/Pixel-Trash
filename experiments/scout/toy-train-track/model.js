import * as THREE from "three";

// Toy train track: three beech pieces, built in millimetres along one path, scaled to metres.
// s = distance along the path, u = across the track, y = up.

const DEG = Math.PI / 180;
const Y = new THREE.Vector3(0, 1, 0);

// ---------- path: curve, short straight, curve ----------
const LA = 160, LB = 90, LC = 160, TURN = 30 * DEG, R = LA / TURN, H0 = -6 * DEG;
const SB = LA, SC = LA + LB, SEND = SC + LC;

function frame(s) {
  let h, x, z;
  const arc = (x0, z0, h0, d) => {
    const h1 = h0 + d / R;
    return [x0 + R * (Math.sin(h1) - Math.sin(h0)), z0 - R * (Math.cos(h1) - Math.cos(h0)), h1];
  };
  if (s <= SB) [x, z, h] = arc(0, 0, H0, s);
  else {
    const [x1, z1, h1] = arc(0, 0, H0, LA);
    if (s <= SC) { h = h1; x = x1 + Math.cos(h) * (s - SB); z = z1 + Math.sin(h) * (s - SB); }
    else [x, z, h] = arc(x1 + Math.cos(h1) * LB, z1 + Math.sin(h1) * LB, h1, s - SC);
  }
  return {
    s, P: new THREE.Vector3(x, 0, z),
    T: new THREE.Vector3(Math.cos(h), 0, Math.sin(h)),
    L: new THREE.Vector3(-Math.sin(h), 0, Math.cos(h)),
  };
}
const ringPt = (f, u, y) => f.P.clone().addScaledVector(f.L, u).addScaledVector(Y, y);

// ---------- texture layout (pixels) ----------
const TS = 512, K = 1.9, KE = 2.5;
const PROFILE = [[-20, 12], [-16.4, 12], [-13.1, 8.6], [-9.8, 12], [9.8, 12], [13.1, 8.6], [16.4, 12], [20, 12]];
const WP = [0];
for (let i = 1; i < PROFILE.length; i++) WP.push(WP[i - 1] + Math.hypot(PROFILE[i][0] - PROFILE[i - 1][0], PROFILE[i][1] - PROFILE[i - 1][1]));
const WMAX = WP[WP.length - 1];
function wOfU(u) { // unwrapped distance across the top for a lateral position
  for (let i = 1; i < PROFILE.length; i++) if (u <= PROFILE[i][0] + 1e-6) {
    const t = (u - PROFILE[i - 1][0]) / (PROFILE[i][0] - PROFILE[i - 1][0]);
    return WP[i - 1] + t * (WP[i] - WP[i - 1]);
  }
  return WMAX;
}
const TOP = [{ x: 2, y: 2, s0: 0 }, { x: 2, y: 100, s0: SC }];
const SIDE = [{ "1": 198, "-1": 224 }, { "1": 250, "-1": 276 }];
const BOT = { x: 2, y: 302 };
const CAPBOX = [0, 1, 2, 3].map(i => ({ x: 3 + i * 106, y: 382 }));
const WALLBOX = { A: { x: 3, y: 420 }, P: { x: 133, y: 420 }, C: { x: 263, y: 420 }, S: { x: 393, y: 420 } };
const STUBBOX = { top: { x: 4, y: 460 }, bot: { x: 44, y: 460 } };

const uvTop = (g, s, u, w) => [TOP[g].x + (s - TOP[g].s0) * K, TOP[g].y + (w ?? wOfU(u)) * K];
const uvSide = (g, s, side, y) => [2 + (s - TOP[g].s0) * K, SIDE[g][String(side)] + 1 + (12 - y) * K];
const uvBot = (g, s, u) => [BOT.x + (s - TOP[g].s0) * K, BOT.y + (u + 20) * K];
const uvCap = (i, u, y) => [CAPBOX[i].x + (u + 20) * KE, CAPBOX[i].y + (12 - y) * KE];

// ---------- mesh builder ----------
function builder() {
  const pos = [], nor = [], uv = [];
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  function tri(a, b, c, hint) {
    e1.subVectors(b.p, a.p); e2.subVectors(c.p, a.p); e1.cross(e2);
    const list = e1.dot(hint) >= 0 ? [a, b, c] : [a, c, b];
    for (const v of list) {
      pos.push(v.p.x, v.p.y, v.p.z);
      const n = (v.n || hint).clone().normalize(); nor.push(n.x, n.y, n.z);
      uv.push(v.uv[0] / TS, 1 - v.uv[1] / TS);
    }
  }
  return {
    tri,
    quad(a, b, c, d, hint) { tri(a, b, c, hint); tri(a, c, d, hint); },
    poly(contour, make, hint) { // contour: [u, s or y]
      const pts = contour.map(p => new THREE.Vector2(p[0], p[1]));
      const verts = contour.map(make);
      for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(pts, [])) tri(verts[i], verts[j], verts[k], hint);
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      return g;
    },
  };
}

// ---------- swept strips ----------
const SOFT = 0.55; // normals lean together on the outer edge so it reads as rounded
function strips(m, g, rings, i, skipCentre, skipBottom) {
  const a = rings[i], b = rings[i + 1];
  const V = (f, u, y, n, uv) => ({ p: ringPt(f, u, y), n: f.L.clone().multiplyScalar(n[0]).addScaledVector(Y, n[1]), uv });
  const hintOf = n => a.L.clone().add(b.L).multiplyScalar(n[0] / 2).addScaledVector(Y, n[1]);
  for (let k = 0; k < PROFILE.length - 1; k++) {
    if (skipCentre && k === 3) continue;
    const [u0, y0] = PROFILE[k], [u1, y1] = PROFILE[k + 1];
    const len = Math.hypot(u1 - u0, y1 - y0);
    const n = [-(y1 - y0) / len, (u1 - u0) / len];
    let n0 = n, n1 = n;
    if (k === 0) n0 = [-SOFT, 1];
    if (k === PROFILE.length - 2) n1 = [SOFT, 1];
    // the two walls of each V lean together at the bottom, like a round-bottomed groove
    if (k === 1 || k === 4) n1 = [n[0] * 0.55, n[1]];
    if (k === 2 || k === 5) n0 = [n[0] * 0.55, n[1]];
    m.quad(
      V(a, u0, y0, n0, uvTop(g, a.s, u0, WP[k])), V(b, u0, y0, n0, uvTop(g, b.s, u0, WP[k])),
      V(b, u1, y1, n1, uvTop(g, b.s, u1, WP[k + 1])), V(a, u1, y1, n1, uvTop(g, a.s, u1, WP[k + 1])), hintOf(n));
  }
  for (const side of [1, -1]) {
    const hi = [side, SOFT], lo = [side, 0];
    m.quad(
      V(a, 20 * side, 0, lo, uvSide(g, a.s, side, 0)), V(b, 20 * side, 0, lo, uvSide(g, b.s, side, 0)),
      V(b, 20 * side, 12, hi, uvSide(g, b.s, side, 12)), V(a, 20 * side, 12, hi, uvSide(g, a.s, side, 12)), hintOf([side, 0]));
  }
  if (!skipBottom) {
    const B = (f, u) => ({ p: ringPt(f, u, 0), uv: uvBot(g, f.s, u) });
    m.quad(B(a, -20), B(b, -20), B(b, 20), B(a, 20), new THREE.Vector3(0, -1, 0));
  }
}

// a point inside (or just past) a segment, so end pieces meet the rings exactly
function mapSeg(a, b, endFrame) {
  return (u, s, y) => {
    if (endFrame && s > endFrame.s) return ringPt(endFrame, u, y).addScaledVector(endFrame.T, s - endFrame.s);
    const t = (s - a.s) / (b.s - a.s);
    return ringPt(a, u, y).lerp(ringPt(b, u, y), t);
  };
}

const CD = 11; // peg / socket centre, from the end face
function keyhole(r, h, n) { // [u, d] points from the left of the neck, round the knob, to the right
  const phi = Math.asin(h / r), out = [];
  for (let i = 0; i < n; i++) {
    const a = -phi - (2 * Math.PI - 2 * phi) * i / (n - 1);
    out.push([r * Math.sin(a), CD - r * Math.cos(a)]);
  }
  return out;
}

// walls along an open [u, s] line; "inward" for a socket
function walls(m, map, line, box, centre, inward) {
  let run = 0;
  const dirs = line.slice(1).map((p, i) => [p[0] - line[i][0], p[1] - line[i][1]]);
  const radial = p => {
    const v = map(p[0], p[1], 0).sub(map(centre[0], centre[1], 0));
    return inward ? v.negate() : v;
  };
  for (let i = 0; i < dirs.length; i++) {
    const p = line[i], q = line[i + 1], len = Math.hypot(...dirs[i]);
    const a = map(p[0], p[1], 0), b = map(q[0], q[1], 0);
    const hint = new THREE.Vector3().subVectors(b, a).cross(Y).normalize();
    const mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const neck = i === 0 || i === dirs.length - 1;
    const ref = neck
      ? map(mid[0] + Math.sign(mid[0]) * (inward ? -1 : 1), mid[1], 0).sub(map(mid[0], mid[1], 0))
      : radial(mid);
    if (hint.dot(ref) < 0) hint.negate();
    const V = (pt, y, along) => ({ p: map(pt[0], pt[1], y), n: neck ? hint : radial(pt).normalize(), uv: [box.x + along * KE, box.y + (12 - y) * KE] });
    m.quad(V(p, 0, run), V(q, 0, run + len), V(q, 12, run + len), V(p, 12, run), hint);
    run += len;
  }
}

function socket(m, g, rings, n, box, capIndex) {
  const a = rings[0], b = rings[1], map = mapSeg(a, b), s0 = a.s, len = b.s - a.s;
  const h = 3.6, kh = keyhole(6.6, h, n).map(([u, d]) => [u, s0 + d]);
  const cut = [[-h, s0], ...kh, [h, s0]];
  const up = new THREE.Vector3(0, 1, 0);
  m.poly([[-9.8, s0], ...cut, [9.8, s0], [9.8, s0 + len], [-9.8, s0 + len]],
    ([u, s]) => ({ p: map(u, s, 12), uv: uvTop(g, s, u) }), up);
  m.poly([[-20, s0], ...cut, [20, s0], [20, s0 + len], [-20, s0 + len]],
    ([u, s]) => ({ p: map(u, s, 0), uv: uvBot(g, s, u) }), up.clone().negate());
  walls(m, map, cut, box, [0, s0 + CD], true);
  const back = a.T.clone().negate();
  for (const side of [-1, 1]) {
    const half = [[20, 0], [h, 0], [h, 12], [9.8, 12], [13.1, 8.6], [16.4, 12], [20, 12]].map(([u, y]) => [u * side, y]);
    m.poly(half, ([u, y]) => ({ p: ringPt(a, u, y), uv: uvCap(capIndex, u, y) }), back);
  }
}

function peg(m, g, rings, n) {
  const a = rings[rings.length - 2], b = rings[rings.length - 1], map = mapSeg(a, b, b), s1 = b.s;
  const h = 3.2, kh = keyhole(6.3, h, n).map(([u, d]) => [u, s1 + d]);
  const line = [[-h, s1], ...kh, [h, s1]];
  const rev = [...line].reverse();
  const up = new THREE.Vector3(0, 1, 0);
  m.poly([[-9.8, a.s], [9.8, a.s], [9.8, s1], ...rev, [-9.8, s1]],
    ([u, s]) => ({ p: map(u, s, 12), uv: uvTop(g, s, u) }), up);
  m.poly([[-20, a.s], [20, a.s], [20, s1], ...rev, [-20, s1]],
    ([u, s]) => ({ p: map(u, s, 0), uv: uvBot(g, s, u) }), up.clone().negate());
  walls(m, map, line, WALLBOX.P, [0, s1 + CD], false);
  for (const side of [-1, 1]) {
    const half = [[20, 0], [h, 0], [h, 12], [9.8, 12], [13.1, 8.6], [16.4, 12], [20, 12]].map(([u, y]) => [u * side, y]);
    m.poly(half, ([u, y]) => ({ p: ringPt(b, u, y), uv: uvCap(1, u, y) }), b.T);
  }
}

// the broken last peg: a short neck snapped into two splinters
function stub(m, end) {
  const w = 3.2;
  const face = [[-20, 0], [-w, 0], [-w, 11], [w, 11], [w, 0], [20, 0], [20, 12], [16.4, 12], [13.1, 8.6], [9.8, 12], [-9.8, 12], [-13.1, 8.6], [-16.4, 12], [-20, 12]];
  m.poly(face, ([u, y]) => ({ p: ringPt(end, u, y), uv: uvCap(3, u, y) }), end.T);
  // [u, d past the end, top y, bottom y]
  const pts = [[-w, 0, 11, 0], [-2.9, 8.6, 10.6, 2.2], [-0.4, 2.8, 7.2, 1.0], [2.2, 11.5, 6.0, 1.2], [w, 0, 11, 0]];
  const at = (u, d, y) => ringPt(end, u, y).addScaledVector(end.T, d);
  const flat = pts.map(p => [p[0], p[1]]);
  m.poly(flat, (p, i) => ({ p: at(p[0], p[1], pts[i][2]), uv: [STUBBOX.top.x + (p[0] + 4) * 4, STUBBOX.top.y + p[1] * 4] }), Y);
  m.poly(flat, (p, i) => ({ p: at(p[0], p[1], pts[i][3]), uv: [STUBBOX.bot.x + (p[0] + 4) * 4, STUBBOX.bot.y + p[1] * 4] }), new THREE.Vector3(0, -1, 0));
  let run = 0;
  const mid = at(0, 1.5, 5);
  for (let i = 0; i < pts.length - 1; i++) {
    const p = pts[i], q = pts[i + 1], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const a = at(p[0], p[1], p[3]), b = at(q[0], q[1], q[3]);
    const hint = new THREE.Vector3().subVectors(b, a).cross(Y).normalize();
    if (hint.dot(a.clone().add(b).multiplyScalar(0.5).sub(mid)) < 0) hint.negate();
    const V = (pt, y, al) => ({ p: at(pt[0], pt[1], y), uv: [WALLBOX.S.x + al * KE, WALLBOX.S.y + (12 - y) * KE] });
    m.quad(V(p, p[3], run), V(q, q[3], run + len), V(q, q[2], run + len), V(p, p[2], run), hint);
    run += len;
  }
}

// ---------- paint ----------
const hash = (x, y, z) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = t => t * t * (3 - 2 * t);
  const xf = f(x - xi), yf = f(y - yi), zf = f(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  const c = (dz) => l(
    l(hash(xi, yi, zi + dz), hash(xi + 1, yi, zi + dz), xf),
    l(hash(xi, yi + 1, zi + dz), hash(xi + 1, yi + 1, zi + dz), xf), yf);
  return l(c(0), c(1), zf);
}
const fbm = (x, y, z) => noise(x, y, z) * 0.55 + noise(x * 2.3, y * 2.3, z * 2.3) * 0.3 + noise(x * 5.1, y * 5.1, z * 5.1) * 0.15;
const clamp = v => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

const WOOD = [144, 133, 116], DIRT = [62, 55, 46], DAMP = [62, 59, 52], DUST = [174, 170, 161], CRACK = [62, 50, 38], PALE = [165, 156, 141];

// o: { s, u, y, face: "top"|"side"|"bottom"|"cap"|"wall"|"break" }
function colour({ s, u, y, face }) {
  const piece = s < SB - 0.01 ? 0 : s <= SC + 0.01 ? 1 : 2;
  const seed = piece * 37.3;
  const across = face === "side" ? y * 1.3 + u : u + y * 0.6;
  let c = mul(WOOD, [0.99, 0.95, 1.01][piece]);
  // slow unevenness and fine grain running along the piece
  c = mul(c, 1 + (fbm(s / 46 + seed, u / 26, y / 20) - 0.5) * 0.17);
  if (face === "cap") {
    const rr = Math.hypot(u - 7 + piece * 6, y + 16);
    c = mul(c, 0.88 + (noise(rr / 1.7, seed, 0) - 0.5) * 0.13 + (noise(u * 1.6, y * 1.6, seed) - 0.5) * 0.08);
    if (s >= SEND) c = mix(c, DIRT, 0.55 * (1 - smooth(2.5, 9, Math.hypot(u * 1.2, Math.max(0, y - 9)))));
  } else {
    const g = noise(s / 11 + seed, across / 0.95, 3) - 0.5;
    const g2 = noise(s / 30 + seed, across / 2.6, 9) - 0.5;
    c = mul(c, 1 + g * 0.11 + g2 * 0.09 + (noise(s * 1.4, across * 1.4, seed) - 0.5) * 0.055);
  }

  const au = Math.abs(u);
  if (face === "top") {
    const gd = Math.abs(au - 13.1); // distance from the middle of a groove
    if (gd < 3.3) {
      const n = fbm(s / 14 + seed, u / 3, 5);
      let d = 0.72 + 0.26 * (1 - smooth(0.6, 3.2, gd)) + (n - 0.5) * 0.4;
      c = mix(c, DIRT, clamp(d));
      // the lip the wheels rub
      c = mix(c, PALE, smooth(2.5, 3.3, gd) * 0.14);
      // packed dirt along the bottom
      c = mul(c, 1 - (1 - smooth(0.2, 1.3, gd)) * (0.12 + 0.18 * noise(s / 9, u, seed)));
    } else {
      const spill = 1 - smooth(3.3, 5.2 + 2 * fbm(s / 8, u / 3, 1), gd);
      c = mix(c, DIRT, spill * 0.3);
    }
    const edge = smooth(18.0, 19.8, au + (noise(s / 6, u, 2) - 0.5) * 1.6);
    c = mix(c, PALE, edge * (0.4 + 0.45 * noise(s / 17, u, 12)));
  }
  if (face === "side") {
    c = mix(c, PALE, smooth(10.1, 11.8, y + (noise(s / 6, 2, u) - 0.5) * 1.4) * 0.4);
    const foot = 1 - smooth(0.3, 3 + 3 * fbm(s / 13, u, 4), y);
    c = mix(c, DIRT, foot * 0.45);
  }
  if (face === "bottom") c = mix(c, DIRT, 0.1 + 0.2 * smooth(0.45, 0.8, fbm(s / 30, u / 18, 7)));
  if (face === "wall") {
    c = mul(c, 0.82);
    c = mix(c, DIRT, 0.55 * (1 - smooth(0, 9, y + (fbm(s / 5, u / 3, 2) - 0.5) * 5)));
  }
  if (face === "break") {
    c = mix(c, PALE, 0.2);
    c = mul(c, 1 + (noise(u * 1.5, s / 9, y / 5) - 0.5) * 0.65);
    c = mix(c, DIRT, 0.35 * smooth(0.42, 0.75, fbm(u / 2, s / 3, y / 3)));
  }

  // one thin haze of dust, a little more in the grooves
  const inGroove = face === "top" && y < 11;
  c = mix(c, DUST, face === "bottom" || face === "break" ? 0 : inGroove ? 0.03 : face === "top" ? 0.07 : 0.03);

  // the joint between the first two pieces, with the seated peg
  if (face === "top" || face === "side" || face === "bottom") {
    let d = 1e9;
    if (au > 3.3) d = Math.abs(s - SB);
    if (face !== "side") {
      const rk = 6.3, dj = CD - Math.sqrt(rk * rk - 3.2 * 3.2), t = s - SB;
      if (t >= -0.3 && t <= dj) d = Math.min(d, Math.abs(au - 3.25));
      if (t >= dj - 0.2) d = Math.min(d, Math.abs(Math.hypot(u, t - CD) - rk));
    }
    if (d < 2.6) {
      c = mix(c, DIRT, (1 - smooth(0.2, 2.6, d)) * 0.24);
      c = mix(c, CRACK, (1 - smooth(0.15, 0.8, d)) * (0.45 + 0.22 * noise(s / 4, u / 4, 6)));
    }
  }

  // damp at the first end
  if (s < 140) {
    const reach = s + (fbm(u / 13 + 3, s / 17, y / 13) - 0.5) * 52 + (noise(u / 2.5, s / 3, y / 2.5) - 0.5) * 8 + u * 0.3;
    const wet = 1 - smooth(58, 102, reach);
    if (wet > 0) {
      const deep = 1 - smooth(8, 80, reach);
      c = mix(c, mix(mul(c, 0.62), DAMP, deep), wet * (0.75 + 0.2 * fbm(u / 4, s / 5, y / 4)));
    }
  }

  // a hairline crack across the middle piece, from the front edge, thinning out
  if ((face === "top" || face === "side") && s > 185 && s < 235) {
    const k = clamp((u + 15) / 35);
    const at = 208 + (u - 20) * 0.28 + (noise(u / 9, 11, 1) - 0.5) * 4 + (noise(u / 2.2, 5, 2) - 0.5) * 1.1;
    let w = 0.1 + 1.3 * k * k, d = Math.abs(s - at), on = u > -15;
    if (face === "side") {
      on = u > 0;
      const t = clamp((y - 2) / 10);
      w = 1.7 * t; d = Math.abs(s - (208 + (12 - y) * 0.35 + (noise(y / 3, 2, 8) - 0.5) * 3));
    }
    if (on && w > 0.05) {
      const fade = face === "side" ? smooth(2, 5, y) : smooth(-15, -8, u);
      c = mix(c, PALE, (1 - smooth(0.4, 1.3, Math.abs(d - w - 0.5))) * 0.35 * fade);
      c = mix(c, CRACK, (1 - smooth(w * 0.55, w + 0.35, d)) * fade);
    }
  }
  return c;
}

function texture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TS;
  const ctx = cv.getContext("2d");
  const img = ctx.createImageData(TS, TS);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) { d[i] = WOOD[0]; d[i + 1] = WOOD[1]; d[i + 2] = WOOD[2]; d[i + 3] = 255; }
  const fill = (x, y, w, h, fn) => {
    for (let py = Math.max(0, Math.floor(y)); py < Math.min(TS, Math.ceil(y + h)); py++)
      for (let px = Math.max(0, Math.floor(x)); px < Math.min(TS, Math.ceil(x + w)); px++) {
        const c = colour(fn(px + 0.5 - x, py + 0.5 - y));
        const i = (py * TS + px) * 4;
        d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2];
      }
  };
  const uy = w => { // unwrapped distance back to u, y
    w = Math.max(0, Math.min(WMAX, w));
    for (let i = 1; i < WP.length; i++) if (w <= WP[i]) {
      const t = (w - WP[i - 1]) / (WP[i] - WP[i - 1]);
      return [PROFILE[i - 1][0] + t * (PROFILE[i][0] - PROFILE[i - 1][0]), PROFILE[i - 1][1] + t * (PROFILE[i][1] - PROFILE[i - 1][1])];
    }
    return [20, 12];
  };
  for (const g of [0, 1]) {
    const t = TOP[g], w = g === 0 ? 508 : 325;
    fill(t.x - 2, t.y - 2, w + 2, WMAX * K + 4, (x, y) => {
      const [u, h] = uy((y - 2) / K);
      return { s: t.s0 + (x - 2) / K, u, y: h, face: "top" };
    });
    for (const side of [1, -1]) {
      fill(0, SIDE[g][String(side)], w + 2, 25, (x, y) => ({ s: t.s0 + (x - 2) / K, u: 20 * side, y: Math.max(0, Math.min(12, 12 - (y - 1) / K)), face: "side" }));
    }
  }
  fill(0, BOT.y - 2, 510, 40 * K + 4, (x, y) => ({ s: (x - 2) / K, u: (y - 2) / K - 20, y: 0, face: "bottom" }));
  const capS = [0, SC, SC, SEND];
  CAPBOX.forEach((b, i) => fill(b.x - 2, b.y - 2, 104, 34, (x, y) => ({
    s: capS[i], u: (x - 2) / KE - 20, y: Math.max(0, 12 - (y - 2) / KE), face: "cap",
  })));
  for (const [key, b] of Object.entries(WALLBOX)) {
    const s0 = { A: 8, P: SC + 8, C: SC + 8, S: SEND + 3 }[key];
    fill(b.x - 2, b.y - 2, 122, 34, (x, y) => ({
      s: key === "A" ? s0 : s0 + (x - 2) / KE * 0.2, u: (x - 2) / KE * 0.6, y: Math.max(0, 12 - (y - 2) / KE),
      face: key === "S" ? "break" : "wall",
    }));
  }
  for (const b of [STUBBOX.top, STUBBOX.bot]) fill(b.x - 3, b.y - 3, 38, 42, (x, y) => ({ s: SEND + (y - 3) / 4, u: (x - 3) / 4 - 4, y: 9, face: "break" }));
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  const mat = new THREE.MeshStandardMaterial({ map: texture(), roughness: 0.82, metalness: 0 });
  const steps = (s0, s1, n) => Array.from({ length: n + 1 }, (_, i) => frame(s0 + (s1 - s0) * i / n));
  const ra = steps(0, SB, 3), rb = steps(SB, SC, 1), rc = steps(SC, SEND, 3);

  // first two pieces, still joined
  const joined = builder();
  socket(joined, 0, ra, 8, WALLBOX.A, 0);
  strips(joined, 0, ra, 0, true, true);
  strips(joined, 0, ra, 1);
  strips(joined, 0, ra, 2);
  strips(joined, 0, rb, 0, true, true);
  peg(joined, 0, rb, 9);

  // third piece
  const loose = builder();
  socket(loose, 1, rc, 9, WALLBOX.C, 2);
  strips(loose, 1, rc, 0, true, true);
  strips(loose, 1, rc, 1);
  strips(loose, 1, rc, 2);
  stub(loose, rc[rc.length - 1]);

  const gA = joined.geometry(), gC = loose.geometry();

  // slip it 15 mm out along the joint, knock it a little askew, then let its socket
  // end ride up on the peg while the far outer corner stays on the floor
  const near = rc[0], far = rc[rc.length - 1];
  const place = (g, m) => g.applyMatrix4(m);
  const about = (p, q) => new THREE.Matrix4().makeTranslation(p.x, p.y, p.z)
    .multiply(new THREE.Matrix4().makeRotationFromQuaternion(q))
    .multiply(new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z));
  const slip = near.T.clone().multiplyScalar(15);
  place(gC, new THREE.Matrix4().makeTranslation(slip.x, 0, slip.z));
  const nearC = near.P.clone().add(slip);
  const yaw = new THREE.Quaternion().setFromAxisAngle(Y, -3.5 * DEG);
  place(gC, about(nearC, yaw));
  const axisL = near.L.clone().applyQuaternion(yaw), axisT = near.T.clone().applyQuaternion(yaw);
  const corner = ringPt(far, -20, 0).add(slip).sub(nearC).applyQuaternion(yaw).add(nearC);
  const reach = corner.clone().sub(nearC).dot(axisT);
  const pitch = new THREE.Quaternion().setFromAxisAngle(axisL, -Math.asin(12 / reach));
  if (axisT.clone().negate().applyQuaternion(pitch).y > 0) pitch.invert();
  place(gC, about(corner, pitch));

  // settle: lowest point on the floor, origin under the middle
  gC.computeBoundingBox();
  if (Math.abs(gC.boundingBox.min.y) > 1e-4) gC.translate(0, -gC.boundingBox.min.y, 0);
  gA.computeBoundingBox();
  const box = gA.boundingBox.clone().union(new THREE.Box3().setFromBufferAttribute(gC.attributes.position));
  const c = box.getCenter(new THREE.Vector3());
  const group = new THREE.Group();
  group.name = "toy_train_track";
  for (const [g, name] of [[gA, "joined_pieces"], [gC, "slipped_piece"]]) {
    g.translate(-c.x, 0, -c.z);
    g.scale(0.001, 0.001, 0.001);
    g.computeBoundingSphere();
    g.computeBoundingBox();
    const mesh = new THREE.Mesh(g, mat);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
