import * as THREE from "three";

// A dagger of broken window glass, 140 x 60 x 4 mm. Millimetres here, metres out.
const LENGTH = 140, THICK = 4, LIFT = 6;

// Outline seen from above: [bottom x, bottom z, top x, top z].
// The first edge is the factory edge (square cut); the rest are broken and slant.
const OUTLINE = [
  [-60, 30, -59, 30],        // butt end of the factory edge
  [70, 30, 66.5, 29.7],      // point
  [47, 21.5, 46.5, 23],      // long hollow curve
  [23, 8, 23.5, 10.3],
  [2.5, -8, 3, -6],
  [1.5, -13, 1.8, -10.8],    // short nick
  [-23, -30, -22.5, -26.8],  // shoulder
  [-35, -20.5, -35, -18.6],  // bite
  [-53, -24, -52.3, -21.8],
  [-70, -4, -67.8, -3.8],
  [-61, 7.5, -59, 7.6],
];

// atlas layout, px
const SIZE = 512, K = 3.5, X0 = 11, TOP_Y = 4, BOT_Y = 222, EDGE_Y = 448, EDGE_H = 36;

/* ---------- noise ---------- */
function hash(x, y, s) {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, s) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y, s) => (noise(x, y, s) * 4 + noise(x * 2.1, y * 2.1, s + 1) * 2 + noise(x * 4.3, y * 4.3, s + 2)) / 7;
const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// paint colour c with alpha a over the pixel p = [r, g, b, a]
function over(p, c, a) {
  if (a <= 0) return;
  const out = a + p[3] * (1 - a);
  for (let i = 0; i < 3; i++) p[i] = (c[i] * a + p[i] * p[3] * (1 - a)) / out;
  p[3] = out;
}

function segDist(x, z, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz));
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
}

/* ---------- paint ---------- */
function paint() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(SIZE, SIZE);

  const top = OUTLINE.map((p) => [p[2], p[3]]);
  const n = top.length;
  const broken = [];
  for (let i = 1; i < n; i++) broken.push([top[i], top[(i + 1) % n]]);

  // shell-shaped chips: edge index (from OUTLINE), place along it, half width, depth
  const chips = [
    [2, 0.34, 4.2, 3.2], [3, 0.6, 2.2, 1.7], [5, 0.3, 3.1, 2.4], [8, 0.5, 5.0, 3.6],
  ].map(([e, t, w, d]) => {
    const a = top[e], b = top[(e + 1) % n];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const tx = (b[0] - a[0]) / len, tz = (b[1] - a[1]) / len;
    let nx = -tz, nz = tx; // make it point into the glass
    const mx = a[0] + (b[0] - a[0]) * t, mz = a[1] + (b[1] - a[1]) * t;
    if (!inside(mx + nx * 0.8, mz + nz * 0.8, top)) { nx = -nx; nz = -nz; }
    return { mx, mz, tx, tz, nx, nz, w, d };
  });

  // fine crack that cuts off the shoulder corner
  const crack = [[-9, -18.8], [-12.5, -16.6], [-17.5, -14.9], [-23.5, -14.6], [-25.2, -15.3], [-31, -16], [-37, -18.2], [-43, -21.6]];

  const GLASS = [186, 214, 201], DUST = [174, 163, 138], DIRT = [98, 84, 62],
    GREEN = [105, 120, 113], LIGHT = [218, 224, 220], PUTTY = [150, 140, 116];

  function facePixel(x, z, under) {
    const slow = fbm(x / 22, z / 22, 3) - 0.5;
    const grain = noise(x * 1.9, z * 1.9, 9) - 0.5;
    const g = GLASS.map((v) => v + slow * 22 + grain * 12);
    const p = [g[0], g[1], g[2], (under ? 0.025 : 0.055) + slow * 0.03 + grain * 0.02];

    // dust: soft haze over the butt half
    const half = smooth(2, -28, x + (fbm(x / 9, z / 9, 21) - 0.5) * 24);
    if (!under && half > 0) {
      const cloud = fbm(x / 8, z / 8, 31), fine = noise(x * 1.3, z * 1.3, 33);
      const a = half * clamp(-0.08 + cloud * 0.9 + (fine - 0.5) * 0.2 + smooth(-30, -68, x) * 0.2);
      over(p, DUST.map((v) => v + (fine - 0.5) * 22 + (cloud - 0.5) * 24), a * 0.72);
    }

    // a soft sheen and its thin echo across the clear half
    if (!under) {
      const s = x - z * 0.7 - 16 + slow * 5;
      over(p, LIGHT, Math.exp(-((s / 4) ** 2)) * 0.09 + Math.exp(-(((s - 9) / 1) ** 2)) * 0.12);
    }

    // chips and the green rim of the broken edge
    let edge = 99;
    for (const [a, b] of broken) edge = Math.min(edge, segDist(x, z, a, b));
    const rimW = 0.8 + noise(x / 5, z / 5, 41) * 1.8;
    over(p, GREEN, smooth(rimW + 0.3, 0, edge) * (under ? 0.3 : 0.55));
    if (!under) for (const c of chips) {
      const u = ((x - c.mx) * c.tx + (z - c.mz) * c.tz) / c.w;
      const v = ((x - c.mx) * c.nx + (z - c.mz) * c.nz) / c.d;
      const r = Math.hypot(u * (1 + 0.3 * Math.sign(u)), v - u * 0.18) + (fbm(x / 2.4, z / 2.4, 43) - 0.5) * 0.3;
      if (r > 1.3 || v < -0.4) continue;
      const lit = smooth(-0.5, 0.7, -u);
      // a shallow scoop: a little darker at the break, a faint glint on one flank
      over(p, mix([92, 108, 99], [140, 155, 147], smooth(0.1, 1, r)), smooth(1.15, 0.7, r) * 0.68);
      over(p, LIGHT, Math.exp(-(((r - 0.75) / 0.2) ** 2)) * 0.36 * lit);
    }

    // dried dirt, then old glazing putty, along the factory edge
    const d = 30 - z;
    const reach = 3 + fbm(x / 7, 0.5, 51) * 11 + (noise(x / 1.7, z / 1.7, 52) - 0.5) * 3;
    const speck = noise(x * 1.5, z * 1.5, 53);
    const fade = 1 - smooth(34, 66, x) * 0.6;
    const dirt = smooth(reach, reach * 0.2, d) * clamp(0.45 + fbm(x / 3.5, z / 3.5, 54) * 0.7 + (speck - 0.5) * 0.35) * fade;
    over(p, mix(DIRT, [128, 114, 86], fbm(x / 6, z / 6, 55)).map((v) => v + (speck - 0.5) * 24), dirt * (under ? 0.45 : 0.86));

    if (!under) {
      // two lengths of putty still stuck on, torn ends
      const run = Math.max(
        smooth(-57, -51, x) * smooth(-7, -13, x + (noise(z / 1.6, 0, 61) - 0.5) * 9),
        smooth(1, 4, x + (noise(z / 1.5, 3, 62) - 0.5) * 8) * smooth(31, 22, x) * 0.92);
      if (run > 0) {
        const w = run * (6.2 + (fbm(x / 6, 0.3, 63) - 0.5) * 5) + (noise(x / 1.4, z / 1.4, 64) - 0.5) * 1.3;
        const a = smooth(w + 0.5, w - 0.5, d) * smooth(0.02, 0.3, run);
        const grit = noise(x * 1.6, z * 1.6, 65) - 0.5;
        const tone = fbm(x / 4, z / 4, 66) - 0.5;
        // soft shadow under the lip
        over(p, [64, 54, 40], smooth(w + 2.2, w, d) * 0.45 * smooth(0.1, 0.6, run));
        let c = PUTTY.map((v) => v + grit * 26 + tone * 52);
        c = mix(c, [184, 174, 148], smooth(w - 2, w - 0.6, d) * 0.6); // lit lip
        c = mix(c, DIRT, smooth(2.8, 0, d + tone * 4) * 0.75);        // grime at the glass edge
        over(p, c, a * 0.98);
        // shrinkage cracks
        for (const cx of [-44, -27.5, -19, 13]) {
          const off = Math.abs(x - cx - (d - 3) * 0.35 - (noise(z / 1.2, cx, 67) - 0.5) * 1.6);
          over(p, [86, 72, 52], a * smooth(0.55, 0.1, off) * 0.75);
        }
      }
      // the crack
      let cd = 99, along = 0;
      for (let i = 0; i < crack.length - 1; i++) {
        const k = segDist(x, z, crack[i], crack[i + 1]);
        if (k < cd) { cd = k; along = (i + 0.5) / (crack.length - 1); }
      }
      const wide = 0.05 * (1 - smooth(0.3, 1, along));
      const shine = smooth(0.25, 0.65, noise(x / 5.5, z / 5.5, 68)) * (1 - smooth(0.7, 1, along) * 0.7);
      let sd = 99;
      for (let i = 0; i < crack.length - 1; i++) sd = Math.min(sd, segDist(x, z - 0.65, crack[i], crack[i + 1]));
      over(p, [74, 86, 80], smooth(wide + 0.3, 0, sd) * 0.36);
      over(p, LIGHT, smooth(wide + 0.3, 0.04, cd) * 0.72 * shine);
    }
    return p;
  }

  function put(px, py, p) {
    const i = (py * SIZE + px) * 4;
    img.data[i] = p[0]; img.data[i + 1] = p[1]; img.data[i + 2] = p[2];
    img.data[i + 3] = clamp(p[3]) * 255;
  }

  for (const [y0, under] of [[TOP_Y, false], [BOT_Y, true]]) {
    for (let py = y0 - 4; py < y0 + 60 * K + 4; py++) {
      for (let px = 0; px < SIZE; px++) {
        put(px, py, facePixel((px + 0.5 - X0) / K - 70, (py + 0.5 - y0) / K - 30, under));
      }
    }
  }

  // the cut edge: a darker grey-green band, run round the outline
  const lens = OUTLINE.map((p, i) => {
    const q = OUTLINE[(i + 1) % n];
    return Math.hypot(q[0] - p[0], q[1] - p[1]);
  });
  const total = lens.reduce((a, b) => a + b, 0);
  for (let py = EDGE_Y - 4; py < EDGE_Y + EDGE_H + 4; py++) {
    const v = clamp((py + 0.5 - EDGE_Y) / EDGE_H); // 0 top face, 1 ground
    for (let px = 0; px < SIZE; px++) {
      const s = ((px + 0.5 - 6) / 500) * total;
      const factory = s < lens[0];
      const grain = noise(px / 1.6, py / 1.6, 71) - 0.5;
      const slow = fbm(px / 40, py / 30, 72) - 0.5;
      // #5f6f66 at its darkest, toward the ground
      const c = mix([107, 121, 111], [95, 111, 102], smooth(0.15, 0.95, v)).map((k) => k + slow * 14 + grain * 5);
      const p = [c[0], c[1], c[2], 0.86 + slow * 0.08];
      if (!factory) {
        // only a few broad, faint ripples of the break
        const r = fbm((s + v * v * 9) / 6, v * 0.8, 73);
        over(p, [168, 178, 172], smooth(0.6, 0.85, r) * 0.24);
      } else {
        p[0] += 8; p[1] += 8; p[2] += 8;
        over(p, [152, 164, 157], smooth(0.35, 0.1, Math.abs(v - 0.3)) * 0.22);
        const x = -60 + s; // the factory edge starts at x = -60
        over(p, DIRT.map((k) => k + grain * 30), smooth(0.4, 0.72, fbm(x / 8, v * 1.3, 75) + (0.3 - v) * 0.22 - smooth(30, 62, x) * 0.3) * 0.86);
        const putty = Math.max(smooth(-55, -50, x) * smooth(-10, -15, x), smooth(2, 5, x) * smooth(28, 22, x));
        over(p, PUTTY.map((k) => k - 14 + grain * 26 + slow * 30), putty * smooth(1.0, 0.55, v * 1.25 + (noise(x / 2, v, 76) - 0.5) * 0.6));
      }
      // the glint along the top arris, fading here and there
      over(p, LIGHT, smooth(0.15, 0.04, v) * (0.25 + 0.45 * smooth(0.3, 0.65, noise(s / 9, 2, 74))));
      put(px, py, p);
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return { tex, lens, total };
}

function inside(x, z, poly) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[i], [bx, bz] = poly[j];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) hit = !hit;
  }
  return hit;
}

export default function make() {
  const { tex, lens, total } = paint();
  const n = OUTLINE.length;
  const pos = [], uv = [];

  // the butt end rests on the ground, the point sits LIFT mm up
  const angle = Math.asin(LIFT / LENGTH), ca = Math.cos(angle), sa = Math.sin(angle);
  const tilt = (x, y, z) => [((x + 70) * ca - y * sa - 70) / 1000, ((x + 70) * sa + y * ca) / 1000, z / 1000];
  const vert = (i, up) => {
    const p = OUTLINE[i];
    return up ? tilt(p[2], THICK, p[3]) : tilt(p[0], 0, p[1]);
  };
  const tri = (a, b, c, ua, ub, uc) => {
    pos.push(...a, ...b, ...c);
    for (const [px, py] of [ua, ub, uc]) uv.push(px / SIZE, 1 - py / SIZE);
  };

  // underside, then edges, then top, so see-through layers stack in order
  const faces = (up) => {
    const k = up ? 2 : 0;
    const pts = OUTLINE.map((p) => new THREE.Vector2(p[k], p[k + 1]));
    const y0 = up ? TOP_Y : BOT_Y;
    const tex2 = (i) => [X0 + (pts[i].x + 70) * K, y0 + (pts[i].y + 30) * K];
    for (let [a, b, c] of THREE.ShapeUtils.triangulateShape(pts, [])) {
      const cross = (pts[b].x - pts[a].x) * (pts[c].y - pts[a].y) - (pts[b].y - pts[a].y) * (pts[c].x - pts[a].x);
      // in x-z, a negative cross product faces up (+y)
      if (up ? cross > 0 : cross < 0) [b, c] = [c, b];
      tri(vert(a, up), vert(b, up), vert(c, up), tex2(a), tex2(b), tex2(c));
    }
  };

  faces(false);
  let area = 0;
  for (let i = 0; i < n; i++) {
    const p = OUTLINE[i], q = OUTLINE[(i + 1) % n];
    area += p[0] * q[1] - q[0] * p[1];
  }
  let s = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const u0 = 6 + (s / total) * 500, u1 = 6 + ((s + lens[i]) / total) * 500;
    s += lens[i];
    let q = [vert(i, false), vert(j, false), vert(j, true), vert(i, true)];
    let t = [[u0, EDGE_Y + EDGE_H], [u1, EDGE_Y + EDGE_H], [u1, EDGE_Y], [u0, EDGE_Y]];
    if (area > 0) { q = [q[1], q[0], q[3], q[2]]; t = [t[1], t[0], t[3], t[2]]; }
    tri(q[0], q[1], q[2], t[0], t[1], t[2]);
    tri(q[0], q[2], q[3], t[0], t[2], t[3]);
  }
  faces(true);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals(); // unshared corners: every fold stays hard

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    roughness: 0.2,
    metalness: 0,
  });
  const shard = new THREE.Mesh(geo, mat);
  shard.name = "shard";
  const group = new THREE.Group();
  group.name = "glass shard";
  group.add(shard);
  return group;
}
