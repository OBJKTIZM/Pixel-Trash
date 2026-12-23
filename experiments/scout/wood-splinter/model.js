import * as THREE from "three";

// A splinter split off a painted plank, lying along X. Units in the tables are millimetres.
// Thick end (-X) broken square and stepped, thin end (+X) drawn out in three fingers.
const OUTLINE = [
  // top x, top z, bottom x, bottom z
  [-114, -14, -112, -14],   // square end, back corner
  [58, -14, 58, -14],       // the plank's finished edge stops being straight here
  [115, -11, 113.5, -11],   // long finger
  [50, -6, 48, -5.5],       // notch
  [93, -1.5, 91, -0.5],     // middle finger
  [34, 2, 32, 3.5],         // notch
  [68, 8, 67, 10.5],        // short finger
  [-10, 8.5, -9, 12.5],     // nick in the split side
  [-19, 12, -18, 15],
  [-95, 11, -93, 14],       // square end, front corner
  [-97, 1.5, -95, 1.5],     // step
  [-115, -1, -112, -1],
  [-111, -8, -108.5, -8],
];
const SPLIT_FRONT = [2, 3, 4, 5, 6, 7, 8, 9]; // outline points along the split side

const height = (x) => 14 - 10.5 * THREE.MathUtils.clamp((x + 115) / 230, 0, 1); // the painted face is one flat plane

// ---------- texture ----------
const SIZE = 512, SX = SIZE / 240;
const uTop = (x, z, y0) => [(x + 120) * SX, y0 + (z + 16) * 4];
const uWall = (x, y, y0) => [(x + 120) * SX, y0 + 4 + (14 - y) * 4];
const uEnd = (z, y) => [(z + 17) * 6, 384 + 6 + (14 - y) * 6];

function hash(i, j, s) {
  let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(s, 2147001325);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, s) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y, s) => noise(x, y, s) * 0.57 + noise(x * 2.1, y * 2.1, s + 1) * 0.29 + noise(x * 4.3, y * 4.3, s + 2) * 0.14;
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];
const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

function segDist(px, pz, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = Math.min(1, Math.max(0, ((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t);
}

// silver-grey weathered face: q runs across the grain
function greyWood(x, q, s) {
  let c = [134, 130, 121];
  c = mix(c, [118, 107, 93], smooth(0.45, 0.75, fbm(x / 45, q / 9, s + 3)) * 0.6);   // slow unevenness
  const g = fbm(x / 34 + noise(x / 60, q / 6, s + 7) * 0.6, q / 1.5, s + 11);
  c = shade(c, 1 + (g - 0.5) * 0.36);
  c = mix(c, [86, 79, 69], smooth(0.64, 0.78, noise(x / 22, q / 0.9, s + 17)) * 0.38); // open grain
  return c;
}
// warmer brown of the split: long torn fibres
function splitWood(x, q, s) {
  let c = [126, 97, 72];
  c = mix(c, [108, 90, 73], smooth(0.4, 0.75, fbm(x / 40, q / 8, s + 3)));
  const f = fbm(x / 17, (q + x * 0.035) / 1.3, s + 11);
  c = shade(c, 1 + (f - 0.5) * 0.4);
  c = mix(c, [76, 56, 41], smooth(0.62, 0.8, noise(x / 11, (q + x * 0.04) / 0.8, s + 19)) * 0.7);
  c = mix(c, [158, 132, 102], smooth(0.66, 0.84, noise(x / 8, (q + x * 0.04) / 0.9, s + 23)) * 0.45);
  return c;
}

function paintMask(x, z) {
  const t = 0.23 + 0.58 * smooth(-45, 62, x);
  const n = fbm(x / 15, z / 4.2, 41) + (noise(x / 2.6, z / 1.4, 43) - 0.5) * 0.14;
  return n - t;
}

function topFace(x, z) {
  let c = greyWood(x, z, 100);
  const m = paintMask(x, z);
  if (m > 0) {
    let p = [86, 99, 75];
    p = mix(p, [108, 115, 93], smooth(0.42, 0.75, fbm(x / 26, z / 11, 51)));   // chalked, faded
    p = shade(p, 1 + (fbm(x / 30, z / 1.5, 111) - 0.5) * 0.17);                  // grain telegraphing through
    if (paintMask(x, z + 0.7) <= 0) p = shade(p, 1.07);                           // lifted flake edge catches light
    if (paintMask(x, z - 0.7) <= 0) p = shade(p, 0.86);
    c = p;
  } else if (paintMask(x, z - 1.0) > 0) c = shade(c, 0.8);                       // thin shadow under the paint
  return c;
}

// the old nail: hole, rust halo, and the stain it bled along the grain
function nail(c, x, z, strength) {
  const hx = -40, hz = -2.5;
  const dx = x - hx, dz = z - hz;
  const along = dx > 0 ? dx / 62 : -dx / 14;
  if (along < 1) {
    const w = (5.2 * (1 - along * 0.75)) * (0.6 + 0.8 * noise(x / 7, 3.3, 61));
    const off = dz - (noise(x / 16, 1.7, 63) - 0.5) * 2.2;
    const a = smooth(1.15, 0.15, Math.abs(off) / w + (fbm(x / 6, z / 1.1, 65) - 0.5) * 0.9);
    c = mix(c, [62, 45, 34], a * (1 - smooth(0.35, 1, along)) * 0.88 * strength);
  }
  const r = Math.hypot(dx, dz) + (noise(x / 2.2, z / 2.2, 67) - 0.5) * 2.4;
  c = mix(c, [112, 72, 44], smooth(10, 2.5, r) * 0.9 * strength);
  c = mix(c, [58, 38, 27], smooth(6, 3, r) * 0.85);
  const hole = Math.hypot(dx / 1.25, dz) + (noise(x / 1.3, z / 1.3, 69) - 0.5) * 0.9;
  const rim = smooth(4.6, 3.2, hole) * noise(x / 1.6, z / 1.6, 73);
  c = mix(c, dz > 0 ? [150, 126, 100] : [40, 29, 21], rim * 0.75);      // splintered, bruised rim
  c = mix(c, [24, 19, 16], smooth(3.4, 2.1, hole));
  return c;
}

// the damp stain at the thick end, the same on every face it reaches
function damp(c, x, y, z) {
  const d = Math.hypot((x + 100) / 31, (z - 3 + (14 - y) * 0.35) / 25) + (fbm(x / 9 + y / 11, z / 7 + y / 9, 71) - 0.5) * 1.25;
  const e = d + (noise(x / 2.4, (y + z) / 2.4, 75) - 0.5) * 0.3;
  const a = smooth(1.2, 0.5, e) * (0.85 + 0.3 * noise(x / 6, (y + z) / 5, 77));
  const tide = smooth(0.2, 0.0, Math.abs(e - 0.92));
  const k = a * 0.72 + tide * 0.12;
  return [c[0] * (1 - k * 0.6), c[1] * (1 - k * 0.66), c[2] * (1 - k * 0.7)];
}

function makeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(SIZE, SIZE);
  const splitLine = SPLIT_FRONT.map((i) => OUTLINE[i]);
  for (let py = 0; py < SIZE; py++) {
    for (let px = 0; px < SIZE; px++) {
      const x = (px + 0.5) / SX - 120;
      let c, wx = x, wy, wz;
      if (py < 128) {                       // painted top
        wz = (py + 0.5) / 4 - 16; wy = height(x);
        c = topFace(x, wz);
        let e = 99;
        for (let i = 0; i + 1 < splitLine.length; i++) e = Math.min(e, segDist(x, wz, splitLine[i], splitLine[i + 1]));
        const torn = noise(x / 5, wz / 2, 81) * 2.6 - 0.5;
        if (e < torn) c = splitWood(x, wz, 200);        // fibres torn along the split edge
        c = nail(c, x, wz, 1);
      } else if (py < 256) {                // underside: bare weathered face
        wz = (py - 128 + 0.5) / 4 - 16; wy = 0;
        c = greyWood(x, wz, 300);
        c = nail(c, x, wz, 0.55);
      } else if (py < 320) {                // the plank's old edge
        wy = 14 - (py - 260 + 0.5) / 4; wz = -14;
        c = greyWood(x, wy, 400);
        c = shade(c, 0.97);
      } else if (py < 384) {                // the split
        wy = 14 - (py - 324 + 0.5) / 4; wz = 8;
        c = splitWood(x, wy, 500);
      } else {                              // broken end grain
        wz = (px + 0.5) / 6 - 17; wy = 14 - (py - 390 + 0.5) / 6; wx = -110;
        const r = Math.hypot(wz + 9, wy + 20) + (noise(wz / 6, wy / 6, 91) - 0.5) * 2.2;
        const late = smooth(0.5, 0.82, noise(r / 2.3, 0.5, 93));
        c = mix([140, 108, 78], [84, 61, 43], late);
        c = shade(c, 1 + (fbm(wz / 1.1, wy / 2.6, 95) - 0.5) * 0.45);           // torn fibre ends
        c = mix(c, [66, 48, 35], smooth(0.55, 0.9, fbm(wz / 2.2, wy / 4, 97)) * 0.45);
      }
      c = damp(c, wx, wy, wz);
      const grain = 1 + (noise(px / 1.6, py / 1.6, 5) - 0.5) * 0.11 + (hash(px, py, 9) - 0.5) * 0.05;
      const i = (py * SIZE + px) * 4;
      img.data[i] = c[0] * grain; img.data[i + 1] = c[1] * grain; img.data[i + 2] = c[2] * grain; img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------- shape ----------
function makeGeometry() {
  let pts = OUTLINE.map((p, i) => ({ i, x: p[0], z: p[1], bx: p[2], bz: p[3] }));
  const contour = () => pts.map((p) => new THREE.Vector2(p.x, -p.z));
  if (THREE.ShapeUtils.isClockWise(contour())) pts = pts.reverse(); // counter-clockwise seen from above

  const pos = [], uv = [];
  const vert = (v, t) => { pos.push(v[0] / 1000, v[1] / 1000, v[2] / 1000); uv.push(t[0] / SIZE, 1 - t[1] / SIZE); };
  const top = (p) => [p.x, height(p.x), p.z];
  const bot = (p) => [p.bx, 0, p.bz];

  // flat faces, no centre points
  for (const face of ["top", "bottom"]) {
    const ring = pts.map((p) => (face === "top" ? new THREE.Vector2(p.x, -p.z) : new THREE.Vector2(p.bx, -p.bz)));
    for (let tri of THREE.ShapeUtils.triangulateShape(ring, [])) {
      const [a, b, c] = tri.map((k) => ring[k]);
      const ccw = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) > 0;
      if (ccw !== (face === "top")) tri = [tri[0], tri[2], tri[1]];
      for (const k of tri) {
        const p = pts[k];
        if (face === "top") vert(top(p), uTop(p.x, p.z, 0));
        else vert(bot(p), uTop(p.bx, p.bz, 128));
      }
    }
  }

  // walls
  for (let n = 0; n < pts.length; n++) {
    const a = pts[n], b = pts[(n + 1) % pts.length];
    const across = Math.abs(b.z - a.z) > Math.abs(b.x - a.x);          // cuts the grain: end grain
    const pair = [a.i, b.i].sort((p, q) => p - q).join();
    const oldEdge = pair === "0,1" || pair === "1,2";
    const map = (v) => (across ? uEnd(v[2], v[1]) : uWall(v[0], v[1], oldEdge ? 256 : 320));
    const q = [top(a), bot(a), bot(b), top(b)];
    for (const k of [0, 1, 2, 0, 2, 3]) vert(q[k], map(q[k]));
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals(); // unshared corners: every fold is hard
  g.computeBoundingBox();
  const mid = g.boundingBox.getCenter(new THREE.Vector3());
  g.translate(-mid.x, 0, -mid.z);
  return g;
}

export default function make() {
  const material = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.92, metalness: 0 });
  const mesh = new THREE.Mesh(makeGeometry(), material);
  mesh.name = "splinter";
  const group = new THREE.Group();
  group.name = "wood splinter";
  group.add(mesh);
  return group;
}
