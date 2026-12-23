// Rock pile: nine field stones on a painted core of smaller ones.
// Every stone is a convex hull; all paint is worked out in 3D and baked into one atlas,
// so nothing stretches and no seam shows.
import * as THREE from "three";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp01 = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);
const smooth = (a, b, t) => {
  t = clamp01((t - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- value noise ----
function hash(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  let fx = x - ix, fy = y - iy, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  fz = fz * fz * (3 - 2 * fz);
  const L = (a, b, t) => a + (b - a) * t;
  return L(
    L(L(hash(ix, iy, iz), hash(ix + 1, iy, iz), fx), L(hash(ix, iy + 1, iz), hash(ix + 1, iy + 1, iz), fx), fy),
    L(L(hash(ix, iy, iz + 1), hash(ix + 1, iy, iz + 1), fx), L(hash(ix, iy + 1, iz + 1), hash(ix + 1, iy + 1, iz + 1), fx), fy),
    fz
  );
}

// ---- stone shapes ----
// evenly spread directions, pushed apart so no sliver triangles
function directions(n, rand) {
  const d = [];
  const turn = rand() * 6.28;
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.39996 + turn;
    d.push(V(Math.cos(a) * r + (rand() - 0.5) * 0.25, y + (rand() - 0.5) * 0.25, Math.sin(a) * r + (rand() - 0.5) * 0.25).normalize());
  }
  for (let it = 0; it < 6; it++) {
    for (let i = 0; i < n; i++) {
      const push = V();
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        const v = d[i].clone().sub(d[j]);
        push.addScaledVector(v, 1 / Math.pow(v.lengthSq() + 0.02, 2));
      }
      d[i].addScaledVector(push, 0.12 / n / n).normalize();
    }
  }
  return d;
}

// a rounded, lumpy, blocky-to-egg shape of full size w h l
function shape(w, h, l, p, lump, rand) {
  const bumps = [];
  for (let i = 0; i < 4; i++) {
    bumps.push([V(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize(), (i % 2 ? -1 : 1) * lump * (0.6 + rand() * 0.6)]);
  }
  return (d) => {
    let r = Math.pow(
      Math.pow(Math.abs(d.x) / (w / 2), p) + Math.pow(Math.abs(d.y) / (h / 2), p) + Math.pow(Math.abs(d.z) / (l / 2), p),
      -1 / p
    );
    let k = 1;
    for (const [b, a] of bumps) k += a * Math.pow(Math.max(0, d.dot(b)), 2);
    return d.clone().multiplyScalar(r * k);
  };
}

// convex hull; points lying in one plane make one polygon, fanned with no centre point
function hull(pts) {
  const faces = [];
  const seen = new Set();
  const n = pts.length;
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++)
      for (let k = j + 1; k < n; k++) {
        const nr = pts[j].clone().sub(pts[i]).cross(pts[k].clone().sub(pts[i]));
        if (nr.lengthSq() < 1e-12) continue;
        nr.normalize();
        let d = nr.dot(pts[i]);
        let above = false, below = false;
        const on = [];
        for (let m = 0; m < n; m++) {
          const s = nr.dot(pts[m]) - d;
          if (s > 2e-4) above = true;
          else if (s < -2e-4) below = true;
          else on.push(m);
          if (above && below) break;
        }
        if (above && below) continue;
        if (above) {
          nr.negate();
          d = -d;
        }
        const key = on.join(",");
        if (seen.has(key)) continue;
        seen.add(key);
        faces.push({ n: nr, d, on });
      }
  const tris = [];
  for (const f of faces) {
    const c = V();
    f.on.forEach((m) => c.add(pts[m]));
    c.divideScalar(f.on.length);
    const u = pts[f.on[0]].clone().sub(c).normalize();
    const v = f.n.clone().cross(u);
    // only the corners of the flat face: 2D hull in (u, v)
    const q2 = f.on.map((m) => {
      const q = pts[m].clone().sub(c);
      return { m, x: q.dot(u), y: q.dot(v) };
    });
    q2.sort((a, b) => a.x - b.x || a.y - b.y);
    const turn = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
    const half = (list) => {
      const h = [];
      for (const q of list) {
        while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], q) <= 2e-6) h.pop();
        h.push(q);
      }
      h.pop();
      return h;
    };
    const ring = [...half(q2), ...half([...q2].reverse())].map((q) => q.m);
    for (let i = 1; i + 1 < ring.length; i++) tris.push({ p: [pts[ring[0]], pts[ring[i]], pts[ring[i + 1]]], n: f.n });
  }
  return { tris, planes: faces };
}

const signed = (s, q) => {
  let m = -1e9;
  for (const f of s.planes) {
    const v = f.n.x * q.x + f.n.y * q.y + f.n.z * q.z - f.d;
    if (v > m) m = v;
  }
  return m;
};

function finish(pts, info) {
  const h = hull(pts);
  const c = V();
  pts.forEach((p) => c.add(p));
  c.divideScalar(pts.length);
  let R = 0;
  pts.forEach((p) => (R = Math.max(R, p.distanceTo(c))));
  const box = new THREE.Box3().setFromPoints(pts);
  return { ...info, pts, tris: h.tris, planes: h.planes, c, R, box };
}

const samples = (s) => {
  const out = [...s.pts];
  for (const t of s.tris) {
    const [a, b, c] = t.p;
    out.push(a.clone().add(b).add(c).divideScalar(3));
    out.push(a.clone().lerp(b, 0.5), b.clone().lerp(c, 0.5), c.clone().lerp(a, 0.5));
  }
  return out;
};

// ---- build the pile ----
function buildStones() {
  const stones = [];
  const rot = (yaw, tx, tz) => new THREE.Euler(tx, yaw, tz, "YXZ");

  const local = (def) => {
    const rand = rng(def.seed);
    const f = shape(def.size[0], def.size[1], def.size[2], def.p, def.lump, rand);
    const e = rot(def.yaw, def.tx || 0, def.tz || 0);
    return directions(def.n, rand).map((d) => f(d).applyEuler(e));
  };
  const place = (pts, x, y, z) => pts.map((p) => V(p.x + x, Math.max(0, p.y + y), p.z + z));

  const ground = (def) => {
    const pts = local(def);
    let low = 0;
    pts.forEach((p) => (low = Math.min(low, p.y)));
    stones.push(finish(place(pts, def.x, -low - def.sink, def.z), def));
  };

  // lower a stone until it bears on the ones below, rolling it into the nearest notch
  const drop = (def) => {
    const pts = local(def);
    let best = null;
    for (let dx = -0.04; dx <= 0.041; dx += 0.02)
      for (let dz = -0.04; dz <= 0.041; dz += 0.02) {
        let y = 0.62;
        for (; y > 0.08; y -= 0.004) {
          const moved = finish(place(pts, def.x + dx, y, def.z + dz), def);
          const m = samples(moved);
          let hit = false;
          for (const o of stones) {
            if (o.c.distanceTo(moved.c) > o.R + moved.R) continue;
            if (m.some((q) => signed(o, q) < -0.026) || samples(o).some((q) => signed(moved, q) < -0.026)) {
              hit = true;
              break;
            }
          }
          if (hit) break;
        }
        const score = y + 0.25 * Math.hypot(dx, dz);
        if (!best || score < best.score) best = { score, y, dx, dz };
      }
    stones.push(finish(place(pts, def.x + best.dx, best.y - (def.press || 0), def.z + best.dz), def));
  };

  // lower course
  ground({ name: "backLeft", seed: 11, n: 20, size: [0.38, 0.29, 0.33], p: 2.7, lump: 0.13, yaw: 0.35, tz: 0.08, x: -0.24, z: -0.21, sink: 0.045, tone: 0 });
  ground({ name: "backRight", seed: 23, n: 20, size: [0.36, 0.25, 0.29], p: 2.4, lump: 0.12, yaw: -0.5, tz: -0.1, x: 0.17, z: -0.23, sink: 0.045, tone: 1 });
  ground({ name: "frontLeft", seed: 37, n: 22, size: [0.35, 0.23, 0.29], p: 2.5, lump: 0.11, yaw: 0.55, tz: -0.06, x: -0.29, z: 0.14, sink: 0.045, tone: 0 });
  ground({ name: "right", seed: 53, n: 21, size: [0.3, 0.23, 0.36], p: 3.0, lump: 0.12, yaw: 0.25, tz: 0.12, x: 0.35, z: -0.02, sink: 0.04, tone: 0 });

  // the split stone: one half stands, the other has fallen open beside it
  {
    const rand = rng(71);
    const f = shape(0.36, 0.27, 0.3, 2.6, 0.07, rand);
    const cut = V(1, 0.1, 0).normalize();
    const u = V(0, 1, 0).addScaledVector(cut, -cut.y).normalize();
    const v = cut.clone().cross(u);
    const ring = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.25 + (rand() - 0.5) * 0.45;
      const d = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a));
      // a broken outline, not a sawn one
      ring.push(f(d).multiplyScalar([1.12, 0.98, 0.9, 1.1, 0.95, 1.06, 0.84, 1.04][i]));
    }
    const half = (side, count) => {
      const pts = ring.map((p) => p.clone());
      for (const d of directions(count * 2 + 4, rand)) {
        if (d.dot(cut) * side > 0.3 && pts.length < 8 + count) pts.push(f(d));
      }
      return pts;
    };
    // opened like a book: each fresh face turned to the front, az from +Z toward +X, el upward
    const put = (side, count, az, el, roll, x, z, sink, name) => {
      const face = cut.clone().multiplyScalar(-side);
      const flat = V(Math.sin(az), 0, Math.cos(az));
      const q = new THREE.Quaternion()
        .setFromAxisAngle(flat.clone().cross(V(0, 1, 0)).normalize(), el)
        .multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), side < 0 ? az - Math.PI / 2 : az + Math.PI / 2))
        .multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), roll));
      const turned = half(side, count).map((p) => p.clone().applyQuaternion(q));
      let low = 0;
      turned.forEach((p) => (low = Math.min(low, p.y)));
      face.applyQuaternion(q);
      // points that sink below the ground slide up within the cut plane, so the face stays flat
      const climb = V(0, 1, 0).addScaledVector(face, -face.y).divideScalar(1 - face.y * face.y);
      const lift = -low - sink;
      turned.forEach((p, i) => {
        if (i < 8 && p.y + lift < 0) p.addScaledVector(climb, -(p.y + lift));
      });
      const s = finish(place(turned, x, lift, z), { name, tone: 0.1 });
      s.split = s.planes.reduce((a, b) => (b.n.dot(face) > a.n.dot(face) ? b : a));
      s.tris.forEach((t) => (t.split = t.n === s.split.n));
      stones.push(s);
    };
    put(-1, 9, 0.42, 0.34, 0.15, -0.09, 0.23, 0.035, "splitBig");
    put(1, 7, -0.12, 0.74, -0.3, 0.128, 0.225, 0.03, "splitSmall");
  }

  // small one at the front corner
  ground({ name: "little", seed: 89, n: 14, size: [0.18, 0.15, 0.16], p: 2.4, lump: 0.12, yaw: 1.1, x: 0.29, z: 0.175, sink: 0.025, tone: 0 });

  // upper course and crown
  drop({ name: "midLeft", seed: 97, n: 20, size: [0.32, 0.22, 0.28], p: 2.6, lump: 0.12, yaw: -0.3, tz: 0.2, tx: 0.12, x: -0.22, z: -0.01, tone: 1 });
  drop({ name: "midRight", seed: 113, n: 20, size: [0.3, 0.21, 0.27], p: 2.9, lump: 0.12, yaw: 0.7, tz: -0.22, x: 0.18, z: -0.04, tone: 0 });
  drop({ name: "crown", seed: 131, n: 21, size: [0.31, 0.21, 0.26], p: 2.5, lump: 0.11, yaw: 0.15, tz: -0.1, x: -0.02, z: -0.05, press: 0.022, tone: 0 });
  return stones;
}

// ---- the closed core that fills the gaps ----
function buildCore() {
  const rand = rng(5);
  const rings = [
    { n: 9, rx: 0.365, rz: 0.265, y: 0, jy: 0 },
    { n: 7, rx: 0.31, rz: 0.23, y: 0.125, jy: 0.05 },
    { n: 4, rx: 0.17, rz: 0.13, y: 0.24, jy: 0.05 },
  ].map((r, k) => {
    const out = [];
    for (let i = 0; i < r.n; i++) {
      const a = ((i + 0.3 * k + (rand() - 0.5) * 0.4) / r.n) * Math.PI * 2;
      let s = 0.86 + rand() * 0.28 + (k === 1 ? (i % 2 ? 0.1 : -0.14) : 0);
      // held back where no stone covers its flank
      if (Math.cos(a) < -0.7) s *= 0.88;
      out.push({ a, p: V(Math.cos(a) * r.rx * s, r.y + (rand() - 0.5) * r.jy, Math.sin(a) * r.rz * s - 0.01) });
    }
    return out;
  });
  const apex = V(0.01, 0.295, -0.04);
  const tris = [];
  const tri = (a, b, c) => tris.push({ p: [a, b, c], n: b.clone().sub(a).cross(c.clone().sub(a)).normalize() });
  for (let k = 0; k < 2; k++) {
    const lo = rings[k], hi = rings[k + 1];
    let i = 0, j = 0;
    const at = (r, i) => r[i % r.length];
    const ang = (r, i) => at(r, i).a + (i >= r.length ? Math.PI * 2 : 0);
    while (i < lo.length || j < hi.length) {
      if (j >= hi.length || (i < lo.length && ang(lo, i + 1) < ang(hi, j + 1))) {
        tri(at(lo, i).p, at(hi, j).p, at(lo, i + 1).p);
        i++;
      } else {
        tri(at(lo, i).p, at(hi, j).p, at(hi, j + 1).p);
        j++;
      }
    }
  }
  const top = rings[2];
  for (let i = 0; i < top.length; i++) tri(top[i].p, apex, top[(i + 1) % top.length].p);
  const base = rings[0];
  for (let i = 1; i + 1 < base.length; i++) tri(base[0].p, base[i].p, base[i + 1].p);
  return tris;
}

// inside a closed mesh: count crossings of a slanted ray
function insideMesh(tris, q) {
  const dir = V(0.5213, 0.7071, 0.4777).normalize();
  const ray = new THREE.Ray(q, dir);
  const hit = V();
  let n = 0;
  for (const t of tris) if (ray.intersectTriangle(t.p[0], t.p[1], t.p[2], false, hit)) n++;
  return n % 2 === 1;
}

function buried(t, test) {
  const N = 14;
  const q = V();
  for (let i = 0; i <= N; i++)
    for (let j = 0; j <= N - i; j++) {
      const a = 0.01 + (i / N) * 0.97, b = 0.01 + (j / N) * 0.97;
      const c = 1 - a - b;
      q.set(0, 0, 0).addScaledVector(t.p[0], a).addScaledVector(t.p[1], b).addScaledVector(t.p[2], c);
      if (!test(q)) return false;
    }
  return true;
}

// smooth across the round parts, hard at real folds, the split face and the ground
function shade(tris, crease) {
  const cos = Math.cos((crease * Math.PI) / 180);
  const key = (p) => `${p.x.toFixed(4)},${p.y.toFixed(4)},${p.z.toFixed(4)}`;
  const at = new Map();
  for (const t of tris) {
    t.flat = t.split || t.p.every((p) => p.y < 1e-4);
    for (let i = 0; i < 3; i++) {
      const a = t.p[(i + 1) % 3].clone().sub(t.p[i]);
      const b = t.p[(i + 2) % 3].clone().sub(t.p[i]);
      const k = key(t.p[i]);
      if (!at.has(k)) at.set(k, []);
      at.get(k).push({ t, w: a.angleTo(b) });
    }
  }
  for (const t of tris) {
    t.vn = t.p.map((p) => {
      if (t.flat) return t.n.clone();
      const n = V();
      for (const e of at.get(key(p))) if (!e.t.flat && e.t.n.dot(t.n) > cos) n.addScaledVector(e.t.n, e.w);
      return n.normalize();
    });
  }
}

// ---- paint ----
const mix = (c, d, t) => {
  c[0] += (d[0] - c[0]) * t;
  c[1] += (d[1] - c[1]) * t;
  c[2] += (d[2] - c[2]) * t;
};
const scale = (c, k) => {
  c[0] *= k;
  c[1] *= k;
  c[2] *= k;
};
const GREY = [131, 122, 108];
const BROWN = [128, 105, 84];

function makePainter(stones, core) {
  // small stones lying on the core
  const rand = rng(401);
  const cobbles = [];
  const faces = core.filter((t) => t.n.y > -0.5);
  const areas = faces.map((t) => t.p[1].clone().sub(t.p[0]).cross(t.p[2].clone().sub(t.p[0])).length());
  const total = areas.reduce((a, b) => a + b, 0);
  for (let tries = 0; tries < 6000 && cobbles.length < 140; tries++) {
    let pick = rand() * total, i = 0;
    while (pick > areas[i]) pick -= areas[i++];
    const t = faces[i];
    let a = rand(), b = rand();
    if (a + b > 1) (a = 1 - a), (b = 1 - b);
    const p = t.p[0].clone().multiplyScalar(1 - a - b).addScaledVector(t.p[1], a).addScaledVector(t.p[2], b);
    const r = 0.03 + rand() * rand() * 0.045;
    if (p.y < r * 0.4) p.y = r * 0.55;
    if (cobbles.some((c) => c.p.distanceTo(p) < (c.r + r) * 0.68)) continue;
    cobbles.push({ p, r, sq: 1.2 + rand() * 0.45, tone: rand(), v: 0.74 + rand() * 0.26 });
  }

  // lichen on three tops: clusters of soft round growths
  const lichen = [];
  const down = new THREE.Ray(V(), V(0, -1, 0));
  const hit = V();
  const surface = (s, x, z) => {
    down.origin.set(x, 2, z);
    let y = null;
    for (const t of s.tris) if (down.intersectTriangle(t.p[0], t.p[1], t.p[2], false, hit) && (y === null || hit.y > y)) y = hit.y;
    return y === null ? null : V(x, y, z);
  };
  const patch = (name, ox, oz, R, seed) => {
    const s = stones.find((s) => s.name === name);
    const r = rng(seed);
    const dabs = [];
    const add = (x, z, rad) => {
      const p = surface(s, x, z);
      if (p) dabs.push({ p, r: rad });
    };
    const x = s.c.x + ox, z = s.c.z + oz;
    add(x, z, R * 0.6);
    for (let i = 0; i < 14; i++) {
      const a = r() * 6.28, d = Math.sqrt(r()) * R;
      add(x + Math.cos(a) * d * 1.2, z + Math.sin(a) * d * 0.85, R * (0.12 + r() * 0.3));
    }
    for (let i = 0; i < 7; i++) {
      const a = r() * 6.28, d = R * (1.05 + r() * 0.55);
      add(x + Math.cos(a) * d, z + Math.sin(a) * d, R * (0.07 + r() * 0.1));
    }
    lichen.push({ s, dabs });
  };
  patch("crown", -0.035, 0.015, 0.085, 3);
  patch("frontLeft", -0.03, 0.02, 0.082, 8);
  patch("right", 0.0, 0.035, 0.078, 21);

  const bed = { backLeft: V(0.3, 1, 0.15), midRight: V(-0.45, 1, 0.2), frontLeft: V(0.15, 0.6, 1) };
  for (const k in bed) bed[k].normalize();

  const occlusion = (p, n, self) => {
    let o = 0;
    const q = { x: p.x + n.x * 0.018, y: p.y + n.y * 0.018, z: p.z + n.z * 0.018 };
    for (const s of stones) {
      if (s === self) continue;
      const dx = q.x - s.c.x, dy = q.y - s.c.y, dz = q.z - s.c.z;
      if (dx * dx + dy * dy + dz * dz > (s.R + 0.06) ** 2) continue;
      const d = signed(s, q);
      o = Math.max(o, 1 - smooth(-0.01, 0.06, d));
    }
    return o;
  };

  return function paint(p, n, stone, split, out) {
    const { x, y, z } = p;
    const slow = noise(x * 11, y * 11, z * 11) * 0.65 + noise(x * 27 + 9, y * 27, z * 27) * 0.35;
    const warm = noise(x * 7 + 31, y * 7, z * 7 + 4);
    const grain = noise(x * 260, y * 260, z * 260) - 0.5 + (noise(x * 520 + 7, y * 520, z * 520) - 0.5) * 0.8;
    let c;
    let occ = 0;

    if (stone) {
      c = [...GREY];
      mix(c, BROWN, stone.tone);
      mix(c, [150, 131, 106], smooth(0.5, 0.82, warm) * 0.4);
      mix(c, [122, 120, 115], smooth(0.5, 0.22, warm) * 0.45);
      scale(c, 1 + (slow - 0.5) * 0.3);

      if (split) {
        const f = stone.split;
        // fresh face: paler and warmer, with a weathered rind near the rim
        let edge = 1;
        for (const g of stone.planes) {
          if (g === f || g.n.dot(f.n) < -0.9) continue;
          const dist = g.d - (g.n.x * x + g.n.y * y + g.n.z * z);
          const along = Math.sqrt(Math.max(0.05, 1 - g.n.dot(f.n) ** 2));
          edge = Math.min(edge, dist / along);
        }
        const fresh = [171, 157, 136];
        scale(fresh, 1 + (slow - 0.5) * 0.2);
        const ripple = noise(x * 9 + 2, y * 34 + noise(x * 14, y * 14, z * 14) * 2.5, z * 9);
        scale(fresh, 1 + (ripple - 0.5) * 0.2);
        mix(fresh, [160, 132, 101], smooth(0.52, 0.8, warm) * 0.45);
        const rim = 0.011 + (noise(x * 55, y * 55, z * 55) - 0.5) * 0.016;
        // old brown seep soaked in from one side of the break
        mix(fresh, [132, 108, 82], smooth(0.45, 0.8, noise(x * 17 + 3, y * 17, z * 17) * 0.6 + noise(x * 60, y * 60, z * 60) * 0.4) * smooth(0.2, 0.03, y) * 0.7);
        mix(c, fresh, smooth(rim - 0.007, rim + 0.008, edge));
        scale(c, 1 + grain * 0.1);
      } else {
        scale(c, 1 + grain * 0.14);
        // weather bleaches what faces the sky
        mix(c, [172, 164, 148], smooth(0.35, 1, n.y) * 0.22);
        const b = bed[stone.name];
        if (b) {
          const t = (x * b.x + y * b.y + z * b.z) * 30 + noise(x * 8, y * 8, z * 8) * 2.2;
          scale(c, 1 + (noise(t, 3.1, 0.5) - 0.5) * 0.17);
        }
        // a quartz vein in one stone, thinning away to nothing
        if (stone.name === "backLeft" || stone.name === "midLeft") {
          const s = stones.find((s) => s.name === stone.name);
          const lx = x - s.c.x, ly = y - s.c.y, lz = z - s.c.z;
          if (stone.name === "midLeft") {
            const d = Math.abs(lx * 0.86 + ly * 0.35 - lz * 0.37 - 0.035 + (noise(x * 16, y * 16, z * 16) - 0.5) * 0.012 + (noise(x * 90, y * 90, z * 90) - 0.5) * 0.004);
            const w = (0.0035 + noise(x * 30, y * 30, z * 30) * 0.0035) * smooth(0.015, 0.11, ly + lz * 0.5);
            if (w > 0.0004) mix(c, [180, 171, 154], (1 - smooth(w * 0.3, w * 1.8, d)) * 0.55);
          }
        }
      }
      occ = occlusion(p, n, stone);
    } else {
      // the core: dark hollows with smaller stones lying in them
      c = [64, 55, 46];
      scale(c, 1 + (slow - 0.5) * 0.4 + grain * 0.2);
      const wx = x + (noise(x * 38, y * 38, z * 38) - 0.5) * 0.022;
      const wy = y + (noise(x * 38 + 5, y * 38, z * 38) - 0.5) * 0.022;
      const wz = z + (noise(x * 38, y * 38 + 5, z * 38) - 0.5) * 0.022;
      let best = 9, bc = null, shadow = 0;
      for (const k of cobbles) {
        const dx = wx - k.p.x, dy = (wy - k.p.y) * k.sq, dz = wz - k.p.z;
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz) / k.r;
        if (d < best) (best = d), (bc = k);
        const sy = (wy - k.p.y + k.r * 0.45) * k.sq;
        shadow = Math.max(shadow, 1 - smooth(0.75, 1.45, Math.sqrt(dx * dx + sy * sy + dz * dz) / k.r));
      }
      scale(c, 1 - shadow * 0.4);
      if (bc && best < 1.12) {
        const s = [...GREY];
        mix(s, BROWN, smooth(0.55, 0.9, bc.tone));
        scale(s, bc.v * (1 + grain * 0.14 + (slow - 0.5) * 0.2));
        const up = ((wy - bc.p.y) * bc.sq) / bc.r;
        const side = (wx - bc.p.x) / bc.r;
        scale(s, 0.8 + 0.42 * smooth(-0.6, 0.7, up) - side * 0.05 - smooth(0.6, 1.1, best) * 0.15);
        mix(c, s, 1 - smooth(0.99, 1.07, best));
      }
      occ = 0.1 + occlusion(p, n, null) * 0.5;
    }

    // shade where stones meet, and dirt that has collected there
    mix(c, [57, 47, 37], occ * 0.55);
    mix(c, [70, 60, 49], smooth(0.1, -0.8, n.y) * 0.35);

    if (stone && !split) {
      for (const L of lichen) {
        if (L.s !== stone) continue;
        const wob = (noise(x * 75, y * 75, z * 75) - 0.5) * 0.02 + (noise(x * 180, y * 180, z * 180) - 0.5) * 0.009;
        let a = 0, heart = 0;
        for (const d of L.dabs) {
          const r = Math.hypot(x - d.p.x, (y - d.p.y) * 0.8, z - d.p.z) + wob;
          a = Math.max(a, 1 - smooth(d.r * 0.82, d.r * 1.08, r));
          heart = Math.max(heart, 1 - smooth(0, d.r * 0.7, r));
        }
        a *= smooth(0.15, 0.5, n.y);
        if (a > 0) {
          const g = [150, 160, 128];
          mix(g, [126, 138, 108], smooth(0.4, 0.75, noise(x * 48, y * 48, z * 48)));
          mix(g, [171, 176, 152], (1 - heart) * 0.45);
          scale(g, 1 + (noise(x * 210, y * 210, z * 210) - 0.5) * 0.22);
          mix(c, g, a * 0.92);
        }
      }
    }

    // damp earth wicked up from the ground: one ragged band
    const h = 0.066 + (noise(x * 10, 0.5, z * 10) - 0.5) * 0.05 + (noise(x * 34, y * 20, z * 34) - 0.5) * 0.026 + (noise(x * 110, y * 110, z * 110) - 0.5) * 0.012;
    const wet = 1 - smooth(h - 0.012, h + 0.014, y);
    if (wet > 0) {
      const m = [63, 49, 36];
      scale(m, 1 + (slow - 0.5) * 0.4 + grain * 0.2);
      mix(c, m, wet * 0.83);
    }
    mix(c, [112, 94, 72], (1 - smooth(h, h + 0.045, y)) * (1 - wet) * 0.3);

    out[0] = c[0];
    out[1] = c[1];
    out[2] = c[2];
  };
}

// ---- atlas: each stone's faces projected along their nearest axis, shelf packed ----
const SIZE = 1024;
const PAD = 3;

function unwrap(groups) {
  const charts = new Map();
  groups.forEach((g, gi) => {
    g.tris.forEach((t, ti) => {
      const a = [Math.abs(t.n.x), Math.abs(t.n.y), Math.abs(t.n.z)];
      const axis = a[0] > a[1] && a[0] > a[2] ? 0 : a[1] > a[2] ? 1 : 2;
      // the core is not convex, so each of its faces gets its own chart
      const key = g.stone ? `${gi}:${axis}:${Math.sign(t.n.getComponent(axis))}` : `c${ti}`;
      if (!charts.has(key)) charts.set(key, { tris: [] });
      charts.get(key).tris.push(t);
    });
  });
  const list = [...charts.values()];
  for (const ch of list) {
    const n = V();
    ch.tris.forEach((t) => n.add(t.n));
    n.normalize();
    // flat projection along the chart's mean normal
    const ref = Math.abs(n.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0);
    const u = ref.clone().cross(n).normalize();
    const v = n.clone().cross(u);
    // turn the chart to the angle that packs tightest
    let best = null;
    for (let a = 0; a < Math.PI / 2; a += Math.PI / 24) {
      const uu = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a));
      const vv = n.clone().cross(uu);
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const t of ch.tris)
        for (const p of t.p) {
          const x = p.dot(uu), y = p.dot(vv);
          x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
        }
      const area = (x1 - x0) * (y1 - y0);
      if (!best || area < best.area) best = { area, uu, vv, x0, y0, w: x1 - x0, h: y1 - y0 };
    }
    if (best.h > best.w) {
      const { uu, vv, x0, y0, w, h } = best;
      best = { uu: vv, vv: uu.clone().negate(), x0: y0, y0: -(x0 + w), w: h, h: w };
    }
    Object.assign(ch, best);
  }
  for (const ch of list) ch.res = ch.tris.every((t) => t.flat && t.n.y < -0.9) ? 0.3 : 1;
  list.sort((a, b) => b.h * b.res - a.h * a.res);
  const pack = (s) => {
    let x = 0, y = 0, row = 0;
    for (const ch of list) {
      const w = Math.ceil(ch.w * s * ch.res) + PAD * 2, h = Math.ceil(ch.h * s * ch.res) + PAD * 2;
      if (x + w > SIZE) (x = 0), (y += row), (row = 0);
      ch.px = x + PAD;
      ch.py = y + PAD;
      x += w;
      row = Math.max(row, h);
    }
    return y + row <= SIZE;
  };
  let lo = 50, hi = 2000;
  for (let i = 0; i < 20; i++) {
    const m = (lo + hi) / 2;
    if (pack(m)) lo = m;
    else hi = m;
  }
  pack(lo);
  for (const ch of list)
    for (const t of ch.tris)
      t.uv = t.p.map((p) => [ch.px + (p.dot(ch.uu) - ch.x0) * lo * ch.res, ch.py + (p.dot(ch.vv) - ch.y0) * lo * ch.res]);
}

function bake(groups, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const g2 = canvas.getContext("2d");
  const img = g2.createImageData(SIZE, SIZE);
  const state = new Uint8Array(SIZE * SIZE);
  const rgb = [0, 0, 0];
  const p = V(), n = V();
  for (const pass of [1, 2])
    for (const g of groups)
      for (const t of g.tris) {
        const [[ax, ay], [bx, by], [cx, cy]] = t.uv;
        const den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
        if (Math.abs(den) < 1e-6) continue;
        const grow = pass === 1 ? PAD : 0;
        const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx) - grow)), x1 = Math.min(SIZE - 1, Math.ceil(Math.max(ax, bx, cx) + grow));
        const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy) - grow)), y1 = Math.min(SIZE - 1, Math.ceil(Math.max(ay, by, cy) + grow));
        // how far a barycentric weight may fall below zero and still be within the padding
        const area = Math.abs(den);
        const tol = [Math.hypot(bx - cx, by - cy), Math.hypot(cx - ax, cy - ay), Math.hypot(ax - bx, ay - by)].map((l) => (grow * l) / area);
        for (let y = y0; y <= y1; y++)
          for (let x = x0; x <= x1; x++) {
            const px = x + 0.5, py = y + 0.5;
            const a = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / den;
            const b = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / den;
            const c = 1 - a - b;
            const inside = a >= -0.001 && b >= -0.001 && c >= -0.001;
            const i = y * SIZE + x;
            if (pass === 1) {
              if (inside || state[i] || a < -tol[0] || b < -tol[1] || c < -tol[2]) continue;
            } else if (!inside) continue;
            state[i] = pass;
            p.set(0, 0, 0).addScaledVector(t.p[0], a).addScaledVector(t.p[1], b).addScaledVector(t.p[2], c);
            n.set(0, 0, 0).addScaledVector(t.vn[0], a).addScaledVector(t.vn[1], b).addScaledVector(t.vn[2], c).normalize();
            paint(p, n, g.stone, t.split, rgb);
            img.data[i * 4] = rgb[0];
            img.data[i * 4 + 1] = rgb[1];
            img.data[i * 4 + 2] = rgb[2];
            img.data[i * 4 + 3] = 255;
          }
      }
  for (let i = 0; i < SIZE * SIZE; i++)
    if (!state[i]) img.data.set([112, 102, 90, 255], i * 4);
  g2.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  const stones = buildStones();
  const core = buildCore();

  // drop every face that is wholly hidden
  const inStone = (s, q) => s.box.containsPoint(q) && signed(s, q) < -0.0015;
  const groups = stones.map((s) => {
    shade(s.tris, 85);
    const tris = s.tris.filter((t) => !buried(t, (q) => stones.some((o) => o !== s && inStone(o, q)) || insideMesh(core, q)));
    return { stone: s, tris };
  });
  shade(core, 42);
  groups.push({
    stone: null,
    tris: core.filter((t) => t.flat || !buried(t, (q) => stones.some((o) => inStone(o, q)))),
  });

  unwrap(groups);
  const tex = bake(groups, makePainter(stones, core));

  const pos = [], nor = [], uv = [];
  for (const g of groups)
    for (const t of g.tris)
      for (let i = 0; i < 3; i++) {
        pos.push(t.p[i].x, t.p[i].y, t.p[i].z);
        nor.push(t.vn[i].x, t.vn[i].y, t.vn[i].z);
        uv.push(t.uv[i][0] / SIZE, 1 - t.uv[i][1] / SIZE);
      }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));

  // fit the whole pile to its real size, centred over the origin
  geo.computeBoundingBox();
  const b = geo.boundingBox;
  geo.translate(-(b.min.x + b.max.x) / 2, 0, -(b.min.z + b.max.z) / 2);
  geo.scale(1.05 / (b.max.x - b.min.x), 0.48 / b.max.y, 0.85 / (b.max.z - b.min.z));
  geo.normalizeNormals();

  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.93, metalness: 0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "rock pile";
  const group = new THREE.Group();
  group.name = "rock pile";
  group.add(mesh);
  return group;
}
