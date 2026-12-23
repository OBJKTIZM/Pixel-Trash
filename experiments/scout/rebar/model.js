import * as THREE from "three";

// A bent length of 16 mm rebar: one strong bend, one slight one, old concrete
// still on it. One mesh, one colour map and one normal map, both drawn here.

const R = 0.008;                 // bar radius
const SIDES = 6;
const SIZE = 1024;
const PPM = 1900;                // texels per metre along the bar
const STRIP = 200, PAD = 8;      // one strip of bar texture, and its bleed
const LUMP = { x: 0, y: 600, w: 640, h: 424 };
const CAPS = [{ x: 720, y: 680 }, { x: 880, y: 680 }];
const CAPR = 56;

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// value noise in 3D, 0..1
function hash(x, y, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = t => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v),
           L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
const fbm = (x, y, z) => noise(x, y, z) * 0.6 + noise(x * 2.3 + 7, y * 2.3, z * 2.3) * 0.28 + noise(x * 5.1, y * 5.1 + 3, z * 5.1) * 0.12;
const mix = (c, d, t) => { c[0] += (d[0] - c[0]) * t; c[1] += (d[1] - c[1]) * t; c[2] += (d[2] - c[2]) * t; };

// ---------------------------------------------------------------- the path

function path() {
  const A = V(-0.553, 0.030, -0.012), K = V(-0.170, 0.010, 0.050);
  const E = V(0.322, 0.192, 0.000), B = V(0.546, 0.0064, -0.022);
  const d0 = K.clone().sub(A).normalize(), d1 = E.clone().sub(K).normalize(), d2 = B.clone().sub(E).normalize();
  const along = (p, d, t) => p.clone().addScaledVector(d, t);

  const rings = [];
  const ring = (name, p, t, r) => rings.push({ name, p, t: t.clone().normalize(), r });
  ring("A", A, d0, R);
  ring("L0", along(A, d0, 0.062), d0, 0.0095);
  ring("L1", along(A, d0, 0.076), d0, 0);
  ring("L2", along(A, d0, 0.138), d0, 0);
  ring("L3", along(A, d0, 0.156), d0, 0.0115);
  ring("C", along(A, d0, 0.262), d0, 0.0105);
  ring("K", K, d0.clone().add(d1), 0.0104);

  // the strong bend, rounded: three short lengths round a 60 mm radius
  const turn = d1.angleTo(d2), rad = 0.062, T = rad * Math.tan(turn / 2);
  const P0 = along(E, d1, -T);
  const inward = d2.clone().addScaledVector(d1, -d2.dot(d1)).normalize();
  for (let i = 0; i <= 3; i++) {
    const a = turn * i / 3;
    const p = along(along(P0, d1, rad * Math.sin(a)), inward, rad * (1 - Math.cos(a)));
    const t = d1.clone().multiplyScalar(Math.cos(a)).addScaledVector(inward, Math.sin(a));
    ring("E" + i, p, t, [0.0086, 0.0094, 0.0090, 0.0084][i]);
  }
  ring("B", B, d2, R);

  // carry one frame along the bar so the texture does not twist
  let n = V(0, 1, 0), prev = rings[0].t, s = 0;
  rings.forEach((g, i) => {
    n.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(prev, g.t));
    n.addScaledVector(g.t, -n.dot(g.t)).normalize();
    g.n = n.clone(); g.b = g.t.clone().cross(n);
    if (i) s += g.p.distanceTo(rings[i - 1].p);
    g.s = s; prev = g.t;
  });
  return rings;
}

// ---------------------------------------------------------------- the paint

function paint(rings) {
  const by = Object.fromEntries(rings.map(g => [g.name, g]));
  const total = by.B.s;
  const bendS = (by.E1.s + by.E2.s) / 2;

  const col = new Uint8ClampedArray(SIZE * SIZE * 4);
  const hgt = new Float32Array(SIZE * SIZE);        // metres
  const sx = new Float32Array(SIZE * SIZE);         // metres per texel, along
  const sy = new Float32Array(SIZE * SIZE);         // metres per texel, round
  const region = new Int8Array(SIZE * SIZE).fill(-1);
  const put = (x, y, c, h, du, dv, reg) => {
    const i = y * SIZE + x;
    col[i * 4] = c[0]; col[i * 4 + 1] = c[1]; col[i * 4 + 2] = c[2]; col[i * 4 + 3] = 255;
    hgt[i] = h; sx[i] = du; sy[i] = dv; region[i] = reg;
  };

  // --- the bar, in three strips
  const strips = [[0, by.K.s], [by.K.s, by.E3.s], [by.E3.s, total]];
  const perRow = 2 * Math.PI * R / (STRIP - 2 * PAD);
  strips.forEach(([s0], k) => {
    for (let row = 0; row < STRIP; row++) {
      const th = (row - PAD) / (STRIP - 2 * PAD) * Math.PI * 2;
      const cy = Math.cos(th) * R, cz = Math.sin(th) * R;
      for (let x = 0; x < SIZE; x++) {
        const s = s0 + (x - PAD) / PPM;
        const N = (f, o = 0) => noise(s * f + o, cy * f + o, cz * f);
        const F = (f, o = 0) => fbm(s * f + o, cy * f, cz * f + o);
        const grain = noise(x / 1.7, row / 2.6, k * 9) - 0.5;
        const slow = F(16, 3) - 0.5, slow2 = F(38, 11);

        // dark umber to grey-brown steel
        const c = [74, 61, 52];
        mix(c, [89, 80, 72], smooth(0.42, 0.68, slow2));
        mix(c, [68, 49, 38], smooth(0.5, 0.75, F(27, 21)) * 0.8);
        const tone = 1 + slow * 0.22 + grain * 0.09;
        c[0] *= tone; c[1] *= tone; c[2] *= tone;

        // ribs: two slanted sets between two lengthwise ribs
        const turnd = ((th / (Math.PI * 2) - 0.19) % 1 + 1) % 1;       // 0 and 0.5 are the seams
        const half = turnd < 0.5 ? 0 : 1, f = (turnd % 0.5) / 0.5;
        const slant = (half ? -1 : 1) * (f - 0.5) * 0.010 + half * 0.0057;
        const phase = (((s + slant) / 0.0125) % 1 + 1) % 1;            // 12.5 mm pitch
        const d = (phase - 0.5) * 0.0125;                              // metres from the crest
        const fade = smooth(0.0, 0.09, f) * smooth(1.0, 0.91, f);
        const rib = smooth(0.0034, 0.0010, Math.abs(d)) * fade;
        const lenD = Math.min(Math.abs(turnd - 0), Math.abs(turnd - 0.5), Math.abs(turnd - 1)) * Math.PI * 2 * R;
        const spine = smooth(0.0026, 0.0008, lenD);
        const ridge = Math.max(rib, spine);
        const lip = smooth(0.0042, 0.0012, Math.abs(d - 0.0032)) * fade * (1 - ridge);
        const lit = smooth(0.0032, 0.0006, Math.abs(d + 0.0016)) * fade;

        const wornN = smooth(0.38, 0.66, F(45, 40));
        mix(c, [137, 122, 107], Math.max(lit, spine * 0.75) * (0.28 + 0.36 * wornN));
        mix(c, [34, 26, 22], lip * 0.72);
        let h = ridge * 0.0011;

        // heavy flaking rust: round the bend and at the far end
        const ragged = (F(55, 60) - 0.5) * 0.085 + (N(190, 70) - 0.5) * 0.02;
        const rust = Math.max(
          smooth(0.115, 0.055, Math.abs(s - bendS) + ragged),
          smooth(total - 0.150, total - 0.085, s + ragged));
        if (rust > 0) {
          const bed = [88, 55, 37];
          mix(bed, [56, 36, 28], smooth(0.4, 0.62, F(120, 5)));
          mix(c, bed, rust * 0.93);
          const flake = fbm(s * 105 + 4, cy * 150, cz * 150);           // plates about 8 mm
          const up = smooth(0.515, 0.545, flake) * rust;
          const edge = smooth(0.455, 0.505, flake) * (1 - smooth(0.515, 0.545, flake)) * rust;
          const face = [132, 82, 47];
          mix(face, [155, 108, 70], smooth(0.5, 0.7, N(230, 8)));
          mix(face, [96, 64, 48], smooth(0.5, 0.72, N(90, 19)));
          mix(c, face, up * 0.92);
          mix(c, [30, 21, 17], edge * 0.88);
          const g = 1 + grain * 0.22 * rust;
          c[0] *= g; c[1] *= g; c[2] *= g;
          h = h * (1 - 0.6 * rust) + up * 0.0014 + (N(520, 2) - 0.5) * 0.0007 * rust;
        }

        // old concrete: a third of the length, broken away in places
        const rag = (F(60, 80) - 0.5) * 0.075 + (N(260, 90) - 0.5) * 0.012;
        const span = smooth(0.046, 0.062, s + rag * 0.5) * smooth(0.445, 0.385, s + rag * 1.3);
        if (span > 0) {
          const bare = F(48, 100) + (N(230, 101) - 0.5) * 0.16 - Math.cos(th - 2.2) * 0.075;
          const thin = smooth(0.30, 0.42, s);
          const cover = smooth(0.40 + thin * 0.11, 0.44 + thin * 0.11, bare) * smooth(0.15, 0.6, span);
          const shade = smooth(0.32, 0.43, bare) * (1 - cover) * span;
          mix(c, [42, 34, 29], shade * 0.5);
          const cc = [150, 143, 129];
          mix(cc, [176, 171, 158], smooth(0.45, 0.68, F(34, 130)));
          mix(cc, [112, 101, 86], smooth(0.48, 0.72, F(75, 140)));
          mix(cc, [118, 88, 66], smooth(0.52, 0.74, F(52, 145)) * 0.6);
          const pit = smooth(0.68, 0.79, N(330, 150));
          mix(cc, [93, 85, 74], pit * 0.8);
          const g = 1 + grain * 0.13;
          cc[0] *= g; cc[1] *= g; cc[2] *= g;
          mix(c, cc, cover);
          h = h * (1 - cover) + cover * (0.0013 + (F(150, 160) - 0.5) * 0.0016 - pit * 0.0005);
        }
        // a little rust bleeding from under the crust
        const bleed = smooth(0.375, 0.41, s) * smooth(0.50, 0.42, s + (F(80, 170) - 0.5) * 0.08);
        mix(c, [113, 70, 45], bleed * smooth(0.40, 0.65, F(95, 180)) * 0.7);

        put(x, k * STRIP + row, c, h, 1 / PPM, perRow, k);
      }
    }
  });

  // --- the lump: u runs over it from bar to bar, v round it
  const lu = 0.125 / LUMP.w, lv = 0.21 / LUMP.h;
  for (let row = 0; row < LUMP.h; row++) {
    const th = (row - PAD) / (LUMP.h - 2 * PAD) * Math.PI * 2;
    const cy = Math.cos(th) * 0.032, cz = Math.sin(th) * 0.032;
    for (let x = 0; x < LUMP.w; x++) {
      const u = x / LUMP.w;                                            // 0..1 over the lump
      const s = u * 0.125;
      const N = (f, o = 0) => noise(s * f + o, cy * f + o, cz * f);
      const F = (f, o = 0) => fbm(s * f + o, cy * f, cz * f + o);
      const grain = noise(x / 2.2, row / 2.2, 77) - 0.5;
      const c = [144, 137, 123];
      mix(c, [172, 167, 154], smooth(0.44, 0.66, F(40, 200)));
      mix(c, [108, 98, 83], smooth(0.47, 0.70, F(62, 210)));
      let h = (F(120, 220) - 0.5) * 0.0024;

      // the two broken faces show the stones inside
      const wob = (F(70, 230) - 0.5) * 0.10;
      const broken = Math.max(smooth(0.34, 0.28, u + wob), smooth(0.70, 0.76, u + wob));
      const stone = N(95, 240) * 0.75 + N(230, 241) * 0.25;
      const peb = smooth(0.60, 0.65, stone);
      const ring = smooth(0.54, 0.60, stone) * (1 - peb);
      const pc = [112, 98, 83];
      mix(pc, [88, 82, 76], smooth(0.45, 0.6, N(48, 250)));
      mix(pc, [141, 117, 92], smooth(0.55, 0.7, N(60, 260)));
      mix(c, [138, 131, 118], broken * 0.45);
      mix(c, pc, peb * (0.3 + broken * 0.65));
      mix(c, [92, 85, 74], ring * broken * 0.6);
      h += peb * broken * 0.0015;

      const pit = smooth(0.71, 0.81, N(260, 270));
      mix(c, [88, 80, 70], pit * 0.75);
      h -= pit * 0.0009;
      // rust run where the bar goes in, and soil along the underside
      const run = Math.max(smooth(0.30, 0.02, u), smooth(0.80, 0.99, u)) * smooth(0.38, 0.66, F(65, 280));
      mix(c, [121, 80, 52], run * 0.8);
      const under = smooth(-0.1, -0.9, Math.cos(th) + (F(55, 290) - 0.5) * 1.2);
      mix(c, [103, 90, 73], under * 0.6);
      const g = 1 + grain * 0.11;
      c[0] *= g; c[1] *= g; c[2] *= g;
      put(x, LUMP.y + row, c, h, lu, lv, 3);
    }
  }

  // --- the two square-cut ends
  CAPS.forEach((q, k) => {
    for (let y = -CAPR - 8; y <= CAPR + 8; y++) for (let x = -CAPR - 8; x <= CAPR + 8; x++) {
      const r = Math.hypot(x, y) / CAPR;
      const n = fbm(x / 17 + k * 31, y / 17, 5), grain = noise(x / 2, y / 2, k) - 0.5;
      const c = [88, 77, 68];
      mix(c, [116, 108, 100], smooth(0.45, 0.65, n) * (k ? 0.3 : 0.9));      // shear-cut metal
      mix(c, [137, 126, 113], smooth(0.62, 0.90, r + (n - 0.5) * 0.3) * 0.65); // worn rim
      mix(c, [112, 70, 45], smooth(0.50, 0.66, fbm(x / 13, y / 13 + k * 17, 9)) * (k ? 0.9 : 0.45));
      const g = 1 + grain * 0.14;
      c[0] *= g; c[1] *= g; c[2] *= g;
      put(q.x + x, q.y + y, c, (n - 0.5) * 0.0008, R / CAPR, R / CAPR, 4 + k);
    }
  });

  // --- normal map from the heights
  const nor = new Uint8ClampedArray(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const i = y * SIZE + x, o = i * 4, reg = region[i];
    let nx = 0, ny = 0;
    if (reg >= 0) {
      const at = (xx, yy) => (xx >= 0 && xx < SIZE && yy >= 0 && yy < SIZE && region[yy * SIZE + xx] === reg) ? hgt[yy * SIZE + xx] : hgt[i];
      nx = -(at(x + 1, y) - at(x - 1, y)) / (2 * sx[i]);
      ny = (at(x, y + 1) - at(x, y - 1)) / (2 * sy[i]);
    } else {
      col[o] = 80; col[o + 1] = 68; col[o + 2] = 58; col[o + 3] = 255;
    }
    const l = Math.hypot(nx, ny, 1);
    nor[o] = 127.5 + 127.5 * nx / l; nor[o + 1] = 127.5 + 127.5 * ny / l;
    nor[o + 2] = 127.5 + 127.5 / l; nor[o + 3] = 255;
  }

  const texture = (data, srgb) => {
    const cv = document.createElement("canvas");
    cv.width = cv.height = SIZE;
    cv.getContext("2d").putImageData(new ImageData(data, SIZE, SIZE), 0, 0);
    const t = new THREE.CanvasTexture(cv);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  return { map: texture(col, true), normalMap: texture(nor, false), strips };
}

// ---------------------------------------------------------------- the mesh

export default function make() {
  const rings = path();
  const by = Object.fromEntries(rings.map(g => [g.name, g]));
  const { map, normalMap, strips } = paint(rings);

  const theta = j => j / SIDES * Math.PI * 2;
  const radial = (g, a) => g.n.clone().multiplyScalar(Math.cos(a)).addScaledVector(g.b, Math.sin(a));

  // the lump: two ragged rings the bar swells into [angle, radius, shift along]
  const LR = {
    L1: [[ 14, 0.053, 0.010], [58, 0.031, -0.006], [126, 0.037, -0.012], [181, 0.027, 0.006], [230, 0.042, 0.004], [318, 0.027, -0.004]],
    L2: [[-12, 0.033, -0.014], [44, 0.045, 0.004], [132, 0.022, 0.016], [176, 0.027, -0.004], [252, 0.025, -0.008], [290, 0.041, 0.014]],
  };
  // uneven radius and reach where the old concrete still coats the bar (mm)
  const CRUST = {
    L3: [[17, 0], [12, 12], [10, 2], [13, -1], [11, 6], [15, 9]],
    C:  [[13, -9], [10, 6], [9, -4], [11.5, 10], [12.5, -2], [10, 4]],
    K:  [[11.5, 0], [10, 0], [9, 0], [10, 0], [11.2, 0], [10.4, 0]],
  };
  for (const g of rings) {
    g.v = [];
    for (let j = 0; j <= SIDES; j++) {
      const spec = LR[g.name] && LR[g.name][j % SIDES];
      if (spec) {
        const a = spec[0] * Math.PI / 180;
        const p = g.p.clone().addScaledVector(g.t, spec[2]).addScaledVector(radial(g, a), spec[1]);
        if (j % SIDES === 3 || p.y < 0) p.y = 0;      // it sits on its underside
        g.v.push({ p, n: null });
      } else {
        const n = radial(g, theta(j));
        const [r, o] = CRUST[g.name] ? CRUST[g.name][j % SIDES] : [g.r * 1000, 0];
        g.v.push({ p: g.p.clone().addScaledVector(n, r / 1000).addScaledVector(g.t, o / 1000), n });
      }
    }
  }

  const pos = [], nor = [], uv = [];
  const UV = (x, y) => [x / SIZE, 1 - y / SIZE];
  const tri = (a, b, c) => {
    let fn = null;
    if (!a.n || !b.n || !c.n) fn = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p)).normalize();
    for (const q of [a, b, c]) {
      pos.push(q.p.x, q.p.y, q.p.z);
      const n = fn || q.n; nor.push(n.x, n.y, n.z);
      uv.push(...q.uv);
    }
  };

  const lumpParts = ["L0", "L1", "L2", "L3"];
  const lumpU = [0.02, 0.31, 0.73, 0.98];
  for (let i = 0; i < rings.length - 1; i++) {
    const g = rings[i], h = rings[i + 1];
    const li = lumpParts.indexOf(g.name), inLump = li >= 0 && li < 3;
    const k = g.s < by.K.s - 1e-6 ? 0 : g.s < by.E3.s - 1e-6 ? 1 : 2;
    for (let j = 0; j < SIDES; j++) {
      const corner = (ring, m, jj) => {
        const q = ring.v[jj];
        const at = inLump
          ? UV(LUMP.x + lumpU[li + m] * LUMP.w, LUMP.y + PAD + jj / SIDES * (LUMP.h - 2 * PAD))
          : UV(PAD + (ring.s - strips[k][0]) * PPM, k * STRIP + PAD + jj / SIDES * (STRIP - 2 * PAD));
        return { p: q.p, n: inLump ? null : q.n, uv: at };
      };
      const a = corner(g, 0, j), b = corner(g, 0, j + 1), c = corner(h, 1, j + 1), d = corner(h, 1, j);
      // fold lumpy faces the alternating way so they do not read as a turned part
      if (inLump && j % 2) { tri(a, b, d); tri(b, c, d); }
      else { tri(a, b, c); tri(a, c, d); }
    }
  }

  // the cut ends
  [["A", -1], ["B", 1]].forEach(([name, dir], k) => {
    const g = by[name], n = g.t.clone().multiplyScalar(dir);
    const pts = [];
    for (let j = 0; j < SIDES; j++)
      pts.push({ p: g.v[j].p, n, uv: UV(CAPS[k].x + Math.cos(theta(j)) * CAPR, CAPS[k].y + Math.sin(theta(j)) * CAPR) });
    for (let j = 1; j < SIDES - 1; j++) {
      if (dir > 0) tri(pts[0], pts[j], pts[j + 1]);
      else tri(pts[0], pts[j + 1], pts[j]);
    }
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);

  const mat = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.78, metalness: 0.22 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "bar";
  const group = new THREE.Group();
  group.name = "rebar";
  group.add(mesh);
  return group;
}
