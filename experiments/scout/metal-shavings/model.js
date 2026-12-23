import * as THREE from "three";

// A small tangle of lathe swarf: seven narrow steel springs and two snapped hooks, low and wide.
// Built in millimetres, scaled to metres at the end.

const ATLAS = 512;
const SIZE = [130, 50, 105]; // x, y, z

// ---------- shape ----------

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => mul(a, 1 / (len(a) || 1));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mix = (a, b, t) => a + (b - a) * t;

// Helical springs with even turns. tilt turns the strip from a band (0)
// towards a flat auger coil (90); r is the radius, long the length of the coil.
const springs = [
  { c: [-23, 23, 3], axis: [1, 0, 0.42], r: 22, turns: 2.5, long: 33, w: 7, tilt: 56, phase: 4.3, heat: 0.2, n: 23 },
  { c: [24, 20, -18], axis: [0.42, 0, -0.9], r: 19, turns: 2.5, long: 34, w: 6.5, tilt: 38, phase: 1.1, heat: 0.75, n: 23 },
  { c: [13, 16, 31], axis: [0.93, 0.04, 0.36], r: 15, turns: 2.5, long: 37, w: 9, tilt: 46, phase: 5.2, heat: 0.25, n: 23 },
  { c: [-3, 29, -13], axis: [0.72, 0.2, -0.66], r: 16, turns: 2, long: 27, w: 6, tilt: 46, phase: 2.6, heat: 0.4, n: 18 },
  { c: [-26, 11.5, 35], axis: [0.5, 0.05, 0.87], r: 11, turns: 3, long: 30, w: 5.5, tilt: 48, phase: 3.5, heat: 0.55, n: 27, tight: true },
  { c: [-7, 9.5, -29], axis: [0.95, 0.02, -0.3], r: 9, turns: 2.5, long: 26, w: 5, tilt: 50, phase: 0.4, heat: 0.9, n: 23, tight: true },
  { c: [8, 33, 6], axis: [0.3, 0.42, 0.86], r: 13, turns: 2, long: 22, w: 6.5, tilt: 44, phase: 0.9, heat: 0.6, n: 18 },
];

function springRibbon(s) {
  const a = norm(s.axis);
  const u = norm(cross([0, 1, 0], a));
  const v = cross(a, u);
  const tilt = (s.tilt * Math.PI) / 180;
  const at = (t) => {
    const th = s.phase + t * s.turns * Math.PI * 2;
    const rad = add(mul(u, Math.cos(th)), mul(v, Math.sin(th)));
    const p = add(add(s.c, mul(a, (t - 0.5) * s.long)), mul(rad, s.r));
    const d = add(mul(a, Math.cos(tilt)), mul(rad, Math.sin(tilt)));
    return { p, d };
  };
  const rows = [];
  for (let i = 0; i <= s.n; i++) {
    const t = i / s.n;
    const k = at(t);
    const tan = norm(sub(at(t + 0.001).p, at(t - 0.001).p));
    const w = s.w * (i === 0 || i === s.n ? 0.6 : 1);
    rows.push({
      a: sub(k.p, mul(k.d, w / 2)),
      b: add(k.p, mul(k.d, w / 2)),
      n: norm(cross(tan, k.d)),
      w,
    });
  }
  return { rows, heat: s.heat, full: s.w, tight: s.tight };
}

// The two broken curls: a short lead out of the tangle, a half turn low to the
// ground, and a plain slanted break.
const hooks = [
  { from: [31.2, 16.7, 21.9], c: [52, 9, 17], r: 13, start: -90, sweep: 180, w: 7, heat: 0.55 },
  { from: [-28.6, 10.3, -18.8], c: [-52, 10, -12], r: 12, start: 270, sweep: -180, w: 6.5, heat: 0.15 },
];

function hookRibbon(s) {
  const on = (f) => {
    const th = ((s.start + s.sweep * f) * Math.PI) / 180;
    return [s.c[0] + s.r * Math.cos(th), s.c[1] + 2.5 * f, s.c[2] + s.r * Math.sin(th)];
  };
  // the lead bows a little, so it is not a straight handle
  const first = on(0);
  const bend = add(mul(add(s.from, first), 0.5), [0, 3, first[2] < s.c[2] ? -3 : 3]);
  const path = [s.from, bend, ...[0, 0.2, 0.4, 0.6, 0.8, 1].map(on)];
  const rows = path.map((p, i) => {
    const tan = norm(sub(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)]));
    // the strip stands at a slant, leaning out from the middle of the hook
    const out = norm([p[0] - s.c[0], 0, p[2] - s.c[2]]);
    let d = add([0, 0.75, 0], mul(out, 0.66));
    d = norm(sub(d, mul(tan, d[0] * tan[0] + d[1] * tan[1] + d[2] * tan[2])));
    const w = s.w * (i === 0 ? 0.6 : 1);
    const a = sub(p, mul(d, w / 2));
    let b = add(p, mul(d, w / 2));
    if (i === path.length - 1) b = add(b, mul(tan, 4)); // the break runs at a slant
    return { a, b, n: norm(cross(tan, d)), w };
  });
  return { rows, heat: s.heat, full: s.w };
}

// ---------- paint ----------

function hash(x, y, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const fx = f(x - i), fy = f(y - j), fz = f(z - k);
  const q = (dx, dy, dz) => hash(i + dx, j + dy, k + dz);
  return mix(
    mix(mix(q(0, 0, 0), q(1, 0, 0), fx), mix(q(0, 1, 0), q(1, 1, 0), fx), fy),
    mix(mix(q(0, 0, 1), q(1, 0, 1), fx), mix(q(0, 1, 1), q(1, 1, 1), fx), fy),
    fz
  );
}
const fbm = (x, y, z) => noise(x, y, z) * 0.55 + noise(x * 2.3, y * 2.3, z * 2.3) * 0.3 + noise(x * 5.1, y * 5.1, z * 5.1) * 0.15;
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const blend = (c, d, t) => {
  c[0] = mix(c[0], d[0], t);
  c[1] = mix(c[1], d[1], t);
  c[2] = mix(c[2], d[2], t);
};

// p: place on the clump (mm), s: distance along the ribbon (mm), q: across it 0..1
function colourAt(p, s, q, rib, id) {
  const c = [101, 113, 126];
  const [x, y, z] = p;

  // slow unevenness of the steel
  const slow = fbm(x / 17 + 3, y / 17, z / 17) - 0.5;
  for (let i = 0; i < 3; i++) c[i] *= 1 + slow * 0.3;

  // heat colours: straw running into brown, a stretch here and there
  const h = fbm(s / 34 + id * 7.3, id * 3.1, q * 0.7) + (rib.heat - 0.5) * 0.34;
  blend(c, [146, 125, 82], smooth(0.47, 0.6, h) * 0.92);
  blend(c, [108, 78, 59], smooth(0.62, 0.72, h) * 0.9);

  // fine tool marks along the strip, and short ridges across one side of it
  const streak = noise(q * 17 + id * 11, s / 14, id) - 0.5;
  const ridge = noise(s / 1.25, q * 2.2 + id, id * 5) - 0.5;
  const g = 1 + streak * 0.16 + ridge * 0.2 * smooth(0.3, 0.75, q);
  for (let i = 0; i < 3; i++) c[i] *= g;

  // worn bright on one edge, dull on the other; broken in strength along the run
  const lit = smooth(0.8, 0.97, q) * smooth(0.3, 0.7, noise(s / 11, id * 9, 2));
  blend(c, [156, 163, 170], lit * 0.7);
  const dim = smooth(0.2, 0.0, q) * smooth(0.25, 0.65, noise(s / 9, id * 4, 8));
  blend(c, [62, 63, 68], dim * 0.55);

  // rust through the bottom half
  const low = smooth(30, 12, y + (fbm(x / 8, y / 8, z / 8) - 0.5) * 24);
  if (low > 0) {
    const patch = smooth(0.3, 0.6, fbm(x / 9 + 11, y / 9, z / 9));
    const amount = low * mix(0.3, 0.97, patch);
    const tone = fbm(x / 4.5, y / 4.5 + 9, z / 4.5);
    const rust = [68, 48, 37];
    blend(rust, [94, 80, 69], smooth(0.5, 0.33, tone));
    blend(rust, [112, 72, 45], smooth(0.53, 0.72, tone));
    const k = 0.86 + noise(x * 1.1, y * 1.1, z * 1.1) * 0.28;
    blend(c, [rust[0] * k, rust[1] * k, rust[2] * k], amount);
  }

  // oil and black grit held in the middle
  const mid = Math.hypot((x - 1) / 36, (y - 19) / 25, (z + 1) / 30) + (fbm(x / 7, y / 7 + 4, z / 7) - 0.5) * 1.1;
  const oil = smooth(1.05, 0.45, mid);
  blend(c, [45, 39, 32], oil * 0.86);
  if (oil > 0.05) {
    const grit = smooth(0.64, 0.8, noise(x / 0.75, y / 0.75, z / 0.75));
    blend(c, [27, 24, 22], grit * smooth(0.05, 0.6, oil) * 0.6);
  }

  // shade held inside the coils: the inner edge, and all of a tight one
  const shade = 1 - 0.3 * smooth(0.6, 0.05, q) - (rib.tight ? 0.2 : 0);
  for (let i = 0; i < 3; i++) c[i] *= shade;

  // very fine grain
  const fine = 1 + (noise(x * 1.7 + 40, y * 1.7, z * 1.7) - 0.5) * 0.13;
  return [c[0] * fine, c[1] * fine, c[2] * fine];
}

// Gives every segment its own true-to-size place on the atlas.
function pack(ribbons, ppm) {
  const gap = 3;
  let x = gap, y = gap, tall = 0;
  const spots = [];
  for (const rib of ribbons) {
    const h = Math.ceil(rib.full * ppm);
    const list = [];
    for (let i = 0; i < rib.rows.length - 1; i++) {
      const r0 = rib.rows[i], r1 = rib.rows[i + 1];
      const L = (len(sub(r1.a, r0.a)) + len(sub(r1.b, r0.b))) / 2;
      const w = L * ppm;
      if (x + w > ATLAS - gap) { x = gap; y += tall + gap * 2; tall = 0; }
      list.push({ x, y, w, h, L });
      x += w;
      tall = Math.max(tall, h);
    }
    x += gap * 2;
    spots.push(list);
  }
  return y + tall + gap <= ATLAS ? spots : null;
}

export default function make() {
  const ribbons = [...springs.map(springRibbon), ...hooks.map(hookRibbon)];

  // stand it on the ground, centre it and bring it to size
  const all = ribbons.flatMap((r) => r.rows.flatMap((k) => [k.a, k.b]));
  const lo = [0, 1, 2].map((i) => Math.min(...all.map((p) => p[i])));
  const hi = [0, 1, 2].map((i) => Math.max(...all.map((p) => p[i])));
  const scale = [0, 1, 2].map((i) => SIZE[i] / (hi[i] - lo[i]));
  const fit = (p) => [
    (p[0] - (lo[0] + hi[0]) / 2) * scale[0],
    (p[1] - lo[1]) * scale[1],
    (p[2] - (lo[2] + hi[2]) / 2) * scale[2],
  ];
  for (const rib of ribbons)
    for (const k of rib.rows) {
      k.a = fit(k.a);
      k.b = fit(k.b);
      k.n = norm([k.n[0] / scale[0], k.n[1] / scale[1], k.n[2] / scale[2]]);
    }

  let ppm = 5.4, spots = null;
  while (!(spots = pack(ribbons, ppm))) ppm -= 0.05;

  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = ATLAS;
  const g = canvas.getContext("2d");
  const img = g.createImageData(ATLAS, ATLAS);
  for (let i = 0; i < img.data.length; i += 4) img.data.set([96, 90, 84, 255], i);

  const pos = [], nor = [], uv = [], index = [];
  ribbons.forEach((rib, id) => {
    let s0 = 0;
    spots[id].forEach((m, i) => {
      const r0 = rib.rows[i], r1 = rib.rows[i + 1];
      // the strip narrows inside its cell towards a tip
      const h0 = (r0.w / rib.full) * m.h, h1 = (r1.w / rib.full) * m.h;
      const corners = [
        [r0.a, r0.n, m.x, m.y + (m.h - h0) / 2],
        [r1.a, r1.n, m.x + m.w, m.y + (m.h - h1) / 2],
        [r0.b, r0.n, m.x, m.y + (m.h + h0) / 2],
        [r1.b, r1.n, m.x + m.w, m.y + (m.h + h1) / 2],
      ];
      const first = pos.length / 3;
      for (const [p, n, x, y] of corners) {
        pos.push(p[0] / 1000, p[1] / 1000, p[2] / 1000);
        nor.push(...n);
        uv.push(x / ATLAS, 1 - y / ATLAS);
      }
      index.push(first, first + 1, first + 2, first + 1, first + 3, first + 2);

      // paint this cell, with a margin so no seam shows
      for (let y = Math.floor(m.y) - 3; y < m.y + m.h + 3; y++) {
        for (let x = Math.floor(m.x) - 3; x < m.x + m.w + 3; x++) {
          if (x < 0 || y < 0 || x >= ATLAS || y >= ATLAS) continue;
          // margins never overwrite a neighbouring segment's own paint
          const inside = x + 0.5 >= m.x && x + 0.5 < m.x + m.w;
          const f = Math.min(1, Math.max(0, (x + 0.5 - m.x) / m.w));
          const hh = mix(h0, h1, f);
          const q = (y + 0.5 - (m.y + (m.h - hh) / 2)) / hh;
          const qc = Math.min(1, Math.max(0, q));
          const s = s0 + ((x + 0.5 - m.x) / m.w) * m.L;
          const a = [mix(r0.a[0], r1.a[0], f), mix(r0.a[1], r1.a[1], f), mix(r0.a[2], r1.a[2], f)];
          const b = [mix(r0.b[0], r1.b[0], f), mix(r0.b[1], r1.b[1], f), mix(r0.b[2], r1.b[2], f)];
          const p = [mix(a[0], b[0], qc), mix(a[1], b[1], qc), mix(a[2], b[2], qc)];
          const o = (y * ATLAS + x) * 4;
          if (!inside && img.data[o + 3] === 254) continue;
          const c = colourAt(p, s, qc, rib, id);
          img.data[o] = c[0];
          img.data[o + 1] = c[1];
          img.data[o + 2] = c[2];
          img.data[o + 3] = inside ? 254 : 255;
        }
      }
      s0 += m.L;
    });
  });
  for (let i = 3; i < img.data.length; i += 4) if (img.data[i] === 254) img.data[i] = 255;
  g.putImageData(img, 0, 0);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);

  const mat = new THREE.MeshStandardMaterial({
    map,
    side: THREE.DoubleSide,
    metalness: 0.4,
    roughness: 0.56,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "swarf";
  const group = new THREE.Group();
  group.name = "metal shavings";
  group.add(mesh);
  return group;
}
