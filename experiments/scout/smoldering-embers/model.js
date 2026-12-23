import * as THREE from "three";

// Smoldering embers: a low bed of broken coals, three charred log ends meeting
// over it in a loose star, each burnt end broken into a block. Metres, Y up.

const S = 1024;
const BED = { x: 0, y: 0, w: 640, h: 640, half: 0.3 }; // top-down view of the bed
const LOG = (i) => ({ x: 640, y: i * 256, w: 384, h: 256 }); // unrolled log, top in the middle
const SAWN = { x: 0, y: 640, w: 256, h: 256 };
const BROKEN = { x: 256, y: 640, w: 256, h: 256 };
const UNDER = { x: 512, y: 640, w: 128, h: 384 };
const COAL_TOP = { x: 640, y: 768, w: 192, h: 256 };
const COAL_SIDE = { x: 832, y: 768, w: 192, h: 256 };

// ---------- noise ----------
function hash(x, y, s = 0) {
  let h = (x | 0) * 374761393 + (y | 0) * 668265263 + (s | 0) * 1442695041;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s);
  const c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const fbm = (x, y, s = 0) =>
  noise(x, y, s) * 0.55 + noise(x * 2.1, y * 2.1, s + 1) * 0.3 + noise(x * 4.3, y * 4.3, s + 2) * 0.15;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

// broken cells: nearest and second nearest seed, and which way the nearest lies
function cells(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let f1 = 9, f2 = 9, id = 0, dx = 0, dy = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = xi + i, cy = yi + j;
    const px = cx + 0.12 + 0.76 * hash(cx, cy, s), py = cy + 0.12 + 0.76 * hash(cx, cy, s + 7);
    const d = Math.hypot(px - x, py - y);
    if (d < f1) { f2 = f1; f1 = d; id = hash(cx, cy, s + 13); dx = x - px; dy = y - py; }
    else if (d < f2) f2 = d;
  }
  return { edge: f2 - f1, id, dx, dy };
}

const CHAR = [44, 41, 39];
const CHAR_LIT = [66, 61, 57];
const CRACK = [17, 15, 14];
const ASH = [147, 142, 133];
const ASH_DIM = [108, 103, 96];
const BARK = [82, 61, 45];
const WOOD = [128, 100, 72];

// charred wood: small rounded blocks, longer along the grain (b), low in contrast. a, b in millimetres
function crocodile(a, b, s, size = 22) {
  const wa = a + (fbm(a / 24, b / 24, s) - 0.5) * 22, wb = b + (fbm(a / 24, b / 24, s + 5) - 0.5) * 24;
  const c = cells(wa / size, wb / (size * 1.55), s + 3);
  let col = shade(CHAR, 0.92 + c.id * 0.2);
  col = mix(col, CHAR_LIT, smooth(0.05, -0.5, c.dy) * smooth(0.3, 0.08, c.edge) * 0.6); // lit upper edge
  col = mix(col, CRACK, smooth(0.13, 0.01, c.edge) * 0.72);
  return { col, edge: c.edge, id: c.id };
}

function paint() {
  const base = new Uint8ClampedArray(S * S * 4), glow = new Uint8ClampedArray(S * S * 4);
  const put = (x, y, col, g) => {
    const i = (y * S + x) * 4;
    const k = 1 + (hash(x >> 1, y >> 1, 91) - 0.5) * 0.09 + (noise(x / 55, y / 55, 92) - 0.5) * 0.13;
    base[i] = col[0] * k; base[i + 1] = col[1] * k; base[i + 2] = col[2] * k; base[i + 3] = 255;
    if (g) { glow[i] = g[0]; glow[i + 1] = g[1]; glow[i + 2] = g[2]; }
    glow[i + 3] = 255;
  };
  const region = (R, fn) => {
    for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) {
      const [col, g] = fn(x, y);
      put(R.x + x, R.y + y, col, g);
    }
  };
  for (let i = 3; i < glow.length; i += 4) { glow[i] = 255; base[i] = 255; }

  // ---- the bed: ash skirt outside, broken coals inside, glow low in the middle
  region(BED, (px, py) => {
    const x = (px / BED.w - 0.5) * BED.half * 2000, z = (py / BED.h - 0.5) * BED.half * 2000; // mm
    const r = Math.hypot(x, z * 1.08);
    const wx = x + (fbm(x / 30, z / 30, 3) - 0.5) * 24, wz = z + (fbm(x / 30, z / 30, 8) - 0.5) * 24;
    const c = cells(wx / 48, wz / 48, 21);
    // soft pale ash powder: calm and plain round the foot
    let ash = mix([86, 81, 75], [118, 113, 105], smooth(0.25, 0.8, fbm(x / 75, z / 75, 30)));
    ash = mix(ash, [72, 68, 63], smooth(0.5, 0.85, fbm(x / 60, z / 60, 33)) * 0.55);
    // a broken coal: a charcoal chunk with its own bevel, pale ash skin on its crown
    const rim = smooth(0.34, 0.08, c.edge);
    const lit = clamp(-(c.dx * 0.45 + c.dy) * 2.2, -1, 1);
    const croc = crocodile(x, z, 44, 13);
    let coal = shade(croc.col, (0.82 + c.id * 0.36) * (1 + lit * rim * 0.55));
    const skin = c.id < 0.82 ? smooth(0.17, 0.42, c.edge + (fbm(x / 16, z / 16, 50) - 0.55) * 0.55 + lit * 0.11) : 0;
    let ashSkin = shade(mix(ASH_DIM, ASH, hash(Math.floor(c.id * 997), 1)), 0.93 + 0.14 * fbm(x / 9, z / 9, 51) + lit * rim * 0.2);
    ashSkin = mix(ashSkin, CHAR_LIT, smooth(0.09, 0.0, croc.edge) * 0.35);
    coal = mix(coal, ashSkin, skin * 0.92 * smooth(0.08, 0.18, c.edge));
    const gap = smooth(0.2, 0.04, c.edge) * smooth(164, 112, r);
    coal = mix(coal, CRACK, gap);
    // the coals thin out into powder toward the foot
    const seed = Math.hypot(wx - c.dx * 48, (wz - c.dy * 48) * 1.08); // the whole coal is in or out
    const out = Math.max(smooth(150, 205, seed + (c.id - 0.5) * 50) * 0.85, smooth(168, 215, r + (fbm(x / 26, z / 26, 61) - 0.5) * 50));
    let col = mix(coal, ash, out);
    // glow: only in the gaps, only near the middle, broken up
    const near = smooth(135, 30, r + (fbm(x / 35, z / 35, 70) - 0.5) * 60);
    const pool = 0.07 + 0.55 * smooth(0.35, 0.85, noise(x / 22, z / 22, 78)); // wide here, pinched there
    const heat = near * smooth(pool, 0.01, c.edge) * smooth(0.36, 0.64, fbm(x / 26, z / 26, 77)) * (1 - out);
    col = mix(col, [88, 34, 20], clamp(heat * 1.2));
    const g = [165 * heat, 48 * heat * (0.6 + heat * 0.6), 8 * heat];
    return [col, g];
  });

  // ---- the logs: bark at the outer end, charred blocks inward, ash on top
  for (let n = 0; n < 3; n++) {
    const R = LOG(n), s = 100 + n * 20;
    region(R, (px, py) => {
      const u = px / R.w, t = py / R.h;
      const a = u * 290, b = t * 250; // mm around and along
      const top = 1 - Math.abs(u - 0.5) * 2; // 1 on top, 0 underneath
      // bark: ridges running along the grain
      const ridge = noise((a + (fbm(a / 30, b / 40, s) - 0.5) * 14) / 9, b / 70, s + 2);
      let bark = shade(BARK, 0.74 + ridge * 0.5);
      bark = mix(bark, [101, 86, 72], smooth(0.55, 0.8, fbm(a / 50, b / 60, s + 3)) * 0.6);
      const croc = crocodile(a, b, s + 4, 23);
      const edge = t + (fbm(a / 24, b / 24, s + 6) - 0.5) * 0.3;
      const burnt = smooth(0.2, 0.34, edge);
      // deep checks at the burnt tip and in a few patches, the rest left plain
      const checked = clamp(smooth(0.55, 0.8, t) + smooth(0.45, 0.65, fbm(a / 60, b / 60, s + 8)));
      const plain = shade(CHAR, 0.92 + 0.2 * noise(a / 5, b / 45, s + 7));
      let col = mix(bark, mix(plain, croc.col, 0.25 + checked * 0.75), burnt);
      col = mix(col, [24, 20, 18], smooth(0.09, 0.0, Math.abs(edge - 0.24)) * 0.55); // scorch
      // ash skin, gathered on top and toward the burnt end
      const load = smooth(0.55, 1.0, top) * 0.31 + smooth(0.55, 0.98, t) * 0.25;
      const fray = fbm(a / 30, b / 44, s + 9) * 0.8 + fbm(a / 7, b / 9, s + 10) * 0.2;
      const skin = smooth(0.62, 0.92, fray + load) * smooth(0.3, 0.48, t);
      let ashSkin = mix(ASH_DIM, ASH, smooth(0.35, 0.7, fbm(a / 30, b / 30, s + 11)));
      ashSkin = mix(ashSkin, CHAR_LIT, smooth(0.12, 0.01, croc.edge) * 0.65 * checked);
      col = mix(col, ashSkin, skin * 0.94);
      return [col, null];
    });
  }

  // ---- sawn outer end: faded end grain, bark ring, two checks from the rim
  region(SAWN, (px, py) => {
    const x = (px - 128) / 120, y = (py - 128) / 120;
    const r = Math.hypot(x, y), an = Math.atan2(y, x);
    const rr = Math.hypot(x - 0.1, y + 0.07) + (fbm(x * 3, y * 3, 200) - 0.5) * 0.16;
    let col = shade(WOOD, 0.9 + 0.2 * smooth(0.2, 0.8, 0.5 + 0.5 * Math.sin(rr * 34 + noise(rr * 9, 0, 201) * 4)));
    col = mix(col, [70, 50, 36], smooth(0.35, 0.05, rr) * 0.6);
    col = mix(col, [52, 43, 36], smooth(0.4, 0.75, fbm(x * 1.7 + 4, y * 1.7, 202) + y * 0.18) * 0.75); // soot
    for (const [a0, len, w] of [[-1.9, 0.75, 0.085], [0.7, 0.5, 0.06]]) {
      const along = clamp((r - (1 - len)) / len);
      const d = Math.abs(Math.atan2(Math.sin(an - a0), Math.cos(an - a0))) * r + (fbm(r * 6, a0, 203) - 0.5) * 0.05;
      if (r > 1 - len) col = mix(col, CRACK, smooth(w * along, w * along * 0.3, d));
    }
    const bk = smooth(0.79, 0.87, r + (noise(an * 7, r * 3, 204) - 0.5) * 0.1);
    col = mix(col, shade(BARK, 0.65), bk);
    return [col, null];
  });

  // ---- broken burnt end: square charred blocks, ash round the rim
  region(BROKEN, (px, py) => {
    const a = px * 0.4, b = py * 0.4;
    const r = Math.hypot(px - 128, py - 128) / 120;
    const croc = crocodile(a, b, 220, 22);
    let col = croc.col;
    const skin = smooth(0.55, 0.78, fbm(a / 20, b / 20, 221) * 0.7 + smooth(0.5, 1.0, r) * 0.34 + smooth(150, 40, py) * 0.1);
    col = mix(col, mix(ASH_DIM, ASH, noise(a / 25, b / 25, 222)), skin * smooth(0.04, 0.2, croc.edge));
    return [col, null];
  });

  region(UNDER, (px, py) => [mix([70, 66, 61], [96, 91, 84], fbm(px / 40, py / 40, 230)), null]);

  // ---- loose coals: split wood with its grain, ash skin on top
  region(COAL_TOP, (px, py) => {
    const a = px * 0.55, b = py * 0.55;
    const croc = crocodile(a, b, 240, 26);
    const inside = Math.min(px, COAL_TOP.w - px, (py * COAL_TOP.w) / COAL_TOP.h, ((COAL_TOP.h - py) * COAL_TOP.w) / COAL_TOP.h) / 96;
    const skin = smooth(0.1, 0.34, inside + (fbm(a / 17, b / 17, 241) - 0.55) * 0.75);
    let ash = mix(ASH_DIM, ASH, smooth(0.3, 0.75, fbm(a / 40, b / 40, 242)));
    ash = mix(ash, CHAR_LIT, smooth(0.11, 0.01, croc.edge) * 0.5);
    return [mix(croc.col, ash, skin * 0.93), null];
  });
  region(COAL_SIDE, (px, py) => {
    const a = px * 0.55, b = py * 0.55;
    const croc = crocodile(b, a, 250, 20); // grain runs along the piece
    let col = shade(croc.col, 0.88 + 0.26 * noise(a / 25, b / 2.6, 251));
    const skin = smooth(0.4, 0.85, fbm(a / 30, b / 14, 252) * 0.6 + smooth(90, 0, py) * 0.4);
    col = mix(col, ASH_DIM, skin * 0.6);
    return [col, null];
  });

  const tex = (data) => {
    const c = document.createElement("canvas");
    c.width = c.height = S;
    c.getContext("2d").putImageData(new ImageData(data, S, S), 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  return { map: tex(base), emissiveMap: tex(glow) };
}

// ---------- geometry ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const uvAt = (R, u, v) => [(R.x + clamp(u, 0.004, 0.996) * R.w) / S, 1 - (R.y + clamp(v, 0.004, 0.996) * R.h) / S];
const bedUV = (p) => uvAt(BED, p.x / (BED.half * 2) + 0.5, p.z / (BED.half * 2) + 0.5);

// triangles carry a smoothing group; same group and same point shade smoothly
class Build {
  constructor() { this.tris = []; this.g = 0; }
  group() { return ++this.g; }
  tri(p, uv, g, centre) {
    let [a, b, c] = p, [ua, ub, uc] = uv;
    if (centre) {
      const n = b.clone().sub(a).cross(c.clone().sub(a));
      const m = a.clone().add(b).add(c).divideScalar(3).sub(centre);
      if (n.dot(m) < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; }
    }
    this.tris.push({ p: [a, b, c], uv: [ua, ub, uc], g });
  }
  mesh(name, material) {
    const sum = new Map();
    const key = (t, v) => `${t.g}|${v.x.toFixed(5)},${v.y.toFixed(5)},${v.z.toFixed(5)}`;
    for (const t of this.tris) {
      const [a, b, c] = t.p;
      t.n = b.clone().sub(a).cross(c.clone().sub(a)); // area weighted
      for (const v of t.p) {
        const k = key(t, v);
        if (!sum.has(k)) sum.set(k, V(0, 0, 0));
        sum.get(k).add(t.n);
      }
    }
    const pos = [], nor = [], uv = [];
    for (const t of this.tris) t.p.forEach((v, i) => {
      pos.push(v.x, v.y, v.z);
      const n = sum.get(key(t, v)).clone().normalize();
      nor.push(n.x, n.y, n.z);
      uv.push(...t.uv[i]);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.Mesh(geo, material);
    m.name = name;
    return m;
  }
}

// ---- the bed: one closed, low, hollow-middled heap
function makeBed(material) {
  const B = new Build();
  const ring = (list) => list.map(([deg, r, y]) => {
    const a = THREE.MathUtils.degToRad(deg);
    return { a: deg, p: V(Math.cos(a) * r * 1.04, y, Math.sin(a) * r * 0.94) };
  });
  const foot = ring([
    [0, 0.226, 0], [24, 0.268, 0], [52, 0.214, 0], [74, 0.254, 0], [101, 0.218, 0], [126, 0.26, 0], [152, 0.212, 0],
    [180, 0.25, 0], [204, 0.243, 0], [229, 0.262, 0], [256, 0.212, 0], [283, 0.252, 0], [310, 0.268, 0], [338, 0.214, 0],
  ]);
  const shoulder = ring([
    [8, 0.172, 0.052], [44, 0.19, 0.03], [80, 0.168, 0.058], [116, 0.192, 0.032], [152, 0.158, 0.056],
    [188, 0.19, 0.036], [224, 0.17, 0.062], [262, 0.175, 0.033], [298, 0.182, 0.056], [334, 0.172, 0.03],
  ]);
  const crest = ring([[20, 0.092, 0.08], [95, 0.084, 0.06], [165, 0.1, 0.082], [240, 0.078, 0.064], [312, 0.102, 0.084]]);
  const middle = V(0.004, 0.04, 0.006);
  const g = B.group();
  const stitch = (outer, inner) => {
    let i = 0, j = 0;
    const no = outer.length, ni = inner.length;
    const ang = (l, k) => l[k % l.length].a + (k >= l.length ? 360 : 0);
    while (i < no || j < ni) {
      const o = outer[i % no].p, n = inner[j % ni].p;
      if (j >= ni || (i < no && ang(outer, i + 1) <= ang(inner, j + 1))) {
        const o2 = outer[(i + 1) % no].p; i++;
        B.tri([o, n, o2], [bedUV(o), bedUV(n), bedUV(o2)], g);
      } else {
        const n2 = inner[(j + 1) % ni].p; j++;
        B.tri([o, n, n2], [bedUV(o), bedUV(n), bedUV(n2)], g);
      }
    }
  };
  stitch(foot, shoulder);
  stitch(shoulder, crest);
  const hearth = B.group();
  for (let i = 0; i < crest.length; i++) {
    const a = crest[i].p, b = crest[(i + 1) % crest.length].p;
    B.tri([a, middle, b], [bedUV(a), bedUV(middle), bedUV(b)], hearth);
  }
  // the face it rests on
  const flat = foot.map((f) => new THREE.Vector2(f.p.x, f.p.z));
  const ug = B.group();
  for (const t of THREE.ShapeUtils.triangulateShape(flat, [])) {
    const p = t.map((k) => foot[k].p);
    B.tri(p, p.map((v) => uvAt(UNDER, v.x * 1.8 + 0.5, v.z * 1.8 + 0.5)), ug, V(0, 0.1, 0));
  }
  return { mesh: B.mesh("bed", material), tris: B.tris };
}

// height of the bed surface under a point
function bedHeight(tris, x, z) {
  let best = 0;
  for (const { p: [a, b, c] } of tris) {
    const d = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
    if (Math.abs(d) < 1e-9) continue;
    const u = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / d;
    const v = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / d;
    if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
    best = Math.max(best, u * a.y + v * b.y + (1 - u - v) * c.y);
  }
  return best;
}

// one round piece of log from c0 to c1, seven sides
function piece(B, n, o) {
  const N = 7;
  const axis = o.c1.clone().sub(o.c0).normalize();
  const side = axis.clone().cross(V(0, 1, 0)).normalize();
  const up = side.clone().cross(axis).normalize();
  const ring = (c, r, jag, roll) => Array.from({ length: N }, (_, k) => {
    // k = 0 is straight underneath, so the seam of the paint is hidden
    const a = -Math.PI / 2 + (k / N) * Math.PI * 2 + roll;
    return c.clone()
      .addScaledVector(side, Math.cos(a) * r * o.lump[k])
      .addScaledVector(up, Math.sin(a) * r * o.lump[k])
      .addScaledVector(axis, jag ? jag[k] : 0);
  });
  const A = ring(o.c0, o.r0, o.jag0, o.roll || 0), Z = ring(o.c1, o.r1, o.jag1, o.roll || 0);
  const centre = o.c0.clone().add(o.c1).multiplyScalar(0.5);
  const R = LOG(n), body = B.group();
  for (let k = 0; k < N; k++) {
    const j = (k + 1) % N;
    const u0 = k / N, u1 = (k + 1) / N;
    const ta = (i) => o.t0 + (o.jag0 ? o.jag0[i] / 0.25 : 0), tz = (i) => o.t1 + (o.jag1 ? o.jag1[i] / 0.25 : 0);
    B.tri([A[k], A[j], Z[j]], [uvAt(R, u0, ta(k)), uvAt(R, u1, ta(j)), uvAt(R, u1, tz(j))], body, centre);
    B.tri([A[k], Z[j], Z[k]], [uvAt(R, u0, ta(k)), uvAt(R, u1, tz(j)), uvAt(R, u0, tz(k))], body, centre);
  }
  const cap = (pts, R2) => {
    const g = B.group();
    const capUV = (k) => {
      const a = (k / N) * Math.PI * 2 - Math.PI / 2;
      return uvAt(R2, 0.5 + Math.cos(a) * 0.47, 0.5 - Math.sin(a) * 0.47);
    };
    // zig-zag fill, so no long slivers cross the face
    for (const t of [[0, 1, 6], [1, 5, 6], [1, 2, 5], [2, 4, 5], [2, 3, 4]])
      B.tri(t.map((k) => pts[k]), t.map(capUV), g, centre);
  };
  cap(A, o.cap0);
  cap(Z, o.cap1);
  return A.concat(Z);
}

// a whole log end: the standing length, then the block broken off its burnt tip
function makeLog(n, material, o) {
  const B = new Build();
  const a = THREE.MathUtils.degToRad(o.deg);
  const out = V(Math.cos(a), 0, Math.sin(a));
  const c0 = out.clone().multiplyScalar(o.far).setY(o.r);
  const c1 = out.clone().multiplyScalar(o.near).add(V(o.skew[0], o.high, o.skew[1]));
  const axis = c1.clone().sub(c0).normalize();
  const pts = piece(B, n, {
    c0, c1, r0: o.r, r1: o.r * 0.9, t0: 0, t1: 0.73, lump: o.lump,
    jag1: o.jag, cap0: SAWN, cap1: BROKEN,
  });
  // settle the sawn end on the ground
  const low = Math.min(...pts.slice(0, 7).map((p) => p.y));
  for (let i = 0; i < 7; i++) pts[i].y -= low * (1 - 0);
  // the broken block sags from the tip, open at the top of the crack
  const b0 = c1.clone().addScaledVector(axis, 0.014).add(V(0, -0.006, 0));
  const dir = axis.clone().setY(o.sag).normalize();
  const b1 = b0.clone().addScaledVector(dir, o.block);
  piece(B, n, {
    c0: b0, c1: b1, r0: o.r * 0.89, r1: o.r * 0.72, t0: 0.77, t1: 1, lump: o.lump2,
    jag0: o.jag2, jag1: o.jag3, roll: o.roll, cap0: BROKEN, cap1: BROKEN,
  });
  return B.mesh(`log_${n + 1}`, material);
}

// a broken coal: a squarish block of split wood sitting down into the bed
function coal(B, bed, o) {
  const [x, z] = o.at;
  const c = Math.cos(o.yaw), s = Math.sin(o.yaw);
  const corner = (u, w, dy) => V(x + u * c - w * s, dy, z + u * s + w * c);
  const [l, d, h] = o.size;
  const lo = [[-l, -d], [l, -d], [l, d], [-l, d]].map(([u, w]) => {
    const p = corner(u / 2, w / 2, 0);
    p.y = Math.max(0, bedHeight(bed, p.x, p.z) - 0.008);
    return p;
  });
  const y0 = bedHeight(bed, x, z);
  const hi = [[-l, -d], [l, -d], [l, d], [-l, d]].map(([u, w], i) =>
    corner(u * o.top[i] / 2, w * o.top[i] / 2, y0 + h * o.tilt[i]));
  const centre = lo.concat(hi).reduce((m, p) => m.add(p), V(0, 0, 0)).divideScalar(8);
  const face = (q, R, k) => {
    const g = B.group();
    const u = hash(k, o.at[0] * 1000, 300) * 0.55, v = hash(k, o.at[1] * 1000, 301) * 0.65;
    const len = q[0].distanceTo(q[1]), tall = q[1].distanceTo(q[2]);
    const du = len * 1800 / R.w, dv = tall * 1800 / R.h;
    const uv = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, j]) =>
      R === COAL_TOP ? uvAt(R, i, j) : uvAt(R, u + i * du, (j * tall * 1800) / R.h));
    B.tri([q[0], q[1], q[2]], [uv[0], uv[1], uv[2]], g, centre);
    B.tri([q[0], q[2], q[3]], [uv[0], uv[2], uv[3]], g, centre);
  };
  face(hi, COAL_TOP, 0);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    face([hi[i], hi[j], lo[j], lo[i]], COAL_SIDE, i + 1);
  }
}

export default function make() {
  const { map, emissiveMap } = paint();
  const material = new THREE.MeshStandardMaterial({
    map, emissiveMap, emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.96, metalness: 0,
  });
  const group = new THREE.Group();
  group.name = "smoldering_embers";

  const bed = makeBed(material);
  group.add(bed.mesh);

  const logs = [
    { deg: 153, far: 0.298, near: 0.09, high: 0.112, r: 0.046, skew: [0, 0], block: 0.056, sag: -0.2, roll: 0.22,
      lump: [1, 1.04, 0.95, 1.05, 0.98, 1.02, 0.94], lump2: [0.96, 1.07, 0.93, 1.02, 1.05, 0.9, 1],
      jag: [-0.004, 0.012, -0.006, 0.008, -0.01, 0.004, 0.01], jag2: [0.004, -0.004, 0.006, -0.003, 0.005, -0.004, 0],
      jag3: [0, 0.01, -0.006, 0.012, -0.008, 0.006, -0.01] },
    { deg: 24, far: 0.292, near: 0.092, high: 0.124, r: 0.043, skew: [0, -0.004], block: 0.052, sag: -0.12, roll: -0.25,
      lump: [1, 0.96, 1.05, 0.97, 1.04, 0.95, 1.02], lump2: [1.02, 0.92, 1.06, 0.95, 1, 1.07, 0.94],
      jag: [0.006, -0.008, 0.01, -0.006, 0.012, -0.004, -0.008], jag2: [-0.004, 0.005, -0.003, 0.006, -0.004, 0.003, 0.002],
      jag3: [-0.008, 0.006, 0.01, -0.006, 0.008, -0.01, 0.004] },
    { deg: 266, far: 0.262, near: 0.088, high: 0.106, r: 0.041, skew: [0.006, 0], block: 0.05, sag: -0.34, roll: 0.3,
      lump: [1.02, 0.98, 1.04, 0.94, 1.03, 0.97, 1], lump2: [0.94, 1.04, 0.96, 1.06, 0.92, 1.02, 0.98],
      jag: [0, 0.008, -0.01, 0.01, -0.004, -0.008, 0.012], jag2: [0.003, -0.005, 0.004, -0.004, 0.005, -0.003, 0.002],
      jag3: [0.01, -0.008, 0.006, -0.01, 0.012, -0.004, 0] },
  ];
  logs.forEach((o, n) => group.add(makeLog(n, material, o)));

  const C = new Build();
  coal(C, bed.tris, { at: [0.03, 0.15], yaw: 0.3, size: [0.098, 0.052, 0.046], top: [0.55, 0.95, 0.5, 0.8], tilt: [1.15, 0.8, 0.45, 0.9] });
  coal(C, bed.tris, { at: [-0.062, 0.108], yaw: -0.8, size: [0.066, 0.044, 0.038], top: [0.85, 0.45, 0.8, 0.6], tilt: [0.5, 1.1, 0.85, 0.7] });
  coal(C, bed.tris, { at: [0.158, -0.062], yaw: 1.2, size: [0.092, 0.05, 0.044], top: [0.5, 0.75, 0.95, 0.6], tilt: [0.7, 1.2, 0.8, 0.5] });
  coal(C, bed.tris, { at: [-0.128, -0.11], yaw: 0.55, size: [0.082, 0.056, 0.046], top: [0.9, 0.55, 0.6, 0.85], tilt: [1.1, 0.6, 0.75, 1.0] });
  group.add(C.mesh("coals", material));
  return group;
}
