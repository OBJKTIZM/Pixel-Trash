import * as THREE from "three";

// Dustpan: enamelled sheet steel, 230 x 330 x 70 mm. Front (the lip) faces +Z.
// Everything below is laid out in millimetres and scaled to metres at the end.

const TEX = 512;
const BACK_Z = -40, FRONT_Z = 165, WALL_H = 60, LEAN = 5, FLARE = 4;
const FLOOR_Y = 1.5;   // the sheet rides on the turned-down edge of its lip

// atlas regions: pixel origin and pixels per millimetre
const FLOOR = { px: 0, py: 0, s: 1.32, x0: -125, z0: -45 };
const HANDLE = { px: 356, py: 4, s: 2.3, w: 128 };
const SIDE_L = { px: 2, py: 300, s: 1.19, z0: -46 };
const SIDE_R = { px: 260, py: 300, s: 1.19, z0: -46 };
const BACK = { px: 2, py: 402, s: 1.25, x0: -118 };
const Y_TOP = 64;

const uvPx = (px, py) => [px / TEX, 1 - py / TEX];
const uvFloor = (x, z) => uvPx(FLOOR.px + (x - FLOOR.x0) * FLOOR.s, FLOOR.py + (z - FLOOR.z0) * FLOOR.s);
const uvSide = (R, z, y) => uvPx(R.px + (z - R.z0) * R.s, R.py + (Y_TOP - y) * R.s);
const uvBack = (x, y) => uvPx(BACK.px + (x - BACK.x0) * BACK.s, BACK.py + (Y_TOP - y) * BACK.s);

// ---------------------------------------------------------------- texture

function hash(x, y, s) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, s) {
  const ix = Math.floor(x), iy = Math.floor(y);
  let fx = x - ix, fy = y - iy;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy, s), b = hash(ix + 1, iy, s), c = hash(ix, iy + 1, s), d = hash(ix + 1, iy + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const fbm = (x, y, s) => noise(x, y, s) * 0.55 + noise(x * 2.3, y * 2.3, s + 1) * 0.3 + noise(x * 5.1, y * 5.1, s + 2) * 0.15;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];
const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

const GREEN = [91, 109, 86];
const STEEL = [121, 113, 101];
const RUST = [106, 75, 55];
const RUST_DARK = [86, 61, 47];
const RUST_PALE = [127, 98, 73];
const DUST = [125, 113, 93];

// colour of the sheet at a point of the pan (mm)
function paintAt(x, y, z) {
  const u = x + y * 0.6, v = z - y * 0.8;               // noise coordinates
  // old enamel: slow unevenness and fine grain
  let c = shade(GREEN, 1 + (fbm(u / 38, v / 38, 3) - 0.5) * 0.17);
  c = mix(c, [118, 123, 102], smooth(0.45, 0.85, fbm(u / 60, v / 60, 9)) * 0.28);

  // the front lip: enamel gone, bare steel, then rust along the edge
  const d = FRONT_Z - z + y * 0.9;                      // mm in from the lip
  const mid = Math.exp(-Math.pow((x - 4) / 62, 2));    // swept hardest left of centre
  const ragged = (fbm(x / 17, z / 17, 21) - 0.5) * 26 + (noise(x / 3.6, z / 3.6, 22) - 0.5) * 4.5;
  const bare = 19 + 21 * mid + ragged * 1.1;
  const inSteel = smooth(3, -3, d - bare);
  // thin, stained enamel just behind the break
  c = mix(c, [112, 100, 76], smooth(16, 0, d - bare) * (1 - inSteel) * fbm(x / 8, z / 14, 25) * 0.8);
  // the broken edge of the enamel: a soft shadow, uneven
  c = shade(c, 1 - 0.09 * smooth(4.5, 0.5, Math.abs(d - bare - 1)) * smooth(0.25, 0.7, noise(x / 9, z / 9, 26)));
  if (inSteel > 0) {
    let m = shade(STEEL, 1 + (fbm(x / 9, z / 30, 31) - 0.5) * 0.3);
    m = mix(m, RUST_PALE, smooth(0.32, 0.72, fbm(x / 12, z / 20, 33)) * 0.8);
    c = mix(c, m, inSteel);
  }
  // one continuous ragged band of rust on the edge, with soft tongues running back
  const band = 8 + 9 * mid + (fbm(x / 11, z / 11, 41) - 0.5) * 17 + (noise(x / 2.6, z / 2.6, 42) - 0.5) * 6;
  const tongue = smooth(0.5, 0.85, fbm(x / 12, z / 42, 43)) * 15;
  const inRust = smooth(4, -4, d - band - tongue);
  if (inRust > 0) {
    let r = mix(RUST, RUST_DARK, smooth(0.42, 0.72, fbm(x / 7, z / 7, 45)));
    r = mix(r, RUST_PALE, smooth(0.5, 0.8, fbm(x / 5, z / 5, 47)) * 0.7);
    r = shade(r, 1 + (noise(x / 1.5, z / 1.5, 49) - 0.5) * 0.18);
    c = mix(c, r, inRust * (d < band ? 1 : 0.78));
  }

  // dust packed into the back left corner, banked only a little way up the walls
  const dx = x + 108, dz = z - BACK_Z;
  const p = x + y * 0.7, q = z - y * 0.9;
  const dd = Math.hypot(dx * 0.82, dz * 0.92) + y * 2.1
    + (fbm(p / 15, q / 15, 51) - 0.5) * 30 + (noise(p / 3, q / 3, 52) - 0.5) * 9;
  // thinner trail packed along the back fold
  const trail = smooth(13, 2, dz + y * 1.8 + (fbm(p / 12, q / 9, 53) - 0.5) * 14) * smooth(45, -55, x);
  const dust = Math.max(smooth(83, 57, dd), trail * 0.85);
  if (dust > 0) {
    let t = shade(DUST, 1 + (fbm(p / 9, q / 9, 55) - 0.5) * 0.36);
    t = mix(t, [92, 82, 68], smooth(0.5, 0.8, fbm(p / 4.5, q / 4.5, 57)) * 0.75);
    t = mix(t, [160, 150, 130], smooth(0.62, 0.85, noise(p / 2.2, q / 2.2, 59)) * 0.45);
    c = mix(c, t, dust);
  }
  return c;
}

function paintTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d");
  const img = g.createImageData(TEX, TEX);
  const set = (px, py, c, a = 255) => {
    if (px < 0 || py < 0 || px >= TEX || py >= TEX) return;
    const grain = 1 + (noise(px / 1.6, py / 1.6, 71) - 0.5) * 0.11 + (hash(px, py, 73) - 0.5) * 0.045;
    const i = (py * TEX + px) * 4;
    img.data[i] = c[0] * grain; img.data[i + 1] = c[1] * grain; img.data[i + 2] = c[2] * grain; img.data[i + 3] = a;
  };
  for (let py = 0; py < TEX; py++) for (let px = 0; px < TEX; px++) set(px, py, GREEN);

  const sideX = (z) => 108 + 7 * clamp((z + 28) / 193);
  // floor
  for (let py = 0; py < 292; py++) for (let px = 0; px < 334; px++) {
    const x = (px + 0.5 - FLOOR.px) / FLOOR.s + FLOOR.x0;
    const z = (py + 0.5 - FLOOR.py) / FLOOR.s + FLOOR.z0;
    let c = paintAt(x, 0, z);
    const toWall = Math.min(z - BACK_Z, sideX(z) - Math.abs(x));
    c = shade(c, 1 - 0.14 * smooth(9, 0, toWall) * smooth(165, 120, z));
    // folded hem of the lip: a soft dark crease with a light edge in front of it
    const d = FRONT_Z - z + (noise(x / 40, 0, 81) - 0.5) * 0.8;
    c = shade(c, 1 - 0.24 * smooth(2.1, 0.3, Math.abs(d - 9.5)) + 0.2 * smooth(2.1, 0.3, Math.abs(d - 6.5)));
    // the kink where the corner was forced up: a worn ridge, fading at both ends
    const ax = -112.4, az = 88, ex = 78.4, ez = 77;
    const k = ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez);
    if (k > 0 && k < 1) {
      const off = ((x - ax) * ez - (z - az) * ex) / Math.hypot(ex, ez);   // + towards the pan
      const f = smooth(0, 0.15, k) * smooth(1, 0.8, k);
      c = shade(c, 1 + f * (0.17 * smooth(3.5, 0, Math.abs(off + 1.5)) - 0.15 * smooth(4, 0, Math.abs(off - 3))));
    }
    set(px, py, c);
  }
  // side walls
  const top = (z) => z < -28 ? 60 : z < 30 ? 60 - 18 * (z + 28) / 58 : 42 * clamp((165 - z) / 135);
  for (const [R, sign] of [[SIDE_L, -1], [SIDE_R, 1]]) {
    for (let py = R.py - 6; py < R.py + 84; py++) for (let px = R.px - 2; px < R.px + 254; px++) {
      const z = (px + 0.5 - R.px) / R.s + R.z0;
      const y = Y_TOP - (py + 0.5 - R.py) / R.s;
      let c = paintAt(sign * sideX(z), Math.max(0, y), z);
      const under = top(z) - y;
      c = shade(c, 1 - 0.13 * smooth(8, 0, y) * smooth(165, 120, z)
        - 0.15 * smooth(2, 0.2, Math.abs(under - 5.5)) + 0.14 * smooth(2.6, 0, Math.abs(under - 1.2)));
      set(px, py, c);
    }
  }
  // back wall, with the two rivets that hold the handle
  for (let py = BACK.py - 6; py < BACK.py + 90; py++) for (let px = 0; px < 300; px++) {
    const x = (px + 0.5 - BACK.px) / BACK.s + BACK.x0;
    const y = Y_TOP - (py + 0.5 - BACK.py) / BACK.s;
    let c = paintAt(x, Math.max(0, y), BACK_Z);
    const under = WALL_H - y;
    c = shade(c, 1 - 0.13 * smooth(8, 0, y)
      - 0.15 * smooth(2, 0.2, Math.abs(under - 5.5)) + 0.14 * smooth(2.6, 0, Math.abs(under - 1.2)));
    for (const rx of [-35, 35]) {
      const r = Math.hypot(x - rx, y - 45);
      if (r < 7) {
        const lit = clamp((y - 45) / 4.5, -1, 1);
        if (r < 4.6) c = shade(c, 1.05 + 0.3 * lit);
        else c = shade(c, 1 - 0.3 * smooth(7, 4.6, r) * (0.7 - 0.3 * lit));
      }
    }
    set(px, py, c);
  }
  // handle: plain enamel, the two edges rolled, a punched hanging hole
  const H = HANDLE;
  for (let py = 0; py < 296; py++) for (let px = H.px - 6; px < H.px + H.w + 6; px++) {
    const along = (py + 0.5 - H.py) / H.s;               // mm back from the wall
    const across = (px + 0.5 - H.px) / H.w;              // 0..1 round the arc
    const u = (px - H.px) / H.s;
    let c = shade(GREEN, 1 + (fbm(u / 30, along / 30, 4) - 0.5) * 0.17);
    c = mix(c, [118, 123, 102], smooth(0.45, 0.85, fbm(u / 40, along / 40, 10)) * 0.28);
    const e = Math.min(across, 1 - across) * H.w / H.s;  // mm from a lower edge
    c = shade(c, 1 + 0.15 * smooth(2.6, 0, e) - 0.14 * smooth(1.8, 0.2, Math.abs(e - 4)));
    // a pressed stiffening line along each flank
    const along01 = smooth(12, 20, along) * smooth(92, 84, along);
    c = shade(c, 1 + along01 * (0.13 * smooth(2.2, 0, Math.abs(e - 13)) - 0.15 * smooth(2.2, 0, Math.abs(e - 15.5))));
    const hx = (across - 0.5) * H.w / H.s, hz = along - 100;
    const r = Math.hypot(hx, hz);
    let a = 255;
    if (r < 7.8) a = 0;
    else if (r < 12.5) {
      const k = smooth(12.5, 8.6, r);
      c = shade(c, 1 + k * (hz / r) * 0.28 - 0.12 * smooth(9.8, 7.8, r));
    }
    set(px, py, c, a);
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------------------------------------------------------------- geometry

function builder() {
  const pos = [], nor = [], uv = [];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  // a vertex is { p, t, n? }; `face` is roughly where the front side looks
  function tri(a, b, c, face) {
    let n = cross(sub(b.p, a.p), sub(c.p, a.p));
    if (Math.hypot(...n) < 1e-6) return;
    if (n[0] * face[0] + n[1] * face[1] + n[2] * face[2] < 0) { [b, c] = [c, b]; n = [-n[0], -n[1], -n[2]]; }
    n = unit(n);
    for (const v of [a, b, c]) {
      pos.push(v.p[0] / 1000, v.p[1] / 1000, v.p[2] / 1000);
      nor.push(...(v.n ? unit(v.n) : n));
      uv.push(...v.t);
    }
  }
  const quad = (a, b, c, d, face) => { tri(a, b, c, face); tri(a, c, d, face); };
  function geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return g;
  }
  return { tri, quad, geometry, unit, sub, cross };
}

export default function make() {
  const B = builder();
  const UP = [0, 1, 0];

  // ---- floor, with the front left corner bent up along one crease
  const fl = (x, z, y = FLOOR_Y) => ({ p: [x, y, z], t: uvFloor(x, z) });
  const BL1 = fl(-108, -28), BL2 = fl(-96, -40), BR2 = fl(96, -40), BR1 = fl(108, -28);
  const LK = fl(-110.1, 30), RK = fl(110.1, 30);
  const S = fl(-112.4, 88), F = fl(-34, 165), FR = fl(115, 165);
  // the loose corner: swung up about the crease, texture stays as laid flat
  const K = { p: [-101.5, 43, 151.5], t: uvFloor(-115, 165) };
  B.tri(BL2, BR2, BR1, UP); B.tri(BL2, BR1, BL1, UP);
  B.tri(BL1, BR1, RK, UP); B.tri(BL1, RK, LK, UP);
  B.tri(LK, RK, S, UP); B.tri(RK, F, S, UP); B.tri(RK, FR, F, UP);
  B.tri(S, F, K, UP);
  // the folded lip: the front edge turned down to the ground
  const foot = (v) => ({ p: [v.p[0], 0, v.p[2] + 1], t: uvFloor(v.p[0], FRONT_Z + 1.5) });
  B.quad(F, FR, foot(FR), foot(F), [0, 0.5, 1]);

  // ---- walls
  const NL = [1, 0.07, 0], NR = [-1, 0.07, 0], NB = [0, 0.08, 1];
  // walls run down past the sheet to the ground, so no light shows under them
  const low = (v) => [v.p[0], 0, v.p[2]];
  const side = (R, v, n) => { const p = v.base ? low(v) : v.p; return { p, t: uvSide(R, p[2], p[1]), n }; };
  const back = (v, n) => { const p = v.base ? low(v) : v.p; return { p, t: uvBack(p[0], p[1]), n }; };
  for (const v of [BL1, BL2, BR2, BR1, LK, RK, S, FR]) v.base = true;
  const T = (x, y, z) => ({ p: [x, y, z] });
  const BL1T = T(-112, 60, -28.6), BL2T = T(-96.6, 60, -45), BR2T = T(96.6, 60, -45), BR1T = T(112, 60, -28.6);
  const LKT = T(-112.9, 42, 30), RKT = T(112.9, 42, 30), ST = T(-114, 24, 88);

  B.quad(side(SIDE_R, BR1, NR), side(SIDE_R, RK, NR), side(SIDE_R, RKT, NR), side(SIDE_R, BR1T, NR), NR);
  B.tri(side(SIDE_R, RK, NR), side(SIDE_R, FR, NR), side(SIDE_R, RKT, NR), NR);
  B.quad(side(SIDE_L, BL1, NL), side(SIDE_L, LK, NL), side(SIDE_L, LKT, NL), side(SIDE_L, BL1T, NL), NL);
  B.quad(side(SIDE_L, LK, NL), side(SIDE_L, S, NL), side(SIDE_L, ST, NL), side(SIDE_L, LKT, NL), NL);
  // end of the left wall rides up with the bent corner
  B.tri({ p: low(S), t: uvSide(SIDE_L, 88, 0) }, { p: K.p, t: uvSide(SIDE_L, 163, 0) }, { p: ST.p, t: uvSide(SIDE_L, 88, 24) }, NL);
  B.quad(back(BL2, NB), back(BR2, NB), back(BR2T, NB), back(BL2T, NB), NB);
  // rounded back corners
  B.quad(back(BL1, NL), back(BL2, NB), back(BL2T, NB), back(BL1T, NL), [1, 0, 1]);
  B.quad(back(BR2, NB), back(BR1, NR), back(BR1T, NR), back(BR2T, NB), [-1, 0, 1]);

  // ---- folded rim round the three raised sides
  const hem = (top, ox, oz, drop, uvf) => ({
    a: { p: top.p, t: uvf(top.p[0], top.p[1], top.p[2]) },
    b: { p: [top.p[0] + ox, top.p[1] - drop, top.p[2] + oz], t: uvf(top.p[0], top.p[1] - Math.max(drop, 0.5) - 0.8, top.p[2]) },
  });
  const uL = (x, y, z) => uvSide(SIDE_L, z, y), uR = (x, y, z) => uvSide(SIDE_R, z, y), uB = (x, y) => uvBack(x, y);
  const strip = (i, j) => {
    const face = [(i.b.p[0] + j.b.p[0]) * 0.004, 1, i.b.p[2] < -40 && j.b.p[2] < -40 ? -1 : 0];
    B.tri(i.a, i.b, j.b, face); B.tri(i.a, j.b, j.a, face);
  };
  const rimFR = hem({ p: FR.p }, 0, 0, 0, uR);       // the rim dies out at the lip
  const rimK = hem({ p: K.p }, 0, 0, 0, (x, y, z) => uvSide(SIDE_L, 163, 1));
  strip(rimK, hem(ST, -3.6, 0, 3, uL));
  strip(hem(ST, -3.6, 0, 3, uL), hem(LKT, -4.2, 0, 3.6, uL));
  strip(hem(LKT, -4.2, 0, 3.6, uL), hem(BL1T, -4.2, -1.4, 4, uL));
  strip(hem(BL1T, -4.2, -1.4, 4, uB), hem(BL2T, -1.6, -4.2, 4, uB));
  strip(hem(BL2T, -1.6, -4.2, 4, uB), hem(BR2T, 1.6, -4.2, 4, uB));
  strip(hem(BR2T, 1.6, -4.2, 4, uB), hem(BR1T, 4.2, -1.4, 4, uB));
  strip(hem(BR1T, 4.2, -1.4, 4, uR), hem(RKT, 4.2, 0, 3.6, uR));
  strip(hem(RKT, 4.2, 0, 3.6, uR), rimFR);

  // ---- the packed dust: a low drift in the corner, edges lying in the paint
  const dv = (x, y, z, n) => ({ p: [x, y, z], t: uvFloor(x, z), n });
  const lw = (z, y) => -(108 + 2.1 * (z + 28) / 58 + FLARE * y / WALL_H) + 0.8;   // on the left wall
  const bw = (y) => BACK_Z - LEAN * y / WALL_H + 0.8;                             // on the back wall
  const P = dv(-89, 10, -19, [0.15, 1, 0.15]);
  const rim = [
    dv(-42, 1.9, bw(2), [0, 1, 0.1]),
    dv(-70, 11, bw(11), [0, 0.8, 0.6]),
    dv(-96.4, 21, bw(21), [0.2, 0.7, 0.7]),
    dv(lw(-28, 21), 21, -28.4, [0.7, 0.7, 0.2]),
    dv(lw(-4, 10), 10, -4, [0.6, 0.8, 0]),
    dv(lw(33, 2), 2, 33, [0.1, 1, 0]),
    dv(-86, 1.9, 19, UP),
    dv(-66, 1.9, -10, UP),
  ];
  for (let i = 0; i < rim.length; i++) B.tri(P, rim[i], rim[(i + 1) % rim.length], UP);

  // ---- the hollow half-round handle
  const stations = [
    // z, half width, height of the edges, rise of the arc, end lean of the normal
    { z: null, w: 29, y: 41, h: 19, nz: 0 },          // flared root on the back wall
    { z: -64, w: 18.5, y: 46.5, h: 15.5, nz: 0 },
    { z: -147, w: 21, y: 55, h: 15, nz: 0 },
    { z: -159.5, w: 16.5, y: 55.5, h: 12.5, nz: -0.45 },
    { z: -165, w: 8, y: 56, h: 8, nz: -1.3 },
  ];
  const ARC = 4;
  const hv = (s, i) => {
    const a = Math.PI * i / ARC, c = Math.cos(a), sn = Math.sin(a);
    const x = -c * s.w, y = s.y + sn * s.h;
    const z = s.z === null ? BACK_Z - LEAN * y / WALL_H : s.z;
    const along = -(z - (BACK_Z - 4));
    const n = [-c / s.w, sn / s.h, 0];
    const l = Math.hypot(n[0], n[1]);
    return {
      p: [x, y, z],
      t: uvPx(HANDLE.px + HANDLE.w * i / ARC, HANDLE.py + along * HANDLE.s),
      n: [n[0] / l, n[1] / l, s.nz],
    };
  };
  for (let k = 0; k < stations.length - 1; k++) {
    for (let i = 0; i < ARC; i++) {
      const a = Math.PI * (i + 0.5) / ARC;
      B.quad(hv(stations[k], i), hv(stations[k], i + 1), hv(stations[k + 1], i + 1), hv(stations[k + 1], i),
        [-Math.cos(a), Math.sin(a), 0]);
    }
  }
  // pinched end
  const end = stations[stations.length - 1];
  const cap = [...Array(ARC + 1).keys()].map((i) => {
    const v = hv(end, i);
    return { p: v.p, t: uvPx(HANDLE.px + 20 + i * 20, HANDLE.py + 274 - Math.sin(Math.PI * i / ARC) * 10), n: null };
  });
  for (let i = 1; i < ARC; i++) B.tri(cap[0], cap[i], cap[i + 1], [0, 0, -1]);

  const material = new THREE.MeshStandardMaterial({
    map: paintTexture(), roughness: 0.56, metalness: 0.18, side: THREE.DoubleSide, alphaTest: 0.5,
  });
  const mesh = new THREE.Mesh(B.geometry(), material);
  mesh.name = "dustpan";
  mesh.castShadow = mesh.receiveShadow = true;
  const group = new THREE.Group();
  group.name = "dustpan";
  group.add(mesh);
  return group;
}
