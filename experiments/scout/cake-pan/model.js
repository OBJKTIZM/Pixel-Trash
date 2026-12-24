import * as THREE from "three";

// Spring-side cake pan, 240 across and 68 tall, its buckle sprung open.
// Three meshes (ring, base, buckle), one 512 px texture, one material.

const SIDES = 16;
const R = 0.117; // ring wall
const BUCKLE_AT = THREE.MathUtils.degToRad(20); // front, a little towards +X
const GAP = 0.0085 / R; // the sprung joint
const BASE_Y = 0.011;

// Ring profile, bottom to rolled rim: [radius beyond the wall, height]
const PROFILE = [
  [0.003, 0], [0, BASE_Y], [0, 0.062],
  [0.0036, 0.0648], [0.0006, 0.068], [-0.0017, 0.0652],
];
const LENGTHS = [0];
for (let k = 1; k < PROFILE.length; k++) {
  LENGTHS.push(LENGTHS[k - 1] + Math.hypot(PROFILE[k][0] - PROFILE[k - 1][0], PROFILE[k][1] - PROFILE[k - 1][1]));
}
const PLEN = LENGTHS[LENGTHS.length - 1];

const A0 = BUCKLE_AT + GAP / 2; // the hinge end
const SPAN = Math.PI * 2 - GAP;
const angle = (i) => A0 + (i / SIDES) * SPAN;
// sprung, so a little oval: longer across than towards the buckle
const oval = (a) => 1 - 0.02 * Math.cos(2 * (a - BUCKLE_AT));
const at = (a, r, y) => new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r);
const onRing = (a, out, y) => at(a, R * oval(a) + out, y);

// ---------- texture ----------
const SIZE = 512;
const STRIP_H = 104;
const BASE_BOX = { x: 1, y: 213, s: 297 };
const BASE_R = 0.12; // metres mapped to half the base box
const LEVER_BOX = { x: 308, y: 220, w: 196, h: 140 };
const CATCH_BOX = { x: 308, y: 372, w: 90, h: 100 };
const PIN_BOX = { x: 412, y: 372, w: 90, h: 100 };

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
function hash(x, y, s) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y, s) =>
  noise(x, y, s) * 0.55 + noise(x * 2.3, y * 2.3, s + 1) * 0.29 + noise(x * 5.1, y * 5.1, s + 2) * 0.16;

const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];

const COAT = [77, 77, 80];
const RUST = [103, 75, 56];
const RUST_DARK = [74, 54, 43];
const RUST_PALE = [125, 98, 74];
const STEEL = [134, 126, 113];
const STAIN = [104, 80, 59];

// plain coating: fine grain and a slow unevenness. x, y in millimetres
function coating(x, y, px, py) {
  const slow = (fbm(x / 34, y / 34, 7) - 0.5) * 0.24;
  const grain = (noise(px / 1.6, py / 1.6, 11) - 0.5) * 0.09 + (hash(px, py, 13) - 0.5) * 0.045;
  const k = 1 + slow + grain;
  const warm = (fbm(x / 55, y / 55, 19) - 0.5) * 5;
  return [COAT[0] * k + warm, COAT[1] * k, COAT[2] * k - warm];
}

function rustColour(x, y, px, py) {
  let c = mix(RUST_DARK, RUST, smooth(0.28, 0.62, fbm(x / 7, y / 7, 23)));
  c = mix(c, RUST_PALE, smooth(0.56, 0.78, fbm(x / 4, y / 4, 29)) * 0.8);
  const k = 1 + (noise(px / 1.5, py / 1.5, 31) - 0.5) * 0.18;
  c = [c[0] * k, c[1] * k, c[2] * k];
  if (hash(px >> 1, py >> 1, 37) > 0.955) c = mix(c, RUST_DARK, 0.6); // tiny pits
  return c;
}

const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

// a soft painted dome: rivet or spot weld
function rivet(c, dx, dy, r) {
  const d = Math.hypot(dx, dy);
  if (d > r * 1.7) return c;
  const lit = clamp(dy / r, -1, 1); // dy positive is up
  if (d < r) return shade(c, 1.12 + 0.34 * lit);
  return shade(c, 1 - 0.3 * (1 - smooth(r, r * 1.7, d)));
}

function ringPixel(half, px, py, row) {
  const f = (half + clamp((px - 1) / (SIZE - 2))) / 2; // 0 to 1 round the ring
  const s = f * SPAN * R * 1000; // mm
  const h = clamp((row + STRIP_H - 2 - py) / (STRIP_H - 4)) * PLEN * 1000; // mm up the profile
  const total = SPAN * R * 1000;
  let c = coating(s, h, px, py);

  // rolled rim: shadow under the roll, soft light on its crown
  c = shade(c, 1 - 0.3 * Math.exp(-(((h - 61.6) / 1.1) ** 2)));
  c = shade(c, 1 + 0.3 * Math.exp(-(((h - 68.2) / 2.4) ** 2)));
  // a pressed step a little under the rim
  c = shade(c, 1 + 0.1 * Math.exp(-(((h - 57.2) / 0.8) ** 2)) - 0.12 * Math.exp(-(((h - 55.8) / 0.8) ** 2)));

  // the plates the latch and its catch are fixed by
  for (const [s0, s1] of [[2.5, 17], [total - 19, total - 3]]) {
    const h0 = 19, h1 = 52;
    if (s > s0 - 2 && s < s1 + 2 && h > h0 - 2 && h < h1 + 2) {
      const inside = s > s0 && s < s1 && h > h0 && h < h1;
      if (inside) {
        c = shade(c, 1.09);
        if (h > h1 - 1.4) c = shade(c, 1.22);
        if (h < h0 + 1.4) c = shade(c, 0.74);
      } else c = shade(c, 0.82);
    }
    const mid = (s0 + s1) / 2;
    c = rivet(c, s - mid, h - 46, 2.3);
    c = rivet(c, s - mid, h - 25, 2.3);
  }

  // rust out of the groove: one ragged band, heavier in places, running to the foot
  const heavy = smooth(0.35, 0.72, fbm(s / 75, 0.5, 41));
  const top = 10.5 + heavy * 11 + (fbm(s / 13, h / 9, 43) - 0.5) * 11 + (noise(s / 3.2, h / 3.2, 47) - 0.5) * 3.5;
  const cover = smooth(top + 3, top - 3.5, h);
  const thin = 0.72 + 0.28 * smooth(0.3, 0.6, fbm(s / 6, h / 8, 53) + heavy * 0.25 - (h < 7 ? -0.1 : 0.05));
  let rust = rustColour(s, h, px, py);
  c = mix(c, rust, cover * thin * (0.8 + 0.16 * heavy) * (h < 8 ? 0.82 + 0.18 * heavy : 1));
  // faint brown stain creeping ahead of it
  c = mix(c, STAIN, smooth(top + 9, top, h) * (1 - cover) * 0.35 * fbm(s / 5, h / 5, 59) * 1.6);

  // the groove itself, where the base sits
  c = shade(c, 1 - 0.34 * Math.exp(-(((h - 11.6) / 1.0) ** 2)));
  c = shade(c, 1 + 0.2 * Math.exp(-(((h - 9.2) / 1.0) ** 2)));
  c = shade(c, 1 - 0.18 * smooth(2.5, 0, h));
  return c;
}

function basePixel(px, py) {
  const k = (2 * BASE_R * 1000) / BASE_BOX.s;
  const x = (px - BASE_BOX.x - BASE_BOX.s / 2) * k;
  const z = (py - BASE_BOX.y - BASE_BOX.s / 2) * k;
  const r = Math.hypot(x, z);
  const a = Math.atan2(z, x);
  let c = coating(x + 300, z + 300, px, py);

  // middle: coating worn away to brown-stained steel
  const warp = (fbm(x / 30 + 9, z / 30 + 9, 61) - 0.5) * 46 + (fbm(x / 9, z / 9, 67) - 0.5) * 17 + (noise(x / 2.6, z / 2.6, 71) - 0.5) * 4;
  const d = Math.hypot((x + 7) * 0.9, (z - 4) * 1.08) + warp;
  const bare = smooth(52, 45, d);
  const thinned = smooth(68, 47, d) * (1 - bare);
  c = mix(c, [101, 88, 75], thinned * smooth(0.3, 0.7, fbm(x / 6, z / 6, 73)) * 0.85);
  if (bare > 0) {
    let m = mix(STEEL, STAIN, smooth(0.38, 0.66, fbm(x / 22, z / 22, 79)));
    m = mix(m, RUST_DARK, smooth(0.55, 0.75, fbm(x / 11 + 4, z / 11, 83)) * 0.75);
    // a browner edge where water stood against the coating
    m = mix(m, RUST, smooth(31, 47, d) * 0.6);
    m = shade(m, 1 + (noise(px / 1.5, py / 1.5, 89) - 0.5) * 0.14);
    c = mix(c, m, bare);
  }

  // rust round the groove, ragged on its inner side
  const heavy = smooth(0.34, 0.7, fbm(Math.cos(a) * 1.7 + 5, Math.sin(a) * 1.7 + 5, 97));
  const inner = 107 - heavy * 15 + (fbm(x / 12, z / 12, 101) - 0.5) * 13 + (noise(x / 3, z / 3, 103) - 0.5) * 4;
  const cover = smooth(inner - 3.5, inner + 3.5, r);
  c = mix(c, rustColour(x, z, px, py), cover * (0.74 + 0.24 * smooth(0.3, 0.6, fbm(x / 6, z / 6, 107))));
  c = mix(c, STAIN, smooth(inner - 11, inner, r) * (1 - cover) * 0.5 * fbm(x / 5, z / 5, 109));

  // pressed ribs: lit on the side facing the back left, shaded on the other
  const facing = (x * -0.5 + z * -0.85) / (r || 1);
  for (const rib of [30, 57, 82]) {
    const t = (r - rib) / 3.2;
    if (Math.abs(t) < 2) {
      const slope = t * Math.exp(-t * t) * 2.33; // -1 inner flank, +1 outer flank
      c = shade(c, 1 + slope * (0.14 + 0.2 * facing) + 0.09 * Math.exp(-t * t * 3));
    }
  }
  // the groove
  c = shade(c, 1 - 0.36 * Math.exp(-(((r - 106) / 2.2) ** 2)));
  c = shade(c, 1 + 0.2 * Math.exp(-(((r - 101.8) / 1.6) ** 2)) + 0.16 * Math.exp(-(((r - 110) / 1.5) ** 2)));
  // shade in the corner against the wall
  c = shade(c, 1 - 0.2 * smooth(110, 117, r));
  return c;
}

function partPixel(px, py) {
  // latch, catch and pin: the same coating, edges rubbed a little lighter
  let c = coating(px * 0.4 + 700, py * 0.4, px, py);
  const inBox = (b) => px >= b.x - 4 && px < b.x + b.w + 4 && py >= b.y - 4 && py < b.y + b.h + 4;
  if (inBox(LEVER_BOX)) {
    const b = LEVER_BOX;
    const u = (px - b.x) / b.w, v = (py - b.y) / b.h;
    c = shade(c, 1.2);
    const edge = Math.min(v, 1 - v) * b.h;
    c = shade(c, 1 + 0.34 * smooth(9, 3, edge));
    // pressed panel
    const qx = Math.abs(u - 0.47) - 0.23, qy = Math.abs(v - 0.5) - 0.16;
    const q = Math.hypot(Math.max(qx, 0) * b.w, Math.max(qy, 0) * b.h) + Math.min(Math.max(qx * b.w, qy * b.h), 0);
    const line = Math.exp(-(((q - 7) / 3.5) ** 2));
    c = shade(c, 1 + line * (v < 0.5 ? -0.3 : 0.28));
    c = shade(c, 1 - 0.3 * Math.exp(-(((u - 0.8) * b.w / 3.5) ** 2))); // fold at the thumb tip
    c = shade(c, 1 + 0.26 * smooth(0.82, 0.92, u));
    c = rivet(c, px - (b.x + b.w * 0.09), b.y + b.h * 0.28 - py, 7);
    c = rivet(c, px - (b.x + b.w * 0.09), b.y + b.h * 0.72 - py, 7);
  } else if (inBox(CATCH_BOX)) {
    const b = CATCH_BOX;
    const v = (py - b.y) / b.h;
    c = shade(c, 1.16);
    c = shade(c, 1 + 0.25 * smooth(0.12, 0.02, v) - 0.25 * smooth(0.88, 0.98, v));
    c = shade(c, 1 - 0.3 * Math.exp(-(((px - b.x - b.w * 0.6) / 4) ** 2)));
  } else if (inBox(PIN_BOX)) {
    const b = PIN_BOX;
    const v = (py - b.y) / b.h;
    c = shade(c, 1.12);
    for (const n of [0.33, 0.67]) c = shade(c, 1 - 0.42 * Math.exp(-(((v - n) * b.h / 3) ** 2))); // knuckle joints
  }
  return c;
}

function texture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext("2d");
  const img = g.createImageData(SIZE, SIZE);
  for (let py = 0; py < SIZE; py++) {
    for (let px = 0; px < SIZE; px++) {
      let c;
      if (py < STRIP_H) c = ringPixel(0, px, py, 0);
      else if (py < STRIP_H * 2 + 2) c = ringPixel(1, px, py, STRIP_H + 1);
      else if (px < BASE_BOX.x + BASE_BOX.s + 4) c = basePixel(px, py);
      else c = partPixel(px, py);
      const i = (py * SIZE + px) * 4;
      img.data[i] = c[0];
      img.data[i + 1] = c[1];
      img.data[i + 2] = c[2];
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------- geometry ----------
const uv = (px, py) => [px / SIZE, 1 - py / SIZE];
const boxUV = (b, u, v) => uv(b.x + u * b.w, b.y + v * b.h);

function builder() {
  const pos = [], nor = [], tex = [];
  const vert = (p, n, t) => {
    pos.push(p.x, p.y, p.z);
    nor.push(n.x, n.y, n.z);
    tex.push(t[0], t[1]);
  };
  // flat triangle, anticlockwise seen from its front
  const tri = (p, t) => {
    const n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).normalize();
    for (let k = 0; k < 3; k++) vert(p[k], n, t[k]);
  };
  const quad = (p, t) => {
    tri([p[0], p[1], p[2]], [t[0], t[1], t[2]]);
    tri([p[0], p[2], p[3]], [t[0], t[2], t[3]]);
  };
  const mesh = (name, material) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(tex, 2));
    const m = new THREE.Mesh(geo, material);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    return m;
  };
  return { vert, tri, quad, mesh };
}

// the flat wall panel from column i towards column j
function facet(i, j) {
  const from = onRing(angle(i), 0, 0);
  const along = onRing(angle(j), 0, 0).sub(from).normalize();
  const out = new THREE.Vector3(-along.z, 0, along.x);
  if (out.dot(from) < 0) out.negate();
  return { from, along, out };
}

function ring(material) {
  const b = builder();
  // 2D normal of each profile step
  const seg = [];
  for (let k = 0; k < PROFILE.length - 1; k++) {
    const dr = PROFILE[k + 1][0] - PROFILE[k][0], dy = PROFILE[k + 1][1] - PROFILE[k][1];
    seg.push(new THREE.Vector2(dy, -dr).normalize());
  }
  // the rolled rim (steps 2 to 4) is smooth; the other folds stay hard
  const pointNormal = (k, end) => {
    const p = k + end;
    if (k >= 2 && p > 2 && p < 5) return seg[p - 1].clone().add(seg[p]).normalize();
    return seg[k];
  };
  for (let i = 0; i < SIDES; i++) {
    const half = i < SIDES / 2 ? 0 : 1;
    const row = half * (STRIP_H + 1);
    for (let k = 0; k < PROFILE.length - 1; k++) {
      const corner = (di, dk) => {
        const a = angle(i + di);
        const [out, y] = PROFILE[k + dk];
        const n2 = pointNormal(k, dk);
        const n = new THREE.Vector3(Math.sin(a) * n2.x, n2.y, Math.cos(a) * n2.x);
        const u = ((i + di) / SIDES) * 2 - half;
        const t = uv(1 + u * (SIZE - 2), row + STRIP_H - 2 - (LENGTHS[k + dk] / PLEN) * (STRIP_H - 4));
        return [onRing(a, out, y), n, t];
      };
      const q = [corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 1)];
      for (const j of [0, 1, 2, 0, 2, 3]) b.vert(...q[j]);
    }
  }

  // the catch on the other end: a small wedge with its steep face to the joint
  const lo = 0.023, hi = 0.05;
  const { from, along, out: away } = facet(SIDES, SIDES - 1);
  // set on the flat of the last wall panel, "back" measured from the joint
  const foot = (back, out, y) => from.clone().addScaledVector(along, back).addScaledVector(away, out).setY(y);
  const a0 = foot(0.017, 0, lo), a1 = foot(0.017, 0, hi);
  const c0 = foot(0.004, 0, lo), c1 = foot(0.004, 0, hi);
  const r0 = foot(0.0055, 0.0075, lo + 0.0015), r1 = foot(0.0055, 0.0075, hi - 0.0015);
  const T = (u, v) => boxUV(CATCH_BOX, u, v);
  b.quad([a0, r0, r1, a1], [T(0, 1), T(0.75, 1), T(0.75, 0), T(0, 0)]);
  b.quad([r0, c0, c1, r1], [T(0.75, 1), T(1, 1), T(1, 0), T(0.75, 0)]);
  b.tri([a1, r1, c1], [T(0, 0), T(0.75, 0), T(1, 0)]);
  b.tri([a0, c0, r0], [T(0, 1), T(1, 1), T(0.75, 1)]);
  return b.mesh("ring", material);
}

function base(material) {
  const b = builder();
  const up = new THREE.Vector3(0, 1, 0);
  const pts = [];
  for (let i = 0; i <= SIDES; i++) pts.push(onRing(angle(i), 0, BASE_Y));
  const t = (p) =>
    uv(BASE_BOX.x + (0.5 + p.x / (2 * BASE_R)) * BASE_BOX.s, BASE_BOX.y + (0.5 + p.z / (2 * BASE_R)) * BASE_BOX.s);
  // zigzag across the disc: no centre point, no slivers from one corner
  let lo = 0, hi = SIDES, low = true;
  while (hi - lo > 1) {
    const next = low ? lo + 1 : hi - 1;
    for (const i of [lo, next, hi]) b.vert(pts[i], up, t(pts[i]));
    if (low) lo = next;
    else hi = next;
    low = !low;
  }
  return b.mesh("base", material);
}

function buckle(material) {
  const b = builder();
  // along the first wall panel, away from the joint, and out from it
  const { from, along: tangent, out: radial } = facet(0, 1);
  const pivot = from.clone().addScaledVector(tangent, 0.008).addScaledVector(radial, 0.0028);

  // hinge knuckle: a three-sided pin, capped
  const y0 = 0.02, y1 = 0.052, pr = 0.0034;
  const corner = (k, y) => {
    const q = (k / 3) * Math.PI * 2;
    return pivot.clone().addScaledVector(radial, Math.cos(q) * pr).addScaledVector(tangent, Math.sin(q) * pr).setY(y);
  };
  const P = (u, v) => boxUV(PIN_BOX, u, v);
  for (let k = 0; k < 3; k++) {
    b.quad(
      [corner(k, y0), corner(k + 1, y0), corner(k + 1, y1), corner(k, y1)],
      [P(k / 3, 1), P((k + 1) / 3, 1), P((k + 1) / 3, 0), P(k / 3, 0)],
    );
  }
  b.tri([corner(0, y1), corner(1, y1), corner(2, y1)], [P(0, 0), P(0.5, 0), P(1, 0.1)]);
  b.tri([corner(0, y0), corner(2, y0), corner(1, y0)], [P(0, 1), P(1, 0.9), P(0.5, 1)]);

  // the lever, swung open over the joint, its thumb tip curled out
  const swing = THREE.MathUtils.degToRad(46);
  const dir = (turn) => tangent.clone().multiplyScalar(-Math.cos(turn)).addScaledVector(radial, Math.sin(turn));
  const q0 = pivot.clone();
  const q1 = q0.clone().addScaledVector(dir(swing), 0.032);
  const q2 = q1.clone().addScaledVector(dir(swing), 0.006);
  const q3 = q2.clone().addScaledVector(dir(swing + 1.0), 0.008);
  const path = [q0, q1, q2, q3];
  const heights = [[0.021, 0.051], [0.025, 0.047], [0.027, 0.045], [0.03, 0.042]];
  const us = [0, 0.65, 0.8, 1];
  for (let k = 0; k < 3; k++) {
    const p = (j, top) => path[j].clone().setY(heights[j][top]);
    const L = (j, top) => boxUV(LEVER_BOX, us[j], top ? 0 : 1);
    b.quad([p(k, 0), p(k + 1, 0), p(k + 1, 1), p(k, 1)], [L(k, 0), L(k + 1, 0), L(k + 1, 1), L(k, 1)]);
  }
  return b.mesh("buckle", material);
}

export default function make() {
  const material = new THREE.MeshStandardMaterial({
    map: texture(),
    roughness: 0.5,
    metalness: 0.35,
    side: THREE.DoubleSide,
  });
  const group = new THREE.Group();
  group.name = "cake pan";
  group.add(ring(material), base(material), buckle(material));
  return group;
}
