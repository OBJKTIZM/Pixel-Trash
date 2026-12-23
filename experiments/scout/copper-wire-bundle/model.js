import * as THREE from "three";

// Scavenged coil of thick copper cable: three five-sided strands, one of them
// sprung out in a bow, two loose ends with fanned wires, two wire ties. Metres, Y up.

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const RAD = Math.PI / 180;
const R = 0.016;              // strand circumradius, about 30 mm thick
const RX = 0.108, RZ = 0.102; // ring centreline, slightly oval
const SIDES = 5;
const TEX = 1024;

// ---------- paths ----------

function radial(th) { return V(Math.cos(th) / RX, 0, Math.sin(th) / RZ).normalize(); }
function ringPoint(deg, d, y) {
  const th = deg * RAD;
  return V(RX * Math.cos(th), y, RZ * Math.sin(th)).addScaledVector(radial(th), d);
}
const LOW = R * Math.cos(36 * RAD); // centre height when a flat face is down

// each station: angle (degrees), radial offset, height, radius factor
const along = list => list.map(([a, d, y]) => ringPoint(a, d, y));

function innerStrand() {
  return { closed: true, pts: along([[12, -.016, LOW], [42, -.018, LOW], [72, -.015, LOW], [102, -.014, LOW],
    [132, -.019, LOW], [162, -.015, .019], [192, -.006, .031], [222, -.001, .036], [252, -.004, .032],
    [282, -.015, .018], [312, -.018, LOW], [342, -.014, LOW]]) };
}

function outerStrand() {
  // the sprung strand bows out and up at the front left, then settles back
  return { closed: true, pts: along([[2, .016, LOW], [30, .019, LOW], [58, .016, LOW], [86, .017, LOW],
    [108, .026, .022], [129, .046, .042], [150, .053, .052], [172, .038, .037], [196, .018, LOW],
    [226, .017, LOW], [256, .020, LOW], [288, .015, LOW], [320, .018, LOW], [344, .014, LOW]]) };
}

function topStrand() {
  const pts = along([
    [30, .045, .028], [45, .031, .036], [62, .014, .040],
    [82, .002, .038], [108, -.004, .039], [134, -.006, .037], [160, .000, .040],
    [186, -.012, .024], [212, -.018, LOW + .001], [238, -.017, .016], [264, -.006, .034], [288, .004, .041],
    [309, .011, .041], [325, .024, .042], [339, .036, .043]]);
  const rad = pts.map(() => 1);
  rad[0] = rad[pts.length - 1] = .74; // slight taper over the last 40 mm
  return { pts, rad, closed: false };
}

// ---------- tube ----------

function frames(path) {
  const { pts, closed } = path, n = pts.length, out = [];
  for (let i = 0; i < n; i++) {
    const prev = closed ? pts[(i + n - 1) % n] : pts[Math.max(0, i - 1)];
    const next = closed ? pts[(i + 1) % n] : pts[Math.min(n - 1, i + 1)];
    const a = pts[i].clone().sub(prev), b = next.clone().sub(pts[i]);
    if (a.lengthSq() === 0) a.copy(b);
    if (b.lengthSq() === 0) b.copy(a);
    a.normalize(); b.normalize();
    const T = a.clone().add(b).normalize();
    const S = V().crossVectors(UP, T).normalize();
    const U = V().crossVectors(T, S).normalize();
    const miter = Math.min(1.14, 1 / Math.max(.5, a.dot(T)));
    out.push({ p: pts[i], T, S, U, miter });
  }
  return out;
}

class Builder {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.tris = []; }
  // v: {p, n, x, y} with x,y in atlas pixels
  tri(a, b, c, info) {
    const face = V().subVectors(b.p, a.p).cross(V().subVectors(c.p, a.p));
    const avg = a.n.clone().add(b.n).add(c.n);
    if (face.dot(avg) < 0) [b, c] = [c, b];
    for (const q of [a, b, c]) {
      this.pos.push(q.p.x, q.p.y, q.p.z);
      this.nor.push(q.n.x, q.n.y, q.n.z);
      this.uv.push(q.x / TEX, 1 - q.y / TEX);
    }
    this.tris.push({ v: [a, b, c], ...info });
  }
  quad(a, b, c, d, info) { this.tri(a, b, c, info); this.tri(a, c, d, info); }
}

const ROW = 296;                 // atlas rows of the three strands
const ROW_TOP = i => 4 + i * ROW;
const ROW_H = 288;

function tube(B, path, id) {
  const F = frames(path), n = F.length;
  const count = path.closed ? n + 1 : n;
  const len = [0];
  for (let i = 1; i < count; i++) len.push(len[i - 1] + F[i % n].p.distanceTo(F[(i - 1) % n].p));
  const total = len[count - 1];
  const rings = [];
  for (let i = 0; i < count; i++) {
    const f = F[i % n], ring = [];
    const r = R * (path.rad ? path.rad[i % n] : 1);
    for (let k = 0; k <= SIDES; k++) {
      const a = (90 + 360 / SIDES * k) * RAD;
      const nrm = f.S.clone().multiplyScalar(Math.cos(a)).addScaledVector(f.U, Math.sin(a));
      const p = f.p.clone()
        .addScaledVector(f.S, Math.cos(a) * r * f.miter)
        .addScaledVector(f.U, Math.sin(a) * r);
      if (p.y < .0004) p.y = .0004;
      ring.push({ p, n: nrm.normalize(), x: 2 + 1020 * len[i] / total, y: ROW_TOP(id) + ROW_H * k / SIDES });
    }
    rings.push(ring);
  }
  for (let i = 0; i < count - 1; i++)
    for (let k = 0; k < SIDES; k++)
      B.quad(rings[i][k], rings[i + 1][k], rings[i + 1][k + 1], rings[i][k + 1], { kind: "strand", id });
  if (!path.closed) {
    for (const [ri, dir] of [[0, -1], [count - 1, 1]]) {
      const n2 = F[ri].T.clone().multiplyScalar(dir);
      const cap = [0, 1, 2, 3, 4].map(k => {
        const a = (90 + 72 * k) * RAD;
        return { p: rings[ri][k].p, n: n2, x: 60 + 30 * Math.cos(a), y: 972 - 30 * Math.sin(a) };
      });
      for (let k = 1; k < SIDES - 1; k++) B.tri(cap[0], cap[k], cap[k + 1], { kind: "cut", id });
      fan(B, F[ri].p, n2, R * path.rad[ri], ri ? 1 : 0);
    }
  }
  return { F, rings, total, closed: path.closed };
}

// ---------- the separate wires at a loose end ----------

function fan(B, centre, dir, r, seed) {
  const s = V().crossVectors(UP, dir).normalize(), u = V().crossVectors(dir, s).normalize();
  // side, up, length, kinked
  const wires = [[-.9, .1, .040, 1], [-.35, .8, .030, 0], [.05, -.1, .046, 1], [.45, .7, .040, 0],
    [.95, .0, .032, 0], [.2, -.8, .028, 0]];
  wires.forEach(([a, b, l, kink], j) => {
    if (seed) a = -a;
    const out = s.clone().multiplyScalar(a).addScaledVector(u, b);
    const base = centre.clone().addScaledVector(out, r * .55);
    const tip = base.clone().addScaledVector(dir, l).addScaledVector(out, l * .55);
    tip.y = Math.max(.003, tip.y + (j % 2 ? .006 : -.004));
    const ringAt = (c, rr, x) => [0, 1, 2, 3].map(k => {
      const t = (90 + 120 * k) * RAD;
      const d = s.clone().multiplyScalar(Math.cos(t)).addScaledVector(u, Math.sin(t));
      return { p: c.clone().addScaledVector(d, rr), n: d, x, y: 898 + 30 * k / 3 };
    });
    const A = ringAt(base, .0031, 20);
    let M = A, from = base, x = 20;
    if (kink) {
      const mid = base.clone().addScaledVector(dir, l * .55).addScaledVector(out, l * .14);
      M = ringAt(mid, .0027, 70); from = mid; x = 70;
      for (let k = 0; k < 3; k++) B.quad(A[k], M[k], M[k + 1], A[k + 1], { kind: "wire" });
    }
    const n = tip.clone().sub(from).normalize();
    for (let k = 0; k < 3; k++)
      B.tri(M[k], { p: tip, n, x: 128, y: 898 + 30 * (k + .5) / 3 }, M[k + 1], { kind: "wire" });
  });
}

// ---------- ties ----------

function sectionPoints(tubes, deg) {
  // where the plane through the ring at this angle cuts the strand edges
  const c = ringPoint(deg, 0, 0), e = radial(deg * RAD);
  const t = V().crossVectors(e, UP).normalize();
  const out = [];
  for (const tb of tubes) {
    for (let i = 0; i < tb.rings.length - 1; i++)
      for (let k = 0; k < SIDES; k++) {
        const a = tb.rings[i][k].p, b = tb.rings[i + 1][k].p;
        const da = a.clone().sub(c).dot(t), db = b.clone().sub(c).dot(t);
        if (da * db > 0 || da === db) continue;
        const p = a.clone().lerp(b, da / (da - db)).sub(c);
        const x = p.dot(e);
        if (Math.abs(x) < .07) out.push([x, p.y]);
      }
  }
  return { out, c, e, t };
}

function hull(pts) {
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = list => {
    const h = [];
    for (const p of list) {
      while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop();
      h.push(p);
    }
    h.pop(); return h;
  };
  return half(pts).concat(half(pts.slice().reverse())); // counter-clockwise
}

// drop edges by stretching the neighbours until they meet, so nothing is cut into
function simplify(h, n) {
  while (h.length > n) {
    let best = null;
    for (let i = 0; i < h.length; i++) {
      const m = h.length;
      const a = h[(i + m - 1) % m], b = h[i], c = h[(i + 1) % m], d = h[(i + 2) % m];
      const r = [b[0] - a[0], b[1] - a[1]], s = [c[0] - d[0], c[1] - d[1]];
      const den = r[0] * s[1] - r[1] * s[0];
      if (Math.abs(den) < 1e-12) continue;
      const u = ((d[0] - a[0]) * s[1] - (d[1] - a[1]) * s[0]) / den;
      if (u < 1) continue;
      const x = [a[0] + r[0] * u, a[1] + r[1] * u];
      const area = Math.abs((x[0] - b[0]) * (c[1] - b[1]) - (x[1] - b[1]) * (c[0] - b[0]));
      if (!best || area < best.area) best = { i, x, area };
    }
    if (!best) break;
    h[best.i] = best.x;
    h.splice((best.i + 1) % h.length, 1);
  }
  return h;
}

function tie(B, tubes, deg, lean) {
  const S = sectionPoints(tubes, deg);
  const h = simplify(hull(S.out), 6);
  const n = h.length, W = .0058;
  const cen = h.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]);
  const grow = h.map(([x, y]) => {
    const dx = x - cen[0], dy = y - cen[1], l = Math.hypot(dx, dy);
    return [x + dx / l * .0022, Math.max(0, y + dy / l * .0022)];
  });
  const world = (p, side) => S.c.clone().addScaledVector(S.e, p[0]).addScaledVector(S.t, side * W + lean * (p[1] - .03)).setY(p[1]);
  const lens = grow.map((p, i) => Math.hypot(grow[(i + 1) % n][0] - p[0], grow[(i + 1) % n][1] - p[1]));
  const total = lens.reduce((a, b) => a + b, 0);
  let s = 0;
  for (let i = 0; i < n; i++) {
    const p = grow[i], q = grow[(i + 1) % n];
    const dx = q[0] - p[0], dy = q[1] - p[1];
    const nrm = S.e.clone().multiplyScalar(dy).addScaledVector(UP, -dx).normalize();
    const x0 = 140 + 560 * s / total, x1 = 140 + 560 * (s + lens[i]) / total;
    B.quad(
      { p: world(p, -1), n: nrm, x: x0, y: 920 }, { p: world(q, -1), n: nrm, x: x1, y: 920 },
      { p: world(q, 1), n: nrm, x: x1, y: 970 }, { p: world(p, 1), n: nrm, x: x0, y: 970 },
      { kind: "tie" });
    s += lens[i];
  }
  // the twisted tail, standing off the highest corner
  let top = 0;
  grow.forEach((p, i) => { if (p[1] > grow[top][1]) top = i; });
  const base = world(grow[top], 0); base.y -= .0015;
  const mid = base.clone().addScaledVector(UP, .011).addScaledVector(S.e, .008).addScaledVector(S.t, .002);
  const tip = mid.clone().addScaledVector(UP, .001).addScaledVector(S.e, .013).addScaledVector(S.t, .007);
  const axis = mid.clone().sub(base).normalize();
  const a1 = V().crossVectors(axis, S.t).normalize(), a2 = V().crossVectors(axis, a1).normalize();
  const ringAt = (c, r, rot, x) => [0, 1, 2, 3].map(k => {
    const a = (rot + 120 * k) * RAD;
    const d = a1.clone().multiplyScalar(Math.cos(a)).addScaledVector(a2, Math.sin(a));
    return { p: c.clone().addScaledVector(d, r), n: d, x, y: 920 + 80 * k / 3 + 6 };
  });
  const A = ringAt(base, .0068, 0, 720), M = ringAt(mid, .0056, 40, 860);
  for (let k = 0; k < 3; k++) {
    B.quad(A[k], M[k], M[k + 1], A[k + 1], { kind: "tie" });
    const end = { p: tip, n: tip.clone().sub(mid).normalize(), x: 1000, y: 920 + 80 * (k + .5) / 3 + 6 };
    B.tri(M[k], end, M[k + 1], { kind: "tie" });
  }
  const tip2 = mid.clone().addScaledVector(UP, .004).addScaledVector(S.e, -.010).addScaledVector(S.t, -.009);
  const M2 = ringAt(mid, .0050, 100, 880);
  for (let k = 0; k < 3; k++)
    B.tri(M2[k], { p: tip2, n: tip2.clone().sub(mid).normalize(), x: 1000, y: M2[k].y + 13 }, M2[k + 1], { kind: "tie" });
}

// ---------- paint ----------

function hash(x, y, z) {
  let h = (x * 374761393 + y * 668265263 + z * 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const s = t => t * t * (3 - 2 * t);
  const fx = s(x - ix), fy = s(y - iy), fz = s(z - iz);
  const l = (a, b, t) => a + (b - a) * t;
  const c = (dx, dy, dz) => hash(ix + dx, iy + dy, iz + dz);
  return l(l(l(c(0, 0, 0), c(1, 0, 0), fx), l(c(0, 1, 0), c(1, 1, 0), fx), fy),
    l(l(c(0, 0, 1), c(1, 0, 1), fx), l(c(0, 1, 1), c(1, 1, 1), fx), fy), fz);
}
const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
const step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

const TONES = [[94, 67, 54], [106, 72, 55], [117, 80, 60]]; // inner, loop, top
const WIRES = 14;
const PITCH = .25;               // metres of strand for one full twist

function paint(B, tubes) {
  const col = new Uint8ClampedArray(TEX * TEX * 4);
  const height = new Float32Array(TEX * TEX);
  for (let i = 0; i < TEX * TEX; i++) col.set([112, 74, 54, 255], i * 4);

  // centreline samples, for how close each point is to a neighbouring strand
  const lines = tubes.map(tb => {
    const out = [], n = tb.F.length, segs = tb.closed ? n : n - 1;
    for (let i = 0; i < segs; i++)
      for (let k = 0; k < 8; k++) out.push(tb.F[i].p.clone().lerp(tb.F[(i + 1) % n].p, k / 8));
    return out;
  });
  const near = (p, id) => {
    let m = 1;
    lines.forEach((l, j) => {
      if (j === id) return;
      for (const q of l) {
        const d = (q.x - p.x) ** 2 + (q.y - p.y) ** 2 + (q.z - p.z) ** 2;
        if (d < m) m = d;
      }
    });
    return Math.sqrt(m) - R * .85; // distance to the neighbour's surface
  };
  const rubs = [[100, -.004, .056], [150, .053, .068], [285, .004, .058], [42, .030, .052]]
    .map(([a, d, y]) => ringPoint(a, d, y));

  const P = V(), N = V();
  for (const tr of B.tris) {
    const [a, b, c] = tr.v;
    const den = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y);
    if (Math.abs(den) < 1e-6) continue;
    const x0 = Math.max(0, Math.floor(Math.min(a.x, b.x, c.x)) - 2), x1 = Math.min(TEX - 1, Math.ceil(Math.max(a.x, b.x, c.x)) + 2);
    const y0 = Math.max(0, Math.floor(Math.min(a.y, b.y, c.y)) - 3), y1 = Math.min(TEX - 1, Math.ceil(Math.max(a.y, b.y, c.y)) + 3);
    const pad = -.012;
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const l1 = ((b.y - c.y) * (x + .5 - c.x) + (c.x - b.x) * (y + .5 - c.y)) / den;
        const l2 = ((c.y - a.y) * (x + .5 - c.x) + (a.x - c.x) * (y + .5 - c.y)) / den;
        const l3 = 1 - l1 - l2;
        if (tr.kind !== "strand" && (l1 < pad || l2 < pad || l3 < pad)) continue;
        if (tr.kind === "strand" && (l1 < -.004 || l2 < -.004 || l3 < -.004)) continue;
        P.set(0, 0, 0).addScaledVector(a.p, l1).addScaledVector(b.p, l2).addScaledVector(c.p, l3);
        N.set(0, 0, 0).addScaledVector(a.n, l1).addScaledVector(b.n, l2).addScaledVector(c.n, l3).normalize();

        const grain = (noise(x / 1.7, y / 1.7, 3) - .5) * .11;
        const soft = (noise(P.x * 38, P.y * 38, P.z * 38) - .5) * .22;
        const blot = noise(P.x * 75 + 9, P.y * 75, P.z * 75) * .65 + noise(P.x * 210, P.y * 210, P.z * 210) * .35;
        const fine = noise(P.x * 420, P.y * 420, P.z * 420);
        let rgb, h = 0;

        if (tr.kind === "strand") {
          const id = tr.id;
          const u = (x + .5 - 2) / 1020, v = (y + .5 - ROW_TOP(id)) / ROW_H;
          const phase = v * WIRES + u * WIRES * Math.round(tubes[id].total / PITCH);
          const wi = ((Math.floor(phase) % WIRES) + WIRES) % WIRES;
          const f = phase - Math.floor(phase);
          const crest = Math.sin(Math.PI * f);          // 0 in the groove, 1 on the wire
          const groove = 1 - step(.05, .55, crest);
          h = Math.sqrt(crest) * .0005;
          rgb = TONES[id].slice();
          let m = 1 + (hash(wi, id, 7) - .5) * .09 + soft + grain;
          m *= 1 - groove * .2;
          m *= 1 + step(.55, 1, crest) * .05 * (1 - 1.6 * Math.abs(f - .4));
          rgb = rgb.map(q => q * m);

          const gap = near(P, id);
          const inGap = 1 - step(-.003, .009, gap);
          const under = Math.max(step(.05, -.55, N.y), 1 - step(.003, .021, P.y + (blot - .5) * .024));
          // grey-green tarnish: in the gaps and along the underside only
          let t = Math.max(inGap * 1.15, under * 1.1) * step(.28, .66, blot + groove * .22);
          t = clamp(t * (.8 + groove * .45 + (fine - .5) * .5));
          rgb = mix(rgb, mix([94, 110, 92], [129, 139, 117], fine).map(q => q * (1 - groove * .28 + grain)), t * .93);
          rgb = rgb.map(q => q * (1 - inGap * .30));

          let rub = 0;
          for (const r of rubs) rub = Math.max(rub, 1 - step(.010, .048, P.distanceTo(r) + (blot - .5) * .03));
          rub *= step(.25, .8, N.y) * step(.45, .95, crest) * (1 - t);
          rgb = mix(rgb, [184, 122, 80], rub * .9);
        } else if (tr.kind === "wire") {
          const t = step(.35, .75, blot) * (1 - step(20, 75, x));
          rgb = mix([128, 84, 60], [160, 106, 72], step(60, 128, x)).map(q => q * (1 + soft + grain));
          rgb = mix(rgb, [100, 114, 94], t * .7);
        } else if (tr.kind === "tie") {
          // two thin dull wires twisted side by side
          const across = y < 978 && x < 710 ? (y - 920) / 50 : (y - 926) / 80 * 3;
          const wob = x < 710 ? (noise(x / 70, 5, 1) - .5) * .12 : x / 34;
          const g = Math.abs(Math.sin(Math.PI * (across * 2 + wob + (x < 710 ? 0 : across))));
          h = Math.sqrt(g) * .0014;
          const m = (.52 + .55 * step(0, .8, g)) * (1 + soft + grain);
          rgb = [80, 70, 62].map(q => q * m);
          const t = (1 - step(.004, .024, P.y)) * step(.3, .7, blot);
          rgb = mix(rgb, [104, 115, 96], t * .8);
        } else {
          // cut end: bundled wire tips
          const cx = (x % 14) - 7, cy = ((y + (Math.floor(x / 14) % 2) * 7) % 14) - 7;
          const d = Math.hypot(cx, cy) / 7;
          rgb = mix([150, 100, 68], [74, 52, 40], step(.55, 1, d)).map(q => q * (1 + grain));
        }
        const i = y * TEX + x;
        col[i * 4] = rgb[0]; col[i * 4 + 1] = rgb[1]; col[i * 4 + 2] = rgb[2];
        height[i] = h;
      }
  }

  // normal map from the painted wire heights (metres per pixel differ by row)
  const nrm = new Uint8ClampedArray(TEX * TEX * 4);
  for (let y = 0; y < TEX; y++) {
    const row = y < 892 ? Math.min(2, Math.floor(y / ROW)) : -1;
    const mx = row < 0 ? .0004 : tubes[row].total / 1020;
    const my = row < 0 ? .0003 : (2 * SIDES * R * Math.sin(Math.PI / SIDES)) / ROW_H;
    for (let x = 0; x < TEX; x++) {
      const i = y * TEX + x;
      const hx = height[y * TEX + Math.min(TEX - 1, x + 1)] - height[y * TEX + Math.max(0, x - 1)];
      const hy = height[Math.min(TEX - 1, y + 1) * TEX + x] - height[Math.max(0, y - 1) * TEX + x];
      let nx = -hx / (2 * mx) * .7, ny = hy / (2 * my) * .7;
      nx = Math.max(-1, Math.min(1, nx)); ny = Math.max(-1, Math.min(1, ny));
      const l = Math.hypot(nx, ny, 1);
      nrm.set([(nx / l * .5 + .5) * 255, (ny / l * .5 + .5) * 255, (1 / l * .5 + .5) * 255, 255], i * 4);
    }
  }

  const toTexture = data => {
    const cv = document.createElement("canvas");
    cv.width = cv.height = TEX;
    cv.getContext("2d").putImageData(new ImageData(data, TEX, TEX), 0, 0);
    const tex = new THREE.CanvasTexture(cv);
    tex.anisotropy = 8;
    return tex;
  };
  const map = toTexture(col);
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, normalMap: toTexture(nrm) };
}

export default function make() {
  const B = new Builder();
  const tubes = [innerStrand(), outerStrand(), topStrand()].map((p, i) => tube(B, p, i));
  tie(B, tubes, 76, .10);
  tie(B, tubes, 238, -.14);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(B.pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(B.nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(B.uv, 2));

  const { map, normalMap } = paint(B, tubes);
  const mat = new THREE.MeshStandardMaterial({ map, normalMap, roughness: .56, metalness: .32 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "copper_wire_bundle";

  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);

  const group = new THREE.Group();
  group.name = "copper wire bundle";
  group.add(mesh);
  return group;
}
