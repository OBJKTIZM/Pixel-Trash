import * as THREE from "three";

// Cook's knife lying on its side. Built in millimetres, scaled to metres at the end.
// Length runs along X (butt at -X, snapped tip at +X), the edge faces +Z.

const TEX = 512;
const SPINE = -24;                       // z of the straight spine
const BLADE_T = 1.3;                     // half thickness of the blade

// Blade outline: spine, snapped end, edge with two nicks, heel, meeting the handle.
const OUTLINE = [
  [0, SPINE], [195, SPINE],
  [193.6, -16.0], [195.2, -6.4],         // the snapped end, square
  [167, 3.4],
  [140.5, 11.0], [134.5, 6.6], [128.5, 14.0], // nick
  [104, 18.6],
  [79.5, 21.8], [71.5, 17.2], [66.5, 22.8], // nick
  [38, 23.8],
  [7, 24.2],
  [0, 7.0],
];
const EDGE_LINE = [[7, 24.2], [38, 23.8], [66.5, 22.6], [104, 18], [128.5, 14], [167, 3.4], [195.2, -6.4]];

// Handle rings, joint to butt: x, z of the spine side, z of the belly side, half thickness.
const RINGS = [
  [0,    -24.0,  7.0, 8.4],
  [-19,  -23.2,  3.2, 8.7],              // finger waist
  [-58,  -24.6,  8.0, 9.0],              // swell in the palm
  [-97,  -23.2,  3.8, 8.8],
  [-118, -23.6, 10.2, 9.0],              // butt hook
  [-125, -21.0,  7.6, 7.2],
];
const RIVETS = [-23, -62, -101];

// ---------- noise ----------
function hash(x, y, s) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const fbm = (x, y, s) => noise(x, y, s) * 0.55 + noise(x * 2.3, y * 2.3, s + 1) * 0.3 + noise(x * 5.1, y * 5.1, s + 2) * 0.15;
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];
const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

function segDist(px, pz, line) {
  let best = 1e9;
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, az] = line[i], [bx, bz] = line[i + 1];
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(px - ax - dx * t, pz - az - dz * t));
  }
  return best;
}

// ---------- paint ----------
const STEEL = [82, 84, 87];
const WOOD = [112, 100, 87];

// rust over the front third, thinning toward the handle; reaches further back along edge and spine
function rust(c, x, z) {
  const edge = Math.min(segDist(x, z, EDGE_LINE), Math.abs(z - SPINE));
  const along = (x - 128) / 55;                              // 0 at the start of the front third
  const rim = Math.max(0, 1 - edge / 7) * 0.42 * smooth(104, 140, x);
  const end = smooth(176, 196, x) * 0.35;                    // thick at the broken end
  const r = along + rim + end + (fbm(x / 17, z / 9, 11) - 0.5) * 1.15 + (noise(x / 2.2, z / 2.2, 12) - 0.5) * 0.28;
  const a = smooth(0.08, 0.72, r);
  if (a <= 0) return c;
  let col = mix([96, 70, 53], [113, 82, 59], smooth(0.35, 0.75, fbm(x / 8, z / 8, 13)));
  col = mix(col, [67, 50, 41], smooth(0.5, 0.82, fbm(x / 11, z / 7, 14)));
  col = shade(col, 1 + (noise(x / 1.1, z / 1.1, 15) - 0.5) * 0.2);
  if (noise(x / 0.9, z / 0.9, 16) > 0.8) col = shade(col, 0.84);   // tiny pits
  // a thin brown haze runs ahead of the solid rust
  const haze = smooth(-0.3, 0.3, r) * 0.3;
  c = mix(c, [92, 75, 62], haze);
  return mix(c, col, a * 0.96);
}

// black stain at the handle's joint; d = distance from the joint
function stain(c, d, g, reach, seed) {   // g = position across, on the surface
  const r = 1 - d / reach + (fbm(g / 8, d / 8, seed) - 0.5) * 1.25 + (noise(d / 1.6, g / 1.6, seed + 4) - 0.5) * 0.25;
  const a = smooth(0.12, 0.95, r);
  return mix(c, [33, 27, 22], a * 0.9);
}

function steelBase(x, z) {
  let c = shade(STEEL, 1 + (fbm(x / 24, z / 16, 1) - 0.5) * 0.2);
  // patina clouding of carbon steel, very soft
  c = mix(c, [70, 70, 76], smooth(0.45, 0.8, fbm(x / 31, z / 13, 2)) * 0.45);
  return c;
}

function bladeColour(x, z) {
  let c = steelBase(x, z);
  const e = segDist(x, z, EDGE_LINE);
  // the ground bevel: paler steel with a soft shadow line above it
  const bevel = 1 - smooth(5.2, 6.8, e);
  c = mix(c, [132, 133, 132], bevel * 0.75);
  c = mix(c, [46, 46, 48], Math.max(0, 1 - Math.abs(e - 7.3) / 1.4) * 0.45);
  c = mix(c, [112, 114, 117], Math.max(0, 1 - Math.abs(z - SPINE - 1.4) / 1.3) * 0.45);
  c = rust(c, x, z);
  c = stain(c, x, z, 21, 31);
  return c;
}

function ringAt(x) {
  for (let i = 0; i < RINGS.length - 1; i++) {
    const a = RINGS[i], b = RINGS[i + 1];
    if (x <= a[0] && x >= b[0]) {
      const t = (a[0] - x) / (a[0] - b[0]);
      return [x, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t];
    }
  }
  return x > 0 ? RINGS[0] : RINGS[RINGS.length - 1];
}
// eight-sided section, starting on the underside
function section(ring) {
  const [, z0, z1, t] = ring;
  const c = (z0 + z1) / 2, w = (z1 - z0) / 2;
  return [
    [-0.56 * w + c, -t], [0.58 * w + c, -t], [w + c, -0.5 * t], [w + c, 0.5 * t],
    [0.58 * w + c, t], [-0.56 * w + c, t], [-w + c, 0.5 * t], [-w + c, -0.5 * t],
  ]; // [z, y]
}
const SIDE = [17.2, 7.8, 8.7, 7.8, 17.2, 7.8, 8.7, 7.8];
const AROUND = SIDE.reduce((a, b) => a + b, 0);
const SIDE_AT = SIDE.reduce((a, b) => (a.push(a[a.length - 1] + b), a), [0]);

function woodColour(x, z, y, g) {   // g = position across the grain
  let c = shade(WOOD, 1 + (fbm(x / 30, g / 14, 41) - 0.5) * 0.24);
  c = mix(c, [122, 119, 111], smooth(0.34, 0.68, fbm(x / 38, g / 11, 42)) * 0.75);  // weathered grey
  // grain: long fine streaks that wander a little, never evenly spaced
  const gw = g + (noise(x / 26, g / 9, 43) - 0.5) * 4.5;
  const s = noise(x / 34, gw / 1.15, 44) * 0.65 + noise(x / 12, gw / 0.55, 45) * 0.35;
  c = shade(c, 1 + (s - 0.5) * 0.24);
  c = mix(c, [72, 62, 52], smooth(0.66, 0.84, noise(x / 46, gw / 1.7, 46)) * 0.55);
  return c;
}
function tang(c, x, y) {
  const d = Math.abs(y);
  let t = steelBase(x, y * 4);
  c = mix(c, [58, 48, 39], Math.max(0, 1 - Math.abs(d - 1.8) / 0.8) * 0.7);
  return mix(c, shade(t, 0.74), 1 - smooth(1.2, 1.8, d));
}
function rivet(c, x, z) {
  for (let i = 0; i < 3; i++) {
    const r = ringAt(RIVETS[i]);
    const dx = x - RIVETS[i], dz = z - (r[1] + r[2]) / 2;
    const d = Math.hypot(dx, dz);
    if (d > 7) continue;
    c = mix(c, [46, 36, 28], (1 - smooth(4.6, 6.4, d)) * 0.75);      // seat in the wood
    const lit = (-dx * 0.5 - dz * 0.85) / Math.max(d, 0.01);
    let m = mix([142, 134, 118], [112, 102, 86], smooth(0.3, 0.75, fbm(x / 3, z / 3, 51 + i)));
    m = shade(m, 1 + lit * 0.28 * smooth(1.4, 3.8, d));
    c = mix(c, m, 1 - smooth(3.9, 4.7, d));
  }
  return c;
}

const HANDLE_ROW = 162, HANDLE_H = 290, CAP_ROW = 458, CAP_S = 2.7;
const BLADE_S = 2.56;                              // px per mm, 200 mm across the sheet
const bladeUV = (x, z) => [x * BLADE_S / TEX, (z + 26) * 2.5 / TEX];
const handleUV = (x, around) => [(x + 126) / 127, (HANDLE_ROW + around / AROUND * HANDLE_H) / TEX];
const capUV = (i, z, y) => [(8 + i * 130 + (z + 26) * CAP_S) / TEX, (CAP_ROW + (y + 9.5) * CAP_S) / TEX];

function paint() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(TEX, TEX);
  for (let py = 0; py < TEX; py++) {
    for (let px = 0; px < TEX; px++) {
      let c = STEEL;
      const u = px + 0.5, v = py + 0.5;
      if (py < 130) {
        c = bladeColour(u / BLADE_S, v / 2.5 - 26);
      } else if (py < 144) {                        // spine wall
        const x = u / BLADE_S;
        c = rust(shade(steelBase(x, SPINE), 1.08), x, SPINE + 1);
        c = stain(c, x, SPINE, 16, 31);
      } else if (py < 158) {                        // edge and snapped end wall
        const x = u / BLADE_S;
        c = mix(steelBase(x, 10), [146, 146, 143], 0.7);
        const z = x > 190 ? -18 : 40;
        c = rust(c, x, x > 190 ? z : 24 - Math.max(0, x - 38) * Math.max(0, x - 38) / 700);
        c = stain(c, x, 20, 16, 31);
      } else if (py >= HANDLE_ROW - 3 && py < HANDLE_ROW + HANDLE_H + 3) {
        const x = u / TEX * 127 - 126;
        let a = (v - HANDLE_ROW) / HANDLE_H * AROUND;
        a = Math.max(0, Math.min(AROUND - 0.001, a));
        let k = 0; while (a > SIDE_AT[k + 1]) k++;
        const f = (a - SIDE_AT[k]) / SIDE[k];
        const sec = section(ringAt(Math.max(-125, Math.min(0, x))));
        const p = sec[k], q = sec[(k + 1) % 8];
        const z = p[0] + (q[0] - p[0]) * f, y = p[1] + (q[1] - p[1]) * f;
        c = woodColour(x, z, y, a);
        if (k === 2 || k === 6) c = tang(c, x, y);
        if (k === 0 || k === 4) c = rivet(c, x, z);
        c = stain(c, -x, a, 31, 61);
      } else if (py >= CAP_ROW - 3) {
        const i = px < 130 ? 0 : 1;
        const z = (u - 8 - i * 130) / CAP_S - 26, y = (v - CAP_ROW) / CAP_S - 9.5;
        // end grain
        c = shade(WOOD, 0.8 + (noise(Math.hypot(z + 30, y - 14) / 1.4, z / 20, 71) - 0.5) * 0.25);
        if (i === 1) c = tang(c, z, y);
        else c = stain(c, 4, z + y, 30, 61);
      }
      // fine grain everywhere
      const g = 1 + (noise(u / 1.5, v / 1.5, 91) - 0.5) * 0.11 + (hash(px, py, 92) - 0.5) * 0.04;
      const o = (py * TEX + px) * 4;
      img.data[o] = c[0] * g; img.data[o + 1] = c[1] * g; img.data[o + 2] = c[2] * g; img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false;
  tex.anisotropy = 8;
  return tex;
}

// ---------- shape ----------
function builder() {
  const pos = [], uv = [], nor = [];
  return {
    // one triangle, wound so that its face looks along `out`; optional smooth normals
    tri(p, t, out, n) {
      const a = new THREE.Vector3(...p[0]), b = new THREE.Vector3(...p[1]), c = new THREE.Vector3(...p[2]);
      const face = b.sub(a).cross(c.sub(a));
      const order = face.dot(new THREE.Vector3(...out)) >= 0 ? [0, 1, 2] : [0, 2, 1];
      if (order[1] === 2) face.negate();
      face.normalize();
      for (const i of order) {
        pos.push(...p[i]); uv.push(...t[i]);
        if (n) nor.push(n[i].x, n[i].y, n[i].z); else nor.push(face.x, face.y, face.z);
      }
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      return g;
    },
  };
}

function blade() {
  const b = builder();
  const faces = THREE.ShapeUtils.triangulateShape(OUTLINE.map(([x, z]) => new THREE.Vector2(x, z)), []);
  for (const y of [BLADE_T, -BLADE_T]) {
    for (const f of faces) {
      b.tri(f.map(i => [OUTLINE[i][0], y, OUTLINE[i][1]]), f.map(i => bladeUV(...OUTLINE[i])), [0, y, 0]);
    }
  }
  let area = 0;
  OUTLINE.forEach(([x, z], i) => { const [x2, z2] = OUTLINE[(i + 1) % OUTLINE.length]; area += x * z2 - x2 * z; });
  // the last side (inside the handle) is left out
  for (let i = 0; i < OUTLINE.length - 1; i++) {
    const [x0, z0] = OUTLINE[i], [x1, z1] = OUTLINE[i + 1];
    const s = Math.sign(area);
    const out = [(z1 - z0) * s, 0, -(x1 - x0) * s];
    const spine = z0 === SPINE && z1 === SPINE;
    const end = i === 1 || i === 2;
    const row = spine ? 132 : 146;
    const u = (x, z) => end ? (496 + (z + 24) * 1.1) / TEX : x * BLADE_S / TEX;
    const A = [x0, BLADE_T, z0], B = [x1, BLADE_T, z1], C = [x1, -BLADE_T, z1], D = [x0, -BLADE_T, z0];
    const ta = [u(x0, z0), row / TEX], tb = [u(x1, z1), row / TEX], tc = [u(x1, z1), (row + 10) / TEX], td = [u(x0, z0), (row + 10) / TEX];
    b.tri([A, B, C], [ta, tb, tc], out);
    b.tri([A, C, D], [ta, tc, td], out);
  }
  return b.geometry();
}

function handle() {
  const b = builder();
  const rings = RINGS.map(r => section(r).map(([z, y]) => [r[0], y, z]));
  const N = 8;
  // smooth normals round the section and along the length
  const centre = RINGS.map(r => new THREE.Vector3(r[0], 0, (r[1] + r[2]) / 2));
  const normals = rings.map(r => r.map(() => new THREE.Vector3()));
  const quads = [];
  for (let i = 0; i < rings.length - 1; i++) {
    for (let k = 0; k < N; k++) {
      for (const tri of [[[i, k], [i + 1, k], [i + 1, (k + 1) % N]], [[i, k], [i + 1, (k + 1) % N], [i, (k + 1) % N]]]) {
        const p = tri.map(([r, s]) => new THREE.Vector3(...rings[r][s]));
        const n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0]));
        const mid = p[0].clone().add(p[1]).add(p[2]).divideScalar(3);
        const away = mid.sub(centre[i].clone().add(centre[i + 1]).multiplyScalar(0.5));
        away.x = 0;
        if (n.dot(away) < 0) n.negate();
        for (const [r, s] of tri) normals[r][s].add(n);
        quads.push({ tri, k, out: n.toArray() });
      }
    }
  }
  normals.forEach(r => r.forEach(n => n.normalize()));
  for (const { tri, k, out } of quads) {
    b.tri(
      tri.map(([r, s]) => rings[r][s]),
      tri.map(([r, s]) => handleUV(RINGS[r][0], SIDE_AT[s === k ? k : k + 1])),
      out,
      tri.map(([r, s]) => normals[r][s]),
    );
  }
  for (const [i, r, dir] of [[0, rings[0], 1], [1, rings[rings.length - 1], -1]]) {
    for (let k = 1; k < N - 1; k++) {
      const p = [r[0], r[k], r[k + 1]];
      b.tri(p, p.map(([, y, z]) => capUV(i, z, y)), [dir, 0, 0]);
    }
  }
  return b.geometry();
}

export default function make() {
  const map = paint();
  const steel = new THREE.MeshStandardMaterial({ map, metalness: 0.45, roughness: 0.46 });
  const wood = new THREE.MeshStandardMaterial({ map, metalness: 0, roughness: 0.82 });
  const bg = blade(), hg = handle();

  // Rest it: the thick handle holds the thin blade up, so it tips forward until the snapped end touches.
  const low = (g, a) => {
    const p = g.attributes.position;
    let m = 1e9;
    for (let i = 0; i < p.count; i++) m = Math.min(m, p.getX(i) * Math.sin(a) + p.getY(i) * Math.cos(a));
    return m;
  };
  let lo = -0.12, hi = 0;
  for (let i = 0; i < 40; i++) {
    const a = (lo + hi) / 2;
    if (low(bg, a) < low(hg, a)) lo = a; else hi = a;
  }
  for (const g of [bg, hg]) g.rotateZ(lo);
  const box = new THREE.Box3();
  for (const g of [bg, hg]) { g.computeBoundingBox(); box.union(g.boundingBox); }
  const mid = box.getCenter(new THREE.Vector3());
  for (const g of [bg, hg]) {
    g.translate(-mid.x, -box.min.y, -mid.z);
    g.scale(0.001, 0.001, 0.001);
  }

  const group = new THREE.Group();
  const bm = new THREE.Mesh(bg, steel); bm.name = "blade";
  const hm = new THREE.Mesh(hg, wood); hm.name = "handle";
  group.add(bm, hm);
  return group;
}
