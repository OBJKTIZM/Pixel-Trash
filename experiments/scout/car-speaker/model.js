import * as THREE from "three";

// Car speaker, junk. Built in its own frame (+Z out of the face, d = depth behind
// the flange), then tipped back to rest on the magnet's edge and the lower rim.
// Sizes are in millimetres until the very end.

const DEG = Math.PI / 180;
const N = 16, A0 = 11.25;          // basket and cone: two vertices straddle the bottom
const M = 14, M0 = 270 - 180 / 14; // magnet: the same
const ROT_A = 11.25, ROT_B = 123.75, TEAR = 56.25;
const EARS = [45, 135, 225, 315];
const DISC = { x: 160, y: 160, s: 160 / 93 };
const CAP = { x: 384, y: 80, s: 2 };

const p = (r, a, d) => [r * Math.cos(a * DEG), r * Math.sin(a * DEG), -d];
const uvPx = (px, py) => [px / 512, 1 - py / 512];
const discUV = (x, y) => uvPx(DISC.x + x * DISC.s, DISC.y - y * DISC.s);
const planar = (r, a) => discUV(r * Math.cos(a * DEG), r * Math.sin(a * DEG));

// ---------------------------------------------------------------- geometry
function builder() {
  const pos = [], uv = [], idx = [];
  return {
    v(P, T) { pos.push(...P); uv.push(...T); return pos.length / 3 - 1; },
    tri(a, b, c) { idx.push(a, b, c); },
    quad(a, b, c, d) { idx.push(a, b, c, a, c, d); },
    geo(seams = []) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      const n = g.attributes.normal;
      for (const [a, b] of seams) {
        const s = new THREE.Vector3().fromBufferAttribute(n, a)
          .add(new THREE.Vector3().fromBufferAttribute(n, b)).normalize();
        n.setXYZ(a, s.x, s.y, s.z); n.setXYZ(b, s.x, s.y, s.z);
      }
      return g;
    },
  };
}

// a full turn between two (r, d) rings, unwrapped into a strip of the atlas
function band(n, a0, A, B, pyA, pyB) {
  const b = builder(), ra = [], rb = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + (360 * i) / n, px = (512 * i) / n;
    ra.push(b.v(p(A[0], a, A[1]), uvPx(px, pyA)));
    rb.push(b.v(p(B[0], a, B[1]), uvPx(px, pyB)));
  }
  for (let i = 0; i < n; i++) b.quad(ra[i], ra[i + 1], rb[i + 1], rb[i]);
  return b.geo([[ra[0], ra[n]], [rb[0], rb[n]]]);
}

function flangeGeo() {
  const b = builder(), o = [], n = [];
  for (let i = 0; i < N; i++) {
    const a = A0 + i * 22.5;
    o.push(b.v(p(80, a, 0), planar(80, a)));
    n.push(b.v(p(69.5, a, 0), planar(69.5, a)));
  }
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    b.quad(o[i], o[j], n[j], n[i]);
  }
  // ears: flat tabs that carry on from the flange's straight edge
  const inner = 80 * Math.cos(11.25 * DEG), outer = 91, w = 9.5;
  for (const a of EARS) {
    const c = Math.cos(a * DEG), s = Math.sin(a * DEG);
    const q = [[inner, -w], [outer, -w], [outer, w], [inner, w]].map(([u, t]) => {
      const x = u * c - t * s, y = u * s + t * c;
      return b.v([x, y, 0], discUV(x, y));
    });
    b.quad(...q);
  }
  return b.geo();
}

function surroundGeo() {
  const b = builder();
  const rings = [[70, 0], [63.5, -7], [56.8, 0]];
  const cols = [];
  for (let a = ROT_B; a <= ROT_A + 360 + 0.1; a += 22.5) {
    cols.push(rings.map(([r, d]) => b.v(p(r, a, d), planar(r, a))));
  }
  for (let i = 0; i < cols.length - 1; i++)
    for (let k = 0; k < 2; k++) b.quad(cols[i][k], cols[i + 1][k], cols[i + 1][k + 1], cols[i][k + 1]);
  return b.geo();
}

// outer ring 57 mm, inner ring 23 mm; the torn third has a middle ring and sags
function coneGeo() {
  const b = builder();
  const R0 = 57, D0 = 0, R1 = 23, D1 = 27, RM = 40, DM = D0 + ((R0 - RM) / (R0 - R1)) * D1;
  // angle: [outer drop, outer pull in, middle drop, turn]
  const SAG = { 33.75: [11, 4, 5, -1], 56.25: [19, 6, 9, -7], "56.25b": [6, 2, 2, 5], 78.75: [13, 4, 6, 1], 101.25: [8, 2.5, 3.5, 0] };
  const outer = {}, inner = {}, mid = {};
  const vert = (key, a) => {
    const s = SAG[key] || [0, 0, 0, 0];
    outer[key] = b.v(p(R0 - s[1], a + s[3], D0 + s[0]), planar(R0, a));
    if (a >= ROT_A && a <= ROT_B) mid[key] = b.v(p(RM - s[1] * 0.3, a + s[3] * 0.45, DM + s[2]), planar(RM, a));
  };
  for (let i = 0; i < N; i++) {
    const a = A0 + i * 22.5;
    vert(String(a), a);
    inner[String(a)] = b.v(p(R1, a, D1), planar(R1, a));
  }
  vert("56.25b", TEAR);
  for (let i = 0; i < N; i++) {
    const a = A0 + i * 22.5, a2 = A0 + ((i + 1) % N) * 22.5;
    let k = String(a); const k2 = String(a2);
    if (a === TEAR) k = "56.25b";
    if (a >= ROT_A && a < ROT_B) {
      b.quad(outer[k], outer[k2], mid[k2], mid[k]);
      b.quad(mid[k], mid[k2], inner[String(a2)], inner[String(a)]);
    } else {
      b.quad(outer[k], outer[k2], inner[k2], inner[k]);
    }
  }
  return b.geo();
}

// dust cap, pushed in toward the upper left
function capGeo() {
  const b = builder(), o = [], m = [];
  for (let i = 0; i < N; i++) o.push(b.v(p(23, A0 + i * 22.5, 27), planar(23, A0 + i * 22.5)));
  for (let k = 0; k < 8; k++) {
    const a = A0 + k * 45;
    const near = Math.max(0, Math.cos((a - 146) * DEG));
    const d = 18 + 15 * near ** 2;
    m.push(b.v(p(14.5, a, d), planar(14.5, a)));
  }
  const c = b.v([-5, 3.4, -28], discUV(-5, 3.4));
  for (let k = 0; k < 8; k++) {
    const k2 = (k + 1) % 8, i = 2 * k;
    b.tri(o[i], o[i + 1], m[k]);
    b.tri(o[i + 1], m[k2], m[k]);
    b.tri(o[i + 1], o[(i + 2) % N], m[k2]);
    b.tri(m[k], m[k2], c);
  }
  return b.geo();
}

function backCapGeo() {
  const b = builder(), v = [];
  for (let i = 0; i < M; i++) {
    const a = M0 + (360 * i) / M, q = p(30, a, 70);
    // seen from behind, so left and right swap on the atlas
    v.push(b.v(q, uvPx(CAP.x - q[0] * CAP.s, CAP.y - q[1] * CAP.s)));
  }
  for (let i = 1; i < M - 1; i++) b.tri(v[0], v[i + 1], v[i]);
  return b.geo();
}

// ---------------------------------------------------------------- paint
const hash = (x, y, z) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - X), v = f(y - Y), w = f(z - Z), L = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash(X + i, Y + j, Z + k);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v),
    L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
const fbm = (P, s) => noise(P[0] / s, P[1] / s, P[2] / s) * 0.55 +
  noise(P[0] / s * 2.3 + 7, P[1] / s * 2.3, P[2] / s * 2.3) * 0.3 +
  noise(P[0] / s * 5.1, P[1] / s * 5.1 + 3, P[2] / s * 5.1) * 0.15;
const clamp = (t) => Math.max(0, Math.min(1, t));
const sm = (a, b, t) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const angDiff = (a, b) => ((a - b + 540) % 360) - 180;

const STEEL = [34, 35, 37], PAPER = [56, 54, 52], FOAM = [50, 44, 39], FERRITE = [100, 98, 96];
const RUST = [97, 65, 44], RUST_DK = [66, 46, 35], RUST_LT = [113, 82, 57], DUST = [128, 123, 113];

// plain old material: fine grain and a slow soft unevenness
const plain = (base, P, amp = 1) =>
  shade(base, 1 + (noise(P[0] / 1.3, P[1] / 1.3, P[2] / 1.3) - 0.5) * 0.11 * amp + (fbm(P, 34) - 0.5) * 0.24 * amp);

// rust laid over steel; e > 0 is inside the rusted area, in millimetres
function rust(col, P, e) {
  const ragged = e + (fbm(P, 7) - 0.5) * 9 + (noise(P[0] / 1.8, P[1] / 1.8, P[2] / 1.8) - 0.5) * 2.6;
  const k = sm(-2.2, 1.6, ragged);
  if (k <= 0) return col;
  let r = mix(RUST_DK, RUST, sm(0.3, 0.68, fbm([P[0] + 40, P[1], P[2]], 9)));
  r = mix(r, RUST_LT, sm(0.55, 0.8, fbm([P[0], P[1] + 90, P[2]], 5)) * 0.75);
  r = shade(r, 1 - sm(0.68, 0.86, noise(P[0] / 1.2 + 5, P[1] / 1.2, P[2] / 1.2)) * 0.2);
  return mix(col, r, k * 0.96);
}

// a pressed line: one side catches light and the other falls into shade, with
// no hard step between them (lit is -1..1, which side faces up)
const groove = (col, dist, lit, w = 1.1) => {
  const d = dist / w;
  return shade(col, 1 + d * Math.exp(-d * d) * Math.max(-1, Math.min(1, lit * 1.6)));
};

function frontPixel(x, y) {
  const r = Math.hypot(x, y), a = (Math.atan2(y, x) / DEG + 360) % 360;
  const P = [x, y, 0], sy = y / (r || 1);
  const inRot = a > ROT_A && a < ROT_B;
  let c, alpha = 255;

  if (r >= 69.5) {                                   // flange and ears
    c = plain(STEEL, P);
    c = groove(c, r - 74.5, sy, 1.5);
    c = shade(c, 1 + sm(78.2, 80, r) * 0.22);
    // one ragged band at the outer edge: deepest low on the left, thin elsewhere
    const heavy = Math.max(0, 1 - Math.abs(angDiff(a, 232)) / 80);
    const second = Math.max(0, 1 - Math.abs(angDiff(a, 20)) / 45);
    let depth = -1.6 + heavy * 11 + second * 7;
    let e = r - (80 - depth);
    for (const ea of EARS) {
      const t = angDiff(a, ea) * DEG * r;
      const c0 = Math.cos(ea * DEG), s0 = Math.sin(ea * DEG);
      const u = x * c0 + y * s0, v = -x * s0 + y * c0;
      if (Math.abs(t) < 20 && u > 66) {
        e = Math.max(e, u - 80.5 + (ea === 135 ? -2.5 : 1) - Math.abs(v) * 0.12);
      }
      if (u > 76 && Math.abs(v) < 12) {
        const hole = Math.hypot(u - 85, v);
        alpha = Math.min(alpha, 255 * sm(-0.5, 0.5, hole - 3.1));
        if (u > 80.6) alpha = Math.min(alpha, 255 * sm(0.6, -0.6, Math.hypot(Math.max(u - 82, 0), v) - 9.2));
        e = Math.max(e, 5.2 - hole);
        c = groove(c, hole - 4.4, (s0 * 85 - y) / 3, 0.9);
      }
    }
    c = rust(c, P, e);
    if (inRot && r < 74) {                           // crumbs of glue and foam left behind
      const k = sm(-0.5, 1.5, 72 - r + (fbm(P, 4) - 0.55) * 9);
      c = mix(c, mix([88, 68, 48], FOAM, sm(0.45, 0.65, fbm(P, 3))), k);
    }
  } else if (r >= 56.8 && !inRot) {                  // foam ring
    c = plain(FOAM, P, 1.2);
    const t = (r - 63.4) / 6.6;
    // a soft catch of light round the crest of the roll, shadow in both glue lines
    c = shade(c, 1 + Math.exp(-(((t + 0.02) / 0.3) ** 2)) * (0.7 + 0.3 * sy) - sm(0.55, 0.95, Math.abs(t)) * 0.55);
    const da = Math.min(Math.abs(angDiff(a, ROT_A)), Math.abs(angDiff(a, ROT_B)));
    const bite = 2 + 17 * fbm(P, 6);
    if (r < 68.6 + fbm(P, 3) * 1.5) alpha = 255 * sm(-1.2, 1.2, da - bite);
    c = mix(c, [96, 74, 52], sm(9, 0, da - bite) * 0.85);
  } else if (r >= 23) {                              // cone
    c = plain(PAPER, P);
    for (const rr of [37, 47]) c = shade(c, 1 + Math.exp(-((r - rr) ** 2) / 2.2) * 0.2 * sy - Math.exp(-((r - rr - 1.6) ** 2) / 2.2) * 0.13 * sy);
        // dust lies in the low half and in the trough above the cap
    const low = sm(0.02, -0.85, y / 56);
    const trough = Math.exp(-((r - 27) ** 2) / 60) * sm(0.6, -0.6, sy);
    const d = clamp(low * sm(0.25, 0.75, fbm(P, 24) + low * 0.2) * 0.85 + trough * 0.55);
    c = mix(c, shade(DUST, 0.92 + noise(x / 1.4, y / 1.4, 3) * 0.16), d * 0.72);
    // glued edge of the foam, soft so it does not step along the pixels
    if (!inRot) c = mix(c, shade(FOAM, 0.45), sm(54, 56.8, r));
    if (inRot) {
      const edge = 56 - fbm(P, 7) * 9 - r;
      alpha = 255 * sm(-0.7, 0.7, edge);
      c = mix(c, [98, 85, 70], sm(3.2, 0, edge) * 0.65);
    }
    // the tear: pale torn fibres down both lips, thinning toward the cap
    const off = Math.abs(angDiff(a, TEAR)) * DEG * r + (fbm(P, 3) - 0.5) * 2.4;
    if (r > 27) c = mix(c, [122, 107, 86], sm(2.8, 0.3, off) * sm(27, 42, r) * 0.9);
  } else {                                           // dust cap
    c = plain([42, 40, 39], P);
    c = shade(c, 1 + Math.exp(-((r - 16) ** 2) / 20) * 0.14 * sy);
    c = groove(c, r - 21.3, sy, 1.3);
    c = mix(c, shade(PAPER, 0.8), sm(20.5, 23, r) * 0.6);
    const hx = x + 9, hy = y - 6;
    const dd = sm(13, 2, Math.hypot(hx, hy) + (fbm(P, 6) - 0.5) * 9);
    const rim = Math.exp(-(((Math.hypot(hx, hy) - 11.5) / 2.4) ** 2));
    c = shade(c, 1 + rim * clamp(-hy / 9 + hx / 14) * 0.6 - rim * clamp(hy / 9 - hx / 14) * 0.5);
    c = mix(c, DUST, dd * 0.42);
    c = mix(c, DUST, sm(2, -16, y + (fbm(P, 8) - 0.5) * 12) * sm(10, 22, r) * 0.45);
  }
  return [c[0], c[1], c[2], alpha];
}

// basket wall: t = 0 at the magnet, 1 at the flange
function wallPixel(a, t) {
  const r = 34 + 38 * t, P = p(r, a, 40 * (1 - t));
  let c = plain(STEEL, P);
  // signed distance to the nearest of four rounded windows
  const da = angDiff(a, Math.round(a / 90) * 90) * DEG * r;
  const s = (t - 0.5) * 55;
  const hw = 31 * DEG * r, hh = 17.5, rc = 6;
  const qx = Math.abs(da) - hw + rc, qy = Math.abs(s) - hh + rc;
  const sd = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rc;
  const alpha = sd < 0 ? 0 : 255;
  c = groove(c, sd - 1.3, -s / 8, 1.4);
  const strut = angDiff(a, Math.round((a - 45) / 90) * 90 + 45) * DEG * r;
  c = groove(c, Math.abs(strut) - 2.6, Math.sign(strut) * -Math.cos(a * DEG), 1.2);
  // rust creeps in under the rim and up from the magnet's plate
  const low = Math.max(0, 1 - Math.abs(angDiff(a, 232)) / 90);
  const e = Math.max((t - 0.97) * 55 + low * 8 - 1, (0.09 - t) * 55 + low * 3 - 0.5);
  c = rust(c, P, e);
  // terminal tag on one strut
  const tx = angDiff(a, 135) * DEG * r, ty = s + 3;
  if (Math.abs(tx) < 6 && Math.abs(ty) < 5) {
    c = shade([88, 76, 56], ty > 3.8 ? 1.35 : ty < -3.8 ? 0.55 : 1);
    if (Math.abs(Math.abs(tx) - 2.6) < 1.3 && ty < 2 && ty > -4.5) c = [112, 111, 106];
  }
  return [c[0], c[1], c[2], alpha];
}

// magnet stack strips: 0 front plate, 1 ferrite, 2 back plate; t runs back to front
function stackPixel(part, a, t) {
  const low = Math.max(0, 1 - Math.abs(angDiff(a, 250)) / 100);
  if (part === 0) {                                  // from (41, 46) to (34, 40)
    const P = p(41 - 7 * t, a, 46 - 6 * t);
    let c = plain(STEEL, P);
    c = rust(c, P, 2.2 - t * 7 + low * 5 + (fbm([P[0], P[1], 8], 20) - 0.5) * 8);
    return [...shade(c, 1 + sm(0.14, 0, t) * 0.25), 255];
  }
  if (part === 1) {                                  // ferrite, 16 mm deep
    const P = p(41, a, 62 - 16 * t);
    let c = plain(FERRITE, P, 1.3);
    c = shade(c, 1 - sm(0.1, 0, t) * 0.3 - sm(0.9, 1, t) * 0.34 + sm(0.82, 0.87, t) * sm(0.92, 0.87, t) * 0.18);
    // rust washed down off the front plate
    const run = sm(0.5, 0.75, fbm([P[0], P[1], 2], 8)) * sm(0.25, 0.95, t);
    c = mix(c, [110, 82, 62], run * 0.6 * (0.35 + low));
    return [...c, 255];
  }
  const P = p(30 + 11 * t, a, 70 - 8 * t);           // back plate and ferrite edge
  let c = plain(t > 0.62 ? FERRITE : STEEL, P);
  if (t <= 0.62) c = rust(c, P, (t - 0.45) * 13 + low * 4 - 1);
  c = shade(c, 1 - Math.exp(-(((t - 0.63) / 0.05) ** 2)) * 0.4);
  return [...c, 255];
}

function lipPixel(a, t) {                            // t = 0 back, 1 front
  const P = p(80, a, 4 * (1 - t));
  let c = plain(STEEL, P);
  const heavy = Math.max(0, 1 - Math.abs(angDiff(a, 232)) / 85);
  const second = Math.max(0, 1 - Math.abs(angDiff(a, 20)) / 50);
  c = rust(c, P, -2.5 + heavy * 9 + second * 6);
  return [...shade(c, 0.85 + t * 0.3), 255];
}

function backPixel(x, y) {                           // seen from behind
  const P = [x, y, -70], r = Math.hypot(x, y);
  let c = plain(STEEL, P);
  c = groove(c, r - 11, y / 6, 1.2);
  if (r < 6) c = shade(c, 0.6);
  c = rust(c, P, r - 27.5 + sm(0, -30, y) * 6);
  return [...c, 255];
}

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 512;
  const g = cv.getContext("2d", { willReadFrequently: true });
  g.fillStyle = "#2c2d2f";
  g.fillRect(0, 0, 512, 512);
  const img = g.getImageData(0, 0, 512, 512);
  const put = (px, py, c) => {
    const i = (py * 512 + px) * 4;
    img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = c[3];
  };
  for (let py = 0; py < 320; py++)
    for (let px = 0; px < 320; px++) put(px, py, frontPixel((px + 0.5 - DISC.x) / DISC.s, (DISC.y - py - 0.5) / DISC.s));
  for (let py = 20; py < 141; py++)
    for (let px = 323; px < 446; px++) put(px, py, backPixel(-(px + 0.5 - CAP.x) / CAP.s, (CAP.y - py - 0.5) / CAP.s));
  const strip = (y0, y1, a0, fn) => {
    for (let py = y0; py < y1; py++)
      for (let px = 0; px < 512; px++) {
        const a = (a0 + ((px + 0.5) / 512) * 360) % 360;
        put(px, py, fn(a, clamp((y1 - 0.5 - py - 1) / (y1 - y0 - 2))));
      }
  };
  strip(320, 416, A0, wallPixel);
  strip(416, 440, M0, (a, t) => stackPixel(0, a, t));
  strip(440, 468, M0, (a, t) => stackPixel(1, a, t));
  strip(468, 496, M0, (a, t) => stackPixel(2, a, t));
  strip(497, 512, A0, lipPixel);
  g.putImageData(img, 0, 0);

  // worn label on the back of the magnet, invented maker
  g.save();
  g.translate(CAP.x, CAP.y);
  g.fillStyle = "#9a9584";
  g.beginPath(); g.roundRect(-36, -22, 72, 44, 3); g.fill();
  g.fillStyle = "#35332e";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "bold 15px Arial, sans-serif"; g.fillText("VOSTRA", 0, -11);
  g.font = "11px Arial, sans-serif";
  g.fillText("4 OHM  80 W", 0, 4);
  g.fillText("FS-165", 0, 15);
  for (let i = 0; i < 260; i++) {                    // grime gathered in one corner
    const x = 8 + hash(i, 1, 9) * 26, y = 2 + hash(i, 2, 9) * 18;
    g.fillStyle = "rgba(92,72,52,0.09)";
    g.beginPath(); g.arc(x, y, 1.5 + hash(i, 3, 9) * 4 * (x / 34), 0, 7); g.fill();
  }
  g.restore();

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------------------------------------------------------------- assembly
export default function make() {
  const map = makeTexture();
  const mat = (name, roughness, metalness) =>
    new THREE.MeshStandardMaterial({ name, map, roughness, metalness, side: THREE.DoubleSide, alphaTest: 0.5 });
  const steel = mat("steel", 0.6, 0.3), matte = mat("matte", 0.92, 0);

  const join = (list) => {
    let base = 0;
    const pos = [], nor = [], uv = [], idx = [];
    for (const g of list) {
      pos.push(...g.attributes.position.array);
      nor.push(...g.attributes.normal.array);
      uv.push(...g.attributes.uv.array);
      for (const i of g.index.array) idx.push(i + base);
      base += g.attributes.position.count;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    out.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    out.setIndex(idx);
    return out;
  };

  const parts = [
    ["basket", steel, join([
      flangeGeo(),
      band(N, A0, [80, 4], [80, 0], 511, 498),       // turned lip
      band(N, A0, [34, 40], [72, 0], 415, 321),      // wall with windows
    ])],
    ["magnet", steel, join([
      band(M, M0, [41, 46], [34, 40], 439, 417),     // front plate
      backCapGeo(),
      band(M, M0, [30, 70], [41, 62], 495, 469),     // back plate
    ])],
    ["ferrite", matte, band(M, M0, [41, 62], [41, 46], 467, 441)],
    ["surround", matte, surroundGeo()],
    ["cone", matte, coneGeo()],
    ["dust cap", matte, capGeo()],
  ];

  // tip back until the lower rim and the magnet's edge both touch
  const rim = { r: 80 * Math.cos(11.25 * DEG), d: 4 }, mag = { r: 41 * Math.cos(Math.PI / M), d: 62 };
  const tilt = Math.atan((rim.r - mag.r) / (mag.d - rim.d));
  const box = new THREE.Box3();
  for (const [, , g] of parts) {
    g.rotateX(-tilt);
    g.scale(0.001, 0.001, 0.001);
    g.computeBoundingBox();
    box.union(g.boundingBox);
  }
  const c = box.getCenter(new THREE.Vector3());
  const group = new THREE.Group();
  group.name = "car speaker";
  for (const [name, m, g] of parts) {
    g.translate(-c.x, -box.min.y, -c.z);
    const mesh = new THREE.Mesh(g, m);
    mesh.name = name;
    group.add(mesh);
  }
  return group;
}
