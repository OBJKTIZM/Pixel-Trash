import * as THREE from "three";

// A dented two-handled aluminium stockpot with its lid riding askew. Metres, Y up, front +Z.

const SIDES = 18; // body and lid; inner floor and the middle of the lid use half
const STEP = (Math.PI * 2) / SIDES;
const TH0 = STEP / 2; // a flat panel to the front, a column square on each handle side
const DENT = 16; // column of the dent, front left, where the push shows in the outline
const SEAM = TH0 + STEP * 9;
const DTH = TH0 + DENT * STEP;
const DEPTH = 0.016; // how far in the rim is pushed
const FADE_Y = 0.100; // the dent is gone a third of the way down
const TEX = 1024;

// body profile, from the middle of the bottom round to the middle of the inside floor
const R0 = [0.111, 0.000];
const RA = [0.1175, 0.0028]; // the rounded turn of the foot
const R1 = [0.120, 0.010];
const R2 = [0.120, 0.142];
const R3 = [0.1252, 0.1475];
const R4 = [0.1172, 0.150];
const R5 = [0.117, 0.006];
// lid profile, from its own underside edge
const LID = [[0.1262, 0.000], [0.122, 0.0045], [0.074, 0.0125], [0.000, 0.0168]];
const LIP_R = 0.107; // the lid's inner lip, which rides up on the dent
const LIP_D = 0.010;
const HANDLE_TH = [65, 115, 245, 295].map((d) => (d * Math.PI) / 180); // where the loop ends are riveted
const HANDLE_Y = 0.119;
const BURN_TH = -0.22; // the side the burn climbs, front left

// texture regions (pixels)
const PXM = TEX / (Math.PI * 2 * 0.12); // px per metre round the wall
const OUT_BASE = 228; // row of the foot on the outer wall
const IN_TOP = 244;
const LIDC = [200, 660, 1500]; // centre x, y, px per metre
const BOTC = [560, 640, 1200];
const FLRC = [870, 640, 1200];

const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const SA = len(R0, RA), S1 = SA + len(RA, R1), S2 = S1 + len(R1, R2), S3 = S2 + len(R2, R3), S4 = S3 + len(R3, R4);

/* ---------- shape ---------- */

// how far the knock moved column j inwards at height y: one rounded push, about 70 degrees wide
function dent(j, y) {
  const d = (((j - DENT) % SIDES) + SIDES) % SIDES;
  const across = d === 0 ? 1 : d === 1 || d === SIDES - 1 ? 0.4 : 0;
  return -DEPTH * across * Math.min(1, Math.max(0, (y - FADE_Y) / (R2[1] - FADE_Y)));
}

function ringPoint(j, prof) {
  const th = TH0 + j * STEP;
  const r = prof[0] + dent(j, prof[1]);
  return new THREE.Vector3(r * Math.sin(th), prof[1], r * Math.cos(th));
}

const uvPx = (x, y) => [x / TEX, 1 - y / TEX];
const wallU = (th) => {
  let t = ((th - SEAM) / (Math.PI * 2)) % 1;
  if (t < -1e-6) t += 1;
  return t;
};

function builder() {
  const tris = [];
  return {
    tris,
    tri(group, a, b, c, ua, ub, uc) { tris.push({ group, p: [a, b, c], uv: [ua, ub, uc] }); },
    quad(group, a, b, c, d, ua, ub, uc, ud) {
      this.tri(group, a, b, c, ua, ub, uc);
      this.tri(group, a, c, d, ua, uc, ud);
    },
    geometry(crease) {
      const key = (g, v) => g + "|" + v.x.toFixed(5) + "," + v.y.toFixed(5) + "," + v.z.toFixed(5);
      const map = new Map();
      for (const t of tris) {
        const [a, b, c] = t.p;
        t.n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
        for (const v of t.p) {
          const k = key(t.group, v);
          if (!map.has(k)) map.set(k, []);
          map.get(k).push(t.n);
        }
      }
      const pos = [], nor = [], uv = [];
      const cos = Math.cos(crease);
      for (const t of tris) {
        const own = t.n.clone().normalize();
        t.p.forEach((v, i) => {
          const sum = new THREE.Vector3();
          for (const n of map.get(key(t.group, v))) {
            if (n.clone().normalize().dot(own) > cos) sum.add(n);
          }
          sum.normalize();
          pos.push(v.x, v.y, v.z);
          nor.push(sum.x, sum.y, sum.z);
          uv.push(...t.uv[i]);
        });
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      return g;
    },
  };
}

// a flat many-sided face with no centre point, zig-zagged so no slivers fan from one corner
function cap(b, group, pts, uvs, flip) {
  let lo = 0, hi = pts.length - 1, turn = true;
  while (hi - lo > 1) {
    const t = turn ? [lo, lo + 1, hi] : [lo, hi - 1, hi];
    if (turn) lo++; else hi--;
    turn = !turn;
    if (flip) t.reverse();
    b.tri(group, pts[t[0]], pts[t[1]], pts[t[2]], uvs[t[0]], uvs[t[1]], uvs[t[2]]);
  }
}

// join a ring of SIDES points to a ring of half as many
function halve(b, group, a, c, ua, uc) {
  for (let k = 0; k < SIDES / 2; k++) {
    const i = k * 2, n = (k + 1) % (SIDES / 2);
    b.tri(group, a[i], a[i + 1], c[k], ua[i], ua[i + 1], uc[k]);
    b.tri(group, a[i + 1], c[n], c[k], ua[i + 1], uc[k + 1], uc[k]);
    b.tri(group, a[i + 1], a[(i + 2) % SIDES], c[n], ua[i + 1], ua[i + 2], uc[k + 1]);
  }
}

function buildBody(b) {
  const row = (s) => OUT_BASE - s * PXM;
  const inRow = (y) => IN_TOP + (R4[1] - y) * PXM;
  const col = (j) => wallU(TH0 + (j % SIDES) * STEP) * TEX;
  const strips = [
    // group, lower ring, upper ring, v rows
    ["outer", R0, RA, row(0), row(SA)],
    ["outer", RA, R1, row(SA), row(S1)],
    ["outer", R1, R2, row(S1), row(S2)],
    ["outer", R2, R3, row(S2), row(S3)],
    ["lip", R3, R4, row(S3), row(S4)],
  ];
  for (const [group, pa, pb, va, vb] of strips) {
    for (let j = 0; j < SIDES; j++) {
      const u0 = col(j), u1 = u0 + TEX / SIDES;
      const a0 = ringPoint(j, pa), a1 = ringPoint(j + 1, pa);
      const b0 = ringPoint(j, pb), b1 = ringPoint(j + 1, pb);
      // extra points where the dent fades out, on the dented columns only
      const mid = (k) => {
        const d = (((k - DENT) % SIDES) + SIDES) % SIDES;
        return pa === R1 && (d <= 1 || d === SIDES - 1) ? ringPoint(k, [R1[0], FADE_Y]) : null;
      };
      const m0 = mid(j), m1 = mid(j + 1);
      const vm = va + (vb - va) * ((FADE_Y - pa[1]) / (pb[1] - pa[1]));
      const A0 = uvPx(u0, va), A1 = uvPx(u1, va), B0 = uvPx(u0, vb), B1 = uvPx(u1, vb);
      const M0 = uvPx(u0, vm), M1 = uvPx(u1, vm);
      if (m0 && m1) {
        b.quad(group, a0, a1, m1, m0, A0, A1, M1, M0);
        b.quad(group, m0, m1, b1, b0, M0, M1, B1, B0);
      } else if (m1) {
        b.tri(group, a0, a1, m1, A0, A1, M1);
        b.tri(group, a0, m1, b0, A0, M1, B0);
        b.tri(group, m1, b1, b0, M1, B1, B0);
      } else if (m0) {
        b.tri(group, a0, a1, m0, A0, A1, M0);
        b.tri(group, a1, b1, m0, A1, B1, M0);
        b.tri(group, m0, b1, b0, M0, B1, B0);
      } else {
        b.quad(group, a0, a1, b1, b0, A0, A1, B1, B0);
      }
    }
  }
  // inner wall, running down to a floor with half as many corners
  const top = [], topUV = [], foot = [], footUV = [];
  const start = col(0);
  for (let j = 0; j <= SIDES; j++) {
    if (j < SIDES) top.push(ringPoint(j, R4));
    topUV.push(uvPx(start + (j * TEX) / SIDES, inRow(R4[1])));
  }
  for (let k = 0; k <= SIDES / 2; k++) {
    if (k < SIDES / 2) foot.push(ringPoint(k * 2, R5));
    footUV.push(uvPx(start + (k * 2 * TEX) / SIDES, inRow(R5[1])));
  }
  halve(b, "inner", top, foot, topUV, footUV);

  const disc = (pts, c) => [pts, pts.map((p) => uvPx(c[0] + p.x * c[2], c[1] + p.z * c[2]))];
  cap(b, "bottom", ...disc(Array.from({ length: SIDES }, (_, j) => ringPoint(j, R0)), BOTC), true);
  cap(b, "floor", ...disc(foot, FLRC), false);
}

// round loop handle: a three-sided bar, its ends tucked into the wall under painted tabs
function buildHandle(b, sign) {
  const th = HANDLE_TH[0];
  const end = [0.1178 * Math.sin(th), 0.1178 * Math.cos(th)];
  const path = [
    [end[0], 0, end[1]],
    [0.129, 0.003, 0.0485],
    [0.151, 0.0055, 0.029],
    [0.1595, 0.0065, 0],
    [0.151, 0.0055, -0.029],
    [0.129, 0.003, -0.0485],
    [end[0], 0, -end[1]],
  ].map(([x, y, z]) => new THREE.Vector3(x * sign, HANDLE_Y + y, z * sign));
  const rad = 0.0072;
  const up = new THREE.Vector3(0, 1, 0);
  const rings = path.map((p, i) => {
    const t0 = i > 0 ? p.clone().sub(path[i - 1]).normalize() : null;
    const t1 = i < path.length - 1 ? path[i + 1].clone().sub(p).normalize() : null;
    const t = new THREE.Vector3().add(t0 || t1).add(t1 || t0).normalize();
    const side = new THREE.Vector3().crossVectors(t, up).normalize();
    const nup = new THREE.Vector3().crossVectors(side, t).normalize();
    const ring = [90, 210, 330].map((deg) => {
      const a = (deg * Math.PI) / 180;
      return p.clone().addScaledVector(side, Math.cos(a) * rad).addScaledVector(nup, Math.sin(a) * rad);
    });
    if (i === 0 || i === path.length - 1) {
      // slide the end corners along the bar until they sit just inside the wall
      for (const q of ring) {
        for (let k = 0; k < 4; k++) {
          const r = Math.hypot(q.x, q.z);
          const out = (q.x * t.x + q.z * t.z) / r;
          q.addScaledVector(t, (0.1178 - r) / out);
        }
      }
    }
    return ring;
  });
  for (let i = 0; i < rings.length - 1; i++) {
    for (let k = 0; k < 3; k++) {
      const k1 = (k + 1) % 3;
      const u0 = 4 + i * 46, u1 = 4 + (i + 1) * 46;
      const v0 = 892 + k * 12, v1 = v0 + 12;
      const a = rings[i][k], c = rings[i + 1][k1], d = rings[i + 1][k], e = rings[i][k1];
      b.quad("handle" + sign, a, d, c, e, uvPx(u0, v0), uvPx(u1, v0), uvPx(u1, v1), uvPx(u0, v1));
    }
  }
}

function buildLid(b) {
  const pt = (j, p) => {
    const th = TH0 + j * STEP;
    return new THREE.Vector3(p[0] * Math.sin(th), p[1], p[0] * Math.cos(th));
  };
  const uv = (p) => uvPx(LIDC[0] + p.x * LIDC[2], LIDC[1] + p.z * LIDC[2]);
  const ring = (i, n) => Array.from({ length: n }, (_, j) => pt((j * SIDES) / n, LID[i]));
  const edge = ring(0, SIDES), step = ring(1, SIDES), mid = ring(2, SIDES / 2);
  for (let j = 0; j < SIDES; j++) {
    const k = (j + 1) % SIDES;
    b.quad("lid", edge[j], edge[k], step[k], step[j], uv(edge[j]), uv(edge[k]), uv(step[k]), uv(step[j]));
  }
  const loop = (r) => [...r, r[0]].map(uv);
  halve(b, "lid", step, mid, loop(step), loop(mid));
  const apex = new THREE.Vector3(0, LID[3][1], 0);
  for (let k = 0; k < mid.length; k++) {
    const n = (k + 1) % mid.length;
    b.tri("lid", mid[k], mid[n], apex, uv(mid[k]), uv(mid[n]), uv(apex));
  }
  // inner lip ring, in shadow under the lid
  const lip = lipPoints();
  for (let j = 0; j < SIDES; j++) {
    const [a0, b0] = lip[j], [a1, b1] = lip[j + 1];
    const u0 = (j * TEX) / SIDES, u1 = u0 + TEX / SIDES;
    b.quad("lidlip", a0, a1, b1, b0, uvPx(u0, 380), uvPx(u1, 380), uvPx(u1, 362), uvPx(u0, 362));
  }
  // knob: ten sides, leaning on its loosened screw
  const N = 10;
  const base = 0.0150;
  const lean = new THREE.Euler(0.17, 0, -0.17);
  const rings = [[0.012, 0], [0.0232, 0.0115], [0.0185, 0.0225]].map(([r, y], i) =>
    Array.from({ length: N }, (_, j) => {
      const th = (j / N) * Math.PI * 2;
      const v = new THREE.Vector3(r * Math.sin(th), y, r * Math.cos(th));
      if (i > 0) v.applyEuler(lean);
      v.y += base;
      return v;
    })
  );
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < N; j++) {
      const k = (j + 1) % N;
      const u0 = 330 + j * 30, u1 = u0 + 30;
      const va = 960 - i * 30, vb = va - 30;
      b.quad("knob", rings[i][j], rings[i][k], rings[i + 1][k], rings[i + 1][j],
        uvPx(u0, va), uvPx(u1, va), uvPx(u1, vb), uvPx(u0, vb));
    }
  }
  const top = rings[2];
  cap(b, "knobtop", top, top.map((p) => uvPx(700 + p.x * 1500, 925 + p.z * 1500)), false);
}

// bottom and top of the lip all the way round, lid's own coordinates
function lipPoints() {
  return Array.from({ length: SIDES + 1 }, (_, j) => {
    const th = TH0 + (j % SIDES) * STEP;
    const at = (y) => new THREE.Vector3(LIP_R * Math.sin(th), y, LIP_R * Math.cos(th));
    return [at(-LIP_D), at(0.0069)];
  });
}

// is the spot (x, z) over the flat top of the bent rim
function onRim(x, z) {
  const inside = (prof) => {
    let hit = false;
    for (let j = 0; j < SIDES; j++) {
      const a = ringPoint(j, prof), c = ringPoint(j + 1, prof);
      if (a.z > z !== c.z > z && x < a.x + ((z - a.z) / (c.z - a.z)) * (c.x - a.x)) hit = !hit;
    }
    return hit;
  };
  return inside(R3) && !inside(R4);
}

// let the lid settle on the bent rim the way its weight would: lowest centre without cutting in
function settleLid(lid) {
  const samples = [];
  for (const prof of [R3, R4]) {
    for (let j = 0; j < SIDES; j++) {
      const a = ringPoint(j, prof), c = ringPoint(j + 1, prof);
      for (let k = 0; k < 8; k++) samples.push(a.clone().lerp(c, k / 8));
    }
  }
  const lipLine = [];
  const lip = lipPoints();
  for (let j = 0; j < SIDES; j++) {
    for (let k = 0; k < 8; k++) lipLine.push(lip[j][0].clone().lerp(lip[j + 1][0], k / 8));
  }
  const under = (rho) => {
    for (let i = 0; i < LID.length - 1; i++) {
      const [r0, y0] = LID[i], [r1, y1] = LID[i + 1];
      if (rho <= r0 && rho >= r1) return y0 + ((r0 - rho) / (r0 - r1)) * (y1 - y0);
    }
    return null;
  };
  const cx = -0.004 * Math.sin(DTH), cz = -0.004 * Math.cos(DTH);
  let best = null;
  const q = new THREE.Quaternion(), v = new THREE.Vector3(), com = new THREE.Vector3();
  for (let ax = -6; ax <= 6; ax += 0.2) {
    for (let az = -6; az <= 6; az += 0.2) {
      q.setFromEuler(new THREE.Euler((ax * Math.PI) / 180, 0, (az * Math.PI) / 180));
      let y = -1;
      for (const s of samples) {
        let x = s.x - cx, z = s.z - cz, h = 0;
        for (let k = 0; k < 3; k++) {
          // distance measured the way the many-sided edge runs
          const off = ((((Math.atan2(x, z) - TH0) % STEP) + STEP) % STEP) - STEP / 2;
          h = under((Math.hypot(x, z) * Math.cos(off)) / Math.cos(STEP / 2));
          if (h === null) break;
          v.set(x, h, z).applyQuaternion(q);
          x += s.x - cx - v.x;
          z += s.z - cz - v.z;
        }
        if (h === null) continue;
        v.set(x, h, z).applyQuaternion(q);
        y = Math.max(y, s.y - v.y);
      }
      for (const l of lipLine) {
        v.copy(l).applyQuaternion(q);
        if (onRim(v.x + cx, v.z + cz)) y = Math.max(y, R4[1] - v.y);
      }
      const height = y + com.set(0, 0.014, 0).applyQuaternion(q).y;
      if (!best || height < best.height) best = { height, y, q: q.clone() };
    }
  }
  lid.position.set(cx, best.y, cz);
  lid.quaternion.copy(best.q);
}

/* ---------- paint ---------- */

function hash(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  const c = (dx, dy, dz) => hash(xi + dx, yi + dy, zi + dz);
  return l(
    l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v),
    l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v),
    w
  ) * 2 - 1;
}
// fractal noise at a point in millimetres, about -1..1
function fbm(p, size, oct = 4) {
  let s = 0, a = 1, n = 0, k = 1 / size;
  for (let i = 0; i < oct; i++) {
    s += a * noise(p[0] * k + i * 17.3, p[1] * k + i * 5.1, p[2] * k - i * 9.7);
    n += a;
    a *= 0.55;
    k *= 2.1;
  }
  return (s / n) * 1.7;
}
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const scale = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

const ALU = [132, 134, 131];
const CHAR = [42, 33, 27];
const HAZE = [142, 133, 102];
const THIN = [90, 78, 62];
const CHALK = [218, 216, 206];

// old dull aluminium: slow cloudy unevenness and a fine grain
function metal(p, grainSeed) {
  const slow = fbm(p, 62, 3) * 0.075 + fbm(p, 19, 2) * 0.028;
  const grain = (hash(grainSeed[0] >> 1, grainSeed[1] >> 1, 7) - 0.5) * 0.065;
  const dull = smooth(-0.1, 0.7, fbm([p[0] + 300, p[1], p[2]], 45, 3));
  return scale(mix(ALU, [143, 143, 137], dull * 0.6), 1 + slow + grain);
}

// burnt-on film: c is the colour under it, over is how far (mm) below its upper edge we are,
// reach (0.3..1) is how far up the wall the fading is spread
function burn(c, p, over, x, y, reach = 1) {
  const d = over + (fbm(p, 19, 3) * 4 + fbm(p, 5, 2) * 1.6) * (0.4 + reach * 0.6);
  const w = d / reach;
  // faint yellow-grey haze, then brown-grey, then black-brown toward the foot
  const alpha = 0.42 * smooth(-13, 0, w) + 0.54 * smooth(-4, 21, w);
  let tone = mix(HAZE, THIN, smooth(-1, 13, w));
  tone = mix(tone, CHAR, smooth(3, 25, w + fbm([p[0], p[1] * 0.6, p[2]], 24, 3) * 7));
  tone = scale(tone, 1 + fbm(p, 7, 3) * 0.13 + (hash(x, y, 3) - 0.5) * 0.08);
  return mix(c, tone, alpha);
}

// height (mm) of the scorch's upper edge: a low mound a third of the way round, with a few
// unequal, unevenly spaced boil-overs running into each other along its top
const TONGUES = [[-35, 56, 12], [-7, 68, 17], [29, 53, 10]]; // degrees from the middle, height, width
function scorch(a) {
  const deg = (a * 180) / Math.PI;
  let sum = Math.pow(40 * Math.exp(-((deg / 56) ** 6)), 7);
  for (const [at, h, w] of TONGUES) sum += Math.pow(h * Math.exp(-(((deg - at) / w) ** 2)), 7);
  return Math.pow(sum, 1 / 7);
}

function wallPoint(th, mmY, r) {
  return [r * Math.sin(th), mmY, r * Math.cos(th)];
}

function outerPixel(x, y) {
  const th = SEAM + (x / TEX) * Math.PI * 2;
  const s = (OUT_BASE - y) / PXM; // metres up the profile
  const h = s < S1 ? (s / S1) * R1[1] * 1000 : (R1[1] + s - S1) * 1000;
  const p = wallPoint(th, h, 120);
  let c = metal(p, [x, y]);

  // riveted tabs where the loops meet the wall
  for (const at of HANDLE_TH) {
    const dx = angDiff(th, at) * 120;
    const dy = h - HANDLE_Y * 1000;
    if (Math.abs(dx) > 24 || Math.abs(dy) > 24) continue;
    const qx = Math.abs(dx) - 7, qy = Math.abs(dy) - 11;
    const d = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - 6;
    // soft shadow under the tab, then the tab with a lit top edge and a dark foot
    const sh = smooth(5, 0, Math.hypot(Math.max(qx, 0), Math.max(Math.abs(dy + 2.5) - 11, 0)) - 6) * smooth(-0.5, 0.8, d);
    c = scale(c, 1 - sh * 0.24);
    if (d < 0.6) {
      const edge = smooth(-2.6, -0.4, d);
      c = scale(c, 1.05 + edge * (dy > 0 ? 0.2 : -0.28));
    }
    for (const ry of [-9.5, 9.5]) {
      const rd = Math.hypot(dx, dy - ry);
      c = scale(c, 1 - smooth(6.6, 4.4, Math.hypot(dx, dy - ry + 1.6)) * smooth(3.6, 4.6, rd) * 0.38);
      if (rd < 4.8) {
        const lit = (dy - ry) / 4.4;
        c = mix(c, scale(ALU, 1.02 + lit * 0.34), smooth(4.8, 3.6, rd));
      }
    }
  }

  // a little dirt-soft shade in the hollow of the dent
  const dth = angDiff(th, DTH) * 120;
  const hollow = smooth(98, 142, h);
  c = scale(c, 1 - Math.exp(-(((dth - 6) / 17) ** 2)) * hollow * 0.17 + Math.exp(-(((dth + 19) / 13) ** 2)) * hollow * 0.12);
  // rolled rim catches the light on top and throws a thin shade under it
  const sm = s * 1000, s2 = S2 * 1000;
  c = scale(c, 1 - smooth(s2 - 5, s2 - 0.5, sm) * smooth(s2 + 4, s2, sm) * 0.2);
  if (sm > S3 * 1000 - 2) c = scale(c, 1.1);

  // a thin burnt ring round the foot, and one low wide scorch on one side
  const a = angDiff(th, BURN_TH) + fbm(p, 30, 3) * 0.09;
  const foot = 14 + fbm(wallPoint(th, 0, 120), 48, 3) * 7 + fbm(p, 27, 3) * 6;
  const around = wallPoint(th, 0, 120);
  const climb = scorch(a) * (1 + fbm(around, 26, 2) * 0.08);
  const edge = Math.max(foot, climb);
  return burn(c, p, edge - h, x, y, Math.min(1, Math.max(0.3, edge / 55)));
}

function innerPixel(x, y) {
  const th = SEAM + (x / TEX) * Math.PI * 2;
  const h = R4[1] * 1000 - ((y - IN_TOP) / PXM) * 1000;
  const p = wallPoint(th, h, 117);
  // shaded, darker toward the floor, so a gap under the lid reads as an opening
  let c = scale(metal(p, [x, y]), 0.42 + 0.22 * smooth(10, 135, h));
  // clinched rivet ends
  for (const at of HANDLE_TH) {
    const dx = angDiff(th, at) * 117;
    for (const ry of [-9.5, 9.5]) {
      const dy = h - HANDLE_Y * 1000 - ry;
      const rd = Math.hypot(dx, dy);
      if (rd < 5) c = mix(c, scale(ALU, 0.96 + (dy / 4.5) * 0.3), smooth(5, 3.6, rd));
    }
  }
  // the chalk line where water once stood, level, ragged, with a faint wash under it
  const level = 101 + fbm(wallPoint(th, 0, 117), 60, 2) * 1.4;
  const fine = fbm(p, 5, 3);
  const width = 3.6 + fbm(wallPoint(th, 40, 117), 30, 3) * 2.2;
  const d = h - level + fine * 1.1;
  const line = smooth(width, width * 0.2, Math.abs(d)) * (0.7 + fbm(p, 21, 3) * 0.42);
  const wash = d < 0 ? Math.exp(d / 17) * (0.3 + fbm([p[0], p[1] * 0.35, p[2]], 9, 3) * 0.2) : 0;
  c = mix(c, CHALK, Math.min(1, Math.max(0, wash)));
  return mix(c, CHALK, Math.min(0.95, Math.max(0, line)));
}

function discPixel(x, y, C) {
  const mx = ((x - C[0]) / C[2]) * 1000, mz = ((y - C[1]) / C[2]) * 1000;
  return [mx, mz, Math.hypot(mx, mz)];
}

function lidPixel(x, y) {
  const [mx, mz, r] = discPixel(x, y, LIDC);
  const p = [mx + 40, 180, mz];
  let c = metal(p, [x, y]);
  // pressed step: lit on the side toward the light, shaded on the other
  const dir = (mz * 0.8 - mx * 0.6) / (r || 1);
  const groove = Math.exp(-(((r - 98) / 2.4) ** 2));
  const ridge = Math.exp(-(((r - 102.5) / 2.2) ** 2));
  c = scale(c, 1 - groove * (0.17 - dir * 0.07) + ridge * (0.11 + dir * 0.08));
  c = scale(c, 1 + Math.exp(-(((r - 121) / 2) ** 2)) * 0.14 - Math.exp(-(((r - 117.5) / 2) ** 2)) * 0.13);
  // washer and the shade under the knob
  c = scale(c, 1 - smooth(34, 14, r) * 0.2);
  c = scale(c, 1 + Math.exp(-(((r - 16) / 1.6) ** 2)) * 0.22);
  return c;
}

function bottomPixel(x, y) {
  const [mx, mz, r] = discPixel(x, y, BOTC);
  const p = [mx, -40, mz];
  const c = metal(p, [x, y]);
  return burn(c, p, r - 62 + fbm(p, 45, 3) * 20, x, y);
}

function floorPixel(x, y) {
  const [mx, mz, r] = discPixel(x, y, FLRC);
  const p = [mx, 6, mz];
  return scale(metal(p, [x, y]), 0.5 - smooth(85, 117, r) * 0.08);
}

function paint() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(TEX, TEX);
  const near = (x, y, C, rad) => Math.hypot(x - C[0], y - C[1]) <= rad * C[2] / 1000;
  for (let y = 0; y < TEX; y++) {
    for (let x = 0; x < TEX; x++) {
      let c = ALU;
      if (y < 236) c = outerPixel(x + 0.5, y + 0.5);
      else if (y < 456) c = innerPixel(x + 0.5, y + 0.5);
      else if (near(x, y, LIDC, 131)) c = lidPixel(x, y);
      else if (near(x, y, BOTC, 124)) c = bottomPixel(x, y);
      else if (near(x, y, FLRC, 124)) c = floorPixel(x, y);
      else if (y >= 884 && y < 936 && x < 300) c = scale(metal([x * 0.7, (y - 884) * 0.7, 55], [x, y]), 0.9);
      else if (y >= 870 && x >= 320 && x < 760) {
        // black plastic, greyed a little with dust
        const p = [x * 0.6, y * 0.6, 3];
        c = scale([36, 35, 34], 1 + fbm(p, 14, 3) * 0.22 + (hash(x >> 1, y >> 1, 11) - 0.5) * 0.14);
        if (x >= 640) {
          const r = Math.hypot(x - 700, y - 925) / 1.5;
          c = mix(c, [78, 74, 68], smooth(3, 14, r) * smooth(18, 11, r) * 0.25);
          c = scale(c, 1 + Math.exp(-(((r - 16) / 1.6) ** 2)) * 0.5);
        }
      }
      const i = (y * TEX + x) * 4;
      img.data[i] = c[0];
      img.data[i + 1] = c[1];
      img.data[i + 2] = c[2];
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping; // the inside wall wraps past the edge
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  const map = paint();
  const potMat = new THREE.MeshStandardMaterial({ name: "aluminium", map, roughness: 0.52, metalness: 0.35 });
  const lidMat = potMat.clone();
  lidMat.name = "aluminium_lid";
  lidMat.side = THREE.DoubleSide;

  const group = new THREE.Group();
  group.name = "cooking pot";

  const bb = builder();
  buildBody(bb);
  buildHandle(bb, 1);
  buildHandle(bb, -1);
  const body = new THREE.Mesh(bb.geometry((50 * Math.PI) / 180), potMat);
  body.name = "body";

  const lb = builder();
  buildLid(lb);
  const lid = new THREE.Mesh(lb.geometry((46 * Math.PI) / 180), lidMat);
  lid.name = "lid";
  settleLid(lid);

  group.add(body, lid);
  return group;
}
