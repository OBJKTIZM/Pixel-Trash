import * as THREE from "three";

// A rubber bath duck from an abandoned house. Units here are millimetres; scaled to metres at the end.
const N = 16;                       // sides round the duck
const TW = 512, TH = 512;
const BODY_ROWS = 398;              // texture rows for the duck's skin; beak, base and split sit below

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

function hash(x, y, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const f = t => t * t * (3 - 2 * t);
  const fx = f(x - ix), fy = f(y - iy), fz = f(z - iz);
  const L = (a, b, t) => a + (b - a) * t;
  const p = (i, j, k) => hash(ix + i, iy + j, iz + k);
  return L(L(L(p(0, 0, 0), p(1, 0, 0), fx), L(p(0, 1, 0), p(1, 1, 0), fx), fy),
           L(L(p(0, 0, 1), p(1, 0, 1), fx), L(p(0, 1, 1), p(1, 1, 1), fx), fy), fz);
}
const nz = (p, s, o = 0) => noise(p.x / s + o, p.y / s + o * 1.7, p.z / s + o * 2.3);

// ---------------------------------------------------------------- shape
function duckRings() {
  // y, centre z, half width, front depth, back depth
  const spec = [
    [0,    -5, 23,   24,   24],
    [3,    -5, 29.6, 30,   29.6],
    [8.5,  -5, 35,   35,   34],
    [15.5, -5, 38.4, 37.2, 35.8],
    [25,   -5, 39,   38,   34],
    [34,   -4, 34,   36,   31],
    [40.5,  1, 26,   29,   28],
    [43.5, 11, 17,   16,   17],      // neck
  ];
  const HC = V(0, 61, 11), R = 24;
  for (const deg of [-33, -13, 7, 28, 49, 70]) {
    const a = THREE.MathUtils.degToRad(deg), r = R * Math.cos(a);
    spec.push([HC.y + R * Math.sin(a), HC.z, r, r * 0.98, r]);
  }
  const rings = spec.map(([y, zc, rx, zf, zb]) => {
    const ring = [];
    for (let j = 0; j < N; j++) {
      const t = (j / N) * Math.PI * 2, s = Math.sin(t), c = Math.cos(t);
      ring.push(V(rx * s, y, zc + (c >= 0 ? zf : zb) * c));
    }
    return ring;
  });
  const set = (i, j, x, y, z) => {
    rings[i][j].set(x, y, z);
    if (j !== 8) rings[i][N - j].set(-x, y, z);
  };
  // the short upturned tail: ring 5 makes its tip, ring 6 the saddle of the back
  set(3, 8, 0, 15.5, -41.5);
  set(4, 8, 0, 29, -41.5);
  set(4, 7, 12.5, 27.5, -38);
  set(5, 8, 0, 49.5, -47.5);
  set(5, 7, 9, 43.5, -39.5);
  set(5, 6, 23, 36, -27);
  set(6, 8, 0, 40.5, -29);
  set(6, 7, 10.5, 40, -26.5);
  set(6, 6, 19, 40, -20);
  set(7, 8, 0, 42.5, -7);
  return { rings, pole: V(0, 85, HC.z), headCentre: HC };
}

// one side squashed in a smooth hollow (the +X side)
function squash(p) {
  if (p.x < 12 || p.y > 44) return;
  const d = Math.hypot((p.z + 4) / 19.5, (p.y - 22) / 21);
  if (d >= 1) return;
  const k = Math.pow(Math.cos(d * Math.PI / 2), 1.3);
  p.x -= 13.5 * k * smooth(12, 28, p.x);
}
// the moulded wings: a tapered drop on each side, drawn in (z, y)
function wingSD(z, y) {
  const ax = 9, ay = 23.5, ra = 10, bx = -26, by = 31.5, rb = 1.6;
  const dx = bx - ax, dy = by - ay;
  const t = clamp(((z - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy));
  const sag = Math.sin(t * Math.PI) * 1.6;
  return Math.hypot(z - ax - dx * t, y - ay - dy * t + sag) - (ra + (rb - ra) * t);
}

// ---------------------------------------------------------------- build
export default function make() {
  const { rings, pole, headCentre } = duckRings();
  const L = rings.length;

  for (const ring of rings.slice(1, 7)) for (const p of ring) {
    if (Math.abs(p.x) > 17) p.x += Math.sign(p.x) * 1.4 * smooth(3, -5, wingSD(p.z, p.y));
  }
  for (const ring of rings) for (const p of ring) squash(p);

  // v coordinate of each ring, by length along the skin
  const acc = [0];
  for (let i = 1; i <= L; i++) {
    let s = 0;
    for (let j = 0; j < N; j++) s += rings[i - 1][j].distanceTo(i < L ? rings[i][j] : pole);
    acc.push(acc[i - 1] + s / N);
  }
  const rowOf = i => BODY_ROWS - 3 - (acc[i] / acc[L]) * (BODY_ROWS - 6);
  const uvPx = (x, y) => [x / TW, 1 - y / TH];

  const tris = [];                  // { p:[3], uv:[3], ids:[3]|null, kind }
  const tri = (kind, pts, uvs, ids) => tris.push({ kind, p: pts, uv: uvs, ids });

  // one short V-shaped tear in the tail tip
  const tip = rings[5][8];
  const lipPos = V(tip.x + 1.6, tip.y - 0.2, tip.z + 0.3);
  const lipNeg = V(tip.x - 1.6, tip.y - 0.2, tip.z + 0.3);
  const inPos = V(0.9, tip.y - 2.1, tip.z + 2.3), inNeg = V(-0.9, tip.y - 2.1, tip.z + 2.3);
  const endTop = tip.clone().lerp(rings[6][8], 0.4);     // where the tear stops on the back
  const endUnder = tip.clone().lerp(rings[4][8], 0.3);  // and underneath
  const deep = V(0, tip.y - 5, tip.z + 5);

  for (let i = 0; i < L - 1; i++) {
    for (let j = 0; j < N; j++) {
      const k = (j + 1) % N;
      const get = (r, c) => {
        if (r === 5 && c === 8) return j < 8 ? [lipPos, "lp"] : [lipNeg, "ln"];
        return [rings[r][c], r + "," + c];
      };
      const a = get(i, j), b = get(i, k), c = get(i + 1, k), d = get(i + 1, j);
      const u0 = (j / N) * TW, u1 = ((j + 1) / N) * TW;
      const ua = uvPx(u0, rowOf(i)), ub = uvPx(u1, rowOf(i));
      const uc = uvPx(u1, rowOf(i + 1)), ud = uvPx(u0, rowOf(i + 1));
      const add = (x, y, z, ux, uy, uz) => tri("skin", [x[0], y[0], z[0]], [ux, uy, uz], [x[1], y[1], z[1]]);
      const along = (u, v, t) => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t];
      const E = [endTop, "et"], U = [endUnder, "eu"];
      if (i === 5 && j === 7) { const ue = along(ub, uc, 0.4); add(a, b, E, ua, ub, ue); add(a, E, c, ua, ue, uc); add(a, c, d, ua, uc, ud); }
      else if (i === 5 && j === 8) { const ue = along(ua, ud, 0.4); add(a, b, E, ua, ub, ue); add(E, b, d, ue, ub, ud); add(b, c, d, ub, uc, ud); }
      else if (i === 4 && j === 7) { const ue = along(uc, ub, 0.3); add(a, b, U, ua, ub, ue); add(a, U, c, ua, ue, uc); add(a, c, d, ua, uc, ud); }
      else if (i === 4 && j === 8) { const ue = along(ud, ua, 0.3); add(a, b, U, ua, ub, ue); add(U, b, d, ue, ub, ud); add(b, c, d, ub, uc, ud); }
      else if (j < 8) { add(a, b, c, ua, ub, uc); add(a, c, d, ua, uc, ud); }
      else { add(a, b, d, ua, ub, ud); add(b, c, d, ub, uc, ud); }
    }
  }
  for (let j = 0; j < N; j++) {
    const k = (j + 1) % N;
    tri("skin", [rings[L - 1][j], rings[L - 1][k], pole],
      [uvPx(j / N * TW, rowOf(L - 1)), uvPx((j + 1) / N * TW, rowOf(L - 1)), uvPx((j + .5) / N * TW, rowOf(L))],
      [(L - 1) + "," + j, (L - 1) + "," + k, "pole"]);
  }
  // the face it rests on
  const baseUV = p => uvPx(200 + p.x * 1.9, 455 - (p.z + 5) * 1.9);
  for (let j = 1; j < N - 1; j++) {
    const pts = [rings[0][0], rings[0][j + 1], rings[0][j]];
    tri("base", pts, pts.map(baseUV), null);
  }
  // the tear: the plastic's wall along both lips, then the dim inside
  {
    const flat = (kind, pts, x0, y0) => tri(kind, pts, pts.map(p => uvPx(x0 + (p.z - tip.z) * 5, y0 + (50 - p.y) * 5)), null);
    flat("wall", [endTop, lipPos, inPos], 262, 414);
    flat("wall", [lipPos, endUnder, inPos], 262, 414);
    flat("wall", [endTop, inNeg, lipNeg], 334, 414);
    flat("wall", [lipNeg, inNeg, endUnder], 334, 414);
    flat("split", [endTop, inPos, deep], 262, 462);
    flat("split", [inPos, endUnder, deep], 262, 462);
    flat("split", [endUnder, inNeg, deep], 334, 462);
    flat("split", [inNeg, endTop, deep], 334, 462);
  }

  // the short flat beak
  const headTris = tris.filter(t => t.kind === "skin");
  const rayZ = (x, y) => {
    const ray = new THREE.Ray(V(x, y, 200), V(0, 0, -1)), hit = V(0, 0, 0);
    let best = -Infinity;
    for (const t of headTris) if (ray.intersectTriangle(t.p[0], t.p[1], t.p[2], false, hit)) best = Math.max(best, hit.z);
    return best;
  };
  const M = 12;
  const beakSpec = [
    // y, half width, half height up, half height down, z (null: on the head)
    [56.2, 11.6, 6.2, 6.2, null],
    [55.4, 13.0, 3.9, 4.4, 42.6],
    [56.6,  8.4, 2.0, 2.0, 47.6],
  ];
  const beak = beakSpec.map(([y, w, hu, hd, z], i) => {
    const ring = [];
    for (let k = 0; k < M; k++) {
      const t = (k / M) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
      const x = w * Math.sign(c) * Math.pow(Math.abs(c), 0.85);
      const py = y + (s >= 0 ? hu : hd) * s;
      let pz = z === null ? rayZ(x, py) - 0.6 : z - (i === 2 ? 1.6 * c * c : 0.8 * c * c);
      ring.push(V(x, py, pz));
    }
    return ring;
  });
  const beakUV = (k, i) => uvPx(4 + (k / M) * 140, 508 - [0, 58, 90][i]);
  for (let i = 0; i < 2; i++) for (let k = 0; k < M; k++) {
    const n = (k + 1) % M;
    // k runs from +X over the top, so this order faces out
    const a = [beak[i][k], beakUV(k, i), `b${i},${k}`], b = [beak[i + 1][k], beakUV(k, i + 1), `b${i + 1},${k}`];
    const c = [beak[i + 1][n], beakUV(k + 1, i + 1), `b${i + 1},${n}`], d = [beak[i][n], beakUV(k + 1, i), `b${i},${n}`];
    for (const f of [[a, c, b], [a, d, c]]) tri("beak", f.map(q => q[0]), f.map(q => q[1]), f.map(q => q[2]));
  }
  const tipUV = p => uvPx(75 + p.x * 3.6, 408 - (p.y - 56.6) * 3.6 + 2);
  for (let k = 1; k < M - 1; k++) {
    const idx = [0, k, k + 1];
    const pts = idx.map(q => beak[2][q]);
    tri("beak", pts, pts.map(tipUV), idx.map(q => `b2,${q}`));
  }

  // normals: smooth by shared corner, flat for the base and the split
  const sums = new Map();
  const faceN = t => new THREE.Vector3().subVectors(t.p[1], t.p[0]).cross(new THREE.Vector3().subVectors(t.p[2], t.p[0]));
  const key = id => (id === "lp" || id === "ln") ? "5,8" : id;
  for (const t of tris) {
    if (!t.ids) continue;
    const n = faceN(t);
    for (const id of t.ids) {
      if (!sums.has(key(id))) sums.set(key(id), V(0, 0, 0));
      sums.get(key(id)).add(n);
    }
  }
  for (const t of tris) t.n = t.ids ? t.ids.map(id => sums.get(key(id)).clone().normalize()) : [0, 1, 2].map(() => faceN(t).normalize());

  // ---------------------------------------------------------------- paint
  // eyes: found on the head by rays from its centre
  const eyes = [-1, 1].map(side => {
    const az = THREE.MathUtils.degToRad(31) * side, el = THREE.MathUtils.degToRad(17);
    const dir = V(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    const ray = new THREE.Ray(headCentre, dir), hit = V(0, 0, 0);
    let c = null;
    for (const t of headTris) if (ray.intersectTriangle(t.p[0], t.p[1], t.p[2], false, hit)) c = hit.clone();
    const right = V(0, 1, 0).cross(dir).normalize(), up = dir.clone().cross(right).normalize();
    return { side, c, right, up };
  });
  const eyeAt = (p, e) => {
    const d = p.clone().sub(e.c);
    if (d.length() > 9) return null;
    return [d.dot(e.right), d.dot(e.up)];
  };
  const beakJoin = p => {
    let m = 99;
    for (let k = 0; k < M; k++) {
      const a = beak[0][k], b = beak[0][(k + 1) % M];
      const ab = b.clone().sub(a), t = clamp(p.clone().sub(a).dot(ab) / ab.lengthSq());
      m = Math.min(m, p.distanceTo(a.clone().addScaledVector(ab, t)));
    }
    return m;
  };

  const rgb = h => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
  const mix = (c, d, a) => { for (let i = 0; i < 3; i++) c[i] += (d[i] - c[i]) * a; };

  // height of moulded relief, mm
  const relief = (kind, p) => {
    if (kind === "skin") {
      let h = 0;
      if (Math.abs(p.x) > 14 && p.y < 45) {
        const sd = wingSD(p.z, p.y);
        h += 1.5 * smooth(1.3, -1.3, sd);
        // two short feather grooves, not quite alike
        const g = (z0, y0, z1, y1) => {
          const dz = z1 - z0, dy = y1 - y0, t = clamp(((p.z - z0) * dz + (p.y - y0) * dy) / (dz * dz + dy * dy));
          const d = Math.hypot(p.z - z0 - dz * t, p.y - y0 - dy * t);
          return smooth(1.5, 0.2, d) * Math.sin(Math.PI * (t * 0.8 + 0.1));
        };
        h -= 0.8 * (g(-4, 22.5, -19, 28) + g(-2, 17.8, -13, 22.3));
      }
      for (const e of eyes) {
        const q = eyeAt(p, e);
        if (q) h += 0.45 * smooth(5.4, 3.6, Math.hypot(q[0], q[1]));
      }
      return h;
    }
    if (kind === "beak") {
      let h = -0.8 * smooth(1.2, 0.1, Math.abs(p.y - mouthY(p))) * smooth(34, 37, p.z);
      for (const s of [-1, 1]) h -= 0.6 * smooth(1.5, 0.4, Math.hypot(p.x - 3.6 * s, p.z - 41.5)) * smooth(56, 58, p.y);
      return h;
    }
    return 0;
  };
  function mouthY(p) { return 54.3 + 1.6 * smooth(40, 47, p.z) + 1.4 * smooth(7, 13, Math.abs(p.x)) * smooth(44, 36, p.z); }

  function grain(c, px, py, p) {
    const g = (noise(px / 1.7, py / 1.7, 3.1) - 0.5) * 0.11 + (hash(px, py, 7) - 0.5) * 0.035;
    const slow = (nz(p, 17, 4) - 0.5) * 0.11 + (nz(p, 7, 9) - 0.5) * 0.05;
    for (let i = 0; i < 3; i++) c[i] *= 1 + g + slow;
  }

  function paintSkin(p, n, px, py) {
    const c = rgb(0x98865a);
    // fade: chalkiest on the back and crown, fuller low down and in creases
    const sun = clamp(smooth(0.05, 0.95, n.y * 0.85 - n.z * 0.25 + (nz(p, 22, 1) - 0.5) * 0.45));
    const back = smooth(14, -14, p.z) * smooth(26, 40, p.y) * smooth(0.15, 0.8, n.y);
    const crown = smooth(68, 82, p.y + (nz(p, 9, 14) - 0.5) * 8);
    mix(c, rgb(0xa39a7c), sun * 0.55);
    mix(c, rgb(0xaca68f), Math.max(back, crown) * 0.62 * (0.55 + 0.45 * nz(p, 12, 12)));
    grain(c, px, py, p);

    // soft grey-brown grime: low down, round the wings and the neck
    mix(c, rgb(0x6b604a), smooth(30, 8, p.y) * (0.16 + 0.3 * nz(p, 13, 16)));
    if (Math.abs(p.x) > 14 && p.y < 48) mix(c, rgb(0x695e47), Math.exp(-Math.pow(wingSD(p.z, p.y) / 4.5, 2)) * (0.14 + 0.3 * nz(p, 7, 18)));
    const neck = Math.exp(-Math.pow((p.y - 43.6) / 3.6, 2)) * smooth(-17, -7, p.z);
    mix(c, rgb(0x665a42), neck * (0.4 + 0.45 * nz(p, 5, 2)));
    mix(c, rgb(0x665a42), smooth(4.2, 0.4, beakJoin(p)) * 0.6);
    mix(c, rgb(0x6a614e), smooth(7, 0, p.y + (nz(p, 4, 5) - 0.5) * 5) * 0.45);

    // wing edges: shadow under, light over
    if (Math.abs(p.x) > 14 && p.y < 45) {
      const sd = wingSD(p.z, p.y), under = smooth(29, 19, p.y + (p.z + 8) * 0.22);
      const front = smooth(14, 4, p.z);            // the leading end stays soft
      const line = Math.exp(-Math.pow((sd - 0.4) / 1.15, 2));
      mix(c, rgb(0x574b32), line * (0.14 + 0.3 * front + 0.38 * under));
      mix(c, rgb(0xb5ac8a), Math.exp(-Math.pow((sd + 1.2) / 1.1, 2)) * (1 - under) * 0.4 * front);
      const h = relief("skin", p) - 1.5 * smooth(1.3, -1.3, sd);
      if (h < -0.05) mix(c, rgb(0x5a4d33), clamp(-h * 1.15));
    }

    // thin grey dust, more in the hollow and behind
    const dent = p.x > 12 ? Math.hypot((p.z + 4) / 19, (p.y - 23) / 16) + (nz(p, 8, 3) - 0.5) * 0.25 : 9;
    mix(c, rgb(0x746a50), smooth(1.05, 0.15, dent) * (0.2 + 0.3 * smooth(16, 32, p.y)));
    mix(c, rgb(0xb3ab8d), Math.exp(-Math.pow((dent - 1.15) / 0.2, 2)) * 0.22);
    mix(c, rgb(0xaca99c), smooth(-10, -36, p.z) * 0.14);

    // mildew: one soft grey-black bloom along the waterline, thick under the tail
    const rear = smooth(-12, -38, p.z);
    const warp = (nz(p, 12, 6) - 0.5) * 7 + (nz(p, 5, 8) - 0.5) * 3;
    const y = p.y + warp;
    const mid = 15 + rear * 5, half = 4 + rear * 7.5 + (nz(p, 19, 13) - 0.5) * 3;
    let m = smooth(half + 5.5, half - 2.5, Math.abs(y - mid)) * (0.9 + 0.1 * rear);
    const under = smooth(-28, -39, p.z) * smooth(45, 32, p.y + warp * 0.6) * smooth(0.4, -0.3, n.y);
    m = Math.max(m, under);
    if (m > 0) {
      const cloud = smooth(0.28, 0.72, nz(p, 6, 15));
      const soft = smooth(0.25, 0.8, nz(p, 2.5, 21));
      mix(c, rgb(0x5c5a4c), clamp(m * 1.15) * 0.5);
      mix(c, rgb(0x32342f), m * clamp(0.22 + 0.36 * cloud + 0.26 * soft * m + 0.12 * rear) * 0.9);
    }

    // eyes
    for (const e of eyes) {
      const q = eyeAt(p, e);
      if (!q) continue;
      const [x, yy] = q, r = Math.hypot(x, yy);
      mix(c, rgb(0x75653f), Math.exp(-Math.pow((r - 5.1) / 0.8, 2)) * 0.35 * smooth(2, -4, yy));
      const disc = smooth(4.7, 4.1, r);
      if (e.side > 0) {
        mix(c, rgb(0x27231f), disc * (0.94 - 0.1 * nz(p, 1.4, 31)));
        mix(c, rgb(0xb9b5a6), smooth(1.45, 0.8, Math.hypot(x + 1.3, yy - 1.5)) * 0.85);
      } else {
        // worn away: a faint ghost, a ragged remnant low on one edge
        mix(c, rgb(0x8d8163), disc * 0.34);
        mix(c, rgb(0x6d6450), Math.exp(-Math.pow((r - 4.2) / 0.55, 2)) * 0.45 * smooth(0.25, 0.65, nz(p, 2.2, 33)));
        const left = disc * smooth(0.3, -2.2, yy + x * 0.45 + (nz(p, 1.3, 35) - 0.5) * 4);
        mix(c, rgb(0x2e2924), left * 0.9);
        mix(c, rgb(0x3a342b), disc * smooth(0.68, 0.82, nz(p, 0.9, 37)) * 0.7);
      }
    }
    return c;
  }

  function paintBeak(p, n, px, py) {
    const c = rgb(0x99614a);
    mix(c, rgb(0xac8069), smooth(0.2, 0.95, n.y) * 0.65 * (0.6 + 0.8 * nz(p, 8, 41)));
    grain(c, px, py, p);
    const my = mouthY(p), front = smooth(34, 37, p.z);
    if (p.y < my) mix(c, rgb(0x85503d), smooth(my, my - 1.5, p.y) * 0.5);
    mix(c, rgb(0x4d2e23), smooth(1.15, 0.25, Math.abs(p.y - my)) * 0.85 * front);
    mix(c, rgb(0xb89079), Math.exp(-Math.pow((p.y - my - 1.5) / 0.7, 2)) * 0.35 * front);
    for (const s of [-1, 1]) mix(c, rgb(0x4d2e23), smooth(1.3, 0.5, Math.hypot(p.x - 3.6 * s, p.z - 41.5)) * smooth(56, 58, p.y) * 0.8);
    mix(c, rgb(0x5c493a), smooth(39.5, 33, p.z + (nz(p, 3, 43) - 0.5) * 4) * 0.5);
    return c;
  }

  const img = new Uint8ClampedArray(TW * TH * 4), nrm = new Uint8ClampedArray(TW * TH * 4);
  const done = new Uint8Array(TW * TH);
  for (const t of tris) {
    const q = t.uv.map(([u, v]) => [u * TW, (1 - v) * TH]);
    const [[x0, y0], [x1, y1], [x2, y2]] = q;
    const det = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
    if (Math.abs(det) < 1e-6) continue;
    // surface steps (mm) for one texel right (+u) and one texel up (+v)
    const e1 = t.p[1].clone().sub(t.p[0]), e2 = t.p[2].clone().sub(t.p[0]);
    const du = e1.clone().multiplyScalar((y2 - y0) / det).addScaledVector(e2, -(y1 - y0) / det);
    const dv = e1.clone().multiplyScalar((x2 - x0) / det).addScaledVector(e2, -(x1 - x0) / det);
    const lu = du.length(), lv = dv.length();
    const uu = du.clone().normalize(), vv = dv.clone().normalize();
    for (let py = Math.floor(Math.min(y0, y1, y2)) - 1; py <= Math.ceil(Math.max(y0, y1, y2)); py++) {
      for (let px = Math.floor(Math.min(x0, x1, x2)) - 1; px <= Math.ceil(Math.max(x0, x1, x2)); px++) {
        if (px < 0 || py < 0 || px >= TW || py >= TH) continue;
        const cx = px + 0.5, cy = py + 0.5;
        const b = ((cx - x0) * (y2 - y0) - (x2 - x0) * (cy - y0)) / det;
        const c = ((x1 - x0) * (cy - y0) - (cx - x0) * (y1 - y0)) / det;
        const a = 1 - b - c;
        const inside = Math.min(a, b, c);
        const o = py * TW + px;
        if (inside < -0.06 || (inside < -1e-6 && done[o])) continue;
        const p = V(0, 0, 0).addScaledVector(t.p[0], a).addScaledVector(t.p[1], b).addScaledVector(t.p[2], c);
        const n = V(0, 0, 0).addScaledVector(t.n[0], a).addScaledVector(t.n[1], b).addScaledVector(t.n[2], c).normalize();
        let col;
        if (t.kind === "skin") col = paintSkin(p, n, px, py);
        else if (t.kind === "beak") col = paintBeak(p, n, px, py);
        else if (t.kind === "base") {
          col = rgb(0x8a7b55); grain(col, px, py, p);
          mix(col, rgb(0x6e6450), 0.35 * smooth(14, 27, Math.hypot(p.x, p.z + 5)) + 0.25 * nz(p, 9, 51));
          mix(col, rgb(0x46463c), smooth(14, 28, Math.hypot(p.x, p.z + 5) + (nz(p, 6, 53) - 0.5) * 12) * (0.2 + 0.4 * smooth(0.2, 0.8, nz(p, 4, 55))));
        } else if (t.kind === "wall") {
          col = paintSkin(p, n, px, py);
          mix(col, rgb(0x9e906a), 0.35);
        } else {
          col = rgb(0x574d38); grain(col, px, py, p);
          mix(col, rgb(0x352f23), smooth(1.5, 6, p.distanceTo(tip)));
        }
        img.set([col[0], col[1], col[2], 255], o * 4);

        const h = relief(t.kind, p);
        const sx = (relief(t.kind, p.clone().addScaledVector(uu, 0.4)) - h) / 0.4;
        const sy = (relief(t.kind, p.clone().addScaledVector(vv, 0.4)) - h) / 0.4;
        const m = V(-sx * Math.min(1, lu * 8), -sy * Math.min(1, lv * 8), 1).normalize();
        nrm.set([(m.x + 1) * 127.5, (m.y + 1) * 127.5, (m.z + 1) * 127.5, 255], o * 4);
        done[o] = 1;
      }
    }
  }
  // grow the painted islands a few texels
  for (let pass = 0; pass < 4; pass++) {
    const was = done.slice();
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
      const o = y * TW + x;
      if (was[o]) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = x + dx, Y = y + dy, s = Y * TW + X;
        if (X < 0 || Y < 0 || X >= TW || Y >= TH || !was[s]) continue;
        img.copyWithin(o * 4, s * 4, s * 4 + 4); nrm.copyWithin(o * 4, s * 4, s * 4 + 4);
        done[o] = 1; break;
      }
    }
  }
  for (let o = 0; o < TW * TH; o++) if (!done[o]) { img.set([0x98, 0x86, 0x5a, 255], o * 4); nrm.set([128, 128, 255, 255], o * 4); }

  const texture = (data, srgb) => {
    const cv = document.createElement("canvas");
    cv.width = TW; cv.height = TH;
    cv.getContext("2d").putImageData(new ImageData(data, TW, TH), 0, 0);
    const tex = new THREE.CanvasTexture(cv);
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  };

  const pos = [], nor = [], uv = [];
  for (const t of tris) for (let i = 0; i < 3; i++) {
    pos.push(t.p[i].x * 0.001, t.p[i].y * 0.001, t.p[i].z * 0.001);
    nor.push(t.n[i].x, t.n[i].y, t.n[i].z);
    uv.push(...t.uv[i]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const mat = new THREE.MeshStandardMaterial({
    map: texture(img, true), normalMap: texture(nrm, false), roughness: 0.56, metalness: 0,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "duck";
  const group = new THREE.Group();
  group.name = "rubber duck";
  group.add(mesh);
  return group;
}
