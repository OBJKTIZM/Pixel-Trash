// Click torque wrench, found as junk. 470 mm long, 45 mm head, lying flat.
// Built along X in millimetres (head at +X, side that names it up), then settled, turned and scaled to metres.
import * as THREE from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

const SIZE = 512;
const HEAD_X = 212.5, HEAD_R = 22.5, HEAD_H = 11;
const TAU = Math.PI * 2, DEG = Math.PI / 180;

// Grip end, from the tube (x = -70) to the open end: [x, radius]
const GRIP = [
  [-70, 12.5], [-73, 15.6], [-97, 15.6], [-100, 17.6], [-160, 18.2],
  [-214, 16.8], [-216.5, 12.8], [-235, 12.8], [-235, 10.2],
];
const GRIP_S = [0];
for (let i = 1; i < GRIP.length; i++) {
  GRIP_S.push(GRIP_S[i - 1] + Math.hypot(GRIP[i][0] - GRIP[i - 1][0], GRIP[i][1] - GRIP[i - 1][1]));
}
const S_END = GRIP_S[GRIP_S.length - 1];

// Atlas regions, in pixels
const RG = { x: 2, y: 2, k: 2.75, h: 236 };                 // grip strip
const RT = { x: 3, y: 244, k: 1.9, h: 130 };                // neck and tube strip, x -70..196
const HK = 2.6;
const HTOP = { cx: 64, cy: 444 }, HBOT = { cx: 194, cy: 444 };
const RW = { x: 262, y: 380, w: 248, h: 40 };               // head wall
const RS = { x: 264, y: 424, s: 64 };                       // drive stub
const RL = { x: 334, y: 424, s: 64 };                       // lever
const RC = { x: 404, y: 424, s: 64 };                       // inside of the open end

const uv = (px, py) => [px / SIZE, 1 - py / SIZE];
const vAng = (R, a) => R.y + R.h * (1 - (a - 270 * DEG) / TAU);
const uvGrip = (i, a) => uv(RG.x + (S_END - GRIP_S[i]) * RG.k, vAng(RG, a));
const uvTube = (x, a) => uv(RT.x + (x + 70) * RT.k, vAng(RT, a));

// ---------------------------------------------------------------- geometry

function Builder() {
  const pos = [], tex = [];
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  return {
    // points are {p:[x,y,z], t:[u,v]}; hint is roughly the outward direction
    tri(a, b, c, hint) {
      A.fromArray(a.p); B.fromArray(b.p); C.fromArray(c.p);
      const n = B.clone().sub(A).cross(C.clone().sub(A));
      if (n.dot(new THREE.Vector3().fromArray(hint)) < 0) [b, c] = [c, b];
      for (const v of [a, b, c]) { pos.push(...v.p); tex.push(...v.t); }
    },
    quad(a, b, c, d, hint) { this.tri(a, b, c, hint); this.tri(a, c, d, hint); },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(tex, 2));
      g.computeVertexNormals();
      return toCreasedNormals(g, 40 * DEG);
    },
  };
}

const N = 10;
const colAngle = (k) => (270 + 36 * k) * DEG;   // k = 0 is the underside seam, k = 5 the top

function buildBody(b) {
  // Flattened neck running into the round tube
  const neck = [
    { x: 197, w: 11.5, h: 7.8 },
    { x: 174, w: 13.4, h: 7.8 },
    { x: 151, w: 12.5, h: 12.5 },
  ];
  const neckPt = (s, k) => {
    const a = colAngle(k);
    const y = Math.max(-s.h, Math.min(s.h, 12.5 * Math.sin(a)));
    const z = s.w * Math.cos(a);
    return { p: [s.x, y, z], t: uvTube(s.x, a) };
  };
  for (let i = 0; i < 2; i++) {
    for (let k = 0; k < N; k++) {
      const am = colAngle(k + 0.5);
      b.quad(neckPt(neck[i], k), neckPt(neck[i + 1], k), neckPt(neck[i + 1], k + 1), neckPt(neck[i], k + 1),
        [0, Math.sin(am), Math.cos(am)]);
    }
  }

  // Straight tube with one flattened dent, front and top. Only the dented columns carry extra rings.
  const dentDir = 54 * DEG;
  const movedCols = [3, 4, 5];                               // 18, 54, 90 degrees
  const tubePt = (x, k, deep) => {
    const a = colAngle(k);
    let y = 12.5 * Math.sin(a), z = 12.5 * Math.cos(a);
    if (deep) {
      const d = y * Math.sin(dentDir) + z * Math.cos(dentDir);
      const over = Math.max(0, d - deep);
      y -= over * Math.sin(dentDir);
      z -= over * Math.cos(dentDir);
    }
    return { p: [x, y, z], t: uvTube(x, a) };
  };
  const columns = [];
  for (let k = 0; k <= N; k++) {
    columns.push(movedCols.includes(k)
      ? [tubePt(151, k), tubePt(70, k), tubePt(54, k, 6.4), tubePt(26, k, 7.2), tubePt(8, k), tubePt(-70, k)]
      // the columns either side get a point at each end of the dent, so its folds stop there
      : k === 2 || k === 6 ? [tubePt(151, k), tubePt(70, k), tubePt(8, k), tubePt(-70, k)]
      : [tubePt(151, k), tubePt(-70, k)]);
  }
  for (let k = 0; k < N; k++) {
    const am = colAngle(k + 0.5), hint = [0, Math.sin(am), Math.cos(am)];
    const L = columns[k], R = columns[k + 1];
    let i = 0, j = 0;
    while (i < L.length - 1 || j < R.length - 1) {
      // step along whichever side's next span sits further up, so no triangle is needlessly slanted
      const nextL = i < L.length - 1 ? L[i].p[0] + L[i + 1].p[0] : -Infinity;
      const nextR = j < R.length - 1 ? R[j].p[0] + R[j + 1].p[0] : -Infinity;
      if (nextL >= nextR) { b.tri(L[i], L[i + 1], R[j], hint); i++; }
      else { b.tri(L[i], R[j + 1], R[j], hint); j++; }
    }
  }

  buildHead(b);
  buildDrive(b);
}

function buildHead(b) {
  const M = 16;
  const rings = [[-HEAD_H, HEAD_R], [HEAD_H - 2.6, HEAD_R], [HEAD_H, HEAD_R - 2.6]];
  const ang = (i) => (i + 0.5) / M * TAU;
  const pt = (y, r, i, t) => ({ p: [HEAD_X + r * Math.cos(ang(i)), y, r * Math.sin(ang(i))], t });
  const wallUV = (i, y) => uv(RW.x + (i / M) * RW.w, RW.y + (HEAD_H - y) / (2 * HEAD_H) * RW.h);
  for (let j = 0; j < 2; j++) {
    const [y0, r0] = rings[j], [y1, r1] = rings[j + 1];
    for (let i = 0; i < M; i++) {
      const m = ang(i + 0.5);
      b.quad(pt(y0, r0, i, wallUV(i, y0)), pt(y0, r0, i + 1, wallUV(i + 1, y0)),
        pt(y1, r1, i + 1, wallUV(i + 1, y1)), pt(y1, r1, i, wallUV(i, y1)),
        [Math.cos(m), j * 0.8, Math.sin(m)]);
    }
  }
  for (const [y, r, R, up] of [[HEAD_H, HEAD_R - 2.6, HTOP, 1], [-HEAD_H, HEAD_R, HBOT, -1]]) {
    const cap = (i) => {
      const x = r * Math.cos(ang(i)), z = r * Math.sin(ang(i));
      return pt(y, r, i, uv(R.cx + x * HK, R.cy + z * HK));
    };
    // zig-zag fill, no centre point
    let lo = 0, hi = M - 1, flip = false;
    while (hi - lo > 1) {
      if (!flip) { b.tri(cap(lo), cap(lo + 1), cap(hi), [0, up, 0]); lo++; }
      else { b.tri(cap(lo), cap(hi - 1), cap(hi), [0, up, 0]); hi--; }
      flip = !flip;
    }
  }
}

function buildDrive(b) {
  // half-inch square drive with a chamfered tip
  const cx = 217, turn = 14 * DEG;
  const sq = (h, y) => [0, 1, 2, 3].map((i) => {
    const a = turn + (45 + 90 * i) * DEG, r = h * Math.SQRT2;
    return [cx + r * Math.cos(a), y, r * Math.sin(a)];
  });
  const levels = [sq(6.4, HEAD_H), sq(6.4, HEAD_H + 10.5), sq(4.8, HEAD_H + 12.5)];
  const t = (u, v) => uv(RS.x + 2 + u * (RS.s - 4), RS.y + 2 + v * (RS.s - 4));
  const vs = [1, 0.22, 0.06];
  for (let j = 0; j < 2; j++) {
    for (let i = 0; i < 4; i++) {
      const n = (i + 1) % 4, m = turn + (90 + 90 * i) * DEG;
      b.quad({ p: levels[j][i], t: t(0, vs[j]) }, { p: levels[j][n], t: t(1, vs[j]) },
        { p: levels[j + 1][n], t: t(1, vs[j + 1]) }, { p: levels[j + 1][i], t: t(0, vs[j + 1]) },
        [Math.cos(m), j, Math.sin(m)]);
    }
  }
  const top = levels[2].map((p, i) => ({ p, t: t(i === 0 || i === 3 ? 0.9 : 0.1, i < 2 ? 0.9 : 0.1) }));
  b.quad(top[0], top[1], top[2], top[3], [0, 1, 0]);
}

function buildLever(b) {
  // thumb tab on the head face, thrown a little to the front
  const px = 208, pz = 0, dir = 158 * DEG;
  const c = Math.cos(dir), s = Math.sin(dir);
  const plan = [[0, -5], [0, 5], [10, 3.6], [15.5, 0], [10, -3.6]];
  const at = (q, y, k) => [px + (q[0] * k) * c - q[1] * s, y, pz + (q[0] * k) * s + q[1] * c];
  const t = (q, lift) => uv(RL.x + 6 + q[0] * 3.3, RL.y + 32 + q[1] * 3.3 + lift);
  const low = plan.map((q) => ({ p: at(q, HEAD_H, 1), t: t(q, 6) }));
  const high = plan.map((q) => ({ p: at(q, HEAD_H + 4.6, 0.96), t: t(q, 0) }));
  const mid = at([6, 0], HEAD_H, 1);
  for (let i = 0; i < 5; i++) {
    const n = (i + 1) % 5;
    const hint = [(low[i].p[0] + low[n].p[0]) / 2 - mid[0], 0, (low[i].p[2] + low[n].p[2]) / 2 - mid[2]];
    b.quad(low[i], low[n], high[n], high[i], hint);
  }
  for (let i = 1; i < 4; i++) b.tri(high[0], high[i], high[i + 1], [0, 1, 0]);
}

function buildHandle(b) {
  const pt = (i, k) => {
    const a = colAngle(k), [x, r] = GRIP[i];
    return { p: [x, r * Math.sin(a), r * Math.cos(a)], t: uvGrip(i, a) };
  };
  for (let i = 0; i < GRIP.length - 1; i++) {
    const dx = GRIP[i + 1][0] - GRIP[i][0], dr = GRIP[i + 1][1] - GRIP[i][1];
    for (let k = 0; k < N; k++) {
      const a = colAngle(k + 0.5);
      // outward normal of a profile that runs towards -x
      const nr = -dx, nx = dr;
      b.quad(pt(i, k), pt(i + 1, k), pt(i + 1, k + 1), pt(i, k + 1),
        [nx, nr * Math.sin(a), nr * Math.cos(a)]);
    }
  }
  // the hollow tube: a dim cone behind the rim
  const last = GRIP[GRIP.length - 1];
  const rim = (k) => {
    const a = colAngle(k);
    return {
      p: [last[0], last[1] * Math.sin(a), last[1] * Math.cos(a)],
      t: uv(RC.x + 32 + 30 * Math.cos(a), RC.y + 32 - 30 * Math.sin(a)),
    };
  };
  const apex = { p: [-207, 0, 0], t: uv(RC.x + 32, RC.y + 32) };
  for (let k = 0; k < N; k++) {
    const a = colAngle(k + 0.5);
    b.tri(rim(k), rim(k + 1), apex, [-0.3, -Math.sin(a), -Math.cos(a)]);
  }
}

// Tube vertices still on the true cylinder keep its normal, so the dent's shading stays inside the dent.
function trueRound(g) {
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (x > -71 && x < 152 && Math.abs(Math.hypot(y, z) - 12.5) < 0.01) n.setXYZ(i, 0, y / 12.5, z / 12.5);
  }
}

// ---------------------------------------------------------------- paint

function hash(x, y, z) {
  let h = (x | 0) * 374761393 + (y | 0) * 668265263 + (z | 0) * 1440662683;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  const q = (dz) => l(l(hash(xi, yi, zi + dz), hash(xi + 1, yi, zi + dz), u),
    l(hash(xi, yi + 1, zi + dz), hash(xi + 1, yi + 1, zi + dz), u), v);
  return l(q(0), q(1), w);
}
const fbm = (x, y, z, s) =>
  0.55 * noise(x / s, y / s, z / s) + 0.3 * noise(x / s * 2.3 + 7, y / s * 2.3, z / s * 2.3) +
  0.15 * noise(x / s * 5.1, y / s * 5.1 + 3, z / s * 5.1);
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];
const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];

const STEEL = hex(0x66645f), GRIPC = hex(0x3f3d39), GREASE = hex(0x1a1713);
const RUST = hex(0x5f4636), RUST2 = hex(0x6b5140), PIT = hex(0x4f3b2e), OXIDE = hex(0x3c3b37);

// one soft brown film: heavy on the head and neck, thinning away down the tube with steel showing through
function rusted(c, x, y, z, weight) {
  const broad = fbm(x, y, z, 14) - 0.5;
  const mid = fbm(x + 40, y, z, 5) - 0.5;
  const fine = noise(x / 1.3, y / 1.3, z / 1.3) - 0.5;
  const a = smooth(0.12, 0.92, weight + broad * 1.0 + mid * 0.55 + fine * 0.22);
  const tone = mix(RUST, RUST2, smooth(0.25, 0.75, fbm(x, y + 20, z, 7)));
  let out = mix(c, tone, a * 0.9);
  const k = 1 + fine * 0.14 * a;
  out = [out[0] * k, out[1] * k, out[2] * k];
  if (a > 0.6 && noise(x * 0.9, y * 0.9, z * 0.9) > 0.76) out = mix(out, PIT, 0.35);
  return out;
}

function grain(c, px, py, x, y, z) {
  const g = (noise(px / 1.6, py / 1.6, 3) - 0.5) * 0.11 + (noise(px / 3, py / 3, 9) - 0.5) * 0.05;
  const slow = (fbm(x, y, z, 26) - 0.5) * 0.17;
  const k = 1 + g + slow;
  return [c[0] * k, c[1] * k, c[2] * k];
}

function paintTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#77746d";
  ctx.fillRect(0, 0, SIZE, SIZE);
  const img = ctx.getImageData(0, 0, SIZE, SIZE);
  const region = (x0, y0, w, h, fn) => {
    for (let py = Math.max(0, y0 | 0); py < Math.min(SIZE, y0 + h); py++) {
      for (let px = Math.max(0, x0 | 0); px < Math.min(SIZE, x0 + w); px++) {
        const c = fn(px + 0.5, py + 0.5);
        const i = (py * SIZE + px) * 4;
        img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2];
      }
    }
  };
  const angOf = (R, py) => 270 * DEG + (1 - (py - R.y) / R.h) * TAU;

  // grip strip
  region(0, 0, SIZE, 242, (px, py) => {
    const s = Math.max(0, Math.min(S_END, S_END - (px - RG.x) / RG.k));
    let i = 0;
    while (i < GRIP.length - 2 && GRIP_S[i + 1] < s) i++;
    const t = (s - GRIP_S[i]) / (GRIP_S[i + 1] - GRIP_S[i]);
    const x = GRIP[i][0] + (GRIP[i + 1][0] - GRIP[i][0]) * t;
    const r = GRIP[i][1] + (GRIP[i + 1][1] - GRIP[i][1]) * t;
    const a = angOf(RG, py), y = r * Math.sin(a), z = r * Math.cos(a);
    let c = STEEL;
    const knurl = i >= 3 && i <= 4 && x < -103 && x > -210;
    if (i >= 3 && i <= 4) {
      c = GRIPC;
      if (knurl) {
        // diamond knurl, raised points catching a little light, grooves packed with grease
        const arc = (py - RG.y) / RG.h * TAU * 18 ;
        const along = x;
        const P = 4.2;
        const d1 = ((along + arc) / P % 1 + 1) % 1, d2 = ((along - arc) / P % 1 + 1) % 1;
        const h1 = 1 - Math.abs(d1 - 0.5) * 2, h2 = 1 - Math.abs(d2 - 0.5) * 2;
        const h = Math.min(h1, h2);
        const packed = smooth(0.15, 0.95, 1 - Math.abs(x + 152) / 58 + (fbm(x * 0.7, y, z, 14) - 0.5) * 0.7);
        const point = smooth(0.25, 0.7, h);
        const face = (d1 > 0.5 ? 1 : -1) * 0.5 + (d2 > 0.5 ? 1 : -1) * 0.5;
        const top = mix(hex(0x626059), hex(0x46433c), packed);
        const groove = mix(hex(0x302f2b), GREASE, packed);
        c = mix(groove, top, point);
        c = c.map((v) => v * (1 + face * 0.14 * (1 - packed * 0.5)));
        c = mix(c, GREASE, packed * 0.25);
      }
    }
    if (i === 6 || i === 7) {
      // bare threads where the cap screwed on
      const th = Math.sin((x / 2.6) * TAU);
      c = (x < -220 && x > -233) ? c.map((v) => v * (1 + th * 0.15)) : c;
      c = mix(c, GREASE, smooth(-222, -216, x) * 0.6);
      if (i === 7) c = mix(STEEL, hex(0x807d76), 0.55);      // thin pale broken-in rim
    }
    return grain(c, px, py, x, y, z);
  });

  // neck and tube strip
  region(0, RT.y - 2, SIZE, RT.h + 4, (px, py) => {
    const x = (px - RT.x) / RT.k - 70;
    const a = angOf(RT, py), y = 12.5 * Math.sin(a), z = 12.5 * Math.cos(a);
    let c = STEEL;
    // dent: only a soft shade in the hollow
    const da = Math.atan2(Math.sin(a - 54 * DEG), Math.cos(a - 54 * DEG)) / DEG;
    const e = Math.hypot((x - 40) / 32, da / 54) + (fbm(x, y, z, 8) - 0.5) * 0.14;
    c = mix(c, hex(0x46443f), (1 - smooth(0.2, 1.1, e)) * 0.55);
    // weight: climbs towards the head, a ragged front on the tube
    let w = smooth(80, 190, x) * 0.82;
    w += (1 - smooth(0, 9, Math.abs(x - 196))) * 0.2;
    c = grain(c, px, py, x, y, z);
    return rusted(c, x, y, z, w);
  });

  // head faces
  const face = (R, top) => region(R.cx - 64, R.cy - 64, 128, 128, (px, py) => {
    const lx = (px - R.cx) / HK, z = (py - R.cy) / HK, x = HEAD_X + lx, y = top ? HEAD_H : -HEAD_H;
    const r = Math.hypot(lx, z);
    let c = STEEL;
    if (top) {
      // round cover plate: soft groove with a lit lip
      c = mix(c, hex(0x716e67), (1 - smooth(14.5, 15.5, r)) * 0.6);
      c = mix(c, hex(0x3f3b35), 1 - smooth(0.3, 1.3, Math.abs(r - 16)));
      c = mix(c, hex(0x84817a), (1 - smooth(0.2, 1.0, Math.abs(r - 14.6))) * 0.55);
    }
    c = grain(c, px, py, x, y, z);
    let w = 0.4 + smooth(8, 22, r) * 0.25 + smooth(8, -20, lx) * 0.25;
    if (top) {
      const stub = Math.hypot(x - 217, z);
      w += (1 - smooth(7, 15, stub)) * 0.12;
    }
    c = rusted(c, x, y, z, w);
    if (top) {
      // two cover screws, rubbed
      for (const [sx, sz] of [[215, -12], [215, 12]]) {
        const d = Math.hypot(x - sx, z - sz);
        c = mix(c, hex(0x35302b), 1 - smooth(2.2, 3.1, d));
        c = mix(c, hex(0x77736b), 1 - smooth(1.2, 2.0, d));
        if (d < 2 && Math.abs((x - sx) - (z - sz)) < 0.55) c = hex(0x3d3a35);
      }
    }
    return c;
  });
  face(HTOP, true);
  face(HBOT, false);

  region(RW.x - 2, RW.y - 2, RW.w + 2, RW.h + 2, (px, py) => {
    const a = (px - RW.x) / RW.w * TAU + TAU / 32;
    const x = HEAD_X + HEAD_R * Math.cos(a), z = HEAD_R * Math.sin(a);
    const y = HEAD_H - (py - RW.y) / RW.h * 2 * HEAD_H;
    let c = grain(STEEL, px, py, x, y, z);
    let w = 0.62 + smooth(3, 11, Math.abs(y)) * 0.1 + smooth(8, -20, x - HEAD_X) * 0.14;
    c = rusted(c, x, y, z, w);
    // bevel edge rubbed paler
    const lip = 1 - smooth(0.3, 1.6, Math.abs(y - (HEAD_H - 2.6)));
    c = mix(c, hex(0x7a776f), lip * smooth(0.35, 0.65, fbm(x, y, z, 7)) * 0.6);
    return c;
  });

  region(RS.x, RS.y, RS.s, RS.s, (px, py) => {
    const u = (px - RS.x) / RS.s, v = (py - RS.y) / RS.s;
    const x = 200 + u * 30, y = v * 20, z = 0;
    let c = grain(hex(0x6e6b65), px, py, x, y, z);
    c = rusted(c, x, y, z, smooth(0.45, 1.0, v) * 0.75);
    // detent ball
    const d = Math.hypot(px - RS.x - 32, py - RS.y - 30);
    c = mix(c, hex(0x35322d), 1 - smooth(7, 9.5, d));
    c = mix(c, hex(0x87847d), 1 - smooth(3, 6, Math.hypot(px - RS.x - 31, py - RS.y - 29)));
    return c;
  });

  region(RL.x, RL.y, RL.s, RL.s, (px, py) => {
    const x = 195 + (px - RL.x) * 0.3, z = (py - RL.y - 32) * 0.3;
    let c = grain(OXIDE, px, py, x, 15, z);
    // grip ridges across the tab
    const lx = (px - RL.x - 6) / 3.3;
    if (lx > 6.5 && lx < 13.5) c = c.map((v) => v * (1 + Math.sin(lx / 2.4 * TAU) * 0.3));
    c = mix(c, hex(0x6e6b65), (1 - smooth(2, 4.5, Math.hypot(lx - 1.5, (py - RL.y - 32) / 3.3))) * 0.8);
    return c;
  });

  region(RC.x, RC.y, RC.s, RC.s, (px, py) => {
    const d = Math.hypot(px - RC.x - 32, py - RC.y - 32) / 30;
    const c = mix(hex(0x211e1a), hex(0x55504a), smooth(0.25, 1.0, d));
    return grain(c, px, py, px, py, 0);
  });

  ctx.putImageData(img, 0, 0);

  // ---- printed and stamped marks
  const gx = (x) => {                      // grip strip pixel for a given x on the collar
    const s = GRIP_S[1] + (GRIP[1][0] - x);
    return RG.x + (S_END - s) * RG.k;
  };
  const gy = (deg) => vAng(RG, (deg < 270 ? deg + 360 : deg) * DEG);
  const ink = "rgba(30,27,23,0.92)";
  ctx.fillStyle = ink;
  // ring of graduations round the tube end of the collar
  for (let i = 0; i < 40; i++) {
    const py = RG.y + (i + 0.5) / 40 * RG.h;
    const long = i % 5 === 0;
    ctx.fillRect(gx(long ? -81 : -77.5), py - 1.1, gx(-73.6) - gx(long ? -81 : -77.5), 2.2);
  }
  ctx.fillRect(gx(-83), RG.y, 1.6, RG.h);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  // the collar is stretched round the strip differently to along it, so letters are squeezed to true shape
  const around = RG.h / (TAU * 15.6);      // px per mm round the collar
  const word = (text, x, deg, mm) => {
    ctx.save();
    ctx.translate(gx(x), gy(deg));
    ctx.scale(RG.k / around, 1);
    ctx.font = `bold ${Math.round(mm * around * 1.35)}px Arial, sans-serif`;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  };
  [["80", 72], ["100", 112], ["120", 152], ["60", 32], ["40", 352], ["140", 192], ["160", 232], ["180", 272], ["200", 312]]
    .forEach(([t, d]) => word(t, -90, d, 7));

  // stamped on the tube, between dent and neck
  const tAround = RT.h / (TAU * 12.5);
  const stamp = (text, x, deg, mm, colour, dx, dy) => {
    ctx.save();
    ctx.translate(RT.x + (x + 70) * RT.k + dx, vAng(RT, (deg + 360) * DEG) + dy);
    ctx.scale(RT.k / tAround, 1);
    ctx.font = `bold ${(mm * tAround * 1.35).toFixed(1)}px Arial, sans-serif`;
    ctx.fillStyle = colour;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  };
  stamp("40-200 Nm", -28, 68, 7.5, "rgba(150,146,136,0.4)", 0.8, 1);
  stamp("40-200 Nm", -28, 68, 7.5, "rgba(38,34,29,0.85)", 0, 0);

  // pivot pin of the click mechanism, on the neck flat
  const pin = (x, deg) => {
    const px = RT.x + (x + 70) * RT.k, py = vAng(RT, (deg + 360) * DEG);
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(RT.k / tAround, 1);
    const R = 4.6 * tAround;
    ctx.fillStyle = "rgba(40,30,24,0.9)";
    ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill();
    ctx.fillStyle = "rgba(108,102,92,0.85)";
    ctx.beginPath(); ctx.arc(-0.4, -0.5, R * 0.66, 0, TAU); ctx.fill();
    ctx.fillStyle = "rgba(48,40,32,0.9)";
    ctx.beginPath(); ctx.arc(0, 0, R * 0.25, 0, TAU); ctx.fill();
    ctx.restore();
  };
  pin(166, 90);

  // wear the marks a little, leaving them readable
  for (let i = 0; i < 700; i++) {
    const inGrip = i < 420;
    const px = inGrip ? gx(-97) + hash(i, 1, 2) * (gx(-73) - gx(-97)) : RT.x + (20 + hash(i, 3, 4) * 70) * RT.k;
    const py = inGrip ? RG.y + hash(i, 5, 6) * RG.h : vAng(RT, (430 + hash(i, 7, 8) * 32) * DEG);
    ctx.fillStyle = "rgba(105,102,96,0.22)";
    ctx.beginPath(); ctx.arc(px, py, 1 + hash(i, 9, 1) * 2.2, 0, TAU); ctx.fill();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

// ---------------------------------------------------------------- assembly

export default function make() {
  const material = new THREE.MeshStandardMaterial({ map: paintTexture(), roughness: 0.72, metalness: 0.3 });
  const parts = [["wrench", buildBody], ["handle", buildHandle], ["lever", buildLever]].map(([name, fn]) => {
    const b = Builder();
    fn(b);
    const geometry = b.geometry();
    if (name === "wrench") trueRound(geometry);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    return mesh;
  });

  // Settle: the grip swell and the head's underside both touch the ground.
  const lowest = (mesh, tilt) => {
    const p = mesh.geometry.attributes.position, s = Math.sin(tilt), c = Math.cos(tilt);
    let m = Infinity;
    for (let i = 0; i < p.count; i++) m = Math.min(m, p.getX(i) * s + p.getY(i) * c);
    return m;
  };
  let lo = -0.1, hi = 0.1;
  for (let i = 0; i < 40; i++) {
    const t = (lo + hi) / 2;
    if (lowest(parts[0], t) > lowest(parts[1], t)) hi = t; else lo = t;
  }
  const settle = new THREE.Matrix4().makeRotationZ(lo);
  const turn = new THREE.Matrix4().makeRotationY(-15 * DEG);
  const m = turn.multiply(settle).premultiply(new THREE.Matrix4().makeScale(0.001, 0.001, 0.001));
  const box = new THREE.Box3();
  for (const mesh of parts) {
    mesh.geometry.applyMatrix4(m);
    mesh.geometry.computeBoundingBox();
    box.union(mesh.geometry.boundingBox);
  }
  const mid = box.getCenter(new THREE.Vector3());
  const group = new THREE.Group();
  group.name = "torque wrench";
  for (const mesh of parts) {
    mesh.geometry.translate(-mid.x, -box.min.y, -mid.z);
    mesh.geometry.computeBoundingBox();
    mesh.geometry.computeBoundingSphere();
    group.add(mesh);
  }
  return group;
}
