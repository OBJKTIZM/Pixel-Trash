import * as THREE from "three";

// A slotted turner, 330 mm long, left in a drawer. Lies along X: blade +X, handle -X.
// It rests on the blade's front edge and the melted end of the handle.
const mm = 0.001;
const TEX = 512;

// atlas rectangles, in pixels: x, y, width, height
const R = {
  blade: [0, 0, 320, 256],
  neck: [328, 0, 184, 176],
  handle: [0, 264, 512, 248],
};
const uv = (r, s, t) => [(r[0] + s * r[2]) / TEX, 1 - (r[1] + t * r[3]) / TEX];

// ---------- mesh helpers ----------
class Soup {
  constructor() { this.p = []; this.n = []; this.u = []; }
  // a triangle wound so that its face points along "out"; normals optional (smooth)
  tri(pts, uvs, out, normals) {
    const [a, b, c] = pts;
    const face = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    const order = face.dot(out) < 0 ? [0, 2, 1] : [0, 1, 2];
    face.normalize().multiplyScalar(order[1] === 2 ? -1 : 1);
    for (const i of order) {
      this.p.push(pts[i].x, pts[i].y, pts[i].z);
      const n = normals ? normals[i] : face;
      this.n.push(n.x, n.y, n.z);
      this.u.push(...uvs[i]);
    }
  }
  quad(p, t, out, n) {
    this.tri([p[0], p[1], p[2]], [t[0], t[1], t[2]], out, n && [n[0], n[1], n[2]]);
    this.tri([p[0], p[2], p[3]], [t[0], t[2], t[3]], out, n && [n[0], n[2], n[3]]);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    return g;
  }
}
const V = (x, y, z) => new THREE.Vector3(x * mm, y * mm, z * mm);

// ---------- blade frame: u runs from the neck to the front edge, v across ----------
const TILT = THREE.MathUtils.degToRad(8);
const du = new THREE.Vector3(Math.cos(TILT), -Math.sin(TILT), 0);
const up = new THREE.Vector3(Math.sin(TILT), Math.cos(TILT), 0);
const O = V(165 - 100 * Math.cos(TILT), 100 * Math.sin(TILT) + Math.cos(TILT), 0);
const at = (u, v, off) =>
  O.clone().addScaledVector(du, u * mm).addScaledVector(up, off * mm).add(new THREE.Vector3(0, 0, v * mm));
const bladeUV = (u, v) => uv(R.blade, u / 100, (v + 40) / 80);

const A = [0, 9], B = [22, 36], K = [71, 39], C = [96, 36], L = [100, 13],
  E = [100, -33], F = [93, -40], G = [22, -36], H = [0, -9];
const LIFT = 19; // the bent corner
const off = (q, side) => (q === C ? LIFT : 0) + side;
const slot = (v) => [[31, v - 3], [35, v + 4], [84, v + 4], [80, v - 3]];
const SLOTS = [slot(-19), slot(-0.5), slot(18)];

function buildBlade(s) {
  const main = [A, B, K, L, E, F, G, H];
  const all = [...main, ...SLOTS.flat()];
  const v2 = (q) => new THREE.Vector2(q[0], q[1]);
  const tris = THREE.ShapeUtils.triangulateShape(main.map(v2), SLOTS.map((h) => h.map(v2)));
  for (const side of [1, -1]) {
    const out = up.clone().multiplyScalar(side);
    const face = (q) => s.tri(q.map((p) => at(p[0], p[1], off(p, side))), q.map((p) => bladeUV(p[0], p[1])), out);
    tris.forEach((t) => face(t.map((i) => all[i])));
    face([K, C, L]);
  }
  const wall = (a, b, out) => {
    // the lower edge samples 2 mm further in, so the paint is not stretched
    const inU = -(out.dot(du)) * 2, inV = -out.z * 2;
    s.quad(
      [at(a[0], a[1], off(a, 1)), at(b[0], b[1], off(b, 1)), at(b[0], b[1], off(b, -1)), at(a[0], a[1], off(a, -1))],
      [bladeUV(a[0], a[1]), bladeUV(b[0], b[1]), bladeUV(b[0] + inU, b[1] + inV), bladeUV(a[0] + inU, a[1] + inV)],
      out
    );
  };
  const dir = (u, v) => du.clone().multiplyScalar(u).add(new THREE.Vector3(0, 0, v)).normalize();
  // outline, without the rear edge where the neck grows out
  const rim = [A, B, K, C, L, E, F, G, H];
  for (let i = 0; i < rim.length - 1; i++) {
    const a = rim[i], b = rim[i + 1];
    wall(a, b, dir(-(b[1] - a[1]), b[0] - a[0]));
  }
  // slot walls face into their slot
  for (const h of SLOTS) {
    const cu = h.reduce((n, q) => n + q[0] / 4, 0), cv = h.reduce((n, q) => n + q[1] / 4, 0);
    for (let i = 0; i < 4; i++) {
      const a = h[i], b = h[(i + 1) % 4];
      let n = [b[1] - a[1], -(b[0] - a[0])];
      if (n[0] * (cu - (a[0] + b[0]) / 2) + n[1] * (cv - (a[1] + b[1]) / 2) < 0) n = [-n[0], -n[1]];
      wall(a, b, dir(n[0], n[1]));
    }
  }
}

// ---------- handle path ----------
// x, y of the centre line, width, height, sideways sag
const HANDLE = [
  { x: -10, y: 36.5, w: 20, h: 13, z: 0 },
  { x: -119, y: 26.5, w: 30, h: 18, z: 0 },
  { x: -156, y: 8.5, w: 29, h: 15, z: 2.5 },
];
const TIP = V(-165, 7.2, 5);
const ringAxis = (i) => {
  const a = HANDLE[Math.max(0, i - 1)], b = HANDLE[Math.min(HANDLE.length - 1, i + 1)];
  return new THREE.Vector3(b.x - a.x, b.y - a.y, 0).normalize(); // points to the tail
};

// ---------- neck: flat steel bar, cranked ----------
function buildNeck(s) {
  const rect = (c, dir, w, t) => {
    const n = new THREE.Vector3(-dir.y, dir.x, 0).normalize(); // "up" across the bar
    if (n.y < 0) n.negate();
    return [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([sz, sy]) =>
      c.clone().addScaledVector(n, (sy * t * mm) / 2).add(new THREE.Vector3(0, 0, (sz * w * mm) / 2)));
  };
  const pts = [O.clone(), V(41, 30.5, 0), V(23, 37.2, 0), V(-10, 36.5, 0)];
  const size = [[18, 2], [11, 3.4], [11, 3.9], [12, 4.5]];
  const tan = pts.map((p, i) => new THREE.Vector3().subVectors(pts[Math.min(3, i + 1)], pts[Math.max(0, i - 1)]).normalize());
  const rings = pts.map((p, i) => rect(p, tan[i], size[i][0], size[i][1]));
  // first ring is the blade's own rear edge; last ring lies on the handle's front face
  rings[0] = [at(0, A[1], 1), at(0, H[1], 1), at(0, H[1], -1), at(0, A[1], -1)];
  const ax = ringAxis(0);
  rings[3] = rect(pts[3], ax, size[3][0], size[3][1]);

  const len = [0];
  for (let i = 1; i < 4; i++) len.push(len[i - 1] + pts[i].distanceTo(pts[i - 1]));
  for (let f = 0; f < 4; f++) {
    const g = (f + 1) % 4;
    const nrm = pts.map((p, i) => {
      const n = new THREE.Vector3(-tan[i].y, tan[i].x, 0).normalize();
      if (n.y < 0) n.negate();
      if (f === 0) return n;
      if (f === 2) return n.negate();
      return new THREE.Vector3(0, 0, f === 1 ? -1 : 1);
    });
    for (let i = 0; i < 3; i++) {
      const sa = len[i] / len[3], sb = len[i + 1] / len[3];
      const t0 = f / 4, t1 = (f + 1) / 4;
      s.quad(
        [rings[i][f], rings[i + 1][f], rings[i + 1][g], rings[i][g]],
        [uv(R.neck, sa, t0), uv(R.neck, sb, t0), uv(R.neck, sb, t1), uv(R.neck, sa, t1)],
        nrm[i].clone().add(nrm[i + 1]),
        [nrm[i], nrm[i + 1], nrm[i + 1], nrm[i]]
      );
    }
  }
}

function buildHandle(s) {
  const SIDES = 6;
  const rings = HANDLE.map((h, i) => {
    const ax = ringAxis(i);
    const n = new THREE.Vector3(-ax.y, ax.x, 0);
    if (n.y < 0) n.negate();
    const c = V(h.x, h.y, h.z);
    const pos = [], nor = [];
    for (let k = 0; k < SIDES; k++) {
      const th = THREE.MathUtils.degToRad(240 + k * 60);
      const cz = Math.cos(th), sy = Math.sin(th);
      pos.push(c.clone().addScaledVector(n, (sy / 0.866) * (h.h / 2) * mm).add(new THREE.Vector3(0, 0, cz * (h.w / 2) * mm)));
      const nn = n.clone().multiplyScalar(sy / h.h).add(new THREE.Vector3(0, 0, cz / h.w));
      nor.push(nn.normalize());
      // the melted end has run lopsided: low side spread out, top caved in
      if (i === 2) pos[k].add(V(...[[0, -0.5, -1], [1.5, 0, 0.5], [1, -1, 1], [1, -1, 0], [0, -2.5, 0], [1, -1.5, -0.5]][k]));
    }
    return { pos, nor, c, ax };
  });
  // the slumped end rests exactly on the ground, level with the blade's front edge
  const low = Math.min(...rings[2].pos.map((p) => p.y));
  for (const p of [...rings[2].pos, rings[2].c]) p.y -= low;
  const tip = TIP.clone().add(new THREE.Vector3(0, -low, 0));
  const along = [0];
  for (let i = 1; i < HANDLE.length; i++) along.push(along[i - 1] + rings[i].c.distanceTo(rings[i - 1].c));
  const total = along[2] + rings[2].c.distanceTo(tip);
  const H_ = R.handle;
  for (let i = 0; i < 2; i++)
    for (let k = 0; k < SIDES; k++) {
      const j = (k + 1) % SIDES;
      const a = rings[i], b = rings[i + 1];
      const s0 = along[i] / total, s1 = along[i + 1] / total;
      s.quad(
        [a.pos[k], b.pos[k], b.pos[j], a.pos[j]],
        [uv(H_, s0, k / 6), uv(H_, s1, k / 6), uv(H_, s1, (k + 1) / 6), uv(H_, s0, (k + 1) / 6)],
        a.nor[k].clone().add(a.nor[j]),
        [a.nor[k], b.nor[k], b.nor[j], a.nor[j]]
      );
    }
  // rounded, slumped end
  const last = rings[2];
  const tipN = new THREE.Vector3().subVectors(tip, last.c).normalize();
  for (let k = 0; k < SIDES; k++) {
    const j = (k + 1) % SIDES;
    const na = last.nor[k], nb = last.nor[j];
    s.tri(
      [last.pos[k], tip, last.pos[j]],
      [uv(H_, along[2] / total, k / 6), uv(H_, 1, (k + 0.5) / 6), uv(H_, along[2] / total, (k + 1) / 6)],
      na.clone().add(nb).add(tipN),
      [na.clone().add(tipN.clone().multiplyScalar(0.35)).normalize(), tipN,
       nb.clone().add(tipN.clone().multiplyScalar(0.35)).normalize()]
    );
  }
  // front face, around the neck
  const f = rings[0];
  const out = f.ax.clone().negate();
  const cap = (k) => uv(H_, 0.012 + 0.008 * Math.cos(k), 0.5 + 0.03 * Math.sin(k));
  for (let k = 1; k < SIDES - 1; k++)
    s.tri([f.pos[0], f.pos[k], f.pos[k + 1]], [cap(0), cap(k), cap(k + 1)], out);
}

// ---------- paint ----------
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (x, y) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const noise = (x, y) => {
  const xi = Math.floor(x), yi = Math.floor(y);
  const fx = x - xi, fy = y - yi;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
};
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.3 + 17, y * 2.3 + 5) * 0.3 + noise(x * 5.1 + 3, y * 5.1 + 29) * 0.15;
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];

const STEEL = [126, 127, 122];
const RED = [88, 34, 33];

function paint() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const g = canvas.getContext("2d");
  const img = g.createImageData(TEX, TEX);

  // base colour with fine grain and slow unevenness
  const fill = (r, pad, shade) => {
    for (let y = r[1] - pad; y < r[1] + r[3] + pad; y++)
      for (let x = r[0] - pad; x < r[0] + r[2] + pad; x++) {
        if (x < 0 || y < 0 || x >= TEX || y >= TEX) continue;
        const c = shade(Math.min(1, Math.max(0, (x + 0.5 - r[0]) / r[2])), Math.min(1, Math.max(0, (y + 0.5 - r[1]) / r[3])), x, y);
        const grain = 1 + (noise(x / 1.6, y / 1.6) - 0.5) * 0.09 + (noise(x / 45, y / 45) - 0.5) * 0.14;
        const i = (y * TEX + x) * 4;
        img.data[i] = c[0] * grain;
        img.data[i + 1] = c[1] * grain;
        img.data[i + 2] = c[2] * grain;
        img.data[i + 3] = 255;
      }
  };

  // dull brown rust over a colour; k is how deep inside the patch we are
  const rust = (c, k, x, y) => {
    if (k <= 0) return c;
    const body = mix([112, 78, 52], [78, 53, 38], smooth(0.35, 0.7, fbm(x / 9, y / 9)));
    const pit = smooth(0.66, 0.8, noise(x / 2.2 + 7, y / 2.2)) * 0.3;
    let out = mix(c, [130, 104, 76], smooth(0, 0.4, k) * 0.7);
    out = mix(out, body, smooth(0.3, 0.75, k));
    return mix(out, [62, 43, 32], pit * smooth(0.45, 0.8, k));
  };

  // blade: burnt-on grease, heavy toward the front edge and one side; the rear half stays plain
  fill(R.blade, 4, (s, t, x, y) => {
    const u = s * 100, v = t * 80 - 40;
    let c = STEEL;
    const wob = (fbm(x / 46, y / 46) - 0.5) * 42 + (fbm(x / 9 + 40, y / 9) - 0.5) * 9;
    const front = u - 76 + wob + Math.max(0, -v) * 0.45; // front edge, further back on one side
    const side = -v - 29 + wob * 0.6 + (u - 60) * 0.12;
    const d = Math.max(front, side);
    const film = smooth(-12, 8, d);
    c = mix(c, [128, 100, 62], film * 0.75);
    c = mix(c, [78, 52, 31], smooth(-2, 16, d) * (0.78 + 0.22 * fbm(x / 22, y / 22)));
    c = mix(c, [44, 30, 21], smooth(9, 24, d + (fbm(x / 9, y / 9 + 9) - 0.5) * 9) * 0.92);
    // grime caught along the slots' front ends
    for (const h of SLOTS) {
      const mv = (h[0][1] + h[1][1]) / 2;
      const q = Math.hypot((u - 79) / 2.1, v - mv) + (fbm(x / 8, y / 8) - 0.5) * 7;
      c = mix(c, [74, 50, 31], (1 - smooth(4, 10, q)) * 0.6);
    }
    // worn bright line at the front lip
    c = mix(c, [170, 164, 146], smooth(97, 99.6, u) * 0.45);
    // soft shade at the slot lips
    for (const h of SLOTS) {
      const mv = (h[0][1] + h[1][1]) / 2;
      const dx = Math.max(33 - u, 0, u - 82), dy = Math.max(Math.abs(v - mv) - 3.5, 0);
      const e = Math.hypot(dx, dy);
      c = mix(c, v < mv ? [185, 185, 178] : [88, 87, 82], (1 - smooth(0.3, 1.8, e)) * 0.45);
    }
    // crease of the bent corner: lit ridge with a shadow beside it
    const nx = 26, ny = 29, ln = Math.hypot(nx, ny);
    const cr = ((u - K[0]) * nx + (v - K[1]) * ny) / ln;
    if (cr > -5 && v > 8 && u > 66) {
      c = mix(c, [70, 66, 58], Math.exp(-((cr + 1.2) ** 2) / 2.2) * 0.5);
      c = mix(c, [172, 168, 154], Math.exp(-((cr - 0.6) ** 2) / 1.4) * 0.4);
    }
    return c;
  });

  // neck: s runs blade -> handle, t round the four faces
  fill(R.neck, 4, (s, t, x, y) => {
    const wob = (fbm(x / 20 + 11, y / 14) - 0.5) * 0.42 + (fbm(x / 5, y / 5) - 0.5) * 0.12;
    const atHandle = smooth(0.55, 1.02, s + wob);
    const atBend = 1 - smooth(0.04, 0.27, Math.abs(s - 0.33) + wob * 0.8);
    const k = Math.max(atHandle * 1.15, atBend * 0.8);
    return rust(STEEL, k, x, y);
  });

  // handle: s runs neck -> tail, t round it (top face centred at 0.583)
  const LEN = 160;
  fill(R.handle, 6, (s, t, x, y) => {
    let c = RED;
    // sun-faded along the top
    const top = Math.max(0, 1 - Math.abs(t - 0.583) / 0.3);
    c = mix(c, [118, 66, 59], top * (0.35 + 0.45 * fbm(x / 70, y / 40)));
    const mmS = s * LEN;
    // moulded collar where the steel goes in
    c = mix(c, [78, 34, 32], Math.exp(-((mmS - 11) ** 2) / 1.6) * 0.8);
    c = mix(c, [134, 76, 68], Math.exp(-((mmS - 13) ** 2) / 1.4) * 0.6);
    c = mix(c, [90, 38, 36], (1 - smooth(8, 11, mmS)) * 0.45);
    // one steel rivet through the tang, on top
    const rd = Math.hypot(mmS - 23, (t - 0.583) * 78);
    if (rd < 6) {
      c = mix(c, [58, 26, 24], (1 - smooth(4, 5.6, rd)) * 0.85);
      if (rd < 4) c = mix(c, mix([128, 126, 116], [82, 72, 60], smooth(-2, 3, (t - 0.583) * 78 + (mmS - 23) * 0.5)), 1 - smooth(3, 4, rd));
    }
    // melted end: darkened, smoke-browned, with soft sagging folds
    const wob = (fbm(x / 30, y / 30) - 0.5) * 30 + (fbm(x / 8, y / 8) - 0.5) * 8;
    const heat = smooth(117, 142, mmS + wob);
    c = mix(c, [82, 36, 32], smooth(108, 128, mmS + wob) * 0.8);
    c = mix(c, [48, 27, 23], heat * (0.55 + 0.45 * fbm(x / 18, y / 18)));
    const flow = fbm(x / 22 + (fbm(x / 30, y / 30) - 0.5) * 2, y / 9);
    const m = smooth(120, 138, mmS + wob * 0.5);
    c = mix(c, [22, 12, 11], smooth(0.56, 0.72, flow) * m * 0.75);
    c = mix(c, [148, 88, 74], smooth(0.4, 0.26, flow) * m * 0.55);
    return c;
  });
  g.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  const map = paint();
  const steel = new THREE.MeshStandardMaterial({ map, metalness: 0.55, roughness: 0.48 });
  const plastic = new THREE.MeshStandardMaterial({ map, metalness: 0, roughness: 0.55 });
  steel.name = "steel";
  plastic.name = "plastic";

  const head = new Soup();
  buildBlade(head);
  buildNeck(head);
  const grip = new Soup();
  buildHandle(grip);

  const group = new THREE.Group();
  group.name = "spatula";
  const a = new THREE.Mesh(head.geometry(), steel);
  a.name = "blade";
  const b = new THREE.Mesh(grip.geometry(), plastic);
  b.name = "handle";
  group.add(a, b);
  return group;
}
