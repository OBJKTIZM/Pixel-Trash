import * as THREE from "three";

// Built in millimetres, scaled to metres at the end.
const C = 28.6;          // hub to lobe centre
const R = 13;            // lobe radius
const RMIN = 11.3;       // waist: hub to the bottom of each neck curve
const H = 3.5;           // half thickness of the body
const EDGE = 1.8;        // where the rounded edge turns into the side
const INSET = 1.3;       // rounded edge on top
const FOOT = 0.55;       // share of that inset at the underside
const HOLE = 10.5;       // bearing seat
const LOBES = [60, 180, 300];
const GONE = 1;          // lobe whose bearing is lost: the back one, the light end that rides up
const S = 512;

const rad = (d) => d * Math.PI / 180;
const dir = (d) => [Math.sin(rad(d)), Math.cos(rad(d))];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const len = (a) => Math.hypot(a[0], a[1]);
const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l]; };
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lobeC = (i) => add([0, 0], dir(LOBES[i]), C);

// ---------- outline ----------
function outline() {
  // neck circle: touches both neighbouring lobes, its nearest point RMIN from the hub
  const half = C * Math.sin(rad(60)), along = C * 0.5;
  const D = (half * half + along * along - (R - RMIN) ** 2) / (2 * (R - RMIN) + 2 * along);
  const rho = D - RMIN;
  // angle (from the lobe's outward direction) where the lobe meets the neck
  const nc = add([0, 0], dir(0), D), lc = lobeC(0);
  const t = add(lc, norm(sub(nc, lc)), R);
  const reach = Math.acos(clamp(((t[0] - lc[0]) * dir(60)[0] + (t[1] - lc[1]) * dir(60)[1]) / R, -1, 1)) * 180 / Math.PI;
  const tn = sub(t, nc);
  const neckHalf = Math.abs(((Math.atan2(tn[0], tn[1]) * 180 / Math.PI) - 180 + 540) % 360 - 180);

  const pts = [];
  let crack = null;
  for (let i = 0; i < 3; i++) {
    const c = lobeC(i);
    for (let k = 0; k <= 11; k++) {
      const n = dir(LOBES[i] - reach + (2 * reach * k) / 11);
      const p = add(c, n, R);
      pts.push({ p, n, q: add(p, n, -INSET), group: i });
    }
    const mid = LOBES[i] + 60, centre = add([0, 0], dir(mid), D);
    const neckPoint = (f) => {
      const n = dir(mid + 180 + neckHalf - 2 * neckHalf * f);
      const p = add(centre, n, rho);
      const out = [-n[0], -n[1]];
      return { p, n: out, q: add(p, out, -INSET), group: i };
    };
    for (let k = 1; k <= 4; k++) {
      // the cracked neck is the front one, on the left arm's side
      if (i === 2 && k === 2) {
        const a = neckPoint(0.292), m = neckPoint(0.31), b = neckPoint(0.328);
        const into = [-m.n[0], -m.n[1]];
        const tip = add(m.p, into, 1.6);
        const v = { p: tip, n: m.n, q: add(tip, into, 0.8), group: i, notch: true };
        a.notchNext = true;
        v.notchNext = true;
        pts.push(a, v, b);
        crack = { start: m.p.slice(), tip: tip.slice(), into };
      } else pts.push(neckPoint([0.15, 0.31, 0.53, 0.76][k - 1]));
    }
  }
  return { pts, crack };
}

// ---------- texture layout (pixels) ----------
const TOP = { x: 0, y: 0, w: 330, h: 298, s: 4.3, cx: 0, cz: -7.0 };
const BOT = { x: 334, y: 0, w: 178, h: 164, s: 2.3, cx: 0, cz: -7.0 };
const CAP = { x: 336, y: 170, w: 116, h: 116, s: 6, cx: 0, cz: 0 };
const ROWS = [{ y: 304, h: 40 }, { y: 350, h: 40 }, { y: 396, h: 40 }];
const WALL = { y: 442, h: 36 };
const SIDE = { y: 482, h: 26 };
const uvPx = (px, py) => [px / S, 1 - py / S];
const uvPlan = (A, x, z) => uvPx(A.x + A.w / 2 + (x - A.cx) * A.s, A.y + A.h / 2 + (z - A.cz) * A.s);

// ---------- mesh helper ----------
function Builder() {
  const P = [], N = [], U = [];
  const tri = (a, b, c) => {
    const e1 = new THREE.Vector3().subVectors(new THREE.Vector3(...b.p), new THREE.Vector3(...a.p));
    const e2 = new THREE.Vector3().subVectors(new THREE.Vector3(...c.p), new THREE.Vector3(...a.p));
    const f = e1.cross(e2);
    const m = [a.n[0] + b.n[0] + c.n[0], a.n[1] + b.n[1] + c.n[1], a.n[2] + b.n[2] + c.n[2]];
    const list = f.x * m[0] + f.y * m[1] + f.z * m[2] < 0 ? [a, c, b] : [a, b, c];
    for (const v of list) {
      P.push(...v.p);
      const l = Math.hypot(...v.n);
      N.push(v.n[0] / l, v.n[1] / l, v.n[2] / l);
      U.push(...v.u);
    }
  };
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  const geometry = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
    return g;
  };
  return { tri, quad, geometry };
}

// ---------- body ----------
function buildBody(pts) {
  const b = Builder();
  const n = pts.length;
  const PROFILE = [
    { k: 1, y: H, ny: 1 },
    { k: 0, y: EDGE, ny: 0 },
    { k: FOOT, y: -H, ny: -0.22 },
  ];
  const vs = [0, Math.hypot(INSET, H - EDGE)];
  vs.push(vs[1] + H + EDGE);
  const rows = [0, 1, 2].map(() => ({ segs: [], len: 0 }));
  for (let i = 0; i < n; i++) {
    const A = pts[i], B = pts[(i + 1) % n], r = rows[A.group];
    const l = len(sub(B.p, A.p));
    r.segs.push({ A, B, at: r.len, l });
    r.len += l;
  }
  const su = 500 / Math.max(...rows.map((r) => r.len));
  const sv = 36 / vs[2];
  rows.forEach((r, ri) => {
    for (const seg of r.segs) {
      const { A, B } = seg;
      let flat = null;
      if (A.notchNext) {
        const d = norm(sub(B.p, A.p));
        flat = [d[1], -d[0]];
        if (flat[0] * A.n[0] + flat[1] * A.n[1] < 0) flat = [-flat[0], -flat[1]];
      }
      const vert = (pt, k, at) => {
        const pr = PROFILE[k], xz = add(pt.p, sub(pt.q, pt.p), pr.k), hn = flat || pt.n;
        return {
          p: [xz[0], pr.y, xz[1]],
          n: pr.k === 1 ? [0, 1, 0] : [hn[0], pr.ny, hn[1]],
          u: uvPx(6 + at * su, ROWS[ri].y + 2 + vs[k] * sv),
        };
      };
      for (let k = 0; k < 2; k++)
        b.quad(vert(A, k, seg.at), vert(B, k, seg.at + seg.l), vert(B, k + 1, seg.at + seg.l), vert(A, k + 1, seg.at));
    }
  });

  // flat faces, with the empty seat cut through
  const gc = lobeC(GONE), SEAT = 16;
  const hole = [];
  for (let k = 0; k < SEAT; k++) {
    const p = add(gc, dir((360 * k) / SEAT + 8), HOLE);
    hole.push(new THREE.Vector2(p[0], p[1]));
  }
  for (const [y, ny, A, inset] of [[H, 1, TOP, 1], [-H, -1, BOT, FOOT]]) {
    const contour = pts.map((p) => new THREE.Vector2(...add(p.p, sub(p.q, p.p), inset)));
    const h2 = hole.slice();
    const faces = THREE.ShapeUtils.triangulateShape(contour, [h2]);
    const all = contour.concat(h2);
    for (const f of faces) {
      const v = f.map((i) => ({ p: [all[i].x, y, all[i].y], n: [0, ny, 0], u: uvPlan(A, all[i].x, all[i].y) }));
      b.tri(v[0], v[1], v[2]);
    }
  }
  for (let k = 0; k < SEAT; k++) {
    const vert = (j, y) => {
      const p = hole[j % SEAT];
      return {
        p: [p.x, y, p.y],
        n: [gc[0] - p.x, 0, gc[1] - p.y],
        u: uvPx(6 + (j / SEAT) * 500, WALL.y + 2 + ((H - y) / (2 * H)) * (WALL.h - 4)),
      };
    };
    b.quad(vert(k, H), vert(k + 1, H), vert(k + 1, -H), vert(k, -H));
  }
  return { geometry: b.geometry(), rows, su, sv, vs };
}

// ---------- caps ----------
function buildCap(sign, profile, sides) {
  const b = Builder();
  const vert = (i, j) => {
    const pr = profile[i], d = dir((360 * j) / sides + 180 / sides);
    return {
      p: [d[0] * pr.r, sign * pr.y, d[1] * pr.r],
      n: [d[0] * pr.nr, sign * pr.ny, d[1] * pr.nr],
      u: uvPx(6 + (j / sides) * 500, SIDE.y + 3 + (1 - i / (profile.length - 1)) * (SIDE.h - 6)),
    };
  };
  for (let i = 0; i < profile.length - 1; i++)
    for (let j = 0; j < sides; j++) b.quad(vert(i, j), vert(i, j + 1), vert(i + 1, j + 1), vert(i + 1, j));
  const last = profile.length - 1;
  const face = (j) => {
    const v = vert(last, j);
    return { p: v.p, n: [0, sign, 0], u: uvPlan(CAP, v.p[0], v.p[2]) };
  };
  for (let j = 1; j < sides - 1; j++) b.tri(face(0), face(j), face(j + 1));
  return b.geometry();
}

// ---------- noise ----------
function hash(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = x - ix, fy = y - iy, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const L = (a, b, t) => a + (b - a) * t;
  const q = (k) => L(L(hash(ix, iy, k), hash(ix + 1, iy, k), u), L(hash(ix, iy + 1, k), hash(ix + 1, iy + 1, k), u), v);
  return L(q(iz), q(iz + 1), w);
}
const worn = (c, k) => { const l = (c[0] + c[1] + c[2]) / 3; return mul(mix(c, [l, l, l], 0.25 * k), 1 + 0.13 * k); };
const fbm = (x, y, z) => noise(x, y, z) * 0.57 + noise(x * 2.1 + 7, y * 2.1, z * 2.1) * 0.28 + noise(x * 4.3, y * 4.3 + 3, z * 4.3) * 0.15;
const mix = (a, b, t) => { t = clamp(t); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

const BLUE = [36, 48, 74], FADED = [52, 64, 89];
const DUST = [142, 142, 136], DIRT = [88, 77, 62], STEEL = [116, 117, 113];
const RUST = [103, 74, 54], RUSTD = [72, 53, 42];

function plastic(x, y, z, up) {
  const sun = clamp((-x * 0.55 - z * 0.75) / 40 + 0.35);
  let c = mix(BLUE, FADED, (up > 0 ? 0.22 : 0.04) + sun * (up > 0 ? 0.55 : 0.2));
  c = mul(c, 1 + (fbm(x / 9, y / 9, z / 9) - 0.5) * 0.2);
  // thin pale haze, a little heavier at the back
  c = mix(c, DUST, 0.035 + 0.1 * smooth(0, -40, z) * (0.5 + fbm(x / 13 + 5, y / 13, z / 13)));
  return c;
}

// scuffed ends of the lobes
function scuffAt(x, y, z, rim) {
  let best = 0, which = 0;
  for (let i = 0; i < 3; i++) {
    const c = lobeC(i), d = dir(LOBES[i] + [14, -20, -10][i]);
    const dx = x - c[0], dz = z - c[1], r = Math.hypot(dx, dz);
    const facing = (dx * d[0] + dz * d[1]) / (r || 1);
    const depth = rim ? 1 : smooth(10.2 - 0.8 * fbm(x / 3, 0, z / 3), 12.2, r);
    const s = smooth(0.45, 0.98, facing + (fbm(x / 3.2, y / 2, z / 3.2) - 0.5) * 0.7) * depth * smooth(16, 12.8, r);
    if (s > best) { best = s; which = i; }
  }
  return [best, which];
}

const CRACK = [];
function setCrack(crack) {
  // from the nick at the edge, across the waist of the arm, thinning to nothing
  const t = crack.tip;
  CRACK.length = 0;
  CRACK.push(t, add(t, [-1.25, -2.0]), add(t, [-2.3, -4.3]), add(t, [-3.75, -6.4]), add(t, [-4.8, -8.9]));
}
function crackAt(x, z) {
  let best = [99, 0, 0];
  const n = CRACK.length - 1;
  for (let i = 0; i < n; i++) {
    const a = CRACK[i], b = CRACK[i + 1], ab = sub(b, a), ap = [x - a[0], z - a[1]];
    const t = clamp((ap[0] * ab[0] + ap[1] * ab[1]) / (ab[0] ** 2 + ab[1] ** 2));
    const d = Math.hypot(ap[0] - ab[0] * t, ap[1] - ab[1] * t);
    if (d < best[0]) best = [d, (i + t) / n, Math.sign(ab[0] * ap[1] - ab[1] * ap[0])];
  }
  return best;
}

// open bearing seen face on: outer ring, balls in their channel, inner ring, bore
function bearing(x, z, i, up) {
  const c = lobeC(i), dx = x - c[0], dz = z - c[1], r = Math.hypot(dx, dz);
  const a = Math.atan2(dx, dz);
  const low = [0.5, 0, -1.0][i];                    // side where the wet sat
  const near = Math.cos(a - low);
  const rough = fbm(x / 1.7, i * 9, z / 1.7), fine = fbm(x / 0.7, i * 5 + 2, z / 0.7);
  // turned steel: soft light from upper left
  const sheen = 1 + 0.13 * Math.cos(2 * (a + 2.3)) + 0.04 * Math.sin(r * 9);
  let col = mul(STEEL, sheen * (0.94 + fbm(x / 4, 1, z / 4) * 0.12));
  if (r > 10.0) col = mul(col, 0.8);
  else if (r > 9.3) col = mul(col, 1.14);
  if (r < 8.3 && r > 5.3) col = [42, 40, 37];
  if (r < 5.3 && r > 4.7) col = mul(col, 1.12);
  // balls
  let ball = false;
  for (let k = 0; k < 7; k++) {
    const b = [0.3, 1.1, 2.0][i] + (k * Math.PI * 2) / 7;
    const bx = dx - Math.sin(b) * 6.8, bz = dz - Math.cos(b) * 6.8;
    const d = Math.hypot(bx, bz);
    if (d < 2.25 && r > 5.0 && r < 8.6) col = mul(col, 0.7);
    if (d < 1.85) {
      const hl = clamp(1 - Math.hypot(bx + 0.55, bz + 0.65) / 2.3);
      col = mix([60, 60, 58], [170, 171, 165], hl * 1.15);
      ball = true;
    }
  }
  // rust: one ragged band from the outer seam and the inner ring, heavier on one side
  const w = Math.max(0, near + 0.25) * 2.2 + (rough - 0.5) * 2.6;
  let rust = smooth(-0.35, 0.45, w - (10.5 - r)) * (r > 7.9 ? 1 : 0);
  const wi = Math.max(0, near) * 1.5 + (rough - 0.55) * 2;
  if (r < 5.4 && r > 3.6) rust = Math.max(rust, smooth(-0.3, 0.45, wi - (r - 3.6)));
  if (rust > 0) {
    let rc = mix(RUSTD, RUST, fine * 1.6 - 0.3);
    if (hash(Math.floor(x * 2.6), i, Math.floor(z * 2.6)) > 0.9) rc = mul(rc, 0.82);
    col = mix(col, rc, rust * 0.93);
  }
  // dirt packed between the balls
  if (r > 4.9 && r < 8.7) {
    const pack = smooth(0.32, 0.62, rough + near * 0.22) * smooth(4.9, 5.6, r) * smooth(8.7, 8.0, r);
    col = mix(col, mul(DIRT, 0.82 + fine * 0.45), pack * (ball ? 0.45 : 0.95));
  }
  if (r < 3.7) {
    col = mix([26, 27, 29], [66, 60, 51], smooth(1.6, 3.7, r + (rough - 0.5) * 2.4));
    if (r > 3.2 && dz * up > 0) col = mix(col, [120, 118, 110], 0.4);
  }
  return mix(col, DUST, 0.05);
}

function faceColour(x, z, up, grain) {
  const y = up * H;
  let col = plastic(x, y, z, up);
  const [sc] = scuffAt(x, y, z, false);
  col = worn(col, clamp(sc * (0.8 + 1.1 * fbm(x / 1.5, 4, z / 1.5))));
  const hub = Math.hypot(x, z);
  const dn = fbm(x / 2.2, up * 3, z / 2.2);
  // dirt round the foot of the cap
  col = mix(col, DIRT, smooth(12.4, 9.4, hub + (dn - 0.5) * 3.4) * 0.8);
  for (let i = 0; i < 3; i++) {
    const c = lobeC(i), dx = x - c[0], dz = z - c[1], r = Math.hypot(dx, dz);
    if (r > 13) continue;
    const a = Math.atan2(dx, dz);
    if (i === GONE) {
      const k = smooth(11.9, 10.5, r + (dn - 0.5) * 1.4);
      col = mix(col, DIRT, k * 0.45);
      if (r < 10.95) col = mix(col, [96, 103, 118], 0.35 * (0.5 + 0.5 * Math.cos(a + 2.3)));
    } else if (r < 10.5) col = bearing(x, z, i, up);
    else {
      // the pressed seat: a thin dark seam with a lit lip on one side
      const lip = Math.cos(a - 0.75);
      col = mix(col, DIRT, smooth(12.2, 10.7, r + (dn - 0.5) * 2) * 0.55);
      col = mul(col, 1 - 0.4 * smooth(11.2, 10.7, r));
      col = mix(col, [104, 112, 130], clamp(lip) * 0.45 * smooth(0.5, 0.1, Math.abs(r - 11.35)));
    }
  }
  const [d, t, side] = crackAt(x, z);
  const wdt = up > 0 ? 0.55 * (1 - t) + 0.02 : 0.45 * (1 - t / 0.7);
  if (wdt > 0) {
    const k = smooth(wdt + 0.22, wdt - 0.12, d);
    if (k > 0) col = mix(col, [14, 18, 28], k);
    else if (side > 0 && d < wdt + 0.55) col = mix(col, [92, 102, 124], 0.55 * (1 - t));
    col = mix(col, DIRT, smooth(2.4, 0.3, d) * (1 - t) * 0.2);
  }
  return mul(col, grain);
}

function capColour(x, z, grain) {
  const r = Math.hypot(x, z), a = Math.atan2(x, z);
  let col = plastic(x, 6, z, 1);
  // shallow finger dish
  const dish = smooth(6.3, 5.0, r);
  col = mul(col, 1 - 0.17 * dish * Math.cos(a + 2.4) * smooth(1, 5, r));
  if (r > 5.9 && r < 6.6) col = mix(col, [102, 110, 128], clamp(Math.cos(a - 0.7)) * 0.4);
  const dn = fbm(x / 1.6, 8, z / 1.6);
  col = mix(col, DIRT, smooth(1.3, 0, Math.abs(r - 5.9 + (dn - 0.5))) * clamp(Math.cos(a + 2.4) + 0.5) * 0.45);
  col = mix(col, DUST, smooth(5.6, 1, r) * 0.1);
  return mul(col, grain);
}

function paint(body) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  const img = g.createImageData(S, S);
  const grainAt = (px, py) => 1 + (noise(px / 1.6, py / 1.6, 11) - 0.5) * 0.11 + (hash(px, py, 5) - 0.5) * 0.04;
  const put = (px, py, c) => {
    if (px < 0 || py < 0 || px >= S || py >= S) return;
    const o = (py * S + px) * 4;
    img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
  };
  for (let i = 0; i < S * S; i++) put(i % S, Math.floor(i / S), BLUE);
  const rect = (x0, y0, w, h, fn) => {
    for (let py = y0; py < y0 + h; py++) for (let px = x0; px < x0 + w; px++) put(px, py, fn(px + 0.5, py + 0.5, grainAt(px, py)));
  };
  // four samples a pixel, so fine rings do not come out saw-toothed
  const plan = (A, fn) => rect(A.x, A.y, A.w, A.h, (px, py, gr) => {
    const sum = [0, 0, 0];
    for (const [ox, oy] of [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]]) {
      const c = fn(A.cx + (px + ox - A.x - A.w / 2) / A.s, A.cz + (py + oy - A.y - A.h / 2) / A.s, gr);
      for (let k = 0; k < 3; k++) sum[k] += c[k] / 4;
    }
    return sum;
  });
  plan(TOP, (x, z, gr) => faceColour(x, z, 1, gr));
  plan(BOT, (x, z, gr) => faceColour(x, z, -1, gr));
  plan(CAP, (x, z, gr) => capColour(x, z, gr));

  // rounded edge and side, one row for each lobe and the neck after it
  const { rows, su, sv, vs } = body;
  rows.forEach((row, ri) => rect(0, ROWS[ri].y - 2, S, ROWS[ri].h + 4, (px, py, gr) => {
    const at = clamp((px - 6) / su, 0, row.len - 0.001);
    let seg = row.segs[0];
    for (const s of row.segs) if (at >= s.at) seg = s;
    const t = (at - seg.at) / seg.l;
    const v = clamp((py - ROWS[ri].y - 2) / sv, 0, vs[2]);
    let y, k = 0;
    if (v < vs[1]) { y = H - (H - EDGE) * (v / vs[1]); k = 1 - v / vs[1]; }
    else { y = EDGE - (v - vs[1]); k = FOOT * ((v - vs[1]) / (vs[2] - vs[1])); }
    const a = add(seg.A.p, sub(seg.A.q, seg.A.p), k), b = add(seg.B.p, sub(seg.B.q, seg.B.p), k);
    const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
    let col = plastic(x, y, z, y > 2.5 ? 1 : 0);
    const dn = fbm(x / 1.8, y / 1.8, z / 1.8);
    // grime low on the side and down in the necks
    col = mix(col, DIRT, smooth(16.5, 11.5, Math.hypot(x, z)) * 0.55 * (0.4 + dn));
    col = mix(col, DIRT, smooth(0.6, -3, y + (dn - 0.5) * 2) * 0.22);
    // moulding line round the middle
    if (Math.abs(y + 0.1) < 0.22) col = mul(col, 0.86);
    else if (Math.abs(y - 0.3) < 0.2) col = mul(col, 1.1);
    const [sc] = scuffAt(x, y, z, true);
    if (sc > 0) {
      col = worn(col, clamp(sc * (0.8 + 1.1 * fbm(x / 1.3, y / 0.8, z / 1.3))) * smooth(-3.6, 1.5, y));
      // short drags across the worn end
      const drag = noise(at / 2.6 + y * 0.25, y * 2.4, ri * 7);
      if (drag > 0.68) col = mul(col, 1 + sc * (drag - 0.68) * 0.45);
    }
    if (seg.A.notchNext) {
      col = mix(col, [64, 72, 90], 0.6);
      const toTip = seg.A.notch ? t : 1 - t;
      col = mix(col, [16, 20, 30], smooth(0.45, 0.02, toTip));
    }
    return mul(col, gr);
  }));

  // inside the empty seat: dim, dusty, a little dirt where the bearing sat
  rect(0, WALL.y - 2, S, WALL.h + 4, (px, py, gr) => {
    const a = ((px - 6) / 500) * Math.PI * 2, f = clamp((py - WALL.y - 2) / (WALL.h - 4));
    const n = fbm(Math.cos(a) * 6, f * 3.5, Math.sin(a) * 6);
    let col = mix(BLUE, FADED, 0.5);
    col = mix(col, DUST, smooth(0.35, 1, f) * 0.22);
    col = mix(col, DIRT, smooth(0.38, 0.68, n) * 0.6 + smooth(0.75, 1, f + (n - 0.5)) * 0.4);
    if (f > 0.46 && f < 0.52) col = mul(col, 0.74);
    return mul(col, gr * 0.94);
  });

  // side of the caps
  rect(0, SIDE.y - 3, S, SIDE.h + 5, (px, py, gr) => {
    const a = ((px - 6) / 500) * Math.PI * 2, f = clamp((py - SIDE.y - 3) / (SIDE.h - 6));
    const x = Math.sin(a) * 9, z = Math.cos(a) * 9;
    let col = plastic(x, 5, z, f < 0.4 ? 1 : 0);
    const n = fbm(x / 1.5, f * 4, z / 1.5);
    col = mix(col, DIRT, smooth(0.45, 1.05, f + (n - 0.5) * 0.9) * 0.85);
    return mul(col, gr);
  });

  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  const { pts, crack } = outline();
  setCrack(crack);
  const body = buildBody(pts);
  const capTop = buildCap(1, [
    { r: 9.2, y: H, nr: 1, ny: 0.05 },
    { r: 8.8, y: 5.1, nr: 0.8, ny: 0.6 },
    { r: 7.4, y: 6, nr: 0.15, ny: 1 },
  ], 12);
  const capBottom = buildCap(-1, [
    { r: 9.2, y: H, nr: 1, ny: 0.2 },
    { r: 7.4, y: 6, nr: 0.6, ny: 0.8 },
  ], 10);

  const material = new THREE.MeshStandardMaterial({ map: paint(body), roughness: 0.55, metalness: 0.08 });

  // tip it until the bottom cap and the two front lobes share the ground
  const low = (geo, a) => {
    const p = geo.attributes.position;
    let m = Infinity;
    for (let i = 0; i < p.count; i++) m = Math.min(m, p.getY(i) * Math.cos(a) - p.getZ(i) * Math.sin(a));
    return m;
  };
  let lo = 0, hi = 0.35;
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2;
    if (low(body.geometry, m) > low(capBottom, m)) lo = m; else hi = m;
  }
  const tilt = (lo + hi) / 2;
  const ground = Math.min(low(body.geometry, tilt), low(capBottom, tilt));

  const group = new THREE.Group();
  group.name = "fidget_spinner";
  const spinner = new THREE.Group();
  spinner.name = "tilted";
  spinner.rotation.x = tilt;
  spinner.position.y = -ground * 0.001;
  for (const [name, geo] of [["body", body.geometry], ["cap_top", capTop], ["cap_bottom", capBottom]]) {
    geo.scale(0.001, 0.001, 0.001);
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    spinner.add(mesh);
  }
  group.add(spinner);
  return group;
}
