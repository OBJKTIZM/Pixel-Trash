import * as THREE from "three";

// Units in this file are millimetres; the group is scaled to metres at the end.
const H = 188;                       // body height, below the handle
const HALF_X = [52.5, 35];           // half width in X, foot and top
const HALF_Z = [40, 26];             // half depth in Z, foot and top
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------- noise ----------
function hash(x, y, s) {
  let n = (x * 374761393 + y * 668265263 + s * 1274126177) | 0;
  n = Math.imul(n ^ (n >>> 13), 1103515245);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lerp(lerp(hash(xi, yi, s), hash(xi + 1, yi, s), u),
              lerp(hash(xi, yi + 1, s), hash(xi + 1, yi + 1, s), u), v);
}
const fbm = (x, y, s) => noise(x, y, s) * 0.55 + noise(x * 2.3, y * 2.3, s + 7) * 0.3 + noise(x * 5.1, y * 5.1, s + 13) * 0.15;

// ---------- texture atlas ----------
const SIZE = 512, GUT = 4;
const SX = (SIZE - GUT * 5) / 370, SY = 400 / H;
// faces in order front, right, back, left
const FACES = [
  { n: [0, 0, 1], wide: true }, { n: [1, 0, 0], wide: false },
  { n: [0, 0, -1], wide: true }, { n: [-1, 0, 0], wide: false },
];
{
  let x = GUT;
  for (const f of FACES) {
    f.w = f.wide ? 105 : 80;
    f.px = x; f.pw = f.w * SX; f.cx = x + f.pw / 2;
    x += f.pw + GUT;
    f.half = (h) => f.wide ? lerp(HALF_X[0], HALF_X[1], h / H) : lerp(HALF_Z[0], HALF_Z[1], h / H);
    f.off = (h) => f.wide ? lerp(HALF_Z[0], HALF_Z[1], h / H) : lerp(HALF_X[0], HALF_X[1], h / H);
  }
}
const PANEL_TOP = 6, PANEL_BOT = PANEL_TOP + 400;

// ---------- the punched teeth of each side ----------
function holeGrid(face, { rx, ry, dx, dy, h0, h1, margin }) {
  const out = [];
  for (let row = 0, h = h0; h <= h1 + 0.1; row++, h += dy) {
    const half = face.half(h) - margin - rx;
    const n = Math.floor((half * 2) / dx);
    // alternate rows hold one hole fewer, so the rows sit staggered
    const count = Math.max(1, n + 1 - (row % 2));
    for (let i = 0; i < count; i++) out.push({ s: (i - (count - 1) / 2) * dx, h, rx, ry });
  }
  return out;
}
FACES[0].holes = holeGrid(FACES[0], { rx: 6.4, ry: 5.2, dx: 19.5, dy: 17, h0: 44, h1: 146, margin: 8 });
FACES[2].holes = holeGrid(FACES[2], { rx: 4.4, ry: 3.6, dx: 13.5, dy: 12.5, h0: 42, h1: 142, margin: 10 });
FACES[1].holes = holeGrid(FACES[1], { rx: 2.1, ry: 2.1, dx: 11, dy: 10.5, h0: 42, h1: 140, margin: 9 });
FACES[1].rasp = true;
FACES[3].slots = [56, 94, 132];

// what is at (s, h) on a face: cut, raised height in mm, lit lip, shade, and how near a tooth it is
function teeth(f, s, h) {
  let cut = 0, height = 0, lip = 0, shade = 0, dist = 99;
  if (f.slots) {
    for (const h0 of f.slots) {
      const half = f.half(h0) - 9, t = s / half;
      if (Math.abs(t) > 1.25) continue;
      const arc = h0 + 4.5 * (1 - t * t);
      const open = 3.3 * Math.sqrt(Math.max(0, 1 - t * t));
      const d = h - arc, end = Math.max(0, Math.abs(s) - half);
      dist = Math.min(dist, Math.hypot(Math.max(0, Math.abs(d) - open), end));
      if (Math.abs(t) >= 1) continue;
      if (Math.abs(d) < open) cut = 1;
      // blade: lifted along the lower edge of the slot
      const b = (-d - open) / 6;
      if (b >= -0.05 && b < 1) {
        const taper = Math.sqrt(1 - t * t);
        height = Math.max(height, 3.2 * taper * (1 - smooth(0, 1, b)));
        lip = Math.max(lip, (1 - smooth(0.12, 0.42, b)) * taper);
        shade = Math.max(shade, smooth(0.55, 0.8, b) * (1 - smooth(0.8, 1, b)) * taper);
      }
      if (d - open > 0 && d - open < 2.2) shade = Math.max(shade, 0.5 * (1 - (d - open) / 2.2));
    }
  } else {
    for (const o of f.holes) {
      const x = (s - o.s) / o.rx, y = (h - o.h) / o.ry;
      if (Math.abs(x) > 5 || Math.abs(y) > 5) continue;
      let r = Math.hypot(x, y);
      if (f.rasp) {
        // rasp: a small round punch with a ragged burr standing round it
        r /= 1 + 0.22 * Math.cos(4 * Math.atan2(y, x));
        dist = Math.min(dist, Math.max(0, r - 1) * o.rx);
        if (r < 1) cut = 1;
        if (r > 0.85 && r < 2.3) {
          const k = 1 - smooth(1, 2.0, r);
          height = Math.max(height, 1.8 * k);
          lip = Math.max(lip, (1 - smooth(1.05, 1.5, r)) * 0.85);
          shade = Math.max(shade, smooth(1.4, 1.75, r) * (1 - smooth(1.8, 2.3, r)) * clamp(0.3 - y * 0.5));
        }
      } else {
        // shredder: an arched crescent opening, its cutting edge lifted on a scoop that fades out below
        dist = Math.min(dist, Math.max(0, r - 1) * Math.min(o.rx, o.ry));
        const edgeY = -0.2 + 0.55 * (1 - x * x);
        if (r < 1 && y > edgeY) cut = 1;
        if (Math.abs(x) < 1.12 && y <= edgeY + 0.05) {
          const d = edgeY - y, wide = Math.max(0, 1 - (x / 1.12) ** 2);
          const tail = 1.75 * Math.sqrt(wide) + 0.01;              // how far down the scoop runs
          const q = d / tail;
          if (q < 1) {
            height = Math.max(height, 3.2 * Math.sqrt(wide) * (1 - smooth(0, 1, q)));
            shade = Math.max(shade, smooth(0.15, 0.6, q) * Math.sqrt(wide) * 0.4);
            lip = Math.max(lip, (1 - smooth(0.13, 0.32, d)) * (1 - smooth(0.7, 1.02, Math.abs(x))));
          }
          if (q > 0.6 && q < 1.35) shade = Math.max(shade, smooth(0.6, 0.95, q) * (1 - smooth(1, 1.35, q)) * 0.95);
        } else if (r >= 1 && r < 1.4 && y > 0) shade = Math.max(shade, (1 - smooth(1.05, 1.4, r)) * 0.85);
      }
    }
  }
  return { cut, height, lip, shade, dist };
}

const TIN = [138, 140, 134], RUST = [[93, 67, 49], [69, 50, 39], [110, 82, 58]];
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// plain old tinplate: fine grain, soft slow unevenness
function tin(u, v, x, y, seed) {
  const k = 1 + (noise(x / 1.6, y / 1.6, seed) - 0.5) * 0.085 + (fbm(u / 26, v / 34, seed + 3) - 0.5) * 0.24;
  const warm = (fbm(u / 40, v / 40, seed + 9) - 0.5) * 10;
  return [TIN[0] * k + warm, TIN[1] * k, TIN[2] * k - warm];
}
// lay rust over a colour; field is about 0 (none) to 1 (thick)
function rust(c, field, u, v, x, y) {
  const f = field + (fbm(u / 5, v / 5, 51) - 0.5) * 0.85 + (noise(x / 1.7, y / 1.7, 53) - 0.5) * 0.3;
  const stain = smooth(0.18, 0.62, f) * 0.42;
  let out = mix(c, [119, 101, 80], stain);
  const thick = smooth(0.46, 0.74, f);
  let r = mix(RUST[0], RUST[1], smooth(0.4, 0.7, fbm(u / 9, v / 9, 61)));
  r = mix(r, RUST[2], smooth(0.55, 0.75, fbm(u / 4, v / 4, 67)));
  const pit = smooth(0.66, 0.85, noise(x / 1.5, y / 1.5, 71));
  const g = 1 + (noise(x / 2.2, y / 2.2, 73) - 0.5) * 0.16 - pit * 0.18;
  return mix(out, [r[0] * g, r[1] * g, r[2] * g], thick * 0.95);
}

function paint() {
  const make = () => { const c = document.createElement("canvas"); c.width = c.height = SIZE; return c; };
  const col = make(), nor = make();
  const cg = col.getContext("2d"), ng = nor.getContext("2d");
  const ci = cg.createImageData(SIZE, SIZE), ni = ng.createImageData(SIZE, SIZE);
  const heights = new Float32Array(SIZE * SIZE);
  const put = (x, y, c, a = 255) => {
    const i = (y * SIZE + x) * 4;
    ci.data[i] = c[0]; ci.data[i + 1] = c[1]; ci.data[i + 2] = c[2]; ci.data[i + 3] = a;
  };

  FACES.forEach((f, k) => {
    // runs: soft brown trails falling from the top fold and from the teeth
    const runs = [];
    for (let i = 0; i < 7; i++) {
      const top = i < 3;
      const h0 = top ? H - 4 : lerp(34, 80, hash(i, k, 3));
      const s0 = (hash(i, k, 1) - 0.5) * 1.6 * (f.half(h0) - 6);
      runs.push({ s0, h0, len: lerp(18, 42, hash(i, k, 2)), w: lerp(1.4, 3.2, hash(i, k, 4)) });
    }
    for (let y = 0; y < PANEL_BOT + 4; y++) {
      for (let x = Math.floor(f.px - 2); x < Math.ceil(f.px + f.pw + 2); x++) {
        if (x < 0 || x >= SIZE) continue;
        const s = (x + 0.5 - f.cx) / SX, h = (PANEL_BOT - y - 0.5) / SY;
        const u = s + k * 211, v = h;
        const half = f.half(clamp(h, 0, H));
        const side = half - Math.abs(s);
        const t = teeth(f, s, h);
        let c = tin(u, v, x, y, 11);

        // folded edges: foot, top fold, corners
        const n1 = fbm(u / 11, v / 11, 21), n2 = fbm(u / 14, v / 14, 23);
        const foot = 1 - smooth(1, 9 + 15 * n1, h);
        const top = 1 - smooth(1, 5 + 8 * n2, H - h);
        const edge = 1 - smooth(0.5, 3.5 + 9 * n2, side);
        let field = Math.max(foot, top, edge) * 0.95;

        // thick round the teeth, heavier low down
        const patch = fbm(u / 24, v / 20, 31 + k);
        const worn = 1 - 0.55 * clamp(t.height / 2);   // the lifted teeth stay scraped
        const near = 1 - smooth(0.5, 8, t.dist);
        field = Math.max(field, worn * near * clamp(0.3 + (patch - 0.34) * 2.1 + (1 - h / H) * 0.28, 0, 0.98));

        // and joined up into ragged patches where it has taken hold
        const hold = fbm(u / 15, v / 12, 37);
        field = Math.max(field, worn * (1 - smooth(3, 11, t.dist)) * smooth(0.43, 0.62, hold) * 0.85);

        for (const r of runs) {
          const d = r.h0 - h;
          if (d < -3 || d > r.len) continue;
          const w = r.w * (1 - 0.55 * clamp(d / r.len));
          const dx = (s - r.s0 - (noise(h / 9, k, 41) - 0.5) * 3) / w;
          field = Math.max(field, Math.exp(-dx * dx) * 0.7 * smooth(-3, 3, d) * (1 - clamp(d / r.len)));
        }
        c = rust(c, field, u, v, x, y);

        // folds: a lit crest and a shaded crease
        let rim = 0;
        const fold = (d, lit) => Math.exp(-d * d) * lit;
        const gloss = fold((h - 6.6) / 0.9, -0.3) + fold((h - 1.8) / 1.3, 0.22) + fold((H - h - 6.6) / 0.9, -0.28) + fold((H - h - 1.6) / 1.3, 0.24)
          + fold((side - 1) / 0.9, 0.2);
        // lapped seam down the front right corner
        if (k === 1) {
          const d = s + half - 6;
          rim = fold(d / 0.8, -0.34) + fold((d + 1.6) / 0.9, 0.14);
          heights[y * SIZE + x] += 0.7 * (1 - smooth(-0.5, 0.8, d));
        }
        let g = 1 + gloss + rim;
        g *= 1 - t.shade * 0.38;
        c = [c[0] * g, c[1] * g, c[2] * g];
        // cutting edges kept a bit bright where the rust has not taken them
        const bright = t.lip * (0.4 + 0.45 * smooth(0.35, 0.7, noise(u / 3, v / 3, 81)));
        c = mix(c, [186, 182, 168], bright * 0.85);
        heights[y * SIZE + x] += t.height
          + 1.1 * (1 - smooth(4.5, 7, h)) + 1.1 * (1 - smooth(4.5, 7, H - h));
        put(x, y, t.cut ? [40, 30, 24] : c, t.cut ? 0 : 255);
      }
    }
  });

  // strap: u across 16 mm, v along its length from the wall fixing to the grip
  for (let y = 412; y < SIZE; y++) for (let x = 0; x < 72; x++) {
    const a = clamp((x - 4) / 64), b = clamp((y - 416) / 92);
    const s = (a - 0.5) * 16, along = (1 - b) * 62;
    let c = tin(s + 900, along, x, y, 11);
    const side = 8 - Math.abs(s);
    const n = fbm(s / 6 + 30, along / 9, 25);
    c = rust(c, Math.max((1 - smooth(0.3, 2 + 4.5 * n, side)) * 0.9, (1 - smooth(0, 4 + 8 * n, along)) * 0.85), s + 900, along, x, y);
    let g = 1 + Math.exp(-(((side - 0.9) / 0.6) ** 2)) * 0.22 - Math.exp(-(((side - 2.4) / 0.6) ** 2)) * 0.16;
    for (const at of [6, 16]) {
      const dy = along - at, d = Math.hypot(s, dy);
      if (d < 3.4) g *= d < 2.3 ? 1.04 + 0.28 * (dy / 2.3) : 0.68;
    }
    put(x, y, [c[0] * g, c[1] * g, c[2] * g]);
  }

  // grip: faded green paint on turned wood, u along, v around
  const green = (x, y, a, b) => {
    const grain = fbm(a / 16, b / 2.4, 91) - 0.5;
    const k = 1 + grain * 0.34 + (noise(x / 1.6, y / 1.6, 93) - 0.5) * 0.08 + (fbm(a / 18, b / 22, 95) - 0.5) * 0.25;
    const fade = smooth(0.4, 0.72, fbm(a / 15, b / 15, 97));
    const c = mix([78, 102, 76], [116, 128, 101], fade);
    return [c[0] * k, c[1] * k, c[2] * k];
  };
  for (let y = 412; y < SIZE; y++) for (let x = 84; x < 404; x++) {
    const a = ((x - 88) / 312) * 50, b = ((y - 416) / 92) * 70;
    let c = green(x, y, a, b);
    // two turned grooves near the ends
    let g = 1;
    for (const at of [5, 45]) g += -Math.exp(-(((a - at) / 0.7) ** 2)) * 0.3 + Math.exp(-(((a - at - 1.3) / 0.7) ** 2)) * 0.13;
    put(x, y, [c[0] * g, c[1] * g, c[2] * g]);
    heights[y * SIZE + x] = -0.5 * (Math.exp(-(((a - 5) / 0.8) ** 2)) + Math.exp(-(((a - 45) / 0.8) ** 2)));
  }
  // grip ends, with the washer the strap goes through
  for (let y = 412; y < SIZE; y++) for (let x = 416; x < SIZE; x++) {
    const a = ((x - 462) / 44) * 9.5, b = ((y - 462) / 44) * 9.5, d = Math.hypot(a, b);
    let c = green(x, y, a + 60, b);
    if (d > 7.6) c = [c[0] * 1.08, c[1] * 1.08, c[2] * 1.08];
    if (d < 6.2) {
      c = rust(tin(a + 700, b, x, y, 11), 0.35 + smooth(3.5, 6.2, d) * 0.35, a + 700, b, x, y);
      const g = d > 5.2 ? 0.75 : 1 - (b / 6) * 0.18;
      c = [c[0] * g, c[1] * g, c[2] * g];
    }
    put(x, y, c);
  }

  // normal map from the heights
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const at = (i, j) => heights[clamp(j, 0, SIZE - 1) * SIZE + clamp(i, 0, SIZE - 1)];
    let nx = -(at(x + 1, y) - at(x - 1, y)) / 2 * SX * 0.7;
    let ny = (at(x, y + 1) - at(x, y - 1)) / 2 * SY * 0.7;
    const l = Math.hypot(nx, ny, 1), i = (y * SIZE + x) * 4;
    ni.data[i] = 128 + 127 * nx / l; ni.data[i + 1] = 128 + 127 * ny / l; ni.data[i + 2] = 128 + 127 / l; ni.data[i + 3] = 255;
  }
  cg.putImageData(ci, 0, 0); ng.putImageData(ni, 0, 0);
  const map = new THREE.CanvasTexture(col); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(nor); normalMap.anisotropy = 8;
  return { map, normalMap };
}

// ---------- geometry ----------
function builder() {
  const pos = [], uv = [], nor = [];
  return {
    pos, uv, nor,
    // corners are {p:[x,y,z], t:[px,py], n?:[x,y,z]}; hard edged unless normals are given
    tri(a, b, c) {
      const u = new THREE.Vector3(...b.p).sub(new THREE.Vector3(...a.p));
      const v = new THREE.Vector3(...c.p).sub(new THREE.Vector3(...a.p));
      const n = u.cross(v).normalize();
      for (const q of [a, b, c]) {
        pos.push(...q.p); uv.push(q.t[0] / SIZE, 1 - q.t[1] / SIZE);
        nor.push(...(q.n || [n.x, n.y, n.z]));
      }
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      return g;
    },
  };
}
// stitch two upright columns of points (left, then right, seen from outside)
function zip(b, L, R) {
  let i = 0, j = 0;
  while (i < L.length - 1 || j < R.length - 1) {
    const takeLeft = j === R.length - 1 || (i < L.length - 1 && L[i + 1].h <= R[j + 1].h);
    if (takeLeft) { b.tri(L[i], R[j], L[i + 1]); i++; }
    else { b.tri(L[i], R[j], R[j + 1]); j++; }
  }
}

function body() {
  const b = builder();
  const PLAIN = [0, 6, 182, H], DENT = [0, 6, 55, 103, 154, 182, H];   // flat again by 154, under the strap's fixing
  const flare = (h) => (h === 0 ? 2 : h === H ? 1.6 : 0);
  const column = (f, k, frac, rows, moves = {}) => rows.map((h) => {
    const half = f.half(h), d = flare(h);
    const s = frac * (half + (Math.abs(frac) === 1 ? d : 0));
    const off = f.off(h) + d;
    const n = f.n, r = [n[2], 0, -n[0]];
    const p = [n[0] * off + r[0] * s, h, n[2] * off + r[2] * s];
    const m = moves[h];
    if (m) { p[0] += m[0]; p[2] += m[2]; p[1] += m[1]; }
    return { p, h, t: [f.cx + frac * half * SX, PANEL_BOT - h * SY] };
  });
  // the hit on the right side, and the split at the front right seam
  const CORNER = { 103: [-8, 0, -1] };
  const FRONT_FR = { ...CORNER, 0: [-4.5, 0, 2.5], 6: [-3.2, 0, 1.8] };
  const SIDE_FR = { ...CORNER, 0: [5.5, 0, -3.5], 6: [4.2, 0, -2.8] };

  zip(b, column(FACES[0], 0, -1, PLAIN), column(FACES[0], 0, 1, DENT, FRONT_FR));
  const right = [
    column(FACES[1], 1, -1, DENT, SIDE_FR),
    column(FACES[1], 1, -0.3, DENT, { 0: [2.5, 0, 0], 6: [1.8, 0, 0], 55: [-3, 0, 0], 103: [-14, -2, 0] }),
    column(FACES[1], 1, 0.4, DENT, { 55: [-1, 0, 0], 103: [-7, 0, 0] }),
    column(FACES[1], 1, 1, PLAIN),
  ];
  for (let i = 0; i < 3; i++) zip(b, right[i], right[i + 1]);
  zip(b, column(FACES[2], 2, -1, PLAIN), column(FACES[2], 2, 1, PLAIN));
  zip(b, column(FACES[3], 3, -1, PLAIN), column(FACES[3], 3, 1, PLAIN));
  return b.geometry();
}

function handle() {
  const strap = builder();
  const wall = (h) => lerp(HALF_X[0], HALF_X[1], h / H);
  // strap profile (x, y), from the riveted end on the wall up into the grip
  const P = [[wall(164) + 0.9, 164], [wall(H) + 2.5, H + 0.5], [34.5, 207], [29, 217], [21, 219]];
  const len = P.map((p, i) => (i ? Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0));
  const run = len.reduce((acc, l) => (acc.push((acc.at(-1) || 0) + l), acc), []);
  for (const side of [1, -1]) {
    const v = P.map((p, i) => {
      const t = 508 - (run[i] / 62) * 92;
      return [{ p: [side * p[0], p[1], side * 8], t: [4, t] }, { p: [side * p[0], p[1], -side * 8], t: [68, t] }];
    });
    for (let i = 0; i < P.length - 1; i++) {
      strap.tri(v[i][0], v[i][1], v[i + 1][1]);
      strap.tri(v[i][0], v[i + 1][1], v[i + 1][0]);
    }
  }
  const grip = builder();
  const N = 10, Y = 219, X = [-25, 0, 25], R = [9, 11.2, 9];
  const ring = (i, j) => {
    const a = (j / N) * Math.PI * 2 + Math.PI / 2;
    const slope = i === 0 ? -0.14 : i === 2 ? 0.14 : 0;
    const n = new THREE.Vector3(slope, Math.sin(a), Math.cos(a)).normalize();
    return { p: [X[i], Y + Math.sin(a) * R[i], Math.cos(a) * R[i]], n: n.toArray(), t: [88 + (X[i] + 25) / 50 * 312, 416 + (j / N) * 92] };
  };
  for (let i = 0; i < 2; i++) for (let j = 0; j < N; j++) {
    const a = ring(i, j), b = ring(i + 1, j), c = ring(i + 1, j + 1), d = ring(i, j + 1);
    grip.tri(a, c, d); grip.tri(a, b, c);
  }
  for (const i of [0, 2]) {
    const cap = [...Array(N).keys()].map((j) => {
      const q = ring(i, j), a = (j / N) * Math.PI * 2 + Math.PI / 2;
      return { p: q.p, t: [462 + Math.cos(a) * 44, 462 - Math.sin(a) * 44] };
    });
    for (let j = 1; j < N - 1; j++) {
      if (i === 2) grip.tri(cap[0], cap[j + 1], cap[j]);
      else grip.tri(cap[0], cap[j], cap[j + 1]);
    }
  }
  const g = builder();
  for (const part of [strap, grip]) { g.pos.push(...part.pos); g.uv.push(...part.uv); g.nor.push(...part.nor); }
  const geo = g.geometry();
  geo.addGroup(0, strap.pos.length / 3, 0);
  geo.addGroup(strap.pos.length / 3, grip.pos.length / 3, 1);
  return geo;
}

export default function make() {
  const { map, normalMap } = paint();
  const tinMat = new THREE.MeshStandardMaterial({ map, normalMap, metalness: 0.42, roughness: 0.52, side: THREE.DoubleSide, alphaTest: 0.5 });
  tinMat.name = "tinplate";
  const woodMat = new THREE.MeshStandardMaterial({ map, normalMap, metalness: 0, roughness: 0.68 });
  woodMat.name = "painted wood";
  const group = new THREE.Group();
  group.name = "grater";
  const b = new THREE.Mesh(body().scale(0.001, 0.001, 0.001), tinMat); b.name = "body";
  const h = new THREE.Mesh(handle().scale(0.001, 0.001, 0.001), [tinMat, woodMat]); h.name = "handle";
  group.add(b, h);
  return group;
}
