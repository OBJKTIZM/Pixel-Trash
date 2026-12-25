import * as THREE from "three";

// A tin humming top, tipped over to rest on its point and its rim.
// Built upright (axis = +Y, point at the origin), then tilted as one piece.

const TAU = Math.PI * 2;
const RAD = Math.PI / 180;
const SIZE = 1024;

// Profile of the body, from the point up to the ferrule: [radius, height, sides]
const PROFILE = [
  [0.0000, 0.0000, 8],   // 0 point
  [0.0095, 0.0220, 8],   // 1 foot
  [0.0220, 0.0340, 16],  // 2 bowl starts
  [0.0580, 0.0448, 16],  // 3
  [0.0870, 0.0627, 16],  // 4 under the rim
  [0.0950, 0.0680, 16],  // 5 rim, lower (rests here)
  [0.0950, 0.0755, 16],  // 6 rim, upper
  [0.0890, 0.0790, 16],  // 7 shoulder starts
  [0.0730, 0.0990, 16],  // 8 shoulder (dent)
  [0.0470, 0.1120, 16],  // 9
  [0.0180, 0.1200, 16],  // 10 neck
  [0.0095, 0.1290, 8],   // 11 ferrule
];
const S = [0];
for (let i = 1; i < PROFILE.length; i++) {
  S.push(S[i - 1] + Math.hypot(PROFILE[i][0] - PROFILE[i - 1][0], PROFILE[i][1] - PROFILE[i - 1][1]) * 1000);
}
const STOT = S[S.length - 1];
const BODY_H = 736; // texture rows for the body

const LEAN = 138 * RAD;                        // the way the axis leans
const TILT = Math.atan2(PROFILE[5][1], PROFILE[5][0]); // so the rim touches
const DENT_PHI = LEAN - 5 * TAU / 16;         // on a corner, facing the viewer
const RUB_PHI = 66 * RAD;

// ---------- noise ----------
function hash(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let fx = x - xi, fy = y - yi, fz = z - zi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const l = (a, b, t) => a + (b - a) * t;
  return l(
    l(l(hash(xi, yi, zi), hash(xi + 1, yi, zi), fx), l(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), fx), fy),
    l(l(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), fx), l(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), fx), fy),
    fz);
}
function fbm(x, y, z, oct = 3) {
  let v = 0, a = 0.5, f = 1, n = 0;
  for (let i = 0; i < oct; i++) {
    v += a * vnoise(x * f + i * 17.3, y * f, z * f);
    n += a; a *= 0.55; f *= 2.1;
  }
  return v / n;
}
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => { c[0] += (d[0] - c[0]) * t; c[1] += (d[1] - c[1]) * t; c[2] += (d[2] - c[2]) * t; };
const wrap = (a) => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };

// ---------- paint ----------
const RED = [134, 62, 50], CREAM = [173, 164, 142], BLUE = [68, 88, 106], DKRED = [116, 52, 43];
const TIN = [134, 131, 122], STEEL = [112, 108, 101];
const RUST = [104, 73, 52], RUST_D = [78, 56, 43], RUST_L = [128, 96, 70];
const DIRT = [92, 82, 70], DUST = [164, 162, 154];

// coverage of a convex shape given as points (mm), with a soft edge
function poly(x, y, pts) {
  let d = -1e9;
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    area += a[0] * b[1] - b[0] * a[1];
  }
  const sg = area > 0 ? 1 : -1;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const ex = b[0] - a[0], ey = b[1] - a[1], L = Math.hypot(ex, ey);
    d = Math.max(d, sg * (ey * (x - a[0]) - ex * (y - a[1])) / L);
  }
  return 1 - smooth(-0.45, 0.45, d);
}
const band = (h, a, b) => smooth(a - 0.45, a + 0.45, h) * (1 - smooth(b - 0.45, b + 0.45, h));

function printColour(phi, s) {
  const c = RED.slice();
  // lower bowl bands
  mix(c, BLUE, band(s, 69, 75));
  mix(c, CREAM, band(s, 79, 97));
  mix(c, BLUE, band(s, 100.5, 104));
  // shoulder: sea, sky and boats
  const h = s - S[7];
  mix(c, BLUE, band(h, 8, 18));
  mix(c, CREAM, band(h, 12, 13.6) * 0.8);
  mix(c, CREAM, band(h, 18, 48));
  mix(c, BLUE, band(h, 51, 56));
  if (h > 14 && h < 49) {
    const N = 8, R = 69; // mm, radius the print is laid out on
    const step = TAU / N;
    const turn = wrap(phi - DENT_PHI) + Math.PI; // the dent falls between boats
    const idx = Math.floor(turn / step) % N;
    const x = (turn - (idx + 0.5) * step) * R;
    const k = [1, 0.9, 0.97, 0.88, 1.02, 0.92, 0.98, 0.9][idx];
    const lx = x / k, ly = (h - 18) / k;
    const blueSail = idx % 2 === 0;
    mix(c, DKRED, poly(lx, ly, [[-16, 8.2], [19, 8.2], [12, -0.6], [-11, -0.6]]));
    mix(c, [78, 66, 58], poly(lx, ly, [[-0.8, 8.2], [0.9, 8.2], [0.9, 28], [-0.8, 28]]));
    mix(c, blueSail ? BLUE : DKRED, poly(lx, ly, [[2.2, 10.4], [15.5, 10.4], [2.2, 26]]));
    mix(c, blueSail ? DKRED : BLUE, poly(lx, ly, [[-13, 10.4], [-2.2, 10.4], [-2.2, 23]]));
    mix(c, DKRED, poly(lx, ly, [[0.9, 28.8], [6.5, 27.4], [0.9, 26]]));
  }
  return c;
}

function paintBody(img) {
  const d = img.data;
  const tiltAxis = new THREE.Vector3(Math.cos(LEAN), 0, -Math.sin(LEAN));
  const q = new THREE.Quaternion().setFromAxisAngle(tiltAxis, TILT);
  const n = new THREE.Vector3();
  let seg = 0;
  for (let py = BODY_H - 1; py >= 0; py--) {
    const s = clamp(1 - (py + 0.5) / BODY_H) * STOT;
    while (seg < PROFILE.length - 2 && s > S[seg + 1]) seg++;
    const t = (s - S[seg]) / (S[seg + 1] - S[seg]);
    const A = PROFILE[seg], B = PROFILE[seg + 1];
    const r = (A[0] + (B[0] - A[0]) * t) * 1000, y = (A[1] + (B[1] - A[1]) * t) * 1000;
    let nr = B[1] - A[1], ny = -(B[0] - A[0]);
    const nl = Math.hypot(nr, ny); nr /= nl; ny /= nl;
    for (let px = 0; px < SIZE; px++) {
      const phi = (px + 0.5) / SIZE * TAU;
      const sp = Math.sin(phi), cp = Math.cos(phi);
      const X = r * sp, Y = y, Z = r * cp; // mm
      n.set(nr * sp, ny, nr * cp).applyQuaternion(q);

      const c = printColour(phi, s);

      // tin foot and ferrule are bare metal
      mix(c, STEEL, 1 - smooth(37, 40, s));
      mix(c, [106, 100, 90], smooth(S[10] - 0.6, S[10] + 0.4, s));
      // rolled seam: bare, dull tin where the print never held
      mix(c, [122, 108, 96], band(s, S[4] + 4, S[7] - 1) * 0.6);

      // sun fade: chalky and greyer on the side that faced the light
      const sun = clamp(0.35 + 0.65 * Math.max(0, n.y * 0.7 + n.x * 0.2 + n.z * 0.45)) *
        (0.6 + 0.8 * fbm(X / 55, Y / 55, Z / 55));
      const g = c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15;
      mix(c, [g * 1.06 + 8, g * 1.04 + 8, g + 8], clamp(sun * 0.24));

      // slow unevenness
      const un = (fbm(X / 26 + 9, Y / 26, Z / 26) - 0.5) * 0.17;
      c[0] *= 1 + un; c[1] *= 1 + un; c[2] *= 1 + un;

      const big = fbm(X / 16, Y / 16, Z / 16, 4);
      const mid = fbm(X / 5 + 31, Y / 5, Z / 5, 3);
      const fine = fbm(X / 1.8 + 77, Y / 1.8, Z / 1.8, 2);

      // print rubbed away on the widest part
      const da = wrap(phi - RUB_PHI) * 85;
      const rubArea = Math.exp(-Math.pow(da / 62, 4)) * smooth(68, 92, s) * (1 - smooth(150, 172, s));
      const da2 = wrap(phi - RUB_PHI - 2.9) * 85;
      const rubArea2 = 0.7 * Math.exp(-Math.pow(da2 / 34, 4)) * smooth(88, 102, s) * (1 - smooth(140, 152, s));
      const rub = smooth(0.34, 0.74, Math.max(rubArea, rubArea2) * 0.78 + (big - 0.5) * 1.1 + (mid - 0.5) * 0.55 + (fine - 0.5) * 0.45) *
        clamp(Math.max(rubArea, rubArea2) * 2.2);
      mix(c, [124, 115, 102], rub * 0.93);

      // dirt in the seam, the neck and round the foot
      const dirt = Math.max(
        Math.exp(-Math.pow((s - (S[4] - 1)) / 5, 2)),
        Math.exp(-Math.pow((s - (S[7] + 2)) / 4, 2)),
        Math.exp(-Math.pow((s - (S[10] - 1)) / 7, 2)),
        Math.exp(-Math.pow((s - 40) / 9, 2)));
      mix(c, DIRT, clamp(dirt * (0.35 + 0.9 * mid)) * 0.6);

      let rust = 0;
      // rust: one ragged band along the rim, running down; another round the foot
      const rag = (big - 0.5) * 17 + (mid - 0.5) * 12 + (fine - 0.5) * 6;
      const heavy = fbm(phi * 2.3 + 5, 1.7, Math.cos(phi) * 2, 3);
      const rimC = (S[5] + S[6]) / 2;
      const up = 6.5 + 9 * smooth(0.45, 0.7, heavy);
      const down = 8 + 13 * smooth(0.4, 0.72, heavy);
      const dist = s > rimC ? (s - rimC) / up : (rimC - s) / down;
      rust = 1 - smooth(0.6, 1.35, dist + rag / 17);
      // runs from the band toward the foot (soft, unequal)
      const along = wrap(phi) * 92;
      const streak = smooth(0.54, 0.74, fbm(along / 7.5, 3.1, Math.cos(phi) * 3, 3));
      const len = 14 + 34 * fbm(along / 13 + 40, 8.2, 0.5, 2);
      const runT = (rimC - s) / len;
      if (runT > 0 && runT < 1.2) {
        const run = streak * (1 - smooth(0.25, 1.15, runT + (fine - 0.5) * 0.4));
        rust = Math.max(rust, run * 0.75);
      }
      const footTop = 43 + 20 * smooth(0.45, 0.72, fbm(Math.sin(phi) * 2.2 + 3, Math.cos(phi) * 2.2, 4, 3));
      const foot = 1 - smooth(-7, 7, s - footTop + rag * 1.1);
      rust = clamp(Math.max(rust, foot * 0.95));
      // faint brown stain just past the rust
      const stain = Math.max(1 - smooth(0.9, 2.3, dist + rag / 20), 1 - smooth(-4, 18, s - footTop + rag));
      mix(c, [112, 80, 58], clamp(stain) * 0.28);
      if (rust > 0.003) {
        const rc = RUST.slice();
        mix(rc, RUST_D, smooth(0.45, 0.68, mid));
        mix(rc, RUST_L, smooth(0.52, 0.75, fbm(X / 9 + 2, Y / 9, Z / 9)));
        const pit = smooth(0.62, 0.8, vnoise(X / 1.1, Y / 1.1, Z / 1.1));
        mix(rc, RUST_D, pit * 0.7);
        mix(c, rc, clamp(rust * (0.86 + 0.3 * fine)));
      }
      // grime caked on the ferrule, with a touch of rust at its foot
      mix(c, RUST, (1 - smooth(1, 7, s - S[10] + rag * 0.3)) * smooth(S[10] - 2, S[10], s) * 0.6);
      // bright-ish worn steel at the very point
      mix(c, [126, 119, 108], (1 - smooth(5, 15, s + rag * 0.4)) * 0.75);

      // the dent: a soft shadow below, a little light above
      const dx = wrap(phi - DENT_PHI) * 73, dy = s - S[8];
      const dent = Math.exp(-(dx * dx) / (19 * 19) - (dy * dy) / (17 * 17));
      const shade = 1 - 0.24 * dent * clamp(0.55 + dy / 12) + 0.14 * dent * clamp(-dy / 11);
      c[0] *= shade; c[1] *= shade; c[2] *= shade;

      // dust haze
      const back = clamp(-n.z);
      const dust = (0.03 + 0.09 * clamp(n.y) * (0.5 + big) + 0.07 * back + 0.1 * dent) * (1 - 0.45 * rust);
      mix(c, DUST, clamp(dust, 0, 0.22));

      const grain = 1 + (vnoise(px / 1.6, py / 1.6, 3) - 0.5) * 0.085;
      const i = (py * SIZE + px) * 4;
      d[i] = c[0] * grain; d[i + 1] = c[1] * grain; d[i + 2] = c[2] * grain; d[i + 3] = 255;
    }
  }
}

// wooden knob: left half; steel rod: right half (rows BODY_H..SIZE)
function paintHandle(img) {
  const d = img.data;
  const H = SIZE - BODY_H;
  for (let py = BODY_H; py < SIZE; py++) {
    const v = 1 - (py - BODY_H + 0.5) / H; // 0 bottom, 1 top
    for (let px = 0; px < SIZE; px++) {
      let c;
      if (px < 512) {
        const phi = (px + 0.5) / 512 * TAU;
        const X = Math.sin(phi) * 17, Z = Math.cos(phi) * 17, Y = v * 36;
        c = [120, 100, 82];
        // growth rings of turned wood, broad and soft
        const ring = Math.sin((Z + (fbm(X / 14, Y / 22, Z / 14) - 0.5) * 16) * 0.75);
        mix(c, [92, 74, 60], smooth(0.2, 1, ring) * 0.55);
        mix(c, [118, 111, 100], smooth(0.35, 0.8, fbm(X / 13 + 4, Y / 13, Z / 13)) * 0.45 + v * 0.18);
        // hand grime low down and in the neck
        mix(c, DIRT, clamp((1 - smooth(0.02, 0.42, v + (fbm(X / 6, Y / 6, Z / 6) - 0.5) * 0.35)) * 0.75));
        // one old split from the crown, thinning to nothing
        const cx = wrap(phi - (LEAN - 80 * RAD)) * 16 + (fbm(Y / 5, 2, 3) - 0.5) * 3.4;
        const w = 1.1 * smooth(0.3, 1, v);
        mix(c, [72, 55, 44], w > 0 ? (1 - smooth(w * 0.3, w + 0.25, Math.abs(cx))) * smooth(0.3, 0.55, v) : 0);
      } else {
        const u = ((px - 512 + 0.5) / 128) % 1; // across one face
        const face = Math.floor((px - 512) / 128);
        c = STEEL.slice();
        mix(c, [150, 146, 136], (1 - smooth(0.04, 0.3, u)) * 0.6);
        mix(c, [70, 64, 56], smooth(0.62, 0.98, u) * 0.75);
        const nz = fbm(u * 3 + face * 7, v * 9, 2, 3);
        mix(c, [96, 72, 56], (1 - smooth(0.02, 0.42, v + (nz - 0.5) * 0.7)) * 0.85);
        mix(c, DIRT, smooth(0.45, 0.8, nz) * 0.35);
      }
      const grain = 1 + (vnoise(px / 1.6, py / 1.6, 9) - 0.5) * 0.085;
      const i = (py * SIZE + px) * 4;
      d[i] = c[0] * grain; d[i + 1] = c[1] * grain; d[i + 2] = c[2] * grain; d[i + 3] = 255;
    }
  }
}

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = SIZE;
  const g = cv.getContext("2d");
  const img = g.createImageData(SIZE, SIZE);
  paintBody(img);
  paintHandle(img);
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

// ---------- geometry ----------
// A vertex is { p: Vector3, x, y } with x,y in texture pixels.
// Normals are shared by position inside a smoothing group.
function builder() {
  const tris = [];
  return {
    tri(group, a, b, c) { tris.push([group, a, b, c]); },
    geometry() {
      const acc = new Map();
      const key = (g, v) => g + ":" + v.p.x.toFixed(5) + "," + v.p.y.toFixed(5) + "," + v.p.z.toFixed(5);
      const e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
      for (const [g, a, b, c] of tris) {
        e1.subVectors(b.p, a.p); e2.subVectors(c.p, a.p);
        const fn = e1.clone().cross(e2);
        const area = fn.length();
        fn.normalize();
        const vs = [a, b, c];
        for (let i = 0; i < 3; i++) {
          // weight by corner angle so uneven fans stay even
          const u = vs[(i + 1) % 3].p.clone().sub(vs[i].p);
          const w = vs[(i + 2) % 3].p.clone().sub(vs[i].p);
          const ang = area > 0 ? u.angleTo(w) : 0;
          const k = key(g, vs[i]);
          if (!acc.has(k)) acc.set(k, new THREE.Vector3());
          acc.get(k).addScaledVector(fn, ang);
        }
      }
      const pos = [], nor = [], uv = [];
      for (const [g, ...vs] of tris) {
        for (const v of vs) {
          const n = acc.get(key(g, v)).clone().normalize();
          pos.push(v.p.x, v.p.y, v.p.z);
          nor.push(n.x, n.y, n.z);
          uv.push(v.x / SIZE, 1 - v.y / SIZE);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      return geo;
    },
  };
}

// join a ring of n to a ring of 2n above it
function widen(B, g, L, U) {
  for (let k = 0; k < L.length - 1; k++) {
    B.tri(g, L[k], U[2 * k + 1], U[2 * k]);
    B.tri(g, L[k], L[k + 1], U[2 * k + 1]);
    B.tri(g, L[k + 1], U[2 * k + 2], U[2 * k + 1]);
  }
}
function narrow(B, g, L, U) {
  for (let k = 0; k < U.length - 1; k++) {
    B.tri(g, L[2 * k], L[2 * k + 1], U[k]);
    B.tri(g, L[2 * k + 1], U[k + 1], U[k]);
    B.tri(g, L[2 * k + 1], L[2 * k + 2], U[k + 1]);
  }
}
function join(B, g, L, U) {
  for (let k = 0; k < L.length - 1; k++) {
    B.tri(g, L[k], L[k + 1], U[k + 1]);
    B.tri(g, L[k], U[k + 1], U[k]);
  }
}

function makeBody() {
  const B = builder();
  const rings = PROFILE.map(([r, y, n], i) => {
    const ring = [];
    const first = LEAN - TAU * Math.ceil(LEAN / (TAU / 16)) / 16; // a corner sits on the lean
    for (let k = 0; k <= n; k++) {
      const phi = first + TAU * k / n;
      const p = new THREE.Vector3(r * Math.sin(phi), y, r * Math.cos(phi));
      if (k === n) p.copy(ring[0].p);
      ring.push({ p, phi, x: phi / TAU * SIZE, y: (1 - S[i] / STOT) * BODY_H });
    }
    return ring;
  });

  // the dent: push a patch of the shoulder in, smoothly
  for (const i of [7, 8, 9]) {
    for (const v of rings[i]) {
      const dx = wrap(v.phi - DENT_PHI) * 73, dy = S[i] - S[8];
      const depth = 0.018 * Math.exp(-(dx * dx) / (23 * 23) - (dy * dy) / (21 * 21));
      if (depth < 0.0004) continue;
      const rad = Math.hypot(v.p.x, v.p.z), k = (rad - depth * 0.6) / rad;
      v.p.x *= k; v.p.z *= k; v.p.y -= depth * 0.8;
    }
  }

  // point
  for (let k = 0; k < 8; k++) {
    const a = rings[1][k], b = rings[1][k + 1];
    const tip = { p: rings[0][k].p, x: (a.x + b.x) / 2, y: BODY_H - 0.5 };
    B.tri("point", tip, b, a);
  }
  widen(B, "flare", rings[1], rings[2]);
  join(B, "bowl", rings[2], rings[3]);
  join(B, "bowl", rings[3], rings[4]);
  join(B, "rim", rings[4], rings[5]);
  join(B, "rim", rings[5], rings[6]);
  join(B, "rim", rings[6], rings[7]);
  join(B, "dome", rings[7], rings[8]);
  join(B, "dome", rings[8], rings[9]);
  join(B, "dome", rings[9], rings[10]);
  narrow(B, "ferrule", rings[10], rings[11]);
  const top = rings[11];
  for (let k = 1; k < 7; k++) B.tri("cap", top[0], top[k], top[k + 1]);
  return B.geometry();
}

// pump rod and knob, built along a gently bent centre line
function makeHandle() {
  const SEGS = 8, Y0 = PROFILE[11][1], LEN = 0.043;
  const bendTo = new THREE.Vector3(-Math.sin(LEAN + 0.35), 0, -Math.cos(LEAN + 0.35));
  const up = new THREE.Vector3(0, 1, 0);
  const line = [], dirs = [];
  const at = new THREE.Vector3(0, Y0, 0);
  const dirAt = (t) => {
    const a = 19 * RAD * smooth(0.18, 0.72, t);
    return up.clone().multiplyScalar(Math.cos(a)).addScaledVector(bendTo, Math.sin(a));
  };
  for (let i = 0; i <= SEGS; i++) {
    line.push(at.clone());
    dirs.push(dirAt(i / SEGS));
    at.addScaledVector(dirAt((i + 0.5) / SEGS), LEN / SEGS);
  }
  const TWIST = 34 * RAD;
  const start = -SEGS * TWIST; // ends square with the knob's corners
  const ringAt = (centre, dir, radius, phi) => {
    const q = new THREE.Quaternion().setFromUnitVectors(up, dir);
    return new THREE.Vector3(radius * Math.sin(phi), 0, radius * Math.cos(phi)).applyQuaternion(q).add(centre);
  };

  const R = builder();
  const H = SIZE - BODY_H;
  const rodRings = line.map((c, i) => {
    const ring = [];
    for (let k = 0; k < 4; k++) ring.push(ringAt(c, dirs[i], 0.0066, start + i * TWIST + k * TAU / 4));
    return ring;
  });
  for (let k = 0; k < 4; k++) {
    for (let i = 0; i < SEGS; i++) {
      const v = (ri, kk, edge) => ({
        p: rodRings[ri][kk % 4],
        x: 512 + 128 * k + 2 + edge * 124,
        y: BODY_H + (1 - ri / SEGS) * (H - 4) + 2,
      });
      const a = v(i, k, 0), b = v(i, k + 1, 1), c = v(i + 1, k + 1, 1), d = v(i + 1, k, 0);
      R.tri("face" + k, a, b, c);
      R.tri("face" + k, a, c, d);
    }
  }

  const K = builder();
  const end = line[SEGS], dir = dirs[SEGS];
  const vy = (h) => BODY_H + (1 - h / 0.0285) * (H - 4) + 2;
  const knobRing = (radius, h) => {
    const c = end.clone().addScaledVector(dir, h);
    const ring = [];
    for (let k = 0; k <= 12; k++) {
      const phi = k * TAU / 12;
      ring.push({ p: ringAt(c, dir, radius, phi), x: k / 12 * 512, y: vy(h) });
    }
    ring[12].p = ring[0].p;
    return ring;
  };
  const k1 = knobRing(0.0158, 0.0050), k2 = knobRing(0.0188, 0.0160), k3 = knobRing(0.0120, 0.0275);
  const sq = [];
  for (let k = 0; k <= 4; k++) sq.push({ p: rodRings[SEGS][k % 4], x: k / 4 * 512, y: vy(0) });
  for (let k = 0; k < 4; k++) {
    const U = k1, j = 3 * k;
    K.tri("under", sq[k], U[j + 1], U[j]);
    K.tri("under", sq[k], U[j + 2], U[j + 1]);
    K.tri("under", sq[k], sq[k + 1], U[j + 2]);
    K.tri("under", sq[k + 1], U[j + 3], U[j + 2]);
  }
  join(K, "under", k1, k2);
  join(K, "under", k2, k3);
  // flat crown, mapped from a clean patch of wood
  const crown = k3.slice(0, 12).map((v, k) => ({
    p: v.p, x: 130 + Math.sin(k * TAU / 12) * 40, y: BODY_H + 60 + Math.cos(k * TAU / 12) * 40,
  }));
  for (let k = 1; k < 11; k++) K.tri("crown", crown[0], crown[k], crown[k + 1]);

  return { rod: R.geometry(), knob: K.geometry() };
}

export default function make() {
  const map = makeTexture();
  const tin = new THREE.MeshStandardMaterial({ map, roughness: 0.52, metalness: 0.18 });
  const wood = new THREE.MeshStandardMaterial({ map, roughness: 0.78, metalness: 0 });

  const mesh = (geo, mat, name) => {
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    return m;
  };
  const top = new THREE.Group();
  top.name = "top";
  top.add(mesh(makeBody(), tin, "body"));
  const h = makeHandle();
  const handle = new THREE.Group();
  handle.name = "handle";
  handle.add(mesh(h.rod, tin, "rod"), mesh(h.knob, wood, "knob"));
  top.add(handle);

  top.quaternion.setFromAxisAngle(new THREE.Vector3(Math.cos(LEAN), 0, -Math.sin(LEAN)), TILT);

  // stand it on the ground, centred
  top.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(top, true);
  const c = box.getCenter(new THREE.Vector3());
  top.position.set(-c.x, -box.min.y, -c.z);

  const group = new THREE.Group();
  group.name = "spinning_top";
  group.add(top);
  return group;
}
