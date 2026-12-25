import * as THREE from "three";

// An invented pocket game console, "BRAMBLE", lying on its back and propped by
// its battery bulge. Built standing up (x right, y up the device, z out of the
// face), in millimetres, then laid down and scaled to metres.

const HW = 45, TALL = 148, THICK = 17;
const TILT = THREE.MathUtils.degToRad(15);
const Y0 = 2 * Math.sin(TILT); // the bottom back edge touches the ground

const SCREEN = { x0: -30, x1: 30, u0: 81, u1: 129, depth: 1.6 }; // 5 to 4
const FRAME = { x0: -38, x1: 38, u0: 72.5, u1: 140, rb: 0.8, rt: 4.5 };
const DISC = { x: -23, u: 40, r: 13, notch: 11, h: 3.2 };
const BUTTON = { x: 24, u: 51.5, r: 6.8, h: 3.6 };
const WELL = { x: 24, u: 35, r: 7.3, depth: 4 };
const BAR = { u: 61, half: 10.5, wid: 5.4, gap: 0.7, h: 2 }; // one bar, split in two

// battery bulge: side profile [u, w]; the middle face lies on the ground
const onGround = (u) => (Y0 - u * Math.sin(TILT)) / Math.cos(TILT);
const BULGE = [[31, 0], [37, onGround(37)], [60.5, onGround(60.5)], [83, onGround(60.5)], [91, 0]];
const DEEP = -onGround(60.5);
const bulgeHalf = (w) => 42 + (w * 2.5) / DEEP; // nearly flush, so its seam shows

// atlas regions, in pixels [x, y, width, height]
const S = 512;
const R = {
  front: [0, 0, 297, 488], stripA: [300, 0, 36, 440], stripB: [338, 0, 36, 440],
  back: [378, 0, 134, 222], bulge: [378, 226, 134, 110],
  sideR: [378, 340, 120, 32], sideL: [378, 376, 120, 32],
  round: [378, 412, 50, 50], disc: [432, 412, 60, 60], bar: [494, 412, 18, 30],
  wellFloor: [300, 444, 44, 44], wellWall: [4, 494, 130, 14], lip: [146, 494, 30, 10],
  ochreSide: [300, 492, 130, 18], darkSide: [434, 492, 76, 18],
};
const uvOf = (px, py) => [px / S, 1 - py / S];
const inRegion = (r, a, b) => uvOf(r[0] + a * r[2], r[1] + b * r[3]);
const frontUV = (x, u) => uvOf((x + HW) * 3.3, (TALL - u) * 3.3);
const backUV = (x, u) => inRegion(R.back, (HW - x) / (2 * HW), (TALL - u) / TALL);

/* ---------- outline ---------- */
// rounded slab: wide soft chin, tighter top corners
function outline(inset) {
  const arcs = [
    [HW - 23, 23, 23, -90, 0, 4], [HW - 8, TALL - 8, 8, 0, 90, 2],
    [-HW + 8, TALL - 8, 8, 90, 180, 2], [-HW + 23, 23, 23, 180, 270, 4],
  ];
  const pts = [];
  for (const [cx, cu, r, a0, a1, n] of arcs) {
    for (let i = 0; i <= n; i++) {
      const a = THREE.MathUtils.degToRad(a0 + ((a1 - a0) * i) / n);
      pts.push({ x: cx + (r - inset) * Math.cos(a), u: cu + (r - inset) * Math.sin(a), nx: Math.cos(a), ny: Math.sin(a) });
    }
  }
  return pts;
}
const FULL = outline(0);
const N = FULL.length;
const along = [0];
for (let i = 1; i <= N; i++) {
  const a = FULL[i - 1], b = FULL[i % N];
  along.push(along[i - 1] + Math.hypot(b.x - a.x, b.u - a.u));
}
const SPLIT = 8; // strip A: points 0..8, strip B: 8..16
const PROF = 20; // strip height in mm along the edge profile
const profV = (w) => (w <= 12.5 ? w : 12.5 + (w - 12.5) * 1.5); // chamfer is slanted

/* ---------- geometry helper ---------- */
class Build {
  constructor() { this.p = []; this.n = []; this.t = []; }
  tri(a, b, c, facing) {
    const A = new THREE.Vector3(...a.p), B = new THREE.Vector3(...b.p), C = new THREE.Vector3(...c.p);
    const fn = B.clone().sub(A).cross(C.clone().sub(A)).normalize();
    let v = [a, b, c];
    if (fn.dot(new THREE.Vector3(...facing)) < 0) { v = [a, c, b]; fn.negate(); }
    for (const q of v) {
      this.p.push(...q.p);
      const nn = q.n ? new THREE.Vector3(...q.n).normalize() : fn;
      this.n.push(nn.x, nn.y, nn.z);
      this.t.push(...q.uv);
    }
  }
  quad(a, b, c, d, facing) { this.tri(a, b, c, facing); this.tri(a, c, d, facing); }
  fan(vs, facing) { for (let i = 1; i < vs.length - 1; i++) this.tri(vs[0], vs[i], vs[i + 1], facing); }
  mesh(name, material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    g.rotateX(-(Math.PI / 2 - TILT));
    g.translate(0, -Y0, (TALL * Math.cos(TILT)) / 2);
    g.scale(0.001, 0.001, 0.001);
    const m = new THREE.Mesh(g, material);
    m.name = name;
    return m;
  }
}

function flatWithHoles(b, ring, holes, w, uvFn, facing) {
  const contour = ring.map((q) => new THREE.Vector2(q.x, q.u));
  const hs = holes.map((h) => h.map((q) => new THREE.Vector2(q[0], q[1])));
  const all = [contour, ...hs].flat();
  for (const f of THREE.ShapeUtils.triangulateShape(contour, hs)) {
    b.tri(...f.map((i) => ({ p: [all[i].x, all[i].y, w], uv: uvFn(all[i].x, all[i].y) })), facing);
  }
}

const circle = (cx, cu, r, n) => Array.from({ length: n }, (_, i) => {
  const a = ((i + 0.5) / n) * Math.PI * 2;
  return [cx + r * Math.cos(a), cu + r * Math.sin(a)];
});

function buildBody(b) {
  const rings = [
    { pts: outline(2), w: 0, tz: -0.7 },
    { pts: FULL, w: 12.5, tz: 0.08 },
    { pts: outline(2.6), w: THICK, tz: 1.3 },
  ];
  for (let k = 0; k < 2; k++) {
    for (let i = 0; i < N; i++) {
      const A = i < SPLIT, reg = A ? R.stripA : R.stripB;
      const s0 = along[A ? 0 : SPLIT], len = along[A ? SPLIT : N] - s0;
      const v = (ri, j) => {
        const r = rings[ri], q = r.pts[j % N];
        return { p: [q.x, q.u, r.w], n: [q.nx, q.ny, r.tz], uv: inRegion(reg, profV(r.w) / PROF, (along[j] - s0) / len) };
      };
      const q = FULL[i], q2 = FULL[(i + 1) % N];
      b.quad(v(k, i), v(k, i + 1), v(k + 1, i + 1), v(k + 1, i), [q.nx + q2.nx, q.ny + q2.ny, 0]);
    }
  }
  const sq = [[SCREEN.x0, SCREEN.u0], [SCREEN.x1, SCREEN.u0], [SCREEN.x1, SCREEN.u1], [SCREEN.x0, SCREEN.u1]];
  const well = circle(WELL.x, WELL.u, WELL.r, 12);
  flatWithHoles(b, rings[2].pts, [sq, well], THICK, frontUV, [0, 0, 1]);
  const foot = [[-42, BULGE[0][0]], [42, BULGE[0][0]], [42, BULGE[4][0]], [-42, BULGE[4][0]]];
  flatWithHoles(b, rings[0].pts, [foot], 0, backUV, [0, 0, -1]);

  // screen recess
  const fz = THICK - SCREEN.depth;
  b.fan(sq.map(([x, u]) => ({ p: [x, u, fz], uv: frontUV(x, u) })), [0, 0, 1]);
  const mid = [0, (SCREEN.u0 + SCREEN.u1) / 2];
  for (let i = 0; i < 4; i++) {
    const [x0, u0] = sq[i], [x1, u1] = sq[(i + 1) % 4];
    b.quad(
      { p: [x0, u0, fz], uv: inRegion(R.lip, 0, 1) }, { p: [x1, u1, fz], uv: inRegion(R.lip, 1, 1) },
      { p: [x1, u1, THICK], uv: inRegion(R.lip, 1, 0) }, { p: [x0, u0, THICK], uv: inRegion(R.lip, 0, 0) },
      [mid[0] - (x0 + x1) / 2, mid[1] - (u0 + u1) / 2, 0],
    );
  }
  // empty button well
  const wz = THICK - WELL.depth;
  b.fan(well.map(([x, u]) => ({
    p: [x, u, wz],
    uv: inRegion(R.wellFloor, 0.5 + (x - WELL.x) / (2 * WELL.r), 0.5 - (u - WELL.u) / (2 * WELL.r)),
  })), [0, 0, 1]);
  for (let i = 0; i < 12; i++) {
    const a = well[i], c = well[(i + 1) % 12];
    const v = (q, w, t) => ({ p: [q[0], q[1], w], n: [WELL.x - q[0], WELL.u - q[1], 0], uv: inRegion(R.wellWall, t, w === THICK ? 0 : 1) });
    b.quad(v(a, wz, i / 12), v(c, wz, (i + 1) / 12), v(c, THICK, (i + 1) / 12), v(a, THICK, i / 12),
      [WELL.x - (a[0] + c[0]) / 2, WELL.u - (a[1] + c[1]) / 2, 0]);
  }
}

function buildBulge(b) {
  const lens = [0];
  for (let i = 1; i < BULGE.length; i++) lens.push(lens[i - 1] + Math.hypot(BULGE[i][0] - BULGE[i - 1][0], BULGE[i][1] - BULGE[i - 1][1]));
  const L = lens[lens.length - 1];
  const v = (i, sx) => {
    const [u, w] = BULGE[i], x = sx * bulgeHalf(w);
    return { p: [x, u, w], uv: inRegion(R.bulge, (42 - x) / 84, 1 - lens[i] / L) };
  };
  for (let i = 0; i < 4; i++) {
    const du = BULGE[i + 1][0] - BULGE[i][0], dw = BULGE[i + 1][1] - BULGE[i][1];
    b.quad(v(i, -1), v(i, 1), v(i + 1, 1), v(i + 1, -1), [0, dw, -du]);
  }
  for (const sx of [-1, 1]) {
    const reg = sx > 0 ? R.sideR : R.sideL;
    b.fan(BULGE.map(([u, w]) => ({ p: [sx * bulgeHalf(w), u, w], uv: inRegion(reg, (u - 31) / 60, -w / 16) })), [sx, 0, 0]);
  }
}

// a raised key: ring of side walls with softened top edge, plus a flat cap
function prism(b, ring, z0, z1, topUV, sideReg, smooth, taper) {
  const n = ring.length;
  const cx = ring.reduce((s, q) => s + q[0], 0) / n, cu = ring.reduce((s, q) => s + q[1], 0) / n;
  const top = ring.map(([x, u]) => [cx + (x - cx) * taper, cu + (u - cu) * taper]);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const a = ring[i], c = ring[j];
    let en = [c[1] - a[1], a[0] - c[0]];
    if (en[0] * ((a[0] + c[0]) / 2 - cx) + en[1] * ((a[1] + c[1]) / 2 - cu) < 0) en = [-en[0], -en[1]];
    const v = (q, z, k, t, up) => {
      let nn;
      if (typeof smooth === "function" ? smooth(i) : smooth) { const l = Math.hypot(ring[k][0] - cx, ring[k][1] - cu); nn = [(ring[k][0] - cx) / l, (ring[k][1] - cu) / l, up]; }
      return { p: [q[0], q[1], z], n: nn, uv: inRegion(sideReg, t, z === z0 ? 1 : 0) };
    };
    b.quad(v(a, z0, i, i / n, 0), v(c, z0, j, (i + 1) / n, 0), v(top[j], z1, j, (i + 1) / n, 0.75), v(top[i], z1, i, i / n, 0.75), [en[0], en[1], 0]);
  }
  b.fan(top.map(([x, u]) => ({ p: [x, u, z1], uv: topUV(x, u) })), [0, 0, 1]);
}

// a round disc with four shallow notches, set on the diagonals
function discRing() {
  const ring = [];
  for (let k = 0; k < 4; k++) {
    for (const [da, r] of [[0, DISC.notch], [10, DISC.r], [33, DISC.r], [57, DISC.r], [80, DISC.r]]) {
      const a = THREE.MathUtils.degToRad(45 + k * 90 + da);
      ring.push([DISC.x + r * Math.cos(a), DISC.u + r * Math.sin(a)]);
    }
  }
  return ring;
}

function barRing(side) {
  const g = BAR.gap / 2, l = BAR.half, w = BAR.wid / 2;
  return [[g, -w], [l - 2.2, -w], [l, -w * 0.45], [l, w * 0.45], [l - 2.2, w], [g, w]]
    .map(([p, q]) => [side * p, BAR.u + q]);
}

/* ---------- texture ---------- */
function hash(x, y, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const tx = f(x - xi), ty = f(y - yi), tz = f(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  const c = (k) => l(l(hash(xi, yi, zi + k), hash(xi + 1, yi, zi + k), tx), l(hash(xi, yi + 1, zi + k), hash(xi + 1, yi + 1, zi + k), tx), ty);
  return l(c(0), c(1), tz);
}
const fbm = (x, y, z) => noise(x, y, z) * 0.57 + noise(x * 2.3 + 7, y * 2.3, z * 2.3) * 0.29 + noise(x * 5.1, y * 5.1 + 3, z * 5.1) * 0.14;
const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];
const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

const SHELL = [110, 122, 118], PALE = [148, 154, 145], GRIME = [66, 68, 63], FRAMEC = [72, 64, 57];
const OCHRE = [152, 128, 80], PADC = [78, 70, 62], LCD = [90, 99, 80], DUST = [176, 176, 168];

const grain = (c, x, u, w) => shade(c, 1 + (noise(x * 1.4, u * 1.4, w * 1.4) - 0.5) * 0.075 + (fbm(x / 22, u / 22, w / 22) - 0.5) * 0.09);

// old plastic: sun-paled unevenly toward the top end
function plastic(x, u, w) {
  const big = fbm(x / 19 + 4, u / 24, w / 15);
  const top = smooth(48, 146, u + (big - 0.5) * 95);
  const c = mix(SHELL, PALE, top * (0.5 + 0.5 * smooth(0.3, 0.68, fbm(x / 13 + 11, u / 13, w / 9))));
  return grain(c, x, u, w);
}

function sdBox(x, u, x0, x1, u0, u1, rb, rt) {
  const cx = (x0 + x1) / 2, cu = (u0 + u1) / 2, r = u < cu ? rb : rt;
  const qx = Math.abs(x - cx) - (x1 - x0) / 2 + r, qu = Math.abs(u - cu) - (u1 - u0) / 2 + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qu, 0)) + Math.min(Math.max(qx, qu), 0) - r;
}
function keyDistance(x, u) {
  return Math.min(
    Math.hypot(x - DISC.x, u - DISC.u) - (DISC.r - 0.6),
    Math.hypot(x - BUTTON.x, u - BUTTON.u) - BUTTON.r,
    Math.hypot(x - WELL.x, u - WELL.u) - WELL.r,
    sdBox(x, u, -BAR.half, BAR.half, BAR.u - BAR.wid / 2, BAR.u + BAR.wid / 2, 2, 2),
  );
}

function frontColor(x, u) {
  let c = plastic(x, u, THICK);
  // a soft thin grey ring of grime round each key
  const d = keyDistance(x, u);
  if (d < 4) {
    const a = smooth(2.8, 0, d + (fbm(x / 6, u / 6, 5) - 0.5) * 0.9);
    c = mix(c, GRIME, a * (0.5 + 0.35 * fbm(x / 9, u / 9, 9)));
  }
  const f = sdBox(x, u, FRAME.x0, FRAME.x1, FRAME.u0, FRAME.u1, FRAME.rb, FRAME.rt);
  if (f < 1.2) {
    // a soft groove round the frame, shaded above and lit below
    if (f > 0) c = mix(c, mix([170, 178, 171], [58, 64, 62], smooth(FRAME.u0, FRAME.u0 + 30, u)), (1 - f / 1.2) * 0.6);
    c = mix(c, grain(FRAMEC, x, u, 3), clamp(0.5 - f * 3));
  }
  const s = sdBox(x, u, SCREEN.x0, SCREEN.x1, SCREEN.u0, SCREEN.u1, 0, 0);
  if (s < 0.9) {
    if (s > 0) return mix(c, mix([110, 102, 93], [40, 35, 31], smooth(SCREEN.u0, SCREEN.u0 + 8, u)), 0.7);
    c = shade(LCD, 1 + (noise(x * 1.2, u * 1.2, 2) - 0.5) * 0.05 + (fbm(x / 16, u / 16, 1) - 0.5) * 0.13);
    const sheen = smooth(11, 0, Math.abs((x + 13) * 0.8 + (u - 115) * -0.6));
    c = mix(c, [150, 158, 140], sheen * 0.22);
    // shadow cast by the recess
    c = shade(c, 1 - 0.28 * smooth(3.5, 0, Math.min(SCREEN.u1 - u, x - SCREEN.x0)));
    // dust gathered in the four corners
    let k = 1e9;
    for (const cx of [SCREEN.x0, SCREEN.x1]) for (const cu of [SCREEN.u0, SCREEN.u1]) k = Math.min(k, Math.hypot(x - cx, u - cu) * (cu < 100 ? 0.85 : 1.1));
    const edge = Math.min(x - SCREEN.x0, SCREEN.x1 - x, u - SCREEN.u0, SCREEN.u1 - u);
    const n = fbm(x / 4, u / 4, 8);
    const a = Math.max(smooth(18, 0, k + (n - 0.5) * 6), smooth(3, 0, edge + (n - 0.5) * 2) * 0.4);
    c = mix(c, DUST, a * (0.62 + (noise(x * 1.8, u * 1.8, 4) - 0.5) * 0.25));
  }
  return c;
}

// green-white crust along the battery seam
function crust(c, x, u, w, d) {
  const right = x > 0;
  const centre = right ? 64 : 50, spread = right ? 25 : 15, reach = right ? 6 : 4;
  const env = smooth(spread, spread * 0.25, Math.abs(u - centre) + (fbm(u / 7, x / 30, 2) - 0.5) * 10);
  if (env <= 0) return c;
  const h = reach * env * (0.6 + 0.8 * fbm(u / 6.5 + (right ? 0 : 40), 3, w / 9));
  const e = d + (fbm(x / 2.4, u / 2.4, w / 2.4) - 0.5) * 2.6;
  c = mix(c, [96, 100, 84], smooth(h + 3, h - 1, e) * 0.3 * env);
  const a = smooth(h + 1.3, h - 1.8, e) * smooth(0, 0.35, env) * 0.92;
  if (a <= 0) return c;
  const thick = smooth(1.05, 0.15, e / h + (fbm(x / 3 + 5, u / 3, w / 3) - 0.5) * 0.9);
  let k = mix([104, 138, 110], [204, 210, 190], thick);
  k = shade(k, 1 + (noise(x * 0.9, u * 0.9, w * 0.9) - noise(x * 0.9, u * 0.9, w * 0.9 - 0.8)) * 0.18);
  return mix(c, k, a);
}

function sideColor(x, u, w) {
  let c = plastic(x, u, w);
  if (Math.abs(w - 8) < 0.45) c = shade(c, 0.7);
  else if (Math.abs(w - 7.2) < 0.4) c = shade(c, 1.09);
  return crust(c, x, u, w, Math.max(0, w));
}

function paintAtlas() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  g.fillStyle = "rgb(104,115,111)";
  g.fillRect(0, 0, S, S);
  const region = (r, fn, pad = 2) => {
    const x0 = Math.max(0, r[0] - pad), y0 = Math.max(0, r[1] - pad);
    const x1 = Math.min(S, r[0] + r[2] + pad), y1 = Math.min(S, r[1] + r[3] + pad);
    const img = g.createImageData(x1 - x0, y1 - y0);
    for (let py = y0; py < y1; py++) for (let px = x0; px < x1; px++) {
      const a = clamp((px + 0.5 - r[0]) / r[2]), b = clamp((py + 0.5 - r[1]) / r[3]);
      const c = fn(a, b, px, py), i = ((py - y0) * (x1 - x0) + (px - x0)) * 4;
      img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
    }
    g.putImageData(img, x0, y0);
  };
  region(R.front, (a, b, px, py) => frontColor(px / 3.3 - HW, TALL - py / 3.3));
  for (const [reg, i0, i1] of [[R.stripA, 0, SPLIT], [R.stripB, SPLIT, N]]) {
    region(reg, (a, b) => {
      const s = along[i0] + b * (along[i1] - along[i0]);
      let i = i0;
      while (i < i1 - 1 && along[i + 1] < s) i++;
      const t = (s - along[i]) / (along[i + 1] - along[i]);
      const p = FULL[i % N], q = FULL[(i + 1) % N];
      const pv = a * PROF, w = pv <= 12.5 ? pv : 12.5 + (pv - 12.5) / 1.5;
      return sideColor(p.x + (q.x - p.x) * t, p.u + (q.u - p.u) * t, w);
    }, 1);
  }
  region(R.back, (a, b) => {
    const x = HW - a * 2 * HW, u = TALL - b * TALL;
    let c = plastic(x, u, 0);
    // stain where the crust has run off the seam
    const d = sdBox(x, u, -42, 42, 31, 91, 0, 0);
    return d < 9 && Math.abs(x) > 30 ? crust(c, x, u, 0, Math.max(0, d)) : c;
  });
  const lens = [0];
  for (let i = 1; i < BULGE.length; i++) lens.push(lens[i - 1] + Math.hypot(BULGE[i][0] - BULGE[i - 1][0], BULGE[i][1] - BULGE[i - 1][1]));
  region(R.bulge, (a, b) => {
    const x = 42 - a * 84, s = (1 - b) * lens[4];
    let i = 0;
    while (i < 3 && lens[i + 1] < s) i++;
    const t = (s - lens[i]) / (lens[i + 1] - lens[i]);
    const u = BULGE[i][0] + (BULGE[i + 1][0] - BULGE[i][0]) * t;
    const w = BULGE[i][1] + (BULGE[i + 1][1] - BULGE[i][1]) * t;
    return crust(plastic(x, u, w), x, u, w, (bulgeHalf(w) - Math.abs(x)) * 0.9);
  });
  for (const [reg, sx] of [[R.sideR, 1], [R.sideL, -1]]) {
    region(reg, (a, b) => {
      const u = 31 + a * 60, w = -b * 16, x = sx * bulgeHalf(w);
      return crust(plastic(x, u, w), x, u, w, -w);
    });
  }
  // keys
  region(R.round, (a, b) => {
    const r = Math.hypot(a - 0.5, b - 0.5) * 2;
    let c = grain(OCHRE, a * 14, b * 14, 1);
    c = mix(c, [174, 160, 122], smooth(1.0, 0.1, Math.hypot(a - 0.4, b - 0.3) * 1.7) * 0.4);
    return shade(c, 1 - smooth(0.72, 1, r) * 0.1);
  });
  region(R.ochreSide, (a, b) => mix(grain(shade(OCHRE, 0.86), a * 40, b * 5, 2), GRIME, smooth(0.35, 1, b + (fbm(a * 14, b * 2, 3) - 0.5) * 0.5) * 0.6));
  region(R.bar, (a, b) => grain(PADC, a * 6, b * 9, 4));
  region(R.disc, (a, b) => {
    const x = (a - 0.5) * 2 * DISC.r, u = (0.5 - b) * 2 * DISC.r, r = Math.hypot(x, u);
    let c = grain(PADC, x, u, 6);
    // a shallow thumb dish, shaded above and lit below, in a plain rim
    const tilt = u / (r + 1e-6);
    c = mix(c, tilt > 0 ? [48, 42, 37] : [118, 109, 98], smooth(1.3, 0, Math.abs(r - 6.6)) * Math.abs(tilt) * 0.85);
    c = mix(c, [58, 52, 46], smooth(6.8, 4, r) * 0.35);
    return mix(c, [112, 105, 95], smooth(DISC.notch - 1.6, DISC.r, r) * 0.6);
  });
  region(R.darkSide, (a, b) => mix(grain(shade(PADC, 0.88), a * 30, b * 4, 7), GRIME, smooth(0.4, 1, b + (fbm(a * 12, b * 2, 8) - 0.5) * 0.5) * 0.6));
  region(R.lip, (a, b) => grain(shade(FRAMEC, 0.72), a * 20, b * 3, 2));
  region(R.wellFloor, (a, b) => {
    const x = (a - 0.5) * 2 * WELL.r, u = (0.5 - b) * 2 * WELL.r, r = Math.hypot(x, u);
    let c = grain([74, 79, 76], x, u, 9);
    c = mix(c, DUST, smooth(2.5, 7, r + (fbm(x / 2, u / 2, 1) - 0.5) * 4) * 0.35);
    // the rubber contact pad and its post
    c = mix(c, [58, 57, 56], smooth(3.5, 2.9, r));
    c = mix(c, [118, 122, 114], smooth(1.7, 1.2, r));
    return shade(c, 1 - smooth(1, 7, u) * 0.3);
  });
  region(R.wellWall, (a, b) => shade(grain([96, 105, 102], a * 46, b * 4, 5), 1.04 - b * 0.42));

  /* printed and moulded detail, placed in millimetres */
  const P = (x, u) => [(x + HW) * 3.3, (TALL - u) * 3.3];
  const line = (pts, width, style) => {
    g.strokeStyle = style; g.lineWidth = width * 3.3; g.lineCap = "round";
    g.beginPath();
    pts.forEach(([x, u], i) => (i ? g.lineTo(...P(x, u)) : g.moveTo(...P(x, u))));
    g.stroke();
  };
  // speaker: a round patch of small holes
  const dot = (x, u, r, style) => { g.fillStyle = style; g.beginPath(); g.arc(...P(x, u), r * 3.3, 0, 7); g.fill(); };
  for (let row = -3; row <= 3; row++) {
    for (let col = -4; col <= 4; col++) {
      const dx = (col + (row & 1 ? 0.5 : 0)) * 3.3, du = row * 2.9;
      if (Math.hypot(dx, du) > 9) continue;
      dot(24 + dx, 16.5 + du - 0.45, 1.05, "rgba(176,186,180,0.85)");
      dot(24 + dx, 16.5 + du, 1.05, "rgb(38,42,40)");
    }
  }
  const text = (s, x, u, size, color, spacing = 0, font = "bold", align = "center") => {
    g.save();
    g.font = `${font} ${size * 3.3}px "Arial Narrow", Arial, sans-serif`;
    g.fillStyle = color; g.textBaseline = "middle"; g.textAlign = "left";
    g.letterSpacing = `${spacing * 3.3}px`;
    const w = g.measureText(s).width - spacing * 3.3;
    const [px, py] = P(x, u);
    g.fillText(s, align === "center" ? px - w / 2 : px, py);
    g.restore();
  };
  text("BRAMBLE", -33, 134.6, 4.2, "rgba(182,172,154,0.9)", 0.7, "bold", "left");
  text("ON", -34, 103, 2.7, "rgba(182,172,154,0.8)");
  dot(-34, 108, 1.4, "rgb(112,62,52)");
  text("SET", -5.5, 54.6, 3.2, "rgba(44,50,48,0.9)", 0.3);
  text("GO", 5.5, 54.6, 3.2, "rgba(44,50,48,0.9)", 0.3);

  // the crack: hairlines from the top right corner, thinning to nothing
  const crack = (pts, w0, alpha) => {
    const fine = [];
    for (let i = 0; i < pts.length - 1; i++) {
      for (let k = 0; k < 6; k++) {
        const t = k / 6, j = k ? (hash(i, k, 3) - 0.5) * 0.5 : 0;
        fine.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t + j * 0.6, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t - j * 0.6]);
      }
    }
    fine.push(pts[pts.length - 1]);
    for (let i = 0; i < fine.length - 1; i++) {
      const f = 1 - i / (fine.length - 1);
      const a = fine[i], b = fine[i + 1];
      line([[a[0] + 0.25, a[1] - 0.25], [b[0] + 0.25, b[1] - 0.25]], w0 * f * 0.8 + 0.08, `rgba(30,34,28,${alpha * 0.75 * Math.sqrt(f)})`);
      line([a, b], w0 * f * 0.55 + 0.08, `rgba(196,201,186,${alpha * (0.35 + 0.65 * f)})`);
    }
  };
  crack([[29.8, 128.8], [21, 121.5], [14, 117.5], [8, 109], [-2, 105], [-9, 97]], 0.75, 0.95);
  crack([[21, 121.5], [19.5, 111], [13.5, 103], [13, 94]], 0.45, 0.85);
  crack([[29.8, 128.8], [17, 127], [7, 122.5], [-3, 122]], 0.35, 0.75);

  // back: screws, cartridge slot; battery cover seam on the bulge
  const at = (r, a, b) => [r[0] + a * r[2], r[1] + b * r[3]];
  for (const [x, u] of [[-36, 136], [36, 136], [-31, 18], [31, 18]]) {
    const [px, py] = at(R.back, (HW - x) / 90, (TALL - u) / TALL);
    g.fillStyle = "rgb(76,84,81)"; g.beginPath(); g.arc(px, py, 4.5, 0, 7); g.fill();
    g.strokeStyle = "rgb(40,45,43)"; g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(px - 2.5, py); g.lineTo(px + 2.5, py); g.moveTo(px, py - 2.5); g.lineTo(px, py + 2.5); g.stroke();
  }
  {
    const [px, py] = at(R.back, 0.2, (TALL - 139) / TALL);
    g.fillStyle = "rgb(52,58,56)"; g.fillRect(px, py, R.back[2] * 0.6, 12);
    g.fillStyle = "rgb(168,178,172)"; g.fillRect(px, py + 12, R.back[2] * 0.6, 1.5);
  }
  const seam = (x, y, w, h) => {
    g.lineWidth = 1.5;
    g.strokeStyle = "rgba(166,176,170,0.8)"; g.strokeRect(x + 1, y + 1.3, w, h);
    g.strokeStyle = "rgba(56,62,60,0.9)"; g.strokeRect(x, y, w, h);
  };
  seam(R.bulge[0] + 14, R.bulge[1] + 16, R.bulge[2] - 28, R.bulge[3] - 42);
  g.fillStyle = "rgba(56,62,60,0.9)";
  g.fillRect(R.bulge[0] + 56, R.bulge[1] + 20, 22, 3);
  g.fillRect(R.bulge[0] + 56, R.bulge[1] + 26, 22, 3);
  return cv;
}

export default function make() {
  const map = new THREE.CanvasTexture(paintAtlas());
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.68, metalness: 0 });

  const group = new THREE.Group();
  group.name = "handheld game console";

  const body = new Build();
  buildBody(body);
  group.add(body.mesh("body", mat));

  const bulge = new Build();
  buildBulge(bulge);
  group.add(bulge.mesh("battery cover", mat));

  const disc = new Build();
  prism(disc, discRing(), THICK, THICK + DISC.h,
    (x, u) => inRegion(R.disc, 0.5 + (x - DISC.x) / (2 * DISC.r), 0.5 - (u - DISC.u) / (2 * DISC.r)),
    R.darkSide, (i) => i % 5 !== 0 && i % 5 !== 4, 0.93); // smooth on the rim, sharp at the notches
  group.add(disc.mesh("thumb disc", mat));

  const btn = new Build();
  prism(btn, circle(BUTTON.x, BUTTON.u, BUTTON.r, 12), THICK, THICK + BUTTON.h,
    (x, u) => inRegion(R.round, 0.5 + (x - BUTTON.x) / (2 * BUTTON.r), 0.5 - (u - BUTTON.u) / (2 * BUTTON.r)),
    R.ochreSide, true, 0.9);
  group.add(btn.mesh("button", mat));

  for (const side of [-1, 1]) {
    const k = new Build();
    prism(k, barRing(side), THICK, THICK + BAR.h,
      (x, u) => inRegion(R.bar, Math.abs(x) / 11, 0.5 - (u - BAR.u) / 7),
      R.darkSide, false, 0.9);
    group.add(k.mesh(side > 0 ? "split key right" : "split key left", mat));
  }
  return group;
}
