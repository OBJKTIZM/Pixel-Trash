import * as THREE from "three";

// Old stacking ring toy. Built in millimetres, returned in metres.
const TEX = 512;
const UP = new THREE.Vector3(0, 1, 0);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];

function hash(x, y, z) {
  let h = (x * 374761393 + y * 668265263 + z * 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(p, size) {
  const x = p.x / size, y = p.y / size, z = p.z / size;
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const fx = f(x - ix), fy = f(y - iy), fz = f(z - iz);
  const l = (a, b, t) => a + (b - a) * t;
  const c = (dx, dy, dz) => hash(ix + dx, iy + dy, iz + dz);
  return l(l(l(c(0, 0, 0), c(1, 0, 0), fx), l(c(0, 1, 0), c(1, 1, 0), fx), fy),
           l(l(c(0, 0, 1), c(1, 0, 1), fx), l(c(0, 1, 1), c(1, 1, 1), fx), fy), fz);
}

// Ring: outer radius, half height, centre height, lean of its own (deg, towards azimuth), shift
function ringSpec(out, a, y, tiltDeg, az, sx, sz) {
  const t = THREE.MathUtils.degToRad(tiltDeg), d = THREE.MathUtils.degToRad(az);
  const n = V(Math.sin(t) * Math.sin(d), Math.cos(t), Math.sin(t) * Math.cos(d));
  const m = new THREE.Matrix4().compose(V(sx, y, sz), new THREE.Quaternion().setFromUnitVectors(UP, n), V(1, 1, 1));
  return { c: out - a, a, m, inv: m.clone().invert() };
}

const BASE = [[0, 0], [54, 4.6], [75, 20], [71.5, 31.5], [12, 39]];
const BALL = { r: 24, c: V(1, 182.5, -0.5) };

const RINGS = [
  ringSpec(66, 18.5, 50.5, 2.5, 300, -1.5, 1),
  ringSpec(58, 17, 83, 4, 110, 2.5, -1),
  ringSpec(50.5, 15.5, 112.5, 3, 250, -2.5, 1.5),
  // the cracked one: sprung a little wider and slipped down to the front right
  ringSpec(44.5, 13.8, 143.5, 23, 62, 7, 3),
];

// colours: full (in the creases, shaded side) and sun-paled
const COL = {
  ring0: [hex(0x80443c), hex(0x8e625a)],
  ring1: [hex(0x977f50), hex(0xa99a76)],
  ring2: [hex(0x66755f), hex(0x879080)],
  ring3: [hex(0x586b7e), hex(0x7c8994)],
  cream: [hex(0xaca28c), hex(0xbdb6a3)],
};
const DIRT = hex(0x544a3e);
const SUN = V(-0.8, 0.42, 0.42).normalize();

// Chewed on one side of the ball: three shallow, long, overlapping tooth dents.
const BITE = V(0.6, 0.55, 0.58).normalize();
const EAST = V(0, 0, 0).crossVectors(UP, BITE).normalize();
const NORTH = V(0, 0, 0).crossVectors(BITE, EAST).normalize();
// x, y in mm from the middle of the bite, radius, depth, stretch, turn (radians)
const CHEW = [
  [-3.6, 3.8, 4.4, 1.6, 2.0, 0.65], [0.6, 0.0, 5.0, 1.9, 2.0, 0.55], [4.4, -4.2, 4.0, 1.4, 2.0, 0.45],
].map(([x, y, r, d, stretch, turn]) => {
  const dir = BITE.clone().multiplyScalar(BALL.r).addScaledVector(EAST, x).addScaledVector(NORTH, y).normalize();
  const along = EAST.clone().multiplyScalar(Math.cos(turn)).addScaledVector(NORTH, Math.sin(turn));
  along.addScaledVector(dir, -along.dot(dir)).normalize();
  return { dir, along, across: V(0, 0, 0).crossVectors(dir, along), r, d, stretch };
});

function chewHeight(dir) {
  let h = 0;
  for (const c of CHEW) {
    if (dir.dot(c.dir) < 0.5) continue;
    const d = Math.hypot(dir.dot(c.along) / c.stretch, dir.dot(c.across)) * BALL.r;
    if (d < c.r) { const k = 1 - (d / c.r) ** 2; h = Math.min(h, -c.d * k ** 1.5); }
  }
  return h;
}

// ---------- distances, for dirt in the gaps ----------
const tmp = V(0, 0, 0);
function ringDist(i, p) {
  const R = RINGS[i];
  tmp.copy(p).applyMatrix4(R.inv);
  const q = Math.max(Math.hypot(tmp.x, tmp.z) - R.c, -0.25 * R.a);
  return Math.hypot(q, tmp.y) - R.a;
}
function baseDist(p) {
  const r = Math.hypot(p.x, p.z);
  let best = 1e9;
  const pts = [...BASE.slice(2), [0, 39.5]];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    const t = clamp(((r - ax) * (bx - ax) + (p.y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2));
    best = Math.min(best, Math.hypot(r - ax - (bx - ax) * t, p.y - ay - (by - ay) * t));
  }
  return best;
}

function surface(colKey, p, n, gapDist, reach = 15) {
  const [full, pale] = COL[colKey];
  const g = smooth(reach, 1.5, gapDist + (noise(p, 10) - 0.5) * 1.6);
  // sun from one side, a little from above
  let fade = smooth(-0.25, 0.95, n.dot(SUN)) + 0.22 * smooth(0.4, 1, n.y);
  fade = clamp(fade + (noise(p, 21) - 0.5) * 0.3) * (1 - 0.75 * g);
  let c = mix(full, pale, fade);
  // slow unevenness and fine grain
  const k = 1 + (noise(p, 17) - 0.5) * 0.11 + (noise(p, 7) - 0.5) * 0.05 + (noise(p, 1.3) - 0.5) * 0.09;
  c = [c[0] * k, c[1] * k, c[2] * k];
  // grime gathered where parts meet, ragged and soft
  if (g > 0) {
    c = mix(c, DIRT, 0.74 * Math.pow(g, 1.4) * (0.93 + 0.14 * noise(p, 9)));
  }
  return c;
}

// ---------- texture ----------
function canvas() {
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  return c;
}

// ---------- geometry ----------
// rows: [{n: vertex count round (1 = pole), at(theta) -> Vector3}] from bottom to top
function strip(rows, rect, sweep, caps) {
  const pos = [], uv = [], key = [];
  const N = Math.max(...rows.map((r) => r.n));
  const len = [0];
  for (let i = 1; i < rows.length; i++) len.push(len[i - 1] + rows[i].at(sweep.from + 0.3).distanceTo(rows[i - 1].at(sweep.from + 0.3)));
  const total = len[len.length - 1];
  const closed = sweep.closed;
  const vert = (ri, j) => {
    const row = rows[ri];
    const f = row.n === 1 ? 0.5 : j / row.n;
    const p = row.at(sweep.from + (sweep.to - sweep.from) * f);
    const u = (rect.x + f * rect.w) / TEX;
    const v = 1 - (rect.y + rect.h - (len[ri] / total) * rect.h) / TEX;
    const jj = row.n === 1 ? 0 : closed ? j % row.n : j;
    return { p, uv: [u, v], k: `${ri % (caps?.loop || 1e6)}:${jj}` };
  };
  const tri = (a, b, c) => { for (const q of [a, b, c]) { pos.push(q.p); uv.push(...q.uv); key.push(q.k); } };
  for (let i = 0; i < rows.length - 1; i++) {
    const lo = rows[i].n, hi = rows[i + 1].n;
    if (lo === 1) for (let j = 0; j < hi; j++) tri({ ...vert(i, 0), uv: [(rect.x + (j + 0.5) / hi * rect.w) / TEX, 1 - (rect.y + rect.h) / TEX] }, vert(i + 1, j + 1), vert(i + 1, j));
    else if (hi === 1) for (let j = 0; j < lo; j++) tri(vert(i, j), vert(i, j + 1), { ...vert(i + 1, 0), uv: [(rect.x + (j + 0.5) / lo * rect.w) / TEX, 1 - rect.y / TEX] });
    else if (lo === hi) for (let j = 0; j < lo; j++) {
      const a = vert(i, j), b = vert(i, j + 1), c = vert(i + 1, j + 1), d = vert(i + 1, j);
      tri(a, b, c); tri(a, c, d);
    } else if (hi === lo * 2) for (let j = 0; j < lo; j++) {
      const a0 = vert(i, j), a1 = vert(i, j + 1), b0 = vert(i + 1, 2 * j), b1 = vert(i + 1, 2 * j + 1), b2 = vert(i + 1, 2 * j + 2);
      tri(a0, b1, b0); tri(a0, a1, b1); tri(a1, b2, b1);
    } else if (lo === hi * 2) for (let j = 0; j < hi; j++) {
      const b0 = vert(i, 2 * j), b1 = vert(i, 2 * j + 1), b2 = vert(i, 2 * j + 2), a0 = vert(i + 1, j), a1 = vert(i + 1, j + 1);
      tri(b0, b1, a0); tri(a0, b1, a1); tri(b1, b2, a1);
    }
    else throw new Error("row counts " + lo + " " + hi + " " + N);
  }
  return { pos, uv, key };
}

function geometry(parts) {
  const pos = [], nor = [], uv = [];
  for (const part of parts) {
    const sum = new Map();
    const fn = [];
    for (let i = 0; i < part.pos.length; i += 3) {
      const t = [part.pos[i], part.pos[i + 1], part.pos[i + 2]];
      for (let v = 0; v < 3; v++) {
        const e1 = t[(v + 1) % 3].clone().sub(t[v]), e2 = t[(v + 2) % 3].clone().sub(t[v]);
        const n = e1.clone().cross(e2);
        if (n.lengthSq() < 1e-9) continue;
        n.normalize().multiplyScalar(e1.angleTo(e2));
        const k = part.key[i + v];
        if (!sum.has(k)) sum.set(k, V(0, 0, 0));
        sum.get(k).add(n);
      }
      fn.push(t);
    }
    part.pos.forEach((p, i) => {
      pos.push(p.x, p.y, p.z);
      const n = sum.get(part.key[i]).clone().normalize();
      nor.push(n.x, n.y, n.z);
    });
    uv.push(...part.uv);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

export default function make() {
  const map = canvas(), nmap = canvas();
  const ctx = map.getContext("2d"), nctx = nmap.getContext("2d");
  const img = ctx.createImageData(TEX, TEX), nimg = nctx.createImageData(TEX, TEX);
  for (let i = 0; i < img.data.length; i += 4) {
    img.data.set([150, 140, 125, 255], i);
    nimg.data.set([128, 128, 255, 255], i);
  }
  const put = (data, x, y, c) => {
    const i = (y * TEX + x) * 4;
    data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2];
  };
  // paint a rect from a profile: rows of points, v bottom to top
  function paintStrip(rect, rows, sweep, fn) {
    const mid = rows.map((r) => r.at(sweep.from + 0.3));
    const len = [0];
    for (let i = 1; i < mid.length; i++) len.push(len[i - 1] + mid[i].distanceTo(mid[i - 1]));
    const total = len[len.length - 1];
    for (let py = rect.y - 1; py <= rect.y + rect.h; py++) {
      for (let px = rect.x - 2; px < rect.x + rect.w + 2; px++) {
        if (py < 0 || py >= TEX || px < 0 || px >= TEX) continue;
        const f = (px + 0.5 - rect.x) / rect.w;
        const s = clamp((rect.y + rect.h - (py + 0.5)) / rect.h) * total;
        let i = 0;
        while (i < len.length - 2 && s > len[i + 1]) i++;
        const t = (s - len[i]) / (len[i + 1] - len[i] || 1);
        const th = sweep.from + (sweep.to - sweep.from) * f;
        const a = rows[i].at(th), b = rows[i + 1].at(th);
        const p = a.clone().lerp(b, t);
        const du = rows[i].at(th + 0.01).lerp(rows[i + 1].at(th + 0.01), t).sub(p);
        const n = du.lengthSq() < 1e-10 ? V(0, b.y > 100 ? 1 : -1, 0) : du.cross(b.clone().sub(a)).normalize();
        put(img.data, px, py, fn(p, n, px, py, s / total));
      }
    }
  }

  const TAU = Math.PI * 2;
  const full = { from: Math.PI, to: Math.PI + TAU, closed: true };
  const meshes = [];
  const material = new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0 });

  // ---- base ----
  const lathe = (n, r, y) => ({ n, at: (t) => V(r * Math.sin(t), y, r * Math.cos(t)) });
  const baseRows = [lathe(1, ...BASE[0]), lathe(10, ...BASE[1]), lathe(20, ...BASE[2]), lathe(20, ...BASE[3]), lathe(10, ...BASE[4])];
  const baseRect = { x: 0, y: 2, w: 512, h: 90 };
  paintStrip(baseRect, baseRows, full, (p, n) => {
    let c = surface("cream", p, n, ringDist(0, p), 13);
    // a moulded groove round the rim: dirt lying in it, a faint lip under it
    if (Math.hypot(p.x, p.z) > 70 && p.y > 18) {
      const d = p.y - 26.5;
      c = mix(c, DIRT, 0.74 * Math.exp(-(d * d) / 3.0) * (0.85 + 0.3 * noise(p, 14)));
      c = mix(c, [200, 194, 178], 0.1 * Math.exp(-((d + 2.3) ** 2) / 1.4));
    }
    return c;
  });
  meshes.push(["base", [strip(baseRows, baseRect, full)]]);

  // ---- post (only what can be seen) ----
  const post = (r, y) => ({ n: 8, at: (t) => V(r * Math.sin(t) + BALL.c.x * (y - 115) / 48, y, r * Math.cos(t) + BALL.c.z * (y - 115) / 48) });
  const postRows = [post(14, 38), post(10.8, 163)];
  const postRect = { x: 272, y: 392, w: 112, h: 60 };
  paintStrip(postRect, postRows, full, (p, n) =>
    surface("cream", p, n, Math.min(ringDist(2, p), Math.hypot(p.x - BALL.c.x, p.y - BALL.c.y, p.z - BALL.c.z) - BALL.r + 1.5), 9));
  meshes[0][1].push(strip(postRows, postRect, full));

  // ---- rings ----
  const rects = [
    { x: 0, y: 96, w: 512, h: 76 },
    { x: 0, y: 176, w: 512, h: 70 },
    { x: 0, y: 250, w: 512, h: 64 },
    { x: 0, y: 318, w: 512, h: 70 },
  ];
  const ringRow = (R, n, q, h) => ({
    n,
    at: (t) => V((R.c + q * R.a) * Math.sin(t), h * R.a, (R.c + q * R.a) * Math.cos(t)).applyMatrix4(R.m),
  });
  for (let i = 0; i < 3; i++) {
    const R = RINGS[i], N = i === 2 ? 18 : 20;
    // the hidden edges reach in past the neighbour's, so no gap shows through;
    // the third ring's top is bared by the slipped one, so it closes in to the post
    const rows = [
      ringRow(R, N / 2, 0.1, i === 0 ? -1.45 : -1.14),
      ringRow(R, N, 0.76, -0.7),
      ringRow(R, N, 1.0, 0),
      ringRow(R, N, 0.76, 0.7),
      i === 2 ? { n: N / 2, at: (t) => V(7 * Math.sin(t), 1.02 * R.a, 7 * Math.cos(t)).applyMatrix4(R.m) } : ringRow(R, N / 2, -0.45, 1.03),
    ];
    paintStrip(rects[i], rows, full, (p, n) => {
      let gap = i === 0 ? baseDist(p) : ringDist(i - 1, p);
      if (i < 2) gap = Math.min(gap, ringDist(i + 1, p));
      else gap = Math.min(gap, ringDist(3, p) + 1.5, Math.hypot(p.x, p.z) - 11.5);
      return surface("ring" + i, p, n, gap);
    });
    meshes.push(["ring_" + (i + 1), [strip(rows, rects[i], full)]]);
  }

  // ---- the cracked ring: split right through, ends sprung apart ----
  {
    const R = RINGS[3], S = 16;
    const crackAz = THREE.MathUtils.degToRad(-4), half = 0.1;
    const sweep = { from: crackAz + half, to: crackAz + TAU - half, closed: false };
    const profile = [[0.05, -1.0], [0.74, -0.71], [1.0, 0], [0.74, 0.71], [0.05, 1.0], [-0.8, 0]];
    const point = ([q, h], t) => {
      const f = clamp((t - sweep.from) / (sweep.to - sweep.from));
      const end = (f - 0.5) * 2; // -1 at one end, +1 at the other
      const c = R.c;
      return V((c + q * R.a) * Math.sin(t), h * R.a + 1.1 * end * Math.abs(end) ** 3, (c + q * R.a) * Math.cos(t)).applyMatrix4(R.m);
    };
    const rows = [5, 0, 1, 2, 3, 4, 5].map((k) => ({ n: S, at: (t) => point(profile[k], t) }));
    const gapOf = (p) => ringDist(2, p);
    paintStrip(rects[3], rows, sweep, (p, n, px, py) => {
      let c = surface("ring3", p, n, gapOf(p));
      // a hairline running on from the split, thinning to nothing
      const f = (px + 0.5) / 512;
      const at = 0.62 + (noise(p, 5) - 0.5) * 0.035;
      const v = (rects[3].y + rects[3].h - py - 0.5) / rects[3].h;
      if (f < 0.1) {
        const w = 1.3 * (1 - f / 0.1);
        const d = Math.abs(v - at + f * 1.1) * rects[3].h * 0.8;
        c = mix(c, hex(0x222a31), 0.8 * clamp(w + 0.4 - d) * (1 - f / 0.11));
        c = mix(c, hex(0x8d9aa4), 0.2 * clamp(w - Math.abs(d - w - 1.0)));
      }
      return c;
    });
    const parts = [strip(rows, rects[3], sweep, { loop: 6 })];

    // broken ends: the 2.5 mm wall, dim and dusty inside
    const flat = profile.map(([q, h]) => [q * R.a, h * R.a]);
    const edgeDist = (x, y) => Math.min(...flat.map(([ax, ay], k) => {
      const [bx, by] = flat[(k + 1) % flat.length];
      const t = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2));
      return Math.hypot(x - ax - (bx - ax) * t, y - ay - (by - ay) * t);
    }));
    const cap = { x: 392, y: 396, s: 60 };
    const scale = cap.s / (R.a * 2.2);
    for (let py = 0; py < cap.s; py++) for (let px = 0; px < cap.s; px++) {
      const x = (px + 0.5 - cap.s / 2) / scale, y = (cap.s / 2 - py - 0.5) / scale;
      const d = edgeDist(x, y);
      const p = V(x, y, 3);
      const wall = mix(hex(0x66798b), hex(0x76858f), noise(p, 2));
      const inside = mix(hex(0x262d34), hex(0x494b4b), clamp((-y / R.a) * 0.6 + 0.3 + (noise(p, 4) - 0.5) * 0.7));
      put(img.data, cap.x + px, cap.y + py, mix(wall, inside, smooth(2.1, 2.9, d)));
    }
    for (const [t, order] of [[sweep.from, [0, 1, 2, 3, 4, 5]], [sweep.to, [5, 4, 3, 2, 1, 0]]]) {
      const pts = order.map((k) => ({
        p: point(profile[k], t),
        uv: [(cap.x + cap.s / 2 + flat[k][0] * scale) / TEX, 1 - (cap.y + cap.s / 2 - flat[k][1] * scale) / TEX],
      }));
      const part = { pos: [], uv: [], key: [] };
      for (let j = 1; j < 5; j++) for (const q of [pts[0], pts[j], pts[j + 1]]) {
        part.pos.push(q.p); part.uv.push(...q.uv); part.key.push("cap");
      }
      parts.push(part);
    }
    meshes.push(["ring_4", parts]);
  }

  // ---- ball ----
  {
    const rect = { x: 2, y: 392, w: 262, h: 118 };
    const dirAt = (deg, t) => {
      const a = THREE.MathUtils.degToRad(deg);
      return V(Math.sin(a) * Math.sin(t), Math.cos(a), Math.sin(a) * Math.cos(t));
    };
    const row = (n, deg, dent) => ({
      n,
      at: (t) => {
        const d = dirAt(deg, t);
        return d.clone().multiplyScalar(BALL.r + (dent ? chewHeight(d) * 1.3 : 0)).add(BALL.c);
      },
    });
    const degs = [[8, 150], [16, 118], [16, 91], [16, 68], [16, 45], [8, 22], [1, 0]];
    const rows = degs.map(([n, d]) => row(n, d, true));
    const round = degs.map(([n, d]) => row(n, d, false));
    const sweep0 = full.from;
    paintStrip(rect, round, full, (p, n, px, py) => {
      const dir = p.clone().sub(BALL.c).normalize();
      let c = surface("cream", p, dir, ringDist(3, p) + 3, 9);
      const h = chewHeight(dir);
      if (h < 0) {
        const depth = clamp(-h / 1.8);
        const above = chewHeight(dir.clone().add(V(0, 0.1, 0)).normalize());
        const lip = above - h; // positive under the upper wall, negative on the lower one
        c = mix(c, hex(0x6f6757), 0.4 * depth + clamp(lip * 0.2, 0, 0.16));
        c = mix(c, hex(0xcbc6b5), clamp(-lip * 0.14, 0, 0.1));
      }
      // slopes for the normal map
      const deg = 150 * (1 - clamp((rect.y + rect.h - py - 0.5) / rect.h));
      const th = sweep0 + (px + 0.5 - rect.x) / rect.w * TAU;
      const e = 1.0 / BALL.r;
      const east = V(Math.cos(th), 0, -Math.sin(th));
      const d0 = dirAt(deg, th);
      const north = d0.clone().cross(east).normalize();
      const hAt = (v, k) => chewHeight(d0.clone().addScaledVector(v, k * e).normalize());
      const sx = (hAt(east, 1) - hAt(east, -1)) / 2, sy = (hAt(north, 1) - hAt(north, -1)) / 2;
      const nn = V(-sx * 0.9, -sy * 0.9, 1).normalize();
      put(nimg.data, px, py, [nn.x * 127 + 128, nn.y * 127 + 128, nn.z * 127 + 128]);
      return c;
    });
    meshes.push(["ball", [strip(rows, rect, full)]]);
  }

  ctx.putImageData(img, 0, 0);
  nctx.putImageData(nimg, 0, 0);
  const tex = new THREE.CanvasTexture(map);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  material.map = tex;
  material.normalMap = new THREE.CanvasTexture(nmap);

  // lean on the rocking base, then set it down
  const lean = new THREE.Matrix4().makeRotationZ(THREE.MathUtils.degToRad(-6.5));
  const group = new THREE.Group();
  group.name = "stacking_ring_toy";
  const geos = meshes.map(([name, parts]) => [name, geometry(parts).applyMatrix4(lean)]);
  const box = new THREE.Box3();
  for (const [, g] of geos) { g.computeBoundingBox(); box.union(g.boundingBox); }
  const c = box.getCenter(V(0, 0, 0));
  for (const [name, g] of geos) {
    g.translate(-c.x, -box.min.y, -c.z);
    g.scale(0.001, 0.001, 0.001);
    g.computeBoundingBox();
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, material);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
