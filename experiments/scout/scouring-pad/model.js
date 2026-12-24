// Steel wool scouring pad, found as junk: a flat pillow wound from ribbons of wire, one end rusted and crumbling,
// one ribbon come loose into a curl.
import * as THREE from "three";

const S = 512;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (x, y, z) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return l(
    l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v),
    l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v), w) * 2 - 1;
}
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/* ---------- body: a soap-bar pillow ---------- */
const HX = 0.0425, HZ = 0.0325, CR = 0.0155, TOPY = 0.026;
// ring: how far in from the outline, height
const RINGS = [[0.0052, 0.0000], [0.0005, 0.0068], [0.0000, 0.0188], [0.0058, TOPY]];

// rounded rectangle, three points a corner, plus one on the -X end for the crumbled notch
function outline(inset) {
  const hx = HX - inset, hz = HZ - inset, r = CR - inset * 0.6;
  const pts = [];
  [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sz], q) => {
    for (let n = 0; n < 3; n++) {
      const a = ((q + 1 / 6 + n / 3) * Math.PI) / 2;
      const nx = Math.cos(a), nz = Math.sin(a);
      pts.push({ x: sx * (hx - r) + nx * r, z: sz * (hz - r) + nz * r, nx, nz });
    }
    if (q === 1) pts.push({ x: -hx, z: 0.0015, nx: -1, nz: 0 });
  });
  return pts;
}

/* ---------- texture layout (pixels) ---------- */
const NET = { x: 256, y: 217, s: 3900 }; // top and sides unfolded flat, pixels per metre
const RIB = { x: 2, y: 440, w: 296, h: 68 }; // the loose ribbon
const LOOP = { x: 304, y: 440, w: 102, h: 70 }; // two wire loops side by side: grey, rust
const uv = (px, py) => [px / S, 1 - py / S];

export default function make() {
  const rand = rng(17);
  const flatRings = RINGS.map(([d]) => outline(d));
  const N = flatRings[0].length;
  const R = flatRings.map((ring, k) => ring.map((p) => V(p.x, RINGS[k][1], p.z)));
  // the crumbled end: bites out of the -X edge (columns 5 to 8 run along it)
  const bite = (k, i, dx, dy, dz) => R[k][i].add(V(dx, dy, dz));
  bite(2, 6, 0.0050, -0.0022, 0.0004); bite(3, 6, 0.0030, -0.0010, 0); bite(1, 6, 0.0022, 0, 0);
  bite(2, 7, 0.0002, 0.0004, -0.0016); bite(2, 5, 0.0008, -0.0012, -0.0006);
  bite(1, 8, 0.0016, 0.0004, 0.0010); bite(0, 6, 0.0022, 0, 0);
  // the thumb dent, off centre
  const DENT = { x: 0.0095, z: -0.0035 };
  const dent = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.35;
    dent.push(V(DENT.x + Math.cos(a) * 0.0138, TOPY - 0.0002, DENT.z + Math.sin(a) * 0.0112));
  }
  const pit = V(DENT.x - 0.001, TOPY - 0.0058, DENT.z);

  // where each vertex lands on the unfolded sheet
  const net = (x, z) => [NET.x + x * NET.s, NET.y + z * NET.s];
  const verts = [], rt = [];
  const vert = (p, t, n = V(0, 0, 0)) => verts.push({ p, t, n }) - 1;
  // a side vertex unfolds straight out from one of the four sides; at a corner it has a place on each
  const placed = new Map(), shared = new Map();
  const side = (k, i, turn) => {
    const key = `${k},${i},${turn}`, at = `${k},${i}`;
    if (!placed.has(key)) {
      let d = 0;
      for (let q = 3; q > k; q--) d += Math.hypot(RINGS[q][0] - RINGS[q - 1][0], RINGS[q][1] - RINGS[q - 1][1]);
      const p = flatRings[3][i];
      if (!shared.has(at)) shared.set(at, V(0, 0, 0));
      placed.set(key, vert(R[k][i], net(p.x + d * Math.round(Math.cos(turn)), p.z + d * Math.round(Math.sin(turn))), shared.get(at)));
    }
    return placed.get(key);
  };
  flatRings[3].forEach((_, i) => { rt[i] = side(3, i, 0); });
  const dv = dent.map((p) => vert(p, net(p.x, p.z)));
  const pv = vert(pit, net(pit.x, pit.z));
  // the bottom borrows the paint of the top
  const under = R[0].map((p) => vert(p, net(p.x, p.z)));

  const faces = [], bottom = [];
  for (let k = 0; k < 3; k++) {
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N, A = flatRings[0][i], B = flatRings[0][j];
      const turn = (Math.round(Math.atan2(A.nz + B.nz, A.nx + B.nx) / (Math.PI / 2)) * Math.PI) / 2;
      faces.push([side(k, i, turn), side(k + 1, i, turn), side(k, j, turn)],
        [side(k, j, turn), side(k + 1, i, turn), side(k + 1, j, turn)]);
    }
  }
  // flat underside, no centre point
  for (let a = 0, b = N - 1, flip = true; b - a > 1; flip = !flip) {
    if (flip) { bottom.push([under[a], under[a + 1], under[b]]); a++; } else { bottom.push([under[a], under[b - 1], under[b]]); b--; }
  }
  // top: stitch the edge ring to the lip of the dent, going round both
  const ang = (p) => (Math.atan2(p.z - DENT.z, p.x - DENT.x) + Math.PI * 4) % (Math.PI * 2);
  const order = (list, pts) => {
    const at = list.map((_, i) => i).sort((a, b) => ang(pts[a]) - ang(pts[b]));
    return { id: at.map((i) => list[i]), a: at.map((i) => ang(pts[i])) };
  };
  const o = order(rt, R[3]), d = order(dv, dent);
  for (let i = 0, j = 0; i < N || j < 5;) {
    const oa = o.a[(i + 1) % N] + (i + 1 >= N ? Math.PI * 2 : 0);
    const da = d.a[(j + 1) % 5] + (j + 1 >= 5 ? Math.PI * 2 : 0);
    if (j >= 5 || (i < N && oa <= da)) {
      faces.push([d.id[j % 5], o.id[(i + 1) % N], o.id[i % N]]); i++;
    } else {
      faces.push([d.id[j % 5], d.id[(j + 1) % 5], o.id[i % N]]); j++;
    }
  }
  for (let j = 0; j < 5; j++) faces.push([pv, d.id[(j + 1) % 5], d.id[j]]);

  for (const f of [...faces, ...bottom]) {
    const [a, b, c] = f.map((i) => verts[i].p);
    const n = V(0, 0, 0).subVectors(b, a).cross(V(0, 0, 0).subVectors(c, a));
    f.forEach((i) => verts[i].n.add(n));
  }
  verts.forEach((v) => v.n.normalize());
  // shade the dent as a hollow: its lip leans in towards the bottom
  dv.forEach((i) => verts[i].n.set(pit.x - verts[i].p.x, 0, pit.z - verts[i].p.z).normalize().multiplyScalar(0.30).add(V(0, 1, 0)).normalize());
  verts[pv].n.set(0, 1, 0);

  const pos = [], nor = [], uvs = [];
  const push = (p, n, t) => { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uvs.push(...uv(t[0], t[1])); };
  for (const f of [...faces, ...bottom]) f.forEach((i) => push(verts[i].p, verts[i].n, verts[i].t));
  const tris = faces.map((f) => ({ p: f.map((i) => verts[i].p), n: f.map((i) => verts[i].n), t: f.map((i) => verts[i].t) }));

  /* ---------- one ribbon come loose from the +X end, curled on the ground ---------- */
  const curl = [V(0.0418, 0.0100, 0.0060), V(0.0462, 0.0014, 0.0088)];
  for (let n = 1; n <= 5; n++) {
    const a = -Math.PI / 2 + n * 0.84;
    curl.push(V(0.0475 + Math.cos(a) * 0.0062, [0.0008, 0.0008, 0.0010, 0.0022, 0.0050][n - 1], 0.0178 + Math.sin(a) * 0.0090));
  }
  const length = curl.map((p, i) => (i ? p.distanceTo(curl[i - 1]) : 0));
  for (let i = 1; i < length.length; i++) length[i] += length[i - 1];
  const edges = curl.map((p, i) => {
    const dir = V(0, 0, 0).subVectors(curl[Math.min(curl.length - 1, i + 1)], curl[Math.max(0, i - 1)]).setY(0).normalize();
    const side = V(-dir.z, 0, dir.x);
    const half = [0.0046, 0.0042, 0.0040, 0.0040, 0.0039, 0.0038, 0.0035][i];
    const bank = [0, 0.0006, 0.0016, 0.0026, 0.0028, 0.0022, 0.0012][i];
    const u = RIB.x + (length[i] / length[length.length - 1]) * RIB.w;
    return [
      { p: p.clone().addScaledVector(side, -half).add(V(0, bank, 0)), t: [u, RIB.y + 2] },
      { p: p.clone().addScaledVector(side, half).setY(Math.max(0.0002, p.y - bank * 0.25)), t: [u, RIB.y + RIB.h - 2] },
    ];
  });
  const lit = V(0, 1, 0);
  const sheet = (a, b, c) => {
    const n = V(0, 0, 0).subVectors(b.p, a.p).cross(V(0, 0, 0).subVectors(c.p, a.p)).normalize();
    const tri = n.y < 0 ? [a, c, b] : [a, b, c];
    if (n.y < 0) n.negate();
    const soft = n.clone().add(V(0, 0.5, 0)).normalize();
    tri.forEach((v) => push(v.p, soft, v.t));
  };
  for (let i = 0; i + 1 < curl.length; i++) {
    sheet(edges[i][0], edges[i][1], edges[i + 1][0]);
    sheet(edges[i + 1][0], edges[i][1], edges[i + 1][1]);
  }

  /* ---------- a few fine wires crossing the corners, where the outline turns hardest ---------- */
  // ring, the corner's two outer columns, how far out, lift, picture (0 grey, 1 rust)
  const WIRES = [
    [2, 7, 9, 0.0027, 0.45, 1], [1, 7, 9, 0.0024, -0.45, 1], [2, 10, 12, 0.0028, 0.40, 0],
    [1, 10, 12, 0.0025, -0.40, 0], [2, 3, 5, 0.0025, 0.35, 1], [1, 3, 5, 0.0025, -0.30, 1],
  ];
  for (const [k, i, j, reach, lift, cell] of WIRES) {
    const a = R[k][i], b = R[k][j], mid = R[k][i + 1];
    const out = V(flatRings[k][i + 1].nx, lift, flatRings[k][i + 1].nz).normalize();
    const x0 = LOOP.x + cell * (LOOP.w + 2), y1 = LOOP.y + LOOP.h - 2;
    sheet(
      { p: a.clone(), t: [x0 + 1, y1] },
      { p: b.clone(), t: [x0 + LOOP.w - 1, y1] },
      { p: mid.clone().addScaledVector(out, reach), t: [x0 + LOOP.w / 2, LOOP.y + 1] },
    );
  }

  const { map, normalMap } = paint(tris, rand);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);

  const mat = new THREE.MeshStandardMaterial({
    map, normalMap, alphaTest: 0.42, side: THREE.DoubleSide,
    roughness: 0.62, metalness: 0.28,
  });
  mat.normalScale.set(0.4, 0.4);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "scouring_pad";
  const g = new THREE.Group();
  g.name = "scouring_pad";
  g.add(mesh);
  return g;
}

/* ---------- paint ---------- */
const canvas = () => { const c = document.createElement("canvas"); c.width = c.height = S; return c; };

// ribbon edges along X (metres): eight bands of unlike width
const BANDS = [-0.0440, -0.0322, -0.0226, -0.0108, 0.0002, 0.0118, 0.0206, 0.0322, 0.0440];
const TONE = [0.00, 0.03, -0.05, 0.05, -0.02, 0.04, -0.04, 0.02];
const LEAN = [0, 0.05, -0.04, 0.07, 0.02, -0.06, 0.03, -0.02, 0];
function paint(tris, rand) {
  const hc = canvas(), h = hc.getContext("2d", { willReadFrequently: true });
  h.fillStyle = "rgb(128,128,128)";
  h.fillRect(0, 0, S, S);
  h.lineCap = "round";
  const grey = (v, a) => `rgba(${v},${v},${v},${a})`;
  // dark pinholes between the wires
  for (let q = 0; q < 5200; q++) {
    h.fillStyle = grey(18, 0.45 + rand() * 0.4);
    h.fillRect(rand() * S, rand() * (RIB.y - 4), 1 + rand(), 1 + rand());
  }
  // one-pixel wires: shallow waves and small loops, mostly along the band, crossing freely
  for (let q = 0; q < 7000; q++) {
    const x = rand() * S, y = rand() * (RIB.y - 4);
    const dir = Math.PI / 2 + (rand() - 0.5) * 1.15 + noise(x / 40, y / 40, 6) * 0.3;
    const len = 12 + rand() * 19, ux = Math.cos(dir), uy = Math.sin(dir);
    const at = (along, side) => [x + ux * along - uy * side, y + uy * along + ux * side];
    const light = rand() < 0.58;
    h.strokeStyle = grey(Math.round(light ? 180 + rand() * 65 : 40 + rand() * 50), 0.55 + rand() * 0.4);
    h.lineWidth = 1;
    h.beginPath();
    h.moveTo(...at(0, 0));
    const amp = (rand() < 0.5 ? -1 : 1) * (2 + rand() * 3);
    if (rand() < 0.16) {
      h.bezierCurveTo(...at(len * 0.9, amp), ...at(len * 0.1, amp * 1.6), ...at(len * 0.75, -amp * 0.3));
    } else {
      h.bezierCurveTo(...at(len * 0.33, amp), ...at(len * 0.66, -amp), ...at(len, 0));
    }
    h.stroke();
  }
  // glints
  for (let q = 0; q < 1500; q++) {
    const x = rand() * S, y = rand() * (RIB.y - 4), dir = Math.PI / 2 + (rand() - 0.5) * 1.8;
    h.strokeStyle = grey(255, 0.95);
    h.lineWidth = 1.1;
    h.beginPath();
    h.moveTo(x, y);
    h.lineTo(x + Math.cos(dir) * (2 + rand() * 2), y + Math.sin(dir) * (2 + rand() * 2));
    h.stroke();
  }
  const H = h.getImageData(0, 0, S, S).data;
  const cc = canvas(), c = cc.getContext("2d", { willReadFrequently: true });
  c.fillStyle = "rgb(112,110,106)";
  c.fillRect(0, 0, S, RIB.y - 4);
  const img = c.getImageData(0, 0, S, S), D = img.data;
  const relief = new Float32Array(S * S);
  const done = new Uint8Array(S * S);

  const colourAt = (p, n, i) => {
    const k = (s, o) => noise(p.x * s + o, p.y * s + o * 2, p.z * s - o);
    // how far round the pad, the way the ribbons are wound
    const turn = Math.atan2((p.y - 0.013) * 2.4, p.z) * 0.027;

    // --- the winding: which ribbon, and how far across it
    const x = p.x + 0.0008 * noise(turn * 80, p.x * 60, 4) + 0.0004 * noise(turn * 300, p.x * 140, 14);
    let b = 0, lo = BANDS[0], hi = BANDS[8];
    for (; b < 8; b++) {
      lo = BANDS[b] + LEAN[b] * p.z;
      hi = BANDS[b + 1] + LEAN[b + 1] * p.z;
      if (x < hi || b === 7) break;
    }
    const t = Math.min(1, Math.max(0, (x - lo) / (hi - lo)));
    const gap = Math.exp(-((t / 0.15) ** 2)) * (0.45 + 0.55 * smooth(-0.35, 0.15, noise(turn * 240, b * 3.7, 21))); // shadow under the ribbon that overlaps this one
    const lip = Math.exp(-(((t - 0.86) / 0.10) ** 2));
    const crown = Math.sin(Math.PI * t);
    const fine = (H[i * 4] - 128) / 128;
    let shade = 1 + TONE[b] * 0.7 + 0.27 * crown - 0.15 - 0.22 * gap + 0.04 * lip + 0.48 * fine;
    let height = crown * 0.8 - gap * 0.35 + fine * 0.30;
    let film = gap;

    // --- the short ends: the same layers, seen as a flattened spiral
    const end = smooth(0.50, 0.80, Math.abs(n.x));
    if (end > 0) {
      const u = p.z - Math.max(-0.019, Math.min(0.019, p.z)), v = p.y - 0.0128;
      const rr = Math.hypot(u, v) / 0.0125;
      const th = Math.atan2(v, u);
      const layer = rr * 2.5 - th / (Math.PI * 2) + 0.09 * noise(p.z * 260, p.y * 260, 8);
      const f = layer - Math.floor(layer);
      const slit = Math.exp(-((Math.min(f, 1 - f) / 0.14) ** 2));
      const s2 = 1.00 - 0.34 * slit * (0.3 + 0.7 * smooth(-0.35, 0.15, noise(p.z * 260, p.y * 500, 27))) +
        0.18 * Math.sin(Math.PI * f) + 0.46 * fine;
      shade += (s2 - shade) * end;
      height += (Math.sin(Math.PI * f) * 0.5 - slit * 0.35 + fine * 0.32 - height) * end;
    }

    // --- dull grey steel, a little uneven
    let col = [112, 113, 111].map((v) => v * (1 + k(75, 1) * 0.022 + k(210, 5) * 0.012));
    // a dried soap film left between the ribbons in the middle
    const soap = smooth(0.026, 0.008, Math.abs(p.x - 0.002) + 0.006 * k(130, 67)) * smooth(0.016, 0.024, p.y) *
      Math.min(1, film * 1.5) * smooth(-0.35, 0.25, k(230, 71));
    col = mix(col, [176, 173, 162], soap * 0.35);
    shade += soap * 0.04;

    // --- rust from the -X end, fading into the grey wire by wire over a third of the pad
    const fade = (-p.x - 0.0095) / 0.027 + 0.22 * k(90, 23);
    const byWire = 0.34 * noise(p.x * 650, turn * 70, 13) + 0.20 * k(420, 31) - 0.20 * fine;
    const rust = smooth(0.05, 0.95, fade + byWire) * 0.93;
    let brown = mix([104, 82, 68], [76, 62, 54], smooth(-0.3, 0.5, k(140, 41) + 0.4 * k(390, 43)));
    brown = mix(brown, [118, 90, 70], smooth(0.1, 0.65, k(100, 47) + 0.3 * k(430, 53)) * 0.7);
    col = mix(col, brown, rust);
    // crumbled: soft little hollows towards the very end
    const crumb = smooth(0.10, 0.60, k(300, 59) + 0.55 * k(800, 61)) * smooth(0.55, 1.15, fade);
    col = mix(col, [62, 49, 42], crumb * 0.55);

    const low = 1 - 0.20 * smooth(0.010, 0.0, p.y);
    const du = (p.x - 0.0095) / 0.0140, dv = (p.z + 0.0035) / 0.0114;
    const hollow = p.y > 0.015 ? smooth(1.15, 0.15, Math.hypot(du, dv)) : 0;
    const dentShade = 1 - hollow * (0.17 + 0.10 * Math.max(-1, Math.min(1, -du - dv)));
    const s3 = (1 + (shade - 1) * (1 - 0.22 * rust) + rust * 0.09 * k(900, 83)) * low * dentShade;
    relief[i] = height - crumb * 0.5 + rust * k(1100, 3) * 0.2;
    return col.map((v) => v * s3);
  };

  const P = V(0, 0, 0), Nn = V(0, 0, 0);
  // first the faces themselves, then a margin round them
  for (const pad of [0, 3.5]) {
    for (const { p, n, t } of tris) {
      const [a, b, d] = t;
      const area = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
      if (Math.abs(area) < 1e-6) continue;
      const tol = [Math.hypot(d[0] - b[0], d[1] - b[1]), Math.hypot(a[0] - d[0], a[1] - d[1]), Math.hypot(b[0] - a[0], b[1] - a[1])]
        .map((l) => (pad * l) / Math.abs(area) + 1e-6);
      const xs = t.map((q) => q[0]), ys = t.map((q) => q[1]);
      for (let y = Math.max(0, Math.floor(Math.min(...ys) - pad)); y <= Math.min(RIB.y - 5, Math.ceil(Math.max(...ys) + pad)); y++) {
        for (let x = Math.max(0, Math.floor(Math.min(...xs) - pad)); x <= Math.min(S - 1, Math.ceil(Math.max(...xs) + pad)); x++) {
          const i = y * S + x;
          if (done[i]) continue;
          const px = x + 0.5, py = y + 0.5;
          const e = (m, q) => ((q[0] - m[0]) * (py - m[1]) - (q[1] - m[1]) * (px - m[0])) / area;
          const wa = e(b, d), wb = e(d, a), wc = e(a, b);
          if (wa < -tol[0] || wb < -tol[1] || wc < -tol[2]) continue;
          P.set(0, 0, 0).addScaledVector(p[0], wa).addScaledVector(p[1], wb).addScaledVector(p[2], wc);
          Nn.set(0, 0, 0).addScaledVector(n[0], wa).addScaledVector(n[1], wb).addScaledVector(n[2], wc).normalize();
          const col = colourAt(P, Nn, i);
          D[i * 4] = col[0]; D[i * 4 + 1] = col[1]; D[i * 4 + 2] = col[2]; D[i * 4 + 3] = 255;
          done[i] = 1;
        }
      }
    }
  }
  c.putImageData(img, 0, 0);
  c.clearRect(0, RIB.y - 3, S, S - RIB.y + 3);
  c.lineCap = "round";

  // the loose ribbon: separate wires running its length, open between
  const greys = ["#6c6d6a", "#505150", "#868782", "#5f605d"];
  c.save();
  c.beginPath();
  c.rect(RIB.x, RIB.y, RIB.w, RIB.h);
  c.clip();
  for (let s = 0; s < 13; s++) {
    const y = RIB.y + 5 + (s / 12) * (RIB.h - 10);
    c.strokeStyle = greys[s % 4];
    c.lineWidth = 2.4 + rand() * 1.4;
    c.beginPath();
    c.moveTo(RIB.x, y);
    for (let n = 1; n <= 16; n++) {
      const x = RIB.x + (n / 16) * RIB.w;
      c.quadraticCurveTo(x - RIB.w / 32, y + (rand() - 0.5) * 17, x, y + (rand() - 0.5) * 9);
    }
    c.stroke();
  }
  for (let s = 0; s < 14; s++) { // crossing wires that hold it together
    const x = RIB.x + ((s + rand() * 0.6) / 14) * RIB.w;
    c.strokeStyle = greys[(s + 1) % 4];
    c.lineWidth = 1.7;
    c.beginPath();
    c.moveTo(x, RIB.y + 5 + rand() * 10);
    c.quadraticCurveTo(x + 10, RIB.y + RIB.h / 2, x + 14 + rand() * 18, RIB.y + RIB.h - 5 - rand() * 10);
    c.stroke();
  }
  // still matted where it leaves the pad
  for (let s = 0; s < 34; s++) {
    const y = RIB.y + 4 + rand() * (RIB.h - 8);
    c.strokeStyle = greys[s % 4];
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(RIB.x, y);
    c.lineTo(RIB.x + 8 + rand() * 40, y + (rand() - 0.5) * 12);
    c.stroke();
  }
  c.restore();

  // single wires, each one loop
  [["#8b8c88", "#6a6b67"], ["#776052", "#5f4e43"]].forEach((tones, cell) => {
    const x = LOOP.x + cell * (LOOP.w + 2), y = LOOP.y + LOOP.h - 2, w = LOOP.w;
    c.lineWidth = 3;
    // three springy arches, one with a small kink in it
    [[-22, 0], [8, 1], [30, 0]].forEach(([top, kink], n) => {
      c.strokeStyle = tones[n % 2];
      c.beginPath();
      c.moveTo(x + 2 + n * 3, y);
      if (kink) {
        c.bezierCurveTo(x + 12, y - 30, x + 40, y - 52, x + 60, y - 36);
        c.bezierCurveTo(x + 70, y - 24, x + 48, y - 20, x + 50, y - 34);
        c.bezierCurveTo(x + 54, y - 46, x + 82, y - 24, x + w - 5, y);
      } else {
        c.bezierCurveTo(x + 22, y - 68 + top + 14, x + w - 34, y - 44 + top, x + w - 3 - n * 3, y);
      }
      c.stroke();
    });
    // heavier where they leave the pad, so none floats
    c.lineWidth = 7;
    c.strokeStyle = tones[0];
    c.beginPath();
    c.moveTo(x + 2, y);
    c.lineTo(x + 14, y - 17);
    c.moveTo(x + w - 3, y);
    c.lineTo(x + w - 16, y - 18);
    c.stroke();
  });

  // normal map from the height of the wires and ribbons
  const nc = canvas(), g = nc.getContext("2d");
  const out = g.createImageData(S, S), O = out.data;
  const at = (x, y) => relief[y * S + x];
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = y * S + x;
      let dx = 0, dy = 0;
      if (y > 0 && y < S - 1 && x > 0 && x < S - 1 && done[i] && done[i + 1] && done[i - 1] && done[i + S] && done[i - S]) {
        dx = (at(x + 1, y) - at(x - 1, y)) * 0.8;
        dy = (at(x, y + 1) - at(x, y - 1)) * 0.8;
      }
      const l = Math.hypot(dx, dy, 1);
      O[i * 4] = 128 - (dx / l) * 127;
      O[i * 4 + 1] = 128 + (dy / l) * 127;
      O[i * 4 + 2] = 128 + (1 / l) * 127;
      O[i * 4 + 3] = 255;
    }
  }
  g.putImageData(out, 0, 0);

  const map = new THREE.CanvasTexture(cc);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(nc);
  normalMap.anisotropy = 8;
  return { map, normalMap };
}
