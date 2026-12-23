import * as THREE from "three";

// A toilet plunger lying on its side. Built along its own axis (h, in mm, 0 at the mouth),
// then tipped so that the rim and the handle's end both rest on the ground.

const TAU = Math.PI * 2;

// Profile rings [r, h] in mm
const TIP = [9, 520], SWELL = [15, 497], NECK = [10, 460], BASE = [12.5, 110];
const COLT = [20, 110], COLB = [24, 89], SHOU = [54, 76], BELL = [67.5, 45];
const WAIST = [65.5, 17], RIM = [76, 1], LIP = [56, 8], DEEP = [64, 24], CENTRE = [0, 66];

// Atlas rows (px)
const S = 512;
const OUT = { y: 0, h: 218 };     // socket + outside of the cup
const INN = { y: 222, h: 148 };   // rim face + inside
const WOOD = { y: 374, h: 100 };  // handle
const CAP = { y: 478, h: 32, x: 0, w: 32 };    // handle end
const CUT = { y: 478, h: 32, x: 40, w: 64 };   // torn rubber

function path(rings) {
  const s = [0];
  for (let i = 1; i < rings.length; i++)
    s.push(s[i - 1] + Math.hypot(rings[i][0] - rings[i - 1][0], rings[i][1] - rings[i - 1][1]));
  return { rings, s, len: s[s.length - 1] };
}
const outPath = path([[12.5, 110], COLT, COLB, SHOU, BELL, WAIST, RIM]);
const inPath = path([RIM, LIP, DEEP, CENTRE]);

/* ---------- paint ---------- */
function hash(x, y, z) {
  let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1442695041)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = t => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  return l(
    l(l(hash(xi, yi, zi), hash(xi + 1, yi, zi), u), l(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), u), v),
    l(l(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), u), l(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), u), v),
    w);
}
const clamp = t => Math.min(1, Math.max(0, t));
const smooth = (a, b, t) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];
const scale = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

const RUBBER = [112, 63, 48];
const RUBBER_BROWN = [92, 63, 48];
const LIME = [171, 160, 138];
const WOODC = [121, 105, 87];
const WOOD_GREY = [113, 107, 96];

// point on a path at length s
function at(p, s) {
  let i = 1;
  while (i < p.rings.length - 1 && p.s[i] < s) i++;
  const t = clamp((s - p.s[i - 1]) / (p.s[i] - p.s[i - 1]));
  const a = p.rings[i - 1], b = p.rings[i];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

function rubber(x, y, z, th) {
  let c = mix(RUBBER, RUBBER_BROWN, smooth(0.3, 0.75, noise(x / 48, y / 48, z / 48)));
  c = scale(c, 0.93 + 0.14 * noise(x / 27 + 9, y / 27, z / 27));
  const top = Math.max(0, -Math.cos(th));          // faded, chalky upper side
  return mix(c, [146, 108, 90], 0.22 * top * top);
}

// dried lime: an irregular soft band from the mouth upward
function lime(c, x, y, z, h) {
  const edge = 17 + 17 * (noise(x / 30, y / 60, z / 30) - 0.4) + 8 * (noise(x / 9 + 4, y / 9, z / 9) - 0.5)
    + 5 * (noise(x / 4, y / 4, z / 4) - 0.5);
  const body = 1 - smooth(edge - 6, edge + 3, h);
  const patch = 0.45 + 0.55 * smooth(0.25, 0.7, noise(x / 11, y / 7, z / 11));
  const tide = Math.exp(-(((h - edge + 3) / 3) ** 2)) * smooth(0.3, 0.7, noise(x / 17 + 7, y / 17, z / 17));
  const powder = (1 - smooth(edge, edge + 14, h)) * smooth(0.45, 0.8, noise(x / 6, y / 6, z / 6)) * 0.3;
  const a = clamp(body * patch * 0.86 + tide * 0.5 + powder) * (0.8 + 0.2 * noise(x / 2.4, y / 2.4, z / 2.4));
  return mix(c, scale(LIME, 0.9 + 0.18 * noise(x / 3.5, y / 3.5, z / 3.5)), a);
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  const img = g.createImageData(S, S);
  for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) {
    let c = RUBBER;
    const grain = 1 + 0.09 * (noise(px / 1.7, py / 1.7, 3) - 0.5) + 0.05 * (hash(px, py, 7) - 0.5);
    if (py < INN.y) {
      const th = ((px + 0.5) / S) * TAU;
      const s = clamp((py + 0.5 - OUT.y - 2) / (OUT.h - 4)) * outPath.len;
      const [r, h] = at(outPath, s);
      const x = r * Math.cos(th), z = r * Math.sin(th);
      c = rubber(x, h, z, th);
      // moulded bead on the dome, with a dark and a light edge
      const d = s - (outPath.s[4] - 5);
      c = scale(c, 1 - 0.24 * Math.exp(-(((d - 2.2) / 1.5) ** 2)) + 0.17 * Math.exp(-(((d + 0.6) / 1.5) ** 2)));
      // shade in the corner round the socket, light on its top edge
      c = scale(c, 1 - 0.26 * Math.exp(-(((s - outPath.s[2] - 1) / 4) ** 2)) + 0.14 * Math.exp(-(((s - outPath.s[1]) / 2.5) ** 2)));
      c = lime(c, x, h, z, h);
      c = scale(c, 1 + 0.1 * Math.exp(-(((h - 1.5) / 1.6) ** 2)));
    } else if (py < WOOD.y) {
      const th = ((px + 0.5) / S) * TAU;
      const s = clamp((py + 0.5 - INN.y - 2) / (INN.h - 4)) * inPath.len;
      const [r, h] = at(inPath, s);
      const x = r * Math.cos(th), z = r * Math.sin(th);
      c = rubber(x, h, z, Math.PI / 2);
      const face = inPath.s[1];
      if (s < face + 1) {
        // the thick rim outside, then the lip turned in: a soft shadow between, light on the lip's edge
        c = scale(c, 1.02);
        c = lime(c, x, h, z, 8 + s * 1.25);
        c = scale(c, 1 - 0.2 * Math.exp(-(((s - 8.5) / 2.2) ** 2)) + 0.3 * Math.exp(-(((s - face + 2) / 2.2) ** 2)));
      } else {
        const d = (s - face) / (inPath.len - face);
        c = scale(c, 0.6 - 0.34 * smooth(0, 0.45, d));
        c = mix(c, [135, 122, 104], 0.22 * smooth(0.55, 0.8, noise(x / 12, h / 12, z / 12)) * (1 - smooth(0, 0.25, d)));
      }
    } else if (py < CAP.y) {
      const h = BASE[1] + clamp((px + 0.5 - 2) / (S - 4)) * (TIP[1] - BASE[1]);
      const th = ((py + 0.5 - WOOD.y - 2) / (WOOD.h - 4)) * TAU;
      const r = 12;
      const x = r * Math.cos(th), z = r * Math.sin(th);
      c = mix(WOODC, WOOD_GREY, smooth(0.3, 0.7, noise(x / 20, h / 70, z / 20)));
      c = scale(c, 0.91 + 0.18 * noise(x / 14, h / 55 + 3, z / 14));
      // fine grain running the length
      c = scale(c, 1 + 0.2 * (noise(x / 2.2, h / 45, z / 2.2) - 0.5) + 0.07 * (noise(x / 1.2, h / 12, z / 1.2) - 0.5));
      // two turned grooves below the knob
      for (const gh of [432, 445]) {
        const d = h - gh;
        c = scale(c, 1 - 0.4 * Math.exp(-((d / 1.6) ** 2)) + 0.2 * Math.exp(-(((d - 2.8) / 1.5) ** 2)));
      }
      c = scale(c, 1 - 0.14 * Math.exp(-(((h - NECK[1]) / 7) ** 2)) + 0.08 * Math.exp(-(((h - SWELL[1]) / 7) ** 2)));
      // water stain up the first 60 mm
      const edge = 170 + 9 * (noise(x / 9, h / 30, z / 9) - 0.5) + 8 * (noise(x / 3, h / 8, z / 3) - 0.5);
      const a = (1 - smooth(edge - 14, edge + 5, h)) * (0.72 + 0.28 * noise(x / 6, h / 14, z / 6));
      c = mix(c, [58, 43, 32], a * 0.82);
      c = mix(c, [46, 33, 24], 0.55 * Math.exp(-(((h - edge + 3) / 3) ** 2)) * smooth(0.25, 0.6, noise(x / 8, 1, z / 8)));
      c = scale(c, 1 - 0.3 * (1 - smooth(110, 120, h)));
    } else if (px < CUT.x) {
      const d = Math.hypot(px - CAP.w / 2, py - CAP.y - CAP.h / 2);
      c = scale(WOODC, 0.86 + 0.08 * Math.sin(d * 1.3 + noise(px / 6, py / 6, 0) * 3));
    } else {
      c = scale(mix(RUBBER, RUBBER_BROWN, noise(px / 9, py / 9, 0)), 0.72 + 0.2 * noise(px / 3, py / 3, 2));
    }
    const i = (py * S + px) * 4;
    img.data[i] = c[0] * grain;
    img.data[i + 1] = c[1] * grain;
    img.data[i + 2] = c[2] * grain;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/* ---------- shape ---------- */
export default function make() {
  const tris = [];   // { v: [vertex, vertex, vertex], uv: [...], g: smoothing group }
  const P = (r, h, th) => new THREE.Vector3(r * Math.cos(th), h, r * Math.sin(th));
  const tri = (g, a, b, c) => tris.push({ g, v: [a.p, b.p, c.p], uv: [a.t, b.t, c.t] });
  const uvpx = (x, y) => [x / S, 1 - y / S];
  const row = (A, p, i) => A.y + 2 + (p.s[i] / p.len) * (A.h - 4);
  const ring = (rh, n, v) => Array.from({ length: n + 1 }, (_, j) => {
    const th = (j / n) * TAU;
    return { p: P(rh[0], rh[1], th), t: uvpx((j / n) * S, v) };
  });
  const band = (g, a, b) => {
    for (let j = 0; j < a.length - 1; j++) {
      tri(g, a[j], a[j + 1], b[j + 1]);
      tri(g, a[j], b[j + 1], b[j]);
    }
  };
  // make the seam's two ends share one position
  const close = r => { r[r.length - 1].p = r[0].p; return r; };

  // handle
  const wood = rh => {
    const u = 2 + ((rh[1] - BASE[1]) / (TIP[1] - BASE[1])) * (S - 4);
    return close(Array.from({ length: 7 }, (_, j) => ({
      p: P(rh[0], rh[1], (j / 6) * TAU), t: uvpx(u, WOOD.y + 2 + (j / 6) * (WOOD.h - 4)),
    })));
  };
  const tip = wood(TIP), swell = wood(SWELL), neck = wood(NECK), base = wood(BASE);
  band("wood", tip, swell); band("wood", swell, neck); band("wood", neck, base);
  const cap = tip.slice(0, 6).map((q, j) => ({
    p: q.p, t: uvpx(CAP.w / 2 + 13 * Math.cos((j / 6) * TAU), CAP.y + CAP.h / 2 + 13 * Math.sin((j / 6) * TAU)),
  }));
  for (let j = 1; j < 5; j++) tri("cap", cap[0], cap[j + 1], cap[j]);

  // socket top: six-sided handle into the twelve-sided collar
  const inner = base.map((q, j) => ({ p: q.p, t: uvpx((j / 6) * S, row(OUT, outPath, 0)) }));
  const colt = close(ring(COLT, 12, row(OUT, outPath, 1)));
  for (let i = 0; i < 6; i++) {
    const h0 = inner[i], h1 = inner[i + 1];
    tri("top", h0, colt[2 * i + 1], colt[2 * i]);
    tri("top", h0, h1, colt[2 * i + 1]);
    tri("top", h1, colt[2 * i + 2], colt[2 * i + 1]);
  }

  const colb = close(ring(COLB, 12, row(OUT, outPath, 2)));
  // socket boss
  band("collar", colt, colb);
  const shou = close(ring(SHOU, 12, row(OUT, outPath, 3)));
  const bell = close(ring(BELL, 12, row(OUT, outPath, 4)));
  const waist = close(ring(WAIST, 12, row(OUT, outPath, 5)));
  const rim = close(ring(RIM, 12, row(OUT, outPath, 6)));
  const rimF = close(ring(RIM, 12, row(INN, inPath, 0)));
  rimF.forEach((q, j) => (q.p = rim[j].p));
  const lip = close(ring(LIP, 12, row(INN, inPath, 1)));
  const deep = close(ring(DEEP, 6, row(INN, inPath, 2)));

  // the split: at column K the rim is parted, and the piece after it is folded in
  const K = 8, th = (K / 12) * TAU, step = TAU / 12;
  const move = (q, r, h, a) => ({ p: P(r, h, a), t: q.t });
  const A = { waist: move(waist[K], 66.5, 17, th - 0.02), rim: move(rim[K], 76, 1, th - 0.05), lip: move(lip[K], 57, 8, th - 0.035) };
  const B = { waist: move(waist[K], 60, 18, th + 0.07), rim: move(rim[K], 52, 12, th + 0.2), lip: move(lip[K], 38, 17, th + 0.24) };
  // neighbour on the folded side leans in a little too
  const nb = { waist: [63, 17], rim: [70, 2], lip: [51, 9] };
  for (const [name, r] of [["waist", waist], ["rim", rim], ["lip", lip]])
    r[K + 1].p = P(nb[name][0], nb[name][1], th + step);
  rimF[K + 1].p = rim[K + 1].p;

  const swap = (r, j, q) => { const c = r.slice(); c[j] = { p: q.p, t: r[j].t }; return c; };
  const splitBand = (g, a, b, aL, bL, aR, bR) => {
    for (let j = 0; j < 12; j++) {
      // left of the split uses side A, right of it side B
      const s = j === K - 1 ? 1 : j === K ? 2 : 0;
      const u = s === 1 ? aL : s === 2 ? aR : a, l = s === 1 ? bL : s === 2 ? bR : b;
      tri(g, u[j], u[j + 1], l[j + 1]);
      tri(g, u[j], l[j + 1], l[j]);
    }
  };
  band("dome", shou, bell);
  band("dome", colb, shou);
  splitBand("dome", bell, waist, bell, swap(waist, K, A.waist), bell, swap(waist, K, B.waist));
  splitBand("dome", waist, rim, swap(waist, K, A.waist), swap(rim, K, A.rim), swap(waist, K, B.waist), swap(rim, K, B.rim));
  splitBand("rim", rimF, lip, swap(rimF, K, A.rim), swap(lip, K, A.lip), swap(rimF, K, B.rim), swap(lip, K, B.lip));

  // inside: twelve sides stepping down to six behind the lip
  const lipA = swap(lip, K, A.lip), lipB = swap(lip, K, B.lip);
  for (let i = 0; i < 6; i++) {
    const L = j => (j === K ? (2 * i < K ? lipA : lipB)[j] : lip[j]);
    const a = L(2 * i), b = L(2 * i + 1), c = L(2 * i + 2);
    tri("inside", a, b, deep[i]);
    tri("inside", b, deep[i + 1], deep[i]);
    tri("inside", b, c, deep[i + 1]);
  }
  const mid = { p: P(0, CENTRE[1], 0), t: null };
  for (let i = 0; i < 6; i++)
    tri("inside", deep[i], deep[i + 1], { p: mid.p, t: uvpx(((i + 0.5) / 6) * S, row(INN, inPath, 3)) });

  // the torn faces
  const apexO = { p: bell[K].p }, apexI = { p: deep[K / 2].p };
  for (const [side, flip] of [[A, false], [B, true]]) {
    const q = [apexO, side.waist, side.rim, side.lip, apexI].map((v, i) => ({
      p: v.p, t: uvpx(CUT.x + [4, 30, 60, 50, 8][i], CUT.y + [6, 4, 10, 28, 24][i]),
    }));
    for (const [i, j, k] of [[0, 1, 4], [1, 3, 4], [1, 2, 3]])
      flip ? tri("tornB", q[i], q[j], q[k]) : tri("tornA", q[i], q[k], q[j]);
  }

  // smooth normals inside each group, hard edges between groups
  const key = (p, g) => `${p.x.toFixed(3)},${p.y.toFixed(3)},${p.z.toFixed(3)},${g}`;
  const sum = new Map();
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  for (const t of tris) {
    const [a, b, c] = t.v;
    const n = e1.subVectors(b, a).cross(e2.subVectors(c, a)).clone().normalize();
    t.n = n;
    t.v.forEach((p, i) => {
      const o = t.v[(i + 1) % 3], q = t.v[(i + 2) % 3];
      const w = e1.subVectors(o, p).angleTo(e2.subVectors(q, p));
      const k = key(p, t.g);
      if (!sum.has(k)) sum.set(k, new THREE.Vector3());
      sum.get(k).addScaledVector(n, w);
    });
  }
  const flat = new Set(["cap", "tornA", "tornB"]);
  const pos = [], nor = [], uv = [];
  for (const t of tris) {
    t.v.forEach((p, i) => {
      pos.push(p.x, p.y, p.z);
      let n = flat.has(t.g) ? t.n : sum.get(key(p, t.g)).clone().normalize();
      if (n.dot(t.n) < 0.35) n = t.n;   // keep the folded piece crisp
      nor.push(n.x, n.y, n.z);
      uv.push(...t.uv[i]);
    });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));

  // lay it down: axis along +X, tipped until the rim and the knob both touch
  geo.rotateZ(-Math.PI / 2);
  const P0 = geo.attributes.position;
  const gap = tilt => {
    let cup = Infinity, knob = Infinity;
    const s = Math.sin(tilt), c = Math.cos(tilt);
    for (let i = 0; i < P0.count; i++) {
      const x = P0.getX(i), y = -x * s + P0.getY(i) * c;
      if (x < 200) cup = Math.min(cup, y); else knob = Math.min(knob, y);
    }
    return knob - cup;
  };
  let lo = 0, hi = 0.4;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; gap(m) > 0 ? (lo = m) : (hi = m); }
  geo.rotateZ(-lo);
  geo.rotateY(Math.PI - 0.02);   // mouth to +X, so the front view has both the bell and the inside
  geo.scale(0.001, 0.001, 0.001);
  geo.computeBoundingBox();
  const b = geo.boundingBox;
  geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);

  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: paint(), roughness: 0.78, metalness: 0 }));
  mesh.name = "plunger";
  const root = new THREE.Group();
  root.name = "plunger";
  root.add(mesh);
  return root;
}
