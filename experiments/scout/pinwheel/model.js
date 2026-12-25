import * as THREE from "three";

const MM = 0.001;
const DEG = Math.PI / 180;
const S = 512;
const K = 1.5; // texture pixels per mm on a blade

// ---------- paint ----------
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash(x, y, s) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// atlas rectangles, in pixels
const BLADE = [[0, 0], [256, 0], [0, 180], [256, 180]]; // red, red, blue, blue : 256 x 176
const BH = 176;
const BACK = [[0, 362], [256, 362], [0, 408], [256, 408]]; // 256 x 40
const STICK = { x: 0, y: 456, w: 512, h: 24 };
const HUB = { x: 4, y: 486, w: 24, h: 22 };
const PIN = { x: 40, y: 486, w: 80, h: 22 };
const SOIL = { x: 130, y: 486, w: 24, h: 22 };

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  const img = g.createImageData(S, S);
  const put = (x, y, c) => {
    const i = (y * S + x) * 4;
    img.data[i] = c[0];
    img.data[i + 1] = c[1];
    img.data[i + 2] = c[2];
    img.data[i + 3] = 255;
  };
  const grain = (c, x, y, amp = 1) => {
    const f = 1 + amp * ((noise(x / 1.6, y / 1.6, 7) - 0.5) * 0.11 + (noise(x / 38, y / 38, 9) - 0.5) * 0.13);
    return [c[0] * f, c[1] * f, c[2] * f];
  };
  const fill = (x0, y0, w, h, fn) => {
    for (let y = y0; y < y0 + h && y < S; y++)
      for (let x = x0; x < x0 + w && x < S; x++) put(x, y, fn(x, y, x - x0, y - y0));
  };
  fill(0, 0, S, S, (x, y) => grain(hex(0x746c60), x, y));

  // blades, painted in plan: hub at lower left, tip to the right
  BLADE.forEach(([x0, y0], n) => {
    const red = n < 2;
    const base = hex(red ? 0x6a3731 : 0x4b5866);
    const bleach = hex(red ? 0x876259 : 0x737b7e);
    fill(x0, y0, 256, BH + 3, (x, y, lx, ly) => {
      const X = (lx - 10) / K, Y = (BH - 10 - ly) / K;
      const rho = Math.hypot(X, Y), al = Math.atan2(Y, X) / DEG;
      const wob = (noise(x / 24, y / 24, 11 + n) - 0.5) * 30 + (noise(x / 8, y / 8, 17 + n) - 0.5) * 12;
      let c = base.slice();
      // shade deep in the pocket, under the rolled corner
      const pocket = smooth(12, 46, al + wob * 0.25) * smooth(18, 48, rho) * (1 - smooth(92, 128, rho + wob * 0.4));
      c = mix(c, hex(0x2b2625), pocket * 0.62);
      // gentle sun bleaching towards the tips
      c = mix(c, bleach, smooth(80, 152, rho + wob) * 0.85);
      // grime held where the folds gather
      c = mix(c, hex(0x41372f), (1 - smooth(14, 44, rho + wob * 0.5)) * 0.55);
      return grain(c, x, y);
    });
  });

  // pale backs on the rolled corners
  BACK.forEach(([x0, y0], n) => {
    const warm = n < 2;
    const base = hex(warm ? 0x766d5c : 0x706e61);
    fill(x0, y0, 256, 42, (x, y, lx, ly) => {
      const u = lx / 256, v = ly / 40;
      const wob = noise(x / 14, y / 9, 31 + n) - 0.5;
      let c = base.slice();
      c = mix(c, hex(0x857e6e), (1 - smooth(0.05, 0.55, u + wob * 0.3)) * 0.6);
      c = mix(c, hex(0x544a3e), smooth(0.62, 1.0, u + wob * 0.3) * 0.6);
      // a little of the front colour showing through at the fold
      c = mix(c, hex(warm ? 0x76483f : 0x56636f), (1 - smooth(0.0, 0.28, v + wob * 0.14)) * 0.6);
      return grain(c, x, y);
    });
  });

  // stick: u along its length (0 = lower end), v around
  fill(STICK.x, STICK.y - 2, STICK.w, STICK.h + 5, (x, y, lx, ly) => {
    const u = lx / STICK.w;
    let c = hex(0x5e594f);
    const line = noise(x / 46, y / 1.7, 41) - 0.5;
    const line2 = noise(x / 16, y / 1.2, 43) - 0.5;
    const f = 1 + line * 0.3 + line2 * 0.12;
    c = [c[0] * f, c[1] * f, c[2] * f];
    c = mix(c, hex(0x7c786d), smooth(0.82, 1.0, u) * 0.6); // paler at the top
    const held = smooth(0.14, 0.24, u) * (1 - smooth(0.36, 0.48, u));
    c = mix(c, hex(0x47423a), held * 0.45);
    // dry soil on the lower end, ragged and soft
    const n = (noise(x / 13, y / 7, 47) - 0.5) * 0.09 + (noise(x / 4, y / 3, 48) - 0.5) * 0.05;
    const soil = 1 - smooth(0.11, 0.22, u + n);
    const sc = mix(hex(0x3a2d22), hex(0x5f4e3c), noise(x / 3, y / 3, 49));
    c = mix(c, sc, soil * 0.97);
    return grain(c, x, y, 0.8);
  });
  // two splits following the grain
  g.putImageData(img, 0, 0);
  const split = (x0, y0, len) => {
    for (let i = 0; i < len; i++) {
      const w = 2.6 * (1 - i / len);
      g.fillStyle = "rgba(52,44,36,0.7)";
      g.fillRect(x0 - i, y0, 1, w);
      g.fillStyle = "rgba(165,154,136,0.35)";
      g.fillRect(x0 - i, y0 + w, 1, 1);
    }
  };
  split(511, STICK.y + 6, 70);
  split(511, STICK.y + 17, 34);
  const id2 = g.getImageData(0, 0, S, S);
  img.data.set(id2.data);

  fill(HUB.x - 3, HUB.y - 3, HUB.w + 6, HUB.h + 6, (x, y, lx, ly) => {
    const d = Math.hypot(lx - 15, ly - 14) / 13;
    let c = mix(hex(0x7c7361), hex(0x4f463b), smooth(0.45, 1.05, d + (noise(x / 4, y / 4, 51) - 0.5) * 0.45));
    return grain(c, x, y);
  });
  fill(PIN.x - 3, PIN.y - 3, PIN.w + 6, PIN.h + 6, (x, y, lx) => {
    const r = smooth(0.25, 0.8, noise(x / 9, y / 9, 53) * 0.5 + (1 - lx / PIN.w) * 0.6);
    return grain(mix(hex(0x72706a), hex(0x5c4537), r), x, y);
  });
  fill(SOIL.x - 3, SOIL.y - 3, SOIL.w + 6, SOIL.h + 6, (x, y) =>
    grain(mix(hex(0x4a3c2f), hex(0x665543), noise(x / 3, y / 3, 49)), x, y));

  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------- geometry ----------
function mesher() {
  const pos = [], uv = [], idx = [];
  return {
    pos, uv, idx,
    v(p, t) {
      pos.push(p.x, p.y, p.z);
      uv.push(t[0] / S, 1 - t[1] / S);
      return pos.length / 3 - 1;
    },
    tri(a, b, c) { idx.push(a, b, c); },
    quad(a, b, c, d) { idx.push(a, b, c, a, c, d); },
    geo(flat) {
      let g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      if (flat) g = g.toNonIndexed();
      g.computeVertexNormals();
      return g;
    },
  };
}

// wheel space: the plane is XZ, the axle is +Y
const polar = (deg, r, w) =>
  new THREE.Vector3(r * Math.cos(deg * DEG) * MM, w * MM, -r * Math.sin(deg * DEG) * MM);

// one blade, all angles measured from its own tip
const TIP = [0, 150, 0];
// all as x, y (in the wheel plane) and height off it, in mm
// the rolled corner: a smooth curve from the end of the straight edge to the hub
const ROLL = [
  [105.7, 88.7, 32], [84, 97, 49], [58, 89, 59], [40, 72, 58],
  [29, 50, 49], [20, 26, 33], [9, 4, 14],
];
// the free lip of the turned corner, which leaves the pocket open under it
const FREE = [
  [120.5, 60, 31], [91, 65, 44], [66, 60, 51], [47, 50, 49],
  [32, 37, 42], [21, 21, 30], [9, 4, 14],
];
// pressed flat: the same corner folded down hard, two straight creases
const ROLL_FLAT = [
  [105.7, 88.7, 1], [86, 96, 2], [64, 106, 1], [48, 79, 3],
  [33, 53, 1], [20, 29, 4], [9, 4, 11],
];
const FREE_FLAT = [
  [121, 59, 2], [97, 49, 4], [74, 39, 2], [54, 30, 4],
  [37, 21, 2], [22, 13, 5], [9, 4, 11],
];
const HUMP = [0, 8, 9, 8, 5, 2, 0];

const plan = ([a, r, w]) => [r * Math.cos(a * DEG), r * Math.sin(a * DEG), w];
const unplan = (phase, [x, y, w]) => polar(phase + Math.atan2(y, x) / DEG, Math.hypot(x, y), w);

function blade(m, phase, n, kind) {
  const [x0, y0] = BLADE[n];
  const [bx, by] = BACK[n];
  const uvOf = ([x, y]) => [x0 + 10 + x * K, y0 + BH - 10 - y * K];
  const vert = (p) => m.v(unplan(phase, p), uvOf(p));
  const flat = kind === "crushed";

  const B = plan(TIP);
  const roll = flat ? ROLL_FLAT : ROLL;
  const free = flat ? FREE_FLAT : FREE;
  const E = roll[0];
  const M = [(B[0] + E[0]) / 2, (B[1] + E[1]) / 2, (B[2] + E[2]) / 2];
  const outline = [B, M, ...roll];
  if (kind === "frayed") outline[0] = [B[0] + (M[0] - B[0]) * 0.24, B[1] + (M[1] - B[1]) * 0.24, B[2] + (M[2] - B[2]) * 0.24];

  // low floor, then the wall climbing to the roll: a scoop
  const ring = outline.map(([x, y, w], i) => [x * 0.62, y * 0.62, flat ? [0, 1, 0, 3, 0, 3, 1, 3, 4][i] : w * 0.22]);
  const c = vert([0, 0, 0]);
  const q = ring.map(vert), o = outline.map(vert);
  for (let i = 0; i < outline.length - 1; i++) {
    m.tri(c, q[i], q[i + 1]);
    m.quad(q[i], o[i], o[i + 1], q[i + 1]);
  }

  // the corner turning over, pale side up
  const rows = [[], [], []];
  roll.forEach((p, i) => {
    const u = bx + 2 + (i / 6) * 251;
    const f = free[i];
    rows[0].push(m.v(unplan(phase, p), [u, by + 2]));
    if (i === 6) { rows[1].push(rows[0][i]); rows[2].push(rows[0][i]); return; }
    const mid = [(p[0] + f[0]) / 2, (p[1] + f[1]) / 2, (p[2] + f[2]) / 2 + (flat ? 2.5 : HUMP[i])];
    rows[1].push(m.v(unplan(phase, mid), [u, by + 19]));
    rows[2].push(m.v(unplan(phase, f), [u, by + 37]));
  });
  for (let k = 0; k < 2; k++)
    for (let i = 0; i < 6; i++) {
      const a = rows[k][i], b = rows[k + 1][i], cc = rows[k + 1][i + 1], dd = rows[k][i + 1];
      if (cc === dd) m.tri(a, b, dd);
      else m.quad(a, b, cc, dd);
    }

  if (kind === "frayed") {
    // a few short soft fibres left at the worn tip
    const from = outline[0], to = outline[1];
    const at = (f, dx = 0, dy = 0, w = 0) => [
      from[0] + (to[0] - from[0]) * f + dx, from[1] + (to[1] - from[1]) * f + dy, from[2] + (to[2] - from[2]) * f + w,
    ];
    for (const [f0, f1, dx, dy] of [[0.0, 0.13, 12, -2], [0.17, 0.3, 15, 2], [0.33, 0.45, 9, 4]]) {
      const i0 = vert(at(f0)), i1 = vert(at(f1));
      const mid = (f0 + f1) / 2;
      const t0 = vert(at(mid - 0.04, dx, dy, -1)), t1 = vert(at(mid + 0.04, dx, dy + 1.5, -1));
      m.quad(i0, t0, t1, i1);
    }
  }
}

function stub(m, phase, n) {
  const [x0, y0] = BLADE[n];
  const P = [[3, 70, 0], [15, 80, 4], [25, 62, 10], [37, 70, 17], [47, 46, 19], [25, 10, 14]];
  const vert = (p, out) => {
    const [x, y, w] = plan(p);
    return m.v(unplan(phase, [x, y, w]), [x0 + 10 + x * K + out, y0 + BH - 10 - y * K]);
  };
  const c = vert([0, 0, 0], 0);
  const ids = P.map((p) => vert(p, 40));
  for (let i = 0; i < ids.length - 1; i++) m.tri(c, ids[i], ids[i + 1]);
}

// one smooth shade across the roll, though the paint changes there
function weld(g) {
  const p = g.attributes.position, nr = g.attributes.normal;
  const at = new Map();
  const key = (i) => [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 1e5)).join();
  for (let i = 0; i < p.count; i++) {
    const k = key(i);
    if (!at.has(k)) at.set(k, new THREE.Vector3());
    at.get(k).add(new THREE.Vector3(nr.getX(i), nr.getY(i), nr.getZ(i)));
  }
  for (let i = 0; i < p.count; i++) {
    const n = at.get(key(i)).clone().normalize();
    nr.setXYZ(i, n.x, n.y, n.z);
  }
  return g;
}

// a prism along +Y: rings are [height, radius], uv given per (ring, side fraction)
function prism(m, sides, rings, uvf, start = 0) {
  const ring = rings.map(([y, r], k) => {
    const row = [];
    for (let i = 0; i <= sides; i++) {
      const a = start + (i / sides) * Math.PI * 2;
      row.push(m.v(new THREE.Vector3(Math.cos(a) * r, y, -Math.sin(a) * r), uvf(k, i / sides)));
    }
    return row;
  });
  for (let k = 0; k < rings.length - 1; k++)
    for (let i = 0; i < sides; i++)
      m.quad(ring[k][i], ring[k][i + 1], ring[k + 1][i + 1], ring[k + 1][i]);
}
function cap(m, sides, y, r, up, rect, start = 0) {
  const ids = [];
  for (let i = 0; i < sides; i++) {
    const a = start + (i / sides) * Math.PI * 2;
    ids.push(m.v(new THREE.Vector3(Math.cos(a) * r, y, -Math.sin(a) * r), [
      rect.x + rect.w / 2 + Math.cos(a) * rect.w * 0.45,
      rect.y + rect.h / 2 - Math.sin(a) * rect.h * 0.45,
    ]));
  }
  for (let i = 1; i < sides - 1; i++) up ? m.tri(ids[0], ids[i], ids[i + 1]) : m.tri(ids[0], ids[i + 1], ids[i]);
}

export default function make() {
  const tex = paint();
  const film = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.66, metalness: 0, side: THREE.DoubleSide });
  const solid = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0 });
  film.name = "faded film";
  solid.name = "wood and hub";

  // ----- wheel -----
  const tilt = 46 * DEG; // face turned up and towards +Z
  const tiltQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, 0, 0));
  const whole = mesher(), flat = mesher();
  const PHASE = 22.5; // two tips share the ground
  let ri = 0, bi = 0;
  for (let i = 0; i < 8; i++) {
    const phase = PHASE + i * 45;
    const n = i % 2 === 0 ? [0, 1][ri++ % 2] : [2, 3][bi++ % 2];
    if (i === 3) stub(whole, phase, n); // torn off, upper left, where the stick shows
    else if (i === 6) blade(flat, phase, n, "crushed"); // at the front, where it was trodden
    else blade(whole, phase, n, i === 0 ? "frayed" : "good");
  }
  const g1 = weld(whole.geo(false)), g2 = flat.geo(true); // creases show on the flat one
  g1.applyQuaternion(tiltQ);
  g2.applyQuaternion(tiltQ);

  // rest the wheel on its lowest point
  let low = Infinity;
  for (const g of [g1, g2]) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) low = Math.min(low, p.getY(i));
  }
  const centre = new THREE.Vector3(0, -low, 0);
  g1.translate(0, centre.y, 0);
  g2.translate(0, centre.y, 0);

  const root = new THREE.Group();
  root.name = "pinwheel";
  const wheel = new THREE.Group();
  wheel.name = "wheel";
  const blades = new THREE.Mesh(g1, film);
  blades.name = "blades";
  const crushed = new THREE.Mesh(g2, film);
  crushed.name = "crushed blade";
  wheel.add(blades, crushed);
  root.add(wheel);

  // ----- stick: foot on the ground, running up to the back of the hub -----
  const RS = 8 * MM;
  const axis = new THREE.Vector3(0, 1, 0).applyQuaternion(tiltQ);
  const L = 36 * MM;
  const joint = centre.clone().addScaledVector(axis, -L);
  const below = 570 * MM, above = 20 * MM, len = below + above;
  const rise = Math.asin((joint.y - RS * 0.85) / below);
  const dir = new THREE.Vector3(
    Math.cos(17 * DEG) * Math.cos(rise), Math.sin(rise), Math.sin(17 * DEG) * Math.cos(rise));

  const sm = mesher();
  const start = -90 * DEG + 36 * DEG;
  prism(sm, 5, [[0, RS * 0.96], [len, RS]], (k, f) => [STICK.x + 1 + k * (STICK.w - 2), STICK.y + f * STICK.h], start);
  cap(sm, 5, 0, RS * 0.96, false, SOIL, start);
  cap(sm, 5, len, RS, true, HUB, start);
  const sg = sm.geo(false);
  // local +Y lies along the stick
  const zAxis = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), dir).normalize();
  const xAxis = new THREE.Vector3().crossVectors(dir, zAxis).normalize();
  const basis = new THREE.Matrix4().makeBasis(xAxis, dir, zAxis);
  // turn the cross section so that a flat face points down
  const down = new THREE.Vector3(0, -1, 0).applyMatrix4(basis.clone().invert());
  const downAng = Math.atan2(-down.z, down.x);
  sg.rotateY(downAng - (start + 36 * DEG));
  sg.applyMatrix4(basis);
  const foot = joint.clone().addScaledVector(dir, -below);
  sg.translate(foot.x, foot.y, foot.z);
  const stick = new THREE.Mesh(sg, solid);
  stick.name = "stick";
  root.add(stick);

  // ----- pin with its spacer, and the hub button -----
  const pm = mesher();
  const top = L + 13 * MM;
  prism(pm, 6, [[0, 6.5 * MM], [top, 10.5 * MM]], (k, f) => [PIN.x + k * PIN.w, PIN.y + f * PIN.h]);
  const pg = pm.geo(false);
  pg.applyQuaternion(tiltQ);
  pg.translate(joint.x, joint.y, joint.z);
  const pin = new THREE.Mesh(pg, solid);
  pin.name = "pin";
  root.add(pin);

  const hm = mesher();
  const R = [[12, 17], [18, 15.5], [22.5, 9]];
  const huv = (r, f) => {
    const a = f * Math.PI * 2, q = r / 17;
    return [HUB.x + HUB.w / 2 + Math.cos(a) * q * HUB.w / 2, HUB.y + HUB.h / 2 - Math.sin(a) * q * HUB.h / 2];
  };
  prism(hm, 10, [[R[0][0] * MM, R[0][1] * MM], [R[1][0] * MM, R[1][1] * MM]], (k, f) => huv(R[k][1], f));
  prism(hm, 10, [[R[1][0] * MM, R[1][1] * MM], [R[2][0] * MM, R[2][1] * MM]], (k, f) => huv(R[k + 1][1], f));
  cap(hm, 10, R[2][0] * MM, R[2][1] * MM, true, { x: HUB.x + 5, y: HUB.y + 5, w: HUB.w - 10, h: HUB.h - 10 });
  const hg = hm.geo(false);
  hg.applyQuaternion(tiltQ);
  hg.translate(centre.x, centre.y, centre.z);
  const hub = new THREE.Mesh(hg, solid);
  hub.name = "hub button";
  root.add(hub);

  // origin on the ground under the middle
  const box = new THREE.Box3().setFromObject(root, true);
  const mc = box.getCenter(new THREE.Vector3());
  root.traverse((o) => { if (o.isMesh) o.geometry.translate(-mc.x, -box.min.y, -mc.z); });
  return root;
}
