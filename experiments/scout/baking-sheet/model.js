import * as THREE from "three";

// Rimmed baking sheet, 440 x 320 mm, 24 mm deep. Built in millimetres, output in metres.
// One sheet of metal drawn from both sides: floor, sloped wall, rolled rim (top and outer face).

const CX = 167, CZ = 107;          // shared centres of the rounded corners
const TWIST = 26;                  // lift of the front right corner, mm
const SKIN = 5;                    // floor clearance off its three contact points, mm
// the middle of the floor's rounded corners, where it touches the ground
const REST_X = CX + 30 * Math.SQRT1_2, REST_Z = CZ + 30 * Math.SQRT1_2;
const RINGS = {                    // half width, half depth, height; s = distance along the flat blank
  floor: { hx: 197, hz: 137, y: 0, s: 0 },
  wall: { hx: 210, hz: 150, y: 20.5, s: 24.3 },
  crest: { hx: 219, hz: 159, y: 24, s: 34 },
  lip: { hx: 220, hz: 160, y: 16.5, s: 41.5 },
};
// buckle in the front long side: stations along x, and how far each ring is pushed in
const DENT_X = 38;
const PUSH = { floor: 11, wall: 29, crest: 32, lip: 32 };
const DROP = { floor: -3, wall: 2, crest: 5, lip: 5 };   // positive = down

// ---------- geometry ----------
function ring(name, cornerSteps, front) {
  const R = RINGS[name], r = R.hx - CX, pts = [];
  // corners in order: front right, front left, back left, back right (t runs 0..4)
  const corners = [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]];
  corners.forEach(([sx, sz, a0], k) => {
    for (let i = 0; i <= cornerSteps; i++) {
      const f = i / cornerSteps, a = THREE.MathUtils.degToRad(a0 + 90 * f);
      const nx = Math.cos(a), nz = Math.sin(a);
      pts.push({
        t: k + f * 0.5,
        x: sx * CX + nx * r, z: sz * CZ + nz * r, y: R.y,
        fx: sx * CX + nx * (RINGS.floor.hx - CX + R.s), fz: sz * CZ + nz * (RINGS.floor.hx - CX + R.s),
      });
    }
    if (k === 0) {
      for (const x of front) {       // extra stations on the front side, right to left
        const centre = x === DENT_X;
        pts.push({
          t: 0.5 + 0.5 * (CX - x) / (2 * CX),
          x, z: R.hz - (centre ? PUSH[name] : 0), y: R.y - (centre ? DROP[name] : 0),
          fx: x, fz: RINGS.floor.hz + R.s,
        });
      }
    }
  });
  for (const p of pts) {             // twist: the front right corner lifts
    const u = THREE.MathUtils.clamp((p.x + REST_X) / (2 * REST_X), 0, 1);
    const v = THREE.MathUtils.clamp((p.z + REST_Z) / (2 * REST_Z), 0, 1);
    p.y += TWIST * u * v + SKIN;
    // it rests on three corners only; the rest of the floor is held just clear, so it never
    // flickers against the ground
    const contact = name === "floor" && Math.abs(Math.abs(p.x) - REST_X) < 1 && Math.abs(Math.abs(p.z) - REST_Z) < 1
      && !(p.x > 0 && p.z > 0);
    if (contact) p.y = 0;
  }
  return pts;
}

function buildGeometry() {
  const floor = ring("floor", 2, [DENT_X]);
  const front = [112, DENT_X, -52];
  const wall = ring("wall", 3, front);
  const crest = ring("crest", 3, front);
  const lip = ring("lip", 3, front);
  const tris = [];                   // {p:[a,b,c], g: smoothing group}

  // floor: strips across, from left to right, no centre point
  const chain = (test) => floor.filter(test).sort((a, b) => a.x - b.x || Math.abs(a.z) - Math.abs(b.z));
  const near = chain((p) => p.t < 2), far = chain((p) => p.t >= 2);
  let i = 0, j = 0;
  while (i < near.length - 1 || j < far.length - 1) {
    const takeNear = j >= far.length - 1 || (i < near.length - 1 && near[i + 1].x <= far[j + 1].x);
    if (takeNear) { tris.push({ p: [near[i], near[i + 1], far[j]], g: 0 }); i++; }
    else { tris.push({ p: [near[i], far[j + 1], far[j]], g: 0 }); j++; }
  }

  // bands between rings, stitched by position round the outline
  const band = (A, B, g) => {
    const a = [...A, { ...A[0], t: 4 }], b = [...B, { ...B[0], t: 4 }];
    let i = 0, j = 0;
    while (i < a.length - 1 || j < b.length - 1) {
      const takeA = j >= b.length - 1 || (i < a.length - 1 && a[i + 1].t <= b[j + 1].t);
      if (takeA) { tris.push({ p: [a[i], b[j], a[i + 1]], g }); i++; }
      else { tris.push({ p: [a[i], b[j], b[j + 1]], g }); j++; }
    }
  };
  band(floor, wall, 1);
  band(wall, crest, 2);
  band(crest, lip, 2);

  // wind everything so the front is the inside of the tray (and the outside of the rim)
  const v = (p) => new THREE.Vector3(p.x, p.y, p.z);
  const normal = (t) => v(t.p[1]).sub(v(t.p[0])).cross(v(t.p[2]).sub(v(t.p[0])));
  const flipFloor = normal(tris[0]).y < 0;
  if (flipFloor) for (const t of tris) if (t.g === 0) t.p.reverse();
  const firstBand = tris.find((t) => t.g === 1);
  if (normal(firstBand).y < 0) for (const t of tris) if (t.g !== 0) t.p.reverse();
  for (const t of tris) t.n = normal(t);

  // normals: hard at floor/wall, wall/rim and at the buckle crease, smooth elsewhere
  const key = (p, g) => `${g}:${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}`;
  const at = new Map();
  for (const t of tris) for (const p of t.p) {
    const k = key(p, t.g);
    if (!at.has(k)) at.set(k, []);
    at.get(k).push(t);
  }
  const limit = [Math.cos(0.6), Math.cos(THREE.MathUtils.degToRad(33)), Math.cos(THREE.MathUtils.degToRad(100))];
  const pos = [], nor = [], uv = [];
  for (const t of tris) {
    const own = t.n.clone().normalize();
    for (const p of t.p) {
      const n = new THREE.Vector3();
      for (const o of at.get(key(p, t.g))) if (o.n.clone().normalize().dot(own) >= limit[t.g]) n.add(o.n);
      n.normalize();
      pos.push(p.x, p.y, p.z);
      nor.push(n.x, n.y, n.z);
      uv.push(0.5 + p.fx / FLAT_W, 0.5 - p.fz / FLAT_H);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos.map((c) => c / 1000), 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return geo;
}

// ---------- texture ----------
const TW = 1024, TH = 768;
const FLAT_W = 484, FLAT_H = 363;  // mm covered by the texture

function hash(x, y, s) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, s) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy, s), b = hash(ix + 1, iy, s), c = hash(ix, iy + 1, s), d = hash(ix + 1, iy + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
// fractal noise about zero, roughly -0.5..0.5; size = largest blob in mm
function fbm(x, y, size, s, oct = 4) {
  let sum = 0, amp = 1, tot = 0;
  for (let o = 0; o < oct; o++) {
    sum += (noise(x / size, y / size, s + o * 17) - 0.5) * amp;
    tot += amp; amp *= 0.55; size /= 2.15;
  }
  return sum / tot * 1.5;
}
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function paint() {
  const canvas = document.createElement("canvas");
  canvas.width = TW; canvas.height = TH;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(TW, TH);
  const out = img.data;
  const c = [0, 0, 0];
  const mix = (col, a) => { for (let k = 0; k < 3; k++) c[k] += (col[k] - c[k]) * a; };
  const mul = (f) => { for (let k = 0; k < 3; k++) c[k] *= f; };

  for (let py = 0; py < TH; py++) {
    for (let px = 0; px < TW; px++) {
      const x = ((px + 0.5) / TW - 0.5) * FLAT_W;      // mm, +x right
      const z = ((py + 0.5) / TH - 0.5) * FLAT_H;      // mm, +z front
      // s: distance out from the floor edge along the flat blank (negative on the floor)
      const qx = Math.abs(x) - CX, qz = Math.abs(z) - CZ;
      const s = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - 30;

      // plain dark grey-brown steel: slow unevenness and a fine grain
      c[0] = 80; c[1] = 71; c[2] = 63;
      const slow = fbm(x, z, 95, 3, 4);
      mul(1 + slow * 0.2);
      const warm = fbm(x, z, 130, 9, 3);
      c[0] *= 1 + warm * 0.07; c[2] *= 1 - warm * 0.07;

      const n1 = fbm(x, z, 34, 21, 5), n2 = fbm(x, z, 9, 41, 3);

      // paler rubbed patch in the middle
      const pd = Math.hypot((x + 14) / 128, (z - 2) / 82) + n1 * 0.9 + n2 * 0.25;
      const pale = smooth(1.15, 0.35, pd);
      mix([122, 114, 102], pale * (0.72 + n2 * 0.35));

      // soft grime lying in the fold between floor and wall
      const fold = Math.exp(-(((s + 1) / 5) ** 2));
      mix([52, 40, 30], fold * (0.42 + n1 * 0.5));

      // rolled rim: rubbed crest, shadowed where it leaves the wall and under the roll
      mul(1 - 0.22 * Math.exp(-(((s - 23.5) / 1.8) ** 2)));
      mix([132, 122, 110], Math.exp(-(((s - 32.8) / 2.3) ** 2)) * Math.max(0, 0.42 + fbm(x, z, 60, 55, 3) * 0.9));
      mul(1 - 0.18 * smooth(37, 41.5, s));

      // rust along the back rim: one ragged band on the roll, running down the wall
      if (z < -70) {
        const along = smooth(-192, -140, x + n1 * 45) * smooth(178, 92, x + n1 * 60);
        if (along > 0) {
          const run = Math.max(0, fbm(x * 2.6, z * 0.35, 46, 71, 3)) * 34;      // streaks, long across the wall
          const reach = 15 - along * 7 - run * along + n1 * 22 + n2 * 8;        // how low it gets
          const m = smooth(reach - 7, reach + 7, s) * along * smooth(-70, -100, z);
          if (m > 0) {
            const tone = fbm(x, z, 17, 83, 4);
            const col = [83 + tone * 32, 55 + tone * 19, 37 + tone * 9];
            mix(col, m * 0.92);
            mix([48, 31, 22], m * smooth(0.02, 0.3, fbm(x, z, 24, 91, 4)) * 0.8);
            const pit = noise(x / 2.1, z / 2.1, 97);
            mul(1 - m * smooth(0.68, 0.9, pit) * 0.2);
          }
          // thin brown stain running on ahead of the rust
          const halo = smooth(reach - 20, reach, s) * (1 - m) * along * smooth(-70, -100, z);
          mix([84, 58, 40], halo * 0.45);
        }
      }

      // baked-on grease, thick in the corners, each corner its own amount
      {
        const right = x > 0, fr = z > 0;
        const amount = fr ? (right ? 0.9 : 1.12) : (right ? 1.05 : 0.86);
        const ax = (right ? 1 : -1) * 191, az = (fr ? 1 : -1) * 131;
        const d = Math.hypot(x - ax, z - az) / amount;
        // hugs the fold: creeps further along the edges than out over the floor
        const hug = Math.exp(-(((s - 2) / 22) ** 2));
        const g = d - hug * 22 + n1 * 55 + n2 * 17;
        const film = smooth(80, 34, g);
        if (film > 0) {
          mix([78, 47, 22], film * 0.86);                        // thin amber brown edge
          mix([35, 23, 14], smooth(56, 20, g + n2 * 12) * 0.95); // thick dark film
          const crust = smooth(42, 12, g);
          const bump = fbm(x, z, 6.5, 111, 3) - fbm(x + 1.4, z + 1.4, 6.5, 111, 3);
          mul(1 + bump * crust * 1.1);
          mix([64, 40, 20], crust * smooth(0.05, 0.3, fbm(x, z, 15, 131, 3)) * 0.55);
        }
      }

      // the buckle: a soft crease running in from the fold, light one side and dark the other
      if (z > 70) {
        const t = smooth(70, 125, z);
        const off = x - DENT_X - (150 - z) * 0.12 + fbm(x, z, 30, 141, 3) * 5;
        mul(1 + t * 0.24 * Math.exp(-(((off + 3.2) / 3) ** 2)) - t * 0.26 * Math.exp(-(((off - 2.6) / 2.8) ** 2)));
        // two shallow folds spreading over the floor from the pushed edge
        for (const [ex, ez] of [[-48, 62], [108, 78]]) {
          const x0 = DENT_X, z0 = 126, dx = ex - x0, dz = ez - z0, len = Math.hypot(dx, dz);
          const u = ((x - x0) * dx + (z - z0) * dz) / (len * len);
          if (u > 0 && u < 1) {
            const e = ((x - x0) * dz - (z - z0) * dx) / len * Math.sign(dx);
            const a = (1 - u) * smooth(0, 0.12, u);
            mul(1 + a * (0.2 * Math.exp(-(((e + 3) / 3) ** 2)) - 0.2 * Math.exp(-(((e - 3) / 3) ** 2))));
          }
        }
      }

      // fine grain, about 2 px
      const grain = (noise(px / 1.7, py / 1.7, 201) - 0.5) * 0.11 + (noise(px / 4.3, py / 4.3, 211) - 0.5) * 0.05;
      mul(1 + grain);

      const o = (py * TW + px) * 4;
      out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2]; out[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  const material = new THREE.MeshStandardMaterial({
    map: paint(), metalness: 0.42, roughness: 0.52, side: THREE.DoubleSide,
  });
  const sheet = new THREE.Mesh(buildGeometry(), material);
  sheet.name = "sheet";
  const group = new THREE.Group();
  group.name = "baking sheet";
  group.add(sheet);
  return group;
}
