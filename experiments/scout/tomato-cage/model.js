import * as THREE from "three";

// Tomato cage: three galvanised wire rings on four splayed rods, left leaning
// in an overgrown yard, the top ring bent free, one dead vine still on it.

const TAU = Math.PI * 2, DEG = Math.PI / 180;
const WIRE = 0.0037;                       // circumradius of the three-sided wire (6 mm seen)
const LEAN = -4.5 * DEG;                   // top tips towards +X
const RINGS = [0.2, 0.595, 0.99];
const ROD_AZ = [60, 150, 240, 330].map(a => a * DEG);
const TOP_Y = 1.0;
const rodR = y => 0.1 + (y - 0.2) * (0.09 / 0.79);
const rodPoint = (a, y) => new THREE.Vector3(Math.cos(a) * rodR(y), y, Math.sin(a) * rodR(y));
const BENT_AZ = 150 * DEG;                 // where the top ring came off its rod

/* ---------- texture ---------- */
const SIZE = 512, ROW = 56, PAD = 3;       // one strip per wire, vine, leaves

const hash = (x, y, z) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const s = t => t * t * (3 - 2 * t);
  const u = s(x - xi), v = s(y - yi), w = s(z - zi);
  const L = (a, b, t) => a + (b - a) * t;
  const p = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return L(L(L(p(0,0,0), p(1,0,0), u), L(p(0,1,0), p(1,1,0), u), v),
           L(L(p(0,0,1), p(1,0,1), u), L(p(0,1,1), p(1,1,1), u), v), w);
}
const clamp = t => Math.min(1, Math.max(0, t));
const smooth = (a, b, t) => { t = clamp((t - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a.map((c, i) => c + (b[i] - c) * t);

const STEEL = [111, 112, 107], RUST = [96, 68, 49], RUST_DARK = [78, 55, 41], RUST_PALE = [110, 84, 63];

// rows: {len, kind, rust(s) -> 0..1}
function makeTexture(rows) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(SIZE, SIZE);
  for (let py = 0; py < SIZE; py++) {
    const r = Math.min(rows.length - 1, Math.floor(py / ROW));
    const row = rows[r];
    const around = clamp((py - r * ROW - PAD) / (ROW - 2 * PAD)) * TAU;
    for (let px = 0; px < SIZE; px++) {
      const s = clamp((px - PAD) / (SIZE - 2 * PAD)) * row.len;   // metres along
      const cx = Math.cos(around), cz = Math.sin(around);
      const grain = hash(px >> 1, py >> 2, 7) - 0.5;
      let col;
      if (row.kind === "leaf") {
        const i = Math.floor(px / 64), u = ((px % 64) - 4) / 56, v = around / TAU - 0.5;
        col = mix([128, 113, 88], [97, 83, 65], smooth(0.3, 0.7, noise(u * 3 + i * 7, v * 3, 1.5)));
        col = col.map(c => c * (1 + grain * 0.1 + (noise(u * 9, v * 9 + i * 3, 4) - 0.5) * 0.16));
        const rib = smooth(0.06, 0.0, Math.abs(v - 0.03 * u));                       // midrib
        const vein = smooth(0.12, 0.0, Math.abs(((u - Math.abs(v) * 0.7) * 4 % 1 + 1) % 1 - 0.5));
        col = mix(col, [76, 62, 47], Math.max(rib * 0.7, vein * 0.3));
      } else if (row.kind === "vine") {
        const fibre = noise(s * 25, around * 3.2, r * 9) - 0.5;
        const slow = noise(s * 7, cx, cz + r * 5) - 0.5;
        col = mix([138, 122, 96], [104, 89, 68], smooth(0.35, 0.7, noise(s * 11, cx * 0.8 + r * 3, cz * 0.8)));
        const k = 1 + fibre * 0.3 + slow * 0.18 + grain * 0.07;
        col = col.map(c => c * k);
        const node = Math.abs(((s / 0.13) % 1) - 0.5);            // swollen, darker joints
        col = mix(col, [70, 55, 40], 0.6 * smooth(0.08, 0.0, node * (0.8 + 0.4 * noise(s * 9, r, 2))));
      } else {
        const slow = noise(s * 9 + r * 13, cx * 0.6, cz * 0.6) - 0.5;
        const k = 1 + slow * 0.17 + grain * 0.075;
        col = STEEL.map(c => c * k);
        // ragged soft edge: the amount is pushed about by two sizes of noise
        const rag = (noise(s * 55, cx * 1.3 + r * 7, cz * 1.3) - 0.5) * 0.75
                  + (noise(s * 190, cx * 2.5, cz * 2.5 + r * 11) - 0.5) * 0.45;
        const amt = row.rust(s);
        const cover = amt <= 0.01 ? 0 : smooth(0.22, 0.7, amt + rag * Math.min(1, amt * 3));
        let rust = mix(RUST, RUST_DARK, smooth(0.45, 0.75, noise(s * 30, cx + 4, cz + r)));
        rust = mix(rust, RUST_PALE, smooth(0.55, 0.8, noise(s * 70, cx * 2 + 9, cz * 2 + r)) * 0.7);
        if (hash(px >> 1, py >> 2, 31) > 0.9) rust = rust.map(c => c * 0.84);
        col = mix(col, rust.map(c => c * (1 + grain * 0.1)), cover * 0.96);
      }
      const o = (py * SIZE + px) * 4;
      img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* ---------- geometry ---------- */
function builder() {
  const pos = [], nor = [], uv = [], idx = [];
  const vert = (p, n, u, v) => {
    pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push(u, v);
    return pos.length / 3 - 1;
  };
  return {
    vert, tri: (a, b, c) => idx.push(a, b, c),
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      return g;
    },
  };
}
const texU = f => (PAD + f * (SIZE - 2 * PAD)) / SIZE;
const texV = (row, f) => 1 - (row * ROW + PAD + f * (ROW - 2 * PAD)) / SIZE;

// Three-sided tube. frames: [{p, n, b, r, s}], b = tangent x n
function tube(B, frames, row, len, { point = false, capStart = false, capEnd = false, floor = null } = {}) {
  const N = 3, rings = [];
  frames.forEach((f, i) => {
    if (point && i === frames.length - 1) return;
    const ring = [];
    for (let j = 0; j <= N; j++) {
      const a = (j / N) * TAU;
      const n = f.n.clone().multiplyScalar(Math.cos(a)).addScaledVector(f.b, Math.sin(a));
      const p = f.p.clone().addScaledVector(n, f.r);
      if (floor && i === 0) p.addScaledVector(floor, -p.y / floor.y);   // foot cut flat on the ground
      ring.push({ id: B.vert(p, n, texU(f.s / len), texV(row, j / N)), p, n });
    }
    rings.push(ring);
  });
  for (let i = 0; i + 1 < rings.length; i++)
    for (let j = 0; j < N; j++) {
      const a = rings[i][j].id, b = rings[i][j + 1].id, c = rings[i + 1][j].id, d = rings[i + 1][j + 1].id;
      B.tri(a, b, c); B.tri(b, d, c);
    }
  const cap = (ring, flip, f) => {
    const t = new THREE.Vector3().crossVectors(f.n, f.b).multiplyScalar(flip ? -1 : 1);
    if (floor && flip) t.set(0, -1, 0);
    const v = ring.slice(0, N).map((q, j) => B.vert(q.p, t, texU(f.s / len), texV(row, j / N)));
    flip ? B.tri(v[0], v[2], v[1]) : B.tri(v[0], v[1], v[2]);
  };
  if (capStart) cap(rings[0], true, frames[0]);
  if (capEnd) cap(rings[rings.length - 1], false, frames[frames.length - 1]);
  if (point) {
    const f = frames[frames.length - 1], last = rings[rings.length - 1];
    for (let j = 0; j < N; j++) {
      const tip = B.vert(f.p, last[j].n.clone().add(last[j + 1].n).normalize(), texU(f.s / len), texV(row, (j + 0.5) / N));
      B.tri(last[j].id, last[j + 1].id, tip);
    }
  }
}

function pathFrames(pts, r0, r1) {
  const frames = [];
  let n = null, s = 0;
  pts.forEach((p, i) => {
    const t = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
    if (!n) n = new THREE.Vector3(1, 0, 0);
    n = n.clone().addScaledVector(t, -n.dot(t)).normalize();
    if (i) s += p.distanceTo(pts[i - 1]);
    frames.push({ p, n, b: new THREE.Vector3().crossVectors(t, n), r: r0 + (r1 - r0) * (i / (pts.length - 1)), s });
  });
  return frames;
}

export default function make() {
  const wire = builder(), vine = builder(), rows = [];
  const lean = new THREE.Matrix4().makeRotationZ(LEAN);
  const L = p => p.clone().applyMatrix4(lean);
  const gauss = (d, w) => Math.exp(-(d * d) / (w * w));

  /* rods: straight, splayed, legs cut to sit flat on the ground */
  const rods = [];
  ROD_AZ.forEach((az, i) => {
    const bottom = L(rodPoint(az, 0)), top = L(rodPoint(az, TOP_Y));
    const dir = top.clone().sub(bottom).normalize();
    const foot = bottom.clone().addScaledVector(dir, -bottom.y / dir.y);
    const len = foot.distanceTo(top);
    const out = new THREE.Vector3(Math.cos(az), 0, Math.sin(az)).applyMatrix4(lean);
    const n = out.addScaledVector(dir, -out.dot(dir)).normalize();
    const b = new THREE.Vector3().crossVectors(dir, n);
    rods.push({ foot, dir, n, b });
    const row = rows.length;
    rows.push({ len, rust: s => {
      let a = 1.2 * smooth(0.24, 0.02, s);                                  // legs
      for (const y of RINGS) {                                             // welds, running down a little
        const d = s - y;
        a = Math.max(a, 0.95 * gauss(d, d < 0 ? 0.05 - i * 0.004 : 0.026));
      }
      if (az === BENT_AZ) a = Math.max(a, 1.05 * smooth(0.93, 0.995, s));  // the broken weld
      return a;
    } });
    tube(wire, [{ p: foot, n, b, r: WIRE, s: 0 }, { p: top, n, b, r: WIRE, s: len }], row, len,
      { capStart: true, capEnd: true, floor: dir });
  });

  /* rings: 18 pieces; the top one is bent in and down where it broke away */
  const PIECES = 18;
  RINGS.forEach((y, k) => {
    const pts = [];
    for (let i = 0; i < PIECES; i++) {
      const az = 60 * DEG + (i / PIECES) * TAU;
      let R = rodR(y) + 0.0025, h = y;
      if (k === 2) {
        const d = Math.atan2(Math.sin(az - BENT_AZ), Math.cos(az - BENT_AZ));
        const w = Math.max(0, 1 - Math.abs(d) / (78 * DEG));
        R -= 0.095 * Math.pow(w, 1.35);
        h -= 0.05 * Math.pow(w, 1.6);
      }
      pts.push({ p: new THREE.Vector3(Math.cos(az) * R, h, Math.sin(az) * R), az });
    }
    const frames = [];
    let s = 0;
    for (let i = 0; i <= PIECES; i++) {
      const c = pts[i % PIECES];
      const t = L(pts[(i + 1) % PIECES].p).sub(L(pts[(i + PIECES - 1) % PIECES].p)).normalize();
      const n = new THREE.Vector3(Math.cos(c.az), 0, Math.sin(c.az)).applyMatrix4(lean);
      n.addScaledVector(t, -n.dot(t)).normalize();
      if (i) s += c.p.distanceTo(pts[i - 1].p);
      frames.push({ p: L(c.p), n, b: new THREE.Vector3().crossVectors(t, n), r: WIRE, s });
    }
    const len = s, row = rows.length;
    const welds = ROD_AZ.map(a => (((a - 60 * DEG) / TAU + 1) % 1) * len);
    rows.push({ len, rust: q => {
      let a = 0;
      welds.forEach((w, j) => {
        let d = q - w;
        d -= Math.round(d / len) * len;
        a = Math.max(a, (0.96 - 0.04 * ((j + k) % 3)) * gauss(d, 0.038 + 0.012 * ((j * 2 + k) % 3)));
      });
      return a;
    } });
    tube(wire, frames, row, len);
  });

  /* one dead vine, spiralling up the front-right rod to the middle ring */
  {
    const { foot, dir, n, b } = rods[0];
    const reach = L(rodPoint(ROD_AZ[0], RINGS[1] + 0.022)).sub(foot).dot(dir);
    const SEG = 33, PER_TURN = 7, OFF = 0.0058;
    const pts = [];
    for (let i = 0; i <= SEG; i++) {
      const a = 0.4 + (i / PER_TURN) * TAU;
      pts.push(foot.clone().addScaledVector(dir, (i / SEG) * reach)
        .addScaledVector(n, Math.cos(a) * OFF).addScaledVector(b, Math.sin(a) * OFF));
    }
    pts[0].y = 0;
    const frames = pathFrames(pts, 0.0027, 0.0014);
    const len = frames[SEG].s, vineRow = rows.length;
    rows.push({ len, kind: "vine" });
    frames[SEG].r = 0;
    tube(vine, frames, vineRow, len, { point: true, capStart: true, floor: pts[1].clone().sub(pts[0]).normalize() });

    /* eight shrivelled leaves on short stalks, hanging left and right */
    const leafRow = rows.length;
    rows.push({ len: 1, kind: "leaf" });
    // outline: [along, across] in leaf lengths, then how far each point curls
    const OUT = [[0, 0], [0.3, -0.29], [0.48, -0.13], [0.68, -0.26], [1, 0.07], [0.58, 0.3], [0.23, 0.22]];
    const TRIS = [[0, 1, 2], [0, 2, 6], [6, 2, 5], [2, 3, 5], [3, 4, 5]];
    const CURL = [0, 0.17, -0.03, 0.2, 0.22, 0.05, 0.15];
    const LEAVES = [  // vine point, side, length, droop, turn
      [4, 1, 0.038, 1.3, 0.3], [8, -1, 0.040, 0.9, -0.4], [12, 1, 0.038, 0.55, -0.2], [15, -1, 0.034, 1.5, 0.5],
      [19, 1, 0.040, 1.0, 0.45], [23, -1, 0.036, 0.6, 0.2], [27, 1, 0.034, 1.4, -0.5], [31, -1, 0.036, 0.8, -0.3],
    ];
    LEAVES.forEach(([at, side, size, droop, turn], k) => {
      const from = pts[at];
      const reachOut = new THREE.Vector3(side, 0.35 - droop * 0.25, 0.3).normalize();
      const base = from.clone().addScaledVector(reachOut, 0.013);
      // the stalk runs on into the leaf as its midrib, so the joint never thins away
      const stalk = pathFrames([from, base.clone().addScaledVector(reachOut, 0.009)], 0.0026, 0);
      tube(vine, stalk, vineRow, 0.3, { point: true });

      const axis = new THREE.Vector3(side * Math.cos(droop), -Math.sin(droop), 0.12).normalize();
      const face = new THREE.Vector3(0, 0.25, 1).addScaledVector(axis, -axis.z).normalize();
      face.addScaledVector(axis, -face.dot(axis)).normalize().applyAxisAngle(axis, turn * 1.4);
      const across = new THREE.Vector3().crossVectors(face, axis);
      const p = OUT.map(([x, y], i) => base.clone()
        .addScaledVector(axis, x * size)
        .addScaledVector(across, y * size * 1.05)
        .addScaledVector(face, CURL[(i + (i ? k % 3 : 0)) % 7] * size * (k % 2 ? 1 : -1)));
      const normals = OUT.map(() => new THREE.Vector3());
      for (const [i, j, m] of TRIS) {
        const fn = p[j].clone().sub(p[i]).cross(p[m].clone().sub(p[i]));
        for (const v of [i, j, m]) normals[v].add(fn);
      }
      const ids = p.map((q, i) => vine.vert(q, normals[i].normalize(),
        (k * 64 + 4 + OUT[i][0] * 56) / SIZE, texV(leafRow, 0.5 + OUT[i][1] * 1.2)));
      for (const [i, j, m] of TRIS) vine.tri(ids[i], ids[j], ids[m]);
    });
  }

  const map = makeTexture(rows);
  const steel = new THREE.MeshStandardMaterial({ map, roughness: 0.66, metalness: 0.3 });
  const dry = new THREE.MeshStandardMaterial({ map, roughness: 0.95, metalness: 0, side: THREE.DoubleSide });
  steel.name = "galvanised wire"; dry.name = "dry vine and leaves";

  const group = new THREE.Group();
  group.name = "tomato cage";
  const cage = new THREE.Mesh(wire.geometry(), steel);
  cage.name = "cage";
  const vines = new THREE.Mesh(vine.geometry(), dry);
  vines.name = "vine";
  group.add(cage, vines);
  return group;
}
