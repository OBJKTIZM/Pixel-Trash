import * as THREE from "three";

// A plastic shower curtain ring, 58 x 48 mm, 4 mm rod, its snap clasp sprung open:
// a ball on one end, a flat keyhole tab on the other.
// Built in millimetres, settled under gravity, then scaled to metres.

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;

const ROD = 1.9, BALL = 3.5, TAB = 9, GAP = 12, SEGMENTS = 17;

// ---------- noise ----------
function hash(x, y, z) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - i), v = f(y - j), w = f(z - k);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (dx, dy, dz) => hash(i + dx, j + dy, k + dz);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v),
           L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
}

// ---------- the pear outline (centre line of the rod) ----------
// a wide circle, a narrow circle and the two straight lines that touch both
const WIDE = { x: 5.0, r: 22.1 }, NARROW = { x: -14.6, r: 12.5 };
function outline() {
  const lean = Math.asin((WIDE.r - NARROW.r) / (WIDE.x - NARROW.x));
  const up = Math.PI / 2 + lean;
  const pts = [];
  const arc = (c, a0, a1, n) => {
    for (let i = 0; i < n; i++) {
      const a = a0 + (a1 - a0) * i / n;
      pts.push(V(c.x + c.r * Math.cos(a), 0, c.r * Math.sin(a)));
    }
  };
  const line = (from, a, to, b, n) => {
    const p = V(from.x + from.r * Math.cos(a), 0, from.r * Math.sin(a));
    const q = V(to.x + to.r * Math.cos(b), 0, to.r * Math.sin(b));
    for (let i = 0; i < n; i++) pts.push(p.clone().lerp(q, i / n));
  };
  // once round, starting at the wide tip: angle grows from +X toward the front (+Z)
  arc(WIDE, 0, up, 130);
  line(WIDE, up, NARROW, up, 40);
  arc(NARROW, up, TAU - up, 90);
  line(NARROW, TAU - up, WIDE, TAU - up, 40);
  arc(WIDE, TAU - up, TAU, 130);
  const s = [0], w = [0]; // length, and length with extra for turning
  let prevDir = null;
  for (let i = 1; i <= pts.length; i++) {
    const d = pts[i % pts.length].clone().sub(pts[i - 1]);
    const len = d.length();
    d.normalize();
    const turn = prevDir ? prevDir.angleTo(d) : 0;
    s.push(s[i - 1] + len);
    w.push(w[i - 1] + len + 8 * turn);
    prevDir = d;
  }
  const L = s[s.length - 1];
  const lookup = (from, to, x) => {
    let i = 1;
    while (i < from.length - 1 && from[i] < x) i++;
    return to[i - 1] + (to[i] - to[i - 1]) * clamp((x - from[i - 1]) / (from[i] - from[i - 1] || 1));
  };
  const at = (len) => {
    const x = ((len % L) + L) % L;
    let i = 1;
    while (i < s.length - 1 && s[i] < x) i++;
    return pts[i - 1].clone().lerp(pts[i % pts.length], clamp((x - s[i - 1]) / (s[i] - s[i - 1])));
  };
  return { L, at, weight: (len) => lookup(s, w, len), length: (we) => lookup(w, s, we) };
}

// the loop with a gap of `g` mm of outline, the two ends bent a little apart
function lay(path, g) {
  const front = path.L * 0.3; // leaves the wide end whole
  const a = front + g / 2, b = front + path.L - g / 2;
  const wa = path.weight(a % path.L), wb = path.weight(b % path.L) + path.weight(path.L);
  const joints = [];
  for (let i = 0; i <= SEGMENTS; i++) {
    let w = wa + (wb - wa) * i / SEGMENTS, base = 0;
    if (w > path.weight(path.L)) { w -= path.weight(path.L); base = path.L; }
    const len = base + path.length(w);
    const f = i / SEGMENTS;
    const e0 = Math.pow(clamp(1 - f / 0.3), 2), e1 = Math.pow(clamp(1 - (1 - f) / 0.22), 2);
    joints.push(path.at(len).add(V(-0.3 * e0, -2.6 * e0 + 1.0 * e1, 1.7 * e0)));
  }
  const back = path.at(a - 4).sub(path.at(a)).normalize();
  back.y = -0.14;
  back.normalize();
  const on = path.at(b + TAB).sub(path.at(b)).normalize();
  const ballAt = joints[0].clone().addScaledVector(back, Math.sqrt(BALL * BALL - ROD * ROD));
  const tabEnd = joints[SEGMENTS].clone().addScaledVector(on, TAB);
  return { joints, back, on, ballAt, tabEnd, gap: ballAt.distanceTo(tabEnd) - BALL };
}

function layout() {
  const path = outline();
  let lo = 10, hi = 60;
  for (let i = 0; i < 30; i++) {
    const g = (lo + hi) / 2;
    if (lay(path, g).gap < GAP) lo = g; else hi = g;
  }
  return lay(path, lo);
}

// ---------- paint ----------
const SIZE = 128, STRIPS = 3, H = 32, PAD = 2;
const TABUV = { x: 0, y: 97, w: 48, h: 30 }, BALLUV = { x: 52, y: 97, w: 75, h: 30 };
const HALF = 3.1; // half width the tab's patch covers

const mix = (c, d, t) => c.map((v, i) => v + (d[i] - v) * t);
function plastic(p) {
  let c = [210, 202, 170];
  // slow, soft yellowing
  c = mix(c, [196, 180, 134], smooth(0.36, 0.8, noise(p.x / 14 + 7, p.y / 14, p.z / 14)) * 0.5);
  c = mix(c, [220, 216, 195], smooth(0.5, 0.85, noise(p.x / 10, p.y / 10 + 3, p.z / 10)) * 0.4);
  return c;
}

// rust where the curtain rail rubbed: only the inside of the narrow end
function worn(p, n, c) {
  const inward = V(NARROW.x + 3 - p.x, 0, -p.z).normalize();
  const side = smooth(-0.5, 0.75, n.dot(inward));
  if (side <= 0 || p.x > -5) return c;
  const mid = noise(p.x / 3 + 11, p.y / 2, p.z / 3) - 0.5;
  const fine = noise(p.x / 1.2, p.y / 1.2 + 5, p.z / 1.2) - 0.5;
  // pale scum just past the stain, toward the back
  const ds = Math.hypot((p.x + 15) / 7, (p.z + 14.5) / 7) + mid * 0.7;
  const scum = (1 - smooth(0.5, 1.15, ds)) * smooth(-0.3, 0.5, n.dot(inward));
  c = mix(c, [196, 196, 178], scum * clamp(0.6 + mid));
  c = mix(c, [229, 229, 217], scum * smooth(-0.08, 0.22, fine + mid * 0.4) * 0.8);
  // the stain, soft at both ends
  const d = Math.hypot((p.x + 26) / 10, (p.z + 1) / 13.5) + mid * 0.42 + fine * 0.14;
  const stain = (1 - smooth(0.45, 1.15, d)) * side;
  c = mix(c, [142, 100, 58], clamp(stain * (1.2 + mid * 0.6)));
  c = mix(c, [108, 74, 45], (1 - smooth(0.15, 0.75, d + mid * 0.4)) * smooth(0.2, 0.9, n.dot(inward)) * 0.75);
  return c;
}

// the keyhole slot on the tab: d along the tab, q across it
function slot(d, q, c) {
  const hole = Math.hypot(d - 3.4, q) - 1.6;
  const run = Math.hypot(d - clamp(d, 3.4, 7.0), q) - 0.7;
  const e = Math.min(hole, run);
  c = mix(c, [236, 231, 208], Math.exp(-Math.pow((e - 0.55) / 0.3, 2)) * 0.6);
  return mix(c, [88, 76, 54], 1 - smooth(-0.15, 0.3, e));
}

export default function make() {
  const { joints, back, on, ballAt, tabEnd } = layout();
  const up = V(0, 1, 0);
  const frame = (p, T) => {
    const S = up.clone().cross(T).normalize();
    return { p, T, S, N: T.clone().cross(S).normalize() };
  };

  // loop frames
  const loop = joints.map((p, i) => {
    const before = i ? p.clone().sub(joints[i - 1]).normalize() : back.clone().negate();
    const after = i < SEGMENTS ? joints[i + 1].clone().sub(p).normalize() : on.clone();
    return frame(p, before.add(after).normalize());
  });

  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(SIZE, SIZE);
  const put = (x, y, c) => {
    const grain = 1 + (hash(x, y, 9) - 0.5) * 0.07;
    img.data.set([...c.map((v) => clamp(v * grain, 0, 255)), 255], (y * SIZE + x) * 4);
  };

  const s = [0];
  for (let i = 1; i <= SEGMENTS; i++) s[i] = s[i - 1] + joints[i].distanceTo(joints[i - 1]);
  const stripOf = [], start = [], stop = [];
  for (let i = 0; i < SEGMENTS; i++) {
    const k = Math.min(STRIPS - 1, Math.floor((s[i] + s[i + 1]) / 2 / s[SEGMENTS] * STRIPS));
    stripOf[i] = k;
    if (start[k] === undefined) start[k] = s[i];
    stop[k] = s[i + 1];
  }
  const span = Math.max(...stop.map((e, k) => e - start[k]));
  const WRAP = 1.125; // the tab's first corners sit an eighth turn past the start
  const uvLoop = (k, i, turn) => [
    (1 + (s[i] - start[k]) / span * (SIZE - 2)) / SIZE,
    (k * H + PAD + turn / WRAP * (H - 2 * PAD)) / SIZE,
  ];
  for (let py = 0; py < STRIPS * H; py++) {
    const k = Math.floor(py / H);
    const turn = (py + 0.5 - k * H - PAD) / (H - 2 * PAD) * WRAP;
    for (let px = 0; px < SIZE; px++) {
      const len = clamp(start[k] + (px + 0.5 - 1) / (SIZE - 2) * span, 0, s[SEGMENTS]);
      let i = 0;
      while (i < SEGMENTS - 1 && s[i + 1] < len) i++;
      const a = loop[i], b = loop[i + 1];
      const t = clamp((len - s[i]) / (s[i + 1] - s[i]));
      const n = a.S.clone().lerp(b.S, t).normalize().multiplyScalar(Math.cos(turn * TAU))
        .addScaledVector(a.N.clone().lerp(b.N, t).normalize(), Math.sin(turn * TAU));
      const p = a.p.clone().lerp(b.p, t).addScaledVector(n, ROD);
      put(px, py, worn(p, n, plastic(p)));
    }
  }

  const P = [], Nn = [], UV = [];
  const tri = (verts) => { for (const [p, n, uv] of verts) { P.push(p.clone()); Nn.push(n.clone()); UV.push(...uv); } };

  // the loop: four round-shaded sides; its last joint turns into the tab's flat section
  const tabFrame = frame(joints[SEGMENTS], on.clone());
  const rect = (g, w, h) => [[w, h], [-w, h], [-w, -h], [w, -h]].map(([a, b]) =>
    g.p.clone().addScaledVector(g.S, a).addScaledVector(g.N, b));
  const sections = loop.map((g, i) => {
    if (i === SEGMENTS) return rect(tabFrame, 1.9, 1.1);
    const before = i ? g.p.clone().sub(joints[i - 1]).normalize() : g.T;
    const miter = 1 / Math.max(0.8, before.dot(g.T));
    return [0, 1, 2, 3].map((j) => {
      const a = j / 4 * TAU;
      return g.p.clone().addScaledVector(g.S, Math.cos(a) * ROD * miter).addScaledVector(g.N, Math.sin(a) * ROD);
    });
  });
  const radial = (i, j) => sections[i][j % 4].clone().sub(loop[i].p).normalize();
  const rodVert = (k, i, j) => [sections[i][j % 4], radial(i, j), uvLoop(k, i, j / 4 + (i === SEGMENTS ? 0.125 : 0))];
  for (let i = 0; i < SEGMENTS; i++) {
    const k = stripOf[i];
    for (let j = 0; j < 4; j++) {
      const a = rodVert(k, i, j), b = rodVert(k, i, j + 1), c = rodVert(k, i + 1, j), e = rodVert(k, i + 1, j + 1);
      if (i > 0) { tri([a, b, c]); tri([b, e, c]); }
    }
  }

  // the ball: eight sides, three rings and the nose, joined to the rod with no faces inside
  const bf = frame(ballAt, back.clone());
  const neck = Math.asin(Math.sqrt(1 - Math.pow(ROD / BALL, 2)));
  const lats = [-neck, 0, Math.PI / 4];
  const uvBall = (j, v) => [(BALLUV.x + 0.5 + j / 8 * (BALLUV.w - 1)) / SIZE, (BALLUV.y + 0.5 + v * (BALLUV.h - 1)) / SIZE];
  const rows = [0, 0.45, 0.75, 1];
  for (let py = 0; py < BALLUV.h; py++) {
    for (let px = 0; px < BALLUV.w; px++) {
      const a = px / (BALLUV.w - 1) * TAU, v = py / (BALLUV.h - 1);
      const lat = -neck + v * (Math.PI / 2 + neck);
      const n = bf.S.clone().multiplyScalar(Math.cos(a) * Math.cos(lat))
        .addScaledVector(bf.N, Math.sin(a) * Math.cos(lat)).addScaledVector(bf.T, Math.sin(lat));
      const p = ballAt.clone().addScaledVector(n, BALL);
      put(BALLUV.x + px, BALLUV.y + py, plastic(p));
    }
  }
  // ball vertices, going the same way round as the rod
  const bv = (r, j) => {
    const lat = lats[r], a = j / 8 * TAU;
    // angle measured in the rod's own frame at joint 0
    const g = loop[0];
    const axis = bf.T;
    const side = g.S.clone().addScaledVector(axis, -g.S.dot(axis)).normalize();
    const lift = axis.clone().cross(side).normalize();
    if (lift.dot(g.N) < 0) lift.negate();
    const n = side.multiplyScalar(Math.cos(a) * Math.cos(lat))
      .addScaledVector(lift, Math.sin(a) * Math.cos(lat)).addScaledVector(axis, Math.sin(lat));
    return [ballAt.clone().addScaledVector(n, BALL), n, uvBall(j, rows[r])];
  };
  // the rod's end ring is the ball's first ring: move its corners onto it
  for (let j = 0; j < 4; j++) sections[0][j].copy(bv(0, j * 2)[0]);
  // first length of rod, meeting the eight corners of the neck
  {
    const k = stripOf[0];
    const c = (j) => rodVert(k, 1, j);
    const a = (j) => [bv(0, j)[0], radial(0, Math.floor(j / 2)).add(radial(0, Math.ceil(j / 2))).normalize(),
      uvLoop(k, 0, j / 8)];
    for (let j = 0; j < 4; j++) {
      tri([a(2 * j), a(2 * j + 1), c(j)]);
      tri([a(2 * j + 1), c(j + 1), c(j)]);
      tri([a(2 * j + 1), a(2 * j + 2), c(j + 1)]);
    }
  }
  // the ball runs from the neck back toward the nose
  const nose = [ballAt.clone().addScaledVector(bf.T, BALL), bf.T.clone()];
  for (let j = 0; j < 8; j++) {
    for (let r = 0; r < 2; r++) {
      tri([bv(r, j), bv(r + 1, j), bv(r, j + 1)]);
      tri([bv(r, j + 1), bv(r + 1, j), bv(r + 1, j + 1)]);
    }
    tri([bv(2, j), [...nose, uvBall(j + 0.5, 1)], bv(2, j + 1)]);
  }

  // the keyhole tab: flat faces, hard edges
  const wide = frame(joints[SEGMENTS].clone().addScaledVector(on, 2.6), on.clone());
  const end = frame(tabEnd, on.clone());
  const tab = [[0, sections[SEGMENTS], 1.9], [2.6, rect(wide, 3.0, 1.1), 3.0], [TAB, rect(end, 2.4, 1.1), 2.4]];
  const uvTab = (d, q) => [(TABUV.x + 0.5 + d / TAB * (TABUV.w - 1)) / SIZE,
    (TABUV.y + 0.5 + (q / HALF * 0.5 + 0.5) * (TABUV.h - 1)) / SIZE];
  for (let py = 0; py < TABUV.h; py++) {
    for (let px = 0; px < TABUV.w; px++) {
      const d = px / (TABUV.w - 1) * TAB, q = (py / (TABUV.h - 1) * 2 - 1) * HALF;
      const p = joints[SEGMENTS].clone().addScaledVector(on, d).addScaledVector(tabFrame.S, q);
      put(TABUV.x + px, TABUV.y + py, slot(d, q, plastic(p)));
    }
  }
  const flat = (verts) => {
    const n = verts[1][0].clone().sub(verts[0][0]).cross(verts[2][0].clone().sub(verts[0][0])).normalize();
    tri(verts.map(([p, uv]) => [p, n, uv]));
  };
  // the thin edges take a plain piece of the ball's patch
  const uvEdge = (d, down) => [(BALLUV.x + 2 + d * 4) / SIZE, (BALLUV.y + 3 + down * 8) / SIZE];
  const corner = (i, j, face) => {
    j %= 4;
    const [d, pts, w] = tab[i];
    if (face % 2) return [pts[j], uvEdge(d, j < 2 ? 0 : 1)];
    return [pts[j], uvTab(d, j === 0 || j === 3 ? w : -w)];
  };
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 4; j++) {
      const a = corner(i, j, j), b = corner(i, j + 1, j), c = corner(i + 1, j, j), e = corner(i + 1, j + 1, j);
      flat([a, b, c]); flat([b, e, c]);
    }
  }
  const lastUv = [uvEdge(5.4, 0), uvEdge(0, 0), uvEdge(0, 1), uvEdge(5.4, 1)];
  flat([0, 1, 2].map((j) => [tab[2][1][j], lastUv[j]]));
  flat([0, 2, 3].map((j) => [tab[2][1][j], lastUv[j]]));
  ctx.putImageData(img, 0, 0);

  // settle it: tip it until its weight sits as low as it can
  const com = V(0, 0, 0);
  let weight = 0;
  const lump = (p, m) => { com.addScaledVector(p, m); weight += m; };
  for (let i = 0; i < SEGMENTS; i++) {
    lump(joints[i].clone().lerp(joints[i + 1], 0.5), joints[i].distanceTo(joints[i + 1]) * Math.PI * ROD * ROD);
  }
  lump(ballAt, 4.19 * BALL ** 3);
  lump(joints[SEGMENTS].clone().lerp(tabEnd, 0.55), TAB * 5.4 * 2.2);
  com.divideScalar(weight);
  const pos = P;
  const quat = (x, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, 0, z));
  const height = (x, z) => {
    const q = quat(x, z);
    let min = Infinity;
    for (const p of pos) min = Math.min(min, p.clone().applyQuaternion(q).y);
    return com.clone().applyQuaternion(q).y - min;
  };
  let rx = 0, rz = 0, best = height(0, 0);
  for (let step = 0.04; step > 0.00002; step *= 0.7) {
    for (let moved = true, n = 0; moved && n < 100; n++) {
      moved = false;
      for (let dir = 0; dir < 90; dir++) {
        const a = dir / 90 * Math.PI * 2;
        const x = rx + Math.cos(a) * step, z = rz + Math.sin(a) * step;
        const h = height(x, z);
        if (h < best - 1e-9) { best = h; rx = x; rz = z; moved = true; }
      }
    }
  }
  const q = quat(rx, rz);
  const box = new THREE.Box3().setFromPoints(P.map((p) => p.applyQuaternion(q)));
  const mid = box.getCenter(V(0, 0, 0));
  const flatP = [], flatN = [];
  for (const p of P) flatP.push((p.x - mid.x) / 1000, (p.y - box.min.y) / 1000, (p.z - mid.z) / 1000);
  for (const n of Nn) flatN.push(...n.applyQuaternion(q).toArray());

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(flatP, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(flatN, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2));

  const tex = new THREE.CanvasTexture(canvas);
  tex.flipY = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.48, metalness: 0 }));
  mesh.name = "ring";
  mesh.castShadow = mesh.receiveShadow = true;
  const group = new THREE.Group();
  group.name = "shower curtain ring";
  group.add(mesh);
  return group;
}
