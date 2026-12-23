import * as THREE from "three";

// Scrap pipe: a sawn-off length of 60 mm galvanised water pipe with a coupling.
// Built along X: coupling at -X, crushed cut end at +X.

const N = 12;                 // sides
const R = 0.0302;             // pipe outer radius
const RI = 0.0252;            // bore
const RC = 0.0392;            // coupling outer radius
const RT = 0.0308;            // coupling bore
const X0 = -0.31, X1 = -0.233;       // coupling ends
const XB = 0.015;                    // bend
const XK = 0.248, X2 = 0.31;         // crush starts, cut end
const BEND = Math.tan(THREE.MathUtils.degToRad(4)); // half angle

const TEX = 1024;
// atlas regions, in pixels
const AT = {
  pipe:  { x: 0,   y: 0,   w: 1024, h: 376 },
  coll:  { x: 0,   y: 392, w: 600,  h: 190 },
  bore:  { x: 616, y: 392, w: 408,  h: 190 },
  cbore: { x: 0,   y: 600, w: 480,  h: 130 },
  back:  { x: 0,   y: 746, w: 250,  h: 250 },
  front: { x: 266, y: 746, w: 250,  h: 250 },
  lip:   { x: 532, y: 746, w: 250,  h: 250 },
};

/* ---------- geometry ---------- */

const th = k => THREE.MathUtils.degToRad(15 + k * 30 + 90); // k = 0 sits front-low; a flat face rests down

// the cutter's crush: squash across one slanted axis, a flat on one side
function crush(y, z, amt) {
  const a = THREE.MathUtils.degToRad(32);
  const c = Math.cos(a), s = Math.sin(a);
  let p = y * c + z * s, q = -y * s + z * c;
  p *= 1 - 0.27 * amt;
  q *= 1 + 0.12 * amt;
  if (p > 0) p *= 1 - 0.1 * amt;
  return [p * c - q * s, p * s + q * c];
}

const bendZ = x => BEND * Math.abs(x - XB);

function ring(x, r, amt = 0) {
  const out = [];
  for (let k = 0; k <= N; k++) {
    const t = th(k % N);
    let y = r * Math.cos(t), z = r * Math.sin(t);
    if (amt) {
      // the dent where the cutter bit last: top front
      const dent = 1 - 0.36 * amt * Math.max(0, Math.cos(t - 0.75)) ** 6;
      [y, z] = crush(y * dent, z * dent, amt);
    }
    out.push(new THREE.Vector3(x, y, z + bendZ(x)));
  }
  return out;
}
const apex = x => Array.from({ length: N + 1 }, () => new THREE.Vector3(x, 0, bendZ(x)));

const pos = [], nor = [], uv = [];

// rows of points; faces look along (row step) x (round) reversed: outward when rows go +X
function surface(rows, uvAt) {
  const R_ = rows.length;
  const nrm = rows.map(() => Array.from({ length: N }, () => new THREE.Vector3()));
  const tris = [];
  const add = (a, b, c) => {
    const [pa, pb, pc] = [a, b, c].map(([i, k]) => rows[i][k]);
    const n = new THREE.Vector3().subVectors(pb, pa).cross(new THREE.Vector3().subVectors(pc, pa));
    if (n.length() < 1e-10) return;
    for (const [i, k] of [a, b, c]) nrm[i][k % N].add(n);
    tris.push([a, b, c]);
  };
  for (let i = 0; i < R_ - 1; i++)
    for (let k = 0; k < N; k++) {
      add([i, k], [i, k + 1], [i + 1, k + 1]);
      add([i, k], [i + 1, k + 1], [i + 1, k]);
    }
  for (const t of tris)
    for (const [i, k] of t) {
      const p = rows[i][k], n = nrm[i][k % N].clone().normalize();
      pos.push(p.x, p.y, p.z);
      nor.push(n.x, n.y, n.z);
      const [px, py] = uvAt(i, k, p);
      uv.push(px / TEX, 1 - py / TEX);
    }
}

function build() {
  pos.length = nor.length = uv.length = 0;
  const P = AT.pipe;
  // pipe wall: one texture strip; rows along, columns round
  const px = [X1, XB, XK, X2];
  const prows = [ring(X1, R), ring(XB, R), ring(XK, R), ring(X2, R, 1)];
  stripSurface(prows, (i, v) => [P.x + (px[i] - X1) / (X2 - X1) * P.w, P.y + v * P.h]);

  // collar: u round, v along
  const C = AT.coll, cx = [X0, X1];
  stripSurface([ring(X0, RC), ring(X1, RC)], (i, v) => [C.x + v * C.w, C.y + (cx[i] - X0) / (X1 - X0) * C.h]);

  // flat ends, planar mapped as seen down the axis
  const disc = (a, rmax) => (i, k, p) => [
    a.x + a.w / 2 + (p.z - bendZ(p.x)) / rmax * (a.w / 2 - 6),
    a.y + a.h / 2 - p.y / rmax * (a.h / 2 - 6),
  ];
  surface([ring(X1, RC), ring(X1, R)], disc(AT.back, RC));     // shoulder, looks +X
  surface([ring(X0, RT), ring(X0, RC)], disc(AT.front, RC));   // coupling mouth, looks -X
  surface([ring(X2, R, 1), ring(X2 - 0.001, RI, 1)], disc(AT.lip, R * 1.15)); // cut face

  // insides: cones into the dark
  const B = AT.bore, CB = AT.cbore;
  stripSurface([ring(X2 - 0.001, RI, 1), apex(X2 - 0.12)],
    (i, v) => [B.x + v * B.w, B.y + i * B.h]);
  stripSurface([apex(X0 + 0.05), ring(X0, RT)], (i, v) => [CB.x + v * CB.w, CB.y + (1 - i) * CB.h]);

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

// a band whose seam sits on a corner at the back: v = (theta - 285) / 360
function stripSurface(rows, at) {
  const start = pos.length / 3;
  const tag = [];
  surface(rows, (i, k) => { tag.push([i, k]); return [0, 0]; });
  for (let f = 0; f < tag.length; f += 3) {
    const tri = tag.slice(f, f + 3);
    const vs = tri.map(([, k]) => ((105 + k * 30 - 285 + 720) % 360) / 360);
    if (Math.max(...vs) - Math.min(...vs) > 0.5) vs.forEach((v, j) => { if (v < 0.5) vs[j] = v + 1; });
    tri.forEach(([i], j) => {
      const [x, y] = at(i, vs[j]);
      uv[(start + f + j) * 2] = x / TEX;
      uv[(start + f + j) * 2 + 1] = 1 - y / TEX;
    });
  }
}

/* ---------- texture ---------- */

function hash(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const s = t => t * t * (3 - 2 * t);
  const u = s(x - xi), v = s(y - yi), w = s(z - zi);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return L(L(L(c(0,0,0), c(1,0,0), u), L(c(0,1,0), c(1,1,0), u), v),
           L(L(c(0,0,1), c(1,0,1), u), L(c(0,1,1), c(1,1,1), u), v), w);
}
// point in metres, feature size in mm
const fbm = (p, mm, seed = 0, oct = 4) => {
  let s = 0, a = 0.5, f = 1000 / mm, n = 0;
  for (let o = 0; o < oct; o++) {
    s += a * noise(p[0] * f + seed * 17.3, p[1] * f + seed * 5.1, p[2] * f + seed * 9.7);
    n += a; a *= 0.55; f *= 2.13;
  }
  return s / n;
};
const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => { c[0] += (d[0] - c[0]) * t; c[1] += (d[1] - c[1]) * t; c[2] += (d[2] - c[2]) * t; return c; };

const ZINC = [112, 110, 103];
const TAN = [108, 90, 70];
const UMBER = [58, 43, 34];
const BROWN = [90, 65, 47];
const OCHRE = [118, 83, 55];
const WORN = [134, 129, 120];
const CRUST = [178, 173, 156];

// galvanised steel going brown: fine grain and a slow unevenness
function zinc(p, seed) {
  const c = ZINC.slice();
  mix(c, TAN, smooth(0.42, 0.75, fbm(p, 90, 3, 3)) * 0.6);
  const slow = (fbm(p, 38, 1, 3) - 0.5) * 0.2 + (fbm(p, 11, 2, 2) - 0.5) * 0.08;
  const grain = (hash(seed[0], seed[1], 7) - 0.5) * 0.075 + (fbm(p, 1.6, 8, 1) - 0.5) * 0.05;
  return c.map(v => v * (1 + slow + grain));
}

// lay rust over c; k is how strongly this place gathers it (0..1.3)
function rust(c, p, k, seed) {
  if (k <= 0) return c;
  const n = fbm(p, 14, 11) * 0.65 + fbm(p, 3.5, 12, 3) * 0.35;
  const m = smooth(-0.07, 0.11, k * 0.62 - (n - 0.2));
  const halo = smooth(-0.28, 0.1, k * 0.62 - (n - 0.2));
  mix(c, TAN, halo * 0.55);
  if (m <= 0) return c;
  const r = BROWN.slice();
  mix(r, UMBER, smooth(0.44, 0.62, fbm(p, 9, 13, 3)));
  mix(r, OCHRE, smooth(0.56, 0.72, fbm(p, 5.5, 14, 3)) * 0.85);
  const g = 1 + (hash(seed[0], seed[1], 31) - 0.5) * 0.16 + (fbm(p, 2.2, 15, 2) - 0.5) * 0.28;
  return mix(c, r.map(v => v * g), m * 0.96);
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d");
  g.fillStyle = "rgb(120,108,94)";
  g.fillRect(0, 0, TEX, TEX);
  const img = g.getImageData(0, 0, TEX, TEX), d = img.data;

  const region = (a, pad, fn) => {
    for (let y = Math.max(0, a.y - pad); y < Math.min(TEX, a.y + a.h + pad); y++)
      for (let x = Math.max(0, a.x - pad); x < Math.min(TEX, a.x + a.w + pad); x++) {
        const c = fn((x + 0.5 - a.x) / a.w, (y + 0.5 - a.y) / a.h, [x, y]);
        const o = (y * TEX + x) * 4;
        d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
      }
  };
  const around = v => (v * 360 + 285) % 360; // degrees: 0 top, 90 front, 180 bottom
  const at = (x, deg, r) => { const t = deg * Math.PI / 180; return [x, r * Math.cos(t), r * Math.sin(t)]; };
  const angDist = (a, b) => ((a - b + 540) % 360) - 180;

  // pipe wall
  region(AT.pipe, 8, (u, v, s) => {
    const x = X1 + u * (X2 - X1), deg = around(v), p = at(x, deg, R);
    let c = zinc(p, s);
    const mm = (x - X1) * 1000;          // from the coupling
    const low = smooth(-0.2, -1, p[1] / R);

    // the long streak where it lay: front, low; wanders, swells and breaks
    const mid = 116 + (fbm([x, 0, 0], 70, 21, 3) - 0.5) * 46;
    const half = 8 + 38 * smooth(0.25, 0.75, fbm([x, 0.3, 0], 55, 22, 3));
    const da = angDist(deg, mid);
    const span = smooth(30, 120, mm) * (1 - smooth(395, 505, mm + (fbm(p, 16, 23) - 0.5) * 90));
    const below = da > 0 ? half * 1.35 : half * 0.8;  // runs further down than up
    const streak = span * (1 - smooth(0.25, 1.45, Math.abs(da) / below));
    mix(c, TAN, streak * 0.45);
    c = rust(c, p, streak * 1.12 - 0.1, s);

    // runs off the streak, down toward the ground
    const run = smooth(0.6, 0.74, fbm([x * 5, 0, 0], 26, 24, 2)) * span
      * smooth(0, 14, da) * (1 - smooth(22, 70, da));
    mix(c, BROWN, run * 0.55 * smooth(0.25, 0.65, fbm(p, 7, 25)));

    // rust creeping out of the coupling, further underneath
    const reach = 40 + 55 * low + (fbm(p, 24, 26) - 0.5) * 60;
    c = rust(c, p, (1 - smooth(6, Math.max(20, reach), mm)) * 1.15, s);
    // exposed thread: soft dark root and light crest
    if (mm < 27) {
      const w = Math.sin((mm + deg / 360 * 3.4) / 3.4 * Math.PI * 2);
      const f = 1 - smooth(20, 27, mm);
      c = c.map(q => q * (1 + w * 0.24 * f));
      mix(c, WORN, smooth(0.6, 1, w) * f * 0.28);
      mix(c, UMBER, (1 - smooth(0.5, 3.5, mm)) * 0.75);
    } else if (mm < 31) {
      mix(c, UMBER, 0.4 * (1 - smooth(27, 31, mm)));
    }
    // the cut: a squeezed bright lip and the cutter's wheel track
    const t = (X2 - x) * 1000;
    mix(c, WORN, (1 - smooth(0.5, 3, t)) * 0.7);
    mix(c, UMBER, smooth(2.5, 4, t) * (1 - smooth(5, 7, t)) * 0.35);
    return c;
  });

  // coupling: beaded ends, rusty, grey worn through on the high edges
  region(AT.coll, 7, (u, v, s) => {
    const x = X0 + v * (X1 - X0), deg = around(u), p = at(x, deg, RC);
    let c = zinc(p, s);
    const mm = v * 77;
    const edge = Math.min(mm, 77 - mm);
    const k = 0.72 + 0.35 * (1 - smooth(8, 24, edge)) + 0.25 * smooth(0.3, -0.9, p[1] / RC) + (fbm(p, 34, 41, 3) - 0.5) * 1.5;
    c = rust(c, p, k, s);
    // bead at each end: light shoulder, shaded step
    for (const [a, dir] of [[11, 1], [66, -1]]) {
      const q = (mm - a) * dir;
      const hi = smooth(-4, -1.5, q) * (1 - smooth(-1, 0.3, q));
      const lo = smooth(-0.3, 0.8, q) * (1 - smooth(1.5, 5, q));
      mix(c, WORN, hi * 0.45);
      mix(c, [38, 28, 22], lo * 0.65);
    }
    const chip = smooth(0.42, 0.6, fbm(p, 8, 42, 3));
    mix(c, WORN, (1 - smooth(0.8, 3.5, edge)) * chip * 0.8);
    return c;
  });

  // flat ends: (dy, dz) from the axis
  const disc = (a, rmax, fn) => region(a, 6, (u, v, s) => {
    const z = (u * a.w - a.w / 2) / (a.w / 2 - 6) * rmax;
    const y = (a.h / 2 - v * a.h) / (a.h / 2 - 6) * rmax;
    return fn([0, y, z], Math.hypot(y, z), s);
  });
  disc(AT.back, RC, (p, r, s) => {
    let c = rust(zinc(p, s), [X1, p[1], p[2]], 0.95, s);
    mix(c, [40, 29, 22], (1 - smooth(R, R + 0.0035, r)) * 0.7);
    mix(c, WORN, smooth(RC - 0.0022, RC - 0.0008, r) * 0.4);
    return c;
  });
  disc(AT.front, RC, (p, r, s) => {
    let c = rust(zinc(p, s), [X0, p[1], p[2]], 0.78, s);
    mix(c, WORN, smooth(RC - 0.004, RC - 0.0015, r) * smooth(0.35, 0.6, fbm([X0, p[1], p[2]], 9, 43, 3)) * 0.8);
    mix(c, [34, 24, 18], (1 - smooth(RT + 0.0003, RT + 0.003, r)) * 0.75);
    return c;
  });
  // cut face: bare steel, lighter, so the wall thickness reads
  disc(AT.lip, R * 1.15, (p, r, s) => {
    let c = zinc(p, s);
    mix(c, [152, 146, 135], 0.75);
    return c;
  });

  // pipe bore: umber going black, white crust just inside the end
  region(AT.bore, 8, (u, v, s) => {
    const deg = around(u), dmm = clamp(v) * 119; // mm in from the cut
    const p = at(X2 - dmm / 1000, deg, RI);
    let c = UMBER.map(q => q * (1 + (fbm(p, 6, 51, 3) - 0.5) * 0.7 + (hash(s[0], s[1], 5) - 0.5) * 0.12));
    // crust settled in the low side; elsewhere only a few broken flecks
    const low = 1 - smooth(25, 100, Math.abs(angDist(deg, 182)));
    const reach = -4 + 27 * low + (fbm(p, 11, 52) - 0.5) * 24;
    const crust = (1 - smooth(reach * 0.55, reach + 3, dmm))
      * smooth(0.4, 0.6, fbm(p, 7, 53, 3) + low * 0.18);
    const cc = CRUST.map(q => q * (0.74 + 0.45 * fbm(p, 2.4, 54, 2)));
    mix(c, [14, 11, 9], smooth(0, 17, dmm) * 0.96);
    return mix(c, cc, crust * 0.94 * (1 - smooth(16, 40, dmm)));
  });

  // coupling bore: the empty threads
  region(AT.cbore, 8, (u, v, s) => {
    const deg = around(u), mm = clamp(v) * 50;
    const p = at(X0 + mm / 1000, deg, RT);
    let c = rust(zinc(p, s), p, 0.95, s);
    const w = Math.sin((mm + u * 6.5) / 6.5 * Math.PI * 2);
    c = c.map(q => q * (1 + w * 0.42));
    return mix(c, [10, 8, 6], smooth(0, 30, mm) * 0.95);
  });

  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  const geo = build();
  // rest on the coupling and on the pipe near the cut end
  const tilt = Math.atan((RC - R) * Math.cos(Math.PI / N) / (XK - X1));
  geo.rotateZ(-tilt);
  geo.computeBoundingBox();
  const b = geo.boundingBox;
  geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);

  const mat = new THREE.MeshStandardMaterial({ map: paint(), roughness: 0.6, metalness: 0.3 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "pipe";
  const group = new THREE.Group();
  group.name = "scrap-pipe";
  group.add(mesh);
  return group;
}
